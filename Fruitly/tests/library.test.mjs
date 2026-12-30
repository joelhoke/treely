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
import {fruitFacts,fruitFact} from '../facts/index.ts'
import {withRelease} from '../../src/engine/fruitly/release.ts'
import {legacySpecimen,treeStudy,studyOnTree} from '../attachment.ts'
import {randomSource} from '../../src/engine/tree.ts'
import {comparison,defaultSeason,latestHarvest,timeline} from '../season.ts'
import {replayQuery,restoreMember,savedTree} from '../record.ts'
import {sectionLimit,surfaceDepth} from '../slice.ts'
import {fruitMorph} from '../turn.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'
import {direction} from '../../src/render/fruitly/cut.ts'
import {contour} from '../../src/render/fruitly/morphology.ts'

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
  assert.equal(varieties.length,495)
  assert.equal(varieties.filter(v=>v.studyKind==='species').length,398)
  assert.equal(varieties.filter(v=>v.studyKind==='cultivar').length,97)
  assert.deepEqual(catalog.filter(p=>!supportsStudy(p.form)).map(p=>p.form).sort(),['araucaria','ginkgo','lomatia'])
  const eligible=catalog.filter(p=>supportsStudy(p.form))
  assert.deepEqual(new Set(varieties.map(v=>v.kind)),new Set(eligible.map(p=>p.form)))
  assert.equal(eligible.length,405)
  const additions=catalog.slice(160)
  assert.equal(additions.length,248)
  for(const p of additions){
    const standard=varieties.filter(v=>v.kind===p.form&&v.studyKind==='species')
    assert.equal(standard.length,1,p.id)
    assert.equal(standard[0].key,p.form)
    assert.ok(standard[0].profile)
  }
  assert.equal(eligible.filter(p=>!p.display).length,18)
  const cones=eligible.filter(p=>p.display?.bloom==='cone'||['pine','spruce','sequoia','larch'].includes(p.form))
  assert.equal(cones.length,51)
  assert.deepEqual(new Set(extra.filter(v=>v.profile.cone).map(v=>v.kind)),new Set(cones.map(x=>x.form)))
  for(const v of varieties){
    const p=eligible.find(p=>p.form===v.kind)
    assert.equal(speciesId[v.kind],p.id)
    assert.ok(v.source&&v.note&&labels[v.kind]&&taxonomy[v.kind])
    assert.ok(v.width>0&&v.aspect>0)
  }
})
test('Every study has a distinct fruit fact, its own source and a separate tree fact',()=>{
  assert.deepEqual(Object.keys(fruitFacts).sort(),varieties.map(v=>v.key).sort())
  const facts=new Set()
  for(const v of varieties){
    const {text,sourceTitle,sourceUrl}=fruitFact(v)
    assert.ok(text.trim()&&sourceTitle.includes(v.name),v.key)
    assert.equal(new URL(sourceUrl).protocol,'https:',v.key)
    assert.notEqual(text,v.note,v.key)
    assert.notEqual(text,catalog.find(p=>p.form===v.kind).funFact.text,v.key)
    assert.ok(!facts.has(text),v.key)
    facts.add(text)
  }
})
test('Turkish hazel cups hold all three nuts from set through opening and release them only at separation',async()=>{
  const v=byKey('corylusColurna')
  await prepareWeather(v)
  const season={place:locations(v.kind)[0],year:2019,weatherSeed:null}
  const h=develop(v,climate(v,season),individual(2981634210,0))
  assert.equal(h.reason,null)
  assert.equal(h.seeds,3)
  // Intersect both solids across the seated shoulder in the shared local
  // frame. A gap between shell and cup is visible even when viewed edge on.
  const ray=new T.Raycaster(new T.Vector3(1,.15,0),new T.Vector3(-1,0,0))
  const material=new T.MeshBasicMaterial({side:T.DoubleSide})
  const surface=mesh=>ray.intersectObject(new T.Mesh(mesh.geometry,material))
    .map(hit=>hit.point.x).filter(x=>x>0)
  for(const stage of [3,3.5,4.5,5.5,6,6.8,7]){
    const study=specimen(sample(h,dayForStage(h,stage)),maps,cut,true)
    const parts=name=>study.tissues.filter(t=>t.mesh.name===name).map(t=>t.mesh)
    const cups=parts('Cup'),nuts=parts('Nut shell')
    assert.equal(cups.length,3)
    assert.equal(parts('Husk bracts').length,3)
    assert.equal(nuts.length,stage===7?0:3)
    assert.equal(parts('Kernel').length,nuts.length)
    nuts.forEach((nut,i)=>{
      const cup=cups[i]
      assert.ok(cup.position.equals(nut.position)&&cup.quaternion.equals(nut.quaternion)&&cup.scale.equals(nut.scale))
      const wall=surface(cup),[shell]=surface(nut)
      assert.ok(shell>=Math.min(...wall)&&shell<Math.max(...wall),'Unseated nut '+i+' at '+stage)
    })
    study.dispose()
  }
  material.dispose()
  const released=specimen(withRelease(sample(h,h.release),1),maps,cut,true)
  assert.deepEqual([...released.freed.active].map(o=>o.name),['Nut shell','Seed scar'])
  assert.equal(released.tissues.filter(t=>t.mesh.name==='Kernel').length,1)
  released.dispose()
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
  // Every outer wall uses the detailed volume shader. A cone or moving
  // valve may have no continuous "Skin" so inspect its actual walls.
  const exteriors=model.tissues.filter(t=>!t.layer&&t.mesh.name!=='Leaf')
  assert.ok(exteriors.length,v.key)
  for(const material of new Set(exteriors.map(t=>t.mesh.material))){
    assert.match(material.customProgramCacheKey(),/^fruitly-relief-#define /,v.key)
    const shader={vertexShader:'',fragmentShader:'',uniforms:{}}
    material.onBeforeCompile(shader)
    assert.ok(shader.uniforms.cells.value===maps.cells,v.key)
  }
  for(const plane of [cut,{...cut,tilt:90},{tilt:26,rotation:34,depth:.08},cut]){
    model.moveCut(plane);model.updateCut()
    const faces=model.head.children.filter(x=>x.name.endsWith(' · section'))
    assert.ok(faces.length>0,v.key+' '+JSON.stringify(plane))
    for(const face of faces){
      assert.equal(face.material.defines.DETAIL,1,v.key)
      assert.ok(face.material.uniforms.cells.value===maps.cells,v.key)
      assert.equal(face.material.uniforms.phase.value,h.phase,v.key)
      const vertices=face.geometry.getAttribute('position')
      const point=new T.Vector3().fromBufferAttribute(vertices,0)
      assert.ok(Math.abs(direction(plane).dot(point)-plane.depth*f.width/2)<.002)
    }
  }
  model.dispose()
})
test('Study and selected Branch share their real detailed surfaces and interiors',async()=>{
  for(const key of ['rainier','redhaven','fantasia','pear','hass','cacao','pomegranate','cassia','pine','commonFig','zelkova','forari']){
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
    if(key==='pomegranate')assert.deepEqual(a.head.getObjectByName('Aril group').instanceMatrix.array,
      b.head.getObjectByName('Aril group').instanceMatrix.array)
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
  for(const key of ['oak','cork','liveOak','quercusMacrocarpa']){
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
      const chambers=parts('Socket lining').length
      assert.ok(chambers>0)
      assert.equal(parts(key==='banksia'?'Follicle lip':'Bract pair').length,2*chambers)
      assert.equal(parts('Scale seed').length,(key==='banksia'?2:1)*chambers)
      assert.equal(parts('Seed separator').length,key==='banksia'?chambers:0)
      assert.equal(parts('Wing').length,h.seeds)
      assert.ok(!h.v.profile.cone)
    }
    model.dispose()
  }
})
test('Sycamore loses patches of plumed fruits while the scarred core stays on its stalk',async()=>{
  const h=await ripe(byKey('sycamore'))
  const stage=t=>sample(h,dayForStage(h,t))
  assert.equal(stage(4).stage,'Green head')
  assert.equal(stage(6).stage,'Mature head')
  assert.equal(stage(6.8).stage,'Breaking up')
  assert.equal(stage(6.8).released,false)
  assert.ok(h.events.some(e=>e.title==='Breaking up'&&e.d===dayForStage(h,6.8)))
  const cache=new Map()
  const tex={...maps,shape(key,fn){
    if(!cache.has(key))cache.set(key,fn())
    return cache.get(key)
  }}
  const study=(t,plane=null)=>specimen(stage(t),tex,plane,true)
  const counts=[]
  let young,positions
  for(const t of [4,6,6.8,6.9,7,6.8]){
    const f=stage(t),o=study(t,cut)
    const fruit=o.tissues.filter(p=>p.mesh.name==='Fruit unit')
    const hairs=o.head.children.filter(p=>p.name==='Achene hairs')
    const tips=o.head.children.filter(p=>p.name==='Fruitlet bristles')
    assert.equal(tips.length,hairs.length)
    assert.equal(o.tissues.filter(p=>p.mesh.name==='Scale seed').length,fruit.length)
    assert.equal(o.head.getObjectByName('Fruit unit group')?.count??0,fruit.length)
    assert.equal(hairs.length>0,fruit.length>0)
    assert.ok(o.head.getObjectByName('Receptacle')&&o.head.getObjectByName('Pedicel'))
    assert.ok(!o.head.getObjectByName('Spine group'))
    if(t===4)young=tips[0].scale.x/f.width
    if(t===6)assert.ok(young>tips[0].scale.x/f.width)
    if(t===6.8){
      assert.ok(hairs.some(o=>o.scale.x>f.width))
      const roots=fruit.map(p=>p.mesh.position.toArray())
      if(positions)assert.deepEqual(roots,positions)
      positions=roots
    }
    counts.push(fruit.length)
    o.dispose()
  }
  assert.ok(h.seeds>500&&counts[0]===h.seeds&&counts[1]===h.seeds)
  assert.ok(counts[1]>counts[2]&&counts[2]>counts[3]&&counts[3]>0)
  assert.equal(counts[4],0)
  for(const g of cache.values())g.dispose()
})
test('Banksia opens each pair of woody valves in place and keeps the empty spike',async()=>{
  const h=await ripe(byKey('banksia'))
  const study=t=>specimen(sample(h,dayForStage(h,t)),maps,null,true)
  const bloom=study(1),closed=study(6),open=study(6.8),released=study(7)
  assert.ok(bloom.head.getObjectByName('Spent styles'))
  assert.ok(!bloom.head.getObjectByName('Petal 1'))
  assert.ok(!bloom.head.getObjectByName('Follicle lip group'))
  const lips=o=>o.tissues.filter(p=>p.mesh.name==='Follicle lip').map(p=>p.mesh)
  const roots=o=>lips(o).map(p=>p.position.toArray())
  assert.deepEqual(roots(closed),roots(open))
  assert.deepEqual(roots(open),roots(released))
  assert.notDeepEqual(lips(closed)[0].geometry.attributes.position.array,lips(open)[0].geometry.attributes.position.array)
  assert.equal(open.head.getObjectByName('Wing group').count,h.seeds)
  assert.ok(released.head.getObjectByName('Floret scars'))
  assert.ok(!released.head.getObjectByName('Spent styles'))
  assert.equal(released.head.getObjectByName('Socket lining group').count,h.seeds/2)
  for(const name of ['Wing','Scale seed','Seed separator'])assert.ok(!released.head.getObjectByName(name+' group'))
  for(const o of [bloom,closed,open,released])o.dispose()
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
      const valves={silkFloss:5,kapok:5,aspen:3,willow:2,euphrates:3,traveler:3}
      assert.equal(count('Valve'),valves[key])
      if(key!=='traveler')assert.equal(model.head.children.filter(o=>o.name==='Seed floss').length,stage<7?h.seeds:0)
      model.dispose()
    }
  }
})

