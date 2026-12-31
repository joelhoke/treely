// Serve built files only. Run after npm run build, with Chrome and Playwright
// available as in scripts/atlas.mjs or the Fruitly browser review tools.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {preview} from 'vite'

const {chromium}=createRequire(new URL('../.cache/review-tools/package.json',import.meta.url))('playwright')
const [count='3',tree='dist',fruit='Fruitly/dist',oldTree,oldFruit]=process.argv.slice(2)
const runs=Number(count)
assert.ok(Number.isInteger(runs)&&runs>0,'Expected a positive number of runs')
assert.equal(!!oldTree,!!oldFruit,'Provide both baseline directories or neither')
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu']})
const rows=[]
async function measure(url,atlas){
  const page=await browser.newPage({viewport:{width:1280,height:800}})
  const errors=[]
  let thumbnails=0
  page.on('request',r=>{if(new URL(r.url()).pathname.startsWith('/atlas/'))thumbnails++})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
  const session=await page.context().newCDPSession(page)
  await session.send('Network.enable')
  await session.send('Network.setCacheDisabled',{cacheDisabled:true})
  await session.send('Network.emulateNetworkConditions',{
    offline:false,latency:65,downloadThroughput:1_000_000,uploadThroughput:500_000
  })
  await page.addInitScript(()=>{
    const stats=window.audit={firstDraw:0,lcp:0,shift:0,longestTask:0}
    for(const type of ['largest-contentful-paint','layout-shift','longtask']){
      new PerformanceObserver(list=>{
        for(const entry of list.getEntries()){
          if(type==='largest-contentful-paint')stats.lcp=entry.startTime
          if(type==='layout-shift'&&!entry.hadRecentInput)stats.shift+=entry.value
          if(type==='longtask')stats.longestTask=Math.max(stats.longestTask,entry.duration)
        }
      }).observe({type,buffered:true})
    }
    // Canvas pixels are not represented by the page's text paint timing.
    const proto=WebGL2RenderingContext.prototype
    for(const name of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced']){
      const draw=proto[name]
      proto[name]=function(...args){
        if(!stats.firstDraw&&this.canvas.isConnected)stats.firstDraw=performance.now()
        return draw.apply(this,args)
      }
    }
  })
  await page.goto(url)
  await page.waitForFunction(()=>window.audit.firstDraw)
  await page.waitForLoadState('networkidle')
  const result=await page.evaluate(()=>{
    const assets=performance.getEntriesByType('resource')
    const scripts=assets.filter(r=>r.name.endsWith('.js'))
    return {
      fcp:performance.getEntriesByName('first-contentful-paint')[0].startTime,
      ...window.audit,
      jsBytes:scripts.reduce((sum,r)=>sum+r.encodedBodySize,0),
      lastResource:Math.max(...assets.map(r=>r.responseEnd)),
      stationRequests:scripts.filter(r=>r.name.includes('/fruitly-stations-')).length
    }
  })
  if(atlas){
    await page.click('#atlas')
    await page.waitForFunction(()=>document.querySelector('.card[aria-current=true] img')?.naturalWidth)
    // Allow the lazy-load observers to run. Count requests even when
    // a slow transfer is still in flight.
    await page.waitForTimeout(250)
    result.thumbnails=thumbnails
  }
  await page.close()
  assert.deepEqual(errors,[])
  return result
}
try{
  console.log('Chrome '+browser.version()+', 1280×800, 65 ms latency, 8 Mbps, cold cache. Medians of '+runs+' runs. Times in ms.')
  for(const [name,current,baseline] of [['Treely',tree,oldTree],['Fruitly',fruit,oldFruit]]){
    const builds=[]
    try{
      for(const outDir of baseline?[baseline,current]:[current]){
        const server=await preview({configFile:false,build:{outDir},preview:{host:'127.0.0.1',port:0}})
        builds.push({server,samples:[]})
      }
      // Alternate the order in each pair to spread warmup and thermal effects.
      for(let i=0;i<runs;i++){
        for(const {server,samples} of i%2?[...builds].reverse():builds){
          samples.push(await measure(server.resolvedUrls.local[0],name==='Treely'))
        }
      }
      for(const [i,{samples}] of builds.entries()){
        const row={app:name+(baseline?(i?' after':' before'):'')}
        for(const key of Object.keys(samples[0])){
          const values=samples.map(s=>s[key]).sort((a,b)=>a-b)
          const median=(values[Math.floor((runs-1)/2)]+values[Math.floor(runs/2)])/2
          row[key]=Number(median.toFixed(key==='shift'?4:0))
        }
        rows.push(row)
      }
    }finally{await Promise.all(builds.map(({server})=>server.close()))}
  }
  console.table(rows)
}finally{await browser.close()}
