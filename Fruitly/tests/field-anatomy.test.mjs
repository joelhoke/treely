import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {availableYears,climate,dayForStage,develop,example,locations,prepareWeather,sample,varieties} from '../../src/engine/fruitly/index.ts'
import {withRelease} from '../../src/engine/fruitly/release.ts'
import {defaultSeason} from '../season.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'

const maps={body:{bump:new T.Texture(),color:new T.Texture(),pigment:new T.Texture(),update(){}},cells:new T.Data3DTexture(),petal:new T.Texture(),leaf:new T.Texture()}
async function mature(key){
  const v=varieties.find(v=>v.key===key)
  await prepareWeather(v)
  const place=locations(v.kind)[0],c=climate(v,defaultSeason(availableYears(v,place),place))
  return develop(v,c,example(v,c))
}
test('a loquat panicle belongs to the branch and leaves the tracked specimen free to fall',async()=>{
  const h=await mature('eriobotryaJaponica')
  const full=specimen(sample(h,h.ripe),maps,null,true)
  assert.ok(full.root.getObjectByName('Panicle'))
  assert.equal(full.root.getObjectsByProperty('name','Neighboring loquat').length,2)
  const section=specimen(sample(h,h.ripe),maps,{tilt:0,rotation:0,depth:0},true)
  assert.equal(section.root.getObjectByName('Neighboring loquat'),undefined)
  const free=specimen(withRelease(sample(h,h.release),1),maps,null,true)
  assert.ok(!free.root.getObjectByName('Panicle')?.visible)
  full.dispose();section.dispose();free.dispose()
})
test('an early apricot blossom and a mature persimmon sit directly on woody spurs',async()=>{
  for(const [key,flower] of [['prunusArmeniaca',true],['diospyrosVirginiana',false]]){
    const h=await mature(key),view=specimen(sample(h,flower?h.bloom:h.ripe),maps,null,true)
    assert.ok(view.root.getObjectByName('Fruiting spur'))
    assert.equal(view.root.getObjectByName('Leaf'),undefined)
    view.dispose()
  }
})
test('green bur oak cups have pale scales with multiple hooked rim shapes',async()=>{
  const h=await mature('quercusMacrocarpa')
  const o=specimen(sample(h,dayForStage(h,4.8)),maps,null,true)
  const fringe=o.tissues.filter(t=>t.mesh.name==='Rim scale')
  assert.ok(new Set(fringe.map(t=>t.mesh.geometry)).size>=3)
  assert.ok(fringe.some(t=>t.color.g>t.color.r*.92))
  o.dispose()
})
test('the mangrove corolla has bristled tips inside its calyx',async()=>{
  const h=await mature('bruguieraGymnorhiza')
  const bloom=specimen(sample(h,h.bloom),maps,null,true)
  assert.equal(bloom.head.getObjectsByProperty('name','Corolla bristles').length,12)
  bloom.dispose()
})
test('a red maple wing carries veins and edge pigment on its own curved membrane',async()=>{
  const h=await mature('acerRubrum')
  const o=specimen(sample(h,h.ripe),maps,null,true)
  const wing=o.head.getObjectByName('Wing')
  assert.ok(wing.geometry.hasAttribute('color'))
  const {color,position}=wing.geometry.attributes
  assert.equal(color.count,position.count)
  assert.ok(Math.max(...color.array)-Math.min(...color.array)>.38)
  o.dispose()
})
