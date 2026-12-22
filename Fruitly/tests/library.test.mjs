import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {catalog,fruitDevelopment,generateTree} from '../../src/engine/index.ts'
import {dispersalSite} from '../../src/engine/dispersal.ts'
import {supportsStudy,studyStage} from '../../src/engine/fruitly/eligible.ts'
import {availableYears,climate,cohorts,dayForStage,develop,example,individual,labels,legacyVarieties,locations,
  prepareWeather,sample,speciesId,stageAt,taxonomy,varieties,version,weatherAt,weatherVersion} from '../../src/engine/fruitly/index.ts'
import {synthetic,windows,yearsNeeded} from '../../src/engine/fruitly/regional.ts'
import {cropHistory,focusedMember,memberHistory,orchardSites,sampleCrop} from '../../src/engine/fruitly/crop.ts'
import {legacySpecimen} from '../attachment.ts'
import {randomSource} from '../../src/engine/tree.ts'
import {comparison,defaultSeason,latestHarvest,timeline} from '../season.ts'
import {replayQuery,restoreMember,savedTree} from '../record.ts'
import {sectionLimit,surfaceDepth} from '../slice.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'
import {direction} from '../../src/render/fruitly/cut.ts'

const byKey=key=>varieties.find(v=>v.key===key)
const extra=varieties.filter(v=>v.profile)
const maps={body:{bump:new T.Texture(),color:new T.Texture(),pigment:new T.Texture(),update(){}},cells:new T.Data3DTexture(),petal:new T.Texture(),leaf:new T.Texture()}
const cut={tilt:0,rotation:0,depth:0}
const ripe=async v=>{
  await prepareWeather(v)
  const place=locations(v.kind)[0]
  const c=climate(v,defaultSeason(availableYears(v,place),place))
  const p=example(v,c)
  assert.ok(p,v.key)
  return develop(v,c,p)
}
test('Treely coverage is exhaustive, with no duplicate keys or accidental seed-only studies',()=>{
  assert.equal(new Set(varieties.map(v=>v.key)).size,varieties.length)
  assert.equal(legacyVarieties.length,10)
  assert.equal(varieties.length,167)
  assert.deepEqual(catalog.filter(p=>!supportsStudy(p.form)).map(p=>p.form).sort(),['araucaria','ginkgo','lomatia'])
  const eligible=catalog.filter(p=>supportsStudy(p.form))
  assert.deepEqual(new Set(varieties.map(v=>v.kind)),new Set(eligible.map(p=>p.form)))
  assert.equal(eligible.length,157)
  assert.equal(eligible.filter(p=>!p.display).length,18)
  const cones=eligible.filter(p=>p.display?.bloom==='cone'||['pine','spruce','sequoia','larch'].includes(p.form))
  assert.equal(cones.length,23)
  assert.deepEqual(new Set(extra.filter(v=>v.profile.cone).map(v=>v.kind)),new Set(cones.map(x=>x.form)))
  for(const v of varieties){
    const p=eligible.find(p=>p.form===v.kind)
    assert.equal(speciesId[v.kind],p.id)
    assert.ok(v.source&&v.note&&labels[v.kind]&&taxonomy[v.kind])
    assert.ok(v.width>0&&v.aspect>0)
  }
})
test('Sparse archive comparisons never confuse a gap with a failed season',()=>{
  assert.deepEqual(windows([2018,2020,2021,2024],2),[2020])
  assert.deepEqual(windows([2018,2020,2021,2024],3),[])
  for(const years of [[],[2021],[2021,2020]]){
    const a=defaultSeason(years,'pine'),b=comparison(a,years)
    assert.notDeepEqual(a,b)
    assert.equal([a,b].filter(s=>s.weatherSeed===null).length,years.length)
  }
  const gen=key=>synthetic(byKey(key).profile,365,randomSource(31))
  const average=(a,key)=>a.reduce((n,d)=>n+d[key],0)/a.length
  const summer=gen('pear'),winter=gen('gum')
  assert.ok(average(summer.slice(155,244),'lo')>average(summer.slice(0,60),'lo'))
  assert.ok(average(winter.slice(155,244),'hi')<average(winter.slice(0,60),'hi'))
  assert.ok(average(gen('cacao'),'rain')>average(gen('baobab'),'rain'))
})
test('Treely close-up stages move forward through stone formation and keep a saved loss',async()=>{
  for(const form of ['apple','peach','cherry','pear','commonFig']){
    const p=catalog.find(p=>p.form===form)
    let last=0
    for(let i=40;i<=656;i++){
      const {phase,drupe}=fruitDevelopment(p,i/1000)
      const step=studyStage(phase,i/1000,drupe)
      assert.ok(step>=last,form+' '+phase+' '+i)
      if(i===40||i===155||i===180||i===255)assert.equal(step,[40,155,180,255].indexOf(i))
      if(i===100||i===170||i===220)assert.ok(step>last,'continuous through bud, flower and petal fall')
      if(i===400)assert.equal(Math.floor(step),4,form+' reaches expansion or pit hardening')
      if(phase==='Pit hardening')assert.equal(Math.floor(step),4)
      last=step
    }
    assert.equal(last,6)
  }
  const v=byKey('rainier'),p=individual(42)
  assert.equal(latestHarvest(v,'yakima',p).year,2023)
  const harvest=develop(v,climate(v,latestHarvest(v,'yakima',p)),p)
  assert.equal(sample(harvest,dayForStage(harvest,4.2)).stage,'Pit hardening')
  const season={place:'yakima',year:2020,weatherSeed:null}
  const h=develop(v,climate(v,season),p)
  assert.equal(h.reason,'Cold injury')
  assert.equal(replayQuery([{version:'1.0.0',variety:v.key,position:1,individual:p,season,cut:null}]).get('year'),'2020')
})
for(const v of extra)test(v.key+' · weather, stages, site, crop, replay and section planes',async()=>{
  const h=await ripe(v),place=h.c.s.place
  const years=availableYears(v,place),s=weatherAt(place)
  assert.ok(years.length>=2)
  for(const year of years){
    const c=climate(v,{place,year,weatherSeed:null})
    assert.equal(c.daily.length,(Date.UTC(year+yearsNeeded(v),0,1)-Date.UTC(year,0,1))/86400000)
    assert.ok(c.daily.every(d=>d.hi>=d.lo&&d.rain>=0&&d.light>=0&&Number.isFinite(d.hi+d.lo+d.light+d.rain)))
  }
  assert.ok(s.power.includes('power.larc.nasa.gov'))
  const next={...h.c.s,weatherSeed:731}
  const alt=develop(v,climate(v,next),h.p)
  assert.notEqual(alt.skinSeed,h.skinSeed)
  assert.deepEqual(alt.events,develop(v,climate(v,next),h.p).events)
  assert.notDeepEqual(h.c.daily,alt.c.daily)
  assert.equal(timeline(h,false).end,7)
  for(let i=0;i<=7;i+=.5){
    const d=dayForStage(h,i)
    assert.ok(Math.abs(stageAt(h,d)-i)<1e-7)
    assert.ok(d>=0&&d<h.c.daily.length)
    const f=sample(h,d)
    assert.ok(f.width>0&&Number.isFinite(f.mass)&&f.height>0)
    assert.equal(f.released,i===7)
  }
  const tree=generateTree({species:speciesId[v.kind],seed:42}),rest=tree.sample({maturity:1})
  const original=rest.centers.slice(),sites=orchardSites(tree,v,0),at=dispersalSite(rest)
  const focus=focusedMember(tree,sites)
  assert.equal(sites[focus].site.branch,at.branch)
  assert.equal(sites[focus].site.site,at.site)
  assert.equal(new Set(sites.map(m=>m.individual.seed)).size,sites.length)
  const crop=cropHistory(sites,v,h.c),count=cohorts(v),cohort=count-1
  assert.equal(crop.next.length,cohort*sites.length)
  const selected=focus+cohort*sites.length
  const last=memberHistory(crop,selected)
  assert.equal(last.p.cycle,cohort)
  assert.ok(last.release<h.c.daily.length)
  const load=sampleCrop(rest,crop,h.ripe)
  sampleCrop(rest,crop,h.release)
  assert.equal(sampleCrop(rest,crop,h.ripe).grams,load.grams)
  assert.deepEqual(rest.centers,original)
  const target=sites[focus]
  const recipe={version,weatherVersion,position:4.125,align:'stage',variety:v.key,cut,previousCuts:[{...cut,tilt:32}],
    individual:last.p,season:h.c.s,cohort,secondCycle:cohort>0,
    tree:{species:tree.species.id,seed:tree.seed,member:selected,mode:'branch',branch:at.branch,node:at.site,slot:target.index,cluster:target.cluster}}
  const q=replayQuery([recipe,{...recipe,season:next}])
  assert.deepEqual(savedTree(q,v),{...recipe.tree,mode:'specimen'})
  assert.deepEqual(legacySpecimen(tree,v,0,cohort,savedTree(q,v)).individual,last.p)
  assert.equal(restoreMember(sites,selected,cohort,savedTree(q,v)),selected)
  assert.deepEqual(q.getAll('cut'),['32,0,0','0,0,0'])
  assert.equal(q.get('otherWeather'),'731')
  assert.throws(()=>replayQuery([{...recipe,weatherVersion:'future'}]))
  const f=sample(h,h.ripe),model=specimen(f,maps,cut,false,1,true)
  assert.ok(model.contact.length>0)
  assert.ok(model.tissues.some(t=>t.layer>0&&t.layer<9))
  for(const plane of [cut,{...cut,tilt:90},{tilt:26,rotation:34,depth:.08},cut]){
    model.moveCut(plane);model.updateCut()
    const faces=model.head.children.filter(x=>x.name.endsWith(' · section'))
    assert.ok(faces.length>0,v.key+' '+JSON.stringify(plane))
    for(const face of faces){
      const vertices=face.geometry.getAttribute('position')
      const point=new T.Vector3().fromBufferAttribute(vertices,0)
      assert.ok(Math.abs(direction(plane).dot(point)-plane.depth*f.width/2)<.002)
    }
  }
  model.dispose()
})
test('Study and selected Branch share their real detailed surfaces and interiors',async()=>{
  for(const key of ['rainier','redhaven','fantasia','pear','hass','cacao','cassia','pine','commonFig','zelkova','forari']){
    const v=byKey(key),h=await ripe(v),f=sample(h,h.ripe)
    const a=specimen(f,maps,cut,true),b=specimen(f,maps,cut,false,1,true)
    const tissueNames=o=>o.tissues.filter(t=>t.layer!==9).map(t=>t.mesh.name)
    assert.deepEqual(tissueNames(a),tissueNames(b))
    assert.deepEqual(a.contact[0].geometry.attributes.position.array,b.contact[0].geometry.attributes.position.array)
    const tissue=tissueNames(a)
    if(key==='pine'){
      assert.ok(h.ripe>=730&&h.release>h.ripe)
      assert.ok(tissue.includes('Cone scale')&&tissue.includes('Cone axis'))
      assert.ok(sample(h,h.release-1).attached)
      const neighbor=specimen(f,maps,null,false,.52)
      const portable=specimen(f,maps,null,false,.52,false,false)
      const group=neighbor.head.getObjectByName('Cone scale group')
      assert.ok(group.isInstancedMesh)
      const separate=portable.head.children.filter(o=>o.name==='Cone scale')
      assert.equal(group.count,separate.length)
      assert.ok(!portable.head.children.some(o=>o.isInstancedMesh))
      const m=new T.Matrix4()
      separate.forEach((o,i)=>{
        o.updateMatrix()
        group.getMatrixAt(i,m)
        assert.deepEqual(m.elements,o.matrix.elements.map(Math.fround))
      })
      portable.dispose();neighbor.dispose()
      const free=specimen(sample(h,h.release),maps,cut,true)
      assert.ok(!tissueNames(free).includes('Scale seed'))
      assert.ok(free.contact.length>10)
      free.dispose()
    }
    if(key==='cassia'){
      const tip={...cut,tilt:90,depth:h.aspect*.94}
      assert.ok(sectionLimit(v)>tip.depth&&tip.depth>15)
      a.moveCut(tip);a.updateCut()
      assert.ok(a.head.children.some(x=>x.name==='Skin · section'))
    }
    if(key==='commonFig')assert.ok(tissue.includes('Inner flower')&&tissue.includes('Chamber cavity'))
    if(key==='pear')assert.equal(tissue.filter(n=>n==='Seed chamber').length,5)
    if(key==='zelkova')assert.equal(h.seeds,0)
    if(key==='forari')assert.ok(h.seeds>1&&tissue.includes('Seed coat'))
    if(key==='cacao')assert.ok(tissue.filter(n=>n==='Bean').length>=30)
    assert.ok(Number.isFinite(surfaceDepth(b.root,b.head,f.width/2,cut)))
    a.dispose();b.dispose()
  }
})

