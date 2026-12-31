import {factCallout} from './factCallout.js'
import {revealCurrentCard} from './atlasScroll.js'
import {fruitTime,fruitSeason} from './engine/traits.js'
import {releaseAt,releaseProgress} from './engine/dispersal.js'
import {clamp} from './engine/tree.js'
import {leafForm} from './engine/expansion/forms.js'
import {supportsStudy,studyStage} from './engine/fruitly/eligible.js'
import './style.css'
import {atlasEntry,coordinates,normalize,statusLabel} from './geography.js'
import type {botanicalGlobe} from './globe.js'
import { hasFlight, isConifer, enclosedFlowers, catalog, cultivarsFor, generateTree, releaseStage, fruitDevelopment, bloomTransition, replayParent, replayTiming, type Lifecycle, type ReplayTiming, reproductiveState, fullLeaf, shedsLeaves, seasonTransition, seasonStops, seasonIndex, seasonName, measure, specimenAttribution, toJSON, toCSV, type Model, type Specimen, type Species } from './engine/index.js'
import { createTreeRenderer, lights, type DrawOptions, type Lighting, type Setting, type TreeRenderer } from './render/index.js'
import { surfaces } from './render/bark.js'
import { shootStudy } from './render/shoot.js'
import { icon } from './icons.js'
import { advanceGrowth, floweringStage, seasonForStudy, playbackProgress, playbackSeconds, stageTransition } from './lifecycle.js'
import { growthNote } from './narrative.js'

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const app=$('app'),panel=$('panel'),canvas=$<HTMLCanvasElement>('tree'),range=$<HTMLInputElement>('growth')
const timeline=$('timeline')
const compactScreen=matchMedia('(max-width: 760px), (max-height: 560px)')
const mobile=()=>compactScreen.matches
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const dispersalPacing='cinematic'
const args=new URLSearchParams(location.search)
const two=(x:number)=>String(x).padStart(2,'0')
const fmt=(n:number|null,precision=1)=>n==null?'—':n.toFixed(precision)
const number=(n:number)=>n.toLocaleString('en-US')
const bind=(id:string,fn:()=>void)=>$(id).onclick=fn
const initialSeason=Number(args.get('season'))
let season:number|undefined=args.has('season')&&initialSeason>=0&&initialSeason<1?initialSeason:undefined
let lifecycle:Lifecycle|undefined
let flight:number|undefined
let replay:ReplayTiming|undefined,elapsedReplay=0
// A bird carries these seeds to a cache or branch fork offscreen. There is
// no ballistic trajectory or impact between those two views.
const carriedSeconds=4.6
const carried=()=>flight!==undefined&&!!s.origin.deposited
const mayRelease=()=>hasFlight(model.species.origin)||!!model.species.origin.deposited
type Study='bloom'|'fruit'|'bark'
let study:Study|undefined,tracking=false
type Pose=ReturnType<typeof cameraPose>
let focusTravel:(NonNullable<DrawOptions['focusTravel']>&{duration:number,playback?:boolean})|undefined
let pinned:{shift:number,lift:number}|undefined, beforeStudy:Pose|undefined
let heldRenewal:DrawOptions['renewal']
let turn:DrawOptions['speciesTurn']
let cycling=false
let followBloom=false
type StageTravel=ReturnType<typeof stageTransition>&{elapsed:number}
let stageTravel:StageTravel|undefined
let transition:(ReturnType<typeof seasonTransition>&{renewal?:(ms:number)=>DrawOptions['renewal']})|undefined,transitionTime=0
function stopTransition(finish=false){
  if(transition&&finish)season=transition.to
  transition=undefined
}
const speeds=[1,2,4,.5]
let speed=0, windTime=0,playing=false
let index=Math.max(0,catalog.findIndex(p=>p.id===args.get('species')))
let seed=args.has('seed')?Number(args.get('seed'))>>>0:42
let maturity=args.has('t')?Math.max(0,Math.min(1,Number(args.get('t'))||0)):1
let setting:Setting=args.get('setting')==='habitat'?'habitat':'terrarium'
let terrariumMode:NonNullable<DrawOptions['terrariumMode']>=args.get('theme')==='light'?'light':'dark'
const presets:Record<Setting,Lighting>={terrarium:'studio',habitat:'golden-hour'}
let explicitLight=Object.hasOwn(lights,args.get('light')||'')
let lighting:Lighting=explicitLight?args.get('light') as Lighting:presets[setting]
let azimuth=lights[lighting].angle,selected=-1,open=''
let r:TreeRenderer,model:Model,s:Specimen
let breeze=!reduce.matches,contacts=1
let disposeDetail:ReturnType<typeof shootStudy>|undefined,detailPhase:boolean|undefined
let last=0, anim=0, exportBusy=false, toast=0, lastAction=0,dirty=true,idleFrame=false
let panelShift=0,panelLift=0,frameBudget=0,frames=0,quality=1, lastStats=-1
const show=(id:string,content:string)=>{if($(id).innerHTML!==content)$(id).innerHTML=content}
function setText(el:Element,text:string){
  if(el.textContent!==text)el.textContent=text
}
const notice=(msg:string,ms=3200)=>{
  $('notice').hidden=false;$('notice').textContent=msg
  clearTimeout(toast);if(ms)toast=window.setTimeout(()=>$('notice').hidden=true,ms)
}
// Inspect and Seasons can pause growth or preview a stage without starting a lifecycle.
function showTimeline(visible:boolean){
  timeline.hidden=!visible
  const dual=!!model.species.rootOrigin
  $('lifecycle').hidden=visible
  $('lifecycle').querySelector('span')!.textContent=dual?'Seed lifecycle':'Play lifecycle'
  $('lifecycle').title=(dual?'Seed lifecycle':'Play lifecycle')+' (Space)'
  $('rootLifecycle').hidden=visible||!dual
  $('chooseLifecycle').hidden=!dual
}
function setPlay(v:boolean,stage?:StageTravel) {
  // Pause retains the destination. A scrub or another study releases it.
  if(stageTravel&&!stage&&focusTravel?.playback&&!focusTravel.rootParent)focusTravel.playback=false
  stageTravel=stage
  if(v){
    turn=undefined;cycling=false;stopTransition(true);last=0
    if(focusTravel&&(stage||focusTravel.rootParent))focusTravel.playback=true
  }
  playing=v
  const label=v||cycling?'Pause':maturity>=1&&flight===undefined&&!stageTravel?'Replay':'Play'
  $('play').title=label+(cycling?' seasons':' growth')+' (Space)'
  $('play').setAttribute('aria-label',label+(cycling?' seasons':' growth'))
  $('play').innerHTML=icon(label.toLowerCase(),21)
  dirty=true
}
function cultivarName(p:Species){
  return cultivarsFor(p.form).find(v=>v.key===p.treeVariety)?.name
}
function choose(i:number,{phase,keepStage=false,direction=0,variety}:{phase?:number;keepStage?:boolean;direction?:-1|0|1;variety?:string}={}){
  turn=model&&!reduce.matches&&flight===undefined?{direction,progress:0}:undefined
  focusTravel=undefined
  if(tracking)pinned=undefined
  endFlight()
  stopTransition(true)
  if(phase!==undefined)season=phase
  else if(model&&i!==index)season=undefined
  cycling=false
  if(!keepStage){
    maturity=1
    followBloom=false
    lifecycle=undefined
  }
  index=(i+catalog.length)%catalog.length
  const p=catalog[index]
  const initial=!model
  releaseFruit()
  if(initial&&args.get('onTree')==='1')transfer=new URLSearchParams(args)
  if(initial&&p.rootOrigin&&(args.get('view')==='root'||args.get('lifecycle')==='root')&&!args.has('flight')){
    lifecycle='root'
    if(!args.has('t'))maturity=0
  }
  // Legacy Fruitly links use 'variety' for a single fruit on a species
  // tree. Only an explicit treeVariety applies cultivar traits to its crown.
  const key=initial?args.get('treeVariety'):variety
  const treeVariety=cultivarsFor(p.form).find(v=>v.key===key)?.key
  if(key&&!treeVariety)notice('Unknown variety for '+p.name+'. Showing the species.')
  model=generateTree({species:p.id,seed,treeVariety})
  const name=cultivarName(model.species)
  showTimeline(keepStage&&(initial?maturity<1:!timeline.hidden))
  s=model.sample({maturity,season,lifecycle})
  selected=-1
  windTime=0;lastStats=-1;last=0
  const title=document.querySelector('h1')!
  title.textContent=p.name
  title.classList.toggle('long',p.name.length>18)
  $('latin').textContent=p.scientific+(name?' ‘'+name+'’':'')
  if(!initial)updateTreeLink()
  show('index',two(index+1)+' <span>/ '+catalog.length+'</span>')
  show('region',icon('pin',14)+p.region)
  $('seedValue').textContent=String(seed)
  if(open==='inspect'){
    const retain=keepStage?study:undefined
    // Replace just the specimen study. Keep the pane mounted, its reserved
    // camera space, the scale and keyboard focus on the navigation button.
    clearInspection()
    inspector(retain,retain?season:undefined)
    return
  }
  close()
  setPlay(keepStage&&playing)
  updateTimeline(true)
}
function stepSpecies(direction:-1|1){
  choose(index+direction,{direction})
}
function endFlight(){
  if(flight===undefined)return
  flight=undefined;replay=undefined;dirty=true;lastStats=-1
  app.classList.remove('flying')
  for(const id of ['inspect','export','plus','minus','seed'])$<HTMLButtonElement>(id).disabled=false
  updateTimeline(true)
}
function beginFlight(fromView=false){
  const first=timeline.hidden
  const origin=lifecycle==='root'?model.species.rootOrigin??model.species.origin:model.species.origin
  const root=fromView&&origin.route==='sucker'&&!reduce.matches&&s.active>0
    ?{...cameraPose(),rootParent:s,progress:0,duration:2700}:undefined
  close(true)
  cycling=false
  showTimeline(true)
  followBloom=true
  if(first||origin.route==='sucker')pinned=undefined
  focusTravel=undefined
  selected=-1
  if(reduce.matches||!hasFlight(origin)&&!origin.deposited){
    stopTransition(true)
    maturity=0
    s=model.sample({maturity,season,lifecycle})
    if(!pinned)r.reset()
    if(root)focusTravel=root
    if(!fromView)setPlay(false)
    updateTimeline(true)
    return
  }
  // A seasonal preview may have left the parent tree at an earlier stage.
  maturity=1
  stopTransition(true)
  s=model.sample({maturity,season,lifecycle})
  replay=origin.deposited?undefined:replayTiming(s,dispersalPacing)
  void prepareFruit()
  elapsedReplay=0;flight=0
  app.classList.add('flying')
  for(const id of ['inspect','export','plus','minus','seed'])$<HTMLButtonElement>(id).disabled=true
  updateTimeline(true)
}
function playLifecycle(route?:Lifecycle){
  lifecycle=route
  beginFlight(true)
  setPlay(true)
}
// Return to the same specimen and seed so both starting points can be
// compared without navigating away or regenerating the crown.
function chooseLifecycle(){
  close()
  const overview=maturity===1&&flight===undefined&&!focusTravel
  endFlight()
  stopTransition(true)
  followBloom=false;cycling=false;lifecycle=undefined;focusTravel=undefined
  maturity=1
  s=model.sample({maturity,season})
  if(!overview){pinned=undefined;r.reset()}
  setPlay(false)
  showTimeline(false)
  updateTimeline(true)
  $('lifecycle').focus({preventScroll:true})
}
function togglePlay(){
  if(stageTravel)return setPlay(!playing,stageTravel)
  if(cycling){cycling=false;setPlay(false);updateTimeline();return}
  if(timeline.hidden)return playLifecycle()
  if(maturity>=1&&flight===undefined)return playLifecycle(lifecycle)
  if(open==='season')close()
  if(!playing&&pinned&&maturity===0&&s.origin.route==='sucker'){
    pinned=undefined
    travel(950)
  }
  setPlay(!playing)
}
function updateTimeline(force=false){
  const release=flight===undefined?null:replay?releaseStage(s,flight,replay):
    flight<.81?{label:'Release',note:s.origin.deposited==='cache'?'A nutcracker takes a seed from the cone.':'A bird eats the fig and carries its seeds away.'}:
      s.origin.deposited==='cache'?{label:'Cache',note:'A buried seed remains in the bird’s cache.'}:{label:'Branch fork',note:'The bird deposits a seed in a fork of another tree.'}
  const fraction=release?elapsedReplay/(replay?.duration??carriedSeconds):maturity
  range.value=String(Math.round(fraction*1000))
  range.setAttribute('aria-label',release?'Dispersal stage':'Growth stage')
  const bloom=followBloom&&!release?floweringStage(model.species,maturity):undefined
  const label=release?.label??bloom?.label??s.seedling.stage
  const pct=release?'':Math.round(maturity*100)+'%'
  const note=$('stageNote')
  const example=release&&fruitModels?.preview.substituted?'Seeded example · ':''
  const detail=timeline.hidden?'':example+(release?.note??growthNote(model.species,label))
  if(note.textContent!==detail){
    note.textContent=detail
    note.hidden=!detail
  }
  range.style.setProperty('--value',String(fraction*100)+'%')
  if(study)updateStudy()
  range.setAttribute('aria-valuetext',label+' '+pct)
  setText($('stage'),label)
  setText($('percentage'),pct)
  if(open==='season'&&maturity<.152)close()
  const auto=s.seasonName==='Evergreen'
  $('season').hidden=flight!==undefined||auto||maturity<.152
  $('season').dataset.step=String(seasonIndex(s.season))
  $('season').dataset.cycling=String(cycling)
  const stageLabel=s.reproduction?.label==='Juvenile'&&['Fruit set','Ripe fruit','Bloom','Rest'].includes(s.seasonName)?'Seasons':s.seasonName
  $('season').setAttribute('aria-label',stageLabel==='Seasons'?stageLabel:'Seasons · '+stageLabel)
  setText($('seasonName'),stageLabel)
  if(open==='season')refreshSeasons()
  const route=fruitModels?.preview.route
  const shell=!!release&&(carried()?flight!<.81:route?.when==='ground'?releaseProgress(route,flight!,replay!)<.67:
    route?.when==='tree'?flight!<releaseAt:!!replay?.carrier)
  const statsKey=release?shell?-2:-3:Math.floor(maturity*1000)
  if(lastStats===statsKey&&!force)return
  lastStats=statsKey
  const size=(v:number):string[]=>v<.01?[fmt(1000*v,1),'mm']:v<1?[fmt(100*v,1),'cm']:[fmt(v),'m']
  // During dispersal the specimen is still the parent. Measure the
  // seed, fruit or propagule in the foreground and its release point.
  const {form}=model.species,origin=s.origin
  const lengthLabel=release&&route?.unit==='Winged fruit'?'Winged fruit':origin.kind==='float'||origin.kind==='twin'?'Fruit length':origin.route==='sucker'?'Bud depth':origin.route==='propagule'?'Propagule length':
    origin.kind==='acorn'?'Acorn length':origin.kind==='husk'||shell&&form!=='ginkgo'?(model.species.display?.bloom==='cone'?'Cone length':'Fruit length'):release&&route?.unit==='Pit'?'Pit length':'Seed length'
  const v=fruitModels?.preview.seeded?.v
  const housing=replay?.carrier?.fruitLength??(v?v.width*v.aspect*.001:model.species.display?.fruitLength)
  const fields=release?
    [[lengthLabel,...size((shell||route?.unit==='Winged fruit')&&housing?housing:s.seedling.length)],...(replay?[['Release height',...size(replay.releaseHeight)]]:[])]:
    [maturity<.038||s.height===0?[lengthLabel,...size(s.seedling.length)]:['Height',...size(s.height)]]
  if(!release&&s.spread>=.012)fields.push(['Crown',...size(s.spread)],['DBH',s.dbh?fmt(s.dbh*100,1):'—',s.dbh?'cm':''])
  setText($('mobileSize'),fields[0].slice(1).join(' '))
  // Keep each measurement's contrast while its value changes during growth.
  const stats=$('stats')
  while(stats.childElementCount>fields.length)stats.lastElementChild!.remove()
  fields.forEach(([key,value,unit],i)=>{
    let field=stats.children[i]
    if(!field){
      field=stats.appendChild(document.createElement('div'))
      field.innerHTML='<small></small><strong> <span></span></strong>'
    }
    setText(field.firstElementChild!,key)
    const reading=field.lastElementChild!
    if(reading.firstChild!.nodeValue!==value+' ')reading.firstChild!.nodeValue=value+' '
    setText(reading.lastElementChild!,unit)
  })
  if(open==='inspect'){updateInspector();refreshDetail()}
}
function cameraPose(){
  return {eye:r.camera.position.clone(),target:r.orbit!.target.clone()}
}
function travel(duration:number,to?:Pose,from=cameraPose()){
  focusTravel={...from,to,duration,progress:reduce.matches?1:0}
  dirty=true
}
function pinView(){
  if(stageTravel){setPlay(false);updateInspector()}
  turn=undefined;tracking=false;focusTravel=undefined;beforeStudy=undefined
  // The projection offset is part of the chosen composition too.
  pinned={shift:panelShift,lift:panelLift}
  dirty=true;lastAction=performance.now()
}
function reset(){
  const from=cameraPose()
  if(stageTravel){setPlay(false);updateInspector()}
  turn=undefined;leaveStudy();pinned=undefined
  if(flight!==undefined){endFlight();maturity=0;setPlay(false)}
  r.reset()
  travel(1250,undefined,from)
}
function refreshSetting(){
  app.dataset.setting=setting
  app.dataset.theme=setting==='terrarium'?terrariumMode:'dark'
  $('appearance').hidden=setting!=='terrarium'
  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!.content=app.dataset.theme==='light'?'#e6eae1':setting==='terrarium'?'#070b0d':'#253434'
  for(const id of ['terrarium','habitat'])$(id).setAttribute('aria-pressed',String(id===setting))
  for(const mode of ['light','dark'])$(mode+'Mode').setAttribute('aria-pressed',String(mode===terrariumMode))
}
function updateQuery(key:string,value:string){
  const url=new URL(location.href)
  url.searchParams.set(key,value)
  history.replaceState(history.state,'',url)
}
// Changing the individual invalidates the old branch, cohort, cuts and
// Studio replay. Preserve the selected tree in a directly shareable link.
function updateTreeLink(){
  const url=new URL(location.href)
  const q=new URLSearchParams({species:model.species.id,seed:String(seed),setting,theme:terrariumMode})
  if(url.searchParams.has('treely'))q.set('treely','1')
  if(explicitLight)q.set('light',lighting)
  if(maturity!==1)q.set('t',String(maturity))
  if(season!==undefined)q.set('season',String(season))
  if(lifecycle)q.set('lifecycle',lifecycle)
  if(model.treeVariety)q.set('treeVariety',model.treeVariety)
  url.search=q.toString()
  history.replaceState(history.state,'',url)
}
function changeMode(value:typeof terrariumMode){
  if(value===terrariumMode)return
  terrariumMode=value
  refreshSetting()
  updateQuery('theme',terrariumMode)
  dirty=true
}

