import * as T from 'three'
import {clamp,mix,randomSource} from '../../engine/tree.js'
import {ramp,type Frame,type History,type Variety} from '../../engine/fruitly/index.js'
import type {Surfaces} from './surfaces.js'
import {grid,radialVariation,type XYZ} from './geometry.js'

const {PI,sin,cos,sqrt,asin}=Math
const tau=2*PI
type Part=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
type Add=(mesh:Part,color:T.Color|string,layer:number)=>void

// Dimensions are illustrative fractions of the specimen radius. New cultivars
// inherit the same organ layout and can vary the proportions independently.
interface Profile {pulp:number;axis:number;wall:number;navel?:boolean;pigment?:boolean}
const sweet:Profile={pulp:.866,axis:.106,wall:.0039}
const profiles:Record<string,Profile>={
  valencia:sweet,
  navel:{pulp:.826,axis:.11,wall:.0045,navel:true},
  moro:{pulp:.852,axis:.084,wall:.0042,pigment:true},
  'orange-cara-cara':{pulp:.824,axis:.112,wall:.0047,navel:true},
  'orange-tarocco':{pulp:.859,axis:.093,wall:.0041,pigment:true},
  citrusLimon:{pulp:.782,axis:.088,wall:.0043},
  citrusMaxima:{pulp:.707,axis:.111,wall:.0065},
  citrusReticulata:{pulp:.881,axis:.134,wall:.0046},
  citrusMedica:{pulp:.418,axis:.098,wall:.006},
  citrusAurantiifolia:{pulp:.847,axis:.078,wall:.0038},
  citrusAustralasica:{pulp:.782,axis:.078,wall:.0032},
}
export const isCitrus=(v:Variety)=>v.kind==='orange'||v.profile?.anatomy==='citrus'
export const hasNavel=(v:Variety)=>!!profiles[v.key]?.navel
const citrusProfile=(v:Variety)=>{
  return profiles[v.key]??profiles[v.kind]??sweet
}

