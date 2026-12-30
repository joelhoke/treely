import * as T from 'three'
import {ramp,type Frame} from '../../engine/fruitly/index.js'
import {randomSource} from '../../engine/tree.js'
import type {Add,Shape} from './anatomy.js'
import {Fibers} from './fibers.js'
import {grid} from './geometry.js'

const {PI,sin,cos,sqrt,pow,max,min,abs}=Math,tau=2*PI
const radial=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0)
type Ball=(n?:number)=>T.BufferGeometry

// A narrow achene flares at its outer end. The indented rim, central
// style and the seed inside it all lie on the same radius of the head.
function achene(close:boolean){
  const colors:number[]=[]
  const rings=close?[
    [0,0,.32],[.05,.12,.58],[.6,.24,.76],[.84,.36,.48],[.91,.505,.66],
    [.953,.49,1],[.981,.34,1.26],[.987,.21,.94],[1,.105,1.23],[1.013,0,.76]
  ]:[[0,0,.3],[.88,.52,.55],[.96,.43,1.27],[1,0,.7]]
  const g=grid(close?12:6,rings.length-1,(u,v)=>{
    const [x,r,c]=rings[Math.round(v*(rings.length-1))],a=tau*u
    const lobe=.5+.5*cos(6*a),rib=1+.14*lobe+.07*sin(3*a+.53)
    const light=c*(.81+.31*lobe)
    colors.push(light,light,light*.93)
    return [x+.034*r*(lobe+sin(3*a)-.5),r*rib*sin(a),r*rib*cos(a)]
  },true)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}

type Fruitlet={dir:T.Vector3,reach:number,roll:number,tone:number,order:number}
function fruitlets(n:number,phase:number,seed:number){
  const rng=randomSource(seed)
  // Rank by a broken, oblique front so the head loses patches from one
  // side. A fruitlet keeps its place and the same hairs through rewind.
  return Array.from({length:n},(_,i)=>{
    const y=2*(i+.5)/n-1,r=sqrt(1-y*y),az=phase+i*2.39996323
    const a=az+.023*sin(6*az+17*y)
    const dir=new T.Vector3(r*cos(a),y+.022*r*cos(11*az-7*y),r*sin(a))
    dir.add(new T.Vector3(rng()-.5,rng()-.5,rng()-.5).multiplyScalar(.044)).normalize()
    const order=-y+.48*dir.x-.39*dir.z+.2*cos(6*a+3*y)*r+.31*(rng()-.5)
    return {dir,order,reach:.309+.056*rng()+.009*cos(9*a+y*5),roll:tau*rng(),tone:.55+.87*rng()}
  }).sort((a,b)=>a.order-b.order)
}

function bristles(units:Fruitlet[],tuft:boolean){
  const hairs=new Fibers(tuft?3:5,tuft?3:4)
  for(const {dir,reach,roll,tone} of units){
    const tangent=new T.Vector3().crossVectors(dir,up).normalize()
    if(tuft){
      // Basal plumes stand up between the neighboring fruits, then
      // fan out into the cleared space along the disintegrating edge.
      const root=new T.Color('#a56228'),tip=new T.Color('#ffe3a2').multiplyScalar(tone)
      for(let j=0;j<9;j++){
        const out=tangent.clone().applyAxisAngle(dir,roll+j*tau/9)
        const length=.289+.052*sin(roll+4.1*j)
        hairs.strand(t=>dir.clone().multiplyScalar(.105+t*length).addScaledVector(out,.004+.028*t+.06*t**4),
          .0037,root,tip,.52)
      }
    }else{
      const out=tangent.applyAxisAngle(dir,roll)
      const root=new T.Color('#71901a'),tip=new T.Color('#ffe586').lerp(new T.Color('#e47728'),.5+.5*sin(roll*5))
      const end=.15+reach+.019+.034*sin(roll)
      hairs.strand(t=>dir.clone().multiplyScalar(.386+(end-.386)*t)
        .addScaledVector(out,.005*t+.03*(.7+.45*cos(roll*3))*t**3),.0079,root,tip,.58)
    }
  }
  return hairs.geometry()
}

