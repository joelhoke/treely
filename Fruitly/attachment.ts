import {hasSeeds} from '../src/engine/fruitly/release.js'
import {generateTree,type Model} from '../src/engine/tree.js'
import {availableYears,climate,cohortOffset,cohorts,develop,individual,locations,prepareWeather,varieties,type History,type Variety} from '../src/engine/fruitly/index.js'
import {focusedMember,orchardSites,pairedSamara,siteIndividual,type Member} from '../src/engine/fruitly/crop.js'
import {replayQuery,restoreMember,savedTree,type StudyRecord} from './record.js'
import {defaultSeason,latestHarvest} from './season.js'

function attachment(model:Model,{site,index,cluster}:Member,member:number):NonNullable<StudyRecord['tree']>{
  return {species:model.species.id,...(model.treeVariety?{treeVariety:model.treeVariety}:{}),seed:model.seed,branch:site.branch,node:site.site,slot:index,cluster,member,mode:'specimen'}
}

// Resolve an old branch or tree link once, without building a canopy in Studio.
export function legacySpecimen(model:Model,v:Variety,cycle:number,later:number,address?:StudyRecord['tree']){
  const sites=orchardSites(model,v,cycle),n=sites.length
  const member=Math.min(address?.member??Math.min(4,n-1),cohorts(v)*n-1)
  const selected=restoreMember(sites,member,later,address)
  const site=sites[selected%n],cohort=Math.floor(selected/n)
  return {tree:attachment(model,site,selected),individual:siteIndividual(site,cohort),cohort}
}

// Treely's close-up and the standalone study follow the same flower.
// A failed season must never silently substitute a different attachment.
export function selectedStudy(model:Model){
  return varieties.find(x=>x.kind===model.species.form&&(!model.treeVariety||x.key===model.treeVariety))
}
export async function treeStudy(model:Model,position=6,v:Variety|undefined=selectedStudy(model)){
  if(!v||v.kind!==model.species.form||model.treeVariety&&model.treeVariety!==v.key)throw Error('No study for this tree')
  await prepareWeather(v)
  const sites=orchardSites(model,v,0)
  const member=focusedMember(model,sites),site=sites[member]
  const place=locations(v.kind)[0]
  // Keep one season (and its skin) through every scrub where possible.
  const season=latestHarvest(v,place,site.individual)??(position<6?latestHarvest(v,place,site.individual,position):undefined)
    ??defaultSeason(availableYears(v,place),place)
  return {h:pairedSamara(develop(v,climate(v,season),site.individual),sites,member),tree:attachment(model,site,member)}
}

// Resolve the companion from the original node even for an imported
// Studio link. Its fruit set and date of separation remain independent.
export function studyPair(h:History,tree?:StudyRecord['tree'],host?:Model){
  if(h.v.kind!=='acerRubrum'||!tree)return pairedSamara(h)
  const model=host??generateTree({species:tree.species,seed:tree.seed,treeVariety:tree.treeVariety})
  const sites=orchardSites(model,h.v,h.p.cycle)
  return pairedSamara(h,sites,restoreMember(sites,tree.member,0,tree)%sites.length)
}

// A reverse trip from Studio may carry a chosen weather year, an edited
// individual or a later cohort. Never substitute the tree's default harvest.
export async function studyOnTree(model:Model,q:URLSearchParams){
  const v=varieties.find(x=>x.key===q.get('variety')&&x.kind===model.species.form)
  if(!v||model.treeVariety&&v.key!==model.treeVariety||q.get('species')!==model.species.id||
    q.has('treeVariety')&&q.get('treeVariety')!==model.treeVariety)throw Error('Mismatched specimen')
  const tree=savedTree(q,v)
  if(q.has('member')&&(!tree||tree.seed!==model.seed))throw Error('Invalid tree attachment')
  const cohort=Number(q.get('later'))
  const p=individual(Number(q.get('individual')),Number(q.get('crop'))+(tree?cohort:0),Number(q.get('light')),Number(q.get('competition')))
  const season={place:q.get('site')??'',year:Number(q.get('year')),weatherSeed:q.has('weather')?Number(q.get('weather')):null}
  const record:StudyRecord={
    version:q.get('model')??'',weatherVersion:q.get('archive')??'',variety:v.key,tree,individual:p,
    season,cohort,secondCycle:cohort>0,position:Number(q.get('growth')),align:'stage',cut:null
  }
  // Reuse the record validator before reading arbitrary years or weather.
  replayQuery([record])
  await prepareWeather(v)
  const c=climate(v,season)
  return {h:studyPair(develop(v,c,p,cohortOffset(c,cohort)),tree,model),tree}
}

// Playback alone needs a viable next generation. Keep Inspect and Studio
// tied to the actual attachment, even if the failed crop had begun setting seed.
export function seedHistory(tracked:History){
  if(hasSeeds(tracked))return tracked
  const {v,c,p}=tracked
  const candidates=varieties.filter(other=>other.kind===v.kind&&other.fertility!=='sterile'&&other.fertility!=='seedless')
  for(const variety of [v,...candidates.filter(other=>other!==v)]){
    if(!candidates.includes(variety))continue
    const years=availableYears(variety,c.s.place).filter(y=>y!==c.s.year)
    for(const season of [c.s,...years.map(year=>({place:c.s.place,year,weatherSeed:null}))]){
      const env=variety===v&&season===c.s?c:climate(variety,season)
      for(let i=1;i<=500;i++){
        const h=develop(variety,env,individual((p.seed+i)>>>0))
        if(hasSeeds(h))return h
      }
    }
  }
}
