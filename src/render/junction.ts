import {Vector3 as V} from 'three'
import type {Skin} from './barkField.js'
import {clamp,mix,smooth,type Branch} from '../engine/index.js'

export const sides=(b:Branch,stemSides=64)=>b.order===0?stemSides:b.order===1?(b.kind==='branch'&&b.shed>1?20:16):b.order===2?9:b.order===3?5:4
export interface Timber {
  pos:number[],normal:number[],uv:number[],meta:number[],indices:number[]
  bark:number[],starts:number[]
  stemSides:number
  rows:Map<number,number[][]>
  layers:Skin[]
  seams:number[]
  relief:{start:number,end:number,firstFace:number,lastFace:number}[]
  tintedRims:number[]
}

// Project a point onto the actual tapered, fluted parent rings. Keep U
// unwrapped around the outward direction, even across the trunk's UV seam.
function parentSurface(g:Timber,parent:Branch,b:Branch){
  const N=sides(parent,g.stemSides),start=g.starts[parent.id],stride=N+1
  const tiles=g.uv[2*(start+N)]-g.uv[2*start]
  const u=new V(),v=new V(),axis=new V(),r=new V(),origin=new V(),edge=new V()
  const delta=new V(),point=new V(),normal=new V()
  const outward=new V(...b.path[1]).sub(new V(...b.path[0]))
  const radius=(i:number)=>edge.fromArray(g.pos,3*i).length()
  const rows=g.rows.get(parent.id)
  let x=0,y=0,pigment:Skin|undefined
  function project(p:V){
    let j=Math.min(b.site,parent.path.length-2),t=0
    // Walk from this fork, not from the base of the tree.
    let direction=0
    for(;;){
      origin.set(...parent.path[j])
      axis.set(...parent.path[j+1]).sub(origin)
      t=delta.subVectors(p,origin).dot(axis)/Math.max(1e-12,axis.lengthSq())
      if(!direction)direction=t<0?-1:1
      if(direction<0?(t>=0||!j):(t<=1||j===parent.path.length-2))break
      j+=direction
    }
    t=clamp(t)
    origin.addScaledVector(axis,t)
    const a=start+j*stride,z=a+stride
    u.fromArray(g.pos,3*a).lerp(edge.fromArray(g.pos,3*z),t)
    v.crossVectors(axis,u).normalize();u.crossVectors(v,axis).normalize()
    r.subVectors(p,origin)
    const angle=Math.atan2(r.dot(v),r.dot(u))/(2*Math.PI)
    const center=Math.atan2(outward.dot(v),outward.dot(u))/(2*Math.PI)
    const f=(angle-Math.floor(angle))*N,i=Math.min(N-1,Math.floor(f)),s=f-i
    // Locate the two *rendered* rings. The axial pitch and angular
    // offset of the grain vary at every corner of the enclosing cell.
    const row=rows?.[j],k=t*(row?.length??1),l=Math.min(Math.floor(k),(row?.length??1)-1)
    const low=(row?.[l]??a)+i,high=(row?.[l+1]??z)+i
    const interpolate=(at:(i:number)=>number)=>mix(mix(at(low),at(low+1),s),mix(at(high),at(high+1),s),k-l)
    pigment=g.layers[(k-l<.5?low:high)+(s<.5?0:1)]
    const surfaceRadius=interpolate(radius)*mix(parent.radius[j],parent.radius[j+1],t)
    const height=pigment?interpolate(q=>g.layers[q]?.height??0):0
    normal.copy(u).multiplyScalar(r.dot(u)).addScaledVector(v,r.dot(v)).normalize()
    point.copy(origin).addScaledVector(normal,surfaceRadius*(1+height))
    x=interpolate(q=>g.uv[2*q])+tiles*(Math.floor(angle)+Math.round(center-angle))
    y=interpolate(q=>g.uv[2*q+1])
    return delta.subVectors(p,point).dot(normal)
  }
  return {project,normal,get pigment(){return pigment},get u(){return x},get v(){return y}}
}

// Form the rounded union of the two skins in a narrow band about their
// intersection. Offsetting along the normal bisector rounds the underside
// as well as the crotch. Away from the fork the original tube is unchanged.
export function joinBranch(g:Timber,b:Branch,parent:Branch,rings:number[]){
  const {pos,normal,meta,bark}=g,N=sides(b)
  const surface=parentSurface(g,parent,b)
  const R=parent.radius[b.site]
  const center=new V(),next=new V(),p=new V(),n=new V(),bisector=new V()
  for(const a of rings){
    const at=meta[4*a]-b.offset,j=Math.floor(at),t=at-j,z=Math.min(j+1,b.path.length-1)
    center.set(...b.path[j]).lerp(next.set(...b.path[z]),t)
    const reach=center.distanceTo(next.set(...b.path[0]))
    if(reach>3.8*R)continue
    const radius=mix(b.radius[j],b.radius[z],t),width=.78*radius
    for(let i=a;i<=a+N;i++){
      p.fromArray(pos,3*i).multiplyScalar(radius).add(center)
      const d=surface.project(p)
      meta[4*i+3]=parent.offset+b.site
      if(Math.abs(d)>=width){
        bark.push(i,surface.u,surface.v,1/R,0,radius/R)
        continue
      }
      n.fromArray(normal,3*i).normalize()
      const w=(1-d/width)*.5
      const dot=n.dot(surface.normal)
      bisector.addVectors(surface.normal,n)
      p.addScaledVector(bisector,width*w*w/Math.max(.52,1+dot))
      // Correct for the parent's curvature. Tuck the very edge into
      // its bark so small differences in girth never expose a floating lip.
      const gap=surface.project(p)
      p.addScaledVector(surface.normal,(width*(1-w)**2-gap-.045*radius*w)*smooth(w*2))
      p.sub(center).divideScalar(radius).toArray(pos,3*i)
      n.lerp(surface.normal,w).normalize().toArray(normal,3*i)
      const blend=smooth((w-.12)/.59)
      bark.push(i,surface.u,surface.v,1/R,blend,radius/R)
      const source=surface.pigment
      if(source&&blend>0){
        const target=g.layers[i]
        if(!target)g.tintedRims.push(i)
        g.layers[i]={height:0,lip:0,mask:1,delay:source.delay,
          r:mix(target?.r??1,source.r,blend),g:mix(target?.g??1,source.g,blend),b:mix(target?.b??1,source.b,blend)}
      }
    }
  }
}
