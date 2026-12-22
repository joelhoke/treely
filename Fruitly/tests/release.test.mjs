import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {releaseProgress} from '../../src/engine/dispersal.ts'
import {catalog,generateTree,reproductiveAttachment,hasFlight,replayParent,replayTiming} from '../../src/engine/index.ts'
import {varieties,prepareWeather,availableYears,locations,climate,individual,develop,example,dayForStage,
  sample,speciesId,version} from '../../src/engine/fruitly/index.ts'
import {canSection,hasSeeds,lastPosition,releaseRoute,releaseState} from '../../src/engine/fruitly/release.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'
import {dispersal} from '../../src/render/dispersal.ts'
import {makeOrgan} from '../../src/render/organ.ts'
import {germination} from '../../src/render/germination.ts'
import {seedHistory,treeStudy} from '../attachment.ts'
import {closeup} from '../closeup.ts'
import {defaultSeason,playbackFrame,playbackTimeline} from '../season.ts'
import {replayQuery} from '../record.ts'

const study=(key,seed,year)=>{
  const v=varieties.find(v=>v.key===key)
  return develop(v,climate(v,{place:locations(v.kind)[0],year,weatherSeed:null}),individual(seed))
}
const at=(h,t)=>playbackFrame(h,dayForStage(h,t),t)
const maps={body:{color:null,bump:null,update(){}},petal:null,leaf:null}
const cut={tilt:0,rotation:0,depth:0}
test('all 167 studies end at real seed seats, intact carriers or an explained absence',async()=>{
  const kinds=new Set()
  for(const v of varieties){
    if(!kinds.has(v.kind)){
      const s=generateTree({species:speciesId[v.kind],seed:42}).sample({maturity:1})
      const {when}=releaseRoute(v)
      if(hasFlight(s.origin)&&when!=='intact')assert.equal(!!reproductiveAttachment(s).carrier,when==='ground',v.key)
      kinds.add(v.kind)
    }
    await prepareWeather(v)
    const place=locations(v.kind)[0],c=climate(v,defaultSeason(availableYears(v,place),place))
    const h=develop(v,c,example(v,c))
    const {end,labels}=playbackTimeline(h,false)
    const f=at(h,end),route=releaseRoute(v)
    assert.equal(end,lastPosition(v))
    assert.equal(labels.at(-1),f.stage,v.key)
    assert.equal(f.day,h.days.at(-1))
    assert.equal(f.releaseView.t,1,v.key)
    assert.equal(canSection(f),h.seeds>0,v.key)
    assert.equal(at(h,6).releaseView,undefined)
    if(h.openStage)assert.equal(at(h,h.openStage).stage,sample(h,dayForStage(h,h.openStage)).stage)
    const body=specimen(f,maps,null,true,.5,false)
    assert.ok(body.visible&&Number.isFinite(body.span)&&body.span>0,v.key)
    if(!h.seeds)assert.match(f.releaseView.note,/no seeds/)
    else if(route.action==='whole')assert.ok(!body.freed&&body.contact.length,v.key)
    else{
      const {freed}=body
      assert.ok(freed?.chosen.mesh.visible&&freed.span>0,v.key)
      // Sycamore's other patches have already left at the 6.8–7 stop.
      assert.equal(freed.count,v.kind==='sycamore'?1:h.seeds,v.key)
      assert.ok(freed.center.length()<1e-8)
      assert.ok(body.contact.every(o=>o.visible&&o.parent===body.head))
      if(route.unit==='Pit')assert.equal(freed.chosen.mesh.name,'Endocarp')
      if(v.kind==='banksia')assert.ok(body.tissues.some(t=>t.mesh.name==='Wing'))
      if(v.kind==='kapok')assert.ok(body.contact.some(o=>o.name==='Floss'))
    }
    body.dispose()
  }
  assert.equal(varieties.length,167)
  assert.equal(kinds.size,157)
})

