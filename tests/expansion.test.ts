import assert from 'node:assert/strict'
import test from 'node:test'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {createCanvas} from '@napi-rs/canvas'
import * as T from 'three'
import {catalog,measurements,cultivarsFor,enclosedFlowers,fruitDevelopment,generateTree,phenology,releaseAt,replayParent,shedsLeaves} from '../src/engine/index.js'
import {expansion} from '../src/engine/expansion/index.js'
import {varieties} from '../src/engine/fruitly/index.js'
import {forms,template} from '../src/engine/expansion/forms.js'
import {fruitTraits} from '../src/engine/fruitly/collection.js'
import {germination} from '../src/render/germination.js'
import {makeOrgan} from '../src/render/organ.js'
import {dispersal} from '../src/render/dispersal.js'
import {profiles} from '../src/render/barkField.js'
import {surfaces} from '../src/render/bark.js'
import {fruitGeometry,organTextures,skinFamily} from '../src/render/fruit.js'

const additions=catalog.slice(160)
test('each expansion profile resolves a crown, shoot, bark surface, season and fruit study',()=>{
  const parents=new Set(catalog.slice(0,160).map(p=>p.form))
  assert.equal(additions.length,248)
  assert.deepEqual(Object.keys(forms),additions.map(p=>p.form))
  for(const p of additions){
    const t=template(p.form)
    assert.ok(t,p.form)
    for(const key of [t.habit,t.blade,t.bark])assert.ok(parents.has(key),p.form+' uses '+key)
    assert.ok(profiles[p.form].depth>0&&surfaces[p.form][0],p.id)
    assert.equal(t.season,phenology(p.form))
    assert.ok(p.display&&fruitTraits[p.form],p.id)
    assert.ok(p.funFact.text.split(/\s+/).length<35,p.id)
    assert.ok(p.refs.some(([,url])=>url===p.funFact.sourceUrl),p.form)
    assert.equal(p.location.approximate,true)
  }
})

test('stage captions describe distinct profiles and share ripe anatomy with Studio',()=>{
  for(const field of ['young','description','leaf'] as const)
    assert.equal(new Set(expansion.map(row=>row[field])).size,expansion.length,field)
  for(const p of additions){
    const example=varieties.find(v=>v.key===p.form)
    assert.ok(example,p.form)
    if(!p.display!.petals&&p.display!.bloom!=='cone')
      assert.equal(fruitDevelopment(p,.2).phase,'Pollination',p.id)
    if(!enclosedFlowers(p.form))
      assert.equal(fruitDevelopment(p,p.display!.ripeSeason??.656).note,example.note,p.id)
  }
  const walnut=additions.find(p=>p.form==='juglansRegia')!
  assert.match(fruitDevelopment(walnut,.656).note,/kernel/)
})

test('lightweight fruit and cone surfaces have pigment, relief and finite geometry at each detail level',t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>createCanvas(512,256)}})
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'document',prior);else Reflect.deleteProperty(globalThis,'document')})
  const sampled=new Set<string>()
  for(const p of additions)for(const key of [undefined,...cultivarsFor(p.form).map(c=>c.key)]){
    const family=skinFamily(p.form,key)
    assert.notEqual(family,'plain',p.form)
    if(!sampled.has(family)){
      sampled.add(family)
      const textures=organTextures(p.form,key)
      try{
        const {map,normal}=textures.skin
        assert.notEqual(map.image,normal.image)
        assert.equal(map.colorSpace,T.SRGBColorSpace)
        for(const layer of [map,normal]){
          const canvas=layer.image as HTMLCanvasElement
          assert.ok(canvas.width>=512&&canvas.height>=256,p.id)
          const pixels=canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data
          const levels=new Set<number>()
          for(let i=0;i<pixels.length;i+=64)levels.add(pixels[i])
          assert.ok(levels.size>4,family+' needs texture variation')
        }
      }finally{textures.dispose()}
    }
    for(const [hero,distant] of [[true,false],[false,false],[false,true]]){
      const mesh=fruitGeometry(p.display!.kind,hero,p.form,distant,key)
      try{
        for(const attr of ['position','normal','uv']){
          const buf=mesh.getAttribute(attr)
          assert.ok(buf.count>=100&&buf.array.every(Number.isFinite),(key??p.form)+' '+attr)
        }
        mesh.computeBoundingBox()
        const size=mesh.boundingBox!.getSize(new T.Vector3())
        assert.ok(Math.min(size.x,size.y,size.z)>.01,p.form)
      }finally{mesh.dispose()}
    }
  }
  assert.ok(sampled.size>=12)
})

