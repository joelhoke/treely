import test from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {Group,InstancedMesh,Matrix4,PerspectiveCamera,Vector3} from 'three'
import {generateTree} from '../../src/engine/index.ts'
import {speciesId} from '../../src/engine/fruitly/index.ts'
import {makeDisplay} from '../../src/render/bloom.ts'
import {dispersal} from '../../src/render/dispersal.ts'
import {germination} from '../../src/render/germination.ts'
import {makeOrgan} from '../../src/render/organ.ts'
import {treeFruit} from '../canopy.ts'

async function setup(t,kind,seed=42){
  const original=globalThis.document
  globalThis.document={createElement:()=>createCanvas(512,512)}
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document})
  const model=generateTree({seed,species:speciesId[kind]})
  const fruit=await treeFruit(model),camera=new PerspectiveCamera(32,1,.01,80)
  t.after(()=>fruit.dispose())
  const tracked=fruit.update(6,undefined,0,camera,800,true)
  assert.ok(tracked)
  return {model,fruit,camera,tracked}
}
const visible=layer=>{
  const meshes=[]
  layer.group.traverseVisible(o=>{if(o.isInstancedMesh)meshes.push(o)})
  return meshes
}

test('Projected size chooses Fruitly geometry and preserves each stalk during zoom',async t=>{
  const {camera,fruit,tracked}=await setup(t,'apple')
  const {layer,preview}=fruit
  const batch=new InstancedMesh(undefined,undefined,5),sites=Uint16Array.of(12,17,20,34,52)
  t.after(()=>{batch.dispose();batch.geometry.dispose();batch.material.dispose()})
  // Similar fruits at three scales, then a large one behind the camera
  // and an off-axis one which should not consume a detailed slot.
  const positions=[[0,0,-12],[0,.01,-2],[0,.02,-.42],[0,0,.4],[3,0,-.6]]
  positions.forEach(([x,y,z],i)=>batch.setMatrixAt(i,new Matrix4().makeScale(.08,.078,.08).setPosition(x,y,z)))
  const render=()=>{
    layer.update(batch,sites,camera,800,false,1)
    const all=visible(layer).filter(m=>m.name==='Skin'||m.name==='Fruitly skin')
    return all.sort((a,b)=>a.geometry.attributes.position.count-b.geometry.attributes.position.count)
  }
  const result=render()
  assert.deepEqual(result.map(mesh=>mesh.count),[3,1,1])
  assert.equal(result[0].material.map,preview.textures.body.color)
  assert.equal(result[2].geometry,tracked.head.getObjectByName('Skin').geometry)
  assert.equal(result[2].material.map,tracked.head.getObjectByName('Skin').material.map)
  const pose=new Matrix4()
  result[2].getMatrixAt(0,pose)
  assert.ok(new Vector3().setFromMatrixPosition(pose).distanceTo(new Vector3(...positions[2]))<1e-6)
  camera.position.z=15
  assert.deepEqual(render().map(mesh=>mesh.count),[5])
  camera.position.z=0
  assert.equal(render()[2],result[2],'Reuse the same high-detail mesh after zooming out')
  layer.group.position.x=12
  assert.deepEqual(render().map(mesh=>mesh.count),[5],'Reproject the moving parent during dispersal')
  layer.group.position.x=0
  const cut=fruit.update(6,{rotation:0,depth:0,tilt:0},0,camera,800,true)
  assert.ok(cut.head.getObjectByName('Skin · section'))
  assert.ok(render().every(mesh=>!mesh.material.clippingPlanes?.length),'No cut on neighbors')
})

test('A close canopy cone keeps every scale in a shared batch',async t=>{
  const {fruit,camera,tracked}=await setup(t,'pine')
  const batch=new InstancedMesh(undefined,undefined,2)
  t.after(()=>{batch.dispose();batch.geometry.dispose();batch.material.dispose()})
  for(let i=0;i<2;i++)batch.setMatrixAt(i,new Matrix4().makeScale(.11,.1,.11).setPosition(i*.12-.06,0,-.48))
  fruit.layer.update(batch,Uint16Array.of(7,9),camera,800,false,1)
  const single=tracked.head.getObjectByName('Cone scale group')
  const scales=visible(fruit.layer).find(m=>m.name===single.name)
  assert.ok(single.count>1)
  assert.equal(scales.count,single.count*2)
  assert.equal(scales.geometry,single.geometry)
  assert.ok(scales.instanceMatrix.array.every(Number.isFinite))
  assert.equal(fruit.layer.skin,fruit.preview.textures.body.color)
})

