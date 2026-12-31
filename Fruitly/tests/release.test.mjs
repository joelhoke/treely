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
const maps={body:{color:null,pigment:null,bump:null,update(){}},petal:null,leaf:null}
const cut={tilt:0,rotation:0,depth:0}
test('all studies end at real seed seats, intact carriers or an explained absence',async()=>{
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
  assert.equal(varieties.length,495)
  assert.equal(kinds.size,405)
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
test('Every feeding and gnawing study cuts a shared rim through the peel triangles',async()=>{
  let count=0
  for(const v of varieties){
    if(!['feed','gnaw'].includes(releaseRoute(v).action))continue
    await prepareWeather(v)
    const place=locations(v.kind)[0],c=climate(v,defaultSeason(availableYears(v,place),place))
    const h=develop(v,c,example(v,c))
    const fruit=specimen(at(h,lastPosition(v)-.65),maps,null,true,.5,false)
    const peel=fruit.head.getObjectByName('Skin').geometry,cut=fruit.head.getObjectByName('Bite').geometry
    assert.equal(peel.attributes.position,cut.attributes.position,v.key)
    assert.ok(cut.attributes.position.array.every(Number.isFinite),v.key)
    const rim=new Set(peel.index.array),shared=new Set(cut.index.array.filter(i=>rim.has(i)))
    assert.ok(shared.size>4,v.key)
    assert.equal(peel.attributes.uv.count,cut.attributes.position.count,v.key)
    assert.equal(cut.attributes.color.count,cut.attributes.position.count,v.key)
    fruit.dispose()
    count++
  }
  assert.equal(count,229)
})

test('a splitting rind leaves an open gap between its halves',async()=>{
  const v=varieties.find(v=>v.key==='durian')
  await prepareWeather(v)
  const place=locations(v.kind)[0],c=climate(v,defaultSeason(availableYears(v,place),place))
  const h=develop(v,c,example(v,c))
  const body=specimen(at(h,lastPosition(v)-.22),maps,null,true,.5,false)
  for(const part of ['Skin','Split edge']){
    const {attributes,index}=body.head.getObjectByName(part).geometry
    assert.ok(index.count>0)
    // A face joining the two sides would span most of the opening.
    for(let i=0;i<index.count;i+=3){
      const x=attributes.position.getX(index.getX(i)),y=attributes.position.getX(index.getX(i+1)),z=attributes.position.getX(index.getX(i+2))
      assert.ok(Math.max(x,y,z)-Math.min(x,y,z)<.12)
    }
  }
  body.dispose()
})

test('split fruit and pod faces never bridge the two moving halves at shoot resolution',async()=>{
  const surfaces={...maps,cells:new T.Data3DTexture()}
  const split=varieties.filter(v=>releaseRoute(v).action==='split')
  assert.equal(split.length,15)
  for(const v of split){
    await prepareWeather(v)
    const place=locations(v.kind)[0],c=climate(v,defaultSeason(availableYears(v,place),place))
    const h=develop(v,c,example(v,c))
    const body=specimen(at(h,lastPosition(v)-.33),surfaces,null,'shoot',.42,true)
    for(const part of ['Skin','Split edge']){
      const {attributes:{position,closed},index}=body.head.getObjectByName(part).geometry
      assert.equal(closed.count,position.count,v.key)
      const travel=i=>position.getX(i)-closed.getX(i)
      let left=false,right=false
      // A triangle may meet the stationary hinge but cannot pull both ways.
      for(let i=0;i<index.count;i+=3){
        const x=travel(index.getX(i)),y=travel(index.getX(i+1)),z=travel(index.getX(i+2))
        const l=Math.min(x,y,z)<-1e-6,r=Math.max(x,y,z)>1e-6
        assert.ok(!(l&&r),v.key+' '+part)
        left||=l
        right||=r
      }
      assert.ok(left&&right,v.key+' '+part)
    }
    body.dispose()
  }
  surfaces.cells.dispose()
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
  assert.equal(trace(6.00001)[1],0)
  assert.ok(a[1]>0&&a[1]<b[1])
  assert.deepEqual(trace(6.15),a)
  assert.deepEqual(trace(6),ripe)
  for(const g of cache.values())g.dispose()
})

test('one seed leaves the focal shoot, replays in both directions and joins growth at the original pose',async t=>{
  const prior=globalThis.document
  globalThis.document={createElement:()=>createCanvas(512,512)}
  t.after(()=>{globalThis.document=prior})
  for(const form of ['apple','cherry','cacao','brazil','banksia','sycamore','kapok','maga','chilopsisLinearis','excoecariaAgallocha']){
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
    const feeding=['feed','gnaw'].includes(route.action)
    const exposed=.86+.14*(timing.carrier?.36+.815*(timing.settleSeconds-.36):.185)/timing.settleSeconds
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
      if(timing.carrier&&time===.97){
        const {head}=detail.body,skin=head.getObjectByName('Skin'),bite=head.getObjectByName('Bite')
        const center=head.getWorldPosition(new T.Vector3())
        assert.ok(center.distanceTo(organ.fruit.getWorldPosition(new T.Vector3()))<1e-7,form+' stays at contact')
        assert.equal(skin.geometry.attributes.position,bite.geometry.attributes.position)
        assert.equal(skin.geometry.attributes.color.itemSize,4)
        assert.ok(skin.geometry.attributes.color.array.some((v,i)=>i%4===3&&v<.48),form+' eroding')
      }
      if(route.action==='burst'&&time===.58){
        const batch=group.getObjectByName('Burst seeds')
        assert.ok(batch&&batch.visible)
        assert.ok([...detail.body.freed.companions].every(o=>!o.visible))
        for(const [i,part] of batch.children.entries()){
          assert.equal(part.count,detail.body.freed.count-1)
          assert.equal(part.geometry,sprout.shell.children[i].geometry)
          assert.equal(part.material,sprout.shell.children[i].material)
        }
      }
      if((!timing.carrier&&time>=.46)||time===exposed||time===1){
        const shell=organ.unit.children[0],original=detail.body.freed.chosen.mesh
        assert.ok(organ.unit.visible&&!original.visible,form+' one visible seed')
        assert.equal(original.material.opacity,1)
        assert.equal(shell.children.length,sprout.shell.children.length)
        for(const [i,part] of shell.children.entries()){
          assert.equal(part.geometry,sprout.shell.children[i].geometry,form+' same coat')
          assert.equal(part.material,sprout.shell.children[i].material,form+' same finish')
        }
        assert.ok(!film.group.children.some(o=>o.visible&&o!==organ.unit&&o!==detail.body.root&&o!==organ.fruit),form+' no extra seed')
      }
      if(!timing.carrier&&time===.58){
        camera.updateMatrixWorld()
        const screen=organ.unit.position.clone().project(camera)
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
    // Measure the visible surface and its projection. The hidden physics
    // body can rebound correctly even when the camera cancels the motion.
    function landingAt(seconds){
      const time=timing.progress(timing.contactSeconds+seconds)
      const view=seek(time)
      const {body}=preview.release(releaseProgress(route,time,timing))
      const part=timing.carrier?body.head.getObjectByName('Skin'):organ.unit
      camera.updateMatrixWorld()
      return {view,bottom:new T.Box3().setFromObject(part,true).min.y,
        y:part.getWorldPosition(new T.Vector3()).project(camera).y,
        height:organ.fruit?.scale.y,bruise:body.landingSkin?.bruise.w}
    }
    const middle=timing.carrier?.925:.41
    const first=seek(middle),flight=seek(.58)
    const hit=landingAt(0),hop=landingAt(form==='apple'?.09:.03)
    assert.deepEqual(hop.view,hit.view,form+' steady camera')
    if(feeding||timing.carrier){
      assert.ok(Math.abs(hit.bottom)<1e-6,form+' touches soil')
      assert.ok(hop.bottom>0&&hop.y>hit.y+.03,form+' visible rebound')
    }
    if(form==='apple'){
      const squash=landingAt(.025),second=landingAt(.14)
      assert.ok(Math.abs(squash.bottom)<1e-6&&squash.height<hit.height)
      assert.equal(hop.height,hit.height)
      assert.equal(hit.bruise,0)
      assert.ok(hop.bruise>0)
      assert.ok(second.bottom>0&&second.bottom<hop.bottom)
      assert.ok(Math.abs(landingAt(.2).bottom)<1e-6)
    }
    const exposedView=seek(exposed)
    const decaying=seek(.97)
    assert.deepEqual(seek(.97),decaying,form+' paused')
    seek(1)
    assert.deepEqual(landingAt(0),hit,form+' touchdown on rewind')
    assert.deepEqual(seek(exposed),exposedView,form+' exposed seed on rewind')
    assert.deepEqual(seek(.97),decaying,form+' rewind')
    assert.deepEqual(seek(.58),flight,form)
    assert.deepEqual(seek(middle),first,form)
    assert.equal(releaseState(preview.seeded,1).free,1)
    film.dispose();preview.dispose();organ.dispose();sprout.dispose()
  }
})

test('Released wings match the seedling membranes, stay attached and expose a closed cut edge',async()=>{
  const {seedFinish,seedWings}=await import('../../src/render/seedCoats.ts')
  const detail={...maps,cells:new T.Data3DTexture()}
  const studyKeys=['moringaOleifera','catalpaSpeciosa','handroanthusChrysotrichus','tabebuiaRosea','chilopsisLinearis',
    'alnusRubra','chamaecyparisObtusa','paulowniaTomentosa','araucariaCunninghamii','pinusStrobus','lovoaTrichilioides']
  for(const key of studyKeys){
    const p=catalog.find(p=>p.form===key),finish=seedFinish(p)
    const source=new T.Group(),material=new T.MeshStandardMaterial()
    seedWings(source,p,finish,material)
    const v=varieties.find(v=>v.key===key)
    await prepareWeather(v)
    const place=locations(v.kind)[0],c=climate(v,defaultSeason(availableYears(v,place),place))
    const h=develop(v,c,example(v,c)),end=lastPosition(v)
    const model=specimen(at(h,end),detail,cut,true),seed=model.freed.chosen.mesh
    const wings=model.tissues.filter(t=>t.mesh.name==='Wing').map(t=>t.mesh)
    const expected=finish.wing==='paired'?2:finish.wing==='three'?3:1
    assert.equal(wings.length,expected,key)
    assert.equal(source.children.length,expected,key)
    const span=Math.max(seed.scale.x,seed.scale.y,seed.scale.z)
    for(const [i,wing] of wings.entries()){
      const ref=source.children[i],g=wing.geometry
      assert.ok(model.freed.active.has(wing)&&wing.visible,key)
      assert.ok(wing.position.distanceTo(seed.position)<.77*span,key)
      assert.ok(wing.scale.distanceTo(ref.scale.clone().multiplyScalar(span))<1e-6,key)
      assert.match(wing.material.customProgramCacheKey(),/SKIN_SILK/,key)
      assert.ok(wing.material.color.equals(material.color),key)
      for(const name of ['position','color','uv']){
        const original=ref.geometry.attributes[name].array,actual=g.attributes[name].array
        assert.equal(actual.length,2*original.length,key)
        assert.ok(original.every((n,j)=>n===actual[j]),key)
      }
      assert.ok(g.index.count>ref.geometry.index.count*2,key+' membrane rim')
      assert.ok(g.attributes.normal.array.every(Number.isFinite),key)
      // Pass the knife through the middle of this membrane, perpendicular
      // to its length, even on specimens whose axes point away from us.
      const normal=new T.Vector3(0,1,0).applyQuaternion(wing.quaternion)
      const depth=(normal.dot(wing.position)+.48*wing.scale.y)/model.cutRadius
      model.moveCut({tilt:Math.asin(normal.y)*180/Math.PI,rotation:Math.atan2(normal.x,normal.z)*180/Math.PI,depth})
      const face=model.head.getObjectByName('Wing · section')
      assert.ok(face&&face.geometry.index.count>=6,key+' cut wing')
      assert.ok(face.geometry.attributes.position.array.every(Number.isFinite),key)
      ref.geometry.dispose()
    }
    const next=specimen(at(h,end-.25),maps,null,true,.5,false)
    const moving=next.freed.selected.filter(t=>t.mesh.name==='Wing')
    assert.equal(moving.length,expected,key)
    for(const [i,t] of moving.entries()){
      const delta=t.mesh.position.clone().sub(next.freed.chosen.mesh.position)
      const local=wings[i].position.clone().sub(seed.position)
      assert.ok(delta.distanceTo(local)<1e-6,key+' release transform')
    }
    material.dispose();next.dispose();model.dispose()
  }
  detail.cells.dispose()
})