test('Open stops keep the same seeds and cuts until the release day',async()=>{
  for(const [key,valves,contents] of [['chestnut',4,3],['beech',4,2],['lenga',2,1],['money',5,13],['bottle',2,6],['nutmeg',2,1]]){
    const h=await ripe(byKey(key))
    const day=dayForStage(h,h.openStage)
    assert.ok(h.ripe<day&&day<h.release)
    assert.ok(h.events.some(e=>e.d===day&&e.title.startsWith('Open with')))
    assert.equal(sample(h,h.ripe).opening,0)
    assert.equal(sample(h,day).opening,1)
    assert.equal(sample(h,day).attached,true)
    assert.equal(sample(h,day).released,false)
    const section=[cut,{rotation:67,tilt:31,depth:.05}]
    const at=(when,cuts=section)=>specimen(sample(h,when),maps,cuts,true)
    const names=o=>o.tissues.map(t=>t.mesh.name)
    const check=(o,n)=>{
      assert.equal(names(o).filter(x=>x==='Valve').length,valves)
      assert.equal(names(o).filter(x=>x==='Nut shell'||x==='Seed coat').length,n)
      assert.equal(names(o).filter(x=>x==='Kernel').length,n)
      assert.ok(!names(o).includes('Skin'))
    }
    const open=at(day),empty=at(h.release),clear=at(h.release,null),rewind=at(day)
    check(open,contents);check(empty,0);check(clear,0);check(rewind,contents)
    const strand=key==='chestnut'?'Burr needles':key==='beech'?'Cup bristles':key==='bottle'?'Follicle hairs':null
    if(strand){
      const fibers=o=>o.head.getObjectByName(strand)
      assert.ok(fibers(empty)&&fibers(clear))
      assert.deepEqual(fibers(open).geometry.attributes.position.array,fibers(rewind).geometry.attributes.position.array)
      assert.ok(!open.contact.includes(fibers(open)))
      assert.ok(fibers(open).geometry.drawRange.count<=fibers(open).geometry.index.count)
    }
    if(key==='beech')assert.ok(sample(h,h.release).attached)
    if(key==='lenga')assert.ok(!open.head.getObjectByName('Cup bristles'))
    for(const o of [open,empty,clear,rewind])o.dispose()
  }
})