test('A finite swipe reaches the tip of a cassia pod and misses the gaps between solids',async()=>{
  const {sliceFromStroke}=await import('../slice.ts')
  const v=byKey('cassia'),h=await ripe(v),f=sample(h,h.ripe)
  const o=specimen(f,maps,null,true),eye=new T.PerspectiveCamera(28,1,.01,20000)
  const head=new T.Group()
  eye.position.z=f.height*3
  eye.updateMatrixWorld()
  const project=(x,y)=>{
    const p=new T.Vector3(x,y,0).project(eye)
    return new T.Vector2(p.x,p.y)
  }
  const stroke=(meshes,y)=>sliceFromStroke(eye,head,meshes,f.width/2,
    {start:project(-f.width,y),end:project(f.width,y)},[],sectionLimit(v))
  const tip=stroke(o.contact,.45*f.height)
  assert.ok(tip&&Math.abs(tip.cut.depth)>15)
  assert.equal(stroke(o.contact,.54*f.height),null)
  const scales=[-1,1].map(y=>{
    const mesh=new T.Mesh(new T.SphereGeometry(1,16,12))
    mesh.position.y=y*3
    return mesh
  })
  assert.equal(stroke(scales,0),null)
  for(const mesh of scales){mesh.geometry.dispose();mesh.material.dispose()}
  o.dispose()
})
test('Two pods sharing a trunk node retain distinct addresses on replay',async()=>{
  const v=byKey('cacao')
  const model=generateTree({species:speciesId.cacao,seed:42})
  const sites=orchardSites(model,v,0)
  const m=sites.find(x=>sites.some(y=>x!==y&&x.site.branch===y.site.branch&&x.site.site===y.site.site))
  assert.ok(m)
  const second=sites.find(y=>y!==m&&y.site.branch===m.site.branch&&y.site.site===m.site.site)
  assert.notEqual(second.individual.seed,m.individual.seed)
  const tree={branch:m.site.branch,node:m.site.site,slot:second.index,cluster:second.cluster}
  assert.equal(restoreMember(sites,m.number,0,tree),second.number)
})
test('The detached acorn leaves a hollow cup at the attachment',async()=>{
  for(const key of ['oak','cork','liveOak']){
    const h=await ripe(byKey(key))
    const release=sample(h,h.release)
    const intact=specimen(sample(h,h.ripe),maps,cut,true)
    const cup=specimen(release,maps,cut,false,1,true)
    const nut=specimen(release,maps,cut,true)
    assert.equal(release.mass,0)
    assert.ok(intact.head.getObjectByName('Cup · section'))
    assert.ok(cup.head.getObjectByName('Cup · section'))
    assert.ok(!cup.head.getObjectByName('Skin'))
    assert.ok(nut.head.getObjectByName('Skin'))
    assert.ok(!nut.head.getObjectByName('Cup'))
    assert.ok(!nut.head.getObjectByName('Pedicel · section'))
    cup.moveCut({...cut,tilt:90,depth:.57*h.aspect})
    const cap=cup.head.getObjectByName('Cup · section')
    assert.ok(cap)
    const ray=new T.Raycaster(new T.Vector3(0,-h.diameter,0),new T.Vector3(0,1,0))
    assert.equal(ray.intersectObject(cap).length,0,'the center of the dropped cup is empty')
    intact.dispose();cup.dispose();nut.dispose()
  }
})
test('Exposed rimu seed, individual sandbox chambers and paired woody lips have distinct sections',async()=>{
  for(const key of ['rimu','sandbox','sheoak','banksia']){
    const h=await ripe(byKey(key)),f=sample(h,h.ripe),model=specimen(f,maps,cut,true)
    const parts=name=>model.tissues.filter(t=>t.mesh.name===name)
    if(key==='rimu'){
      assert.equal(parts('Exposed seed').length,1)
      assert.equal(parts('Seed coat').length,0)
      model.moveCut({...cut,tilt:90,depth:-.68*h.aspect})
      assert.ok(model.head.getObjectByName('Exposed seed · section'))
      assert.ok(model.head.getObjectByName('Kernel · section'))
      assert.ok(!model.head.getObjectByName('Skin · section'))
    }else if(key==='sandbox'){
      assert.equal(parts('Chamber wall').length,14)
      assert.equal(parts('Seed coat').length,14)
      model.moveCut({...cut,tilt:90})
      assert.equal(model.head.children.filter(o=>o.name==='Kernel · section').length,14)
    }else{
      assert.equal(parts(key==='banksia'?'Follicle lip':'Bract pair').length,2*parts('Scale seed').length)
      assert.ok(parts('Wing').length>0)
      assert.ok(!h.v.profile.cone)
    }
    model.dispose()
  }
})
test('Opening capsules expose fibers and arils, then release the seeds',async()=>{
  for(const key of ['silkFloss','kapok','aspen','willow','euphrates','traveler']){
    const h=await ripe(byKey(key))
    for(const stage of [6,6.7,7]){
      const f=sample(h,dayForStage(h,stage))
      const model=specimen(f,maps,cut,true)
      const count=name=>model.tissues.filter(t=>t.mesh.name===name).length
      assert.equal(count(key==='traveler'?'Blue aril':'Floss'),stage<7?h.seeds:0)
      assert.equal(count('Seed coat'),stage<7?h.seeds:0)
      if(stage>6)assert.ok(count('Valve')>=3)
      model.dispose()
    }
  }
})
