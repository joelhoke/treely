import {createCanvas} from '@napi-rs/canvas'
import {Color} from 'three'
import {leafSurface} from '../src/render/textures.js'
import {bakeWood,skeleton,woodProfile} from '../src/render/plants.js'
import {generateTree} from '../src/engine/index.js'
import assert from 'node:assert/strict'
import test from 'node:test'

test('Japanese maple selections keep the reported blade lobes and coral pigment on fine twigs',t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(512,512)},configurable:true})
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'document',prior);else Reflect.deleteProperty(globalThis,'document')})
  const maple=(treeVariety:string)=>generateTree({species:'acer-palmatum',seed:42,treeVariety})
  const red=maple('japanese-bloodgood'),coral=maple('japanese-sango-kaku')
  const blades=(p:typeof red.species)=>{
    const {map,normal}=leafSurface(p)
    const canvas=map.image as HTMLCanvasElement
    // Scan the first tile on an arc across the blade, starting and
    // finishing clear of the petiole. Count separate runs of tissue.
    const side=canvas.width/2
    const pixels=canvas.getContext('2d')!.getImageData(0,side,side,side).data
    let lobes=0,inside=false
    for(let i=0;i<480;i++){
      const a=(i/480-.5)*4.5
      const x=Math.floor(side*(.5+.29*Math.sin(a))),y=Math.floor(side*(.69-.29*Math.cos(a)))
      const hit=pixels[4*(x+side*y)+3]>125
      if(hit&&!inside)lobes++
      inside=hit
    }
    normal?.dispose();map.dispose()
    return lobes
  }
  assert.equal(blades(red.species),5)
  assert.equal(blades(coral.species),7)
  assert.equal(woodProfile(red.species),red.species)
  const geometry=skeleton(coral)
  const baked=bakeWood(geometry,coral.sample({maturity:1,season:.95}))
  try{
    const color=baked.getAttribute('color'),base=new Color(woodProfile(coral.species).colors[0])
    const target=new Color(coral.species.habit!.twig!),old=new Color(coral.species.colors[0])
    const pigment=new Color()
    let young=0,mature=0
    for(let i=0;i<color.count;i++){
      pigment.fromBufferAttribute(color,i).multiply(base)
      if(Math.abs(pigment.r-target.r)<.005&&Math.abs(pigment.g-target.g)<.005&&Math.abs(pigment.b-target.b)<.005)young++
      if(pigment.r<=old.r+.003)mature++
    }
    assert.ok(young>0&&mature>0)
  }finally{geometry.dispose();baked.dispose()}
})