// The camera can move from an ivory backdrop into dark soil. Sample a small
// copy of the scene only when the view changes, never for the breeze alone.
const preview=document.createElement('canvas')
preview.width=96;preview.height=54
let labelTimer=0,lastSample=0
function updateLabels(){
  labelTimer=0
  if(app.dataset.theme!=='light'||document.hidden||app.classList.contains('cinema'))return
  lastSample=performance.now()
  const ctx=preview.getContext('2d',{willReadFrequently:true})!
  const {width:w,height:h}=preview
  ctx.drawImage(canvas,0,0,w,h)
  const pixels=ctx.getImageData(0,0,w,h).data
  const sx=w/canvas.clientWidth,sy=h/canvas.clientHeight
  const labels=document.querySelectorAll('.brand,#atlas,#index,#mobileSize,h1,#latin,#region,#stats>div,#stageNote,#stageInfo,#track,#speed')
  const bounds=Array.from(labels,label=>label.getBoundingClientRect())
  labels.forEach((label,i)=>{
    const {left,top,right,bottom,width}=bounds[i]
    if(!width)return
    let dark=0,total=0
    for(let y=Math.max(0,Math.floor(top*sy));y<Math.min(h,bottom*sy);y++){
      for(let x=Math.max(0,Math.floor(left*sx));x<Math.min(w,right*sx);x++){
        const k=4*(x+y*w)
        if(.2126*pixels[k]+.7152*pixels[k+1]+.0722*pixels[k+2]<142)dark++
        total++
      }
    }
    // Keep each caption a single colour and avoid toggling at the boundary.
    label.classList.toggle('on-dark',dark>total*(label.classList.contains('on-dark')?.16:.28))
  })
}
function changeSetting(value:Setting){
  if(value===setting)return
  turn=undefined
  // A saved orbit belongs to the previous environment. Keep the active
  // study, then return to the new overview when the study closes.
  beforeStudy=undefined
  if(flight===undefined){pinned=undefined;focusTravel=undefined}
  setting=value
  if(!explicitLight){
    lighting=presets[setting];azimuth=lights[lighting].angle
    refreshLight()
  }
  refreshSetting()
  updateQuery('setting',setting)
  dirty=true;lastAction=performance.now()
}
function refreshLight(){
  $('lighting').innerHTML=icon(lighting,19)+'<span>'+lights[lighting].name+'</span>'+icon('down',14)
  $('lighting').title=lights[lighting].name
  dirty=true
}
function clearInspection(restore=false){
  if(stageTravel)setPlay(false)
  leaveStudy(restore)
  selected=-1
  disposeDetail?.()
  disposeDetail=undefined
  detailPhase=undefined
}
let globe:ReturnType<typeof botanicalGlobe>|undefined
let thumbnails:IntersectionObserver|undefined
let atlasEntries:ReturnType<typeof atlasEntry>[]|undefined
function close(keepLayers=false){
  if(open==='atlas'){
    thumbnails?.disconnect();thumbnails=undefined
    globe?.dispose();globe=undefined;last=0;dirty=true
  }
  if(!keepLayers&&open==='export')dirty=true
  if(open==='inspect'){
    if(tracking&&keepLayers)pinView()
    clearInspection(!keepLayers)
    $('metric').hidden=true;dirty=true
  }
  if(open==='season'){window.clearTimeout(studyTimer);dirty=true}
  if(open)$(open).setAttribute('aria-expanded','false')
  open=''
  panel.hidden=true;panel.innerHTML=''
}
function menu(id:string,title:string,html:string,heading='<h2>'+title+'</h2>'){
  open=id
  panel.dataset.kind=id
  panel.setAttribute('aria-label',title)
  $(id).setAttribute('aria-expanded','true')
  panel.innerHTML='<div class="panel-head">'+heading+'<button id="close" aria-label="Close" class="circle">'+icon('close')+'</button></div>'+html
  bind('close',()=>{close();$(id).focus()})
  panel.hidden=false;panel.scrollTop=0
}
function atlas(bloom=false){
  const filters=[
    {label:'All species',symbol:'grid',match:()=>true},
    {label:'Flowers & fruit',symbol:'flower',match:(p:Species)=>p.display&&p.display.bloom!=='cone'},
    {label:'Seasonal foliage',symbol:'leaf',match:(p:Species)=>shedsLeaves(p.form)},
    {label:'Evergreens',symbol:'evergreen',match:(p:Species)=>!shedsLeaves(p.form)},
    {label:'Island endemics',symbol:'pin',match:(p:Species)=>p.islandEndemic},
    {label:'Houseplants',symbol:'case',match:(p:Species)=>p.houseplant},
    {label:'Conifers',symbol:'conifer',match:(p:Species)=>isConifer(p.family)}
  ]
  const controls=`<div class="atlas-header">
    <div class="atlas-view" role="group" aria-label="Species view">
      <button id="gridView" aria-pressed="true" aria-controls="cards">${icon('grid',15)}Grid</button>
      <button id="globeView" aria-pressed="false" aria-controls="globe">${icon('globe',16)}Globe</button>
    </div><label class="search">${icon('search')}<input type="search" autocomplete="off" id="search" aria-label="Search species and varieties" placeholder="${mobile()?'Search':'Search tree, variety, family or region'}"></label></div>
    <div class="atlas-filters" role="toolbar" aria-label="Filter species">
      ${filters.map(f=>`<button aria-controls="cards globe">${icon(f.symbol,16)}${f.label}</button>`).join('')}
      <span id="resultCount" class="mono" role="status"></span>
    </div>`
  menu('atlas','Species atlas',`<div id="cards">${catalog.map((p,i)=>`<button class="card" aria-current="${i===index}" title="${p.scientific}">
      <span class="thumb"><img decoding="async" alt="" data-src="./atlas/${p.id}.webp"></span><span>${p.name}<small></small></span></button>`).join('')}
      <p hidden id="empty" role="status">No trees match this search.</p></div><div id="globe" hidden></div>`,controls)
  const q=$<HTMLInputElement>('search')
  const buttons=[...panel.querySelectorAll<HTMLButtonElement>('.atlas-filters button')]
  let filter=0
  const cards=[...panel.querySelectorAll<HTMLButtonElement>('.card')]
  cards.forEach((card,i)=>card.onclick=()=>choose(i,{phase:filter===1?seasonStops[0]:fullLeaf,variety:card.dataset.cultivar}))
  // Native lazy loading reached several screens beyond this scrolling panel.
  // Fetch the visible rows and a little ahead of scrolling, even after a filter.
  const nearby=new Set<HTMLImageElement>()
  const images=cards.map(card=>card.querySelector('img')!)
  const load=(img:HTMLImageElement)=>{
    if(img.getAttribute('src')!==img.dataset.src)img.src=img.dataset.src!
  }
  thumbnails=new IntersectionObserver(changes=>{
    for(const change of changes){
      const img=change.target as HTMLImageElement
      if(change.isIntersecting&&img.isConnected){nearby.add(img);load(img)}
      else nearby.delete(img)
    }
  },{root:panel,rootMargin:'200px 0px'})
  for(const img of images)thumbnails.observe(img)
  const captions=cards.map(card=>card.querySelector('small')!)
  const entries=atlasEntries??=catalog.map(atlasEntry)
  const map=$('globe'),grid=$('cards')
  let shown:number[]=[]
  function search(){
    const query=normalize(q.value)
    const collection=filters[filter],words=query.split(' ')
    const exact:number[]=[]
    shown=[]
    let count=0
    cards.forEach((card,i)=>{
      const match=collection.match(catalog[i])?entries[i](words):undefined
      const hidden=!match
      if(card.hidden!==hidden)card.hidden=hidden
      if(!match)return
      if(match.exact)exact.push(i)
      else shown.push(i)
      card.classList.toggle('exact',match.exact)
      count+=match.count
      if(match.key!==card.dataset.cultivar){
        if(match.key)card.dataset.cultivar=match.key
        else delete card.dataset.cultivar
      }
      const caption=match.name??(match.count?match.count+(match.count===1?' variety':' varieties'):'')
      setText(captions[i],caption)
    })
    shown.unshift(...exact)
    $('empty').hidden=shown.length!==0
    const total=!query&&!filter?(shown.length+count)+' entries · ':''
    $('resultCount').textContent=total+shown.length+' species · '+count+(count===1?' variety':' varieties')
    globe?.filter(shown,!!query)
    panel.scrollTop=0
  }
  function applyFilter(next:number){
    const changeBloom=(filter===1)!==(next===1)
    filter=next
    buttons.forEach((button,i)=>{
      button.setAttribute('aria-pressed',String(i===filter))
      button.tabIndex=i===filter?0:-1
    })
    search()
    if(changeBloom)images.forEach((img,i)=>{
      if(!filters[1].match(catalog[i]))return
      img.dataset.src='./atlas/'+catalog[i].id+(filter===1?'-bloom':'')+'.webp'
      if(nearby.has(img)&&!cards[i].hidden)load(img)
    })
  }
  buttons.forEach((button,i)=>{
    button.onclick=()=>applyFilter(i)
    button.onkeydown=e=>{
      const n=buttons.length
      const next=e.key==='ArrowRight'?(i+1)%n:e.key==='ArrowLeft'?(i+n-1)%n:e.key==='Home'?0:e.key==='End'?n-1:-1
      if(next<0)return
      e.preventDefault();e.stopPropagation()
      applyFilter(next);buttons[next].focus()
    }
  })
  async function view(on:boolean){
    grid.hidden=on;map.hidden=!on
    $('gridView').setAttribute('aria-pressed',String(!on))
    $('globeView').setAttribute('aria-pressed',String(on))
    panel.scrollTop=0
    if(!on){globe?.dispose();globe=undefined;revealCurrentCard(panel);return}
    if(globe)return
    map.innerHTML='<p role="status">Loading globe…</p>'
    try{
      const {botanicalGlobe}=await import('./globe.js')
      if(!map.isConnected||map.hidden||globe)return
      globe=botanicalGlobe(map,index,i=>cards[i].click(),i=>cards[i].dataset.cultivar)
      globe.filter(shown,!!normalize(q.value))
    }catch(err){
      if(map.isConnected)map.innerHTML='<p role="alert">Globe unavailable. Choose Grid to browse the collection.</p>'
      console.error(err)
    }
  }
  bind('gridView',()=>view(false));bind('globeView',()=>view(true))
  q.oninput=search
  applyFilter(bloom?1:0)
  q.onkeydown=e=>{if(e.key==='Enter')cards[shown[0]]?.click()}
  if(!mobile())q.focus({preventScroll:true})
  revealCurrentCard(panel)
}
function lightMenu(){
  menu('lighting','Lighting',Object.entries(lights).map(([id,l])=>`<button class="row ${id===lighting?'active':''}" data-light="${id}">
    ${icon(id,20)}${l.name}${lighting===id?icon('check'):''}</button>`).join('')+
    `<div class="line"><label class="setting" for="angle">Sun direction <span class="mono" id="degrees">${azimuth}°</span></label>
    <input aria-label="Sun direction" type="range" min="-180" max="180" value="${azimuth}" id="angle" style="--value:${(azimuth+180)/3.6}%;margin:9px 0 14px"></div>`)
  panel.querySelectorAll<HTMLButtonElement>('[data-light]').forEach(b=>b.onclick=()=>{
    explicitLight=true;lighting=b.dataset.light as Lighting;azimuth=lights[lighting].angle;refreshLight();lightMenu()
  })
  const slider=$<HTMLInputElement>('angle')
  slider.oninput=()=>{
    explicitLight=true;azimuth=+slider.value;slider.style.setProperty('--value',(azimuth+180)/3.6+'%')
    $('degrees').textContent=azimuth+'°';dirty=true
  }
}
const checkpoints=[.29,.434,.58,.8,1]
let lastStudy=-1,studyTimer=0
function positionSeasons(){
  if(open!=='season')return
  const top=document.querySelector('header')!.getBoundingClientRect().bottom+14
  const bottom=$('season').getBoundingClientRect().top-12
  const space=Math.floor(bottom-top)
  const layout=space<312?'row':space<425?'compact':space<550?'grid':'full'
  panel.dataset.layout=layout
  panel.style.setProperty('--season-bottom',(app.clientHeight-bottom)+'px')
  panel.style.setProperty('--space',space+'px')
}
function refreshSeasons(){
  if(open!=='season')return
  $('studyStage').textContent=s.seedling.stage+' · '+Math.round(maturity*100)+'%'
  const i=seasonIndex(transition?.to??s.season)
  panel.querySelectorAll<HTMLButtonElement>('[data-season]').forEach((b,j)=>{
    b.setAttribute('aria-pressed',String(i===j))
    const display=model.species.display
    const sub=b.querySelector('small')
    if(sub&&display)sub.textContent=maturity>.55?reproductiveState(display,maturity,seasonStops[j])!.label:'Vegetative'
  })
  if($('displayNote'))$('displayNote').textContent=model.species.display?.kind==='none'?'Flowering is occasional. This tree produces no known fruit.':maturity<=.55?'Choose a later growth stage to see flowers and fruit.':'Compare bloom, fruit set and ripening. Timing and sizes are illustrative.'
  const label=cycling?'Pause seasons':'Cycle seasons'
  if($('cycle').textContent!==label)$('cycle').innerHTML=icon(cycling?'pause':'play',16)+label
  $<HTMLButtonElement>('older').disabled=maturity>=1
  $<HTMLButtonElement>('younger').disabled=maturity<=checkpoints[0]
  if(lastStudy===maturity)return
  window.clearTimeout(studyTimer)
  lastStudy=maturity
  // Scrubbing updates the full scene immediately. Rebuild the plates once
  // the cursor settles so comparing seasons doesn't stall the growth slider.
  studyTimer=window.setTimeout(()=>{
    if(open==='season'&&s.maturity===lastStudy)r.compareSeasons(seasonStops,[...panel.querySelectorAll('canvas')])
  },90)
}
function seasonMenu(){
  const p=model.species
  setPlay(false)
  lastStudy=-1
  menu('season','Seasons',`
    <div class="study-nav"><button id="younger" aria-label="Earlier growth stage">${icon('left',16)}</button>
    <span id="studyStage"></span><button id="older" aria-label="Later growth stage">${icon('right',16)}</button></div>
    <div class="season-grid">${seasonStops.map((v,i)=>`<button data-season="${i}" aria-pressed="false"><canvas aria-hidden="true" width="320" height="234"></canvas><span>${seasonName(p,v)}</span>${p.display&&p.display.bloom!=='cone'&&seasonName(p,v)!==reproductiveState(p.display,1,v)?.label?'<small></small>':''}</button>`).join('')}</div>
    <button id="cycle" class="primary pill"></button>
    ${p.display&&p.display.bloom!=='cone'?'<p class="note" id="displayNote"></p>':`<p class="note">${p.form==='brazil'?'Brazil nut trees can replace leaves while retaining part of the canopy.':'Cycle seasons at this size or use the arrows to compare growth stages.'}</p>`}`)
  const hold=(m:number,v:number)=>{
    stopTransition()
    followBloom=false
    cycling=false
    if(m!==maturity&&!pinned)travel(640)
    maturity=m;season=v
    s=model.sample({maturity,season,lifecycle})
    setPlay(false)
    updateTimeline(true)
  }
  const step=(d:number)=>{
    const t=checkpoints.filter(x=>d*(x-maturity)>.001)
    if(t.length)hold(d>0?t[0]:t[t.length-1],transition?.to??s.season)
  }
  bind('younger',()=>step(-1));bind('older',()=>step(1))
  bind('cycle',()=>{
    stopTransition()
    followBloom=false
    cycling=!cycling
    setPlay(false)
    season=s.season
    refreshSeasons()
    if(cycling&&mobile())close()
  })
  panel.querySelectorAll<HTMLButtonElement>('[data-season]').forEach((b,i)=>b.onclick=()=>{
    followBloom=false
    const next=seasonTransition(s.season,seasonStops[i])
    if(reduce.matches||!next.duration)hold(maturity,next.to)
    else {
      transition=next;transitionTime=0;cycling=false
      setPlay(false)
      refreshSeasons()
    }
    if(mobile())close()
  })
  refreshSeasons()
  positionSeasons()
}
function seedMenu(){
  menu('seed','Specimen seed',`<p>Use the same number to reproduce this tree.</p>
    <form id="seedForm"><label class="entry"><input aria-label="Seed number" id="number" required type="number" min="0" max="4294967295" step="1" value="${seed}"></label>
    <button class="primary pill">Apply</button></form>
    <button id="random" class="row">${icon('shuffle')}Random seed</button>`)
  function apply(n:number){seed=n;choose(index,{keepStage:true,variety:model.treeVariety})}
  $('seedForm').onsubmit=e=>{e.preventDefault();apply(+$<HTMLInputElement>('number').value)}
  bind('random',()=>apply(crypto.getRandomValues(new Uint32Array(1))[0]))
}
function sources(){
  const p=model.species
  const {tallo}=specimenAttribution(p)
  const donor=surfaces[p.form][0]
  const scaleNote=p.display?.kind==='none'?'The occasional flowers and leaves are enlarged for visibility.':!p.display?'Foliage is sampled and enlarged for display.':
    p.display.bloom==='cone'?'Foliage is enlarged for visibility. Cone sizes follow the species profile.':
    'Foliage and flowers are enlarged for visibility. Fruit sizes follow the species profile.'
  menu('sources','Sources',`<h3>${p.name} · ${p.family}</h3><p>${p.description}</p>
    <h3>${statusLabel[p.location.status]}</h3>
    <p>${p.location.label} · ${coordinates(p)} (approximate)</p>
    <a href="${p.location.source}" target="_blank" rel="noopener noreferrer">Range source ${icon('external',14)}</a>
    <h3>${p.origin.habitat}</h3><p>${p.origin.description}</p>
    ${p.rootOrigin?'<h3>Root lifecycle</h3><p>'+p.rootOrigin.description+'</p>':''}
    ${factCallout(p.funFact,true)}
    ${s.seasonName==='Evergreen'?'':'<p class="note">Compare seasons at a fixed growth stage to see changes in foliage. Timing and colors are estimates.</p>'}
    <span class="label">Botanical references</span>
    ${p.refs.map(([title,url],i)=>`${i===p.refs.length-4?'<span class="label">Data & methods</span>':''}<a href="${url}" target="_blank" rel="noopener noreferrer">${title} ${icon('external',16)}</a>`).join('')}
    <div class="line"><h3>${number(p.survey.n)} paired Tallo ${p.survey.n===1?'record':'records'}</h3>
    <p>${tallo.changes}</p>
    <a href="${tallo.licenseUrl}" target="_blank" rel="noopener noreferrer">Tallo license · ${tallo.license} ${icon('external',16)}</a></div>
    <div class="line"><h3>Bark reference</h3><a href="https://polyhaven.com/a/${donor}" target="_blank" rel="noopener noreferrer">Poly Haven · ${donor.replaceAll('_',' ')} ${icon('external',16)}</a><p class="note">Treely models the bark of each species as it grows. This CC0 scan supplies fine grain and may come from another species.</p></div>
    <details><summary>Model parameters</summary>${Object.entries(p.params).map(([key,d])=>`<div class="param"><b>${d.value} ${d.unit}</b>${key}<small>${d.evidence} · ${d.source}</small></div>`).join('')}</details>
    <p class="note line">Treely ${model.version} · Illustrative development. Stages carry no age estimate. Reported dimensions describe the generated skeleton. ${scaleNote}</p>
    <span class="label">Licenses</span>
    <a href="./LICENSE" download="Treely-license.txt">Software and artwork ${icon('export',16)}</a>
    <a href="./THIRD_PARTY_NOTICES.md" download>Third-party notices ${icon('export',16)}</a>`)
}
const hasCrop=()=>supportsStudy(model.species.form)
const coneStudy=(p:Species)=>p.display?p.display.bloom==='cone':isConifer(p.family)
// The flower faces out along the stalk. Incline the section toward the
// viewer until the growing fruit hangs vertically.
const shootSection=(position:number)=>({tilt:-50*Math.min(1,Math.max(0,(4-position)/2)),rotation:0,depth:0})
type TreeFruit=Awaited<ReturnType<typeof import('../Fruitly/canopy.js').treeFruit>>
let transfer:URLSearchParams|undefined
// Some parent trees have no reproductive timeline. Keep the Studio position
// (including a cone bud) until the visitor chooses a different stage.
let transferPosition:number|undefined
let fruitUnavailable=false,fruitModels:TreeFruit|undefined,pendingFruit:symbol|undefined,sectioned=false
const outgoingFruit:TreeFruit[]=[]
function clearFruit(){
  transferPosition=undefined
  sectioned=false
  if($('fruit-section'))$('fruit-section').hidden=true
}
// Closing the panel changes the controls, never the fruit. Release the
// surface cache only when its tree leaves the scene, after any dissolve.
function releaseFruit(){
  transfer=undefined
  pendingFruit=undefined
  if(fruitModels)outgoingFruit.push(fruitModels)
  fruitUnavailable=false;fruitModels=undefined
  clearFruit()
}
async function prepareFruit():Promise<void>{
  if(!hasCrop()||fruitModels||pendingFruit||fruitUnavailable)return
  const tree=model,request=pendingFruit=Symbol()
  try{
    const {treeFruit}=await import('../Fruitly/canopy.js')
    if(pendingFruit!==request)return
    const models=await treeFruit(tree,transfer)
    if(pendingFruit!==request){models.dispose();return}
    pendingFruit=undefined
    fruitModels=models
    sectioned=!!models.preview.studyCut
    if(flight!==undefined)updateTimeline(true)
    if(study)updateStudy()
    dirty=true
  }catch(error){
    if(pendingFruit!==request)return
    // Keep the original tree available if the archive cannot be loaded.
    // Avoid retrying on every frame. A new tree starts a fresh request.
    if(transfer){
      transfer=undefined;pendingFruit=undefined
      notice('This study could not be restored. Showing the tree’s default specimen.')
      return prepareFruit()
    }
    pendingFruit=undefined;fruitUnavailable=true
    console.error(error);notice('The detailed specimen could not load. Showing the tree model.')
  }
}
function fruitPosition(at:number,renewal?:DrawOptions['renewal']){
  if(transferPosition!==undefined&&!renewal)return transferPosition
  if(!model.species.display||coneStudy(model.species))return 6
  if(renewal&&renewal.progress<=.5)at=renewal.from
  const phase=fruitDevelopment(model.species,at)
  return studyStage(phase.phase,at,phase.drupe,model.species.display)
}
function drawRelease(){
  const preview=fruitModels?.preview
  if(!preview?.route||flight===undefined)return
  if(carried())return flight<.81?preview.release(clamp((flight-.17)/.61)):undefined
  if(!replay||flight<.28)return
  return preview.release(releaseProgress(preview.route,flight,replay))
}
function drawFruit(dt:number,renewal?:DrawOptions['renewal']){
  if(s.maturity<=.55||!hasCrop())return
  if(!fruitModels){
    if(!pendingFruit)void prepareFruit()
    return
  }
  const {preview}=fruitModels
  const inspecting=study==='fruit'||study==='bloom'
  const parent=flight===undefined||!replay?s:replayParent(s,flight)
  const position=fruitPosition(parent.season,renewal)
  const visible=(transferPosition!==undefined||position>0&&(position>=3||preview.hasPetals))&&
    (!renewal||renewal.progress>.5||renewal.drop<1)
  const cut=inspecting&&sectioned&&!renewal?preview.studyCut??shootSection(position):undefined
  const elapsed=inspecting&&!reduce.matches?Math.max(1,Math.min(dt,100)):0
  const detail=visible?fruitModels.update(position,cut,elapsed,r.camera,canvas.height,inspecting&&tracking):undefined
  const button=$('fruit-section')
  if(button){
    const available=!!detail&&inspecting&&!renewal&&!preview.illustrative
    if(button.hidden===available)button.hidden=!available
    const pressed=String(available&&sectioned),busy=String(available&&preview.animating)
    if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed)
    if(button.getAttribute('aria-busy')!==busy)button.setAttribute('aria-busy',busy)
  }
  if(detail&&preview.animating)dirty=true
  return detail
}
function leaveStudy(restore=false){
  if(!study)return
  clearFruit()
  stopTransition()
  if(tracking&&restore)travel(1600,beforeStudy)
  else if(tracking)focusTravel=undefined
  study=undefined;tracking=false;beforeStudy=undefined;heldRenewal=undefined
  if($('fruitStudy'))$('fruitStudy').hidden=true
  panel.querySelectorAll('[data-focus]').forEach(btn=>btn.setAttribute('aria-pressed','false'))
}
function updateStudy(){
  panel.querySelectorAll<HTMLButtonElement>('[data-focus]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.focus===study)))
  if(!$('fruitStudy'))return
  if(!study||study==='bark'){$('fruitStudy').hidden=true;return}
  $('fruitStudy').hidden=false
  const phase=fruitDevelopment(model.species,s.season)
  const renewal=transition?.renewal?.(transitionTime)??heldRenewal
  const input=$<HTMLInputElement>('fruitTime')
  const at=fruitTime(model.species.display,renewal?.from??s.season)
  const fraction=clamp((at-.155)/.501)*(1-(renewal?.progress??0))
  input.value=String(Math.round(fraction*1000))
  input.style.setProperty('--value',fraction*100+'%')
  const position=fruitPosition(s.season,renewal)
  const fruitPreview=fruitModels?.preview
  const label=transferPosition!==undefined&&fruitPreview?fruitPreview.labels[Math.floor(transferPosition)]:
    coneStudy(model.species)?'Mature cone':!model.species.display?'Mature fruit':
    renewal?.phase??(position>=4&&phase.phase==='Fruit set'?fruitPreview?.labels[4]??'Expansion':phase.phase)
  input.setAttribute('aria-valuetext',label)
  show('fruitPhase',label)
  $('figKey')?.toggleAttribute('hidden',!!renewal||s.season>=.255)
  show('fruitNote',renewal?'The fruit falls away. In the next flowering season, a new bud opens on this shoot.':
    fruitPreview?.failed&&position===6?'This is a mature example. Open Fruitly to see why the selected specimen did not reach maturity.':
    model.treeVariety&&fruitPreview&&position===6?fruitPreview.note:
    !model.species.display?fruitPreview?.note??'':phase.note)
}
let cropOpen=false
async function openCrop(replay=false){
  if(cropOpen||!hasCrop())return
  cropOpen=true
  // A manual orbit stops camera tracking, but keeps the chosen specimen.
  const focused=!replay&&(study==='fruit'||study==='bloom')
  // A scrub can be followed by a click before the next animation frame.
  // Read the scrubbed season and freeze any in-flight close-up transition.
  const at=season??s.season
  if(focused)heldRenewal=transition?.renewal?.(transitionTime)??heldRenewal
  const position=focused?fruitPosition(at,heldRenewal):undefined
  const original=transfer&&new URLSearchParams(transfer)
  if(original&&!sectioned)original.delete('cut')
  const cut=position!==undefined&&sectioned&&!original?.has('cut')&&!$('fruit-section').hidden?shootSection(position):undefined
  cycling=false
  stopTransition()
  setPlay(false,stageTravel)
  const dialog=document.createElement('dialog')
  dialog.setAttribute('aria-label','Fruitly specimen studio')
  dialog.style.cssText='position:fixed;inset:0;border:0;padding:0;margin:0;width:100%;height:100%;max-height:none;max-width:none'
  const host=document.createElement('div')
  dialog.append(host)
  let closed=false
  const leave=()=>{
    if(closed)return
    closed=true
    dialog.close();dialog.remove()
    cropOpen=false;last=0;dirty=true
  }
  try{
    const {mount}=await import('../Fruitly/studio.js')
    // A lazy regional archive may still be loading when Escape is pressed.
    dialog.oncancel=e=>{e.preventDefault();leave()}
    document.body.append(dialog);dialog.showModal()
    const dispose=await mount(host,model,leave,position,replay,cut,original)
    if(!dialog.open){dispose();return}
    dialog.oncancel=e=>{e.preventDefault();dispose()}
    host.shadowRoot?.getElementById(position!==undefined&&position<6?'play':'back')?.focus({preventScroll:true})
  }catch(e){leave();console.error(e);notice('Unable to open the specimen studio.')}
}
function inspector(initial?:Study,atSeason?:number){
  stopTransition()
  cycling=false
  setPlay(false)
  const p=model.species
  const crop=hasCrop(),cone=coneStudy(p),scrub=p.display&&!cone&&p.display.kind!=='none'
  const subject=cone?'Cone':'Fruit'
  const choices=cultivarsFor(p.form),selection=choices.find(v=>v.key===p.treeVariety)
  const offspring=selection?.fertility==='seedless'?
    'This seedless variety is propagated by grafting. The seedling illustrates the parent species.':
    'The selected variety is the parent. A seedling can develop different traits.'
  const heading=`<div><h2>${p.name}</h2><em>${p.scientific}</em></div>`
  menu('inspect','Inspect '+p.name,`
    ${choices.length?`<label class="setting cultivar">Variety
      <select id="treeVariety"><option value="">Species default</option>
        ${choices.map(v=>`<option value="${v.key}" ${model.treeVariety===v.key?'selected':''}>${v.name}</option>`).join('')}
      </select>
    </label>`:''}
    <div class="shoot-study">
      <div id="shoot"></div>
      <span>${icon('orbit',16)}3D shoot</span>
    </div>
    <button id="breeze" class="pill" aria-pressed="${breeze}"></button>
    ${selection?`<section class="variety-note"><h3>${selection.name}</h3><p>${p.description}</p></section>`:''}
    ${factCallout(p.funFact)}
    <section><h3>How it starts</h3><p>${s.origin.description}</p>${selection?'<p class="note">'+offspring+'</p>':''}</section>
    ${s.origin.route==='sucker'?`<div class="choices" role="group" aria-label="Root sucker development">
      <button data-at="0">Root bud</button><button data-at=".055">Surface</button><button data-at=".124">Shoot</button><button data-at="1">Tree</button></div>`:''}
    ${p.origin.deposited||p.origin.kind==='float'?`<div class="choices" role="group" aria-label="Establishment">
      <button data-at="0">${p.origin.kind==='float'?'Drift':p.origin.deposited==='fork'?'Host fork':'Cache'}</button>
      <button data-at=".069">${p.origin.deposited==='fork'?'Aerial root':'Root'}</button><button data-at=".124">Shoot</button><button data-at="1">Tree</button></div>`:''}
    <section id="leafDetail"><h3>${p.leaf}</h3><p id="leafNotes"></p></section>
    <section id="closeups" class="line">
      <h3>Close-ups</h3>
      <div class="choices" role="group" aria-label="Close-ups">
        ${p.display&&!cone?'<button data-focus="bloom" aria-label="Bloom close-up">Bloom</button>':''}
        ${crop?`<button data-focus="fruit" aria-label="${subject} close-up">${subject}</button>`:''}
        <button data-focus="bark" id="barkDetail" aria-label="Bark close-up">Bark</button>
      </div>
      ${p.display||crop?`<div id="fruitStudy" hidden>
        <div class="stage-head"><strong id="fruitPhase"></strong>${scrub?'<span>Time-lapse</span>':''}</div>
        <input type="range" min="0" max="1000" id="fruitTime" aria-label="Reproductive stage" ${scrub?'':'hidden'}>
        ${enclosedFlowers(p.form)?`<svg id="figKey" role="img" viewBox="0 0 276 90" aria-label="Fig cutaway. A small ostiole leads to the cavity in the receptacle. Tiny flowers line its inner surface.">
          <circle cx="48" cy="45" r="38" fill="#748a41" stroke="#e8bd88" stroke-width="4"/>
          <circle cx="48" cy="45" r="28" fill="#493e25" stroke="#ed9484" stroke-width="10" stroke-dasharray="4 3"/>
          <circle cx="48" cy="78" r="5" fill="#773429" stroke="#e3ab86"/>
          <path d="M67 12H118 M75 45H118 M53 78H118" stroke="currentColor" fill="none" opacity=".76"/>
          <text x="125" y="17">Receptacle wall</text><text x="125" y="49">Enclosed flowers</text><text x="125" y="82">Ostiole</text>
        </svg>`:''}
        <p id="fruitNote" class="note"></p>
        ${crop?`<div class="fruit-actions">
          <button id="fruit-section" class="pill" aria-pressed="false" aria-busy="false" hidden>${icon('section',17)}Section</button>
          <button id="fruitly-open" class="pill primary" aria-haspopup="dialog">Inspect in Fruitly Studio ${icon('right',15)}</button>
        </div>`:''}
      </div>`:''}
    </section>
    ${p.origin.route==='propagule'?`<div class="choices" id="tidalSteps" role="group" aria-label="Mangrove establishment">
      <button data-at="0">Drift</button><button data-at=".102">Anchor</button><button data-at=".149">Leaves</button><button data-at="1">${p.form==='bruguieraGymnorhiza'?'Knees':'Stilts'}</button></div>
      <p class="note" id="waterNote"></p>`:''}
    <h3 class="line">Measurements</h3>
    <div id="metrics" class="panel-grid"></div>
    <p class="note">Crown spread is the mean horizontal span. DBH is stem diameter at 1.3 m.</p>
    <div id="branch" class="line"></div>
    <div class="line wide"><button class="pill" id="home">${icon('reset')}Recenter</button><button class="pill" id="read">${icon('sources')}Sources</button></div>`,heading)
  if(choices.length){
    const input=$<HTMLSelectElement>('treeVariety')
    input.onchange=()=>{
      choose(index,{keepStage:true,variety:input.value})
      $('treeVariety').focus()
    }
  }
  if(crop){
    bind('fruitly-open',()=>void openCrop())
    bind('fruit-section',()=>{
      sectioned=!sectioned
      if(sectioned&&!tracking){travel(420);tracking=true}
      dirty=true
    })
  }
  function refreshBreeze(){
    $('breeze').innerHTML=icon(breeze?'pause':'play',16)+(breeze?'Pause breeze':'Resume breeze')
    $('breeze').setAttribute('aria-pressed',String(breeze))
  }
  refreshBreeze()
  bind('breeze',()=>{breeze=!breeze;last=0;dirty=true;refreshBreeze()})
  panel.querySelectorAll<HTMLButtonElement>('[data-at]').forEach(b=>b.onclick=()=>{
    const to=Number(b.dataset.at)
    if(stageTravel?.to===to){
      if(!playing)setPlay(true,stageTravel)
      return
    }
    // Return from a close-up or a manual orbit before growing. When
    // already following the shoot, its live frame is the camera path.
    const reframe=!focusTravel?.playback&&(tracking||pinned||focusTravel||turn)
    leaveStudy()
    stopTransition()
    selected=-1;turn=undefined;pinned=undefined;cycling=false
    showTimeline(true)
    if(reduce.matches){
      focusTravel=undefined
      maturity=to
      s=model.sample({maturity,season,lifecycle})
      setPlay(false)
    }else{
      if(reframe)travel(1250)
      const path=stageTransition(maturity,to)
      if(path.duration||focusTravel)setPlay(true,{...path,elapsed:0})
      else setPlay(false)
    }
    updateTimeline(true)
  })
  function focusOn(next:Study,instant=false,at?:number){
    const previous=study
    if(next===previous&&tracking&&(transition||focusTravel))return
    if(!instant)transferPosition=undefined
    turn=undefined
    heldRenewal=next==='bark'?transition?.renewal?.(transitionTime)??heldRenewal:undefined
    stopTransition();setPlay(false)
    selected=-1
    // Switching to or from the trunk moves only the camera. A user orbit
    // interrupts the travel and becomes the origin of the next move.
    if(!tracking)beforeStudy=pinned?cameraPose():undefined
    if(instant||reduce.matches)focusTravel=undefined
    else if(!tracking||previous==='bark'||next==='bark')travel(2100)
    study=next
    tracking=true
    if(study==='bark'){
      clearFruit()
      updateStudy();updateInspector()
      return
    }
    void prepareFruit()
    followBloom=false
    const to=at??(study==='bloom'?seasonStops[0]:seasonForStudy(model.species,6))
    const from=s.season
    transitionTime=0
    if(!reduce.matches&&previous==='fruit'&&study==='bloom'&&from>=.277&&from<=.656){
      transition=bloomTransition(from)
    }else if(focusTravel&&maturity===1&&Math.abs(from-to)>.001){
      // Let the canopy change while it is still wide in the frame.
      const phase=seasonTransition(from,to)
      const duration=1100
      transition={duration,to,at:ms=>phase.at(ms/duration*phase.duration)}
    }else if(!reduce.matches&&previous&&previous!=='bark'&&from>=.155&&from<=.656&&Math.abs(to-from)>.001){
      const duration=Math.max(650,6800*Math.abs(to-from)/.501)
      transition={duration,to,at:ms=>from+(to-from)*Math.min(1,ms/duration)}
    }else season=to
    maturity=1
    s=model.sample({maturity,season,lifecycle})
    updateTimeline(true)
    $('closeups').scrollIntoView({block:'nearest'})
  }
  panel.querySelectorAll<HTMLButtonElement>('[data-focus]').forEach(b=>{
    b.onclick=()=>focusOn(b.dataset.focus as Study)
  })
  if(scrub)$<HTMLInputElement>('fruitTime').oninput=()=>{
    transferPosition=undefined
    followBloom=false;heldRenewal=undefined
    stopTransition()
    if(!tracking){
      beforeStudy=pinned?cameraPose():undefined
      travel(1200)
    }
    const n=+$<HTMLInputElement>('fruitTime').value/1000
    season=fruitSeason(model.species.display,.155+n*.501)
    study=n===0?'bloom':'fruit';tracking=true;dirty=true
  }
  $('metric').hidden=false
  bind('home',reset);bind('read',()=>$('sources').click())
  updateTimeline(true)
  if(initial&&panel.querySelector(`[data-focus="${initial}"]:enabled`))focusOn(initial,true,atSeason)
}
function refreshDetail(){
  const p=model.species,form=leafForm(p.form)
  const juvenile=['mountainAsh','euphrates','bottle','blackwood','pine','gum','horoeka'].includes(form)&&maturity<.5
  if(detailPhase===juvenile)return
  disposeDetail?.()
  detailPhase=juvenile
  const view=document.createElement('canvas')
  view.id='leafPreview'
  view.setAttribute('aria-label',(cultivarName(p)??p.name)+' 3D shoot. Drag to rotate, scroll or pinch to zoom.')
  view.title='Drag to rotate · Scroll or pinch to zoom'
  $('shoot').replaceChildren(view)
  disposeDetail=shootStudy(view,p,juvenile,seed,mobile())
  const unit=p.leafWidth<.01?'mm':'cm',scale=unit==='mm'?1000:100
  const dims=[p.leafLength,p.leafWidth].map(n=>Number((n*scale).toFixed(1))).join(' × ')+' '+unit
  $('leafDetail').querySelector('h3')!.textContent=juvenile?(form==='mountainAsh'?'Broad juvenile leaves':form==='euphrates'?'Narrow juvenile blades':form==='bottle'?'Divided juvenile leaves':form==='blackwood'?'Feathery juvenile leaves':form==='horoeka'?'Descending juvenile blades':form==='pine'?'Single juvenile needles':p.form==='gum'?'Paired, rounded juvenile leaves':'Juvenile leaves'):p.leaf
  $('leafNotes').textContent=p.form==='horoeka'&&juvenile?'Long bronze blades point downward before the crown branches.':
    p.form==='euphrates'?'Linear leaves give way to lance-shaped and then broader, toothed blades. Different shapes overlap on one tree.':
    p.form==='yakushima'?'Five needles share each bundle. A seed has only a vestige of a wing.':
    p.form==='pine'?(juvenile?'Short needles grow singly, 1.5–4 cm long.':'Two needles share a sheath. Each is typically 10–18 cm long.'):
    p.form==='ginkgo'?'Five leaves on a short shoot. Blades are typically 5–8 cm wide, with 5–8 cm stalks.':
    (['palm','kentia','chonta'].includes(form)?'Leaflet':juvenile?'Adult leaf':'Leaf')+' reference · '+dims+' (length × width)'
}
const metric=(name:string,v:string)=>`<div><small>${name}</small><strong>${v}</strong></div>`
function updateInspector(){
  if(open!=='inspect')return
  let tidalPhase=-1
  if($('waterNote')){
    tidalPhase=maturity<.069?0:maturity<.125?1:maturity<.32?2:3
    const notes=['A living propagule detaches from the parent and floats.','The lower end tips into submerged mud and begins to root.','A pair of leaves unfolds above the waterline.',
      model.species.form==='bruguieraGymnorhiza'?'Cable roots bend up into knees above the mud, then turn down again.':
      'Prop roots branch from the stem and lower limbs into shallow salt water.']
    $('waterNote').textContent=notes[tidalPhase]+' Water depth '+fmt(s.seedling.water*100,1)+' cm.'
  }
  panel.querySelectorAll<HTMLButtonElement>('[data-at]').forEach((b,i)=>{
    const active=tidalPhase>=0&&!stageTravel?i===tidalPhase:Number(b.dataset.at)===(stageTravel?.to??maturity)
    if(b.ariaPressed!==String(active))b.ariaPressed=String(active)
  })
  $<HTMLButtonElement>('barkDetail').disabled=s.height<.4||!s.active
  const origin=s.origin
  const starting=origin.route==='sucker'?'Bud depth':origin.kind==='float'||origin.kind==='twin'?'Fruit length':origin.route==='propagule'?'Propagule length':'Seed length'
  $('metrics').innerHTML=!s.active?metric(starting,fmt(origin.mm,1)+' mm')+metric('Height',fmt(s.height*100,2)+' cm'):metric('Height',fmt(s.height,2)+' m')+metric('Crown spread',fmt(s.spread,2)+' m')+metric('DBH',s.dbh?fmt(s.dbh*100,2)+' cm':'—')+metric('Active axes',number(s.active))
  if(selected===-1||!s.centers[4*model.axes[selected].offset+3]){
    selected=-1
    $('branch').innerHTML=s.active?'<p>Select a branch on the tree to measure it.</p>':'<p>'+growthNote(model.species,s.seedling.stage)+'</p>'
    return
  }
  const b=measure(s,model.axes[selected])
  $('branch').innerHTML=`<h3>${b.kind[0].toUpperCase()+b.kind.slice(1)} #${b.id}</h3>
    <div class="panel-grid">${metric('Length',fmt(b.length_m,3)+' m')+metric('Base diameter',fmt(b.base_diameter_m*100,2)+' cm')+metric('Branch order',String(b.order))+metric('Insertion',b.parent<0||b.angle_deg==null?'—':fmt(b.angle_deg)+'°')}</div>
    <div class="wide"><button class="primary pill" id="focus">Focus</button><button class="pill" id="clear">Clear</button></div>`
  bind('focus',()=>{
    const from=cameraPose()
    leaveStudy();pinView()
    r.focus(selected)
    travel(1200,cameraPose(),from)
  })
  bind('clear',()=>{selected=-1;dirty=true;updateInspector()})
}
function outputs(){
  turn=undefined
  // Export the selected growth stage even during the camera approach.
  if(focusTravel?.rootParent)focusTravel=undefined
  stopTransition()
  cycling=false
  updateTimeline()
  const choices=[['image','PNG','4K specimen image'],['studio','GLB','Static 3D tree · PBR materials'],['code','JSON','Model, geometry & citations'],['table','CSV','Branch measurements']]
  menu('export','Export specimen',`<p>${model.species.name}${model.treeVariety?' ‘'+cultivarName(model.species)+'’':''} · Seed ${seed} · ${Math.round(maturity*100)}%${s.seasonName!=='Evergreen'&&maturity>=.152?' · '+s.seasonName:''}</p><div class="line">
    ${choices.map(([symbol,id,label])=>`<button class="row" data-file="${id.toLowerCase()}">${icon(symbol,21)}<span>${id}<small>${label}</small></span>${icon('export',16)}</button>`).join('')}</div>
    <p class="note line">Image and 3D exports use the visible layers. Data files include every active axis at this stage.</p>
    <p class="note line">Personal and commercial use is free. Keep the source credits with shared JSON profiles.</p>
    <a href="./EXPORT_LICENSE.md" download>Export license ${icon('export',16)}</a>`)
  setPlay(false)
  panel.querySelectorAll<HTMLButtonElement>('[data-file]').forEach(b=>b.onclick=()=>download(b.dataset.file!))
}
async function download(ext:string){
  if(exportBusy)return
  exportBusy=true
  const capture=s, name=[model.species.id,...(model.treeVariety?[model.treeVariety]:[]),seed,...(s.origin===model.species.rootOrigin?['root']:[]),Math.round(maturity*1000),...(s.seasonName==='Evergreen'||maturity<.152?[]:['s'+Math.round(s.season*1000)])].join('-')
  notice('Preparing '+ext.toUpperCase()+'…',0)
  try{
    const blob=ext==='glb'?await r.glb():ext==='png'?await r.png():ext==='csv'?new Blob([toCSV(capture)],{type:'text/csv'}):new Blob([toJSON(capture)],{type:'application/json'})
    const a=document.createElement('a'),url=URL.createObjectURL(blob)
    a.href=url;a.download=name+'.'+ext;document.body.append(a);a.click();a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),30000)
    notice(ext.toUpperCase()+' ready · '+(blob.size/1e6).toFixed(2)+' MB')
  }catch(err){console.error(err);notice('Export failed. Try a smaller growth stage.')}
  finally{exportBusy=false;dirty=true}
}
function attach(){
  document.querySelectorAll<SVGElement>('[data-icon]').forEach(d=>d.outerHTML=icon(d.dataset.icon!))
  for(const [id,fn] of Object.entries({atlas,season:seasonMenu,seed:seedMenu,lighting:lightMenu,export:outputs,inspect:inspector,sources})){
    bind(id,()=>{const already=id===open;close(id==='export'&&open==='inspect');if(!already)fn()})
  }
  refreshSetting()
  bind('terrarium',()=>changeSetting('terrarium'))
  bind('habitat',()=>changeSetting('habitat'))
  bind('lightMode',()=>changeMode('light'))
  bind('darkMode',()=>changeMode('dark'))
  bind('prev',()=>stepSpecies(-1));bind('next',()=>stepSpecies(1))
  bind('lifecycle',()=>playLifecycle(model.species.rootOrigin?'seed':undefined))
  bind('rootLifecycle',()=>playLifecycle('root'))
  bind('chooseLifecycle',chooseLifecycle)
  bind('play',togglePlay);bind('reset',reset)
  bind('speed',()=>{speed=(speed+1)%speeds.length;$('speed').textContent=speeds[speed]+'×'})
  const zoom=(direction:number)=>{
    if(flight!==undefined)return
    const to=cameraPose()
    const base=focusTravel?.to??to
    const next=base.eye.distanceTo(base.target)*direction
    to.eye.sub(to.target).setLength(next).add(to.target)
    pinView()
    travel(260,to)
  }
  bind('plus',()=>zoom(.78));bind('minus',()=>zoom(1/.78))
  const fs=()=>{
    const full=!!document.fullscreenElement
    $('fullscreen').innerHTML=icon(full?'leave':'full')
    $('fullscreen').title=full?'Exit fullscreen':'Fullscreen (F)'
  }
  document.onfullscreenchange=fs
  bind('fullscreen',async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await app.requestFullscreen()}
    catch{app.classList.add('cinema');notice('Tap to restore controls')}
  })
  range.oninput=()=>{
    turn=undefined
    const t=+range.value/1000
    if(flight!==undefined){
      elapsedReplay=t*(replay?.duration??carriedSeconds);flight=replay?playbackProgress(replay,elapsedReplay):t
      setPlay(false);updateTimeline();return
    }
    if(focusTravel?.rootParent)focusTravel=undefined
    leaveStudy(true);stopTransition(true);cycling=false;maturity=t;setPlay(false);dirty=true
  }
  $('track').onpointerdown=e=>{
    if(e.target===range)return
    const box=range.getBoundingClientRect()
    range.value=String(Math.round((e.clientX-box.x)*1000/box.width))
    range.dispatchEvent(new Event('input'))
  }
  document.addEventListener('pointerdown',e=>{
    const target=e.target as HTMLElement
    if(open==='season'&&timeline.contains(target))return
    if(open&&open!=='inspect'&&!panel.contains(target)&&!$(open).contains(target))close()
  })
  let down:[number,number]=[0,0],wasTracking=false
  // OrbitControls pins the camera on pointerdown, even for a simple tap.
  canvas.addEventListener('pointerdown',e=>{
    down=[e.clientX,e.clientY];wasTracking=tracking
  },true)
  canvas.onclick=e=>{
    if(app.classList.contains('cinema')){app.classList.remove('cinema');return}
    if(open!=='inspect'||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5)return
    const x=2*e.clientX/canvas.clientWidth-1,y=1-2*e.clientY/canvas.clientHeight
    if((study==='fruit'||study==='bloom')&&fruitModels?.preview.hit(r.camera,x,y)){
      tracking=wasTracking
      void openCrop();return
    }
    selected=r.pick(x,y)??-1
    dirty=true;updateInspector()
    if(selected!==-1)$('branch').scrollIntoView({block:'nearest'})
  }
  canvas.ondblclick=()=>{if(open!=='inspect')reset()}
  document.onkeydown=e=>{
    if(cropOpen)return
    if(e.key==='Escape'){
      if(open){const id=open;close();$(id).focus()}
      app.classList.remove('cinema');return
    }
    if(open==='atlas'||e.metaKey||e.ctrlKey||e.altKey||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return
    const key=e.key.toLowerCase()
    if(key===' '&&!(e.target instanceof HTMLButtonElement||e.target instanceof HTMLElement&&e.target.tagName==='SUMMARY')){e.preventDefault();togglePlay()}
    if((key==='arrowright'||key==='arrowleft')&&!(e.repeat&&turn))stepSpecies(key==='arrowright'?1:-1)
    if(key==='r')reset()
    if(key==='i')$('inspect').click()
    if(key==='f')$('fullscreen').click()
    if(key==='h')app.classList.toggle('cinema')
    if(key==='+'||key==='=')zoom(.78)
    if(key==='-')zoom(1/.78)
  }
  r.orbit?.addEventListener('start',pinView)
  r.orbit?.addEventListener('change',()=>{if(pinned&&!tracking){dirty=true;lastAction=performance.now()}})
  const anchorObserver=new ResizeObserver(()=>{positionSeasons();dirty=true})
  anchorObserver.observe(document.querySelector('header')!)
  anchorObserver.observe(document.querySelector('footer')!)
  window.onresize=()=>{positionSeasons();dirty=true}
  document.onvisibilitychange=()=>{last=0;dirty=true}
  reduce.onchange=()=>{
    breeze=!reduce.matches;dirty=true
    if($('breeze')){
      $('breeze').innerHTML=icon(breeze?'pause':'play',16)+(breeze?'Pause breeze':'Resume breeze')
      $('breeze').setAttribute('aria-pressed',String(breeze))
    }
    if(!reduce.matches)return
    if(flight!==undefined){endFlight();maturity=0}
    if(stageTravel){maturity=stageTravel.to;focusTravel=undefined;lastStats=-1}
    stopTransition(true);cycling=false;setPlay(false)
    if(focusTravel)focusTravel.progress=1
    if(turn)turn.progress=1
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();cancelAnimationFrame(anim);notice('Waiting for graphics to recover…',0)})
  canvas.addEventListener('webglcontextrestored',()=>{location.reload()})
}
function frame(ms:number){
  anim=requestAnimationFrame(frame)
  if(cropOpen||exportBusy||document.hidden||open==='atlas'){last=0;return}
  const dt=last?ms-last:0
  last=ms
  if(playing){
    // Use visible wall time even on slow frames. Visibility changes and
    // play/resume reset the time origin, so pauses never advance the clock.
    let elapsed=dt*speeds[speed]
    // Finish the root descent or Inspect recentering before advancing
    // growth. Pause freezes the camera and the specimen together.
    if(focusTravel?.playback){
      const remaining=(1-focusTravel.progress)*focusTravel.duration
      focusTravel.progress=Math.min(1,focusTravel.progress+elapsed/focusTravel.duration)
      elapsed=Math.max(0,elapsed-remaining)
      if(focusTravel.progress>=1)focusTravel=undefined
    }
    if(stageTravel){
      stageTravel.elapsed+=Math.min(elapsed,80*speeds[speed])
      maturity=stageTravel.at(stageTravel.elapsed)
      if(!focusTravel?.playback&&stageTravel.elapsed>=stageTravel.duration)setPlay(false)
    }else if(flight!==undefined){
      if(!pendingFruit)elapsedReplay+=elapsed*.001
      flight=replay?playbackProgress(replay,elapsedReplay):elapsedReplay/carriedSeconds
      if(flight>=1){
        const overrun=Math.max(0,elapsedReplay-(replay?.duration??carriedSeconds))
        endFlight();maturity=Math.min(1,overrun/20)
      }
      else updateTimeline()
    }else{
      maturity=advanceGrowth(s,maturity,elapsed/1000)
      if(maturity===1){
        setPlay(false)
        if(model.species.rootOrigin)showTimeline(false)
      }
    }
    dirty=true
  }
  if(followBloom&&flight===undefined)season=floweringStage(model.species,maturity)?.season??season
  const moving=flight===undefined&&(open==='inspect'?breeze:!reduce.matches)
  if(moving)windTime+=dt*.001
  const wind=flight!==undefined||reduce.matches&&!(open==='inspect'&&breeze)?0:1
  if(open==='inspect')disposeDetail?.animate(windTime,wind)
  if(cycling){season=(s.season+Math.min(dt,120)/12000*speeds[speed])%1;dirty=true}
  if(transition){
    transitionTime+=Math.min(dt,80)
    season=transition.at(transitionTime)
    if(transition.renewal)updateStudy()
    if(transitionTime>=transition.duration)stopTransition()
    dirty=true
  }
  if(focusTravel&&!focusTravel.playback){
    focusTravel.progress=Math.min(1,focusTravel.progress+Math.min(dt,80)/focusTravel.duration)
    dirty=true
  }
  if(turn){
    turn.progress=Math.min(1,turn.progress+Math.min(dt,80)/(turn.direction?1150:560))
    dirty=true
  }
  if(playing||cycling||transition||focusTravel||turn)lastAction=ms
  const width=canvas.clientWidth,height=canvas.clientHeight
  let shift=0,lift=0
  if(pinned&&!tracking){
    shift=pinned.shift;lift=pinned.lift
  }else if(open==='inspect'){
    if(panel.offsetWidth>width*.6)lift=(height-panel.offsetTop)/(2*height)
    else shift=(width-panel.offsetLeft)/(2*width)
  }else if(open==='season'&&width>=700){
    shift=-Math.min(.255,(panel.offsetLeft+panel.offsetWidth)/(2*width))
  }
  if(shift!==panelShift||lift!==panelLift){
    const ease=(a:number,b:number)=>reduce.matches||Math.abs(b-a)<.0005?b:a+(b-a)*(1-Math.exp(-Math.min(dt,80)/105))
    panelShift=ease(panelShift,shift)
    panelLift=ease(panelLift,lift)
    dirty=true
  }
  // A long frame can skip the entire interval between the quality increase
  // and suspension. Always draw at least one full-resolution resting frame.
  if(idleFrame&&!dirty&&!moving&&!playing&&ms-lastAction>1250)return
  if(s.maturity!==maturity||s.season!==(season??fullLeaf)){
    const v=season??fullLeaf
    s=s.maturity===maturity?{...s,season:v,reproduction:reproductiveState(model.species.display,maturity,v),seasonName:seasonName(model.species,v)}:model.sample({maturity,season,lifecycle})
    updateTimeline()
  }
  const active=playing||moving||ms-lastAction<380
  const compact=mobile()
  if(dt&&dt<180&&active){
    frameBudget+=dt
    if(++frames===30) {
      const average=frameBudget/frames
      const slow=average>(compact?37:22)
      if(slow&&contacts>.25)contacts-=.25
      else if(average<18&&contacts<1)contacts+=.25
      else quality=Math.max(.68,Math.min(compact?1.24:1.35,quality+(average>(compact?37:22)?-.13:average<19?.08:0)))
      frames=frameBudget=0
    }
  }
  if(dirty&&app.dataset.theme==='light'&&!labelTimer)
    labelTimer=window.setTimeout(updateLabels,Math.max(0,lastSample+140-performance.now()))
  dirty=false
  const renewal=transition?.renewal?.(transitionTime)??heldRenewal
  const fruitDetail=drawFruit(dt,renewal)
  const fruitRelease=drawRelease()
  const deposited=carried(),placed=deposited&&flight!>=.81
  const shown=placed?model.sample({maturity:0,season,lifecycle}):s
  idleFrame=!active&&ms-lastAction>=880
  const ratio=idleFrame?Math.min(compact?1.67:1.96,Math.max(1.46,window.devicePixelRatio)):active?quality:Math.max(1.2,quality)
  r.draw(shown,{setting,terrariumMode,lighting,azimuth,panelShift,panelLift,dispersal:deposited?undefined:flight,autoFrame:deposited||!pinned||tracking,
    reproductiveFocus:deposited&&!placed||tracking&&study!=='bark',barkFocus:tracking&&study==='bark',focusTravel,
    renewal,fruitRelease,fruitDetail:deposited?fruitRelease?.body:fruitDetail,fruitLayer:fruitDetail&&!placed?fruitModels?.layer:undefined,fruitSweep:!!fruitDetail&&fruitModels?.preview.animating,speciesTurn:turn,
    time:windTime,wind,contactQuality:contacts,selected,
    litter:open!=='inspect',quality:ratio})
  if(focusTravel?.progress===1)focusTravel=undefined
  fruitModels?.afterDraw()
  if(turn?.progress===1)turn=undefined
  if(!turn)while(outgoingFruit.length)outgoingFruit.pop()!.dispose()
  if(open==='inspect'){
    const d=r.camera.position.distanceTo(r.orbit!.target)
    const pixelSize=d*2*Math.tan(r.camera.fov*Math.PI/360)/canvas.clientHeight
    const maxLength=pixelSize*Math.min(120,canvas.clientWidth*.23)
    const scale=10**Math.floor(Math.log10(maxLength))
    const length=scale*(maxLength>=5*scale?5:maxLength>=2*scale?2:1)
    $('metric').style.width=length/pixelSize+'px'
    setText($('metric'),length<.01?+((length*1000).toPrecision(3))+' mm':length<1?+((length*100).toPrecision(3))+' cm':length+' m')
  }
}

