import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createCanvas} from '@napi-rs/canvas'
import * as T from 'three'
import {catalog,development,fruitDevelopment,generateTree,hasFlight,isConifer,measurements,
  phenology,replayParent,replayTiming,reproductiveAttachment,seasonName,seasonStops,toCSV,toJSON} from '../src/engine/index.js'
import {floweringStage,stageTransition} from '../src/lifecycle.js'
import {normalize,searchText} from '../src/geography.js'
import {makeOrgan} from '../src/render/organ.js'
import {germination} from '../src/render/germination.js'
import {makeDisplay,petalGrid} from '../src/render/bloom.js'
import {growthNote} from '../src/narrative.js'
import {leafSurface} from '../src/render/textures.js'

const species=(form:string)=>catalog.find(p=>p.form===form)!
function withCanvas(fn:()=>void){
  const before=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(512,512)},configurable:true})
  try{fn()}finally{
    if(before)Object.defineProperty(globalThis,'document',before)
    else Reflect.deleteProperty(globalThis,'document')
  }
}

test('the first 80 retain 474 legacy and six open-grown pomegranate center buffers and complete CSV files',()=>{
  // Split at the crown revision. The legacy fixture comes from the original
  // engine, omitting only Punica granatum. Keep catalog and sample order.
  const legacy=createHash('sha256'),pomegranate=createHash('sha256')
  for(const p of catalog.slice(0,80))for(const seed of [42,179]){
    const hash=p.form==='pomegranate'?pomegranate:legacy
    const model=generateTree({species:p.id,seed})
    for(const maturity of [.23,.65,1]){
      const s=model.sample({maturity})
      hash.update(Buffer.from(s.centers.buffer)).update(toCSV(s))
    }
  }
  assert.equal(legacy.digest('hex'),'42ef997e2de6d272700a6a257e91f4ebf458e0ab9a48d15dcc8f21cf96c62ecb')
  assert.equal(pomegranate.digest('hex'),'2bdc4c6d7b01b7f5b36aa0e0cb77f58bd503397bf0b9420466af160f0c1490dc')
})

test('only two species grow from roots and two more begin after animal transport',()=>{
  const added=catalog.slice(80,160)
  assert.equal(added.filter(p=>p.origin.route!=='sucker').length,78)
  assert.deepEqual(added.filter(p=>!hasFlight(p.origin)).map(p=>p.form),['zelkova','lomatia','strangler','whitebark'])
  assert.deepEqual(added.filter(p=>p.origin.kind==='root').map(p=>p.form),['zelkova','lomatia'])
  assert.equal(isConifer(species('rimu').family),true)
  for(const p of catalog){
    for(const name of [p.name,p.scientific,...p.aliases,...p.islands])assert.ok(searchText(p).includes(normalize(name)),name)
    if(hasFlight(p.origin))continue
    const model=generateTree({species:p.id,seed:179})
    const adult=model.sample({maturity:1})
    assert.throws(()=>replayTiming(adult),/in place/)
    assert.equal(replayParent(adult,.39),adult)
    const anchor=reproductiveAttachment(adult)
    assert.ok(anchor.site.index>=0&&anchor.size>0)
    assert.equal(JSON.parse(toJSON(adult)).reproductiveSite.branch,anchor.site.branch)
    assert.ok(measurements(adult).length>1&&adult.height>1&&adult.dbh)
  }
})

test('both routes share one adult, with independent seed and root starts and a reversible recipe',()=>{
  const dual=catalog.filter(p=>p.rootOrigin)
  assert.equal(dual.length,26)
  for(const form of ['aspen','locust','blackwood','beech','euphrates','blackSpruce'])assert.ok(species(form).rootOrigin)
  assert.throws(()=>generateTree({species:species('pine').id}).sample({maturity:0,lifecycle:'root'}),RangeError)
  assert.throws(()=>generateTree({species:species('lomatia').id}).sample({maturity:0,lifecycle:'seed'}),RangeError)
  for(const p of dual){
    assert.ok(hasFlight(p.origin)&&!hasFlight(p.rootOrigin!))
    assert.ok(p.refs.some(r=>r[1]===p.rootOrigin!.refs[0][1]))
    const m=generateTree({species:p.id,seed:179})
    const root=(maturity:number)=>m.sample({maturity,lifecycle:'root'})
    const standard=m.sample({maturity:0})
    assert.notEqual(standard.seedling.stage,'Root bud')
    assert.equal(root(0).seedling.stage,'Root bud')
    assert.equal(root(.115).seedling.stage,'Young shoot')
    assert.equal(root(0).origin.kind,'root')
    assert.equal(root(.08).model,m)
    assert.throws(()=>replayTiming(root(1)),/in place/)
    assert.ok(replayTiming(m.sample({maturity:1})).duration>0,p.id)
    assert.deepEqual(root(1).centers,m.sample({maturity:1}).centers,p.id)
    const recipe=JSON.parse(toJSON(root(.082)))
    assert.equal(recipe.lifecycle,'root')
    assert.deepEqual(generateTree(recipe).sample(recipe).seedling,root(.082).seedling,p.id)
    assert.deepEqual(m.sample({maturity:0,lifecycle:'seed'}).seedling,standard.seedling,p.id)
  }
})