test('A held opening is reserved for successful, naturally exposing studies',async()=>{
  for(const key of ['horse','macadamia','durian','sausage','baobab','whitebark','sandbox','kauri','lebanon','gala']){
    const h=await ripe(byKey(key))
    assert.equal(h.openStage,null,key)
    assert.equal(sample(h,dayForStage(h,6.8)).opening,0,key)
    if(['kauri','lebanon'].includes(key)){
      const release=specimen(sample(h,h.release),maps,cut,true)
      assert.ok(release.head.getObjectByName('Cone axis'))
      assert.ok(!release.head.getObjectByName('Cone scale group'))
      release.dispose()
    }
  }
  for(const key of ['beech','money','pine']){
    const h=await ripe(byKey(key))
    const failed=Array.from({length:60},(_,i)=>develop(h.v,h.c,individual(i+1))).find(x=>x.reason)
    assert.ok(failed)
    assert.equal(failed.openStage,null)
    assert.ok(!failed.events.some(e=>e.title.startsWith('Open with')))
  }
})

test('Every opening shortcut shows occupied chambers until release',async()=>{
  const exposing=extra.filter(v=>['valves','scales'].includes(v.profile.opening))
  for(const v of exposing){
    const h=await ripe(v)
    assert.equal(h.openStage,6.8,v.key)
    const open=sample(h,dayForStage(h,h.openStage))
    assert.equal(open.opening,1,v.key)
    assert.equal(open.released,false,v.key)
    const seeds=frame=>{
      const o=specimen(frame,maps,null,true)
      const n=o.tissues.filter(t=>['Scale seed','Nut shell','Seed coat'].includes(t.mesh.name)).length
      o.dispose()
      return n
    }
    assert.equal(seeds(open),h.seeds,v.key)
    assert.equal(seeds(sample(h,h.release)),0,v.key)
  }
})

