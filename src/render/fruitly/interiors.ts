import * as T from 'three'
import {randomSource} from '../../engine/tree.js'
import {ramp,type Frame} from '../../engine/fruitly/index.js'
import {grid} from './geometry.js'
import {Fibers} from './fibers.js'
import type {Add,Shape} from './anatomy.js'

const {PI,sin,cos,sqrt,max,pow}=Math,tau=2*PI
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const cream=new T.Color('#fff5da')
type Ball=(n?:number)=>T.BufferGeometry

// Seed-borne fibers are local to the tuft, so moving the seed moves
// every root. The trailing ends extend well beyond the dense floss.
export function fluff(seed:number){
  const rng=randomSource(seed),filaments=new Fibers(5)
  for(let j=0;j<45;j++){
    const a=tau*rng(),h=.54+.34*rng(),r=.23+.38*rng()
    filaments.strand(t=>{
      const b=a+.45*sin(5*t+j)
      return vec(.31*(1-t)+r*t*cos(b),(t-.31)*h,r*sin(b)*t+.13*t*t)
    },.0055,new T.Color('#c4a77e'),cream)
  }
  return filaments.geometry()
}

export function cashew(f:Frame,cut:boolean,add:Add,shape:Shape){
  const s=ramp(f.progress,.03,.39)*.7+.3,w=f.width*s
  const g=shape('kidney',()=>grid(28,36,(u,t)=>{
    const a=u*tau,b=(t-.5)*3.78
    const r=.115*pow(max(0,sin(t*PI)),.37)*(1-.21*sin(b))
    const d=.146+r*cos(a)
    return [d*cos(b)-.119,d*sin(b),.92*r*sin(a)]
  },true))
  const y=-f.height*.409-w*.175
  add('Nut',g,.027*w,y,0,w,w,w,'#857d52',0,'outer').rotation.z=-.29
  if(cut)add('Kernel',g,.027*w,y,0,w*.77,w*.77,w*.71,'#ffe2ab',3).rotation.z=-.29
}

export function mace(f:Frame,cut:boolean,add:Add,shape:Shape,ball:Ball){
  const s=.2+.8*ramp(f.progress,.09,.63),w=f.width*.59*s,l=f.height*.69*s
  add('Seed coat',ball(32),0,0,0,w,l,w,'#422621',3,'inside')
  if(cut)add('Kernel',ball(24),0,0,0,w*.87,l*.88,w*.87,'#c99568',4)
  // The aril splits into flattened crimson ribbons, leaving windows
  // through to the smooth coat of the seed.
  for(let j=0;j<11;j++){
    const a=tau*j/11+f.h.phase
    const g=shape('mace'+j,()=>grid(12,24,(u,v)=>{
      const b=(v-.5)*PI*(.91+.078*cos(j)),r=.514+.021*sin(tau*u)
      const theta=a+.12*sin(j+8*v)+(.14+.061*cos(15*v+j))*cos(tau*u)
      return [r*cos(b)*cos(theta),r*sin(b),r*cos(b)*sin(theta)]
    },true))
    add('Mace',g,0,0,0,w,l,w,'#cc2813',2,'inside')
  }
}

