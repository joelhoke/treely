import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {catalog,generateTree} from '../src/engine/index.js'
import {bakedShoot,preloadShoots} from '../src/render/bakes.js'
import {corolla,petalGrid} from '../src/render/bloom.js'
import {plant} from '../src/render/plants.js'

test('all flowering forms use a complete study grid and a smaller defocused mesh',()=>{
  assert.deepEqual(petalGrid,{steps:12,across:8})
  for(const {form,display:d} of catalog){
    if(!d||d.bloom==='cone')continue
    const study=corolla(d,form,'study'),full=corolla(d,form),far=corolla(d,form,'distant')
    assert.ok(study.attributes.position.count>=d.petals*13*9,form)
    assert.ok(study.index!.count>full.index!.count&&far.index!.count<full.index!.count,form)
    for(const g of [study,full,far]){
      const count=g.attributes.position.count
      for(const attr of Object.values(g.attributes)){
        assert.equal(attr.count,count,form)
        assert.ok(attr.array.every(Number.isFinite),form)
      }
      assert.ok(g.index!.array.every(i=>i<count),form)
      g.dispose()
    }
  }
})

test('preloading one shape skips unrelated sheets and preserves the library default',async()=>{
  const requests:string[]=[]
  class Sheet {
    src=''
    async decode(){requests.push(this.src.split('/').at(-1)!)}
  }
  const prior=Object.getOwnPropertyDescriptor(globalThis,'Image')
  Object.defineProperty(globalThis,'Image',{value:Sheet,configurable:true})
  try{
    await preloadShoots('pear')
    assert.deepEqual(requests,[])
    await Promise.all([preloadShoots('pine'),preloadShoots('pine')])
    assert.deepEqual(requests,['pine.webp'])
    assert.ok(bakedShoot('pine'))
    await preloadShoots()
    assert.deepEqual(requests.sort(),['larch.webp','pine.webp','sequoia.webp','spruce.webp'])
  }finally{
    if(prior)Object.defineProperty(globalThis,'Image',prior)
    else Reflect.deleteProperty(globalThis,'Image')
  }
})

test('Inspect keeps its study, maps and full canopy for export through a season change',async()=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(512,512)},configurable:true})
  try{
    for(const species of ['pyrus-communis','prunus-avium']){
      const model=generateTree({species,seed:42})
      const tree=plant(model,true)
      await tree.ready
      const {organ,display,pieces}=tree
      const [flowers,fruit]=display!.batches
      const petals=organ.group.getObjectByName('Floral parts')!.children[0].children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
      const maps=[pieces[1].material.map!,petals.material.map!,organ.fruit!.material.map!,organ.fruit!.material.normalMap!]
      assert.equal(pieces.at(-1)!.material.map,maps[0])
      assert.equal(flowers.material.map,maps[1])
      assert.equal(fruit.material.map,maps[2])
      const counts=maps.map(()=>0)
      maps.forEach((map,i)=>map.addEventListener('dispose',()=>counts[i]++))
      const study=petals.geometry
      for(const [mesh,season] of [[flowers,.155],[fruit,.656],[flowers,.155]] as const){
        tree.update(model.sample({maturity:1,season}),0,true,0,-1,-1,1,false)
        const full=mesh.geometry,count=mesh.count
        assert.ok(count>0)
        display!.defocus(true)
        assert.ok(mesh.geometry.index!.count<full.index!.count/3)
        assert.equal(petals.geometry,study)
        display!.defocus(false)
        assert.equal(mesh.count,count)
        assert.equal(mesh.geometry,full)
        if(species==='prunus-avium'&&mesh===fruit){
          const stalk=organ.group.getObjectByName('Fruit stalk') as T.Mesh<T.TubeGeometry>
          const tip=stalk.localToWorld(stalk.geometry.parameters.path.getPointAt(1))
          organ.fruit!.worldToLocal(tip)
          assert.ok(Math.hypot(tip.x,tip.z)<.001&&tip.y>.35&&tip.y<.422,'stalk enters cherry socket')
        }
      }
      tree.dispose()
      assert.deepEqual(counts,[1,1,1,1])
    }
  }finally{
    if(prior)Object.defineProperty(globalThis,'document',prior)
    else Reflect.deleteProperty(globalThis,'document')
  }
})
