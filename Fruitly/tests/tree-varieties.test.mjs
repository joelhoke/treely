import test from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {PerspectiveCamera} from 'three'
import {treeFruit} from '../canopy.ts'
import {closeup} from '../closeup.ts'
import {catalog,cultivarsFor,fruitDevelopment,generateTree} from '../../src/engine/index.ts'
import {speciesId,varieties,version} from '../../src/engine/fruitly/index.ts'
import {studyStage} from '../../src/engine/fruitly/eligible.ts'
import {atlasEntry,normalize,searchText} from '../../src/geography.ts'
import {seasonForStudy} from '../../src/lifecycle.ts'
import {treeStudy,studyOnTree} from '../attachment.ts'
import {replayQuery,savedCuts,savedTree,treeViewQuery} from '../record.ts'

function useCanvas(t){
  const before=globalThis.document
  globalThis.document={createElement:()=>createCanvas(1,1)}
  t.after(()=>{if(before)globalThis.document=before;else delete globalThis.document})
}

test('Atlas searches distinguish a named cultivar from its parent and unrelated trees',()=>{
  for(const p of catalog){
    const match=atlasEntry(p),expected=cultivarsFor(p.form)
    assert.equal(match(normalize(p.name).split(' ')).count,expected.length)
    for(const v of expected){
      const name=normalize(v.name)
      assert.ok(searchText(p).includes(name),p.name+' '+v.name)
      const result=match(name.split(' '))
      assert.equal(result?.key,v.key,p.name+' '+name)
      assert.equal(result.exact,true)
    }
  }
  const exact=catalog.filter(p=>atlasEntry(p)(['li'])?.exact)
  assert.deepEqual(exact.map(p=>p.name),['Jujube'])
  const apple=atlasEntry(catalog.find(p=>p.form==='apple'))
  assert.equal(apple(['malus','granny','smith']).key,'granny')
  assert.equal(apple(['rainier']),undefined)
  assert.equal(apple(['apple']).key,undefined)
})

test('A selected canopy and saved fruit share one deterministic branch, cohort and section',async()=>{
  for(const [form,key] of [['apple','granny'],['cherry','rainier'],['peach','fantasia'],['avocado','fuerte']]){
    const model=generateTree({species:speciesId[form],seed:179,treeVariety:key})
    const {h,tree}=await treeStudy(model)
    assert.equal(h.v.key,key)
    assert.equal(tree.treeVariety,key)
    const cut={rotation:8,tilt:57,depth:.2}
    const recipe={tree,version,individual:h.p,variety:key,season:h.c.s,cut,position:4.45,align:'stage'}
    const link=replayQuery([recipe],'treely')
    assert.equal(link.get('treeVariety'),key)
    assert.deepEqual(savedTree(link,h.v),tree)
    const q=treeViewQuery(recipe)
    assert.equal(q.has('fruitly'),false)
    assert.equal(q.get('seed'),'179')
    assert.deepEqual(savedCuts(q,h.v),[cut])
    const replay=await studyOnTree(model,q)
    assert.deepEqual(replay.tree,tree)
    assert.deepEqual(replay.h.p,h.p)
    assert.equal(replay.h.skinSeed,h.skinSeed)
    assert.deepEqual(replay.h.events,h.events)
    assert.throws(()=>replayQuery([{...recipe,tree:{...tree,treeVariety:'wrong'}}]))
    const other=varieties.find(v=>v.kind===form&&v.key!==key)
    await assert.rejects(treeStudy(model,6,other))
    q.set('variety',other.key)
    await assert.rejects(studyOnTree(model,q))
  }
})

test('A detached study can be seen on a matching tree without inventing a branch',async()=>{
  const model=generateTree({species:speciesId.apple,seed:42,treeVariety:'granny'})
  const {h}=await treeStudy(model)
  const record={version,individual:h.p,season:h.c.s,position:5.3,variety:h.v.key,cut:null}
  const q=treeViewQuery(record)
  assert.equal(q.get('treeVariety'),'granny')
  assert.equal(q.has('member'),false)
  const check=await studyOnTree(model,q)
  assert.equal(check.tree,undefined)
  assert.deepEqual(check.h.p,h.p)
  assert.equal(check.h.skinSeed,h.skinSeed)
  q.set('year','1600')
  await assert.rejects(studyOnTree(model,q))
  const detached=treeViewQuery({...record,position:7,cut:{rotation:0,tilt:0,depth:0}})
  assert.equal(detached.get('growth'),'6')
  assert.equal(detached.has('cut'),false)
})

test('A fractional Studio position returns to the same bloom or fruit phase in Inspect',()=>{
  for(const p of catalog.filter(p=>p.display&&!['cone','none'].includes(p.display.kind)&&p.display.bloom!=='cone')){
    for(const position of [1,1.4,2,2.75,3,3.7,4,4.2,5,5.333,6]){
      const season=seasonForStudy(p,position)
      const {phase,drupe}=fruitDevelopment(p,season)
      assert.ok(Math.abs(studyStage(phase,season,drupe,p.display)-position)<1e-6,p.id+' '+position)
    }
  }
})

test('Studio transfers every cut to the cultivar and releases canopy maps on selection change',async t=>{
  useCanvas(t)
  const camera=new PerspectiveCamera(32,1,.01,80)
  const previousCuts=[{tilt:0,rotation:90,depth:0}],cut={tilt:0,rotation:0,depth:0}
  let previous
  // Seed 44 ripens on all three trees. Honeycrisp drops early with 42.
  for(const treeVariety of ['granny','gala','apple-honeycrisp']){
    const model=generateTree({species:speciesId.apple,seed:44,treeVariety})
    const {h,tree}=await treeStudy(model)
    const q=treeViewQuery({version,tree,variety:h.v.key,individual:h.p,season:h.c.s,position:6,previousCuts,cut})
    const fruit=await treeFruit(model,q)
    const {preview}=fruit
    assert.deepEqual(preview.studyCut,cut)
    const detail=fruit.update(6,preview.studyCut,0,camera,800,true)
    assert.equal(preview.frame.h.v.key,treeVariety)
    assert.equal(detail.head.getObjectByName('Skin').material.clippingPlanes.length,2)
    assert.equal(detail.head.getObjectsByProperty('name','Skin · section').length,2)
    const {body,cells}=preview.textures
    assert.ok(body.pigment!==previous)
    previous=body.pigment
    let freed=0
    for(const x of [body.color,body.bump,body.pigment,cells])x.addEventListener('dispose',()=>freed++)
    fruit.update(6,undefined,0,camera,800,true)
    fruit.afterDraw()
    assert.equal(freed,0)
    fruit.dispose()
    assert.equal(freed,4)
  }
})

test('An early study remains sectionable even on trees with no reproductive slider',async t=>{
  useCanvas(t)
  for(const [form,position] of [['pine',0],['maple',1.5],['abiesBalsamea',2.75]]){
    const model=generateTree({species:speciesId[form],seed:42})
    const {h,tree}=await treeStudy(model)
    const cut={tilt:20,rotation:0,depth:0}
    const q=treeViewQuery({version,tree,variety:h.v.key,individual:h.p,season:h.c.s,position,cut})
    const preview=await closeup(model,q)
    const detail=preview.update(Number(q.get('growth')),preview.studyCut)
    assert.ok(detail?.moveCut,form)
    assert.equal(preview.frame.h.skinSeed,h.skinSeed)
    assert.equal(preview.frame.h.v.kind,form)
    assert.ok(preview.frame.day<preview.frame.h.set)
    preview.dispose()
  }
})
