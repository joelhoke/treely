// From Fruitly, with both dev servers running and Treely's optional review tools installed.
import {createRequire} from 'node:module'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const {chromium}=createRequire(new URL('../../.cache/review-tools/package.json',import.meta.url))('playwright')
const [out='.cache/review',mode='all']=process.argv.slice(2)
const studio=process.env.FRUITLY_URL??'http://127.0.0.1:5177/'
const treely=process.env.TREELY_URL??'http://127.0.0.1:5178/'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--force-color-profile=srgb','--enable-precise-memory-info','--js-flags=--expose-gc']})
const errors=[]
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'})
page.on('pageerror',e=>{errors.push(String(e));console.error(e)})
page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,400))}})
page.setDefaultTimeout(20000)
const root=page.locator('#fruitly')
const get=id=>root.locator('#'+id)
const click=id=>get(id).click()
const text=id=>get(id).innerText()
const shot=async id=>{await page.waitForTimeout(240);await page.screenshot({path:resolve(out,id+'.png')})}
const revealTimeline=async()=>{
 if(await get('timeline').isVisible())return
 const at=await get('time').inputValue()
 await click('lifecycle')
 await click('play')
 await change('time',at)
}
const stop=async n=>{
 await revealTimeline()
 const tick=root.locator('button[data-stop="'+n+'"]')
 if(await tick.isVisible())return tick.click()
 await click('stageInfo');await root.locator('[data-jump="'+n+'"]').click()
}
const goto=async url=>{
 await page.goto(url)
 await get('pane0').locator('canvas').waitFor()
 await page.waitForFunction(()=>document.fonts.status==='loaded')
 await page.waitForTimeout(350)
}
const change=(id,val)=>get(id).evaluate((e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},String(val))
async function download(id,name){
 await click('export')
 const done=page.waitForEvent('download',{timeout:90000})
 await click(id)
 const file=await done,path=resolve(out,name+'.'+file.suggestedFilename().split('.').pop())
 await file.saveAs(path)
 return path
}
async function checkGLB(name){
 const path=await download('glb',name)
 const buf=readFileSync(path)
 assert.equal(buf.toString('ascii',0,4),'glTF')
 const doc=JSON.parse(buf.toString('utf8',20,20+buf.readUInt32LE(12)))
 assert.ok(!doc.extensionsUsed?.includes('EXT_mesh_gpu_instancing'))
 assert.ok(doc.nodes.find(n=>n.name==='Skin'))
 assert.ok(!doc.nodes.some(n=>n.name?.endsWith(' · section')))
 const seed=Number(await get('seed').inputValue())
 assert.ok(doc.nodes.some(n=>n.extras?.individual?.seed===seed))
 assert.ok(!doc.nodes.some(n=>n.name==='Timber'))
 console.log('GLB',name,buf.length,'bytes',doc.nodes.length,'nodes')
 return path
}
async function reloadGLB(path){
 await page.evaluate(()=>{const input=document.createElement('input');input.type='file';input.id='readModel';document.body.append(input)})
 await page.locator('#readModel').setInputFiles(path)
 const stats=await page.evaluate(async()=>{
   const {GLTFLoader}=await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js')
   const input=document.getElementById('readModel')
   const file=input.files[0];input.remove()
   const {scene}=await new GLTFLoader().parseAsync(await file.arrayBuffer(),'')
   let fruit=0,timber=0,valid=true
   scene.updateMatrixWorld()
   scene.traverse(m=>{
     if(!m.isMesh)return
     if(m.name.startsWith('Skin'))fruit++
     if(m.name.startsWith('Timber'))timber++
     if(!m.matrixWorld.elements.every(Number.isFinite))valid=false
     m.geometry.dispose();m.material.dispose()
   })
   return {fruit,timber,valid}
 })
 assert.ok(stats.valid&&stats.fruit>0)
 assert.equal(stats.timber,0)
 console.log('Reloaded',stats)
}
async function sweepFrames(preset){
 await click(preset)
 return get('slice').evaluate(async panel=>{
   const frames=[]
   for(let i=0;i<150&&panel.getAttribute('aria-busy')==='true';i++){
     frames.push(['depth','tilt','angle'].map(id=>Number(panel.querySelector('#'+id).value)))
     await new Promise(r=>requestAnimationFrame(r))
   }
   return frames
 })
}
// Compare opaque canvas pixels with the actual pointer line in CSS pixels.
// A plane through the eye must preserve everything on one side, even at
// the front of the curved skin. Ignore antialiasing at the cut itself.
async function checkEdge(canvas,whole,start,end){
 const result=await canvas.evaluate(async (src,{whole,start,end})=>{
   const img=new Image()
   img.src=whole;await img.decode()
   const c=document.createElement('canvas'),w=c.width=src.width,h=c.height=src.height
   const ctx=c.getContext('2d',{willReadFrequently:true})
   const read=source=>{
     ctx.clearRect(0,0,w,h);ctx.drawImage(source,0,0)
     return ctx.getImageData(0,0,w,h).data
   }
   const before=read(img),after=read(src),box=src.getBoundingClientRect()
   const [x,y]=start,dx=end[0]-x,dy=end[1]-y,len=Math.hypot(dx,dy)
   const kept=[0,0],removed=[0,0]
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const a=(j*w+i)*4+3
     if(before[a]<250)continue
     const u=box.left+(i+.5)*box.width/w-x,v=box.top+(j+.5)*box.height/h-y
     const d=(dx*v-dy*u)/len
     if(Math.abs(d)<1)continue
     const side=d>0?1:0
     if(after[a]>200)kept[side]++
     if(after[a]<55)removed[side]++
   }
   const side=kept[0]>kept[1]?0:1
   return {kept:kept[side],removed:removed[1-side],wrongSide:kept[1-side]+removed[side]}
 },{whole,start,end})
 console.log('Swipe',start,end,result)
 assert.ok(result.kept>300&&result.removed>30)
 assert.equal(result.wrongSide,0,'Both cut edges must follow the swipe to within one CSS pixel')
}
async function swipeEdges(){
 await page.setViewportSize({width:1470,height:833})
 await goto(studio+'?variety=gala&individual=42&year=2024')
 const canvas=get('pane0').locator('canvas')
 // The three Gala swipes in the recording, plus a thin slice beyond
 // the nominal radius on the left side of this asymmetric fruit.
 for(const [start,end] of [[[621,271],[1012,414]],[[657,255],[966,543]],[[589,597],[1034,444]],[[515,330],[515,655]]]){
   await click('section')
   const whole=await canvas.evaluate(c=>c.toDataURL())
   await page.mouse.move(...start);await page.mouse.down()
   await page.mouse.move(...end,{steps:8});await page.mouse.up()
   await get('editCut').waitFor()
   await checkEdge(canvas,whole,start,end)
   assert.equal(await text('cutTitle'),'Edge-on cut')
   if(start[0]===515){
     const depth=await get('depth').inputValue()
     assert.ok(Number(depth)>100)
     await change('tilt',10)
     assert.equal(await get('depth').inputValue(),depth)
   }
   await click('off')
 }
}
async function slicing(){
 await page.setViewportSize({width:1440,height:900})
 await goto(studio)
 const canvas=get('pane0').locator('canvas')
 const drag=async(x,y,u,v)=>{
   await page.mouse.move(x,y);await page.mouse.down()
   await page.mouse.move(u,v,{steps:8});await page.mouse.up()
 }
 const study=async name=>JSON.parse(readFileSync(await download('json',name)))[0]
 const snapshot=()=>canvas.evaluate(c=>c.toDataURL())
 await drag(610,410,698,451);await click('in')
 const initial=await study('beforeSwipe')
 const whole=await snapshot()
 await click('section')
 assert.equal(await get('editCut').isVisible(),false)
 await drag(40,196,160,264)
 assert.equal(await get('editCut').isVisible(),false)
 assert.ok(await canvas.evaluate(c=>c.classList.contains('slicing')))
 await page.emulateMedia({reducedMotion:'no-preference'})
 await page.mouse.move(437,395);await page.mouse.down();await page.mouse.move(1012,555,{steps:10})
 assert.ok(await root.locator('.trail.drawing').isVisible())
 await shot('stroke');await page.mouse.up()
 await get('editCut').waitFor()
 await shot('split')
 await page.waitForTimeout(630)
 assert.ok(!await canvas.evaluate(c=>c.classList.contains('slicing')))
 const cut=await study('afterSwipe')
 assert.deepEqual(cut.camera,initial.camera)
 assert.ok(cut.cut&&Math.abs(cut.cut.tilt)>1)
 assert.ok(whole!==await snapshot())
 await checkEdge(canvas,whole,[437,395],[1012,555])
 await shot('sliced')
 await drag(575,492,665,525)
 const orbited=await study('afterOrbit')
 assert.notDeepEqual(orbited.camera.direction,cut.camera.direction)
 await click('guide')
 const slider=await get('tilt').boundingBox()
 await drag(slider.x+slider.width*.32,slider.y+11,slider.x+slider.width*.63,slider.y+11)
 await change('angle',41.2);await change('depth',-13.8)
 await shot('plane')
 const edited=await study('afterAdjustments')
 assert.deepEqual(edited.camera,orbited.camera)
 assert.notEqual(edited.cut.tilt,cut.cut.tilt)
 assert.equal(edited.cut.rotation,41.2);assert.equal(edited.cut.depth,-.138)
 await click('flip')
 const opposite=await study('flipped')
 assert.equal(opposite.cut.depth,-edited.cut.depth)
 assert.notEqual(await text('cutTitle'),'Section plane')
 assert.deepEqual(opposite.camera,edited.camera)
 await click('again');await page.keyboard.press('Escape')
 const kept=await study('cancelRedraw')
 assert.deepEqual(kept.cut,opposite.cut)
 assert.deepEqual(kept.camera,opposite.camera)
 await click('section')
 const turning=await sweepFrames('across')
 assert.ok(new Set(turning.map(s=>s[1])).size>=4)
 assert.ok(await get('angle').isDisabled())
 assert.deepEqual((await study('across')).camera,edited.camera)
 await click('align')
 const aligned=await study('aligned')
 assert.notDeepEqual(aligned.camera.direction,edited.camera.direction)
 assert.equal(aligned.camera.zoom,edited.camera.zoom)
 await change('tilt',47);await change('angle',16)
 assert.deepEqual((await study('adjustAligned')).camera,aligned.camera)
 await click('off')
 assert.deepEqual((await study('intact')).camera,aligned.camera)
 await click('fit')
 await root.locator('#fit:not([aria-busy=true])').waitFor()
 const original=await study('beforePresets')
 for(const preset of ['across','long']){
   await click('section')
   const moving=await sweepFrames(preset)
   const depths=moving.map(s=>s[0])
   assert.ok(new Set(depths).size>=6)
   assert.ok(depths.every((n,i)=>!i||n<=depths[i-1]))
   assert.equal(await get('depth').inputValue(),'0')
   const result=await study(preset+'Sweep')
   assert.deepEqual(result.camera,original.camera)
   assert.equal(result.cut.depth,0)
   if(preset==='long'){
     await page.waitForTimeout(1000);await shot('long-stem')
   }
   console.log(preset,moving.length,'frames on the way to the center')
   await click('off')
 }
 await click('section');await click('long');await page.waitForTimeout(170)
 await change('depth',-18);await page.waitForTimeout(950)
 assert.equal(await get('depth').inputValue(),'-18')
 await click('across');await click('off');await page.waitForTimeout(700)
 assert.ok(await get('slice').isHidden())
 assert.equal((await study('clearedDuringSweep')).cut,null)
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.keyboard.press('s');await drag(454,480,950,480)
 await get('editCut').waitFor()
 await click('again');await drag(700,164,700,760)
 await get('editCut').waitFor()
 await click('off')
 await click('lightMode');await click('seedMenu');await get('seed').fill('123');await click('applySeed')
 assert.equal(await text('seedValue'),'123')
 await click('lighting');await root.locator('[data-light="golden-hour"]').click()
 assert.equal(await text('lighting'),'Golden hour')
 await page.setViewportSize({width:390,height:844})
 await goto(studio+'?variety=navel&individual=42&growth=6&theme=light')
 const cdp=await page.context().newCDPSession(page)
 await cdp.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:5})
 const touch=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x,y,id:1}]})
 await click('section')
 const touchWhole=await snapshot()
 await touch('touchStart',46,352)
 await touch('touchMove',200,390);await touch('touchMove',351,449)
 await touch('touchEnd')
 await get('editCut').waitFor()
 await checkEdge(canvas,touchWhole,[46,352],[351,449])
 await click('guide');await shot('touch-slice')
 const touchCut=await study('touchCut')
 assert.ok(touchCut.cut)
 await touch('touchStart',182,412);await touch('touchMove',235,394);await touch('touchMove',263,383);await touch('touchEnd')
 const touchOrbit=await study('touchOrbit')
 assert.notDeepEqual(touchOrbit.camera.direction,touchCut.camera.direction)
 await change('tilt',30)
 assert.deepEqual((await study('touchEdit')).camera,touchOrbit.camera)
 await cdp.detach()
 console.log('Swipe, miss, cut animation, editing after orbit, flip, cancel, presets, clear and emulated touch passed')
}
async function repeatSlices(){
 await page.setViewportSize({width:1470,height:833})
 await page.emulateMedia({reducedMotion:'reduce'})
 await goto(studio+'?variety=gala&individual=42&year=2024')
 const canvas=get('pane0').locator('canvas')
 const snapshot=()=>canvas.evaluate(c=>c.toDataURL())
 const stroke=async(a,b)=>{
   await page.mouse.move(...a);await page.mouse.down()
   await page.mouse.move(...b,{steps:8});await page.mouse.up()
 }
 const clear=async()=>{
   // Count opaque pixels in a small copy of the WebGL canvas on each
   // frame. A delayed jump or an animated guide alone cannot pass.
   const sizes=await root.evaluate(async el=>{
     const src=el.querySelector('#pane0 canvas'),panel=el.querySelector('#slice')
     const c=document.createElement('canvas'),w=c.width=220,h=c.height=120
     const ctx=c.getContext('2d',{willReadFrequently:true})
     const size=()=>{
       ctx.clearRect(0,0,w,h);ctx.drawImage(src,0,0,w,h)
       const data=ctx.getImageData(0,0,w,h).data
       let n=0
       for(let i=3;i<data.length;i+=4)if(data[i]>232)n++
       return n
     }
     const sizes=[size()]
     el.querySelector('#off').click()
     while(panel.getAttribute('aria-busy')==='true'&&sizes.length<180){
       await new Promise(r=>requestAnimationFrame(r))
       sizes.push(size())
     }
     return sizes
   })
   assert.ok(new Set(sizes).size>6&&sizes.at(-1)>sizes[0])
   assert.equal(await get('slice').isHidden(),true)
   assert.equal(await get('section').getAttribute('aria-pressed'),'false')
   console.log('Restored in',sizes.length-1,'frames from',sizes[0],'to',sizes.at(-1),'opaque pixels')
 }
 const whole=await snapshot()
 await click('section');await stroke([735,200],[735,700])
 const half=await snapshot()
 await click('again')
 assert.ok(await snapshot()===half,'Arming must preserve the previous cut')
 await stroke([815,405],[903,510])
 assert.equal(await get('editCut').isVisible(),false)
 assert.ok(await snapshot()===half,'A stroke through discarded space must miss')
 await click('off')
 assert.ok(await snapshot()===half)
 await page.keyboard.press('s')
 await stroke([470,442],[970,442])
 await checkEdge(canvas,half,[470,442],[970,442])
 const quarter=await snapshot()
 await click('again');await page.keyboard.press('Escape')
 assert.ok(await snapshot()===quarter,'Cancelling must keep both planes')
 const file=await download('json','quarter')
 const [saved]=JSON.parse(readFileSync(file))
 assert.equal(saved.previousCuts.length,1)
 await click('export')
 await Promise.all([page.waitForNavigation(),get('recordFile').setInputFiles(file)])
 await canvas.waitFor()
 assert.equal(new URL(page.url()).searchParams.getAll('cut').length,2)
 assert.ok(await snapshot()===quarter,'Reopening must reproduce the cut surfaces')
 await click('off')
 assert.ok(await snapshot()===whole,'Reduced motion restores the whole specimen immediately')
 await click('section');await click('across')
 await click('again');await click('across')
 assert.ok(Number(await get('depth').inputValue())< -20,'A second parallel preset should cut into the retained half')
 await click('off')
 await page.emulateMedia({reducedMotion:'no-preference'})
 for(const id of ['long','across']){
   await click('section');await sweepFrames(id)
   await clear()
   assert.ok(await snapshot()===whole,'Clear must preserve the initial camera and whole model')
 }
 await click('section');await sweepFrames('across')
 await click('again');await sweepFrames('long')
 await click('hideCut')
 await shot('two-cuts')
 await click('section')
 await clear()
 assert.ok(await snapshot()===whole)
 await click('section');await stroke([735,200],[735,700])
 await click('again');await stroke([470,442],[970,442])
 await page.waitForTimeout(800)
 assert.ok(await snapshot()===quarter,'The second offcut must leave the same quarter behind')
 await clear()
 await click('section');await sweepFrames('long')
 await click('off');await page.waitForTimeout(140)
 await click('section');await sweepFrames('across')
 assert.equal(await get('tilt').inputValue(),'90')
 await page.emulateMedia({reducedMotion:'reduce'})
}
async function motion(){
 await page.setViewportSize({width:1440,height:900})
 await page.emulateMedia({reducedMotion:'no-preference'})
 await goto(studio+'?variety=gala&individual=42&year=2024')
 const canvas=i=>get('pane'+i).locator('canvas')
 const sample=(i=0)=>canvas(i).evaluate(c=>{
   const ctx=document.createElement('canvas').getContext('2d')
   ctx.canvas.width=240;ctx.canvas.height=160
   ctx.drawImage(c,0,0,240,160)
   return ctx.canvas.toDataURL()
 })
 await page.mouse.move(540,455);await page.mouse.down()
 await page.mouse.move(700,455,{steps:9});await page.mouse.up()
 const [leaves,fruit]=await canvas(0).evaluate(async c=>{
   const ctx=document.createElement('canvas').getContext('2d')
   ctx.canvas.width=300;ctx.canvas.height=100
   const upper=[],lower=[]
   const region=y=>{
     ctx.clearRect(0,0,300,100)
     ctx.drawImage(c,c.width/2-300,c.height*y,600,200,0,0,300,100)
     return ctx.canvas.toDataURL()
   }
   for(const delay of [0,40,60,120,690,120]){
     if(delay)await new Promise(r=>setTimeout(r,delay))
     upper.push(region(0));lower.push(region(.51))
   }
   return [new Set(upper).size,upper.at(-1)===upper.at(-2)&&new Set(lower).size===1]
 })
 assert.ok(leaves>=3&&fruit,'Leaf should settle independently after the drag')
 const initial=await sample()
 await click('nextVariety');await page.waitForTimeout(510)
 const halfway=await sample()
 await page.waitForTimeout(900)
 const granny=await sample()
 assert.equal(new Set([initial,halfway,granny]).size,3)
 await click('nextVariety');await page.waitForTimeout(240);await click('prevVariety')
 await page.waitForTimeout(1450)
 assert.ok(await sample()===granny,'Interrupted turn must finish on the last selection')
 await click('prevVariety');await page.waitForTimeout(1450)
 assert.ok(await sample()===initial,'A return trip must preserve the manual camera and exact skin')
 await click('compare');await click('byStage')
 const left=await sample()
 await get('select1').selectOption('2019')
 await page.waitForTimeout(480)
 assert.ok(await sample()===left,'Only the selected season turns')
 const middle=await sample(1)
 await page.waitForTimeout(940)
 const other=await sample(1)
 await shot('seasonal-skins')
 await page.emulateMedia({reducedMotion:'reduce'})
 await get('select1').selectOption('2024')
 const same=await sample(1)
 assert.equal(new Set([middle,other,same]).size,3)
 await get('select1').selectOption('2019')
 assert.ok(await sample(1)===other,'Reduced motion should restore the same season immediately')
 console.log('Leaf response, morph, interrupted turns, seasonal replay and reduced motion passed')
}
async function lifecycle(){
 await page.setViewportSize({width:1440,height:900})
 await page.emulateMedia({reducedMotion:'no-preference'})
 await goto(studio+'?pose=.5,-.2,-1,.22')
 const overview=async()=>{
   assert.ok(await get('lifecycle').isVisible())
   assert.ok(await get('timeline').isHidden())
   assert.ok(await get('section').isVisible()&&await get('notes').isVisible())
 }
 await overview()
 await get('lifecycle').press('Space')
 assert.ok(await get('timeline').isVisible()&&await get('lifecycle').isHidden())
 assert.equal(await root.evaluate(el=>el.getRootNode().activeElement.id),'play')
 assert.equal(await get('play').getAttribute('aria-label'),'Pause development')
 await page.waitForFunction(e=>+e.value>=300,await get('time').elementHandle(),{timeout:5000})
 await page.keyboard.press('Space')
 assert.equal(await get('play').getAttribute('aria-label'),'Play development')
 assert.equal(await text('stage'),'Bud')
 const camera=async name=>JSON.parse(readFileSync(await download('json',name)))[0].camera
 const automatic=await camera('auto')
 assert.ok(automatic.direction[2]>.95&&automatic.zoom>.8&&automatic.zoom<=1)
 await get('pane0').locator('canvas').press('Shift+ArrowLeft')
 await click('in')
 const manual=await camera('manual')
 assert.notDeepEqual(manual,automatic)
 await click('play');await page.waitForTimeout(380);await click('play')
 await stop(1)
 assert.deepEqual(await camera('held'),manual)
 await stop(6)
 await click('play')
 await click('out')
 const interrupted=await camera('interrupted')
 await click('play');await page.waitForTimeout(850);await click('play')
 assert.deepEqual(await camera('resumed'),interrupted)
 await click('nextVariety')
 await overview()
 await page.emulateMedia({reducedMotion:'reduce'})
 await click('notes');await click('example')
 assert.ok(await get('timeline').isVisible())
 await click('play')
 await stop(1)
 const open=await camera('bloom')
 await stop(6)
 assert.ok((await camera('ripe')).zoom>open.zoom)
 await page.setViewportSize({width:390,height:844})
 await click('prevVariety')
 await overview()
 await click('lifecycle')
 assert.ok(await get('time').isVisible())
 await click('play')
 console.log('Lifecycle entry, automatic camera, manual override, replay and mobile passed')
}
async function outcomes(){
 await page.setViewportSize({width:1440,height:900})
 // Switch from an explicit failed year at Bloom. All three collection
 // controls should pick the newest harvest for this individual.
 await goto(studio+'?variety=regina&year=2020&individual=42&growth=1')
 await click('nextVariety')
 assert.equal(await text('name'),'Rainier')
 assert.equal(await text('seasonName'),'2023 · Recorded')
 assert.equal(await text('stage'),'Ripe')
 await click('prevVariety')
 assert.equal(await text('seasonName'),'2024 · Recorded')
 await click('atlas');await root.locator('[data-variety=rainier]').click()
 assert.equal(await text('stage'),'Ripe')
 assert.equal(await get('seed').inputValue(),'42')
 assert.equal(await text('seasonName'),'2023 · Recorded')
 await shot('rainier')
 await click('season');await get('year').selectOption('2020');await click('dismiss')
 assert.equal(await text('stage'),'Cold injury')
 assert.equal(await get('time').inputValue(),'3000')
 await stop(1);await shot('rainierBloom')
 await click('speed');await click('speed');await click('play')
 await root.locator('#play[aria-label="Play development"]').waitFor()
 assert.equal(await text('stage'),'Cold injury')
 assert.equal(await get('time').inputValue(),'3000')
 const canvas=get('pane0').locator('canvas')
 const frame=()=>canvas.evaluate(c=>{
   const ctx=document.createElement('canvas').getContext('2d')
   ctx.canvas.width=ctx.canvas.height=320
   ctx.drawImage(c,(c.width-c.height)/2,0,c.height,c.height,0,0,320,320)
   const data=ctx.getImageData(0,0,320,320).data
   let pixels=0
   for(let k=0;k<data.length;k+=4)if(data[k+3]>224)pixels++
   return {pixels,url:ctx.canvas.toDataURL()}
 })
 const loss=await frame()
 assert.ok(loss.pixels>1500,'The dry blossom should remain visible · '+loss.pixels)
 assert.equal(await root.locator('.lost').count(),0)
 assert.equal(await canvas.evaluate(c=>getComputedStyle(c).opacity),'1')
 await shot('rainierLoss')
 await change('time',1800);await page.waitForTimeout(165)
 const wilting=await frame()
 assert.notEqual(wilting.url,loss.url)
 await shot('rainierWilt')
 await stop(3)
 assert.ok((await frame()).url===loss.url,'The dry flower should replay exactly')
 const saved=JSON.parse(readFileSync(await download('json','coldInjury')))[0]
 assert.equal(saved.individual.seed,42)
 assert.equal(saved.season.year,2020)
 assert.equal(saved.day,saved.events.at(-1).d)
 assert.equal(saved.attached,false)
 await goto(studio+'?variety=gala&year=2013&individual=42')
 assert.equal(await text('stage'),'Early fruit drop')
 await shot('galaLoss')
 await revealTimeline()
 await click('stageInfo');await click('rewind')
 assert.equal(await text('stage'),'Expansion')
 console.log('Latest harvest, failed bloom, rewind, replay and fruit drop passed')
}
async function verify(){
 await goto(studio)
 assert.equal(await text('name'),'Royal Gala')
 assert.equal(await text('stage'),'Ripe')
 await shot('gala')
 await stop(1);await shot('blossom')
 await click('play');await page.waitForTimeout(320);await click('play')
 assert.ok(Number(await get('time').inputValue())>1000)
 await stop(6)
 await click('section');await click('across');await click('align');await shot('section')
 await change('depth',4);await change('tilt',62);await click('hideCut')
 const png=readFileSync(await download('png','cut'))
 assert.ok(png.length>10000&&png.toString('ascii',1,4)==='PNG')
 const intact=await checkGLB('specimen')
 await click('compare')
 await get('select1').selectOption('2013');await click('byStage')
 assert.match(await text('caption1'),/Early fruit drop/)
 await shot('loss')
 await click('stageInfo');await click('rewind')
 assert.equal(await get('time').inputValue(),'4000')
 await click('byDate')
 assert.equal((await text('caption0')).split(',')[0],(await text('caption1')).split(',')[0])
 await get('select1').selectOption('generate')
 const file=await download('json','comparison')
 const both=JSON.parse(readFileSync(file))
 assert.deepEqual(both[0].individual,both[1].individual)
 assert.ok(both[1].season.weatherSeed!==null)
 await click('single');await click('season');await click('nextCrop')
 assert.equal(await text('stage'),'Bud')
 await page.goto(treely+'?species=malus-domestica&view=fruit')
 await page.locator('#fruitly-open').click()
 await get('pane0').locator('canvas').waitFor()
 await page.waitForTimeout(1300)
 await shot('treely-study')
 assert.equal(await text('stage'),'Ripe')
 assert.equal(await get('timeline').isVisible(),true)
 await click('back')
 await legacyStudy(intact)
 await click('export')
 await Promise.all([page.waitForNavigation(),get('recordFile').setInputFiles(file)])
 await get('caption1').waitFor()
 const replay=JSON.parse(readFileSync(await download('json','replayed')))
 for(const i of [0,1])for(const field of ['individual','season','day','stage','events','cut','anatomy','massGrams','attached'])
   assert.deepEqual(both[i][field],replay[i][field],field)
 await click('back')
 assert.equal(await root.count(),0)
 console.log('Saved study kept both histories and cut across apps')
 await page.setViewportSize({width:390,height:844})
 await goto(studio+'?variety=navel&individual=42&growth=6')
 await click('section');await click('long');await shot('navel-phone')
 await click('off');await click('compare');await click('byStage');await shot('compare-phone')
 await click('single')
 await click('atlas');await root.locator('[data-variety="valencia"]').click()
 assert.equal(await text('seasonName'),'2021 · Recorded')
 await stop(6);assert.match(await text('today'),/2022/)
 await stop(1);assert.match(await text('today'),/2021/)
 await shot('valencia-flower-phone')
}
async function legacyStudy(intact){
 await page.setViewportSize({width:1440,height:900})
 // This old link selects the second flower in the second cluster. It must
 // resolve to the same attachment in the full, editable specimen studio.
 for(const mode of ['tree','branch']){
   await goto(treely+'?species=malus-domestica&fruitly=1&variety=gala&seed=42&year=2024&member=4&mode='+mode)
   assert.equal(await root.locator('#trees,#member,[data-mode],#prev,#next').count(),0)
   assert.ok(await get('seed').isEditable())
   assert.equal(await text('name'),'Royal Gala')
   assert.equal(await text('stage'),'Ripe')
   const [saved]=JSON.parse(readFileSync(await download('json','legacy-'+mode)))
   assert.equal(saved.individual.seed,2299295401)
   assert.deepEqual(saved.tree,{species:'malus-domestica',seed:42,member:4,branch:2292,node:3,slot:1,cluster:1,mode:'specimen'})
 }
 const presetSeed=await get('seed').inputValue()
 const canvas=get('pane0').locator('canvas')
 const pixels=async()=>canvas.evaluate(c=>{
   const gl=c.getContext('webgl2'),data=new Uint8Array(c.width*c.height*4)
   gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,data)
   let red=0,flesh=0
   for(let i=0;i<data.length;i+=4){
     if(data[i+3]<250)continue
     const r=data[i],g=data[i+1],b=data[i+2]
     if(r>85&&r>g*1.6&&r>b*1.6)red++
     if(r>170&&g>150&&b>94)flesh++
   }
   return {red,flesh}
 })
 await shot('embedded')
 for(const [dx,dy] of [[-112,-175],[112,345],[0,-170],[546,0]]){
   await page.mouse.move(725,452);await page.mouse.down()
   await page.mouse.move(725+dx,452+dy,{steps:6});await page.mouse.up()
   assert.ok((await pixels()).red>20000,'Apple remains visible through orbit')
 }
 await shot('embedded-orbit')
 await click('fit')
 await page.mouse.move(720,450);await page.mouse.wheel(0,1150)
 await page.waitForTimeout(160)
 const out=await pixels()
 await page.mouse.wheel(0,-1970);await page.waitForTimeout(160)
 assert.ok(out.red>4000&&(await pixels()).red>out.red*2,'Apple stays visible during wheel zoom')
 await click('fit')
 await click('section');await click('long');await click('align');await shot('embedded-section')
 assert.ok((await pixels()).flesh>2000,'Aligned section exposes the selected apple')
 await click('off');await click('fit')
 // Clicking where a sibling used to sit must leave this specimen intact.
 await page.mouse.click(506,350)
 assert.equal(await get('seed').inputValue(),presetSeed)
 await click('lighting');await click('wind');await page.waitForTimeout(180);await click('lighting');await click('wind')
 await stop(6)
 const embedded=await checkGLB('embedded')
 for(const path of [intact,embedded].filter(Boolean))await reloadGLB(path)
 console.log('Legacy links, specimen orbit, wheel zoom, section and intact GLB exports passed')
}
// Pause a live frame, release a scrub, and finish playback at the same
// stage as a direct jump. Sampling synchronously catches even a single
// frame rendered with the canopy map instead of the specimen material.
async function continuity(){
  await page.setViewportSize({width:1470,height:833})
  for(const [variety,year,cut] of [['navel',2021,''],['navel',2021,'90,0,-.074'],['gala',2020,'27,12,.04'],['regina',2020,'']]){
    const q=new URLSearchParams({variety,individual:42,year,site:variety==='navel'?'riverside':'yakima'})
    if(cut)q.set('cut',cut)
    await goto(studio+'?'+q)
    await revealTimeline()
    const checks=await root.evaluate(async el=>{
      const canvas=el.querySelector('#pane0 canvas'),time=el.querySelector('#time'),play=el.querySelector('#play')
      const crop=document.createElement('canvas'),d=crop.width=crop.height=320
      const ctx=crop.getContext('2d',{willReadFrequently:true})
      const read=()=>{
        ctx.clearRect(0,0,d,d)
        ctx.drawImage(canvas,(canvas.width-d)/2,(canvas.height-d)/2,d,d,0,0,d,d)
        return ctx.getImageData(0,0,d,d).data
      }
      const seek=value=>{time.value=value;time.dispatchEvent(new Event('input',{bubbles:true}))}
      const wait=()=>new Promise(resolve=>setTimeout(resolve,240))
      const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
      const equal=(a,b)=>a.every((byte,i)=>byte===b[i])
      const ripe=read()
      seek(5160)
      const scrub=read()
      await wait()
      const held=equal(scrub,read())
      play.click()
      await tick();await tick();await tick()
      const moving=read(),played=+time.value>5160
      play.click()
      const paused=equal(moving,read())
      seek(6000)
      const mature=equal(ripe,read())
      seek(time.max)
      const released=read()
      seek(+time.max-40);play.click()
      for(let i=0;i<80&&play.getAttribute('aria-label')==='Pause development';i++)await tick()
      const finished=mature&&time.value===time.max&&equal(released,read())
      return {held,paused,finished,played,changed:!equal(scrub,ripe)}
    })
    console.log(variety,cut||'peel',checks)
    assert.ok(Object.values(checks).every(Boolean),variety+' should keep the same texture while moving and at rest')
  }
}
async function materials(){
  // Crop the real canvas at matching magnifications. The sampling window
  // stays inside the fruit so switching the room theme cannot pass the test.
  const cases=[
    ['gala',42,.38,[90,0,.05],[.01,1,.03,.43],'Lenticels and red stripes','Five seed chambers'],
    ['russet',42,.34,[0,-6,0],[.13,.07,1,.35],'Patches of cork','Pip and chamber wall'],
    ['regina',42,.237,[0,0,0],[.23,.10,1,.235],'Wax and fine pores','Stone and kernel'],
    ['valencia',47,.38,[90,105,0],[.01,1,.03,.39],'Oil glands','Juice sacs and membranes']
  ]
  await page.setViewportSize({width:1460,height:940})
  const columns=[]
  const light=async value=>{
    await click('lighting')
    await root.locator('[data-light="'+value+'"]').click()
  }
  for(const [variety,individual,zoom,cut,pose,skin,flesh] of cases){
    const q=new URLSearchParams({variety,individual,site:variety==='valencia'?'riverside':'yakima',year:2020})
    const images=[]
    for(const slice of [false,true]){
      if(slice)q.set('cut',cut.join(','))
      q.set('pose',(slice?pose:[.29,.19,1,zoom]).join(','))
      await goto(studio+'?'+q)
      assert.equal(await text('stage'),'Ripe')
      const capture=()=>get('pane0').locator('canvas').evaluate((src,slice)=>{
        const c=document.createElement('canvas')
        const w=c.width=520,h=c.height=476
        const ctx=c.getContext('2d')
        ctx.drawImage(src,(src.width-w)/2-(slice?0:115),(src.height-h)/2-(slice?0:93),w,h,0,0,w,h)
        const data=ctx.getImageData(140,118,240,240).data
        let opaque=0,total=0
        for(let i=0;i<data.length;i+=4){
          if(data[i+3]>245)opaque++
          total+=data[i]+data[i+1]+data[i+2]
        }
        return {url:c.toDataURL(),opaque:opaque/57600,mean:total/172800}
      },slice)
      const before=await capture()
      assert.ok(before.opaque>.97&&before.mean>10&&before.mean<245)
      await light('golden-hour')
      const changed=await capture()
      assert.ok(Math.abs(changed.mean-before.mean)>1,variety+' should respond to side lighting')
      await light('studio')
      if(slice){
        await change('depth',-21)
        await change('depth',cut[2]*100)
        await click('hideCut') // Remove the translucent editing guide before sampling.
      }
      const after=await capture()
      assert.ok(Math.abs(before.mean-after.mean)<.1,variety+' should replay the same field '+before.mean+' vs '+after.mean)
      images.push(before.url)
      console.log(variety,slice?'cut':'skin','mean intensity',Math.round(before.mean),'golden hour',Math.round(changed.mean))
    }
    columns.push('<article><h2>'+await text('name')+'</h2><img src="'+images[0]+'"><p>'+skin+'</p><img src="'+images[1]+'"><p>'+flesh+'</p></article>')
  }
  const sheet=await browser.newPage({viewport:{width:1680,height:1022}})
  try{
    await sheet.setContent(`<style>
    body{margin:0;padding:32px 42px;background:#111719;color:#f8f7ec;font:30px Georgia}
    header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #37403c;padding-bottom:21px}
    header span{font:15px system-ui;color:#e4eeac}
    main{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}
    h2{font:26px Georgia;margin:26px 0 15px}
    img{display:block;width:100%;border-radius:4px}
    p{font:16px system-ui;margin:12px 0 26px;color:#cad0cc}
    </style><header>Fruitly &nbsp; / &nbsp; Surface studies<span>Ripe specimens &nbsp; · &nbsp; Studio light</span></header><main>`+columns.join('')+'</main>')
    await sheet.screenshot({path:resolve(out,'materials.jpg'),type:'jpeg',quality:96})
  }finally{await sheet.close()}
}
// Reproduce the three cuts at identical depth and inspect the film
// over the cells at a second optical magnification.
async function citrusPulp(){
  const columns=[]
  await page.setViewportSize({width:1580,height:1000})
  for(const variety of ['valencia','navel','moro']){
    const url=studio+'?variety='+variety+'&individual=42&year=2020&site=riverside&cut=90,0,-.074&pose=.01,1,.01,'
    const images=[]
    for(const close of [false,true]){
      await goto(url+(close?.35:.715))
      assert.equal(await text('stage'),'Ripe')
      const pic=await get('pane0').locator('canvas').evaluate((src,close)=>{
        const c=document.createElement('canvas')
        const w=c.width=close?600:Math.round(src.height*.94)
        const h=c.height=close?340:w
        const ctx=c.getContext('2d')
        ctx.drawImage(src,(src.width-w)/2,close?src.height-h-16:(src.height-h)/2,w,h,0,0,w,h)
        return c.toDataURL()
      },close)
      images.push('<img src="'+pic+'">')
    }
    columns.push('<article><h2>'+await text('name')+'</h2>'+images.join('')+'</article>')
  }
  const sheet=await browser.newPage({viewport:{width:1600,height:944}})
  try{
    await sheet.setContent(`<style>
    body{margin:0;padding:32px 42px;background:#111719;color:#f8f7ec;font:30px Georgia}
    header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #37403c;padding-bottom:20px}
    header span{font:16px system-ui;color:#e4eeac}
    main{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:26px;text-align:center}
    h2{font:25px Georgia;margin:22px 0 0}
    img{display:block;width:100%;border-radius:6px}
    img+img{margin-top:10px}
    </style><header>Fruitly &nbsp; / &nbsp; Citrus pulp<span>Riverside, CA &nbsp; · &nbsp; 2020 &nbsp; · &nbsp; Seed 42 &nbsp; · &nbsp; −7.4% depth</span></header><main>`+columns.join('')+'</main>')
    await sheet.screenshot({path:resolve(out,'pulp.jpg'),type:'jpeg',quality:96})
  }finally{await sheet.close()}
}
async function citrus(){
  // The first view reproduces the recorded Valencia exactly, including its
  // shallow approach to a segment wall. The last previously lost a whole
  // patch of flesh to the coplanar pith surface on the right.
  const cases=[
    ['valencia',47,[-2.3,105,.079],'7.9% depth'],
    ['valencia',47,[-2.3,105,.443],'44.3% depth'],
    ['valencia',47,[90,105,0],'Across the center'],
    ['navel',42,[-.9,7,0],'Lengthwise'],
    ['navel',42,[90,0,-.652],'Through the secondary fruit'],
    ['moro',42,[37,56,-.11],'Oblique cut through a seed']
  ]
  await page.setViewportSize({width:1470,height:865})
  const plates=[]
  for(const [variety,individual,cut,description] of cases){
    const q=new URLSearchParams({variety,individual,site:'riverside',year:2020,cut:cut.join(',')})
    await goto(studio+'?'+q)
    assert.equal(await text('stage'),'Ripe')
    const result=await get('pane0').locator('canvas').evaluate((canvas,depth)=>{
      const c=document.createElement('canvas'),d=canvas.height
      c.width=c.height=d
      const ctx=c.getContext('2d')
      ctx.drawImage(canvas,(canvas.width-d)/2,0,d,d,0,0,d,d)
      // The exposed disk shrinks at the poles. Sample inside the white
      // albedo there as well as at the much broader equator.
      const side=Math.round(240*Math.sqrt(1-(depth/.82)**2))
      const center=ctx.getImageData((d-side)/2,(d-side)/2+32,side,side).data
      let pulp=0
      for(let i=0;i<center.length;i+=4){
        const [r,g,b]=[center[i],center[i+1],center[i+2]]
        if(r>100&&r>b+48&&r>g+25)pulp++
      }
      return {image:c.toDataURL('image/png'),fraction:pulp/(center.length/4)}
    },cut[2])
    assert.ok(result.fraction>.62,variety+' missing pulp at '+cut+' · '+result.fraction)
    console.log(variety,description,'colored interior',result.fraction.toFixed(3))
    plates.push('<figure><img src="'+result.image+'"><figcaption>'+await text('name')+'<small>'+description+'</small></figcaption></figure>')
  }
  const sheet=await browser.newPage({viewport:{width:1440,height:1110}})
  try{
    await sheet.setContent(`<style>
    body{margin:0;padding:28px 42px;background:#111719;color:#f8f7ec;font:28px Georgia}
    header{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #37403c;padding-bottom:18px}
    header span{font:14px system-ui;color:#e4eeac}
    main{display:grid;grid-template-columns:repeat(3,1fr);gap:14px 26px}
    figure{margin:0;min-width:0;text-align:center}
    img{display:block;height:421px;margin:0 auto}
    figcaption{font-size:24px}small{display:block;font:15px system-ui;margin-top:5px;color:#bbc4bf}
    </style><header>Fruitly &nbsp; / &nbsp; Citrus sections<span>Riverside, CA &nbsp; · &nbsp; 2020 season</span></header><main>`+plates.join('')+'</main>')
    await sheet.screenshot({path:resolve(out,'citrus.jpg'),type:'jpeg',quality:95})
  }finally{await sheet.close()}
}
async function gallery(){
 const records=JSON.parse(readFileSync(new URL('../validation/fixtures.json',import.meta.url))).examples
 const labels=['Bud','Bloom','Petal fall','Fruit set','Expansion','Ripening','Ripe','Lengthwise','Across','Tilted']
 const rows=[]
 await page.setViewportSize({width:960,height:740})
 for(const record of records.filter(r=>r.weatherSeed===null)){
   const {variety,studioRipe,treeRipe}=record
   await goto(studio+'?variety='+variety+'&individual='+studioRipe+'&year=2020')
   assert.equal(await text('stage'),'Ripe')
   const row={name:await text('name'),images:[]}
   const capture=async()=>{
     row.images.push(await get('pane0').locator('canvas').evaluate(c=>{
       const out=document.createElement('canvas')
       out.width=out.height=196
       const n=Math.min(c.width,c.height)
       out.getContext('2d').drawImage(c,(c.width-n)/2,(c.height-n)/2,n,n,0,0,196,196)
       return out.toDataURL('image/webp',.92)
     }))
   }
   for(let i=0;i<7;i++){await stop(i);await capture()}
   await click('section');await click('long');await click('align');await capture();await click('across');await click('align');await capture()
   await change('tilt',37);await change('angle',29);await change('depth',9);await click('align');await capture()
   rows.push(row)
   const species=variety==='gala'||variety==='granny'||variety==='pearl'||variety==='russet'?'malus-domestica':
     ['regina','rainier','lapins'].includes(variety)?'prunus-avium':'citrus-sinensis'
   await goto(treely+'?fruitly=1&species='+species+'&variety='+variety+'&member='+treeRipe+'&year=2020&growth=6')
   assert.equal(await text('name'),row.name)
   assert.equal(await text('stage'),'Ripe')
   await click('section');await click('across');await click('hideCut')
   await click('season');await get('year').selectOption('generate');await click('dismiss')
   await stop(1);assert.equal(await text('stage'),'Bloom')
   await click('section');await click('off')
   await click('compare');await click('byStage')
   await get('pane1').locator('canvas').waitFor()
   await page.waitForTimeout(900)
   await get('pane0').locator('canvas').evaluate(c=>{if(c.getContext('webgl2').isContextLost())throw Error('WebGL context lost')})
   console.log(row.name,'passed')
 }
 const grid=await browser.newPage({viewport:{width:1624,height:1590}})
 const html='<style>body{margin:0;padding:24px;background:#f6f5ee;color:#233b2c;font:17px Georgia}main{display:grid;grid-template-columns:146px repeat(10,143px);align-items:center}header{font-size:26px;padding:6px 0 25px}span{text-align:center;padding:0 0 14px;font:13px system-ui}img{width:143px;height:143px}b{font-weight:normal}</style><header>Fruitly &nbsp; / &nbsp; Flower to fruit &nbsp; · &nbsp; 2020</header><main><span></span>'+labels.map(x=>'<span>'+x+'</span>').join('')+rows.map(r=>'<b>'+r.name+'</b>'+r.images.map(image=>'<img src="'+image+'">').join('')).join('')+'</main>'
 await grid.setContent(html)
 await grid.screenshot({path:resolve(out,'collection.jpg'),type:'jpeg',quality:94})
 await grid.close()
}
async function benchmark(){
 const results=[]
 for(const width of [1440,390]){
   const height=width===390?844:900
   await page.setViewportSize({width,height})
   for(const embedded of [false,true]){
     await goto((embedded?treely+'?fruitly=1&species=malus-domestica&seed=42&':studio+'?')+'variety=gala&growth=4&other=2019&align=stage&cut=27,12,0.04')
     await page.waitForTimeout(1700)
     await revealTimeline()
     const stats=await root.evaluate(async el=>{
       const time=el.querySelector('#time'),canvas=el.querySelectorAll('canvas'),step=()=>new Promise(r=>requestAnimationFrame(r))
       const gl=Array.from(canvas,c=>c.getContext('webgl2')),frames=[],cpu=[],intervals=[]
       let previous=0
       const mem=()=>Math.round(performance.memory.usedJSHeapSize/1048576)
       let peak=mem()
       window.gc()
       const initial=peak=mem()
       const move=n=>{time.value=n;time.dispatchEvent(new Event('input',{bubbles:true}))}
       for(let i=0;i<100;i++){
         const start=await step()
         if(i>=8)intervals.push(start-previous)
         previous=start
         const t=performance.now()
         move(Math.round(6000*(i%50)/49))
         const end=performance.now()
         for(const g of gl)g.finish()
         if(i>=8){
           cpu.push(end-t);frames.push(performance.now()-start)
         }
         peak=Math.max(peak,mem())
       }
       await step();await new Promise(r=>setTimeout(r,460))
       const q=a=>+a.sort((x,y)=>x-y)[Math.floor(a.length*.95)].toFixed(1)
       return {frames:frames.length,frameP95:q(intervals),submissionP95:q(cpu),drawP95:q(frames),initialMiB:initial,peakMiB:peak,beforeCollectionMiB:mem()}
     })
     const retained=()=>page.evaluate(()=>{
       window.gc()
       return Math.round(performance.memory.usedJSHeapSize/1048576)
     })
     stats.retainedMiB=await retained()
     for(let i=0;i<3;i++){await click('single');await click('compare')}
     await page.waitForTimeout(550)
     stats.afterSwitchesMiB=await retained()
     const result={width,height,embedded,...stats}
     console.log(JSON.stringify(result));results.push(result)
   }
 }
 writeFileSync(resolve(out,'measurements.json'),JSON.stringify(results,null,2))
}
try{
 if(mode==='all'||mode==='motion')await motion()
 if(mode==='all'||mode==='lifecycle')await lifecycle()
 if(mode==='all'||mode==='outcomes')await outcomes()
 if(mode==='all'||mode==='verify')await verify()
 if(mode==='embedded')await legacyStudy()
 if(mode==='all'||mode==='edges'||mode==='slice')await swipeEdges()
 if(mode==='all'||mode==='slice')await slicing()
 if(mode==='all'||mode==='repeat')await repeatSlices()
 if(mode==='all'||mode==='citrus'){await citrusPulp();await citrus()}
 if(mode==='all'||mode==='continuity')await continuity()
 if(mode==='all'||mode==='materials')await materials()
 if(mode==='all'||mode==='gallery')await gallery()
 if(mode==='all'||mode==='bench')await benchmark()
 assert.deepEqual(errors,[])
 console.log('Fruitly review passed')
}finally{await browser.close()}