try {
  r=createTreeRenderer(canvas,{interactive:true,compact:mobile(),dispersalPacing,preloadSpecies:catalog[index].id})
  attach();choose(index,{keepStage:true});refreshLight()
  r.ready.then(async()=>{
    const studio=args.get('fruitly')==='1'
    // Start the bark download and build geometry before the first WebGL frame.
    const initial=studio&&hasCrop()?undefined:r.prepareInitial(model)
    // A direct close-up skips the camera approach. Load its exterior before
    // the first draw so the user never sees the fallback in that close-up.
    const closeUp=args.get('view')==='fruit'||args.get('view')==='bloom'||args.has('flight')
    await Promise.all([initial,closeUp&&!studio?prepareFruit():undefined])
    anim=requestAnimationFrame(frame)
    if(studio&&hasCrop()){void openCrop(true);return}
    const view=args.get('view')
    if(args.has('flight')&&maturity===1&&(reduce.matches||!mayRelease()))beginFlight()
    else if(args.has('flight')&&maturity===1&&!reduce.matches){
      beginFlight()
      flight=Math.max(0,Math.min(1,Number(args.get('flight'))||0))
      elapsedReplay=replay?playbackSeconds(replay,flight):flight*carriedSeconds
      setPlay(false);updateTimeline()
    }
    if(view)requestAnimationFrame(()=>{
      if(view==='flowers')atlas(true)
      if(view==='globe'){atlas();$('globeView').click()}
      if(view==='seasons'&&!$('season').hidden)seasonMenu()
      if(['shoot','bark','root','propagule','bloom','fruit'].includes(view)){
        if(view==='root'&&s.origin.route==='sucker'&&!args.has('t')||view==='propagule'&&s.origin.route==='propagule'&&!args.has('t')){
          showTimeline(true)
          maturity=0;s=model.sample({maturity,season,lifecycle})
        }
        if(transfer){
          const p=model.species
          transferPosition=Number(transfer.get('growth'))
          // Wait until the spur has emerged enough to hold the actual bud.
          const at=Math.max(.058,seasonForStudy(p,transferPosition))
          inspector(view==='bloom'&&p.display&&!coneStudy(p)?'bloom':'fruit',at)
        }else inspector(view==='bloom'||view==='fruit'||view==='bark'?view:undefined)
      }
    })
  })
} catch(err){
  console.error(err);notice('Treely requires WebGL 2. Enable hardware acceleration or try a different browser.',0)
}