// Each lost fruit exposes a tiny attachment scar in the core. Compare
// only directions close enough in latitude to affect this mesh ring.
function headCore(units:Fruitlet[]){
  const colors:number[]=[],n=units.length
  let band:Fruitlet[]=[]
  const g=grid(184,92,(u,v)=>{
    const a=tau*u,y=sin(PI*(v-.5)),r=sqrt(1-y*y),x=r*cos(a),z=r*sin(a)
    if(u===0)band=units.filter(({dir})=>abs(dir.y-y)<3/sqrt(n))
    let nearest=0
    for(const {dir} of band)nearest=max(nearest,x*dir.x+y*dir.y+z*dir.z)
    const socket=1-ramp((1-nearest)*n,.04,1.25),light=1.19-.94*socket
    colors.push(light,light,light*.93)
    const d=.167-.013*socket
    return [x*d,y*d,z*d]
  },true)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}

export function sycamore(f:Frame,cut:boolean,close:boolean,add:Add,shape:Shape,ball:Ball){
  const {width:w,height:l,h}=f,dry=ramp(f.progress,.58,.97)
  const flower=(1-f.shed)*f.open
  const tint=new T.Color('#659422').lerp(new T.Color(h.v.flower),flower).lerp(new T.Color('#b7752c'),dry)
  const stem=new T.Color('#76902d').lerp(new T.Color('#826043'),dry)
  const n=close?h.v.profile!.seeds:96
  const units=fruitlets(n,h.phase,h.skinSeed),diameter=1.88/sqrt(n)
  const core=close?shape('head core',()=>headCore(units)):ball(14),size=close?1:.324
  add('Receptacle',core,0,0,0,w*size,l*size,w*size,stem,0,'outer')
  if(f.released)return
  const g=shape('achene'+close,()=>achene(close))
  const seed=cut&&h.seeds&&f.day>=h.set?ball(10):null
  // A patch has one set of transforms shared by its caps and both
  // kinds of bristles. The first tufts spread before any fruits leave.
  const groups=26,front=1.19*f.opening-.19
  for(let i=max(0,Math.floor(front*groups));i<groups;i++){
    const departing=!!f.releaseView
    const patch=departing?units.slice(-1):units.slice(Math.floor(n*i/groups),Math.floor(n*(i+1)/groups))
    const flare=ramp(front-i/groups,-.19,.02)
    for(const {dir,reach,roll,tone} of patch){
      const axis=new T.Vector3(dir.x*w,dir.y*l,dir.z*w)
      const s=axis.length(),rot=new T.Quaternion().setFromUnitVectors(radial,axis.normalize())
      const len=reach+.037*flare
      const o=add('Fruit unit',g,.15*w*dir.x,.15*l*dir.y,.15*w*dir.z,s*len,w*diameter,w*diameter,
        tint.clone().multiplyScalar(tone),0,'outer')
      o.quaternion.copy(rot);o.rotateX(roll)
      if(seed){
        const d=.15+len*.51
        add('Scale seed',seed,dir.x*w*d,dir.y*l*d,dir.z*w*d,s*len*.62,w*diameter*.26,w*diameter*.26,'#ffdb97',1).quaternion.copy(rot)
      }
    }
    if(!close)continue
    const tips=shape((departing?'departing styles':'styles')+i,()=>bristles(patch,false))
    const plumes=shape((departing?'departing plumes':'plumes')+i,()=>bristles(patch,true))
    const length=1+.118*(1-dry)+.041*flower+.037*flare
    add('Fruitlet bristles',tips,0,0,0,w*length,l*length,w*length,
      new T.Color('#ffffff').lerp(new T.Color('#ff7554'),flower).lerp(new T.Color('#e0a577'),dry),0,'fiber')
    const spread=1+.49*flare
    add('Achene hairs',plumes,0,0,0,w*spread,l*spread,w*spread,'#ffffff',0,'fiber')
  }
}

type Socket={angle:number,y:number,width:number,height:number,tilt:number}
const radius=(y:number)=>.371*pow(max(0,1-4*y*y),.36)
function sockets(f:Frame){
  const {phase,skinSeed,v}=f.h,n=v.profile!.seeds/2
  const serrata=v.kind==='banksia'
  const rng=randomSource(skinSeed+112)
  return Array.from({length:n},(_,i)=>{
    const y=.61*((i+.5)/n-.5)+.056*(rng()-.5)
    return {angle:phase+i*2.399963+(serrata?.57:.46)*(rng()-.5),y,tilt:(rng()-.5)*(serrata?.67:.44),
      width:(serrata?.341+.168*rng():.356+.106*rng())*(1-y*y*1.51),height:serrata?.185+.108*rng():.181+.085*rng()}
  })
}

