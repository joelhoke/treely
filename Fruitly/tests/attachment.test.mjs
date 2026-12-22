import test from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {Vector3} from 'three'
import {generateTree} from '../../src/engine/index.ts'
import {focusedMember,orchardSites} from '../../src/engine/fruitly/crop.ts'
import {speciesId,version} from '../../src/engine/fruitly/index.ts'
import {germination} from '../../src/render/germination.ts'
import {makeOrgan} from '../../src/render/organ.ts'
import {legacySpecimen,treeStudy} from '../attachment.ts'
import {closeup} from '../closeup.ts'
import {replayQuery,savedTree} from '../record.ts'
import {surfaceDepth,sweepCut} from '../slice.ts'

const grow=(name,seed=42)=>generateTree({species:speciesId[name],seed})
function useCanvas(t){
  const previous=globalThis.document
  globalThis.document={createElement:()=>createCanvas(512,512)}
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document})
}

test('A section follows the live stalk and leaves the original shoot intact on exit',async t=>{
  useCanvas(t)
  for(const kind of ['apple','pepper','pine']){
    const model=grow(kind),tree=model.sample({maturity:1,season:.656})
    const sprout=germination(model.species,model.seed),organ=makeOrgan(sprout,null,tree)
    const preview=await closeup(model)
    const cut={tilt:0,depth:0,rotation:0}
    const detail=preview.update(6,cut)
    assert.ok(detail,kind)
    assert.equal(preview.update(6,cut),detail)
    assert.equal(detail.root.getObjectByName('Pedicel'),undefined)
    const face=detail.head.children.find(part=>part.name.endsWith(' · section'))
    assert.ok(face,kind)
    const skin=detail.tissues.find(t=>t.mesh.material.clippingPlanes?.length)
    assert.ok(skin,kind)
    const socket=organ.borne.getObjectByName('Fruit stalk').geometry.parameters.path.getPoint(1)
    for(const time of [0,.8,2.5]){
      organ.update(tree,true,time,1,-1,true,undefined,detail)
      assert.ok(detail.root.position.distanceTo(socket)<1e-7)
      assert.equal(organ.unit.visible,false)
      assert.ok(!organ.fruit?.visible)
      const plane=skin.mesh.material.clippingPlanes[0]
      const point=face.localToWorld(new Vector3().fromBufferAttribute(face.geometry.attributes.position,0))
      assert.ok(Math.abs(plane.distanceToPoint(point))<1e-7,kind+' clipping plane follows the cut')
    }
    organ.update(tree,true,0,0,-1)
    assert.equal(detail.root.parent,null)
    if(organ.fruit)assert.ok(organ.fruit.visible)
    preview.dispose();organ.dispose();sprout.dispose()
  }
})

test('Treely uses the studio sweep in both directions and can reverse the visible section',async t=>{
  useCanvas(t)
  const preview=await closeup(grow('apple'))
  t.after(()=>preview.dispose())
  const cut={tilt:0,depth:0,rotation:0}
  const whole=preview.update(6)
  const radius=preview.frame.width/2
  const outer={...cut,depth:surfaceDepth(whole.root,whole.head,radius,cut)}
  const half=sweepCut(outer,cut,.5)
  const piece=preview.update(6,cut,425)
  const check=plane=>{
    const face=piece.head.getObjectByName('Skin · section')
    assert.ok(Math.abs(face.geometry.attributes.position.getZ(0)-plane.depth*radius)<.002)
  }
  assert.ok(preview.animating)
  check(half)
  // Begin clearing mid-sweep, then interrupt the return without a jump.
  assert.equal(preview.update(6,undefined,210),piece)
  const retreat=sweepCut(outer,half,.5)
  check(retreat)
  assert.equal(preview.update(6,cut,315),piece)
  check(sweepCut(retreat,cut,.5))
  assert.equal(preview.update(6,{...cut},315),piece)
  assert.equal(preview.animating,false)
  check(cut)
  const core=piece.head.getObjectByName('Core · section')
  assert.equal(core.material.polygonOffsetUnits,-256)
  assert.ok(core.castShadow&&core.material.clipShadows)
  assert.equal(preview.update(6,undefined,425),piece)
  check(half)
  const restored=preview.update(6,undefined,425)
  assert.equal(preview.animating,false)
  assert.equal(restored.moveCut,undefined)
  assert.equal(restored.head.getObjectByName('Skin').geometry,whole.head.getObjectByName('Skin').geometry)
  assert.equal(preview.update(6),restored)
})

