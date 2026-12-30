import {test} from 'node:test'
import assert from 'node:assert/strict'
import {hasFlight,catalog,generateTree,development,dispersalSite,releaseMotion,releaseStage,releaseAt,contactAt,pointAt,seasonStops,replayTiming,
  reproductiveState,fruitDevelopment,replayParent,toJSON,shedsLeaves,leafSeason} from '../src/engine/index.js'
import {fallingBody,gravity} from '../src/engine/dispersal.js'
import {fruitSeason} from '../src/engine/traits.js'
import {studyStage} from '../src/engine/fruitly/eligible.js'
import {advanceGrowth,floweringStage,seasonForStudy} from '../src/lifecycle.js'
import {growthNote} from '../src/narrative.js'

test('the root opening gives the bud time to emerge and rejoins normal growth without a clock jump',()=>{
  const close=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-10,a+' vs '+b)
  for(const p of catalog){
    const root=p.origin.route==='sucker'
    close(advanceGrowth(p,0,6),root?.135:.3)
    close(advanceGrowth(p,0,root?23.3:20),1)
    if(!root)continue
    close(advanceGrowth(p,.135,1),.185)
    for(const hz of [30,60,120]){
      let m=0
      for(let i=1;i<=7*hz;i++){
        m=advanceGrowth(p,m,1/hz)
        if(i%hz===0)close(m,advanceGrowth(p,0,i/hz))
      }
    }
    close(advanceGrowth(p,.08,0),.08)
    close(advanceGrowth(p,advanceGrowth(p,.08,.3),3),advanceGrowth(p,.08,3.3))
  }
})

test('each species has a distinct caption for every growth and flowering stage',()=>{
  for(const p of catalog){
    const captions=new Map<string,string>()
    for(let i=0;i<=1000;i++){
      const m=i/1000
      // Manually selected seasons keep the growth stages during flowering.
      const age=development(p,m).seedling.stage
      const bloom=floweringStage(p,m)?.label
      for(const label of bloom?[age,bloom]:[age]){
        if(captions.has(label))continue
        const note=growthNote(p,label)
        assert.ok(note.trim(),p.name+' · '+label)
        captions.set(label,note)
      }
    }
    assert.equal(new Set(captions.values()).size,captions.size,p.name)
    assert.ok(captions.has(p.origin.route==='sucker'?'Young shoot':'Seedling')&&captions.has('Mature'),p.name)
  }
})

test('flowering lifecycles open blossoms before fruit set and seek to the same season in either direction',()=>{
  for(const p of catalog){
    if(!p.display||p.display.bloom==='cone'){
      assert.equal(floweringStage(p,.77),undefined,p.name)
      continue
    }
    const at=(m:number)=>{
      const {season}=floweringStage(p,m)!
      assert.ok(season>=0&&season<1)
      return {season,...reproductiveState(p.display,m,season)!}
    }
    const bloom=at(.78)
    assert.ok(bloom.bloom>.85&&bloom.fruit===0,p.name)
    assert.equal(bloom.season,seasonStops[0])
    if(p.display.kind==='none'){
      assert.equal(at(.845).fruit+at(1).fruit,0)
      assert.equal(at(1).bloom,0)
      continue
    }
    const fall=at(.845)
    assert.ok(fall.bloom>0&&fall.bloom<bloom.bloom&&fall.fruit>0,p.name)
    const mature=at(1)
    assert.ok(mature.fruit===1&&mature.ripe===1&&mature.bloom===0,p.name)
    assert.deepEqual(at(.78),bloom)
    const labels=new Set<string>()
    for(let i=0;i<=1000;i++){
      const stage=floweringStage(p,i/1000)!
      if(stage.label)labels.add(stage.label)
      if(i<=800)assert.equal(reproductiveState(p.display,i/1000,stage.season)!.fruit,0,p.name)
    }
    assert.deepEqual([...labels],['Budding','Bloom',p.scientific.startsWith('Ficus ')||p.display.petals===0?'Pollination':'Petal fall','Fruit set','Ripening','Ripe fruit'],p.name)
  }
})

test('falling bodies accelerate from rest up to contact, with a finite terminal speed',()=>{
  for(const [height,limit] of [[4.8,43],[61,.7],[1.2,5],[21,1.48]]){
    const fall=fallingBody(height,limit)
    assert.ok(fall.seconds>=Math.sqrt(2*height/gravity))
    assert.deepEqual(fall.at(0),{distance:0,speed:0})
    assert.equal(fall.at(fall.seconds).distance,height)
    assert.ok(Math.abs(fall.at(.0001).speed/.0001-gravity)<.00001)
    let previous=fall.at(0)
    for(let i=1;i<=200;i++){
      const t=fall.seconds*(i/200),state=fall.at(t)
      assert.ok(state.speed>=previous.speed&&state.speed<=limit)
      assert.ok(state.distance>previous.distance&&state.distance<=height)
      // Compare travel over the last millisecond with the speed at its midpoint.
      const velocity=(state.distance-fall.at(t-.001).distance)*1000
      assert.ok(Math.abs(velocity-fall.at(t-.0005).speed)<.00001)
      previous=state
    }
  }
  assert.throws(()=>fallingBody(-1,2),RangeError)
  assert.throws(()=>fallingBody(7,0),RangeError)
})