// Carve the flower spike first. Each paired valve and the recess behind
// it use the same tilted ellipse, even when the others are different sizes.
function hollowAt(pockets:Socket[],aspect:number,a:number,y:number,r:number){
  let hollow=0
  for(const p of pockets){
    const dy=(y-p.y)*aspect
    if(abs(dy)>.22||cos(a-p.angle)<.53)continue
    const dz=sin(a-p.angle)*r,c=cos(p.tilt),s=sin(p.tilt)
    const d=((dy*c+dz*s)/(.49*p.height))**2+((dz*c-dy*s)/(.48*p.width))**2
    hollow=max(hollow,1-ramp(d,.16,1.12))
  }
  return hollow
}

function spike(f:Frame,pockets:Socket[],close:boolean){
  const colors:number[]=[],{aspect,skinPhase:phase}=f.h
  const g=grid(close?270:48,close?214:40,(u,v)=>{
    const a=tau*u,y=.5*sin(PI*(v-.5)),r=radius(y)
    const hollow=hollowAt(pockets,aspect,a,y,r)
    // Raised collars and recessed floret scars, staggered and buckled
    // across the spike. Both terms repeat exactly at the back seam.
    const row=48*y+3*u+.21*sin(9*a-17*y)+.18*sin(11*a-31*y)
    const column=52*u+.32*sin(9*a+36*y)+.41*sin(6*a-13*y+phase)+.25*cos(PI*(row-3*u))
    const d=(column-Math.round(column))**2+(row-Math.round(row))**2
    const hole=1-ramp(d,.008,.139),rim=(1-hole)*(1-ramp(d,.15,.46))
    const chip=sin(117*a+41*y)*cos(322*y-53*a)
    const pale=sin(3*a+phase+14*y)*cos(27*y-4*a)
    const bare=ramp(sin(2*a+phase+6*y)*cos(5*y-2*a)+.28*chip+.22*sin(6*a+15*y),.62,1.36)
    const ash=(.42+1.31*rim-.39*hole+.32*chip+.16*pale)*(1-.89*hollow)
    colors.push(ash*(1+.41*pale+.99*bare),ash*(1+.42*bare),ash*(1-.17*pale))
    const depth=r*(1+.024*pale+.021*chip+.029*rim-.037*hole)-.145*hollow
    return [depth*cos(a),y,depth*sin(a)]
  },true)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}

// Sweep a closed cross-section from one corner of a follicle to the
// other. The projecting edge lifts while the heel stays buried in wood.
// Each row gives radial depth, height, lift and linear color multipliers.
function valve(close:boolean,opening:number,serrata:boolean){
  const section=[
    [-.52,.09,0,.19,.13,.08],[-.30,.32,0,.48,.41,.34],
    [-.07,.47,.04,.62,.61,.6],[.12,.435,.13,.69,.69,.68],
    [.285,.33,.24,.85,.84,.82],[.415,.225,.29,1.23,1.18,1.1],
    [.51,.181,.31,.61,.62,.63],[.56,.131,.32,2.26,2.23,2.11],
    [.56,.077,.32,1.53,1.62,1.65],[.492,.006,.317,.17,.16,.16],
    [.395,.045,.30,.36,.16,.07],
    serrata?[.195,.108,.242,1.22,.36,.11]:[.195,.108,.242,1.75,.34,.07],
    serrata?[.016,.165,.157,2.14,.77,.21]:[.016,.165,.157,4.46,.93,.14],
    serrata?[-.16,.178,.084,1.41,.43,.13]:[-.16,.178,.084,1.91,.35,.07],
    [-.35,.136,.015,.65,.14,.046],[-.47,.045,0,.22,.06,.02]
  ]
  const colors:number[]=[]
  const g=grid(section.length,close?40:12,(u,v)=>{
    const [depth,h,lift,red,green,blue]=section[Math.round(u*section.length)%section.length]
    const side=sin((v-.5)*PI),arch=pow(max(0,1-side*side),.556)
    const grain=sin(17*side+3*u)*cos(39*side+4*sin(tau*u))
    const chip=.022*grain+.009*cos(55*side+sin(tau*u))
    const light=(.56+.5*arch)*(.92+.19*grain+.1*cos(37*side))
    colors.push(light*red,light*green,light*blue)
    const x=arch*(depth+chip-.11*lift*opening)-.39*side*side
    const y=arch*(h+lift*opening)*(1+.048*grain+.058*sin(6*side))
    return [x,y,.5*side]
  },true)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}