test('a failed crop stops at its loss in Studio, even if it had provisional seeds',async()=>{
  const loss=study('gala',42,2013),success=study('gala',42,2020)
  assert.ok(loss.reason)
  assert.equal(playbackTimeline(loss,false).end<6,true)
  assert.equal(at(loss,7).releaseView,undefined)
  assert.equal(at(loss,7).stage,loss.reason)
  assert.equal(at(success,7).stage,'Pip')
  assert.equal(playbackTimeline(loss,true).end,7)
  const empty=study('valencia',18,2020)
  assert.equal(empty.seeds,0)
  assert.equal(at(empty,7).stage,'Seedless')
  assert.equal(at(empty,7).releaseView.scoop,1)
  assert.ok(!hasSeeds(empty)&&hasSeeds(seedHistory(empty)))
  assert.equal(empty.seeds,0)
  assert.equal(seedHistory(study('navel',42,2021)).v.kind,'orange')
  for(const [form,seed,count] of [['apple',10,4],['orange',4,0],['apple',42,5]]){
    const {h}=await treeStudy(generateTree({species:speciesId[form],seed}))
    assert.equal(h.seeds,count)
    const selected=seedHistory(h)
    assert.equal(selected.v.kind,form)
    assert.ok(hasSeeds(selected))
    assert.equal(selected===h,seed===42)
    assert.equal(seedHistory(h).seed,selected.seed)
  }
})
test('separate cuts survive a saved release and invalid seed cuts are rejected',()=>{
  const h=study('gala',42,2020)
  const r={version,position:7,individual:h.p,variety:h.v.key,season:h.c.s,align:'stage',
    cut,previousCuts:[{...cut,tilt:90}],seedCuts:[{...cut,rotation:34}]}
  const q=replayQuery([r])
  assert.deepEqual(q.getAll('cut'),['90,0,0','0,0,0'])
  assert.deepEqual(q.getAll('seedCut'),['0,34,0'])
  assert.equal(q.get('growth'),'7')
  assert.throws(()=>replayQuery([{...r,seedCuts:[{...cut,tilt:100}]}]))
  assert.throws(()=>replayQuery([{...r,position:9}]))
})
test('bites use private geometry and rewind to the same specimen and pip',()=>{
  const h=study('gala',42,2020)
  const cache=new Map()
  const shared={...maps,shape:(name,build)=>{if(!cache.has(name))cache.set(name,build());return cache.get(name)}}
  function trace(t){
    const body=specimen(at(h,t),shared,null,true,.5,false)
    const bite=body.root.getObjectByName('Bite')
    const g=body.root.getObjectByName('Skin').geometry
    const values=[g.index.count,bite?.geometry.index.count,body.freed?.index,body.freed?.chosen.mesh.position.toArray()]
    body.dispose()
    return values
  }
  const ripe=trace(6),a=trace(6.15),b=trace(6.51)
  assert.ok(a[1]>0&&a[1]<b[1])
  assert.deepEqual(trace(6.15),a)
  assert.deepEqual(trace(6),ripe)
  for(const g of cache.values())g.dispose()
})

test('one seed leaves the focal shoot, replays in both directions and joins growth at the original pose',async t=>{
  const prior=globalThis.document
  globalThis.document={createElement:()=>createCanvas(512,512)}
  t.after(()=>{globalThis.document=prior})
  for(const form of ['apple','cherry','cacao','brazil','banksia','sycamore','kapok','maga']){
    const p=catalog.find(p=>p.form===form),model=generateTree({species:p.id,seed:42})
    const s=model.sample({maturity:1,season:.656})
    const preview=await closeup(model),route=preview.route
    const timing=replayTiming(s,'cinematic')
    assert.equal(!!timing.carrier,route.when==='ground',form)
    assert.ok(hasSeeds(preview.seeded))
    if(form==='apple')assert.equal(preview.seeded.seeds,5)
    const group=new T.Group(),sprout=germination(p,42),organ=makeOrgan(sprout,null,s)
    group.add(sprout.group,organ.group)
    const film=dispersal({group,organ},s,'cinematic')
    const camera=new T.PerspectiveCamera(32,1.4,.000001,5000),eye=new T.Vector3(.13,.15,.5),aim=new T.Vector3(0,.11,0)
    function seek(time){
      const progress=releaseProgress(route,time,timing)
      const detail=preview.release(progress)
      const target=new T.Vector3(0,s.height*.5,0)
      camera.position.set(.3,s.height*.51,s.height*3)
      organ.update(replayParent(s,time),true,0,0,-1)
      film.move(time,camera,target,eye,aim,false,undefined,detail)
      group.updateMatrixWorld(true);film.group.updateMatrixWorld(true)
      assert.ok(camera.position.toArray().every(Number.isFinite),form)
      if(timing.carrier&&time<=.86)assert.equal(detail.frame.releaseView.scoop,0)
      if(!timing.carrier&&time===.58){
        const tracked=film.group.children.find(o=>o.visible&&o!==organ.unit)
        assert.ok(tracked,form)
        camera.updateMatrixWorld()
        const screen=tracked.position.clone().project(camera)
        assert.ok(Math.abs(screen.x)<1&&Math.abs(screen.y)<1,form+' in frame')
      }
      if(time===1){
        assert.ok(organ.unit.visible)
        assert.ok(organ.unit.position.distanceTo(organ.end)<1e-8)
        assert.ok(organ.unit.quaternion.angleTo(organ.rest)<1e-6)
        assert.ok(camera.position.distanceTo(eye)<1e-7)
        assert.ok(target.distanceTo(aim)<1e-7)
      }
      preview.afterDraw()
      return [detail.body.freed?.index,...camera.position.toArray(),...target.toArray()]
    }
    const middle=timing.carrier?.925:.41
    const first=seek(middle),flight=seek(.58)
    seek(.86);seek(.97);seek(1)
    assert.deepEqual(seek(.58),flight,form)
    assert.deepEqual(seek(middle),first,form)
    assert.equal(releaseState(preview.seeded,1).free,1)
    film.dispose();preview.dispose();organ.dispose();sprout.dispose()
  }
})