test('every replay releases a visible unit from a live parent attachment',()=>{
  const durations:Record<string,number>={}
  for(const p of catalog){
    const model=generateTree({species:p.id,seed:42})
    const tree=model.sample({maturity:1})
    const site=dispersalSite(tree),axis=model.axes[site.branch]
    assert.equal(axis.kind,p.form==='palm'||p.display?.site==='stem'?'stem':'branch',p.name)
    assert.ok(site.point[1]>0&&site.radius>0)
    assert.deepEqual(site.point,pointAt(tree,axis,site.site))
    assert.deepEqual(site,dispersalSite(model.sample({maturity:1,season:.947})))
    if(!hasFlight(p.origin)){
      assert.throws(()=>replayTiming(tree),/in place/)
      continue
    }
    const clock=replayTiming(tree)
    durations[p.id]=clock.fall.seconds
    assert.equal(clock.progress(clock.approachSeconds),releaseAt)
    assert.equal(clock.progress(clock.contactSeconds),contactAt)
    assert.equal(clock.progress(clock.duration),1)
    assert.equal(releaseMotion(releaseAt,clock).parentOpacity,1)
    const impact=releaseMotion(contactAt,clock)
    assert.equal(impact.remaining,0)
    assert.ok(impact.parentOpacity>0&&impact.parentOpacity<1)
    let alpha=1
    for(let i=0;i<=500;i++){
      const seconds=i/500*clock.duration,t=clock.progress(seconds)
      assert.ok(Math.abs(clock.secondsAt(t)-seconds)<1e-9)
      const state=releaseMotion(t,clock)
      assert.ok(releaseStage(tree,t,clock).note.trim(),p.name+' · '+t)
      assert.ok(state.parentOpacity<=alpha&&alpha-state.parentOpacity<.1,p.id)
      alpha=state.parentOpacity
    }
    assert.equal(alpha,0)
  }
  assert.ok(durations['malus-domestica']>.8&&durations['malus-domestica']<1.2)
  assert.ok(durations['acer-saccharum']>durations['malus-domestica']*4)
  assert.equal(releaseMotion(0).approach,0)
  assert.equal(releaseMotion(releaseAt).remaining,1)
  assert.equal(releaseMotion(contactAt).remaining,0)
  assert.equal(releaseMotion(1).settle,1)
  let prev=1
  for(let i=0;i<=1000;i++){
    const {remaining}=releaseMotion(i/1000)
    assert.ok(remaining<=prev&&remaining>=0&&prev-remaining<.01)
    prev=remaining
  }
})

test('cinematic time compresses only the middle of long falls and seeks in both directions',()=>{
  const near=(a:number,b:number)=>assert.ok(Math.abs(a-b)<1e-9,`${a} ≠ ${b}`)
  for(const p of catalog.filter(p=>hasFlight(p.origin)))for(const seed of [42,0,4294967295]){
    const parent=generateTree({species:p.id,seed}).sample({maturity:1,season:seed===0?.155:.39})
    const real=replayTiming(parent),shot=replayTiming(parent,'cinematic')
    assert.equal(real.dispersalPacing,'physical')
    assert.equal(real.airborneSeconds,real.fall.seconds)
    const seconds=shot.airborneSeconds
    near(seconds,Math.min(3,real.fall.seconds))
    near(shot.contactSeconds-shot.approachSeconds,seconds)
    assert.equal(shot.approachSeconds,real.approachSeconds)
    assert.equal(shot.settleSeconds,real.settleSeconds)
    if(p.form==='kapok'&&seed===42)near(shot.duration+20,26.8)
    for(const t of [0,.35,seconds-.65,seconds]){
      if(seconds>1)near(shot.physicalElapsed(t),t<=.35?t:t+real.fall.seconds-seconds)
    }
    let previous=0,alpha=1
    for(let i=0;i<=100;i++){
      const elapsed=seconds*i/100
      const time=shot.approachSeconds+elapsed
      const position=shot.progress(time)
      near(shot.secondsAt(position),time)
      near(shot.progress(shot.secondsAt(1-i/100)),1-i/100)
      const physical=shot.physicalElapsed(elapsed)
      assert.ok(physical>=previous&&physical<=real.fall.seconds+1e-9,p.id)
      previous=physical
      assert.deepEqual(real.fall.at(physical),shot.fall.at(physical))
      const motion=releaseMotion(position,shot)
      near(motion.elapsed,elapsed)
      near(motion.remaining,1-real.fall.at(physical).distance/real.fall.height)
      if(real.fall.seconds<=3)assert.deepEqual(motion,releaseMotion(position,real))
      else if(elapsed<=.35)near(physical,elapsed)
      else if(elapsed>=seconds-.65)near(physical,real.fall.seconds-(seconds-elapsed))
      assert.ok(motion.parentOpacity<=alpha,p.id)
      alpha=motion.parentOpacity
    }
    for(const delta of [0,.15,.36,shot.settleSeconds]){
      const state=(clock:typeof real)=>releaseMotion(clock.progress(clock.contactSeconds+delta),clock)
      near(state(shot).exposure,state(real).exposure)
      near(state(shot).sinceContact,state(real).sinceContact)
    }
  }
})

