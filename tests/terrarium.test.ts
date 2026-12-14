import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {catalog,generateTree} from '../src/engine/index.js'
import {casePose,caseSize,terrarium} from '../src/render/terrarium.js'

test('each fixed terrarium contains the mature crown and fits every automatic camera pose',()=>{
  const camera=new T.PerspectiveCamera(32,1,.001,10000)
  const target=new T.Vector3(),point=new T.Vector3()
  for(const {id} of catalog){
    const model=generateTree({species:id,seed:42}),s=model.sample({maturity:1})
    const size=caseSize(model),{width,top,depth}=size
    assert.equal(caseSize(model),size)
    assert.ok(s.height<top&&depth>0,id)
    for(const b of s.bounds)assert.ok(Math.max(Math.abs(b[0]),Math.abs(b[2]))<width/2,id)
    for(const [w,h,shift,lift] of [[1440,900,0,0],[844,390,0,0],[390,844,0,0],[320,568,0,0],[1440,900,.17,0],[390,844,0,.31],[1280,768,-.20,0]]){
      camera.setViewOffset(w,h,w*shift,h*lift,w,h)
      for(const angle of [0,.315,Math.PI/4,1.89,3.45,-.62]){
        casePose(model,camera,target,angle,shift,lift)
        camera.lookAt(target);camera.updateMatrixWorld()
        for(const x of [-.5,.5])for(const z of [-.5,.5])for(const y of [-depth-.018*width,top+.005*width]){
          point.set(x*width,y,z*width).project(camera)
          assert.ok(Math.abs(point.x+2*shift)<1-2*Math.abs(shift)&&
            Math.abs(point.y-2*lift)<1-2*lift&&Math.abs(point.z)<1,
            id+' at '+w+' × '+h+' angle '+angle+' projected '+point.toArray())
        }
      }
    }
  }
})

test('the display case clears the lens, keeps its planting through growth, and releases resources on change',()=>{
  const scene=new T.Scene(),camera=new T.PerspectiveCamera()
  const display=terrarium(scene,true)
  const pine=generateTree({species:'pinus-pinea',seed:42})
  const s=pine.sample({maturity:1})
  display.set('studio',-48,s,s.height,0)
  const enclosure=display.terrain.children[0]
  const materials=new Set<T.Material>()
  enclosure.traverse(part=>{
    if(part instanceof T.Mesh)materials.add(part.material)
  })
  assert.ok(materials.size>5)
  let released=0
  for(const material of materials)material.addEventListener('dispose',()=>released++)
  const glass=enclosure.getObjectByName('Glass and frame')!
  camera.position.z=s.height*4
  display.reflect({} as T.WebGLRenderer,camera)
  assert.ok(glass.visible)
  camera.position.z=.1
  display.reflect({} as T.WebGLRenderer,camera)
  assert.equal(glass.visible,false)
  display.set('daylight',42,pine.sample({maturity:.17}),.11,0)
  assert.equal(display.terrain.children[0],enclosure)
  assert.equal(released,0)
  const next=generateTree({species:'rhizophora-mangle',seed:7}).sample({maturity:1})
  display.set('overcast',0,next,next.height,0)
  assert.equal(released,materials.size)
  assert.equal(display.terrain.children.length,1)
  display.dispose()
  assert.equal(scene.children.length,0)
})
