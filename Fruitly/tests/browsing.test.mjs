import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {availableYears,climate,dayForStage,develop,individual,locations,sample,legacyVarieties as varieties} from '../../src/engine/fruitly/index.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'
import {latestHarvest,timeline} from '../season.ts'
const maps={body:{bump:new T.Texture(),color:new T.Texture(),update(){}},petal:new T.Texture(),leaf:new T.Texture()}
const p=individual(42)
test('Browsing the ten varieties chooses the most recent ripe year for the individual',()=>{
  for(const v of varieties){
    const place=locations(v.kind)[0],s=latestHarvest(v,place,p)
    assert.ok(s,v.name)
    assert.equal(s.weatherSeed,null)
    const h=develop(v,climate(v,s),p)
    assert.equal(h.reason,null)
    assert.equal(timeline(h,false).end,6)
    if(v.key==='rainier')assert.equal(s.year,2023)
    for(const year of availableYears(v,place).filter(y=>y>s.year)){
      assert.ok(develop(v,climate(v,{...s,year}),p).reason)
    }
  }
})
for(const [key,year,reason] of [['rainier',2020,'Cold injury'],['rainier',2024,'Insufficient pollen'],['gala',2013,'Early fruit drop']]){
  test(key+' '+year+' · '+reason+' has a reversible final interval and a visible studio specimen',()=>{
    const v=varieties.find(x=>x.key===key)
    const h=develop(v,climate(v,{place:'yakima',year,weatherSeed:null}),p)
    assert.equal(h.reason,reason)
    const t=timeline(h,false)
    assert.equal(t.steps,h.maxStage+1)
    assert.equal(timeline(h,true).end,6)
    assert.equal(t.positionAt(t.steps),t.end)
    assert.ok(Math.abs(dayForStage(h,t.end)-h.end)<1e-8)
    let previous=0
    for(let i=0;i<=t.steps*10;i++){
      const position=t.positionAt(i/10)
      assert.ok(Math.abs(t.stepAt(position)-i/10)<1e-8)
      const f=sample(h,dayForStage(h,position))
      assert.ok(f.wilt>=previous)
      previous=f.wilt
    }
    const final=sample(h,h.end)
    assert.equal(final.stage,reason)
    assert.equal(final.wilt,1)
    assert.equal(final.mass,0)
    assert.equal(sample(h,h.bud).wilt,0)
    const studio=specimen(final,maps,null,true),branch=specimen(final,maps,null,false)
    assert.ok(studio.head.visible&&!branch.head.visible)
    assert.ok(studio.root.getObjectByName('Pedicel').visible)
    assert.ok(!studio.root.getObjectByName('Leaf'))
    if(key==='rainier')assert.ok(studio.head.getObjectByName('Petal 5'))
    studio.dispose();branch.dispose()
  })
}
