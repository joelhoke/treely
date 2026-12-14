/// <reference types="@webgpu/types" preserve="true" />
import * as T from 'three'
import {dispersal,type ReplayFrame} from './dispersal.js'
import {macroLens} from './macro.js'
import {preloadShoots} from './bakes.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { plant, bakeWood, type Plant } from './plants.js'
import {terrarium,casePose} from './terrarium.js'
import { environment,meadowGeometry,lights,type Lighting } from './world.js'
import {getSpecies,smooth, mix, reproductiveState, replayParent, seasonName, type BloomRenewal, type Specimen, type DispersalPacing } from '../engine/index.js'
export { lights, type Lighting }

interface CameraPose {eye:T.Vector3,target:T.Vector3}

export type Setting='terrarium'|'habitat'
export interface DrawOptions {
  /** The atlas uses the display case. Embedders retain their outdoor default. */
  setting?:Setting
  lighting?:Lighting
  azimuth?:number
  time?:number
  wind?:number
  foliage?:boolean
  /** Show flowers, fruit and their supporting shoots independently of the leaves. */
  reproductive?:boolean
  selected?:number
  order?:number
  autoFrame?:boolean
  quality?:number
  transparent?:boolean
  litter?:boolean
  /** Horizontal shift in fractions of the viewport, positive to the left. */
  panelShift?:number
  /** Vertical shift in fractions of the viewport, positive upwards. */
  panelLift?:number
  /** Optional mature-to-seed replay, normalized from 0 to 1. */
  dispersal?:number
  /** Match the clock passed to replayTiming. Defaults to physical time. */
  dispersalPacing?:DispersalPacing
  /** Keep the camera on the persistent reproductive site while it develops. */
  reproductiveFocus?:boolean
  /** Pose the tracked fruit during the transition to the next bloom. */
  renewal?:BloomRenewal
  /** Keep the camera on the lower trunk. */
  barkFocus?:boolean
  /** Travel from a saved pose to a fixed destination or the current live framing. */
  focusTravel?:CameraPose & {progress:number,to?:CameraPose}
  /** Advance from 0 to 1 for a quarter-turn dissolve, or use 0 for a straight fade. */
  speciesTurn?:{direction:-1|0|1,progress:number}
}
export function createTreeRenderer(canvas:HTMLCanvasElement,{interactive=false, compact=false,dispersalPacing='physical',preloadSpecies}:
  {interactive?:boolean,compact?:boolean,dispersalPacing?:DispersalPacing,preloadSpecies?:string}={}) {
  let disposed=false
  const ready=preloadShoots(preloadSpecies===undefined?undefined:getSpecies(preloadSpecies).form)
  async function whenReady(){
    await ready
    while(!disposed&&shape){
      const current=shape,environment=world
      await Promise.all([current.ready,environment.ready])
      if(current===shape&&environment===world)return
    }
  }
  const gpu=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance',preserveDrawingBuffer:true})
  gpu.shadowMap.enabled=true
  gpu.shadowMap.type=T.PCFSoftShadowMap
  gpu.shadowMap.autoUpdate=false
  const camera=new T.PerspectiveCamera(32,1,.01,400),lens=macroLens(compact)
  // The seeded meadow stays identical through a species turn.
  let blades:T.BufferGeometry|undefined
  let setting:Setting|undefined,scene=new T.Scene()
  const buildWorld=()=>setting==='terrarium'?terrarium(scene,compact):
    environment(scene,compact,blades??=meadowGeometry(compact))
  let world:ReturnType<typeof buildWorld>
  let film:ReturnType<typeof dispersal>|undefined
  let passing:ReplayFrame|undefined
  let approach:(CameraPose & {close:boolean})|undefined
  const openingBounds=new T.Box3(),openingFocus=new T.Vector2()
  const sphere=new T.Sphere(),axis=new T.Vector3()
  let shape:Plant|undefined,last:Specimen|undefined,options:DrawOptions={},manual=false
  let pickMesh:T.Mesh|undefined, currentShadow=-Infinity
  const pivot=new T.Vector3()
  const orbit=interactive?new OrbitControls(camera,canvas):null
  if(orbit) {
    orbit.maxPolarAngle=Math.PI*.537
    orbit.enableDamping=true
    orbit.dampingFactor=.14
    orbit.zoomToCursor=true
    orbit.screenSpacePanning=true
    orbit.addEventListener('start',()=>{manual=true})
  }
  const front=()=>setting==='terrarium'?.315:0
  let scale=1,bearing=0,barkRadius=0
  const up=new T.Vector3(0,1,0)
  let outgoing:{
    scene:T.Scene,world:typeof world,shape:Plant,camera:T.PerspectiveCamera,
    target:T.Vector3,offset:T.Vector3,angle:number,opacity:number,blur:number,focus?:T.Vector2
    incoming?:T.Vector3
  }|undefined
  function finishTurn(){
    if(!outgoing)return
    outgoing.shape.dispose()
    outgoing.world.dispose()
    outgoing=undefined
  }
  function startTurn(previous:Plant){
    // Both trees keep their own lighting, ground, depth and shadows. Fade
    // the complete passes so overlapping leaves never show internal layers.
    const target=(orbit?.target??pivot).clone()
    const offset=camera.position.clone().sub(target)
    const radius=options.reproductiveFocus?previous.organ.span*.62:options.barkFocus?barkRadius*1.3:0
    const distance=offset.length()
    outgoing={scene,world,shape:previous,camera:camera.clone(),target,offset,
      angle:Math.atan2(offset.x,offset.z),opacity:1,blur:radius?.8:0,
      focus:radius?new T.Vector2(distance-radius,distance+radius):undefined}
    scene=new T.Scene()
    world=buildWorld()
  }
  function extent(s:Specimen){
    const o=s.model.species.origin
    return Math.max(s.height,s.seedling.length*(o.kind==='samara'?3.8:1.4),.001)
  }
  const growingEye=new T.Vector3(),growingTarget=new T.Vector3()
  function setFrame(s:Specimen,shift=0,lift=0,angle=0) {
    const h=s.height,w=s.spread
    const {form,origin}=s.model.species
    const m=s.maturity,l=s.seedling.length
    const early=1-smooth((m-.145)/.14)
    const span=l*(origin.kind==='samara'?4.3:origin.kind==='wing'?2.92:origin.kind==='cotton'?2.37:origin.kind==='double'?2.25:1.5)
    const headroom=(form==='mangrove'?.49:1)*early*(s.seedling.open*Math.min(.047,5.9*l)+l*.96)
    const edge=Math.max(-s.bounds[0][0],s.bounds[1][0])
    const reach=Math.max(-s.bounds[0][2],s.bounds[1][2])
    const top=Math.max(h+.025*(1-early),h*(form==='palm'?1.07:1.047),h*.99+reach*.21,h*.97+s.bounds[1][2]*.291,h+headroom)
    const fill=.55-.177*smooth((m-.165)/.116)+.33*smooth((m-.23)/.75)
    // A side panel shifts the projection and reduces usable horizontal
    // space. Account for both when framing a broad or asymmetric crown.
    const room=Math.max(.46,1-2*Math.abs(shift))
    const ratio=(form==='flamboyant'?.732:compact?.84:.782)*room
    const vertical=Math.max(.25,1-2*Math.abs(lift))
    const shorter=Math.min(vertical,camera.aspect*room)
    const radius=angle?Math.hypot(edge*Math.cos(angle),reach*Math.sin(angle)):edge
    const visible=Math.max(top/(fill*vertical),Math.max(w,radius*1.87)/(camera.aspect*ratio*(.63+.37*smooth((m-.17)/.73))),
      span*(1.57+early*.07)/shorter,
      2.18*headroom/shorter)
    const distance=visible/(2*Math.tan(camera.fov*Math.PI/360))
    const sweep=angle+.52*(1-smooth(m/.93))-.32*Math.sin(m*Math.PI)
    const tidal=origin.route==='propagule'
    const elevation=mix(tidal?.32:.112,setting==='terrarium'?.084:-.092,smooth(m/.52))+.038*Math.sin(2*Math.PI*m)
    const startX=origin.route==='propagule'?0:origin.kind==='samara'?-1.71:-.46
    pivot.set(l*startX*(1-smooth(m/.12)),top*(compact?.45:.487),0)
    if(tidal)pivot.y=mix(s.seedling.water+.009+.049*s.seedling.rise,pivot.y,smooth((m-.12)/.116))
    camera.position.set(pivot.x+distance*Math.sin(sweep),pivot.y+distance*elevation,distance*Math.cos(sweep))
    if(setting==='terrarium'&&m>.4){
      // Start at soil level. Let the full, fixed case come into the frame
      // only as the sapling begins to occupy it.
      const reveal=smooth((m-.4)/.55)
      growingEye.copy(camera.position);growingTarget.copy(pivot)
      casePose(s.model,camera,pivot,angle,shift,lift)
      camera.position.lerpVectors(growingEye,camera.position,reveal)
      pivot.lerpVectors(growingTarget,pivot,reveal)
    }
    camera.lookAt(pivot)
    if(orbit)orbit.target.copy(pivot)
  }
  function reset(){
    manual=false;bearing=front()
    finishTurn()
    if(last)setFrame(last,0,0,bearing)
    orbit?.update()
  }
  function moveCamera({eye,target,progress,to}:NonNullable<DrawOptions['focusTravel']>){
    if(to){
      camera.position.copy(to.eye)
      pivot.copy(to.target)
    }
    const t=smooth(progress)
    const start=new T.Spherical().setFromVector3(axis.subVectors(eye,target))
    const end=new T.Spherical().setFromVector3(axis.subVectors(camera.position,pivot))
    const travel=pivot.distanceTo(target)
    const inward=start.radius>Math.max(3*end.radius,travel)
    const outward=end.radius>Math.max(3*start.radius,travel)
    // A logarithmic dolly works in both directions, from a whole tree down
    // to a single flower. Clear the branches between nearby details.
    const distance=inward||outward?Math.exp(mix(Math.log(start.radius),Math.log(end.radius),t)):
      mix(start.radius,end.radius,t)+.36*travel*Math.sin(Math.PI*t)
    const aim=inward||outward?(distance-end.radius)/(start.radius-end.radius):1-t
    pivot.lerp(target,aim)
    const yaw=end.theta-start.theta
    const turn=inward?smooth(progress*1.9):outward?1-smooth((1-progress)*1.9):t
    camera.position.setFromSphericalCoords(distance,mix(start.phi,end.phi,turn),
      start.theta+Math.atan2(Math.sin(yaw),Math.cos(yaw))*turn).add(pivot)
    orbit?.target.copy(pivot)
    camera.lookAt(pivot)
  }
  function resize(width:number,height:number,ratio=1){
    if(canvas.width===Math.floor(width*ratio)&&canvas.height===Math.floor(height*ratio)&&camera.aspect===width/height&&gpu.getPixelRatio()===ratio)return
    gpu.setPixelRatio(ratio)
    gpu.setSize(width,height,false)
    camera.aspect=width/height
    camera.updateProjectionMatrix()
  }
  function draw(s:Specimen,opts:DrawOptions={}) {
    const changed=last?.model!==s.model
    const shot=opts.dispersal
    const turn=shot===undefined&&!opts.transparent?opts.speciesTurn:undefined
    const pacing=opts.dispersalPacing??dispersalPacing
    if(shot!==undefined&&(!Number.isFinite(shot)||shot<0||shot>1||s.maturity!==1))
      throw RangeError('Dispersal requires a mature specimen and a fraction from 0 to 1')
    if(film&&(changed||shot===undefined||film.timing.dispersalPacing!==pacing)){
      if(approach&&orbit&&opts.autoFrame===false){
        // Resume the user's orbit at the scale of the new growth frame.
        camera.position.copy(approach.eye)
        orbit.target.copy(approach.target)
      }
      film.dispose();film=undefined;manual=false;approach=undefined;bearing=front()
    }
    if(orbit)orbit.enabled=shot===undefined
    const nextSetting=opts.setting??'habitat'
    const swapped=nextSetting!==setting
    if(swapped){
      finishTurn()
      world?.dispose()
      setting=nextSetting
      world=buildWorld()
      bearing=front()
    }
    const key=opts.lighting??(setting==='terrarium'?'studio':'golden-hour'),time=opts.time??0
    const width=canvas.clientWidth||canvas.width,height=canvas.clientHeight||canvas.height
    resize(width,height,opts.quality??1)
    if(!turn)finishTurn()
    if(changed){
      bearing=front()
      if(shape&&turn&&outgoing&&outgoing.opacity>.5){
        // A fast second step should start from the tree still in view.
        scene.remove(shape.group);shape.dispose()
        outgoing.offset.subVectors(outgoing.camera.position,outgoing.target)
        outgoing.angle=Math.atan2(outgoing.offset.x,outgoing.offset.z)
        outgoing.incoming=undefined
      }else if(shape){
        finishTurn()
        if(turn&&!swapped)startTurn(shape)
        else{scene.remove(shape.group);shape.dispose()}
      }
      shape=plant(s.model,compact)
      scene.add(shape.group)
      manual=false
    }
    // An interactive caller can explicitly retain its orbit across a
    // specimen change. Otherwise OrbitControls owns the framing mode.
    if(orbit&&shot===undefined&&opts.autoFrame!==undefined)manual=!opts.autoFrame
    let angle=bearing
    if(outgoing&&turn){
      const t=smooth(turn.progress)
      const delta=turn.direction*Math.PI/2
      bearing=outgoing.angle+delta
      angle=outgoing.angle+delta*t
      const old=outgoing.camera
      old.position.copy(outgoing.offset).applyAxisAngle(up,delta*t*(manual?.5:1)).add(outgoing.target)
      old.lookAt(outgoing.target)
      outgoing.opacity=1-smooth((turn.progress-.12)/.76)
    }
    if(changed||last!==s||opts.order!==options.order){
      pickMesh?.geometry.dispose()
      pickMesh=undefined
    }
    const h=extent(s)
    scale=h
    passing=undefined
    const parent=shot===undefined?s:replayParent(s,shot)
    shape!.update(parent,time,opts.foliage??true,shot===undefined?opts.wind??1:0,opts.order??-1,opts.selected??-1,opts.quality,opts.litter??!opts.transparent,shot===undefined?opts.reproductive:true,opts.renewal)
    const room=Math.max(.25,Math.min(1-2*Math.abs(opts.panelLift??0),camera.aspect*(1-2*Math.abs(opts.panelShift??0))))
    if(shot!==undefined){
      if(!film){
        // Begin at the live orbit, including any pan. A tracked flower is
        // already at the release site, whereas a free orbit must travel to it.
        if(!changed&&last&&(manual||options.panelShift||options.panelLift||options.focusTravel)){
          const ratio=h/extent(last)
          approach={eye:camera.position.clone().multiplyScalar(ratio),target:(orbit?.target??pivot).clone().multiplyScalar(ratio),
            close:!!options.reproductiveFocus&&!options.focusTravel}
        }
        manual=false
        film=dispersal(shape!,s,pacing);scene.add(film.group)
      }
      setFrame(film.seed,0,0,front())
      const eye=camera.position.clone(),aim=pivot.clone()
      if(approach){
        if(opts.autoFrame===false){
          const ratio=extent(film.seed)/h
          eye.copy(approach.eye).multiplyScalar(ratio)
          aim.copy(approach.target).multiplyScalar(ratio)
        }
        pivot.copy(approach.target)
        const offset=axis.subVectors(approach.eye,pivot)
        const yaw=Math.atan2(offset.x,offset.z)
        camera.position.copy(offset.applyAxisAngle(up,-yaw*smooth(shot/.3))).add(pivot)
      }
      else setFrame(s,0,0,bearing*(1-smooth(shot/.22)))
      passing=film.move(shot,camera,pivot,eye,aim,approach?.close)
    }else if(opts.barkFocus&&s.active)frameBark(s,room)
    else if(opts.reproductiveFocus&&shape!.organ.group.visible)frameOrgan(room)
    else if(!manual && opts.autoFrame!==false)setFrame(s,opts.panelShift,opts.panelLift,angle)
    else if(manual&&last&&s!==last&&orbit) {
      // Transfer pan and zoom in tree-relative units, including across species.
      const ratio=h/extent(last)
      camera.position.multiplyScalar(ratio)
      orbit.target.multiplyScalar(ratio)
    }
    if(manual&&orbit&&outgoing&&turn&&turn.direction){
      // Split the quarter turn around the dissolve so the incoming tree
      // lands at the user's chosen bearing, elevation and distance.
      outgoing.incoming??=camera.position.clone().sub(orbit.target)
      camera.position.copy(outgoing.incoming)
        .applyAxisAngle(up,turn.direction*Math.PI/4*(smooth(turn.progress)-1)).add(orbit.target)
    }
    if(opts.focusTravel&&shot===undefined)moveCamera(opts.focusTravel)
    const lift=opts.panelLift??(opts.reproductiveFocus&&camera.aspect<.98&&!opts.panelShift?.194:0)
    if(opts.panelShift||lift)camera.setViewOffset(width,height,(opts.panelShift??0)*width,lift*height,width,height)
    else if(camera.view?.enabled)camera.clearViewOffset()
    // A wide case on a tall screen can sit beyond the default zoom limit.
    // Keep its fitted distance available when the first pinch starts.
    const maxDistance=setting==='terrarium'&&shot===undefined&&orbit?
      Math.max(12*h,manual&&!changed&&!swapped?orbit.maxDistance:1.5*camera.position.distanceTo(orbit.target)):12*h
    camera.near=Math.max(.000001,shot===undefined?h*.002:camera.position.distanceTo(pivot)*.0015)
    camera.far=Math.max(s.model.species.height*33,h*60,2*maxDistance)
    camera.updateProjectionMatrix()
    if(orbit&&shot===undefined) {
      orbit.maxPolarAngle=Math.acos(-Math.max(.01,Math.min(.98,orbit.target.y*.94/Math.max(camera.position.distanceTo(orbit.target),.01))))
      orbit.minDistance=.005*h;orbit.maxDistance=maxDistance;orbit.update()
    }
    const transition=film&&passing?{seed:film.seed,...passing}:undefined
    world.set(key,opts.azimuth??lights[key].angle,s,transition?mix(h,extent(transition.seed),transition.environment):h,time,transition,
      opts.transparent?0:camera.position.distanceTo(orbit?.enabled?orbit.target:pivot),camera.position.y)
    if(changed||swapped){
      const current=shape!,currentWorld=world
      Promise.all([current.ready,world.ready]).then(()=>{
        if(!disposed&&currentWorld===world&&current===shape&&last){gpu.shadowMap.needsUpdate=true;render()}
      })
    }
    world.sky.visible=world.terrain.visible=!opts.transparent
    if(swapped||changed||last!==s||shot!==options.dispersal||opts.azimuth!==options.azimuth||key!==options.lighting||opts.order!==options.order||opts.foliage!==options.foliage||opts.reproductive!==options.reproductive||
      opts.renewal!==options.renewal||opts.wind!==options.wind||Math.abs(time-currentShadow)>.22) {
      gpu.shadowMap.needsUpdate=true
      currentShadow=time
    }
    last=s;options={...opts,lighting:key}
    render()
    return canvas
  }
  function render(){
    renderCurrent()
    if(outgoing&&outgoing.opacity>0){
      const previous=outgoing
      previous.world.reflect(gpu,previous.camera)
      lens.render(gpu,previous.scene,previous.camera,previous.offset.length(),previous.blur,previous.focus,previous.opacity)
    }
  }
  function renderCurrent(){
    world.reflect(gpu,camera)
    const blur=last&&!manual&&!options.transparent&&(setting==='terrarium'||options.lighting!=='studio')?1-smooth((last.maturity-.125)/.223):0
    const target=manual&&orbit?orbit.target:pivot
    const distance=camera.position.distanceTo(target)
    const detail=manual&&last&&(options.barkFocus||last.model.species.display)&&!options.transparent?.74*(1-smooth((distance/scale-.11)/.25)):0
    const study=!!(options.reproductiveFocus&&shape?.organ.group.visible)
    const amount=Math.max(blur,passing?.blur??0,study?.82*smooth((.65-distance/scale)/.38):detail)
    let focus=passing?.focus
    if(study&&shape){
      const r=shape.organ.span*.62
      focus=openingFocus.set(distance-r,distance+r)
    }else if(options.barkFocus){
      // The orbit target is on the trunk axis. Keep the facing bark sharp.
      focus=openingFocus.set(distance-barkRadius*1.3,distance)
    }
    if(!passing&&!study&&blur&&last&&last.maturity<.14&&shape){
      shape.sprout.shell.updateWorldMatrix(true,false)
      openingBounds.setFromObject(shape.sprout.shell,true).getBoundingSphere(sphere)
      const depth=sphere.center.sub(camera.position).dot(camera.getWorldDirection(axis))
      const hold=1-smooth((last.maturity-.035)/.105)
      focus=openingFocus.set(mix(distance,depth-sphere.radius,hold),mix(distance,depth+sphere.radius,hold))
    }
    if(amount<=.002){gpu.render(scene,camera);return}
    // The tracked flower is separate. Swap only the out-of-focus canopy
    // during this pass, keeping the normal mesh for export and comparisons.
    const tracked=shape&&target.distanceToSquared(shape.organ.aim)<shape.organ.span**2
    const background=(study||manual&&tracked)&&amount>.62?shape?.display:undefined
    background?.defocus(true)
    try{lens.render(gpu,scene,camera,distance,amount,focus)}
    finally{background?.defocus(false)}
    // Blend a clean view from the SAME camera over the complete parent
    // pass. The trunk, alpha-tested leaves, shadows and water reflections
    // then fade as one, without making the seed or fruit translucent.
    if(film&&passing&&last&&passing.parentOpacity>0&&passing.parentOpacity<1){
      film.showParent(false)
      try{
        world.shadowBounds(extent(film.seed),film.seed.spread)
        gpu.shadowMap.needsUpdate=true
        world.reflect(gpu,camera)
        lens.render(gpu,scene,camera,distance,amount,focus,1-passing.parentOpacity)
      }finally{
        film.showParent(true)
        world.shadowBounds(last.height,last.spread,passing.worldOffset)
        gpu.shadowMap.needsUpdate=true
      }
    }
  }
  // Four views of one skeleton. Reuse the existing context, camera and
  // buffers without changing the user's orbit, playback or canvas size.
  function compareSeasons(stages:readonly number[],cards:HTMLCanvasElement[]){
    if(!last||!shape||!cards.length)return
    const s=last,previous=options,oldSky=world.sky.visible,oldLand=world.terrain.visible
    const cardCamera=camera.clone()
    const w=cards[0].width,h=cards[0].height
    const rt=new T.WebGLRenderTarget(w,h,{samples:compact?0:4,colorSpace:T.SRGBColorSpace})
    const pixels=new Uint8Array(w*h*4)
    const height=Math.max(.01,s.height)
    const span=Math.max(height*1.38,s.spread*1.46*h/w,s.seedling.length*3)
    const center=new T.Vector3(0,height*.49,0)
    cardCamera.clearViewOffset()
    cardCamera.aspect=w/h
    cardCamera.position.set(0,.57*height,span/(2*Math.tan(cardCamera.fov*Math.PI/360)))
    cardCamera.lookAt(center)
    cardCamera.updateProjectionMatrix()
    world.sky.visible=world.terrain.visible=false
    try{
      gpu.setRenderTarget(rt)
      for(const [i,season] of stages.entries()){
        const ws={...s,season,reproduction:reproductiveState(s.model.species.display,s.maturity,season),seasonName:seasonName(s.model.species,season)}
        shape.update(ws,0,true,0,-1,-1,1,false)
        world.set('daylight',lights.daylight.angle,ws,extent(ws),0)
        gpu.shadowMap.needsUpdate=true
        gpu.render(scene,cardCamera)
        gpu.readRenderTargetPixels(rt,0,0,w,h,pixels)
        const ctx=cards[i].getContext('2d')!
        const data=ctx.createImageData(w,h)
        for(let y=0;y<h;y++)data.data.set(pixels.subarray(y*w*4,(y+1)*w*4),(h-1-y)*4*w)
        ctx.putImageData(data,0,0)
      }
    }finally{
      gpu.setRenderTarget(null)
      rt.dispose()
      world.sky.visible=oldSky;world.terrain.visible=oldLand
      shape.update(s,previous.time??0,previous.foliage??true,previous.wind??1,previous.order??-1,previous.selected??-1,previous.quality,previous.litter??!previous.transparent,previous.reproductive,previous.renewal)
      world.set(previous.lighting!,previous.azimuth??lights[previous.lighting!].angle,s,extent(s),previous.time??0)
      gpu.shadowMap.needsUpdate=true
    }
  }
  const hitMaterial=new T.MeshBasicMaterial({side:T.DoubleSide})
  function pick(x:number,y:number) {
    if(!shape||!last)return null
    if(!pickMesh) pickMesh=new T.Mesh(bakeWood(shape.pieces[0].geometry,last,options.order),hitMaterial)
    const ray=new T.Raycaster()
    ray.setFromCamera(new T.Vector2(x,y),camera)
    const hit=ray.intersectObject(pickMesh,false)[0]
    if(hit?.face)return pickMesh.geometry.getAttribute('info').getY(hit.face.a)
    // Thin projected shoots need a finger-sized picking tolerance.
    const q=new T.Vector3()
    let best=compact?18:10,id:number|null=null
    const w=canvas.clientWidth,h=canvas.clientHeight
    const {centers:c}=last
    for(const b of last.model.axes){
      if(options.order!==undefined&&options.order>=0&&b.order!==options.order)continue
      for(let j=1;j<b.path.length;j++){
        const i=(b.offset+j)*4
        if(!c[i+3])continue
        q.set(c[i],c[i+1],c[i+2]).project(camera)
        const d=.5*Math.hypot((x-q.x)*w,(y-q.y)*h)
        if(q.z<1&&q.z>0&&d<best){best=d;id=b.id}
      }
    }
    return id
  }
  function focus(id:number) {
    if(!last)return
    const b=last.model.axes[id]
    const c=last.centers,k=b.offset*4
    let j=b.path.length-1
    while(j>0&&!c[k+j*4+3])j--
    const end=new T.Vector3().fromArray(c,k+4*j),base=new T.Vector3().fromArray(c,k)
    pivot.copy(base).lerp(end,.65)
    const dist=Math.max(scale*.052,base.distanceTo(end)*2.38)
    camera.position.sub(orbit?.target??new T.Vector3()).setLength(dist).add(pivot)
    orbit?.target.copy(pivot);orbit?.update()
    camera.lookAt(pivot);manual=true
  }
  function focusBark(){
    if(!last||!last.active)return
    frameBark(last,Math.min(1,camera.aspect))
    orbit?.update()
  }
  function frameBark(tree:Specimen,room:number){
    const c=tree.centers,stem=tree.model.axes[0]
    const y=Math.min(.24*tree.height,Math.max(1.3,.114*tree.height))
    let i=4
    while(i+4<stem.path.length*4&&c[i+1]<y&&c[i+7]>0)i+=4
    const f=Math.max(0,Math.min(1,(y-c[i-3])/Math.max(1e-6,c[i+1]-c[i-3])))
    pivot.fromArray(c,i-4).lerp(new T.Vector3().fromArray(c,i),f)
    const r=barkRadius=mix(c[i-1],c[i+3],f)
    const distance=Math.max(.024*tree.height,r*(1+4.68/room))
    camera.position.set(distance*.17,distance*.082,distance).add(pivot)
    orbit?.target.copy(pivot)
    camera.lookAt(pivot);manual=true
  }
  function frameOrgan(room=Math.min(1,camera.aspect)){
    const organ=shape!.organ
    pivot.copy(organ.aim)
    const distance=organ.span*4.34/room
    camera.position.set(.092*distance,.115*distance,distance).add(pivot)
    camera.lookAt(pivot)
    orbit?.target.copy(pivot)
    manual=true
  }
  function focusDisplay(kind:'bloom'|'fruit'){
    if(!shape?.organ.group.visible||!last?.reproduction?.[kind])return false
    frameOrgan()
    orbit?.update()
    return true
  }
  async function png(){
    await whenReady()
    const ratio=camera.aspect
    const before=gpu.getSize(new T.Vector2()),old=gpu.getPixelRatio()
    const w=ratio>=1?3840:Math.round(3840*ratio),h=ratio>=1?Math.round(3840/ratio):3840
    try{
      resize(w,h)
      gpu.shadowMap.needsUpdate=true
      render()
      return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('PNG encoding failed')),'image/png'))
    } finally {resize(before.x,before.y,old)}
  }
  return {draw,ready,whenReady,reset,orbit,camera,pick,focus,focusBark,focusDisplay,png,compareSeasons,
    async glb({instanced=false}={}){
      const {glb}=await import('./export.js')
      // A species turn can finish while the exporter chunk is loading.
      await whenReady()
      if(!shape||!last)throw Error('Draw a specimen first')
      return glb(shape,last,options,instanced)
    },
    dispose(){
      disposed=true;finishTurn();film?.dispose();shape?.dispose();world?.dispose();blades?.dispose();lens.dispose();hitMaterial.dispose();pickMesh?.geometry.dispose();orbit?.dispose();gpu.dispose()
    }}
}
export type TreeRenderer=ReturnType<typeof createTreeRenderer>
