import test from 'node:test'
import assert from 'node:assert/strict'
import {generateTree,toCSV,catalog} from '../../src/engine/index.ts'
import {availableYears,climate,dateAt,dayForStage,develop,example,individual,locations,records,sample,stageAt,syncDate,legacyVarieties as varieties} from '../../src/engine/fruitly/index.ts'
import {cropHistory,loadedTree,memberHistory,orchardSites,sampleCrop} from '../../src/engine/fruitly/crop.ts'
import {stationYears} from '../../src/engine/fruitly/stationYears.ts'
const season=(v,weatherSeed=null,year=2020,place=locations(v.kind)[0])=>climate(v,{year,place,weatherSeed})
const tree=v=>generateTree({species:catalog.find(s=>s.form===v.kind).id,seed:42})
test('Complete days, leap years, station units and immutable archive lengths',()=>{
 assert.deepEqual(stationYears,Object.fromEntries(Object.entries(records).map(([place,s])=>[place,Object.keys(s.years).map(Number)])))
 let total=0
 for(const [p,s] of Object.entries(records)){
   const v=varieties[0]
   for(const y of Object.keys(s.years).map(Number)){
     const c=season(v,null,y,p)
     total++
     assert.equal(c.stride,y%4?365:366)
     for(const d of c.daily)assert.ok(d.lo<=d.hi&&d.light>=0&&d.rain>=0)
   }
 }
 assert.equal(total,45)
 for(const p of locations('orange'))for(const y of availableYears(varieties[7],p)){
   const a=season(varieties[7],null,y,p),b=season(varieties[7],null,y,p)
   assert.equal(a.daily.length,b.daily.length)
   assert.equal(a.daily.length,(Date.UTC(y+2,0,1)-Date.UTC(y,0,1))/86400000)
   assert.deepEqual(a.daily.slice(0,a.stride),season(varieties[0],null,y,p).daily)
 }
 assert.equal(dateAt(2019,syncDate(59,2020,2019)).toISOString().slice(0,10),'2019-02-28')
 assert.equal(dateAt(2019,syncDate(366,2020,2019)).toISOString().slice(0,10),'2020-01-01')
})
test('Generated years repeat correlated local spells without reusing the target year',()=>{
 const v=varieties[0],c=season(v,517)
 assert.deepEqual(c.daily,season(v,517).daily)
 assert.notDeepEqual(c.daily,season(v,518).daily)
 const years=availableYears(v,'yakima').filter(y=>y!==2020).map(y=>season(v,null,y).daily)
 assert.ok(years.some(ys=>ys.some((x,i)=>x===c.daily[0]&&ys[i+6]===c.daily[6])))
})
for(const v of varieties)test(v.name+' · recorded and generated, loss and survival, replay and crops',()=>{
 const model=tree(v),sites=orchardSites(model,v,0)
 assert.ok(sites.length>100)
 for(const seed of [null,731]){
   const c=season(v,seed)
   const crop=cropHistory(sites,v,c)
   assert.ok(crop.runs.some(x=>!x.reason))
   assert.ok(crop.runs.some(x=>x.dropped))
   assert.equal(new Set(sites.map(s=>s.individual.seed)).size,sites.length)
   assert.notEqual(crop.runs[0].aspect,crop.runs[1].aspect)
   const good=develop(v,c,example(v,c))
   assert.equal(good.maxStage,6)
   assert.equal(sample(good,good.ripe).stage,'Ripe')
   const bad=crop.runs.find(x=>x.dropped)
   assert.ok(bad.maxStage<6)
   assert.equal(sample(bad,bad.end).attached,false)
   assert.equal(sample(bad,bad.end-1).attached,true)
   assert.equal(sample(bad,bad.ripe).mass,0)
   assert.ok(!bad.events.some(e=>e.title==='Ripe'))
   const direct=develop(v,c,JSON.parse(JSON.stringify(bad.p)))
   assert.deepEqual(direct.events,bad.events)
   for(let i=6;i>=0;i-=.25){
     const d=dayForStage(good,i),f=sample(good,d)
     assert.ok(Math.abs(stageAt(good,d)-i)<1e-6)
     assert.equal(sample(develop(v,c,good.p),d).width,f.width)
     assert.equal(sample(direct,d).attached,sample(bad,d).attached)
   }
   assert.equal(develop(v,season(v,19),good.p).aspect,good.aspect)
   assert.notEqual(develop(v,c,individual(good.p.seed,1)).seed,good.seed)
   const marked=crop.runs.find(x=>!x.reason&&Number.isFinite(x.scarDay))
   assert.ok(marked)
   assert.equal(sample(marked,marked.scarDay-1).scar,false)
   assert.equal(sample(marked,marked.end).scar,true)
   if(v.key==='navel')assert.ok(crop.runs.every(h=>h.seeds===0))
   if(v.kind==='cherry'){
     assert.equal(good.seeds,1)
     const width=t=>sample(good,c.when(good.set,good.amount*t)).width
     assert.ok(Math.abs(width(.47)-width(.34))<.3)
     assert.ok(width(.98)>width(.47)*1.3)
   }
 }
})
test('Two fruit loads bend, partly recover and clear without altering branch paths or measurements',()=>{
 const v=varieties[0],model=tree(v),rest=model.sample({maturity:1})
 const before=toCSV(rest),sites=orchardSites(model,v,0).slice(3,5)
 const {runs}=cropHistory(sites,v,season(v))
 const frames=runs.map(h=>sample(h,h.ripe))
 const bend=fr=>loadedTree(rest,sites,fr,[],230)
 const full=bend(frames),one=bend([frames[0],sample(runs[1],runs[1].release)])
 const empty=bend(runs.map(h=>sample(h,h.release)))
 const y=sites[0].site.offset+1
 assert.equal(full.count,2)
 assert.ok(full.s.centers[y]<one.s.centers[y]&&one.s.centers[y]<empty.s.centers[y])
 assert.deepEqual(empty.s.centers,rest.centers)
 assert.deepEqual(bend(frames).s.centers,full.s.centers)
 assert.equal(toCSV(rest),before)
 assert.equal(model.seed,42)
 for(const b of model.axes){
   if(b.parent<0||b.kind==='root')continue
   const k=4*(model.axes[b.parent].offset+b.site)
   if(rest.centers[k+1]===rest.centers[4*b.offset+1])
     assert.equal(full.s.centers[k+1],full.s.centers[4*b.offset+1])
 }
})
test('A complete crop can fail before any loads are applied',()=>{
 const v=varieties[0],m=tree(v),rest=m.sample({maturity:1})
 const sites=orchardSites(m,v,0),c=cropHistory(sites,v,season(v))
 const losses=c.runs.map((h,i)=>h.dropped?i:-1).filter(i=>i>=0)
 const failed=sampleCrop(rest,{sites:losses.map(i=>sites[i]),runs:losses.map(i=>c.runs[i]),next:[]},300)
 assert.equal(failed.count,0)
 assert.equal(failed.grams,0)
 assert.deepEqual(failed.s.centers,rest.centers)
})
test('Valencia spans January. Count each overlapping cycle once and retain the younger site identity',()=>{
 const v=varieties[7],m=tree(v),rest=m.sample({maturity:1}),c=season(v)
 const sites=orchardSites(m,v,0),crop=cropHistory(sites,v,c)
 assert.ok(crop.runs.some(x=>x.end>c.stride))
 assert.ok(sampleCrop(rest,crop,c.stride-1).others.every(x=>x.before))
 const first=memberHistory(crop,sites.length)
 assert.equal(first.p.cycle,1)
 assert.equal(first.p.seed,crop.runs[0].p.seed)
 assert.notEqual(first.seed,crop.runs[0].seed)
 assert.deepEqual(first.p,orchardSites(m,v,1)[0].individual)
 const at=sampleCrop(rest,crop,first.set+14)
 assert.ok([at.frames,at.others].every(a=>a.some(f=>f.mass>0)))
 const mass=a=>a.reduce((g,f)=>g+(f.day>=f.h.set?f.mass:0),0)
 assert.ok(Math.abs(at.grams-mass(at.frames)-mass(at.others))<1e-8)
 const after=sampleCrop(rest,crop,Math.max(...crop.runs.map(h=>h.release)))
 assert.ok(after.frames.every(f=>f.fallen))
 assert.ok(after.grams>0)
})
