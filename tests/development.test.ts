import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog,generateTree,measure,seasonStops,seasonTransition,phenology,fullLeaf,toJSON,toCSV} from '../src/engine/index.js'

test('dispersal units precede the woody graph and length is in metres',()=>{
  for(const p of catalog){
    const plant=generateTree({species:p.id,seed:11})
    const start=plant.sample({maturity:0}),shoot=plant.sample({maturity:.128})
    assert.equal(start.active,0)
    assert.equal(start.dbh,null)
    assert.equal(start.seedling.length,p.origin.mm*.001)
    assert.equal(start.seedling.root,0)
    assert.equal(start.seedling.open,0)
    assert.equal(start.seedling.rise,0)
    assert.ok(shoot.seedling.open>0&&shoot.height>0)
    assert.equal(shoot.active,0)
    assert.equal(toCSV(start).trim().split('\n').length,1)
    const json=JSON.parse(toJSON(start))
    assert.equal(json.branches.length,0)
    assert.equal(json.seedling.route,p.origin.route)
    assert.ok(plant.sample({maturity:.225}).active>0)
  }
  assert.equal(catalog[0].origin.cotyledons,10)
  assert.equal(catalog[8].origin.route,'retained')
  assert.equal(catalog[19].origin.route,'propagule')
})

test('season and developmental stage are independent and reproduce on import',()=>{
  const counts:Record<string,number>={}
  for(const p of catalog){
    const kind=phenology(p.form)
    counts[kind]=(counts[kind]??0)+1
    const tree=generateTree({species:p.id,seed:42})
    for(const maturity of [.29,.54,1]){
      const held=tree.sample({maturity})
      assert.equal(held.season,fullLeaf)
      const labels=new Set()
      for(const season of seasonStops){
        const s=tree.sample({maturity,season})
        assert.deepEqual(s.centers,held.centers)
        assert.deepEqual([s.height,s.spread,s.dbh],[held.height,held.spread,held.dbh])
        labels.add(s.seasonName)
      }
      assert.equal(labels.size,kind==='evergreen'?1:4)
    }
  }
  assert.deepEqual(counts,{evergreen:53,temperate:129,seasonal:60,exchange:1,flowering:164,reverse:1})
  const tree=generateTree({species:'quercus-robur',seed:31})
  const s=tree.sample({maturity:.567,season:.947})
  const recipe=JSON.parse(toJSON(s))
  assert.equal(generateTree(recipe).sample(recipe).seasonName,'Winter')
  assert.equal(toCSV(s).split('\n')[1].split(',')[4],String(s.season))
  for(const season of [NaN,-1,1.4])assert.throws(()=>tree.sample({maturity:1,season}),RangeError)
})

test('season changes are smooth, interruptible and pass through spring after winter',()=>{
  for(const from of seasonStops)for(const to of seasonStops){
    const t=seasonTransition(from,to)
    assert.equal(t.at(0),from)
    assert.equal(t.at(t.duration),to)
    let prev:number=from
    for(let i=1;i<=120;i++){
      const v=t.at(t.duration*i/120)
      assert.ok(v>=0&&v<1)
      assert.ok(Math.min(Math.abs(v-prev),1-Math.abs(v-prev))<.012)
      if(from>.9)assert.ok(v>=prev||prev>.98)
      prev=v
    }
    const at=t.at(t.duration*.64)
    assert.equal(seasonTransition(at,fullLeaf).at(0),at)
  }
})

test('shed branches retain their length at release and fall reproducibly',()=>{
  for(const species of ['quercus-robur','pinus-pinea','cocos-nucifera']){
    const tree=generateTree({species})
    const branch=tree.axes.find(b=>b.order===1&&b.shed>.32&&b.shed<.78&&b.shed>b.buds.at(-1)!+b.duration)
    assert.ok(branch,species)
    const at=(offset:number)=>tree.sample({maturity:.135+.865*(branch.shed+offset)})
    const earlier=measure(at(-.03),branch),before=measure(at(-.00001),branch)
    assert.ok(before.length_m>=earlier.length_m*.999&&before.length_m>0)
    const after=at(.00001)
    assert.equal(after.centers[branch.offset*4+3],0)
    const fall=after.debris.find(b=>b.id===branch.id)
    assert.ok(fall?.airborne)
    let length=0
    for(let i=4;i<fall.points.length;i+=4){
      const c=fall.points
      length+=Math.hypot(c[i]-c[i-4],c[i+1]-c[i-3],c[i+2]-c[i-2])
    }
    assert.ok(Math.abs(length-before.length_m)/before.length_m<.002)
    const landed=at(.076).debris.find(b=>b.id===branch.id)
    assert.ok(landed&&!landed.airborne&&landed.points[1]<fall.points[1])
    assert.deepEqual(after.debris,at(.00001).debris)
    assert.ok(!at(.17).debris.some(b=>b.id===branch.id))
  }
})