test('Blossoms share the studio petals, stay on the stalk and shed into the same fruit',async t=>{
  const {model,camera,fruit}=await setup(t,'apple')
  const {layer,preview}=fruit
  const batch=new InstancedMesh(undefined,undefined,3),ids=Uint16Array.of(3,5,8)
  t.after(()=>{batch.dispose();batch.geometry.dispose();batch.material.dispose()})
  for(const [i,z] of [-8,-1.4,-.33].entries())
    batch.setMatrixAt(i,new Matrix4().makeScale(.04,.04,.04).setPosition(0,0,z))
  const flower=fruit.update(1,undefined,0,camera,800,true)
  const h=preview.frame.h,texture=preview.textures.petal
  assert.equal(flower.head.getObjectByName('Petal 1').material.map,texture)
  assert.equal(layer.flowering,true)
  layer.update(batch,ids,camera,800,false,1)
  const petals=visible(layer).filter(m=>m.name==='Petal 1')
  assert.deepEqual(petals.map(m=>m.count),[1,1,1])
  assert.ok(petals.every(m=>m.material.map===texture))
  assert.ok(petals[0].geometry.attributes.position.count<petals[2].geometry.attributes.position.count)
  assert.deepEqual(petals[2].geometry.attributes.position.array,flower.head.getObjectByName('Petal 1').geometry.attributes.position.array)
  const ovary=visible(layer).filter(m=>m.name==='Skin').at(-1)
  const pose=new Matrix4()
  ovary.getMatrixAt(0,pose)
  assert.ok(pose.elements[13]>0,'Ovary grows out along the live stalk')
  const tree=model.sample({season:.155,maturity:1})
  const sprout=germination(model.species,model.seed),organ=makeOrgan(sprout,null,tree)
  t.after(()=>{organ.dispose();sprout.dispose()})
  const cut={tilt:-50,rotation:0,depth:0}
  const section=fruit.update(1,cut,150,camera,800,true)
  assert.ok(preview.animating)
  assert.equal(fruit.update(1,cut,750,camera,800,true),section)
  organ.update(tree,true,.3,1,-1,true,undefined,section)
  assert.equal(organ.borne.getObjectByName('Floral parts').visible,false)
  assert.ok(section.root.position.distanceTo(organ.borne.getObjectByName('Fruit stalk').geometry.parameters.path.getPoint(1))<1e-7)
  assert.ok(section.head.getObjectByName('Skin · section'))
  assert.ok(section.head.getObjectByName('Petal 1').material.clippingPlanes.length)
  assert.ok(visible(layer).every(m=>!m.material.clippingPlanes?.length))
  for(const step of [2,3,6,1]){
    const next=fruit.update(step,undefined,0,camera,800,false)
    layer.update(batch,ids,camera,800,false,1)
    assert.equal(layer.flowering,step<3)
    assert.equal(preview.frame.h,h)
    assert.equal(preview.textures.petal,texture)
    const count=next.head.children.filter(o=>o.name.startsWith('Petal ')).length
    if(step===2)assert.ok(count>0&&count<5)
    else assert.equal(count,step===1?5:0)
    fruit.afterDraw()
  }
})