test('dual lifecycle facts go beyond the seed and root choices',()=>{
  for(const p of catalog.filter(p=>p.rootOrigin)){
    assert.doesNotMatch(p.funFact.text,/\bgrows? from seed\b.*\b(?:roots?|suckers?)\b/i,p.id)
  }
})

test('Inspect moves through the same growth ages in either direction and can retarget mid-step',()=>{
  for(const stops of [[0,.055,.124,1],[0,.069,.124,1],[0,.102,.149,1]]){
    for(const from of stops)for(const to of stops){
      const move=stageTransition(from,to),back=stageTransition(to,from)
      assert.equal(move.at(0),from)
      assert.equal(move.at(move.duration),to)
      assert.equal(move.at(move.duration+80),to)
      if(from===to){assert.equal(move.duration,0);continue}
      let previous=from
      for(let i=1;i<=60;i++){
        const current=move.at(move.duration*i/60)
        assert.ok((current-previous)*Math.sign(to-from)>0)
        assert.ok(Math.abs(current-back.at(back.duration*(1-i/60)))<1e-12)
        previous=current
      }
      const midway=move.at(move.duration*.43)
      assert.equal(stageTransition(midway,from).at(0),midway)
    }
  }
  const full=stageTransition(0,1)
  assert.ok(full.at(full.duration*.25)<.055)
  assert.ok(full.at(full.duration*.5)>.135)
})

test('the soil cutaway follows one connected stem, then retires before wood',()=>withCanvas(()=>{
  for(const form of ['lomatia','zelkova']){
    const p=species(form),m=generateTree({species:p.id,seed:42}),sprout=germination(p,42)
    try{
      const group=sprout.group,cut=group.getObjectByName('Soil cutaway')!
      for(const name of ['Parent trunk','Root flares','Feeder roots','X-ray overlay']){
        assert.ok(cut.getObjectByName(name),name)
      }
      const lateral=cut.getObjectByName('Established lateral root') as T.Mesh<T.TubeGeometry>
      const path=lateral.geometry.parameters.path as T.CatmullRomCurve3
      assert.ok(path.points.some(p=>p.equals(new T.Vector3(0,-1,0))))
      const stem=group.getObjectByName('Connected shoot') as T.Mesh<T.CylinderGeometry>
      assert.equal(group.getObjectByName('Dispersal unit'),undefined)
      assert.equal(sprout.shell.children.length,0)
      const pose=(maturity:number)=>{
        const s=m.sample({maturity})
        sprout.update(s,true)
        group.updateMatrixWorld(true)
        if(maturity<.255){
          const {heightSegments,radialSegments}=stem.geometry.parameters
          const ring=heightSegments*(radialSegments+1)
          const points=stem.geometry.getAttribute('position')
          for(let i=ring;i<=ring+radialSegments;i++)assert.equal(points.getY(i),-1)
        }
        const pose:number[]=[]
        group.traverseVisible(o=>pose.push(...o.matrixWorld.elements))
        assert.ok(pose.every(Number.isFinite))
        return pose
      }
      const early=pose(.034)
      for(const t of [0,.071,.086,.101,.102,.115]){
        pose(t)
        assert.equal(cut.visible,t<.102)
        assert.equal(group.visible,true)
        assert.ok(group.getObjectByName('Unfolding leaf')!.visible)
      }
      assert.equal(growthNote(p,'Root bud'),'A bud swells on a lateral root of the parent tree.')
      assert.deepEqual([0,.034,.064,.119].map(t=>m.sample({maturity:t}).seedling.stage),['Root bud','Root sucker','Emerging','Young shoot'])
      assert.equal(m.sample({maturity:.135}).active,0)
      pose(.136)
      assert.equal(cut.visible,false)
      assert.ok(m.sample({maturity:.2}).active>0)
      pose(1)
      assert.equal(group.visible,false)
      assert.deepEqual(pose(.034),early)
    }finally{sprout.dispose()}
  }
}))

