import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3 as V,InstancedBufferGeometry} from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {catalog,generateTree,toCSV,toJSON} from '../src/engine/index.js'
import {Blade,contact,gust,prevailing,Springs,bladeBudget,tipWave} from '../src/render/wind.js'
import {plant,bakeWood} from '../src/render/plants.js'
import {woodPoint} from '../src/render/attachment.js'

const traits=catalog[2].foliage
const blade=(id=0,z=0)=>new Blade(id,.31,traits).orient(new V(0,0,z),new V(0,1,0),new V(.5,0,0))

test('wind follows the seeded direction, keeps forks together and subsides at the petiole',()=>{
  for(const seed of [42,179]){
    const model=generateTree({species:'quercus-robur',seed}),s=model.sample({maturity:1})
    const limb=model.axes.find(b=>b.kind==='branch'&&b.order===1&&b.shed>1)!
    const joint=4*(model.axes[limb.parent].offset+limb.site)
    const tip=4*(limb.offset+limb.path.length-1)
    const mean=new V(),rest=new V().fromArray(s.centers,tip)
    for(let i=0;i<360;i++){
      const t=i/30
      assert.deepEqual(woodPoint(new V(),s,0,t,1),new V().fromArray(s.centers))
      assert.deepEqual(woodPoint(new V(),s,joint,t,1),woodPoint(new V(),s,4*limb.offset,t,1))
      mean.add(woodPoint(new V(),s,tip,t,1).sub(rest))
      assert.equal(Math.abs(tipWave(t,0,.52,8,1)),0)
      assert.ok(Math.abs(tipWave(t,1,.52,8,.1))<=Math.abs(tipWave(t,1,.52,8,1)))
    }
    assert.ok(mean.normalize().dot(prevailing(seed))>.94)
    assert.deepEqual(woodPoint(new V(),s,tip,2,0),rest)
  }
})

