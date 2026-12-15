import {shootStudy} from '../src/render/shoot.js'
import {generateTree} from '../src/engine/index.js'
import {createTreeRenderer,type DrawOptions} from '../src/render/index.js'

const params=new URLSearchParams(location.search)
const compact=params.has('compact')||(!params.has('desktop')&&innerWidth<760)
const setting=params.get('setting')==='habitat'?'habitat':'terrarium'
const [width,height]=compact?[390,844]:[1440,900]
const canvas=document.querySelector('canvas')!, log=document.querySelector('pre')!
const button=document.querySelector('button')!
const frame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))
const percentile=(xs:number[],p:number)=>xs.length?+xs.sort((a,b)=>a-b)[Math.ceil(p*xs.length)-1].toFixed(2):null
const species=['pyrus-communis','prunus-avium','ficus-lyrata','plumeria-rubra','lodoicea-maldivica','quercus-suber','zelkova-sicula','davidia-involucrata','ceiba-speciosa','artocarpus-altilis']
async function run(){
  canvas.style.width=width+'px';canvas.style.height=height+'px'
  log.textContent=setting+' · '+width+' × '+height+' · fixed pixel ratio 1\n'
  const r=createTreeRenderer(canvas,{compact,interactive:true})
  const gl=canvas.getContext('webgl2')!
  const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const allIntervals:number[]=[],allGpu:number[]=[]
  const base:DrawOptions={setting,lighting:'daylight',wind:0,litter:false,quality:1,
    panelShift:compact?0:.153,panelLift:compact?.32:0}
  async function sample(label:string,count:number,draw:(t:number)=>void){
    const cpu:number[]=[],intervals:number[]=[],gpu:number[]=[],queries:WebGLQuery[]=[]
    let last=await frame()
    if(ext)gl.getParameter(ext.GPU_DISJOINT_EXT)
    for(let i=0;i<count;i++){
      const q=ext&&gl.createQuery()
      if(q){gl.beginQuery(ext.TIME_ELAPSED_EXT,q);queries.push(q)}
      const start=performance.now()
      draw(i/(count-1))
      cpu.push(performance.now()-start)
      if(q)gl.endQuery(ext.TIME_ELAPSED_EXT)
      const now=await frame()
      intervals.push(now-last);last=now
    }
    if(queries.length){
      for(let i=0;i<30&&!gl.getQueryParameter(queries.at(-1)!,gl.QUERY_RESULT_AVAILABLE);i++)await frame()
      const valid=!gl.getParameter(ext.GPU_DISJOINT_EXT)
      for(const q of queries){
        if(valid&&gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6)
        gl.deleteQuery(q)
      }
    }
    const error=gl.getError()
    if(gl.isContextLost()||error!==gl.NO_ERROR||canvas.width!==width||canvas.height!==height)throw Error('WebGL error '+error+' on '+canvas.width+' × '+canvas.height+' lost='+gl.isContextLost())
    allIntervals.push(...intervals);allGpu.push(...gpu)
    log.textContent+=JSON.stringify({label,frames:count,frameP95:percentile(intervals,.95),cpuP95:percentile(cpu,.95),
      gpuMedian:percentile(gpu,.5),gpuP95:percentile(gpu,.95),queries:gpu.length})+'\n'
  }
  try{
    await r.ready
    const models=species.map(id=>generateTree({species:id,seed:42}))
    const focused={...base,reproductiveFocus:true}
    for(const model of models){
      const name=model.species.form,s=model.sample({maturity:1,season:.155})
      r.draw(s,base);await r.whenReady()
      for(let i=0;i<5;i++){r.draw(s,base);await frame()}
      const shoot=document.createElement('canvas')
      shoot.style.cssText='width:310px;height:210px;position:fixed;top:0;right:0'
      document.body.append(shoot)
      const study=shootStudy(shoot,model.species,false,model.seed,compact)
      await sample(name+' animated shoot',90,t=>{
        const time=t*89/60
        study.animate(time,1)
        r.draw(s,{...base,wind:1,time})
      })
      study();shoot.remove()
      const eye=r.camera.position.clone(),target=r.orbit!.target.clone()
      await sample(name+' travel',60,progress=>r.draw(s,{...focused,focusTravel:{progress,eye,target}}))
      await sample(name+' bloom',36,t=>r.draw(s,{...focused,time:t*35/60,wind:1}))
      const steps=Array.from({length:60},(_,i)=>model.sample({maturity:1,season:.155+.501*i/59}))
      await sample(name+' scrub',60,t=>r.draw(steps[Math.round(t*59)],focused))
      const ripe=steps.at(-1)!
      const offset=r.camera.position.clone().sub(r.orbit!.target)
      const up=r.camera.up.clone()
      await sample(name+' orbit',60,t=>{
        r.camera.position.copy(offset).applyAxisAngle(up,.68*Math.sin(t*Math.PI*2)).add(r.orbit!.target)
        r.draw(ripe,{...base,autoFrame:false})
      })
      r.draw(ripe,{...base,barkFocus:true})
      await sample(name+' bark',36,()=>r.draw(ripe,{...base,barkFocus:true}))
    }
    log.textContent+=JSON.stringify({label:'all Inspect frames',frames:allIntervals.length,frameP95:percentile(allIntervals,.95),
      gpuMedian:percentile(allGpu,.5),gpuP95:percentile(allGpu,.95),queries:allGpu.length})+'\n'
    const trees=models.map(m=>m.sample({maturity:1,season:.39}))
    const switched:number[]=[]
    for(let i=0;i<8;i++){
      const s=trees[i%trees.length],start=await frame()
      r.draw(s,{...base,speciesTurn:{direction:1,progress:0}})
      await r.whenReady()
      r.draw(s,base)
      switched.push((await frame())-start)
      if(canvas.width!==width||canvas.height!==height||gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Species turn failed')
    }
    log.textContent+=JSON.stringify({label:'switch to ready',frames:8,median:percentile(switched,.5),p95:percentile(switched,.95)})+'\n'
  }finally{r.dispose()}
}
button.onclick=async()=>{
  button.disabled=true
  try{await run();button.textContent='Passed'}
  catch(e){button.textContent='Failed';log.textContent+=String(e);console.error(e)}
  finally{button.disabled=false}
}
