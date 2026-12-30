import {coneDirection} from '../../engine/fruitly/collection.js'
import {dressSurface} from './materials.js'
import * as T from 'three'
import {smooth} from '../../engine/tree.js'
import type {Frame} from '../../engine/fruitly/index.js'
import {inspection} from '../../engine/fruitly/release.js'
import type {Tissue} from './cut.js'
import {bite} from './bite.js'
import {releaseWings} from './wings.js'

const V=T.Vector3
const coats=['Pip','Orange seed','Citrus seed','Exposed seed','Nut','Nut shell','Endocarp','Bean','Achene','Scale seed','Seed coat']
const inner=['Kernel','Seed coat','Orange kernel','Citrus kernel','Cotyledon','Embryo']
const finish=(t:Tissue,f:Frame,cells?:T.Data3DTexture)=>{
  // Repeated coats normally borrow one instanced material. These surfaces
  // must also work alone when the lens reaches the individual seed.
  const o=t.mesh
  if(!o.visible||!o.parent){
    o.material=new T.MeshStandardMaterial({color:t.color,roughness:o.name==='Nut shell'||f.h.v.kind==='asiminaTriloba'&&o.name==='Seed coat'?.32:.62,
      vertexColors:!!o.geometry.getAttribute('color')})
    if(cells)dressSurface(o.material,f,cells,true,o.name)
    o.visible=true
  }
}
// Return the chosen unit in the fruit's millimetre frame. Its original
// seat and all coincident layers come from the same solids as Section.
export function freeSeeds(f:Frame,head:T.Group,tissues:Tissue[],studio:boolean,cells?:T.Data3DTexture){
  const {h,width:w,height:l}=f,{v}=h,state=f.releaseView!
  const {free,focus,scoop}=state
  if(v.kind==='acerRubrum'){
    const selected=tissues.filter(t=>t.mesh.userData.individual===h.p.seed)
    const chosen=selected.find(t=>t.mesh.name==='Nutlet')!
    const active=new Set<T.Object3D>(selected.filter(t=>t.mesh.visible).map(t=>t.mesh))
    return {active,companions:new Set<T.Object3D>(),chosen,selected,span:l,center:chosen.mesh.position.clone(),index:0,count:1,focus}
  }
  const skin=tissues.find(t=>t.mesh.name==='Skin')
  if(skin&&scoop)bite(f,skin.mesh,cells)
  const structure=v.profile?.structure??v.kind
  const sycamore=v.kind==='sycamore',unit=structure==='tulip'?'Samara':sycamore||structure==='birch'||structure==='paperBirch'?'Fruit unit':undefined
  const parts=new Map<string,Tissue[]>()
  for(const t of tissues){
    const name=t.mesh.name
    if(!parts.has(name))parts.set(name,[])
    parts.get(name)!.push(t)
  }
  const name=unit??coats.find(n=>parts.has(n))
  if(!name||!h.seeds)return
  const seats=parts.get(name)!
  // Some fruit panels represent the wing itself. On smaller seeds the
  // folded membrane becomes visible as the unit clears its chamber.
  const carried=new Map<string,Tissue[]>()
  if(v.profile?.wings&&!unit&&!parts.has('Wing')){
    for(const [i,membranes] of releaseWings(f,seats,head,cells).entries()){
      carried.set('Wing '+i,membranes)
      tissues.push(...membranes)
    }
  }
  for(const feature of ['Wing','Floss','Blue aril','Seed scar']){
    const list=parts.get(feature)
    if(list?.length===seats.length)carried.set(feature,list)
  }
  const fibers=head.children.filter(o=>o.name==='Seed floss'||o.name==='Achene hairs'||o.name==='Fruitlet bristles')
  const forward=(t:Tissue)=>t.mesh.position.z-.15*Math.abs(t.mesh.position.y)
  const index=seats.reduce((best,t,i)=>forward(t)>forward(seats[best])?i:best,0)
  const chosen=seats[index],selected=[chosen]
  // Follow one whole aril out of a split pomegranate. Leave all other
  // seeds wrapped in their original places, in a single instanced draw.
  const aril=v.kind==='pomegranate'?parts.get('Aril')?.[index]:undefined
  if(aril){
    selected.push(aril)
    const batch=head.getObjectByName('Aril group')
    if(batch instanceof T.InstancedMesh){
      const last=--batch.count
      const matrix=new T.Matrix4(),color=new T.Color()
      batch.getMatrixAt(last,matrix);batch.getColorAt(last,color)
      batch.setMatrixAt(index,matrix);batch.setColorAt(index,color)
    }
  }
  for(const list of carried.values())selected.push(list[index])
  for(const [key,list] of parts){
    if(key===name||carried.has(key))continue
    if(unit&&key==='Scale seed'||inner.includes(key)){
      if(list.length===seats.length)selected.push(list[index])
      else if(seats.length===1)selected.push(...list)
    }
  }
  // Unbatch just the moving parts, keeping the woody scales, valves,
  // chamber walls and neighboring fruits independent of their contents.
  const hidden=new Set([name,...carried.keys(),...(unit?['Scale seed']:[])])
  for(const o of head.children){
    if((o.name.endsWith(' group')&&hidden.has(o.name.slice(0,-6))||unit&&o.name==='Scale seed')||o.name==='Ovule'||o.name==='Chamber cavity'&&name!=='Pip')o.visible=false
    if(scoop>.08&&['Down','Recurved hairs','Inner flower group'].includes(o.name))o.visible=false
    if(v.profile?.remnant==='axis'&&(o.name.startsWith('Cone scale')||o.name==='Bract'||o.name==='Bract group'))o.visible=false
    if(v.profile?.remnant==='shed'&&['Chamber wall group','Valve','Pod lining'].includes(o.name))o.visible=false
  }
  const active=new Set<T.Object3D>(),companions=new Set<T.Object3D>()
  const place=(o:T.Object3D,travel:T.Vector3,lead:boolean)=>{
    if(!o.parent)head.add(o)
    o.visible=true
    o.position.add(travel)
    if(lead)active.add(o)
    else companions.add(o)
  }
  const destination=new V()
  for(let i=0;i<seats.length;i++){
    const seed=seats[i],lead=i===index
    if(aril&&!lead)continue
    const a=(i-index)*2.399963+h.phase
    // An animal can remove one bean or nut while the rest stay inside.
    const stays=!lead&&(!studio&&state.when==='ground'||v.kind==='brazil'||v.kind==='cacao'||v.kind==='whitebark')
    const u=lead?free:stays?0:smooth((free-.23*(.5+.5*Math.sin(i*13)))/.77)
    const spread=lead?0:(.62+.76*Math.abs(Math.sin(i*17)))*u
    const travel=new V(w*(.11*u+spread*Math.cos(a)),l*(-.58*u*u+.38*spread*Math.sin(a)),w*(.79*u-.42*spread))
    if(v.kind==='corylusColurna'){
      // Each nut clears its own cup along the cup axis before dropping.
      travel.set(0,-1,0).applyQuaternion(seed.mesh.quaternion).multiplyScalar(w*.64*u)
      travel.y-=l*.46*u*u
    }
    if(coneDirection[v.kind]==='upright'||structure==='banksia'||!studio&&structure==='pine')travel.y*=-1
    if(state.action==='burst')travel.multiplyScalar(1.56)
    // Layers of the representative pit/seed remain registered throughout.
    finish(seed,f,lead?cells:undefined)
    place(seed.mesh,travel,lead)
    if(aril){
      finish(aril,f,cells)
      place(aril.mesh,travel,true)
    }
    if(lead)destination.copy(travel)
    for(const list of carried.values()){
      finish(list[i],f,lead?cells:undefined);place(list[i].mesh,travel,lead)
    }
    if(fibers.length===seats.length)place(fibers[i],travel,lead)
    if(sycamore&&lead)for(const o of fibers)place(o,travel,true)
  }
  for(const t of selected)if(!active.has(t.mesh)){
    t.mesh.position.add(destination)
    t.mesh.visible=false
  }
  // Measure the actual envelope, including off-centre wings and fibres.
  // At seed scale the blade's origin moves to this unit, not the old core.
  const bounds=new T.Box3()
  for(const obj of active){
    const o=obj as T.Mesh
    o.updateMatrix()
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    bounds.union(o.geometry.boundingBox!.clone().applyMatrix4(o.matrix))
  }
  const extent=bounds.getSize(new V()),center=bounds.getCenter(new V())
  const span=Math.max(extent.x,extent.y,extent.z)
  if(studio&&inspection(f)){
    for(const o of head.children)if(!active.has(o))o.visible=false
    for(const o of active)o.position.sub(center)
    for(const t of selected)if(!active.has(t.mesh))t.mesh.position.sub(center)
    tissues.splice(0,tissues.length,...selected)
    center.set(0,0,0)
  }
  return {span,center,active,companions,chosen,selected,index,count:seats.length,focus}
}
