// From Fruitly: node --import tsx scripts/verify-plates.mjs .cache/library [--promote]
import {createCanvas,loadImage} from '@napi-rs/canvas'
import assert from 'node:assert/strict'
import {constants,copyFileSync,existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {varieties} from '../../src/engine/fruitly/index.ts'

const [dir='.cache/library',action]=process.argv.slice(2)
assert.ok(!action||action==='--promote','Unknown plate action')
const plates=new URL('../plates/',import.meta.url),staging=resolve(dir,'plates'),sheets=resolve(dir,'sheets')
const expected=new Set(varieties.map(v=>v.key+'.webp'))
const staged=new Set(existsSync(staging)?readdirSync(staging).filter(name=>name.endsWith('.webp')):[])
for(const name of [...staged,...readdirSync(plates).filter(x=>x.endsWith('.webp'))]){
  assert.ok(expected.has(name),'Unknown study plate '+name)
}
const ready=[],missing=[],data=new Map()
const frame=createCanvas(288,288).getContext('2d')
for(const v of varieties){
  const name=v.key+'.webp',existing=new URL(name,plates),source=staged.has(name)?resolve(staging,name):existing
  if(!existsSync(source)){
    missing.push(v.key)
    continue
  }
  const bytes=readFileSync(source)
  assert.equal(bytes.toString('ascii',8,12),'WEBP',name)
  const plate=await loadImage(bytes)
  assert.ok(plate.width===288&&plate.height===288,'Incorrect dimensions for '+name)
  frame.clearRect(0,0,288,288)
  frame.drawImage(plate,0,0)
  const pixels=frame.getImageData(0,0,288,288).data
  let x0=288,y0=288,x1=0,y1=0,n=0
  for(let i=3;i<pixels.length;i+=4)if(pixels[i]>20){
    const x=(i>>2)%288,y=Math.floor((i>>2)/288)
    x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);n++
  }
  assert.ok(n>400&&Math.max(x1-x0,y1-y0)>230,'Empty or undersized plate '+name)
  assert.ok(Math.min(x0,y0,287-x1,287-y1)>5,'Clipped plate '+name)
  // Include the image content so two studies cannot silently reuse a capture.
  const encoded=bytes.toString('base64')
  assert.ok(!data.has(encoded),'Duplicate plates '+name+' and '+data.get(encoded))
  data.set(encoded,name)
  if(staged.has(name)){
    if(existsSync(existing))assert.ok(!action||bytes.equals(readFileSync(existing)),'Refusing to replace '+name)
    ready.push({v,plate,source,existing})
  }
}
mkdirSync(sheets,{recursive:true})
const columns=8,perSheet=columns*8
for(let start=0;start<ready.length;start+=perSheet){
  const block=ready.slice(start,start+perSheet)
  const page=createCanvas(columns*154,Math.ceil(block.length/columns)*161)
  const ctx=page.getContext('2d')
  ctx.fillStyle='#f8f6ef';ctx.fillRect(0,0,page.width,page.height)
  ctx.imageSmoothingQuality='high';ctx.textAlign='center'
  for(const [i,{v,plate}] of block.entries()){
    const x=154*(i%columns)+77,y=161*Math.floor(i/columns)
    ctx.drawImage(plate,x-65,y,130,130)
    ctx.fillStyle='#1c3122';ctx.font='13px sans-serif';ctx.fillText(v.name,x,y+140,148)
    ctx.fillStyle='#5d6355';ctx.font='10px sans-serif';ctx.fillText(v.key,x,y+154,148)
  }
  writeFileSync(resolve(sheets,'fruit-'+(1+start/perSheet)+'.jpg'),await page.encode('jpeg',92))
}
console.log(data.size,'verified plates,',ready.length,'in staging,',missing.length,'missing')
if(missing.length){
  console.log('Missing studies include',missing.slice(0,5).join(', '))
  process.exitCode=1
}else if(action==='--promote'){
  let copied=0
  for(const {source,existing} of ready)if(!existsSync(existing)){
    copyFileSync(source,existing,constants.COPYFILE_EXCL)
    copied++
  }
  console.log('Added',copied,'plates')
}

// Compare like materials at the picker scale. These are the same reference
// families used by the geometry and shader regression tests.
if(!missing.length){
  const pairs=[
    ['redhaven','prunusArmeniaca'],['regina','prunusCerasus'],['gala','pyrusPyrifolia'],
    ['navel','citrusLimon'],['fuyu','diospyrosVirginiana'],['forari','annonaCherimola'],
    ['oak','quercusAlba'],['chestnut','castaneaMollissima'],['spruce','piceaSitchensis']
  ]
  const captions={regina:'Regina cherry',gala:'Royal Gala apple',navel:'Washington Navel',fuyu:'Fuyu persimmon',forari:'Forari breadfruit'}
  const page=createCanvas(1272,798),ctx=page.getContext('2d')
  ctx.fillStyle='#e8e6dd';ctx.fillRect(0,0,page.width,page.height)
  ctx.textAlign='center'
  for(const [i,pair] of pairs.entries()){
    const x=i%3*420+8,y=Math.floor(i/3)*262+8
    ctx.fillStyle='#faf9f4';ctx.fillRect(x,y,416,258)
    for(const [j,key] of pair.entries()){
      const name=key+'.webp',left=x+j*202+7
      const image=await loadImage(staged.has(name)?resolve(staging,name):readFileSync(new URL(name,plates)))
      ctx.fillStyle=j?'#3d683c':'#62655d';ctx.font='bold 12px sans-serif'
      ctx.fillText(j?'ADDITION':'REFERENCE',left+100,y+21)
      ctx.drawImage(image,left+3,y+25,194,194)
      ctx.fillStyle='#243526';ctx.font='16px sans-serif'
      ctx.fillText(captions[key]??varieties.find(v=>v.key===key).name,left+100,y+238,194)
    }
  }
  writeFileSync(resolve(sheets,'expansion.jpg'),await page.encode('jpeg',94))
}
