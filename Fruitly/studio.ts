import {Vector3} from 'three'
import treelyStyle from '../src/style.css?inline'
import {flip,sectionLimit,sweepCut,type Slice} from './slice.js'
import style from './studio.css?inline'
import {latestHarvest,timeline,defaultSeason,comparison} from './season.js'
import {compatibleModel,replayQuery,restoreMember,savedTree,type StudyRecord} from './record.js'
import {btn,icon,layout,pane} from './layout.js'
import {View,lifecyclePose,orbitTo,type Mode,type Lighting,type Pose} from './view.js'
import {LeafSway} from './sway.js'
import type {Direction} from './turn.js'
import {availableYears,climate,dateAt,dayForStage,develop,example,individual,locations,weatherAt,cohorts,cohortOffset,prepareWeather,labels,weatherVersion,stationVersion,
 sample,stageAt,syncDate,taxonomy,varieties,version,type Frame,type History,type Season} from '../src/engine/fruitly/index.js'
import {cropHistory,memberHistory,focusedMember,orchardSites,type Crop} from '../src/engine/fruitly/crop.js'
import {clamp,type Model} from '../src/engine/tree.js'
import type {Cut} from '../src/render/fruitly/cut.js'
const plates=import.meta.glob<string>('./plates/*.webp',{eager:true,query:'?url',import:'default'})
const lights:Record<Lighting,string>={studio:'Studio',daylight:'Daylight','golden-hour':'Golden hour',overcast:'Overcast'}
const random=()=>Math.floor(Math.random()*1e6)
const format=(f:Frame,full=true)=>dateAt(f.h.c.s.year,f.day).toLocaleDateString('en-US',{month:'short',day:'numeric',year:full?'numeric':undefined,timeZone:'UTC'})
const source=(href:string,title:string)=>'<a target="_blank" rel="noreferrer" href="'+href+'">'+title+' ↗</a>'
const download=(blob:Blob,name:string)=>{
  const url=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export async function mount(container:HTMLElement,model?:Model,leave?:()=>void,focus?:number,replay=true){
 const root=container.attachShadow({mode:'open'})
 root.innerHTML='<style>'+treelyStyle.replaceAll(':root',':host')+'\n'+style+'</style>'+layout(!!model)
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>root.getElementById(id) as T
 const input=(id:string)=>el<HTMLInputElement>(id)
 const on=(id:string,action:()=>void)=>el(id).onclick=action
 const active=(id:string,value:boolean)=>el(id).setAttribute('aria-pressed',String(value))
 const text=(id:string,value:string)=>{if(el(id).textContent!==value)el(id).textContent=value}
 const params=new URLSearchParams(replay?location.search:'')
 const numeric=(key:string,def:number)=>params.has(key)&&Number.isFinite(+params.get(key)!)?+params.get(key)!:def
 const clean=(n:number)=>clamp(Math.round(n),0,4294967295)
 let v=varieties.find(x=>x.key===params.get('variety')&&(!model||model.species.form===x.kind))??varieties.find(x=>!model||x.kind===model.species.form)!
 const archiveVersion=()=>v.profile?weatherVersion:stationVersion
 if(params.has('archive')&&params.get('archive')!==archiveVersion()||params.has('model')&&!compatibleModel(v,params.get('model')!))
   throw Error('Study requires another model or archive version')
 await prepareWeather(v)
 if(model&&!container.isConnected)return ()=>{}
 let seed=clean(numeric('individual',42)),cycle=clean(numeric('crop',0)),selected=0
 const savedCohort=clamp(clean(numeric('later',0)),0,cohorts(v)-1)
 let later=model?0:savedCohort
 let origin=model?undefined:savedTree(params,v)
 // In tree links crop denotes the first cohort. In a standalone link it
 // denotes the current individual. This keeps version 1 Valencia links valid.
 if(origin)cycle+=later
 let imported:{member:number,individual:History['p']}|undefined
 let mode:Mode=model?'branch':'specimen',cut:Cut|null=null
 let previousCuts:Cut[]=[]
 let position=focus??clamp(numeric('growth',6),0,v.profile?7:6),speed=1,playing=false,wind=false,match=false
 let framing:{from:Pose,section?:Vector3,progress:number}|undefined
 let request=0,last=0,clock=0,timeout=0,disposed=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const sway=new LeafSway()
 let seasons:Season[]=[],views:View[]=[],runs:History[]=[],crops:Crop[]=[],frames:Frame[]=[]
 let sites=model?orchardSites(model,v,cycle):[]
 let opener:HTMLElement|null=null
 const main=el('fruitly')
 const compact=matchMedia('(max-width:1190px), (max-aspect-ratio:3/2)')
 const updateTools=()=>main.classList.toggle('strip',compact.matches||seasons.length===2)
 compact.addEventListener('change',updateTools)
 const collection=varieties.filter(x=>!model||x.kind===model.species.form)
 let armed=false,guide=false,guideTimer=0
 let sweep:{id:number,target:Cut|null}|undefined
 let lengthwisePreset:Cut|undefined
 let lighting:Lighting='studio'
 let light=(params.get('theme')??(model?document.getElementById('app')?.dataset.theme:null))==='light'
 const memberCount=()=>sites.length*cohorts(v)
 const activeSite=()=>sites[selected%sites.length]
 const validYear=(n:number)=>Number.isInteger(n)&&n>=1900&&n<=9999
 const time=input('time')
 let track:ReturnType<typeof timeline>
 function announce(message:string){
   text('notice',message);el('notice').hidden=false;clearTimeout(timeout);timeout=window.setTimeout(()=>el('notice').hidden=true,3500)
 }
 function create(i:number){
   const obj=new View(el('pane'+i),model,sway,(p,from)=>{
     framing=undefined
     if(from&&mode==='specimen'&&!reduced.matches){
       sway.orbit(from,p.direction)
       if(sway.active)wake()
     }
     views.forEach(view=>{if(view!==obj)view.setPose(p)})
     showFacing()
   },selectMember,()=>{if(!disposed)render()},finishSlice)
   obj.lighting(lighting,light)
   views.push(obj)
 }
 function initSeasons(){
   const places=locations(v.kind)
   const place=places.find(p=>p===params.get('site'))??places[0]
   const years=availableYears(v,place)
   const fallback=defaultSeason(years,place)
   const y=numeric('year',fallback.year)
   const weatherSeed=params.has('weather')?clean(numeric('weather',0)):fallback.weatherSeed
   seasons=[{place,year:years.includes(y)||weatherSeed!==null&&validYear(y)?y:fallback.year,weatherSeed}]
 }
 const currentIndividual=()=>individual(seed,cycle,numeric('light',-1)>=0?clamp(numeric('light',0)):undefined,
   numeric('competition',-1)>=0?clamp(numeric('competition',0)):undefined)
 function browseSeason(allowExample:boolean,requested=6){
   const {place}=seasons[0]
   const p=model?imported?.member===selected?imported.individual:activeSite().individual:currentIndividual()
   const years=availableYears(v,place)
   const latest=latestHarvest(v,place,p,requested)
   seasons[0]=latest??defaultSeason(years,place)
   // Some individuals never set fruit in the archive. Only collection
   // browsing can substitute an example, never manual inputs or replay.
   if(!latest&&allowExample){
     const c=climate(v,seasons[0])
     if(model){
       const i=sites.findIndex(site=>!develop(v,c,site.individual).reason)
       if(i>=0)selected=i
     }else{
       const other=example(v,c,seed)
       if(other){
         seed=other.seed;cycle=other.cycle;params.delete('light');params.delete('competition')
         announce('Seed '+p.seed+' never ripened here in the simulation. Showing seed '+seed+'.')
       }
     }
   }
   const b=seasons[1]
   if(b&&b.weatherSeed===null&&b.year===seasons[0].year)seasons[1]=comparison(seasons[0],years)
 }
 function build(i:number){
   const env=climate(v,seasons[i])
   if(model){
     const crop=crops[i]=cropHistory(sites,v,env)
     // Restore just the saved blossom. Overriding the base site would
     // silently change every overlapping crop at the same attachment.
     if(imported){
       const {member,individual}=imported,n=sites.length
       const run=develop(v,env,individual,cohortOffset(env,Math.floor(member/n)))
       if(member<n)crop.runs[member]=run
       else crop.next[member-n]=run
     }
     runs[i]=memberHistory(crop,selected)
   }else runs[i]=develop(v,env,currentIndividual(),cohortOffset(env,later))
 }
 function options(i:number){
   const s=seasons[i]
   const label=v.profile?'Regional estimate':'Recorded'
   return availableYears(v,s.place).map(y=>'<option value="'+y+'" '+(s.year===y&&s.weatherSeed===null?'selected':'')+'>'+y+' · '+label+'</option>').join('')+
    '<option value="generate" '+(s.weatherSeed!==null?'selected':'')+'>Generated season</option>'
 }
 function controls(){
   const s=seasons[0],compare=seasons.length>1
   track=timeline(runs[0],compare)
   position=Math.min(position,track.end)
   time.max=String(track.steps*1000)
   el('jumps').innerHTML=track.labels.map((s,i)=>'<button style="left:'+i*100/track.steps+'%" data-stop="'+i+'">'+s+'</button>').join('')
   root.querySelectorAll<HTMLButtonElement>('button[data-stop]').forEach(b=>b.onclick=()=>jumpTo(track.positionAt(Number(b.dataset.stop))))
   main.classList.toggle('comparing',compare);updateTools()
   active('single',!compare);active('compare',compare)
   text('index',String(collection.indexOf(v)+1).padStart(2,'0')+' / '+collection.length)
   text('name',v.name);text('latin',taxonomy[v.kind])
   text('seedValue',String(runs[0].p.seed))
   text('seedHint',model?'Each blossom on this tree has an individual seed.':'Use the same seed to follow this individual through different seasons.')
   el('applySeed').hidden=!!model
   root.querySelectorAll<HTMLElement>('[data-variety]').forEach(card=>card.setAttribute('aria-current',String(card.dataset.variety===v.key)))
   input('seed').value=String(runs[0].p.seed);input('seed').readOnly=!!model
   input('place').innerHTML=locations(v.kind).map(p=>'<option value="'+p+'">'+weatherAt(p).name+'</option>').join('')
   input('place').value=s.place
   text('placeName',weatherAt(s.place).name)
   input('year').innerHTML=options(0)
   text('seasonName',s.weatherSeed===null?s.year+(v.profile?' · Regional estimate':' · Recorded'):'Generated · '+s.weatherSeed)
   el('seasonName').dataset.short=s.weatherSeed===null?s.year+(v.profile?' · Regional':' · Station'):'Generated'
   el('regen').hidden=s.weatherSeed===null
   el('sync').hidden=!compare
   el('trees').hidden=!model
   if(model){
     const site=activeSite()
     text('member',(selected>=sites.length?'Crop '+(Math.floor(selected/sites.length)+1)+' · ':'Cluster ')+(site.cluster+1)+' · '+(site.index+1))
     el('shuffle').setAttribute('aria-label','Inspect a random blossom')
     root.querySelectorAll<HTMLElement>('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
   }
   main.classList.toggle('context',mode!=='specimen')
   main.classList.toggle('branch',mode==='branch')
   main.classList.toggle('long-name',v.name.length>12)
   active('byDate',!match);active('byStage',match)
   el('section').hidden=mode==='tree'
   if(mode==='tree')sectionUI(false)
   else sectionUI(!el('slice').hidden)
   for(let i=0;i<views.length;i++){
     const head=el('head'+i)
     head.hidden=!compare
     if(compare){
       head.innerHTML='<div class="yearBox"><select aria-label="Season '+(i+1)+'" id="select'+i+'">'+options(i)+'</select>'+(seasons[i].weatherSeed!=null?btn('random'+i,'cycle','Generate weather'):'')+'</div><span id="caption'+i+'"></span>'
       input('select'+i).onchange=()=>weather(i,input('select'+i).value)
       if(seasons[i].weatherSeed!=null)on('random'+i,()=>weather(i,'generate'))
     }
   }
 }
 function rebuild(direction?:Direction){
   stop();cancelSwipe();sway.reset()
   seasons.forEach((_,i)=>build(i))
   if(track&&position>=track.end&&track.end<6)position=6
   controls();render(direction)
 }
 function jumpTo(p:number,direction?:Direction){
   stop();cancelSwipe();position=clamp(p,0,track.end);render(direction)
 }
 function selectMember(n:number){
   if(!model)return
   cancelSwipe();sway.reset()
   const direction=n<selected?-1:1
   const previous=frames[0].day
   selected=(n+memberCount())%memberCount()
   for(let i=0;i<seasons.length;i++)runs[i]=memberHistory(crops[i],selected)
   if(mode==='tree')mode='branch'
   const h=runs[0]
   controls();jumpTo(previous<h.bud||previous>=h.release?1:stageAt(h,previous),direction)
 }
 function findSuccess(){
   if(model){
     const crop=crops[0]
     const i=[...crop.runs,...crop.next].findIndex((h,k)=>!h.reason&&k!==selected)
     if(i>=0)selectMember(i)
     else if(runs[0].reason){
       // A small cohort can lose every member. Only the explicit example
       // action may move to another season after an unmatched close-up.
       const place=seasons[0].place
       const years=availableYears(v,place)
       let found=false
       for(const year of years){
         const season={place,year,weatherSeed:null}
         const env=climate(v,season)
         const index=sites.findIndex(site=>site.number!==imported?.member&&!develop(v,env,site.individual).reason)
         if(index<0)continue
         selected=index;seasons[0]=season;rebuild()
         announce('Showing a mature example from '+year+'.')
         found=true
         break
       }
       if(!found){announce('No mature specimen on this tree. Try another crop.');return}
     }
   }else{
     const p=example(v,runs[0].c,seed)
     if(!p){announce('No ripe example found for this season.');return}
     origin=undefined;seed=p.seed;cycle=0;later=0;params.delete('light');params.delete('competition');rebuild()
   }
   play(true)
 }
 function weather(i:number,key:string){
   const s=seasons[i]
   const direction=Number(key)<s.year?-1:1
   if(key==='generate')s.weatherSeed=random()
   else {s.weatherSeed=null;s.year=Number(key)}
   rebuild(direction)
 }
 function compare(){
   stop();cancelSwipe()
   if(position>=track.end&&track.end<6)position=6
   if(views.length===2){
     views.pop()!.dispose();el('pane1').remove();seasons.length=1;runs.length=1;crops.length=Math.min(crops.length,1)
   }else{
     const a=seasons[0],ys=availableYears(v,a.place)
     seasons.push(comparison(a,ys))
     el('views').insertAdjacentHTML('beforeend',pane(1));create(1);build(1)
   }
   controls();render();views[1]?.setPose(views[0].orientation)
 }
 function describe(f:Frame){
   const w=f.weather
   return icon('temp',15)+((w.lo+w.hi)*.5).toFixed(1)+' °C <b></b>'+icon('rain',15)+w.rain.toFixed(1)+' mm <b></b>'+icon('daylight',16)+w.light.toFixed(1)+' MJ/m²'
 }
 function render(direction?:Direction){
   const a=runs[0],day=position===track.end&&runs.length===1&&a.reason?a.end:dayForStage(a,position)
   frames=runs.map((h,i)=>sample(h,!i?day:match?dayForStage(h,position):syncDate(day,a.c.s.year,h.c.s.year)))
   const f=frames[0]
   const cuts=mode==='tree'||!cut?[]:[...previousCuts,cut]
   const pose=framing&&orbitTo(framing.from,lifecyclePose(mode,frames,framing.section),framing.progress)
   for(const [i,view] of views.entries()){
     const cur=frames[i]
     view.display({frame:cur,crop:crops[i],selected,mode,cuts},pose,reduced.matches?undefined:direction)
     view.arm(armed)
     if(views.length>1)text('caption'+i,format(cur)+' · '+cur.stage)
   }
   if(direction&&views.some(view=>view.turning))wake()
   showFacing()
   text('today',format(f));text('stage',f.stage)
   el('mature').hidden=!model||!a.reason||focus===undefined||focus<=track.end||
     position<track.end||!el('slice').hidden||runs.length>1
   const step=track.stepAt(position)
   time.value=String(Math.round(step*1000))
   time.setAttribute('aria-valuetext',format(f)+' · '+f.stage)
   main.style.setProperty('--completed',(step*100/track.steps)+'%')
   root.querySelectorAll<HTMLElement>('[data-stop]').forEach(b=>{
     const n=Number(b.dataset.stop)
     b.classList.toggle('current',n===Math.floor(step)&&(!f.fallen||views.length===1))
     b.classList.toggle('unreached',views.length>1&&n>a.maxStage)
   })
   const weather=el('weather')
   if(weather.dataset.day!==[Math.floor(day),a.c.s.weatherSeed,a.c.s.year,a.c.s.place].join('/')){
     weather.innerHTML=describe(f);weather.dataset.day=[Math.floor(day),a.c.s.weatherSeed,a.c.s.year,a.c.s.place].join('/')
     weather.title='Daily mean of minimum and maximum, precipitation and solar energy'
   }
   const one=mode==='specimen'
   el('sizeMetric').hidden=one&&!f.attached
   el('massMetric').hidden=one&&(!f.attached||f.day<a.set)
   text('sizeLabel',one?f.day<a.set?v.profile?.cone?'Cone':'Ovary':'Diameter':v.profile?.cone?'Cones':'Fruit')
   text('massLabel',one?'Mass':'Crop mass')
   const measure=one?f.width.toFixed(1):String(views[0].count)
   metric('size',measure,one?'mm':'')
   const grams=one?f.mass:views[0].grams
   if(grams>0&&grams<.1)metric('mass',(grams*1000).toPrecision(2),'mg')
   else if(one||grams>0&&grams<10)metric('mass',grams.toFixed(1),'g')
   else metric('mass',(grams/1000).toFixed(2),'kg')
   text('mobileSize',one?f.attached?'Ø '+measure+' mm':'':measure+(v.profile?.cone?' cones':' fruit'))
 }
 function metric(id:string,value:string,unit:string){
   const element=el(id)
   if(element.dataset.value!==value+unit){
     element.innerHTML=value+' <span>'+unit+'</span>';element.dataset.value=value+unit
   }
 }
 function showTimeline(visible:boolean){
   el('lifecycle').hidden=visible
   el('timeline').hidden=!visible
 }
 function stop(){
   endSweep(true)
   playing=false
   text('replayLabel','Replay')
   el('play').innerHTML=icon('play',20);el('play').setAttribute('aria-label','Play development')
   el('play').title='Play development'
 }
 function frame(ms:number){
   request=0
   const moving=sway.active
   if(disposed||!playing&&!wind&&!moving&&!views.some(view=>view.turning))return
   const dt=last?Math.min(.1,(ms-last)/1000):0;last=ms;clock+=dt
   if(moving){
     if(reduced.matches||mode!=='specimen')sway.reset()
     else sway.step(dt||1/60)
   }
   if(playing){
     if(framing)framing.progress=Math.min(1,framing.progress+dt/.75)
     position=track.positionAt(Math.min(track.steps,track.stepAt(position)+dt*speed/3))
     if(position>=track.end)stop()
     render()
   }else for(const view of views){
     if(!moving&&!view.turning)continue
     view.advanceTurn(dt,reduced.matches)
     if(!wind)view.draw()
   }
   if(wind)views.forEach(x=>x.wind(clock,1))
   if(playing||wind||sway.active||views.some(view=>view.turning))request=requestAnimationFrame(frame)
 }
 function wake(){if(!request){last=0;request=requestAnimationFrame(frame)}}
 function finishTurns(){
   for(const view of views)if(view.turning){view.finishTurn();view.draw()}
 }
 function play(restart=false){
   if(playing){stop();return}
   cancelSwipe();finishTurns()
   const focused=root.activeElement===el('lifecycle')
   if(restart||el('timeline').hidden||position>=track.end-.0001){
     sway.reset()
     showTimeline(true)
     if(!el('slice').hidden)sectionUI(false)
     position=0
     const from=views[0].orientation
     const progress=reduced.matches?1:0
     // A section rotates with the opening flower. Take its bearing at
     // bud stage once, then hold that angle as the stalk bends.
     if(mode!=='tree'&&cut){
       framing=undefined;render()
       framing={from,progress,section:views[0].cutDirection(cut)}
     }else{
       // Publish the bud and reset the timeline together, including when
       // playback interrupts a turn or is paused before the next paint.
       framing={from,progress};render()
     }
   }
   playing=true
   text('replayLabel','Restart')
   el('play').innerHTML=icon('pause',20);el('play').setAttribute('aria-label','Pause development')
   el('play').title='Pause development'
   if(focused)el('play').focus({preventScroll:true})
   wake()
 }
 function lengthwise(eye:Vector3){
   // Among the radial planes through an apple chamber, choose the one the
   // viewer can see most clearly. Both sides of each plane are valid.
   const azimuth=Math.atan2(eye.x,eye.z)*180/Math.PI
   if(v.kind!=='apple'&&v.profile?.anatomy!=='pome')return Math.round(azimuth)
   const first=-runs[0].phase*180/Math.PI
   return (Math.round(first+36*Math.round((azimuth-first)/36))+540)%360-180
 }
 function showFacing(){
   if(!cut||armed||el('slice').hidden)return
   if(sweep){text('cutTitle','Section plane');el('align').classList.remove('hint');return}
   const view=views.find((_,i)=>frames[i]?.attached)
   const facing=view?.facing(cut)??1
   text('cutTitle',facing<-.05?'Cut faces away':facing<.09?'Edge-on cut':'Section plane')
   el('align').classList.toggle('hint',facing<.09)
 }
 function sectionUI(open:boolean,preview=false){
   const editing=open&&!armed&&!!cut
   main.classList.toggle('cutting',open)
   main.classList.toggle('armed',armed)
   active('section',open||!!cut&&mode!=='tree')
   el('section').setAttribute('aria-expanded',String(open))
   el('slice').hidden=!open
   el('slice').setAttribute('aria-busy',String(!!sweep))
   if(armed)text('cutTitle',cut?'Slice again':'Slice specimen')
   else if(!preview)showFacing()
   text('cutPrompt',cut?'Swipe through the remaining piece, or choose another preset.':position<2?'Swipe across the blossom to cut it, or choose a preset.':'Swipe across the fruit to cut it, or choose a preset.')
   el('cutPrompt').hidden=!armed;el('editCut').hidden=el('again').hidden=!editing
   text('off',armed?'Cancel':'Clear cut')
   active('guide',guide)
   const target=sweep?.target??cut
   active('long',editing&&!!target&&(target===lengthwisePreset||target.tilt===0&&target.depth===0))
   active('across',editing&&!!target&&Math.abs(target.tilt)===90&&target.depth===0)
   if(editing&&cut){
     input('angle').disabled=Math.abs(cut.tilt)===90
     input('angle').parentElement!.title=input('angle').disabled?'Tilt away from 90° to rotate the plane':'Turn the cut around the stem axis'
     for(const [id,value] of [['tilt',cut.tilt],['angle',cut.rotation],['depth',cut.depth*100]] as const){
       const slider=input(id)
       slider.value=String(value)
       slider.style.setProperty('--value',100*(value-Number(slider.min))/(Number(slider.max)-Number(slider.min))+'%')
       text(id+'Value',Number(value.toFixed(1))+(id==='depth'?'%':'°'))
     }
   }
   clearTimeout(guideTimer)
   views.forEach(view=>view.showGuide(editing&&(guide||preview),!preview))
 }
 function flashGuide(){
   if(guide||sweep)return
   clearTimeout(guideTimer)
   guideTimer=window.setTimeout(()=>views.forEach(view=>view.showGuide(false)),950)
 }
 function endSweep(complete=false){
   if(!sweep)return
   const {id,target}=sweep
   cancelAnimationFrame(id);sweep=undefined
   if(complete){
     if(target)setCut(target,true)
     else restoreWhole()
   }
 }
 function animateSweep(target:Cut|null,duration:number,draw:(t:number)=>void){
   const motion=sweep={id:0,target}
   draw(0)
   const began=performance.now()
   function advance(now:number){
     const t=(now-began)/duration
     if(t>=1){endSweep(true);return}
     draw(Math.max(0,t))
     motion.id=requestAnimationFrame(advance)
   }
   motion.id=requestAnimationFrame(advance)
 }
 function cancelSwipe(){
   endSweep(true)
   if(!armed)return
   armed=false;sectionUI(!!cut)
   views.forEach(view=>view.arm(false))
 }
 function closeSection(){
   cancelSwipe();sectionUI(false);render()
   el('section').focus({preventScroll:true})
 }
 function openSection(redraw=false){
   if(mode==='tree')return
   if((!cut||redraw)&&!frames.some(f=>f.attached)){
     announce(el('timeline').hidden?'Choose Play lifecycle to cut the blossom before it drops.':'Rewind to an attached blossom or fruit to make a cut.');return
   }
   stop();sway.reset();finishTurns();wind=false;active('wind',false)
   framing=undefined
   armed=redraw||!cut
   sectionUI(true);render()
 }
 function depthRange(plane:Cut){
   const slider=input('depth')
   const extent=Math.max(v.profile?Math.floor(100*sectionLimit(v)):98,Math.ceil(100*Math.abs(plane.depth)))
   slider.min=String(-extent);slider.max=String(extent)
 }
 function setCut(next:Cut,preview=false){
   // Only commit the old plane when a swipe hits or a preset begins.
   // Arming, missing and cancelling leave the current piece untouched.
   if(armed&&cut)previousCuts=[...previousCuts,cut]
   // Accommodate a grazing stroke without changing the slider's range
   // under the pointer during edits, or following a preset's approach.
   if(!preview||!cut||armed)depthRange(sweep?.target??next)
   armed=false;cut=next;sectionUI(true,preview);if(preview)flashGuide();render()
 }
 function finishSlice(slice:Slice|null){
   if(!armed)return
   if(!slice){announce(cut?'Swipe through the remaining piece to cut it.':'Missed the specimen. Swipe through its center to try again.');return}
   clearTimeout(timeout);el('notice').hidden=true
   setCut(slice.cut)
   views.forEach(view=>view.separate(slice))
 }
 function outside(plane:Cut):Cut{
   return {...plane,depth:Math.max(plane.depth,...views.map(view=>view.outerDepth(plane)))}
 }
 function restoreWhole(){
   previousCuts=[];cut=null;guide=false
   sectionUI(false);render()
 }
 function clearCut(){
   if(armed||!cut){closeSection();return}
   const interrupted=!!sweep
   endSweep()
   el('section').focus({preventScroll:true})
   if(reduced.matches){restoreWhole();return}
   const planes=[...previousCuts,cut],outer=planes.map(outside)
   // Run the same easing backwards for every cut at once. Start from
   // the displayed depths, even when the user interrupts a preset.
   animateSweep(null,interrupted?420:850,t=>{
     if(t===0){
       sectionUI(false)
       views.forEach(view=>view.showGuide(true,false))
     }
     const retreat=planes.map((plane,i)=>sweepCut(outer[i],plane,1-t))
     cut=retreat.pop()!
     previousCuts=retreat
     render()
   })
 }
 function editPlane(id:'tilt'|'angle'|'depth'){
   if(!cut)return
   endSweep()
   const n=Number(input(id).value)
   const key=id==='angle'?'rotation':id
   const limit=Number(input('depth').max)/100
   setCut({...cut,depth:clamp(cut.depth,-limit,limit),[key]:id==='depth'?n/100:n},true)
 }
 function preset(across:boolean){
   endSweep();stop()
   const view=views.find((_,index)=>frames[index].attached)??views[0]
   const eye=view.eye,rotation=across?0:lengthwise(eye)
   const target:Cut={tilt:across?(eye.y<0?-90:90):view.stemTilt(rotation),depth:0,rotation}
   target.depth=view.presetDepth(target,armed&&cut?[...previousCuts,cut]:previousCuts)
   if(!across)lengthwisePreset=target
   const intact=armed||!cut
   const start=intact?outside(target):cut!
   // The angle around the stem is arbitrary when the cut is horizontal.
   if(across)target.rotation=start.rotation
   if(reduced.matches||
      (start.depth===target.depth&&target.tilt===start.tilt&&target.rotation===start.rotation)){
     setCut(target,true);return
   }
   animateSweep(target,intact?850:630,t=>setCut(sweepCut(start,target,t),true))
 }
 function recipe(f:Frame){
   const h=f.h,{direction,zoom}=views[0].orientation
   const station=weatherAt(h.c.s.place),cohort=model?Math.floor(selected/sites.length):later
   return {camera:{direction:direction.toArray(),zoom},version,weatherVersion:archiveVersion(),cohort,position,align:match?'stage' as const:'date' as const,secondCycle:cohort>0,variety:v.key,individual:h.p,season:h.c.s,station:station.id,coordinates:[station.lat,station.lon],weatherType:h.c.s.weatherSeed!==null?'generated':v.profile?'regional':'station',day:f.day,date:format(f),stage:f.stage,
     cut,...(previousCuts.length?{previousCuts}:{}),attached:f.attached,diameterMm:f.width,massGrams:f.mass,weather:f.weather,events:h.events,
     anatomy:{ovulesOrSeeds:f.day<h.set?0:h.seeds,scar:f.scar,aspect:h.aspect,segments:v.kind==='orange'?h.sectors:undefined},
     sources:{variety:v.source,weather:station.noaa||station.power,solar:station.power},
     tree:model?{species:model.species.id,seed:model.seed,branch:activeSite().site.branch,node:activeSite().site.site,slot:activeSite().index,cluster:activeSite().cluster,member:selected,mode}:origin} satisfies StudyRecord & Record<string,unknown>
 }
 function hide(){
   el('cover').hidden=el('panel').hidden=true
   opener?.setAttribute('aria-expanded','false');opener?.focus({preventScroll:true})
   opener=null;el('drawer').replaceChildren()
 }
 function showPanel(kind:string,title:string,content:string){
   stop()
   opener=el(({weather:'season',seed:'seedMenu',sources:'notes',stage:'stageInfo'} as Record<string,string>)[kind]??kind)
   opener?.setAttribute('aria-expanded','true')
   text('panelName',title)
   for(const id of ['collection','environment','lightingOptions','seedOptions','drawer'])el(id).hidden=id!==content
   const panel=el('panel')
   panel.dataset.kind=kind;panel.hidden=el('cover').hidden=false;panel.scrollTop=0
   el('dismiss').focus({preventScroll:true})
 }
 function drawer(kind:string,title:string,body:string){
   el('drawer').innerHTML=body
   showPanel(kind,title,'drawer')
 }
 function stagePanel(){
   const h=runs[0]
   const compare=views.length>1,rewind=frames.some(f=>!f.attached)
   drawer('stage','Development','<div class="events">'+track.labels.map((name,i)=>{
     const loss=!compare&&i>h.maxStage
     const date=compare&&i>h.maxStage?'Unreached':format({...frames[0],day:loss?h.end:dayForStage(h,i)},h.release>=h.c.stride)
     const state=compare&&i>h.maxStage?'unreached':i===Math.floor(track.stepAt(position))?'current':''
     return '<button data-jump="'+i+'" class="'+state+'">'+(loss?h.reason:name)+'<span>'+date+'</span></button>'
   }).join('')+'</div>'+(rewind?'<button class="primary" id="rewind">'+(compare?'Last shared stage':'Rewind to attachment')+'</button>':''))
   root.querySelectorAll<HTMLElement>('[data-jump]').forEach(b=>b.onclick=()=>{hide();jumpTo(track.positionAt(Number(b.dataset.jump)))})
   if(rewind)on('rewind',()=>{
     hide()
     if(compare){match=true;controls();jumpTo(Math.min(6,...runs.map(x=>x.maxStage)))}
     else jumpTo(stageAt(h,h.release-1))
   })
 }
 function appearance(){
   el('app').dataset.theme=light?'light':'dark'
   active('lightMode',light);active('darkMode',!light)
   el('lighting').innerHTML=icon(lighting)+'<span>'+lights[lighting]+'</span>'+icon('down',14)
   el('lights').innerHTML=Object.entries(lights).map(([key,label])=>'<button class="row '+(key===lighting?'active':'')+'" data-light="'+key+'">'+icon(key)+label+(key===lighting?icon('check'):'')+'</button>').join('')
   root.querySelectorAll<HTMLElement>('[data-light]').forEach(b=>b.onclick=()=>{lighting=b.dataset.light as Lighting;appearance();hide()})
   views.forEach(view=>view.lighting(lighting,light))
 }
 function fullState(){
   const full=!!root.fullscreenElement
   const label=full?'Exit fullscreen (F)':'Fullscreen (F)'
   el('fullscreen').innerHTML=icon(full?'leave':'full')
   el('fullscreen').title=label;el('fullscreen').setAttribute('aria-label',label)
 }
 async function fullscreen(){
   try{
     if(root.fullscreenElement)await document.exitFullscreen()
     else await el('app').requestFullscreen()
   }catch{announce('Fullscreen is unavailable in this browser.')}
 }
 function notes(){
   const station=weatherAt(seasons[0].place)
   const years=Object.keys(station.years)
   const provenance=(v.profile?'NASA POWER regional estimates of temperature, precipitation and solar energy. ':'NOAA station observations of temperature and precipitation with NASA POWER solar estimates. ')+
     (years.length?years.length+' complete calendar years ('+years[0]+'–'+years.at(-1)+'). Generated weather resamples 7–15 day local spells.':'Generated weather follows local latitude and biome.')+
     ' Only complete growing periods are offered. Archive '+archiveVersion()+'.'
   const evidence=v.profile?.sources.filter(([,url])=>url!==v.source).map(([name,url])=>source(url,name)).join(' · ')??''
   const history=frames.map((f,i)=>{
     const h=f.h
     const reason=h.reason==='Insufficient pollen'?'The model estimated insufficient pollen transfer during bloom.':h.reason==='Cold injury'?'The model estimated frost damage during bloom.':h.reason==='Early fruit drop'?'The model combined exposure, water availability and competition when calculating early loss.':h.reason==='Season ended'?'The available season ended before ripening.':h.reason?'The flower did not retain a fruit.':'This simulation reached maturity.'
     return '<section><h3>'+(h.c.s.weatherSeed===null?(v.profile?'Regional estimate · ':'Recorded weather · ')+h.c.s.year:'Generated weather · '+h.c.s.year+' · Seed '+h.c.s.weatherSeed)+'</h3><div class="data">'+describe(f)+'</div><p>Exposure '+Math.round(h.p.exposure*100)+'% · '+(v.fertility==='sterile'?'Sterile':v.fertility==='seedless'?'Seedless':v.fertility==='self'?'Self-fertile':'Cross-pollinated')+'</p><p>'+(v.fertility==='cross'?'Estimated bloom overlap '+Math.round(h.overlap*100)+'% · ':'')+'Set probability '+Math.round(h.chance*100)+'% · Rain during bloom '+h.wet.toFixed(1)+' mm</p><div class="events">'+h.events.map(e=>'<button data-event="'+i+':'+e.d+'">'+e.title+'<span>'+format({...f,day:e.d},!!v.profile)+'</span></button>').join('')+'</div><p>'+reason+'</p></section>'
   }).join('')
   drawer('sources','Field notes','<em>'+taxonomy[v.kind]+'</em><h2>'+v.name+'</h2><p>'+v.note+'</p>'+source(v.source,'Specimen reference')+' '+evidence+'<h3>Simulated individual · '+runs[0].p.seed+'</h3><p>Crop '+(runs[0].p.cycle+1)+'. Opening, pollen transfer, growth, dimensions and losses are estimates. Shape and timing vary with the seed and local exposure.</p>'+(model?'<p>Tree '+model.seed+' · Branch '+activeSite().site.branch+'. A mature tree follows this blossom’s date. Select a nearby blossom to follow its own history.</p>':'')+history+
     '<h3>Weather sources</h3><p>'+station.name+' · '+station.lat+'°, '+station.lon+'°. '+provenance+'</p>'+(station.noaa?source(station.noaa,'NOAA GHCN-Daily')+' ':'')+source(station.power,'NASA POWER')+'<p>Fruitly model '+version+' · Illustrative botany</p><button class="primary" id="example">Play a ripe example</button>')
   on('example',()=>{hide();findSuccess()})
   root.querySelectorAll<HTMLElement>('[data-event]').forEach(b=>b.onclick=()=>{
     const [i,d]=b.dataset.event!.split(':').map(Number)
     if(i===1&&!match){match=true;controls()}
     hide();jumpTo(stageAt(runs[i],d))
   })
 }
 function target(){
   return model?{species:model.species.id,seed:model.seed,member:selected%sites.length}:undefined
 }
 function exports(){
   finishTurns()
   drawer('export','Export study','<p>Keep a record of this specimen and its growing conditions.</p><div class="events"><button id="png">Current view <span>PNG</span></button><button id="json">Specimen record <span>JSON</span></button><button id="glb">Whole model <span>GLB</span></button>'+(model&&mode!=='specimen'?'<button id="compact">Instanced tree <span>GLB</span></button>':'')+'<button id="link">Copy study link '+icon('link')+'</button><button id="openRecord">Open saved study <span>JSON</span></button><input id="recordFile" type="file" accept=".json,application/json" hidden></div><p>The 3D model keeps the specimen intact. The image preserves the visible cut.</p>')
   const name='fruitly-'+v.key+'-'+runs[0].p.seed
   if(!frames[0].attached&&mode==='specimen'){
     const button=el<HTMLButtonElement>('glb')
     button.disabled=true;button.textContent='No attached specimen to export'
   }
   on('openRecord',()=>input('recordFile').click())
   input('recordFile').onchange=async()=>{
     const file=input('recordFile').files?.[0]
     if(!file)return
     try{
       if(file.size>2e6)throw Error('Large file')
       const q=replayQuery(JSON.parse(await file.text()),target())
       location.assign(location.pathname+'?'+q)
     }catch{hide();announce('Choose a Fruitly '+version+' record'+(model?' for this species':'')+'.')}
   }
   on('png',()=>{
     const c=document.createElement('canvas'),ctx=c.getContext('2d')!
     c.width=views.reduce((a,x)=>a+x.canvas.width,0);c.height=views[0].canvas.height
     ctx.fillStyle=light?'#f3f5ec':'#111618';ctx.fillRect(0,0,c.width,c.height)
     let x=0;for(const view of views){ctx.drawImage(view.canvas,x,0);x+=view.canvas.width}
     c.toBlob(b=>b&&download(b,name+'.png'));hide()
   })
   on('json',()=>{download(new Blob([JSON.stringify(frames.map(recipe),null,2)],{type:'application/json'}),name+'.json');hide()})
   for(const id of ['glb','compact'])if(el(id))on(id,async()=>{
     const button=el<HTMLButtonElement>(id);button.disabled=true
     try{
       await views[0].ready
       const file=await views[0].glb(recipe(frames[0]),id==='compact')
       download(file,name+'.glb');hide()
     }catch(e){announce('Could not export this model.');console.error(e)}finally{button.disabled=false}
   })
   on('link',async()=>{
     const p=replayQuery(frames.map(recipe),target())
     const link=location.origin+location.pathname+'?'+p
     try{await navigator.clipboard.writeText(link);hide();announce('Study link copied')}
     catch{el('drawer').insertAdjacentHTML('beforeend','<input id="copy" readonly>');input('copy').value=link;input('copy').select()}
   })
 }
 function cleanup(){
   endSweep();disposed=true;clearTimeout(timeout);clearTimeout(guideTimer);cancelAnimationFrame(request)
   document.removeEventListener('fullscreenchange',fullState)
   compact.removeEventListener('change',updateTools)
   document.removeEventListener('keydown',keyboard,true)
   views.forEach(view=>view.dispose());root.replaceChildren();leave?.()
 }
 let requestNumber=0,requestedVariety=v
 async function choose(next:typeof v,direction:Direction=collection.indexOf(next)<collection.indexOf(v)?-1:1){
   const ticket=++requestNumber
   requestedVariety=next
   if(next===v)return
   try{await prepareWeather(next)}catch{
     if(disposed||ticket!==requestNumber)return
     requestedVariety=v
     announce('Could not load this regional archive. Try opening the specimen again.')
     return
   }
   if(disposed||ticket!==requestNumber)return
   origin=undefined;imported=undefined
   const reset=next.kind!==v.kind
   if(reset&&views.length===2)compare()
   v=next;later=0
   if(reset&&cut){previousCuts=[];cut=null;sectionUI(false)}
   if(model){sites=orchardSites(model,v,cycle);selected=0}
   if(reset)initSeasons()
   browseSeason(true)
   position=6
   showTimeline(false)
   // Finish any automatic travel on the new ripe specimen. A manual
   // camera has already opted out and keeps its inspection angle.
   if(framing)framing.progress=1
   rebuild(direction)
   framing=undefined
 }
 const normalize=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
 const search=input('librarySearch')
 let libraryKind='all'
 const filters=root.querySelectorAll<HTMLButtonElement>('[data-library]')
 const groups=new Map<string,HTMLElement>()
 const counts=new Map<string,number>()
 for(const x of collection)counts.set(x.kind,(counts.get(x.kind)??0)+1)
 const cards=collection.map(x=>{
   const card=document.createElement('button')
   card.className='card';card.dataset.variety=x.key
   const url=plates['./plates/'+x.key+'.webp']
   const name=labels[x.kind]
   card.innerHTML='<div class="thumb">'+(url?'<img loading="lazy" src="'+url+'" alt="">':'')+'</div><span>'+x.name+
     (counts.get(x.kind)!>1?'<small>'+name+'</small>':'')+'</span>'
   card.title=taxonomy[x.kind]
   card.onclick=()=>{hide();void choose(x)}
   let group=groups.get(x.kind)
   if(!group){
     group=document.createElement('div')
     group.className='speciesGroup'
     group.setAttribute('role','group');group.setAttribute('aria-label',name)
     groups.set(x.kind,group);el('cards').append(group)
   }
   group.append(card)
   const type=x.profile?.cone?'cone':'fruit'
   return {card,kind:x.kind,type,terms:normalize([name,taxonomy[x.kind],x.name,x.key,type].join(' '))}
 })
 function filterLibrary(){
   const words=normalize(search.value.trim()).split(/\s+/),species=new Set<string>()
   let count=0
   for(const item of cards){
     item.card.hidden=libraryKind!=='all'&&libraryKind!==item.type||!words.every(word=>item.terms.includes(word))
     if(!item.card.hidden){count++;species.add(item.kind)}
   }
   for(const [kind,group] of groups)group.hidden=!species.has(kind)
   for(const button of filters)button.setAttribute('aria-pressed',String(button.dataset.library===libraryKind))
   text('found',count?species.size+' species · '+count+' '+(count===1?'study':'studies'):'No matching specimens')
 }
 for(const button of filters)button.onclick=()=>{libraryKind=button.dataset.library!;filterLibrary()}
 search.oninput=filterLibrary
 search.onkeydown=e=>{
   if(e.key==='Enter'){e.preventDefault();cards.find(x=>!x.card.hidden)?.card.click()}
 }
 on('atlas',()=>{
   search.value='';libraryKind='all';filterLibrary()
   showPanel('atlas','Varieties','collection')
   if(!compact.matches)search.focus({preventScroll:true})
 })
 // Count quick presses from the last request, even while its weather loads.
 function stepVariety(direction:Direction){
   const index=(collection.indexOf(requestedVariety)+direction+collection.length)%collection.length
   void choose(collection[index],direction)
 }
 on('prevVariety',()=>stepVariety(-1))
 on('nextVariety',()=>stepVariety(1))
 // A tree with one variety still has a stepper for its individual specimens.
 const singleVariety=collection.length===1
 if(singleVariety)for(const id of ['prevVariety','index','nextVariety'])el(id).hidden=true
 const arrowButtons={
   ArrowLeft:el(singleVariety?'prev':'prevVariety'),
   ArrowRight:el(singleVariety?'next':'nextVariety')
 }
 for(const [key,button] of Object.entries(arrowButtons)){
   button.setAttribute('aria-keyshortcuts',key)
   button.title+=key==='ArrowLeft'?' (←)':' (→)'
 }
 on('season',()=>showPanel('weather','Growing season','environment'))
 on('seedMenu',()=>{input('seed').value=String(runs[0].p.seed);showPanel('seed','Individual seed','seedOptions')})
 on('stageInfo',stagePanel)
 on('lighting',()=>showPanel('lighting','Lighting','lightingOptions'))
 on('lightMode',()=>{light=true;appearance()});on('darkMode',()=>{light=false;appearance()})
 on('fullscreen',fullscreen)
 if(!document.fullscreenEnabled)el('fullscreen').hidden=true
 document.addEventListener('fullscreenchange',fullState)
 input('place').onchange=()=>{
   for(const s of seasons){s.place=input('place').value;const ys=availableYears(v,s.place);if(!ys.includes(s.year))Object.assign(s,defaultSeason(ys,s.place))}
   rebuild(1)
 }
 el('seedForm').onsubmit=e=>{
   e.preventDefault();if(model)return
   origin=undefined;seed=clean(+input('seed').value);params.delete('light');params.delete('competition');hide();rebuild(1)
 }
 input('year').onchange=()=>weather(0,input('year').value)
 on('regen',()=>weather(0,'generate'))
 on('shuffle',()=>{hide();if(model)return selectMember(random()%sites.length);origin=undefined;seed=random();params.delete('light');params.delete('competition');rebuild(1)})
 on('nextCrop',()=>{
   hide()
   const advance=(model?Math.floor(selected/sites.length):later)+1
   origin=undefined;imported=undefined
   cycle+=later?1:advance;later=0;params.delete('light');params.delete('competition')
   if(model){selected%=sites.length;sites=orchardSites(model,v,cycle)}
   for(const s of seasons){
     const ys=availableYears(v,s.place).reverse()
     s.year+=advance
     if(s.weatherSeed!==null||!ys.includes(s.year))s.weatherSeed=random()
   }
   position=0;rebuild(1);announce('New blossoms · Crop '+(cycle+1))
 })
 for(const b of root.querySelectorAll<HTMLButtonElement>('[data-mode]'))b.onclick=()=>{
   cancelSwipe();mode=b.dataset.mode as Mode;controls();render()
 }
 on('prev',()=>selectMember(selected-1));on('next',()=>selectMember(selected+1))
 on('single',()=>{if(views.length===2)compare()});on('compare',()=>{if(views.length===1)compare()})
 on('notes',notes);on('export',exports);on('cover',hide);on('dismiss',hide)
 if(model)on('back',cleanup)
 on('byStage',()=>{match=true;controls();render()});on('byDate',()=>{match=false;controls();render()})
 on('lifecycle',()=>play(true))
 on('replay',()=>{stop();play(true)})
 on('mature',()=>{stop();findSuccess()})
 on('play',()=>play())
 on('speed',()=>{speed=speed===4?.5:speed*2;text('speed',speed+'×')})
 on('in',()=>views[0].zoom(.82));on('out',()=>views[0].zoom(1.22));on('fit',()=>views[0].look())
 on('wind',()=>{
   wind=!wind;active('wind',wind);hide()
   if(wind){if(armed){cancelSwipe();render()};wake()}
   else views.forEach(x=>x.wind(0,0))
 })
 on('section',()=>el('slice').hidden?openSection():closeSection())
 on('hideCut',closeSection)
 on('off',clearCut)
 on('again',()=>openSection(true))
 on('long',()=>preset(false));on('across',()=>preset(true))
 on('align',()=>{endSweep(true);if(cut){sectionUI(true);views[0].focusCut(cut)}})
 on('guide',()=>{guide=!guide;sectionUI(true)})
 on('flip',()=>{endSweep(true);if(cut)setCut(flip(cut),true)})
 for(const id of ['tilt','angle','depth'] as const)input(id).oninput=()=>editPlane(id)
 time.oninput=()=>{stop();cancelSwipe();position=track.positionAt(+time.value/1000);render()}
 function keyboard(e:KeyboardEvent){
   if(disposed||e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return
   const target=root.activeElement
   if(e.key==='Escape'){
     if(!el('panel').hidden)hide()
     else if(!el('slice').hidden)closeSection()
     else if(model)cleanup()
     else return
   }else if(!el('panel').hidden||target instanceof HTMLSelectElement||target instanceof HTMLInputElement&&target.type!=='range')return
   else if(!e.shiftKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
     if(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement||target instanceof HTMLElement&&target.isContentEditable)return
     arrowButtons[e.key].click()
   }else if(e.key.toLowerCase()==='s'){if(armed)closeSection();else openSection(true)}
   else if(e.key.toLowerCase()==='r')views[0].look()
   else if(e.key.toLowerCase()==='f')fullscreen()
   else if(e.key===' '&&!(target instanceof HTMLButtonElement))play()
   else return
   e.preventDefault();e.stopPropagation()
 }
 document.addEventListener('keydown',keyboard,true)
 appearance()
 initSeasons()
 create(0)
 if(model){
   const fallback=focus===undefined?Math.min(4,sites.length-1):focusedMember(model,sites)
   const member=clamp(clean(numeric('member',fallback)),0,memberCount()-1)
   selected=restoreMember(sites,member,savedCohort,savedTree(params,v))
   if(params.has('individual')){
     const p=activeSite().individual,cohort=Math.floor(selected/sites.length)
     imported={member:selected,individual:individual(seed,cycle+cohort,
       clamp(numeric('light',p.exposure)),clamp(numeric('competition',p.competition)))}
   }
   if(['specimen','tree','branch'].includes(params.get('mode')!))mode=params.get('mode') as Mode
 }
 if(!['year','weather','other','later'].some(key=>params.has(key))&&(!model||selected<sites.length))
   browseSeason(focus===undefined&&!params.has('individual')&&!params.has('member'),focus)
 rebuild()
 if(params.has('other')){
   compare()
   // A shorter single-season timeline may have clamped the shared playhead.
   position=clamp(numeric('growth',6),0,v.profile?7:6)
   const b=seasons[1]
   const year=numeric('other',0)
   if(params.has('otherWeather')&&validYear(year)){
     b.year=year;b.weatherSeed=clean(numeric('otherWeather',0))
   }else if(availableYears(v,b.place).includes(year)){
     b.year=year;b.weatherSeed=null
   }
   match=params.get('align')==='stage';rebuild()
 }
 if(params.has('cut')){
   const maxSectionDepth=sectionLimit(v)
   const planes=params.getAll('cut').map(value=>{
     const [tilt,rotation,depth]=value.split(',').map(Number)
     return {tilt,rotation,depth}
   })
   if(planes.every(c=>Math.abs(c.tilt)<=90&&Math.abs(c.rotation)<=180&&Math.abs(c.depth)<=maxSectionDepth)){
     const current=planes.pop()!
     previousCuts=planes
     if(mode==='tree'){cut=current;depthRange(current)}
     else setCut(current)
   }
 }
 const [x,y,z,zoom]=(params.get('pose')??'').split(',').map(Number)
 if([x,y,z,zoom].every(Number.isFinite)&&Math.hypot(x,y,z)>.001&&zoom>=.179999&&zoom<=4.000001)
   views[0].look(new Vector3(x,y,z),zoom)
 else if(cut&&mode!=='tree')views[0].focusCut(cut) // Preserve the opening view of older shared studies.
 if(focus!==undefined||position!==6&&params.has('growth')){
   showTimeline(true)
   if(focus!==undefined&&runs[0].reason&&position<focus)
     announce('This specimen did not reach the requested stage. Its history is shown here.')
 }
 return cleanup
}
