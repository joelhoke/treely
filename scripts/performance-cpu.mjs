// After npm run build, run node --expose-gc scripts/performance-cpu.mjs.
// These isolate CPU work. No network, WebGL submission or screen refresh.
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import {Vector3} from 'three'
import {generateTree} from '../lib/engine/index.js'
import {climate,develop,individual,prepareWeather,varieties} from '../lib/engine/fruitly/index.js'
import {plant} from '../lib/render/plants.js'
import {skin} from '../lib/render/fruitly/surfaces.js'

globalThis.document={createElement:()=>createCanvas(1,1)}
function percentile(times,p){
  return times.sort((a,b)=>a-b)[Math.floor((times.length-1)*p)].toFixed(2)
}
function runBatch(name,run){
  const times=[]
  for(let i=-3;i<11;i++){
    global.gc?.()
    const start=performance.now()
    run()
    if(i>=0)times.push(performance.now()-start)
  }
  console.log(name,'median',percentile(times,.5),'ms')
}
const batch=['pinus-pinea','picea-abies','quercus-robur','betula-pendula',
  'acer-saccharum','malus-domestica','cercidiphyllum-japonicum','ginkgo-biloba']
runBatch('Generate 24 trees',()=>{
  for(let j=0;j<3;j++)for(const species of batch)generateTree({species,seed:42})
})
const histories=[]
for(const [key,place,year] of [['pine','pine',2018],['gala','yakima',2024],['pear','pear',2022]]){
  const v=varieties.find(v=>v.key===key),p=individual(42)
  await prepareWeather(v)
  const history=develop(v,climate(v,{place,year,weatherSeed:null}),p)
  assert.ok(!history.reason,'Missing harvest for '+key)
  histories.push(history)
}
runBatch('Generate three skins',()=>{
  for(const h of histories)skin(h).dispose()
})
for(const species of ['pinus-pinea','quercus-robur']){
  const model=generateTree({species,seed:42}),s=model.sample({maturity:1})
  const tree=plant(model),focus=new Vector3(0,s.height*.5,0),times=[]
  try{
    await tree.ready
    for(let i=0;i<540;i++){
      tree.update(s,i/60,true,1,-1,-1)
      const start=performance.now()
      tree.motion.update(s,focus,i/60,1,-1,72)
      if(i>=60)times.push(performance.now()-start)
    }
    console.log(species,'steady wind p95',percentile(times,.95),'ms')
  }finally{tree.dispose()}
}
