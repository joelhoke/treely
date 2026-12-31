import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import * as T from 'three'
import {catalog,generateTree,hasFlight,replayTiming} from '../src/engine/index.js'
import {playbackProgress,playbackSeconds} from '../src/lifecycle.js'
import {bladeAt,bakeWood,plant} from '../src/render/plants.js'
import {dispersal} from '../src/render/dispersal.js'
import {germination} from '../src/render/germination.js'
import {makeOrgan} from '../src/render/organ.js'
import {impactMaterial} from '../src/render/impact.js'

const detailed=['apple','orange','pear','cherry','peach','avocado','mango','cacao','oak','pine','maple','horoeka','willow','palm','kentia','mangrove','rainbow']
function withCanvas(run:()=>void){
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(512,512)},configurable:true})
  try{run()}finally{
    if(prior)Object.defineProperty(globalThis,'document',prior)
    else Reflect.deleteProperty(globalThis,'document')
  }
}
test('the cinematic clock keeps terminal approach and rebounds at physical speed for every flight',()=>{
  let flights=0
  for(const seed of [42,179])for(const p of catalog.filter(p=>hasFlight(p.origin))){
    const model=generateTree({species:p.id,seed}),clock=replayTiming(model.sample({maturity:1}),'cinematic')
    const {fall,contactSeconds,approachSeconds}=clock
    const distance=(t:number)=>{
      const progress=playbackProgress(clock,t)
      assert.ok(Math.abs(playbackSeconds(clock,progress)-t)<1e-8)
      return fall.at(clock.physicalElapsed(clock.secondsAt(progress)-approachSeconds)).distance
    }
    const dt=.0001
    const speed=(fall.height-distance(contactSeconds-dt))/dt
    assert.ok(Math.abs(speed-fall.at(fall.seconds).speed)<.001,p.id+' impact '+speed)
    for(const t of [-.013,0,.024,.059,.11])assert.equal(playbackProgress(clock,contactSeconds+t),clock.progress(contactSeconds+t))
    flights++
  }
  assert.equal(flights,2*(catalog.length-4))
})

// Recover the centerline and taper from opposite vertices on each ring.
// The kernel meets the root first, then the shoot as the junction descends.
function touchesSeed(mesh:T.Mesh,tip:T.Vector3){
  if(!mesh.visible)return false
  const pos=mesh.geometry.getAttribute('position'),sides=(pos.count-2)/21
  const axis=new T.Line3(),a=new T.Vector3(),b=new T.Vector3()
  let radius=0
  for(let i=0;i<pos.count-2;i+=sides){
    a.fromBufferAttribute(pos,i);b.fromBufferAttribute(pos,i+sides/2)
    const next=a.distanceTo(b)*.5
    axis.end.lerpVectors(a,b,.5)
    if(i){
      const t=axis.closestPointToPointParameter(tip,true)
      if(axis.at(t,a).distanceTo(tip)<=radius+(next-radius)*t)return true
    }
    axis.start.copy(axis.end)
    radius=next
  }
  return false
}

test('all seed starts stay connected through emergence and rewind to the original coat',()=>withCanvas(()=>{
  let starts=0
  // With seed 43 the short coco de mer shoot used to curl clear of the nut.
  for(const p of catalog.filter(p=>p.origin.route!=='sucker'))for(const seed of p.form==='coco'?[42,179,43]:[42,179]){
    const model=generateTree({species:p.id,seed}),sprout=germination(p,seed)
    try{
      const sample=(maturity:number)=>{
        sprout.update(model.sample({maturity}),true)
        sprout.group.updateMatrixWorld(true)
        return sprout.shell.matrixWorld.toArray()
      }
      const start=sample(0)
      if(p.origin.kind==='float'){
        const {drift}=model.sample({maturity:0}).seedling
        assert.ok(Math.abs(start[12]-drift)<1e-8,p.id+' water drift')
      }
      const shoot=sprout.group.getObjectByName('Emerging shoot') as T.Mesh
      const root=sprout.group.getObjectByName('Radicle') as T.Mesh
      const kernel=sprout.shell.getObjectByName('Seed interior')??sprout.shell
      for(const m of [.02,.043,.048,.052,.056,.063,.067,.078,.087,.108,.135,.136,.15,.175,.21,.25,.34]){
        sample(m)
        if(p.origin.route!=='propagule'&&m>=.063)assert.equal(shoot.visible,m<=.135,p.id+' at '+m)
        if(root.visible&&m<=.108){
          const tip=sprout.group.worldToLocal(kernel.getWorldPosition(new T.Vector3()))
          assert.ok(touchesSeed(root,tip)||touchesSeed(shoot,tip),p.id+' seed gap at '+m)
        }
        if(!shoot.visible||!root.visible)continue
        const end=(mesh:T.Mesh)=>{
          const pos=mesh.geometry.getAttribute('position')
          assert.ok(pos.array.every(Number.isFinite))
          const index=mesh.geometry.getIndex()!
          for(const k of [pos.count-2,pos.count-1])assert.ok(index.array.includes(k),'tube cap')
          return new T.Vector3().fromBufferAttribute(pos,pos.count-2)
        }
        assert.ok(end(shoot).distanceTo(end(root))<1e-7,p.id+' disconnected')
      }
      assert.deepEqual(sample(0),start)
      starts++
    }finally{sprout.dispose()}
  }
  assert.equal(starts,2*(catalog.length-2)+1)
}))