// Dense pulp in baobab dries into separate, irregular chalky pieces.
// Pomegranate has closely packed, faceted arils between pale partitions.
export function pulp(f:Frame,cut:boolean,close:boolean,add:Add,shape:Shape,ball:Ball){
  const {h,width:w,height:l}=f,{v,phase,seeds:n}=h
  const dry=v.kind==='baobab'||v.kind==='grandidier',ruby=v.kind==='pomegranate'
  const multiple=v.profile!.anatomy==='multiple'
  if(!cut||!(dry||ruby||multiple||v.kind==='sausage'))return false
  const s=.11+.89*ramp(f.progress,.04,.69)
  if(dry||ruby){
    const size=ruby?.874:.839
    add('Chamber cavity',ball(42),0,0,0,w*size,l*size,w*size,ruby?'#ffebbb':'#92633d',2,'hole')
  }
  if(v.kind==='sausage'){
    for(let i=0;i<n;i++){
      const a=i*2.39996+phase,y=(i+.5)/n-.5,r=.079+.207*cos(i*57)**2
      const x=r*cos(a)+.31*y*y-.04,z=r*sin(a)
      add('Seed coat',ball(16),x*w,y*l*.833,z*w,.146*w*s,.118*w*s,.077*w*s,'#744225',3).rotation.y=-a
      add('Kernel',ball(14),x*w,y*l*.833,z*w,.106*w*s,.083*w*s,.054*w*s,'#ffdaa0',4).rotation.y=-a
    }
    return true
  }
  if(ruby){
    add('Pulp chamber',ball(24),0,0,0,.169*w,.812*l,.169*w,'#ffefc6',2,'inside')
    for(let j=0;j<6;j++){
      const a=phase+j*tau/6
      const g=shape('septum',()=>grid(18,24,(u,q)=>{
        const y=sin((q-.5)*PI),r=sqrt(max(0,1-y*y)),v=u*tau
        const x=.16*r*cos(v)
        return [x,.36*y,.009*r*sin(v)+.056*sin(3.7*y-4*x)*(.6+2*x)]
      },true))
      add('Partition',g,.208*w*cos(a),0,.208*w*sin(a),w,l,w,'#fff2c5',2,'inside').rotation.y=-a
    }
  }else if(multiple)add('Core column',ball(28),0,0,0,.243*w,.88*l,.243*w,'#f8e2a2',3)
  const g=shape('pulp unit',()=>grid(close?14:10,close?12:8,(u,v)=>{
    const a=tau*u,y=sin((v-.5)*PI),r=.5*pow(max(0,1-y*y),.41)
    const crinkle=dry?1+.118*cos(6*a+4*y)+.082*sin(3*a-7*y):1+.066*cos(5*a+y)
    return [r*cos(a)*crinkle,.5*y,r*sin(a)*crinkle]
  },true))
  const centers:T.Vector3[]=[]
  for(let i=0;i<n;i++){
    const j=Math.floor(i/6),inner=j<5
    const row=inner?j:Math.floor((j-5)/2)
    const y=ruby?(row-2)*.131+.023*sin(i*13):((i+.5)/n-.5)*.686
    const r=(ruby?(inner?.173:.317):dry?.244:.267)*sqrt(max(.04,1-5.2*y*y))
    const a=ruby?phase+tau*(i%6+(inner?.5:j%2?.259:.727)+.067*sin(i)+.139*sin(9*y))/6:phase+i*2.399963
    const x=r*cos(a),z=r*sin(a)
    centers.push(vec(x,y,z))
    const d=(ruby?inner?.159:.175:dry?.261:.222)*(.93+.111*cos(i*7))*s
    const shade=ruby?['#b1112c','#ea2543','#930725','#d51935'][i%4]:dry?i%2?'#ffedc8':'#fff7df':v.flesh
    const o=add(ruby?'Aril':dry?'Dry pulp':'Floret pulp',g,x*w,y*l,z*w,
      w*d*(multiple?1.4:1),w*d*(ruby?.802:1.02),w*d*(multiple?.815:.962),shade,4,ruby||dry?'inside':undefined)
    o.rotation.order='YXZ';o.rotation.y=-a;o.rotation.z=.22*sin(i*6)
    const k=d*w*(ruby?.361:.586)
    add('Seed coat',ball(14),x*w,y*l,z*w,k,k*.81,k*.636,ruby?'#fba988':'#9b542c',5).rotation.y=-a
    add('Kernel',ball(12),x*w,y*l,z*w,k*.74,k*.6,k*.43,'#ffdd97',6).rotation.y=-a
  }
  if(dry&&close){
    const threads=shape('pulp bridges',()=>{
      const fibers=new Fibers(6),rng=randomSource(h.skinSeed)
      for(const [i,pt] of centers.entries()){
        for(let j=0;j<28;j++){
          const end=centers[(i+(j%2?3:5))%n]
          if(Math.abs(pt.y-end.y)>.21)continue
          const bend=vec(rng()-.5,rng()-.5,rng()-.5).multiplyScalar(.224)
          fibers.strand(t=>pt.clone().lerp(end,t).addScaledVector(bend,sin(t*PI)+.14*sin(4*t*PI)),
            rng()*.003+.0021,new T.Color('#cd8742'),cream)
        }
      }
      return fibers.geometry()
    })
    add('Pulp strands',threads,0,0,0,w,l,w,'#ffffff',0,'fiber')
  }
  return true
}
