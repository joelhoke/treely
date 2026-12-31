// Run with node --import tsx scripts/library-review.mjs <output> [smoke|study|embedded|bench|journey|cultivars|navigation|indexes|inspection|camera|submissions|sheet|plates|angles|textures|texture-bench|opening|heads|release|flight|all].
// Images come from the app's live WebGL buffer, including the same seasonal skin.
import {createRequire} from 'node:module'
import {existsSync,mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {releaseRoute} from '../../src/engine/fruitly/release.ts'
import {fruitFact} from '../facts/index.ts'
import {replayQuery} from '../record.ts'
import {ripeTree} from './review-tree.mjs'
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
const visit=async(v,embedded,pose)=>{
  const q=new URLSearchParams({variety:v.key})
  if(pose)q.set('pose',pose)
  if(embedded){
    const tree=await ripeTree(v)
    q.set('fruitly','1');q.set('species',tree.species.id);q.set('seed',String(tree.seed))
    if(tree.treeVariety)q.set('treeVariety',tree.treeVariety)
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
const render=async(pixelsPerSide=288)=>{
  const data=await canvas.evaluate((src,size)=>{
    const out=document.createElement('canvas')
    out.width=out.height=size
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
  },pixelsPerSide)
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
    writeFileSync(resolve(plates,key+'.webp'),intact)
    if(sample.has(key))await shot(key)
    await click('lighting');await root.locator('[data-light="golden-hour"]').click()
    assert.ok(!(await render()).equals(intact),key+' lighting')
    await click('lighting');await root.locator('[data-light="studio"]').click()
  }
  await click('section');await click('long')
  const section=await render()
  if(sample.has(key))await shot(key+(embedded?'-embedded':'-inside'))
  if(embedded){
    await fullStudy()
    await click('compare');await click('byStage')
    await get('pane1').locator('canvas').waitFor()
    await click('single')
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
  console.log(embedded?'Embedded':'Specimen',key,labels[v.kind])
}
async function record(){
  await click('export')
  const done=page.waitForEvent('download')
  await click('json')
  const saved=JSON.parse(readFileSync(await (await done).path(),'utf8'))
  return saved
}
async function fullStudy(){
  await canvas.waitFor()
  assert.equal(await root.locator('#trees,#member,[data-mode],#prev,#next').count(),0)
  assert.equal((await get('index').textContent()).split(' / ')[1],String(varieties.length))
  assert.ok(await get('seed').isEditable())
}
async function nativeStudy(){
  await page.setViewportSize({width:1470,height:833})
  await page.goto(treely+'?species=malus-domestica&seed=42')
  await page.locator('#inspect').click()
  const open=page.locator('#fruitly-open')
  const cut=page.locator('#fruit-section')
  assert.equal(await open.isVisible(),false)
  await page.locator('[data-focus="bark"]').click()
  assert.equal(await open.isVisible(),false)
  assert.equal(await cut.isVisible(),false)
  await page.locator('[data-focus="bloom"]').click()
  await page.locator('#fruitPhase').filter({hasText:'Bloom'}).waitFor()
  await cut.click()
  await page.locator('#fruit-section[aria-pressed=true]').waitFor()
  await shot('treely-bloom-section')
  await open.click()
  await fullStudy()
  assert.equal(await get('stage').textContent(),'Bloom')
  assert.equal(await get('time').inputValue(),'1000')
  assert.equal(await get('section').getAttribute('aria-pressed'),'true')
  const seed=await get('seed').inputValue()
  await click('back')
  await page.locator('#fruit-section[aria-pressed=true]').waitFor()
  await cut.click()
  await page.locator('#fruit-section[aria-pressed=false]').waitFor()
  await page.locator('[data-focus="fruit"]').click()
  await cut.waitFor()
  await cut.click()
  await page.locator('#fruit-section[aria-pressed=true]').waitFor()
  await shot('treely-section')
  await open.click()
  await fullStudy()
  assert.equal(await get('name').textContent(),'Royal Gala')
  assert.equal(await get('section').getAttribute('aria-pressed'),'true')
  assert.equal(await get('stage').textContent(),'Ripe')
  assert.equal(await get('seed').inputValue(),seed)
  await click('notes')
  assert.equal(await get('onBranch').count(),0)
  await click('dismiss')
  await click('back')
  assert.equal(await cut.getAttribute('aria-pressed'),'true')
  await cut.click()
  await page.locator('#fruit-section[aria-pressed=false]').waitFor()
  // Click the whole apple itself, in the center of the on-tree close-up.
  await page.mouse.click(484,446)
  await fullStudy()
  assert.equal(await get('seed').inputValue(),seed)
  assert.equal(await get('section').getAttribute('aria-pressed'),'false')
  await click('back')
  await page.setViewportSize({width:390,height:844})
  await page.goto(treely+'?species='+speciesId.pine+'&seed=42&view=fruit')
  await cut.waitFor()
  await open.click()
  await fullStudy()
  assert.equal(await get('stage').textContent(),'Mature cone')
  await click('back')
  await page.setViewportSize({width:1152,height:810})
}
async function inspection(){
  await page.setViewportSize({width:1470,height:833})
  await page.goto(treely+'?species=malus-domestica&seed=42&view=fruit')
  const inspect=page.locator('#inspect'),cut=page.locator('#fruit-section')
  await cut.waitFor()
  // Sample the apple at this viewport. Golden stripes have more green than
  // blue, unlike the highlights on the plain red tree model.
  const stripes=()=>page.locator('#tree').evaluate(async src=>{
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
    const ctx=document.createElement('canvas').getContext('2d'),scale=src.width/src.clientWidth
    ctx.drawImage(src,340*scale,310*scale,320*scale,270*scale,0,0,160,135)
    const pixels=ctx.getImageData(0,0,160,135).data
    let red=0,gold=0
    for(let i=0;i<pixels.length;i+=4){
      const r=pixels[i],g=pixels[i+1],b=pixels[i+2]
      if(r<100||r<1.2*g||r<1.5*b)continue
      red++
      if(g>.45*r&&g-b>.12*r)gold++
    }
    return red>10000?gold/red:0
  })
  const initial=await stripes()
  assert.ok(initial>.05,'Expected striped Royal Gala in the close-up')
  await page.mouse.move(484,446);await page.mouse.down()
  await page.mouse.move(498,450,{steps:4});await page.mouse.up()
  await inspect.click()
  assert.equal(await inspect.getAttribute('aria-expanded'),'false')
  assert.ok(await stripes()>initial*.5,'Lost stripes after closing pinned Inspect')
  await inspect.click()
  assert.ok(await stripes()>initial*.5,'Lost stripes after reopening pinned Inspect')
  assert.ok(await page.locator('#panel').evaluate(panel=>{
    const rect=selector=>panel.querySelector(selector).getBoundingClientRect()
    const shoot=rect('#shoot'),fact=rect('.fact')
    return !panel.scrollTop&&shoot.height&&shoot.bottom<=fact.top&&fact.top<panel.getBoundingClientRect().bottom&&fact.bottom<=rect('#closeups').top
  }),'Inspect should open on the shoot and fact above Close-ups')
  assert.equal(await page.locator('#reproductive').count(),0)
  assert.equal(await page.locator('#fruitly-open').isVisible(),false)
  await page.locator('[data-focus="fruit"]').click()
  await cut.waitFor()
  assert.equal((await page.locator('#fruitly-open').innerText()).trim(),'Inspect in Fruitly Studio')
  assert.ok(await stripes()>initial*.5,'Lost stripes after returning to Fruit')
  for(const reducedMotion of ['no-preference','reduce']){
    await page.emulateMedia({reducedMotion})
    for(const pressed of ['true','false']){
      await cut.click()
      if(reducedMotion==='no-preference')await page.locator('#fruit-section[aria-busy=true]').waitFor()
      else assert.equal(await cut.getAttribute('aria-busy'),'false','Reduced motion should skip the sweep')
      await page.locator(`#fruit-section[aria-busy=false][aria-pressed=${pressed}]`).waitFor()
    }
  }
  console.log('Inspect layout, pinned Royal Gala stripes, Section sweeps and reduced motion passed')
}
async function handoff(form){
  await page.goto(treely+'?species='+speciesId[form]+'&seed=42&view=fruit')
  await page.locator('#fruitTime').evaluate(e=>{e.value='425';e.dispatchEvent(new Event('input',{bubbles:true}))})
  await page.locator('#fruitPhase').filter({hasText:'Pit hardening'}).waitFor()
  await page.locator('#fruitly-open').click()
  await fullStudy()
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
async function wholeModel(){
  await click('export')
  assert.equal(await get('compact').count(),0)
  const done=page.waitForEvent('download',{timeout:45000})
  await click('glb')
  const bytes=readFileSync(await (await done).path())
  assert.equal(bytes.toString('ascii',0,4),'glTF')
  const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)))
  assert.ok(gltf.nodes.every(x=>!x.name?.includes(' · section')&&x.name!=='Timber'&&x.name!=='Cut fibers'))
  assert.ok(!gltf.nodes.some(x=>x.extensions?.EXT_mesh_gpu_instancing))
  assert.equal(await get('section').getAttribute('aria-pressed'),'true')
  return gltf
}
async function cultivars(){
  await page.setViewportSize({width:1440,height:900})
  await page.goto(treely+'?species=malus-domestica&seed=42&view=fruit&treeVariety=granny')
  const selector=page.locator('#treeVariety')
  assert.equal(await selector.inputValue(),'granny')
  await selector.selectOption('gala')
  assert.equal(new URL(page.url()).searchParams.get('treeVariety'),'gala')
  await page.locator('#fruit-section').click()
  await page.locator('#fruitly-open').click()
  await fullStudy()
  assert.equal(await get('name').textContent(),'Royal Gala')
  const [study]=await record()
  assert.equal(study.tree.treeVariety,'gala')
  assert.equal(study.tree.seed,42)
  await click('nextVariety')
  await get('name').filter({hasText:'Granny Smith'}).waitFor()
  assert.ok(!(await record())[0].tree)
  await click('back')
  assert.equal(await selector.inputValue(),'gala')
  assert.equal(await page.locator('#fruit-section').getAttribute('aria-pressed'),'true')

  // Both the tree and named selection are additions. Check an actual
  // regional harvest through Inspect, the Studio export and the return.
  const walnut=varieties.find(v=>v.key==='juglansRegia-sexton')
  const parent=await ripeTree(walnut)
  const q=new URLSearchParams({species:parent.species.id,seed:String(parent.seed),view:'fruit',treeVariety:walnut.key})
  await page.goto(treely+'?'+q)
  assert.equal(await selector.inputValue(),walnut.key)
  await page.locator('#fruit-section').click()
  await page.locator('#fruit-section[aria-pressed=true]').waitFor()
  await page.locator('#fruitly-open').click()
  await fullStudy()
  assert.equal(await get('name').textContent(),walnut.name)
  const [nut]=await record()
  assert.equal(nut.tree.species,parent.species.id)
  assert.equal(nut.tree.seed,parent.seed)
  assert.equal(nut.tree.treeVariety,walnut.key)
  assert.equal(nut.variety,walnut.key)
  await click('back')
  assert.equal(await selector.inputValue(),walnut.key)
  await page.locator('#fruit-section[aria-pressed=true]').waitFor()
  await shot('sexton-section')

  await page.setViewportSize({width:390,height:844})
  await page.goto(studio+'?variety=rainier&individual=42&year=2023&growth=4.25&cut=40,0,0')
  await fullStudy()
  const [before]=await record()
  if(await get('slice').isVisible())await click('hideCut')
  await shot('variety-studio')
  await click('viewTree')
  await page.locator('#fruit-section[aria-pressed=true]').waitFor()
  assert.equal(await selector.inputValue(),'rainier')
  await shot('variety-tree')
  await page.locator('#fruitly-open').click()
  await fullStudy()
  const [after]=await record()
  for(const key of ['variety','individual','season','cut'])assert.deepEqual(before[key],after[key],key)
  assert.ok(Math.abs(before.position-after.position)<1e-6)
  assert.equal(after.tree,undefined)
  await click('back')
  await selector.scrollIntoViewIfNeeded()
  await shot('variety-select')
  console.log('Named canopies, attached and detached studies, section, stage, and mobile viewer passed')
}
async function journey(){
  await nativeStudy()
  await handoff('peach')
  await handoff('cherry')
  const pine=varieties.find(x=>x.key==='pine')
  for(const embedded of [true,false]){
    await visit(pine,embedded)
    await click('section');await click('long')
    const gltf=await wholeModel()
    assert.ok(gltf.nodes.filter(x=>x.name?.includes('Cone scale')).length>40)
  }
  await page.setViewportSize({width:1440,height:900})
  await click('atlas')
  await get('librarySearch').fill('Prunus persica')
  assert.equal(await root.locator('.card:visible').count(),varieties.filter(x=>x.kind==='peach').length)
  await get('librarySearch').fill('Fantasia')
  await page.keyboard.press('Enter')
  await get('name').filter({hasText:'Fantasia'}).waitFor()
  await click('atlas')
  await root.locator('[data-library="cone"]').click()
  assert.equal(await root.locator('.card:visible').count(),varieties.filter(x=>x.profile?.cone).length)
  await root.locator('.card:visible img').evaluateAll(nodes=>Promise.all(nodes.map(x=>{x.loading='eager';return x.decode()})))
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
  await fullStudy()
  await page.keyboard.press('ArrowRight')
  await expectFruit(varieties[i+1])
  await page.keyboard.press('ArrowLeft')
  await expectFruit(varieties[i])
  await page.setViewportSize({width:1152,height:810})
  console.log('Full-height studio, standalone and embedded variety arrows, wraparound, search and slider passed')
}
async function camera(){
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.goto(studio+'?variety=gala&year=2020&pose=-1,.4,-.1,.35&other=2023&align=stage')
  await get('pane1').locator('canvas').waitFor()
  const fit=get('fit')
  // Each scale can change units while zooming. Sample pixels per mm.
  const path=await fit.evaluate(async button=>{
    const scales=button.getRootNode().querySelectorAll('.scale')
    const read=()=>Array.from(scales,e=>parseFloat(e.style.width)/parseFloat(e.textContent))
    const frames=[read()]
    button.click()
    frames.push(read())
    while(button.hasAttribute('aria-busy')&&frames.length<500){
      await new Promise(requestAnimationFrame)
      frames.push(read())
    }
    return frames
  })
  assert.deepEqual(path[0],path[1],'recenter starts at the live pose')
  assert.equal(path[0].length,2)
  for(const i of [0,1]){
    const samples=path.map(pair=>pair[i])
    assert.ok(new Set(samples).size>6,'camera passes through intermediate zoom levels')
    assert.ok(samples.every((x,k)=>!k||x<=samples[k-1]+.0001))
    assert.ok(Math.abs(samples.at(-1)/samples[0]-.35)<.001)
  }
  const [home]=await record()
  assert.equal(home.camera.zoom,1)
  assert.ok(Math.abs(home.camera.direction[0]/home.camera.direction[2]-.14)<1e-6)
  await click('in')
  await page.keyboard.press('r')
  await root.locator('#fit[aria-busy=true]').waitFor()
  await click('in')
  assert.equal(await fit.getAttribute('aria-busy'),null)
  const [manual]=await record()
  assert.ok(manual.camera.zoom<.82)
  await page.emulateMedia({reducedMotion:'reduce'})
  await click('fit')
  assert.equal(await fit.getAttribute('aria-busy'),null)
  assert.deepEqual((await record())[0].camera,home.camera)
  console.log('Recenter travelled through both views, yielded to zoom and respected reduced motion')
}
async function submissions(){
  // A full scene pass clears its canvas. Count those passes per pane
  // instead of setting timing thresholds that depend on the test GPU.
  await page.addInitScript(()=>{
    const proto=WebGL2RenderingContext.prototype,clear=proto.clear
    proto.clear=function(...args){
      this.canvas.passes=(this.canvas.passes??0)+1
      return clear.apply(this,args)
    }
  })
  await page.goto(studio+'?variety=gala&individual=42&year=2020&other=2013&align=stage&growth=6&cut=90,0,0')
  await get('pane1').locator('canvas').waitFor()
  const passes=await root.evaluate(async el=>{
    await document.fonts.ready
    await new Promise(requestAnimationFrame)
    return Array.from(el.querySelectorAll('.pane canvas'),c=>c.passes)
  })
  assert.deepEqual(passes,[1,1],'each saved section should render once on load')
  assert.equal(await root.locator('[data-variety]').count(),0)
  await click('atlas')
  assert.equal(await root.locator('[data-variety]').count(),varieties.length)
  assert.equal(await root.locator('[data-variety][aria-current="true"]').getAttribute('data-variety'),'gala')
  await get('librarySearch').fill('Valencia')
  await get('librarySearch').press('Enter')
  await get('name').filter({hasText:'Valencia'}).waitFor()
  await click('atlas')
  assert.equal(await root.locator('[data-variety]').count(),varieties.length)
  assert.equal(await root.locator('[data-variety][aria-current="true"]').getAttribute('data-variety'),'valencia')
  await click('dismiss')
  await click('lighting');await click('wind');await click('lifecycle')
  const frames=await canvas.evaluate(async c=>{
    const counts=[]
    await new Promise(requestAnimationFrame)
    for(let i=0;i<8;i++){
      const last=c.passes
      await new Promise(requestAnimationFrame)
      counts.push(c.passes-last)
    }
    return counts
  })
  assert.deepEqual(frames,Array(8).fill(1),'a moving specimen should render once per frame with the breeze on')
  await click('play');await click('lighting');await click('wind')
  console.log('Saved comparison, lazy library and breeze playback render counts passed')
}
async function opening(){
  for(const width of [1440,390]){
    await page.setViewportSize({width,height:width===390?844:900})
    const v=varieties.find(x=>x.key===(width===390?'bottle':'chestnut'))
    await visit(v,false)
    const id=await get('seed').inputValue()
    await click('notes')
    const jump=root.locator('[data-event]').filter({hasText:'Open with'})
    await jump.click()
    assert.equal(await get('time').inputValue(),'6800')
    assert.equal(await get('play').getAttribute('aria-label'),'Play development')
    assert.ok(await get('track').evaluate(e=>e.clientWidth>35))
    const intact=await render()
    await shot(v.key+'-seated')
    await click('section');await click('long')
    // Keep the near row of seeds on the narrow follicle through both
    // swipes. Two central cuts can leave the viewer facing its dark back.
    if(v.kind==='bottle')await value('depth',44)
    await click('again');await click('across')
    await value('tilt',43);await value('angle',58);await value('depth',v.kind==='bottle'?49:12)
    await page.waitForTimeout(1100)
    const cut=await render()
    await shot(v.key+'-cut')
    assert.ok(!cut.equals(intact),v.key+' cut affects the specimen')
    const saved=await record()
    assert.equal(saved[0].previousCuts.length,1)
    assert.equal(saved[0].cut.tilt,43)
    await click('play')
    // The slider rounds to a thousandth. Wait for the actual release
    // frame and the stopped playhead before reading the color buffer.
    await get('stage').filter({hasText:/^(Seed|Nut)$/}).waitFor()
    await root.locator('#play[aria-label="Play development"]').waitFor()
    assert.equal(await get('time').inputValue(),'8000')
    assert.equal(await get('play').getAttribute('aria-label'),'Play development')
    assert.equal(await get('seed').inputValue(),id)
    const empty=await render()
    await shot(v.key+'-released')
    assert.ok(!cut.equals(empty),v.key+' visible seeds are released')
    await click('stageInfo')
    await root.locator('[data-jump="6.8"]').click()
    assert.equal(await get('time').inputValue(),'6800')
    assert.equal(await get('seed').inputValue(),id)
    assert.ok((await render()).equals(cut),v.key+' restores the cut occupied husk')
    await click('section');await click('off')
    assert.ok((await render()).equals(intact),v.key+' restores the intact occupied husk')
    await page.goto(studio+'?'+replayQuery(saved));await canvas.waitFor()
    await page.waitForTimeout(1100)
    const restored=await record()
    for(const key of ['individual','position','season','cut','previousCuts','stage'])
      assert.deepEqual(restored[0][key],saved[0][key])
    assert.ok((await render()).equals(cut),v.key+' restores the cut with the same fibers')
    await shot(v.key+'-restored')
    const gltf=await wholeModel()
    const needle=v.kind==='chestnut'?'Burr needles':'Follicle hairs'
    assert.ok(gltf.nodes.some(n=>n.name===needle))
    for(const node of gltf.nodes.filter(n=>n.name==='Valve')){
      const primitive=gltf.meshes[node.mesh].primitives[0]
      const finish=gltf.materials[primitive.material].pbrMetallicRoughness
      assert.equal(finish.baseColorTexture,undefined,'preserve the valve color in the exported model')
    }
    await visit(varieties.find(x=>x.key==='sausage'),false)
    await click('notes')
    assert.equal(await jump.count(),0)
    await click('dismiss')
    console.log(v.key,width,'opening, two cuts, release, rewind and saved replay passed')
  }
}
// Exercise the main Play lifecycle control independently of Inspect and Studio.
async function flightReview(){
  await page.emulateMedia({reducedMotion:'no-preference'})
  for(const [kind,seed,time,caption,example=false] of [
    ['apple',42,.918,'Feeding'],['apple',10,.918,'Feeding',true],['orange',4,.918,'Feeding',true],
    ['cherry',42,.53,'Pit'],['cacao',42,.39,'Feeding'],['brazil',42,.918,'Gnawing'],
    ['banksia',42,.396,'Follicle'],['sycamore',42,.39,'Breaking up'],['maga',42,.39,'Feeding'],
    ['whitebark',42,.89,'Cache'],['strangler',42,.89,'Branch fork']
  ]){
    await page.goto(treely+'?'+new URLSearchParams({species:speciesId[kind],seed,flight:time,season:.656}))
    const slider=page.locator('#growth')
    await slider.waitFor()
    const note=page.locator('#stageNote')
    await page.locator('#stage').filter({hasText:caption}).waitFor()
    assert.equal((await note.textContent()).includes('Seeded example'),example,kind)
    const position=await slider.inputValue()
    const seek=n=>slider.evaluate((e,t)=>{e.value=t;e.dispatchEvent(new Event('input',{bubbles:true}))},n)
    await seek(200);await seek(position)
    await page.locator('#stage').filter({hasText:caption}).waitFor()
    await page.waitForTimeout(180)
    await shot('flight-'+kind+'-'+seed)
    console.log(kind,seed,caption,example?'seeded example':'tracked')
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto(treely+'?species='+speciesId.apple+'&seed=10&flight=.918')
  await page.locator('#growth[aria-label="Growth stage"]').waitFor()
  assert.equal(await page.locator('#growth').inputValue(),'0')
}
async function releaseReview(){
  const {createCanvas,loadImage}=await import('@napi-rs/canvas')
  const cases=['gala','regina','navel','cacao','brazil','banksia','sycamore','kapok','pine','maple','palm','durian']
  const sheet=createCanvas(1350,128+cases.length*208),ctx=sheet.getContext('2d')
  ctx.fillStyle='#131d1e';ctx.fillRect(0,0,sheet.width,sheet.height)
  ctx.fillStyle='#f6f1dc';ctx.font='40px Georgia'
  ctx.fillText('Fruitly    /    From maturity to release',28,55)
  ctx.fillStyle='#c1d597';ctx.font='16px sans-serif'
  ctx.fillText('STUDY',28,107)
  const headings=['MATURE','OPENING OR FEEDING','EXPOSURE','SEPARATION','FINAL VIEW']
  headings.forEach((label,i)=>ctx.fillText(label,282+i*214,107))
  for(const [j,key] of cases.entries()){
    const v=varieties.find(x=>x.key===key)
    await visit(v,false)
    await click('lifecycle');await click('play')
    const last=Number(await get('time').getAttribute('max'))
    const y=122+j*208
    const route=releaseRoute(v)
    ctx.fillStyle='#394342';ctx.fillRect(26,y,1298,1)
    ctx.fillStyle='#fff3dc';ctx.font='23px Georgia';ctx.fillText(v.name,28,y+99,232)
    ctx.fillStyle='#c1d597';ctx.font='16px sans-serif'
    ctx.fillText(key==='navel'?'No seeds':route.unit,28,y+127)
    const steps=last===8000&&route.when==='tree'?[6000,6800,7200,7620,last]:
      route.when==='intact'?[6000,6610,6750,6860,last]:[6000,last-810,last-540,last-220,last]
    for(const [i,stage] of steps.entries()){
      await value('time',stage)
      ctx.drawImage(await loadImage(await render(300)),278+i*214,y+10,188,188)
      if(i===4)await shot(key+'-final')
    }
    await reference()
    if(key!=='navel'){
      await click('section');await click('long')
      await get('guide').evaluate(b=>{b.click();b.click()})
      assert.ok(await difference()>.05,key+' section')
      await click('off')
    }
    await value('time',6000);await value('time',last)
    assert.ok(await difference()<.4,key+' replay')
    console.log(key,last,'release and rewind passed')
  }
  writeFileSync(resolve(out,'seed-release.jpg'),sheet.toBuffer('image/jpeg',92))
  // The link must retain two different plane stacks, even inside Treely.
  await visit(varieties.find(v=>v.key==='gala'),false)
  await click('lifecycle');await click('play');await value('time',6000)
  await click('section');await click('across');await value('depth',19)
  await value('time',7000);await click('section');await click('long')
  await value('depth',-18)
  const saved=await record()
  assert.equal(saved[0].cut.depth,.19)
  assert.equal(saved[0].seedCuts[0].depth,-.18)
  await page.goto(treely+'?'+replayQuery(saved,'treely'));await canvas.waitFor()
  assert.equal(await get('time').inputValue(),'7000')
  assert.equal(await get('depth').inputValue(),'-18')
  await value('time',6000);await click('section')
  assert.equal(await get('depth').inputValue(),'19')
  await value('time',7000)
  assert.equal(await get('section').getAttribute('aria-pressed'),'true')
  await page.setViewportSize({width:390,height:844})
  await page.goto(studio+'?variety=gala&individual=42&year=2020&other=2013&align=stage&growth=7')
  await get('pane1').locator('canvas').waitFor()
  assert.match(await get('caption0').textContent(),/Pip/)
  assert.match(await get('caption1').textContent(),/Early fruit drop/)
  await shot('release-compare-mobile')
  console.log('Independent sections, saved release and Compare passed')
}
// Compare what remains attached to the same stalk throughout a season.
async function heads(){
  const {createCanvas,loadImage}=await import('@napi-rs/canvas')
  const sheet=createCanvas(1800,940),ctx=sheet.getContext('2d')
  ctx.fillStyle='#111a1b'
  ctx.fillRect(0,0,sheet.width,sheet.height)
  const studies=[
    ['sycamore',[1,4.5,6,6.8,7],['Bloom','Green head','Mature head','Breaking up','Bare core']],
    ['banksia',[1,4.8,6,6.8,7],['Bloom','Developing spike','Closed follicles','Open follicles','After release']]
  ]
  for(const [row,[key,stages,captions]] of studies.entries()){
    const v=varieties.find(v=>v.key===key)
    await visit(v,false)
    const y=row*470
    ctx.fillStyle='#fff3dc'
    ctx.font='bold 28px sans-serif'
    ctx.fillText(v.name,30,y+40)
    for(const [i,stage] of stages.entries()){
      if(stage===6.8){
        const title=row?'Open with seeds':'Breaking up'
        await click('notes')
        await root.locator('[data-event]').filter({hasText:title}).click()
        assert.equal(await get('time').inputValue(),'6800')
        assert.equal(await get('stage').textContent(),title)
      }else await value('time',stage*1000)
      const picture=await render(480)
      writeFileSync(resolve(out,key+'-'+stage+'.webp'),picture)
      ctx.drawImage(await loadImage(picture),360*i,48+y,360,360)
      ctx.font='21px sans-serif'
      ctx.fillStyle='#dfd7c4'
      ctx.fillText(captions[i],360*i+30,y+440)
      if(i===3)await reference()
    }
    await click('stageInfo')
    await root.locator('[data-jump="6.8"]').click()
    assert.ok(await difference()<.4,key+' release rewind')
    if(!row)await value('time',6000)
    await click('section');await click('long');await click('align')
    await get('guide').evaluate(b=>{b.click();b.click()})
    writeFileSync(resolve(out,key+'-section.webp'),await render(480))
    const gltf=await wholeModel()
    for(const name of row?['Follicle lip','Socket lining','Wing']:['Fruit unit','Achene hairs','Fruitlet bristles'])
      assert.ok(gltf.nodes.some(n=>n.name===name),key+' exports '+name)
  }
  writeFileSync(resolve(out,'heads.jpg'),sheet.toBuffer('image/jpeg',94))
}
// Compare silhouette and attachment from fixed viewpoints, then check
// the same mature specimen with the blade across the axis. Use the app's
// camera records so the views can be replayed outside this browser run.
async function angles(){
  const {createCanvas,loadImage}=await import('@napi-rs/canvas')
  const keys=(process.env.ONLY??'pomegranate,pear,redhaven,pine').split(',')
  const views=[['Front','0,0,1,1'],['Three-quarter','1,-.32,1,1'],['Profile','1,0,0,1'],['Across']]
  const sheet=createCanvas(1472,136+keys.length*304),ctx=sheet.getContext('2d')
  ctx.fillStyle='#101719';ctx.fillRect(0,0,sheet.width,sheet.height)
  ctx.fillStyle='#fffce8';ctx.font='42px Georgia';ctx.fillText('Fruitly',36,57)
  ctx.fillStyle='#d7ee9e';ctx.font='19px system-ui'
  ctx.fillText('Mature specimens under studio light',232,54)
  ctx.textAlign='center'
  views.forEach(([name],i)=>ctx.fillText(name,380+306*i,105))
  ctx.textAlign='left'
  for(const [row,key] of keys.entries()){
    const v=varieties.find(v=>v.key===key),y=124+row*304
    assert.ok(v,'Unknown study '+key)
    ctx.fillStyle='#40504b';ctx.fillRect(36,y,1400,1)
    let id
    for(const [i,[name,pose]] of views.entries()){
      if(pose)await visit(v,false,pose)
      else{
        await click('section');await click('across');await click('align')
        await get('guide').evaluate(b=>{b.click();b.click()})
      }
      const current=await get('seed').inputValue()
      if(i===0)id=current
      assert.equal(current,id,key+' changed individual')
      const image=await render(512)
      writeFileSync(resolve(plates,key+'-'+name.toLowerCase()+'.webp'),image)
      ctx.drawImage(await loadImage(image),232+306*i,y+4,296,296)
    }
    ctx.fillStyle='#fffce8';ctx.font='24px Georgia';ctx.fillText(v.name,36,y+146,192)
    ctx.fillStyle='#c2cbbd';ctx.font='16px system-ui';ctx.fillText('Seed '+id,36,y+175)
    console.log(key,id,views.length,'views')
  }
  writeFileSync(resolve(out,'angles.jpg'),sheet.toBuffer('image/jpeg',94))
}

// Matched studies use the same deterministic individual, Studio light and
// camera controls across revisions. 6.8 also records formerly closed husks.
async function textures(bench){
  const records=[]
  const dense=['chestnut','pine','kapok','banksia','rambutan','jackfruit']
  for(const width of bench?[1440,390]:[1152]){
    await page.setViewportSize({width,height:width===390?844:width===1440?900:810})
    for(const v of varieties){
      const key=v.key
      if(process.env.ONLY?!process.env.ONLY.split(',').includes(key):bench&&!dense.includes(key))continue
      await visit(v,false)
      const id=await get('seed').inputValue()
      if(bench){
        const stats=async action=>canvas.evaluate(async(src,action)=>{
          const gl=src.getContext('webgl2'),times=[],frames=[]
          const frame=()=>new Promise(done=>requestAnimationFrame(done))
          const input=src.getRootNode().querySelector(action==='cut'?'#depth':'#time')
          const drag=(type,i)=>src.dispatchEvent(new PointerEvent(type,{clientX:140+i,clientY:320,buttons:1,pointerType:'mouse',pointerId:1,bubbles:true}))
          let last=await frame()
          if(action==='rotate')drag('pointerdown',0)
          for(let i=0;i<48;i++){
            const now=await frame(),start=performance.now()
            if(action==='rotate')drag('pointermove',i*2)
            else{
              input.value=action==='cut'?i-24:6000+Math.round(890*i/47)
              input.dispatchEvent(new Event('input',{bubbles:true}))
            }
            gl.finish()
            if(i>=6){times.push(performance.now()-start);frames.push(now-last)}
            last=now
          }
          if(action==='rotate')drag('pointerup',96)
          const p95=a=>+a.sort((a,b)=>a-b)[Math.floor(.95*a.length)].toFixed(1)
          return {drawP95:p95(times),frameP95:p95(frames)}
        },action)
        const rotate=await stats('rotate'),play=await stats('play')
        await click('section');await click('long')
        records.push({key,id,width,rotate,play,cut:await stats('cut')})
      }else{
        const views=[]
        const capture=async name=>{
          const file=key+'-'+name+'.webp'
          writeFileSync(resolve(plates,file),await render());views.push(file)
        }
        await capture('whole')
        if(v.profile){
          await value('time',6800);await capture('late');await value('time',6000)
        }
        await click('section')
        for(const direction of ['long','across']){
          await click(direction);await click('align')
          // Turn off the temporary preview immediately. The app's
          // reduced-motion section and focus controls are synchronous.
          await get('guide').evaluate(b=>{b.click();b.click()})
          await capture(direction)
        }
        records.push({key,id,width,views})
      }
      assert.deepEqual(errors,[])
      console.log(JSON.stringify(records.at(-1)))
      writeFileSync(resolve(out,bench?'timings.json':'views.json'),JSON.stringify(records,null,2)+'\n')
    }
  }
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

// Check the sticky controls and the natural row of the selected card
// in both the document and the Fruitly shadow root.
async function indexes(){
  const sizes=[[1470,833],[1024,768],[390,844],[320,568],[844,390],[667,375],[568,320]]
  const issues=[]
  async function check(panel,expected,id){
    await page.evaluate(()=>document.fonts.ready.then(()=>{}))
    const current=panel.locator('.card[aria-current=true]')
    assert.equal(await current.count(),1)
    assert.ok((await current.innerText()).includes(expected),id)
    const m=await current.evaluate(card=>{
      const panel=card.closest('#panel'),p=panel.getBoundingClientRect()
      const top=panel.querySelector('.panel-head').getBoundingClientRect().bottom,c=card.getBoundingClientRect()
      return {gap:c.top-top,end:p.bottom-c.bottom,margin:p.left+p.right-innerWidth,
        overflow:panel.scrollWidth-panel.clientWidth,scroll:panel.scrollTop,max:panel.scrollHeight-panel.clientHeight}
    })
    console.log(id,JSON.stringify(m))
    if(m.gap<-.5||m.end<-.5||Math.abs(m.margin)>1||m.overflow>1||
        m.scroll>1&&m.scroll<m.max-1&&Math.abs(m.gap-m.end)>3)issues.push({id,...m})
  }
  const hazel=studio+'?variety=corylusColurna&individual=2981634210&year=2019'
  for(const fruit of [true,false]){
    const app=fruit?root:page.locator('body')
    const panel=app.locator('#panel')
    await page.goto(fruit?hazel:treely+'?species=corylus-colurna&seed=42')
    await app.locator('h1').filter({hasText:'Turkish hazel'}).waitFor()
    for(const [width,height] of sizes){
      await page.setViewportSize({width,height})
      await app.locator('#atlas').click()
      const id=(fruit?'varieties-':'atlas-')+width
      await check(panel,'Turkish hazel',id)
      await shot(id)
      await app.locator(fruit?'#librarySearch':'#search').fill('apple')
      assert.equal(await panel.evaluate(e=>e.scrollTop),0)
      await page.keyboard.press('Escape')
      await panel.waitFor({state:'hidden'})
    }
    await page.setViewportSize({width:1470,height:833})
  }
  await page.goto(hazel)
  const inspect=get('notes')
  assert.equal(await inspect.getAttribute('aria-label'),'Inspect')
  async function study(key,label){
    const fact=fruitFact(varieties.find(v=>v.key===key))
    assert.equal(await inspect.getAttribute('aria-expanded'),'true')
    assert.equal(await get('drawer').locator('.fact p').innerText(),fact.text)
    assert.equal(await get('drawer').locator('.fact a').getAttribute('href'),fact.sourceUrl)
    if(label){
      await root.locator('#seedPreview[aria-label]').waitFor()
      assert.equal(await get('seedLabel').innerText(),label)
    }else await get('drawer').locator('.seed-study img').waitFor()
    assert.equal(await get('panel').evaluate(p=>p.scrollWidth-p.clientWidth),0)
    await shot('inspect-'+key+'-'+page.viewportSize().width)
  }
  await inspect.click()
  await study('corylusColurna','3D nut')
  await get('drawer').locator('details.references summary').click()
  assert.ok(await get('drawer').locator('details.references a').count()>=2)
  await page.keyboard.press('Escape')
  assert.equal(await inspect.getAttribute('aria-expanded'),'false')
  await page.setViewportSize({width:390,height:844})
  await page.keyboard.press('i')
  await study('corylusColurna','3D nut')
  await root.locator('[data-event]').first().click()
  await get('panel').waitFor({state:'hidden'})
  await page.setViewportSize({width:1152,height:810})
  for(const [key,label] of [['gala','3D pip'],['navel','Species seed'],['zelkova',null],['apple-fuji','3D pip']]){
    const v=varieties.find(v=>v.key===key)
    await click('atlas')
    await get('librarySearch').fill(v.name)
    await root.locator('[data-variety="'+key+'"]').click()
    await get('name').filter({hasText:v.name}).waitFor()
    await click('atlas')
    await check(get('panel'),v.name,key)
    await click('dismiss')
    await inspect.click()
    await study(key,label)
    await click('dismiss')
  }
  await click('compare')
  await inspect.click()
  assert.equal(await root.locator('.inspect-season').count(),2)
  await root.locator('[data-event^="1:"]').first().click()
  await get('panel').waitFor({state:'hidden'})
  await visit(varieties.find(v=>v.key==='corylusColurna'),true)
  await click('atlas')
  await check(get('panel'),'Turkish hazel','embedded')
  await click('dismiss')
  await click('notes')
  await study('corylusColurna','3D nut')
  await page.keyboard.press('Escape')
  await get('panel').waitFor({state:'hidden'})
  await click('back')
  await root.waitFor({state:'detached'})
  assert.deepEqual(issues,[])
  console.log('Both indexes, seed previews, study facts and season shortcuts passed')
}

try{
  if(mode==='indexes'||mode==='all')await indexes()
  if(mode==='angles')await angles()
  if(mode==='flight')await flightReview()
  if(mode==='release')await releaseReview()
  if(mode==='heads')await heads()
  if(mode==='opening')await opening()
  if(mode==='textures'||mode==='texture-bench')await textures(mode==='texture-bench')
  if(['study','all','smoke'].includes(mode)){
    for(const v of varieties)if(mode!=='smoke'||sample.has(v.key))await review(v,false)
  }
  if(['embedded','all'].includes(mode)){
    for(const v of varieties)await review(v,true)
  }
  if(mode==='plates'){
    // A named cultivar can use a legacy station climate as well as a
    // regional profile. Select by stable study key, independent of climate.
    const start=process.env.FROM?varieties.findIndex(x=>x.key===process.env.FROM):0
    assert.ok(start>=0,'Unknown FROM study')
    for(const v of varieties.slice(start)){
      if(process.env.ONLY&&!process.env.ONLY.split(',').includes(v.key))continue
      if(process.env.MISSING==='1'&&existsSync(new URL('../plates/'+v.key+'.webp',import.meta.url)))continue
      if(process.env.RESUME==='1'&&existsSync(resolve(plates,v.key+'.webp')))continue
      await visit(v,false)
      writeFileSync(resolve(plates,v.key+'.webp'),await render())
      console.log('Captured',v.key)
    }
  }
  if(mode==='bench')await benchmark()
  if(mode==='navigation'||mode==='all')await navigation()
  if(mode==='cultivars'||mode==='all')await cultivars()
  if(mode==='journey'||mode==='all')await journey()
  if(mode==='inspection'||mode==='all')await inspection()
  if(mode==='camera'||mode==='all')await camera()
  if(mode==='submissions'||mode==='all')await submissions()
  if(mode==='sheet'){await sheet();await sheet(true)}
  assert.deepEqual(errors,[])
}finally{await browser.close()}
