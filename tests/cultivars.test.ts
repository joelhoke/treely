import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import test from 'node:test'
import {catalog,cultivars,cultivarsFor,generateTree,getSpecies,toJSON,toCSV} from '../src/engine/index.js'
import {newCultivars} from '../src/engine/cultivarData.js'
import {availableYears,climate,develop,individual,legacyVarieties,locations,prepareWeather,speciesId,varieties} from '../src/engine/fruitly/index.js'
import {focusedMember,orchardSites} from '../src/engine/fruitly/crop.js'

const byKey=(key:string)=>varieties.find(v=>v.key===key)!
const select=(key:string,seed=42)=>generateTree({species:speciesId[byKey(key).kind],treeVariety:key,seed})

test('tree and cultivar counts exclude generic Fruitly studies',()=>{
  const named=varieties.filter(v=>v.studyKind==='cultivar')
  assert.equal(catalog.length,408)
  assert.equal(cultivars.length,97)
  assert.equal(newCultivars.length,80)
  assert.equal(new Set(newCultivars.map(c=>c.kind)).size,40)
  assert.equal(named.length,97)
  assert.equal(catalog.length+named.length,505)
  assert.equal(varieties.filter(v=>v.studyKind==='species').length,398)
  assert.equal(new Set(varieties.map(v=>v.key)).size,varieties.length)
  assert.equal(new Set(cultivars.map(c=>c.key)).size,cultivars.length)
  assert.deepEqual(new Set(named.map(v=>v.key)),new Set(cultivars.map(c=>c.key)))
  const parents=new Set(catalog.map(p=>p.form))
  for(const c of cultivars){
    assert.ok(parents.has(c.kind),c.key)
    assert.ok(cultivarsFor(c.kind).includes(c),c.key)
    assert.equal(byKey(c.key).kind,c.kind)
    assert.equal(byKey(c.key).name,c.name)
    assert.equal(new URL(c.source).protocol,'https:')
    if(c.habit?.source)assert.equal(new URL(c.habit.source).protocol,'https:')
  }
  for(const v of varieties.filter(v=>v.studyKind==='species'))assert.equal(v.key,v.kind)
})

test('the original 17 keep their historical branch addresses and harvest outcomes',async()=>{
  // Derived from the pre-expansion 160-tree library at seed 42. A change
  // to the original donor pool or a selected-by-default habit breaks replay.
  const rows=[]
  for(const v of varieties.slice(0,167).filter(v=>v.studyKind==='cultivar')){
    const tree=generateTree({species:speciesId[v.kind],seed:42})
    const sites=orchardSites(tree,v,0)
    const focus=sites[focusedMember(tree,sites)]
    const place=locations(v.kind)[0]
    await prepareWeather(v)
    const year=availableYears(v,place)[0]
    const h=develop(v,climate(v,{place,year,weatherSeed:null}),individual(42))
    rows.push([v.key,focus.site.branch,focus.site.site,focus.individual.seed,sites.length,h.bloom,h.ripe,h.end,h.reason,h.seeds,h.overlap])
  }
  assert.equal(rows.length,17)
  assert.ok(legacyVarieties.every(v=>byKey(v.key)===v))
  assert.equal(createHash('sha256').update(JSON.stringify(rows)).digest('hex'),'de599d0d04018413e4cef705b4f749b19fa8e13e3dbc9e6bf98e2964091d5a96')
})

test('selected tree, display and study agree without modifying a shared profile',()=>{
  for(const v of varieties.filter(v=>v.studyKind==='cultivar')){
    const parent=getSpecies(speciesId[v.kind])
    const before=JSON.stringify(parent)
    const model=select(v.key),p=model.species
    assert.equal(p.treeVariety,v.key)
    assert.equal(model.treeVariety,v.key)
    assert.equal(p.params.Cultivar.value,v.name)
    assert.equal(p.display?.fruitColor,v.skin,v.key)
    assert.equal(p.display?.color,v.flower,v.key)
    assert.ok(Math.abs(p.display!.fruitWidth*1000-v.width)<1e-6,v.key)
    assert.ok(Math.abs(p.display!.fruitLength*1000-v.width*v.aspect)<1e-6,v.key)
    assert.equal(p.survey,parent.survey)
    assert.ok(p.refs.some(r=>r[1]===v.source))
    const sites=orchardSites(model,v,0)
    const focus=sites[focusedMember(model,sites)]
    assert.ok(focus&&model.axes[focus.site.branch],v.key)
    assert.equal(JSON.stringify(parent),before,v.key)
  }
})

