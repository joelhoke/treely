import * as T from 'three'
import {randomSource,smooth} from '../../engine/tree.js'
import type {Frame} from '../../engine/fruitly/index.js'
import {grid,type XYZ} from './geometry.js'
import {contour} from './morphology.js'
import {undulation} from './microstructure.js'
import {Fibers} from './fibers.js'
import type {Add,Shape} from './anatomy.js'
const {sin,cos,PI,abs,max,min,pow,exp}=Math,tau=2*PI

// The suture is a raised pair of lips, with a narrower dark line between.
// The finer network of folds converges towards both ends. Periodic cells
// keep the grooves continuous across the texture seam.
export function walnutShell(f:Frame,close:boolean){
  const {phase,skinSeed}=f.h
  const rng=randomSource(skinSeed+432)
  const count=19,n=9
  const cells=Array.from({length:count*n},()=>[.09+.82*rng(),.09+.82*rng(),rng()])
  const colors:number[]=[]
  const g=grid(close?224:48,close?132:32,(u,v)=>{
    const a=tau*u,b=PI*(v-.5),s=cos(b),y=sin(b),x=s*cos(a),z=s*sin(a)
    const grain=undulation(.69*x,.29*y,.69*z,phase)
    const ripple=undulation(.23*z,.13*y,.23*x,phase)
    const theta=a+.081*ripple+.029*grain+.041*sin(9*b+phase)+.058*sin(5*a+4*y+phase)
    const U=count*(theta/tau+1),V=n*v+.38*ripple+.12*grain
    let first=8,second=8,stain=0
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const p=Math.floor(U)+i,q=Math.floor(V)+j
      const [dx,dy,dye]=cells[(p%count)+count*((q+n)%n)]
      const dist=(U-p-dx)**2+1.22*(V-q-dy)**2
      if(dist<first){second=first;first=dist;stain=dye}
      else second=min(second,dist)
    }
    const edge=Math.sqrt(second)-Math.sqrt(first)
    const crease=exp(-64*edge*edge)*(.68+.32*stain)
    const furrow=pow(.5+.5*sin(13*theta+1.07*cos(4*a-2*b)+1.74*ripple),8)
    const seam=abs(sin(a-1.02-.075*sin(3*b+phase)-.035*ripple-.017*grain))*s
    const lips=exp(-((seam-.056)**2)*505)
    const crack=exp(-seam*seam*2600)
    const scar=pow(max(0,y),65)+pow(max(0,-y),145)
    const shade=(1+.18*grain+.17*ripple-.51*crease-.34*furrow+.14*lips)*(1-.89*crack)*(1-.82*scar)
    colors.push(shade,shade*(1-.21*crease-.23*furrow),shade*(1-.35*crease-.25*furrow))
    const radius=.5*pow(s,.94)*(1+.049*y+.032*ripple+.017*grain+.059*lips-.053*crack-.029*crease-.04*furrow)
    const tip=.5*y-.044*pow(max(0,-y),26)-.025*pow(max(0,y),41)
    return [radius*cos(a),tip+.012*s*s*ripple,radius*sin(a)]
  },true)
  return g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
}

