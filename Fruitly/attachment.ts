import {hasSeeds} from '../src/engine/fruitly/release.js'
import type {Model} from '../src/engine/tree.js'
import {availableYears,climate,cohorts,develop,individual,locations,prepareWeather,varieties,type History,type Variety} from '../src/engine/fruitly/index.js'
import {focusedMember,orchardSites,siteIndividual,type Member} from '../src/engine/fruitly/crop.js'
import {restoreMember,type StudyRecord} from './record.js'
import {defaultSeason,latestHarvest} from './season.js'

function attachment(model:Model,{site,index,cluster}:Member,member:number):NonNullable<StudyRecord['tree']>{
  return {species:model.species.id,seed:model.seed,branch:site.branch,node:site.site,slot:index,cluster,member,mode:'specimen'}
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
export async function treeStudy(model:Model,position=6,v=varieties.find(x=>x.kind===model.species.form)){
  if(!v||v.kind!==model.species.form)throw Error('No study for this species')
  await prepareWeather(v)
  const sites=orchardSites(model,v,0)
  const member=focusedMember(model,sites),site=sites[member]
  const place=locations(v.kind)[0]
  // Keep one season (and its skin) through every scrub where possible.
  const season=latestHarvest(v,place,site.individual)??(position<6?latestHarvest(v,place,site.individual,position):undefined)
    ??defaultSeason(availableYears(v,place),place)
  return {h:develop(v,climate(v,season),site.individual),tree:attachment(model,site,member)}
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