test('only an explicit cultivar may change a recipe and the tree must match',()=>{
  const recipe={species:'malus-domestica',seed:179,maturity:.72,season:.62}
  const old=generateTree(recipe),tree=select('gala',179)
  const record=JSON.parse(toJSON(tree.sample(recipe)))
  assert.equal(record.treeVariety,'gala')
  assert.equal(record.profile.treeVariety,'gala')
  assert.deepEqual(generateTree(record).sample(record).centers,tree.sample(recipe).centers)
  assert.ok(!('treeVariety' in JSON.parse(toJSON(old.sample(recipe)))))
  assert.equal(toCSV(old.sample(recipe)).split('\r\n')[0],toCSV(tree.sample(recipe)).split('\r\n')[0])
  assert.equal(old.species,getSpecies(recipe.species))
  assert.throws(()=>generateTree({...recipe,treeVariety:'rainier'}),RangeError)
  assert.throws(()=>generateTree({...recipe,treeVariety:'apple'}),RangeError)
  assert.throws(()=>generateTree({...recipe,treeVariety:''}),RangeError)
})

test('architecture, seasonal foliage, bracts and fruit characteristics remain independent',()=>{
  for(const seed of [42,179]){
    const bourbon=select('coffee-bourbon',seed),caturra=select('coffee-caturra',seed)
    assert.ok(caturra.sample({maturity:1}).height<.8*bourbon.sample({maturity:1}).height)
    const red=select('japanese-bloodgood',seed).species,coral=select('japanese-sango-kaku',seed).species
    assert.notDeepEqual(red.colors,coral.colors)
    assert.notDeepEqual(red.habit?.autumn,coral.habit?.autumn)
    assert.ok(coral.habit?.twig&&coral.leafLength<red.leafLength)
    assert.notEqual(select('dogwood-cherokee-chief',seed).species.display!.color,
      select('dogwood-cherokee-princess',seed).species.display!.color)
    assert.notEqual(byKey('psidiumGuajava-homestead').flesh,byKey('psidiumGuajava-supreme').flesh)
    const a=select('juglansRegia-chandler',seed),b=select('juglansRegia-sexton',seed)
    assert.ok(a.species.count<b.species.count)
    assert.ok(a.species.display!.fruitLength/a.species.display!.fruitWidth>
      b.species.display!.fruitLength/b.species.display!.fruitWidth)
    const forks=(tree:typeof a)=>{
      const seen=new Set<number>()
      return tree.axes.filter(branch=>{
        if(branch.order!==2||branch.site!==tree.axes[branch.parent].path.length-1)return false
        if(seen.has(branch.parent))return true
        seen.add(branch.parent)
        return false
      }).length
    }
    assert.ok(forks(b)>forks(a))
  }
})

test('a new study inherits its species profile and never a sibling selection',()=>{
  for(const key of ['peach-elberta','avocado-bacon','persimmon-jiro','persimmon-saijo']){
    const row=byKey(key),p=getSpecies(speciesId[row.kind])
    assert.deepEqual(row.profile!.sources.slice(1),p.refs.slice(0,3),key)
    assert.deepEqual(row.profile!.sources[0],[row.name,row.source],key)
  }
  assert.equal(byKey('persimmon-jiro').profile!.shape,'ribbed')
  assert.equal(byKey('persimmon-saijo').profile!.shape,'heart')
  const m=select('apple-fuji')
  assert.throws(()=>orchardSites(m,byKey('apple-honeycrisp'),0),RangeError)
  assert.throws(()=>orchardSites(m,byKey('cherry-bing'),0),RangeError)
})

test('the seedless navels and the original self-exclusion rule survive recipe copies',async()=>{
  for(const key of ['navel','orange-cara-cara','regina','gala']){
    const v=byKey(key)
    await prepareWeather(v)
    const place=locations(v.kind)[0],year=availableYears(v,place)[0]
    const data=climate(v,{place,year,weatherSeed:null})
    let set=0
    for(let seed=0;seed<30;seed++){
      const a=develop(v,data,individual(seed)),b=develop({...v},data,individual(seed))
      assert.equal(a.overlap,b.overlap,key)
      assert.equal(a.seeds,b.seeds,key)
      if(a.reason===null)set++
      if(v.fertility==='seedless')assert.equal(a.seeds,0,key)
    }
    if(key==='navel'||key==='orange-cara-cara'){
      assert.equal(v.fertility,'seedless')
      assert.ok(set>0,key)
    }
  }
})
