import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {availableYears,climate,develop,example,individual,locations,prepareWeather,sample,varieties} from '../../src/engine/fruitly/index.ts'
import {leaf} from '../../src/render/fruitly/geometry.ts'
import {flowerRadius,specimen} from '../../src/render/fruitly/specimen.ts'
import {defaultSeason,latestHarvest} from '../season.ts'
import {LeafSway,flexibleLeaf} from '../sway.ts'
import {fruitMorph} from '../turn.ts'

const direction=angle=>new T.Vector3(Math.sin(angle),0,Math.cos(angle))
test('The blade trails angular velocity, wraps at the back and comes to rest',()=>{
  function turn(speed,hz=60){
    const response=new LeafSway()
    for(let i=0;i<hz/5;i++){
      const angle=Math.PI-.04+speed*i/hz
      response.orbit(direction(angle),direction(angle+speed/hz))
      response.step(1/hz)
    }
    return response
  }
  const fast=turn(5),slow=turn(.5)
  assert.ok(fast.bend.y>slow.bend.y*4&&slow.bend.y>0&&fast.bend.y<.18)
  assert.ok(Math.abs(fast.bend.y+turn(-5).bend.y)<1e-6)
  assert.ok(Math.abs(fast.bend.y-turn(5,120).bend.y)<1e-6)
  let rebound=false
  for(let i=0;i<60;i++){fast.step(1/60);if(fast.bend.y<0)rebound=true}
  assert.ok(rebound)
  assert.equal(fast.active,false)
  fast.orbit(direction(0),direction(0))
  assert.equal(fast.active,false)
})

test('Flex holds the petiole and the cut still, with no residual deformation',()=>{
  const blade=new T.Mesh(leaf(48,10,.28,true),new T.MeshStandardMaterial())
  blade.material.clippingPlanes=[new T.Plane(new T.Vector3(1,0,0),-20)]
  const {position,normal}=blade.geometry.attributes
  const p=position.array.slice(),n=normal.array.slice()
  const motion=flexibleLeaf(blade)
  motion.flex(new T.Vector3(.01,.12,.02),new T.Vector3(0,-50,0))
  const delta=i=>new T.Vector3().fromArray(p,i*3).distanceTo(new T.Vector3().fromBufferAttribute(position,i))
  for(let i=0;i<position.count;i++)if(p[3*i]<22)assert.ok(delta(i)<1e-6)
  assert.ok(delta(position.count-1)>1)
  motion.restore()
  assert.deepEqual(position.array,p)
  assert.deepEqual(normal.array,n)
  blade.geometry.dispose();blade.material.dispose()
})

const maps={body:{color:null,bump:null,update(){}},petal:null,leaf:null}
test('The style remains anchored across the last petal in every individual flower',async()=>{
  let studied=0
  for(const v of varieties){
    if(v.profile&&!v.profile.petals||['sycamore','banksia'].includes(v.profile?.structure??v.kind))continue
    await prepareWeather(v)
    const place=locations(v.kind)[0],c=climate(v,defaultSeason(availableYears(v,place),place))
    const h=develop(v,c,example(v,c))
    const pose=day=>specimen(sample(h,day),maps,null,true,.5,false)
    const before=pose(h.fall+1.999),after=pose(h.fall+2.001)
    for(const name of ['Style','Stigma']){
      const a=before.head.getObjectByName(name),b=after.head.getObjectByName(name)
      assert.ok(a&&b,v.key+' '+name)
      assert.ok(a.position.distanceTo(b.position)<.0005*flowerRadius(v),v.key)
      assert.ok(a.scale.distanceTo(b.scale)<.002,v.key)
    }
    assert.ok(before.head.children.every(o=>!o.name.startsWith('Petal ')),v.key)
    const set=pose(h.set)
    if(v.kind==='apple'||v.profile?.anatomy==='pome'){
      assert.equal(set.head.getObjectsByProperty('name','Style').length,5)
      const bloom=pose(h.bloom)
      const length=body=>body.head.getObjectByName('Style').geometry.parameters.path.getLength()
      assert.ok(length(set)<length(bloom)*.5)
      bloom.dispose()
    }else{
      assert.ok(!set.head.getObjectByName('Style'),v.key)
      if(v.kind==='orange'||v.kind==='cherry'||['citrus','stone'].includes(v.profile?.anatomy)){
        const falling=pose(h.fall+2.8)
        const scar=falling.head.getObjectByName('Style scar')
        const style=falling.head.getObjectByName('Style')
        const tip=falling.head.getObjectByName('Stigma')
        assert.ok(scar.position.distanceTo(style.position)>.1,v.key)
        style.updateMatrix()
        assert.ok(style.geometry.parameters.path.getPoint(1).applyMatrix4(style.matrix).distanceTo(tip.position)<1e-6,v.key)
        assert.ok(set.head.getObjectByName('Style scar'))
        falling.dispose()
      }
    }
    before.dispose();after.dispose();set.dispose()
    studied++
  }
  assert.equal(studied,375)
})

