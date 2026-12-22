import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {climate,develop,individual,locations,sample,varieties} from '../../src/engine/fruitly/index.ts'
import {leaf} from '../../src/render/fruitly/geometry.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'
import {latestHarvest} from '../season.ts'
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
