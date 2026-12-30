import test from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {catalog} from '../src/engine/index.js'
import {leafSurface} from '../src/render/textures.js'
import {finishBark} from '../src/render/bark.js'

test('the middle sinuses of all four bur oak blades cut nearly to the midrib',t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(512,512)},configurable:true})
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'document',prior);else Reflect.deleteProperty(globalThis,'document')})
  const {map,normal}=leafSurface(catalog.find(p=>p.form==='quercusMacrocarpa')!)
  const n=map.image.width/2
  for(let tile=0;tile<4;tile++){
    const pixels=map.image.getContext('2d')!.getImageData((tile%2)*n,Math.floor(tile/2)*n,n,n).data
    function widths(from:number,to:number){
      const values=[]
      for(let y=Math.floor(n*from);y<n*to;y++){
        let width=0
        for(let x=0;x<n;x++)if(pixels[4*(y*n+x)+3]>128)width++
        values.push(width)
      }
      return values
    }
    const throat=Math.min(...widths(.44,.58))
    assert.ok(throat>.04*n&&throat<.2*n)
    assert.ok(Math.max(...widths(.2,.44))>3.5*throat)
    assert.ok(Math.max(...widths(.58,.8))>2.5*throat)
  }
  map.dispose();normal?.dispose()
})

test('American persimmon adds deep furrows to both pigment and normals on a neutral donor',()=>{
  const canvas=()=>createCanvas(1024,1024) as unknown as HTMLCanvasElement
  const source=canvas(),map=canvas(),normal=canvas()
  for(const c of [source,normal]){
    const ctx=c.getContext('2d')!
    ctx.fillStyle=c===source?'#808080':'#8080ff'
    ctx.fillRect(0,0,1024,1024)
  }
  finishBark(map,catalog.find(p=>p.form==='diospyrosVirginiana')!,source,normal,42)
  const row=(c:HTMLCanvasElement)=>c.getContext('2d')!.getImageData(0,512,1024,1).data.filter((_,i)=>i%4===0)
  assert.ok(Math.min(...row(map))<.45*Math.max(...row(map)))
  assert.ok(Math.max(...row(normal))-Math.min(...row(normal))>100)
})