// A walnut hull fractures in irregular pieces. Preserve the two shucks
// and their seats, but peel each edge back separately along a torn margin.
// Both walls and the narrow broken edge form one closed sectionable shell.
export function walnutHull(f:Frame,close:boolean,add:Add,shape:Shape){
  const {phase,skinSeed}=f.h,{width:w,height:l,opening}=f
  const spread=1-(1-opening)**3
  const detail=close?1:0
  const rind=new T.Color('#a1c03e'),bruise=new T.Color('#3a1a11'),pith=new T.Color('#f0dfb7')
  const tissue=new T.Color()
  // The fibrous stem-end seat remains visible between the torn edges
  // after the shell drops, and contacts the nut while the hull is open.
  add('Seed bed',shape('walnut bed',()=>new T.SphereGeometry(.5,20,16)),0,.382*l,0,
    .248*w,.169*l,.221*w,'#825129',1,'inside')
  for(let i=0;i<2;i++){
    const sign=i?-1:1
    const pivot=phase+i*PI
    const cache:Shape=!f.wilt&&(opening===0||opening===1)?(name,build)=>shape(name+detail+' '+i+' '+opening,build):(_,build)=>build()
    function surface(side:number,y:number,depth:number,colors?:number[]):XYZ{
      const edge=abs(side),end=side*sign<0?0:PI
      const front=(1-sign*side)*.5
      const jag=.14*sin(7*y+phase+end)+.043*sin(15*y+end)+.017*sin(48*y+2*phase)+.009*sin(116*y+end)
      const lobe=.13*sin(12*y+4*i+phase)+.052*sin(18*y+phase+i)+.26*sin(5*y+4*i)
      const torn=spread*(.15+.85*front)*(1-smooth((y-.41)/.47))*(1.32+lobe+.09*cos(y*4))
      const a=pivot+side*(PI*.5-torn*.85)+jag*edge**3
      const [x,b,z]=contour(f,a,y,close)
      const t=1-y*y,fold=spread*edge**4*t*(.095+.19*sin(y*8+phase+i))
      const thick=.15*depth*(.93+.135*sin(12*y+phase)+.06*cos(8*a))
      const r=1-thick+fold,away=opening**1.56*(1-y)*.195
      if(colors){
        const grade=undulation(x*1.5,b*1.21,z*1.5,phase)+.5*undulation(3*x,5*b,3*z,phase)
        const rim=smooth((edge-.89+grade*.14)/.11)*smooth(opening*17)
        const rot=smooth((rim+.59*grade-.24)/.66)
        const tone=.89+.44*grade+.12*sin(3*a+y)
        tissue.copy(rind).lerp(bruise,.96*rot)
        tissue.lerp(pith,smooth((depth-.20)/.37)*(.86-.29*rot))
        const shade=tone*(1-.74*depth**4-.13*rot)
        colors.push(tissue.r*shade,tissue.g*shade,tissue.b*shade)
      }
      const offset=spread*edge**2*(.042*sin(6*y+phase+i)+.007*sin(23*y+2*i))*t
      return [x*r+away*cos(pivot),b*(1-.12*depth)+offset+spread*(.098+.072*t*edge**2)*max(0,-y)**2,z*r+away*sin(pivot)]
    }
    const shell=cache('walnut hull',()=>{
      const colors:number[]=[]
      const g=grid(close?100:30,close?108:34,(u,q)=>{
        const across=u*10
        const side=across<4?across*.5-1:across<5?1:across<9?1-(across-5)*.5:-1
        const depth=across<4?0:across<5?across-4:across<9?1:10-across
        return surface(side,sin((q-.5)*PI),depth,colors)
      },true)
      return g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    })
    const valve=add('Valve',shell,0,0,0,w,l,w,'#a7b648',0,'outer')
    valve.material.color.set('#b4f874').lerp(new T.Color('#ffeaff'),f.ripe)
    if(!close||!opening)continue
    const fibers=cache('walnut torn threads',()=>{
      const rng=randomSource(skinSeed+709*i),threads=new Fibers(5)
      for(let j=0;j<165;j++){
        const side=j%2?-1:1,y=1.78*rng()-.92
        const p=new T.Vector3(...surface(side,y,.54+.42*rng()))
        const len=(.014+.10*rng()**3)*spread,bend=rng()-.5
        const drift=new T.Vector3(-side*sin(pivot+PI*.5*side),bend,side*cos(pivot+PI*.5*side))
        threads.strand(t=>p.clone().addScaledVector(drift,len*t).addScaledVector(
          new T.Vector3(.34*cos(pivot),-.72,.34*sin(pivot)),len*t*t),.0015+.0017*rng(),
          new T.Color('#795321'),new T.Color('#f9e5ad'))
      }
      return threads.geometry()
    })
    add('Hull fibers',fibers,0,0,0,w,l,w,'#ffffff',0,'fiber')
  }
}
