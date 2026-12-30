import {catalog,phenology,generateTree,measurements,toCSV,toJSON} from '../src/engine/index.js'
import {createTreeRenderer} from '../src/render/index.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
const $=(id:string)=>document.getElementById(id)!
const log=document.querySelector('pre')!,grid=$('grid')
const canvas=document.querySelector('canvas')!,r=createTreeRenderer(canvas,{compact:!new URLSearchParams(location.search).has('desktop')})
const key=document.querySelector<HTMLMetaElement>('meta[name="record"]')!.content
const tick=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))
const check=(pass:boolean,msg:string)=>{if(!pass)throw Error(msg)}
function task(id:string,run:()=>Promise<void>){
  $(id).onclick=async()=>{
    log.innerText='';grid.replaceChildren()
    const buttons=[...document.querySelectorAll('button')]
    buttons.forEach(b=>b.disabled=true)
    try{await r.ready;await run();$('state').innerText='Passed · '+id}
    catch(e){$('state').innerText='Failed · '+e;console.error(e)}
    finally{buttons.forEach(b=>b.disabled=b.id==='record'&&!key)}
  }
}
function speciesFilter(){
  const only=new URLSearchParams(location.search).getAll('only')
  if(only.length)check(only.every(id=>catalog.some(p=>p.id===id)),'Unknown species filter')
  return only
}
async function capture(record:boolean){
  const only=speciesFilter()
  const stages=['adult','juvenile','growing','seed','bloom','autumn','winter']
  const requested=new URLSearchParams(location.search).get('stage')
  if(requested)check(stages.includes(requested),'Unknown growth stage')
  for(const pass of requested?[requested]:stages)for(const p of catalog){
    if(only.length&&!only.includes(p.id))continue
    if((pass==='autumn'||pass==='winter')&&phenology(p.form)==='evergreen')continue
    if(pass==='bloom'&&(!p.display||p.display.bloom==='cone'))continue
    if(pass==='seed'&&catalog.indexOf(p)<40&&!['pine','oak','ginkgo','sequoia','palm','maple','mangrove'].includes(p.form))continue
    const t=pass==='seed'?0:pass==='juvenile'?.25:pass==='growing'?.65:1
    const season=pass==='bloom'?.155:pass==='autumn'?.656:pass==='winter'?.947:undefined
    const id=p.id+(season?'-'+pass:t===1?'':'-'+t*100)
    $('state').innerText=id;await tick()
    const tree=generateTree({species:p.id,seed:42})
    const s=tree.sample({maturity:t,season})
    r.draw(s,{lighting:'daylight',transparent:true,quality:1,wind:0})
    await r.whenReady()
    r.draw(s,{lighting:'daylight',transparent:true,quality:1,wind:0})
    const file=await new Promise<Blob>(resolve=>canvas.toBlob(b=>resolve(b!),'image/webp',.93))
    const box=document.createElement('div'),img=new Image()
    img.src=URL.createObjectURL(file)
    await img.decode()
    box.append(img,p.name+' · '+(season?pass:Math.round(t*100)+'%'));grid.append(box)
    const c=document.createElement('canvas');c.width=96;c.height=86
    const ctx=c.getContext('2d',{willReadFrequently:true})!
    const pixels=(img:HTMLImageElement)=>{
      ctx.clearRect(0,0,96,86);ctx.drawImage(img,0,0,96,86)
      return ctx.getImageData(0,0,96,86).data
    }
    const data=pixels(img)
    const coverage=data.filter((x,i)=>i%4===3&&x>120).length
    check(coverage>18&&coverage<6300,id+' coverage '+coverage)
    if(record){
      const ok=await fetch('/save/'+id,{method:'POST',headers:{'x-capture':key},body:file})
      check(ok.ok,id+' write failed')
    }else{
      const base=new Image()
      base.src=(pass==='adult'?'/atlas/':'/tests/baseline/')+id+'.webp'
      await base.decode()
      const ref=pixels(base)
      const diff=data.reduce((a,b,i)=>a+Math.abs(b-ref[i]),0)/data.length
      if(diff>4)log.innerText+=id+' mean absolute difference '+diff+'\n'
    }
  }
  check(!log.innerText.includes('difference'),'Regression threshold exceeded')
}
;($('record') as HTMLButtonElement).disabled=!key
task('record',()=>capture(true))
task('compare',()=>capture(false))
// GLTFLoader owns these decoded bitmaps. Disposing the Three.js
// texture alone does not close them during long export reviews.
function disposeMaps(material: {map?:{image?:ImageBitmap,dispose():void},normalMap?:{image?:ImageBitmap,dispose():void}}){
  for(const texture of [material.map,material.normalMap]){
    texture?.image?.close?.()
    texture?.dispose()
  }
}
task('exports',async()=>{
  const loader=new GLTFLoader()
  const full=[...catalog.slice(0,5),catalog[19],catalog[20],catalog[23],catalog[29],...catalog.filter(p=>['pomegranate','fiddle','coco','rambutan','japanese','traveler','aspen','zelkova','lomatia','strangler','whitebark','blackMangrove','barringtonia','dove','silkFloss','bottle','euphrates','breadfruit'].includes(p.form))]
  const only=speciesFilter()
  const lifecycle=new URLSearchParams(location.search).get('lifecycle')==='root'?'root':undefined
  const pool=lifecycle?catalog.filter(p=>p.rootOrigin||p.origin.route==='sucker'):
    [...full,...catalog.slice(80).filter(p=>!full.includes(p))]
  const specimens=pool.filter(p=>!only.length||only.includes(p.id))
  check(specimens.length>0,'No export specimens')
  let inspected=0
  for(const p of specimens)for(const [t,season] of lifecycle?[[0,.39],[.115,.39],[.27,.39]]:full.includes(p)?[[0,.39],[.115,.39],[.27,.39],[1,.39],...(['maple','ginkgo'].includes(p.form)?[[1,.656],[1,.947]]:p.display?[[1,.155],[1,.656]]:[])]:[[1,.656]]){
    inspected++
    $('state').innerText=p.name+' '+t;await tick()
    const m=generateTree({species:p.id}),s=m.sample({maturity:t,season,lifecycle})
    r.draw(s,{wind:p.form==='pear'?1:0,time:1.24})
    const csv=toCSV(s),j=JSON.parse(toJSON(s))
    check(csv.trim().split('\n').length===j.branches.length+1,'Row count')
    check(measurements(generateTree(j).sample(j)).length===j.branches.length,'Round trip')
    const glb=await r.glb()
    const asset=await loader.parseAsync(await glb.arrayBuffer(),'')
    check(asset.scene.children[0]?.children.length>=1,'Expected geometry')
    let foliage=0,meshes=0
    const tiles=new Set<number>()
    const atlas=['maple','rambutan','fiddle','japanese'].includes(p.form)
    check(asset.scene.children[0].userData.season===season,'GLB season')
    check(j.attribution?.tallo?.licenseUrl && JSON.stringify(asset.scene.children[0].userData.attribution)===JSON.stringify(j.attribution),'GLB and JSON credits')
    check(j.season===season,'JSON season')
    check(j.profile.funFact.text===p.funFact.text&&j.profile.funFact.sourceTitle===p.funFact.sourceTitle&&j.profile.funFact.sourceUrl===p.funFact.sourceUrl,'JSON fact and citation')
    asset.scene.traverse((obj:any)=>{
      if(obj.isMesh) {
        check(!obj.isInstancedMesh,'Default GLB must be portable core glTF')
        meshes++
        if(obj.name==='Timber'){
          check(obj.material.map&&obj.material.normalMap,'Bark surface maps')
          const {position,normal,uv,color,info,barkTint,barkShape}=obj.geometry.attributes
          check(obj.material.vertexColors&&color.count===position.count&&normal.count===position.count&&uv.count===position.count,'Baked bark attributes')
          check(!info&&!barkTint&&!barkShape,'Renderer attributes in GLB')
        }
        if(/foliage/i.test(obj.name)){
          foliage++
          check(obj.geometry.attributes.color?.count===obj.geometry.attributes.position.count,'Foliage colors')
          check(obj.material.map,'Expected foliage map')
          if(atlas){
            check(obj.material.normalMap,'Expected leaf relief')
            const uv=obj.geometry.attributes.uv
            const x=uv.getX(0),y=uv.getY(0)
            tiles.add(x+2*y)
            for(let i=0;i<uv.count;i++){
              check(uv.getX(i)>=x&&uv.getX(i)<=x+.5&&uv.getY(i)>=y&&uv.getY(i)<=y+.5,'Mixed leaf tiles')
            }
          }
        }
        check(obj.material.isMeshStandardMaterial,'Expected PBR')
        disposeMaps(obj.material);obj.geometry.dispose();obj.material.dispose()
      }
    })
    check(meshes>0,'Visible mesh')
    if(atlas&&t===1&&season===.39)check(tiles.size===4,'Missing leaf variants')
    if(s.reproduction?.bloom)check(!!asset.scene.getObjectByName('Flowers'),'Missing flowers')
    if(p.form==='lomatia')check(!asset.scene.getObjectByName('Fruit')&&!asset.scene.getObjectByName('Falling_fruit'),'Unexpected lomatia fruit')
    if(s.origin.route==='sucker'){
      if(p.rootOrigin)check(j.lifecycle==='root'&&asset.scene.children[0].userData.lifecycle==='root','Lost lifecycle')
      check(generateTree(j).sample(j).seedling.stage===s.seedling.stage,'Lost root stage')
      for(const name of ['Parent_trunk','Established_lateral_root','Feeder_roots']){
        check(!!asset.scene.getObjectByName(name)===(t===0),'Parent anatomy at '+t+' '+name)
      }
      check(!asset.scene.getObjectByName('X-ray_overlay'),'X-ray lighting in GLB')
      if(t<=.115)check(!!asset.scene.getObjectByName('Connected_shoot'),'Missing shoot')
    }
    if(s.reproduction?.fruit){
      check(!!asset.scene.getObjectByName(p.display?.bloom==='cone'?'Cones':'Fruit'),'Missing fruit '+p.name)
      check(!!asset.scene.getObjectByName('Fruiting_spurs'),'Missing woody supports')
      const node=asset.scene.getObjectByName('Reproductive_site')
      check(!!node&&node.userData.branch===j.reproductiveSite.branch,'Tracked branch missing')
      check(!!node?.getObjectByName('Fruiting_spur')&&!!node.getObjectByName('Fruit_stalk'),'Missing tracked support')
      check((node?.position.length()??Infinity)<1e-6,'Wind displaced the exported site')
    }
    if(t>=.27)check(season===.947?foliage===0:foliage>0,'Canopy season '+p.name)
    if((p===catalog[0]||p.form==='maple'&&season===.39)&&t===1){
      const compact=await loader.parseAsync(await (await r.glb({instanced:true})).arrayBuffer(),'')
      check(compact.scene.children[0].userData.attribution.treely.licenseUrl===j.attribution.treely.licenseUrl,'Instanced GLB license')
      let instances=0,blades=0
      compact.scene.traverse((obj:any)=>{
        if(obj.isInstancedMesh){
          check(obj.count===obj.instanceColor?.count,'Instance count')
          if(atlas&&/foliage/i.test(obj.name)){
            check(obj.material.normalMap,'Missing instanced leaf relief')
            blades++
          }
          instances+=obj.count
        }
        if(obj.isMesh){disposeMaps(obj.material);obj.material.dispose();obj.geometry.dispose()}
      })
      check(instances>0,'Instanced foliage expected')
      if(atlas)check(blades===4,'Expected one instance batch per leaf tile')
      const img=await createImageBitmap(await r.png())
      check(img.width===3840&&img.height===3405,'4K image size')
      log.innerText+='PNG '+img.width+' × '+img.height+'\n'
      img.close()
    }
    log.innerText+=p.name+' '+t+' · '+s.seasonName+' · '+j.branches.length+' axes · '+glb.size+' B GLB\n'
  }
  log.innerText+=inspected+' exports across '+specimens.length+' species\n'
})
task('performance',async()=>{
  for(const [w,h] of [[1280,720],[390,844]]){
    const target=document.createElement('canvas')
    target.style.cssText=canvas.style.cssText
    document.body.append(target)
    const benchmark=createTreeRenderer(target,{compact:w<760})
    await benchmark.ready
    try{
      await measureFrames(benchmark,target,w,h)
    }finally{benchmark.dispose();target.remove()}
  }
})
async function measureFrames(r:ReturnType<typeof createTreeRenderer>,canvas:HTMLCanvasElement,w:number,h:number){
    canvas.style.width=w+'px';canvas.style.height=h+'px';canvas.style.top=-h+'px'
    const only=speciesFilter()
    const trees=only.length?catalog.filter(p=>only.includes(p.id)):
      [...catalog.slice(0,5),catalog[19],catalog[20],catalog[29],...catalog.filter(p=>['willow','cork','kentia','fiddle','coco','traveler','aspen','zelkova','lomatia','strangler','dawn','sycamore','dove','winterThorn','silkFloss','bottle','euphrates','breadfruit'].includes(p.form))]
    for(const p of trees){
      const m=generateTree({species:p.id})
      $('state').innerText=p.name+' · '+w
      const s=m.sample({maturity:1})
      r.draw(s,{wind:1})
      await r.whenReady()
      for(let i=0;i<4;i++)await tick()
      let times=[]
      for(const changing of [true,false]){
        const t0=await tick()
        for(let n=0;n<45;n++){
          r.draw(changing?m.sample({maturity:.8+.2*n/44}):s,{time:n/60,wind:1,contactQuality:1})
          await tick()
        }
        times.push(Math.round(45000/(performance.now()-t0)))
      }
      log.innerText+=w+' '+p.name+' · '+times.join(' / ')+' FPS growing / mature\n'
    }
}
