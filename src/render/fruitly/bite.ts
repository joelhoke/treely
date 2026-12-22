import * as T from 'three'
import {smooth} from '../../engine/tree.js'
import type {Frame} from '../../engine/fruitly/index.js'
import type {Tissue} from './cut.js'
import {dressSurface} from './materials.js'

// Rind and surface spines move together on either side of the seam.
export function valveOffset(x:number,y:number,z:number,scoop:number){
  const seam=x+.027*Math.sin(16*y)+.018*Math.sin(4*y+11*z)
  const gap=scoop*.22*Math.max(0,1-(y+.4)**2)
  return Math.sign(seam)*gap
}

// Cut triangles at the signed bite margin. Both materials use the same
// intersection vertex, even where two scoops meet. Rounding to entire
// triangles leaves a grid of bright steps against the peel.
function trim(source:T.BufferGeometry,margin:Float32Array,split?:{x:Float32Array,limit:number}){
  const index=source.index!,p=source.attributes.position
  const outside:number[]=[],inside:number[]=[]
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
    if(split){
      // Test the displaced edges so no face stretches across the gap.
      const xs=split.x
      if(Math.max(xs[a],xs[b],xs[c])-Math.min(xs[a],xs[b],xs[c])>split.limit)continue
      if(x||y||z)inside.push(a,b,c)
      else outside.push(a,b,c)
    }else if(x===y&&y===z){
      if(x)inside.push(a,b,c)
      else outside.push(a,b,c)
    }else{
      // Rotate, preserving winding, until a lies alone across the cut.
      if(x===y){const first=a;a=c;c=b;b=first}
      else if(x===z){const first=a;a=b;b=c;c=first}
      const ab=crossing(a,b),ac=crossing(a,c)
      const one=margin[a]>0?inside:outside,two=one===inside?outside:inside
      one.push(a,ab,ac)
      two.push(ab,b,c,ab,c,ac)
    }
  }
  // Take the rim from the original, unbitten surface. Texture coordinates
  // and normal vectors follow the peel right up to its edge.
  function extend(attribute:T.BufferAttribute){
    const n=attribute.itemSize,array=new Float32Array((p.count+crossings.length)*n)
    array.set(attribute.array)
    let i=attribute.array.length
    for(const {a,b,t} of crossings)for(let j=0;j<n;j++){
      array[i++]=attribute.array[a*n+j]*(1-t)+attribute.array[b*n+j]*t
    }
    return new T.BufferAttribute(array,n)
  }
  const skin=new T.BufferGeometry()
  for(const [name,attribute] of Object.entries(source.attributes))skin.setAttribute(name,extend(attribute as T.BufferAttribute))
  skin.setIndex(outside)
  const flesh=new T.BufferGeometry().setIndex(inside)
  flesh.setAttribute('position',skin.attributes.position)
  return {skin,flesh}
}

// Work on private buffers. Earlier dates, the other pane and Section can
// all be using the same ripe shell. Dimensions here are in fruit widths.
export function bite(f:Frame,shell:Tissue['mesh'],cells?:T.Data3DTexture){
  const {action,scoop}=f.releaseView!,{v,phase}=f.h
  const split=action==='split',gnaw=action==='gnaw'||v.kind==='cacao'
  const depth=v.profile?.depth??1
  const original=shell.geometry,p=original.attributes.position
  const color=new T.Color(v.kind==='cacao'?'#ffebbe':gnaw?'#d7a565':v.flesh)
  const lining=new T.Color(gnaw?'#ab723d':v.kind==='orange'?'#fff3ce':'#c9985a')
  const margin=new Float32Array(p.count),cuts=split?margin:new Float32Array(p.count)
  const {sin,cos,sqrt,abs,max,min}=Math
  const gap=split?{x:new Float32Array(p.count),limit:max(.036,scoop*.102)}:undefined
  // Each bite comes in from the side. Adjacent upper and lower arcs
  // overlap around the core. Gnawing enlarges a single opening.
  const angles=[.97,.37,-.51,2.06,2.84,-1.85,1.27]
  const n=split?0:gnaw?8:angles.length,bites=[]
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
    if(gap){
      const seam=x+.027*sin(16*y)+.018*sin(4*y+11*z)
      const width=scoop*.22*max(0,1-(y+.4)**2)
      margin[i]=min(.051,max(0,(width-abs(seam))*1.7))
      gap.x[i]=x+valveOffset(x,y,z,scoop)
      continue
    }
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
  const {skin,flesh}=trim(original,margin,gap)
  const positions=skin.attributes.position
  const shades=new Float32Array(positions.count*3)
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i)/depth
    const cut=cuts[i]??0
    if(gap)positions.setX(i,gap.x[i])
    else if(cut>0){
      const scale=max(.104,1-cut/(sqrt(x*x+y*y+z*z)||1))
      positions.setXYZ(i,x*scale,y*scale,z*depth*scale)
    }
    const shade=.88-.94*cut+.033*sin(57*x+cos(39*y))*cos(72*z-43*y)
    const rim=1-smooth(cut/(gnaw?.058:v.kind==='orange'?.056:.015))
    shades[i*3]=shade*(color.r+(lining.r-color.r)*rim)
    shades[i*3+1]=shade*(color.g+(lining.g-color.g)*rim)
    shades[i*3+2]=shade*(color.b+(lining.b-color.b)*rim)
  }
  shell.geometry=skin
  if(split){shell.material.side=T.DoubleSide;skin.computeVertexNormals()}
  flesh.setAttribute('color',new T.BufferAttribute(shades,3))
  flesh.computeVertexNormals()
  const material=new T.MeshStandardMaterial({vertexColors:true,roughness:gnaw?.82:.58,side:T.DoubleSide})
  if(cells&&!split)dressSurface(material,f,cells,true,'Bite')
  const bite=new T.Mesh(flesh,material)
  bite.name=split?'Split edge':'Bite'
  bite.scale.copy(shell.scale)
  shell.parent!.add(bite)
}
