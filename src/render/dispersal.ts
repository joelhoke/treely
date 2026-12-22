import * as T from 'three'
import {replayParent,replayTiming,releaseMotion,smooth,mix,type Specimen} from '../engine/index.js'
import {gravity,contactAt,releaseAt,type DispersalPacing} from '../engine/dispersal.js'
import {impact as landingImpact,supportSurface} from './impact.js'
import type {Plant} from './plants.js'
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
  const p=s.model.species,o=p.origin,prop=p.form==='mangrove'||o.kind==='float'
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
  const landing=prop?undefined:landingImpact(s,timing,plant.organ.ripeWings??supportSurface(fruit??unit),from,rest)
  const touchdown=landing?.height??contactHeight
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
  function move(t:number,camera:T.PerspectiveCamera,target:T.Vector3,landingEye:T.Vector3,landingAim:T.Vector3,close=false,skin?:T.Texture){
    const {flight:v,elapsed,settle:w,sinceContact,exposure,remaining:q,parentOpacity}=releaseMotion(t,timing)
    const u=smooth(t/(releaseAt*(1-.14/timing.approachSeconds)))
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
    const pose=landing?.evaluate(orientation,v,elapsed,sinceContact)
    const lift=pose?.lift??(-.056*size*Math.sin(sinceContact*17)*Math.exp(-sinceContact*5)*(1-w))
    const ground=pose?.ground??end.y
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
        coating!.update(exposure,bruise,landing.spot)
        unit.quaternion.copy(orientation).multiply(from).slerp(rest,decay)
        unit.position.y=mix(dropped.y,end.y,decay)
        fruitShadow.set(dropped.x,dropped.z,.54*carrier.fruitWidth,
          .57*(1-smooth((exposure-.55)/.38))*(1-smooth((dropped.y-ground)/size)))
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

    // Hold the whole vessel in frame through the handoff to the free seed.
    const ratio=Math.max(1,1/camera.aspect)
    const ripe=p.display?smooth((t-.29)/.14):1
    const track=smooth((elapsed-clear)/follow)
    const held=mix(Math.max(plant.organ.span,releaseSpan*.67),releaseSpan,ripe)
    const bodySize=held*Math.pow(flyingSpan/held,track)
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
    target.lerp(look,dolly)
    const settle=carrier?smooth((exposure-.56)/.44):smooth((sinceContact-.29)/(timing.settleSeconds-.29))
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
    focus.set(depth-subject.radius,depth+subject.radius)
    if(attached||track<1){
      const at=delta.subVectors(look,camera.position).dot(direction)
      const radius=.79*bodySize
      focus.x=mix(Math.min(focus.x,at-radius),focus.x,track)
      focus.y=mix(Math.max(focus.y,at+radius),focus.y,track)
    }
    if(carrier&&fruit?.visible&&!attached){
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
    plant.group.position.set(0,0,0);plant.group.visible=true
    if(fruit){
      fruit.material.map=originalSkin??null
      fruit.material.color.copy(originalColor!)
    }
    plant.organ.restore()
    plant.organ.update(s,true,0,0,-1)
    group.removeFromParent()
  }
  return {group,seed,timing,touchdown,move,showParent,dispose}
}
export type ReplayFrame=ReturnType<ReturnType<typeof dispersal>['move']>
export type ReplayScene=ReplayFrame & {seed:Specimen}
