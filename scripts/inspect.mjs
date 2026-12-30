// Run with Playwright and Chrome available. Each run writes to .cache only.
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium,webkit}=createRequire(import.meta.url)('playwright')
const [label='current',mode='all',root='.']=process.argv.slice(2)
assert(/^[a-z0-9-]+$/i.test(label))
// Keep the original full-size Inspect baseline comparable across atlas defaults.
const setting=process.env.TREELY_SETTING??'habitat'
assert(['terrarium','habitat'].includes(setting))
const output='.cache/inspect-review/'+label
mkdirSync(output,{recursive:true})
const vite=await createServer({root:resolve(root),logLevel:'error',server:{host:'127.0.0.1',port:5198,fs:{allow:[resolve(root),resolve("node_modules")]},watch:null,hmr:false,cors:false}})
await vite.listen()
const browser=await (process.env.WEBKIT?webkit.launch():chromium.launch({channel:'chrome',args:['--enable-gpu','--disable-background-timer-throttling','--force-color-profile=srgb']})).catch(async e=>{await vite.close();throw e})
const errors=[]
async function open(width,height){
  const page=await browser.newPage({baseURL:vite.resolvedUrls.local[0],viewport:{width,height},reducedMotion:'reduce'})
  // Vite's development module requests can exhaust Chrome's default 250
  // resource entries before the first lazy-loaded texture is requested.
  await page.addInitScript(()=>performance.setResourceTimingBufferSize(4096))
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,500))}})
  return page
}
try{
  if(mode==='all'||mode==='views'){
    for(const [form,id] of [['pear','pyrus-communis'],['cherry','prunus-avium']])for(const light of ['daylight','golden-hour']){
      const page=await open(1440,900)
      await page.goto('/?species='+id+'&light='+light+'&view=shoot&seed=42&setting='+setting)
      await page.waitForSelector('#leafPreview')
      await page.waitForTimeout(1600)
      const assets=await page.evaluate(()=>performance.getEntriesByType('resource').filter(x=>x.name.includes('/bakes/')&&x.initiatorType==='img').map(x=>[new URL(x.name).pathname,x.encodedBodySize]))
      console.log(form,light,assets)
      for(const view of ['shoot','bloom','fruit','bark']){
        if(view!=='shoot'){
          await page.click('[data-focus='+view+']')
          await page.waitForFunction(v=>document.querySelector('[data-focus="'+v+'"]').getAttribute('aria-pressed')==='true',view)
          await page.waitForTimeout(450)
        }
        const dims=await page.evaluate(()=>{
          const main=document.querySelector('#tree'),shoot=document.querySelector('#leafPreview')
          for(const c of [main,shoot]){
            const gl=c.getContext('webgl2')
            if(!c.width||gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Invalid canvas')
          }
          return [main.width,main.height]
        })
        assert(dims[0]>=1440&&dims[1]>=900)
        await page.screenshot({path:output+'/'+form+'-'+light+'-'+view+'.png'})
      }
      await page.close()
    }
  }
  if(mode==='all'||mode==='bench'){
    for(const compact of [false,true]){
      const page=await open(...(compact?[390,844]:[1440,900]))
      await page.goto('/tests/inspect.html?'+(compact?'compact':'desktop')+'&setting='+setting)
      await page.click('button')
      await page.waitForFunction(()=>/Passed|Failed/.test(document.querySelector('button').textContent),null,{timeout:480000})
      const text=await page.locator('pre').innerText()
      console.log(text)
      assert.equal(await page.locator('button').innerText(),'Passed')
      writeFileSync(output+'/'+(compact?'compact':'desktop')+'.txt',text)
      await page.close()
    }
  }
  if(mode==='checks'||mode==='assets'){
    const page=await open(640,480)
    await page.goto('/tests/inspect.html')
    const assets=await page.evaluate(async()=>{
      const {generateTree}=await import('/src/engine/index.ts')
      const {createTreeRenderer}=await import('/src/render/index.ts')
      const renderer=createTreeRenderer(document.querySelector('canvas'),{preloadSpecies:'pyrus-communis',compact:true})
      await renderer.ready
      const sheets=()=>performance.getEntriesByType('resource').filter(e=>/bakes\/(pine|sequoia|spruce|larch)\.webp/.test(e.name))
      renderer.draw(generateTree({species:'pyrus-communis'}).sample({maturity:1}))
      await renderer.whenReady()
      if(sheets().length)throw Error('Unexpected conifer request')
      let release
      const gate=new Promise(resolve=>{release=resolve})
      const decode=HTMLImageElement.prototype.decode
      let blocked=false
      HTMLImageElement.prototype.decode=async function(){
        await decode.call(this)
        if(this.src.endsWith('/pine.webp')){blocked=true;await gate}
      }
      try{
        renderer.draw(generateTree({species:'pinus-pinea'}).sample({maturity:.27}))
        let ready=false
        const waiting=renderer.whenReady().then(()=>{ready=true})
        for(let i=0;i<120&&!blocked;i++)await new Promise(requestAnimationFrame)
        if(!blocked||ready)throw Error('Did not wait for the new sheet')
        release()
        await waiting
        return sheets().map(e=>e.name.split('/').at(-1))
      }finally{
        release()
        HTMLImageElement.prototype.decode=decode
        renderer.dispose()
      }
    })
    assert.deepEqual(assets,['pine.webp'])
    console.log('Species-specific loading and readiness passed')
    await page.close()
  }
  if(mode==='checks'||mode==='shoots'){
    const page=await open(840,640)
    await page.goto('/tests/inspect.html')
    const checked=await page.evaluate(async()=>{
      const {catalog}=await import('/src/engine/index.ts')
      const {shootStudy}=await import('/src/render/shoot.ts')
      for(const species of catalog){
        const canvas=document.createElement('canvas')
        canvas.style.cssText='width:360px;height:224px'
        document.body.append(canvas)
        const dispose=shootStudy(canvas,species,false)
        if(species.form==='pine'||species.form==='ginkgo')await new Promise(resolve=>setTimeout(resolve,500))
        dispose.animate(0,1)
        dispose.animate(1/60,1)
        const gl=canvas.getContext('webgl2')
        if(canvas.width!==720||canvas.height!==448||gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Shoot failed for '+species.id)
        dispose();canvas.remove()
      }
      return catalog.length
    })
    console.log(checked,'shoots rendered')
    assert.equal(checked,await page.evaluate(async()=>(await import('/src/engine/index.ts')).registry.length))
    await page.close()
  }
  if(mode==='checks'||mode==='terrarium'){
    const page=await open(1440,900)
    const plates=()=>page.evaluate(()=>performance.getEntriesByType('resource')
      .filter(r=>r.initiatorType==='img'&&r.name.includes('/bakes/habitat/')).map(r=>r.name.split('/').pop()).sort())
    await page.goto('/?species=pyrus-communis&seed=907&t=0.8')
    await page.waitForSelector('#app[data-setting=terrarium] #tree')
    await page.waitForFunction(()=>document.querySelector('#tree').width>=innerWidth)
    const specimen=()=>page.locator('h1,#seedValue,#growth,#stats').evaluateAll(elements=>elements.map(e=>e.value??e.textContent))
    const original=await specimen()
    assert.deepEqual(await plates(),[])
    assert.equal(await page.getAttribute('#darkMode','aria-pressed'),'true')
    await page.click('#lightMode')
    assert.equal(new URL(page.url()).searchParams.get('theme'),'light')
    await page.reload()
    await page.waitForSelector('#app[data-theme=light] #lightMode[aria-pressed=true]')
    assert.deepEqual(await specimen(),original)
    assert.equal(await page.getAttribute('#lighting','title'),'Studio')
    await page.click('#habitat')
    assert.equal(await page.isVisible('#appearance'),false)
    assert.equal(await page.getAttribute('#app','data-theme'),'dark')
    await page.waitForFunction(()=>performance.getEntriesByType('resource').filter(e=>e.initiatorType==='img'&&e.name.includes('/bakes/habitat/')).length>=2)
    assert.deepEqual(await plates(),['pyrus-communis-winter.webp','pyrus-communis.webp'])
    assert.equal(await page.getAttribute('#lighting','title'),'Golden hour')
    assert.deepEqual(await specimen(),original)
    await page.click('#terrarium')
    assert.equal(await page.getAttribute('#app','data-theme'),'light')
    assert.deepEqual(await specimen(),original)
    await page.click('#inspect')
    await page.click('[data-focus=fruit]')
    await page.click('#darkMode')
    assert.equal(await page.getAttribute('#app','data-theme'),'dark')
    await page.click('#habitat')
    assert.equal(await page.getAttribute('[data-focus=fruit]','aria-pressed'),'true')
    assert.equal(new URL(page.url()).searchParams.get('setting'),'habitat')
    await page.click('#terrarium')
    await page.click('#close')
    await page.click('#reset')
    await page.setViewportSize({width:390,height:844})
    await page.click('#lightMode')
    await page.click('#habitat')
    await page.click('#terrarium')
    assert.equal(await page.getAttribute('#terrarium','aria-pressed'),'true')
    assert.equal(await page.getAttribute('#lightMode','aria-pressed'),'true')
    // Close-ups fill the light studio with dark soil. Only the text should
    // change contrast, and it should switch back when the camera pulls out.
    await page.setViewportSize({width:1470,height:833})
    await page.goto('/?species=pinus-pinea&theme=light&t=.064')
    await page.waitForSelector('h1.on-dark')
    assert.equal(await page.isVisible('#shade'),false)
    assert.equal(await page.locator('footer').evaluate(el=>getComputedStyle(el,'::before').backgroundImage),'none')
    const ink=()=>page.locator('h1').evaluate(el=>getComputedStyle(el).color)
    const overSoil=await ink()
    await page.locator('#growth').evaluate(el=>{el.value='1000';el.dispatchEvent(new Event('input'))})
    await page.waitForSelector('h1:not(.on-dark)')
    assert.notEqual(await ink(),overSoil)
    await page.goto('/tests/inspect.html')
    const result=await page.evaluate(async()=>{
      const {generateTree}=await import('/src/engine/index.ts')
      const {createTreeRenderer}=await import('/src/render/index.ts')
      const canvas=document.querySelector('canvas')
      canvas.style.cssText='width:390px;height:844px'
      const r=createTreeRenderer(canvas,{compact:true,interactive:true,preloadSpecies:'pinus-pinea'})
      const gl=canvas.getContext('webgl2')
      const draw=(s,opts={})=>{
        r.draw(s,{setting:'terrarium',...opts})
        if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR||!r.camera.position.toArray().every(Number.isFinite))throw Error('Invalid frame')
      }
      const corner=()=>{
        const pixel=new Uint8Array(4)
        gl.readPixels(1,gl.drawingBufferHeight-2,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        return pixel
      }
      try{
        const cards=Array.from({length:4},()=>document.createElement('canvas'))
        for(const id of ['rhizophora-mangle','pyrus-communis','pinus-pinea']){
          const m=generateTree({species:id,seed:42}),s=m.sample({maturity:1})
          for(const progress of [0,.5,1])draw(s,{speciesTurn:{direction:1,progress}})
          await r.whenReady()
          for(const dispersal of [0,.35,.46,.78,.86,.97,1])draw(s,{dispersal})
          for(const maturity of [0,.17,.5,1])draw(m.sample({maturity}))
          r.compareSeasons([.155,.39,.656,.947],cards)
          if(corner()[0]>60)throw Error('Default studio should be dark')
          const eye=r.camera.position.clone(),target=r.orbit.target.clone()
          draw(s,{terrariumMode:'light'})
          if(corner()[0]<190)throw Error('Light studio missing')
          if(eye.distanceTo(r.camera.position)>1e-6||target.distanceTo(r.orbit.target)>1e-6)
            throw Error('Studio appearance moved the camera')
          for(const terrariumMode of ['dark','light']){
            draw(s,{terrariumMode,transparent:true})
            if(corner()[3])throw Error('Case in transparent export')
          }
          draw(m.sample({maturity:.27}))
        }
        const img=await createImageBitmap(await r.png())
        const file=await r.glb({instanced:true})
        const signature=await file.slice(0,4).text()
        const result=[img.width,img.height,signature]
        img.close()
        // A tall interactive viewport can clamp a fitted camera when
        // controls resume at growth zero, outside the flight simulation.
        for(const setting of ['terrarium','habitat']){
          for(const species of ['dipterocarpus-alatus','barringtonia-asiatica','avicennia-germinans','banksia-serrata']){
            const m=generateTree({species,seed:179}),adult=m.sample({maturity:1})
            draw(adult,{setting})
            await r.whenReady()
            draw(adult,{setting,dispersal:1})
            const eye=r.camera.position.clone(),rotation=r.camera.quaternion.clone()
            draw(m.sample({maturity:0}),{setting})
            const error=eye.distanceTo(r.camera.position)/r.camera.position.distanceTo(r.orbit.target)
            if(!(error<1e-5&&rotation.angleTo(r.camera.quaternion)<1e-5))
              throw Error('Camera changed at landing for '+species+' in '+setting)
          }
        }
        return result
      }finally{r.dispose()}
    })
    assert.deepEqual(result,[Math.round(3840*390/844),3840,'glTF'])
    console.log('Compact landings, Terrarium settings, assets, replay, seasons, transparency, PNG and GLB passed')
    await page.close()
  }
  if(mode==='expansion'){
    const page=await open(1100,740)
    await page.goto('/tests/inspect.html')
    const first=Number(process.env.TREELY_START??80)
    const total=Number(process.env.TREELY_END??await page.evaluate(async()=>(await import('/src/engine/index.ts')).catalog.length))
    for(let start=first;start<total;start+=8){
      // Recreate the canvas after the previous WebGL renderer released it.
      if(start>first)await page.reload()
      const url=await page.evaluate(async start=>{
        const {catalog,generateTree,hasFlight}=await import('/src/engine/index.ts')
        const {createTreeRenderer}=await import('/src/render/index.ts')
        const {shootStudy}=await import('/src/render/shoot.ts')
        const canvas=document.querySelector('canvas'),w=204,h=165
        const rows=catalog.slice(start,start+8)
        canvas.style.cssText='width:'+w+'px;height:'+h+'px'
        const sheet=document.createElement('canvas')
        const titles=['Opening','Journey','Establishment','Emergence','25%','65%','Mature','Shoot','Bloom / cone','Fruit / cone','Bark']
        sheet.width=w*titles.length;sheet.height=(h+30)*rows.length+40
        const ctx=sheet.getContext('2d')
        ctx.fillStyle='#172e28';ctx.fillRect(0,0,sheet.width,sheet.height)
        ctx.fillStyle='#f3cf93';ctx.font='bold 17px system-ui'
        titles.forEach((title,i)=>ctx.fillText(title,w*i+10,26))
        const r=createTreeRenderer(canvas,{interactive:true})
        try{
          await r.ready
          for(const [j,p] of rows.entries()){
            const model=generateTree({species:p.id,seed:42}),y=j*(h+30)+70
            ctx.fillStyle='#fff8eb';ctx.font='16px system-ui'
            ctx.fillText((start+j+1)+'    '+p.name+'    /    '+p.scientific,10,y-9)
            ctx.fillStyle='#b5d9bd'
            ctx.fillText(p.origin.description,3*w,y-9,8*w-14)
            const startInPlace=!hasFlight(p.origin)
            for(const [i,maturity] of [0,.034,.065,.119,.25,.65,1,1,1,1,1].entries()){
              const x=i*w,flow=i<2&&!startInPlace
              if(i===7){
                const shoot=document.createElement('canvas')
                shoot.style.cssText=canvas.style.cssText;document.body.append(shoot)
                const study=shootStudy(shoot,p,false,model.seed)
                study.animate(0,1);study.animate(1/60,1)
                ctx.fillStyle='#f0eee2';ctx.fillRect(x,y,w-2,h)
                ctx.drawImage(shoot,x,y,w-2,h)
                study();shoot.remove()
                continue
              }
              if(i===9&&p.display.kind==='none'){
                ctx.fillStyle='#e9dec8';ctx.fillText('No known fruit',x+32,y+83)
                continue
              }
              const sample=model.sample({maturity:flow?1:i===2&&!startInPlace?0:maturity,season:i===8?.155:i===9?.656:undefined})
              const draw=()=>r.draw(sample,{setting:'habitat',lighting:'daylight',litter:false,wind:0,time:0,quality:1.6,
                reproductiveFocus:i===8||i===9,barkFocus:i===10,dispersal:flow?(i?(p.form==='cannonball'||p.form==='breadfruit'?.901:.68):.448):undefined})
              draw();await r.whenReady();draw()
              const gl=canvas.getContext('webgl2')
              if(gl.isContextLost()||gl.getError()||!r.camera.position.toArray().every(Number.isFinite))throw Error(p.id+' '+i)
              ctx.drawImage(canvas,x,y,w-2,h)
            }
          }
        }finally{r.dispose()}
        return sheet.toDataURL('image/jpeg',.94)
      },start)
      const end=Math.min(start+8,total)
      writeFileSync(output+'/studies-'+end+'.jpg',Buffer.from(url.split(',')[1],'base64'))
      console.log('Comparison ready',end)
    }
    await page.close()
  }
  if(mode==='botany'){
    // Keep the organs side by side with their attachment and the released unit.
    // Capture in the same frame as draw() because WebGL clears the back buffer.
    const page=await open(960,720)
    await page.goto('/tests/inspect.html')
    const first=Number(process.env.TREELY_START??40)
    const total=Number(process.env.TREELY_END??await page.evaluate(async()=>(await import('/src/engine/index.ts')).catalog.length))
    for(let start=first;start<total;start+=8){
      const url=await page.evaluate(async start=>{
        const {catalog,generateTree}=await import('/src/engine/index.ts')
        const {createTreeRenderer}=await import('/src/render/index.ts')
        const {shootStudy}=await import('/src/render/shoot.ts')
        const canvas=document.querySelector('canvas')
        const w=226,h=164
        canvas.style.cssText='width:'+w+'px;height:'+h+'px'
        const sheet=document.createElement('canvas')
        sheet.width=w*5;sheet.height=(h+22)*8
        const ctx=sheet.getContext('2d')
        ctx.fillStyle='#283735';ctx.fillRect(0,0,sheet.width,sheet.height)
        ctx.font='14px system-ui'
        const r=createTreeRenderer(canvas,{interactive:true})
        try{
          await r.ready
          for(const [j,p] of catalog.slice(start,start+8).entries()){
            const model=generateTree({species:p.id,seed:42})
            const y=j*(h+22)+22
            ctx.fillStyle='#f3ede2'
            ctx.fillText(p.name+'   /   '+p.scientific,6,y-6)
            const shoot=document.createElement('canvas')
            shoot.style.cssText=canvas.style.cssText
            document.body.append(shoot)
            const study=shootStudy(shoot,p,false,model.seed)
            study.animate(0,1);study.animate(1/60,1)
            ctx.fillRect(0,y,w,h)
            ctx.drawImage(shoot,0,y,w,h)
            study();shoot.remove()
            for(const [i,opts] of [{reproductiveFocus:true},{reproductiveFocus:true},{barkFocus:true},{dispersal:.66}].entries()){
              const sample=model.sample({maturity:1,season:i?.656:.155})
              const draw=()=>r.draw(sample,{setting:'habitat',lighting:'daylight',litter:false,wind:0,time:0,quality:1.6,...opts})
              draw();await r.whenReady();draw()
              if(opts.reproductiveFocus){
                const distance=r.camera.position.distanceTo(r.orbit.target)
                if(distance<=r.camera.near||distance>r.camera.far)throw Error('Clipped organ on '+p.id)
                if(i===1&&distance>12*Math.max(p.display.fruitWidth,p.display.fruitLength,p.display.diameter*.36))
                  throw Error('Distant fruit on '+p.id)
              }
              ctx.drawImage(canvas,(i+1)*w,y,w,h)
            }
          }
        }finally{r.dispose()}
        return sheet.toDataURL('image/jpeg',.94)
      },start)
      writeFileSync(output+'/studies-'+(start+8)+'.jpg',Buffer.from(url.split(',')[1],'base64'))
      console.log('Reviewed views ready at',start+8)
    }
    await page.close()
  }
  if(mode==='performance'){
    const page=await open(1280,800)
    await page.goto('/tests/visual.html')
    await page.click('#performance')
    await page.waitForFunction(()=>/Passed|Failed/.test(document.querySelector('#state').innerText),null,{timeout:600000})
    const log=await page.locator('pre').innerText()
    console.log(log)
    writeFileSync(output+'/performance.txt',log)
    assert.match(await page.locator('#state').innerText(),/^Passed/)
    await page.close()
  }
  if(mode==='checks'||mode==='gallery'){
    const page=await open(1280,800)
    await page.goto('/tests/visual.html')
    await page.click('#compare')
    await page.waitForFunction(()=>/Passed|Failed/.test(document.querySelector('#state').innerText)&&!document.querySelector('#compare').disabled,null,{timeout:1200000})
    const status=await page.locator('#state').innerText()
    const frames=await page.locator('#grid img').count()
    const log=await page.locator('pre').innerText()
    console.log('compare',status,frames,log.slice(0,500))
    writeFileSync(output+'/compare.json',JSON.stringify({status,frames,log},null,2))
    assert(status.startsWith('Passed'))
    assert.equal(frames,await page.evaluate(async()=>{
      const {catalog,phenology}=await import('/src/engine/index.ts')
      return catalog.reduce((n,p,i)=>n+3+Number(i>=40||['pine','oak','ginkgo','sequoia','palm','maple','mangrove'].includes(p.form))+
        Number(!!p.display&&p.display.bloom!=='cone')+2*Number(phenology(p.form)!=='evergreen'),0)
    }))
    await page.close()
  }
  if(mode==='checks'||mode==='exports'){
    // Keep the original growth-stage fixtures together, then check every
    // later species. Close each page to release decoded maps and GLB buffers.
    const index=await open(1280,800)
    await index.goto('/tests/visual.html')
    const ids=await index.evaluate(async()=>(await import('/src/engine/index.ts')).catalog.map(p=>p.id))
    await index.close()
    const groups=[ids.slice(0,80)]
    for(let i=80;i<ids.length;i+=24)groups.push(ids.slice(i,i+24))
    let log='',status='',exports=0,species=0
    for(const [i,group] of groups.entries()){
      const page=await open(1280,800)
      try{
        const params=new URLSearchParams(group.map(id=>['only',id]))
        await page.goto('/tests/visual.html?'+params)
        await page.click('#exports')
        await page.waitForFunction(()=>/Passed|Failed/.test(document.querySelector('#state').innerText)&&!document.querySelector('#exports').disabled,null,{timeout:1200000})
        status=await page.locator('#state').innerText()
        const part=await page.locator('pre').innerText()
        const counts=part.match(/(\d+) exports across (\d+) species\s*$/)
        log+=part+'\n'
        writeFileSync(output+'/exports.json',JSON.stringify({status,frames:0,log},null,2))
        console.log('exports',i+1,'of',groups.length,status,counts?.[0].trim())
        assert(status.startsWith('Passed')&&counts,status)
        if(i)assert.equal(Number(counts[2]),group.length)
        exports+=Number(counts[1]);species+=Number(counts[2])
      }finally{await page.close()}
    }
    console.log(exports,'exports across',species,'species')
    writeFileSync(output+'/exports.json',JSON.stringify({status,frames:0,exports,species,log},null,2))
  }
  assert.deepEqual(errors,[])
}finally{await browser.close();await vite.close()}