test('Hinged surfaces, cell rinds and strands turn with their entire specimen',async()=>{
  for(const key of ['chestnut','sheoak','jackfruit','rambutan','palm']){
    const h=await ripe(byKey(key)),frame=sample(h,h.ripe)
    const study=specimen(frame,maps,null,true)
    const shot={study,frame,camera:new T.PerspectiveCamera(),target:study.center()}
    assert.equal(fruitMorph(shot,shot,1),undefined,key)
    study.dispose()
  }
})

test('Pod seeds fit within the closed wall and stay on their valve as it swings',async()=>{
  for(const key of ['traveler','money','jellyfish','joshua','jacaranda','thorn','ipe','judas']){
    const h=await ripe(byKey(key)),p=h.v.profile
    const seats=day=>{
      const f=sample(h,day),o=specimen(f,maps,null,true)
      const parts=name=>o.tissues.filter(t=>t.mesh.name===name).map(t=>t.mesh)
      const valves=parts('Valve')
      const points=parts(key==='traveler'?'Blue aril':'Seed coat').map((m,i)=>{
        const valve=valves[i%valves.length]
        valve.updateMatrix();m.updateMatrix()
        if(!f.opening){
          const pos=m.geometry.attributes.position,pt=new T.Vector3()
          for(let j=0;j<pos.count;j++){
            pt.fromBufferAttribute(pos,j).applyMatrix4(m.matrix)
            const y=2*pt.y/f.height
            const cx=.04*h.skew*y+(['beaded','flat'].includes(p.shape)?.12*(y*y-.5):0)
            const x=pt.x/f.width-cx,z=pt.z/(f.width*p.depth)
            const edge=contour(f,Math.atan2(z,x),y,true)
            assert.ok(Math.hypot(x,z)<Math.hypot(edge[0]-cx,edge[2]/p.depth),key+' seed breaks through the wall')
          }
        }
        return m.position.clone().applyMatrix4(valve.matrix.clone().invert())
      })
      o.dispose()
      return points
    }
    const closed=seats(h.ripe),open=seats(dayForStage(h,h.openStage))
    assert.equal(closed.length,h.seeds,key)
    open.forEach((point,i)=>assert.ok(point.distanceTo(closed[i])<1e-6,key+' detached from its valve'))
  }
})

