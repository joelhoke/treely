// Exercise the real Treely and Studio paths without a browser.
// Run with node --import tsx Fruitly/scripts/texture-parity.mjs [study keys…]
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {InstancedMesh,Matrix4,PerspectiveCamera} from 'three'
import {varieties} from '../../src/engine/fruitly/index.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'
import {surfaces} from '../../src/render/fruitly/surfaces.ts'
import {treeFruit} from '../canopy.ts'
import {ripeTree} from './review-tree.mjs'

const keys=process.argv.slice(2)
const studies=keys.length?keys.map(key=>{
  const entry=varieties.find(v=>v.key===key)
  assert.ok(entry,'Unknown study '+key)
  return entry
}):varieties
globalThis.document={createElement:()=>createCanvas(1,1)}
const camera=new PerspectiveCamera(32,1,.01,80)
const batch=new InstancedMesh(undefined,undefined,3)
for(const [i,z] of [-12,-2,-.42].entries())batch.setMatrixAt(i,new Matrix4().makeScale(.08,.078,.08).setPosition(0,0,z))
const cut={tilt:0,rotation:0,depth:0}

function pixels(texture){
  const image=texture.image
  assert.equal(image.width,768)
  assert.equal(image.height,384)
  const rgba=image.getContext('2d').getImageData(0,0,image.width,image.height).data
  return Buffer.from(rgba.buffer,rgba.byteOffset,rgba.byteLength)
}

function sections(study,maps){
  const faces=[]
  study.head.traverseVisible(mesh=>{
    if(!mesh.name.endsWith(' · section'))return
    assert.ok(mesh.material.lights,mesh.name)
    assert.ok(mesh.material.uniforms.cells.value===maps.cells,mesh.name)
    faces.push(mesh.name)
  })
  assert.ok(faces.length,'No section faces')
  return faces.sort()
}

async function check(v){
  const model=await ripeTree(v)
  const fruit=await treeFruit(model)
  const {preview,layer}=fruit
  let studio,maps
  const retired=new Map()
  function watch(resource){
    if(retired.has(resource))return
    retired.set(resource,0)
    resource.addEventListener('dispose',()=>retired.set(resource,retired.get(resource)+1))
  }
  try{
    assert.ok(fruit.update(6,undefined,0,camera,800,false),'Missing fruit')
    const {frame,textures}=preview
    assert.equal(frame.h.v.key,v.key)
    assert.ok(textures.body.color===textures.body.pigment,'Distant view already loaded fine pigment')
    const selected=fruit.update(6,cut,0,camera,800,true)
    assert.ok(selected?.moveCut,'Missing section controls')
    assert.ok(textures.body.color!==textures.body.pigment)
    assert.ok(textures.cells.isData3DTexture&&textures.cells.generateMipmaps)
    layer.update(batch,Uint16Array.of(1,2,3),camera,800,false,1)
    fruit.afterDraw()
    assert.ok(layer.skin===textures.body.color)
    const neighboring=[]
    layer.group.traverseVisible(mesh=>{
      if(!mesh.isInstancedMesh)return
      assert.ok(!mesh.material.clippingPlanes?.length,'Neighbor inherited the cut')
      assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
      neighboring.push(mesh)
      watch(mesh)
      watch(mesh.material)
    })
    assert.ok(neighboring.some(mesh=>mesh.material.map===layer.skin),'Missing distant skin')
    assert.ok(neighboring.some(mesh=>mesh.material.customProgramCacheKey().startsWith('fruitly-relief-')),'Missing macro relief shader')
    maps=surfaces(frame.h)
    studio=specimen(frame,maps,cut,true)
    assert.ok(pixels(maps.body.pigment).equals(pixels(textures.body.pigment)),'Pigments differ')
    const faces=sections(studio,maps).filter(name=>!['Pedicel · section','Stalk scar · section','Leaf · section'].includes(name))
    assert.deepEqual(sections(selected,textures),faces)
    for(const m of [maps,textures])for(const resource of [m.body.color,m.body.bump,m.body.pigment,m.cells])watch(resource)
  }finally{
    studio?.dispose()
    maps?.dispose()
    fruit.dispose()
  }
  for(const [resource,count] of retired)assert.equal(count,1,'Disposal count for '+resource.type+' '+resource.name)
}

const failures=[]
for(const [i,v] of studies.entries()){
  try{await check(v)}
  catch(error){failures.push(v.key);console.error(v.key,error.message)}
  if((i+1)%50===0)console.log('Checked',i+1,'of',studies.length)
}
batch.dispose();batch.geometry.dispose();batch.material.dispose()
assert.deepEqual(failures,[])
console.log(studies.length,'studies passed canopy, pigment, section and disposal checks')
