import {Color,Frustum,Group,InstancedMesh,Matrix4,Mesh,MeshStandardMaterial,Sphere,SphereGeometry,Vector3,
  type PerspectiveCamera} from 'three'
import type {Frame} from '../src/engine/fruitly/index.js'
import type {Model} from '../src/engine/tree.js'
import type {FruitLayer} from '../src/render/bloom.js'
import {fruitBody} from '../src/render/fruitly/geometry.js'
import {flowerRadius,specimen} from '../src/render/fruitly/specimen.js'
import type {Surfaces} from '../src/render/fruitly/surfaces.js'
import {closeup} from './closeup.js'

// Project physical diameters into the actual drawing buffer. The camera's
// projection includes Treely's off-centre framing and near clipping plane.
function projection(){
  const frustum=new Frustum(),matrix=new Matrix4(),bounds=new Sphere()
  let focal=0
  function set(camera:PerspectiveCamera,height:number){
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    focal=height*camera.projectionMatrix.elements[5]*.5
  }
  function pixels(center:Vector3,diameter:number){
    if(!frustum.intersectsSphere(bounds.set(center,diameter*.65)))return 0
    const e=matrix.elements
    const depth=e[3]*center.x+e[7]*center.y+e[11]*center.z+e[15]
    return focal*diameter/Math.max(depth,diameter*.5)
  }
  return {set,pixels}
}

// A single exterior is shared by the tree's blossoms or fruit at each resolution. No
// canopy instance needs the internal tissues or the inspector's cut plane.
function exterior(f:Frame,maps:Surfaces,level:number,capacity:number){
  const group=new Group()
  const bloom=f.day<f.h.set,farBloom=bloom&&!level
  const head=bloom&&(f.h.v.kind==='banksia'||f.h.v.kind==='sycamore')
  // Distant flower heads read as one colored mass. A petal-only draw
  // would leave the stalk bare, and individual styles are subpixel here.
  const simple=head&&level<2
  // A single round envelope loses both the identity and the angle of
  // the two samaras. Keep their low-resolution blades even at a distance.
  const cup=f.released&&f.h.v.profile?.remnant==='cup'
  const model=!simple&&(level||bloom||cup||f.h.v.kind==='acerRubrum')?specimen(f,maps,null,'shoot',farBloom?.25:.52,level===2):undefined
  const shell=model?undefined:simple?new Mesh(maps.shape('flower head'+level,()=>new SphereGeometry(.5,level?14:8,8)),
    new MeshStandardMaterial({color:f.h.v.flower,roughness:.85})):new Mesh(maps.shape('canopy',()=>fruitBody(f,14)),
    new MeshStandardMaterial({map:maps.body.color,roughness:.57}))
  const center=new Matrix4()
  if(head){
    // The tree supplies the stem, so put the base of the entire head
    // at the attachment, including on the detailed neighboring shoot.
    const scale=1/f.height
    if(model){
      model.head.updateWorldMatrix(true,true)
      center.makeScale(scale,-scale,-scale).setPosition(0,.48,0).multiply(model.head.matrixWorld.clone().invert())
    }else center.makeScale(f.width*scale,1,f.width*scale).setPosition(0,.48,0)
  }else if(model){
    model.head.updateWorldMatrix(true,true)
    if(bloom){
      // Flowers attach at the socket and face along local +Y. A Fruitly
      // shoot faces -Y, so turn it over without reflecting its petals.
      const scale=.5/flowerRadius(f.h.v)
      center.makeScale(scale,-scale,-scale).multiply(model.root.matrixWorld.clone().invert())
    }else{
      // The live fruit pose already includes its centre and dimensions.
      center.makeScale(1/f.width,1/f.height,1/f.width).multiply(model.head.matrixWorld.clone().invert())
    }
  }
  const parts:{mesh:InstancedMesh,offsets:Matrix4[],colors:Color[]}[]=[]
  const exteriorRoot=model?.head??shell!
  exteriorRoot.traverseVisible(part=>{
    if(!(part instanceof Mesh))return
    if(farBloom&&!head&&part.name!=='Skin'&&part.name!=='Pollen disk'&&part.name!=='Calyx point'&&part.name!=='Calyx tube'&&part.name!=='Trumpet'&&!part.name.startsWith('Petal '))return
    // Flatten repeated structures, including cone scales, into the same
    // instanced draw across all visible specimens of this resolution.
    const count=part instanceof InstancedMesh?part.count:1
    const mesh=new InstancedMesh(part.geometry,part.material,capacity*count)
    mesh.name=part.name||'Fruitly skin'
    mesh.frustumCulled=false
    mesh.castShadow=mesh.receiveShadow=true
    const offsets:Matrix4[]=[],colors:Color[]=[]
    const base=center.clone().multiply(part.matrixWorld)
    for(let i=0;i<count;i++){
      const offset=new Matrix4(),color=new Color()
      if(part instanceof InstancedMesh){
        part.getMatrixAt(i,offset)
        if(part.instanceColor)part.getColorAt(i,color)
      }
      offsets.push(offset.premultiply(base));colors.push(color)
    }
    parts.push({mesh,offsets,colors})
    group.add(mesh)
  })
  const placed=new Matrix4(),tint=new Color()
  function draw(ids:number[],poses:Matrix4[],brightness:number[]){
    group.visible=ids.length>0
    if(!group.visible)return
    for(const {mesh,offsets,colors} of parts){
      let n=0
      for(const i of ids)for(let j=0;j<offsets.length;j++){
        mesh.setMatrixAt(n,placed.multiplyMatrices(poses[i],offsets[j]))
        mesh.setColorAt(n++,tint.copy(colors[j]).multiplyScalar(brightness[i]))
      }
      mesh.count=n;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor!.needsUpdate=true
    }
  }
  function dispose(){
    group.removeFromParent()
    for(const part of parts)part.mesh.dispose()
    model?.dispose()
    shell?.material.dispose()
  }
  return {group,draw,dispose}
}

