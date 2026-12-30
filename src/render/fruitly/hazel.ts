import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {randomSource} from '../../engine/tree.js'
import {ramp,type Frame} from '../../engine/fruitly/index.js'
import {grid} from './geometry.js'
import {Fibers} from './fibers.js'
import {contour} from './morphology.js'
import type {Add,Shape} from './anatomy.js'

const {PI,sin,cos,sqrt,max,min,pow}=Math,tau=2*PI
const down=new T.Vector3(0,-1,0)

// Each nut has its own fleshy, deeply divided involucre. The three cups
// meet at a common stalk. Measurements below are fractions of cluster width.
// https://herbaria.plants.ox.ac.uk/bol/plants400/Profiles/CD/Corylus
export function hazelCluster(f:Frame,cut:boolean,close:boolean,add:Add,shape:Shape){
  const {h,width:w,height:l}=f
  const dry=ramp(f.progress,.57,.98),open=.73*dry+.27*f.opening
  const cupColor=new T.Color('#849836').lerp(new T.Color('#512f17'),dry)
  const tips=new T.Color('#a7b953').lerp(new T.Color('#88501e'),dry)
  const shellColor=new T.Color('#dfd4a2').lerp(new T.Color('#bf8541'),ramp(f.progress,.35,.94))
  const [x,y]=contour(f,0,1)
  const stem=new T.Vector3(w*x,l*y,0)
  const junction=new T.Vector3(w*x*.5,l*.194,-w*.12)
  function outlet(bearing:number,tilt:number){
    return new T.Vector3(sin(bearing)*sin(tilt),-cos(tilt),cos(bearing)*sin(tilt))
  }
  // Keep the base, the shoulder of the shell and the cup on a shared
  // contour through expansion. Only the margin and the fingers peel back.
  const radius=(a:number,z:number)=>{
    const q=z/.221
    return .216*sqrt(max(0,1-q*q))*(.96+.14*q)*(.991+.037*cos(3*a+h.phase)+.011*sin(19*a+3*q))
  }
  const shell=()=>shape('hazel nut'+close,()=>{
    const colors:number[]=[]
    const g=grid(close?136:32,close?72:24,(u,v)=>{
      const a=tau*u,z=.221*sin(PI*(v-.5)),r=radius(a,z)
      const mark=a+.023*sin(a*7+v*4+h.skinPhase)
      const stripe=.51*cos(19*mark)+.31*sin(31*mark+8*v)+.18*sin(58*mark)
      const dark=1-ramp(v+.064*stripe,.18,.59),scar=ramp(v+.023*stripe,.646,.773)
      const tone=1.05-.54*dark+.29*stripe+.17*cos(4*a+h.skinPhase)+.41*scar
      colors.push(tone,tone*(1.01-.21*dark+.25*scar),tone*(.97-.41*dark+.84*scar))
      return [r*cos(a),min(.185,z)-.014*pow(max(0,1-v*9),2),r*sin(a)]
    },true)
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    return g
  })
  const collar=add('Receptacle',shape('hazel stalk',()=>grid(28,20,(u,v)=>{
    const a=-u*tau,r=pow(sin(v*PI),.26)*(.041+.141*v**3)*(1+.127*cos(5*a+h.phase+v))
    return [r*cos(a)+.042*sin(PI*v),.055-1.17*v,r*sin(a)]
  },true)),stem.x,stem.y,stem.z,w,stem.distanceTo(junction),w,cupColor,0,'outer')
  collar.quaternion.setFromUnitVectors(down,junction.clone().sub(stem).normalize())

  for(let i=0;i<3;i++){
    const rng=randomSource(h.skinSeed+97*i)
    const twist=(rng()-.5)*.18,spin=h.phase+i*2.4
    const direction=outlet([.25,-1.64,2.33][i]+twist,[1.18,.95,1.47][i]+twist)
    const rot=new T.Quaternion().setFromUnitVectors(down,direction)
    const size=w*[1,.96,.98][i]
    const center=junction.clone().addScaledVector(direction,.376*size)
    const mount=(name:string,g:T.BufferGeometry,tint:T.Color|string,layer:number,finish?:'inside'|'outer'|'fiber',scale=1)=>{
      const o=add(name,g,center.x,center.y,center.z,size*scale,size*scale,size*scale,tint,layer,finish)
      o.quaternion.copy(rot)
      return o
    }
    const rim=(a:number)=>-.122+.135*open+.027*sin(5*a+spin)+.018*cos(9*a-spin)
    const fixed=(name:string,build:()=>T.BufferGeometry)=>open===0||open===1?
      shape('hazel '+name+' '+i+' '+close+' '+open,build):build()
    const cup=fixed('cup',()=>grid(close?96:32,close?56:24,(u,v)=>{
      const a=-tau*u,inside=v>.5,t=sin(PI*v)
      const z=(inside?.186:.416)*(1-t)+rim(a)*t
      const base=radius(a,z)
      const neck=.126*pow(max(0,1-((z-.18)/.236)**2),.59)
      const fold=.044*cos(9*a-spin+2*t)+.022*sin(23*a+t)
      const outer=max(neck,base+.027)*(1+fold*t)+.014*t*t*open
      const r=inside?base*min(1,t*10)*.992:outer*min(1,t*11)
      return [r*cos(a),z,r*sin(a)]
    },true))
    mount('Cup',cup,cupColor,0,'outer')
    // The narrow lobes begin inside the cup wall. Their unequal tips
    // fork, twist and curl away from the shell as the involucre dries.
    const fingers=fixed('bracts',()=>{
      const lobes:T.BufferGeometry[]=[]
      const n=h.v.profile!.valves!
      for(let j=0;j<n;j++){
        const az=spin+tau*(j+.37*rng())/n
        const bend=(rng()-.5)*1.42,flare=.22+.74*rng()
        const length=.537+.194*rng(),hook=.06+.275*rng()
        const start=rim(az)+.211
        const angle=(t:number)=>az+bend*t*t+.194*sin(5*t+az)*t
        const radial=(t:number)=>max(radius(az,start-length*t),.092+.052*open*ramp(t,0,.38))+.012+(.024+.21*open)*t
        const point=(t:number)=>{
          const a=angle(t)
          const reach=max(.057,radial(t)+hook*sin(PI*t*1.39)*t*flare*(1-.81*open*flare))
          return [a,reach,start-length*t+(.135+.2*open)*t**5*flare]
        }
        for(const side of [0,-1,1]){
          const fork=side?.16+.27*rng():0,end=side?.58+.35*rng():1
          const half=side?.029:.067
          const finger=grid(close?12:6,close?24:9,(u,v)=>{
            const t=fork+(end-fork)*v,[a,r,z]=point(t),across=tau*u
            const taper=pow(1-v,.55)*min(1,v*18)*(1-.41*ramp(v,.18,.52))
            const twist=a+side*(.55+.19*sin(az))*v*v+cos(across)*half*taper/r
            const spine=1+.31*pow(sin(across),4)
            const R=max(.017,r+sin(across)*half*.42*taper*spine+.066*side*v*v)
            return [R*cos(twist),z+.036*sin(az+5*t)*t-.021*side*v,R*sin(twist)]
          },true)
          const c=new Float32Array(finger.attributes.position.count*3)
          for(let k=0;k<c.length/3;k++){
            const u=finger.attributes.uv.getX(k),t=finger.attributes.uv.getY(k)
            const rib=pow(Math.abs(sin(tau*u)),9)
            const tone=.66+.25*sin(2*az)+.61*rib+.35*pow(cos(tau*u),4)+.43*t
            c.set([tone,tone*(1-.16*t),tone*(.81+.39*t)],3*k)
          }
          finger.setAttribute('color',new T.BufferAttribute(c,3))
          lobes.push(finger)
        }
      }
      const result=mergeGeometries(lobes)
      lobes.forEach(g=>g.dispose())
      return result
    })
    mount('Husk bracts',fingers,tips,1,'outer')
    if(close){
      const hairs=fixed('hairs',()=>{
        const strands=new Fibers(2),hairRng=randomSource(h.skinSeed+457+i)
        const {position,normal}=fingers.attributes
        for(let k=0;k<1200;k++){
          const j=Math.floor(hairRng()*position.count)
          const root=new T.Vector3().fromBufferAttribute(position,j)
          const dir=new T.Vector3().fromBufferAttribute(normal,j).multiplyScalar(.006+.016*hairRng())
          strands.strand(t=>root.clone().addScaledVector(dir,t),.00092,
            new T.Color('#795524'),new T.Color('#fcf0c0'),.48)
        }
        return strands.geometry()
      })
      mount('Husk hairs',hairs,new T.Color('#fffeef').lerp(new T.Color('#a08a72'),dry),0,'fiber')
    }
    if(f.released||!h.seeds)continue
    mount('Nut shell',shell(),shellColor,3,'inside')
    const scar=shape('hazel scar'+close,()=>grid(close?56:18,12,(u,v)=>{
      const a=-u*tau,r=.123*sin(PI*v)*(1+.037*cos(9*a))
      return [r*cos(a),.185+.013*cos(PI*v),r*sin(a)]
    },true))
    mount('Seed scar',scar,'#dfb277',4,'inside')
    if(cut)mount('Kernel',shell(),'#f1d8a7',5,undefined,.79*(.34+.66*ramp(f.progress,.17,.81)))
  }
}
