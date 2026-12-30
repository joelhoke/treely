import * as T from 'three'
import {randomSource,smooth} from '../../engine/tree.js'
import type {Frame} from '../../engine/fruitly/index.js'
import type {Tissue} from './cut.js'
import {dressSurface} from './materials.js'
import {undulation} from './microstructure.js'
import {Fibers} from './fibers.js'

// Route the crack around the persistent cup instead of through its base.
function fissure(x:number,y:number,z:number,crowned:boolean){
  return x+(crowned?.016*Math.sin(44*y+8*z)+.009*Math.cos(67*z-33*y):0)+.027*Math.sin(16*y)+.018*Math.sin(4*y+11*z)+(crowned?.204*smooth((-y-.27)/.18):0)
}
// Leave a hinge around the recessed pedicel at the opposite pole.
const aperture=(y:number,crowned:boolean)=>(crowned?.335:.22)*Math.max(0,1-(y+.4)**2)*(crowned?1-smooth((y-.397)/.057):1)
// Flare the outside of each lip away from the arils. The inner edge
// follows the original opening and the peel rolls back from it.
const flare=(seam:number,crowned:boolean)=>1+(crowned?.47:.42)*(1-smooth(Math.abs(seam)/.32))
// Rind and surface spines move together on either side of the seam.
export function valveOffset(x:number,y:number,z:number,scoop:number,crowned=false){
  const seam=fissure(x,y,z,crowned)
  return Math.sign(seam)*scoop*aperture(y,crowned)*flare(seam,crowned)
}

// Cut triangles at the signed bite margin. Both materials use the same
// intersection vertex, even where two scoops meet. Rounding to entire
// triangles leaves a grid of bright steps against the peel.
function trim(source:T.BufferGeometry,margin:Float32Array,split=false){
  const index=source.index!,p=source.attributes.position
  const outside:number[]=[],inside:number[]=[],rim:number[]=[]
  const edges=new Map<number,number>(),crossings:{a:number,b:number,t:number}[]=[]
  function crossing(a:number,b:number){
    const key=Math.min(a,b)*p.count+Math.max(a,b)
    let point=edges.get(key)
    if(point===undefined){
      point=p.count+crossings.length
      edges.set(key,point)
      crossings.push({a,b,t:margin[a]/(margin[a]-margin[b])})
    }
    return point
  }
  for(let i=0;i<index.count;i+=3){
    let a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    const x=margin[a]>0,y=margin[b]>0,z=margin[c]>0
    if(x===y&&y===z){
      if(x)inside.push(a,b,c)
      else outside.push(a,b,c)
    }else{
      // Rotate, preserving winding, until a lies alone across the cut.
      if(x===y){const first=a;a=c;c=b;b=first}
      else if(x===z){const first=a;a=b;b=c;c=first}
      const ab=crossing(a,b),ac=crossing(a,c)
      const one=margin[a]>0?inside:outside,two=one===inside?outside:inside
      if(split){
        if(margin[a]>0)rim.push(ab,ac)
        else rim.push(ac,ab)
      }
      one.push(a,ab,ac)
      two.push(ab,b,c,ab,c,ac)
    }
  }
  // Take the rim from the original, unbitten surface. Texture coordinates
  // and normal vectors follow the peel right up to its edge.
  const extra=split?crossings.length:0
  function extend(attribute:T.BufferAttribute){
    const n=attribute.itemSize,array=new Float32Array((p.count+crossings.length+extra)*n)
    array.set(attribute.array)
    let i=attribute.array.length
    for(const {a,b,t} of crossings)for(let j=0;j<n;j++){
      array[i++]=attribute.array[a*n+j]*(1-t)+attribute.array[b*n+j]*t
    }
    if(extra)array.copyWithin(i,p.count*n,i)
    return new T.BufferAttribute(array,n)
  }
  const skin=new T.BufferGeometry()
  for(const [name,attribute] of Object.entries(source.attributes))skin.setAttribute(name,extend(attribute as T.BufferAttribute))
  if(split)for(const i of inside)outside.push(i<p.count?i:i+extra)
  skin.setIndex(outside)
  return {skin,inside,rim,extra}
}