test('Short fray stays on the surviving faces and out of stroke targets',async()=>{
  const angle={rotation:63,tilt:32,depth:.11}
  for(const key of ['palm','mango','jackfruit','baobab','sausage','chestnut','bottle','kapok']){
    const h=await ripe(byKey(key)),f=sample(h,h.ripe),radius=f.width/2
    const o=specimen(f,maps,[cut,angle],true)
    const tips=()=>o.head.children.filter(c=>c.name==='Cut fibers')
    const read=()=>tips().map(m=>Array.from(m.geometry.attributes.position.array))
    const start=read()
    assert.ok(start.length,key+' has cut fibers')
    for(const obj of tips()){
      assert.ok(!o.contact.includes(obj))
      assert.equal(obj.material.clippingPlanes.length,1)
      const pos=obj.geometry.getAttribute('position')
      for(let i=0;i<pos.count;i++){
        const pt=new T.Vector3().fromBufferAttribute(pos,i)
        const distance=[cut,angle].map(p=>direction(p).dot(pt)/radius-p.depth)
        assert.ok(Math.max(...distance)<.035,key+' fray length')
        if(i%9===0)assert.ok(Math.max(...distance)<.004,key+' roots remain on retained surfaces')
      }
    }
    o.moveCut({...angle,depth:-.12})
    o.moveCut(angle)
    assert.deepEqual(read(),start,key+' restores exact fray on both cuts')
    o.dispose()
  }
})

test('The first severed segment ends a curl even when its tip crosses back',async()=>{
  const {Fibers,trimFibers}=await import('../../src/render/fruitly/fibers.ts')
  const group=new Fibers(4),tint=new T.Color('#ffffff')
  group.strand(t=>new T.Vector3(t,0,Math.cos(t*2*Math.PI)),.02,tint,tint)
  const g=group.geometry(),mesh=new T.Mesh(g,new T.MeshStandardMaterial())
  const plane=new T.Plane(new T.Vector3(0,0,1),.01)
  const update=trimFibers(mesh,[plane])
  update()
  assert.equal(mesh.geometry.drawRange.count,g.index.count/2)
  plane.negate();update()
  assert.equal(mesh.geometry.drawRange.count,0)
  plane.constant=2;update()
  assert.equal(mesh.geometry.drawRange.count,g.index.count)
  assert.deepEqual(mesh.geometry.index.array,g.index.array)
  g.dispose();mesh.geometry.dispose();mesh.material.dispose()
})

test('Whole drops keep their contents and shed structures leave only their attachment',async()=>{
  for(const key of ['cassia','baobab','sausage','tamarind','horse','durian','guanacaste']){
    const h=await ripe(byKey(key))
    const layers=d=>{
      const o=specimen(sample(h,d),maps,cut,true)
      const names=o.tissues.filter(t=>t.layer<9).map(t=>t.mesh.name)
      o.dispose()
      return names
    }
    assert.deepEqual(layers(h.release),layers(h.ripe),key)
  }
  for(const key of ['gum','mountainAsh','bottlebrush','rainbow','ohia','pohutukawa']){
    const h=await ripe(byKey(key))
    for(const d of [h.ripe,dayForStage(h,6.8),h.release]){
      const o=specimen(sample(h,d),maps,cut,true)
      const count=name=>o.tissues.filter(t=>t.mesh.name===name).length
      assert.equal(count('Hard wall'),1)
      assert.ok(count('Valve')>=3)
      assert.equal(count('Seed coat'),d<h.release?h.seeds:0)
      o.dispose()
    }
  }
})

test('Detailed fibers and adjoining cells are consistent across close-up placements',async()=>{
  for(const [key,part] of [['rambutan','Recurved hairs'],['palm','Coir'],['chestnut','Burr needles'],['beech','Cup bristles'],['jackfruit','Skin'],['redhaven','Down']]){
    const h=await ripe(byKey(key)),f=sample(h,h.ripe)
    const a=specimen(f,maps,null,true),b=specimen(f,maps,null,'shoot',1,true)
    // Opening burrs have one batch on each moving valve.
    const parts=o=>o.head.getObjectsByProperty('name',part).map(m=>m.geometry)
    const first=parts(a),second=parts(b)
    assert.equal(first.length,second.length,key)
    assert.ok(first.reduce((n,g)=>n+g.getAttribute('position').count,0)>5000,key)
    for(const [i,g] of first.entries())for(const attr of ['position','color','normal']){
      const buf=g.getAttribute(attr).array
      assert.ok(buf.every(Number.isFinite),key+' '+attr)
      assert.deepEqual(buf,second[i].getAttribute(attr).array)
    }
    a.dispose();b.dispose()
  }
  const h=await ripe(byKey('fantasia')),o=specimen(sample(h,h.ripe),maps,null,true)
  assert.ok(!o.head.getObjectByName('Down'))
  o.dispose()
})

