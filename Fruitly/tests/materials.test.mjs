import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {climate,dayForStage,develop,individual,locations,prepareWeather,sample,varieties} from '../../src/engine/fruitly/index.ts'
import {fruitBody} from '../../src/render/fruitly/geometry.ts'
import {skin,surfaces} from '../../src/render/fruitly/surfaces.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'
import {direction} from '../../src/render/fruitly/cut.ts'
import {latestHarvest} from '../season.ts'

function ripe(key,seed=42){
  const v=varieties.find(v=>v.key===key)
  const c=climate(v,{year:2020,place:locations(v.kind)[0],weatherSeed:null})
  const h=develop(v,c,individual(seed))
  return sample(h,h.end)
}
function canvas(t){
  const before=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(1,1)},configurable:true})
  t.after(()=>{if(before)Object.defineProperty(globalThis,'document',before);else Reflect.deleteProperty(globalThis,'document')})
}
const plane={tilt:19,rotation:34,depth:.08}

test('Gala keeps its individual form but regrows a repeatable skin each season',t=>{
  canvas(t)
  const v=varieties.find(x=>x.key==='gala')
  const history=(year,weatherSeed=null,place='yakima')=>develop(v,climate(v,{place,year,weatherSeed}),individual(42))
  const a=history(2024),b=history(2019),again=history(2024)
  const seasons=[a,b,history(2024,0),history(2024,1),history(2024,0,'wenatchee')]
  for(const h of seasons){
    assert.equal(h.seed,a.seed)
    assert.equal(h.aspect,a.aspect)
    assert.equal(h.phase,a.phase)
  }
  for(const k of ['skinSeed','skinPhase'])assert.equal(new Set(seasons.map(h=>h[k])).size,seasons.length)
  const pixels=h=>{
    const body=skin(h)
    body.update(sample(h,h.ripe),true)
    const image=body.pigment.image
    const data=image.getContext('2d').getImageData(0,0,image.width,image.height).data
    body.dispose()
    return data
  }
  const first=pixels(a),other=pixels(b)
  let different=0
  for(let i=1;i<first.length;i+=4)if(Math.abs(first[i]-other[i])>20)different++
  assert.ok(different>first.length/40)
  assert.deepEqual(first,pixels(again))
})

test('Single-colour profiles develop broad, repeatable changes in ripe pigment',async t=>{
  canvas(t)
  for(const key of ['pear','cassia','pine']){
    const v=varieties.find(v=>v.key===key)
    assert.equal(v.skin,v.ground)
    await prepareWeather(v)
    const plant=individual(42),season=latestHarvest(v,locations(v.kind)[0],plant)
    const h=develop(v,climate(v,season),plant)
    const body=skin(h),mature=sample(h,h.ripe)
    body.update(mature,true)
    // Average down to cheek scale so isolated pores cannot pass the check.
    function cheeks(){
      const c=createCanvas(24,12).getContext('2d')
      c.imageSmoothingQuality='high'
      c.drawImage(body.pigment.image,0,0,24,12)
      const pixels=c.getImageData(0,5,24,1).data
      return Array.from({length:24},(_,i)=>pixels[i*4+1])
    }
    const ripeTones=cheeks()
    assert.ok(Math.max(...ripeTones)-Math.min(...ripeTones)>12,key)
    body.update(sample(h,h.set),true)
    body.update(mature,true)
    assert.deepEqual(cheeks(),ripeTones)
    body.dispose()
  }
})

