// Seed inspection has its own pose and surfaces. Opening it must never
// move the paused specimen, change its cut, or advance either season.
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {generateTree,type Species} from '../src/engine/index.js'
import {sample,type History} from '../src/engine/fruitly/index.js'
import {releaseRoute,withRelease} from '../src/engine/fruitly/release.js'
import {specimen} from '../src/render/fruitly/specimen.js'
import {surfaces} from '../src/render/fruitly/surfaces.js'
import {germination} from '../src/render/germination.js'

export function seedModel(p:Species,h:History){
  const route=releaseRoute(h.v)
  if(!h.reason&&h.seeds&&route.action!=='whole'){
    const maps=surfaces(h)
    const study=specimen(withRelease(sample(h,h.release),1),maps,null,true)
    if(study.freed?.active.size){
      return {object:study.root,label:'3D '+route.unit.toLowerCase(),dispose(){study.dispose();maps.dispose()}}
    }
    study.dispose();maps.dispose()
  }
  // A fruit that travels intact has no isolated release mesh in Studio.
  // Use the same dispersal unit Treely shows just before germination.
  const tree=generateTree({species:p.id,seed:h.p.seed})
  const sprout=germination(p,h.p.seed)
  sprout.update(tree.sample({maturity:0}),false)
  const unit=p.origin.route==='propagule'?'propagule':p.origin.kind==='acorn'?'acorn':
    p.origin.kind==='nut'?'nut':['samara','twin','double'].includes(p.origin.kind)?'winged fruit':
    p.origin.kind==='float'?'floating fruit':p.origin.kind==='husk'?'husked fruit':'seed'
  const reference=!!h.reason||!h.seeds
  return {object:sprout.shell,label:(reference?'Species ':'3D ')+unit,dispose(){sprout.group.add(sprout.shell);sprout.dispose()}}
}

export function seedPreview(canvas:HTMLCanvasElement,p:Species,h:History){
  const model=seedModel(p,h)
  const {object,label}=model
  const scene=new T.Scene(),pivot=new T.Group()
  // Do not include the hidden, empty husk or the original stalk in the fit.
  pivot.add(object)
  pivot.updateMatrixWorld(true)
  const bounds=new T.Box3()
  object.traverseVisible(o=>{
    if(o instanceof T.Mesh)bounds.union(new T.Box3().setFromObject(o,true))
  })
  if(bounds.isEmpty()){model.dispose();throw Error('Empty seed study')}
  const size=bounds.getSize(new T.Vector3())
  pivot.position.copy(bounds.getCenter(new T.Vector3())).negate()
  const span=Math.max(size.x,size.y,size.z)
  // Face elongated seeds across the frame, including seeds whose wings
  // pointed towards the viewer in their original cone.
  const eye=(size.z>Math.max(size.x,size.y)?new T.Vector3(1,.24,.24):new T.Vector3(.24,.24,1)).normalize()
  const camera=new T.PerspectiveCamera(30,1,span*.01,span*40)
  let gpu:T.WebGLRenderer
  try{gpu=new T.WebGLRenderer({canvas,alpha:true,antialias:true})}
  catch(error){model.dispose();throw error}
  const key=new T.DirectionalLight(0xfff4e4,2.26),rim=new T.DirectionalLight(0xfff3d8,2.1)
  key.position.set(-3,5,4);rim.position.set(2,2,-4)
  scene.add(pivot,key,rim,new T.HemisphereLight(0xfffff7,0xe8d6c4,1.55))
  camera.position.copy(eye).multiplyScalar(2.65*span)
  const orbit=new OrbitControls(camera,canvas)
  orbit.enablePan=false
  orbit.minDistance=span*.89;orbit.maxDistance=span*6
  const draw=()=>gpu.render(scene,camera)
  const resize=()=>{
    const w=canvas.clientWidth,b=canvas.clientHeight
    if(!w||!b)return
    camera.aspect=w/b;camera.updateProjectionMatrix()
    gpu.setSize(2*w,2*b,false)
    draw()
  }
  orbit.addEventListener('change',draw)
  const observer=new ResizeObserver(resize)
  observer.observe(canvas);resize()
  canvas.setAttribute('aria-label',h.v.name+' · '+label+'. Drag to rotate. Scroll or pinch to zoom.')
  canvas.title='Drag to rotate · Scroll or pinch to zoom'
  return {label,dispose(){
    observer.disconnect();orbit.dispose()
    model.dispose();gpu.dispose();gpu.forceContextLoss()
  }}
}
