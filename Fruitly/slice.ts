import * as T from 'three'
import {direction,trace,type Cut} from '../src/render/fruitly/cut.js'

export type Stroke={start:T.Vector2,end:T.Vector2}
export type Slice={cut:Cut,axis:T.Vector3}
// Depth is relative to the nominal radius. A lobe or the long axis of
// an oval fruit can lie beyond 100%. The mesh determines contact.
export const maxSectionDepth=1.35
export function sectionLimit(v:{profile?:unknown,kind:string,aspect:number}){
  return v.profile?Math.max(1.6,v.aspect*(v.kind==='mangrove'?5.3:v.kind==='cashew'?1.78:1.2)):maxSectionDepth
}
type Contact=T.Mesh|readonly T.Mesh[]
const bodies=(skin:Contact):readonly T.Mesh[]=>skin instanceof T.Mesh?[skin]:skin
export const flip=(cut:Cut):Cut=>({
  tilt:-cut.tilt,rotation:cut.rotation>0?cut.rotation-180:cut.rotation+180,depth:-cut.depth
})

// Find the first contact in head coordinates, including the curved stem,
// leaf tips and petals. The plane starts clear of the entire specimen.
export function surfaceDepth(root:T.Group,head:T.Group,radius:number,cut:Cut){
  root.updateWorldMatrix(true,true)
  const inverse=head.matrixWorld.clone().invert()
  const normal=direction(cut),m=new T.Matrix4(),p=new T.Vector3()
  let far=0
  root.traverseVisible(mesh=>{
    if(!(mesh instanceof T.Mesh)||mesh.name.endsWith(' · section'))return
    const points=mesh.geometry.getAttribute('position')
    const instances=mesh instanceof T.InstancedMesh?mesh.count:1
    for(let j=0;j<instances;j++){
      m.multiplyMatrices(inverse,mesh.matrixWorld)
      if(mesh instanceof T.InstancedMesh){
        const part=new T.Matrix4()
        mesh.getMatrixAt(j,part)
        m.multiply(part)
      }
      for(let i=0;i<points.count;i++)far=Math.max(far,p.fromBufferAttribute(points,i).applyMatrix4(m).dot(normal))
    }
  })
  return far/radius+.005
}

// Estimate the remaining span along the blade normal from the retained
// skin. This keeps a second parallel preset from recutting an empty plane.
function pieceSpan(skin:Contact,radius:number,normal:T.Vector3,cuts:readonly Cut[]){
  if(!cuts.length)return {low:-1,high:1}
  const limits=cuts.map(c=>new T.Plane(direction(c).negate(),c.depth*radius))
  const p=new T.Vector3()
  let low=Infinity,high=-Infinity
  for(const mesh of bodies(skin)){
  const vertices=mesh.geometry.getAttribute('position')
  mesh.updateMatrix()
  for(let i=0;i<vertices.count;i++){
    p.fromBufferAttribute(vertices,i).applyMatrix4(mesh.matrix)
    if(limits.some(limit=>limit.distanceToPoint(p)<0))continue
    const d=normal.dot(p)/radius
    low=Math.min(low,d);high=Math.max(high,d)
  }
  }
  return low<high?{low,high}:{low:-1,high:1}
}

export function presetDepth(skin:Contact,radius:number,target:Cut,previous:readonly Cut[]){
  const {low,high}=pieceSpan(skin,radius,direction(target),previous)
  return low<0&&high>0?0:(low+high)/2
}

// Both the studio and the on-tree section use the same timing in milliseconds.
export const sweepDuration={whole:850,edit:630,retreat:420}

// Keep the last part of a long sweep for the fruit itself, even when a leaf
// extends several radii above it. Rotation takes the short route across ±180°.
export function sweepCut(from:Cut,to:Cut,time:number):Cut{
  if(time<=0)return from
  if(time>=1)return to
  const t=time*time*(3-2*time)
  const extra=Math.max(0,from.depth-Math.max(1,to.depth))
  const turn=(to.rotation-from.rotation+540)%360-180
  const angle=from.rotation+turn*t
  return {
    tilt:T.MathUtils.lerp(from.tilt,to.tilt,t),
    rotation:angle>180?angle-360:angle< -180?angle+360:angle,
    depth:T.MathUtils.lerp(from.depth-extra,to.depth,t)+extra*(1-t)**6
  }
}