test('production tree, bloom and seasonal reference plates cover all 31 groups',()=>{
  const adults=new Set(),seeds=new Set()
  let frames=0
  for(const p of additions){
    for(const suffix of ['','-0','-25','-65','-bloom','-autumn','-winter']){
      if(suffix==='-bloom'&&p.display?.bloom==='cone')continue
      if((suffix==='-winter'||suffix==='-autumn')&&phenology(p.form)==='evergreen')continue
      const path=p.id+suffix+'.webp'
      const data=readFileSync((suffix?'tests/baseline/':'public/atlas/')+path)
      assert.equal(data.toString('ascii',8,12),'WEBP',path)
      if(!suffix||suffix==='-winter'&&shedsLeaves(p.form))
        assert.ok(data.equals(readFileSync('src/render/bakes/habitat/'+path)),path)
      if(suffix==='-bloom')assert.ok(data.equals(readFileSync('public/atlas/'+path)),path)
      if(!suffix||suffix==='-0'){
        const set=suffix?seeds:adults
        const digest=createHash('sha256').update(data).digest('hex')
        assert.ok(!set.has(digest),path+' duplicates another view')
        set.add(digest)
      }
      frames++
    }
  }
  assert.equal(frames,1654)
})

test('sour cherry exposes the pit before separation and restores the rind on rewind',t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>createCanvas(512,256)}})
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'document',prior);else Reflect.deleteProperty(globalThis,'document')})
  const model=generateTree({species:'prunus-cerasus',treeVariety:'prunusCerasus-montmorency'})
  const adult=model.sample({maturity:1,season:.656}),sprout=germination(model.species,42)
  const group=new T.Group(),organ=makeOrgan(sprout,null,adult)
  group.add(sprout.group,organ.group)
  const shot=dispersal({group,organ},adult)
  const camera=new T.PerspectiveCamera(32,1.33,.000001,5000)
  try{
    const view=(time:number)=>{
      organ.update(replayParent(adult,time),true,0,0,-1)
      camera.position.set(.3,adult.height*.51,adult.height*3)
      shot.move(time,camera,new T.Vector3(0,adult.height*.5,0),new T.Vector3(.13,.15,.5),new T.Vector3(0,.11,0))
      const skin=organ.body!.geometry.getAttribute('color')
      let cut=0
      for(let i=0;i<skin.count;i++)if(skin.getW(i)<.48)cut++
      return cut/skin.count
    }
    assert.equal(view(.29),0)
    assert.equal(organ.body!.getObjectByName('Fruit wall fragment'),undefined)
    assert.ok(organ.releaseSpan<1.25*model.species.display!.fruitWidth)
    const half=view(.375)
    assert.ok(half>0&&half<1)
    assert.equal(view(releaseAt),1)
    assert.ok(organ.unit.visible&&!organ.body!.visible)
    assert.equal(view(.375),half)
    assert.equal(view(.29),0)
    assert.ok(organ.body!.visible)
  }finally{shot.dispose();organ.dispose();sprout.dispose()}
})

test('large-leaf mangrove roots rise from the mud and return below the water between knees',()=>{
  for(const seed of [42,179]){
    const tree=generateTree({species:'bruguiera-gymnorhiza',seed})
    assert.equal(tree.sample({maturity:0}).seedling.stage,'Floating')
    assert.ok(tree.sample({maturity:.102}).seedling.root>0)
    const {centers,seedling}=tree.sample({maturity:1})
    const roots=tree.axes.filter(axis=>axis.kind==='root')
    assert.ok(roots.every(axis=>tree.axes[axis.parent].kind==='stem'))
    assert.ok(roots.some(axis=>axis.site>0),'basal buttresses')
    const cables=roots.filter(axis=>axis.site===0)
    assert.ok(cables.length>0)
    for(const cable of cables){
      const y=cable.path.map((_,i)=>centers[4*(cable.offset+i)+1])
      const rises=y.filter((h,i)=>h>seedling.water&&y[i-1]<=seedling.water)
      assert.ok(rises.length>=2,'separate knees clear the water')
      assert.ok(y[0]<=0&&y[y.length-1]<=0,'both ends in mud')
    }
  }
})

test('Turkish hazel primaries start near horizontal and turn upward',()=>{
  for(const seed of [1,7,17,31,42,57,91,123,179,256,613,1024]){
    const model=generateTree({species:'corylus-colurna',seed})
    const tree=model.sample({maturity:1,season:.39})
    const limbs=measurements(tree).filter(b=>b.kind==='branch'&&b.order===1)
    assert.equal(limbs.length,21)
    const angles=limbs.map(b=>b.angle_deg!).sort((a,b)=>a-b)
    const median=angles[10]
    assert.ok(median>=75&&median<=105,'seed '+seed+' median '+median)
    for(const {id} of limbs){
      const path=model.axes[id].path
      assert.ok(path.at(-1)![1]>path[Math.floor(path.length/2)][1])
    }
  }
})
