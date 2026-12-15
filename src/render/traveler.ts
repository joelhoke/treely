import * as T from 'three'
import {mix,smooth,type Display} from '../engine/index.js'

const {sin,cos,PI}=Math
const V=T.Vector3
// The last seed in the right row of the descending valve. Coordinates
// relative to the fruit centre, in lengths of the full capsule.
export const travelerSeat=new V(.044,.45-.73,.087)

/** A pleated aril cups the dark seed. One end stays attached while the
 * fringed edge lifts away from the kernel. Local +X points to the tip. */
export function blueAril(width:number,detail=true){
  const slices=detail?152:28,rows=detail?24:8
  const g=new T.PlaneGeometry(1,1,slices,rows),a=g.getAttribute('position')
  const colors:number[]=[],blue=new T.Color('#084ab7'),sky=new T.Color('#16abff'),color=new T.Color()
  for(let i=0;i<=rows;i++)for(let j=0;j<=slices;j++){
    const t=i/rows,theta=-2*PI*j/slices
    const ridge=sin(17*theta+.7*sin(4*theta)+1.26*t+.71*sin(8*t+6*theta))
    const rim=.83+.066*sin(5*theta)+.038*sin(13*theta)+.044*ridge
    const u=t*rim,b=theta+.19*sin(3*t+theta)+.24*t
    const radius=.5*width*sin(PI*u)**.54*(1.14-.28*u)
    const r=radius+(.026+.017*ridge+.041*t**4+.009*sin(37*theta+4*t))*sin(2*t)
    a.setXYZ(i*(slices+1)+j,u-1.012,r*cos(b),r*sin(b))
    color.copy(blue).lerp(sky,.09+.5*t+.14*ridge+.13*cos(7*b))
    colors.push(color.r,color.g,color.b)
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.computeVertexNormals()
  const aril=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.54}))
  aril.name='Blue aril'
  return aril
}

/** Three boat-shaped valves pivot from the same woody junction. The
 * folds open across the grain to expose two files of arillate seeds. */
export function travelerCapsule(body:T.Mesh,d:Display,length:number,width:number){
  body.geometry.scale(.25,.078,.25).translate(0,.443,0)
  const seedLength=length/d.fruitLength,ratio=d.fruitLength/d.fruitWidth
  const aril=blueAril(width,false)
  aril.geometry.translate(.5,0,0).rotateZ(PI/2)
  const kernel=new T.SphereGeometry(1,12,8).scale(width*.5,.49,width*.5)
  const dark=new T.MeshStandardMaterial({color:'#201716',roughness:.45})
  const rind=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.83})
  const tan=new T.Color('#c58c55'),straw=new T.Color('#f0ce93'),shade=new T.Color('#6d4125')
  const green=new T.Color('#7e954a'),white=new T.Color()
  const stamp=new T.Object3D()
  const valves=[0,-1,1].map(side=>{
    const hinge=new T.Group()
    hinge.name='Capsule valve'
    hinge.position.y=.45
    body.add(hinge)
    // Undo the fruit's unequal length and width before rotating the valves.
    hinge.scale.set(ratio,1,ratio)
    const boat=new T.Group()
    hinge.add(boat)
    const count=side===0?13:14
    const wrapped=new T.InstancedMesh(aril.geometry,aril.material,count)
    const seeds=new T.InstancedMesh(kernel,dark,count)
    wrapped.name='Blue arils';seeds.name='Seeds'
    boat.add(seeds,wrapped)
    let index=0
    for(const row of [-1,1])for(let i=0;i<7;i++){
      // The open seat is filled by the actual tracked seed in makeOrgan.
      if(!side&&row===1&&i===6)continue
      const phase=2.4*i+row+side
      const t=.172+.093*i-.004*row
      const bow=.012*sin(PI*t)*sin(4*t+side)
      stamp.position.set(row*(.044+.003*cos(phase))+bow,-t,.024+.006*sin(phase))
      stamp.rotation.set(.13*sin(phase),phase,.12*cos(phase))
      stamp.scale.setScalar(seedLength*(1.04+.04*cos(phase)))
      stamp.updateMatrix()
      wrapped.setMatrixAt(index,stamp.matrix);seeds.setMatrixAt(index,stamp.matrix)
      wrapped.setColorAt(index++,white.setScalar(.82+.18*sin(phase)))
    }
    // One folded surface per half, from the central rib around the
    // hollow back, up the fibrous lip and down to the opening.
    const halves=[-1,1].map(sign=>{
      const n=38,m=48
      const g=new T.PlaneGeometry(1,1,n,m),pos=g.getAttribute('position')
      const colors:number[]=[],paint=new T.Color()
      const closed:number[]=[],open:number[]=[]
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const t=j/m,u=i/n,k=j*(n+1)+i
        const bulge=sin(PI*t)**.56,span=.016+.133*bulge*(1.14-.27*t)
        const grain=sin(93*u+2*t+side)+.52*cos(211*u-4*t+sign)
        const lip=smooth((u-.73)/.27)
        const rib=1-smooth(u/.083)
        const x=span*(.029+sin(2.14*u)**.74-.36*lip+.018*grain)
        const z=bulge*(-.063+.17*u**2+.19*rib+.035*lip+.006*grain)
        const y=-t*(.93+.018*side)+.003*grain*t
        const bow=.012*sin(PI*t)*sin(4*t+side)
        closed.push(sign*span*(.023+sin(PI*u)**.85),y,bulge*(.025+.136*u+.005*grain))
        open.push(sign*x+bow,y,z)
        paint.copy(shade).lerp(tan,.22+.64*u).lerp(straw,Math.max(lip,rib)*.95)
        paint.multiplyScalar(.89+.16*grain+.05*sin(27*t+11*u))
        colors.push(paint.r,paint.g,paint.b)
        pos.setXYZ(k,closed[3*k],y,closed[3*k+2])
      }
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      const mesh=new T.Mesh(g,rind)
      mesh.name='Fibrous wall';boat.add(mesh)
      return {g,pose(q:number){
        for(let i=0;i<pos.count;i++){
          const k=3*i
          pos.setXYZ(i,mix(closed[k],open[k],q),closed[k+1],mix(closed[k+2],open[k+2],q))
        }
        pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere()
      }}
    })
    return {boat,halves,seeds,wrapped,side}
  })
  let previous=-1
  return {
    update(ripe:number){
      if(previous===ripe)return
      previous=ripe
      rind.color.copy(green).lerp(white.setScalar(1),smooth((ripe-.16)/.5))
      for(const {boat,side,halves,seeds,wrapped} of valves){
        const split=smooth((ripe-.55-.045*side)/.4)
        boat.rotation.order='ZXY'
        boat.rotation.set(.078*side*split,side*2*PI/3*(1-split),side*(1.99+.09*side)*split)
        for(const half of halves)half.pose(split)
        const fill=smooth((ripe-.49)/.26)
        seeds.scale.z=wrapped.scale.z=fill
        seeds.visible=wrapped.visible=fill>0
      }
    },
    dispose(){
      kernel.dispose();aril.geometry.dispose();aril.material.dispose();dark.dispose();rind.dispose()
      for(const v of valves)for(const half of v.halves)half.g.dispose()
    }
  }
}
