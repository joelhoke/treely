import {factCallout} from '../src/factCallout.js'
import {fruitFact} from './facts/index.js'
import {revealCurrentCard} from '../src/atlasScroll.js'
import {canSection,inspection,lastPosition,releaseState} from '../src/engine/fruitly/release.js'
import {Vector3} from 'three'
import treelyStyle from '../src/style.css?inline'
import {flip,sectionLimit,sweepCut,sweepDuration,type Slice} from './slice.js'
import style from './studio.css?inline'
import {latestHarvest,playbackTimeline as timeline,playbackFrame,defaultSeason,comparison} from './season.js'
import {compatibleModel,replayQuery,savedCuts,savedTree,treeViewQuery,type StudyRecord} from './record.js'
import {legacySpecimen,studyPair,treeStudy} from './attachment.js'
import {btn,icon,layout,pane} from './layout.js'
import {View,homePose,lifecyclePose,orbitTo,type Lighting,type Pose} from './view.js'
import {LeafSway} from './sway.js'
import type {Direction} from './turn.js'
import {availableYears,climate,dateAt,dayForStage,develop,example,individual,locations,weatherAt,cohorts,cohortOffset,prepareWeather,labels,weatherVersion,stationVersion,
 openLabel,stageAt,syncDate,taxonomy,varieties,version,type Frame,type History,type Season} from '../src/engine/fruitly/index.js'
