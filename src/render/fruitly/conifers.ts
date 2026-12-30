import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {randomSource} from '../../engine/tree.js'
import {ramp,type Frame} from '../../engine/fruitly/index.js'
import {grid} from './geometry.js'
import type {Add,Shape} from './anatomy.js'

const {PI,sin,cos,pow,max,min,abs,tan}=Math,tau=2*PI

// In the fruit's frame the attachment is at +Y regardless of the twig
// direction. Each fan starts at X = -.5, on the axis, and ends in a free
// scalloped margin. The two faces share an edge, including on a section.
function scale(kind:string,close:boolean){
  const pine=kind==='pinusStrobus',spruce=kind==='piceaPungens',cedar=kind==='cedrusDeodara'
  const balsam=kind==='abiesBalsamea',silver=kind==='abiesAlba'
  const colors:number[]=[]
  const g=grid(close?36:12,close?16:8,(u,v)=>{
    const a=tau*u,side=cos(a),s=sin(a),edge=abs(side)
    const lip=ramp(v,.76,.99),heel=ramp(v,0,.43)
    // Diamond-shaped, frayed spruce tips, a cupped white pine scale
    // and broad, almost transverse margins in cedar and the true firs.
    const fan=pow(v,spruce?.61:.76)*(1.17-.17*v)*pow(max(0,1-v**(spruce?2:pine?4:7)),spruce?.58:pine?.37:.24)
    const grain=sin(26*side+2*v)*cos(17*side-5*v)
    const folds=.55*sin(13*side-2.4*v)+.45*grain
    const fray=(spruce?.055:.013)*folds*lip
    const x=v-.5+fray-(cedar?.26:pine?.11:spruce?.07:.19)*fan*side*side
    const cup=(pine?.162:spruce?.066:silver?.027:.04)*side*side
    const thickness=(.032+.054*heel+.011*grain)*pow(abs(s),.68)*Math.sign(s)
    const y=fan*(thickness+cup+.011*folds+.012*side)-(pine?.073:spruce?.058:.02)*lip
    const z=fan*side*.5
    const worn=ramp(v,.824,.99)*(.86+.34*grain)
    const light=(.135+.885*ramp(v,.18,.91)+.164*folds)*(1-.27*edge)
    const pale=worn*(balsam?1.51:cedar?2.11:pine?3.75:.61)
    colors.push(light+pale,light*(.86+.15*v)+pale*1.27,light*(.67+.31*v)+pale*1.54)
    return [x,y,z]
  },true)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}

// The pale blade lies across the outer face. Beyond its shoulders the
// central rib folds back toward the cone base and narrows to a point.
function reflexed(close:boolean){
  const colors:number[]=[]
  const g=grid(close?14:8,close?16:8,(u,v)=>{
    const a=tau*u,shoulder=ramp(v,.41,.72),point=ramp(v,.57,.69)
    const breadth=pow(sin(PI*v),.68)*(1-.91*point)
    const rib=cos(a)**2,grain=cos(11*a+v*3)
    const c=(.29+.79*ramp(v,.17,.55)-.47*rib+.13*grain)*(1-.24*point)
    colors.push(max(.12,c),max(.09,c-.06),max(.05,c*.67))
    return [.87*v-.37*v*v+.09*shoulder+.018*breadth*sin(a),.081+.49*v+.78*shoulder*v-.16*breadth*rib,.49*breadth*cos(a)]
  },true)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}

type Deposit={a:number,y:number,r:number,width:number,length:number}
function resin(drops:Deposit[]){
  const parts=drops.map(({a,y,r,width,length},i)=>grid(10,14,(u,v)=>{
    const round=pow(sin(v*PI),.45),t=tau*u
    const size=width*round*(.64+.38*cos(7*v)+.12*sin(3*t+9*v))
    const z=size*sin(t)+.29*width*sin(v*5+i)
    const d=r+size*cos(t)+width*(.42*v-.13)
    return [d*cos(a)-z*sin(a),y+length*(v-.19),d*sin(a)+z*cos(a)]
  },true))
  const mesh=mergeGeometries(parts)
  parts.forEach(g=>g.dispose())
  return mesh
}

