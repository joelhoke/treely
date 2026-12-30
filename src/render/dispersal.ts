import type {Frame} from '../engine/fruitly/index.js'
import type {ReleaseRoute} from '../engine/fruitly/release.js'
import type {Study} from './fruitly/specimen.js'
import * as T from 'three'
import {replayParent,replayTiming,releaseMotion,smooth,mix,type Specimen} from '../engine/index.js'
import {gravity,contactAt,releaseAt,type DispersalPacing} from '../engine/dispersal.js'
import {impact as landingImpact,supportSurface,supportVertices} from './impact.js'
import type {Plant} from './plants.js'
export type ReleaseDetail={body:Study,frame:Frame,route:ReleaseRoute}
const V=T.Vector3,pi=Math.PI
// Keep a moving target at the same relative position in the picture as
// the lens travels through several orders of magnitude.
function travel(from:number,to:number,t:number){
  const zoom=Math.log(to/from)
  return Math.abs(zoom)<1e-5?t:Math.expm1(t*zoom)/Math.expm1(zoom)
}

/** Detach the plant's own fruit or seed. Reversing the clock returns
 * that same object to the supporting wood. Coordinates are metres. */
export function dispersal(plant:Pick<Plant,'group'|'organ'>,s:Specimen,pacing:DispersalPacing='physical'){
  const p=s.model.species,o=p.origin,prop=o.route==='propagule'||o.kind==='float'
  const {unit,fruit,seed,from,rest,end,start,subject,coating,releaseSpan,releaseOffset}=plant.organ
  const originalSkin=fruit?.material.map,originalColor=fruit?.material.color.clone()
  const timing=replayTiming(s,pacing)
  const {size,carrier,wing,contactHeight,fall,airborneSeconds}=timing
  const group=new T.Group(),fruitShadow=new T.Vector4(0,0,1,0)
  const burst=p.form==='sandbox'
  const drift=(burst?.43:wing?.22:.041)*s.height
  const offset=new V(start.x-drift,0,start.z+.14*drift)
  const worldOffset=new V(),dropped=new V(),look=new V(),cam=new V(),arrival=new V()

  const center=new V(),direction=new V(),delta=new V(),focus=new T.Vector2()
  const standard=prop?undefined:landingImpact(s,timing,plant.organ.ripeWings??supportSurface(fruit??unit),from,rest)
  // Choose the fruit's starting longitude so the opening will face the
  // lens after the natural roll. Never steer the rind during a rebound.
  const facing=new T.Quaternion()
  if(standard&&carrier){
    const eye=new V(.15,.073,1).applyQuaternion(standard.settled.clone().invert())
    facing.setFromAxisAngle(new V(0,1,0),Math.atan2(eye.x,eye.z))
  }
  let ripe:ArrayLike<number>|undefined,detailed:typeof standard
  function landingFor(detail?:ReleaseDetail){
    const points=detail?.body.landingSkin?.positions
    if(!points||!standard)return standard
    if(points!==ripe){
      ripe=points
      const support=supportVertices(points),local=new T.Quaternion()
      detailed=landingImpact(s,timing,(q,scale,spot)=>support(local.multiplyQuaternions(q,facing),scale,spot),from,rest)
    }
    return detailed
  }
  const orientation=new T.Quaternion()
  const flyingSpan=carrier?releaseSpan:size
  const seedHeight=Math.max(seed.height,seed.seedling.length*(o.kind==='samara'?3.8:1.4),.001)
  // Let the seed fall clear of the wall before following it into macro.
  // A larger change of scale needs a longer pull, even on a short drop.
  const clear=Math.min(.12*airborneSeconds,Math.sqrt(releaseSpan/gravity))
  const follow=Math.min(.8*airborneSeconds-clear,.52+.32*Math.log(releaseSpan/flyingSpan))
  function showParent(show:boolean){
    plant.group.visible=show
  }
  // The parent and its seed are different coordinate systems. Sample the
  // same socket on every seek, including a seek directly into mid-flight.
  let overlay:T.Group|undefined
  const tracked=new T.Group(),seat=new V(),driftFromSeat=new V()
  const seedSupports=new WeakMap<Study,ReturnType<typeof supportSurface>>()
  const fading:T.Material[]=[]
  function clearTrack(){
    for(const m of fading)m.dispose()
    fading.length=0
    tracked.clear();tracked.visible=false
  }
  function releasePose(detail:ReleaseDetail,attached:boolean,v:number,exposure:number,sinceContact:number,groundHeight:number){
    const {body,frame,route}=detail,{root,head,freed}=body
    const ground=route.when==='ground'
    const {holder,attachment}=plant.organ.replaceBody()
    overlay=root
    root.visible=true
    if(ground&&fruit&&carrier){
      // Leave impact, rolling and the contact point to the physics mesh.
      // It carries the detailed fruit until the seed is exposed once.
      const dim=new V(frame.width,frame.height,frame.width)
      const parent=attached?plant.organ.group:group
      parent.add(root)
      root.quaternion.copy(fruit.quaternion).multiply(facing)
      root.scale.copy(fruit.scale).divide(dim)
      root.position.copy(fruit.position).sub(delta.copy(head.position).add(head.parent!.position).multiply(root.scale).applyQuaternion(root.quaternion))
      // Keep the remains at the point of impact. The last bites overlap
      // browning and collapse before the lens closes in on the free seed.
      const age=Math.max(0,(exposure-.46)/.52)
      if(freed&&age>0)coating?.weatherRemains(head,root.quaternion,age,freed.active,freed.companions)
      root.visible=age<1
      fruitShadow.w*=1-smooth(age)
    }else{
      plant.organ.group.add(root)
      root.scale.setScalar(.001)
      root.position.copy(attachment)
      if(holder)root.quaternion.copy(holder.quaternion)
      else root.rotation.set(0,0,p.form==='pine'?pi:0)
    }
    unit.visible=false
    if(!freed||ground&&exposure<.54||!ground&&attached)return
    // Carry the exact meshes used in the close-up. The ground pose at
    // the end of the shot belongs to the germination model.
    if(!tracked.parent)group.add(tracked)
    for(const o of freed.active){
      o.visible=false
      const copy=o.clone()
      copy.visible=true
      copy.position.sub(freed.center)
      tracked.add(copy)
    }
    head.localToWorld(seat.copy(freed.center))
    head.getWorldScale(tracked.scale)
    head.getWorldQuaternion(tracked.quaternion)
    const feeding=route.action==='feed'||route.action==='gnaw'
    const local=ground?undefined:from.clone().invert().multiply(tracked.quaternion)
    if(!local){
      const settle=smooth((exposure-.54)/.36)
      tracked.position.copy(seat).lerp(end,settle)
      tracked.position.y=Math.max(end.y,tracked.position.y)
    }else{
      driftFromSeat.copy(seat).sub(start).sub(worldOffset).multiplyScalar(1-smooth(v))
      tracked.position.copy(unit.position).add(driftFromSeat)
      if(feeding)tracked.scale.multiply(unit.scale)
      tracked.quaternion.multiplyQuaternions(unit.quaternion,local)
    }
    const handoff=ground?smooth(feeding?(exposure-.72)/.19:(exposure-.82)/.16):smooth(sinceContact/.37)
    tracked.scale.lerp(new V().setScalar(seed.seedling.length/freed.span),handoff)
    if(handoff)tracked.position.lerp(unit.position,handoff)
    const opacity=1-smooth((handoff-.24)/.76)
    if(local&&feeding&&standard&&opacity>0){
      // Land the visible coat, which can be wider than the germination
      // model. Transfer support to the latter as the first coat fades.
      let support=seedSupports.get(body)
      if(!support){support=supportSurface(tracked);seedSupports.set(body,support)}
      if(v<1){
        const hit=standard.hit.clone().multiply(local)
        tracked.position.y+=(support(hit,tracked.scale)-standard.height)*smooth(v)
      }else tracked.position.y+=(support(tracked.quaternion,tracked.scale)-groundHeight)*opacity
    }
    tracked.visible=handoff<1
    unit.visible=!tracked.visible
    // The two coats can differ in width, orientation and gloss. Bring
    // the growing seed up inside the released one at the same centre,
    // while the remains still frame it. Keep both source materials intact.
    if(feeding&&handoff>0&&handoff<1){
      unit.visible=true
      unit.position.copy(tracked.position)
      unit.scale.multiplyScalar(Math.sqrt(handoff))
      for(const copy of tracked.children){
        if(!(copy instanceof T.Mesh))continue
        const source=copy.material,m=source.clone()
        m.onBeforeCompile=source.onBeforeCompile
        m.customProgramCacheKey=source.customProgramCacheKey
        m.transparent=true;m.depthWrite=false
        m.opacity=opacity
        copy.material=m
        copy.castShadow=handoff<.5
        fading.push(m)
      }
    }
  }
  function move(t:number,camera:T.PerspectiveCamera,target:T.Vector3,landingEye:T.Vector3,landingAim:T.Vector3,close=false,skin?:T.Texture,detail?:ReleaseDetail){
    overlay?.removeFromParent();overlay=undefined
    clearTrack()
    driftFromSeat.set(0,0,0)
    if(detail?.body.freed)for(const o of detail.body.freed.active)o.visible=true
    const {flight:v,elapsed,settle:w,sinceContact,exposure,remaining:q,parentOpacity}=releaseMotion(t,timing)
    const u=smooth(t/(!carrier?.328:releaseAt*(1-.14/timing.approachSeconds)))
    const away=smooth((u-.15)/.72)
    worldOffset.copy(offset).multiplyScalar(-away)
    plant.group.position.copy(worldOffset)

    showParent(parentOpacity>0)
    const attached=t<releaseAt
    if(attached&&unit.parent===group){
      plant.organ.restore()
      plant.organ.update(replayParent(s,t),true,0,0,-1)
    }
    if(!attached&&unit.parent!==group){
      plant.organ.detach()
      group.add(unit)
      if(fruit)group.add(fruit)
    }
    dropped.copy(start).add(worldOffset)
    const decay=carrier?smooth((exposure-.15)/.55):1
    const landing=landingFor(detail),touchdown=landing?.height??contactHeight
    const pose=landing?.evaluate(orientation,v,elapsed,sinceContact)
    const lift=pose?.lift??(-.056*size*Math.sin(sinceContact*17)*Math.exp(-sinceContact*5)*(1-w))
    const ground=pose?.ground??end.y
    if(detail?.body.landingSkin&&landing&&!coating?.hard){
      const {spot,damage}=landing
      detail.body.landingSkin.bruise.set(spot.x,spot.y,spot.z,damage*smooth(sinceContact/.13)*(1-smooth((exposure-.46)/.52)))
    }
    // Resolve the difference between the clock's nominal radius and the
    // oriented support over the flight, preserving speed at both anchors.
    const flightY=start.y-fall.height*(1-q)+(touchdown-contactHeight)*smooth(v)
    if(v>0){
      const progress=burst?v*(1.6-.6*v):wing?v*(1-Math.exp(-elapsed*5))/(1-Math.exp(-airborneSeconds*5)):smooth(v)
      dropped.x=mix(dropped.x,end.x,progress)+(wing?Math.sin(elapsed*4)*size*.49*Math.sin(v*pi):0)
      dropped.z=mix(dropped.z,end.z,progress)
      if(landing&&pose)dropped.addScaledVector(landing.travel,progress*pose.remaining)
      dropped.y=v<1?flightY:ground+lift
    }
    if(!attached){
      unit.visible=true;unit.scale.setScalar(1)
      unit.position.copy(dropped)
      if(!pose)unit.quaternion.slerpQuaternions(from,rest,smooth((v-.09)/.91))
      else if(fruit&&carrier&&landing){
        fruit.position.copy(dropped)
        fruit.quaternion.copy(orientation)
        fruit.scale.copy(pose.scale)
        fruit.visible=exposure<.96
        const bruise=landing.damage*smooth(sinceContact/.13)
        if(!detail)coating!.update(exposure,bruise,landing.spot)
        unit.quaternion.copy(orientation).multiply(from).slerp(rest,decay)
        unit.position.y=mix(dropped.y,end.y,decay)
        fruitShadow.set(dropped.x,dropped.z,.54*carrier.fruitWidth,
          .57*(detail?1:1-smooth((exposure-.55)/.38))*(1-smooth((dropped.y-ground)/size)))
      }else{
        unit.scale.copy(pose.scale)
        unit.quaternion.copy(orientation)
        if(v===1)unit.position.y=mix(dropped.y,end.y,smooth((sinceContact-.48)/.47))
      }
    }else fruitShadow.w=0
    // The deforming wall owns the impact and seed release. Carry the same
    // cultivar markings onto it without changing its physical support mesh.
    if(fruit){
      fruit.material.map=skin??originalSkin??null
      if(skin)fruit.material.color.set(0xffffff)
    }

    if(!fruit&&coating&&!detail){
      const consumed=smooth((t-.29)/(releaseAt-.29))
      coating.update(consumed)
      if(consumed>0){
        unit.visible=true
        if(plant.organ.body)plant.organ.body.visible=consumed<1
      }
    }
    if(detail)releasePose(detail,attached,v,exposure,sinceContact,ground)
    // Hold the whole vessel in frame through the handoff to the free seed.
    const ratio=Math.max(1,1/camera.aspect)
    const ripe=p.display?smooth((t-.29)/.14):1
    const track=smooth((elapsed-clear)/follow)
    const held=mix(Math.max(plant.organ.span,releaseSpan*.67),releaseSpan,ripe)
    const housing=detail?Math.max(held,detail.body.span):held
    const bodySize=housing*Math.pow(flyingSpan/housing,track)
    const near=bodySize*(wing?5.37:4.45)*ratio
    const far=camera.position.distanceTo(target)
    const distance=far*Math.pow(near/far,u)
    const dolly=close?1:travel(far,near,u)
    const eye=cam.subVectors(camera.position,target).normalize()
    eye.lerp(direction.set(.15,.073,1),u)
    eye.y+=.27*(1-q)+.06*Math.sin(pi*v)**2
    eye.normalize()
    const pull=1+(wing?.36:.2)*Math.sin(pi*v)**2
    const height=2*near*pull*Math.tan(camera.fov*pi/360)/ratio
    center.copy(subject.center).applyQuaternion(unit.quaternion).add(attached?dropped:unit.position)
    // Keep the nutlet steady while the wing rotates around it.
    look.copy(dropped).addScaledVector(releaseOffset,.76*(1-track)*bodySize/releaseSpan)
    if(ripe<1)look.lerp(delta.copy(plant.organ.aim).add(worldOffset),1-ripe)
    if(landing&&pose){
      // Frame the midpoint of the roll. Hold this aim through the first
      // bounce, including changes in radius as an asymmetric body turns.
      if(v===1)look.set(end.x,touchdown,end.z).addScaledVector(landing.travel,.46)
      else look.addScaledVector(landing.travel,(.46-pose.remaining)*smooth(v))
    }else look.y-=lift
    // Let gravity lead the camera by a fraction of the frame as the
    // seed breaks free. Rebounds happen independently of the lens.
    const lag=-Math.expm1(-fall.height*(1-q)/(.15*height))*(1-smooth(elapsed/Math.min(.62,.58*airborneSeconds)))
    look.y+=height*((wing?0:-.065)*u*(1-smooth(v*2.45))+.118*smooth(1-q)+(wing?.083:.15)*lag)
    // Anticipate the floor, leaving room for the subject to travel
    // through the lower part of the frame on the last airborne samples.
    look.y-=.19*height*smooth((v-.68)/.24)*(1-Math.exp(-Math.max(0,flightY-touchdown)/(.35*height)))
    look.x-=height*.067*Math.sin(pi*v)**2
    if(detail&&detail.route.when==='tree'){
      const housing=detail.body.head.getWorldPosition(new V())
      // Move the pivot *with* the falling unit. Holding it on the empty
      // housing until the dolly completes loses small seeds below frame.
      if(attached){
        const lead=detail.body.freed
        if(lead)housing.lerp(detail.body.head.localToWorld(lead.center.clone()),.54*detail.frame.releaseView!.free)
        look.lerp(housing,smooth((t-.28)/.045))
      }else if(tracked.visible&&v<1){
        const displacement=delta.copy(dropped).sub(start).sub(worldOffset)
        housing.add(displacement).lerp(tracked.position,.54+.46*track)
        housing.y-=height*.045*Math.sin(pi*v)
        // Keep the seed's offset from its socket, but return to the
        // landing camera before contact. Following lift cancels every hop.
        look.add(driftFromSeat).lerp(housing,1-smooth((v-.45)/.35))
      }
    }
    if(tracked.visible)center.copy(tracked.position)
    if(carrier&&detail)look.lerp(tracked.visible?tracked.position:unit.position,smooth((exposure-.62)/.23))
    target.lerp(look,dolly)
    const settle=carrier?smooth((exposure-(detail?.route.when==='ground'?.67:.56))/(detail?.route.when==='ground'?.33:.44)):smooth((sinceContact-.29)/(timing.settleSeconds-.29))
    const landingDistance=arrival.subVectors(landingEye,landingAim).length()
    target.lerp(landingAim,travel(distance*pull,landingDistance,settle))
    eye.lerp(arrival.normalize(),settle).normalize()
    const zoom=Math.exp(mix(Math.log(distance*pull),Math.log(landingDistance),settle))
    camera.position.copy(target).addScaledVector(eye,zoom)
    camera.lookAt(target)

    // Keep the full moving volume inside the sharp interval. A wing or
    // protruding fruit skin can sit well in front of the tracking pivot.
    camera.getWorldDirection(direction)
    const depth=delta.subVectors(center,camera.position).dot(direction)
    const radius=tracked.visible&&detail?.body.freed?Math.max(subject.radius,detail.body.freed.span*tracked.scale.length()*.43):subject.radius
    focus.set(depth-radius,depth+radius)
    if(attached||track<1){
      const at=delta.subVectors(look,camera.position).dot(direction)
      const radius=.79*bodySize
      focus.x=mix(Math.min(focus.x,at-radius),focus.x,track)
      focus.y=mix(Math.max(focus.y,at+radius),focus.y,track)
    }
    if(carrier&&fruit&&(fruit.visible||detail)&&!attached){
      const bound=fruit.geometry.boundingSphere!
      delta.copy(bound.center).multiply(fruit.scale).applyQuaternion(fruit.quaternion).add(fruit.position)
      const fruitDepth=delta.sub(camera.position).dot(direction)
      // The enclosing skin excludes outgrowths and accessory fruits.
      const extent=p.form==='rambutan'?.67:p.form==='cashew'?1.02:0
      const radius=Math.max(bound.radius,extent)*Math.max(carrier.fruitLength,carrier.fruitWidth)
      const hold=1-smooth((exposure-.58)/.32)
      focus.x=mix(focus.x,Math.min(focus.x,fruitDepth-radius),hold)
      focus.y=mix(focus.y,Math.max(focus.y,fruitDepth+radius),hold)
    }
    const impact=prop&&t>=contactAt?Math.exp(-5*sinceContact)*(1-w):0
    const floating=prop?smooth(sinceContact/.23):0
    const environment=smooth(((1-q)-.39)/.57)
    // Hold the fruit-sized light through impact. Tighten it only when
    // the wall has decayed, ending on the exact growth-zero projection.
    const shadowHeight=mix(Math.max(seedHeight,2.42*flyingSpan),seedHeight,settle)
    return {shadowHeight,blur:close?.82+.18*u:u,impact,floating,parentOpacity,focus,environment,worldOffset,fruitShadow}
  }
  function dispose(){
    overlay?.removeFromParent();clearTrack()
    plant.group.position.set(0,0,0);plant.group.visible=true
    if(fruit){
      fruit.material.map=originalSkin??null
      fruit.material.color.copy(originalColor!)
    }
    plant.organ.restore()
    plant.organ.update(s,true,0,0,-1)
    group.removeFromParent()
  }
  return {group,seed,timing,touchdown:standard?.height??contactHeight,move,showParent,dispose}
}
export type ReplayFrame=ReturnType<ReturnType<typeof dispersal>['move']>
export type ReplayScene=ReplayFrame & {seed:Specimen}
