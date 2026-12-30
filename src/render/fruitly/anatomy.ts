import * as T from 'three'
import {ramp,sample,type Frame} from '../../engine/fruitly/index.js'
import {grid,stone} from './geometry.js'
import {coneScale,sheoak,sweetgum} from './armor.js'
import {coneDirection} from '../../engine/fruitly/collection.js'
import {conifer} from './conifers.js'
import {sycamore,banksia} from './heads.js'
import {skinFibers} from './fibers.js'
import {hazelCluster} from './hazel.js'
import {persimmon} from './persimmon.js'
import {walnutHull} from './walnut.js'
import {hardShell} from './kernels.js'
import {valves,nuts,gumCup} from './valves.js'
import {pulp,cashew,mace,fluff} from './interiors.js'
import {chambers,crown} from './pomegranate.js'
import {contour} from './morphology.js'

const {PI,cos,sin,sqrt,pow,min,max}=Math,tau=2*PI
type Shell='fiber'|'outer'|'inside'|'hole'|'skin'
export type Add=(name:string,g:T.BufferGeometry,x:number,y:number,z:number,dx:number,dy:number,dz:number,
  color:string|T.Color,layer:number,show?:Shell)=>T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
export type Shape=(key:string,create:()=>T.BufferGeometry)=>T.BufferGeometry
// A separate, tapered woody scale with a thicker shield at its free end.
// Local X is radial, local Y is along the axis.
function scale(){
  return grid(20,16,(u,v)=>{
    const a=u*tau,x=sin(PI*(v-.5)),r=pow(max(0,cos(PI*(v-.5))),.61)*(.76+.32*x)
    return [x*.5,r*sin(a)*.5-.085*x*x,r*cos(a)*.5]
  },true)
}
export function segmented(f:Frame){
  const p=f.h.v.profile
  return p&&(f.h.v.kind==='acerRubrum'&&f.day>=f.h.set||f.h.v.kind==='sandbox'||p.anatomy==='cone'||p.anatomy==='aggregate'||
    (p.opening==='valves'||p.opening==='burst')&&f.day>=f.h.set)
}
export function structures(f:Frame,cut:boolean,close:boolean,add:Add,shape:Shape,ball:(n?:number)=>T.BufferGeometry,cupOnly=false){
  const {h,width:w,height:l,progress:t}=f,{v,phase}=h,p=v.profile!
  const {anatomy:a,structure=v.kind}=p
  const z=w*p.depth,grow=ramp(t,0,.54),filled=f.day>=h.set&&h.seeds>0
  const embryo=.15+.85*grow
  const brown=new T.Color('#bdca75').lerp(new T.Color(v.skin),ramp(t,.33,.94))
  const coat=new T.Color('#ffefc2').lerp(new T.Color('#68331b'),ramp(t,.12,.74))
  // Most uncut specimens require no auxiliary sphere at all.
  const unit=()=>ball(close?18:10),fine=()=>ball(close?38:14)
  const blade=()=>shape('scale',scale)
  const part=(name:string,x:number,y:number,b:number,dx:number,dy:number,dz:number,color:string|T.Color,layer=3,show?:Shell)=>
    add(name,unit(),x*w,y*l,b*z,dx*w,dy*l,dz*z,color,layer,show)
  const shell=(name:string,x:number,y:number,b:number,dx:number,dy:number,dz:number,color:string|T.Color,layer=3,show?:Shell)=>
    add(name,fine(),x*w,y*l,b*z,dx*w,dy*l,dz*z,color,layer,show)
  const radial=(o:T.Mesh,angle:number,tilt=0)=>{
    o.rotation.order='YXZ';o.rotation.y=-angle;o.rotation.z=tilt
    return o
  }
  const seed=(x:number,y:number,b:number,dx:number,dy:number,dz:number,ang=0,visible=false)=>{
    const size=embryo
    const seed=part(filled?'Seed coat':'Ovule',x,y,b,dx*size,dy*size,dz*size,coat,5,visible?'inside':undefined)
    radial(seed,ang)
    if(filled&&cut)radial(part('Kernel',x,y,b,dx*size*.78,dy*size*.87,dz*size*.76,'#fbe5a0',6),ang)
  }
  if(v.kind==='acerRubrum'&&filled){
    const pair=h.samara,side=pair?.slot===1?-1:1
    const mate=pair&&sample(pair.other,f.day)
    // Form the primary rib and the branching veins in the membrane
    // itself. They stay seated when its trailing edge curls in flight.
    const membrane=(sign:number)=>shape('maple wing'+close+sign,()=>{
      const tint:number[]=[]
      const g=grid(close?96:18,close?54:14,(u,q)=>{
        const a=tau*u,y=sin(PI*(q-.5)),x=cos(a),t=.5-.5*y
        const reach=pow(max(0,1-y*y),.394)*(.64+.37*t)
        const fan=x*sign*.5+.5
        const rib=pow(.5+.5*cos(74*fan+8*t+4*sin(3*t+fan)+.6*sin(29*t+5*fan)),4)
        const border=pow(fan,11),shine=.8+.57*rib+.49*border+.14*sin(61*t+2*a)
        tint.push(shine,.61+1.18*border+.36*rib,.74+.29*rib)
        const twist=.18*y+.11*sin(5*t+phase)
        const curl=.34*fan**3+.27*sin(8*t+a)-.21*x*x+.068*rib
        return [(.5*x+sign*(.135*y+.046*sin(5*t)))*reach,.5*y+.019*x*reach,
          reach*(sin(a)*(.31+.24*border)+curl+twist*x)]
      },true)
      g.setAttribute('color',new T.Float32BufferAttribute(tint,3))
      return g
    })
    // Both nutlets meet at the same end of the pedicel. Grow the blade
    // outwards from each nutlet, leaving the seed inside the thick pole.
    function half(frame:Frame,sign:number){
      const {width:d,height:length}=frame
      const angle=pair&&!pair.other.reason?sign:0
      const tilt=angle*.56,dx=angle*d*.19,dy=l*.5-.136*length
      const pigment=new T.Color('#b6ca52').lerp(new T.Color('#db3444'),ramp(frame.progress,.28,.9))
      const mark=(mesh:T.Mesh)=>{
        mesh.userData.individual=frame.h.p.seed
        mesh.rotation.z=tilt
        return mesh
      }
      const seedEnd=new T.Color('#91a73e').lerp(new T.Color('#966130'),ramp(frame.progress,.64,1))
      mark(add('Nutlet',fine(),dx,dy,0,.53*d,.31*length,.41*d,seedEnd,0,'outer'))
      mark(add('Wing',membrane(sign),dx+.406*length*sin(tilt),dy-.406*length*cos(tilt),0,
        1.06*d,.925*length,.117*d,pigment,0,'outer'))
      if(cut){
        const size=.21+.79*ramp(frame.progress,0,.54)
        for(const [name,scale,layer,color] of [['Seed coat',1,5,'#7d4126'],['Kernel',.75,6,'#f8e5b2']] as const){
          mark(add(name,unit(),dx,dy,0,.39*d*size*scale,.25*length*size*scale,.31*d*size*scale,color,layer))
        }
      }
    }
    half(f,side)
    if(mate&&mate.attached&&mate.day>=mate.h.set&&mate.h.seeds&&!mate.h.reason)half(mate,-side)
    return
  }
  if(structure==='rimu'){
    // A naked seed sits clear of the fleshy cone. There is no second,
    // enclosed seed inside the receptacle.
    const d=.29+.71*grow,y=-.174-.166*d
    shell(filled?'Exposed seed':'Ovule',0,y,0,.64*d,.39*d,.64*d,filled?'#38291e':'#bdb06d',0,'outer')
    if(cut&&filled)shell('Kernel',0,y,0,.46*d,.31*d,.46*d,'#ffdf9e',4)
    return
  }
  if(v.kind==='sandbox'){
    // One flattened seed per chamber. The radial walls remain separate
    // solids, so an oblique cut through an opening can reveal air.
    const g=shape('chamber'+close,()=>grid(close?32:12,close?28:10,(u,q)=>{
      const y=sin((q-.5)*PI),r=pow(max(0,1-y*y),.46),a=tau*u
      const x=.24*r*cos(a)
      return [x,.49*y,.221*(.257+x)*r*sin(a)]
    },true))
    shell('Receptacle',0,.375,0,.38,.275,.38,'#845333',0,'outer')
    if(f.released)return
    const split=pow(f.opening,4)
    for(let i=0;i<p.seeds;i++){
      const theta=phase+tau*i/p.seeds,r=.257+.261*split,x=r*cos(theta),b=r*sin(theta),y=-.16*split
      const shade=brown.clone().multiplyScalar(.94+.11*cos(i*13+h.skinPhase))
      radial(add('Chamber wall',g,x*w,y*l,b*z,w,l,z,shade,0,'outer'),theta,-1.13*split)
      if(!cut||f.released)continue
      radial(part('Locule',x,y,b,.34,.73,.082,'#573019',1),theta,-1.13*split)
      const d=filled?embryo:.14
      radial(part(filled?'Seed coat':'Ovule',x,y,b,.30*d,.61*d,.072*d,coat,2),theta,-1.13*split)
      if(filled)radial(part('Kernel',x,y,b,.258*d,.56*d,.059*d,'#ffdfaa',3),theta,-1.13*split)
    }
    return
  }
  if(a==='cone'||a==='aggregate'){
    if(v.kind==='sycamore')return sycamore(f,cut,close,add,shape,ball)
    if(v.kind==='sweetgum')return sweetgum(f,cut,close,add,shape,ball)
    if(structure==='banksia')return banksia(f,cut,close,add,shape,ball)
    if(v.kind==='sheoak')return sheoak(f,cut,close,add,shape,ball)
    const tall=v.aspect>1.5,round=p.shape==='round',n=p.seeds
    const axis=a==='cone'?'Cone axis':'Receptacle'
    const diam=.245
    shell(axis,0,0,0,diam,.974,diam,'#805129',0,'skin')
    if(cut)shell('Core column',0,0,0,diam*.61,.938,diam*.61,'#ddaf6b',1)
    if(f.released&&p.remnant==='axis')return
    if(a==='cone'&&coneDirection[v.kind])return conifer(f,cut,close,add,shape,ball)
    const thin=['larch','spruce','douglas','blackSpruce','redcedar'].includes(structure)
    const block=['cypress','dawn','alerce','redwood','sequoia','yakushima'].includes(structure)
    const woody=a==='cone'?shape('shield'+close,()=>coneScale(thin,block,close)):blade(),bract=structure==='douglas'||structure==='bristle'
    for(let i=0;i<n;i++){
      const q=(i+.5)/n,y=.44-.88*q,theta=phase+i*2.399963
      const flare=pow(sin(PI*q),round?.47:.64)*(round?1:1+.47*y)
      const radius=.17+.325*flare
      const unitWidth=min(.30,(tall?1.81:1.53)/sqrt(n))
      const width=(.81+flare)*unitWidth*(1-.12*f.opening)
      const height=l*min(.34,(thin?.89:block?1.58:1.16)/sqrt(n))*(1-.16*f.opening)
      // Pivot at the heel. The free end projects farther as it dries,
      // leaving the inner seed bed visible below the neighboring scale.
      const initial=-(thin?.81:round?.39:.55)-.083*sin(i*11)+.66*y
      const tilt=initial+(thin?.45:.48)*f.opening
      const len=(radius-.061)*w/cos(initial)
      const ctr=.061+.5*len*cos(tilt)/w,x=cos(theta),b=sin(theta)
      const centerY=l*y+len*.5*(sin(tilt)-sin(initial))
      const shade=brown.clone().multiplyScalar(.86+.24*cos(17*i+h.skinPhase))
      const name=a==='cone'?'Cone scale':structure==='tulip'?'Samara':'Fruit unit'
      radial(add(name,woody,w*x*ctr,centerY,z*b*ctr,len,height,w*width,shade,0,'outer'),theta,tilt)
      if(bract&&close)radial(part('Bract',x*radius,y-.028,b*radius,.14,.036,.062,'#e6b578',0,'outer'),theta,-.65)
      if(filled&&!f.released&&(cut||close)){
        const size=a==='cone'?.085:.121
        const d=min(size,.86/sqrt(n))*embryo*(.51+.49*flare)
        const r=a==='cone'?.061+len*.38*cos(tilt)/w:ctr+.035
        const center=(centerY+height*(a==='cone'?.164:.33)-len*.12*sin(tilt))/l
        const red=structure==='magnolia'||structure==='yulan'
        radial(part('Scale seed',r*x,center,r*b,d,d*w/l*.83,d*.59,red?'#ca3317':coat,1,'inside'),theta,tilt*.6)
        if(cut)radial(part('Kernel',r*x,center,r*b,d*.74,d*w/l*.61,d*.4,'#efce88',2),theta,tilt*.6)
      }
    }
    return
  }
  if(a==='capsule'&&p.shape==='nut'&&segmented(f)&&filled){
    gumCup(f,cut,close,add,shape,ball)
    return
  }
  if(v.kind==='corylusColurna'&&segmented(f))return hazelCluster(f,cut,close,add,shape)
  if(v.kind==='juglansRegia'&&segmented(f)){
    walnutHull(f,close,add,shape)
    hardShell(f,cut,close,add,shape)
    return
  }
  const hinges=segmented(f)&&!(f.released&&p.remnant==='shed')?valves(f,cut,close,add,shape):[]
  if(f.released&&p.remnant==='shed')return
  if(a==='husk'&&hardShell(f,cut,close,add,shape))return
  if(hinges.length&&a==='husk'&&filled){
    nuts(f,cut,add,shape)
    return
  }
  if(hinges.length&&v.kind==='nutmeg'&&filled){
    if(!f.released)mace(f,cut,add,shape,ball)
    return
  }
  if(a==='pomegranate')crown(f,close,add,shape)
  if(v.kind==='diospyrosVirginiana'){
    persimmon(f,close,add,shape)
  }else if(structure==='persimmon'){
    const sepals=blade()
    for(let i=0;i<4;i++){
      const theta=phase+i*tau/4,r=.152
      radial(add('Calyx lobe',sepals,r*w*cos(theta),l*.405,r*z*sin(theta),
        w*.461,l*.079,w*.211,'#687127',0,'outer'),theta,-.26)
    }
  }
  if(a==='nut'&&(!f.released||cupOnly)){
    // Sweep up the inside of the cup and back over its rim. At
    // abscission the acorn travels alone, leaving this bowl on the twig.
    const cup=shape('cup'+close,()=>grid(close?60:22,close?40:16,(u,q)=>{
      const a=tau*u,side=sin((q-.5)*PI),arc=PI*.5*(1-Math.abs(side))
      const r=(.47+.044*Math.tanh(side*15))*sin(arc)
      return [r*cos(a),.192+(.298+.061*side)*cos(arc),r*sin(a)]
    },true))
    const bur=v.kind==='quercusMacrocarpa'
    const dried=ramp(t,.7,.99)
    const cupTint=(green:string,dry:string)=>new T.Color(green).lerp(new T.Color(dry),dried)
    add('Cup',cup,0,0,0,w,l,z,bur?cupTint('#849248','#6d482b'):'#7e542c',0,'outer')
    if(bur){
      // Imbricate shields on the dome. Each row bends farther out
      // as the scales approach the soft, tangled fringe at the lip.
      const shield=shape('bur shield'+close,()=>grid(close?12:6,close?13:6,(u,q)=>{
        const a=tau*u,r=pow(sin(PI*q),.53)
        return [.041*cos(a)*r+.054*q*q,-.162*q,.069*sin(a)*r*(1.18-.48*q)]
      },true))
      const scales=close?146:52
      for(let i=0;i<scales;i++){
        const a=phase+2.4*i,y=(i+.5)/scales,r=.49*sqrt(1-y*y)
        const size=close?1+.17*sin(i*8):1.48
        const tint=cupTint(i%3?'#b9c577':'#dae397',i%3?'#977342':'#774b26')
        radial(add('Cup scale',shield,r*w*cos(a),(.253+.3*y)*l,r*z*sin(a),
          w*size,l*size,z*size,tint,0,'outer'),a,Math.asin(y)*.96)
      }
      const hooks=[-1,.1,1].map((curl,j)=>shape('bur fringe'+close+j,()=>grid(close?10:6,close?19:9,(u,q)=>{
        const a=tau*u,r=pow(1-q,.75)*(.42+.58*sin(PI*min(1,q*3)))
        const reach=.14*q+.037*sin(PI*q)+.063*sin(6*q+curl)*q*q
        return [reach+.029*sin(a)*r,-.362*q+.108*q**5+.026*q*sin(7*q+curl),
          .039*cos(a)*r+curl*.069*sin(5*q)*q+.042*q*q]
      },true)))
      const count=close?106:43
      for(let i=0;i<count;i++){
        const a=phase+i*2.4,r=.483+.014*cos(i*5)
        const length=1.13+.21*sin(i*13.7)
        const tip=add('Rim scale',hooks[i%3],r*w*cos(a),(.197+.053*sin(i*3.1))*l,r*z*sin(a),
          w*length,l*length,z*(close?1:1.45),cupTint(i%3?'#e0e694':'#b8c86d',i%3?'#95673a':'#c8a366'),0,'outer')
        radial(tip,a,.18*sin(i*1.7))
        tip.rotateY(.37*cos(3.9*i))
      }
    }else if(close)for(let i=0;i<80;i++){
      const angle=2.4*i+phase,y=(i+.5)/80,r=.509*sqrt(1-y*y)
      radial(part('Cup scale',r*cos(angle),.206+.338*y,r*sin(angle),.107,.078,.15,i%2?'#805f36':'#926b37',0,'outer'),angle,-.78*y)
    }
    if(cupOnly)return
  }
  if(a==='wing'){
    const sal=v.kind==='shoreaRobusta',four=v.kind==='combretumImberbe'
    const n=sal?5:four?4:structure==='apitong'?2:structure==='cabbage'?13:structure==='hornbeam'?3:1
    for(let i=0;i<n;i++){
      const theta=phase+i*tau/n
      const angle=four||structure==='elm'?0:structure==='cabbage'?-.55:sal?-.41:-.21
      const vein=structure==='cabbage'?.02:structure==='elm'?.962:sal?.24:four?1:.56
      const length=sal&&i>2?.43:1
      // The membrane is thin through the depth. Its vein starts at the
      // seed-bearing end, independent of the viewer's direction.
      const offset=-.27*l*sin(angle)*length
      const wing=add('Wing',fine(),offset*cos(theta),l*(.069-.28*(1-length)),offset*sin(theta),w*vein,.84*l*length,.077*z,'#ceb477',0,'outer')
      radial(wing,theta,angle)
      if(close&&structure!=='cabbage'&&angle)for(const k of [-1,0,1]){
        const reach=offset+w*vein*k*.095
        const rib=add('Wing vein',unit(),reach*cos(theta),l*(.069-.28*(1-length)),reach*sin(theta),.021*w,.702*l*length,.088*z,'#a17d46',0,'outer')
        radial(rib,theta,angle-.14*k*w/l)
      }
    }
  }
  if(a==='cashew'&&filled)cashew(f,cut,add,shape)
  if(structure==='mangrove'&&filled){
    const length=1.96*ramp(t,.09,.93)
    if(length>.001){
      const y=-.4-length*.5
      shell('Propagule',0,y,0,.255,length,.255,'#83923e',0,'outer')
      if(cut)shell('Embryo',0,y,0,.14,length*.98,.14,'#ede0b0',2)
    }
  }
  if(close&&t>0&&(a==='coconut'||v.kind==='rambutan'||p.surface==='velvet')){
    const tint=new T.Color(v.kind==='rambutan'?'#9dd255':'#e0e1af').lerp(new T.Color('#ffffff'),ramp(t,.21,.92))
    add(a==='coconut'?'Coir':v.kind==='rambutan'?'Recurved hairs':'Down',
      shape('outer fibers',()=>skinFibers(f)),0,0,0,w,l,w,tint,0,'fiber')
  }
  if(p.surface==='spines'&&t>0&&v.kind!=='rambutan'&&!hinges.length&&a!=='multiple'){
    const horse=structure==='horse',n=horse?54:close?335:86
    const spikes=shape('point',()=>{
      const colors:number[]=[]
      const g=grid(v.kind==='durian'?5:9,8,(u,q)=>{
        const tip=ramp(q,.59,.96)
        colors.push(1-.36*tip,1-.67*tip,1-.81*tip)
        const r=.5*pow(1-q,horse?2.12:.94)*min(1,q*12)
        return [r*cos(u*tau)+.104*q*q,q-.5,r*sin(u*tau)]
      },true)
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
      return g
    })
    for(let i=0;i<n;i++){
      const y=(i+.5)*2/n-1,theta=phase+i*2.399963,rad=sqrt(1-y*y)
      const [x,b,d]=contour(f,theta,y,close)
      const axis=new T.Vector3(cos(theta)*rad,y*w/l,sin(theta)*rad).normalize()
      const len=w*(horse?.159:.116)*(.79+.22*cos(i*52))*embryo
      const size=w*(horse?.155:2.37/sqrt(n))*embryo
      const tip=add('Spine',spikes,
        x*w+axis.x*len*.31,b*l+axis.y*len*.31,d*w+axis.z*len*.31,size,len,size,
        brown.clone().multiplyScalar(.92+.22*sin(i*9+h.skinPhase)),0,'outer')
      tip.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis)
      tip.rotateY(theta+.63*sin(17*i))
    }
  }
  if(a==='citrus'||!cut&&!segmented(f))return
  // Inside an unopened ovary, distinguish the ovules from the kernels,
  // pulp and hard coats that only develop after successful fruit set.
  if(!filled&&a!=='fig'&&a!=='pome'&&a!=='empty'){
    const count=min(8,p.seeds)
    for(let i=0;i<count;i++){
      const theta=phase+i*tau/count,r=count>1?.12:0
      part('Ovule',r*cos(theta),0,r*sin(theta),.095,.142,.095,'#f9df9e',3)
    }
    return
  }
  if(a==='pomegranate')return chambers(f,close,add,shape,ball)
  if(filled&&pulp(f,cut,close,add,shape,ball))return
  if(v.kind==='asiminaTriloba'){
    // A flattened coat and its kernel share a slightly bowed long axis.
    // One slot of clearance between rows keeps the broad faces separated.
    const bean=shape('pawpaw seed'+close,()=>grid(close?36:16,close?26:12,(u,q)=>{
      const a=tau*u,y=sin(PI*(q-.5)),r=pow(max(0,1-y*y),.43)*(.5-.046*y)
      const hilum=Math.exp(-48*(y+.69)**2-14*(1+cos(a)))
      const edge=1+.058*cos(2*a-.37*y)+.017*sin(8*a+9*y)
      return [r*edge*cos(a)+.091*y*y+.019*y+.045*hilum,.5*y,r*edge*sin(a)*(1-.19*hilum)]
    },true))
    const pitch=.70/max(1,h.seeds-1)
    const length=min(.159,1.86*pitch)*l*embryo
    for(let i=0;i<h.seeds;i++){
      const y=pitch*(i-(h.seeds-1)*.5),side=i%2?1:-1
      const x=side*.116+.097*(2*y)**2-.034+.08*h.skew*y
      const angle=.22*sin(phase+5*i)
      const place=(name:string,size:number,color:string|T.Color,layer:number)=>
        radial(add(name,bean,x*w,y*l,.017*w*sin(phase+i),
          .164*w*embryo*size,length*size,.076*w*embryo*size,color,layer),angle)
      place('Seed coat',1,coat.clone().lerp(new T.Color('#361710'),ramp(t,.27,.91)),5)
      place('Kernel',.79,'#fbe5a0',6)
    }
    return
  }
  if(v.kind==='pouteriaSapota'){
    seed(0,0,0,.42,.56,.34,phase)
    return
  }
  if(v.kind==='chrysophyllumCainito'||v.kind==='gambeyaAlbida'||v.kind==='borassusFlabellifer'||p.structure==='persimmon'){
    const star=v.kind==='chrysophyllumCainito'||v.kind==='gambeyaAlbida'
    const palm=v.kind==='borassusFlabellifer'
    for(let i=0;i<h.seeds;i++){
      const angle=phase+i*tau/h.seeds,r=palm?.218:.18,x=r*cos(angle),b=r*sin(angle)
      if(star)radial(part('Seed chamber',x,0,b,.356,.54,.142,'#fff4da',3),angle)
      seed(x,0,b,palm?.346:.246,palm?.539:.396,palm?.343:.085,angle)
    }
    return
  }
  if(a==='berry'&&p.seedWidth&&h.seeds<=7){
    // Follow the reference seed through each cultivar's different proportions.
    // Fit opposing faces at the centre and keep each elliptical seed within
    // its own angular sector. A solitary plum seed needs no such narrowing.
    const n=h.seeds,length=min(.76,p.seedLength/(v.aspect*v.width))
    const width=p.seedWidth/v.width,r=n===1?0:n===2?.19:.22
    const radialSpan=min(width,n===1?.73:.34)
    const limit=n<3?.47:1.91*sqrt(r*r-.25*radialSpan*radialSpan)*Math.tan(PI/n)
    const tangentialSpan=n===1?.92*radialSpan:min(width,limit)
    for(let i=0;i<n;i++){
      const angle=phase+i*tau/n
      seed(r*cos(angle),0,r*sin(angle),radialSpan,length,tangentialSpan,angle)
    }
    return
  }
  if(a==='stone'){
    const date=v.kind==='phoenixDactylifera'||v.kind==='phoenixCanariensis'
    const stoneWidth=date?.427:min(.75,max(.24,p.seedLength/v.width*(v.kind==='peach'?.88:.62)))
    const d=stoneWidth*(1.31-.31*grow),length=date?.69:min(.78,p.seedLength/(v.width*v.aspect))*1.04
    const depth=structure==='mango'?.52:1
    const color=new T.Color('#dae19c').lerp(new T.Color('#b87a40'),ramp(t,.18,.49))
    if(structure==='mango')add('Stone fiber',shape('fibrous pit',()=>stone(f)),0,0,0,
      w*d*1.199,l*length*1.109,z*d*1.03*depth,'#ffcf68',2)
    add('Endocarp',shape('stone',()=>stone(f)),0,0,0,w*d,l*length,z*d*.83*depth,color,3)
    shell('Seed coat',0,0,0,d*.58*embryo,length*.76*embryo,d*.48*embryo*depth,coat,4)
    shell('Kernel',0,0,0,d*.49*embryo,length*.68*embryo,d*.39*embryo*depth,'#ffe6b4',5)
  }else if(a==='seed'){
    shell('Seed coat',0,-.119,0,.62*embryo,.69*w/l*embryo,.62*embryo,coat,3)
    for(const sign of [-1,1])shell('Cotyledon',sign*.133*embryo,-.119,0,.307*embryo,.632*w/l*embryo,.546*embryo,'#e8ca86',4)
    shell('Embryo',0,-.119+.125*embryo,0,.068*embryo,.14*embryo,.066*embryo,'#fbf5bd',5)
  }else if(a==='fig'){
    const y=p.shape==='pear'?-.082:0
    shell('Chamber cavity',0,y,0,.49,.51,.49,'#a74235',4,'hole')
    for(let i=0;i<p.seeds;i++){
      const q=2*(i+.5)/p.seeds-1,r=.245*sqrt(1-q*q),angle=i*2.399963+phase
      const x=r*cos(angle),b=r*sin(angle)
      const flower=part('Inner flower',x,.255*q+y,b,.048,.092,.048,i%3?'#f8ad7e':'#ffdd95',6,'inside')
      flower.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(x,q*.245,b).normalize())
      if(filled)part('Achene',x,.255*q+y,b,.026*embryo,.034*embryo,.026*embryo,'#f1da95',7)
    }
  }else if(a==='coconut'){
    // A mature coconut has an inner cavity. The cut shell and the
    // endosperm both return to that cavity, above the remaining liquid.
    if(v.kind==='palm'){
      shell('Endocarp',0,0,0,.756,.736,.756,'#51311f',2)
      shell('Endosperm',0,0,0,.688,.668,.688,'#fffaf1',3)
      const d=.62-.172*grow,height=.604-.168*grow
      shell('Chamber cavity',0,0,0,d,height,d,'#e7decd',4,'hole')
      const pool=shape('water',()=>grid(42,22,(u,q)=>{
        const a=tau*u,b=min(1,q*22/21)*1.364
        const r=q===1?0:.498*sin(b)
        return [r*cos(a),-.498*cos(b),r*sin(a)]
      },true))
      add('Liquid',pool,0,0,0,w*d,l*height,z*d,'#c3d3c6',4,'inside')
    }else{
      // Follow both lobes of the double coconut through the section.
      const lobes=shape('double coconut',()=>grid(60,42,(u,q)=>contour(f,tau*u,sin(PI*(q-.5))),true))
      add('Endocarp',lobes,0,0,0,w*.818,l*.842,w*.818,'#593424',2)
      add('Endosperm',lobes,0,0,0,w*.741,l*.766,w*.741,'#fff0d3',3)
      for(const sign of [-1,1])shell('Liquid',sign*.173,0,0,.193,.414,.272,'#d4d6bc',4)
    }
    part('Embryo',.05,.28,0,.083,.099,.088,'#e1cf91',5)
  }else if(structure==='horse'||v.kind==='macadamia'){
    const horse=structure==='horse',d=(horse?.804:.742)*embryo
    shell('Chamber cavity',0,0,0,.824,.829,.824,'#faedc3',2,'hole')
    shell('Nut shell',0,0,0,d,d*.959,d,horse?'#702414':'#80532c',3,'inside')
    if(horse)shell('Seed scar',0,.441*d,0,.54*d,.116*d,.493*d,'#cbad80',4,'inside')
    shell('Kernel',0,0,0,d*(horse?.89:.746),d*(horse?.836:.72),d*(horse?.89:.746),'#fbe0a1',5)
  }else if(a==='aril'&&p.seeds===1||a==='nut'||a==='husk'&&p.seeds===1||a==='propagule'){
    const single=(a==='aril'?.59:.77)*embryo
    if(a==='aril')shell('Aril',0,0,0,.873,.875,.873,v.kind==='nutmeg'?'#ce371c':'#fffae5',2)
    shell('Endocarp',0,0,0,single,single*.935,single,coat,3)
    shell(a==='propagule'?'Embryo':'Kernel',0,0,0,single*.82,single*.81,single*.82,a==='aril'?'#926242':'#f6df9f',4)
  }else if(a==='coffee'){
    // The two beans have opposed flat faces, each scored by a crease.
    const bean=shape('coffee',()=>grid(36,28,(u,q)=>{
      const a=tau*u,y=sin(PI*(q-.5)),s=pow(max(0,1-y*y),.41)
      const groove=pow(max(0,-cos(a+.153*sin(4*y))),52)
      return [(.036+s*(max(0,cos(a))*.337+.067*groove)),.376*y,.339*s*sin(a)]
    },true))
    for(const sign of [-1,1]){
      add('Seed coat',bean,0,0,0,w*1.048*embryo,l*1.051*embryo,z*1.055*embryo,'#e6cd91',3).rotation.y=sign===1?0:PI
      add('Bean',bean,0,0,0,w*embryo,l*embryo,z*embryo,'#aebb79',4).rotation.y=sign===1?0:PI
    }
  }else if(a==='beans'){
    shell('Placenta',0,0,0,.18,.83,.18,'#efd89b',2)
    for(let i=0;i<35;i++){
      const row=Math.floor(i/5),theta=i*tau/5+phase+row*.07,y=(row-3)*.1
      const r=.21*(1-3*y*y),x=cos(theta)*r,b=sin(theta)*r
      radial(part('Pulp',x,y,b,.241,.143,.233,'#fff6d9',3),theta)
      radial(part('Bean',x,y,b,.146*embryo,.099*embryo,.146*embryo,'#8a4935',4),theta)
      radial(part('Cotyledon',x,y,b,.121*embryo,.085*embryo,.126*embryo,'#b27b89',5),theta)
    }
  }else if(a==='pods'||a==='capsule'){
    const line=a==='pods'&&v.kind!=='guanacaste'||v.aspect>3
    const n=p.seeds
    const floss=['silkFloss','kapok','aspen','euphrates','willow'].includes(structure)
    // Each tuft has a tapered, rippled outline. Its ridges run along
    // the local axis of the fibers even after the pod starts to split.
    const tuftMesh=floss?shape('floss'+close,()=>grid(close?32:14,close?20:10,(u,q)=>{
      const a=u*tau,y=sin((q-.5)*PI)
      const strand=1+.095*cos(a*9+2*y)+.041*sin(a*13-3*y)+.081*y
      const r=.5*strand*pow(max(0,1-y*y),.62)
      return [r*cos(a),y*.5+.032*r*sin(a*6),r*sin(a)+.144*y*y]
    },true)):null
    if(!segmented(f)&&!floss&&v.kind!=='cassia'&&v.kind!=='tamarind')
      shell('Locule',0,0,0,.69,.89,.65,'#765032',2)
    if(!f.released||p.remnant==='whole')for(let i=0;i<n;i++){
      const q=(i+.5)/n-.5,y=q*(line?.86:.63),theta=i*2.399963+phase
      const r=line?0:.207*sqrt(1-3.8*y*y)
      const x=line&&p.shape==='beaded'?.12*(4*y*y-.5):r*cos(theta)
      if(floss){
        const spread=sqrt(1-4*y*y)*(.224+.09*f.opening)
        const axis=spread*cos(theta),b=spread*sin(theta)
        const size=.267*(.65+.35*grow+.31*f.opening)
        const tuft=add('Floss',tuftMesh!,axis*w,y*l,b*z,size*w,1.59*size*w,size*z*.83,
          i%2?'#fffce9':'#efe9dd',3,'inside')
        radial(tuft,theta,.43*sin(11*i))
        if(close){
          const filaments=add('Seed floss',shape('fluff'+i,()=>fluff(h.skinSeed+i)),axis*w,y*l,b*z,
            size*w,size*w*1.59,size*z*.83,'#ffffff',0,'fiber')
          filaments.quaternion.copy(tuft.quaternion)
        }
        const r=spread+size*.395
        radial(part('Seed coat',r*cos(theta),y,r*sin(theta),.089,.116/v.aspect,.094,'#38231b',5,'inside'),theta)
        if(cut)radial(part('Kernel',r*cos(theta),y,r*sin(theta),.066,.083/v.aspect,.07,'#e1c895',6),theta)
        continue
      }
      if(v.kind==='cassia'&&i>0)part('Partition',0,y-.43/n,0,.875,.12/n,.875,'#bc9061',3)
      const d=line?min(.6,.68*v.aspect/n):min(.36,.87/Math.cbrt(n))
      if(hinges.length){
        const money=v.kind==='money',bottle=structure==='bottle'||structure==='flame'
        const blue=v.kind==='traveler',plate=p.shape==='plate'
        const j=i%hinges.length
        // Stagger each row across its valve. The flat jacaranda capsule
        // has a broad bed, while long pods narrow towards the two ends.
        const angle=tau*Math.floor(i/2)/Math.ceil(n/2)
        const u=plate?.514*cos(angle):.089*sin(i*17)
        const row=plate?.591*sin(angle):2*y
        const breadth=money?.302:bottle?.262:plate?.208:blue?.226:
          line?min(d,.505*sqrt(1-row*row)):min(d,2.15/hinges.length,.68*h.aspect*hinges.length/n)
        const size=breadth*embryo
        const height=line?.68*l*embryo/n:w*size
        const {point:pos,inward,transform}=hinges[j].seat(u,row,size*.5,height/l)
        if(blue){
          const aril=add('Blue aril',unit(),pos.x,pos.y,pos.z,w*size,w*size*.86,z*size,'#2679d4',3,'inside')
          aril.quaternion.setFromRotationMatrix(transform)
          pos.addScaledVector(inward,.338*w*size)
        }
        const shade=bottle?'#ffbe38':money?'#8d4320':blue?'#38231b':coat
        const span=blue?.51*size:size
        const dy=blue?w*span:height
        const shell=add('Seed coat',unit(),pos.x,pos.y,pos.z,w*span,dy,z*span,shade,5,'inside')
        shell.quaternion.setFromRotationMatrix(transform)
        if(cut){
          const g=shell.scale
          add('Kernel',unit(),pos.x,pos.y,pos.z,g.x*.81,g.y*.86,g.z*.82,'#ffe5a5',6).quaternion.copy(shell.quaternion)
        }
      }else seed(x,y,r*sin(theta),d,line?.69/n:d/v.aspect,line?.42:d,line?0:theta)
    }
  }else if(a==='wing'){
    seed(0,p.shape==='wing'?-.246:0,0,p.shape==='wing'?.52:.49,.264,.59)
  }else if(a==='berry'||a==='fleshyCone'||a==='aril'||a==='husk'){
    const n=p.seeds,aril=a==='aril'
    if(aril)for(let j=0;j<5;j++){
      const theta=phase+j*tau/5
      radial(part('Partition',.19*cos(theta),0,.19*sin(theta),.44,.74,.025,'#edce8f',2),theta)
    }
    for(let i=0;i<n;i++){
      const theta=phase+(aril?(i%5+.3+.41*(Math.floor(i/5)%2))*tau/5:i*2.399963)
      const y=n<=5?0:((i+.5)/n-.5)*.67
      const r=(n===1?0:a==='berry'?.133:.25)*sqrt(1-4*y*y),x=r*cos(theta),b=r*sin(theta)
      const d=min(a==='berry'?.167:.383,1/Math.cbrt(n)*.67)
      if(aril)radial(part('Aril',x,y,b,d*1.07,d/v.aspect,d*.86,v.flesh,3),theta)
      seed(x,y,b,d*.71,min(.44,d/v.aspect*.8),d*.54,theta)
    }
  }else if(a==='empty')shell('Unfilled chamber',0,0,0,.414,.424,.392,'#866547',3)
}