for(const kind of ['banksia','sycamore'])test(kind+' keeps its flower head at all distances and fruits on the correct side of the stalk',async t=>{
  const {model,fruit,camera}=await setup(t,kind)
  const batch=new InstancedMesh(undefined,undefined,3)
  t.after(()=>{batch.dispose();batch.geometry.dispose();batch.material.dispose()})
  for(const [i,z] of [-8,-1.4,-.33].entries())
    batch.setMatrixAt(i,new Matrix4().makeScale(.04,.04,.04).setPosition(0,0,z))
  const bloom=fruit.update(1,undefined,0,camera,800,true)
  assert.ok(fruit.preview.hasPetals)
  assert.ok(!bloom.head.getObjectByName('Petal 1'))
  fruit.layer.update(batch,Uint16Array.of(1,2,3),camera,800,false,1)
  const flowers=visible(fruit.layer)
  assert.equal(flowers.filter(o=>o.name==='Fruitly skin').length,2)
  assert.ok(flowers.some(o=>o.name===(kind==='banksia'?'Spent styles':'Fruit unit group')))
  const tree=model.sample({season:.656,maturity:1})
  const sprout=germination(model.species,model.seed),organ=makeOrgan(sprout,null,tree)
  t.after(()=>{organ.dispose();sprout.dispose()})
  const ripe=fruit.update(6,undefined,0,camera,800,true)
  organ.update(tree,true,0,0,-1,true,undefined,ripe)
  const root=ripe.root.getWorldPosition(new Vector3())
  assert.ok((ripe.center().y-root.y)*(kind==='banksia'?1:-1)>0)
  const {path,radius}=organ.borne.getObjectByName('Fruit stalk').geometry.parameters
  if(kind==='sycamore')assert.ok(path.getLength()>.75*model.species.display.fruitWidth)
  else assert.ok(radius>.05*model.species.display.fruitWidth)
})

test('The live canopy uses one stable flower site per pedicel even when wind moves the branches',async t=>{
  const {model,camera,fruit}=await setup(t,'apple')
  const display=makeDisplay(model,0,null),tree=model.sample({season:.155,maturity:1})
  t.after(()=>display.dispose())
  const flowers=display.batches.find(m=>m.name==='Flowers')
  const siteLists=[]
  const layer={...fruit.layer,flowering:true,update(batch,sites,...args){
    assert.equal(batch,flowers)
    siteLists.push(sites.slice(0,batch.count))
    fruit.layer.update(batch,sites,...args)
  }}
  camera.position.set(0,3,16)
  fruit.update(1,undefined,0,camera,800,false)
  for(const time of [0,.6]){
    display.update(tree,true,time,1,-1)
    display.refine(layer,camera,800,false,1)
    assert.ok(!flowers.visible&&flowers.count>1)
    assert.equal(visible(layer).filter(m=>m.name==='Petal 1').reduce((sum,m)=>sum+m.count,0),flowers.count)
  }
  assert.equal(new Set(siteLists[0]).size,flowers.count)
  assert.deepEqual(siteLists[0],siteLists[1])
  display.refine(undefined,camera,800,false,1)
  assert.ok(flowers.visible)
})

test('Desert willow trumpets open up a short raceme and the capsule elongates only after set',async t=>{
  const {model,camera,fruit}=await setup(t,'chilopsisLinearis')
  const display=makeDisplay(model,0,null)
  t.after(()=>display.dispose())
  const [flowers,pods,stalk]=display.batches
  const bloom=fruit.update(1,undefined,0,camera,800,true)
  const bell=bloom.head.getObjectByName('Trumpet')
  assert.ok(bell)
  assert.equal(bell.getObjectsByProperty('name','Anther').length,4)
  const diameter=model.species.display.diameter*1000
  assert.ok(bell.scale.x>=.85*diameter&&bell.scale.x<=1.03*diameter,'petals use flower diameter, independent of capsule width')
  assert.ok(fruit.preview.frame.height<10,'small ovary inside the flower')
  const pose=new Matrix4(),size=(mesh,i)=>{
    mesh.getMatrixAt(i,pose)
    return new Vector3().setFromMatrixScale(pose)
  }
  const show=season=>{
    display.update(model.sample({season,maturity:1}),true,0,0,-1)
    display.refine(fruit.layer,camera,800,false,1)
  }
  show(.155)
  assert.ok(flowers.visible&&flowers.count>4)
  assert.equal(stalk.count,flowers.count*5/4)
  const axis=size(stalk,0).y
  assert.ok(axis>.05&&axis<.1)
  const first=size(flowers,0).x,last=size(flowers,3).x
  assert.ok(last>0&&last<first&&first<.09)
  for(let i=0;i<4;i++){
    assert.ok(size(stalk,i+1).y<.01)
    const tip=new Vector3(0,.5,0).applyMatrix4(pose)
    flowers.getMatrixAt(i,pose)
    assert.ok(tip.distanceTo(new Vector3().setFromMatrixPosition(pose))<1e-6)
  }
  const original=flowers.instanceMatrix.array.slice(0,64)
  const set=fruit.update(3,undefined,0,camera,800,true)
  assert.ok(!set.head.getObjectByName('Trumpet'))
  fruit.update(6,undefined,0,camera,800,true)
  show(.656)
  assert.ok(fruit.preview.frame.height>100)
  assert.ok(!flowers.visible&&pods.count>0)
  assert.ok(size(stalk,0).y<.5*size(pods,0).y+.01,'no long extension above the capsule')
  fruit.update(1,undefined,0,camera,800,true)
  show(.155)
  assert.deepEqual(flowers.instanceMatrix.array.slice(0,64),original)
})