// All boundaries live in the same unit fruit. Adjacent carpels use exactly
// the same boundary, including the junction between the last and first.
// Height y ranges from -1 to 1. u spans the central column to the rind.
function layout(h:History,profile:Profile,small:boolean){
  const n=small?5+h.seed%3:h.sectors
  const phase=h.phase+(small?1.75:0)
  const arc=tau/n
  const rng=randomSource(h.seed^(small?0x6970:0xac34))
  // Separate draws preserve a specimen's original segment count and angles.
  const pressure=randomSource(h.seed^(small?0x739:0xaa59))
  const offset=(pressure()-.5)*.038,lean=(pressure()-.5)*.042
  const axis=profile.axis*(.87+.44*pressure())
  const taper=small?0:profile.navel?-.023:profile.pigment?-.015:.008
  const edges=Array.from({length:n},(_,i)=>({
    angle:i*arc-phase+(rng()-.5)*.25*arc,
    bend:(rng()-.5)*.26*arc,
    wave:rng()*tau,
    bulge:.019+.029*pressure(),
    notch:.012+.028*pressure(),
    reach:.021+.046*pressure(),
    shoulder:.043+.046*pressure(),
  }))
  function boundary(i:number,y:number,u:number){
    const e=edges[i%n]
    return e.angle+(i===n?tau:0)+e.bend*y+
      arc*(.059*sin(3.7*y+2.8*u+e.wave)+.016*sin(7*y-5*u+e.wave)+.009*sin(17*u+9*y+e.wave)+
        .004*sin(38*u+23*y+e.wave))
  }
  const core=(y:number)=>sqrt(Math.max(0,1-y*y))*(axis*(1+.06*sin(7*y+phase))+.115*y*y)
  const centerX=(y:number)=>.073*h.skew*y+.009*sin(y*4+phase)+offset*(1-y*y)
  const centerZ=(y:number)=>.009*sin(3*y-phase)+lean*(1-y*y)

  // Deform a whole radial column, from its fibrous tip to the underside
  // of the peel. Adjacent segments agree at each shared seam, even when
  // they have different shoulder heights or the axis bends off center.
  function contour(i:number,y:number,u:number,a:number,theta:number):XYZ{
    const e=edges[i],next=edges[(i+1)%n],s=sqrt(Math.max(0,1-y*y))
    const seam=(2*a-1)**4
    const inward=mix(e.reach,next.reach,a)*seam
    const notch=mix(e.notch,next.notch,a)*seam
    const ripple=.005*sin(11*theta+7*y+phase)+.003*sin(23*theta-5*y+phase)
    const skin=small?0:1.65*radialVariation(theta,asin(y),h.phase,h.skew)
    const shoulder=e.bulge*(1-seam)*(.82+.18*cos(e.wave+5*y))
    const outer=s*(.978+skin+s*(shoulder-notch+ripple+taper*y))
    const inner=core(y)*(1+.087*sin(3*theta+phase+y))+
      s*(inward+.017*(1-seam)*sin(e.wave+3*y))
    const r=mix(inner,outer,u)
    return [centerX(y)+r*cos(theta),y,centerZ(y)+r*sin(theta)]
  }
  function point(i:number,y:number,u:number,a:number,inset=0):XYZ{
    const start=boundary(i,y,u),end=boundary(i+1,y,u)
    const r=mix(core(y),sqrt(Math.max(0,1-y*y)),u)
    const pad=Math.min(.2,inset/Math.max(r*(end-start),.001))
    const t=mix(pad,1-pad,a)
    return contour(i,y,u,t,mix(start,end,t))
  }

  // The ellipsoids start in reference coordinates. Send their endpoints
  // through the same field as their parent so no ring stays perfectly round.
  function sacPoint(i:number,x:number,y:number,z:number,theta:number):XYZ{
    const inner=core(y)
    const u=clamp((Math.hypot(x,z)-inner)/Math.max(.001,sqrt(Math.max(0,1-y*y))-inner))
    const start=boundary(i,y,u),arc=boundary(i+1,y,u)-start
    const angle=theta+Math.atan2(z*cos(theta)-x*sin(theta),x*cos(theta)+z*sin(theta))
    const a=clamp((angle-start)/arc)
    return contour(i,y,u,a,start+a*arc)
  }
  function wedge(i:number,membrane:boolean,detail:boolean){
    // Trace a closed perimeter at each latitude. The flesh is inset from
    // each wall by a physical distance instead of a fixed missing angle.
    const side=small?5:detail?16:9
    return grid(side*4,small?20:detail?64:40,(x,t)=>{
      const y=sin((t-.5)*PI),s=x*4
      let u=clamp(Math.min(s,3-s)),a=clamp(Math.min(s-1,4-s))
      if(membrane)return point(i,y,u,a)
      const f=profile.wall*(1+.18*sin(9*y+phase+i)+.21*sin(15*u+6*y+phase)+.12*sin(39*u-21*y+i))
      // Fillet the outside shoulders and taper the inner tips. Leave
      // a narrow continuous wall along the long sides between them.
      const outside=u>.5,first=a<.5
      const du=outside?edges[i].shoulder:.063,da=outside?.117:.39
      const X=1-Math.min(u,1-u)/du,Y=1-Math.min(a,1-a)/da
      if(X>0&&Y>0){
        const d=Math.hypot(X,Y)
        const x=du*(1-X/d),b=da*(1-Y/d)
        u=outside?1-x:x;a=first?b:1-b
      }
      const d=Math.min(.18,f/Math.max(.001,sqrt(Math.max(0,1-y*y))-core(y)))
      return point(i,y,mix(d,1-d,u),a,f)
    // The return wall runs in reverse. Match its triangle diagonals
    // to the next segment to avoid pinholes on a grazing section.
    },true,col=>col>=2*side&&col<3*side)
  }
  function column(detail:boolean){
    const side=small?5:detail?16:9
    return grid(n*side,small?20:detail?64:40,(u,t)=>{
      const j=Math.min(n-1,Math.floor(u*n))
      return point(j,sin((t-.5)*PI),0,u*n-j)
    },true)
  }
  return {n,phase,core,point,sacPoint,boundary,wedge,column,wall:profile.wall}
}
type Layout=ReturnType<typeof layout>

