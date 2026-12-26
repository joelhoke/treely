// Fixed-time rendering from Treely's own WebGL scenes and Studio UI.
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {createServer} from 'vite'
import {frames} from './timing.mjs'

const here=fileURLToPath(new URL('../../',import.meta.url))
const root=resolve(here,'..')
const {chromium}=createRequire(resolve(root,'.cache/review-tools/package.json'))('playwright')
const [mode='preview',...args]=process.argv.slice(2)
const selected=args.filter(x=>!['--portrait','--landscape'].includes(x)).map(Number)
if(!['preview','film','check'].includes(mode)||selected.some(x=>!Number.isInteger(x)||x<0||x>=frames))
  throw Error('Use preview|check [frames…] or film [first last] with frame numbers 0–'+(frames-1))
if(mode==='film'&&(selected.length>2||selected[0]>selected[1]))throw Error('Use film [first last]')
const first=selected[0]??0,last=selected[1]??frames-1
const indices=mode==='film'?Array.from({length:last-first+1},(_,i)=>first+i):
  selected.length?selected:[0,41,69,89,114,125,147,172,186,205,224,230,256,272,288,297,303,318,326,334,350,372,384,398,418,430,443,460,477,489,504,522,525,544,556,571,586,602,615,frames-1]
const server=await createServer({
  root,configFile:false,cacheDir:resolve(here,'.cache/reel/vite'),logLevel:'error',
  server:{host:'127.0.0.1',hmr:false,watch:null,cors:false},
  plugins:[{name:'reel-stage',configureServer(s){
    s.middlewares.use('/film-stage',(_,res)=>{
      res.setHeader('Content-Type','text/html')
      res.end('<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><style>body{margin:0;background:#080b0d}</style><main></main>')
    })
  }}]
})
let browser
try{
  await server.listen()
  browser=await chromium.launch({...(process.env.CHROME_BIN?{executablePath:process.env.CHROME_BIN}:{channel:'chrome'}),
    args:['--enable-gpu','--force-color-profile=srgb','--disable-background-timer-throttling','--disable-renderer-backgrounding']})
  for(const portrait of [false,true]){
    if(args.includes(portrait?'--landscape':'--portrait'))continue
    const shape=portrait?'portrait':'landscape',dir=resolve(here,'.cache/reel',mode,shape)
    mkdirSync(dir,{recursive:true})
    const scale=mode==='preview'?.5:1,start=Date.now()
    const page=await browser.newPage({viewport:portrait?{width:432,height:768}:{width:1280,height:720},
      deviceScaleFactor:(portrait?2.5:1.5)*scale,reducedMotion:'no-preference'})
    page.on('pageerror',e=>console.error(e.stack))
    page.on('console',m=>{if(m.type()!=='debug')console.log(m.text().slice(0,300))})
    await page.goto(server.resolvedUrls.local[0]+'film-stage')
    let count=0
    await page.exposeFunction('saveFrame',(i,jpeg)=>{
      if(!indices.includes(i))throw Error('Unexpected frame')
      writeFileSync(resolve(dir,String(i).padStart(4,'0')+'.jpg'),Buffer.from(jpeg,'base64'))
      if(++count%30===0||count===1||count===indices.length)
        console.log(shape,i,count+'/'+indices.length,((Date.now()-start)/1000).toFixed(1)+'s')
    })
    const studio=indices.some(i=>i>=117&&i<185)
    await page.evaluate(async options=>{
      window.film=await import('/Fruitly/scripts/reel/film.js')
      await film.init(options)
    },{portrait,scale,studio,indices})
    const ui=studio?(await page.screenshot({type:'png',animations:'disabled'})).toString('base64'):null
    await page.evaluate(png=>film.run(png),ui)
    if(count!==indices.length)throw Error('Incomplete sequence')
    await page.close()
  }
}finally{await browser?.close();await server.close()}