test('sterile fruit can be inspected without a dispersal unit and lomatia only flowers',()=>withCanvas(()=>{
  for(const form of ['zelkova','lomatia']){
    const p=species(form),m=generateTree({species:p.id,seed:42}),sprout=germination(p,42)
    const organ=makeOrgan(sprout,null,m.sample({maturity:1})),display=makeDisplay(m,organ.site.index,null)!
    try{
      assert.equal(organ.unit.children.length,0)
      assert.equal(organ.fruit,null)
      for(const season of [.155,.39,.656,.947,.155]){
        const sample=m.sample({maturity:1,season})
        organ.update(sample,true,0,0,-1)
        display.update(sample,true,0,0,-1)
        assert.equal(organ.unit.visible,false)
        if(season===.155)assert.ok(display.batches[0].count>0)
        if(form==='lomatia'){
          assert.equal(display.batches[1].count,0)
          assert.equal(sample.reproduction?.fruit,0)
          assert.equal(sample.reproduction?.ripe,0)
          assert.doesNotMatch(floweringStage(p,.96)?.label??'',/fruit/i)
          assert.doesNotMatch(seasonName(p,season),/fruit/i)
          assert.equal(fruitDevelopment(p,season).swell,0)
        }else if(season===.656){
          assert.ok(display.batches[1].count>0)
          assert.ok(organ.borne.getObjectByName('Dry fruit')!.visible)
          assert.match(fruitDevelopment(p,season).note,/no known viable seed/)
        }
      }
    }finally{display.dispose();organ.dispose();sprout.dispose()}
  }
}))

test('deposited seeds begin in the host fork or bird cache and rewind to it',()=>withCanvas(()=>{
  for(const [form,stage,prop] of [['whitebark','Bird cache','Nutcracker cache'],['strangler','Host fork','Host fork']]){
    const p=species(form),m=generateTree({species:p.id,seed:179}),sprout=germination(p,179)
    try{
      const start=m.sample({maturity:0})
      assert.equal(start.seedling.stage,stage)
      const site=sprout.group.getObjectByName(prop)!
      for(const t of [0,.14,0]){
        sprout.update(m.sample({maturity:t}),true)
        assert.equal(site.visible,t===0)
      }
      if(form==='strangler')assert.equal(m.sample({maturity:.05}).seedling.stage,'Aerial root')
      assert.ok(sprout.shell.children.length>0)
    }finally{sprout.dispose()}
  }
}))

test('the tide falls before anchoring and black mangrove makes upright breathing roots',()=>{
  for(const form of ['barringtonia','blackMangrove']){
    const p=species(form),m=generateTree({species:p.id,seed:179})
    const at=(t:number)=>m.sample({maturity:t}).seedling
    assert.deepEqual([at(0).stage,at(.042).stage,at(.07).stage],['Floating','Stranding','Rooting'])
    assert.ok(at(0).water>at(.042).water&&at(.085).water===0)
    assert.ok(at(0).drift>0&&at(.087).drift===0&&at(.109).root===1)
    assert.equal(at(1).water>0,form==='blackMangrove')
    if(form==='blackMangrove')assert.ok(m.axes.filter(a=>a.kind==='root'&&a.path.at(-1)![1]>.1).length>=50)
  }
})

test('winter thorn greens in drought, dawn redwood drops its sprays and the bottle trunk swells',()=>{
  const thorn=species('winterThorn')
  assert.equal(phenology(thorn.form),'reverse')
  assert.deepEqual(seasonStops.map(t=>seasonName(thorn,t)),['Rains end','Dry season','First rains','Wet season'])
  assert.equal(phenology('dawn'),'temperate')
  const bottle=generateTree({species:species('bottle').id,seed:179})
  const ratio=(t:number)=>{const s=bottle.sample({maturity:t});return s.centers[3]/s.height}
  assert.ok(ratio(1)>ratio(.53))
  const stem=bottle.axes[0]
  assert.ok(stem.radius[2]>stem.radius[Math.floor(stem.radius.length*.6)]*3)
})

