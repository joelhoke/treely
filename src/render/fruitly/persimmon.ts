import * as T from 'three'
import {ramp,type Frame} from '../../engine/fruitly/index.js'
import {grid} from './geometry.js'
import {contour} from './morphology.js'
import {undulation} from './microstructure.js'
import type {Add,Shape} from './anatomy.js'

const {sin,cos,PI,abs,max,pow}=Math

export function persimmon(f:Frame,close:boolean,add:Add,shape:Shape){
  const {width:w,height:l,h:{phase}}=f
  const dry=ramp(f.progress,.53,.98)
  const pigment=new T.Color('#7a9a41').lerp(new T.Color('#d8a145'),dry)
  // Trace the shoulder from the stalk socket. A raised central fold,
  // asymmetrically rolled edges and a drying tip lift above that surface.
  for(let i=0;i<4;i++){
    const theta=phase+i*PI/2,fold=sin(11*i+phase),curl=cos(5*i+phase)
    const mesh=()=>{
      const colors:number[]=[]
      const g=grid(close?42:14,close?46:14,(u,q)=>{
        const a=2*PI*u,edge=sin(PI*q),side=cos(a)
        const span=pow(edge,.56)*(.72-.43*q+.084*fold)
        const ripple=.022*sin(17*q+theta+side)+.013*cos(31*q+fold)
        const az=theta+side*span*(1+ripple)+q*q*(.16*curl+.07*side*edge)
        const reach=(1.01+.094*fold)*q-.066*q**6
        const [x,y,z]=contour(f,az,cos(reach),close)
        const ridge=.063*side**4+.028*(1-abs(side))**6
        const lift=(.035+ridge+.015*sin(a)+.012*side*curl+ripple*.43*side**2)*edge+
          (.187+.099*curl)*q**4+.067*q**8
        const rust=undulation(3*x+fold,2*q,3*z,theta)
        const burn=ramp(q+.43*rust+.21*side**4,.76,1.12)
        const vein=pow(1-abs(side),16)+.29*max(0,cos(34*q-5*abs(side)))**7
        const fleck=max(.042,1-.93*burn+.73*rust+.29*vein)
        colors.push(fleck,fleck*(1-.42*burn),fleck*(1-.62*burn))
        return [x,y+lift,z]
      },true)
      return g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    }
    add('Calyx lobe',f.wilt?mesh():shape('calyx lobe'+i+close,mesh),0,0,0,w,l,w,pigment,0,'outer')
  }
  if(f.progress<=0)return
  // The dry style remains on the free end after the blossom withers.
  const [x,y,z]=contour(f,0,-1)
  const scale=ramp(f.progress,0,.24)
  const style=shape('persimmon style',()=>grid(14,15,(u,q)=>{
    const a=PI*2*u,r=(.008+.023*(1-q)**7)*sin(PI*q)**.25*(1+.29*cos(4*a))
    return [r*cos(a)+.015*q*q,.008-.072*q,-r*sin(a)+.008*sin(4*q)]
  },true))
  add('Persistent style',style,w*x,l*y,w*z,w*scale,l*scale,w*scale,'#422018',0,'outer')
}
