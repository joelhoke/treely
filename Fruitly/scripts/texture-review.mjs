// Pair native WebGL captures made by library-review.mjs textures. Keep
// the large audit sheets in the ignored output directory, alongside the
// individual captures. Only the two curated comparisons go in the guide.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {varieties} from '../../src/engine/fruitly/index.ts'

const [before,after,out='.cache/texture-review']=process.argv.slice(2)
const read=dir=>JSON.parse(readFileSync(resolve(dir,'views.json'),'utf8'))
const baseline=read(before),current=read(after)
assert.deepEqual(current,baseline,'Every view should have the same study, viewport and individual')
const inventory=JSON.parse(readFileSync(new URL('../validation/library.json',import.meta.url),'utf8')).entries
assert.equal(current.length,inventory.length)
const byKey=new Map(varieties.map(v=>[v.key,v]))
const names={whole:'Whole',long:'Lengthwise',across:'Across',late:'Stage 6.8'}
mkdirSync(out,{recursive:true})
const photos=async (dir,key,side)=>loadImage(resolve(dir,'plates',key+'-'+side+'.webp'))
function surface(width,height){
  const canvas=createCanvas(width,height),c=canvas.getContext('2d')
  c.fillStyle='#101718';c.fillRect(0,0,width,height)
  c.imageSmoothingQuality='high'
  return {c,save:name=>writeFileSync(resolve(out,name+'.jpg'),canvas.toBuffer('image/jpeg',94))}
}
function label(c,x,y,str,size,color='#f8f4e2',face='Arial'){
  c.font=size+'px '+face;c.fillStyle=color;c.fillText(str,x,y)
}
const line=(c,x,y,w)=>{c.fillStyle='#354747';c.fillRect(x,y,w,1)}
const lime='#d5ee9f',soft='#9fbbb1'
const html=[]
let total=0
for(const [i,{key,id,views}] of current.entries()){
  assert.equal(inventory[i].key,key)
  const {name,profile}=byKey.get(key)
  const open=['valves','scales'].includes(profile?.opening)
  const directions=Object.keys(names).filter(side=>side!=='late'||profile)
  assert.deepEqual([...views].sort(),directions.map(s=>key+'-'+s+'.webp').sort())
  total+=views.length
  const rows=[]
  for(const [title,folder] of [['Before',before],['After',after]]){
    const imgs=directions.map(view=>{
      const data=readFileSync(resolve(folder,'plates',key+'-'+view+'.webp'))
      const caption=open&&view==='late'?'Open with '+(profile.anatomy==='husk'?'nuts':'seeds'):names[view]
      return '<figure><img width="288" height="288" loading="lazy" alt="'+name+' · '+title+' · '+names[view]+'" src="data:image/webp;base64,'+
        data.toString('base64')+'"><figcaption>'+(title==='After'?caption:names[view])+'</figcaption></figure>'
    })
    rows.push('<div><b>'+title+'</b>'+imgs.join('')+'</div>')
  }
  html.push('<section id="'+key+'" data-open="'+open+'"><h2>'+name+' <small>'+inventory[i].scientific+
    ' · '+inventory[i].anatomy+' · Individual '+id+'</small></h2>'+rows.join('')+'</section>')
}
const gallery=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Fruitly · Whole specimens and sections</title>
<style>
body{max-width:1180px;margin:auto;padding:0 16px;background:#101718;color:#f8f4e2;font:16px system-ui}
header{background:#101718;position:sticky;top:0;display:flex;align-items:center;gap:16px;padding:16px 0;flex-wrap:wrap}
header strong{margin-right:auto;font:25px Georgia}label{font-size:14px}
h2{font:28px Georgia;margin:24px 0 14px}
section{border-top:1px solid #354747;padding-bottom:25px;scroll-margin-top:120px}
input[type=search]{font:inherit;border:1px solid #678477;background:#101718;color:inherit;border-radius:20px;padding:8px 18px}
div{display:flex;align-items:center}figure{margin:0;width:22%;text-align:center}
img{width:100%;height:auto;display:block}
small,figcaption,b{font:13px system-ui;color:#9fbbb1}b{width:12%;color:#d5ee9f}
@media(max-width:760px){div{flex-wrap:wrap}b{width:100%;padding-top:12px}figure{width:25%}figcaption{font-size:11px}small{display:block}header{gap:9px}input[type=search]{width:100%}}
</style>
<header><strong>Fruitly</strong><small aria-live="polite" id="count"></small>
<label><input type="checkbox"> Opens before release</label>
<input type="search" placeholder="Filter studies" aria-label="Filter studies"></header>
${html.join('\n')}
<script>
const search=document.querySelector('[type=search]'),openOnly=document.querySelector('[type=checkbox]')
function filter(){
  const query=search.value.trim().toLowerCase()
  let count=0,views=0
  for(const s of document.querySelectorAll('section')){
    s.hidden=(openOnly.checked&&s.dataset.open!=='true')||!(s.id+' '+s.textContent).toLowerCase().includes(query)
    if(!s.hidden){count++;views+=s.querySelectorAll('figure').length/2}
  }
  document.querySelector('#count').textContent=count+(count===1?' study':' studies')+' · '+views+' matched views'
}
search.oninput=openOnly.onchange=filter
filter()
</script></html>`
writeFileSync(resolve(out,'index.html'),gallery)
console.log(current.length,'studies and',total,'matched views')
for(let start=0;start<current.length;start+=18){
  const batch=current.slice(start,start+18)
  const {c,save}=surface(1720,73+batch.length*99)
  label(c,20,38,'Fruitly',27)
  for(const [i,t] of ['Before','After'].entries()){
    const x=230+750*i
    label(c,x,27,t,19,lime)
    for(const [j,s] of Object.values(names).entries())label(c,x+179*j,55,s,15,soft)
  }
  for(const [i,{key,views}] of batch.entries()){
    const y=70+i*99
    line(c,18,y,1684)
    label(c,18,y+42,byKey.get(key).name.slice(0,24),15)
    label(c,18,y+65,inventory[start+i].anatomy,13,soft)
    for(const [k,folder] of [before,after].entries()){
      for(const [j,s] of Object.keys(names).entries()){
        if(!views.includes(key+'-'+s+'.webp'))continue
        c.drawImage(await photos(folder,key,s),250+750*k+179*j,y+1,96,96)
      }
    }
  }
  save('audit-'+(start/18+1))
}
for(const [file,title,examples] of [
  ['structures','Scales, sockets and spines',[['pine','late'],['sheoak','late'],['banksia','late'],['jackfruit','whole'],['chestnut','late'],['beech','late'],['lenga','late'],['rambutan','whole']]],
  ['interiors','From the wall to the seed',[['palm','long'],['baobab','long'],['pomegranate','across'],['mango','long'],['money','late'],['bottle','late'],['kapok','late'],['cashew','long']]]
]){
  const {c,save}=surface(1960,797)
  label(c,32,58,title,42,'#f8f4e2','Georgia')
  label(c,1660,53,'Fruitly    /    Before and after',19,lime)
  for(const [j,[key,s]] of examples.entries()){
    const x=32+j%4*478,y=100+Math.floor(j/4)*346
    line(c,x,y-10,462)
    label(c,x+3,y+25,byKey.get(key).name,23)
    label(c,x+3,y+51,s==='late'?'Before release':names[s],16,soft)
    for(const [i,folder] of [before,after].entries()){
      c.drawImage(await photos(folder,key,s),x+i*230,y+64,226,226)
      label(c,x+77+i*230,y+314,i?'After':'Before',16,i?lime:soft)
    }
  }
  save(file)
}
if([before,after].every(dir=>existsSync(resolve(dir,'timings.json')))){
  const readTimes=dir=>JSON.parse(readFileSync(resolve(dir,'timings.json'),'utf8'))
  const prior=readTimes(before),now=readTimes(after)
  const inputs=rows=>rows.map(({key,id,width})=>({key,id,width}))
  assert.deepEqual(inputs(now),inputs(prior))
  const results=inputs(now).map((input,i)=>{
    const metrics=({rotate,play,cut})=>({rotate,play,cut})
    return {...input,before:metrics(prior[i]),after:metrics(now[i])}
  })
  const report={
    browser:'Desktop Chrome, local development builds, 1440 × 900 and 390 × 844 CSS pixels',
    sample:'42 frames following 6 warmup frames per action. Times in milliseconds at the 95th percentile.',
    actions:'Pointer rotation, late development slider sweep and longitudinal section depth sweep.',
    metrics:'drawP95 measures input dispatch through gl.finish(). frameP95 measures intervals between animation frame timestamps.',
    results
  }
  writeFileSync(resolve(out,'texture-performance.json'),JSON.stringify(report,null,2)+'\n')
}
