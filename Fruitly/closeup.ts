import {releaseRoute,withRelease} from '../src/engine/fruitly/release.js'
import {clamp} from '../src/engine/tree.js'
import {Mesh,Raycaster,Vector2,type Camera,type Plane} from 'three'
import type {Model} from '../src/engine/tree.js'
import {dayForStage,develop,example,sample,stageNames,type Frame,type History} from '../src/engine/fruitly/index.js'
import type {Cut} from '../src/render/fruitly/cut.js'
import {specimen,type Study} from '../src/render/fruitly/specimen.js'
import {surfaces,type Surfaces} from '../src/render/fruitly/surfaces.js'
import {seedHistory,studyOnTree,treeStudy} from './attachment.js'
import {savedCuts} from './record.js'
import {surfaceDepth,sweepCut,sweepDuration} from './slice.js'

const sameCut=(a?:Cut,b?:Cut)=>a===b||!!a&&!!b&&a.tilt===b.tilt&&a.rotation===b.rotation&&a.depth===b.depth

// The flower and fruit share one history. Treely continues to own the
// shoot, camera, breeze and dispersal while inspecting a cut surface.
export async function closeup(model:Model,study?:URLSearchParams){
  const {h}=await (study?studyOnTree(model,study):treeStudy(model))
  // Treely illustrates growth beyond a lost blossom. That example has
  // its own skin and cannot be sectioned or substituted into the study.
  const alternate=h.reason?example(h.v,h.c,h.p.seed+1):null
  const illustration=alternate?develop(h.v,h.c,alternate):undefined
  const textures=new Map<History,Surfaces>()
  const previousCuts=study?savedCuts(study,h.v):[]
  const studyCut=previousCuts.pop()
  // An imported section keeps the earlier cuts fixed. The animated blade
  // moves only the newest plane, as it does in the Studio.
  const planes=(last:Cut)=>previousCuts.length?[...previousCuts,last]:last
  const seeded=seedHistory(h)
  const route=seeded&&releaseRoute(seeded.v)
  let releaseBody:Study|undefined,oldRelease:Study|undefined,releaseFrame:Frame|undefined
  // Cache one independent release pose. Inspect keeps its own cut, season
  // and outcome, even when a different flower supplies the next generation.
  function release(progress:number){
    if(!seeded||!route||route.action==='whole'&&seeded.v.kind!=='acerRubrum')return
    const opening=route.when==='tree'&&route.action!=='feed'
    const position=opening?6+clamp(progress/.61):route.when==='ground'&&seeded.v.profile?7:6
    const day=route.action==='whole'&&progress>=1?seeded.release:dayForStage(seeded,position)
    const t=opening?clamp((progress-.61)/.39):progress
    const f=sample(seeded,day)
    const frame:Frame=opening&&position<7?f:withRelease(f,t)
    if(!releaseBody||day!==releaseFrame?.day||frame.releaseView?.t!==releaseFrame.releaseView?.t){
      let maps=textures.get(seeded)
      if(!maps){maps=surfaces(seeded);textures.set(seeded,maps)}
      oldRelease?.dispose()
      oldRelease=releaseBody
      releaseFrame=frame
      releaseBody=specimen(frame,maps,null,'shoot',.72,true)
      releaseBody.root.traverseVisible(o=>{if(o instanceof Mesh)o.castShadow=o.receiveShadow=true})
    }
    return {body:releaseBody,frame,route}
  }
  let frame:Frame|undefined,body:Study|undefined,retired:Study|undefined
  let detailed=false,illustrative=false,plane:Cut|undefined,target:Cut|undefined
  let sweep:{from:Cut,to:Cut,duration:number,time:number}|undefined
  function update(position:number,cut?:Cut,elapsedMs=0,fullDetail=true){
    const trackedDay=dayForStage(h,position)
    illustrative=!!h.reason&&trackedDay>=h.end
    if(illustrative){cut=undefined;elapsedMs=0}
    const source=illustrative?illustration:h
    const day=illustrative&&source?dayForStage(source,position):trackedDay
    const previous=frame
    if(frame?.h!==source||frame?.day!==day)frame=source&&sample(source,day)
    // After an acorn drops, its empty cup is still part of the shoot.
    // Keep the fruit itself detached and massless for flight and replay.
    if(!frame||!frame.attached&&!(frame.released&&frame.h.v.profile?.remnant==='cup')){
      frame=undefined;sweep=undefined;plane=target=undefined
      return
    }
    const changed=!sameCut(cut,target)
    let next=previous===frame?body:undefined
    if(next&&!changed&&!sweep&&detailed===(fullDetail||!!cut))return next
    let maps=textures.get(frame.h)
    if(!maps){maps=surfaces(frame.h);textures.set(frame.h,maps)}
    if(changed||elapsedMs<=0){
      // Reverse from the plane already on screen. A zero delta settles the
      // requested state immediately for reduced motion or leaving Inspect.
      const duration=cut&&plane?sweepDuration.edit:!cut&&sweep?sweepDuration.retreat:sweepDuration.whole
      target=cut;sweep=undefined
      if(elapsedMs>0&&elapsedMs<duration){
        const to=cut??plane!
        let from=plane
        if(!cut||!from){
          next??=specimen(frame,maps,planes(to),'shoot')
          from={...to,depth:Math.max(to.depth,surfaceDepth(next.root,next.head,frame.width/2,to))}
        }
        sweep={from,to,duration,time:0}
      }
    }
    if(sweep){
      sweep.time+=elapsedMs
      const t=sweep.time/sweep.duration
      if(t>=1)sweep=undefined
      else plane=sweepCut(sweep.from,sweep.to,target?t:1-t)
    }
    if(!sweep)plane=target
    // The shell and its materials survive every moving frame. moveCut
    // retraces only the tissues intersected by the blade, including new faces.
    const detail=fullDetail||!!plane
    if(!next||!!next.moveCut!==!!plane||next===body&&detailed!==detail){
      next=specimen(frame,maps,plane?planes(plane):null,'shoot',detail?1:.52,detail)
    }else if(plane)next.moveCut!(plane)
    next.root.traverseVisible(o=>{
      if(o instanceof Mesh){
        o.castShadow=o.receiveShadow=true
        o.material.clipShadows=!!plane
        // Treely's camera includes the whole canopy. Give the coplanar
        // tissues enough depth bias to clear the cut face on small screens.
        if(o.material.polygonOffset&&!o.material.depthWrite)o.material.polygonOffsetUnits=-256
      }
    })
    if(next!==body){
      retired?.dispose()
      retired=body
      body=next;detailed=detail
    }
    return body
  }
  function hit(camera:Camera,x:number,y:number){
    if(!frame||!body?.root.parent?.visible)return false
    const ray=new Raycaster()
    ray.setFromCamera(new Vector2(x,y),camera)
    // Hidden tracing solids and the discarded half of a section aren't targets.
    const meshes:Mesh[]=[]
    body.root.traverseVisible(o=>{if(o instanceof Mesh)meshes.push(o)})
    return ray.intersectObjects(meshes,false).some(({object,point})=>
      object instanceof Mesh&&!object.material.clippingPlanes?.some((p:Plane)=>p.distanceToPoint(point)<0))
  }
  // Keep the previous program alive until the next frame has drawn with it.
  function afterDraw(){
    retired?.dispose();retired=undefined
    oldRelease?.dispose();oldRelease=undefined
  }
  function dispose(){
    sweep=undefined;afterDraw();body?.dispose();releaseBody?.dispose()
    frame=undefined;body=undefined
    for(const maps of textures.values())maps.dispose()
    textures.clear()
  }
  return {update,hit,afterDraw,dispose,release,route,seeded,studyCut,substituted:!!seeded&&seeded!==h,note:h.v.note,labels:stageNames(h.v),failed:!!h.reason,
    hasPetals:h.v.profile?.petals!==0,
    get animating(){return !!sweep},get illustrative(){return illustrative},
    get frame(){return frame},get textures(){return frame&&textures.get(frame.h)}}
}
