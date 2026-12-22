import * as T from 'three'
import {Fibers} from './fibers.js'
import {grid} from './geometry.js'
import {contour} from './morphology.js'
import {ramp,type Frame} from '../../engine/fruitly/index.js'
import type {Add,Shape} from './anatomy.js'

const {PI,cos,sin,pow,sqrt,max,min,abs}=Math,tau=2*PI
const vec=()=>new T.Vector3()
const signed=(n:number,p:number)=>Math.sign(n)*abs(n)**p

// The unexpanded sphere is a triangular mesh. Join the centers of the
// faces sharing each vertex to tile the rind with pentagons and hexagons.
// Its shared rim vertices coincide exactly, including at the two poles.
export function compoundRind(f:Frame,close:boolean){
  const jack=f.h.v.kind==='jackfruit'
  const source=new T.IcosahedronGeometry(1,close?jack?10:7:3)
  const pos=source.getAttribute('position')
  const cells=new Map<string,{center:T.Vector3,corners:T.Vector3[]}>()
  for(let i=0;i<pos.count;i+=3){
    const triangle=[0,1,2].map(j=>vec().fromBufferAttribute(pos,i+j))
    const corner=vec().add(triangle[0]).add(triangle[1]).add(triangle[2]).normalize()
    for(const center of triangle){
      const key=center.toArray().map(x=>Math.round(x*1e5)).join(',')
      if(!cells.has(key))cells.set(key,{center,corners:[]})
      cells.get(key)!.corners.push(corner)
    }
  }
  source.dispose()
  const p:number[]=[],color:number[]=[],uv:number[]=[],ix:number[]=[]
  const layers=close?[0,.15,.64,.85,1]:[0,.72,1]
  let j=0
  for(const {center,corners} of cells.values()){
    const u=vec().crossVectors(center,abs(center.y)<.8?new T.Vector3(0,1,0):new T.Vector3(0,0,1)).normalize()
    const v=vec().crossVectors(center,u)
    const angle=(o:T.Vector3)=>Math.atan2(o.dot(v),o.dot(u))
    corners.sort((a,b)=>angle(a)-angle(b))
    const az=Math.atan2(center.z,center.x)
    const fac=sin(++j*25.47+f.h.phase)
    const h=(jack?.032:.014)*(1+.25*fac)
    const n=corners.length
    for(const [ring,t] of layers.entries()){
      const start=p.length/3
      for(const [i,corner] of corners.entries()){
        const d=corner.clone().lerp(center,t).normalize()
        let a=Math.atan2(d.z,d.x)
        if(a-az>PI)a-=tau
        if(a-az<-PI)a+=tau
        const point=new T.Vector3(...contour(f,a,Math.max(-1,min(d.y,1)),false))
        // A sharp pyramid ends in a small dry, sunken scar.
        const z=t===0?-.005:t===1?h*.79:h*pow(t,jack?.93:.42)
        point.addScaledVector(d,z)
        p.push(point.x,point.y,point.z)
        uv.push(a/tau,Math.asin(max(-1,min(d.y,1)))/PI+.5)
        const light=(t===0?.54:t===1?.38:t===.85?1.19:.98)*(1+.17*fac)
        color.push(light*(t===1?1.3:1),light,light*(jack?.76:1))
        if(ring){
          const x=start+i,y=start+(i+1)%n
          ix.push(x-n,y-n,x)
          if(t!==1)ix.push(x,y-n,y)
        }
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(color,3))
  g.setIndex(ix);g.computeVertexNormals()
  return g
}

// A scale widens from a thin heel to a folded shield with a raised lip.
// Give thin spruce scales and thick, blocky cypress shields different cuts.
export function coneScale(thin:boolean,block:boolean,close:boolean){
  const colors:number[]=[]
  const g=grid(close?26:12,close?20:10,(u,v)=>{
    const a=tau*u,cap=ramp(v,block?.78:.68,1)
    const r=pow(v,.66)*pow(max(0,1-cap),block?.16:.27)
    const facet=1+.048*cos(6*a)+.026*sin(3*a)
    const edge=ramp(v,.69,.88)*(1-ramp(v,.89,.99))
    const furrow=pow(.5+.5*cos(11*a+2*v),7)
    const band=(.117+.547*ramp(v,.27,.87)+.81*edge)*(1-.251*furrow)
    colors.push(band,band*(.91+.16*edge),band*(.78+.26*edge))
    const x=v-.5+.036*cap+.055*edge*facet-.104*r*cap*cos(a)**2+.057*pow(cap,4)-.014*r*furrow
    const y=r*signed(sin(a),block?.59:.84)*(thin?.23:block?.46:.343)*(.51+.63*ramp(v,.45,.8))-.112*v*v+.184*r*cos(a)**2
    return [x,y,.625*r*signed(cos(a),block?.64:.83)*facet]
  },true)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}

// A lip is a hollow half-shell. Its upper and lower halves meet at the
// sides of a chamber, with a full return sweep and warm inner surface.
function lip(angular:boolean,close:boolean,opening:number){
  const colors:number[]=[]
  const g=grid(close?30:14,close?18:8,(u,v)=>{
    const a=PI*.5*cos(tau*u),inner=sin(tau*u)
    if(angular){
      // Sheoak bracteoles meet at a point. As they dry, the seam
      // recedes into a polygonal socket whose corners stay joined.
      const t=cos(tau*u),edge=abs(t),rim=pow(max(0,sin(PI*v)),.54)
      const arch=1-.28*edge-.72*pow(edge,3)
      const span=pow(v,.39)*(1.31-.31*v)-.14*inner*rim
      const x=v-.5-.34*edge*v*v-.11*opening*arch*pow(v,3)
      const y=arch*(.535*rim+.337*opening*v*v-.182*inner*rim)
      const z=-.49*t*span
      const light=(.25+.83*v+.22*rim)*(1-.28*edge)
      const warm=ramp(inner,-.18,.29)*opening
      colors.push(light*(1+.36*warm),light*(1-.36*warm),light*(1-.57*warm))
      return [x,y,z]
    }
    const scale=pow(max(0,sin(PI*v)),.34)
    const size=pow(v,.47)*(1.26-.26*v)-.22*inner*scale
    const arc=cos(a)
    const z=-.49*size*sin(a)
    // The outer arch and the warm return sweep meet at a thin
    // pointed edge, so a closed socket has a seam instead of a hole.
    const rim=1-ramp(v,.61,1)
    const y=arc*(.48*size*rim-.11*inner*scale)-.011*v
    const ridge=ramp(v,.77,.94)
    const x=v-.5+.044*ridge-.173*sin(a)**2*pow(v,3)
    const warmth=ramp(inner,-.15,.27)
    const light=.46+.81*v+.26*ridge
    colors.push(light*(1+1.99*warmth),light*(1+.26*warmth),light*(1-.19*warmth))
    return [x,y,z]
  },true)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}

export function follicles(f:Frame,cut:boolean,close:boolean,add:Add,shape:Shape,ball:(n?:number)=>T.BufferGeometry){
  const {width:w,height:l,h,opening}=f,she=h.v.kind==='sheoak'
  const ripe=ramp(f.progress,she?.88:.37,1)
  const tint=new T.Color(she?'#809542':'#806444').lerp(new T.Color(she?'#a26a3b':'#392f2b'),she?ripe*.25+.75*opening:ripe)
  const axis=shape('receptacle'+close,()=>grid(close?184:26,close?138:22,(u,v)=>{
    const a=tau*u,y=sin((v-.5)*PI)
    const r=(she?.322:.353)*pow(max(0,1-y*y),.36)*(1+.052*sin(44*a+65*y)*cos(86*y-5*a)+.018*cos(27*a-139*y))
    return [r*cos(a),.5*y,r*sin(a)]
  },true))
  add('Receptacle',axis,0,0,0,w,l,w,tint.clone().multiplyScalar(.55),0,'outer')
  if(cut)add('Core column',ball(20),0,0,0,w*.26,l*.96,w*.26,'#c79767',1)
  const build=()=>lip(she,close,opening)
  const g=she&&opening>0&&opening<1?build():shape('lip'+close+(she&&opening===1?' open':''),build)
  // Stagger six close rings of bracts. The banksia has fewer, much
  // broader, irregularly spaced follicles on its persistent flower spike.
  const ringCounts=she?[7,10,11,11,10,7]:[3,5,5,3]
  let i=0
  for(const [row,count] of ringCounts.entries())for(let j=0;j<count;j++,i++){
    const y=(.5-(row+.5)/ringCounts.length)*(she?.963:.785)+(she?.017:.045)*sin(i*19+h.phase)
    const a=h.phase+tau*(j+.5*(row%2))/count+(she?.014:.088)*sin(17*i)
    const r=pow(1-4*y*y,.36),x=cos(a),z=sin(a)
    const hinge=(she?.265:.304)*r,depth=(she?.225:.209)*(.83+.17*r)
    const width=(she?.258:.465)*(.41+.68*r)*(1+.066*sin(i*17))
    const radial=(name:string,mesh:T.BufferGeometry,center:number,dy:number,len:number,height:number,breadth:number,
      color:T.Color|string,layer:number,tilt=0,inside=false)=>{
      const o=add(name,mesh,center*w*x,l*y+w*dy,center*w*z,w*len,w*height,w*breadth,color,layer,inside?'inside':'outer')
      o.rotation.order='YXZ';o.rotation.y=-a;o.rotation.z=tilt
      return o
    }
    const shade=tint.clone().multiplyScalar(.79+.29*cos(13*i+h.skinPhase))
    for(const sign of [-1,1]){
      const angle=she?y*.65+.063*sin(16*i):sign*(opening*.46+.005)+y*.27
      const o=radial(she?'Bract pair':'Follicle lip',g,hinge+depth*.5*cos(angle),depth*.5*sin(angle),
        depth,she?.21:.217,width,shade,0,angle)
      if(sign<0)o.rotateX(PI)
    }
    radial('Socket lining',ball(close?16:8),hinge+.037,0,.077,she?.103:.14,width*.81,she?'#84421c':'#ae4c1f',1,0,true)
    if(h.seeds&&f.day>=h.set&&!f.released&&(cut||close)){
      const d=hinge+depth*.421
      if(!she)radial('Seed separator',ball(12),d,0,.128,.015,.18,'#af6443',2,0,true)
      for(const s of she?[0]:[-1,1]){
        radial('Wing',ball(12),d+.017,s*.014,.095,.011,.083,'#d7a061',2,0,true)
        radial('Scale seed',ball(14),d-.016,s*.023,.071,.032,.075,'#693317',3,0,true)
        if(cut)radial('Kernel',ball(10),d-.016,s*.023,.053,.025,.057,'#fad49b',4).visible=false
      }
    }
  }
}

// The heads of plane trees and sweetgums are radial. Bristled fruitlets
// leave the former as a unit. The latter retains its spurred capsules.
export function roundHead(f:Frame,cut:boolean,close:boolean,add:Add,shape:Shape,ball:(n?:number)=>T.BufferGeometry){
  const {width:w,height:l,h,opening}=f,gum=h.v.kind==='sweetgum',n=h.v.profile!.seeds
  const tint=new T.Color('#829942').lerp(new T.Color(h.v.skin),ramp(f.progress,.37,.99))
  const d=gum?.687:.45
  add('Receptacle',ball(close?36:14),0,0,0,w*d,l*d,w*d,tint,0,'outer')
  // The flower stalk continues into the head.
  add('Core column',ball(14),0,l*.321,0,w*.074,l*.364,w*.074,'#795332',0,'outer')
  if(!gum&&f.released)return
  const g=shape('radial unit',()=>grid(12,12,(u,t)=>{
    const r=pow(max(0,sin(PI*t)),.45)*(.41+.58*t)
    return [t-.5,.54*r*sin(tau*u),.51*r*cos(tau*u)]
  },true))
  const horn=()=>shape('spur',()=>grid(7,9,(u,t)=>{
    const r=.51*(1-t)*min(1,t*10)
    return [t-.5,r*sin(tau*u)+t*t*.29,r*cos(tau*u)]
  },true))
  const normal=(i:number)=>{
    const y=(i+.5)*2/n-1,r=sqrt(1-y*y),a=i*2.399963+h.phase
    return new T.Vector3(r*cos(a),y,r*sin(a))
  }
  for(let i=0;i<n;i++){
    const dir=normal(i),rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),dir)
    const shade=tint.clone().multiplyScalar(.84+.23*cos(i*13+h.phase))
    function place(name:string,g:T.BufferGeometry,r:number,offset:number,dx:number,dy:number,dz:number,color:string|T.Color,layer:number){
      const pt=new T.Vector3(r,offset,0).applyQuaternion(rot)
      const o=add(name,g,pt.x*w,pt.y*l,pt.z*w,w*dx,w*dy,w*dz,color,layer,layer?'inside':'outer')
      o.quaternion.copy(rot)
      return o
    }
    if(gum){
      for(const sign of [-1,1]){
        place('Fruit unit',g,.366,sign*(.037+.021*opening),.226,.123,.248,shade,0).rotateZ(sign*.36*opening)
        place('Spine',horn(),.48,sign*(.048+.036*opening),.179,.052,.052,shade,0).rotateZ(sign*(.15+.41*opening))
      }
    }else place('Fruit unit',g,.332,0,.321,.257,.257,shade,0)
    if(h.seeds&&f.day>=h.set&&!f.released&&(close||cut)){
      place('Scale seed',ball(12),.388,0,.094,.043,.079,'#b8783f',2)
      if(cut)place('Kernel',ball(10),.388,0,.071,.028,.052,'#f1d6a1',3).visible=false
    }
  }
  if(!gum&&close)add('Fruitlet bristles',shape('head hairs',()=>{
    const hairs=new Fibers(3)
    for(let i=0;i<n;i++){
      const dir=normal(i),tangent=vec().crossVectors(dir,new T.Vector3(0,1,0)).normalize()
      for(let j=0;j<27;j++){
        const bend=tangent.clone().applyAxisAngle(dir,j*2.4)
        hairs.strand(t=>dir.clone().multiplyScalar(.239+(.243+.032*cos(j*13+i))*t).addScaledVector(bend,.163*t),
          .0039,new T.Color('#784527'),new T.Color('#efc589'))
      }
    }
    return hairs.geometry()
  }),0,0,0,w,l,w,'#ffffff',0,'fiber')
}