test('Zoom changes the mesh only, and a reduced-motion update immediately finishes any section',async t=>{
  useCanvas(t)
  const preview=await closeup(grow('apple'))
  t.after(()=>preview.dispose())
  const cut={tilt:0,depth:0,rotation:0}
  const far=preview.update(6,undefined,0,false)
  const {frame,textures}=preview
  const skin=o=>o.head.getObjectByName('Skin').geometry
  const near=preview.update(6)
  assert.ok(skin(near).attributes.position.count>skin(far).attributes.position.count)
  assert.equal(preview.update(6),near)
  const opening=preview.update(6,cut,100,false)
  assert.ok(preview.animating)
  assert.equal(skin(opening),skin(near))
  assert.equal(preview.update(6,cut),opening)
  assert.equal(preview.animating,false)
  preview.update(6,undefined,120)
  assert.ok(preview.animating)
  const restored=preview.update(6,undefined,0,false)
  assert.equal(preview.animating,false)
  assert.equal(skin(restored),skin(far))
  assert.equal(preview.frame,frame)
  assert.equal(preview.textures,textures)
})

test('The Treely close-up and full library retain the same season, attachment and skin',async()=>{
  for(const kind of ['apple','peach','cacao','pine']){
    const model=grow(kind)
    const {h,tree}=await treeStudy(model)
    const sites=orchardSites(model,h.v,0)
    assert.equal(tree.mode,'specimen')
    assert.equal(tree.member,focusedMember(model,sites))
    assert.deepEqual(h.p,sites[tree.member].individual)
    assert.equal(h.reason,null)
    const early=await treeStudy(model,1)
    assert.deepEqual(early.tree,tree)
    assert.deepEqual(early.h.c.s,h.c.s)
    assert.equal(early.h.skinSeed,h.skinSeed)
  }
})

test('A failed tracked apple remains on its own spur, even when a ripe example exists elsewhere',async t=>{
  useCanvas(t)
  const model=grow('apple',10)
  const {h,tree}=await treeStudy(model)
  const sites=orchardSites(model,h.v,0)
  assert.ok(h.reason)
  assert.equal(tree.member,focusedMember(model,sites))
  assert.deepEqual(h.p,sites[tree.member].individual)
  const preview=await closeup(model)
  t.after(()=>preview.dispose())
  const cut={tilt:0,depth:0,rotation:0}
  preview.update(3,cut,125)
  assert.ok(preview.failed&&!preview.illustrative)
  const tracked=preview.textures
  assert.deepEqual(preview.frame.h.p,h.p)
  const example=preview.update(6,cut,16)
  assert.ok(preview.illustrative&&!preview.animating)
  assert.equal(example.moveCut,undefined)
  assert.equal(preview.frame.h.reason,null)
  assert.notEqual(preview.frame.h.p.seed,h.p.seed)
  assert.notEqual(preview.textures,tracked)
  preview.update(3)
  assert.ok(preview.failed&&!preview.illustrative)
  assert.equal(preview.textures,tracked)
  assert.deepEqual(preview.frame.h.p,h.p)
})

test('A shared specimen reopens the full studio, and another species never inherits its branch',async()=>{
  const {h,tree}=await treeStudy(grow('apple'))
  const record={version,tree,variety:h.v.key,individual:h.p,season:h.c.s,position:4.5,
    cut:{tilt:-3,rotation:16,depth:0},align:'stage'}
  const query=replayQuery([record],'treely')
  assert.equal(query.get('fruitly'),'1')
  assert.equal(query.get('align'),'stage')
  assert.equal(query.get('cut'),'-3,16,0')
  assert.equal(query.get('growth'),'4.5')
  assert.deepEqual(savedTree(query,h.v),tree)
  assert.equal(query.get('mode'),'specimen')
  const {h:cacao}=await treeStudy(grow('cacao'))
  const other={...record,tree:undefined,variety:cacao.v.key,individual:cacao.p,season:cacao.c.s}
  const detached=replayQuery([other],'treely')
  assert.equal(detached.get('fruitly'),'1')
  assert.equal(detached.get('species'),speciesId.cacao)
  assert.equal(detached.get('mode'),'specimen')
  assert.equal(savedTree(detached,cacao.v),undefined)
  assert.equal(replayQuery([other]).has('fruitly'),false)
})

test('Old tree and branch links recover the selected flower as an individual',async()=>{
  const model=grow('apple'),{h}=await treeStudy(model)
  const site=orchardSites(model,h.v,0)[4]
  for(const mode of ['tree','branch','specimen','']){
    const q=new URLSearchParams('species=malus-domestica&seed=42&member=4'+(mode?'&mode='+mode:''))
    const saved=legacySpecimen(model,h.v,0,0,savedTree(q,h.v))
    assert.deepEqual(saved.individual,site.individual)
    assert.equal(saved.tree.mode,'specimen')
    assert.equal(saved.tree.member,4)
  }
})