// A crack has two complementary lips. Keep both halves of every
// intersected triangle and give each a private copy of its exact rim.
// The rim stays fixed in fruit space throughout the opening and rewind.
function cleave(source:T.BufferGeometry,f:Frame){
  const {v,phase}=f.h,crowned=v.kind==='pomegranate',depth=v.profile!.depth
  const p=source.attributes.position,margin=new Float32Array(p.count)
  const {sin,cos,min,sqrt,PI}=Math
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)/depth
    const seam=fissure(x,y,z,crowned)
    // Follow the irregular cell field rather than the latitude rings.
    const tear=crowned&&Math.abs(seam)<.06?.021*undulation(x,1.34*y,1.28*z,phase):0
    margin[i]=seam+tear
  }
  const {skin,rim,extra}=trim(source,margin,true)
  const outer=skin.attributes.position,n=outer.count
  const sign=(i:number)=>i<p.count?(margin[i]>0?1:-1):i<p.count+extra?-1:1
  const face=skin.index!
  // Turn a second surface inward to line the back of the shell. The
  // material on the inside should still be pith at glancing angles.
  const bands=crowned?[0,.045,.11,.2,.35,.51,.68,.83,.94]:[0,.16,.48,.85]
  const count=n+2*extra*bands.length
  const pos=new T.BufferAttribute(new Float32Array(count*3),3)
  const color=new T.BufferAttribute(new Float32Array(count*3),3)
  const travel=new Float32Array(count),peelTravel=new Float32Array(n)
  const lining=new T.Color(crowned?'#f6ddb0':v.flesh),flush=new T.Color(crowned?'#c94131':'#c9985a')
  const pod=v.profile!.anatomy==='pods'
  for(let i=0;i<n;i++){
    const x=outer.getX(i),y=outer.getY(i),z=outer.getZ(i)
    const grain=sin(47*y+21*x+phase)*cos(43*z-7*y)
    const k=crowned?min(.94,(.434+.004*grain)/sqrt(x*x+y*y+z*z)):.866
    const gap=aperture(y,crowned)
    peelTravel[i]=sign(i)*gap*flare(margin[i]??0,crowned)
    travel[i]=sign(i)*gap
    pos.setXYZ(i,x*k,y*(pod?.993:k),z*k)
    const shade=(crowned?.67:.82)+.084*grain
    color.setXYZ(i,shade*lining.r,shade*lining.g,shade*lining.b)
  }
  const triangles:number[]=[]
  for(let i=0;i<face.count;i+=3)triangles.push(face.getX(i),face.getX(i+2),face.getX(i+1))
  const row=(i:number,j:number)=>j===bands.length?i:n+(i-p.count)*bands.length+j
  // Roll a thin red cuticle over the shoulder of the tear, then expose
  // an irregular, deeper sponge. Band zero shares the exact skin pose.
  const c=new T.Color(),pith=new T.Color(v.flesh)
  for(let i=p.count;i<n;i++){
    const x=outer.getX(i),y=outer.getY(i),z=outer.getZ(i)
    const grain=crowned?2.3*undulation(z,y,x,phase):sin(53*y+86*z+phase)+.48*cos(81*y-39*z)
    for(const [j,t] of bands.entries()){
      const k=row(i,j),round=sin(PI*t)
      const fold=round*(.003*grain+.0017*sin(103*y+92*z+t*12))
      const s=t+round*(.17+.041*grain)
      pos.setXYZ(k,x+(pos.getX(i)-x)*t,y+(pos.getY(i)-y)*t+y*fold,z+(pos.getZ(i)-z)*t+z*fold)
      travel[k]=peelTravel[i]+(travel[i]-peelTravel[i])*s+sign(i)*fold*min(1,Math.abs(travel[i])/.04)
      c.copy(flush).lerp(pith,smooth((t-.025)/(crowned?.21+.052*grain:.45)))
      const shade=(1-.31*t**4)*(1+.12*grain+.06*cos(176*z+13*t+phase))
      color.setXYZ(k,c.r*shade,c.g*shade,c.b*shade)
    }
  }
  // Follow the wound edge in opposite directions on the two halves.
  for(let i=0;i<rim.length;i+=2)for(const side of [-1,1]){
    const a=side>0?rim[i]+extra:rim[i+1],b=side>0?rim[i+1]+extra:rim[i]
    for(let j=0;j<bands.length;j++){
      const u=row(a,j),v=row(b,j),w=row(a,j+1),q=row(b,j+1)
      triangles.push(v,u,w,v,w,q)
    }
  }
  const wall=new T.BufferGeometry().setIndex(triangles)
  wall.setAttribute('position',pos)
  wall.setAttribute('color',color)
  const fibers=crowned?pithFibers(pos,travel,n,bands.length,f.h.seed):undefined
  return {skin,wall,travel,peelTravel,fibers}
}

