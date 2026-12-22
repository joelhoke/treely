import * as T from 'three'
import type {Frame} from '../../engine/fruitly/index.js'
import {randomSource} from '../../engine/tree.js'
import {contour} from './morphology.js'

const {sin,cos,PI,sqrt}=Math,tau=PI*2
const vec=()=>new T.Vector3()
const up=new T.Vector3(0,1,0),side=new T.Vector3(1,0,0)
const paths=new WeakMap<T.BufferGeometry,{points:Float32Array,steps:number,stride:number}>()

// One indexed tube batch per moving surface. Retain center lines so a
// curling tip can't reappear beyond a blade that has removed its root.
export class Fibers{
  private p:number[]=[]
  private color:number[]=[]
  private ix:number[]=[]
  private centers:number[]=[]
  constructor(private steps:number,private sides=3){}
  strand(path:(t:number)=>T.Vector3,width:number,base:T.Color,tip:T.Color,taper=.78){
    const {steps,sides,p,ix,color}=this
    const axis=vec(),x=vec(),z=vec(),c=new T.Color()
    let a=path(0)
    for(let j=0;j<=steps;j++){
      const t=j/steps,r=width*Math.pow(1-t,taper)
      const b=j===steps?a:path((j+1)/steps)
      if(j!==steps)axis.subVectors(b,a).normalize()
      if(!j)x.crossVectors(axis,Math.abs(axis.y)>.9?side:up).normalize()
      z.crossVectors(axis,x).normalize();x.crossVectors(z,axis)
      c.copy(base).lerp(tip,t*t)
      this.centers.push(a.x,a.y,a.z)
      const offset=p.length/3
      for(let i=0;i<sides;i++){
        const u=i*tau/sides,h=r*cos(u),k=r*sin(u)
        p.push(a.x+x.x*h+z.x*k,a.y+x.y*h+z.y*k,a.z+x.z*h+z.z*k)
        color.push(c.r,c.g,c.b)
        const l=offset+i,m=offset+(i+1)%sides
        if(j<steps)ix.push(l,m,l+sides,m,m+sides,l+sides)
      }
      a=b
    }
  }
  geometry(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.color,3))
    g.setIndex(this.ix);g.computeVertexNormals()
    paths.set(g,{points:new Float32Array(this.centers),steps:this.steps,stride:this.sides*6})
    return g
  }
}

// Work on a private index for each study and offcut. The cached geometry
// stays intact for rewinding or clearing a plane.
export function trimFibers(o:T.Mesh,planes:T.Plane[]){
  const bundle=paths.get(o.geometry)
  if(!bundle)return
  const {points,steps,stride}=bundle
  const source=o.geometry.index!.array
  const g=o.geometry=o.geometry.clone(),index=g.index!
  o.updateMatrix()
  const inv=o.matrix.clone().invert(),point=vec()
  return ()=>{
    const local=planes.map(p=>p.clone().applyMatrix4(inv))
    let used=0
    for(let i=0,start=0;i<points.length;i+=3*(steps+1),start+=steps*stride){
      let n=0
      for(;n<=steps;n++){
        point.fromArray(points,i+n*3)
        if(local.some(p=>p.distanceToPoint(point)<0))break
      }
      if(!n)continue
      const len=Math.min(steps,n)*stride
      index.array.set(source.subarray(start,start+len),used);used+=len
    }
    index.needsUpdate=true;g.setDrawRange(0,used)
  }
}

// The normalized strand trajectories share the shell's seeded contour.
// Work in widths and compensate the length along the growth axis.
export function skinFibers(f:Frame){
  const {v,phase,aspect,skinSeed}=f.h,kind=v.kind
  const coir=v.profile!.anatomy==='coconut',curl=kind==='rambutan'
  const rng=randomSource(skinSeed+917)
  const n=curl?396:coir?1090:2400
  const group=new Fibers(curl?11:coir?7:2,curl?5:3)
  for(let i=0;i<n;i++){
    const y=2*(i+.18+.64*rng())/n-1,a=phase+i*2.399963+.077*rng()
    const rad=sqrt(1-y*y),o=new T.Vector3(...contour(f,a,y,true))
    const normal=new T.Vector3(rad*cos(a),y/aspect,rad*sin(a)).normalize()
    const along=new T.Vector3(-sin(a),0,cos(a)).applyAxisAngle(normal,tau*rng())
    const length=(.69+.65*rng())*(curl?.235:coir?.22:.007)
    const base=new T.Color(curl?'#ac101a':coir?'#6b3619':'#d39d57').multiplyScalar(.63+.7*rng())
    const tip=new T.Color(curl?'#ffe187':coir?'#dea466':'#ffe2a3').multiplyScalar(.64+.73*rng())
    if(coir){
      const span=length*(rng()<.5?-1:1),drift=.15*(rng()-.5),lift=.004+.047*rng()**4
      const lat=Math.asin(y)
      group.strand(t=>{
        const u=a+drift*t+.016*sin(9*t+i)*t
        const b=Math.min(1.566,Math.max(-1.566,lat+span*t))
        const p=new T.Vector3(...contour(f,u,sin(b),true))
        return p.addScaledVector(normal,-.002+lift*t*t+.005*sin(PI*t))
      },.0009+.0024*rng(),base,tip)
    }else{
      const bend=curl?1.42+1.94*rng():.65
      group.strand(t=>{
        // A swollen red base straightens into a curved, golden thread.
        const s=t*t*bend
        const h=curl?(.77*t+.38*sin(s)/bend-.251*t**5):t
        const d=curl?.46*(1-cos(s)):.34*t
        const delta=normal.clone().multiplyScalar(length*h-(curl?.013:.0018)).addScaledVector(along,length*d)
        delta.y/=aspect
        return delta.add(o)
      },curl?.011+.008*rng():.0013,base,tip,curl?1.24:.76)
    }
  }
  return group.geometry()
}

