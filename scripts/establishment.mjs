// Run against the local Vite development server with Playwright and Chrome.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const baseURL=process.argv[2]||'http://127.0.0.1:5173'
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling']})
const errors=[]
mkdirSync('.cache/atlas-review',{recursive:true})
async function open(width,height,reducedMotion){
  const page=await browser.newPage({baseURL,viewport:{width,height},reducedMotion})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
  return page
}
async function seek(page,n,label){
  await page.locator('#growth').evaluate((input,n)=>{
    input.value=String(n)
    input.dispatchEvent(new Event('input',{bubbles:true}))
  },n)
  await page.waitForFunction(label=>document.getElementById('stage').textContent===label,label,{timeout:6000})
}
async function visitStage(page,at,reduced){
  const button=page.locator('[data-at="'+at+'"]')
  const from=Number(await page.inputValue('#growth')),to=Number(at)*1000
  await button.click()
  assert.equal(await button.getAttribute('aria-pressed'),'true')
  if(!reduced&&from!==to){
    await page.waitForFunction(([lo,hi])=>{
      const value=Number(document.querySelector('#growth').value)
      return value>lo&&value<hi
    },[Math.min(from,to),Math.max(from,to)],{timeout:6000})
  }
  await page.waitForFunction(to=>Number(document.querySelector('#growth').value)===to&&
    document.querySelector('#play').getAttribute('aria-label')!=='Pause growth',to)
  assert.equal(await button.getAttribute('aria-pressed'),'true')
}
try{
  if(!process.env.TREELY_PLAYBACK_ONLY){
    const grid=await open(1340,900,'reduce')
    await grid.goto('/?species=pinus-pinea&view=shoot')
    await grid.waitForSelector('#leafPreview')
    const count=await grid.evaluate(async()=>{
      const {catalog}=await import('/src/engine/index.ts')
      const $=selector=>document.querySelector(selector)
      const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      for(const p of catalog){
        const check=(ok,note)=>{if(!ok)throw Error(p.id+' '+note)}
        check($('h1').textContent===p.name,'navigation')
        check($('.fact p').textContent===p.funFact.text,'fact')
        check(!$('#rootLifecycle').hidden===!!p.rootOrigin,'lifecycle buttons')
        check($('#lifecycle').textContent===(p.rootOrigin?'Seed lifecycle':'Play lifecycle'),'primary lifecycle')
        check($('.fact a').getAttribute('href')===p.funFact.sourceUrl,'citation')
        const controls=[...document.querySelectorAll('[data-focus]')].map(b=>b.dataset.focus)
        const expected=[...(p.display&&p.display.bloom!=='cone'?['bloom']:[]),
          ...(p.display&&p.display.kind!=='none'?['fruit']:[]),'bark']
        check(String(controls)===String(expected),'controls '+controls)
        for(const key of controls){
          const b=$('[data-focus="'+key+'"]')
          check(!b.disabled&&!b.hidden,key+' unavailable')
          b.click()
          await frame()
          check(b.getAttribute('aria-pressed')==='true',key+' selection')
        }
        check($('#panel').scrollWidth<=$('#panel').clientWidth+1,'panel width')
        if(p!==catalog.at(-1))$('#next').click()
        await frame()
      }
      return catalog.length
    })
    console.log('Checked Inspect, controls, facts and links on',count,'trees')
    await grid.close()
  }
  for(const [width,height,motion,setting] of [[1280,760,'no-preference','habitat'],[390,844,'reduce','terrarium'],[844,390,'no-preference','terrarium']]){
    const page=await open(width,height,motion)
    const url='/?seed=179&setting='+setting+'&species='
    for(const [id,stage,next] of [['zelkova-sicula','Root bud','Root sucker'],['lomatia-tasmanica','Root bud','Root sucker'],
      ['ficus-aurea','Host fork','Aerial root'],['pinus-albicaulis','Bird cache','Sprouting']]){
      await page.goto(url+id+'&flight=.63')
      await page.waitForSelector('#timeline:visible')
      assert.equal(await page.textContent('#stage'),stage)
      assert.equal(await page.getAttribute('#growth','aria-label'),'Growth stage')
      assert.ok(await page.isEnabled('#inspect'))
      assert.equal(await page.textContent('#seedValue'),'179')
      await page.screenshot({path:'.cache/atlas-review/'+id+'-'+width+'.jpg',quality:89})
      await seek(page,134,id==='ficus-aurea'||id==='pinus-albicaulis'?'Seedling':'Young shoot')
      await seek(page,id==='pinus-albicaulis'?50:34,next)
      await seek(page,0,stage)
      await page.click('#play')
      await page.waitForFunction(()=>Number(document.querySelector('#growth').value)>144)
      await page.click('#play')
      const paused=await page.inputValue('#growth')
      await page.waitForTimeout(180)
      assert.equal(await page.inputValue('#growth'),paused)
      await seek(page,0,stage)
      await page.click('#inspect')
      await page.waitForSelector('#leafPreview')
      if(id==='lomatia-tasmanica'){
        await visitStage(page,'.055',motion==='reduce')
        await visitStage(page,'.124',motion==='reduce')
        assert.equal(await page.locator('[data-focus=fruit]').count(),0)
        await page.click('[data-focus=bloom]')
        await page.waitForSelector('#fruitNote')
        assert.match(await page.textContent('#fruitNote'),/No fruit/)
      }
      await visitStage(page,'1',motion==='reduce')
      await visitStage(page,'0',motion==='reduce')
      assert.ok(await page.locator('#panel').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    }
    // A lifecycle launched from a zoomed view starts on the visible
    // parent. Read the rendered canvas so a reset to the default orbit
    // or an immediate switch to the bud fails even at the same clock time.
    await page.goto(url+'lomatia-tasmanica')
    await page.click('#plus')
    await page.waitForTimeout(590)
    const difference=await page.evaluate(async pause=>{
      const c=document.createElement('canvas')
      c.width=96;c.height=62
      const ctx=c.getContext('2d',{willReadFrequently:true})
      const sample=()=>{
        ctx.drawImage(document.querySelector('#tree'),0,0,96,62)
        return ctx.getImageData(0,0,96,62).data
      }
      const before=sample()
      document.querySelector('#lifecycle').click()
      await new Promise(requestAnimationFrame)
      const after=sample()
      // Pause on the sampled frame, before a slow GPU or a round trip
      // to the driver can consume the rest of the descent.
      if(pause)document.querySelector('#play').click()
      return before.reduce((sum,v,i)=>sum+Math.abs(v-after[i]),0)/before.length
    },motion!=='reduce')
    if(motion!=='reduce'){
      assert.ok(difference<8,'root approach jumped '+difference)
      assert.equal(await page.inputValue('#growth'),'0')
      await page.waitForTimeout(220)
      assert.equal(await page.inputValue('#growth'),'0')
      await page.click('#play')
    }
    await page.waitForFunction(()=>Number(document.querySelector('#growth').value)>10)
    await page.click('#play')
    await seek(page,0,'Root bud')
    await page.goto(url+'robinia-pseudoacacia&view=shoot')
    await page.waitForSelector('#leafPreview')
    assert.match(await page.textContent('.fact p'),/ultraviolet light/)
    const original=await page.textContent('#stats')
    assert.equal(await page.textContent('#lifecycle'),'Seed lifecycle')
    assert.equal(await page.textContent('#rootLifecycle'),'Root lifecycle')
    assert.ok(await page.locator('.controls').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    await page.click('#rootLifecycle')
    await page.waitForFunction(()=>document.querySelector('#stage').textContent==='Root bud')
    assert.match(await page.textContent('#stageNote'),/^A bud swells on a lateral root/)
    await page.click('#play')
    await seek(page,34,'Root sucker')
    await page.click('#inspect')
    await page.waitForSelector('[data-at="0"]')
    assert.match(await page.textContent('#metrics'),/Bud depth/)
    await page.click('#chooseLifecycle')
    await page.waitForSelector('#rootLifecycle:visible')
    assert.equal(await page.textContent('#stats'),original)
    await page.click('#lifecycle')
    await page.waitForFunction(()=>!document.querySelector('#timeline').hidden)
    assert.equal(await page.getAttribute('#growth','aria-label'),motion==='reduce'?'Growth stage':'Dispersal stage')
    await page.click('#chooseLifecycle')
    assert.equal(await page.textContent('#seedValue'),'179')
    await page.goto(url+'populus-tremuloides')
    await page.click('#lifecycle')
    const flying=motion!=='reduce'
    await page.waitForFunction(flying=>document.getElementById('growth').getAttribute('aria-label')===(flying?'Dispersal stage':'Growth stage')&&!document.querySelector('#timeline').hidden,flying)
    await page.click('#play')
    if(flying){
      for(const value of [852,425,613])await page.locator('#growth').evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},value)
      await page.click('#play')
      await page.waitForFunction(()=>document.querySelector('#growth').getAttribute('aria-label')==='Growth stage')
    }
    await page.goto(url+'zelkova-sicula&view=root')
    await page.waitForSelector('#leafPreview')
    assert.equal(await page.textContent('#stage'),'Root bud')
    assert.match(await page.innerText('#metrics'),/Bud depth/i)
    await page.goto(url+'populus-euphratica&t=.25&view=shoot')
    await page.waitForSelector('#leafPreview')
    assert.match(await page.textContent('#leafDetail h3'),/Narrow/)
    await seek(page,650,'Growing')
    assert.match(await page.textContent('#leafDetail h3'),/Broad/)
    console.log(width,setting,motion,'links, pause, seeks, resume and Inspect passed')
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