// Short torn bundles begin on the spongy side of the rim. Each strand
// inherits its root's displacement so the tips follow a moving lip.
function pithFibers(pos:T.BufferAttribute,travel:Float32Array,start:number,stride:number,seed:number){
  const steps=2,sides=3
  const fibers=new Fibers(steps,sides),rng=randomSource(seed+8821),offsets:number[]=[]
  const base=new T.Color('#dfb683'),tip=new T.Color('#fff6da')
  for(let i=start;i<pos.count;i+=stride){
    if(rng()>.29)continue
    const k=i+Math.floor((.48+.52*rng())*stride),shift=travel[k]
    if(Math.abs(shift)<.04)continue
    const root=new T.Vector3().fromBufferAttribute(pos,k)
    const length=.005+.013*rng()**2,bend=(rng()-.5)*length
    fibers.strand(t=>new T.Vector3(root.x-Math.sign(shift)*length*t,
      root.y+(bend+.009*root.y)*t,root.z+.013*root.z*t+bend*t*t),
      .00043+.00078*rng(),base,tip,.61)
    for(let j=0;j<(steps+1)*sides;j++)offsets.push(shift)
  }
  return {surface:fibers.geometry(),travel:new Float32Array(offsets)}
}

// Cache only the closed geometry. Each frame owns its moving buffers,
// including when two studios show the same individual side by side.
const splits=new WeakMap<T.BufferGeometry,ReturnType<typeof cleave>>()
function openShell(f:Frame,shell:Tissue['mesh'],cells?:T.Data3DTexture){
  const source=shell.geometry
  let pair=splits.get(source)
  if(!pair){pair=cleave(source,f);splits.set(source,pair)}
  const amount=f.releaseView!.scoop
  function move(g:T.BufferGeometry,travel:Float32Array,rigid=false){
    const out=g.clone(),p=out.attributes.position
    for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+amount*travel[i])
    if(!rigid){
      out.computeVertexNormals()
      if(cells)out.setAttribute('closed',new T.BufferAttribute(g.attributes.position.array,3))
    }
    return out
  }
  shell.geometry=move(pair.skin,pair.peelTravel)
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide})
  if(cells)dressSurface(material,f,cells,true,'Split edge')
  const wall=new T.Mesh(move(pair.wall,pair.travel),material)
  wall.name='Split edge'
  wall.scale.copy(shell.scale)
  shell.parent!.add(wall)
  if(cells&&pair.fibers){
    const {surface,travel}=pair.fibers
    const tips=new T.Mesh(move(surface,travel,true),new T.MeshStandardMaterial({
      vertexColors:true,side:T.DoubleSide,roughness:.84}))
    tips.name='Torn pith'
    tips.scale.copy(shell.scale)
    shell.parent!.add(tips)
  }
}

