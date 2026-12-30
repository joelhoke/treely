import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { bakeWood,bladeAt,palette,pigmentAt,woodProfile,type Plant } from './plants.js'
import {leafTile} from './textures.js'
import {leafForm} from '../engine/expansion/forms.js'
import {bakeGrain,grainStrength} from './bark.js'
import { specimenAttribution, type Specimen } from '../engine/index.js'
import type { DrawOptions } from './index.js'

// Static core glTF keeps leaf colors and transforms in tools that ignore
// EXT_mesh_gpu_instancing or create a separate object for every leaf.
function expandInstances(mesh:T.InstancedMesh<T.BufferGeometry,T.MeshStandardMaterial>){
  const g=mesh.geometry,index=g.index,src=g.getAttribute('position'),ns=g.getAttribute('normal'),uv=g.getAttribute('uv')
  const shade=g.getAttribute('color')
  const size=src.count*mesh.count
  const positions=new T.BufferAttribute(new Float32Array(size*3),3)
  const normals=new T.BufferAttribute(new Float32Array(size*3),3)
  const coord=new T.BufferAttribute(new Float32Array(size*2),2)
  const tint=new T.BufferAttribute(new Uint8Array(size*4),4,true)
  const faceCount=index?.count??src.count
  const faces=new Uint32Array(faceCount*mesh.count)
  const transform=new T.Matrix4(),normal=new T.Matrix3(),p=new T.Vector3(),color=new T.Color()
  for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,transform)
    if(mesh.instanceColor)mesh.getColorAt(i,color)
    normal.getNormalMatrix(transform)
    const first=i*src.count
    for(let k=0;k<src.count;k++){
      const at=first+k
      p.fromBufferAttribute(src,k).applyMatrix4(transform)
      positions.setXYZ(at,p.x,p.y,p.z)
      p.fromBufferAttribute(ns,k).applyNormalMatrix(normal)
      normals.setXYZ(at,p.x,p.y,p.z)
      coord.setXY(at,uv.getX(k),uv.getY(k))
      tint.setXYZW(at,Math.min(1,color.r*(shade?.getX(k)??1)),Math.min(1,color.g*(shade?.getY(k)??1)),Math.min(1,color.b*(shade?.getZ(k)??1)),1)
    }
    for(let k=0;k<faceCount;k++)faces[i*faceCount+k]=first+(index?.getX(k)??k)
  }
  const merged=new T.BufferGeometry()
  merged.setAttribute('position',positions);merged.setAttribute('normal',normals)
  merged.setAttribute('uv',coord);merged.setAttribute('color',tint);merged.setIndex(new T.BufferAttribute(faces,1))
  const out=new T.Mesh(merged,mesh.material)
  out.material.vertexColors=true
  out.name=mesh.name
  return out
}
export async function glb(source:Plant,s:Specimen,settings:DrawOptions,instanced=false,crop?:T.Group) {
  const group=new T.Group()
  const colors=palette(leafForm(s.model.species.form),s.model.species.habit?.autumn)
  group.name=s.model.species.scientific
  group.userData={seed:s.model.seed,season:s.season,version:s.model.version,maturity:s.maturity,units:'m',
    ...(s.model.treeVariety?{species:s.model.species.id,treeVariety:s.model.treeVariety}:{}),
    lifecycle:s.origin===s.model.species.rootOrigin?'root':undefined,
    attribution:specimenAttribution(s.model.species)}
  const release:Array<{dispose:()=>void}>=[]
  if(crop){
    group.userData.fruitly=crop.userData
    // Crop meshes are already detached copies in the windless export pose.
    group.add(crop)
    for(const m of [...crop.children]){
      if(!(m instanceof T.InstancedMesh))continue
      release.push(m)
      if(!m.count){crop.remove(m);continue}
      if(instanced){
        m.instanceMatrix=new T.InstancedBufferAttribute(m.instanceMatrix.array.slice(0,16*m.count),16)
        if(m.instanceColor)m.instanceColor=new T.InstancedBufferAttribute(m.instanceColor.array.slice(0,3*m.count),3)
      }else{
        m.material=m.material.clone()
        const expanded=expandInstances(m)
        crop.add(expanded);crop.remove(m)
        release.push(m.material,expanded.geometry)
      }
    }
  }
  // The exported trunk and leaves are baked without wind. Capture the
  // reproductive meshes in that same pose and restore live sway immediately.
  function pose(wind:number){
    const time=settings.time??0,leaves=settings.foliage??true,order=settings.order??-1
    const show=settings.reproductive??leaves
    source.display?.update(s,show,time,wind,order)
    source.organ.update(s,show,time,wind,order,leaves)
  }
  try{
    pose(0)
    for(const live of [source.organ.group,source.sprout.group]){
      if(!live.visible)continue
      const organ=live.clone()
      // The aperture lighting is a viewing aid. Only the connected
      // anatomy and open soil profile belong in the portable model.
      if(live===source.sprout.group&&source.sprout.section)organ.getObjectByName('X-ray overlay')?.removeFromParent()
      group.add(organ)
      // Cone scales and soil particles also travel to readers without instancing.
      const scales:T.InstancedMesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[]
      organ.traverse(obj=>{if(obj instanceof T.InstancedMesh)scales.push(obj)})
      for(const scale of scales){
        scale.material=scale.material.clone()
        const expanded=expandInstances(scale)
        scale.parent!.add(expanded)
        scale.removeFromParent()
        release.push(scale,scale.material,expanded.geometry)
      }
    }
    if(source.display?.group.visible)for(const item of source.display.batches){
      if(!item.count)continue
      // The live buffers stay with the renderer, even during asynchronous export.
      const portable=item.clone()
      portable.material=item.material.clone()
      release.push(portable,portable.material)
      if(instanced){
        portable.instanceColor=new T.InstancedBufferAttribute(item.instanceColor!.array.slice(0,3*item.count),3)
        group.add(portable)
      }else{
        const expanded=expandInstances(portable)
        group.add(expanded);release.push(expanded.geometry)
      }
    }
  }finally{pose(settings.wind??1)}
  for(const [j,piece] of source.pieces.entries()){
    if(!s.active||!piece.visible)continue
    const geo=piece.geometry
    const mat=new T.MeshStandardMaterial({map:piece.material.map,roughness:.84,alphaTest:piece.material.alphaTest,side:T.DoubleSide})
    mat.normalMap=piece.material.normalMap
    mat.normalScale.copy(piece.material.normalScale)
    release.push(mat)
    if(j===0){
      const g=bakeWood(geo,s,settings.order)
      if(mat.map&&grainStrength(s.phase)<1){
        const canvas=document.createElement('canvas')
        canvas.width=mat.map.image.width;canvas.height=mat.map.image.height
        canvas.getContext('2d')!.drawImage(mat.map.image,0,0)
        bakeGrain(canvas,woodProfile(s.model.species),s.phase)
        const map=new T.CanvasTexture(canvas)
        map.wrapS=map.wrapT=T.RepeatWrapping
        map.colorSpace=T.SRGBColorSpace
        mat.map=map;release.push(map)
      }
      mat.vertexColors=g.hasAttribute('color')
      g.deleteAttribute('info');release.push(g)
      const mesh=new T.Mesh(g,mat);mesh.name='Timber'
      if(g.index?.count)group.add(mesh)
      continue
    }
    // Core glTF and EXT_mesh_gpu_instancing both use mesh-level UVs. Group
    // by the same quadrant as the live shader without duplicating textures.
    const variants=mat.map?.userData.leafAtlas?4:1
    const batches=Array.from({length:variants},()=>[] as number[])
    const info=geo.getAttribute('instanceInfo')
    for(let i=0;i<info.count;i++){
      if(settings.order!=null&&settings.order>=0&&info.getY(i)!==settings.order)continue
      const tile=variants===1?0:Math.min(3,Math.floor(info.getW(i)*2/Math.PI))
      batches[tile].push(i)
    }
    for(const [tile,ids] of batches.entries()){
      if(!ids.length)continue
      const g=new T.BufferGeometry()
      for(const k of ['position','normal','uv'])g.setAttribute(k,geo.getAttribute(k).clone())
      if(variants>1)leafTile(g,tile)
      g.setIndex(geo.getIndex()!.clone());g.normalizeNormals()
      const mesh=new T.InstancedMesh(g,mat,ids.length)
      mesh.name=j===1?'Foliage':'Juvenile foliage'
      release.push(mesh,g)
      const basis=new T.Matrix4(),tint=new T.Color()
      let count=0
      for(const i of ids){
        if(!bladeAt(geo,s,i,basis))continue
        mesh.setMatrixAt(count,basis)
        const occlusion=.59+.69*T.MathUtils.clamp(basis.elements[13]/s.height,0,1)
        mesh.setColorAt(count,pigmentAt(geo,s,i,tint,colors).multiplyScalar(occlusion))
        count++
      }
      mesh.count=count
      if(mesh.instanceColor)mesh.instanceColor=new T.InstancedBufferAttribute(mesh.instanceColor.array.slice(0,3*count),3)
      if(count){
        if(instanced)group.add(mesh)
        else {
          const expanded=expandInstances(mesh)
          group.add(expanded);release.push(expanded.geometry)
        }
      }
    }
  }
  try {
    if(!group.children.length)throw Error('No visible axes at this growth stage')
    const data=await new GLTFExporter().parseAsync(group,{binary:true,onlyVisible:true})
    return binaryModel(data)
  } finally {release.forEach(r=>r.dispose())}
}

// A failed FileReader can resolve the exporter with null. Blob would
// silently encode that as four characters and offer a corrupt download.
export function binaryModel(data:unknown){
  if(!(data instanceof ArrayBuffer)||data.byteLength<20)throw Error('Incomplete GLB output')
  const header=new DataView(data)
  if(header.getUint32(0,true)!==0x46546c67||header.getUint32(4,true)!==2||header.getUint32(8,true)!==data.byteLength)
    throw Error('Invalid GLB header or length')
  return new Blob([data],{type:'model/gltf-binary'})
}