test('broad and linear poplar blades differ and the seeded Forari reference has divided leaves',()=>withCanvas(()=>{
  function pixels(form:string,young=false){
    const skin=leafSurface(species(form),young)
    const ctx=skin.map.image.getContext('2d')
    const data=ctx.getImageData(0,0,512,512).data
    skin.map.dispose();skin.normal?.dispose()
    return data
  }
  assert.notDeepEqual(pixels('euphrates',true),pixels('euphrates'))
  assert.notDeepEqual(pixels('breadfruit'),pixels('lychee'))
  const p=species('breadfruit')
  assert.equal(p.display?.whole,true)
  assert.equal(p.location.status,'domesticated')
  assert.equal(development(p,0).seedling.stage,'Seed')
  assert.deepEqual([p.leafLength,p.leafWidth],[.43,.30])
}))

test('the two dove bracts flutter at their tips and return to the same resting pose',()=>withCanvas(()=>{
  const p=species('dove'),s=generateTree({species:p.id}).sample({maturity:1,season:.155})
  const sprout=germination(p,42),organ=makeOrgan(sprout,null,s)
  try{
    const head=organ.borne.getObjectByName('Floral parts')!.children[0]
    const pos=(head.children[0] as T.Mesh).geometry.getAttribute('position')
    const stride=petalGrid.across+1,vertices=stride*(petalGrid.steps+1)
    assert.equal(p.display!.petals,2)
    const rest=pos.array.slice()
    organ.update(s,true,.11,1,-1)
    for(const i of [0,vertices]){
      for(let j=0;j<stride;j++)assert.equal(pos.getY(i+j),rest[3*(i+j)+1])
      const tip=i+vertices-1
      assert.ok(Math.abs(pos.getY(tip)-rest[3*tip+1])>.01)
    }
    organ.update(s,true,.11,0,-1)
    assert.deepEqual(pos.array,rest)
  }finally{organ.dispose();sprout.dispose()}
}))

test('capsule valves, chambers and woody follicle lips reopen without accumulated rotation',()=>withCanvas(()=>{
  for(const [form,name,count] of [['silkFloss','Capsule valve',5],['sandbox','Capsule chamber',14],['banksia','Follicle lip',42]] as const){
    const p=species(form),model=generateTree({species:p.id}),sprout=germination(p,42)
    const organ=makeOrgan(sprout,null,model.sample({maturity:1}))
    try{
      const pieces=organ.borne.getObjectsByProperty('name',name)
      assert.equal(pieces.length,count)
      const pose=(season:number)=>{
        organ.update(model.sample({maturity:1,season}),true,0,0,-1)
        return pieces.map(part=>part.quaternion.toArray())
      }
      const closed=pose(.39),open=pose(.656)
      assert.ok(open.every((q,i)=>q.some((x,j)=>Math.abs(x-closed[i][j])>.1)))
      if(form==='silkFloss'){
        assert.ok(organ.unit.visible)
        assert.ok(organ.borne.getObjectByName('Dark seed')!.visible)
        assert.ok(organ.borne.getObjectByName('Floss')!.scale.x>.1)
      }
      assert.deepEqual(pose(.39),closed)
      if(form==='silkFloss')assert.equal(organ.borne.getObjectByName('Dark seed')!.visible,false)
      assert.deepEqual(pose(.656),open)
    }finally{organ.dispose();sprout.dispose()}
  }
}))

test('the same intact fruit grows from the pedicel and leaves with its fully extended wings or husk',()=>withCanvas(()=>{
  for(const form of ['apitong','blackMangrove','barringtonia']){
    const p=species(form),model=generateTree({species:p.id}),sprout=germination(p,42)
    const organ=makeOrgan(sprout,null,model.sample({maturity:1}))
    try{
      const {unit}=organ,body=organ.borne.getObjectByName('Dry fruit')!
      const wings=unit.getObjectsByProperty('name','Long calyx wing')
      assert.equal(wings.length,form==='apitong'?2:0)
      function pose(season:number){
        organ.update(model.sample({maturity:1,season}),true,0,0,-1)
        assert.ok(unit.visible&&!body.visible)
        assert.ok(unit.position.equals(body.position))
        return [unit.scale.x,...wings.map(w=>w.scale.y)]
      }
      const green=pose(.31),ripe=pose(.656)
      assert.ok(green.every((n,i)=>n>0&&n<ripe[i]))
      assert.ok(unit.position.distanceTo(organ.start)<1e-7)
      assert.deepEqual(pose(.31),green)
      organ.detach()
      wings.forEach((w,i)=>assert.equal(w.scale.y,ripe[i+1]))
      assert.deepEqual(pose(.656),ripe)
    }finally{organ.dispose();sprout.dispose()}
  }
}))