test('A tree grown as a selection can only carry its matching crop',()=>{
  const v=byKey('juglansRegia-sexton')
  const tree=generateTree({species:speciesId[v.kind],treeVariety:v.key,seed:42})
  assert.ok(orchardSites(tree,v,0).length)
  for(const other of ['juglansRegia-chandler','juglansRegia','caryaIllinoinensis-pawnee'])
    assert.throws(()=>orchardSites(tree,byKey(other),0),/Incompatible tree/)
})

test('Pecan shucks, walnut hulls and almond hulls open around a detailed nut',async()=>{
  for(const [key,n] of [['juglansRegia-chandler',2],['caryaIllinoinensis-pawnee',4],['caryaOvata',4],['prunusAmygdalus-mission',2]]){
    const h=await ripe(byKey(key))
    for(const t of [6,6.8,7]){
      const o=specimen(sample(h,dayForStage(h,t)),maps,cut,true)
      const count=name=>o.tissues.filter(x=>x.mesh.name===name).length
      assert.equal(count('Valve'),n,key)
      assert.equal(count('Nut shell'),t<7?1:0,key)
      assert.equal(count('Kernel'),t<7?1:0,key)
      if(t<7){
        const shell=o.head.getObjectByName('Nut shell')
        assert.ok(shell.geometry.attributes.position.count>7000,key)
        assert.ok(o.head.getObjectByName('Kernel · section'),key)
        assert.match(shell.material.customProgramCacheKey(),/NUT_COAT/,key)
      }
      o.dispose()
    }
  }
})

test('Citrus retains the section shader, pith depth, seed seats and juice sacs of each form',async()=>{
  const fills={}
  for(const key of ['citrusLimon','citrusMedica','citrusMaxima-hirado-buntan','citrusReticulata','citrusAustralasica',
    'citrusAurantiifolia','orange-cara-cara','orange-tarocco']){
    const h=await ripe(byKey(key)),f=sample(h,h.ripe),o=specimen(f,maps,cut,true)
    const parts=name=>o.tissues.filter(x=>x.mesh.name===name).map(x=>x.mesh)
    assert.match(parts('Skin')[0].material.customProgramCacheKey(),/ORANGE/,key)
    assert.equal(parts('Pith').length,1,key)
    assert.equal(parts('Segment').length,h.sectors,key)
    assert.equal(parts('Segment membrane').length,h.sectors,key)
    assert.equal(parts('Juice sacs').length,h.sectors,key)
    const seed=h.v.kind==='orange'?'Orange':'Citrus'
    assert.equal(parts(seed+' seed').length,h.seeds,key)
    assert.equal(parts(seed+' kernel').length,h.seeds,key)
    assert.equal(parts('Navel segment').length>0,key==='orange-cara-cara',key)
    fills[key]=parts('Citrus axis')[0].scale.x/f.width
    const faces=o.head.children.filter(m=>m.name==='Juice sacs · section')
    assert.ok(faces.some(m=>m.material.defines.JUICE&&m.material.defines.DETAIL),key)
    if(key==='citrusAustralasica'){
      const vesicles=parts('Juice sacs')[0].instanceMatrix.array
      assert.ok(vesicles.length>0)
      for(let j=0;j<vesicles.length;j+=16){
        assert.equal(vesicles[j],vesicles[j+5])
        assert.equal(vesicles[j],vesicles[j+10])
      }
    }
    o.dispose()
  }
  assert.ok(fills.citrusMedica<fills['citrusMaxima-hirado-buntan'])
  assert.ok(fills['citrusMaxima-hirado-buntan']<fills.citrusReticulata)
})

test('Loquat, pawpaw, star apple and persimmon use the documented seed arrangements',async()=>{
  for(const key of ['eriobotryaJaponica','asiminaTriloba','chrysophyllumCainito','diospyrosVirginiana']){
    const h=await ripe(byKey(key)),f=sample(h,h.ripe),o=specimen(f,maps,cut,true)
    const parts=name=>o.tissues.filter(x=>x.mesh.name===name).map(x=>x.mesh)
    const seeds=parts(key==='eriobotryaJaponica'?'Pip':'Seed coat')
    assert.equal(seeds.length,h.seeds,key)
    assert.equal(parts('Kernel').length,h.seeds,key)
    if(key==='eriobotryaJaponica')assert.ok(seeds.every(s=>s.scale.x>f.width*.23))
    if(key==='chrysophyllumCainito')assert.equal(parts('Seed chamber').length,h.seeds)
    if(key==='asiminaTriloba'){
      const sides=seeds.map(s=>Math.sign(s.position.x*Math.cos(h.phase)+s.position.z*Math.sin(h.phase)))
      assert.ok(sides.slice(1).every((side,i)=>side!==sides[i]))
    }else assert.ok(seeds.every(s=>s.position.y===0))
    o.dispose()
  }
})

