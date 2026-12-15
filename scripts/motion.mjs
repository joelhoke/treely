// Chrome review of the real shadow pass, playback camera and globe. All output stays in .cache.
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {createServer} from 'vite'
const {chromium}=createRequire(import.meta.url)('playwright')
const [name='after',root='.',mode='all']=process.argv.slice(2)
assert(/^[a-z0-9-]+$/i.test(name))
const out='.cache/motion-audit/'+name
mkdirSync(out,{recursive:true})
const server=await createServer({root:resolve(root),logLevel:'error',server:{host:'127.0.0.1',watch:null,hmr:false,cors:false,fs:{allow:[resolve(root),resolve('node_modules'),resolve('public')]}}})
let browser
const errors=[]
try{
  await server.listen()
  browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--force-color-profile=srgb','--disable-background-timer-throttling']})
  const page=await browser.newPage({baseURL:server.resolvedUrls.local[0],viewport:{width:1280,height:800}})
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,600))}})
  await page.goto('/tests/inspect.html')
  await page.evaluate(async()=>{
    const {catalog,generateTree,replayTiming}=await import('/src/engine/index.ts')
    const {createTreeRenderer}=await import('/src/render/index.ts')
    const {makeDisplay}=await import('/src/render/bloom.ts')
    const {playbackProgress}=await import('/src/lifecycle.ts')
    const frame=()=>new Promise(requestAnimationFrame)
    let canvas=document.querySelector('canvas'),gl,ext
    let passes=0,side=0
    function instrument(){
      gl=canvas.getContext('webgl2',{antialias:true,alpha:true,preserveDrawingBuffer:true})
      // Only the light uses a square target at these viewport sizes.
      const viewport=gl.viewport.bind(gl),clear=gl.clear.bind(gl)
      gl.viewport=(x,y,w,h)=>{side=w===h?w:0;viewport(x,y,w,h)}
      gl.clear=mask=>{if(side>=512&&(mask&gl.DEPTH_BUFFER_BIT))passes++;clear(mask)}
      ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
    }
    let r,m,adult,opts,clock,wide,detail,s
    const sample=document.createElement('canvas')
    sample.width=120;sample.height=84
    const ctx=sample.getContext('2d',{willReadFrequently:true})
    let previous
    const init=async(w,h)=>{
      r?.dispose()
      const next=document.createElement('canvas')
      canvas.replaceWith(next);canvas=next;instrument()
      canvas.style.cssText='width:'+w+'px;height:'+h+'px'
      r=createTreeRenderer(canvas,{interactive:true,compact:w<500,dispersalPacing:'cinematic'})
      await r.ready
    }
    async function setup(form,seed=42,setting='terrarium',maturity=.82,season=.155){
      m=generateTree({species:catalog.find(x=>x.form===form).id,seed})
      s=m.sample({maturity,season})
      adult=m.sample({maturity:1,season:.656})
      clock=replayTiming(adult,'cinematic')
      opts={setting,lighting:setting==='terrarium'?'studio':'daylight',wind:1,autoFrame:true}
      r.draw(s,opts);await r.whenReady();r.draw(s,opts)
      const pose=()=>({target:r.orbit.target.clone(),eye:r.camera.position.clone()})
      wide=pose()
      r.draw(s,{...opts,reproductiveFocus:true})
      detail=pose()
      if(form==='blackwood'){
        // At .82 the mature Inspect site may still be dormant. Pick a
        // living front cluster in the same batch as the paused tree.
        const display=makeDisplay(m,clock.site.index,null)
        display.update(s,true,0,0,-1)
        const flowers=display.batches[0],matrix=r.camera.matrix.clone()
        detail.target.z=-Infinity
        for(let i=0;i<flowers.count;i++){
          flowers.getMatrixAt(i,matrix)
          if(matrix.elements[14]>detail.target.z)detail.target.setFromMatrixPosition(matrix)
        }
        if(!Number.isFinite(detail.target.z))throw Error('Expected a flowering canopy')
        detail.eye.set(.12,.11,1.58).add(detail.target)
        display.dispose()
      }
      previous=undefined
      return clock.contactSeconds
    }
    const percentile=(a,t)=>a.length?+a.sort((a,b)=>a-b)[Math.ceil(t*a.length)-1].toFixed(2):null
    async function profile(wind,n){
      const intervals=[],queries=[],gpu=[],updates=[]
      const draw=i=>r.draw(s,{...opts,time:i/60,wind})
      for(let i=-5;i<0;i++){draw(i);await frame()}
      if(ext)gl.getParameter(ext.GPU_DISJOINT_EXT)
      let last=await frame()
      for(let i=0;i<n;i++){
        const query=ext&&gl.createQuery()
        if(query){gl.beginQuery(ext.TIME_ELAPSED_EXT,query);queries.push(query)}
        passes=0;draw(i)
        if(query)gl.endQuery(ext.TIME_ELAPSED_EXT)
        updates.push(passes)
        const now=await frame()
        intervals.push(now-last);last=now
      }
      if(queries.length){
        for(let i=0;i<40&&!gl.getQueryParameter(queries.at(-1),gl.QUERY_RESULT_AVAILABLE);i++)await frame()
        const valid=!gl.getParameter(ext.GPU_DISJOINT_EXT)
        for(const q of queries){
          if(valid&&gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
          gl.deleteQuery(q)
        }
      }
      if(gl.getError()||gl.isContextLost())throw Error('WebGL failure')
      return {form:m.species.form,width:canvas.width,setting:opts.setting,wind,n,updates:updates.filter(x=>x>0).length,
        frameP95:percentile(intervals,.95),gpuP50:percentile(gpu,.5),gpuP95:percentile(gpu,.95),queries:gpu.length}
    }
    function capture(kind,t){
      passes=0
      if(kind==='zoom'){
        const progress=Math.min(1,t/4.6)
        r.draw(s,{...opts,time:t,focusTravel:{...wide,to:detail,progress}})
      }else if(kind==='impact'||kind==='decay'){
        const dispersal=playbackProgress(clock,clock.contactSeconds+t)
        r.draw(adult,{...opts,dispersal})
      }else r.draw(m.sample({maturity:t}),{...opts,wind:0})
      ctx.drawImage(canvas,0,0,120,84)
      const pixels=ctx.getImageData(0,0,120,84).data
      let luma=0,diff=0
      for(let i=0;i<pixels.length;i+=4){
        luma+=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2]
        if(previous)diff+=Math.abs(pixels[i+1]-previous[i+1])
      }
      previous=pixels
      return {t,passes,luma:luma/10080,diff:diff/10080,data:canvas.toDataURL('image/jpeg',.94)}
    }
    window.audit={init,setup,capture,profile,dispose:()=>r?.dispose()}
  })
  if(['all','profile'].includes(mode)){
    const stats=[]
    for(const dims of [[1280,720],[390,844]]){
      await page.evaluate(d=>window.audit.init(...d),dims)
      for(const setting of ['terrarium','habitat'])for(const [form,maturity,season] of [
        ['blackwood',.82,.155],['oak',1,.39],['pine',.93,.39],['apple',1,.656],['willow',.11,.39]]){
        await page.evaluate(a=>window.audit.setup(...a),[form,42,setting,maturity,season])
        for(const wind of [1,0]){
          const result=await page.evaluate(a=>window.audit.profile(...a),[wind,form==='blackwood'?60:18])
          stats.push(result)
          console.log(JSON.stringify(result))
        }
      }
    }
    writeFileSync(out+'/profile.json',JSON.stringify(stats,null,2))
    if(name!=='before')for(const p of stats)assert.equal(p.updates,p.wind&&p.form!=='willow'?p.n:0,JSON.stringify(p))
  }
  if(['all','clips','trees','zoom','apple'].includes(mode)){
    await page.evaluate(()=>window.audit.init(720,504))
    for(const [form,kind,n,start,step] of [['blackwood','zoom',195,0,1/30],['apple','impact',75,-.55,1/60],
      ['apple','decay',141,.2,1/25],['pine','growth',165,0,1/600],['horoeka','growth',150,.104,1/500]]){
      if(mode==='zoom'&&kind!=='zoom')continue
      if(mode==='apple'&&form!=='apple')continue
      await page.evaluate(form=>window.audit.setup(form),form)
      const rows=[]
      for(let i=0;i<n;i++){
        const {data,...row}=await page.evaluate(a=>window.audit.capture(...a),[kind,start+i*step])
        writeFileSync(out+'/'+form+'-'+kind+'-'+i+'.jpg',Buffer.from(data.split(',')[1],'base64'))
        rows.push(row)
      }
      writeFileSync(out+'/'+form+'-'+kind+'.json',JSON.stringify(rows))
      console.log(form,kind,n,'frames',rows.filter(x=>x.passes).length,'updated')
      if(kind==='zoom'){
        const steps=rows.slice(1).map((x,i)=>Math.abs(x.luma-rows[i].luma)).slice(138)
        console.log('Largest mean luma step at fixed magnification',Math.max(...steps))
        if(name!=='before'){
          assert(rows.slice(1).every(x=>x.passes===1),'Missed wind shadow or duplicate light pass')
          assert(Math.max(...steps)<.3,'Luminance discontinuity')
        }
      }
    }
  }
  if(['detail','all'].includes(mode)){
    await page.evaluate(()=>window.audit.init(360,300))
    for(const form of ['apple','orange','pear','cherry','peach','avocado','mango','cacao','oak','pine','maple','horoeka','willow','palm','kentia','mangrove']){
      for(const seed of [42,179]){
        await page.evaluate(a=>window.audit.setup(...a),[form,seed,seed===42?'terrarium':'habitat'])
        for(const [i,t] of [-.07,0,.062,.23,.71,.036,.056,.08,.112,.135,.15,.183,.224,.27,.36,.5].entries()){
          const {data}=await page.evaluate(a=>window.audit.capture(...a),[i<5?'impact':'growth',t])
          writeFileSync(out+'/'+form+'-'+seed+'-'+i+'.jpg',Buffer.from(data.split(',')[1],'base64'))
        }
      }
      console.log('detail',form)
    }
  }
  await page.evaluate(()=>window.audit.dispose())
  if(['all','clips','globe'].includes(mode)){
    await page.goto('/?species=acer-saccharum&seed=42')
    await page.click('#atlas');await page.click('#globeView')
    await page.waitForSelector('.earth [data-relief="ready"]')
    await page.click('[data-action="reset"]')
    await page.waitForTimeout(300)
    const earth=page.locator('.earth canvas')
    const {x,y,width,height}=await earth.boundingBox()
    const cx=x+width/2,cy=y+height/2
    await page.clock.install({time:new Date(2026,0,1)})
    await page.clock.pauseAt(new Date(2026,0,1,0,0,1))
    await page.mouse.move(cx,cy);await page.mouse.down()
    const markers=[]
    for(let i=0;i<244;i++){
      const t=i/24
      if(i===122||i===191)await page.mouse.up()
      if(i===156||i===204){await page.mouse.move(cx,cy);await page.mouse.down()}
      if(i<122)await page.mouse.move(cx-42*t-(i>103?(i-103)*4:0),cy+17*Math.sin(t))
      if(i>=156&&i<191)await page.mouse.move(cx+(i-156)*6,cy-1.6*(i-156))
      if(i>=204)await page.mouse.move(cx-4*(i-204),cy+(i-204))
      if(i>=90&&i<=115||i>=188&&i<=215)await earth.dispatchEvent('wheel',{deltaY:i<=115?-22:22})
      await page.clock.runFor(i%3===0?41:42)
      markers.push(await page.locator('.pin').evaluateAll(els=>els.map(el=>[el.dataset.members,+el.style.opacity,el.style.transform])))
      const side=Math.min(720,Math.floor(width),Math.floor(height*10/7))
      await page.screenshot({path:out+'/globe-'+i+'.jpg',quality:91,clip:{x:Math.floor(cx-side/2),y:Math.floor(cy-side*.35),width:side,height:Math.floor(side*.7)}})
    }
    writeFileSync(out+'/globe.json',JSON.stringify(markers))
    console.log('Globe',markers.length)
    if(name!=='before')for(const [start,end] of [[98,110],[188,214]]){
      const byLeader=frame=>new Map(frame.map(([ids,alpha])=>[ids.split('-')[0],alpha]))
      let entered=0,retired=0
      for(let i=start;i<=end;i++){
        const prior=byLeader(markers[i-1]),now=byLeader(markers[i])
        for(const [key,alpha] of now)if(!prior.has(key)){
          assert(alpha<.5,'New pin at full opacity on frame '+i)
          entered++
        }
        for(const [key,alpha] of prior)if(!now.has(key)){
          assert(alpha<.9,'Unfaded pin removed on frame '+i)
          retired++
        }
      }
      assert(entered&&retired,'Expected a regrouping in each window')
      console.log('Frames',start,end,'entered',entered,'retired',retired)
    }
  }
  if(['live','all'].includes(mode)){
    for(const [width,height,setting,motion] of [[1280,720,'terrarium','no-preference'],[390,844,'habitat','no-preference'],
      [1280,720,'habitat','reduce'],[390,844,'terrarium','reduce']]){
      const view=await browser.newPage({baseURL:server.resolvedUrls.local[0],viewport:{width,height},reducedMotion:motion})
      view.on('pageerror',e=>errors.push(e.message))
      await view.goto('/?species=malus-domestica&seed=42&flight=.68&setting='+setting)
      const range=view.locator('#growth')
      await range.waitFor({state:'visible'})
      const label=await range.getAttribute('aria-label')
      if(motion==='reduce')assert.equal(label,'Growth stage')
      else{
        assert.equal(label,'Dispersal stage')
        const start=await range.inputValue()
        await view.click('#play')
        await view.waitForFunction(()=>document.querySelector('#stage').textContent!=='Falling'&&
          Number(document.querySelector('#growth').value)>500)
        await view.click('#play')
        const held=await range.inputValue()
        await view.waitForTimeout(140)
        assert.equal(await range.inputValue(),held,'Pause holds pose')
        assert(+held>+start)
        await range.evaluate((el,value)=>{el.value=value;el.dispatchEvent(new Event('input'))},start)
        await view.click('#play')
        await view.waitForFunction(()=>document.querySelector('#growth').getAttribute('aria-label')==='Growth stage')
        await view.waitForFunction(()=>Number(document.querySelector('#growth').value)>146)
        await view.click('#play')
        assert(Number(await range.inputValue())>135)
      }
      console.log('Playback',width,setting,motion,'passed')
      await view.close()
    }
  }
  assert.deepEqual(errors,[])
}finally{await browser?.close();await server.close()}
