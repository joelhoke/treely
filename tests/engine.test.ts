import assert from 'node:assert/strict'
import test from 'node:test'
import { catalog, registry, generateTree, measure, measurements, toCSV, toJSON } from '../src/engine/index.js'

test('Registry contains distinct taxa with sourced trait records and local data fits',()=>{
  assert.equal(new Set(catalog.map(p=>p.id)).size,registry.length)
  assert.equal(catalog[0].survey.n,3159)
  assert.equal(catalog[2].survey.n,4840)
  for(const p of catalog){
    assert.ok(p.refs.length>=5)
    assert.ok(Object.values(p.params).every(v=>v.source&&v.evidence&&v.unit!==undefined))
    assert.equal(!!p.survey.crown,p.survey.n>=25)
  }
})
test('each profile and JSON round trip carries a unique, concise, cited fact',()=>{
  const seen=new Set<string>()
  for(const p of catalog){
    const {text,sourceTitle,sourceUrl}=p.funFact
    assert.ok(text.trim()&&text.trim().split(/\s+/).length<35,p.id)
    assert.ok(!seen.has(text)&&!p.description.includes(text)&&!p.origin.description.includes(text),p.id)
    seen.add(text)
    assert.ok(sourceTitle.trim()&&new URL(sourceUrl).protocol==='https:',p.id)
    const recipe=JSON.parse(toJSON(generateTree({species:p.id}).sample({maturity:0})))
    assert.deepEqual(recipe.profile.funFact,p.funFact)
    assert.deepEqual(generateTree(recipe).species.funFact,p.funFact)
  }
})
test('invalid inputs are rejected',()=>{
  for(const seed of [NaN,-1,1.2,2**32])assert.throws(()=>generateTree({species:catalog[0].id,seed}),RangeError)
  assert.throws(()=>generateTree({species:'missing'}),RangeError)
  const model=generateTree({species:catalog[0].id})
  for(const maturity of [-1,1.1,NaN])assert.throws(()=>model.sample({maturity}),RangeError)
})
test('specimens are deterministic, seekable and seed dependent',()=>{
  for(const p of catalog){
    const a=generateTree({species:p.id,seed:0}), b=generateTree({species:p.id,seed:0})
    const x=a.sample({maturity:.62})
    a.sample({maturity:1})
    assert.deepEqual(x.centers,b.sample({maturity:.62}).centers)
    assert.deepEqual(x.centers,a.sample({maturity:.62}).centers)
    assert.notEqual(x.height,generateTree({species:p.id,seed:124}).sample({maturity:.62}).height)
  }
})
test('the seed-42 stone pine preserves its last permanent shoot and supporting forks',()=>{
  // Pin a saved specimen across generator changes, including random draw
  // order, interpolated attachment sites and the radius contributed by each fork.
  const {axes,points}=generateTree({species:'pinus-pinea',seed:42})
  assert.deepEqual([axes.length,points],[2943,14294])
  const shoot=axes[2464]
  const rounded=(v:number)=>Number(v.toFixed(9))
  assert.deepEqual(shoot.path[1].map(rounded),[-.076904306,15.306686121,-4.604787177])
  assert.equal(rounded(shoot.buds.at(-1)!),.979229308)
  const forks=[]
  for(let b=shoot;b.parent>=0;b=axes[b.parent])forks.push([b.parent,b.site,rounded(b.radius[0])])
  assert.deepEqual(forks,[
    [770,5,.00025938],[318,10,.002391621],[227,27,.016929621],[0,40,.073911617]
  ])
})
test('topological ordering, event order, and all branch attachments across stages',()=>{
  for(const p of catalog)for(const seed of [42,57,4294967295]){
    const m=generateTree({species:p.id,seed})
    for(const b of m.axes){
      assert.ok(b.parent<b.id)
      assert.equal(b.kind==='stem',b.parent===-1)
      assert.ok(b.duration>0&&b.buds.at(-1)!+b.duration<=1.000001)
      if(b.parent>=0){
        const parent=m.axes[b.parent]
        assert.equal(parent.order+1,b.order)
        assert.ok(b.buds[0]>=parent.buds[b.site])
        assert.ok(b.shed<=parent.shed)
      }
    }
    for(const maturity of [0,.08,.25,.4,.65,.81,.92,1]){
      const s=m.sample({maturity}),c=s.centers
      assert.ok(c.every(Number.isFinite))
      assert.ok(s.height>=0&&s.spread>=0)
      if(maturity<=.135)assert.equal(s.active,0)
      else assert.ok(s.height>0&&s.active>0)
      assert.equal(s.dbh===null,m.axes[0].path.every((_,j)=>c[4*j+1]<=1.3))
      for(const b of m.axes)if(b.parent>=0&&c[b.offset*4+3]>0){
        const root=m.axes[b.parent]
        const i=(root.offset+b.site)*4,j=b.offset*4
        assert.ok(c[i+3]>0,p.name+' orphan #'+b.id)
        assert.ok(c[i]===c[j]&&c[i+1]===c[j+1]&&c[i+2]===c[j+2])
      }
    }
    const end=m.sample({maturity:1})
    assert.ok(end.height/p.height>.72&&end.height/p.height<1.4,p.name+' height')
    assert.ok(end.spread/p.width>.53&&end.spread/p.width<1.68,p.name+' spread')
    assert.ok(Math.abs(end.dbh!/p.diameter-1)<.12,p.name+' diameter')
  }
})
test('growth stays continuous and retains species-specific traits',()=>{
  for(const p of catalog.slice(0,5)){
    const m=generateTree({species:p.id})
    let prev=m.sample({maturity:0})
    for(let i=1;i<=200;i++){
      const s=m.sample({maturity:i/200})
      assert.ok(Math.abs(s.height-prev.height)<.085*p.height,p.name+' height jump '+i)
      assert.ok(Math.abs(s.spread-prev.spread)<.1*p.width,p.name+' spread jump '+i)
      prev=s
    }
    const primary=m.axes.filter(b=>b.order===1&&b.shed>1&&b.kind!=='root')
    if(p.form==='palm')assert.ok(primary.length===28&&primary.every(b=>b.kind==='frond'))
    if(p.form==='maple')for(let j=0;j<primary.length;j+=2) assert.equal(primary[j].site,primary[j+1].site)
    if(p.form==='pine')assert.ok(prev.spread>prev.height)
    if(p.form==='sequoia')assert.ok(prev.height>prev.spread*2)
    assert.ok(measure(prev,m.axes[0]).length_m>0)
  }
})
test('CSV and JSON reproduce active axes and the seeded tree',()=>{
  const s=generateTree({species:'pinus-pinea',seed:4294967295}).sample({maturity:.75})
  const json=JSON.parse(toJSON(s)),csv=toCSV(s).trim().split('\r\n')
  assert.equal(json.seed,4294967295)
  assert.equal(csv.length-1,json.branches.length)
  assert.equal(measurements(s).length,s.active)
  assert.deepEqual(generateTree(json).sample(json).centers,s.centers)
  assert.ok(csv.every(row=>row.split(',').length===csv[0].split(',').length))
})
