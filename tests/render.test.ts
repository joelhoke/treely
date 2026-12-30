import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {catalog,generateTree} from '../src/engine/index.js'
import {bakedShoot,preloadShoots} from '../src/render/bakes.js'
import {corolla,petalGrid} from '../src/render/bloom.js'
import {plant,skeleton,bakeWood} from '../src/render/plants.js'
import {leafSurface} from '../src/render/textures.js'

test('scaffold collars follow the live trunk, retaining the parent grain on the inner rim',()=>{
  const model=generateTree({species:'quercus-robur',seed:42}),g=skeleton(model)
  const limb=model.axes.filter(b=>b.order===1&&b.kind==='branch'&&b.shed>1).sort((a,b)=>b.radius[0]-a.radius[0])[0]
  const site=model.axes[limb.parent].offset+limb.site
  const info=g.getAttribute('info'),blend=g.getAttribute('fork')
  const rim:number[]=[],shoulder:number[]=[]
  for(let i=0;i<info.count;i++){
    if(info.getY(i)!==limb.id||!blend.getX(i))continue
    assert.equal(info.getW(i),site)
    if(blend.getX(i)>.97)rim.push(i)
    if(blend.getX(i)>.35&&blend.getX(i)<.65)shoulder.push(i)
  }
  assert.ok(rim.length&&shoulder.length)
  for(const maturity of [.56,1]){
    const s=model.sample({maturity}),wood=bakeWood(g,s,1)
    const center=new T.Vector3().fromArray(s.centers,4*site),radius=s.centers[4*site+3]
    const distance=(i:number)=>{
      const v=new T.Vector3().fromBufferAttribute(wood.getAttribute('position'),i).sub(center)
      return Math.hypot(v.x,v.z)/radius
    }
    const average=(indices:number[])=>indices.reduce((sum,i)=>sum+distance(i),0)/indices.length
    assert.ok(Math.abs(average(rim)-1)<.13,'Collar must meet the trunk at both ages')
    assert.ok(average(shoulder)>average(rim),'Branch rounds out of the trunk')
    assert.ok(wood.index!.array.every(i=>info.getZ(i)===1))
    wood.dispose()
  }
  g.dispose()
})

test('oak blades have four repeatable silhouettes, relief and a common petiole',t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(512,512)},configurable:true})
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'document',prior);else Reflect.deleteProperty(globalThis,'document')})
  const p=catalog.find(p=>p.form==='oak')!
  const {map,normal}=leafSurface(p)
  assert.ok(normal&&map.userData.leafAtlas)
  assert.equal(normal.colorSpace,T.NoColorSpace)
  const n=map.image.width/2,areas=new Set()
  for(let tile=0;tile<4;tile++){
    const x=(tile%2)*n,y=Math.floor(tile/2)*n
    const pixels=map.image.getContext('2d')!.getImageData(x,y,n,n).data
    const relief=normal.image.getContext('2d')!.getImageData(x,y,n,n).data
    assert.ok(pixels[4*((n-1)*n+n/2)+3]>128)
    areas.add(pixels.filter((v,i)=>i%4===3&&v>128).length)
    assert.ok(relief.some((v,i)=>i%4===0&&Math.abs(v-128)>36))
  }
  assert.equal(areas.size,4)
  map.dispose();normal.dispose()
})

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
      // The cherry stays on the stalk during feeding. Only the pit travels.
      const maps=[pieces[1].material.map!,petals.material.map!,organ.body!.material.map!,organ.body!.material.normalMap!,pieces[1].material.normalMap!]
      assert.equal(pieces.at(-1)!.material.map,maps[0])
      assert.equal(pieces.at(-1)!.material.normalMap,maps[4])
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
          organ.body!.worldToLocal(tip)
          assert.ok(Math.hypot(tip.x,tip.z)<.001&&tip.y>.35&&tip.y<.422,'stalk enters cherry socket')
        }
      }
      tree.dispose()
      assert.deepEqual(counts,[1,1,1,1,1])
    }
  }finally{
    if(prior)Object.defineProperty(globalThis,'document',prior)
    else Reflect.deleteProperty(globalThis,'document')
  }
})

test('binary downloads reject failed reads and truncated GLBs before a file is offered',async()=>{
  const {binaryModel}=await import('../src/render/export.js')
  assert.throws(()=>binaryModel(null),/Incomplete/)
  assert.throws(()=>binaryModel(new ArrayBuffer(12)),/Incomplete/)
  const json=new TextEncoder().encode('{"asset":{"version":"2.0"}} ')
  const file=new ArrayBuffer(20+json.length),view=new DataView(file)
  for(const [i,value] of [0x46546c67,2,file.byteLength,json.length,0x4e4f534a].entries())view.setUint32(4*i,value,true)
  new Uint8Array(file,20).set(json)
  const glb=binaryModel(file)
  assert.equal(glb.type,'model/gltf-binary')
  assert.deepEqual(await glb.arrayBuffer(),file)
  assert.throws(()=>binaryModel(file.slice(0,-4)),/Invalid GLB/)
  view.setUint32(0,0,true)
  assert.throws(()=>binaryModel(file),/Invalid GLB/)
})
