import {calyxPoint,contour} from './morphology.js'
import * as T from 'three'
import {clamp} from '../../engine/tree.js'
import {undulation} from './microstructure.js'
import type {Frame} from '../../engine/fruitly/index.js'
const {sin,cos,PI,pow}=Math
export type XYZ=[number,number,number]
export function grid(cols:number,rows:number,point:(u:number,v:number)=>XYZ,wrap=false,reverse?:(col:number)=>boolean){
  const vertices=(cols+1)*(rows+1)
  const p=new Float32Array(3*vertices),uv=new Float32Array(2*vertices)
  const ix=vertices>65535?new Uint32Array(6*cols*rows):new Uint16Array(6*cols*rows)
  let cursor=0
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const a=i/cols,b=j/rows
    const k=j*(cols+1)+i,[x,y,z]=point(a,b)
    p[k*3]=x;p[k*3+1]=y;p[k*3+2]=z
    uv[k*2]=a;uv[k*2+1]=b
    if(i<cols&&j<rows){
      if(reverse?.(i)){
        ix[cursor++]=k;ix[cursor++]=k+cols+1;ix[cursor++]=k+cols+2
        ix[cursor++]=k;ix[cursor++]=k+cols+2;ix[cursor++]=k+1
      }else{
        ix[cursor++]=k;ix[cursor++]=k+cols+1;ix[cursor++]=k+1
        ix[cursor++]=k+1;ix[cursor++]=k+cols+1;ix[cursor++]=k+cols+2
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2))
  g.setIndex(new T.BufferAttribute(ix,1));g.computeVertexNormals()
  if(wrap){
    const n=g.getAttribute('normal'),a=new T.Vector3(),b=new T.Vector3()
    for(let j=0;j<=rows;j++){
      const k=j*(cols+1)
      a.fromBufferAttribute(n,k).add(b.fromBufferAttribute(n,k+cols)).normalize()
      n.setXYZ(k,a.x,a.y,a.z);n.setXYZ(k+cols,a.x,a.y,a.z)
    }
  }
  return g
}
export function pomegranateCup(phase:number,close:boolean){
  const colors:number[]=[]
  const g=grid(close?144:48,close?32:16,(u,v)=>calyxPoint(u,v,phase,colors),true)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}
