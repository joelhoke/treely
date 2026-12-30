import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {climate,dayForStage,develop,individual,locations,prepareWeather,sample,varieties} from '../../src/engine/fruitly/index.ts'
import {withRelease} from '../../src/engine/fruitly/release.ts'
import {fitSpur} from '../fitSpur.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'
import {contour} from '../../src/render/fruitly/morphology.ts'

const maps={body:{bump:new T.Texture(),color:new T.Texture(),pigment:new T.Texture(),update(){}},cells:new T.Data3DTexture(),petal:new T.Texture(),leaf:new T.Texture()}
async function history(key,year){
  const v=varieties.find(v=>v.key===key)
  await prepareWeather(v)
  return develop(v,climate(v,{year,place:locations(v.kind)[0],weatherSeed:null}),individual(42))
}
const frame=(h,t)=>sample(h,dayForStage(h,t))

test('English walnut hull tears have inner faces and part around the same ridged shell that falls',async()=>{
  const h=await history('juglansRegia',2024)
  const closed=specimen(frame(h,6),maps,null,true),parted=specimen(frame(h,6.28),maps,null,true)
  const released=specimen(withRelease(sample(h,h.release),1),maps,null,true)
  const mesh=o=>o.head.getObjectByName('Nut shell')
  assert.equal(parted.head.getObjectsByProperty('name','Hull fibers').length,2)
  const valves=o=>o.tissues.filter(t=>t.mesh.name==='Valve').map(t=>t.mesh)
  assert.equal(valves(parted).length,2)
  for(const [i,p] of valves(parted).entries()){
    assert.ok(p.geometry.hasAttribute('color'))
    assert.notDeepEqual(p.geometry.attributes.position.array,valves(closed)[i].geometry.attributes.position.array)
  }
  assert.ok(mesh(parted).geometry.hasAttribute('color'))
  assert.deepEqual(mesh(parted).geometry.attributes.position.array,mesh(released).geometry.attributes.position.array)
  assert.ok(released.freed.active.has(mesh(released)))
  for(const o of [closed,parted,released])o.dispose()
})

test('Chinese chestnut has thick green branching spines at fruit fill and a drying burr at release',async()=>{
  const h=await history('castaneaMollissima',2022)
  const green=specimen(frame(h,4.8),maps,null,true),ripe=specimen(frame(h,6.9),maps,null,true)
  const bundles=green.head.getObjectsByProperty('name','Burr needles')
  assert.equal(bundles.length,4)
  for(const bundle of bundles){
    const {position,color}=bundle.geometry.attributes
    const v=i=>new T.Vector3().fromBufferAttribute(position,i)
    assert.ok(v(1).distanceTo(v(0))>.013)
    assert.ok(color.getY(0)>color.getX(0))
    assert.ok(bundle.material.color.g>ripe.head.getObjectByName('Burr needles').material.color.g)
  }
  green.dispose();ripe.dispose()
})

test('American persimmon has a tapered distal end with a persistent style and dry, curled calyx',async()=>{
  const h=await history('diospyrosVirginiana',2023)
  const f=frame(h,6),o=specimen(f,maps,null,true)
  const body=o.head.getObjectByName('Skin')
  body.geometry.computeBoundingBox()
  const span=body.geometry.boundingBox.getSize(new T.Vector3()).multiply(body.scale)
  assert.ok(span.y>1.09*span.x)
  const style=o.head.getObjectByName('Persistent style')
  assert.ok(style&&style.position.distanceTo(new T.Vector3(...contour(f,0,-1)).multiply(body.scale))<.001)
  for(const mesh of o.head.getObjectsByProperty('name','Calyx lobe'))assert.ok(mesh.geometry.hasAttribute('color'))
  o.dispose()
})

test('Apricot opens with white petals, a red cup and long filaments, then seats its grooved fruit on a short spur',async()=>{
  const h=await history('prunusArmeniaca',2024)
  const bloom=specimen(frame(h,1),maps,null,true),f=frame(h,6),fruit=specimen(f,maps,null,true)
  const cup=bloom.head.getObjectByName('Floral cup')
  assert.ok(cup&&cup.material.color.r>cup.material.color.g)
  assert.equal(bloom.head.children.filter(o=>o.name.startsWith('Petal ')).length,5)
  assert.ok(bloom.head.getObjectsByProperty('name','Anther').length>=25)
  assert.ok(!fruit.head.getObjectByName('Floral cup'))
  assert.ok(fruit.stem<.005)
  const r=a=>Math.hypot(...contour(f,a,0))
  const radius=Array.from({length:120},(_,i)=>r(i*Math.PI/60))
  assert.ok(Math.min(...radius)<.89*Math.max(...radius))
  bloom.dispose();fruit.dispose()
})

test('Portrait framing includes the supporting shoot, with the same bounds after sectioning',async()=>{
  const d=new T.Vector3(.14,.105,1).normalize(),halfWidth=Math.tan(14*Math.PI/180)*.72
  for(const [key,year,stage] of [['prunusArmeniaca',2024,6],['castaneaMollissima',2022,4.8],['juglansRegia',2024,6.28],['eriobotryaJaponica',2024,6]]){
    const h=await history(key,year),f=frame(h,stage)
    const model=specimen(f,maps,null,true),cut=specimen(f,maps,{rotation:0,tilt:0,depth:0},true)
    model.root.rotation.z=cut.root.rotation.z=-.12
    const target=model.center()
    const base=fitSpur(model.root,target,d,halfWidth)
    const camera=new T.PerspectiveCamera(28,.72,.0001,10)
    camera.position.copy(target).addScaledVector(d,base)
    camera.lookAt(target)
    camera.updateMatrixWorld()
    let edge=0
    for(const blade of model.root.getObjectsByProperty('name','Leaf')){
      const points=blade.geometry.getAttribute('position')
      for(let i=0;i<points.count;i++){
        const p=new T.Vector3().fromBufferAttribute(points,i).applyMatrix4(blade.matrixWorld)
        edge=Math.max(edge,Math.abs(p.project(camera).x))
      }
    }
    assert.ok(edge>.8&&edge<.94,key+' leaf edge '+edge)
    assert.ok(Math.abs(base-fitSpur(cut.root,target,d,halfWidth))<.00001,key)
    model.dispose();cut.dispose()
  }
})