import {catalog} from '../src/engine/catalog.js'
import {normalize} from '../src/geography.js'
import {clamp,type Model} from '../src/engine/tree.js'
import type {Cut} from '../src/render/fruitly/cut.js'
const plates=import.meta.glob<string>('./plates/*.webp',{eager:true,query:'?url&no-inline',import:'default'})
const lights:Record<Lighting,string>={studio:'Studio',daylight:'Daylight','golden-hour':'Golden hour',overcast:'Overcast'}
const random=()=>Math.floor(Math.random()*1e6)
const format=(f:Frame,full=true)=>dateAt(f.h.c.s.year,f.day).toLocaleDateString('en-US',{month:'short',day:'numeric',year:full?'numeric':undefined,timeZone:'UTC'})
const source=(href:string,title:string)=>'<a target="_blank" rel="noreferrer" href="'+href+'">'+title+' ↗</a>'
const download=(blob:Blob,name:string)=>{
  const url=URL.createObjectURL(blob),a=document.createElement('a')
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
export async function mount(container:HTMLElement,host?:Model,leave?:()=>void,focus?:number,replay=true,initialCut?:Cut,transfer?:URLSearchParams){
 const root=container.attachShadow({mode:'open'})
 const el=<T extends HTMLElement=HTMLElement>(id:string)=>root.getElementById(id) as T
 const input=(id:string)=>el<HTMLInputElement>(id)
 const on=(id:string,action:()=>void)=>el(id).onclick=action
 const active=(id:string,value:boolean)=>el(id).setAttribute('aria-pressed',String(value))
 const text=(id:string,value:string)=>{if(el(id).textContent!==value)el(id).textContent=value}
 const params=new URLSearchParams(replay?location.search:transfer)
 const numeric=(key:string,def:number)=>params.has(key)&&Number.isFinite(+params.get(key)!)?+params.get(key)!:def
 const clean=(n:number)=>clamp(Math.round(n),0,4294967295)
 const requested=host?.treeVariety??params.get('treeVariety')??params.get('variety')
 let v=varieties.find(x=>x.key===requested&&(!host||host.species.form===x.kind))??varieties.find(x=>!host||x.kind===host.species.form)!
 if(params.has('treeVariety')&&(v.studyKind!=='cultivar'||params.get('treeVariety')!==v.key||params.has('variety')&&params.get('variety')!==v.key))
   throw Error('Mismatched tree and specimen variety')
 const archiveVersion=()=>v.profile?weatherVersion:stationVersion
 if(params.has('archive')&&params.get('archive')!==archiveVersion()||params.has('model')&&!compatibleModel(v,params.get('model')!))
   throw Error('Study requires another model or archive version')
 let position=focus??clamp(numeric('growth',6),0,lastPosition(v)),speed=1,playing=false,wind=false,match=params.get('align')==='stage'
 const seed=clean(numeric('individual',42))
 let cycle=clean(numeric('crop',0))
 let later=clamp(clean(numeric('later',0)),0,cohorts(v)-1)
 const address=savedTree(params,v)
 const legacy=host&&!params.has('individual')&&(address||['tree','branch'].includes(params.get('mode')??''))
   ?legacySpecimen(host,v,cycle,later,address):undefined
 const entry=host&&!legacy&&!params.has('individual')?await treeStudy(host,position,v):undefined
 const requestedStage=entry?position:undefined
 if(!entry)await prepareWeather(v)
 if(host&&!container.isConnected)return ()=>{}
 // Mount once data is ready so the empty toolbar and measurements never
 // paint at their placeholder widths during an archive request.
 root.innerHTML='<style>'+treelyStyle.replaceAll(':root',':host')+'\n'+style+'</style>'+layout(!!host)
 let origin=entry?.tree??legacy?.tree??address
 if(legacy)later=legacy.cohort
 // Attached records store the first cohort's cycle. Standalone records store the individual's.
 if(origin)cycle+=later
 let single=entry?.h.p??legacy?.individual??individual(seed,cycle,numeric('light',-1)>=0?clamp(numeric('light',0)):undefined,
   numeric('competition',-1)>=0?clamp(numeric('competition',0)):undefined)
 let cut:Cut|null=null
 let previousCuts:Cut[]=[],parkedCuts:Cut[]=[]
 let onSeed=false
 const planes=()=>cut?[...previousCuts,cut]:[]
 function cutTarget(seed:boolean){
   if(seed===onSeed)return
   const outgoing=planes()
   cut=parkedCuts.pop()??null
   previousCuts=parkedCuts;parkedCuts=outgoing;onSeed=seed
   lengthwisePreset=undefined;guide=false;armed=false
   sectionUI(false)
 }
 let framing:{from:Pose,section?:Vector3,progress:number}|undefined
 let returning:{from:Pose,to:Pose,progress:number}|undefined
 let request=0,last=0,clock=0,timeout=0,disposed=false
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const sway=new LeafSway()
 let seasons:Season[]=[],views:View[]=[],runs:History[]=[],frames:Frame[]=[]
 let opener:HTMLElement|null=null
 const main=el('fruitly')
 const compact=matchMedia('(max-width:1190px), (max-aspect-ratio:3/2)')
 const updateTools=()=>main.classList.toggle('strip',compact.matches||seasons.length===2)
 compact.addEventListener('change',updateTools)
 const collection=varieties
 let armed=false,guide=false,guideTimer=0
 let sweep:{id:number,target:Cut|null}|undefined
 let lengthwisePreset:Cut|undefined
 let lighting:Lighting='studio'
 let light=(params.get('theme')??(host?document.getElementById('app')?.dataset.theme:null))==='light'
 const validYear=(n:number)=>Number.isInteger(n)&&n>=1900&&n<=9999
 const time=input('time')
 let track:ReturnType<typeof timeline>
 function announce(message:string){
   text('notice',message);el('notice').hidden=false;clearTimeout(timeout);timeout=window.setTimeout(()=>el('notice').hidden=true,3500)
 }
 function create(i:number){
   const obj=new View(el('pane'+i),sway,(p,from)=>{
     cancelReturn()
     framing=undefined
     if(from&&!reduced.matches){
       sway.orbit(from,p.direction)
       if(sway.active)wake()
     }
     views.forEach(view=>{if(view!==obj)view.setPose(p)})
     showFacing()
   },finishSlice)
   obj.canvas.addEventListener('pointerdown',cancelReturn)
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
 function browseSeason(allowExample:boolean,requested=6){
   const {place}=seasons[0]
   const p=single
   const years=availableYears(v,place)
   const latest=latestHarvest(v,place,p,requested)
   seasons[0]=latest??defaultSeason(years,place)
   // Some individuals never set fruit in the archive. Only collection
   // browsing can substitute an example, never manual inputs or replay.
   if(!latest&&allowExample){
     const c=climate(v,seasons[0])
     const other=example(v,c,single.seed)
     if(other){
       single=other;cycle=other.cycle
       announce('Seed '+p.seed+' never ripened here in the simulation. Showing seed '+single.seed+'.')
     }
   }
   const b=seasons[1]
   if(b&&b.weatherSeed===null&&b.year===seasons[0].year)seasons[1]=comparison(seasons[0],years)
 }
 function build(i:number){
   const env=climate(v,seasons[i])
   runs[i]=studyPair(develop(v,env,single,cohortOffset(env,later)),origin,host)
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
   library?.markCurrent()
   input('seed').value=String(runs[0].p.seed)
   input('place').innerHTML=locations(v.kind).map(p=>'<option value="'+p+'">'+weatherAt(p).name+'</option>').join('')
   input('place').value=s.place
   text('placeName',weatherAt(s.place).name)
   input('year').innerHTML=options(0)
   text('seasonName',s.weatherSeed===null?s.year+(v.profile?' · Regional estimate':' · Recorded'):'Generated · '+s.weatherSeed)
   el('seasonName').dataset.short=s.weatherSeed===null?s.year+(v.profile?' · Regional':' · Station'):'Generated'
   el('regen').hidden=s.weatherSeed===null
   el('sync').hidden=!compare
   main.classList.toggle('long-name',v.name.length>12)
   active('byDate',!match);active('byStage',match)
   sectionUI(!el('slice').hidden)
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
   cancelReturn()
   stop();cancelSwipe();sway.reset()
   seasons.forEach((_,i)=>build(i))
   if(track&&position>=track.end&&track.end<6)position=6
   controls();render(direction)
 }
 function jumpTo(p:number,direction?:Direction){
   if(runs.some(h=>h.openStage!==null&&Math.abs(p-h.openStage)<1e-6)){
     cancelReturn();framing=undefined;showTimeline(true)
   }
   stop();cancelSwipe();position=clamp(p,0,track.end);render(direction)
 }
 function findSuccess(){
   const p=example(v,runs[0].c,single.seed)
   if(!p){announce('No ripe example found for this season.');return}
   origin=undefined;single=p;cycle=p.cycle;later=0;rebuild()
   play(true)
 }
 function weather(i:number,key:string){
   const s=seasons[i]
   const direction=Number(key)<s.year?-1:1
   if(key==='generate')s.weatherSeed=random()
   else {s.weatherSeed=null;s.year=Number(key)}
   rebuild(direction)
 }
 function addComparison(){
   const a=seasons[0]
   seasons.push(comparison(a,availableYears(v,a.place)))
   el('views').insertAdjacentHTML('beforeend',pane(1));create(1)
 }
 function compare(){
   stop();cancelSwipe()
   if(position>=track.end&&track.end<6)position=6
   if(views.length===2){
     views.pop()!.dispose();el('pane1').remove();seasons.length=1;runs.length=1
   }else{
     addComparison();build(1)
     views[1].setPose(views[0].orientation)
   }
   controls();render()
 }
 function describe(f:Frame){
   const w=f.weather
   return icon('temp',15)+((w.lo+w.hi)*.5).toFixed(1)+' °C <b></b>'+icon('rain',15)+w.rain.toFixed(1)+' mm <b></b>'+icon('daylight',16)+w.light.toFixed(1)+' MJ/m²'
 }
 function sampleFrames(){
   const a=runs[0],day=position===track.end&&runs.length===1&&a.reason?a.end:dayForStage(a,position)
   frames=runs.map((h,i)=>playbackFrame(h,!i?day:match?dayForStage(h,position):syncDate(day,a.c.s.year,h.c.s.year),position))
   cutTarget(frames.some(inspection))
 }
 function render(direction?:Direction,camera?:Pose){
   sampleFrames()
   display(direction,camera)
 }
 function display(direction?:Direction,camera?:Pose|Cut){
   if(!el('slice').hidden&&!frames.some(canSection))sectionUI(false)
   const f=frames[0],a=f.h,day=f.day
   const cuts=planes()
   let pose=camera??(framing&&orbitTo(framing.from,lifecyclePose(frames,framing.section),framing.progress))
   for(const [i,view] of views.entries()){
     const cur=frames[i]
     const note=cur.releaseView?.note??''
     text('releaseNote'+i,note);el('releaseNote'+i).hidden=!note
     view.display({frame:cur,cuts:canSection(cur)&&inspection(cur)===onSeed?cuts:[]},pose,reduced.matches?undefined:direction)
     // Older shared sections without a saved pose face the first cut in both panes.
     if(pose&&'tilt' in pose)pose=view.orientation
     view.arm(armed)
     if(views.length>1)text('caption'+i,format(cur)+' · '+cur.stage)
   }
   if(direction&&views.some(view=>view.turning))wake()
   showFacing()
   text('today',format(f));text('stage',f.stage)
   el('mature').hidden=!origin||!a.reason||requestedStage===undefined||requestedStage<=track.end||
     position<track.end||!el('slice').hidden||runs.length>1
   const step=track.stepAt(position)
   time.value=String(Math.round(step*1000))
   time.setAttribute('aria-valuetext',format(f)+' · '+f.stage)
   main.style.setProperty('--completed',(step*100/track.steps)+'%')
   root.querySelectorAll<HTMLElement>('[data-stop]').forEach(b=>{
     const n=Number(b.dataset.stop)
     b.classList.toggle('current',n===Math.floor(step)&&(!f.fallen||views.length===1))
     b.classList.toggle('unreached',views.length>1&&!!a.reason&&n>a.maxStage)
   })
   const weather=el('weather')
   if(weather.dataset.day!==[Math.floor(day),a.c.s.weatherSeed,a.c.s.year,a.c.s.place].join('/')){
     weather.innerHTML=describe(f);weather.dataset.day=[Math.floor(day),a.c.s.weatherSeed,a.c.s.year,a.c.s.place].join('/')
     weather.title='Daily mean of minimum and maximum, precipitation and solar energy'
   }
   const released=inspection(f),span=views[0].releasedSpanMm
   el('sizeMetric').hidden=!released&&(!f.attached||!!f.releaseView)
   el('massMetric').hidden=!f.attached||!!f.releaseView||f.day<a.set
   text('sizeLabel',released&&span?'Span':f.day<a.set?v.profile?.cone?'Cone':'Ovary':'Diameter')
   const measure=(released&&span?span:f.width).toFixed(1),grams=f.mass
   metric('size',measure,'mm')
   if(grams>0&&grams<.1)metric('mass',(grams*1000).toPrecision(2),'mg')
   else metric('mass',grams.toFixed(1),'g')
   text('mobileSize',released?measure+' mm':f.attached&&!f.releaseView?'Ø '+measure+' mm':'')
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
   if(disposed||!playing&&!wind&&!moving&&!returning&&!views.some(view=>view.turning))return
   const dt=last?Math.min(.1,(ms-last)/1000):0;last=ms;clock+=dt
   if(moving){
     if(reduced.matches)sway.reset()
     else sway.step(dt||1/60)
   }
   let camera:Pose|undefined
   if(returning){
     // Use the same 1.25 s ease and frame cap as Treely's recenter.
     returning.progress=reduced.matches?1:Math.min(1,returning.progress+Math.min(dt,.08)/1.25)
     camera=orbitTo(returning.from,returning.to,returning.progress)
     if(returning.progress===1)cancelReturn()
   }
   // Fold the breeze into this frame's pose before submitting any draw.
   if(wind)for(const view of views)view.wind(clock,1,false)
   if(playing){
     if(framing)framing.progress=Math.min(1,framing.progress+dt/.75)
     position=track.positionAt(Math.min(track.steps,track.stepAt(position)+dt*speed/3))
     if(position>=track.end)stop()
     render(undefined,camera)
   }else if(camera){
     for(const view of views){
       if(wind)view.refit(camera)
       else{
         view.setPose(camera)
         if(sway.active)view.draw()
       }
     }
     showFacing()
   }else for(const view of views){
     if(!wind&&!moving&&!view.turning)continue
     view.advanceTurn(dt,reduced.matches)
     if(wind)view.refit()
     else view.draw()
   }
   if(playing||wind||sway.active||returning||views.some(view=>view.turning))request=requestAnimationFrame(frame)
 }
 function wake(){if(!request){last=0;request=requestAnimationFrame(frame)}}
 function cancelReturn(){
   if(!returning)return
   returning=undefined
   el('fit').removeAttribute('aria-busy')
 }
 function recenter(){
   finishTurns()
   framing=undefined
   const from=views[0].orientation,to=homePose()
   if(reduced.matches||from.direction.distanceToSquared(to.direction)<1e-12&&Math.abs(from.zoom-1)<1e-6){
     views[0].look()
     return
   }
   returning={from,to,progress:0}
   el('fit').setAttribute('aria-busy','true')
   wake()
 }
 function finishTurns(){
   for(const view of views)if(view.turning){view.finishTurn();view.draw()}
 }
 function play(restart=false){
   if(playing){stop();return}
   cancelSwipe();finishTurns()
   const focused=root.activeElement===el('lifecycle')
   if(restart||el('timeline').hidden||position>=track.end-.0001){
     cancelReturn()
     sway.reset()
     showTimeline(true)
     if(!el('slice').hidden)sectionUI(false)
     position=0;cutTarget(false)
     const from=views[0].orientation
     const progress=reduced.matches?1:0
     // A section rotates with the opening flower. Take its bearing at
     // bud stage once, then hold that angle as the stalk bends.
     if(cut){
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
   const view=views.find((_,i)=>canSection(frames[i]))
   const facing=view?.facing(cut)??1
   text('cutTitle',facing<-.05?'Cut faces away':facing<.09?'Edge-on cut':'Section plane')
   el('align').classList.toggle('hint',facing<.09)
 }
 function sectionUI(open:boolean,preview=false){
   const editing=open&&!armed&&!!cut
   main.classList.toggle('cutting',open)
   main.classList.toggle('armed',armed)
   active('section',open||!!cut)
   el('section').setAttribute('aria-expanded',String(open))
   el('slice').hidden=!open
   el('slice').setAttribute('aria-busy',String(!!sweep))
   if(armed)text('cutTitle',cut?'Slice again':'Slice specimen')
   else if(!preview)showFacing()
   text('cutPrompt',cut?'Swipe through the remaining piece, or choose another preset.':onSeed?'Swipe across the released specimen, or choose a preset.':position<2?'Swipe across the blossom to cut it, or choose a preset.':'Swipe across the fruit to cut it, or choose a preset.')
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
   if(!frames.some(canSection)){
     if(frames.every(f=>f.releaseView&&!f.h.seeds)){announce('This fruit has no seeds. Rewind to section the ripe fruit.');return}
     announce(el('timeline').hidden?'Choose Play lifecycle to cut the blossom before it drops.':frames.some(f=>f.releaseView)?'Finish release to inspect the seed, or rewind to inspect the fruit.':'Rewind to an attached blossom or fruit to make a cut.');return
   }
   stop();cancelReturn();sway.reset();finishTurns();wind=false;active('wind',false)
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
   animateSweep(null,interrupted?sweepDuration.retreat:sweepDuration.whole,t=>{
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
   const view=views.find((_,index)=>canSection(frames[index]))??views[0]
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
   animateSweep(target,intact?sweepDuration.whole:sweepDuration.edit,t=>setCut(sweepCut(start,target,t),true))
 }
 function recipe(f:Frame){
   const h=f.h,{direction,zoom}=views[0].orientation
   const station=weatherAt(h.c.s.place),cohort=later
   const fruitCuts=onSeed?parkedCuts:planes(),seedCuts=onSeed?planes():parkedCuts
   return {camera:{direction:direction.toArray(),zoom},version,weatherVersion:archiveVersion(),cohort,position,align:match?'stage' as const:'date' as const,secondCycle:cohort>0,variety:v.key,individual:h.p,season:h.c.s,station:station.id,coordinates:[station.lat,station.lon],weatherType:h.c.s.weatherSeed!==null?'generated':v.profile?'regional':'station',day:f.day,date:format(f),stage:f.stage,
     cut:fruitCuts.at(-1)??null,...(fruitCuts.length>1?{previousCuts:fruitCuts.slice(0,-1)}:{}),...(seedCuts.length?{seedCuts}:{}),
     ...(f.releaseView?{release:{...f.releaseView,spanMm:views[frames.indexOf(f)].releasedSpanMm}}:{}),attached:f.attached,diameterMm:f.width,massGrams:f.mass,weather:f.weather,events:h.events,
     anatomy:{ovulesOrSeeds:f.day<h.set?0:h.seeds,scar:f.scar,aspect:h.aspect,segments:v.kind==='orange'||v.profile?.anatomy==='citrus'?h.sectors:undefined},
     sources:{variety:v.source,weather:station.noaa||station.power,solar:station.power},
     tree:origin} satisfies StudyRecord & Record<string,unknown>
 }
 let disposeSeed:(()=>void)|undefined
 function closePreview(){
   disposeSeed?.()
   disposeSeed=undefined
 }
 function hide(){
   closePreview()
   el('cover').hidden=el('panel').hidden=true
   opener?.setAttribute('aria-expanded','false');opener?.focus({preventScroll:true})
   opener=null;el('drawer').replaceChildren()
 }
 function showPanel(kind:string,title:string,content:string){
   stop()
   closePreview()
   opener=el(({weather:'season',seed:'seedMenu',inspect:'notes',stage:'stageInfo'} as Record<string,string>)[kind]??kind)
   opener?.setAttribute('aria-expanded','true')
   text('panelName',title)
   el('panelTaxon').hidden=kind!=='inspect'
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
   const stages=track.labels.map((name,i)=>({name,i}))
   if(h.openStage!==null)stages.splice(7,0,{name:openLabel(v),i:h.openStage})
   const step=track.stepAt(position)
   const current=h.openStage!==null&&step>=h.openStage&&step<7?h.openStage:Math.floor(step)
   drawer('stage','Development','<div class="events">'+stages.map(({name,i})=>{
     const loss=!compare&&!!h.reason&&i>h.maxStage
     const date=compare&&!!h.reason&&i>h.maxStage?'Unreached':!loss&&i>=h.days.length?'After maturity':format({...frames[0],day:loss?h.end:dayForStage(h,i)},h.release>=h.c.stride)
     const state=compare&&!!h.reason&&i>h.maxStage?'unreached':i===current?'current':''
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
 function inspect(){
   const parent=parents.get(v.kind)!,study=runs[0]
   const station=weatherAt(seasons[0].place)
   const years=Object.keys(station.years)
   const provenance=(v.profile?'NASA POWER regional estimates of temperature, precipitation and solar energy. ':'NOAA station observations of temperature and precipitation with NASA POWER solar estimates. ')+
     (years.length?years.length+' complete calendar years ('+years[0]+'–'+years.at(-1)+'). Generated weather resamples 7–15 day local spells.':'Generated weather follows local latitude and biome.')+
     ' Only complete growing periods are offered. Archive '+archiveVersion()+'.'
   const evidence=v.profile?.sources.filter(([,url])=>url!==v.source).map(([name,url])=>source(url,name)).join(' · ')??''
   const history=frames.map((f,i)=>{
     const h=f.h
     const last=releaseState(h,1)
     const ending=h.reason?'':'<button data-ending="'+i+'">'+last.stage+'<span>After maturity</span></button>'
     const reason=h.reason==='Insufficient pollen'?'The model estimated insufficient pollen transfer during bloom.':h.reason==='Cold injury'?'The model estimated frost damage during bloom.':h.reason==='Early fruit drop'?'The model combined exposure, water availability and competition when calculating early loss.':h.reason==='Season ended'?'The available season ended before ripening.':h.reason?'The flower did not retain a fruit.':'This simulation reached maturity.'
     const name=h.c.s.weatherSeed===null?(v.profile?'Regional estimate · ':'Recorded weather · ')+h.c.s.year:'Generated weather · '+h.c.s.year+' · Seed '+h.c.s.weatherSeed
     const fertility=v.fertility==='sterile'?'Sterile':v.fertility==='seedless'?'Seedless':v.fertility==='self'?'Self-fertile':'Cross-pollinated'
     const events=h.events.map(e=>'<button data-event="'+i+':'+e.d+'">'+e.title+'<span>'+format({...f,day:e.d},!!v.profile)+'</span></button>').join('')
     return `<section class="line inspect-season">
       <h3>${name}</h3>
       <div class="data">${describe(f)}</div>
       <details><summary>Pollination &amp; exposure</summary>
         <p>Exposure ${Math.round(h.p.exposure*100)}% · ${fertility}</p>
         <p>${v.fertility==='cross'?'Estimated bloom overlap '+Math.round(h.overlap*100)+'% · ':''}Set probability ${Math.round(h.chance*100)}% · Rain during bloom ${h.wet.toFixed(1)} mm</p>
       </details>
       <div class="events">${events}${ending}</div>
       <p>${reason}${h.reason?'':' '+last.note}</p>
     </section>`
   }).join('')
   const image=plates['./plates/'+v.key+'.webp']
   const plate=`<img src="${image}" alt="${v.name}"><span>${v.fertility==='sterile'?'Sterile fruit':'Specimen'}</span>`
   const hasSeed=parent.origin.route!=='sucker'&&v.fertility!=='sterile'
   text('panelTaxon',taxonomy[v.kind])
   drawer('inspect',v.name,`
     <div class="shoot-study seed-study">${hasSeed?'<canvas id="seedPreview"></canvas><span id="seedLabel">Seed</span>':plate}</div>
     ${factCallout(fruitFact(v))}
     <section class="specimen-note"><h3>${v.profile?.cone?'Cone':'Fruit'} details</h3>
       <p>${v.note}</p>
       ${hasSeed&&(!study.seeds||study.reason)?'<p>The preview shows a reference from the parent species. This crop produced no mature seeds.</p>':''}
     </section>
     ${history}
     <button class="primary" id="example">Play a ripe example</button>
     <details class="references">
       <summary>Sources &amp; simulation</summary>
       ${source(v.source,'Specimen reference')} ${evidence}
       <h3>Simulated individual · ${study.p.seed}</h3>
       <p>Crop ${study.p.cycle+1}. Opening, pollen transfer, growth, dimensions and losses are estimates. Shape and timing vary with the seed and local exposure.</p>
       <h3>Weather sources</h3>
       <p>${station.name} · ${station.lat}°, ${station.lon}°. ${provenance}</p>
       ${station.noaa?source(station.noaa,'NOAA GHCN-Daily')+' ':''}${source(station.power,'NASA POWER')}
       <p>Fruitly model ${version} · Illustrative botany</p>
     </details>`)
   if(hasSeed){
     const canvas=el<HTMLCanvasElement>('seedPreview')
     void import('./seedPreview.js').then(({seedPreview})=>{
       if(!canvas.isConnected)return
       const picture=seedPreview(canvas,parent,study)
       disposeSeed=picture.dispose
       el('seedLabel').innerHTML=icon('orbit',16)+picture.label
     }).catch(()=>{
       // Preserve the study even if this device cannot allocate another WebGL context.
       if(canvas.isConnected)canvas.parentElement!.innerHTML=plate
     })
   }
   on('example',()=>{hide();findSuccess()})
   root.querySelectorAll<HTMLElement>('[data-ending]').forEach(b=>b.onclick=()=>{
     if(b.dataset.ending==='1'&&!match){match=true;controls()}
     hide();jumpTo(track.end)
   })
   root.querySelectorAll<HTMLElement>('[data-event]').forEach(b=>b.onclick=()=>{
     const [i,d]=b.dataset.event!.split(':').map(Number)
     if(i===1&&!match){match=true;controls()}
     const h=runs[i]
     const pos=h.openStage!==null&&dayForStage(h,h.openStage)===d?h.openStage:stageAt(h,d)
     hide();jumpTo(pos)
   })
 }
 const target=host?'treely':undefined
 // A separately deployed studio can point to its companion atlas. Otherwise
 // load the shared viewer only after a visitor asks to see the whole tree.
 const localViewer=new URLSearchParams(location.search).get('treely')==='1'
 on('viewTree',()=>{
   stop()
   const q=treeViewQuery(recipe(frames[0]),host?.seed)
   const remote=!host&&import.meta.env.VITE_TREELY_URL
   if(!host&&!remote||localViewer)q.set('treely','1')
   if(light)q.set('theme','light')
   const url=new URL(remote||location.pathname,location.href)
   url.search=q.toString()
   location.assign(url)
 })
 function savedQuery(records:StudyRecord[]){
   const q=replayQuery(records,target)
   if(localViewer)q.set('treely','1')
   return q
 }
 function exports(){
   finishTurns()
   drawer('export','Export study','<p>Keep a record of this specimen and its growing conditions.</p><div class="events"><button id="png">Current view <span>PNG</span></button><button id="json">Specimen record <span>JSON</span></button><button id="glb">Whole model <span>GLB</span></button><button id="link">Copy study link '+icon('link')+'</button><button id="openRecord">Open saved study <span>JSON</span></button><input id="recordFile" type="file" accept=".json,application/json" hidden></div><p>The 3D model keeps the specimen intact. The image preserves the visible cut.</p>')
   const name='fruitly-'+v.key+'-'+runs[0].p.seed
   if(!frames[0].attached&&!inspection(frames[0])){
     const button=el<HTMLButtonElement>('glb')
     button.disabled=true;button.textContent='No attached specimen to export'
   }
   on('openRecord',()=>input('recordFile').click())
   input('recordFile').onchange=async()=>{
     const file=input('recordFile').files?.[0]
     if(!file)return
     try{
       if(file.size>2e6)throw Error('Large file')
       const q=savedQuery(JSON.parse(await file.text()))
       location.assign(location.pathname+'?'+q)
     }catch{hide();announce('Choose a Fruitly '+version+' record.')}
   }
   on('png',()=>{
     const c=document.createElement('canvas'),ctx=c.getContext('2d')!
     c.width=views.reduce((a,x)=>a+x.canvas.width,0);c.height=views[0].canvas.height
     ctx.fillStyle=light?'#f3f5ec':'#111618';ctx.fillRect(0,0,c.width,c.height)
     let x=0;for(const view of views){ctx.drawImage(view.canvas,x,0);x+=view.canvas.width}
     c.toBlob(b=>b&&download(b,name+'.png'));hide()
   })
   on('json',()=>{download(new Blob([JSON.stringify(frames.map(recipe),null,2)],{type:'application/json'}),name+'.json');hide()})
   on('glb',async()=>{
     const button=el<HTMLButtonElement>('glb');button.disabled=true
     try{
       const file=await views[0].glb(recipe(frames[0]))
       download(file,name+'.glb');hide()
     }catch(e){announce('Could not export this model.');console.error(e)}finally{button.disabled=false}
   })
   on('link',async()=>{
     const p=savedQuery(frames.map(recipe))
     const link=location.origin+location.pathname+'?'+p
     try{await navigator.clipboard.writeText(link);hide();announce('Study link copied')}
     catch{el('drawer').insertAdjacentHTML('beforeend','<input id="copy" readonly>');input('copy').value=link;input('copy').select()}
   })
 }
 function cleanup(){
   if(disposed)return
   closePreview()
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
   if(origin)single=individual(single.seed,cycle)
   origin=undefined
   const reset=next.kind!==v.kind
   if(reset&&views.length===2)compare()
   v=next;later=0
   if(reset||[...planes(),...parkedCuts].some(c=>Math.abs(c.depth)>sectionLimit(v))){
     endSweep();previousCuts=[];parkedCuts=[];cut=null;lengthwisePreset=undefined;onSeed=false;sectionUI(false)
   }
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
 const parents=new Map(catalog.map(p=>[p.form,p]))
 const search=input('librarySearch')
 let libraryKind='all'
 const filters=root.querySelectorAll<HTMLButtonElement>('[data-library]')
 let library:ReturnType<typeof buildLibrary>|undefined
 function buildLibrary(){
   const groups=new Map<string,HTMLElement>()
   const counts=new Map<string,number>()
   for(const x of collection)counts.set(x.kind,(counts.get(x.kind)??0)+1)
   const cards=collection.map(x=>{
     const card=document.createElement('button')
     card.className='card';card.dataset.variety=x.key
     const url=plates['./plates/'+x.key+'.webp']
     const name=labels[x.kind]
     card.innerHTML='<div class="thumb">'+(url?'<img loading="lazy" src="'+url+'" alt="">':'')+'</div><span>'+x.name+
       (x.studyKind==='cultivar'?'<small>'+name+'</small>':counts.get(x.kind)!>1?'<small>Species</small>':'')+'</span>'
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
     const terms=normalize([name,taxonomy[x.kind],x.name,x.key,type,...parents.get(x.kind)!.aliases].join(' '))
     return {card,kind:x.kind,type,studyKind:x.studyKind,terms,name:normalize(x.name)}
   })
   let selectedCard:HTMLButtonElement|undefined
   function markCurrent(){
     const card=cards[collection.indexOf(v)].card
     if(card===selectedCard)return
     selectedCard?.setAttribute('aria-current','false')
     card.setAttribute('aria-current','true')
     selectedCard=card
   }
   markCurrent()
   return {cards,groups,markCurrent}
 }
 function filterLibrary(){
   const {cards,groups}=library??=buildLibrary()
   el('panel').scrollTop=0
   const query=normalize(search.value),words=query.split(' '),species=new Set<string>()
   let count=0,cultivars=0
   for(const item of cards){
     item.card.hidden=libraryKind!=='all'&&libraryKind!==item.type||!words.every(word=>item.terms.includes(word))
     if(item.card.hidden)continue
     item.card.classList.toggle('exact',item.name===query)
     count++;species.add(item.kind)
     if(item.studyKind==='cultivar')cultivars++
   }
   for(const [kind,group] of groups)group.hidden=!species.has(kind)
   for(const button of filters)button.setAttribute('aria-pressed',String(button.dataset.library===libraryKind))
   text('found',count?species.size+' species · '+cultivars+(cultivars===1?' variety':' varieties')+' · '+count+' '+(count===1?'study':'studies'):'No matching specimens')
 }
 for(const button of filters)button.onclick=()=>{libraryKind=button.dataset.library!;filterLibrary()}
 search.oninput=filterLibrary
 search.onkeydown=e=>{
   if(e.key!=='Enter'||!library)return
   e.preventDefault()
   const shown=library.cards.filter(x=>!x.card.hidden)
   const first=shown.find(x=>x.card.classList.contains('exact'))??shown[0]
   first?.card.click()
 }
 on('atlas',()=>{
   search.value='';libraryKind='all';filterLibrary()
   showPanel('atlas','Varieties','collection')
   if(!compact.matches)search.focus({preventScroll:true})
   revealCurrentCard(el('panel'))
 })
 // Count quick presses from the last request, even while its weather loads.
 function stepVariety(direction:Direction){
   const index=(collection.indexOf(requestedVariety)+direction+collection.length)%collection.length
   void choose(collection[index],direction)
 }
 on('prevVariety',()=>stepVariety(-1))
 on('nextVariety',()=>stepVariety(1))
 const arrowButtons={ArrowLeft:el('prevVariety'),ArrowRight:el('nextVariety')}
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
   e.preventDefault()
   hide()
   const next=clean(+input('seed').value)
   if(next===single.seed)return
   origin=undefined;single=individual(next,cycle);rebuild(1)
 }
 input('year').onchange=()=>weather(0,input('year').value)
 on('regen',()=>weather(0,'generate'))
 on('shuffle',()=>{hide();origin=undefined;single=individual(random(),cycle);rebuild(1)})
 on('nextCrop',()=>{
   hide()
   const advance=later+1
   origin=undefined;cycle++;later=0
   single=individual(single.seed,cycle)
   for(const s of seasons){
     const ys=availableYears(v,s.place).reverse()
     s.year+=advance
     if(s.weatherSeed!==null||!ys.includes(s.year))s.weatherSeed=random()
   }
   position=0;rebuild(1);announce('New blossoms · Crop '+(cycle+1))
 })
 on('single',()=>{if(views.length===2)compare()});on('compare',()=>{if(views.length===1)compare()})
 on('notes',inspect);on('export',exports);on('cover',hide);on('dismiss',hide)
 if(host)on('back',cleanup)
 on('byStage',()=>{match=true;controls();render()});on('byDate',()=>{match=false;controls();render()})
 on('lifecycle',()=>play(true))
 on('replay',()=>{stop();play(true)})
 on('mature',()=>{stop();findSuccess()})
 on('play',()=>play())
 on('speed',()=>{speed=speed===4?.5:speed*2;text('speed',speed+'×')})
 on('in',()=>views[0].zoom(.82));on('out',()=>views[0].zoom(1.22));on('fit',recenter)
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
     else if(host)cleanup()
     else return
   }else if(!el('panel').hidden||target instanceof HTMLSelectElement||target instanceof HTMLInputElement&&target.type!=='range')return
   else if(!e.shiftKey&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
     if(target instanceof HTMLInputElement||target instanceof HTMLTextAreaElement||target instanceof HTMLElement&&target.isContentEditable)return
     arrowButtons[e.key].click()
   }else if(e.key.toLowerCase()==='s'){if(armed)closeSection();else openSection(true)}
   else if(e.key.toLowerCase()==='i')inspect()
   else if(e.key.toLowerCase()==='r')recenter()
   else if(e.key.toLowerCase()==='f')fullscreen()
   else if(e.key===' '&&!(target instanceof HTMLButtonElement))play()
   else return
   e.preventDefault();e.stopPropagation()
 }
 document.addEventListener('keydown',keyboard,true)
 appearance()
 initSeasons()
 create(0)
 if(!['year','weather','other','later'].some(key=>params.has(key))&&!later){
   if(entry&&entry.h.c.s.place===seasons[0].place)seasons[0]={...entry.h.c.s}
   else browseSeason(!origin&&focus===undefined&&!params.has('individual')&&!params.has('member'),focus)
 }
 // Resolve saved seasons and sections before constructing any 3D study.
 // An interim single-season timeline can also truncate a shared playhead.
 if(params.has('other')){
   addComparison()
   position=clamp(numeric('growth',6),0,lastPosition(v))
   const b=seasons[1]
   const year=numeric('other',0)
   if(params.has('otherWeather')&&validYear(year)){
     b.year=year;b.weatherSeed=clean(numeric('otherWeather',0))
   }else if(availableYears(v,b.place).includes(year)){
     b.year=year;b.weatherSeed=null
   }
 }
 seasons.forEach((_,i)=>build(i))
 controls();sampleFrames()
 const [x,y,z,zoom]=(params.get('pose')??'').split(',').map(Number)
 const pose=[x,y,z,zoom].every(Number.isFinite)&&Math.hypot(x,y,z)>.001&&zoom>=.179999&&zoom<=4.000001
   ?{direction:new Vector3(x,y,z).normalize(),zoom}:undefined
 if(!replay&&initialCut&&frames[0].attached){
   // Treely supplies the stalk and shoot. In the studio the same section
   // must follow Fruitly’s curved pedicel to keep the leaf attached.
   if(!initialCut.tilt&&!initialCut.depth){
     display(undefined,pose)
     lengthwisePreset={...initialCut,tilt:views[0].stemTilt(initialCut.rotation)}
     cut=lengthwisePreset
   }else cut=initialCut
 }else{
   previousCuts=savedCuts(params,v,onSeed?'seedCut':'cut')
   parkedCuts=savedCuts(params,v,onSeed?'cut':'seedCut')
   cut=previousCuts.pop()??null
 }
 if(cut){depthRange(cut);sectionUI(true)}
 display(undefined,pose??cut??undefined)
 const lost=requestedStage!==undefined&&runs[0].reason&&position<requestedStage
 if(focus!==undefined||lost||position!==6&&params.has('growth')){
   showTimeline(true)
   if(lost)
     announce('This specimen did not reach the requested stage. Its history is shown here.')
 }
 return cleanup
}