// A concave lining returns to meet the two valves at the sides.
// Keep it inside the carved volume so it cannot show through a closed lip.
function lining(close:boolean){
  const colors:number[]=[]
  const g=grid(close?22:10,close?16:8,(u,v)=>{
    const a=tau*u,t=sin(v*PI),edge=t*t
    const light=.34+.68*edge-.17*sin(a)*t
    colors.push(light,light*.79,light*.55)
    return [-.163+.084*edge-.038*cos(v*PI),.354*t*sin(a),.418*t*cos(a)]
  },true)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}

function stubble(f:Frame,pockets:Socket[]){
  const rng=randomSource(f.h.skinSeed+687)
  const scars=new Fibers(2,4)
  const dark=new T.Color('#151312')
  for(let i=0;i<2400;i++){
    const a=i*2.39996323+f.h.phase+.058*rng(),y=rng()-.5,r=radius(y)
    if(hollowAt(pockets,f.h.aspect,a,y,r)>.04)continue
    const x=cos(a),z=sin(a),length=.018+.036*rng(),bend=.022*(rng()-.5)
    const tip=new T.Color('#786f59').multiplyScalar(.28+.94*rng())
    scars.strand(t=>{
      const d=r-.017+t*length
      return new T.Vector3(d*x-z*t*bend,y+.018*y*t,d*z+x*t*bend)
    },.008+.006*rng(),dark,tip,.56)
  }
  return scars.geometry()
}

function styles(f:Frame){
  const rng=randomSource(f.h.skinSeed+317)
  const flowers=new Fibers(5,4)
  for(let i=0;i<1900;i++){
    const a=i*2.39996323+f.h.phase+.051*rng(),y=(rng()-.5)*.974
    const x=cos(a),z=sin(a),r=radius(y)
    const length=.126+.133*rng(),bend=.061*(rng()-.5)
    const shade=.73+rng()*.56
    flowers.strand(t=>{
      const reach=r-.04+length*t
      const hook=(.051-.046*y)*t*t-.077*t**5
      return new T.Vector3(reach*x-z*t*bend,y-hook,reach*z+x*t*bend)
    },.007+.007*rng(),new T.Color('#785221'),new T.Color('#fff5c1').multiplyScalar(shade),.45)
  }
  return flowers.geometry()
}

// The bent remains of the styles persist around the woody follicles.
// Sample the same recesses as the lining, leaving a margin for each lip.
// https://plantnet.rbgsyd.nsw.gov.au/cgi-bin/NSWfl.pl?page=nswfl&lvl=sp&name=Banksia~serrata
function persistentStyles(f:Frame,pockets:Socket[]){
  const rng=randomSource(f.h.skinSeed+5287)
  const hairs=new Fibers(6,3)
  for(let i=0;i<2500;i++){
    const a=2.39996323*i+f.h.phase+.13*rng(),y=.98*(rng()-.5),r=radius(y)
    if(hollowAt(pockets,f.h.aspect,a,y,r)>.001)continue
    const x=cos(a),z=sin(a),length=.089+.116*rng(),bend=.146*(rng()-.5)
    const curl=.022+.069*rng(),wave=6*rng()
    const tone=new T.Color('#815e43').lerp(new T.Color('#d9d3c5'),rng()**2).multiplyScalar(.48+.61*rng())
    hairs.strand(t=>{
      const reach=r-.031+length*(t-.27*t**4)
      const twist=bend*t*t+.012*sin(wave+6*t)*t
      return new T.Vector3(reach*x-z*twist,y+curl*t*t+.011*sin(wave+9*t)*t,reach*z+x*twist)
    },.004+.005*rng(),new T.Color('#302219'),tone,.29)
  }
  return hairs.geometry()
}

