import * as T from 'three'
import {randomSource} from '../../engine/tree.js'
import {ramp,type Frame} from '../../engine/fruitly/index.js'
import {grid} from './geometry.js'
import {contour,podAxis} from './morphology.js'
import {Fibers} from './fibers.js'
import type {Add,Shape} from './anatomy.js'

const {PI,cos,sin,sqrt,min,max,pow}=Math,tau=2*PI
const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

function nutShape(threeSided:boolean){
  return grid(42,30,(u,q)=>{
    const a=tau*u,y=sin(PI*(q-.5)),s=sqrt(max(0,1-y*y))
    // A round shoulder near the stalk, a beak at the free end and a
    // lighter ridge along the meeting edges of the three faces.
    const r=pow(s,threeSided?1.14:.78)*(.46+.133*y+.043*y*y)*
      (threeSided?1+.17*cos(3*a)+.041*cos(6*a):1+.024*cos(5*a))
    return [r*cos(a),y*.5,r*sin(a)]
  },true)
}

// In small woody gum fruits only the valves at the mouth move.
// Sweep down the outside and back up the cavity, around a thick rim.
export function gumCup(f:Frame,cut:boolean,close:boolean,add:Add,shape:Shape,ball:(n?:number)=>T.BufferGeometry){
  const {width:w,height:l,h}=f,kind=h.v.kind
  const n=h.v.profile?.valves??(kind==='gum'||kind==='mountainAsh'?4:3)
  const paint=new T.Color('#7e9b54').lerp(new T.Color(h.v.skin),ramp(f.progress,.36,.98))
  const wall=shape('woody cup'+close,()=>grid(close?64:28,close?48:22,(u,q)=>{
    const a=-tau*u,s=sin(PI*(q-.5)),t=1-Math.abs(s)
    const r=(.41-.061*Math.tanh(16*s)+.062*sin(t*PI))*pow(max(0,sin(PI*.64*t)),.69)
    const rim=.014*cos(n*a+h.phase)*pow(t,5)
    return [r*cos(a),.444-.817*t-.056*s+rim,r*sin(a)]
  },true))
  add('Hard wall',wall,0,0,0,w,l,w,paint,0,'outer')
  const petal=shape('gum valve',()=>grid(18,16,(u,t)=>{
    const s=sin((t-.5)*PI),r=pow(max(0,1-s*s),.38)
    return [.18*s,.041*r*sin(tau*u)-.04*s*s,.256*r*cos(tau*u)*(1+.75*s)]
  },true))
  for(let i=0;i<n;i++){
    const a=h.phase+tau*i/n,tilt=f.opening*1.06
    const r=.339-.177*cos(tilt)
    const o=add('Valve',petal,w*r*cos(a),-.343*l-.177*w*sin(tilt),w*r*sin(a),w,w,w,paint,0,'outer')
    o.rotation.order='YXZ';o.rotation.y=-a;o.rotation.z=tilt
  }
  add('Placenta',ball(16),0,.076*l,0,.148*w,.606*l,.148*w,'#754321',1,'inside')
  if(!f.released&&(close||cut))for(let i=0;i<h.seeds;i++){
    const a=h.phase+i*2.399963,y=((i+.5)/h.seeds-.5)*.394
    const x=w*.139*cos(a),z=w*.139*sin(a)
    const seed=add('Seed coat',ball(12),x,y*l,z,w*.154,l*.141,w*.105,'#8e5225',3,'inside')
    seed.rotation.y=-a
    if(cut)add('Kernel',ball(12),x,y*l,z,w*.122,l*.11,w*.08,'#f0ca7d',4).rotation.y=-a
  }
}

