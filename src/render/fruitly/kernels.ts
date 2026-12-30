import * as T from 'three'
import type {Form} from '../../engine/registry.js'
import {ramp,type Frame} from '../../engine/fruitly/index.js'
import {walnutShell} from './walnut.js'
import {grid} from './geometry.js'
import type {Add,Shape} from './anatomy.js'

const {PI,cos,sin,abs,pow,max}=Math
const kinds:Partial<Record<Form,{shell:string,inside:string,width:number,height:number,depth:number}>>={
  juglansRegia:{shell:'#e1b888',inside:'#e6b66a',width:.65,height:.68,depth:.62},
  juglansNigra:{shell:'#66391c',inside:'#eed696',width:.63,height:.62,depth:.63},
  caryaIllinoinensis:{shell:'#9b5621',inside:'#dbac74',width:.70,height:.81,depth:.66},
  caryaOvata:{shell:'#d6ae77',inside:'#eed6a6',width:.61,height:.68,depth:.58},
  caryaLaciniosa:{shell:'#ba8749',inside:'#f1ddad',width:.68,height:.76,depth:.63},
  prunusAmygdalus:{shell:'#c69751',inside:'#fff6dc',width:.62,height:.75,depth:.44},
  pistaciaVera:{shell:'#e2c39d',inside:'#a5ab42',width:.76,height:.82,depth:.72},
  aleuritesMoluccanus:{shell:'#6a4833',inside:'#e9dfc3',width:.68,height:.73,depth:.68}
}

// A single hard shell rides out of the separating shuck. The kernel and its
// grooves share that shell's local axes all the way to the final seed view.
export function hardShell(f:Frame,cut:boolean,close:boolean,add:Add,shape:Shape){
  const {v,phase,seeds}=f.h,kind=v.kind,spec=kinds[kind]
  if(!spec||!seeds||f.day<f.h.set)return false
  const opens=v.profile!.releaseSeeds
  if(opens?f.released:!cut)return true
  const walnut=kind==='juglansRegia'||kind==='juglansNigra'
  const black=kind==='juglansNigra',almond=kind==='prunusAmygdalus',pecan=kind==='caryaIllinoinensis'
  const hickory=pecan||kind==='caryaOvata'||kind==='caryaLaciniosa'
  const folded=walnut||hickory
  const pistachio=kind==='pistaciaVera'
  const material=new T.Color('#e4d9af').lerp(new T.Color(spec.shell),ramp(f.progress,.32,.92))
  if(kind==='juglansRegia')material.lerp(new T.Color('#c98657'),ramp(f.progress,.52,.94)*(1-ramp(f.opening,.51,1)))
  const scale=.16+.84*ramp(f.progress,0,.73)
  const w=f.width*scale,l=f.height*scale
  const dx=spec.width*w,dy=spec.height*l,dz=spec.depth*w
  const shell=shape('ridged shell'+close,()=>kind==='juglansRegia'?walnutShell(f,close):grid(close?108:32,close?74:18,(u,q)=>{
    const a=2*PI*u,b=PI*(q-.5),s=cos(b),y=sin(b)
    const suture=pow(abs(cos(a)),34)*s
    const furrow=cos(13*a+1.5*sin(6*y+phase)+.51*cos(4*a+16*y))
    const ridges=black?.09*s*(furrow+.49*cos(27*a+7*y+3*furrow)):
      hickory?.056*cos(4*a+.09*sin(6*y)):almond?-.07*pow(max(0,sin(28*a+2*cos(9*y))*sin(36*y)),4):0
    const taper=almond?.87+.23*y:pecan?.95+.038*y:1
    const slit=pistachio?.43*pow(max(0,sin(a)),32)*max(0,.56-.44*y):0
    const r=.5*pow(s,pecan?.69:.92)*taper*(1+.063*suture+ridges-slit)
    return [r*cos(a),y*.5,r*sin(a)]
  },true))
  add('Nut shell',shell,0,0,0,dx,dy,dz,material,3,opens?'inside':undefined)
  if(!cut)return true
  const seed=shape('cotyledon folds',()=>grid(close?96:30,close?66:20,(u,q)=>{
    const a=2*PI*u,b=PI*(q-.5),s=cos(b),y=sin(b)
    const fold=cos(4*a+.21*sin(7*b+phase))
    const cleft=pow(.5+.5*fold,3),ripple=.043*sin(11*a+3*cos(6*b))+.038*cos(20*b+3*a)
    const r=folded?.46*pow(s,.78)*(1-(walnut?.48:.38)*cleft+ripple):
      .48*pow(s,.88)*(almond?.89+.21*y:.985)
    return [r*cos(a),y*.5,r*sin(a)]
  },true))
  const fill=(black?.68:walnut?.8:pecan?.88:.82)*(.35+.65*ramp(f.progress,.21,.84))
  if(almond||pistachio)add('Seed coat',seed,0,0,0,dx*(fill+.028),dy*(fill+.02),dz*(fill+.028),
    almond?'#ab6539':'#9b4d4b',4)
  add('Kernel',seed,0,0,0,dx*fill,dy*fill,dz*fill,spec.inside,5)
  return true
}