export function banksia(f:Frame,cut:boolean,close:boolean,add:Add,shape:Shape,ball:Ball){
  const {width:w,height:l,h,opening}=f,pockets=sockets(f)
  const serrata=h.v.kind==='banksia'
  const age=ramp(f.progress,.12,.99)
  const wood=new T.Color('#92754a').lerp(new T.Color('#58483c'),age).lerp(new T.Color('#3f4043'),opening)
  const axis=shape('spike'+close,()=>spike(f,pockets,close))
  add('Receptacle',axis,0,0,0,w,l,w,wood,0,'outer')
  if(cut)add('Core column',ball(28),0,0,0,w*.278,l*.963,w*.278,'#ba8551',1)
  if(close&&f.progress<.9){
    const length=.83+.32*f.open-.63*ramp(f.progress,0,.9)
    const color=new T.Color('#9f9b50').lerp(new T.Color('#fff3c9'),f.open)
      .lerp(new T.Color('#985f38'),ramp(f.progress,0,.43)).lerp(new T.Color('#372b23'),age)
    add('Spent styles',shape('banksia styles',()=>styles(f)),0,0,0,w*length,l,w*length,color,0,'fiber')
  }
  if(close&&f.progress>.36){
    const size=.85+.15*ramp(f.progress,.36,.86)
    add('Floret scars',shape('scars',()=>stubble(f,pockets)),0,0,0,w*size,l,w*size,'#ece8da',0,'fiber')
  }
  // B. integrifolia loses its perianth and styles before the head ripens.
  if(serrata&&close&&f.progress>.36){
    const spread=.65+.35*ramp(f.progress,.36,.82)
    const tint=new T.Color('#fff4e0').lerp(new T.Color('#9da1ad'),opening)
    add('Persistent styles',shape('persistent',()=>persistentStyles(f,pockets)),0,0,0,
      w*spread,l,w*spread,tint,0,'fiber')
  }
  const growth=ramp(f.progress,0,.53)
  if(!growth)return
  const build=()=>valve(close,serrata?opening*.47:opening,serrata)
  const lip=opening===0||opening===1?shape('valve'+close+opening,build):build()
  const socket=shape('lining'+close,()=>lining(close))
  const surface=new T.Color('#9b7237').lerp(new T.Color(serrata?'#b7a18d':'#604e43'),age)
    .lerp(new T.Color(serrata?'#7e7167':'#595a5b'),opening)
  for(const [i,p] of pockets.entries()){
    const {angle:a,y,width,height,tilt}=p
    const r=radius(y),x=cos(a),z=sin(a)
    const scale=.35+.65*growth,base=r-.103*(1-growth)
    const rot=new T.Quaternion().setFromEuler(new T.Euler(tilt,-a,0,'YXZ'))
    const place=(name:string,g:T.BufferGeometry,d:number,dy:number,dx:number,thickness:number,span:number,
      tint:T.Color|string,layer:number,internal=false)=>{
      const at=new T.Vector3(d,dy,0).applyQuaternion(rot).multiplyScalar(w*scale)
      const part=add(name,g,base*w*x+at.x,l*y+at.y,base*w*z+at.z,w*dx*scale,w*thickness*scale,w*span*scale,
        tint,layer,internal?undefined:layer?'inside':'outer')
      part.quaternion.copy(rot)
      return part
    }
    const shade=surface.clone().multiplyScalar((serrata?.99:.89)+(serrata?.27:.22)*sin(i*17+h.skinPhase))
    // The two valves pivot in opposite directions. The heels remain
    // buried at the same coordinates even when adjacent sockets lag.
    const gap=.234+.171*sin(i*31.7+h.phase)
    for(const sign of [-1,1]){
      const half=place('Follicle lip',lip,0,0,serrata?.303:.247,height*(1-.15*sign*opening),width,shade,0)
      if(sign<0)half.rotateX(PI)
      if(serrata)half.rotateZ(gap*opening*(1+sign*.23*cos(17*i)))
    }
    place('Socket lining',socket,0,0,1,height,width,'#581b07',1)
    if(!h.seeds||f.released||!(close||cut))continue
    place('Seed separator',ball(14),-.056,0,.123,.012,.42*width,'#733219',2)
    for(const s of [-1,1]){
      place('Wing',ball(14),-.049,.016*s,.121,.012,.32*width,'#89431b',2)
      place('Scale seed',ball(14),-.069,.029*s,.076,.037,.22*width,'#401b10',3)
      if(cut)place('Kernel',ball(10),-.069,.029*s,.062,.025,.16*width,'#f4bb74',4,true)
    }
  }
}
