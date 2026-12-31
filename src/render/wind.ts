import {Vector3,InstancedBufferAttribute,DynamicDrawUsage,type BufferGeometry} from 'three'
import {clamp,smooth,shedsLeaves,leafSeason,type FoliageTraits,type Specimen} from '../engine/index.js'
import {bladeLimit,juvenileScale,leafletOpening,woodPoint,gust,fitBlade,firstFlush,juvenileGuard} from './attachment.js'
export {prevailing,gust} from './attachment.js'

const V=Vector3,step=1/60
export const bladeBudget=(compact:boolean)=>compact?24:72
// Let the petiole lead, the tip lag, and the fast ripple die back in a lull.
// Match this wave in the contact samples, the isolated study and the shader.
export function tipWave(time:number,t:number,phase:number,frequency:number,load:number){
  const wave=time*(frequency+1.05*Math.cos(phase*1.78))
  return t*(.16+.98*load)*(.72*Math.sin(wave+phase*4.7-2.8*t)+.28*Math.sin(1.63*wave+phase*1.9-4.7*t))
}
export const windShader=`
uniform vec4 mechanics;
uniform float gloss;
attribute vec3 air;
attribute vec4 detail;
vec3 bladeNormal;
vec3 deform(vec3 base,vec3 x,vec3 y,float seed,float curve){
  vec3 n=normalize(cross(x,y));
  float l=length(y), w=length(x), t=position.y, u=position.x;
  float load=pressure(base,uTime);
  float wave=uTime*(6.2+air.z*3.+1.05*cos(seed*1.78));
  float flutter=mechanics.w*t*(.16+.98*load)*(.72*sin(wave+seed*4.7-2.8*t)+.28*sin(1.63*wave+seed*1.9-4.7*t));
  float flow=breeze*air.x*air.y;
  float push=dot(n,windDirection)*load;
  float bend=flow*(push*.22+.046*flutter)+detail.y;
  float turn=flow*(.085*push+.021*flutter)+detail.x;
  float twist=flow*mechanics.z*(.21*load*dot(normalize(x),windDirection)+.13*flutter)+detail.z;
  float rim=detail.w*u*u;
  float sag=position.z*curve+t*(turn+t*bend+rim);
  // Partial derivatives in blade coordinates keep highlights and depth
  // synchronized as the midrib bends and the two margins twist.
  vec3 du=x+n*(t*(twist*w+2.*detail.w*u*l)-normal.x*curve*l);
  vec3 dv=y+n*(l*(turn+2.*bend*t+rim-normal.y*curve)+twist*u*w);
  bladeNormal=normalize(cross(du,dv));
  return x*u+y*t+n*(l*sag+twist*u*w*t);
}
`

// A local angular spring about a fixed petiole, a flexible midrib and
// two edge samples. All displacements vanish at the point of insertion.
export class Blade {
  base=new V()
  along=new V()
  across=new V()
  normal=new V()
  points=[new V(),new V(),new V()]
  q=new Float64Array(4)
  v=new Float64Array(4)
  length=0
  width=0
  weight=0
  wanted=true
  exposure=1
  response=0
  frequency=0
  fold=0
  curvature=1
  constructor(readonly index:number,readonly phase:number,readonly traits:FoliageTraits){}
  orient(base:Vector3,along:Vector3,across:Vector3){
    this.base.copy(base);this.along.copy(along);this.across.copy(across)
    this.normal.crossVectors(across,along).normalize()
    this.length=along.length();this.width=across.length()
    return this
  }
  sample(flow=0,pressure=0,spin=0,time=0,load=0){
    // Contacts see the same baseline curvature and tip wave as the GPU.
    // The isolated study owns the whole surface and omits this extra term.
    for(let k=0;k<3;k++){
      const t=k===1?.94:.68,u=(k-1)*.34
      const flutter=flow?this.traits.flutter*tipWave(time,t,this.phase,this.frequency,load):0
      const turn=this.q[0]+flow*(.085*pressure+.021*flutter)
      const twist=this.q[2]+flow*this.traits.torsion*(.21*spin+.13*flutter)
      const bend=turn+t*(this.q[1]-this.traits.droop*this.curvature+flow*(.22*pressure+.046*flutter))+u*u*(this.q[3]+4*(1-t)*this.fold*this.curvature)
      this.points[k].copy(this.base).addScaledVector(this.along,t).addScaledVector(this.across,u)
        .addScaledVector(this.normal,t*(bend*this.length+u*this.width*twist))
    }
  }
  spring(time:number,wind:number,direction:Vector3){
    const {stiffness,damping,torsion,flutter}=this.traits
    const inertia=1+Math.min(1.8,Math.sqrt(this.length*this.width))
    const force=this.exposure*wind*(1-.72*stiffness)/inertia
    const load=gust(this.base,time,direction),pressure=load*this.normal.dot(direction)
    const push=pressure*force
    const ripple=tipWave(time,1,this.phase,10/inertia,load)*force*flutter
    for(let i=0;i<4;i++){
      const goal=i===0?.16*push:i===1?.25*push+.04*ripple:i===2?torsion*(.19*ripple+.21*push):.12*ripple
      const omega=(10+12*stiffness+i*3)/inertia
      this.v[i]+=step*((goal-this.q[i])*omega**2-2*damping*omega*this.v[i])
      this.q[i]=clamp(this.q[i]+step*this.v[i],-.62,.62)
    }
    this.weight=clamp(this.weight+step*(this.wanted?4:-4))
    this.sample(this.exposure*wind*this.response,pressure,load*this.across.dot(direction)/Math.max(.00001,this.width),time,load)
  }
}

