import {grid} from './geometry.js'
import type {Frame} from '../../engine/fruitly/index.js'
const {PI,sin,cos,pow,abs,max}=Math

// Flatten an oval blade from its rolled bud pose. The five lobes turn
// and pleat independently, so one edge slips over the next in bloom.
export function apricotPetal(f:Frame,i:number,length:number,spread:number,compact:boolean){
  const phase=f.h.phase+i*2.4
  const twist=sin(phase),fold=cos(phase*1.7)
  return grid(compact?6:42,compact?5:38,(u,t)=>{
    const x=2*u-1,fan=pow(max(0,sin(PI*t)),.47)
    const margin=pow(abs(x),4)
    const crinkle=sin(8*t+3*x+phase)+.57*sin(18*t-6*x+phase)+.31*cos(34*t+11*x+phase)
    const flutter=sin(10*x*fan+phase)+.44*sin(19*x*fan-phase)
    const width=.531*(.59+.78*t)*fan*(1+.13*fold+.057*margin*crinkle+.054*x*twist)
    const edge=.71*x
    const budRadius=.14*(1-t)+.32*fan
    const foldDepth=.046*sin(x*9+1.7*t+phase)+.017*sin(x*19+6*t+phase)
    const bowl=t*t*(-.21+.19*twist)-.088*x*x*fan
    const curl=(.108+.091*fold)*x*fan+.145*t**6*fold
    const wave=fan*(t*foldDepth+.043*margin*crinkle)+t**4*(.029*flutter-.081*abs(x)*fan*twist)
    const radial=t+.055+.044*twist*t-.066*(1-x*x*fan)*t**7+.021*t**5*flutter
    const X=budRadius*sin(edge)*(1-spread)+(width*x+.09*t*t*fold)*spread
    const Y=-.88*t*(1-spread)+(bowl+curl+wave-f.wilt*t*t*.22)*spread
    const Z=budRadius*cos(edge)*(1-spread)+radial*spread
    return [X*length,Y*length,Z*length]
  })
}

export function apricotCup(){
  return grid(52,20,(u,q)=>{
    const a=2*PI*u,b=PI*2*q
    const flare=.025*cos(5*a)
    const r=.141+.105*sin(b)+.042*cos(b)+.64*flare
    return [r*cos(a),.097+.151*cos(b)+.011*sin(5*a),-r*sin(a)]
  },true)
}