function shot(key,cut=null,bloom=false){
  const v=varieties.find(x=>x.key===key),p=individual(42)
  const h=develop(v,climate(v,latestHarvest(v,locations(v.kind)[0],p)),p)
  const frame=sample(h,bloom?h.bloom:h.ripe),study=specimen(frame,maps,cut,true)
  study.root.rotation.z=-.12
  const target=study.center(),camera=new T.PerspectiveCamera()
  camera.position.copy(target).addScaledVector(direction(.6),study.span*3)
  return {study,frame,camera,target}
}
test('The two rotating skins share one surface throughout a quarter turn and restore their meshes',()=>{
  for(const [key,sign] of [['granny',1],['regina',-1],['navel',1]]){
    const a=shot('gala'),b=shot(key)
    const x=a.study.tissues[0].mesh,y=b.study.tissues[0].mesh
    const before=x.geometry,after=y.geometry
    const morph=fruitMorph(a,b,sign)
    assert.ok(morph)
    const point=(s,mesh,index,angle)=>mesh.getVertexPosition(index,new T.Vector3()).applyMatrix4(mesh.matrixWorld)
      .sub(s.target).applyAxisAngle(new T.Vector3(0,1,0),angle).divideScalar(s.camera.position.distanceTo(s.target))
    const cols=Math.round(1/before.attributes.uv.getX(1)),row=(before.attributes.position.count-cols-1)/2
    for(const t of [0,.25,.5,.75,1]){
      morph.mix(t)
      for(const i of [0,1,cols/4,cols/2,cols]){
        const j=(i+cols+sign*cols/4)%cols
        const u=point(a,x,row+i,-t*sign*Math.PI/2)
        const v=point(b,y,row+j,(1-t)*sign*Math.PI/2)
        assert.ok(u.distanceTo(v)<1e-6)
        assert.ok(u.length()>.044)
      }
    }
    morph.mix(.4);morph.dispose()
    assert.equal(x.geometry,before)
    assert.equal(y.geometry,after)
    for(const {study} of [a,b]){
      study.root.traverse(m=>{if(m.isMesh)assert.equal(m.morphTargetInfluences,undefined)})
      study.dispose()
    }
  }
})

test('Cut surfaces and blossoms keep their original geometry',()=>{
  const a=shot('gala'),b=shot('granny',{tilt:90,rotation:0,depth:0}),c=shot('gala',null,true)
  assert.equal(fruitMorph(a,b,1),undefined)
  assert.equal(fruitMorph(c,a,-1),undefined)
  for(const {study} of [a,b,c])study.dispose()
})

test('Closed pods turn as one silhouette across skins and hinged walls in both directions',async()=>{
  for(const key of ['flamboyant','cassia','spathodea','cypress'])await prepareWeather(varieties.find(v=>v.key===key))
  for(const [from,to] of [['flamboyant','cassia'],['cassia','spathodea'],['flamboyant','spathodea']]){
    for(const sign of [-1,1]){
      const a=shot(sign>0?from:to),b=shot(sign>0?to:from)
      const walls=s=>s.study.head.children.filter(o=>o.name==='Valve'||o.name==='Skin')
      const originals=[...walls(a),...walls(b)].map(m=>[m,m.geometry])
      const morph=fruitMorph(a,b,sign)
      assert.ok(morph,from+' '+to)
      // Compare projected extremes across the middle ring. A dissolve
      // between two distinct pods would give two unrelated diameters.
      function outline(s,angle){
        const box=new T.Box3()
        for(const o of walls(s)){
          const {position,uv}=o.geometry.attributes
          const width=Math.round(1/uv.getX(1))+1,first=(position.count-width)/2
          for(let i=first;i<first+width;i++){
            const point=o.getVertexPosition(i,new T.Vector3()).applyMatrix4(o.matrixWorld)
              .sub(s.target).applyAxisAngle(new T.Vector3(0,1,0),angle).divideScalar(s.camera.position.distanceTo(s.target))
            box.expandByPoint(point)
          }
        }
        return box
      }
      for(const t of [.1,.5,.9]){
        morph.mix(t)
        const x=outline(a,-t*sign*Math.PI/2),y=outline(b,(1-t)*sign*Math.PI/2)
        for(const edge of ['min','max'])assert.ok(x[edge].distanceTo(y[edge])<.0015,from+' '+to+' '+t)
      }
      morph.dispose()
      for(const [mesh,g] of originals){
        assert.equal(mesh.geometry,g)
        assert.equal(mesh.morphTargetInfluences,undefined)
      }
      for(const s of [a,b]){
        assert.notEqual(s.study.head.getObjectByName('Seed coat group')?.visible,false)
        s.study.dispose()
      }
    }
  }
  const a=shot('spathodea'),b=shot('cypress'),c=shot('cassia')
  assert.equal(fruitMorph(a,b,1),undefined)
  a.frame.opening=.3
  assert.equal(fruitMorph(a,c,-1),undefined)
  for(const s of [a,b,c])s.study.dispose()
})