// Soft contact at the margins and tip. Project the separating impulse
// onto each blade's allowed motion, preserving tangential slip.
const separation=new V(),relative=new V()
export function contact(a:Blade,b:Blade){
  const r=Math.max(.0001,Math.min(a.width,b.width)*.23)
  if(a.base.distanceToSquared(b.base)>(a.length+b.length+r)**2)return false
  let gap=r*r,i=-1,j=-1
  for(let u=0;u<3;u++)for(let v=0;v<3;v++){
    const d=a.points[u].distanceToSquared(b.points[v])
    if(d<gap){gap=d;i=u;j=v}
  }
  if(i<0)return false
  const distance=Math.sqrt(gap)
  if(distance<1e-7)separation.copy(a.normal)
  else separation.subVectors(a.points[i],b.points[j]).divideScalar(distance)
  const impulse=Math.min(.08,(r-distance)*.35)*Math.min(a.weight,b.weight)
  relative.copy(a.normal).multiplyScalar(a.v[1]*a.length).addScaledVector(b.normal,-b.v[1]*b.length)
  relative.addScaledVector(separation,-relative.dot(separation))
  function apply(blade:Blade,edge:number,sign:number){
    const unit=sign/Math.max(.002,blade.length)
    const delta=clamp(impulse*unit*blade.normal.dot(separation),-.045,.045)
    blade.q[1]=clamp(blade.q[1]+delta,-.4,.4)
    blade.v[1]+=delta*4-clamp(relative.dot(blade.normal)*unit*.09,-.35,.35)
    blade.q[2]=clamp(blade.q[2]+(edge-1)*delta*blade.traits.torsion,-.42,.42)
    if(edge!==1)blade.q[3]=clamp(blade.q[3]+delta*1.6,-.6,.6)
  }
  apply(a,i,1);apply(b,j,-1)
  return true
}

export class Springs {
  blades=new Map<number,Blade>()
  private tick?:number
  clear(){this.blades.clear();this.tick=undefined}
  advance(time:number,wind:number,direction:Vector3){
    const now=Math.floor(time/step+1e-7)
    this.tick??=now
    while(this.tick<now){
      const t=++this.tick*step
      const group=Array.from(this.blades.values())
      for(const a of group)a.spring(t,wind,direction)
      for(let i=0;i<group.length;i++)for(let j=0;j<i;j++)contact(group[i],group[j])
    }
  }
}

