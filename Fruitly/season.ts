import {finalLabel,lastPosition,releaseRoute,withRelease} from '../src/engine/fruitly/release.js'
import {availableYears,climate,develop,sample,stageAt,stageNames,type History,type Individual,type Season,type Variety} from '../src/engine/fruitly/index.js'

export function defaultSeason(years:number[],place:string):Season{
  return years.length?{place,year:years[0],weatherSeed:null}:{place,year:2024,weatherSeed:42}
}
export function comparison(a:Season,years:number[]):Season{
  const other=years.length?years[(years.indexOf(a.year)+1)%years.length]:undefined
  if(other!==undefined&&(other!==a.year||a.weatherSeed!==null))return {place:a.place,year:other,weatherSeed:null}
  return {...a,weatherSeed:((a.weatherSeed??42)+1)>>>0}
}
// A focused close-up keeps its attachment. Search only for the requested
// stage, even if this individual will be lost later in the season.
export function latestHarvest(v:Variety,place:string,p:Individual,position=6):Season|undefined{
  const years=availableYears(v,place)
  const choices:Season[]=years.map(year=>({place,year,weatherSeed:null}))
  if(!choices.length)for(let seed=42;seed<50;seed++)choices.push({...defaultSeason([],place),weatherSeed:seed})
  for(const s of choices){
    const h=develop(v,climate(v,s),p)
    if(!h.reason||stageAt(h,h.end)>position)return s
  }
}

export function timeline(h:History,comparing:boolean){
  const stages=stageNames(h.v)
  const shortened=!!h.reason&&!comparing
  const last=shortened?h.maxStage:stages.length-1
  const end=shortened?stageAt(h,h.end):last
  const labels=shortened?[...stages.slice(0,last+1),h.v.profile?.cone?'Cone loss':h.dropped?last<3?'Flower loss':'Fruit drop':'Season end']:stages
  const steps=labels.length-1
  return {
    labels,steps,end,
    stepAt:(position:number)=>position<=last?position:last+(Math.min(position,end)-last)/(end-last),
    positionAt:(step:number)=>step<=last?step:step>=steps?end:last+(step-last)*(end-last)
  }
}

// The release close-up is an illustration attached to the last observation.
// Preserve fractional stops and the short, dated timeline of a failed study.
export function playbackTimeline(h:History,comparing:boolean){
  const dated=timeline(h,comparing)
  if(h.reason&&!comparing)return dated
  const steps=lastPosition(h.v),labels=dated.labels.slice()
  labels[steps]=comparing?'Release':finalLabel(h)
  return {labels,steps,end:steps,stepAt:(n:number)=>n,positionAt:(n:number)=>n}
}
export function playbackFrame(h:History,day:number,position:number){
  const f=sample(h,day),start=lastPosition(h.v)-1
  const route=releaseRoute(h.v)
  const fraction=position-start
  // At the dated opening, take over on the last occupied pose. Otherwise
  // an empty case would flash for a frame before the moving seed appeared.
  if(h.reason||fraction<0||fraction===0&&(start===6||route.when!=='tree')||day<h.days[start])return f
  if(route.when==='intact')return fraction>.61?withRelease(f,(fraction-.61)/.39):f
  return withRelease(f,fraction)
}