// Broad asymmetry shared by the fruit silhouette and inner citrus envelope.
// The microscopic peel displacement stays on the skin.
export function radialVariation(th:number,alpha:number,phase:number,skew:number){
  return (.013*sin(th*3+phase+alpha)+.014*sin(2*th+phase)+skew*.07*cos(th))*cos(alpha)
}
// Local up points to the stem. A calyx and a stem depression have distinct depths.
export function fruitBody(f:Frame,res=104,detail=false){
  const {v,phase,skew}=f.h,apple=v.kind==='apple',cherry=v.kind==='cherry'
  if(v.profile)return grid(res,Math.max(Math.floor(res*.68),v.profile.shape==='tube'||v.profile.shape==='beaded'?Math.min(res*2,6*v.profile.seeds):0),(u,t)=>
    contour(f,2*PI*u,sin(PI*(t-.5)),detail),true)
  // The large ripples are fixed in seed space. Their physical depth
  // grows with the shell scale. Fine relief also responds to swelling
  // in the material, without changing coordinates under each pore.
  const relief=detail?(cherry?.0031:apple?v.key==='russet'?.006:.0043:.0073):0
  const tip=cherry?.03:apple?.11:v.key==='navel'||v.key==='orange-cara-cara'?.07:.017
  return grid(res,Math.floor(res*.68),(u,t)=>{
    const th=u*PI*2,alpha=(t-.5)*PI,y=sin(alpha),s=cos(alpha)
    const rib=cos(th*5+phase)*(.009+.037*pow(Math.abs(y),3))*(v.key==='granny'?.62:1)
    const seam=Math.pow(Math.max(0,cos(th-phase)),105)
    const w=apple?pow(s,.79)*(1+rib+.108*y-.055*y*y):cherry?pow(s,.86)*(1+.113*y-.05*seam):pow(s,.95)*(1+rib*.18)
    const irregular=radialVariation(th,alpha,phase,skew)
    const crease=f.wilt?f.wilt*(.017*sin(13*th+4*alpha+phase)+.013*sin(21*th-7*alpha)+.014*cos(6*th+alpha)):0
    const r=w*(.5+irregular+crease)
    const top=apple?.179:cherry?.14:.025
    const h=.5*y-top*Math.exp(-Math.pow((1-t)*10,2))+tip*Math.exp(-Math.pow(t*11,2))
    const x=r*cos(th)+skew*.048*y,b=h+(apple?rib*.61:0)*s,z=r*sin(th)
    if(!relief)return [x,b,z]
    const d=relief*undulation(x,b,z,f.h.skinPhase)
    return [x+d*s*cos(th),b+d*y,z+d*s*sin(th)]
  },true)
}
// A pitted shell with a raised suture around the cherry stone. Keep the
// kernel inside the same proportions through the hardening stage.
export function stone(f:Frame,kernel=false){
  const phase=f.h.phase
  return grid(72,48,(u,t)=>{
    const a=2*PI*u,b=PI*(t-.5),s=cos(b),y=sin(b)
    const ridge=pow(Math.abs(cos(a-phase)),36)*s
    const grain=undulation(s*cos(a),y*.6,s*sin(a),phase)
    const taper=kernel?1-.22*y-.09*y*y:1+.10*y
    if(f.h.v.kind==='phoenixDactylifera'||f.h.v.kind==='phoenixCanariensis'){
      const groove=pow(Math.max(0,sin(a+.026*sin(4*b))),14)*s
      const r=.5*pow(s,.67)*(1-.38*groove+.027*grain)
      return [r*cos(a),y*.5,r*sin(a)]
    }
    if(f.h.v.kind==='peach'&&!kernel){
      const vein=sin(13*a+1.32*sin(4*b+phase)+.82*sin(25*a-9*b))
      const groove=pow(1-Math.abs(vein),2)*s
      const r=.49*s*(1+.18*y-.05*y*y+.13*ridge+.115*grain-.12*groove)
      return [r*cos(a)+.043*y*y,.5*y,r*sin(a)]
    }
    const r=.5*s*(taper+(kernel?.037:.083)*ridge+(kernel?.033:.064)*grain)
    return [r*cos(a)+.044*y*y,.5*y,r*sin(a)]
  },true)
}
// Flute the core around the five carpels and taper each pip to its tip.
export function appleCore(f:Frame){
  const phase=f.h.phase
  return grid(88,50,(u,t)=>{
    const a=u*2*PI,b=PI*(t-.5),y=sin(b)
    const lobe=cos(5*(a-phase)+.3*y)
    const r=.5*cos(b)*(1+.15*lobe+.045*sin(a*3-phase)-.06*y)
    return [r*cos(a),.5*y,r*sin(a)]
  },true)
}
export function pip(){
  return grid(28,22,(u,t)=>{
    const a=u*2*PI,b=PI*(t-.5),y=sin(b)
    const r=.5*cos(b)*(1-.27*y-.16*y*y+.06*cos(2*a))
    return [r*cos(a)+.08*y*y,.5*y,r*sin(a)]
  },true)
}
// Bruguiera has a long fluted tube with one free point between each
// pair of petals. Dimensions are fractions of the open flower diameter.
// The socket is at the origin and local +Y points away from the twig.
export function mangroveTube(count:number,close:boolean){
  return grid(count*(close?8:3),close?16:6,(u,v)=>{
    const a=2*PI*u,t=1-Math.abs(2*v-1)
    const r=.065+.142*t+.023*sin(PI*t)+.016*t*cos(count*a)-(v>.5?.026:0)
    return [r*cos(a),.44*t,r*sin(a)]
  },true)
}
export function mangrovePoint(close:boolean){
  return grid(close?12:5,close?12:3,(u,t)=>{
    const a=2*PI*u,b=pow(1-t,.78)
    return [.166+.197*t+.037*sin(PI*t)+.031*b*cos(a),.343+.582*t,.053*b*sin(a)+.019*t*t]
  },true)
}
export function petal(f:Frame,i:number,length:number,spread:number,compact=false){
  const cherry=f.h.v.kind==='cherry'||f.h.v.kind==='prunusCerasus',orange=f.h.v.kind==='orange'||f.h.v.profile?.anatomy==='citrus',ruffled=f.h.v.kind==='pomegranate'
  const r=Math.sin(i*51+f.h.phase),a=(.035+.49*spread)*PI
  return grid(compact?4:ruffled?42:20,compact?3:ruffled?32:21,(u,t)=>{
    const x=u*2-1
    const w=(.45+.55*spread)*(orange?.295:.475)*(1+.12*r)*Math.pow(clamp(sin(PI*t)),orange?.72:.43)*(.6+.65*t)
    const notch=cherry?.085*Math.exp(-x*x*19)*t**5:0
    // Pleats travel out along the petal from a smooth base. Their
    // amplitude vanishes at the tip where the two margins meet.
    const fan=sin(x*12+2*t+i)+.49*sin(24*x+4*t+r)+.23*cos(37*x-7*t+i)
    const ridge=(ruffled?.066:.012)*pow(clamp(sin(PI*t)),.49)*fan*t
    const l=t*(1+.025*r)-notch+.48*ridge
    const curve=(x*x*.14+.05*sin(6*t+x*4)*x+.024*r*x)*sin(PI*t)+.029*sin(x*6+i)*t*t+ridge
    // In bud the margins wrap around the style and the tips meet over it.
    const budRadius=.14*(1-t)+.29*Math.pow(Math.max(0,sin(PI*t)),.78)
    const fold=1-spread,edge=x*(.78+.04*r)
    const closed=budRadius*(1+.048*r+.05*x)
    const X=closed*sin(edge)*fold+(x*w+.056*r*t*t)*spread
    const Y=-(.85+.04*r)*l*fold+(-l*cos(a)+curve+.12*t*t*spread)*spread
    const Z=closed*cos(edge)*fold+(l*sin(a)+.055)*spread
    // Dry tissue puckers along the veins and rolls in at the margins.
    const dry=f.wilt*t
    const pleat=.043*sin(15*x+4*t+i)+.025*sin(23*t+i)
    return [length*X*(1-.34*dry),length*(Y+dry*(pleat-.13*x*x)),length*(Z-.18*dry*t)]
  })
}
export function leaf(length:number,width:number,bend:number,thick=false,oblong=false){
  // The studio blade is a closed lamina. Walk the underside, the margin and
  // the upper surface in one ring. Both faces retain the same vein coordinates.
  const small=length<8,cols=small?6:16
  const count=thick?cols*2+2:cols
  const across=(i:number)=>i<=cols?i/cols:Math.max(0,(count-1-i)/cols)
  const g=grid(count,small?14:80,(u,t)=>{
    const i=Math.round(u*count),s=2*across(i)-1
    const edge=small||oblong?1:1-.033*(Math.floor(t*80)%2)*Math.abs(s)**5
    const taper=Math.max(0,sin(t*PI))
    const wide=width*Math.pow(taper,oblong?.65:.82)*(oblong?.91+.18*t:1.09-t*.21)*edge
    const offset=thick?(i<=cols||i===count?-1:1)*(.066+.054*(1-s*s)+.062*Math.exp(-95*s*s))*Math.pow(taper,.4):0
    return [length*t,length*(.27*sin(PI*t)-bend*t*t)+wide*(.126*Math.abs(s)+.076*sin(t*15+1.2)*s*s)+offset,wide*s+length*.083*sin(PI*t)]
  },thick)
  if(thick){
    const uv=g.getAttribute('uv')
    for(let i=0;i<uv.count;i++)uv.setX(i,across(i%(count+1)))
  }
  return g
}
export function curve(points:XYZ[],r:number,end=.7,cap=false){
  const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
  const thin=r<.2,steps=thin?6:12,n=thin?5:9
  // Filaments have two short spans. Sample their arc length four times
  // per tube segment and reuse the center for the entire ring.
  if(thin)path.arcLengthDivisions=steps*4
  const g=new T.TubeGeometry(path,steps,r,n,false),p=g.getAttribute('position')
  for(let ring=0;ring<=steps;ring++){
    const t=ring/steps,k=t*(1-end),c=path.getPointAt(t)
    for(let j=0;j<=n;j++){
      const i=ring*(n+1)+j
      p.setXYZ(i,p.getX(i)*(1-k)+k*c.x,p.getY(i)*(1-k)+k*c.y,p.getZ(i)*(1-k)+k*c.z)
    }
  }
  if(cap){
    const last=p.count-n-1,ix=Array.from(g.index!.array)
    for(let j=1;j<n-1;j++)ix.push(0,j+1,j,last,last+j,last+j+1)
    g.setIndex(ix)
  }
  return g
}