// A ray cast against the original skin can hit a discarded part or miss
// the exposed flesh. Test the proposed section inside the previous cuts
// and between the two endpoint rays of the finite stroke.
function crossesPiece(skin:T.Mesh,plane:T.Plane,bounds:T.Plane[]){
  const cap=trace(skin,plane)
  if(!cap)return false
  const index=cap.index!,p=cap.getAttribute('position')
  const vertex=(i:number)=>new T.Vector3().fromBufferAttribute(p,index.getX(i))
  try{
    for(let i=0;i<index.count;i+=3){
      let polygon=[vertex(i),vertex(i+1),vertex(i+2)]
      for(const limit of bounds){
        const inside:T.Vector3[]=[]
        let a=polygon[polygon.length-1],da=limit.distanceToPoint(a)
        for(const b of polygon){
          const db=limit.distanceToPoint(b)
          if((da>0)!==(db>0))inside.push(a.clone().lerp(b,da/(da-db)))
          if(db>0)inside.push(b)
          a=b;da=db
        }
        polygon=inside
        if(polygon.length<3)break
      }
      if(polygon.length>=3)return true
    }
    return false
  }finally{cap.dispose()}
}

// In a perspective view the two endpoint rays span the cutting plane.
// Use the fruit's center depth to measure the finite stroke in local mm.
export function sliceFromStroke(camera:T.PerspectiveCamera,head:T.Group,skin:Contact,radius:number,stroke:Stroke,cuts:readonly Cut[]=[],limit=maxSectionDepth):Slice|null{
  camera.updateMatrixWorld()
  head.updateWorldMatrix(true,true)
  const inverse=head.matrixWorld.clone().invert()
  const eye=camera.getWorldPosition(new T.Vector3()).applyMatrix4(inverse)
  const forward=camera.getWorldDirection(new T.Vector3()).transformDirection(inverse)
  const plane=new T.Plane(forward,0)
  const cast=new T.Raycaster()
  function point(p:T.Vector2){
    cast.setFromCamera(p,camera)
    return cast.ray.applyMatrix4(inverse).intersectPlane(plane,new T.Vector3())
  }
  const a=point(stroke.start),b=point(stroke.end)
  if(!a||!b)return null
  const chord=b.clone().sub(a)
  if(chord.length()<radius*.12)return null
  const axis=chord.normalize()
  // The plane must contain the eye as well as the chord. This puts both
  // the near and far skin intersections on the exact same screen line.
  const normal=axis.clone().cross(a.clone().sub(eye)).normalize()
  const bounds=cuts.map(c=>new T.Plane(direction(c).negate(),c.depth*radius-.001))
  for(const end of [a,b]){
    const inward=end.clone().sub(eye).cross(normal).normalize()
    if(end===b)inward.negate()
    bounds.push(new T.Plane().setFromNormalAndCoplanarPoint(inward,eye))
  }
  // Keep the larger side on grazing cuts. Across the middle, reversing
  // the stroke chooses the other side without changing the plane.
  const {low,high}=pieceSpan(skin,radius,normal,cuts)
  if(normal.dot(a)/radius<(low+high)/2-.05*(high-low))normal.negate()
  const depth=normal.dot(a)/radius
  if(Math.abs(depth)>limit)return null
  const blade=new T.Plane(normal.clone().negate(),depth*radius+.00037)
  if(!bodies(skin).some(mesh=>crossesPiece(mesh,blade,bounds)))return null
  return {
    cut:{tilt:T.MathUtils.radToDeg(Math.asin(T.MathUtils.clamp(normal.y,-1,1))),
      rotation:T.MathUtils.radToDeg(Math.atan2(normal.x,normal.z)),depth},
    axis:axis.transformDirection(head.matrixWorld)
  }
}

