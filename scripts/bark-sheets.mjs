// Assemble the reviewed captures without a browser. This writes the plates
// used by reviews/bark/index.html, separate from the app and published library.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out='reviews/bark'
mkdirSync(out,{recursive:true})
const read=(label,key)=>loadImage('.cache/bark-review/'+label+'/'+key+'.jpg')
const save=async(name,canvas,quality)=>writeFileSync(out+'/'+name+'.webp',await canvas.encode('webp',quality))
const pair=createCanvas(1480,880),ctx=pair.getContext('2d')
for(const tree of ['sycamore','sequoia'])for(const seed of [42,179]){
  for(const view of ['tree','trunk','fixed','edge','inspect','clay']){
    const key=[tree,seed,view].join('-')
    for(const [i,label] of ['before','after'].entries()){
      const img=await read(label,key)
      assert.equal(img.width,740)
      assert.equal(img.height,880)
      ctx.drawImage(img,i*740,0)
    }
    await save(key,pair,91)
  }
  const key=tree+'-'+seed+'-growth',strip=createCanvas(1600,380)
  strip.getContext('2d').drawImage(await read('after',key),0,0)
  await save(key,strip,91)
}
const sheet=createCanvas(1344,1760),c=sheet.getContext('2d')
for(let i=0;i<160;i+=8){
  const image=await read('after','all-'+i)
  assert.equal(image.width,sheet.width)
  assert.equal(image.height,sheet.height)
  c.drawImage(image,0,0)
  await save('catalog-'+(i/8+1),sheet,83)
}

// A compact overview for the review notes. Keep the same aspect ratio as
// the native captures and the same camera in each before/after pair.
const overview=createCanvas(1400,956),ink=overview.getContext('2d')
ink.fillStyle='#eeefe8';ink.fillRect(0,0,overview.width,overview.height)
ink.imageSmoothingQuality='high'
for(const [row,form] of ['sycamore','sequoia'].entries()){
  const top=478*row
  ink.fillStyle='#213630';ink.font='30px Georgia'
  ink.fillText(row?'Giant sequoia':'American sycamore',20,top+36)
  ink.font='15px monospace';ink.fillText('SEED 42',1316,top+35)
  for(const [pair,view] of ['trunk','edge'].entries())for(const [i,label] of ['before','after'].entries()){
    const left=20+pair*690+i*338
    ink.fillText((pair?'GRAZING LIGHT':'TRUNK')+'  /  '+label.toUpperCase(),left,top+62)
    const image=await read(label,form+'-42-'+view)
    ink.drawImage(image,left,top+72,332,395)
  }
}
await save('overview',overview,94)
