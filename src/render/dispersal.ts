import * as T from 'three'
import {replayParent,replayTiming,releaseMotion,smooth,mix,type Specimen} from '../engine/index.js'
import {gravity,contactAt,releaseAt,type DispersalPacing} from '../engine/dispersal.js'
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
  const timing=replayTiming(s,pacing)
  const {size,carrier,wing,contactHeight,fall,airborneSeconds}=timing
  const group=new T.Group(),fruitShadow=new T.Vector4(0,0,1,0)
  const burst=p.form==='sandbox'
  const drift=(burst?.43:wing?.22:.041)*s.height
  const up=new V(0,1,0)
  const offset=new V(start.x-drift,0,start.z+.14*drift)
  const worldOffset=new V(),dropped=new V(),look=new V(),cam=new V(),arrival=new V()

  const center=new V(),direction=new V(),delta=new V(),focus=new T.Vector2()
  const adjust=new T.Quaternion(),tilt=new T.Quaternion()
  const spin=wing?Math.max(1,Math.round(airborneSeconds*(o.kind==='cotton'?.58:2.3))):1
  const flyingSpan=carrier?releaseSpan:size
  // Let the seed fall clear of the wall before following it into macro.
  // A larger change of scale needs a longer pull, even on a short drop.
  const clear=Math.min(.12*airborneSeconds,Math.sqrt(releaseSpan/gravity))
  const follow=Math.min(.8*airborneSeconds-clear,.52+.32*Math.log(releaseSpan/flyingSpan))
  const reboundSpeed=Math.min(fall.at(fall.seconds).speed*(carrier?.085:.13),Math.sqrt(2*gravity*size*.17))
  function rebound(seconds:number){
    if(prop)return -.056*size*Math.sin(seconds*17)*Math.exp(-seconds*5)
    if(wing)return 0
    let speed=reboundSpeed
    for(let i=0;i<2;i++){
      const length=2*speed/gravity
      if(seconds<length)return seconds*(speed-.5*gravity*seconds)
      seconds-=length
      speed*=.36
    }
    return 0
  }
  function showParent(show:boolean){
    plant.group.visible=show
  }
  function move(t:number,camera:T.PerspectiveCamera,target:T.Vector3,landingEye:T.Vector3,landingAim:T.Vector3,close=false){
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
    const floor=mix(contactHeight,end.y,decay)
    const lift=rebound(sinceContact)*(1-w)
    if(v>0){
      const driftPhase=burst?v*(1.6-.6*v):wing?v*(1-Math.exp(-elapsed*5)):v*v
      const progress=wing?driftPhase/(1-Math.exp(-airborneSeconds*5)):driftPhase
      dropped.x=mix(dropped.x,end.x,progress)+(wing?Math.sin(elapsed*4)*size*.49*Math.sin(v*pi):0)
      dropped.z=mix(dropped.z,end.z,progress)
      dropped.y=mix(floor,start.y,q)+lift
    }
    if(!attached){
      unit.visible=true;unit.scale.setScalar(1)
      unit.position.copy(dropped)
      // Gravity acts on the center of mass. Spin and tilt evolve separately.
      const opening=wing?smooth(elapsed/.36):smooth((v-.09)/.91)
      unit.quaternion.slerpQuaternions(from,rest,opening)
      if(fruit){
        // Until the pulp opens the kernel shares the fruit’s orientation.
        unit.quaternion.slerpQuaternions(from,rest,decay)
        unit.quaternion.premultiply(tilt.setFromAxisAngle(direction.set(0,0,1),.32*Math.sin(v*pi)))
      }else if(!prop){
        const turn=wing?v-.026*Math.sin(2*pi*v):smooth(v)
        adjust.setFromAxisAngle(up,2*pi*spin*turn)
        unit.quaternion.premultiply(adjust)
        if(wing){
          tilt.setFromAxisAngle(direction.set(1,0,0),.39*Math.sin(6*elapsed)*Math.sin(pi*v))
          unit.quaternion.premultiply(tilt)
        }else{
          const rock=.37*Math.sin(2*pi*v+.59)*Math.sin(pi*v)**2
          unit.quaternion.premultiply(tilt.setFromAxisAngle(direction.set(1,0,0),rock))
        }
      }
      if(fruit&&carrier){
        // Fruit and seed share a centre through impact. Pulp collapses around
        // the seed, leaving it in the same spot as the first growth frame.
        fruit.position.copy(dropped)
        fruit.position.y+=contactHeight-floor
        fruit.rotation.order='ZYX'
        fruit.rotation.y=1.38*(elapsed-.12*(1-Math.exp(-elapsed/.12))+.09*(1-Math.exp(-sinceContact/.09)))
        fruit.rotation.z=.32*Math.sin(v*pi)
        fruit.scale.set(carrier.fruitWidth,carrier.fruitLength,carrier.fruitWidth)
        fruit.visible=exposure<.96
        coating!.update(exposure)
        fruitShadow.set(fruit.position.x,fruit.position.z,.56*carrier.fruitWidth,
          (1-smooth((exposure-.55)/.38))*(1-smooth((fruit.position.y-contactHeight)/size)))
      }
    }else fruitShadow.w=0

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
    center.copy(subject.center).applyQuaternion(unit.quaternion).add(dropped)
    // Keep the nutlet steady while the wing rotates around it.
    look.copy(dropped).addScaledVector(releaseOffset,.76*(1-track)*bodySize/releaseSpan)
    if(ripe<1)look.lerp(delta.copy(plant.organ.aim).add(worldOffset),1-ripe)
    look.y-=lift
    // Let gravity lead the camera by a fraction of the frame as the
    // seed breaks free. Rebounds happen independently of the lens.
    const lag=-Math.expm1(-fall.height*(1-q)/(.15*height))*(1-smooth(elapsed/Math.min(.62,.58*airborneSeconds)))
    look.y+=height*((wing?0:-.065)*u*(1-smooth(v*2.45))+.118*smooth(1-q)+(wing?.083:.15)*lag)
    look.x-=height*.067*Math.sin(pi*v)**2
    target.lerp(look,dolly)
    const settle=carrier?smooth((exposure-.51)/.49):smooth((sinceContact-.085)/(timing.settleSeconds-.085))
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
    return {blur:close?.82+.18*u:u,impact,floating,parentOpacity,focus,environment,worldOffset,fruitShadow}
  }
  function dispose(){
    plant.group.position.set(0,0,0);plant.group.visible=true
    plant.organ.restore()
    plant.organ.update(s,true,0,0,-1)
    group.removeFromParent()
  }
  return {group,seed,timing,move,showParent,dispose}
}
export type ReplayFrame=ReturnType<ReturnType<typeof dispersal>['move']>
export type ReplayScene=ReplayFrame & {seed:Specimen}