test('a lifted coat stays on the shoot until the seed leaves unfold, then falls to the bed',()=>withCanvas(()=>{
  for(const id of ['excoecaria-agallocha','chilopsis-linearis','pinus-pinea','anacardium-occidentale'])for(const seed of [42,179]){
    const model=generateTree({species:id,seed}),sprout=germination(model.species,seed)
    try{
      const {group,shell}=sprout
      const shoot=group.getObjectByName('Emerging shoot') as T.Mesh
      const kernel=shell.getObjectByName('Seed interior')!
      const leaves=group.children.filter(c=>c.name==='Cotyledon')
      const at=(maturity:number)=>{
        sprout.update(model.sample({maturity}),true)
        group.updateMatrixWorld(true)
        return new T.Vector3(-.5,0,0).applyMatrix4(shell.matrix)
      }
      at(.12)
      assert.ok(touchesSeed(shoot,group.worldToLocal(kernel.getWorldPosition(new T.Vector3()))),id+' early release')
      const start=at(.125)
      // A visible flag alone can describe a blade still hidden inside the shoot.
      const exposed=leaves.filter(leaf=>{
        const tip=new T.Vector3(0,1,.16).applyMatrix4(leaf.matrix)
        return leaf.visible&&Math.hypot(tip.x,tip.z)>.15
      })
      assert.ok(exposed.length>=2,id+' bare shoot')
      let y=start.y
      for(const t of [.128,.132,.135,.14,.145,.151]){
        const center=at(t)
        assert.ok(center.y<y,id+' suspended coat at '+t)
        y=center.y
      }
      assert.ok(y<1,id+' landing')
      assert.deepEqual(at(.125),start)
    }finally{sprout.dispose()}
  }
}))

