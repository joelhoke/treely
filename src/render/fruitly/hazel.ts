import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {randomSource} from '../../engine/tree.js'
import {ramp,type Frame} from '../../engine/fruitly/index.js'
import {grid} from './geometry.js'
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
  const cupColor=new T.Color('#90b83f').lerp(new T.Color('#674025'),dry)
  const tips=new T.Color('#a1c24b').lerp(new T.Color('#57311f'),dry)
  const shellColor=new T.Color('#dfd4a2').lerp(new T.Color('#99481c'),ramp(f.progress,.35,.94))
  const [x,y]=contour(f,0,1)
  const stem=new T.Vector3(w*x,l*y,0)
  const junction=new T.Vector3(w*x*.5,l*.265,-w*.12)
  function outlet(bearing:number,tilt:number){
    return new T.Vector3(sin(bearing)*sin(tilt),-cos(tilt),cos(bearing)*sin(tilt))
  }
  // Keep the base, the shoulder of the shell and the cup on a shared
  // contour through expansion. Only the margin and the fingers peel back.
  const radius=(a:number,z:number)=>{
    const q=z/.234
    return .207*sqrt(max(0,1-q*q))*(.94+.15*q)*(.99+.028*cos(3*a+h.phase)+.008*sin(19*a+3*q))
  }
  const shell=()=>shape('hazel nut'+close,()=>grid(close?104:32,close?72:24,(u,v)=>{
    const a=tau*u,z=.234*sin(PI*(v-.5)),r=radius(a,z)
    return [r*cos(a),min(.201,z),r*sin(a)]
  },true))
  const collar=add('Receptacle',shape('hazel stalk',()=>grid(28,20,(u,v)=>{
    const a=-u*tau,r=pow(sin(v*PI),.42)*(.049+.091*v)*(1+.083*cos(5*a+h.phase))
    return [r*cos(a),.055-1.17*v,r*sin(a)]
  },true)),stem.x,stem.y,stem.z,w,stem.distanceTo(junction),w,cupColor,0,'outer')
  collar.quaternion.setFromUnitVectors(down,junction.clone().sub(stem).normalize())

  for(let i=0;i<3;i++){
    const rng=randomSource(h.skinSeed+97*i)
    const twist=(rng()-.5)*.16,spin=h.phase+i*2.4
    const direction=outlet([0,-1.93,1.99][i]+twist,[.62,1.12,1.06][i]+twist)
    const rot=new T.Quaternion().setFromUnitVectors(down,direction)
    const size=w*[1,.96,.98][i]
    const center=junction.clone().addScaledVector(direction,.376*size)
    const mount=(name:string,g:T.BufferGeometry,tint:T.Color|string,layer:number,finish?:'inside'|'outer',scale=1)=>{
      const o=add(name,g,center.x,center.y,center.z,size*scale,size*scale,size*scale,tint,layer,finish)
      o.quaternion.copy(rot)
      return o
    }
    const rim=(a:number)=>-.109+.184*open+.018*sin(5*a+spin)+.012*cos(9*a-spin)
    const fixed=(name:string,build:()=>T.BufferGeometry)=>open===0||open===1?
      shape('hazel '+name+' '+i+' '+close+' '+open,build):build()
    const cup=fixed('cup',()=>grid(close?96:32,close?56:24,(u,v)=>{
      const a=-tau*u,inside=v>.5,t=sin(PI*v)
      const z=(inside?.202:.416)*(1-t)+rim(a)*t
      const base=radius(a,z)
      const neck=.126*pow(max(0,1-((z-.18)/.236)**2),.59)
      const outer=max(neck,base+.027)*(1+.028*cos(9*a-spin)*t)+.014*t*t*open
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
        const az=spin+tau*(j+.14*rng())/n
        const bend=(rng()-.5)*.84,flare=.53+.53*rng()
        const length=.341+.174*rng(),hook=.086+.138*rng()
        const start=rim(az)+.063
        const angle=(t:number)=>az+bend*t*t+.085*sin(5*t+az)*t
        const radial=(t:number)=>max(radius(az,start-length*t),.114)+.011+(.048+.16*open)*t
        const point=(t:number)=>{
          const a=angle(t)
          const reach=radial(t)+hook*sin(PI*t*.9)*t*flare
          return [a,reach,start-length*t+.13*open*t*t*flare]
        }
        for(const side of [0,-1,1]){
          const fork=side?.30+.2*rng():0,end=side?.65+.3*rng():1
          const half=side?.023:.066
          const finger=grid(close?12:6,close?20:9,(u,v)=>{
            const t=fork+(end-fork)*v,[a,r,z]=point(t),across=tau*u
            const taper=pow(1-v,.74)*min(1,v*18)
            const twist=a+side*.47*v*v+cos(across)*half*taper/r
            const spine=1+.29*pow(sin(across),4)
            const R=r+sin(across)*half*.32*taper*spine+.025*side*v*v
            return [R*cos(twist),z+.014*sin(az+4*v)*v,R*sin(twist)]
          },true)
          const c=new Float32Array(finger.attributes.position.count*3)
          for(let k=0;k<c.length/3;k++){
            const u=finger.attributes.uv.getX(k),t=finger.attributes.uv.getY(k)
            const tone=.91+.17*sin(2*az)+.095*cos(2*tau*u)-.24*t*t
            c.set([tone,tone*(1-.1*t),tone*(1-.23*t)],3*k)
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
    if(f.released||!h.seeds)continue
    mount('Nut shell',shell(),shellColor,3,'inside')
    const scar=shape('hazel scar'+close,()=>grid(close?56:18,12,(u,v)=>{
      const a=-u*tau,r=.096*sin(PI*v)*(1+.045*cos(9*a))
      return [r*cos(a),.201+.011*cos(PI*v),r*sin(a)]
    },true))
    mount('Seed scar',scar,'#dfb277',4,'inside')
    if(cut)mount('Kernel',shell(),'#f1d8a7',5,undefined,.79*(.34+.66*ramp(f.progress,.17,.81)))
  }
}
