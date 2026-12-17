// Matched, reproducible bark studies. Supply a checkout as the third argument
// for before images. Chrome and Playwright setup is in reviews/README.md.
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {createRequire} from 'node:module'
import {createServer} from 'vite'
import assert from 'node:assert/strict'
const [label='after',mode='detail',root='.']=process.argv.slice(2)
assert(/^[a-z0-9-]+$/.test(label))
const out='.cache/bark-review/'+label
mkdirSync(out,{recursive:true})
const {chromium}=createRequire(import.meta.url)('playwright')
const server=await createServer({root:resolve(root),logLevel:'error',plugins:[{
  name:'review-modules',
  resolveId(id){if(id==='/bark-modules.js')return id},
  load(id){if(id==='/bark-modules.js')return "export * from 'three'; export {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'"}
}],server:{
  host:'127.0.0.1',port:5196,hmr:false,watch:null,cors:false,fs:{allow:[resolve(root),resolve('node_modules')]}}})
await server.listen()
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--force-color-profile=srgb']})
const errors=[]
const jpg=(dir,key)=>'.cache/bark-review/'+dir+'/'+key+'.jpg'
const save=(key,data)=>writeFileSync(jpg(label,key),Buffer.from(data.split(',')[1],'base64'))
const families=['sycamore','sequoia','cork','paperBirch','rainbow','beech','palm','wollemi','silkFloss','mountainAsh','pine','frankincense']
try{
  const page=await browser.newPage({viewport:{width:1280,height:920}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text().slice(0,600));errors.push(m.text())}})
  await page.goto(server.resolvedUrls.local[0]+'tests/inspect.html')
  const trees=await page.evaluate(async()=>{
    const {catalog,generateTree}=await import('/src/engine/index.ts')
    const {createTreeRenderer}=await import('/src/render/index.ts')
    const T=await import('/bark-modules.js')
    const canvas=document.querySelector('canvas')
    const r=createTreeRenderer(canvas,{interactive:true})
    await r.ready
    const draw=(s,w,h,opts)=>{
      canvas.style.cssText='width:'+w+'px;height:'+h+'px'
      r.draw(s,{wind:0,quality:1,setting:'terrarium',lighting:'daylight',autoFrame:true,...opts})
      const gl=canvas.getContext('webgl2')
      if(gl.getError()||gl.isContextLost())throw Error('WebGL '+s.model.species.id)
      return canvas
    }
    window.review={catalog,generateTree,r,T,draw}
    return catalog.map(({form,name})=>({form,name}))
  })
  if(mode==='detail'){
    const metrics=[]
    for(const form of families.slice(0,2))for(const seed of [42,179]){
      const name=form+'-'+seed
      const {views,stats}=await page.evaluate(async({form,seed})=>{
        const {catalog,generateTree,r,T,draw}=window.review
        const model=generateTree({species:catalog.find(p=>p.form===form).id,seed})
        const s=model.sample({maturity:1}),h=s.height
        const views={},stats={form,seed}
        const photo=(key,opts)=>views[key]=draw(s,740,880,opts).toDataURL('image/jpeg',.96)
        draw(s,740,880,{});await r.whenReady()
        photo('tree',{})
        const center=y=>{
          let j=4
          while(s.centers[j+1]<y)j+=4
          const t=(y-s.centers[j-3])/(s.centers[j+1]-s.centers[j-3])
          return new T.Vector3().fromArray(s.centers,j-4).lerp(new T.Vector3().fromArray(s.centers,j),t)
        }
        const focus=(y,d,angle)=>{
          const target=center(y),eye=target.clone().add(new T.Vector3(Math.sin(angle)*d,.062*d,Math.cos(angle)*d))
          return {eye,target,progress:1,to:{eye,target}}
        }
        // Match the sycamore reference from the root flare to the first
        // canopy forks. The conifer's dense crown starts much lower.
        const trunk=form==='sycamore'?focus(h*.28,h*1.2,.16):focus(h*.175,h*.708,.16)
        photo('trunk',{focusTravel:trunk,lighting:'studio'})
        const y=h*(form==='sycamore'?.203:.105),d=s.dbh*2.47
        const pose=focus(y,d,.17)
        photo('fixed',{focusTravel:pose,barkFocus:true})
        photo('edge',{focusTravel:focus(y,d,1.03),barkFocus:true,lighting:'golden-hour',azimuth:128})
        photo('inspect',{barkFocus:true})
        // The neutral study uses the actual reloaded glTF with both texture
        // maps and all vertex colours removed, lit from the side.
        const {GLTFLoader}=T
        const gpu=new T.WebGLRenderer({antialias:true})
        gpu.setSize(740,880)
        const scene=new T.Scene(),light=new T.DirectionalLight(0xfff1da,3.9)
        scene.background=new T.Color(0x192221)
        scene.add(light,new T.HemisphereLight(0xffffff,0xa7c7db,1.02))
        light.position.set(1,.28,.055)
        const camera=r.camera.clone()
        camera.position.copy(pose.eye);camera.lookAt(pose.target)
        camera.near=d*.54;camera.far=d*2.2;camera.updateProjectionMatrix()
        for(const instanced of [true,false]){
          const blob=await r.glb({instanced})
          stats[instanced?'instancedBytes':'bytes']=blob.size
          const {scene:asset}=await new GLTFLoader().parseAsync(await blob.arrayBuffer(),'')
          const timber=asset.getObjectByName('Timber')
          if(!timber?.material.map||!timber.material.normalMap)throw Error('Missing bark maps')
          const g=timber.geometry
          if(instanced){
            stats.vertices=g.attributes.position.count;stats.triangles=g.index.count/3
            const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color:0xc3bfb3,roughness:.86}))
            scene.add(mesh);gpu.render(scene,camera)
            views.clay=gpu.domElement.toDataURL('image/jpeg',.95)
            scene.remove(mesh);mesh.material.dispose()
          }else if(g.index.count!==stats.triangles*3)throw Error('Geometry mismatch')
          asset.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.normalMap?.dispose();o.material.dispose()}})
        }
        gpu.dispose();gpu.forceContextLoss()
        return {views,stats}
      },{form,seed})
      for(const [key,data] of Object.entries(views))save(name+'-'+key,data)
      metrics.push(stats);console.log(stats)
      writeFileSync(out+'/metrics.json',JSON.stringify(metrics,null,2))
    }
  }else if(mode==='exports'){
    for(const form of families.slice(0,2))for(const seed of [42,179]){
      await page.evaluate(async({form,seed})=>{
        const {r,T,catalog,generateTree,draw}=window.review
        const {skeleton,bakeWood}=await import('/src/render/plants.ts')
        const {surfaces,grainStrength}=await import('/src/render/bark.ts')
        const model=generateTree({species:catalog.find(p=>p.form===form).id,seed})
        const wood=skeleton(model)
        const loader=new T.GLTFLoader()
        for(const maturity of [.25,.65,1]){
          const s=model.sample({maturity})
          draw(s,480,540,{barkFocus:true,wind:1,time:1.39})
          const reference=bakeWood(wood,s)
          for(const instanced of [true,false]){
            const blob=await r.glb({instanced})
            const asset=await loader.parseAsync(await blob.arrayBuffer(),'')
            const {geometry,material}=asset.scene.getObjectByName('Timber')
            const strength=surfaces[form][2]*grainStrength(s.phase)
            if(!material.map||!material.normalMap||!material.vertexColors||
              Math.abs(material.normalScale.x-strength)>1e-5)throw Error('Bark material changed')
            if(geometry.index.count!==reference.index.count||
              geometry.index.array.some((v,i)=>v!==reference.index.array[i]))throw Error('Timber topology changed')
            for(const key of ['position','normal','color','uv']){
              const a=geometry.attributes[key],b=reference.attributes[key]
              if(a.count!==b.count||a.itemSize!==b.itemSize)throw Error('Attribute mismatch '+key)
              for(let i=0;i<a.count;i++)for(let j=0;j<a.itemSize;j++){
                const d=Math.abs(a.getComponent(i,j)-b.getComponent(i,j))
                if(!(d<1e-5))throw Error(key+' mismatch at '+i+' by '+d)
              }
            }
            asset.scene.traverse(o=>{
              if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.normalMap?.dispose();o.material.dispose()}
            })
          }
          reference.dispose()
          if(maturity===1){
            const png=await createImageBitmap(await r.png())
            if(png.width!==3413||png.height!==3840)throw Error('Bark PNG size')
            png.close()
          }
        }
        wood.dispose()
      },{form,seed})
      console.log(form,seed,'both GLBs match baked wood at 25%, 65% and maturity, 4K PNG passed')
    }
  }else if(mode==='motion'){
    for(const form of families.slice(0,2))for(const seed of [42,179]){
      const data=await page.evaluate(async({form,seed})=>{
        const {r,catalog,generateTree,draw}=window.review
        const model=generateTree({species:catalog.find(p=>p.form===form).id,seed})
        const at=(maturity,season=.39)=>model.sample({maturity,season})
        const w=320,h=380,adult=at(1),opts={barkFocus:true}
        draw(adult,w,h,{});await r.whenReady()
        draw(adult,w,h,{})
        const eye=r.camera.position.clone(),target=r.orbit.target.clone()
        for(let i=0;i<=24;i++)draw(adult,w,h,{...opts,focusTravel:{eye,target,progress:i/24}})
        if(r.pick(0,0)!==0)throw Error('Missed trunk')
        const strip=document.createElement('canvas')
        strip.width=w*5;strip.height=h
        const c=strip.getContext('2d')
        for(const [i,t] of [.25,.45,.65,.85,1].entries())c.drawImage(draw(at(t),w,h,opts),w*i,0)
        const still=()=>draw(at(.65),w,h,opts).toDataURL()
        const reference=still()
        for(const season of [.155,.39,.656,.947])for(let i=0;i<15;i++)
          draw(at(1,season),w,h,{...opts,time:(season+i/60),wind:1})
        const offset=r.camera.position.clone().sub(r.orbit.target)
        const views=new Set()
        for(let i=0;i<24;i++){
          r.camera.position.copy(offset).applyAxisAngle(r.camera.up,i*Math.PI/12).add(r.orbit.target)
          r.orbit.update()
          views.add(draw(adult,w,h,{autoFrame:false}).toDataURL('image/jpeg',.6))
        }
        if(views.size!==24)throw Error('Orbit failed')
        for(let i=40;i>=5;i--)draw(at(i/40),w,h,{barkFocus:i>6})
        if(still()!==reference)throw Error('Rewind changed the resting bark')
        return strip.toDataURL('image/jpeg',.95)
      },{form,seed})
      save(form+'-'+seed+'-growth',data)
      console.log(form,seed,'travel, pick, wind, seasons, orbit and reverse seek passed')
    }
  }else{
    const all=mode==='all'
    assert(all||mode==='families')
    const list=all?trees:families.map(k=>trees.find(t=>t.form===k))
    for(let start=0;start<list.length;start+=8){
      const data=await page.evaluate(async list=>{
        const {r,catalog,generateTree,draw}=window.review
        const w=224,h=198,c=document.createElement('canvas')
        c.width=w*6;c.height=(h+22)*list.length
        const ctx=c.getContext('2d')
        ctx.fillStyle='#14251e';ctx.fillRect(0,0,c.width,c.height)
        ctx.fillStyle='#efe7cf';ctx.font='14px system-ui'
        for(const [j,{name,form}] of list.entries()){
          const model=generateTree({species:catalog.find(p=>p.form===form).id,seed:42})
          const y=j*(h+22)+22
          ctx.fillText(name,6,y-6)
          for(const [i,maturity] of [.25,.65,1,.65,1,1].entries()){
            const s=model.sample({maturity}),opts={setting:i===5?'habitat':'terrarium',lighting:i===5?'golden-hour':'daylight',azimuth:i===5?74:40,
              terrariumMode:i===1||i===4?'light':'dark',barkFocus:i>=3,quality:1.5}
            if(i===0||i===5){draw(s,w,h,opts);await r.whenReady()}
            ctx.drawImage(draw(s,w,h,opts),i*w,y,w,h)
          }
        }
        return c.toDataURL('image/jpeg',.94)
      },list.slice(start,start+8))
      save(mode+'-'+start,data);console.log(mode,start)
    }
  }
  await page.evaluate(()=>window.review.r.dispose())
  assert.deepEqual(errors,[])
}finally{await browser.close();await server.close()}