// A thin, translucent reference plate. The far rim shows through the fruit
// as a dashed line, while the near rim is solid.
export function planeGuide(){
  const group=new T.Group()
  const disc=new T.Mesh(new T.CircleGeometry(1,100),new T.MeshBasicMaterial({
    color:0xebff99,side:T.DoubleSide,transparent:true,opacity:.095,depthWrite:false
  }))
  const line=new T.BufferGeometry().setFromPoints(Array.from({length:101},(_,i)=>{
    const a=i*2*Math.PI/100
    return new T.Vector3(Math.cos(a),Math.sin(a),0)
  }))
  const far=new T.Line(line,new T.LineDashedMaterial({color:0xeaffae,transparent:true,opacity:.60,
    dashSize:.036,gapSize:.036,depthWrite:false,depthTest:false}))
  far.computeLineDistances()
  const near=new T.Line(line,new T.LineBasicMaterial({color:0xedffac,transparent:true,depthWrite:false}))
  const cross=new T.LineSegments(new T.BufferGeometry().setFromPoints([
    new T.Vector3(-1,0,0),new T.Vector3(1,0,0),new T.Vector3(0,-1,0),new T.Vector3(0,1,0)
  ]),new T.LineBasicMaterial({color:0xedffac,transparent:true,opacity:.45,depthWrite:false}))
  group.add(disc,far,near,cross)
  return {group,theme(light:boolean){
    disc.material.color.set(light?0x346443:0xebff99)
    for(const {material} of [far,near,cross])material.color.set(light?0x2a5f3f:0xedffac)
  },place(head:T.Group,radius:number,cut:Cut,aspect=1){
    const n=direction(cut)
    head.updateWorldMatrix(true,false)
    group.position.copy(n).multiplyScalar(cut.depth*radius).applyMatrix4(head.matrixWorld)
    const q=head.getWorldQuaternion(new T.Quaternion())
    group.quaternion.copy(q).multiply(new T.Quaternion().setFromEuler(new T.Euler(
      -T.MathUtils.degToRad(cut.tilt),T.MathUtils.degToRad(cut.rotation),0,'YXZ')))
    // Project the long axis onto the tilted plane, preserving the width of
    // narrow pods and a round guide for a cut across their axis.
    const r=radius*1.24*head.getWorldScale(new T.Vector3()).x
    group.scale.set(r,r*Math.hypot(n.y,Math.max(1,aspect)*Math.hypot(n.x,n.z)),r)
  },dispose(){
    group.removeFromParent()
    disc.geometry.dispose();line.dispose();cross.geometry.dispose()
    for(const o of [disc,near,far,cross])o.material.dispose()
  }}
}

export function swipeInput(canvas:HTMLCanvasElement,accept:(stroke:Stroke)=>void){
  const trail=document.createElementNS('http://www.w3.org/2000/svg','svg')
  trail.classList.add('trail')
  trail.setAttribute('aria-hidden','true')
  trail.innerHTML='<line/><line/><circle r="3.5"/>'
  canvas.after(trail)
  const [glow,edge,tip]=Array.from(trail.children)
  let pointer:number|undefined,start=new T.Vector2(),armed=false
  const local=(e:PointerEvent)=>{
    const box=canvas.getBoundingClientRect()
    return new T.Vector2(e.clientX-box.left,e.clientY-box.top)
  }
  function draw(p:T.Vector2){
    for(const line of [glow,edge]){
      line.setAttribute('x1',String(start.x));line.setAttribute('y1',String(start.y))
      line.setAttribute('x2',String(p.x));line.setAttribute('y2',String(p.y))
    }
    tip.setAttribute('cx',String(p.x));tip.setAttribute('cy',String(p.y))
  }
  function cancel(){
    const id=pointer
    pointer=undefined
    if(id!==undefined&&canvas.hasPointerCapture(id))canvas.releasePointerCapture(id)
    trail.classList.remove('drawing')
  }
  const down=(e:PointerEvent)=>{
    if(!armed||e.button!==0)return
    e.preventDefault();e.stopImmediatePropagation()
    if(!e.isPrimary){cancel();return}
    pointer=e.pointerId;start=local(e)
    canvas.setPointerCapture(pointer)
    draw(start);trail.classList.add('drawing')
  }
  const move=(e:PointerEvent)=>{
    if(pointer!==e.pointerId)return
    e.stopImmediatePropagation();draw(local(e))
  }
  const up=(e:PointerEvent)=>{
    if(pointer!==e.pointerId)return
    e.stopImmediatePropagation()
    const end=local(e)
    draw(end);cancel()
    if(end.distanceTo(start)<10)return
    const box=canvas.getBoundingClientRect()
    const ndc=(p:T.Vector2)=>new T.Vector2(p.x*2/box.width-1,1-p.y*2/box.height)
    accept({start:ndc(start),end:ndc(end)})
  }
  const abort=(e:PointerEvent)=>{if(pointer===e.pointerId)cancel()}
  canvas.addEventListener('pointerdown',down,true)
  canvas.addEventListener('pointermove',move,true)
  canvas.addEventListener('pointerup',up,true)
  canvas.addEventListener('pointercancel',abort,true)
  canvas.addEventListener('lostpointercapture',abort)
  return {arm(enabled:boolean){
    if(!enabled)cancel()
    armed=enabled;canvas.classList.toggle('slicing',enabled)
    canvas.setAttribute('aria-label',enabled?'Swipe through the specimen to slice it.':'Three-dimensional specimen. Drag to rotate and scroll to zoom.')
  },dispose(){
    cancel()
    canvas.removeEventListener('pointerdown',down,true)
    canvas.removeEventListener('pointermove',move,true)
    canvas.removeEventListener('pointerup',up,true)
    canvas.removeEventListener('pointercancel',abort,true)
    canvas.removeEventListener('lostpointercapture',abort)
    trail.remove()
  }}
}