test('fixed step springs travel with the gust and return to rest',()=>{
  const direction=prevailing(42)
  assert.notDeepEqual(direction,prevailing(43))
  assert.notEqual(gust(new V(),1,direction),gust(direction,1,direction))
  function pose(fps:number){
    const springs=new Springs(),leaf=blade()
    springs.blades.set(0,leaf)
    for(let i=0;i<=2*fps;i++)springs.advance(i/fps,1,direction)
    const result=leaf.q.slice()
    assert.ok(result.some(x=>Math.abs(x)>.001))
    for(let i=1;i<=6*fps;i++)springs.advance(2+i/fps,0,direction)
    assert.ok(leaf.q.every(x=>Math.abs(x)<1e-6))
    return result
  }
  assert.deepEqual(pose(30),pose(60))
  assert.deepEqual(pose(60),pose(120))
})
test('contact separates overlapping blades without pulling their bases loose',()=>{
  const a=blade(),b=blade(1,.012)
  for(const leaf of [a,b]){leaf.weight=1;leaf.sample()}
  const gap=a.points[0].distanceTo(b.points[0])
  assert.ok(contact(a,b))
  a.sample();b.sample()
  assert.ok(a.points[0].distanceTo(b.points[0])>gap)
  assert.deepEqual(b.base,new V(0,0,.012))
  b.base.z=5;b.sample();assert.equal(contact(a,b),false)
})
test('motion budgets, moving attachments, transitions, seeks and static exports',async t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(512,512)},configurable:true})
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'document',prior);else Reflect.deleteProperty(globalThis,'document')})
  for(const [i,compact] of [false,true].entries()){
    const m=generateTree({species:i?'plumeria-rubra':'ficus-lyrata'})
    const tree=plant(m,compact),s=m.sample({maturity:1}),json=toJSON(s),csv=toCSV(s)
    const {motion}=tree,g=tree.pieces[1].geometry as InstancedBufferGeometry
    const focus=new V(0,s.height*.74,0),site=g.getAttribute('site')
    for(let n=0;n<=30;n++)motion.update(s,focus,n/60,1,-1)
    assert.ok(motion.blades.size>1&&motion.blades.size<=bladeBudget(compact))
    const first=Array.from(motion.blades.values())
    for(const b of first){
      const k=4*site.getX(b.index)
      const basis=woodPoint(new V(),s,k-4,.5,1).lerp(woodPoint(new V(),s,k,.5,1),site.getY(b.index))
      assert.ok(b.base.distanceTo(basis)<1e-8)
    }
    focus.x+=s.height
    motion.update(s,focus,31/60,1,-1)
    assert.ok(first.some(b=>!b.wanted&&b.weight>0&&b.weight<1))
    for(let n=32;n<64;n++)motion.update(s,focus,n/60,1,-1)
    assert.ok(first.some(b=>!motion.blades.has(b.index)))
    motion.update(s,focus,.2,1,-1)
    assert.ok([...motion.blades.values()].every(b=>b.weight===0))
    motion.update(s,focus,.21,0,-1)
    assert.equal(motion.blades.size,0)
    assert.ok(g.getAttribute('detail').array.every(x=>x===0))
    const wood=tree.pieces[0].geometry,still=bakeWood(wood,s),moving=bakeWood(wood,s,-1,1,1)
    assert.notDeepEqual(still.attributes.position.array,moving.attributes.position.array)
    assert.equal(toJSON(s),json);assert.equal(toCSV(s),csv)
    still.dispose();moving.dispose();tree.dispose()
  }
})
test('juvenile foliage competes for one adjustable contact budget and resets at maturity',t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(512,512)},configurable:true})
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'document',prior);else Reflect.deleteProperty(globalThis,'document')})
  const m=generateTree({species:'pseudopanax-crassifolius'})
  const tree=plant(m,true)
  try{
    // The two horoeka cohorts omit different portions of the stem.
    // There must be no unused capacity exposed as zero-filled instances.
    for(const piece of tree.pieces.slice(1)){
      const g=piece.geometry as InstancedBufferGeometry,site=g.getAttribute('site')
      for(const name of ['site','bladeX','bladeY','instanceInfo','tint','air','detail'])
        assert.equal(g.getAttribute(name).count,g.instanceCount,name)
      for(let i=0;i<site.count;i++)assert.ok(site.getX(i)>0)
    }
    const adult=tree.pieces[1].geometry.getAttribute('site').count
    const first=m.sample({maturity:.3}),last=m.sample({maturity:1})
    const center=new V(0,first.height,0)
    tree.update(first,0,true,1,-1,-1)
    for(let i=0;i<35;i++)tree.motion.update(first,center,i/60,1,-1)
    assert.ok([...tree.motion.blades.keys()].some(i=>i>=adult))
    assert.ok(tree.motion.blades.size<=24)
    for(let i=35;i<80;i++)tree.motion.update(first,center,i/60,1,-1,6)
    assert.ok(tree.motion.blades.size<=6)
    tree.update(last,1.4,true,1,-1,-1)
    tree.motion.update(last,center,1.4,1,-1)
    assert.ok([...tree.motion.blades.keys()].every(i=>i<adult))
    assert.ok(tree.pieces[2].geometry.getAttribute('detail').array.every(x=>x===0))
    const canopy=tree.pieces[1],site=canopy.geometry.getAttribute('site')
    const reads=t.mock.method(site,'getZ')
    tree.motion.update(last,center,1.6,1,-1)
    assert.ok(reads.mock.callCount()<adult,'a steady breeze should only revisit active blades')
    reads.mock.restore()
    assert.ok([...tree.motion.blades.values()].some(b=>b.weight>0))
    canopy.visible=false
    for(let i=0;i<2;i++)tree.motion.update(last,center,1.8+i*.2,1,-1)
    assert.equal(tree.motion.blades.size,0)
    canopy.visible=true
    tree.motion.update(last,center,2.2,1,-1)
    assert.equal(tree.motion.blades.size,bladeBudget(true))
  }finally{tree.dispose()}
})