// Pack ellipsoids in staggered shells from the vascular axis to the outer
// carpel wall. Unit transforms are stable for one individual at every date.
function pack(h:History,g:Layout,i:number,small:boolean){
  const random=randomSource(h.seed^(0x5a6b+i*109+(small?3001:0)))
  const jitter=()=>random()-.5
  const matrices:number[]=[]
  const rings=small?2:4
  const pitch=small?.121:.042
  for(let k=0;k<rings;k++){
    const shell=.105+.855*(k+.5)/rings
    const rows=Math.ceil(PI*shell/pitch)
    for(let j=0;j<rows;j++){
      const lat=PI*((j+.5)/rows-.5)
      const width=g.boundary(i+1,0,shell)-g.boundary(i,0,shell)
      const count=Math.max(1,Math.round(width*shell*cos(lat)/pitch))
      for(let m=0;m<count;m++){
        const b=lat+PI/rows*.95*jitter()
        const s=shell+.77/rings*jitter()
        const y=s*sin(b),r=s*cos(b),inner=g.core(y),outer=sqrt(1-y*y)
        if(r<inner+.021||r>=outer)continue
        const u=(r-inner)/(outer-inner)
        const start=g.boundary(i,y,u),arc=g.boundary(i+1,y,u)-start
        const a=start+arc*(m+.5+.58*jitter())/count
        // Spread the cells toward the rind. Keep even the outermost tips
        // inside the pulp, with space for the membrane and central column.
        const desired=(.724+.55*jitter())/rings
        const side=Math.min(pitch*.72,r*arc/count*(.68+.25*jitter()),(r*Math.min(a-start,start+arc-a)-.008)*.92)
        const rise=Math.min(pitch*(.63+.26*jitter()),(r-inner)*.72)
        const angle=b*.82+.32*jitter(),ca=cos(a),sa=sin(a),cb=cos(angle),sb=sin(angle)
        // The inside face bends out toward the poles. Limit the ellipsoid's
        // radial support so its tapered end cannot enter the white core.
        const free=r-inner-g.wall-.006
        const transverse=rise*(Math.abs(sb)+.18)
        const long=Math.min(desired,.981-s,sqrt(Math.max(0,free*free-transverse*transverse))/(cb+.18*Math.abs(sb)))
        if(long<.009||side<.005)continue
        const drift=.235*jitter()*Math.min(1,(r*Math.min(a-start,start+arc-a)-side)/long*3)
        const x=r*ca,z=r*sa
        const dx=(ca*cb-sa*drift)*long,dy=sb*long,dz=(sa*cb+ca*drift)*long
        // Check the two ends against the curved sector walls in local mm
        // proportions. Reduce only cells brushing that shared membrane.
        let fit=1
        for(const sign of [-1,1]){
          const py=y+sign*dy,px=x+sign*dx,pz=z+sign*dz
          const dist=Math.hypot(px,pz),base=g.core(py)
          const q=clamp((dist-base)/(sqrt(Math.max(0,1-py*py))-base))
          const theta=a+Math.atan2(pz*ca-px*sa,px*ca+pz*sa)
          const gap=dist*Math.min(theta-g.boundary(i,py,q),g.boundary(i+1,py,q)-theta)
          if(gap<g.wall+.38*side){
            const clearance=r*Math.min(a-start,start+arc-a)-g.wall
            fit=Math.min(fit,.93*clearance/Math.hypot(clearance-gap+g.wall,side))
          }
        }
        const near=g.sacPoint(i,x-fit*dx,y-fit*dy,z-fit*dz,a)
        const far=g.sacPoint(i,x+fit*dx,y+fit*dy,z+fit*dz,a)
        matrices.push(
          (far[0]-near[0])*.5,(far[1]-near[1])*.5,(far[2]-near[2])*.5,0,
          -sa*side*fit,0,ca*side*fit,0,
          -ca*sb*rise*fit,cb*rise*fit,-sa*sb*rise*fit,0,
          (far[0]+near[0])*.5,(far[1]+near[1])*.5,(far[2]+near[2])*.5,1)
      }
    }
  }
  return new Float32Array(matrices)
}

function plan(h:History,p:Profile,small=false){
  const g=layout(h,p,small)
  const cells=Array.from({length:g.n},(_,i)=>pack(h,g,i,small))
  return {g,cells}
}
type Plan=ReturnType<typeof plan>
const plans=new WeakMap<History,{main:Plan;secondary?:Plan}>()

