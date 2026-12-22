// Refresh the variety picker from the studio's actual generated geometries.
import {createRequire} from 'node:module'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const {chromium}=createRequire(new URL('../../.cache/review-tools/package.json',import.meta.url))('playwright')
const {examples}=JSON.parse(readFileSync(new URL('../validation/fixtures.json',import.meta.url)))
const dir=new URL('../plates/',import.meta.url)
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--force-color-profile=srgb']})
try{
  const page=await browser.newPage({viewport:{width:900,height:800}})
  for(const {variety,studioRipe} of examples.filter(e=>e.weatherSeed===null)){
    await page.goto((process.env.FRUITLY_URL??'http://127.0.0.1:5177/')+'?individual='+studioRipe+'&variety='+variety+'&year=2020&growth=6')
    const canvas=page.locator('#pane0 canvas')
    await canvas.waitFor()
    await page.waitForTimeout(140)
    const data=await canvas.evaluate(src=>{
      const out=document.createElement('canvas')
      out.width=out.height=288
      const ctx=out.getContext('2d')
      const gl=src.getContext('webgl2'),pixels=new Uint8Array(src.width*src.height*4)
      gl.readPixels(0,0,src.width,src.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      let x0=src.width,y0=src.height,x1=0,y1=0
      for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++)if(pixels[4*((src.height-1-y)*src.width+x)+3]){
        x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
      }
      const side=Math.max(x1-x0,y1-y0)*1.16
      ctx.drawImage(src,(x0+x1-side)/2,(y0+y1-side)/2,side,side,0,0,out.width,out.height)
      return out.toDataURL('image/webp',.92).split(',')[1]
    })
    writeFileSync(new URL(variety+'.webp',dir),Buffer.from(data,'base64'))
  }
}finally{await browser.close()}
