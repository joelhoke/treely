// Run against the development or preview URL with Playwright available.
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {mkdirSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--force-color-profile=srgb']})
const baseURL=process.argv[2]||'http://127.0.0.1:5173'
mkdirSync('.cache/atlas-review',{recursive:true})
const errors=[]
// Switching species can invalidate the prepared tree before its first frame.
// The idle quality step may then resize without rerendering the shadow map.
async function checkFirstFrame(page){
  const result=await page.evaluate(async()=>{
    const {createTreeRenderer}=await import('/src/render/index.ts')
    const {generateTree}=await import('/src/engine/index.ts')
    const canvas=document.createElement('canvas')
    canvas.style.cssText='position:fixed;left:-400px;width:320px;height:180px'
    document.body.append(canvas)
    const renderer=createTreeRenderer(canvas,{preloadSpecies:'pinus-pinea'})
    try{
      await renderer.ready
      await renderer.prepareInitial(generateTree({species:'pinus-pinea'}))
      const s=generateTree({species:'ginkgo-biloba'}).sample({maturity:1})
      const opts={setting:'terrarium',wind:0}
      renderer.draw(s,opts)
      await renderer.whenReady()
      renderer.draw(s,{...opts,quality:1.46})
      const gl=canvas.getContext('webgl2')
      return {viewport:[...gl.getParameter(gl.VIEWPORT)],buffer:[0,0,canvas.width,canvas.height]}
    }finally{renderer.dispose();canvas.remove()}
  })
  assert.deepEqual(result.viewport,result.buffer)
}
async function checkGlobeMotion(page,reduced){
  const pin=page.locator('.pin.current')
  const position=()=>pin.evaluate(el=>new Promise(resolve=>requestAnimationFrame(()=>resolve(el.getBoundingClientRect().left))))
  const left=await position()
  const {y,width,height}=await pin.boundingBox()
  const icon=await pin.locator('.pin-icon').elementHandle()
  await page.mouse.move(left+width/2,y+height/2)
  await page.mouse.down()
  await page.mouse.move(left+width/2-60,y+height/2,{steps:6})
  await page.mouse.up()
  const released=await position()
  assert.ok(released<left-10,'A drag starting on a tree should turn the globe')
  await page.waitForTimeout(220)
  const after=await position()
  if(reduced)assert.equal(after,released)
  else assert.ok(after<released-2,'The globe should coast in the drag direction')

  // Separate the maple from its neighbours, then restore the cluster.
  await page.fill('#search','acer saccharum')
  await page.waitForSelector('.pin.current:only-child:not(:has(b))')
  await page.fill('#search','')
  await page.waitForSelector('.pin.current b')
  assert.ok(await icon.evaluate(el=>el.isConnected),'Regrouping should preserve the maple icon')
  await page.waitForTimeout(250)
  const movement=await page.evaluate(async()=>{
    const canvas=document.querySelector('.earth canvas')
    const frame=()=>new Promise(requestAnimationFrame)
    const zoom=dy=>canvas.dispatchEvent(new WheelEvent('wheel',{deltaY:dy}))
    const current=()=>Array.from(document.querySelectorAll('.pin:not([inert])'))
    const leaders=new Set(current().map(el=>el.dataset.members.split('-')[0]))
    zoom(-440);await frame();await frame()
    const split=Array.from(document.querySelectorAll('.pin')).filter(el=>!leaders.has(el.dataset.members.split('-')[0]))
    const fading=split.some(el=>+el.style.opacity>0&&+el.style.opacity<.99)
    const scaled=split.some(el=>getComputedStyle(el.firstElementChild).transform!=='none')
    zoom(440);await frame()
    const converging=split.some(el=>el.isConnected&&el.inert)
    zoom(-440);await frame()
    const reversed=split.some(el=>el.isConnected)
    zoom(440)
    for(let i=0;i<15;i++)await frame()
    canvas.dispatchEvent(new KeyboardEvent('keydown',{key:'Home'}))
    await frame()
    return {split:split.length,fading,scaled,converging,reversed}
  })
  assert(movement.split>0,'Zoom split at least one group')
  assert.equal(movement.scaled,false)
  if(!reduced)assert(movement.fading&&movement.converging&&movement.reversed,JSON.stringify(movement))
  else assert(!movement.converging)
  assert.equal(await position(),left,'Recentring should cancel the glide')
}
try{
  for(const width of [1340,390,320]){
    const mobile=width<600,height=width===320?640:860
    const page=await browser.newPage({baseURL,viewport:{width,height},hasTouch:mobile,isMobile:mobile,
      reducedMotion:mobile?'reduce':'no-preference'})
    // Count the real WebGL draws to catch a background tree or an active
    // isolated study when the controls report that animation is paused.
    await page.addInitScript(()=>{
      window.draws={tree:0,leafPreview:0}
      for(const method of ['drawElements','drawElementsInstanced','drawArrays']){
        const proto=WebGL2RenderingContext.prototype,draw=proto[method]
        proto[method]=function(...args){
          if(this.canvas.id in window.draws)window.draws[this.canvas.id]++
          return draw.apply(this,args)
        }
      }
    })
    const draws=()=>page.evaluate(()=>({...window.draws}))
    const assets=[]
    page.on('pageerror',error=>{errors.push(error.message);console.error(error.message)})
    page.on('response',response=>{
      if(response.url().includes('/globe/'))assets.push(response.url())
      if(response.status()>=400)errors.push(response.url())
    })
    const capture=label=>page.screenshot({path:'.cache/atlas-review/'+label+'-'+width+'.jpg',quality:91})
    const press=selector=>mobile?page.tap(selector):page.click(selector)
    const filter=name=>page.getByRole('button',{name,exact:true}).click()
    await page.goto('/?species=acer-saccharum&seed=752&light=daylight&setting=habitat')
    await page.waitForSelector('#atlas')
    await press('#atlas')
    const totals=await page.evaluate(async()=>{
      const {catalog}=await import('/src/engine/index.ts')
      return {species:catalog.length,endemic:catalog.filter(p=>p.islandEndemic).length,potted:catalog.filter(p=>p.houseplant).length}
    })
    assert.equal(await page.locator('.card').count(),totals.species)
    assert.equal(await page.getAttribute('#gridView','aria-pressed'),'true')
    assert.equal(assets.length,0)
    await page.waitForFunction(()=>document.querySelector('.card[aria-current=true] img')?.naturalWidth)
    assert.ok(await page.locator('.card img[src]').count()<totals.species/4,'Only nearby rows should fetch thumbnails')
    await page.locator('.card').last().scrollIntoViewIfNeeded()
    await page.waitForFunction(()=>Array.from(document.querySelectorAll('.card img')).at(-1).naturalWidth)
    await page.locator('.card[aria-current=true]').scrollIntoViewIfNeeded()
    await filter('Flowers & fruit')
    await page.waitForFunction(()=>document.querySelector('.card:not([hidden]) img')?.currentSrc.endsWith('-bloom.webp'))
    await filter('All species')
    await page.waitForFunction(()=>document.querySelector('.card[aria-current=true] img')?.currentSrc.endsWith('acer-saccharum.webp'))
    if(!mobile){
      const counts=await page.evaluate(async()=>{
        const {catalog,cultivarsFor,shedsLeaves,isConifer}=await import('/src/engine/index.ts')
        const cards=Array.from(document.querySelectorAll('.card')),search=document.querySelector('#search')
        const query=value=>{search.value=value;search.dispatchEvent(new Event('input'))}
        for(const [i,p] of catalog.entries()){
          if(cards[i].title!==p.scientific)throw Error('Grid order '+p.id)
          for(const term of [p.name,p.scientific,...p.aliases]){
            query(term)
            if(cards[i].hidden)throw Error('Missing result '+term)
          }
          for(const v of cultivarsFor(p.form)){
            query(v.name)
            if(cards[i].hidden||cards[i].dataset.cultivar!==v.key)throw Error('Missing variety '+v.key)
          }
        }
        query('')
        const checks=[()=>true,p=>!!p.display&&p.display.bloom!=='cone',p=>shedsLeaves(p.form),
          p=>!shedsLeaves(p.form),p=>p.islandEndemic,p=>p.houseplant,p=>isConifer(p.family)]
        const buttons=Array.from(document.querySelectorAll('.atlas-filters button'))
        const counts=[]
        for(const [i,test] of checks.entries()){
          buttons[i].click()
          for(const [k,p] of catalog.entries()){
            if(cards[k].hidden===test(p))throw Error('Wrong filter '+buttons[i].textContent+' '+p.id)
          }
          // Force the full image inventory only during this explicit asset check.
          await Promise.all(cards.filter(c=>!c.hidden).map(c=>{
            const img=c.querySelector('img')
            if(img.getAttribute('src')!==img.dataset.src)img.src=img.dataset.src
            return img.decode()
          }))
          counts.push([buttons[i].textContent,cards.filter(c=>!c.hidden).length])
        }
        return counts
      })
      console.log('Grid, exact names, aliases and decoded thumbnails',counts)
    }
    await filter('Houseplants')
    assert.equal(await page.locator('.card:visible').count(),totals.potted)
    await page.fill('#search','dracaena marginata')
    assert.equal(await page.locator('.card:visible').count(),1)
    await page.fill('#search','')
    await filter('All species')
    await press('#globeView')
    await page.waitForSelector('.markers .pin')
    assert.equal(await page.locator('.location').count(),totals.species)
    await page.waitForSelector('canvas[data-relief="ready"]',{timeout:8000})
    assert.ok(assets.some(url=>url.endsWith('earth.webp')))
    await page.waitForTimeout(450)
    assert.equal(await page.getAttribute('[data-action="spin"]','aria-pressed'),String(!mobile))
    await capture('map')
    assert.ok(await page.locator('#panel').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
    const earth=page.locator('.earth canvas')
    await earth.focus()
    for(const key of ['ArrowRight','ArrowUp','+','-','Home'])await page.keyboard.press(key)
    assert.equal(await page.getAttribute('[data-action="spin"]','aria-pressed'),'false')
    await checkGlobeMotion(page,mobile)
    await press('[data-action="in"]');await press('[data-action="out"]')
    if(await page.locator('.pin b').count()){
      await page.locator('.pin:has(b)').first().click()
      await page.waitForSelector('.place-title button')
      assert.ok(await page.locator('.location').count()>=2)
      await press('.place-title button')
    }
    if(!mobile){
      const frozen=await draws()
      await page.evaluate(async()=>{
        const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
        for(const el of document.querySelectorAll('.location')){
          el.querySelector('.locate').click()
          await frame();await frame()
          const pin=document.querySelector('.pin.current')
          const name=el.querySelector('strong').textContent
          if(!pin?.title.includes(name))throw Error('Location did not resolve for '+name)
          const b=pin.getBoundingClientRect(),c=document.querySelector('.earth canvas').getBoundingClientRect()
          if(Math.abs(b.x+b.width/2-c.x-c.width/2)>2||Math.abs(b.y+b.height/2-c.y-c.height/2)>2)throw Error('Off-center '+name)
        }
      })
      assert.equal((await draws()).tree,frozen.tree)
      console.log('All',totals.species,'locators centered the corresponding thumbnail while the tree stayed suspended')
    }
    await filter('Island endemics')
    assert.equal(await page.locator('.location').count(),totals.endemic)
    await page.fill('#search','Lord Howe')
    assert.equal(await page.locator('.location').count(),1)
    await page.waitForSelector('.pin[aria-label*="Kentia"]')
    await page.fill('#search','Rapa Nui')
    await page.waitForSelector('.pin[aria-label*="Toromiro"]')
    assert.match(await page.locator('.location').innerText(),/Historical range/)
    await page.locator('#search').blur()
    await capture('rapa')
    await press('.pin')
    await page.waitForFunction(()=>document.querySelector('h1').textContent==='Toromiro')
    assert.equal(await page.innerText('#seedValue'),'752')
    assert.equal(await page.getAttribute('#habitat','aria-pressed'),'true')
    assert.match(await page.getAttribute('#lighting','title'),/daylight/i)
    await press('#inspect')
    await page.waitForSelector('#leafPreview')
    assert.equal(await page.getAttribute('#breeze','aria-pressed'),String(!mobile))
    await press('#breeze')
    assert.equal(await page.getAttribute('#breeze','aria-pressed'),String(mobile))
    if(!mobile){
      await page.waitForTimeout(1600)
      const paused=await draws()
      await page.waitForTimeout(300)
      assert.deepEqual(await draws(),paused)
      await press('#breeze')
      await page.waitForTimeout(500)
      const moving=await draws()
      assert.ok(moving.tree>paused.tree&&moving.leafPreview>paused.leafPreview)
    }
    await press('#close')
    await press('#atlas')
    assert.equal(await page.getAttribute('#gridView','aria-pressed'),'true')
    await page.keyboard.press('Escape')
    await page.goto('/?species=ficus-lyrata&view=bloom&seed=42&light=daylight')
    await page.waitForSelector('#figKey:visible')
    await page.waitForTimeout(600)
    await capture('fig')
    await page.locator('#fruitTime').evaluate(input=>{
      input.value='1000';input.dispatchEvent(new Event('input',{bubbles:true}))
    })
    await page.waitForSelector('#figKey',{state:'hidden'})
    assert.match(await page.innerText('#fruitPhase'),/Mature fruit/)
    if(!mobile)await checkFirstFrame(page)
    console.log(width,'globe, filters, keyboard, location selection and Inspect passed')
    await page.close()
  }
  assert.deepEqual(errors,[])
}finally{await browser.close()}