export function citrusInterior(f:Frame,inside:T.MeshStandardMaterial,add:Add,detail:boolean,shape:Surfaces['shape'],seedsOnly=false){
  const {h,width,height,progress:t}=f
  const profile=citrusProfile(h.v)
  let data=plans.get(h)
  if(!data){
    data={main:plan(h,profile),secondary:profile.navel?plan(h,{...sweet,axis:.125,wall:.014},true):undefined}
    plans.set(h,data)
  }
  const filled=ramp(t,.025,.47)
  const expand=ramp(t,0,.68)
  const color=new T.Color('#e8edb0').lerp(new T.Color(h.v.flesh),ramp(t,.10,.94))
  // Leave room for the luminous folds and reflections in ripe orange flesh.
  if(h.v.kind==='orange'&&!profile.pigment&&h.v.key!=='orange-cara-cara')color.g*=1-.39*ramp(t,.39,.94)
  const sphere=shape('vesicle',()=>new T.SphereGeometry(1,16,12))
  function place(name:string,shape:T.BufferGeometry,c:T.Color|string,layer:number,x:number,y:number,z:number,rx:number,ry:number,rz:number){
    const mesh=new T.Mesh(shape,inside)
    mesh.name=name;mesh.position.set(x,y,z);mesh.scale.set(rx,ry,rz)
    add(mesh,c,layer)
    return mesh
  }
  function fruit({g,cells}:Plan,r:number,b:number,y0:number,small:boolean){
    const base=small?11:3
    // Only the scale and the placement change with growth. Keep the
    // curved walls and the column instead of rebuilding every latitude.
    const key=(small?'navel':'orange')+(detail?' fine ':' coarse ')
    const part=(name:string,shape:T.BufferGeometry,c:T.Color|string,layer:number)=>
      place(name,shape,c,base+layer,0,y0,0,r,b,r)
    part(small?'Navel axis':'Citrus axis',shape(key+'axis',()=>g.column(detail)),'#fff0bd',2.5)
    const membrane=new T.Color('#ffefbf').lerp(color,.54*filled)
    if(!seedsOnly)for(let i=0;i<g.n;i++){
      const c=color.clone().multiplyScalar(.93+.083*sin(3*i+g.phase))
      if(profile.pigment)c.lerp(new T.Color('#ff8225'),ramp(t,.34,.81)*(.22+.21*cos(i*7+g.phase)))
      part(small?'Navel membrane':'Segment membrane',shape(key+'wall'+i,()=>g.wedge(i,true,detail)),membrane,0)
      const segment=part(small?'Navel segment':'Segment',shape(key+'segment'+i,()=>g.wedge(i,false,detail)),c,1)
      if(filled>0){
        const unit=cells[i]
        const batch=new T.InstancedMesh(sphere,inside,unit.length/16)
        // Juice is batched directly in head coordinates. The cut shader
        // uses the same local grain space as the enclosing segment.
        segment.updateMatrix()
        batch.userData.segmentSpace=segment.matrix.clone().invert()
        batch.name=small?'Navel juice sacs':'Juice sacs'
        const a=batch.instanceMatrix.array
        for(let j=0;j<unit.length;j+=16){
          for(let k=0;k<16;k+=4){
            // Finger lime vesicles are rounded pearls. Express their
            // axes in millimetres so elongating the fruit cannot stretch them.
            if(h.v.kind==='citrusAustralasica'&&k!==12){
              const d=.037*r*filled
              a[j+k]=k===0?d:0
              a[j+k+1]=k===4?d:0
              a[j+k+2]=k===8?d:0
              continue
            }
            const scale=k===12?1:filled
            a[j+k]=unit[j+k]*r*scale
            a[j+k+1]=unit[j+k+1]*b*scale+(k===12?y0:0)
            a[j+k+2]=unit[j+k+2]*r*scale
          }
          a[j+15]=1
        }
        add(batch,c,base+2)
      }
    }
    if(small||f.day<h.set)return
    const size=.12+.88*ramp(t,.01,.57)
    for(let j=0;j<h.seeds;j++){
      const i=(h.seed%g.n+Math.floor(j*g.n/h.seeds))%g.n
      const [x,y,z]=g.point(i,.19*sin(j*9+g.phase),.16,.5)
      const angle=(g.boundary(i,y,.16)+g.boundary(i+1,y,.16))*.5
      for(const core of [false,true]){
        const d=size*(core?.77:1)
        const m=place(h.v.profile?(core?'Citrus kernel':'Citrus seed'):(core?'Orange kernel':'Orange seed'),sphere,core?'#ebedbc':'#d6b076',core?7:6,
          x*r,y*b,z*r,.088*r*d,.149*(h.v.kind==='citrusAustralasica'?r:b)*d,.066*r*d)
        m.rotation.order='YXZ';m.rotation.y=-angle;m.rotation.z=-.24+.13*cos(j+g.phase)
      }
    }
  }
  const pulp=mix(.40,profile.pulp+.012*sin(h.phase),expand)
  fruit(data.main,width*.5*pulp,height*.5*pulp*.966,0,false)
  if(data.secondary){
    const n=.20+.80*ramp(t,0,.65)
    const y=-height*.326
    place('Navel pith',sphere,'#ffdf9a',9,0,y,0,width*.144*n,height*.09*n,width*.144*n)
    place('Secondary fruit',sphere,'#fff1be',10,0,y,0,width*.128*n,height*.083*n,width*.128*n)
    fruit(data.secondary,width*.117*n,height*.075*n,y,true)
  }
}