type Preview=Awaited<ReturnType<typeof closeup>>
const maxFine=4,maxNear=12
export function canopy(preview:Preview){
  const group=new Group(),view=projection()
  const poses:Matrix4[]=[],brightness:number[]=[],sizes:number[]=[],previous:number[]=[]
  const point=new Vector3(),rotation=new Matrix4()
  const models:ReturnType<typeof exterior>[]=[],retired:typeof models=[]
  const levels:number[][]=[[],[],[]],ranked:number[]=[]
  let frame:Frame|undefined
  const update:FruitLayer['update']=(batch,sites,camera,height,compact,budget)=>{
    const current=preview.frame,maps=preview.textures
    if(!current||!maps)return
    if(frame!==current){
      if(frame&&(frame.day<frame.h.set)!==(current.day<current.h.set))previous.length=0
      for(const model of models)if(model){model.group.removeFromParent();retired.push(model)}
      models.length=0
      frame=current
    }
    view.set(camera,height)
    // The parent tree moves in world space during a seed's descent.
    group.updateWorldMatrix(true,false)
    ranked.length=0
    for(const ids of levels)ids.length=0
    for(let i=0;i<batch.count;i++){
      const pose=poses[i]??=new Matrix4(),id=sites[i]
      batch.getMatrixAt(i,pose)
      const diameter=pose.getMaxScaleOnAxis()
      const size=view.pixels(point.setFromMatrixPosition(pose).applyMatrix4(group.matrixWorld),diameter)
      // Use a fixed orientation and pigmentation for each permanent site.
      // The visible instance index can change when other fruit appear.
      const phase=id*2.399963
      pose.multiply(rotation.makeRotationY(phase))
      brightness[i]=.96+.105*Math.sin(phase)
      sizes[i]=size
      if(size>=(previous[id]?23:30))ranked.push(i)
      else{levels[0].push(i);previous[id]=0}
    }
    // Reserve the fine meshes for the largest projected specimens. Overlap
    // thresholds keep a swaying branch from flickering between levels.
    ranked.sort((a,b)=>sizes[b]*(previous[sites[b]]===2?1.2:1)-sizes[a]*(previous[sites[a]]===2?1.2:1))
    const limit=compact?.5:1
    const fine=1+Math.round((maxFine*limit-1)*budget),near=Math.ceil(maxNear*limit*(.5+.5*budget))
    for(const i of ranked){
      const id=sites[i]
      const level=levels[2].length<fine&&sizes[i]>=(previous[id]===2?98:132)?2:levels[1].length<near?1:0
      levels[level].push(i);previous[id]=level
    }
    for(const [level,ids] of levels.entries()){
      if(ids.length&&!models[level]){
        const capacity=level===2?maxFine:level===1?maxNear:batch.instanceMatrix.count
        const model=models[level]=exterior(current,maps,level,capacity)
        group.add(model.group)
      }
      models[level]?.draw(ids,poses,brightness)
    }
  }
  function afterDraw(){for(const model of retired)model.dispose();retired.length=0}
  function dispose(){
    group.removeFromParent();afterDraw()
    for(const model of models)model?.dispose()
    models.length=0
  }
  return {group,update,afterDraw,dispose,get skin(){return preview.textures?.body.color},
    get flowering(){const f=preview.frame;return !!f&&f.day<f.h.set}}
}

export async function treeFruit(model:Model,study?:URLSearchParams){
  const preview=await closeup(model,study),layer=canopy(preview)
  const view=projection(),center=new Vector3()
  let previous:ReturnType<Preview['update']>,fine=false
  function detail(camera:PerspectiveCamera,height:number,focus:boolean){
    view.set(camera,height)
    const pixels=previous?view.pixels(previous.head.getWorldPosition(center),previous.span):0
    fine=focus||pixels>=(fine?72:100)
    return fine
  }
  return {preview,layer,
    update(position:number,cut:Parameters<Preview['update']>[1],elapsed:number,camera:PerspectiveCamera,height:number,focus:boolean){
      previous=preview.update(position,cut,elapsed,detail(camera,height,focus))
      return previous
    },
    afterDraw(){layer.afterDraw();preview.afterDraw()},
    dispose(){layer.dispose();preview.dispose()}}
}
