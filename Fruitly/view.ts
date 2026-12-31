import {coneDirection} from '../src/engine/fruitly/collection.js'
import {canSection} from '../src/engine/fruitly/release.js'
import * as T from 'three'
import {fitSpur} from './fitSpur.js'
import {flexibleLeaf,type LeafSway} from './sway.js'
import {ModelTurn,type Direction} from './turn.js'
import {flip,sectionLimit,planeGuide,presetDepth,sliceFromStroke,surfaceDepth,swipeInput,type Slice} from './slice.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import type {Frame} from '../src/engine/fruitly/index.js'
import {specimen,type Study} from '../src/render/fruitly/specimen.js'
import {surfaces,type Surfaces} from '../src/render/fruitly/surfaces.js'
import {direction,type Cut} from '../src/render/fruitly/cut.js'
export type Pose={direction:T.Vector3;zoom:number}
export type Lighting='studio'|'daylight'|'golden-hour'|'overcast'
export interface Input {frame:Frame;cuts:readonly Cut[]}
const initial=()=>new T.Vector3(.14,.105,1).normalize()
export const homePose=():Pose=>({direction:initial(),zoom:1})

// Ease on the same orbit as the controls. Wrap azimuth at the back of the
// specimen so even a start on the opposite side never crosses the subject.
export function orbitTo(from:Pose,to:Pose,t:number):Pose{
  if(t>=1)return to
  const a=new T.Spherical().setFromVector3(from.direction)
  const b=new T.Spherical().setFromVector3(to.direction)
  const turn=b.theta-a.theta,u=T.MathUtils.smoothstep(t,0,1)
  a.theta+=Math.atan2(Math.sin(turn),Math.cos(turn))*u
  a.phi+=(b.phi-a.phi)*u
  return {direction:new T.Vector3().setFromSpherical(a),zoom:from.zoom*(to.zoom/from.zoom)**u}
}

// Zoom is relative to each view's live fit. Keep a common orbit and
// accommodate both seasons even when their flowers open on different days.
export function lifecyclePose(frames:Frame[],section?:T.Vector3):Pose{
  const cherry=frames[0].h.v.kind==='cherry'
  if(section)return {direction:section,zoom:1}
  // Look up the long cherry stalk to keep the bud and leaves in shot,
  // then level out as the petals open and the fruit starts to hang.
  if(cherry){
    const stage=Math.max(...frames.map(f=>T.MathUtils.lerp(.5*f.open,1,Math.max(f.shed,f.wilt))))
    const rise=T.MathUtils.lerp(-.58,.1,stage)
    return {direction:new T.Vector3(.1,rise,1).normalize(),zoom:T.MathUtils.lerp(.82,1,stage)}
  }
  const bloom=Math.min(...frames.map(f=>f.open*(1-Math.max(f.shed,f.wilt))))
  return {direction:initial(),zoom:1-.22*bloom}
}

