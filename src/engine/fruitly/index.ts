import {clamp, mix, randomSource, smooth} from '../tree.js'
import {feedsOnTree} from './release.js'
import {coneDirection} from './collection.js'
import {expanded,parentProfiles,type Profile} from './profiles.js'
import type {Form} from '../registry.js'
import {records,seasonOpening,synthetic,weatherAt,yearsNeeded} from './regional.js'
export {availableYears,weatherAt,prepareWeather,weatherVersion,stationVersion,cohorts} from './regional.js'
export {taxonomy,labels,speciesId} from './profiles.js'
export {records}
export const version='2.0.0'
export type Species=Form
export type Variety={
  studyKind:'species'|'cultivar',
  key:string,name:string,kind:Species,skin:string,ground:string,flesh:string,flower:string,
  width:number,aspect:number,bloom:number,heat:number,fertility:'cross'|'self'|'seedless'|'sterile',profile?:Profile,
  note:string,source:string
}
import {legacyVarieties,newCultivars,studyFor} from '../cultivars.js'
export {legacyVarieties}
// Keep the original pollination pool and object identity. Appended cultivars
// may have different kernels, dates and shape without affecting old replays.
const parents=new Map<Species,Variety>()
for(const v of [...legacyVarieties,...parentProfiles])if(!parents.has(v.kind))parents.set(v.kind,v)
const additions=newCultivars.map(c=>{
  const parent=parents.get(c.kind)
  if(!parent)throw Error('Missing parent study for '+c.key)
  return studyFor(parent,c)
})
export const varieties=[...legacyVarieties,...expanded,...additions]
export const stages=['Bud','Bloom','Petal fall','Fruit set','Expansion','Ripening','Ripe']
export function stageNames(v:Variety){
  const p=v.profile
  // The original cherry model already slows at stone formation. Use
  // Treely's label for that interval without moving any event dates.
  if(!p)return v.kind==='cherry'?stages.map((s,i)=>i===4?'Pit hardening':s):stages
  const release=p.releaseSeeds||feedsOnTree(v.kind)?p.anatomy==='husk'?'Nut release':'Seed release':p.cone?'Cone drop':'Fruit drop'
  if(p.cone)return ['Cone bud','Pollination','Closure','Cone set','Seed growth','Maturation','Mature cone',release]
  if(v.kind==='sycamore')return ['Bud','Bloom','Pollination','Fruit set','Green head','Drying','Mature head',release]
  if(v.kind==='banksia')return ['Bud','Bloom','Pollination','Fruit set','Developing spike','Drying','Closed follicles',release]
  const flower=p.anatomy==='fig'?['Receptacle','Inner bloom','Pollination']:!p.petals?['Bud','Bloom','Pollination']:stages.slice(0,3)
  return [...flower,'Fruit set',p.anatomy==='stone'?'Pit hardening':p.anatomy==='propagule'?'Germination':'Expansion',
    p.releaseSeeds?'Drying':'Ripening',p.releaseSeeds?'Mature':'Ripe',release]
}
export const dayMs=86400000
export const dateAt=(year:number,day:number)=>new Date(Date.UTC(year,0,1)+Math.floor(day)*dayMs)
export const dateIndex=(year:number,date:Date)=>(date.getTime()-Date.UTC(year,0,1))/dayMs
export function syncDate(day:number,a:number,b:number){
  const d=dateAt(a,day),yr=b+d.getUTCFullYear()-a
  return dateIndex(b,new Date(Date.UTC(yr,d.getUTCMonth(),Math.min(d.getUTCDate(),new Date(Date.UTC(yr,d.getUTCMonth()+1,0)).getUTCDate()))))+day-Math.floor(day)
}
export function idSeed(...fields:(string|number)[]){
  let h=2166136261
  for(const c of fields.join('/'))h=Math.imul(h^c.charCodeAt(0),16777619)
  return h>>>0
}
export const locations=(kind:Species)=>kind==='orange'?['riverside','fresno']:kind==='apple'||kind==='cherry'?['yakima','wenatchee']:[kind]
export type Season={place:string,year:number,weatherSeed:number|null}
export type Weather={lo:number,hi:number,rain:number,light:number}
// Existing station weather spells share immutable daily objects, including
// when a generated study reuses them. Bound only the larger regional working set.
const stationDays=new Map<string,Weather[]>(),regionalDays=new Map<string,Weather[]>()
function readYear(place:string,y:number){
  const archive=records[place]?stationDays:regionalDays
  const key=place+'/'+y
  const cached=archive.get(key)
  if(cached){
    if(archive===regionalDays){archive.delete(key);archive.set(key,cached)}
    return cached
  }
  const data=weatherAt(place).years[y]
  if(!data)throw Error('No complete weather series for '+place+' '+y)
  const w:Weather[]=[],a=data.split(',').map(Number)
  const expected=dateIndex(y,new Date(Date.UTC(y+1,0,1)))
  if(a.length!==4*expected)throw Error('Incomplete daily weather for '+place+' '+y)
  for(let i=0;i<a.length;i+=4)w.push({lo:a[i]/10,hi:a[i+1]/10,rain:a[i+2]/10,light:a[i+3]/100})
  if(archive===regionalDays&&archive.size>=40)archive.delete(archive.keys().next().value!)
  archive.set(key,w)
  return w
}
function makeYear(v:Variety,s:Season,year:number){
  if(s.weatherSeed===null)return readYear(s.place,year)
  const rng=randomSource(idSeed(s.weatherSeed,s.place,year)),ys=Object.keys(weatherAt(s.place).years).map(Number).filter(y=>y!==year)
  const days:Weather[]=[],length=dateIndex(year,new Date(Date.UTC(year+1,0,1)))
  if(!ys.length&&v.profile){
    if(weatherAt(s.place).years[year])ys.push(year)
    else return synthetic(v.profile,length,rng)
  }
  while(days.length<length){
    const pool=readYear(s.place,ys[Math.floor(rng()*ys.length)])
    const n=Math.min(7+Math.floor(rng()*9),length-days.length)
    const start=clamp(days.length+Math.floor(rng()*13)-6,0,pool.length-n)
    days.push(...pool.slice(start,start+n))
  }
  return days
}
export function climate(v:Variety,s:Season){
  const tropical=v.kind==='orange'
  const daily:Weather[]=[],openings=new Map<number,number>()
  const count=yearsNeeded(v)
  for(let i=0;i<count;i++){
    const year=makeYear(v,s,s.year+i)
    if(v.profile)openings.set(daily.length,daily.length+seasonOpening(v.profile,year))
    daily.push(...year)
  }
  const stride=dateIndex(s.year,new Date(Date.UTC(s.year+1,0,1)))
  const totals=[0],water=[0],sun=[0]
  let moisture=.72
  for(const [i,d] of daily.entries()){
    // An overlapping annual cohort and the same cohort opened as the
    // primary season must see the same January moisture baseline.
    if(v.profile&&openings.has(i))moisture=.72
    const temp=(d.lo+d.hi)/2
    moisture=clamp(moisture*.982+.016+d.rain*.016-d.light*.0006,.12,1)
    // New profiles use effective days. Temperature, light and available
    // water modulate the local calendar rather than borrowing orchard heat sums.
    const rate=v.profile?clamp(.86+temp*.005+moisture*.075+d.light*.001, .76,1.16):clamp(temp-(tropical?9:5),0,24)
    totals.push(totals.at(-1)!+rate)
    water.push(water.at(-1)!+moisture)
    sun.push(sun.at(-1)!+d.light)
  }
  const when=(from:number,heat:number)=>{
    let lo=from,hi=daily.length-1
    const goal=totals[from]+heat
    while(lo<hi){const mid=(lo+hi)>>>1;if(totals[mid]<goal)lo=mid+1;else hi=mid}
    return lo
  }
  const budHeat=tropical?182:v.kind==='cherry'?135:176
  return {s,daily,totals,water,sun,when,stride,budHeat,openings}
}
export type Climate=ReturnType<typeof climate>
export type Individual={seed:number,cycle:number,exposure:number,competition:number}
export function individual(seed:number,cycle=0,exposure?:number,competition?:number):Individual{
  const r=randomSource(idSeed(seed,cycle,'site'))
  return {seed,cycle,exposure:exposure??.62+r()*.37,competition:competition??r()*.5}
}
export function develop(v:Variety,c:Climate,p:Individual,offset=0){
  const seed=idSeed(p.seed,p.cycle,v.key)
  // The same individual has a new peel in each recorded or generated season.
  // Keep these draws independent of the fruit's form, anatomy and outcome.
  const year=v.profile&&offset?dateAt(c.s.year,offset).getUTCFullYear():c.s.year
  const skinSeed=idSeed(seed,'skin',c.s.place,year,c.s.weatherSeed??'recorded')
  const skinPhase=randomSource(idSeed(skinSeed,'relief'))()*Math.PI*2
  const roll=(event:string)=>randomSource(idSeed(seed,event))()
  const {daily,when,totals,water}=c,orange=v.kind==='orange',cherry=v.kind==='cherry'
  const profile=v.profile
  const opening=profile?c.openings.get(offset):when(offset,c.budHeat)
  if(opening===undefined)throw Error('Missing weather for cohort starting at day '+offset)
  const bloom=clamp(opening+v.bloom+Math.round((roll('opening')-.5)*11+(1-p.exposure)*9),offset+19,daily.length-28)
  const fall=profile?bloom+(profile.cone?12:profile.anatomy==='fig'?10:7):clamp(when(bloom,orange?44:41),bloom+4,bloom+12)
  const set=fall+4,bud=bloom-12
  const threshold=profile?.cone?-7:profile?.petals===0&&profile.anatomy!=='fig'?-3:-1.1
  let frost=0,pollen=0,wet=0
  for(let d=bloom-2;d<fall;d++){
    const w=daily[d]
    frost=Math.max(frost,clamp((threshold-w.lo)*.28))
    pollen+=clamp((w.hi-7)/14)*clamp(1-w.rain*.12,.08,1)
    wet+=w.rain
  }
  // Estimate compatible bloom in an orchard. No partner trees are observed.
  const window=(partner:Variety)=>{
    const start=clamp(when(offset,c.budHeat)+partner.bloom+2,offset+19,daily.length-28)
    const stop=clamp(when(start,41),start+4,start+12)
    return clamp((Math.min(fall,stop)-Math.max(bloom,start))/(fall-bloom))
  }
  const overlap=v.fertility==='cross'?profile?.58+.42*roll('donor'):Math.max(.30,...legacyVarieties.filter(x=>x.kind===v.kind&&x.key!==v.key).map(window)):1
  const independent=v.fertility==='seedless'||v.fertility==='sterile'
  const transfer=v.fertility==='sterile'?0:clamp(pollen/(fall-bloom+2)*.78*(.74+.26*overlap)+.18+(v.fertility==='self'?.13:0)+.12*roll('orchard'))
  const chance=clamp((independent?.81:transfer)*(1-.88*frost)*(.86+.14*p.exposure),.02,.97)
  const outcome=(key:string)=>profile?randomSource(idSeed(seed,key,c.s.place,year,c.s.weatherSeed??'recorded'))():roll(key)
  const formed=outcome('set')<chance
  const pace=.94+roll('pace')*.1+(1-p.exposure)*.09
  const amount=v.heat*(profile?clamp(pace,.95,1.05):pace)
  const at=(fraction:number)=>{
    const d=when(set,amount*fraction)
    return profile?clamp(d,set+Math.floor(profile.days*.89*fraction),set+Math.ceil(profile.days*1.12*fraction)):d
  }
  const ripe=at(1)
  if(profile&&ripe+profile.retain>=daily.length)throw Error('Weather does not cover seed release')
  const enough=!!profile||totals[ripe]-totals[set]>=amount
  const evalDay=Math.min(at(.23),set+35)
  const earlyWater=(water[evalDay]-water[set])/Math.max(1,evalDay-set)
  const loss=clamp(.07+.35*p.competition+.18*(1-p.exposure)+.14*(1-earlyWater)+frost*.36)
  const aborted=formed&&outcome('drop')<loss
  const end=!formed?fall+2:aborted?Math.max(set+3,at(.12+roll('dropDate')*.24)):ripe
  const reason=!formed?(frost>.4?'Cold injury':independent?'Flower loss':'Insufficient pollen'):aborted?'Early fruit drop':!enough?'Season ended':null
  const seeds=independent||!formed?0:profile?profile.seeds:cherry?1:orange?Math.floor(roll('seeds')*(v.key==='moro'?3:6)):Math.round(1+9*transfer*(.35+.65*roll('seeds')))
  const days=[bud,bloom,fall,set,at(.26),at(.72),ripe]
  const release=end+(!formed||aborted?0:enough?profile?.retain??14:1)
  if(profile)days.push(ripe+profile.retain)
  const labels=stageNames(v)
  const maxStage=profile&&!reason?7:days.reduce((n,x,i)=>x<=end&&(!reason||x<end)?i:n,0)
  const diameter=v.width*(.89+roll('size')*.22)*(1-p.competition*.11)
  const aspect=v.aspect*(.92+.16*roll('aspect'))
  const openStage=profile&&!reason&&seeds>0&&['valves','scales','breakup'].includes(profile.opening)?6.8:null
  const events=days.flatMap((d,i)=>i<=maxStage?[{d,title:labels[i]}]:[])
  if(openStage!==null)events.push({d:mix(ripe,release,openStage-6),title:openLabel(v)})
  if(reason)events.push({d:end,title:profile?.cone&&aborted?'Early cone drop':reason})
  const blemish=roll('scar')
  let scarDay=Infinity
  if(formed){
    if(blemish<.09+.34*frost)scarDay=at(.24)
    else if(cherry){
      for(let i=at(.6);i<=end;i++){
        let rain=0
        for(let j=i-6;j<=i;j++)rain+=daily[j].rain
        if(blemish<clamp(rain*.013,0,.5)){scarDay=i;break}
      }
    }
    if(scarDay<=end)events.push({d:scarDay,title:cherry&&scarDay>=at(.6)?'Rain crack':'Skin scar'})
  }
  events.sort((a,b)=>a.d-b.d)
  const dropped=!formed||aborted

  return {v,c,p,seed,skinSeed,skinPhase,bud,bloom,fall,set,ripe,amount,end,days,labels,events,openStage,maxStage,reason,dropped,release,
    seeds,diameter,aspect,frost,wet,chance,transfer,loss,skew:roll('skew')-.5,blush:.62+roll('blush')*.43,
    sectors:8+Math.floor(roll('segments')*5),blemish,scarDay,overlap,phase:roll('phase')*Math.PI*2}
}
export const openLabel=(v:Variety)=>v.profile?.opening==='breakup'?'Breaking up':v.profile?.anatomy==='husk'?'Open with nuts':'Open with seeds'
export type History=ReturnType<typeof develop>&{
  samara?:{slot:number,other:ReturnType<typeof develop>}
}
export const ramp=(x:number,a:number,b:number)=>smooth((x-a)/(b-a))
export function cohortOffset(c:Climate,i:number){
  return dateIndex(c.s.year,new Date(Date.UTC(c.s.year+i,0,1)))
}
export function dayForStage(h:History,position:number){
  const last=h.days.length-1,i=clamp(Math.floor(position),0,last)
  return mix(h.days[i],h.days[Math.min(i+1,last)],clamp(position-i))
}
export function stageAt(h:History,day:number){
  for(let i=1;i<h.days.length;i++)if(day<h.days[i])return i-1+clamp((day-h.days[i-1])/Math.max(1,h.days[i]-h.days[i-1]))
  return h.days.length-1
}
export function sample(h:History,day:number){
  const {c,v}=h,orange=v.kind==='orange',cherry=v.kind==='cherry'
  const d=clamp(Math.min(day,h.end),0,c.daily.length-1)
  const di=Math.floor(d),next=Math.min(di+1,c.daily.length)
  const mean=(a:number[])=>d>h.set?(mix(a[di],a[next],d-di)-a[h.set])/(d-h.set):0
  const profile=v.profile
  const progress=clamp((mix(c.totals[di],c.totals[next],d-di)-c.totals[h.set])/
    (profile?Math.max(1,c.totals[h.ripe]-c.totals[h.set]):h.amount))
  const swell=cherry||profile?.anatomy==='stone'?.45*ramp(progress,0,.3)+.55*ramp(progress,.51,1):progress**.8
  const light=mean(c.sun)*h.p.exposure
  const scale=clamp(.8+.12*mean(c.water)+.008*light,.76,1.11)
  const ripe=ramp(progress,.62,1)
  const open=ramp(d,h.bud,h.bloom),shed=ramp(d,h.fall-2,h.fall+2)
  const base=profile?Math.min(v.width*.16,profile.flowerSize*.33)*(1+open*.26+shed*.27):(orange?3.6:cherry?2.3:3.1)+open*1.15+shed*1.1
  const width=base+(h.diameter*scale-base)*swell
  // A desert willow's slender capsule elongates after fruit set. A bud
  // with the proportions of a ripe capsule looks like a long green stalk.
  const aspect=v.kind==='chilopsisLinearis'&&swell<.45?mix(3.8,h.aspect,ramp(swell,0,.45)):h.aspect
  const mass=(.00045*width**3)*aspect*(profile?profile.depth*profile.density:1)
  // Keep the dates and the eight integer positions used in saved studies.
  // Woody valves hold a fully open pose. The sycamore stop catches the
  // head midway through dispersal, which continues to the release day.
  const openDay=h.openStage===null?Infinity:dayForStage(h,h.openStage)
  const opening=!h.reason&&profile?.opening==='breakup'?ramp(day,mix(h.ripe,h.release,.66),h.release):
    h.openStage!==null?ramp(day,h.ripe,openDay):
    !h.reason&&profile?.opening==='burst'?ramp(day,mix(h.ripe,h.release,.92),h.release):0
  const released=!!profile&&!h.reason&&day>=h.release
  const before=day<h.bud,fallen=day>=h.release&&!(released&&(profile?.remnant==='case'||profile?.remnant==='axis')&&day<h.release+30)
  const attached=!before&&!fallen
  const index=Math.min(h.maxStage,Math.floor(stageAt(h,h.reason?d:day)))
  const loss=profile?.cone&&h.reason==='Early fruit drop'?'Early cone drop':h.reason
  const stage=before?'Awaiting bud':released?h.labels[7]:fallen?(loss||'Fruit drop'):d>=h.end&&loss?loss:day>=openDay?openLabel(v):h.labels[index]
  const scar=d>=h.scarDay
  // Age the declining organ from its own dates, including on rewind.
  // Late fruit drop starts after set. A cold-injured bloom wilts earlier.
  const decline=h.end<h.set?(h.reason==='Cold injury'?h.bloom:h.fall-2):
    Math.max(h.set,h.end-Math.max(4,(h.end-h.set)*.38))
  const wilt=h.dropped?ramp(d,decline,h.end):0
  return {h,day,stage,index,opening,released,before,fallen,attached,progress,swell,ripe,open,shed,wilt,width,
    height:width*aspect,mass:attached?mass*(released?.6:1):0,light,scar,blush:clamp(h.blush*(.62+.021*light)),weather:c.daily[clamp(Math.floor(day),0,c.daily.length-1)]}
}
export type Frame=ReturnType<typeof sample>&{releaseView?:import('./release.js').ReleaseState}
// In millimetres. Keep the first deterministic draw in the same place
// for both the full model and the small instance in the canopy.
export function pedicelLength(f:Frame,draw:number){
  const v=f.h.v
  const length=coneDirection[v.kind]==='upright'?f.width*.081:
    v.kind==='chilopsisLinearis'?8:
    v.kind==='prunusArmeniaca'?3.2:v.kind==='diospyrosVirginiana'?4.6:
    v.kind==='sycamore'?f.width*.84:v.kind==='prunusCerasus'?29:v.profile?Math.min(63,v.width*.24,Math.max(f.width*.55,v.profile.flowerSize)):
    v.kind==='cherry'?39:v.kind==='orange'?10:18
  return length*(.86+draw*.32)*(.67+.33*ramp(f.progress,0,.43))
}
export function example(v:Variety,c:Climate,from=42){
  for(let i=0;i<500;i++){
    const p=individual((from+i)>>>0)
    if(!develop(v,c,p).reason)return p
  }
  return null
}
