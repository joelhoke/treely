import * as T from 'three'
import {catalog} from '../../engine/catalog.js'
import type {Frame} from '../../engine/fruitly/index.js'
import {seedFinish,seedWings} from '../seedCoats.js'
import {dressSurface} from './materials.js'
import type {Tissue} from './cut.js'

// The germination mesh is a thin sheet. Keep its front, venation and UVs,
// then close the back and rim so a knife can intersect the membrane.
function closeMembrane(g:T.BufferGeometry){
  const pos=g.getAttribute('position'),uv=g.getAttribute('uv'),n=pos.count
  const front=g.index!.array,ix=Array.from(front)
  const edge=(a:number,b:number)=>{
    for(let k=0;k<2;k++){
      const x=uv.getComponent(a,k)
      if((x===0||x===1)&&uv.getComponent(b,k)===x){
        ix.push(a,a+n,b+n,a,b+n,b)
        break
      }
    }
  }
  for(let i=0;i<front.length;i+=3){
    const a=front[i],b=front[i+1],c=front[i+2]
    ix.push(c+n,b+n,a+n)
    edge(a,b);edge(b,c);edge(c,a)
  }
  for(const name of ['position','uv','color']){
    const attr=g.getAttribute(name),data=new Float32Array(2*attr.array.length)
    data.set(attr.array);data.set(attr.array,attr.array.length)
    if(name==='position')for(let i=0;i<n;i++)data[(i+n)*3+2]-=.007
    g.setAttribute(name,new T.BufferAttribute(data,attr.itemSize))
  }
  g.deleteAttribute('normal')
  g.setIndex(ix);g.computeVertexNormals()
}

// Each row contains one corresponding wing from every seed. A single
// geometry is shared by the entire row, including the isolated seed.
export function releaseWings(f:Frame,seats:Tissue[],head:T.Group,cells?:T.Data3DTexture):Tissue[][]{
  const v=f.h.v,p=catalog.find(p=>p.form===v.kind)!,coat=seedFinish(p)
  const mat=new T.MeshStandardMaterial({color:'#d7ad6b',roughness:.76})
  if(!coat?.wing){
    const g=new T.SphereGeometry(.5,24,12),one=v.profile?.wings===1
    return [seats.map(({mesh})=>{
      const o=new T.Mesh(g,mat),span=Math.max(mesh.scale.x,mesh.scale.y,mesh.scale.z)
      const length=span*(one?1.83:2.48)
      o.name='Wing'
      o.quaternion.copy(mesh.quaternion)
      o.scale.set(length,span*.75,.042*span)
      o.position.set(one?length*.46:0,0,0).applyQuaternion(o.quaternion).add(mesh.position)
      head.add(o)
      return {mesh:o,layer:1,color:mat.color}
    })]
  }
  const source=new T.Group()
  seedWings(source,p,coat,mat)
  mat.side=T.DoubleSide
  if(cells)dressSurface(mat,f,cells,true,'Seed wing')
  // Germination measures the seed along X from -1 to 0. The Fruitly coat
  // is centred at its seat and its long axis depends on the chamber.
  const x=new T.Vector3(1,0,0),y=new T.Vector3(0,1,0),z=new T.Vector3(0,0,1)
  const poses=seats.map(({mesh})=>{
    const s=mesh.scale,span=Math.max(s.x,s.y,s.z)
    const axis=span===s.x?x:span===s.y?y:z
    const rotation=new T.Quaternion().setFromUnitVectors(x,axis).premultiply(mesh.quaternion)
    return {span,rotation,center:mesh.position}
  })
  return source.children.map(wing=>{
    const g=(wing as T.Mesh).geometry
    closeMembrane(g)
    return poses.map(({span,rotation,center})=>{
      const o=new T.Mesh(g,mat)
      o.name='Wing'
      o.position.copy(wing.position).addScaledVector(x,.5).multiplyScalar(span).applyQuaternion(rotation).add(center)
      o.quaternion.copy(rotation).multiply(wing.quaternion)
      o.scale.copy(wing.scale).multiplyScalar(span)
      head.add(o)
      return {mesh:o,layer:1,color:mat.color}
    })
  })
}