// The dense cone has more visible laminae than the simulation has seed
// seats. Preserve every seat (and hence the release count) while filling
// the intervening spiral with scales. All dimensions are in cone widths.
export function conifer(f:Frame,cut:boolean,close:boolean,add:Add,shape:Shape,ball:(n:number)=>T.BufferGeometry){
  const {h,width:w,height:l}=f,{v,phase,skinSeed}=h,kind=v.kind
  const pine=kind==='pinusStrobus',spruce=kind==='piceaPungens',cedar=kind==='cedrusDeodara'
  const balsam=kind==='abiesBalsamea',noble=kind==='abiesProcera',silver=kind==='abiesAlba'
  const count=v.profile!.seeds,total=count*(pine?1.5:spruce||cedar?2:3)
  const rng=randomSource(skinSeed+638),pitch=2.39996323,ratio=l/w
  const mature=ramp(f.progress,.29,.95),opening=f.opening
  const base=new T.Color(balsam?'#635177':cedar?'#7e93a0':'#93a254')
    .lerp(new T.Color(balsam?'#594c55':noble?'#975828':pine?'#73432a':spruce?'#ac6033':cedar?'#774f4c':silver?'#89532e':'#91633b'),mature)
  const bractColor=new T.Color('#aab26b').lerp(new T.Color(noble?'#d39754':'#80502f'),mature)
  const seedColor=new T.Color('#ffefc2').lerp(new T.Color('#572e18'),ramp(f.progress,.12,.74))
  const fan=shape('cone fan'+close,()=>scale(kind,close))
  const tongue=(silver||noble)&&shape('reflexed'+close,()=>reflexed(close))
  const drops:Deposit[]=[]
  for(let i=0;i<total;i++){
    const q=(i+.5)/total,a=phase+i*pitch+.118*(rng()-.5)
    const envelope=pow(sin(PI*q),pine?.43:spruce?.46:cedar?.38:.27)
    const taper=1+(pine||spruce?.34:cedar?.21:.065)*(.5-q)
    const r=.093+(.393+.024*(rng()-.5))*envelope*taper
    const initial=(pine?-.69:spruce?-.84:silver?-.31:-.37)+.49*(.45-q)+.151*(rng()-.5)
    const angle=initial+opening*(pine?.722:spruce?.47:.22)*(.8+.37*rng())
    const heel=.029,len=(r-heel)/cos(initial)
    const top=.457-.951*q+(rng()-.5)*.014+.007*sin(3*a+11*q+phase)
    const y0=min(.449,top-(r-heel)*tan(initial)/ratio)
    const x=cos(a),z=sin(a),dx=len*cos(angle),dy=len*sin(angle)
    const width=(pine?.893:spruce?.72:cedar?.83:noble?.496:silver?.681:.556)*(.29+.71*envelope)*(.87+.27*rng())
    const thickness=(pine?.84:spruce?.57:cedar?.69:silver?.49:noble?.58:.812)*(.38+.62*envelope)*(.81+.35*rng())
    const tint=base.clone().multiplyScalar(.68+.56*rng())
    const align=(mesh:T.Mesh)=>mesh.rotation.set(0,-a,angle,'YXZ')
    const cx=heel+dx*.5,cy=y0*ratio+dy*.5
    align(add('Cone scale',fan,w*cx*x,w*cy,w*cx*z,w*len,w*thickness,w*width,tint,0,'outer'))
    if(tongue){
      const length=(noble?.20:.105)*(.88+.17*sin(i*31.3))*envelope
      const depth=heel+dx*.69
      const bract=add('Bract',tongue,w*depth*x,w*(y0*ratio+dy*.69+.017),w*depth*z,
        w*len*.64,w*length,w*width*(noble?.51:.192),bractColor.clone().multiplyScalar(.79+.47*sin(i*48)**2),0,'outer')
      align(bract)
    }
    if(close&&(balsam||silver||pine||noble)){
      const crust=randomSource(skinSeed+9700+i)
      if(balsam&&q>.88||crust()<(noble?.067:pine?.32:.196)){
        const size=(balsam&&q>.88?.057:silver?.028:.022)*(.62+crust())
        const offset=thickness*(pine?.073:.02)
        drops.push({a,r:heel+dx+offset*sin(angle),y:y0*ratio+dy-offset*cos(angle),width:size,length:size*(1.65+(balsam?5:2)*crust())})
      }
    }
    if(Math.floor((i+1)*count/total)===Math.floor(i*count/total)||!h.seeds||f.day<h.set||f.released||!(cut||close))continue
    const d=w*(.044+.036*envelope)*(.15+.85*ramp(f.progress,0,.54))
    const at=heel+.44*dx,level=y0*ratio+.44*dy+.038
    align(add('Scale seed',ball(close?14:8),w*at*x,w*level,w*at*z,d,d*.69,d*.78,seedColor,1,'inside'))
    if(cut)align(add('Kernel',ball(10),w*at*x,w*level,w*at*z,d*.72,d*.48,d*.56,'#efce88',2))
  }
  if(balsam&&close){
    for(let i=0;i<13;i++){
      const r=.245*pow(i/12,.62)
      drops.push({a:phase+i*pitch,r,y:-.511*ratio+.65*r*r,width:.073+.045*rng(),length:.14+.085*rng()})
    }
  }
  if(drops.length&&mature>.12){
    const g=opening>0&&opening<1?resin(drops):shape('outer resin'+opening,()=>resin(drops))
    const streak=add('Cone scale resin',g,0,0,0,w,w,w,silver?'#e6aa3c':'#eae6cf',0,'outer')
    streak.material.roughness=.28
  }
}