test('New fruit uses the same close-up materials and cut detail as its original counterparts',async()=>{
  for(const [part,reference,...keys] of [
    ['Skin','gala','apple-honeycrisp','apple-fuji','pyrusPyrifolia'],
    ['Skin','regina','cherry-bing','cherry-stella','prunusCerasus'],
    ['Skin','redhaven','prunusArmeniaca','prunusMume'],
    ['Skin','navel','orange-cara-cara','orange-tarocco','citrusLimon','citrusMaxima'],
    ['Skin','fuyu','diospyrosVirginiana'],
    ['Skin','forari','annonaCherimola'],
    ['Skin','oak','quercusAlba'],
    ['Valve','chestnut','castaneaMollissima'],
    ['Cone scale','spruce','piceaSitchensis']
  ]){
    let program,vertices
    for(const key of [reference,...keys]){
      const v=byKey(key),h=await ripe(v),f=sample(h,h.ripe)
      const model=specimen(f,maps,cut,true)
      const mesh=model.tissues.find(t=>t.mesh.name===part).mesh
      const signature=mesh.material.customProgramCacheKey()
      if(key===reference){
        program=signature
        vertices=mesh.geometry.attributes.position.count
      }
      assert.equal(signature,program,key)
      assert.equal(mesh.geometry.attributes.position.count,vertices,key)
      if(part==='Skin'){
        assert.ok(mesh.material.map===maps.body.pigment,key)
      }
      const sections=model.head.children.filter(x=>x.name.endsWith(' · section'))
      assert.ok(sections.length>0,key)
      assert.ok(sections.every(x=>x.material.defines.DETAIL&&x.material.uniforms.cells.value===maps.cells),key)
      model.dispose()
    }
  }
})

test('Berry seeds follow the parent dimensions and fit inside distinct sectors',async()=>{
  const kinds=['syzygiumJambos','syzygiumCumini','syzygiumSamarangense','manilkaraZapota','lucumaCampechiana',
    'lucumaBifera','eugeniaUniflora','arengaPinnata','canangaOdorata','pimentaDioica','ilexOpaca',
    'madhucaLongifolia','lumaApiculata','cordylineAustralis','dracaenaDraco']
  for(const v of varieties.filter(v=>kinds.includes(v.kind))){
    const h=await ripe(v),f=sample(h,h.ripe),o=specimen(f,maps,{...cut,tilt:90},true)
    const seeds=o.tissues.filter(t=>t.mesh.name==='Seed coat').map(t=>t.mesh)
    assert.equal(seeds.length,h.seeds,v.key)
    assert.equal(o.head.children.filter(t=>t.name==='Kernel · section').length,h.seeds,v.key)
    const parent=catalog.find(p=>p.form===v.kind)
    for(const [i,seed] of seeds.entries()){
      assert.ok(Math.abs(seed.scale.y/f.height*v.width*v.aspect-parent.origin.mm)<1e-6,v.key)
      const positions=seed.geometry.getAttribute('position'),point=new T.Vector3()
      seed.updateMatrix()
      for(let j=0;j<positions.count;j++){
        point.fromBufferAttribute(positions,j).applyMatrix4(seed.matrix)
        const x=point.x/f.width,y=point.y/f.height,z=point.z/f.width,a=Math.atan2(z,x)
        const edge=contour(f,a,2*y,true)
        assert.ok(Math.hypot(x,z)<Math.hypot(edge[0],edge[2]),v.key+' inside peel')
        if(h.seeds>1){
          const angle=a-h.phase-i*2*Math.PI/h.seeds
          assert.ok(Math.cos(angle)>Math.cos(Math.PI/h.seeds),v.key+' separate seed seats')
        }
      }
    }
    o.dispose()
  }
})

