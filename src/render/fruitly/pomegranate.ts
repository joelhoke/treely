import * as T from 'three'
import {mix,randomSource} from '../../engine/tree.js'
import {ramp,type Frame,type History} from '../../engine/fruitly/index.js'
import type {Add,Shape} from './anatomy.js'
import {grid,pomegranateCup} from './geometry.js'
import {podAxis} from './morphology.js'
import {Fibers} from './fibers.js'
import {valveOffset} from './bite.js'

const {sin,cos,PI,sqrt,pow,abs,max,min}=Math,tau=2*PI
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// The fused calyx is one hollow cup. Double back over its six uneven
// points to leave a dark inner lip and a closed wall for oblique sections.
export function crown(f:Frame,close:boolean,add:Add,shape:Shape){
  const {h,width:w,height:l}=f
  const cup=shape('flower cup'+close,()=>pomegranateCup(h.phase,close))
  const x=w*(podAxis(f,-1)+valveOffset(0,-.5,0,f.releaseView?.scoop??0,true)),y=-.5*l
  const size=.66+.34*ramp(f.progress,0,.48)
  const color=new T.Color(h.v.flower).lerp(new T.Color('#af4324'),max(f.wilt,ramp(f.progress,0,.66)))
  add('Calyx',cup,x,y,0,w*size,l*size,w*size,color,0,'outer')
  if(!close||!f.shed)return
  const tuft=shape('spent stamens',()=>{
    const fibers=new Fibers(5),rng=randomSource(h.seed+1591)
    for(let i=0;i<76;i++){
      const a=i*2.4,r=.06*sqrt(rng()),d=.024+.048*rng(),bend=.022*(rng()-.5)
      fibers.strand(t=>vec(r*cos(a)+bend*sin(PI*t),.011-d*t,r*sin(a)+bend*t*t),
        .0014+.0011*rng(),new T.Color('#3c140b'),new T.Color(i%3?'#925224':'#d39553'),.42)
    }
    return fibers.geometry()
  })
  add('Spent stamens',tuft,x,y,0,w*size,l*size*f.shed,w*size,'#ffffff',0,'fiber')
}

// Units here are fractions of the fruit dimensions. The same rippled
// diaphragm and radial folds define both the membranes and the seed beds.
const cavity=.435
const divide=(x:number,z:number,p:number)=>.094+.113*x-.184*z+.053*sin(12*x+p)*cos(11*z-p)
const bearing=(a:number,r:number,y:number)=>a+.16*sin(11*r+6*y+2*a)+.24*y+.043*sin(28*y+4*a)
function walls(phase:number,upper:boolean){
  const n=upper?3:6
  // In the six-chamber tier folds sit in the grooves between cheeks.
  return Array.from({length:n},(_,j)=>phase+(upper?.34:PI/6)+j*tau/n+.231*sin(j*4+phase))
}
type Seat={pos:T.Vector3,r:number,orientation:T.Euler,shade:number}
const layouts=new WeakMap<History,Seat[]>()
function packing(h:History){
  const saved=layouts.get(h)
  if(saved)return saved
  const rng=randomSource(h.seed+70831),p=h.phase
  const tiers=[walls(p,false),walls(p,true)],seats:Seat[]=[]
  while(seats.length<h.seeds){
    const pos=vec(rng()-.5,rng()-.5,rng()-.5)
    if(pos.length()>.39||Math.hypot(pos.x,pos.z)<.08)continue
    const r=.039+.019*rng(),tilt=(rng()-.5)*.96,roll=(rng()-.5)*.73
    seats.push({pos,r,orientation:new T.Euler(roll,0,tilt,'YZX'),shade:rng()})
  }
  // Relax overlapping neighbours once per individual. Unlike latitude
  // rings this also yields irregular groups on a cut parallel to the axis.
  const delta=vec()
  for(let pass=0;pass<48;pass++){
    // Let seeds redistribute across future boundaries before the
    // septa thicken. This avoids overfilling the smallest chambers.
    const barrier=ramp(pass,0,25)
    for(let i=0;i<seats.length;i++){
      const {pos,r}=seats[i]
      for(let j=0;j<i;j++){
        const other=seats[j],d=r+other.r
        const d2=pos.distanceToSquared(other.pos)
        if(d2>=d*d||!d2)continue
        delta.subVectors(pos,other.pos).multiplyScalar(.45*(d/sqrt(d2)-1))
        pos.add(delta);other.pos.sub(delta)
      }
    }
    for(const {pos,r} of seats){
      const mid=divide(pos.x,pos.z,p),up=pos.y>mid
      pos.y+=(up?1:-1)*max(0,r*.92*barrier-abs(pos.y-mid))
      const distance=Math.hypot(pos.x,pos.z)
      for(const wall of tiers[+up]){
        const a=bearing(wall,distance,pos.y),x=cos(a),z=sin(a)
        if(pos.x*x+pos.z*z<0)continue
        const cross=pos.z*x-pos.x*z,d=Math.sign(cross)*max(0,r*(.93+.61*distance+.22*sin(wall*3+pos.y*12))*barrier-abs(cross))
        pos.x-=d*z;pos.z+=d*x
      }
      pos.clampLength(0,cavity-r*1.08)
    }
  }
  // Fit the oriented free end to the inside of the pith, allowing for
  // the slight change of aspect between specimens. Solve |p + d*v| = R
  // for each protruding vertex, then store the largest safe diameter.
  const v=vec(),matrix=new T.Matrix4(),aspect=h.aspect,limit=(cavity-.002)**2
  for(const seat of seats){
    const {pos,orientation}=seat
    orientation.y=-Math.atan2(pos.z,pos.x)
    orientation.z+=PI*.5-pos.y*1.23
    if(pos.length()+1.6*seat.r<cavity-.002)continue
    matrix.makeRotationFromEuler(orientation)
    const room=limit-pos.lengthSq()
    for(const local of envelope){
      v.copy(local);v.y*=aspect;v.applyMatrix4(matrix);v.y/=aspect
      const a=v.lengthSq(),b=pos.dot(v)
      if(4*seat.r*(a*seat.r+b)>room)seat.r=.5*room/(sqrt(b*b+a*room)+b)
    }
  }
  layouts.set(h,seats)
  return seats
}

