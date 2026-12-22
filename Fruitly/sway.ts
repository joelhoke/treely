import * as T from 'three'

// Camera rotation is opposite the apparent motion of the fruit. Accumulate
// the actual orbit between paints, including drags across the azimuth seam.
export class LeafSway {
  private turn=new T.Vector3()
  private velocity=new T.Vector3()
  readonly bend=new T.Vector3()
  get active(){return this.turn.lengthSq()+this.bend.lengthSq()+this.velocity.lengthSq()>0}
  orbit(from:T.Vector3,to:T.Vector3){
    const a=new T.Spherical().setFromVector3(from),b=new T.Spherical().setFromVector3(to)
    const yaw=Math.atan2(Math.sin(b.theta-a.theta),Math.cos(b.theta-a.theta))
    const pitch=b.phi-a.phi,mid=a.theta+yaw*.5
    if(Math.abs(yaw)+Math.abs(pitch)<1e-6)return
    this.turn.x+=pitch*Math.cos(mid)
    this.turn.y+=yaw
    this.turn.z-=pitch*Math.sin(mid)
  }
  reset(){
    this.turn.setScalar(0);this.velocity.setScalar(0);this.bend.setScalar(0)
  }
  step(seconds:number){
    if(seconds<=0)return
    // A gentle turn loads the blade proportionally to radians per second.
    // Saturate the load on a flick, then let the spring return through rest.
    const target=this.turn.multiplyScalar(.14/Math.hypot(3.5*seconds,this.turn.length()))
    const steps=Math.ceil(seconds*120),dt=seconds/steps
    for(let i=0;i<steps;i++){
      this.velocity.multiplyScalar(1-18*dt).addScaledVector(target,380*dt).addScaledVector(this.bend,-380*dt)
      this.bend.addScaledVector(this.velocity,dt)
    }
    this.turn.setScalar(0)
    if(this.bend.lengthSq()<4e-8&&this.velocity.lengthSq()<1.6e-5)this.reset()
  }
}

// The closed leaf has one ring of vertices per vein station (UV.y).
// Bend the midrib one segment at a time and carry both surfaces and their
// normals with it. Always start with the rest shape, even on a reversal.
export function flexibleLeaf(mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>){
  const {position,normal,uv}=mesh.geometry.attributes
  const points=position.array.slice(),normals=normal.array.slice()
  const length=points[points.length-3]
  let mid=0
  while(uv.getX(mid)<.5)mid++
  const p=new T.Vector3(),base=new T.Vector3(),spine=new T.Vector3(),basePoint=new T.Vector3()
  const angle=new T.Euler(),q=new T.Quaternion()
  // Hold the exact triangles at the cut still so the section remains
  // closed. Clipping planes are in world space, the blade is in mm.
  const planes=mesh.material.clippingPlanes
  let weight:Float32Array|undefined
  if(planes?.length){
    mesh.updateWorldMatrix(true,false)
    const inverse=mesh.matrixWorld.clone().invert()
    const local=planes.map(x=>x.clone().applyMatrix4(inverse))
    weight=new Float32Array(uv.count).fill(1)
    for(let i=0;i<uv.count;i++){
      p.fromArray(points,i*3)
      for(const plane of local)weight[i]=Math.min(weight[i],T.MathUtils.smoothstep(plane.distanceToPoint(p)/length,.08,.34))
    }
  }
  function restore(){
    position.array.set(points);normal.array.set(normals)
    position.needsUpdate=normal.needsUpdate=true
  }
  function flex(bend:T.Vector3,pivot:T.Vector3){
    // The longer the lever from the orbit center to the blade, the more
    // air it encounters. The blade flexes more easily across its thin axis.
    const local=bend.clone().applyQuaternion(mesh.getWorldQuaternion(q).invert())
    const radius=mesh.worldToLocal(pivot.clone()).multiplyScalar(-1/length).clampLength(0,.85)
    radius.x+=1
    const force=new T.Vector3().crossVectors(local,radius)
    const roll=local.x+.35*force.y
    base.setScalar(0);spine.setScalar(0)
    let last=-1
    for(let i=0;i<uv.count;i++){
      const t=uv.getY(i)
      if(t!==last){
        q.setFromEuler(angle.set(roll*t*t,-1.05*force.z*t,1.85*force.y*t))
        p.fromArray(points,(i+mid)*3)
        spine.add(p.sub(base).applyQuaternion(q))
        base.fromArray(points,(i+mid)*3)
        last=t
      }
      const k=i*3,w=weight?.[i]??1
      p.fromArray(points,k).sub(base).applyQuaternion(q).add(spine)
      if(w<1)p.lerp(basePoint.fromArray(points,k),1-w)
      position.setXYZ(i,p.x,p.y,p.z)
      p.fromArray(normals,k).applyQuaternion(q)
      if(w<1)p.lerp(basePoint.fromArray(normals,k),1-w).normalize()
      normal.setXYZ(i,p.x,p.y,p.z)
    }
    position.needsUpdate=normal.needsUpdate=true
  }
  return {flex,restore}
}