test('A new bud grows on a slender stalk and rewinds to the same attachment after fruit set',async t=>{
  const {model,camera,fruit}=await setup(t,'apple')
  const ripe=model.sample({maturity:1,season:.656})
  const sprout=germination(model.species,model.seed),organ=makeOrgan(sprout,null,ripe)
  t.after(()=>{organ.dispose();sprout.dispose()})
  const stalk=organ.borne.getObjectByName('Fruit stalk')
  const path=stalk.geometry.parameters.path
  const pose=(stage,season)=>{
    const specimen=fruit.update(stage,undefined,0,camera,800,true)
    organ.update(model.sample({maturity:1,season}),true,0,0,-1,true,undefined,specimen)
    assert.ok(specimen.root.position.distanceTo(path.getPoint(1))<1e-7)
    const ring=new Vector3().fromBufferAttribute(stalk.geometry.attributes.position,120)
    return {radius:ring.distanceTo(path.getPointAt(.5)),scale:specimen.root.scale.x}
  }
  const bud=pose(.2,.063),full=pose(6,.656)
  assert.equal(bud.scale,full.scale,'the flower already models the small bud')
  assert.ok(bud.radius>0&&bud.radius<full.radius)
  assert.deepEqual(pose(.2,.063),bud)
  organ.update(ripe,true,0,0,-1)
  const restored=new Vector3().fromBufferAttribute(stalk.geometry.attributes.position,120)
  assert.equal(restored.distanceTo(path.getPointAt(.5)),full.radius)
})

test('Crowded views limit fine detail and reserve it for the largest visible fruit',async t=>{
  const {fruit,camera,tracked}=await setup(t,'apple')
  const batch=new InstancedMesh(undefined,undefined,150),sites=Uint16Array.from({length:150},(_,i)=>i)
  t.after(()=>{batch.dispose();batch.geometry.dispose();batch.material.dispose()})
  for(let i=0;i<sites.length;i++)batch.setMatrixAt(i,new Matrix4().makeScale(.08,.08,.08).setPosition(0,0,-.6+i*.001))
  const geometry=tracked.head.getObjectByName('Skin').geometry
  for(const [compact,budget,max] of [[true,1,2],[false,1,4],[true,0,1]]){
    fruit.layer.update(batch,sites,camera,800,compact,budget)
    const skins=visible(fruit.layer).filter(m=>m.name==='Skin'||m.name==='Fruitly skin')
    assert.equal(skins.reduce((sum,m)=>sum+m.count,0),batch.count)
    assert.ok(skins.every(m=>m.count<=m.instanceMatrix.count))
    const fine=skins.find(m=>m.geometry===geometry)
    assert.equal(fine.count,max)
    const pos=new Matrix4()
    fine.getMatrixAt(0,pos)
    assert.ok(Math.abs(pos.elements[14]+.451)<1e-6)
  }
})

