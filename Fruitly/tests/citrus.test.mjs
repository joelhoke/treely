import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {climate,develop,individual,sample,varieties,dayForStage} from '../../src/engine/fruitly/index.ts'
import {direction,intersectSacs} from '../../src/render/fruitly/cut.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'
const maps={body:{bump:new T.Texture(),color:new T.Texture(),update(){}},leaf:new T.Texture(),petal:new T.Texture()}
function history(key,seed){
  const v=varieties.find(v=>v.key===key)
  return develop(v,climate(v,{place:'riverside',year:2020,weatherSeed:null}),individual(seed))
}
const recorded={tilt:-2.3,rotation:105,depth:.079}
const part=(o,name)=>o.tissues.filter(t=>t.mesh.name===name).map(t=>t.mesh)
const caps=(o,name)=>o.head.children.filter(a=>a.name===name+' · section')
function area(o,name){
  const tri=new T.Triangle()
  let sum=0
  for(const {geometry:g} of caps(o,name)){
    const p=g.attributes.position,ix=g.index.array
    for(let i=0;i<ix.length;i+=3){
      tri.a.fromBufferAttribute(p,ix[i]);tri.b.fromBufferAttribute(p,ix[i+1]);tri.c.fromBufferAttribute(p,ix[i+2])
      sum+=tri.getArea()
    }
  }
  return sum
}
const across={tilt:90,rotation:105,depth:0}
const count=(o,name)=>part(o,name).reduce((n,batch)=>n+batch.count,0)
function study(key,seed,plane=recorded){
  const h=history(key,seed)
  return specimen(sample(h,h.end),maps,plane,true)
}
test('Valencia 47 · the recorded shallow cut and depth sweep keep the pulp continuous',()=>{
  const o=study('valencia',47)
  assert.equal(part(o,'Segment').length,10)
  assert.ok(count(o,'Juice sacs')>3000)
  assert.ok(area(o,'Citrus axis')>0)
  const replay=caps(o,'Juice sacs').map(m=>m.geometry.attributes.position.array.slice())
  for(const cut of [recorded,{...recorded,depth:.443},across,{...across,depth:-.623},{...across,depth:.65}]){
    o.moveCut(cut)
    const segment=area(o,'Segment'),membrane=area(o,'Segment membrane')
    assert.ok(segment>.90*membrane&&segment<membrane,JSON.stringify(cut))
    assert.ok(area(o,'Juice sacs')>segment*.3)
  }
  o.moveCut({...recorded,depth:-.866})
  assert.ok(area(o,'Skin')>0&&area(o,'Pith')>0)
  assert.equal(area(o,'Segment'),0)
  assert.equal(area(o,'Juice sacs'),0)
  o.moveCut(recorded)
  assert.deepEqual(caps(o,'Juice sacs').map(m=>m.geometry.attributes.position.array),replay)
  o.dispose()
})
test('Citrus · adjacent 3D membranes meet at the same vertices from pole to pole',()=>{
  for(const key of ['valencia','navel','moro']){
    const o=study(key,42)
    const walls=part(o,'Segment membrane')
    const point=new T.Vector3(),next=new T.Vector3()
    for(let i=0;i<walls.length;i++){
      const a=walls[i].geometry,b=walls[(i+1)%walls.length].geometry
      const uv=a.attributes.uv
      let stride=1
      while(uv.getY(stride)===0)stride++
      const side=(stride-1)/4
      for(let j=0;j<uv.count;j+=stride){
        if(j+stride<uv.count){
          // Matching the vertices alone leaves a slit between nonplanar
          // quads when the two triangle diagonals run in opposite directions.
          const row=j/stride*(stride-1)
          for(let k=0;k<side;k++){
            const at=(row+3*side-1-k)*6,bt=(row+k)*6
            const diagonal=(g,start)=>Array.from(g.index.array.slice(start,start+3)).filter(x=>
              g.index.array.slice(start+3,start+6).includes(x))
            const onLeft=diagonal(a,at).map(i=>Math.floor(i/stride)*stride+3*side-i%stride)
            assert.deepEqual(onLeft.sort(),diagonal(b,bt).sort())
          }
        }
        for(let k=0;k<=side;k++){
          point.fromBufferAttribute(a.attributes.position,j+3*side-k)
          next.fromBufferAttribute(b.attributes.position,j+k)
          assert.ok(point.distanceTo(next)<1e-6)
        }
      }
    }
    o.dispose()
  }
})
test('Seed 42 · the three orange interiors scallop beneath the peel at the same depth',()=>{
  for(const key of ['valencia','navel','moro']){
    const o=study(key,42,{tilt:90,rotation:0,depth:-.074})
    // Every segment has an outward shoulder and an inward tip. Sample
    // those curves relative to their shared margins, including off-axis fruit.
    const widths=[]
    for(const m of part(o,'Segment membrane')){
      const {uv,position:p}=m.geometry.attributes
      let stride=1
      while(uv.getY(stride)===0)stride++
      const side=(stride-1)/4,row=(p.count-stride)/2
      const radius=t=>{
        const i=row+Math.round(t*side)
        return Math.hypot(p.getX(i),p.getZ(i))
      }
      widths.push(radius(1.5))
      assert.ok(radius(1.5)>(radius(1)+radius(2))/2+.01,key+' shoulder')
      assert.ok(radius(3.5)<(radius(3)+radius(4))/2-.004,key+' tip')
    }
    assert.ok(Math.max(...widths)-Math.min(...widths)>.025,key+' contour')
    const ratio=area(o,'Segment membrane')/area(o,'Skin')
    assert.ok(ratio>.60&&ratio<.8,key+' peel coverage '+ratio)
    o.dispose()
  }
})
test('The oblique Moro slice intersects a seed and juice sacs on both sides of the core',()=>{
  const o=study('moro',42,{tilt:37,rotation:56,depth:-.11})
  assert.equal(caps(o,'Segment').length,8)
  assert.equal(caps(o,'Juice sacs').length,8)
  assert.ok(area(o,'Orange seed')>area(o,'Orange kernel')&&area(o,'Orange kernel')>0)
  assert.ok(area(o,'Segment')>.94*area(o,'Segment membrane'))
  o.dispose()
})
test('The navel at the blossom end contains a second seedless set of segments',()=>{
  const o=study('navel',42,{...across,depth:-.652})
  assert.equal(part(o,'Orange seed').length,0)
  assert.ok(area(o,'Secondary fruit')>area(o,'Navel segment'))
  assert.ok(area(o,'Navel axis')>0&&area(o,'Navel juice sacs')>0)
  assert.equal(caps(o,'Navel segment').length,part(o,'Navel membrane').length)
  assert.ok(caps(o,'Navel segment').length>=5)
  o.moveCut(across)
  assert.equal(area(o,'Secondary fruit'),0)
  assert.equal(area(o,'Navel juice sacs'),0)
  o.dispose()
})
test('A sac is cut on its own ellipsoid and in the same plane as the rind',()=>{
  const o=study('valencia',47)
  const p=new T.Vector3(),m=new T.Matrix4()
  const plane=new T.Plane(direction(recorded),-recorded.depth*part(o,'Skin')[0].scale.x/2)
  let vertices=0
  for(const batch of part(o,'Juice sacs')){
    const geo=intersectSacs(batch,plane)
    if(!geo)continue
    assert.ok(geo.index.count>0)
    for(let j=0;j<geo.attributes.position.count;j++){
      const id=geo.attributes.cell.getX(j)
      batch.getMatrixAt(id,m)
      p.fromBufferAttribute(geo.attributes.position,j)
      assert.ok(Math.abs(plane.distanceToPoint(p))<1e-4)
      assert.ok(Math.abs(p.applyMatrix4(m.invert()).length()-1)<1e-4)
      vertices++
    }
    geo.dispose()
  }
  assert.ok(vertices>1000)
  o.dispose()
})
test('The same seeded vesicles grow with their segment and vary across specimens',()=>{
  const h=history('valencia',47)
  const young=specimen(sample(h,dayForStage(h,4)),maps,across,true)
  const ripe=study('valencia',47),other=study('valencia',42)
  const matrix=o=>part(o,'Juice sacs')[0].instanceMatrix.array
  assert.equal(count(young,'Juice sacs'),count(ripe,'Juice sacs'))
  assert.notDeepEqual(matrix(ripe).slice(0,16),matrix(other).slice(0,16))
  const scale=o=>part(o,'Segment')[0].scale.x
  for(let j=0;j<matrix(young).length;j+=16){
    const x=matrix(young)[j+12]/scale(young),y=matrix(ripe)[j+12]/scale(ripe)
    assert.ok(Math.abs(x-y)<1e-6)
  }
  assert.ok(area(young,'Juice sacs')/area(young,'Segment')<area(ripe,'Juice sacs')/area(ripe,'Segment'))
  for(const o of [young,ripe,other])o.dispose()
})