export class View {
  readonly canvas:HTMLCanvasElement
  readonly gpu:T.WebGLRenderer
  readonly camera=new T.PerspectiveCamera(28,1,.0001,200)
  readonly scene=new T.Scene()
  readonly controls:OrbitControls
  private readonly framing:HTMLElement
  private study?:Study
  private turn?:ModelTurn
  private blades?:ReturnType<typeof flexibleLeaf>[]
  private maps?:Surfaces
  private surfaceKey=''
  private key=''
  private ratio=0
  private length=1
  private readonly frameCenter=new T.Vector3()
  private readonly detailCenter=new T.Vector3()
  private changing=false
  private observer:ResizeObserver
  private disposed=false
  private readonly swipe:ReturnType<typeof swipeInput>
  private readonly guide=planeGuide()
  private readonly keyLight=new T.DirectionalLight()
  private readonly rim=new T.DirectionalLight()
  private readonly fill=new T.HemisphereLight(0xfffff7,0xe8d6c4,1.55)
  private showingPlane=false
  private offcut?:Study
  private flight=0
  private clock=0
  private breeze=0
  private input?:Input
  private pose=homePose()
  constructor(private host:HTMLElement,private sway:LeafSway,private sync:(p:Pose,from?:T.Vector3)=>void,private sliced:(slice:Slice|null)=>void){
    this.canvas=document.createElement('canvas')
    this.canvas.setAttribute('aria-label','Three-dimensional specimen. Drag to rotate and scroll to zoom.')
    this.canvas.tabIndex=0
    this.framing=host.querySelector<HTMLElement>('.framing')!
    host.append(this.canvas)
    const g=this.gpu=new T.WebGLRenderer({canvas:this.canvas,antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
    g.localClippingEnabled=true;g.setClearColor(0,0)
    g.shadowMap.type=T.PCFSoftShadowMap
    const key=this.keyLight,edge=this.rim
    key.position.set(-3,5,4);edge.position.set(2,2,-4)
    const front=new T.DirectionalLight(0xffebd4,.42)
    front.position.set(3,-1,2)
    this.scene.add(key,edge,front,this.fill,this.guide.group)
    this.guide.group.visible=false
    this.swipe=swipeInput(this.canvas,stroke=>{
      const s=this.study,f=this.input?.frame
      if(!s||!f||!canSection(f))return
      this.sliced(sliceFromStroke(this.camera,s.head,s.contact,s.cutRadius,stroke,this.input?.cuts,sectionLimit(f.h.v)))
    })
    this.lighting('studio',false)
    const controls=this.controls=new OrbitControls(this.camera,this.canvas)
    controls.addEventListener('start',()=>{
      if(this.turn||this.offcut){this.finishTurn();this.finishFlight();this.draw()}
    })
    controls.enablePan=false;controls.zoomSpeed=.85;controls.rotateSpeed=.67
    controls.addEventListener('change',()=>{
      if(this.changing||this.disposed)return
      const from=this.pose.direction
      this.pose={direction:this.camera.position.clone().sub(controls.target).normalize(),zoom:this.camera.position.distanceTo(controls.target)/this.length}
      this.focusZoom()
      sync(this.pose,from)
      if(!this.sway.active)this.draw()
    })
    this.canvas.addEventListener('keydown',e=>{
      if(e.defaultPrevented||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return
      const a=this.pose.direction,horizontal=e.key==='ArrowLeft'||e.key==='ArrowRight'
      if(e.key==='+'||e.key==='=')this.zoom(.84)
      else if(e.key==='-')this.zoom(1.2)
      else if(e.key==='ArrowUp'||e.key==='ArrowDown'||e.shiftKey&&horizontal){
        const axis=horizontal?new T.Vector3(0,1,0):new T.Vector3().crossVectors(this.camera.up,a).normalize()
        this.setPose({direction:a.clone().applyAxisAngle(axis,['ArrowDown','ArrowRight'].includes(e.key)?.18:-.18),zoom:this.pose.zoom})
        sync(this.pose,a)
      }else return
      e.preventDefault()
    })
    this.observer=new ResizeObserver(()=>{
      // The observer also fires on registration, after the first draw.
      const view=this.camera.view
      if(view&&view.width===host.clientWidth&&view.height===host.clientHeight&&
        view.fullHeight===this.framing.clientHeight&&view.offsetY===-this.framing.offsetTop&&
        this.gpu.getPixelRatio()===Math.min(devicePixelRatio,1.8))return
      this.refit()
    })
    this.observer.observe(host)
    this.observer.observe(this.framing)
  }
  lighting(style:Lighting,light:boolean){
    const [color,main,rim,fill,x,y,z]={
      studio:[0xfff4e4,2.26,2.1,1.55,-3,5,4],
      daylight:[0xfffdf4,2.88,1.5,1.69,4,6,4],
      'golden-hour':[0xffc18a,3.36,2.72,1.14,-6,1.8,2],
      overcast:[0xd9eeff,.99,.56,2.5,-1,4,5]
    }[style]
    this.guide.theme(light)
    this.keyLight.color.set(color);this.keyLight.intensity=main;this.keyLight.position.set(x,y,z)
    this.rim.color.set(style==='golden-hour'?0xffab50:0xfff3d8);this.rim.intensity=rim
    this.fill.intensity=fill
    if(this.input)this.draw()
  }
  arm(on:boolean){
    this.swipe.arm(on&&canSection(this.input?.frame))
    if(on&&this.offcut){this.finishFlight();this.draw()}
  }
  showGuide(on:boolean,redraw=true){
    if(this.showingPlane===on)return
    this.showingPlane=on;if(redraw)this.draw()
  }
  private finishFlight(){
    cancelAnimationFrame(this.flight)
    this.offcut?.dispose();this.offcut=undefined
  }
  separate(slice:Slice){
    const f=this.input?.frame,study=this.study
    if(!study||!f||!canSection(f)||!this.maps||matchMedia('(prefers-reduced-motion: reduce)').matches)return
    this.finishFlight()
    // The offcut comes from the same remaining piece. Only the newest
    // plane faces the other way.
    const cuts=[...this.input!.cuts.slice(0,-1),flip(slice.cut)]
    const piece=specimen(f,this.maps,cuts,true)
    this.offcut=piece
    this.scene.add(piece.root)
    // Roll the detached piece about the actual section, including shallow cuts.
    const pivot=study.head.localToWorld(direction(slice.cut).multiplyScalar(slice.cut.depth*study.cutRadius))
    const origin=study.root.position.clone().sub(pivot),base=study.root.quaternion.clone()
    const spin=new T.Quaternion(),axis=slice.axis.clone()
    const outward=direction(slice.cut).applyQuaternion(study.head.getWorldQuaternion(new T.Quaternion()))
    const down=new T.Vector3(0,-1,0).applyQuaternion(this.camera.quaternion)
    const right=new T.Vector3(1,0,0).applyQuaternion(this.camera.quaternion)
    const toward=new T.Vector3(0,0,1).applyQuaternion(this.camera.quaternion)
    const side=outward.dot(right)>=0?1:-1
    // Open a gap perpendicular to the stroke before the offcut tumbles.
    // The retained edge and camera stay exactly where the swipe was made.
    const roll=axis.clone().cross(outward).dot(toward)>0?-1:1
    outward.projectOnPlane(toward).normalize()
    const span=2*Math.tan(this.camera.fov*Math.PI/360)*this.length*this.pose.zoom
    const size=Math.max(study.cutRadius*.002,span*.21)
    const start=performance.now()
    const move=(ms:number)=>{
      const t=Math.max(0,(ms-start)/1000)
      if(t>.7){this.finishFlight();this.draw();return}
      const fall=Math.max(0,t-.065)
      spin.setFromAxisAngle(axis,roll*fall*5.9)
      piece.root.quaternion.copy(base).premultiply(spin)
      piece.root.position.copy(origin).applyQuaternion(spin).add(pivot)
        .addScaledVector(outward,1.9*size*t)
        .addScaledVector(right,side*span*fall*.94)
        .addScaledVector(down,span*(5.5*fall*fall-.69*fall))
      piece.updateCut();this.draw()
      this.flight=requestAnimationFrame(move)
    }
    move(start)
  }
  private restoreLeaves(){
    this.blades?.forEach(blade=>blade.restore())
    this.blades=undefined
  }
  get turning(){return !!this.turn}
  finishTurn(){
    this.turn?.dispose()
    this.turn=undefined
  }
  advanceTurn(dt:number,reduce:boolean){
    if(this.turn&&(reduce||this.turn.advance(dt)))this.finishTurn()
  }
  draw(){
    if(this.disposed||!this.study||!this.input)return
    this.ruler()
    this.study.updateCut()
    if(this.turn){
      const current={study:this.study,frame:this.input.frame,camera:this.camera,target:this.controls.target}
      this.turn.draw(current,(study,camera,frame)=>{
        if(study===current.study)return this.paint(study,camera,frame)
        current.study.root.visible=false
        this.scene.add(study.root)
        this.paint(study,camera,frame)
        study.root.removeFromParent()
        current.study.root.visible=true
      })
      return
    }
    if(this.sway.active&&this.study.leafLength){
      this.blades??=this.study.root.getObjectsByProperty('name','Leaf').flatMap(mesh=>
        mesh instanceof T.Mesh?[flexibleLeaf(mesh)]:[])
      for(const blade of this.blades)blade.flex(this.sway.bend,this.controls.target)
    }else if(this.blades)this.restoreLeaves()
    this.paint(this.study,this.camera,this.input.frame)
  }
  private paint(study:Study,c:T.PerspectiveCamera,frame:Frame){
    const cut=this.input?.cuts.at(-1)
    this.guide.group.visible=this.showingPlane&&!!cut&&canSection(frame)
    if(this.guide.group.visible)this.guide.place(study.head,study.cutRadius,cut!,!frame.releaseView&&frame.h.v.profile?frame.h.aspect:1)
    this.gpu.render(this.scene,c)
  }
  // Ease the orbit pivot from the framed specimen to the fruit as it
  // fills the viewport. A wheel or pinch also needs to translate the eye.
  private focusZoom(){
    const t=1-T.MathUtils.smoothstep(this.pose.zoom,.38,.88)
    const target=this.frameCenter.clone().lerp(this.detailCenter,t)
    this.camera.position.add(target).sub(this.controls.target)
    this.controls.target.copy(target)
  }
  private position(){
    this.changing=true
    const target=this.controls.target
    this.camera.near=Math.max(.00001,this.length*.002)
    this.camera.far=Math.max(100,this.length*40)
    this.focusZoom()
    this.camera.position.copy(target).addScaledVector(this.pose.direction,this.length*this.pose.zoom)
    this.camera.updateProjectionMatrix()
    this.controls.minDistance=this.length*.18;this.controls.maxDistance=this.length*4
    this.controls.update()
    this.changing=false
  }
  get releasedSpanMm(){return this.study?.freed?.span}
  get orientation():Pose{return {direction:this.pose.direction.clone(),zoom:this.pose.zoom}}
  setPose(p:Pose){
    this.finishTurn()
    this.pose={...p,direction:p.direction.clone()};this.position()
    if(!this.sway.active)this.draw()
  }
  look(d=initial(),zoom=1){this.setPose({direction:d.normalize(),zoom});this.sync(this.pose)}
  stemTilt(rotation:number){return this.study?.stemTilt(rotation)??0}
  presetDepth(target:Cut,previous:readonly Cut[]){
    if(!this.study||!canSection(this.input?.frame))return 0
    return presetDepth(this.study.contact,this.study.cutRadius,target,previous)
  }
  outerDepth(cut:Cut){
    if(!this.study||!canSection(this.input?.frame))return 0
    return surfaceDepth(this.study.root,this.study.head,this.study.cutRadius,cut)
  }
  get eye(){
    return this.study?this.study.head.worldToLocal(this.camera.position.clone()).normalize():this.pose.direction.clone()
  }
  // Signed distance from the eye to the plane, relative to viewing distance.
  facing(cut:Cut){
    if(!this.study||!canSection(this.input?.frame))return 1
    const eye=this.study.head.worldToLocal(this.camera.position.clone())
    return (direction(cut).dot(eye)-cut.depth*this.study.cutRadius)/eye.length()
  }
  cutDirection(cut:Cut){
    return this.study?direction(cut).applyQuaternion(this.study.head.getWorldQuaternion(new T.Quaternion())):initial()
  }
  focusCut(cut:Cut){this.look(this.cutDirection(cut),this.pose.zoom)}
  zoom(n:number){this.setPose({...this.pose,zoom:T.MathUtils.clamp(this.pose.zoom*n,.18,4)});this.sync(this.pose)}
  display(input:Input,pose?:Pose|Cut,direction?:Direction){
    const prior=this.input
    this.input=input
    if(this.disposed)return
    if(pose&&'direction' in pose)this.pose=pose
    const {frame:f,cuts}=input
    const w=this.host.clientWidth,b=this.host.clientHeight,fitHeight=this.framing.clientHeight
    if(!w||!b||!fitHeight)return
    const pixel=Math.min(devicePixelRatio,1.8)
    if(this.canvas.width!==Math.floor(w*pixel)||this.canvas.height!==Math.floor(b*pixel)){
      this.finishTurn()
      direction=undefined
      this.gpu.setPixelRatio(pixel);this.gpu.setSize(w,b,false)
    }
    // Fit between the controls, then extend that projection to both screen
    // edges. The same projection drives swipe cuts and zoom.
    this.camera.setViewOffset(w,fitHeight,0,-this.framing.offsetTop,w,b)
    // A lost specimen stops changing at abscission. Weather and the other season keep advancing.
    const modelDay=f.fallen&&f.h.dropped?f.h.end:f.day
    const surfaceKey=f.h.v.key+':'+f.h.skinSeed
    const k=[surfaceKey,modelDay,f.releaseView?.t,cuts.length].join(':')
    let old:Study|undefined
    if(k!==this.key||!this.study||prior?.frame.h!==f.h){
      const interrupted=!!this.turn
      this.finishTurn()
      this.finishFlight()
      this.restoreLeaves()
      old=this.study;old?.root.removeFromParent()
      if(surfaceKey!==this.surfaceKey||!this.maps){
        let outgoing
        if(direction&&old&&this.maps&&prior){
          if(!interrupted){
            outgoing={study:old,maps:this.maps,frame:prior.frame,camera:this.camera.clone(),target:this.controls.target.clone()}
            old=undefined
          }
          this.turn=new ModelTurn(this.gpu,direction,outgoing)
        }
        if(!outgoing)this.maps?.dispose()
        this.maps=surfaces(f.h);this.surfaceKey=surfaceKey
      }
      this.study=specimen(f,this.maps,cuts,true)
      this.key=k
      this.scene.add(this.study.root)
    }else if(cuts.some((cut,i)=>cut!==prior?.cuts[i])){
      this.finishTurn()
      this.finishFlight()
      this.restoreLeaves()
      this.study.moveCut!(cuts)
      // Plane edits never refit the camera.
      this.draw()
      return
    }
    const study=this.study
    const target=new T.Vector3()
    let fit=study.span
    // An upright terminal spike carries its stalk below the seed chambers.
    const upright=coneDirection[f.h.v.kind]==='upright'||f.h.v.kind==='banksia',vertical=upright?-1:1
    study.root.rotation.z=(upright?Math.PI:0)-.12+this.breeze*Math.sin(this.clock)*.024
    // Resolve the section's bearing on the finished specimen before fitting the camera.
    if(pose&&'tilt' in pose)this.pose={direction:this.cutDirection(pose).normalize(),zoom:1}
    if(!study.visible)target.set(.002,0,0)
    else{
      target.copy(study.center())
      const context=1-(f.releaseView?.focus??0)
      // The dry cherry flower is much smaller than its stalk. Follow
      // the shrinking bloom so the cause of the loss stays legible.
      const dry=f.h.v.kind==='cherry'&&f.h.end<f.h.set?f.wilt:0
      const toStem=(study.leafLength*.49-target.y*vertical)*context*(1-.31*dry)
      fit=Math.max(fit,(toStem+study.span*.5)/1.42)
      target.y+=vertical*context*Math.max(study.span*.104,toStem-fit*.735)
      target.x+=vertical*context*study.span*.026
    }
    const span=study.visible?fit*1.61:.086
    const tangent=Math.tan(this.camera.fov*Math.PI/360)
    this.length=span/(2*tangent)*Math.max(1,1/this.camera.aspect)
    // A diagonal twig may exceed the fruit's own horizontal span in a
    // narrow pane. Keep the orbit pivot and user zoom, fading this extra
    // allowance as the detached specimen leaves its supporting branch.
    if(study.visible&&study.spurWeight&&this.camera.aspect<1.55){
      const room=fitSpur(study.root,target,this.pose.direction,tangent*this.camera.aspect)
      const narrow=1-T.MathUtils.smoothstep(this.camera.aspect,1.32,1.55)
      this.length+=Math.max(0,room-this.length)*narrow*study.spurWeight*(1-(f.releaseView?.focus??0))
    }
    this.frameCenter.copy(target)
    this.detailCenter.copy(study.visible?study.center():target)
    this.position();this.draw()
    old?.dispose()
  }
  private ruler(){
    const ratio=2*Math.tan(this.camera.fov*Math.PI/360)*this.length*this.pose.zoom/Math.max(1,this.framing.clientHeight)
    if(ratio===this.ratio)return
    this.ratio=ratio
    const units=this.ratio*65
    const scale=[.0005,.001,.002,.005,.01,.02,.05,.1,.2,.5,1,2,5,10,20].filter(x=>x<=units).pop()??.0005
    const ruler=this.host.querySelector<HTMLElement>('.scale')!
    ruler.style.width=scale/this.ratio+'px'
    const label=scale>=1?scale+' m':String(+(1000*scale).toFixed(1))+' mm'
    if(ruler.textContent!==label)ruler.textContent=label
  }
  wind(time:number,strength:number,redraw=true){
    this.clock=time;this.breeze=strength
    if(redraw)this.refit()
  }
  refit(pose?:Pose){
    if(this.input)this.display(this.input,pose)
  }
  async glb(info:Record<string,unknown>){
    if(!this.input||!this.study)throw Error('Wait for the specimen to load')
    const {frame}=this.input
    const g=new T.Group();g.userData=info
    // Regenerate the complete, uncut surface. No section-only shaders or planes
    // should be serialized, including the hidden side of the stalk.
    const intact=specimen(frame,this.maps!,null,true,1,true,false)
    // A valve or follicle can be the first solid. Only replace the
    // procedural skin's pigment with the portable, baked color map.
    for(const {mesh} of intact.tissues){
      if(mesh.material.map===this.maps!.body.pigment)mesh.material.map=this.maps!.body.color
    }
    intact.root.rotation.copy(this.study.root.rotation)
    try{
      g.add(intact.root)
      const {GLTFExporter}=await import('three/addons/exporters/GLTFExporter.js')
      return new Blob([await new GLTFExporter().parseAsync(g,{binary:true}) as ArrayBuffer],{type:'model/gltf-binary'})
    }finally{intact.dispose()}
  }
  dispose(){
    if(this.disposed)return
    this.finishTurn()
    this.finishFlight();this.guide.dispose();this.swipe.dispose()
    this.disposed=true;this.observer.disconnect();this.controls.dispose()
    this.study?.dispose();this.maps?.dispose();this.gpu.dispose();this.gpu.forceContextLoss();this.canvas.remove()
  }
}