// Each segment has a back, a rim, and an inside sweep. The lining is
// another thin solid that follows the very same hinge as its outer wall.
export function valves(f:Frame,cut:boolean,close:boolean,add:Add,shape:Shape){
  const {v,phase,skinSeed,aspect}=f.h,{width:w,height:l,opening}=f,p=v.profile!,kind=p.structure??v.kind
  const lenga=kind==='lenga',beech=kind==='beech',burr=kind==='chestnut'
  const chinese=v.kind==='castaneaMollissima'
  const cup=p.anatomy==='husk',mace=kind==='nutmeg',bottle=kind==='bottle'||kind==='flame'
  const pod=p.anatomy==='pods',money=kind==='money',floss=['kapok','silkFloss','aspen','euphrates','willow'].includes(kind)
  const n=p.valves??(kind==='jellyfish'?12:pod||lenga||mace||kind==='jacaranda'||kind==='spathodea'||kind==='phantom'||kind==='willow'?2:
    cup?4:['goldenRain','traveler','hevea','frankincense','queens','aspen','euphrates'].includes(kind)?3:5)
  const thickness=mace?.295:cup?.161:money?.189:bottle?.142:pod?.087:.123
  const line=cup&&!lenga||bottle||money||floss
  const ripe=ramp(f.progress,.36,.98)
  const paint=new T.Color('#93b54a').lerp(new T.Color(burr?'#b0742c':bottle?'#38241f':v.skin),ripe)
  const dryBurr=chinese?ramp(f.progress,.71,1):0
  if(chinese)paint.set('#577426').lerp(new T.Color('#915423'),dryBurr)
  type Seat={point:T.Vector3,inward:T.Vector3,transform:T.Matrix4}
  const hinges:{seat:(u:number,y:number,radius:number,halfHeight:number)=>Seat}[]=[]
  // The broad faces of flattened pods lie in the XY plane. Their seam
  // runs along the thin margin, independent of the individual's phase.
  const orientation=p.depth<1?PI*.5:phase
  const centerX=(y:number)=>podAxis(f,y)
  const wall=(y:number,lining:boolean,rim:number)=>(lining?thickness*.91+.061*rim:thickness*rim)*(1-y*y*.68)
  for(let i=0;i<n;i++){
    const mid=orientation+tau*i/n
    const angle=(u:number,y:number)=>mid+u*PI/n+(lenga?.58*y:money?.11*y:.027*sin(6*y+phase))
    const root=(a:number,y:number)=>new T.Vector3(...contour(f,a,y,close))
    // A follicle hinges down a curved longitudinal seam. Both halves
    // share a pivot at every height, including their pedicel attachment.
    const fold=new T.Quaternion().setFromAxisAngle(vec(0,1,0),(i?-1:1)*opening*.52)
    const back=(y:number)=>root(phase-PI*.5+.027*sin(6*y+phase),y)
    function bend(x:number,y:number,z:number):[number,number,number]{
      if(!bottle||!opening)return [x,y,z]
      const pivot=back(max(-1,min(1,2*y)))
      return vec(x,y,z).sub(pivot).applyQuaternion(fold).add(pivot).toArray()
    }
    // Only the two end poses can be cached for a bending follicle.
    const cache:Shape=!bottle?shape:(name,build)=>opening===0||opening===1?
      shape(name+' bend '+opening,build):build()
    const panel=(lining:boolean)=>grid(close?36:14,close?46:18,(u,q)=>{
      const y=sin((q-.5)*PI),ang=angle(cos(tau*u),y)
      const pt=root(ang,y)
      const rim=pow(.5+.5*sin(tau*u),.72)
      const scale=1-wall(y,lining,rim)
      const x=centerX(y)
      return bend(x+(pt.x-x)*scale,pt.y,pt.z*scale)
    },true)
    const key='valve'+i+close
    const swing=opening*(kind==='jellyfish'?1.31:beech?.807:lenga?.52:burr?.54:mace?.53:money?.36:min(.69,.91/aspect))
    const pivot=root(0,1).multiply(vec(w,l,w))
    const axis=vec(-sin(mid),0,cos(mid))
    const rotation=new T.Quaternion().setFromAxisAngle(axis,bottle?0:swing)
    const translation=pivot.clone().sub(pivot.clone().applyQuaternion(rotation))
    const matrix=new T.Matrix4().makeRotationFromQuaternion(rotation).setPosition(translation)
    hinges.push({seat(u,y,radius,halfHeight){
      // Place the seed against this valve's inner face in the closed
      // specimen. Share the hinge transform during opening, down to the
      // varying pivot along a bent follicle.
      // A seed's widest section can fit while a shoulder breaks through
      // a rib or a taper. Slide it inward until its ellipsoid meets the
      // inner wall. Measure in a round cross-section before flattening Z.
      const a=angle(u,y),dx=cos(a),dz=sin(a),cx=centerX(y)
      const point=root(a,y),reach=Math.hypot(point.x-cx,point.z/p.depth)
      let seat=reach*(1-wall(y,line,1))-.96*radius
      const sweep=Math.asin(min(.89,radius/reach))
      for(const t of [-.92,-.62,-.31,0,.31,.62,.92]){
        const row=y+halfHeight*t,offset=centerX(row),shrink=1-wall(row,line,1)
        const r2=radius*radius*(1-t*t)
        for(const k of [-.81,-.45,0,.45,.81]){
          const [x,,z]=contour(f,a+k*sweep,row)
          const X=offset-cx+(x-offset)*shrink,Z=z*shrink/p.depth
          const chord=r2-(X*dz-Z*dx)**2
          if(chord>0)seat=min(seat,X*dx+Z*dz-.96*sqrt(chord))
        }
      }
      point.set(w*(cx+seat*dx),l*point.y,w*seat*dz*p.depth)
      const inward=vec(-dx,0,-dz*p.depth)
      let transform=matrix
      if(bottle){
        const axis=back(y).multiply(vec(w,l,w))
        transform=new T.Matrix4().makeRotationFromQuaternion(fold).setPosition(axis.clone().sub(axis.applyQuaternion(fold)))
      }
      return {point:point.applyMatrix4(transform),inward:inward.transformDirection(transform),transform}
    }})
    const attach=(name:string,g:T.BufferGeometry,tint:T.Color|string,layer:number,style:'outer'|'inside'|'fiber')=>{
      const o=add(name,g,translation.x,translation.y,translation.z,w,l,w,tint,layer,style)
      o.quaternion.copy(rotation)
    }
    const shade=paint.clone().multiplyScalar(.96+.08*sin(mid*9+phase))
    attach('Valve',cache(key,()=>panel(false)),shade,0,'outer')
    if(line&&(cut||close||opening)){
      attach(cup?'Cup lining':money?'Seed bed':'Pod lining',cache(key+'lining',()=>panel(true)),
        bottle?'#c17d36':cup?'#f1c88a':'#d7b375',1,'inside')
    }
    if(!close||f.progress<=0)continue
    // Roots on a panel never straddle its seam. Fan several stiff
    // branches from one socket in a chestnut, one hooked bristle in beech.
    if(burr||beech)attach(burr?'Burr needles':'Cup bristles',shape(key+'burr',()=>{
      const rng=randomSource(skinSeed+31*i),hair=new Fibers(beech?7:4,chinese?4:3)
      const count=chinese?190:burr?174:74
      for(let j=0;j<count;j++){
        const y=2*(j+.1+.8*rng())/count-1
        const u=chinese?(.618034*j+.10*rng()+i*.29)%1:rng()
        const a=angle((u-.5)*1.98,y)
        const rad=sqrt(1-y*y),normal=vec(rad*cos(a),y/aspect,rad*sin(a)).normalize()
        const o=root(a,y),len=(burr?.197:.141)*(.57+.76*rng())
        const trunk=vec(-sin(a),0,cos(a)).applyAxisAngle(normal,tau*rng())
        if(chinese){
          // Branching tufts from one stout socket. Neighboring tufts comb
          // in the same direction, with a few longer guard spines.
          const lift=vec(-y*cos(a),rad,-y*sin(a))
          const tangent=vec(-sin(a),0,cos(a))
          const lead=.41*sin(3*a+phase+5*y)+.22*sin(7*a+9*y)
          const sweep=normal.clone().addScaledVector(lift,.27+.31*cos(4*a-4*y))
            .addScaledVector(tangent,lead).normalize()
          const base=new T.Color('#58761d').multiplyScalar(.77+.46*rng())
          const socket=.022+.011*rng()
          for(let k=0;k<7;k++){
            const side=trunk.clone().applyAxisAngle(normal,k*2.4)
            const reach=len*(k?.61+.52*rng():1.15)
            const spread=k?.45+.39*rng():.12
            const shade=(.57+.54*rng())*(.92+.31*y)
            const tip=new T.Color('#fdff93').multiplyScalar(shade)
            hair.strand(t=>{
              const pt=sweep.clone().multiplyScalar(t*reach-.015)
              pt.addScaledVector(side,reach*spread*max(0,t-.13)**1.25)
              pt.addScaledVector(lift,.039*t*t)
              pt.y/=aspect
              return pt.add(o)
            },k?socket*(.69+.23*rng()):socket,base,tip,.85)
          }
          continue
        }
        for(let k=0;k<(burr?6:1);k++){
          const side=trunk.clone().applyAxisAngle(normal,k*2.4)
          const reach=len*(.73+.5*rng()),spread=.22+.38*rng()
          const light=new T.Color(beech?'#efb567':'#ffe193').multiplyScalar(.49+.68*rng())
          const base=new T.Color(beech?'#864220':'#74421a').multiplyScalar(.6+.81*rng())
          hair.strand(t=>{
            const s=burr?max(0,t-.22)*spread:spread*t*t+.18*sin(tau*t)
            const d=normal.clone().multiplyScalar(reach*(beech?sin(1.94*t):t)-.009).addScaledVector(side,reach*s)
            d.y/=aspect
            return d.add(o)
          },burr?.0036+.002*rng():.009+.009*rng(),base,light,beech?1.41:.76)
        }
      }
      return hair.geometry()
    }),chinese?new T.Color('#ffffea').lerp(new T.Color('#fb962c'),dryBurr):new T.Color('#a6db54').lerp(new T.Color('#ffffff'),ripe),0,'fiber')
    if(line&&!money)attach(bottle?'Follicle hairs':'Lining down',cache(key+'down',()=>{
      const rng=randomSource(skinSeed+19*i),down=new Fibers(3)
      for(let j=0;j<(bottle?850:300);j++){
        const y=rng()*1.9-.95,a=angle(rng()*1.96-.98,y)
        const pt=root(a,y),r=(thickness+.047)*(1-y*y*.68)
        const x=centerX(y)
        pt.x-=(pt.x-x)*r;pt.z*=1-r
        const len=(bottle?.146:.028)*(.47+.75*rng())
        down.strand(t=>vec(...bend(pt.x-cos(a)*len*t,pt.y+.56*t*t*len/aspect,pt.z-sin(a)*len*t)),
          bottle?.0024:.0018,new T.Color('#ac713b'),new T.Color('#ffedc4'))
      }
      return down.geometry()
    }),'#ffffff',0,'fiber')
  }
  return hinges
}