test('A live display replaces only the fruit batch and restores it for other passes',async t=>{
  const {model,fruit,camera}=await setup(t,'apple')
  const s=model.sample({maturity:1,season:.656})
  const display=makeDisplay(model,0,null)
  t.after(()=>display.dispose())
  const original=display.batches.find(m=>m.name==='Fruit')
  camera.position.set(0,3,14)
  for(const time of [0,.5,1]){
    display.update(s,true,time,1,-1)
    display.refine(fruit.layer,camera,800,false,1)
    assert.ok(!original.visible)
    assert.equal(visible(fruit.layer).reduce((a,m)=>a+m.count,0),original.count)
    assert.ok(display.batches.find(m=>m.name==='Pedicels').visible)
  }
  display.refine(undefined,camera,800,false,1)
  assert.ok(original.visible)
  assert.equal(fruit.layer.group.parent,null)
})

test('A falling apple carries the same markings through impact and releases the map on exit',async t=>{
  const {model,fruit,camera}=await setup(t,'apple')
  const s=model.sample({maturity:1,season:.656})
  const group=new Group(),sprout=germination(model.species,model.seed)
  const organ=makeOrgan(sprout,null,s)
  t.after(()=>{organ.dispose();sprout.dispose()})
  group.add(organ.group)
  const {material,geometry}=organ.fruit,original=material.map
  const film=dispersal({group,organ},s,'cinematic')
  for(const phase of [.32,.6,.87,.2]){
    camera.position.set(0,3,14)
    film.move(phase,camera,new Vector3(),new Vector3(0,.01,.08),new Vector3(),false,fruit.layer.skin)
    assert.equal(material.map,fruit.layer.skin)
    assert.equal(organ.fruit.geometry,geometry)
  }
  film.dispose()
  assert.equal(material.map,original)
  assert.equal(organ.fruit.parent,organ.group)
})

for(const [kind,seed,sign] of [
  ['cedrusDeodara',42,1],['abiesBalsamea',42,1],['abiesProcera',42,1],['abiesAlba',42,1],
  ['abiesConcolor',7,1],['piceaPungens',179,-1],['pinusStrobus',42,-1]
])test(kind+' keeps the cone on the same side of the twig through zoom, cutting and rewind',async t=>{
  const {model,fruit}=await setup(t,kind,seed)
  assert.equal(fruit.preview.failed,false)
  const tree=model.sample({maturity:1,season:.656}),display=makeDisplay(model,0,null)
  const sprout=germination(model.species,seed),organ=makeOrgan(sprout,null,tree)
  t.after(()=>{display.dispose();organ.dispose();sprout.dispose()})
  display.update(tree,true,0,0,-1)
  const [,cones,stalks]=display.batches,pose=new Matrix4(),stem=new Matrix4()
  assert.ok(cones.count>1)
  cones.getMatrixAt(0,pose);stalks.getMatrixAt(0,stem)
  const base=new Vector3(0,-.5,0).applyMatrix4(stem)
  assert.ok((pose.elements[13]-base.y)*sign>0,'canopy centre')
  assert.ok(pose.elements[5]*sign<0,'positive local Y points back to the twig')
  const socket=organ.borne.getObjectByName('Fruit stalk').geometry.parameters.path.getPoint(1)
  for(const [stage,fine] of [[6,false],[6.8,true],[6,true]]){
    const body=fruit.preview.update(stage,fine?{rotation:0,tilt:0,depth:0}:undefined,0,fine)
    organ.update(tree,true,.5,.7,-1,true,undefined,body)
    const axis=body.head.getObjectByName('Cone axis')
    assert.ok(body.root.position.distanceTo(socket)<1e-7)
    assert.ok((axis.getWorldPosition(new Vector3()).y-body.root.getWorldPosition(new Vector3()).y)*sign>0)
    assert.ok(axis.localToWorld(new Vector3(0,.5,0)).sub(body.root.getWorldPosition(new Vector3())).y*sign<=0,'axis meets socket')
    fruit.afterDraw()
  }
  const release=fruit.preview.release(1)
  assert.ok(release.body.freed.active.size>0)
  assert.ok(release.body.head.getObjectByName('Cone axis').visible)
  assert.equal(release.body.head.getObjectByName('Cone scale group').visible,sign<0)
  if(kind==='abiesProcera')assert.equal(release.body.head.getObjectByName('Bract group').visible,false)
  assert.ok(fruit.preview.update(6).head.getObjectByName('Cone scale group').visible)
})

