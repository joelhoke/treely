import {Matrix4,Mesh,Quaternion,Vector3,type Object3D} from 'three'
import {clamp,randomSource,smooth,type ReplayTiming,type Specimen} from '../engine/index.js'
import {gravity} from '../engine/dispersal.js'

// Illustrative soil contact. Restitution limits the returned normal speed,
// height limits the hop in body lengths. Roll is in radians, time in seconds.
const materials={
  pulp: {restitution:.056,height:.12,roll:.83,duration:.45,rock:.15,compression:.135},
  shell:{restitution:.26,height:.65,roll:1.26,duration:.68,rock:.23,compression:.019},
  grain:{restitution:.15,height:.34,roll:.76,duration:.39,rock:.16,compression:.041},
  husk: {restitution:.082,height:.16,roll:.69,duration:.74,rock:.18,compression:.077},
  wing: {restitution:.039,height:.025,roll:.18,duration:.42,rock:.085,compression:0}
}
export function impactMaterial(s:Specimen,clock:ReplayTiming){
  const {kind}=s.origin,f=s.model.species.form
  return clock.wing?'wing':kind==='husk'||f==='coco'?'husk':
    ['cannonball','macadamia','grandidier','brazil','horse','durian','cacao','tamarind'].includes(f)?'shell':
    clock.carrier?'pulp':kind==='nut'||kind==='acorn'?'shell':'grain'
}

// Freeze the ripe hull once, before exposure changes the vertices. A
// support query projects onto local down, including non-uniform scale.
export function supportSurface(body:Object3D){
  const points:number[]=[],point=new Vector3()
  function collect(node:Object3D,transform:Matrix4){
    if(node instanceof Mesh){
      const pos=node.geometry.getAttribute('position')
      for(let i=0;i<pos.count;i++){
        point.fromBufferAttribute(pos,i).applyMatrix4(transform)
        points.push(point.x,point.y,point.z)
      }
    }
    // The solid fruit bears the load. Ignore its pulp, seeds and soft hairs.
    if(node===body&&body instanceof Mesh)return
    for(const child of node.children){
      child.updateMatrix()
      collect(child,new Matrix4().multiplyMatrices(transform,child.matrix))
    }
  }
  collect(body,new Matrix4())
  return supportVertices(points)
}

// Fruitly keeps an immutable, tightly packed ripe surface, even while
// its visible copy is being eaten. Project it without copying it per frame.
export function supportVertices(points:ArrayLike<number>){
  const inverse=new Quaternion(),normal=new Vector3()
  return (q:Quaternion,scale:Vector3,contact?:Vector3)=>{
    normal.set(0,-1,0).applyQuaternion(inverse.copy(q).invert()).multiply(scale)
    let distance=-Infinity,k=0
    for(let j=0;j<points.length;j+=3){
      const d=points[j]*normal.x+points[j+1]*normal.y+points[j+2]*normal.z
      if(d>distance){distance=d;k=j}
    }
    contact?.fromArray(points,k)
    return distance
  }
}

export function impact(s:Specimen,clock:ReplayTiming,support:ReturnType<typeof supportSurface>,from:Quaternion,rest:Quaternion){
  const {size,carrier,wing,fall,airborneSeconds}=clock
  const rng=randomSource(s.model.seed+71083)
  const kind=impactMaterial(s,clock),material=materials[kind]
  const speed=fall.at(fall.seconds).speed
  const bounce=Math.min(speed*material.restitution,Math.sqrt(2*gravity*size*material.height))*(.86+.14*rng())
  const loss=1-(bounce/speed)**2
  const damage=clamp(loss*speed**2/60)
  const az=.37*(rng()-.5),axis=new Vector3(-Math.sin(az),0,Math.cos(az))
  const length=carrier?.fruitLength??1,width=carrier?.fruitWidth??1
  const roll=material.roll*(.77+.4*rng()),duration=material.duration*(.85+.23*rng())
  const travel=new Vector3(axis.z,0,-axis.x).multiplyScalar(roll*(wing?.37:.49)*size)
  const spin=(rng()>.5?1:-1)*(.84+1.42*rng())
  const angular=carrier?.34+.54*rng():2.8+4.2*rng()
  const turns=Math.max(1,Math.round(airborneSeconds*((s.origin.kind==='cotton'?.58:2.3)+.22*(rng()-.5))))
  const up=new Vector3(0,1,0),tilt=new Quaternion(),yaw=new Quaternion()
  function airborne(q:Quaternion,v:number,elapsed:number){
    if(wing){
      q.slerpQuaternions(from,rest,smooth(elapsed/Math.min(.36,airborneSeconds)))
      q.premultiply(yaw.setFromAxisAngle(up,2*Math.PI*turns*(v-.026*Math.sin(2*Math.PI*v))))
      q.premultiply(tilt.setFromAxisAngle(axis,.39*Math.sin(6*elapsed)*Math.sin(Math.PI*v)))
    }else{
      if(carrier)q.identity()
      else q.copy(from)
      q.premultiply(yaw.setFromAxisAngle(up,spin*elapsed))
      q.premultiply(tilt.setFromAxisAngle(axis,angular*elapsed))
    }
    return q
  }
  const hit=airborne(new Quaternion(),1,airborneSeconds)
  const spot=new Vector3(),scale=new Vector3(width,length,width)
  const height=support(hit,scale,spot)
  const settled=carrier?hit.clone().premultiply(tilt.setFromAxisAngle(axis,roll)):rest
  // A soft fruit compresses against the ground and springs back before
  // takeoff. Otherwise its maximum squash occurs at the top of the hop.
  const compressionTime=kind==='pulp'?.05:0
  function evaluate(q:Quaternion,v:number,elapsed:number,t:number){
    const progress=clamp(t/duration),remaining=(1-progress)**3
    const rock=material.rock*Math.sin(t*29)*Math.exp(-t*6)*(1-progress)
    let lift=0,seconds=Math.max(0,t-compressionTime),velocity=bounce
    for(let i=0;i<3;i++){
      const flight=2*velocity/gravity
      if(seconds<flight){lift=seconds*(velocity-.5*gravity*seconds);break}
      seconds-=flight
      velocity*=.37
    }
    const crush=material.compression*damage*Math.sin(Math.PI*clamp(t/(compressionTime||.079)))
    scale.set(width*(1+.31*crush),length*(1-crush),width*(1+.31*crush))
    if(v<1)airborne(q,v,elapsed)
    else{
      q.slerpQuaternions(hit,settled,1-remaining)
      q.premultiply(tilt.setFromAxisAngle(axis,rock))
    }
    return {scale,lift,remaining,ground:v<1?height:support(q,scale)}
  }
  return {height,spot,damage,travel,hit,settled,evaluate}
}
