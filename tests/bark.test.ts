import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Vector3} from 'three'
import {createCanvas} from '@napi-rs/canvas'
import {catalog,generateTree,toCSV,toJSON} from '../src/engine/index.js'
import {barkField,barkSeed,grain,profiles,warp} from '../src/render/barkField.js'
import {bakeGrain,grainStrength,trunkSurface,surfaces} from '../src/render/bark.js'
import {skeleton,bakeWood} from '../src/render/plants.js'

test('each species has a cylindrical bark field independent of its scanned material',()=>{
  assert.deepEqual(Object.keys(profiles).sort(),catalog.map(p=>p.form).sort())
  for(const p of catalog){
    const model=generateTree({species:p.id,seed:42}),stem=model.axes[0]
    const profile=profiles[p.form]
    assert.ok(profile.focus>.07&&profile.focus<=.24,p.id)
    const seed=barkSeed(model),mapping=grain(seed,stem,surfaces[p.form][1],false)
    const sample=barkField(model,stem,mapping)
    const r=stem.radius[2],y=profile.focus
    assert.deepEqual(sample(0,2,y,r,0),sample(1,2,y,r,0),p.id)
    const row=(u:number)=>warp(mapping,u,1.3,1)
    assert.ok(Math.abs(row(1)[0]-row(0)[0]-mapping.repeats)<1e-6&&row(0)[1]===row(1)[1],p.id)
    assert.notDeepEqual(sample(.3,2,y,r,0),sample(.3,2+mapping.scale,y,r,0),p.id)
    for(let j=0;j<64;j++){
      const s=sample(j/64,j*.38,j/64,r,0)
      assert.ok(Object.values(s).every(Number.isFinite),p.id)
      assert.ok(Math.abs(s.height)<=.105&&s.lip>=0&&s.lip<.08,p.id)
    }
  }
})

test('seeded relief is reproducible, seam continuous and strongest on ridged species',()=>{
  const maxima=new Map<string,number>()
  for(const species of ['platanus-occidentalis','sequoiadendron-giganteum','fagus-grandifolia','quercus-suber','betula-papyrifera']){
    const m=generateTree({species}),g=skeleton(m)
    const {barkShape:shape,barkTint:tint,uv,info}=g.attributes
    const N=g.userData.stemSides
    let peak=0,limb=0
    for(let i=0;i<shape.count;i++){
      const height=Math.abs(shape.getW(i))*.125
      if(info.getY(i)===0)peak=Math.max(peak,height)
      else if(m.axes[info.getY(i)].kind==='branch')limb=Math.max(limb,height)
    }
    assert.ok(peak>0&&peak<=.125&&limb>0,species)
    maxima.set(m.species.form,peak)
    for(let j=0;j<m.axes[0].path.length;j++){
      const i=j*(N+1)
      assert.ok(Math.abs(uv.getY(i)-uv.getY(i+N))<1e-6)
      const span=uv.getX(i+N)-uv.getX(i)
      assert.ok(Math.abs(span-Math.round(span))<1e-5)
      for(const attr of [shape,tint])for(let k=0;k<4;k++)
        assert.equal(attr.getComponent(i,k),attr.getComponent(i+N,k),species+' ring '+j)
    }
    if(m.species.form==='sycamore'){
      const same=skeleton(generateTree({species})),other=skeleton(generateTree({species,seed:179}))
      for(const attr of ['barkShape','barkTint','uv']){
        assert.deepEqual(same.attributes[attr].array,g.attributes[attr].array)
        assert.notDeepEqual(other.attributes[attr].array.slice(0,400),g.attributes[attr].array.slice(0,400))
      }
      same.dispose();other.dispose()
    }
    g.dispose()
  }
  assert.ok(maxima.get('sequoia')!>.07&&maxima.get('cork')!>.06&&maxima.get('beech')!<.01)
})

test('peeling contours grow together, keep their walls, and return to the same exported pose',()=>{
  const m=generateTree({species:'platanus-occidentalis',seed:179}),g=skeleton(m)
  const {info,uv,barkShape:shape}=g.attributes
  // Paired high/low points have a common attachment and UV and two copies
  // of the same positions for the wall's independent normals.
  const edges:number[]=[]
  for(let i=0;i<info.count-3;i++){
    if(info.getY(i)!==0)break
    if(info.getX(i)>5&&info.getX(i)<11&&uv.getX(i)===uv.getX(i+3)&&
      uv.getY(i)===uv.getY(i+3)&&shape.getW(i+1)-shape.getW(i)>.08)edges.push(i)
  }
  assert.ok(edges.length>24)
  const a=new Vector3(),b=new Vector3()
  function pose(t:number){
    const s=m.sample({maturity:t}),wood=bakeWood(g,s,0)
    const {position,normal,color}=wood.attributes
    const distance=(i:number,j:number)=>a.fromBufferAttribute(position,i).distanceTo(b.fromBufferAttribute(position,j))
    let width=0
    for(const i of edges){
      assert.equal(distance(i,i+2),0);assert.equal(distance(i+1,i+3),0)
      width+=distance(i,i+1)
      assert.ok(Math.abs(a.fromBufferAttribute(normal,i).length()-1)<1e-5)
    }
    assert.ok(wood.index!.array.every(i=>info.getY(i)===0))
    const result={width,position:position.array.slice(0,512),color:color.array.slice(0,512)}
    wood.dispose()
    return result
  }
  const s=m.sample({maturity:1}),json=toJSON(s),csv=toCSV(s)
  const sapling=pose(.25),half=pose(.56),adult=pose(1)
  assert.equal(sapling.width,0)
  assert.ok(half.width>0&&adult.width>half.width)
  assert.notDeepEqual(adult.color,half.color)
  assert.deepEqual(pose(.56),half)
  assert.equal(toJSON(s),json);assert.equal(toCSV(s),csv)
  g.dispose()
})

test('a missing scan retains procedural grain, relief and texture disposal',async t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(1,1)},configurable:true})
  t.after(()=>{if(prior)Object.defineProperty(globalThis,'document',prior);else Reflect.deleteProperty(globalThis,'document')})
  const layer=trunkSurface(catalog.find(p=>p.form==='sycamore')!,179)
  await layer.ready
  const scan=(canvas:HTMLCanvasElement)=>canvas.getContext('2d')!.getImageData(0,0,128,128).data
  for(const texture of [layer.map,layer.normal]){
    const pixels=scan(texture.image)
    assert.ok(pixels.some((v,i)=>i%4===0&&Math.abs(v-pixels[0])>6))
  }
  let released=false
  layer.normal.addEventListener('dispose',()=>{released=true})
  layer.dispose();layer.map.dispose()
  assert.ok(released)
})

test('exported sapling grain develops without stretching or relocating the scan',()=>{
  const m=generateTree({species:'sequoiadendron-giganteum'})
  const contrast=(maturity:number)=>{
    const {phase}=m.sample({maturity})
    const canvas=createCanvas(2,1),ctx=canvas.getContext('2d')
    ctx.fillStyle='#000';ctx.fillRect(0,0,1,1)
    ctx.fillStyle='#fff';ctx.fillRect(1,0,1,1)
    bakeGrain(canvas as unknown as HTMLCanvasElement,m.species,phase)
    const pixels=ctx.getImageData(0,0,2,1).data
    return [pixels[4]-pixels[0],grainStrength(phase)]
  }
  const young=contrast(.25),juvenile=contrast(.4),adult=contrast(1)
  assert.deepEqual(adult,[255,1])
  for(let i=0;i<2;i++)assert.ok(young[i]>0&&young[i]<juvenile[i]&&juvenile[i]<adult[i])
})