test('Close-up relief moves real vertices, repeats exactly and closes around the seam',()=>{
  for(const key of ['gala','russet','regina','valencia']){
    const f=ripe(key),cols=256
    const [plain,a,b]=[false,true,true].map(detail=>fruitBody(f,cols,detail))
    const p=a.attributes.position,q=plain.attributes.position
    assert.deepEqual(p.array,b.attributes.position.array)
    assert.ok(p.array.every(Number.isFinite)&&a.attributes.normal.array.every(Number.isFinite))
    const vertex=new T.Vector3(),other=new T.Vector3()
    let largest=0
    for(let j=0;j<p.count;j++){
      vertex.fromBufferAttribute(p,j)
      const d=vertex.distanceTo(other.fromBufferAttribute(q,j))
      largest=Math.max(largest,d)
      if(j%(cols+1)===0)assert.ok(vertex.distanceTo(other.fromBufferAttribute(p,j+cols))<1e-6)
    }
    assert.ok(largest>.001&&largest<.012)
    for(const g of [plain,a,b])g.dispose()
  }
})

test('Studio keeps its skin and volume through growth and releases them with the individual',t=>{
  canvas(t)
  const f=ripe('gala'),maps=surfaces(f.h)
  let reads=0
  const tracked=new Proxy(maps,{get(target,key){if(key==='cells')reads++;return target[key]}})
  for(const [studio,quality] of [[false,1],[false,.52]]){
    const lite=specimen(f,tracked,plane,studio,quality)
    assert.equal(lite.tissues[0].mesh.material.map,maps.body.color)
    assert.equal(lite.head.getObjectByName('Flesh · section').material.lights,false)
    lite.dispose()
  }
  assert.equal(reads,0)
  const a=specimen(f,tracked,plane,true)
  const body=a.tissues[0].mesh
  const tex=maps.cells
  assert.ok(tex.isData3DTexture&&tex.generateMipmaps)
  assert.equal(tex.wrapR,T.RepeatWrapping)
  const pigment=body.material.map,core=a.head.getObjectByName('Core').geometry
  assert.equal(pigment,maps.body.pigment)
  assert.notEqual(pigment,maps.body.color)
  const resources=[tex,pigment,maps.body.color,body.geometry,core]
  let freed=0
  for(const x of resources)x.addEventListener('dispose',()=>freed++)
  a.dispose()
  for(const stage of [5.9,4,3,2,0,4.76,6]){
    const frame=sample(f.h,dayForStage(f.h,stage))
    const b=specimen(frame,tracked,plane,true)
    const skin=b.tissues[0].mesh
    assert.equal(skin.geometry,body.geometry)
    assert.equal(skin.scale.x,frame.width)
    assert.equal(skin.material.map,pigment)
    assert.equal(skin.material.bumpMap,null)
    assert.equal(b.head.getObjectByName('Core').geometry,core)
    const face=b.head.getObjectByName('Flesh · section')
    assert.equal(face.material.uniforms.cells.value,tex)
    assert.equal(face.material.uniforms.swell.value,frame.swell)
    b.dispose()
  }
  assert.equal(freed,0)
  maps.dispose()
  assert.equal(freed,resources.length)
})

test('A moving face uses the same volume, phase and normal as its cut in specimen space',t=>{
  canvas(t)
  for(const key of ['regina','valencia']){
    const f=ripe(key),maps=surfaces(f.h)
    const o=specimen(f,maps,plane,true)
    const name=key==='regina'?'Endocarp':'Juice sacs'
    for(const cut of [plane,{tilt:-64,rotation:88,depth:0},plane]){
      o.moveCut(cut)
      const faces=o.head.children.filter(x=>x.name.endsWith(' · section'))
      assert.ok(faces.some(x=>x.name===name+' · section'))
      if(key==='valencia'){
        const space=faces.find(x=>x.name==='Segment · section').material.uniforms.toTissue.value
        const sacs=faces.filter(x=>x.name==='Juice sacs · section')
        for(const sac of sacs)assert.ok(sac.material.uniforms.toTissue.value.equals(space))
      }
      for(const {material} of faces){
        const u=material.uniforms
        assert.ok(material.lights)
        assert.equal(u.cells.value,maps.cells)
        assert.equal(u.phase.value,f.h.phase)
        assert.ok(u.planeNormal.value.distanceTo(direction(cut).negate())<1e-6)
      }
    }
    o.dispose();maps.dispose()
  }
})
