import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {catalog,generateTree} from '../src/engine/index.js'
import {seedFinish} from '../src/render/seedCoats.js'
import {germination} from '../src/render/germination.js'

test('every new species has its own dispersal-unit profile',()=>{
  const entries=new Set<string>()
  for(const p of catalog.slice(0,160))assert.equal(seedFinish(p),undefined,p.form)
  for(const p of catalog.slice(160)){
    const finish=seedFinish(p)
    assert.ok(finish,p.form)
    const {shape,color,breadth,wing}=finish
    assert.match(color,/^#[a-f0-9]{6}$/)
    assert.ok(breadth>0&&breadth<1.5,p.form)
    assert.equal(!!wing,['wing','double','samara'].includes(p.origin.kind),p.form)
    if(wing==='maple'&&p.form.startsWith('acer')){
      assert.ok(Math.abs(4.24*p.origin.mm/(1000*p.display!.fruitLength)-1)<.12,p.form)
      assert.equal(p.origin.cotyledons,2)
    }
    if(p.family==='Pinaceae')assert.ok(p.origin.cotyledons>=4,p.form)
    entries.add([shape,color,breadth,wing].join('/'))
  }
  assert.equal(entries.size,248)
})

test('stones, glossy seeds and paper wings use textured geometry that opens and rewinds',t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{configurable:true,value:{createElement:()=>createCanvas(512,256)}})
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'document',prior);else Reflect.deleteProperty(globalThis,'document')})
  const cases:Record<string,number>={
    prunusArmeniaca:0,juglansRegia:0,prunusAmygdalus:0,dimocarpusLongan:0,citrusLimon:0,
    phoenixDactylifera:0,coffeaCanephora:0,quercusRubra:0,acerRubrum:1,ulmusGlabra:1,
    moringaOleifera:3,carpinusCaroliniana:3,combretumImberbe:4,shoreaRobusta:5,
    pinusStrobus:1,tabebuiaRosea:2,avicenniaMarina:0,bruguieraGymnorhiza:0
  }
  for(const [form,count] of Object.entries(cases)){
    const p=catalog.find(p=>p.form===form)!
    const m=generateTree({species:p.id,seed:42}),sprout=germination(p,42)
    try{
      const shell=sprout.shell
      const body=shell.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
      const wings=shell.children.filter((v):v is typeof body=>v.name==='Seed wing')
      assert.equal(wings.length,count,form)
      for(const mesh of [body,...wings]){
        assert.equal(mesh.material.vertexColors,true)
        assert.ok(mesh.material.map?.image,form)
        const geometry=mesh.geometry
        const colors=geometry.getAttribute('color').array
        assert.ok(colors.every(n=>n>=0&&n<=1),form)
        assert.ok(colors.some((n,i)=>n!==colors[i%3]),form)
        for(const attribute of ['position','normal','uv']){
          const values=geometry.getAttribute(attribute)
          assert.ok(values.array.every(Number.isFinite),form)
          assert.equal(values.count,colors.length/3,form)
        }
      }
      const measure=(maturity:number)=>{
        sprout.update(m.sample({maturity}),true)
        sprout.group.updateMatrixWorld(true)
        return shell.children.map(v=>v.matrixWorld.toArray())
      }
      const before=measure(0)
      assert.notDeepEqual(measure(.084),before,form)
      assert.deepEqual(measure(0),before,form)
    }finally{sprout.dispose()}
  }
})
