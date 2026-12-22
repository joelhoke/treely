// Run with node --import tsx scripts/library-review.mjs <output> [smoke|study|embedded|bench|journey|navigation|sheet|plates|all].
// Images come from the app's live WebGL buffer, including the same seasonal skin.
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {replayQuery} from '../record.ts'
import {varieties,speciesId,labels} from '../../src/engine/fruitly/index.ts'
const {chromium}=createRequire(new URL('../../.cache/review-tools/package.json',import.meta.url))('playwright')
const [out='.cache/library',mode='all']=process.argv.slice(2)
const studio=process.env.FRUITLY_URL??'http://127.0.0.1:5177/'
const treely=process.env.TREELY_URL??'http://127.0.0.1:5178/'
const plates=resolve(out,'plates')
mkdirSync(plates,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--force-color-profile=srgb','--enable-precise-memory-info','--js-flags=--expose-gc']})
const errors=[]
const page=await browser.newPage({viewport:{width:1152,height:810},reducedMotion:'reduce'})
page.on('pageerror',e=>{errors.push(String(e));console.error(e)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,460))}})
page.setDefaultTimeout(15000)
const root=page.locator('#fruitly')
const get=id=>root.locator('#'+id)
const canvas=get('pane0').locator('canvas')
const shot=name=>page.screenshot({path:resolve(out,name+'.png')})
const click=id=>get(id).click()
const value=(id,n)=>get(id).evaluate((e,n)=>{e.value=n;e.dispatchEvent(new Event('input',{bubbles:true}))},n)
const sample=new Set(['redhaven','fantasia','pear','hass','cacao','cassia','pine','commonFig','zelkova','forari','pomegranate','palm','durian','maple','oak','willow','mangrove','coco','starfruit'])
const visit=async(v,embedded)=>{
  const q=new URLSearchParams({variety:v.key})
  if(embedded){
    q.set('fruitly','1');q.set('species',speciesId[v.kind]);q.set('seed','42')
  }
  await page.goto((embedded?treely:studio)+'?'+q)
  await canvas.waitFor()
  await page.waitForFunction(()=>document.fonts.status==='loaded')
  await page.waitForFunction(el=>{
    const {width,height}=el
    if(!width||!height)return false
    const ctx=document.createElement('canvas').getContext('2d')
    ctx.drawImage(el,0,0,40,40)
    return ctx.getImageData(0,0,40,40).data.some((n,i)=>i%4===3&&n>30)
  },await canvas.elementHandle())
  assert.equal(await get('name').textContent(),v.name)
  assert.equal(await get('time').inputValue(),'6000',v.key+' mature example')
}
const render=async()=>{
  const data=await canvas.evaluate(src=>{
    const out=document.createElement('canvas')
    out.width=out.height=288
    const ctx=out.getContext('2d')
    const gl=src.getContext('webgl2'),pixels=new Uint8Array(src.width*src.height*4)
    gl.readPixels(0,0,src.width,src.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    let x0=src.width,y0=src.height,x1=0,y1=0
    for(let y=0;y<src.height;y++)for(let x=0;x<src.width;x++)if(pixels[4*((src.height-1-y)*src.width+x)+3]>12){
      x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)
    }
    if(x1<=x0||y1<=y0)throw Error('Empty frame')
    const side=Math.max(x1-x0,y1-y0)*1.12
    ctx.drawImage(src,(x0+x1-side)/2,(y0+y1-side)/2,side,side,0,0,out.width,out.height)
    return out.toDataURL('image/webp',.92).split(',')[1]
  })
  return Buffer.from(data,'base64')
}
// Compare the visible pixels, excluding encoder metadata and subpixel
// antialiasing at contour boundaries. Keep the reference plane visible
// throughout, so that its preview timeout cannot change the frame.
const reference=()=>canvas.evaluate(el=>{
  const c=document.createElement('canvas');c.width=240;c.height=180
  const ctx=c.getContext('2d')
  ctx.drawImage(el,0,0,c.width,c.height)
  el.reference=ctx.getImageData(0,0,c.width,c.height).data
})
const difference=()=>canvas.evaluate(el=>{
  const c=document.createElement('canvas');c.width=240;c.height=180
  const ctx=c.getContext('2d')
  ctx.drawImage(el,0,0,c.width,c.height)
  const delta=ctx.getImageData(0,0,c.width,c.height).data
  return delta.reduce((sum,v,i)=>sum+Math.abs(v-el.reference[i]),0)/delta.length
})
const review=async(v,embedded)=>{
  if(process.env.FROM&&varieties.findIndex(x=>x.key===process.env.FROM)>varieties.indexOf(v))return
  if(process.env.ONLY&&!process.env.ONLY.split(',').includes(v.key))return
  await visit(v,embedded)
  const key=v.key
  const id=await get('seed').inputValue()
  if(!embedded){
    const intact=await render()
    if(v.profile)writeFileSync(resolve(plates,key+'.webp'),intact)
    if(sample.has(key))await shot(key)
    await click('lighting');await root.locator('[data-light="golden-hour"]').click()
    assert.ok(!(await render()).equals(intact),key+' lighting')
    await click('lighting');await root.locator('[data-light="studio"]').click()
  }
  await click('section');await click('long')
  const section=await render()
  if(sample.has(key))await shot(key+(embedded?'-branch':'-inside'))
  if(embedded){
    for(const m of ['specimen','tree','branch'])await root.locator('[data-mode="'+m+'"]').click()
    assert.equal(await get('seed').inputValue(),id)
    assert.equal(await get('section').getAttribute('aria-pressed'),'true')
    if(!await get('slice').isVisible())await click('section')
    assert.equal(await get('off').textContent(),'Clear cut')
  }else{
    await click('guide');await click('across')
    assert.ok(!(await render()).equals(section),key+' cross section')
    await value('tilt',27);await value('depth',15)
    await reference()
    await value('depth',30);await value('depth',15)
    const depthError=await difference()
    assert.ok(depthError<.4,key+' reversible depth '+depthError)
    await value('time',4000);await value('time',6000)
    const rewindError=await difference()
    assert.ok(rewindError<.4,key+' rewind '+rewindError)
    await click('compare');await click('byStage')
    await get('pane1').locator('canvas').waitFor()
    assert.equal(await get('seed').inputValue(),id)
    await click('byDate')
  }
  assert.equal(errors.length,0,errors.join('\n'))
  console.log(embedded?'Branch':'Study',key,labels[v.kind])
}
async function record(){
  await click('export')
  const done=page.waitForEvent('download')
  await click('json')
  const saved=JSON.parse(readFileSync(await (await done).path(),'utf8'))
  return saved
}
async function handoff(form){
  await page.goto(treely+'?species='+speciesId[form]+'&seed=42&view=fruit')
  await page.locator('#fruitTime').evaluate(e=>{e.value='425';e.dispatchEvent(new Event('input',{bubbles:true}))})
  await page.locator('#fruitPhase').filter({hasText:'Pit hardening'}).waitFor()
  await page.locator('#fruitly-open').click()
  await canvas.waitFor()
  assert.equal(await get('stage').textContent(),'Pit hardening')
  const before=Number(await get('time').inputValue())
  assert.ok(before>=4000&&before<5000)
  await get('play').focus()
  await page.keyboard.press('Space')
  await page.waitForTimeout(350)
  await page.keyboard.press('Space')
  const after=Number(await get('time').inputValue())
  assert.ok(after>before&&after<5000,'Play should continue from hardening')
  await shot(form+'-handoff')
  await click('section');await click('long')
  await value('tilt',22)
  if(form==='cherry')await root.locator('[data-mode="specimen"]').click()
  await click('compare');await click('byStage')
  const a=await record()
  await click('back')
  assert.equal(await page.locator('#fruitTime').inputValue(),'425')
  const q=replayQuery(a)
  await page.goto(studio+'?'+q);await canvas.waitFor()
  const b=await record()
  await page.goto(treely+'?'+replayQuery(b));await canvas.waitFor()
  const c=await record()
  for(const data of [b,c])for(const [i,h] of data.entries()){
    for(const field of ['variety','individual','tree','cohort','season','weatherVersion','stage','cut','position','align','events'])
      assert.deepEqual(h[field],a[i][field],field)
  }
  assert.equal(c.length,2)
  assert.equal(c[0].cut.tilt,22)
}
async function journey(){
  await handoff('peach')
  await handoff('cherry')
  const pine=varieties.find(x=>x.key==='pine')
  for(const embedded of [true,false]){
    await visit(pine,embedded)
    await click('section');await click('long')
    for(const id of embedded?['glb','compact']:['glb']){
      await click('export')
      const done=page.waitForEvent('download',{timeout:45000})
      await click(id)
      const bytes=readFileSync(await (await done).path())
      assert.equal(bytes.toString('ascii',0,4),'glTF')
      const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
      assert.ok(gltf.nodes.every(x=>!x.name?.includes(' · section')))
      const batched=gltf.nodes.some(x=>!!x.extensions?.EXT_mesh_gpu_instancing)
      assert.equal(batched,id==='compact','portable and instanced exports')
      if(!batched)assert.ok(gltf.nodes.filter(x=>x.name?.includes('Cone scale')).length>40)
      assert.equal(await get('section').getAttribute('aria-pressed'),'true')
    }
  }
  await page.setViewportSize({width:1440,height:900})
  await click('atlas')
  await get('librarySearch').fill('Prunus persica')
  assert.equal(await root.locator('.card:visible').count(),2)
  await get('librarySearch').fill('Fantasia')
  await page.keyboard.press('Enter')
  await get('name').filter({hasText:'Fantasia'}).waitFor()
  await click('atlas')
  await root.locator('[data-library="cone"]').click()
  assert.equal(await root.locator('.card:visible').count(),23)
  await root.locator('.card:visible img').evaluateAll(nodes=>Promise.all(nodes.map(x=>x.decode())))
  await shot('cone-search')
  await click('dismiss')
  await page.setViewportSize({width:390,height:844})
  await click('atlas')
  await get('librarySearch').fill('breadfruit')
  await shot('phone-search')
  await root.locator('[data-variety="forari"]').click()
  await get('name').filter({hasText:'Forari'}).waitFor()
  assert.equal(await get('time').inputValue(),'6000')
  await click('lifecycle');await page.waitForTimeout(150);await click('play')
  await value('time',4600)
  await shot('phone-study')
  assert.ok(await get('track').evaluate(e=>e.clientWidth>35))
  console.log('Close-up, pause, Space, comparison, saved study, intact cone GLB and search passed')
}
async function navigation(){
  const expectFruit=async v=>{
    await get('name').filter({hasText:v.name}).waitFor()
    assert.equal(await get('name').textContent(),v.name)
  }
  const fullHeight=async()=>{
    for(const pane of await root.locator('.pane canvas').all()){
      const box=await pane.boundingBox()
      assert.equal(box.y,0)
      assert.equal(box.height,page.viewportSize().height)
    }
  }
  await page.setViewportSize({width:1470,height:833})
  const i=varieties.findIndex(v=>v.key==='pepper')
  await page.goto(studio+'?variety=pepper&individual=43&year=2023&pose=.14,.105,1,.38')
  await expectFruit(varieties[i])
  await fullHeight()
  // At close zoom the pepper crosses both edges of the actual drawing buffer.
  await page.waitForFunction(c=>{
    const gl=c.getContext('webgl2'),pixel=new Uint8Array(4)
    return [0,c.height-1].every(y=>{
      gl.readPixels(c.width>>1,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      return pixel[3]>200
    })
  },await canvas.elementHandle())
  await page.screenshot({path:resolve(out,'pepper-zoom.jpg'),quality:94})
  await page.keyboard.press('ArrowRight')
  await expectFruit(varieties[i+1])
  await canvas.press('ArrowLeft')
  await expectFruit(varieties[i])
  await click('prevVariety')
  await expectFruit(varieties[i-1])
  await click('nextVariety')
  await expectFruit(varieties[i])
  // Advance past a pending archive request without counting a key twice.
  const twice=key=>page.evaluate(key=>{
    for(let j=0;j<2;j++)document.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}))
  },key)
  await twice('ArrowRight')
  await expectFruit(varieties[i+2])
  await twice('ArrowLeft')
  await expectFruit(varieties[i])
  await click('atlas')
  await get('librarySearch').fill('pepper')
  await get('librarySearch').press('ArrowLeft')
  assert.equal(await get('librarySearch').evaluate(el=>el.selectionStart),5)
  await click('dismiss')
  await click('section');await click('long')
  const depth=await get('depth').inputValue()
  await get('depth').press('ArrowRight')
  assert.notEqual(await get('depth').inputValue(),depth)
  await expectFruit(varieties[i])
  await visit(varieties[0],false)
  await page.keyboard.press('ArrowLeft')
  await expectFruit(varieties.at(-1))
  await page.keyboard.press('ArrowRight')
  await expectFruit(varieties[0])
  await click('compare')
  await get('pane1').locator('canvas').waitFor()
  await fullHeight()
  await page.setViewportSize({width:390,height:844})
  await fullHeight()
  await click('single')
  await fullHeight()
  await visit(varieties[i],true)
  const member=await get('member').innerText()
  await page.keyboard.press('ArrowRight')
  assert.notEqual(await get('member').innerText(),member)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await get('member').innerText(),member)
  await page.setViewportSize({width:1152,height:810})
  console.log('Full-height studio, variety arrows, wraparound, search, slider and tree navigation passed')
}
async function benchmark(){
  const rows=[]
  for(const width of [1440,390])for(const key of ['gala','pine','cacao'])for(const embedded of [false,true]){
    const height=width===390?844:900
    await page.setViewportSize({width,height})
    await visit(varieties.find(x=>x.key===key),embedded)
    await click('section');await click('long')
    await click('compare');await click('byStage')
    await page.waitForTimeout(1300)
    const stats=await root.evaluate(async el=>{
      const input=el.querySelector('#time'),contexts=Array.from(el.querySelectorAll('canvas'),x=>x.getContext('webgl2'))
      const frame=()=>new Promise(done=>requestAnimationFrame(done))
      const intervals=[],draw=[]
      const memory=()=>Math.round(performance.memory.usedJSHeapSize/1048576)
      window.gc()
      const initialMiB=memory()
      let last=0,peakMiB=initialMiB
      for(let i=0;i<100;i++){
        const start=await frame()
        input.value=Math.round(6000*(i%50)/49)
        input.dispatchEvent(new Event('input',{bubbles:true}))
        for(const gl of contexts)gl.finish()
        if(i>=8){intervals.push(start-last);draw.push(performance.now()-start)}
        last=start
        peakMiB=Math.max(peakMiB,memory())
      }
      const q=a=>+a.sort((x,y)=>x-y)[Math.floor(a.length*.95)].toFixed(1)
      return {frames:intervals.length,frameP95:q(intervals),drawP95:q(draw),initialMiB,peakMiB}
    })
    const heap=()=>page.evaluate(()=>{window.gc();return Math.round(performance.memory.usedJSHeapSize/1048576)})
    await page.waitForTimeout(450)
    stats.retainedMiB=await heap()
    for(let i=0;i<3;i++){await click('single');await click('compare')}
    await page.waitForTimeout(550)
    stats.afterSwitchesMiB=await heap()
    const row={key,embedded,width,height,...stats}
    rows.push(row);console.log(JSON.stringify(row))
    writeFileSync(resolve(out,'library-performance.json'),JSON.stringify(rows,null,2)+'\n')
  }
}
// Render a contact sheet from real study frames at the same section depth.
async function sheet(release=false){
  const cells=[]
  const entries=release?['rimu','sandbox','oak','sheoak','banksia','traveler','silkFloss','kapok']:
    ['redhaven','fantasia','hass','pear','cacao','commonFig','pine','forari']
  for(const key of entries){
    const v=varieties.find(x=>x.key===key)
    await visit(v,false)
    if(release&&entries.indexOf(key)>=4)await value('time',6800)
    const whole=await render()
    await click('section');await click('long')
    await click('align');await page.waitForTimeout(1100)
    const inside=await render()
    cells.push('<figure><figcaption>'+v.name+'</figcaption><div>'+[whole,inside].map(x=>'<img src="data:image/webp;base64,'+x.toString('base64')+'">').join('')+'</div></figure>')
  }
  const preview=await browser.newPage({viewport:{width:1580,height:640}})
  await preview.setContent('<style>body{margin:0;padding:35px 40px;background:#101719;color:#fffce8;font:36px Georgia}header{border-bottom:1px solid #49615b;display:flex;justify-content:space-between;align-items:center;padding-bottom:18px}small{font:16px system-ui;color:#d7ee9e}main{display:grid;grid-template-columns:repeat(4,1fr);gap:30px 15px;margin-top:24px}figure{margin:0}figcaption{font:19px system-ui;margin:0 0 10px 6px}img{width:180px;height:180px}</style><header>Fruitly <small>Whole specimens and lengthwise sections</small></header><main>'+cells.join('')+'</main>')
  await preview.locator('img').evaluateAll(nodes=>Promise.all(nodes.map(x=>x.decode())))
  await preview.screenshot({path:resolve(out,release?'release.jpg':'library.jpg'),quality:94})
  await preview.close()
}

try{
  if(['study','all','smoke'].includes(mode)){
    for(const v of varieties)if(mode!=='smoke'||sample.has(v.key))await review(v,false)
  }
  if(['embedded','all'].includes(mode)){
    for(const v of varieties)await review(v,true)
  }
  if(mode==='plates'){
    for(const v of varieties.filter(v=>v.profile)){
      await visit(v,false)
      writeFileSync(resolve(plates,v.key+'.webp'),await render())
    }
  }
  if(mode==='bench')await benchmark()
  if(mode==='navigation'||mode==='all')await navigation()
  if(mode==='journey'||mode==='all')await journey()
  if(mode==='sheet'){await sheet();await sheet(true)}
  assert.deepEqual(errors,[])
}finally{await browser.close()}
