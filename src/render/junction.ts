import {Vector3 as V} from 'three'
import {clamp,mix,smooth,type Branch} from '../engine/index.js'

export const sides=(b:Branch)=>b.order===0?64:b.order===1?(b.kind==='branch'&&b.shed>1?20:16):b.order===2?9:b.order===3?5:4
export interface Timber {
  pos:number[],normal:number[],uv:number[],meta:number[],indices:number[]
  bark:number[],starts:number[]
}

// Project a point onto the actual tapered, fluted parent rings. Keep U
// unwrapped around the outward direction, even across the trunk's UV seam.
function parentSurface(g:Timber,parent:Branch,b:Branch){
  const N=sides(parent),start=g.starts[parent.id],stride=N+1
  const tiles=g.uv[2*(start+N)]-g.uv[2*start]
  const u=new V(),v=new V(),axis=new V(),r=new V(),origin=new V(),edge=new V()
  const delta=new V(),point=new V(),normal=new V()
  const outward=new V(...b.path[1]).sub(new V(...b.path[0]))
  const radius=(i:number)=>edge.fromArray(g.pos,3*i).length()
  let x=0,y=0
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
    const lo=mix(radius(a+i),radius(a+i+1),s)*parent.radius[j]
    const hi=mix(radius(z+i),radius(z+i+1),s)*parent.radius[j+1]
    normal.copy(u).multiplyScalar(r.dot(u)).addScaledVector(v,r.dot(v)).normalize()
    point.copy(origin).addScaledVector(normal,mix(lo,hi,t))
    x=g.uv[2*a]+tiles*(angle+Math.round(center-angle))
    y=mix(g.uv[2*a+1],g.uv[2*z+1],t)
    return delta.subVectors(p,point).dot(normal)
  }
  return {project,normal,get u(){return x},get v(){return y}}
}

// Form the rounded union of the two skins in a narrow band about their
// intersection. Offsetting along the normal bisector rounds the underside
// as well as the crotch. Away from the fork the original tube is unchanged.
export function joinBranch(g:Timber,b:Branch,parent:Branch){
  const {pos,normal,meta,uv,indices,bark}=g,N=sides(b),stride=N+1
  const surface=parentSurface(g,parent,b)
  const R=parent.radius[b.site],r=b.radius[0],start=g.starts[b.id]
  const center=new V(),next=new V(),p=new V(),n=new V(),bisector=new V()
  const rings=[start]
  let length=0
  for(let j=1;j<b.path.length;j++){
    const a=start+(j-1)*stride,z=a+stride
    const step=center.set(...b.path[j]).distanceTo(next.set(...b.path[j-1]))
    // Extra rings interpolate existing growth nodes. No new buds or
    // attachment sites, and no per-frame CPU rebuild of the wood.
    const main=b.order===1
    const count=length<(main?2:1.3)*R+1.3*r?clamp(Math.ceil(step/(r*(main?.26:.65))),1,main?10:5):1
    for(let k=1;k<count;k++){
      const t=k/count
      rings.push(pos.length/3)
      for(let i=0;i<=N;i++){
        for(let c=0;c<3;c++){
          pos.push(mix(pos[3*(a+i)+c],pos[3*(z+i)+c],t))
          normal.push(mix(normal[3*(a+i)+c],normal[3*(z+i)+c],t))
        }
        for(let c=0;c<2;c++)uv.push(mix(uv[2*(a+i)+c],uv[2*(z+i)+c],t))
        meta.push(b.offset+j-1+t,b.id,b.order,0)
      }
    }
    rings.push(z);length+=step
  }
  for(let k=0;k<rings.length;k++){
    const a=rings[k]
    if(k)for(let i=1;i<=N;i++){
      const h=rings[k-1]+i,l=a+i
      indices.push(h-1,h,l,h-1,l,l-1)
    }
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
      bark.push(i,surface.u,surface.v,1/R,smooth((w-.12)/.59),radius/R)
    }
  }
}