export function nuts(f:Frame,cut:boolean,add:Add,shape:Shape){
  const {width:w,height:l,h}=f,{phase,v}=h
  if(!h.seeds||f.day<h.set)return
  const triangular=(v.profile?.structure??v.kind)!=='chestnut',single=v.kind==='lenga'
  // The attachment bed spans the hinges. It stays with the empty cup.
  add('Seed bed',shape('cup bed',()=>new T.SphereGeometry(.5,24,14)),0,.377*l,0,
    w*(single?.35:.526),l*.204,w*(single?.35:.526),'#dcb679',1,'inside')
  if(f.released)return
  const g=shape('cup nut',()=>nutShape(triangular))
  const growth=.22+.78*ramp(f.progress,0,.68)
  for(let i=0;i<h.seeds;i++){
    const a=phase+(i+.39)*tau/h.seeds
    const r=single?0:triangular?.161:.196
    const x=r*w*cos(a),z=r*w*sin(a),y=l*(.334-(single?.364:triangular?.321:.291)*growth)
    const dx=w*growth*(single?.59:triangular?.32:.375),dy=l*growth*(single?.78:triangular?.712:.652)
    const dz=w*growth*(single?.56:triangular?.47:.393)
    const color=new T.Color('#edd592').lerp(new T.Color(i%2?'#83351c':'#632514'),ramp(f.progress,.47,.95))
    const nut=add('Nut shell',g,x,y,z,dx,dy,dz,color,2,'inside')
    nut.rotation.order='YXZ';nut.rotation.y=-a;nut.rotation.z=single?0:-.085
    if(cut){
      const kernel=add('Kernel',g,x,y,z,dx*.866,dy*.873,dz*.849,'#f6dca2',3)
      kernel.quaternion.copy(nut.quaternion)
    }
    // The pale attachment scar is distinct
    // from the smooth, dark coat.
    const scar=add('Seed scar',shape('hilum',()=>new T.SphereGeometry(.5,16,10)),
      x+.036*dy*cos(a),y+.461*dy,z+.036*dy*sin(a),.48*dx,.086*dy,.47*dz,'#cca06e',3,'inside')
    scar.rotation.y=-a
  }
}
