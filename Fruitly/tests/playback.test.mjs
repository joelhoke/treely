import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {climate,develop,individual,sample,varieties} from '../../src/engine/fruitly/index.ts'
import {lifecyclePose,orbitTo} from '../view.ts'

test('The camera travels the short way around the back of a specimen',()=>{
  const from={direction:new Vector3(.1,0,-1).normalize(),zoom:.25}
  const to={direction:new Vector3(-.1,0,-1).normalize(),zoom:1}
  const mid=orbitTo(from,to,.5)
  assert.ok(mid.direction.z<-.999)
  assert.ok(from.zoom<mid.zoom&&mid.zoom<to.zoom)
  assert.ok(orbitTo(from,to,0).direction.distanceTo(from.direction)<1e-12)
  assert.deepEqual(orbitTo(from,to,1),to)
  const opposite={direction:from.direction.clone().negate(),zoom:4}
  for(let i=0;i<=20;i++){
    const pose=orbitTo(from,opposite,i/20)
    assert.ok(Math.abs(pose.direction.length()-1)<1e-12)
    assert.ok(pose.zoom>=from.zoom&&pose.zoom<=opposite.zoom)
  }
})

test('Automatic framing makes room for both seasons and keeps the section facing the viewer',()=>{
  const v=varieties.find(v=>v.key==='gala')
  const h=develop(v,climate(v,{place:'yakima',year:2020,weatherSeed:null}),individual(42))
  const bloom=sample(h,h.bloom),ripe=sample(h,h.end)
  for(const mode of ['specimen','branch']){
    const flower=lifecyclePose(mode,[bloom]),fruit=lifecyclePose(mode,[ripe])
    assert.ok(flower.zoom<fruit.zoom)
    assert.deepEqual(lifecyclePose(mode,[bloom,ripe]),fruit)
    assert.deepEqual(lifecyclePose(mode,[ripe,bloom]),fruit)
    const face=new Vector3(0,1,0)
    assert.deepEqual(lifecyclePose(mode,[bloom],face).direction,face)
  }
  assert.deepEqual(lifecyclePose('tree',[bloom]),lifecyclePose('tree',[ripe]))
})