test('a red mangrove floats, takes root, and grows branching stilts into water',()=>{
  const tree=generateTree({species:'rhizophora-mangle'})
  const at=(maturity:number)=>tree.sample({maturity})
  const start=at(0).seedling
  assert.ok(start.water>0&&start.pitch<.1&&start.drift>0)
  assert.ok(Math.abs(start.extension-start.length*.5*Math.sin(start.pitch)-start.water)<.005)
  const settled=at(.102).seedling
  assert.ok(settled.pitch===Math.PI/2&&settled.drift===0&&settled.root>0)
  assert.ok(settled.extension-settled.length<0&&settled.extension>settled.water)
  assert.ok(at(.149).seedling.open===1)
  const adult=at(1)
  const roots=tree.axes.filter(b=>b.kind==='root')
  for(const parent of ['stem','branch','root']){
    assert.ok(roots.some(b=>tree.axes[b.parent].kind===parent&&pointAt(adult,b,0)[1]>adult.seedling.water&&
      pointAt(adult,b,b.path.length-1)[1]<adult.seedling.water),parent)
  }
  assert.ok(catalog.filter(p=>p.origin.biome!=='tidal').every(p=>generateTree({species:p.id}).sample({maturity:0}).seedling.water===0))
})

test('flower and fruit phases are repeatable and separate from leaf loss and growth',()=>{
  const added=catalog.slice(20)
  assert.equal(added.slice(0,20).filter(p=>p.display?.bloom==='cone').length,2)
  assert.equal(added.slice(0,20).filter(p=>p.survey.bounds).length,6)
  for(const p of added){
    assert.ok(p.display&&p.origin&&p.refs.length>0)
    const d=p.display
    const tree=generateTree({species:p.id})
    const [spring,summer,ripe,rest]=seasonStops.map(time=>tree.sample({maturity:1,season:time===.947?time:fruitSeason(d,time)}))
    for(const season of seasonStops){
      const young=reproductiveState(d,.5,season)!
      assert.equal(young.fruit+young.bloom,0)
    }
    if(d.bloom==='cone'){
      assert.ok(!spring.reproduction!.bloom&&summer.reproduction!.fruit>0)
      continue
    }
    assert.equal(spring.reproduction!.bloom,1)
    assert.equal(spring.reproduction!.fruit,0)
    assert.equal(summer.reproduction!.bloom,0)
    if(d.kind==='none'){
      for(const s of [summer,ripe,rest])assert.equal(s.reproduction!.fruit,0)
      continue
    }
    assert.ok(summer.reproduction!.fruit>0&&summer.reproduction!.ripe<.1)
    assert.equal(ripe.reproduction!.ripe,1)
    assert.equal(rest.reproduction!.fruit,0)
    const recipe=JSON.parse(toJSON(ripe))
    assert.deepEqual(recipe.reproduction,ripe.reproduction)
    assert.deepEqual(recipe.profile.display,d)
    assert.deepEqual(generateTree(recipe).sample(recipe).reproduction,ripe.reproduction)
    assert.deepEqual(ripe.centers,spring.centers)
    if(p.form==='cherry')assert.ok(leafSeason(p,.155)<.07)
    if(p.form==='cacao')assert.equal(d.site,'stem')
    if(['coffee','orange','cacao'].includes(p.form))assert.equal(shedsLeaves(p.form),false)
  }
})

test('Red maple flowers before leaf expansion and finishes fruiting before autumn',()=>{
  const m=generateTree({species:'acer-rubrum',seed:31}),p=m.species
  const bloom=seasonForStudy(p,1),ripe=seasonForStudy(p,6)
  assert.ok(leafSeason(p,bloom)<.022)
  assert.ok(bloom<ripe&&ripe<.39)
  assert.equal(floweringStage(p,1)!.season,ripe)
  assert.equal(fruitDevelopment(p,ripe).phase,'Mature fruit')
  assert.equal(m.sample({maturity:1,season:ripe}).reproduction!.ripe,1)
  for(const at of [1,1.5,2.25,3.5,4,5.5,6,4,2.25,1]){
    const season=seasonForStudy(p,at)
    const {phase,drupe}=fruitDevelopment(p,season)
    assert.ok(Math.abs(studyStage(phase,season,drupe,p.display)-at)<1e-7)
  }
  const fall=m.sample({maturity:1,season:.656})
  assert.equal(fall.reproduction!.fruit,0)
  assert.equal(fruitDevelopment(p,.656).size,0)
  assert.ok(Math.abs(replayParent(fall,releaseAt).season-ripe)<1e-8)
  for(const key of ['japanese-bloodgood','japanese-sango-kaku']){
    const control=generateTree({species:'acer-palmatum',treeVariety:key}).species
    assert.equal(seasonForStudy(control,6),.656)
    assert.equal(fruitDevelopment(control,.656).phase,'Mature fruit')
  }
})