test('the camera holds through impact, debris settles and reverse seeks reproduce the same pose',()=>withCanvas(()=>{
  const kinds=new Set<string>()
  for(const seed of [42,179])for(const p of catalog.filter(p=>detailed.includes(p.form))){
    const model=generateTree({species:p.id,seed}),s=model.sample({maturity:1,season:.656})
    const sprout=germination(p,seed),organ=makeOrgan(sprout,null,s)
    const shot=dispersal({group:new T.Group(),organ},s,'cinematic')
    const camera=new T.PerspectiveCamera(32,1.5,.000001,5000),target=new T.Vector3()
    const {fruit,unit}=organ
    function pose(t:number){
      target.set(0,s.height/2,0)
      camera.position.set(0,s.height/2,s.height*3)
      shot.move(playbackProgress(shot.timing,shot.timing.contactSeconds+t),camera,target,new T.Vector3(.1,.1,.4),new T.Vector3())
      shot.group.updateMatrixWorld(true)
      const parts:number[]=[]
      shot.group.traverseVisible(o=>{
        parts.push(...o.matrixWorld.toArray())
        if(o instanceof T.Mesh&&o.geometry.hasAttribute('color')){
          for(const name of ['color','position'])parts.push(...o.geometry.getAttribute(name).array)
        }
      })
      return {aim:target.toArray(),eye:camera.position.toArray(),parts}
    }
    try{
      const hit=pose(0),bounce=pose(.034),late=pose(fruit?3.58:.72)
      assert.notDeepEqual(bounce.parts,hit.parts)
      if(p.origin.route!=='propagule'){
        kinds.add(impactMaterial(s,shot.timing))
        assert.deepEqual(bounce.aim,hit.aim)
        assert.deepEqual(bounce.eye,hit.eye)
      }
      if(fruit){
        pose(.71)
        const seeds=fruit.getObjectByName('Companion seeds')!
        assert.equal(seeds.visible,false,p.id+' exposed through a closed wall')
        pose(4.34)
        let fragments=0
        seeds.traverseVisible(o=>{
          if(!(o instanceof T.Mesh))return
          fragments++
          assert.ok(Math.abs(new T.Box3().setFromObject(o,true).min.y)<1e-6,p.id+' floating fragment')
        })
        assert.ok(fragments>0,p.id+' missing fragments')
      }
      pose(-.09)
      assert.deepEqual(pose(fruit?3.58:.72),late,p.id+' reverse seek')
      assert.deepEqual(pose(.034),bounce)
      assert.ok(unit.position.toArray().every(Number.isFinite))
    }finally{shot.dispose();organ.dispose();sprout.dispose()}
  }
  assert.equal(kinds.size,5)
}))

test('seedling rings meet the live woody taper and curved juvenile blades clear the soil',()=>withCanvas(()=>{
  const point=new T.Vector3(),basis=new T.Matrix4()
  const handoff=[...detailed,'sycamore','sequoia']
  for(const seed of [42,179])for(const p of catalog.filter(p=>handoff.includes(p.form))){
    const model=generateTree({species:p.id,seed}),tree=plant(model,true)
    try{
      const at=(maturity:number)=>{
        const s=model.sample({maturity})
        tree.update(s,0,true,0,-1,-1)
        return s
      }
      if(p.origin.route!=='propagule'){
        at(.135)
        const shoot=tree.sprout.group.getObjectByName('Emerging shoot') as T.Mesh
        assert.ok(shoot.visible&&!tree.pieces[0].visible)
        const next=at(.13500001)
        assert.ok(!shoot.visible&&tree.pieces[0].visible)
        const wood=bakeWood(tree.pieces[0].geometry,next)
        const N=tree.pieces[0].geometry.userData.stemSides
        assert.ok(N>=64)
        for(const key of ['position','normal'])for(const j of [0,1])for(let i=0;i<N;i++){
          const a=new T.Vector3().fromBufferAttribute(shoot.geometry.getAttribute(key),j*20*N+i)
          const b=new T.Vector3().fromBufferAttribute(wood.getAttribute(key),j*(N+1)+i)
          if(key==='position')a.multiplyScalar(next.seedling.length)
          assert.ok(a.distanceTo(b)<1e-6,p.id+' '+key+' ring '+j+' error '+a.distanceTo(b))
        }
        wood.dispose()
      }
      let checked=0
      for(const m of [.145,.157,.17,.185,.203,.22,.233,.25,.275,.30,.34,.38,.44,.5]){
        const s=at(m)
        for(const mesh of tree.pieces.slice(1)){
          if(!mesh.visible)continue
          const g=mesh.geometry,vertices=g.getAttribute('position')
          for(let i=0;i<g.getAttribute('site').count;i++){
            if(!bladeAt(g,s,i,basis))continue
            checked++
            if(g.userData.pinnate&&s.phase<=.079){
              const k=4*g.getAttribute('site').getX(i),c=s.centers
              const span=Math.hypot(c[k]-c[k-4],c[k+1]-c[k-3],c[k+2]-c[k-2])
              assert.ok(point.setFromMatrixColumn(basis,1).length()<=4.6*span+1e-8,p.id+' crowded frond')
            }
            for(let k=0;k<vertices.count;k++){
              point.fromBufferAttribute(vertices,k).applyMatrix4(basis)
              assert.ok(point.y>=-1e-7,p.id+' '+seed+' '+m+' ground '+point.y)
            }
          }
        }
      }
      assert.ok(checked>0,p.id+' live foliage')
    }finally{tree.dispose()}
  }
}))