// Distribute roots on a stable grid in the plane. Project both halves of
// a swipe onto the same axes. Reject gaps, the backs of nuts and any
// root removed by a subsequent cut, even if the tip would curl back in.
type Patch={mesh:T.Mesh,layer:number,geometry:T.BufferGeometry}
export const fibrous=new Set(['Floss','Cup lining','Husk fiber','Dry pulp','Pulp fiber','Stone fiber','Pod lining','Rag'])
export function fray(patches:Patch[],plane:T.Plane,others:T.Plane[],radius:number,seed:number){
  const fibers=new Fibers(2),p=vec(),tri=new T.Triangle()
  const warm=new T.Color('#dbad72'),pale=new T.Color('#fff0cd')
  const normal=plane.normal
  const u=vec().crossVectors(normal,Math.abs(normal.y)>.9?side:up).normalize()
  if(u.x+u.y+u.z<0)u.negate()
  const v=vec().crossVectors(normal,u)
  if(v.x+v.y+v.z<0)v.negate()
  const boxes=patches.map(({geometry:g})=>{
    if(!g.boundingBox)g.computeBoundingBox()
    return g.boundingBox!.clone().expandByScalar(.001)
  })
  function within(i:number){
    if(!boxes[i].containsPoint(p))return false
    const g=patches[i].geometry,ix=g.index!,pos=g.getAttribute('position')
    for(let j=0;j<ix.count;j+=3){
      tri.a.fromBufferAttribute(pos,ix.getX(j))
      tri.b.fromBufferAttribute(pos,ix.getX(j+1))
      tri.c.fromBufferAttribute(pos,ix.getX(j+2))
      if(tri.containsPoint(p))return true
    }
    return false
  }
  let count=0
  for(const [i,{mesh,layer}] of patches.entries()){
    if(!fibrous.has(mesh.name))continue
    const box=boxes[i],center=box.getCenter(vec()),extent=box.getSize(vec()).multiplyScalar(.5)
    const reach=(axis:T.Vector3)=>extent.dot(new T.Vector3(Math.abs(axis.x),Math.abs(axis.y),Math.abs(axis.z)))
    const halfU=reach(u),halfV=reach(v)
    // A narrow veil around a stone or inside a valve occupies only
    // a small fraction of its bounding box, unlike a mass of dry pulp.
    const thin=mesh.name==='Stone fiber'||mesh.name.endsWith('lining')
    const steps=Math.min(330,Math.ceil((thin?364:85)*halfU*halfV/(radius*radius))+(thin?32:12))
    const rng=randomSource(Math.floor(seed*9891)+mesh.name.length)
    for(let j=0;j<steps;j++){
      const x=center.dot(u)+halfU*(2*rng()-1),y=center.dot(v)+halfV*(2*rng()-1)
      const len=radius*(.009+.022*rng()),tilt=rng()*tau
      p.copy(normal).multiplyScalar(-plane.constant).addScaledVector(u,x).addScaledVector(v,y)
      if(others.some(o=>o.distanceToPoint(p)<0)||!within(i)||
          patches.some((q,k)=>k!==i&&q.layer>layer&&within(k)))continue
      const drift=u.clone().multiplyScalar(cos(tilt)).addScaledVector(v,sin(tilt))
      fibers.strand(t=>p.clone().addScaledVector(normal,-len*t).addScaledVector(drift,len*t*t*(thin?.94:.67)),
        radius*(thin?.0036:.0028),mesh.name==='Floss'?pale:warm,pale)
      count++
    }
  }
  return count?fibers.geometry():null
}