for(const kind of ['abiesConcolor','piceaPungens'])test(kind+' seed 42 preserves the failed history',async t=>{
  const {fruit}=await setup(t,kind)
  assert.ok(fruit.preview.failed&&fruit.preview.illustrative)
  assert.equal(fruit.preview.update(6,{tilt:0,rotation:0,depth:0}).moveCut,undefined)
})

test('Only the selected red maple half follows the flight, leaving a later sibling on its stalk',async t=>{
  const {model,fruit,camera}=await setup(t,'acerRubrum',3)
  const batch=new InstancedMesh(undefined,undefined,1)
  t.after(()=>{batch.dispose();batch.geometry.dispose();batch.material.dispose()})
  batch.setMatrixAt(0,new Matrix4().makeScale(.01,.02,.01).setPosition(0,0,-12))
  fruit.layer.update(batch,Uint16Array.of(1),camera,800,false,1)
  assert.equal(visible(fruit.layer).filter(o=>o.name==='Wing').length,2)
  const detail=fruit.preview.release(1)
  assert.ok(detail?.body.freed)
  assert.equal(detail.body.head.children.filter(o=>o.name==='Wing').length,2)
  const moving=[...detail.body.freed.active].filter(o=>o.name==='Wing')
  assert.equal(moving.length,1)
  assert.equal(moving[0].userData.individual,fruit.preview.frame.h.p.seed)
  const tree=model.sample({maturity:1,season:.32}),group=new Group()
  const sprout=germination(model.species,3),organ=makeOrgan(sprout,null,tree)
  group.add(organ.group)
  const film=dispersal({group,organ},tree,'cinematic')
  t.after(()=>{film.dispose();organ.dispose();sprout.dispose()})
  for(const phase of [.4,.53,.4,.53]){
    const attached=phase<.46
    const pose=fruit.preview.release(attached?0:1)
    film.move(phase,camera,new Vector3(),new Vector3(0,.01,.08),new Vector3(),false,fruit.layer.skin,pose)
    const wings=pose.body.head.children.filter(o=>o.name==='Wing'&&o.visible)
    assert.equal(wings.length,1)
    assert.equal(wings[0].userData.individual,pose.frame.h.samara.other.p.seed)
    const selected=organ.unit.getObjectByName('Seed wing')
    assert.equal(selected.geometry,sprout.shell.getObjectByName('Seed wing').geometry)
    assert.equal(selected.userData.individual,pose.frame.h.p.seed)
    assert.ok(organ.unit.visible&&selected.visible)
    assert.equal(organ.unit.parent,attached?organ.group:film.group)
  }
})

test('Treely keeps a hollow bur oak cup through release, zoom and reverse seek',async t=>{
  const {fruit,camera,tracked}=await setup(t,'quercusMacrocarpa')
  const {layer,preview}=fruit
  const seed=preview.frame.h.p.seed
  assert.ok(tracked.head.getObjectByName('Skin'))
  const remnant=fruit.update(7,undefined,0,camera,800,true)
  assert.ok(remnant,'the twig still carries the cup when the nut leaves')
  assert.ok(remnant.head.getObjectByName('Cup'))
  assert.ok(!remnant.head.getObjectByName('Skin'))
  assert.equal(preview.frame.mass,0)
  assert.equal(preview.frame.attached,false)
  const batch=new InstancedMesh(undefined,undefined,2)
  t.after(()=>{batch.dispose();batch.geometry.dispose();batch.material.dispose()})
  for(const [i,z] of [-12,-.28].entries())batch.setMatrixAt(i,new Matrix4().makeScale(.03,.04,.03).setPosition(0,0,z))
  layer.update(batch,Uint16Array.of(3,19),camera,800,false,1)
  assert.equal(visible(layer).filter(m=>m.name==='Cup').reduce((n,m)=>n+m.count,0),2)
  assert.ok(!visible(layer).some(m=>m.name==='Skin'||m.name==='Fruitly skin'))
  const rewound=fruit.update(6,undefined,0,camera,800,true)
  assert.ok(rewound.head.getObjectByName('Skin'))
  assert.equal(preview.frame.h.p.seed,seed)
})