// Juvenile and adult blades, emerging shoots and needle sprays compete
// for one budget. Flatten only the indices, never the instanced buffers.
export function neighborhood(meshes:{geometry:BufferGeometry,visible:boolean}[],compact:boolean,direction:Vector3){
  let count=0
  const layers=meshes.map(mesh=>{
    const g=mesh.geometry,start=count
    const site=g.getAttribute('site'),meta=g.getAttribute('instanceInfo'),air=g.getAttribute('air')
    const x=g.getAttribute('bladeX'),y=g.getAttribute('bladeY')
    const detail=g.getAttribute('detail') as InstancedBufferAttribute
    detail.setUsage(DynamicDrawUsage)
    const pending=new Set<number>()
    detail.onUpload(()=>pending.clear())
    function mark(i:number){
      // Occluded or disabled layers may not be uploaded for many frames.
      if(!pending.has(i)){pending.add(i);detail.addUpdateRange(4*i,4)}
      detail.needsUpdate=true
    }
    count+=site.count
    return {mesh,start,site,meta,air,x,y,detail,mark,wasVisible:false}
  })
  type Layer=typeof layers[number]
  const springs=new Springs(),{blades}=springs
  const sources=new Map<number,Layer>()
  const a=new V(),b=new V(),along=new V(),across=new V(),lastFocus=new V(Infinity,0,0)
  let lastTime=NaN,lastPhase=0,lastSeason=0,next=0,lastLimit=0,lastOrder=-1
  let settled:Specimen|undefined
  function reset(){
    for(const [index,layer] of sources){
      const i=index-layer.start
      layer.detail.setXYZW(i,0,0,0,0);layer.mark(i)
    }
    sources.clear();springs.clear();next=0;settled=undefined
  }
  function update(s:Specimen,focus:Vector3,time:number,wind:number,order:number,limit=bladeBudget(compact)){
    const p=s.model.species,c=s.centers
    const seek=time<lastTime||time-lastTime>.25||Math.abs(s.phase-lastPhase)>.045||Math.abs(s.season-lastSeason)>.08
    if(!wind||seek)reset()
    lastPhase=s.phase;lastTime=time;lastSeason=s.season
    if(!wind)return
    const season=shedsLeaves(p.form)&&s.maturity>=.152?leafSeason(p,s.season):-1
    function live(layer:Layer,i:number){
      const {site,meta}=layer
      if(site.getZ(i)>=s.phase||s.phase>=site.getW(i)||c[site.getX(i)*4+3]<=0||order>=0&&order!==meta.getY(i))return false
      if(season<0)return true
      const seed=meta.getW(i)/(2*Math.PI)
      return p.form==='brazil'&&(seed*317.65)%1<.43||season>.022+.087*((seed*13.372)%1)&&season<.659+.183*seed
    }
    const distanceThreshold=Math.max(.3*p.leafLength,.004*s.height)
    // Ranking uses resting attachments. Once the whole selection is active,
    // its retention bias can only improve its rank against unselected blades.
    // Keep advancing the springs even when the next search would be identical.
    if(time>=next&&settled===s&&order===lastOrder&&limit===lastLimit&&focus.equals(lastFocus)&&
      layers.every(layer=>layer.wasVisible===layer.mesh.visible))next=time+.19
    if(time>=next||seek||order!==lastOrder||lastLimit!==limit||focus.distanceToSquared(lastFocus)>distanceThreshold**2){
      lastFocus.copy(focus);next=time+.19;lastLimit=limit;lastOrder=order
      const best:{layer:Layer,index:number,distance:number}[]=[]
      for(const layer of layers){
        layer.wasVisible=layer.mesh.visible
        if(!layer.wasVisible)continue
        const {site,y,start}=layer
        for(let i=0;i<site.count;i++){
          if(!live(layer,i))continue
          const k=site.getX(i)*4,index=start+i
          a.fromArray(c,k-4).lerp(b.fromArray(c,k),site.getY(i)).addScaledVector(along.fromBufferAttribute(y,i),.56)
          const raw=a.distanceToSquared(focus)
          // Reject distant blades before probing the active set.
          if(best.length===limit&&raw*.82>=best[limit-1].distance)continue
          const distance=blades.has(index)?raw*.82:raw
          if(best.length===limit&&distance>=best[limit-1].distance)continue
          let j=best.length
          while(j&&best[j-1].distance>distance)j--
          best.splice(j,0,{layer,index,distance})
          if(best.length>limit)best.pop()
        }
      }
      for(const leaf of blades.values())leaf.wanted=false
      settled=s
      for(const {layer,index} of best){
        let leaf=blades.get(index)
        if(!leaf&&blades.size<limit){
          const i=index-layer.start
          leaf=new Blade(index,layer.meta.getW(i),p.foliage)
          leaf.exposure=layer.air.getX(i)
          leaf.response=layer.air.getY(i)
          leaf.frequency=6.2+3*layer.air.getZ(i)
          leaf.fold=layer.mesh.geometry.userData.fold
          blades.set(index,leaf);sources.set(index,layer)
        }
        if(leaf)leaf.wanted=true
        else settled=undefined
      }
    }
    for(const [index,leaf] of blades){
      const layer=sources.get(index)!,{site,meta,x,y}=layer
      const i=index-layer.start,k=site.getX(i)*4
      woodPoint(a,s,k-4,time,wind).lerp(woodPoint(b,s,k,time,wind),site.getY(i))
      const birth=site.getZ(i),expand=.014+.019*smooth((birth-.02)/.21)
      let scale=(.29+.71*Math.sqrt(s.phase))*smooth((s.phase-birth)/expand)
      if(season>=0){
        const seed=meta.getW(i)/(2*Math.PI),shift=seed*13.372%1
        if(p.form!=='brazil'||seed*317.65%1>=.43)scale*=smooth((season-.022-.087*shift)/(.125-.012*shift))
      }
      along.fromBufferAttribute(y,i)
      scale*=firstFlush(s.phase,meta.getW(i)/(2*Math.PI),site.getW(i))
      let size=scale*juvenileScale(bladeLimit(s),along.length()*scale)
      if(layer.mesh.geometry.userData.pinnate)size*=leafletOpening(s,k,size*along.length())
      const height=c[k-3]+(c[k+1]-c[k-3])*site.getY(i)
      along.multiplyScalar(size);across.fromBufferAttribute(x,i).multiplyScalar(size*(.18+.82*scale))
      leaf.curvature=fitBlade(across,along,height,layer.mesh.geometry.userData.curve,juvenileGuard(s.maturity))
      leaf.orient(a,along,across)
      if(!layer.mesh.visible||!live(layer,i))leaf.wanted=false
      if(!leaf.wanted)settled=undefined
    }
    springs.advance(time,wind,direction)
    for(const [index,leaf] of blades){
      const layer=sources.get(index)!,i=index-layer.start,w=smooth(leaf.weight),q=leaf.q
      layer.detail.setXYZW(i,w*q[0],w*q[1],w*q[2],w*q[3]);layer.mark(i)
      if(!leaf.wanted&&!w){blades.delete(index);sources.delete(index);next=0}
    }
  }
  return {update,reset,blades}
}