// A rounded polygon with a narrow attachment and a broader free end.
// Vary its roll and pitch within the cluster, preserving a single instanced
// drawing mesh and the same triangle surface for every cut and offcut.
function jewelPoint(u:number,v:number):[number,number,number]{
  const round=(x:number)=>Math.sign(x)*pow(abs(x),.74)
  const a=u*tau,b=(v-.5)*PI,y=round(sin(b)),r=.5*round(cos(b))*(1+.163*y)
  return [r*round(cos(a))*(1+.083*sin(3*a+.7*y))+.048*y*y,y*.53,r*round(sin(a))*(.91-.107*y+.06*cos(a+1.6))]
}
const envelope=Array.from({length:20*15},(_,i)=>vec(...jewelPoint(i%20/20,Math.floor(i/20)/14)))

export function chambers(f:Frame,close:boolean,add:Add,shape:Shape,ball:(n?:number)=>T.BufferGeometry){
  const {h,width:w,height:l}=f,{phase:p}=h
  const pith='#f7e2bc'
  add('Chamber cavity',ball(close?64:32),0,0,0,w*2*cavity,l*2*cavity,w*2*cavity,'#e4b17c',2,'hole')
  const core=shape('placenta',()=>grid(28,32,(u,v)=>{
    const a=tau*u,y=sin((v-.5)*PI)
    const r=(.029+.038*y*y+.011*sin(a*3+p+6*y)+.008*cos(8*y))*sqrt(1-y*y)
    return [r*cos(a)+.011*sin(9*y),.438*y,r*sin(a)]
  },true))
  add('Pulp chamber',core,0,0,0,w,l,w,pith,2,'inside')
  const cross=shape('diaphragm',()=>grid(64,20,(u,v)=>{
    const a=tau*u,r=.428*sin(PI*v),x=r*cos(a),z=r*sin(a)
    return [x,divide(x,z,p)-.01*cos(PI*v),z]
  },true))
  add('Partition',cross,0,0,0,w,l,w,pith,2,'inside')
  for(const upper of [true,false])for(const angle of walls(p,upper)){
    const g=shape('septum'+angle,()=>grid(32,24,(u,v)=>{
      const t=.5-.5*cos(tau*u),r=.432*t
      const a=bearing(angle,r,.08)
      const mid=divide(r*cos(a),r*sin(a),p)
      const limit=sqrt(max(0,cavity*cavity-r*r))*(upper?1:-1)
      const y=mix(mid,limit,v),b=bearing(angle,r,y)
      const fold=(upper?-1:1)*(.012+.008*sin(19*r+28*y+angle)+.036*t**3)*sin(tau*u)*sin(PI*v)**.25
      return [r*cos(b)-fold*sin(b),y,r*sin(b)+fold*cos(b)]
    },true))
    add('Partition',g,0,0,0,w,l,w,pith,2,'inside')
  }
  const s=.15+.85*ramp(f.progress,.025,.72),red=ramp(f.progress,.43,.96)
  const g=shape('jewel'+close,()=>grid(close?20:10,close?14:7,jewelPoint,true))
  const start=new T.Color('#f6e4ac'),ruby=new T.Color('#620918'),scarlet=new T.Color('#ed4124')
  for(const {pos,r,orientation,shade} of packing(h)){
    const d=2*r*s
    const color=start.clone().lerp(ruby.clone().lerp(scarlet,shade**1.5),red)
    const x=pos.x*w,y=pos.y*l,z=pos.z*w
    const aril=add('Aril',g,x,y,z,d*w,d*l,d*w,color,4,'inside')
    aril.rotation.copy(orientation)
    const seed=vec(0,-.103*d*l,0).applyQuaternion(aril.quaternion).add(aril.position)
    const k=d*w*.366
    const coat=add('Seed coat',ball(14),seed.x,seed.y,seed.z,k*.57,k,k*.435,'#bd4931',5)
    const kernel=add('Kernel',ball(12),seed.x,seed.y,seed.z,k*.42,k*.84,k*.31,'#f1ac72',6)
    coat.quaternion.copy(aril.quaternion)
    kernel.quaternion.copy(aril.quaternion)
  }
}
