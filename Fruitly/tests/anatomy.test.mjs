import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {climate,dayForStage,develop,example,individual,locations,sample,legacyVarieties as varieties,version} from '../../src/engine/fruitly/index.ts'
import {direction} from '../../src/render/fruitly/cut.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'
import {flip,surfaceDepth,sweepCut} from '../slice.ts'
import {replayQuery} from '../record.ts'
const maps={body:{bump:new T.Texture(),color:new T.Texture(),update(){}},petal:new T.Texture(),leaf:new T.Texture()}
const run=v=>{
 const c=climate(v,{place:locations(v.kind)[0],year:2020,weatherSeed:null})
 return develop(v,c,example(v,c))
}
const cut={depth:0,rotation:0,tilt:90}
const part=(o,name)=>o.tissues.filter(t=>t.mesh.name===name)
for(const v of varieties)test(v.name+' · changing tissue geometry and section alignment',()=>{
 const h=run(v)
 for(const stage of [0,1,1.75,2,2.5,3,4,5,6]){
   const f=sample(h,dayForStage(h,stage))
   for(const plane of [cut,{...cut,tilt:0},{tilt:34,rotation:-55,depth:.12}]){
     const g=specimen(f,maps,plane,true)
     g.updateCut()
     const caps=g.head.children.filter(c=>c.name.endsWith(' · section'))
     const normal=direction(plane)
     assert.ok(caps.some(x=>x.name==='Skin · section'))
     assert.ok(caps.some(x=>x.name===(v.kind==='orange'?'Pith':'Flesh')+' · section'))
     for(const face of caps){
       const pts=face.geometry.getAttribute('position')
       const v3=new T.Vector3()
       for(let j=0;j<pts.count;j++){
         const z=v3.fromBufferAttribute(pts,j).dot(normal)
         assert.ok(Math.abs(z-plane.depth*f.width/2)<.002)
       }
     }
     if(v.kind==='apple'){
       assert.equal(part(g,'Seed chamber').length,5)
       assert.equal(part(g,'Pip').length,f.day<h.set?0:h.seeds)
     }else if(v.kind==='cherry'){
       assert.equal(part(g,'Endocarp').length,1)
       assert.equal(part(g,f.day<h.set?'Ovule':'Kernel').length,1)
     }else{
       assert.equal(part(g,'Segment').length,h.sectors)
       assert.equal(part(g,'Segment membrane').length,h.sectors)
       assert.equal(part(g,'Citrus axis').length,1)
       const sacs=part(g,'Juice sacs')
       assert.equal(sacs.length,f.progress>.025?h.sectors:0)
       for(const {mesh} of sacs)assert.ok(mesh.isInstancedMesh&&mesh.count>0)
       if(v.key==='navel'){
         assert.equal(part(g,'Orange seed').length,0)
         assert.equal(part(g,'Secondary fruit').length,1)
       }
     }
     const disposed=new Set()
     g.root.traverse(o=>{if(o.isMesh)o.geometry.addEventListener('dispose',()=>disposed.add(o.geometry))})
     g.dispose()
     assert.ok(disposed.size>=caps.length)
   }
 }
})
test('A shallow Gala stroke cuts the shoulder and leaves the stem recess open',()=>{
 const gala=varieties.find(v=>v.key==='gala')
 const h=develop(gala,climate(gala,{place:'yakima',year:2024,weatherSeed:null}),individual(42))
 const plane={tilt:83.8,rotation:94.9,depth:.645}
 const o=specimen(sample(h,h.end),maps,plane,true)
 const down=new T.Vector3(0,-1,0).transformDirection(o.head.matrixWorld)
 const hits=(x,z)=>{
   const ray=new T.Raycaster(o.head.localToWorld(new T.Vector3(x,60,z)),down)
   return ray.intersectObject(o.head.getObjectByName('Skin · section'),false).length
 }
 for(const p of [plane,flip(plane),{...plane,depth:.4},plane]){
   o.moveCut(p)
   o.head.updateWorldMatrix(true,true)
   assert.equal(hits(0,0),p.depth===.4?1:0)
   assert.equal(hits(1,17),1)
 }
 o.dispose()
})
test('Cross a pip, slide beyond it, then return to the same intersection',()=>{
 const h=run(varieties[0]),f=sample(h,h.end)
 const slice=depth=>{
   const o=specimen(f,maps,{...cut,depth},true)
   const result=o.head.children.filter(o=>o.name==='Pip · section').map(o=>o.geometry.getAttribute('position').array)
   o.dispose()
   return result
 }
 const a=slice(.05)
 assert.ok(a.length>0)
 assert.equal(slice(.6).length,0)
 assert.deepEqual(slice(.05),a)
})
test('The moving cut intersects leaf blades and the pedicel in exactly the same plane as the fruit',()=>{
 for(const v of varieties){
   const h=run(v),f=sample(h,h.end),radius=f.width*.5
   const plane={depth:0,rotation:0,tilt:0}
   const [whole,a,b]=[null,plane,flip(plane)].map(c=>specimen(f,maps,c,true))
   whole.root.updateMatrixWorld()
   for(const piece of [a,b]){
     assert.equal(piece.span,whole.span)
     assert.equal(piece.leafLength,whole.leafLength)
     assert.ok(piece.center().equals(whole.center()))
     piece.updateCut()
     for(const name of ['Leaf','Pedicel','Stalk scar']){
       const original=whole.root.getObjectByName(name)
       const mesh=piece.root.getObjectByName(name)
       mesh.updateWorldMatrix(true,false)
       assert.ok(mesh.visible)
       assert.ok(mesh.matrixWorld.elements.every((e,i)=>Math.abs(e-original.matrixWorld.elements[i])<1e-9))
       assert.equal(mesh.material.clippingPlanes[0],piece.tissues[0].mesh.material.clippingPlanes[0])
     }
     // Put a plane through the middle of each actual mesh. A clipped surface
     // must have a filled section, including both leaves on cherries and oranges.
     for(const {mesh} of piece.tissues.filter(t=>['Leaf','Pedicel','Stalk scar'].includes(t.mesh.name))){
       const points=mesh.geometry.attributes.position
       const middle=new T.Vector3().fromBufferAttribute(points,Math.floor(points.count/2)).applyMatrix4(mesh.matrix)
       const tilt=mesh.name==='Leaf'?0:90,rotation=mesh.name==='Leaf'?90:0
       const n=direction({tilt,rotation})
       mesh.geometry.computeBoundingBox()
       const center=mesh.geometry.boundingBox.getCenter(new T.Vector3()).applyMatrix4(mesh.matrix)
       const depth=n.dot(mesh.name==='Leaf'?middle:center)/radius
       piece.moveCut({tilt,rotation,depth});piece.updateCut()
       const caps=piece.head.children.filter(o=>o.name===mesh.name+' · section')
       assert.ok(caps.length,v.name+' · '+mesh.name)
       for(const face of caps){
         const p=face.geometry.attributes.position
         assert.ok(face.geometry.index.count>=3)
         for(let j=0;j<p.count;j++)
           assert.ok(Math.abs(new T.Vector3().fromBufferAttribute(p,j).dot(n)-depth*radius)<.002)
       }
     }
   }
   const target={...plane,tilt:90}
   const start={...target,depth:surfaceDepth(whole.root,whole.head,radius,target)}
   a.moveCut(start)
   assert.equal(a.head.children.some(o=>o.name.endsWith(' · section')),false)
   for(const t of [.2,.5,.8,1])a.moveCut(sweepCut(start,target,t))
   assert.ok(a.head.getObjectByName('Skin · section'))
   assert.ok(!a.head.getObjectByName('Leaf · section'))
   assert.ok(!a.head.getObjectByName('Pedicel · section'))
   for(const o of [whole,a,b])o.dispose()
 }
})
test('Every cut face respects its neighbors as the newest plane moves',()=>{
 const h=run(varieties[0]),f=sample(h,h.end)
 const planes=[cut,{tilt:0,rotation:0,depth:0},{tilt:0,rotation:90,depth:.2}]
 const o=specimen(f,maps,planes,true)
 o.root.rotation.set(.34,.1,-.52)
 o.updateCut()
 const world=o.head.getObjectByName('Skin').material.clippingPlanes
 const faces=o.head.children.filter(m=>m.name==='Flesh · section')
 assert.equal(world.length,3)
 assert.equal(faces.length,3)
 const original=faces.map(m=>m.geometry)
 const edit={...planes[2],depth:.32}
 o.moveCut(edit)
 o.updateCut()
 const q=o.head.getWorldQuaternion(new T.Quaternion())
 for(const [i,p] of [cut,planes[1],edit].entries()){
   assert.ok(world[i].normal.distanceTo(direction(p).negate().applyQuaternion(q))<1e-8)
   assert.equal(faces[i].material.clipping,true)
   assert.deepEqual(faces[i].material.clippingPlanes,world.filter((_,j)=>j!==i))
   assert.equal(faces[i].geometry===original[i],i!==2)
 }
 o.dispose()
})
test('Recipe inputs carry the same tree specimen into the studio, including a second season and angle',()=>{
 const h=run(varieties[0])
 const a={version,variety:h.v.key,position:4.125,align:'stage',cut,individual:h.p,season:h.c.s,
   tree:{species:'malus-domestica',seed:42,member:4,branch:2,mode:'branch'}}
 const b={...a,season:{...a.season,year:2028,weatherSeed:226}}
 const params=replayQuery([a,b]),tree=replayQuery([a,b],'treely')
 assert.equal(tree.get('mode'),'specimen')
 for(const key of params.keys())assert.equal(params.get(key),tree.get(key))
 assert.equal(tree.get('member'),'4')
 assert.equal(params.get('otherWeather'),'226')
 assert.equal(params.get('cut'),'90,0,0')
 const stack={...a,previousCuts:[{tilt:0,rotation:-37,depth:.22},{tilt:13,rotation:0,depth:-.1}]}
 assert.deepEqual(replayQuery([stack]).getAll('cut'),['0,-37,0.22','13,0,-0.1','90,0,0'])
 assert.throws(()=>replayQuery([{...a,previousCuts:[{...cut,rotation:205}]}]),/Invalid section/)
 const thin={...a,cut:{...cut,depth:1.003}}
 assert.equal(replayQuery([thin]).get('cut'),'90,0,1.003')
 assert.throws(()=>replayQuery([{...a,cut:{...cut,depth:2}}]),/Invalid section/)
 assert.equal(params.get('align'),'stage')
 assert.equal(params.has('pose'),false)
 const camera={direction:[.6,.8,0],zoom:.72}
 assert.equal(replayQuery([{...a,camera}]).get('pose'),'0.6,0.8,0,0.72')
 for(const invalid of [{direction:[0,0,0],zoom:1},{...camera,zoom:-1},{...camera,direction:[1,2,3,4]}])
   assert.throws(()=>replayQuery([{...a,camera:invalid}]))
 assert.throws(()=>replayQuery([{...a,version:'0.1'}]))
 assert.throws(()=>replayQuery([{...a,season:{place:'unknown'}}]))
 assert.throws(()=>replayQuery([{...a,individual:{...a.individual,seed:-3}}]))
})
