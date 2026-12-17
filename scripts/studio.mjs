// Serialize the *same* wood and instance buffers used by Three.js to a local Blender job.
import { createCanvas, loadImage } from '@napi-rs/canvas'
import { mkdirSync, existsSync, writeFileSync } from 'node:fs'
import { Matrix4, Color } from 'three'
import { generateTree, toJSON } from '../src/engine/index.ts'
import {bakeGrain,surfaces,finishBark} from '../src/render/bark.ts'
import { plant, bakeWood, bladeAt, palette, pigmentAt } from '../src/render/plants.ts'

const [, , id='pinus-pinea', seed='42', t='1', tag='current'] = process.argv
const model = generateTree({species:id, seed:Number(seed)})
const sample = model.sample({maturity:Number(t),season:process.argv[6]===undefined?undefined:Number(process.argv[6])})
const profile = model.species
if (!/^[a-z0-9-]+$/.test(tag)) throw Error('Invalid review name')
const dir = '.cache/studio/'+tag+'/'+id+'-'+model.seed+'-'+sample.maturity
mkdirSync(dir,{recursive:true})
globalThis.document = {createElement:()=>createCanvas(512,512)}
const tree = plant(model)
tree.update(sample,0,true,0,-1,-1)
const parts=[]
const binary=(name,arr)=>writeFileSync(dir+'/'+name+'.bin',new Uint8Array(arr.buffer,arr.byteOffset,arr.byteLength))
let gap=0
for(const b of model.axes) if(b.parent>=0 && sample.centers[b.offset*4+3]){
  const j=4*(model.axes[b.parent].offset+b.site)
  const d=[0,1,2].map(i=>sample.centers[b.offset*4+i]-sample.centers[j+i])
  gap=Math.max(gap,Math.hypot(...d))
}
if(gap>1e-5)throw Error('Broken branch attachment')
for(const [i,mesh] of tree.pieces.entries()){
  if(!mesh.visible)continue
  const g=i===0?bakeWood(mesh.geometry,sample):mesh.geometry
  const name=i===0?'Bark':i===1?'Foliage':'Young'+i
  let copies=1
  if(i){
    const m=new Matrix4(), rows=[], colors=palette(profile.form), tint=new Color()
    for(let k=0;k<g.instanceCount;k++){
      if(!bladeAt(g,sample,k,m))continue
      const light=.59+.69*Math.min(1,Math.max(0,m.elements[13]/sample.height))
      pigmentAt(g,sample,k,tint,colors)
      rows.push(...m.elements,tint.r*light,tint.g*light,tint.b*light)
    }
    copies=rows.length/19
    if(!copies)continue
    binary(name+'-instances',new Float32Array(rows))
  }
  binary(name+'-vertices',g.getAttribute('position').array)
  binary(name+'-uv',g.getAttribute('uv').array)
  binary(name+'-faces',new Uint32Array(g.index.array))
  const tile='src/render/bakes/'+profile.form+'.webp'
  const sheet=mesh.material.map.image
  if(i===0){
    const prefix='src/render/bakes/bark/'+surfaces[profile.form][0]
    const detail=createCanvas(1024,1024)
    detail.getContext('2d').drawImage(await loadImage(prefix+'-normal.webp'),0,0,1024,1024)
    finishBark(sheet,profile,await loadImage(prefix+'-diff.webp'),detail,model.seed)
    bakeGrain(sheet,profile,sample.phase)
    binary('Bark-normals',g.getAttribute('normal').array)
    binary('Bark-colors',g.getAttribute('color').array)
    writeFileSync(dir+'/normal.png',detail.toBuffer('image/png'))
  }
  if(i===1&&existsSync(tile)){
    const ctx=sheet.getContext('2d')
    ctx.resetTransform()
    ctx.clearRect(0,0,sheet.width,sheet.height)
    ctx.drawImage(await loadImage(tile),0,0,sheet.width,sheet.height)
  }
  writeFileSync(dir+'/'+name+'.png',sheet.toBuffer('image/png'))
  parts.push({name,copies,triangles:copies*g.index.count/3})
}
const {version,species,maturity,height,spread,dbh}=JSON.parse(toJSON(sample))
const data={version,species,normalStrength:tree.pieces[0].material.normalScale.x,season:sample.season,seed:model.seed,maturity,height,spread,dbh,parts,maxAttachmentGap_m:gap,activeAxes:sample.active,
  targets:{height:profile.height,spread:profile.width,dbh:profile.diameter},sources:profile.refs}
writeFileSync(dir+'/job.json',JSON.stringify(data,null,2))
console.log(dir,parts)
tree.dispose()