// Work on private buffers. Earlier dates, the other pane and Section can
// all be using the same ripe shell. Dimensions here are in fruit widths.
export function bite(f:Frame,shell:Tissue['mesh'],cells?:T.Data3DTexture){
  const {action,scoop}=f.releaseView!,{v,phase}=f.h
  if(action==='split')return openShell(f,shell,cells)
  const gnaw=action==='gnaw'||v.kind==='cacao'
  const depth=v.profile?.depth??1
  const original=shell.geometry,p=original.attributes.position
  const color=new T.Color(v.kind==='cacao'?'#ffebbe':gnaw?'#d7a565':v.flesh)
  const lining=new T.Color(gnaw?'#ab723d':v.kind==='orange'||v.profile?.anatomy==='citrus'?'#fff3ce':'#c9985a')
  const margin=new Float32Array(p.count),cuts=new Float32Array(p.count)
  const {sin,cos,sqrt,max}=Math
  // Each bite comes in from the side. Adjacent upper and lower arcs
  // overlap around the core. Gnawing enlarges a single opening.
  const angles=[.97,.37,-.51,2.06,2.84,-1.85,1.27]
  const n=gnaw?8:angles.length,bites=[]
  for(let i=0;i<n;i++){
    const amount=smooth(n*scoop-i)
    if(!amount)break
    const angle=gnaw?.24+.29*cos(2.4*i):angles[i]+.09*sin(phase+i)
    const r=gnaw?.536-.015*i:.565+.022*cos(i*3)
    const radius=(gnaw?.176+.022*i:.338+.024*i+.019*sin(i*17))*amount
    bites.push({s:sin(angle),c:cos(angle),r,y:(gnaw?.21:.135)*sin(i*4.3+.89),
      tilt:.27*cos(i*3.74+phase),radius,spacing:(gnaw?127:73)+6*sin(i*13),phase:phase+3.73*i})
  }
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)/depth
    let edge=-1,cut=0
    for(const b of bites){
      const u=x*b.c-z*b.s,d=x*b.s+z*b.c-b.r
      const v=y-b.y+b.tilt*u
      const dist=d*d+(gnaw?u*u+v*v:.81*u*u+1.23*v*v)
      const r=b.radius
      if(dist>(r+.065)**2)continue
      // Rounded incisor impressions follow the jaw, leaving shallow
      // scallops and fine ridges that continue into the exposed flesh.
      const along=(u-.13*v*b.tilt)*b.spacing+b.phase
      const notch=.5+.5*cos(along+.88*sin(along*.46)+1.93*v)
      const torn=.0021*sin(94*u+54*v)*cos(83*d-39*v)
      const groove=(gnaw?.007:.014)*(notch*notch-.39)+torn
      const distance=r-sqrt(dist)
      const signed=distance-groove*smooth(r/.15)*(.07+.93*(1-smooth(distance/.11)))
      edge=max(edge,signed)
      if(signed<=0)continue
      // The cut meets the intact surface continuously, without stretching
      // a single ring of triangles from the peel to the bottom of the bite.
      const amount=gnaw?1.24:1.08
      cut=max(cut,amount*signed*(1+.68*(1-smooth(signed/(r*.85)))))
    }
    margin[i]=edge
    cuts[i]=cut
  }
  const {skin,inside}=trim(original,margin)
  const flesh=new T.BufferGeometry().setIndex(inside)
  flesh.setAttribute('position',skin.attributes.position)
  const positions=skin.attributes.position
  const shades=new Float32Array(positions.count*3)
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i)/depth
    const cut=cuts[i]??0
    if(cut>0){
      const scale=max(.104,1-cut/(sqrt(x*x+y*y+z*z)||1))
      positions.setXYZ(i,x*scale,y*scale,z*depth*scale)
    }
    const shade=.88-.94*cut+.033*sin(57*x+cos(39*y))*cos(72*z-43*y)
    const rim=1-smooth(cut/(gnaw?.058:v.kind==='orange'||v.profile?.anatomy==='citrus'?.056:.015))
    shades[i*3]=shade*(color.r+(lining.r-color.r)*rim)
    shades[i*3+1]=shade*(color.g+(lining.g-color.g)*rim)
    shades[i*3+2]=shade*(color.b+(lining.b-color.b)*rim)
  }
  shell.geometry=skin
  flesh.setAttribute('color',new T.BufferAttribute(shades,3))
  flesh.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:gnaw?.82:.58,side:T.DoubleSide})
  if(cells)dressSurface(material,f,cells,true,'Bite')
  const bite=new T.Mesh(flesh,material)
  bite.name='Bite'
  bite.scale.copy(shell.scale)
  shell.parent!.add(bite)
}