test('A red maple pair shares a stalk and keeps two independent slot histories on rewind',async()=>{
  for(const seed of [31,42,1]){
    const m=generateTree({species:'acer-rubrum',seed})
    const {h,tree}=await treeStudy(m)
    const sites=orchardSites(m,h.v,0),sibling=sites[tree.member+1]
    const recipe={version,weatherVersion,variety:h.v.key,individual:h.p,season:h.c.s,position:6,tree,cut,align:'stage',secondCycle:false}
    const restored=await studyOnTree(m,replayQuery([recipe]))
    for(const history of [h,restored.h]){
      const attached=specimen(sample(history,h.ripe),maps,cut,'shoot')
      const count=seed===42?1:2
      const wings=attached.tissues.filter(t=>t.mesh.name==='Wing')
      assert.equal(wings.length,count)
      assert.equal(attached.tissues.filter(t=>t.mesh.name==='Kernel').length,count)
      assert.deepEqual(wings.map(t=>t.mesh.userData.individual),[h.p.seed,sibling.individual.seed].slice(0,count))
      if(count===2)assert.ok(wings[0].mesh.position.x*wings[1].mesh.position.x<0)
      const free=specimen(withRelease(sample(history,h.release),1),maps,null,true)
      assert.equal(free.tissues.filter(t=>t.mesh.name==='Wing').length,1)
      const back=specimen(sample(history,h.ripe),maps,cut,'shoot')
      assert.deepEqual(back.tissues.map(t=>t.mesh.position),attached.tissues.map(t=>t.mesh.position))
      attached.dispose();free.dispose();back.dispose()
    }
  }
})

test('Bur oak has projecting, tapered scales on the surviving rim',async()=>{
  const h=await ripe(byKey('quercusMacrocarpa'))
  for(const day of [h.ripe,h.release]){
    const f=sample(h,day),o=specimen(f,maps,cut,false,1,true)
    const fringe=o.tissues.filter(t=>t.mesh.name==='Rim scale')
    assert.ok(fringe.length>=24)
    for(const {mesh} of fringe){
      mesh.updateMatrix()
      const bounds=new T.Box3().setFromBufferAttribute(mesh.geometry.attributes.position).applyMatrix4(mesh.matrix)
      assert.ok(bounds.min.y<.12*f.height)
      assert.ok(Math.hypot(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z)>.1*f.width)
    }
    o.dispose()
  }
})

test('American persimmon carries four exposed lobes from the socket over the shoulder',async()=>{
  const h=await ripe(byKey('diospyrosVirginiana'))
  for(const stage of [3,4.5,6]){
    const f=sample(h,dayForStage(h,stage)),o=specimen(f,maps,cut,true)
    const lobes=o.tissues.filter(t=>t.mesh.name==='Calyx lobe')
    assert.equal(lobes.length,4)
    for(const {mesh} of lobes){
      mesh.updateMatrix()
      const points=mesh.geometry.attributes.position
      const vertices=Array.from({length:points.count},(_,i)=>new T.Vector3().fromBufferAttribute(points,i).applyMatrix4(mesh.matrix))
      assert.ok(vertices.some(v=>v.y>=.5*f.height&&Math.hypot(v.x,v.z)<.1*f.width))
      assert.ok(vertices.some(v=>Math.hypot(v.x,v.z)>.31*f.width&&v.y>.36*f.height))
    }
    o.dispose()
  }
})

test('Large-leaf mangrove flowers expose a red tube and twelve calyx points around the petals',async()=>{
  const h=await ripe(byKey('bruguieraGymnorhiza'))
  const o=specimen(sample(h,h.bloom),maps,null,true)
  const cup=o.head.getObjectByName('Calyx tube')
  assert.ok(cup&&cup.material.color.r>cup.material.color.g)
  assert.equal(o.head.children.filter(x=>x.name==='Calyx point').length,12)
  assert.equal(o.head.children.filter(x=>x.name.startsWith('Petal ')).length,12)
  o.dispose()
  const fruit=specimen(sample(h,h.ripe),maps,cut,true)
  const sprout=fruit.head.getObjectByName('Propagule')
  assert.ok(sprout.position.y+sprout.scale.y/2>-.5*sample(h,h.ripe).height)
  fruit.dispose()
})

test('Pawpaw seeds are oblong, thin and separated in both rows and after release',async()=>{
  const h=await ripe(byKey('asiminaTriloba'))
  const ripeFrame=sample(h,h.ripe)
  for(const depth of [0,.04]){
    const o=specimen(ripeFrame,maps,{...cut,depth},true)
    const seeds=o.tissues.filter(t=>t.mesh.name==='Seed coat').map(t=>t.mesh)
    for(const [i,s] of seeds.entries()){
      const [thin,wide,long]=s.scale.toArray().sort((a,b)=>a-b)
      assert.ok(long>1.65*wide&&thin<.6*wide)
      if(i>=2)assert.ok(s.position.y-seeds[i-2].position.y>s.scale.y)
    }
    assert.equal(seeds.length,h.seeds)
    assert.equal(o.head.children.filter(m=>m.name==='Seed coat · section').length,h.seeds)
    o.dispose()
  }
  const flight=specimen(withRelease(sample(h,h.release),1),maps,null,true)
  const coat=flight.freed.chosen.mesh
  assert.ok(coat.scale.y>1.65*coat.scale.x&&coat.scale.z<.6*coat.scale.x)
  flight.dispose()
})
