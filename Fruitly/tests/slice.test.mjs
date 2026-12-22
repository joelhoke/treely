import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {direction} from '../../src/render/fruitly/cut.ts'
import {flip,planeGuide,presetDepth,sliceFromStroke,sweepCut} from '../slice.ts'

test('Guided sweeps ease in from the farthest leaf and take the shortest path around the stem',()=>{
  const start={tilt:90,rotation:173,depth:5},end={tilt:0,rotation:-174,depth:0}
  assert.deepEqual(sweepCut(start,end,0),start)
  let previous=start
  for(let i=1;i<=60;i++){
    const cut=sweepCut(start,end,i/60)
    assert.ok(cut.depth<previous.depth&&cut.depth>=0)
    assert.ok(cut.tilt<previous.tilt&&Math.abs(cut.rotation)>=173)
    if(i===30)assert.ok(cut.depth<1&&cut.depth>=.5)
    previous=cut
  }
  assert.deepEqual(previous,end)
})

function setup(){
  const camera=new T.PerspectiveCamera(28,1.6,.0001,200)
  const root=new T.Group(),head=new T.Group()
  const skin=new T.Mesh(new T.SphereGeometry(32,40,32),new T.MeshBasicMaterial())
  root.add(head);head.add(skin)
  root.scale.setScalar(.001)
  root.position.set(1,3,-2);root.rotation.set(.2,-.38,-.21)
  head.rotation.set(.4,.26,-.44);head.position.set(-6,-32,1)
  const center=head.getWorldPosition(new T.Vector3())
  const stroke=(a,b,cuts=[])=>sliceFromStroke(camera,head,skin,32,{start:new T.Vector2(...a),end:new T.Vector2(...b)},cuts)
  const orbit=(x,y,z)=>{
    camera.position.copy(center).add(new T.Vector3(x,y,z))
    camera.lookAt(center);camera.updateMatrixWorld()
  }
  orbit(0,0,.23)
  return {camera,head,stroke,orbit}
}

test('The full section projects onto the swipe after orbiting, zooming or turning a branch',()=>{
  const {camera,head,stroke,orbit}=setup()
  for(const position of [[0,0,.23],[.12,-.16,.05],[-.14,.2,-.31]]){
    orbit(...position)
    camera.lookAt(head.getWorldPosition(new T.Vector3()).add(new T.Vector3(.006,-.002,.004)))
    const a=[-.8,.35],b=[.8,-.23]
    const {axis,cut}=stroke(a,b)
    const normal=direction(cut).applyQuaternion(head.getWorldQuaternion(new T.Quaternion()))
    assert.ok(Math.abs(axis.dot(normal))<1e-9)
    const center=head.getWorldPosition(new T.Vector3())
    const distance=center.distanceTo(camera.position)
    const ray=new T.Raycaster()
    for(const t of [0,.3,.5,.8,1]){
      ray.setFromCamera(new T.Vector2(...a).lerp(new T.Vector2(...b),t),camera)
      // A blade tilted toward the viewer can pass a midpoint check yet
      // miss both the foreground and the back of the fruit.
      for(const d of [0,distance-.032,distance,distance+.032]){
        const point=head.worldToLocal(ray.ray.at(d,new T.Vector3()))
        assert.ok(Math.abs(point.dot(direction(cut))-cut.depth*32)<1e-7)
      }
    }
    assert.ok(Math.abs(cut.depth)>0)
    const guide=planeGuide()
    guide.place(head,32,cut)
    assert.ok(guide.group.getWorldDirection(new T.Vector3()).distanceTo(normal)<1e-8)
    assert.ok(guide.group.position.distanceTo(center.addScaledVector(normal,cut.depth*.032))<1e-8)
    guide.dispose()
  }
})
test('The opposite piece occupies the same plane, with reversed normal and offset',()=>{
  const {stroke}=setup()
  for(const {cut} of [stroke([0,-.9],[0,.9]),stroke([.8,.4],[-.8,.3]),stroke([-.9,.1],[.9,-.6])]){
    const opposite=flip(cut)
    assert.ok(direction(cut).add(direction(opposite)).length()<1e-10)
    assert.equal(opposite.depth,-cut.depth)
    assert.ok(direction(cut).distanceTo(direction(flip(opposite)))<1e-10)
  }
})
test('Swiping in reverse changes the kept side on central slices',()=>{
  const {stroke,head}=setup()
  const x=direction(stroke([0,-1],[0,1]).cut).applyQuaternion(head.getWorldQuaternion(new T.Quaternion()))
  const y=direction(stroke([0,1],[0,-1]).cut).applyQuaternion(head.getWorldQuaternion(new T.Quaternion()))
  assert.ok(x.x<0&&y.x>0)
  assert.ok(x.add(y).length()<1e-9)
})
test('Reversing a shallow stroke keeps the larger piece and the same edge',()=>{
  const {stroke}=setup()
  const a=[-.6,.38],b=[.62,.27]
  const forward=stroke(a,b).cut,backward=stroke(b,a).cut
  assert.ok(forward.depth>.4)
  assert.ok(Math.abs(forward.depth-backward.depth)<1e-9)
  assert.ok(direction(forward).distanceTo(direction(backward))<1e-9)
})
test('A repeated preset slices the remaining half while a perpendicular preset still uses the center',()=>{
  const skin=new T.Mesh(new T.SphereGeometry(32,40,32))
  const across={tilt:90,rotation:0,depth:0}
  const lengthwise={tilt:0,rotation:0,depth:0}
  assert.ok(Math.abs(presetDepth(skin,32,across,[across])+.5)<.06)
  assert.equal(presetDepth(skin,32,lengthwise,[across]),0)
  skin.geometry.dispose();skin.material.dispose()
})
test('Short strokes, misses and lines ending before the skin leave the fruit intact',()=>{
  const {stroke}=setup()
  assert.equal(stroke([0,0],[.002,.004]),null)
  assert.equal(stroke([-.9,.68],[.9,.68]),null)
  assert.equal(stroke([-.92,0],[-.42,0]),null)
  assert.ok(stroke([-.92,0],[-.29,0]))
})
test('A further swipe must cross the remaining piece, including its exposed faces',()=>{
  const {stroke,orbit}=setup()
  const vertical=stroke([0,.85],[0,-.85]).cut
  const horizontal=stroke([-.65,0],[.65,0],[vertical]).cut
  const quarter=[vertical,horizontal]
  assert.equal(stroke([.11,-.5],[.11,.5],[vertical]),null)
  assert.equal(stroke([0,.85],[0,-.85],[vertical]),null)
  assert.equal(stroke([.11,-.15],[.23,-.15],quarter),null)
  assert.equal(stroke([-.23,.15],[-.11,.15],quarter),null)
  assert.ok(stroke([-.23,-.15],[-.11,-.15],quarter))
  orbit(.23,0,0)
  // The camera now looks straight into the flat side of the half.
  assert.ok(stroke([-.16,.02],[.16,.02],[vertical]))
})
