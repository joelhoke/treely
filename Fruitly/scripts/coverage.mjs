// From Fruitly use node --import tsx scripts/coverage.mjs
import {writeFileSync} from 'node:fs'
import {lastPosition,releaseRoute} from '../../src/engine/fruitly/release.ts'
import {fruitFact} from '../facts/index.ts'
import {catalog} from '../../src/engine/catalog.ts'
import {cultivars} from '../../src/engine/cultivars.ts'
import {availableYears,climate,cohorts,dateAt,labels,locations,prepareWeather,speciesId,stationVersion,taxonomy,varieties,version,weatherAt,weatherVersion} from '../../src/engine/fruitly/index.ts'
import {yearsNeeded} from '../../src/engine/fruitly/regional.ts'
const regions={},entries=[]
const selected=new Map(cultivars.map(c=>[c.key,c]))
const routes={
  juglansRegia:'https://ucanr.edu/sites/default/files/2020-09/335706.pdf#page=6',
  juglansNigra:'https://www.aces.edu/blog/topics/forestry/nuts-of-alabama-walnuts/',
  caryaIllinoinensis:'https://ask.ifas.ufl.edu/publication/HS229',
  caryaLaciniosa:'https://bioimages.vanderbilt.edu/pages/carya-fruits.htm',
  caryaOvata:'https://bioimages.vanderbilt.edu/pages/carya-fruits.htm',
  prunusAmygdalus:'https://www.almonds.com/sites/default/files/2021-06/Almond%20Lifecycle%20Infographic_Web.pdf#page=2',
  pistaciaVera:'https://postharvest.ucdavis.edu/produce-facts-sheets/pistachio',
  citrusAustralasica:'https://citrusvariety.ucr.edu/crc3665',
  asiminaTriloba:'https://hgic.clemson.edu/factsheet/pawpaw/',
  eriobotryaJaponica:'https://landscapeplants.oregonstate.edu/plants/eriobotrya-japonica',
  phoenixDactylifera:'https://ucanr.edu/sites/HodelPalmsTrees/files/362060.pdf#page=5',
  maga:'https://nfsl.contentdm.oclc.org/digital/api/collection/p17053coll2/id/47194/download#page=2',
  apple:'https://inspection.canada.ca/en/plant-varieties/plants-novel-traits/applicants/directive-94-08/biology-documents/malus-domestica',
  cherry:'https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/wild-cherry',
  cacao:'https://www.cocoaresearch.org.uk/get_file.php?ext=pdf&file=ALL83B+allen+in+search+of+the+perfect+cocoa+bean+%282020_01_20+09_16_53+UTC%29.pdf&sub=publications#page=3',
  brazil:'https://www.kew.org/sites/default/files/2022-09/UKS2-Habitats-rainforests-pre-and-post-visit-resources.pdf#page=7'
}
function monthly(v,place,years,generated){
  const months=Array.from({length:12},()=>({n:0,t:0,rain:0}))
  for(const year of years){
    const c=climate(v,{place,year,weatherSeed:generated?year*927: null})
    for(const [i,d] of c.daily.slice(0,c.stride).entries()){
      const m=months[dateAt(year,i).getUTCMonth()]
      m.n++
      m.t+=(d.hi+d.lo)*.5
      m.rain+=d.rain
    }
  }
  return months.map(m=>[+(m.t/m.n).toFixed(1),+(m.rain/years.length).toFixed(1)])
}
for(const v of varieties){
  await prepareWeather(v)
  const p=catalog.find(p=>p.form===v.kind),profile=v.profile
  const sites=locations(v.kind),selection=selected.get(v.key)
  if((v.studyKind==='cultivar')!==!!selection||selection&&selection.kind!==v.kind)throw Error('Unexpected study parent '+v.key)
  for(const key of sites){
    if(regions[key])continue
    const s=weatherAt(key)
    const years=Object.keys(s.years).map(Number)
    // The monthly comparison uses the first year of each complete window.
    const starts=availableYears(v,key)
    const history=monthly(v,key,starts,false),generated=monthly(v,key,starts,true)
    const meanError=i=>+(history.reduce((sum,pair,j)=>sum+Math.abs(pair[i]-generated[j][i]),0)/12).toFixed(2)
    regions[key]={name:s.name,coordinates:[s.lat,s.lon],years,source:s.id,weather:s.noaa||s.power,solar:s.power,
      validation:{starts,history,generated,temperatureMAE:meanError(0),rainMAE:meanError(1)}}
  }
  entries.push({key:v.key,studyKind:v.studyKind,species:speciesId[v.kind],name:labels[v.kind],scientific:taxonomy[v.kind],study:v.name,
    ...(selection?{treeVariety:selection.key,habit:selection.habit??null}:{}),
    type:profile?.cone?'cone':'fruit',entry:p.display?'Inspect':'Establishment',
    widthMm:v.width,lengthMm:+(v.width*v.aspect).toFixed(1),anatomy:profile?.anatomy??({apple:'pome',cherry:'stone',orange:'citrus'})[v.kind],
    surface:profile?.surface??v.key,site:profile?.site??p.display.site,traits:v.note,funFact:fruitFact(v),
    ...(profile?{opening:profile.opening,remnant:profile.remnant,representativeSeeds:profile.seeds}:{}),
    release:{...releaseRoute(v),position:lastPosition(v)},
    references:[...new Set([v.source,selection?.habit?.source,...p.refs.slice(0,3).map(r=>r[1]),routes[v.kind]].filter(Boolean))],
    yearsNeeded:yearsNeeded(v),cohorts:cohorts(v),completeStarts:Object.fromEntries(sites.map(site=>[site,availableYears(v,site)]))})
}
const report={model:version,regionalArchive:weatherVersion,stationArchive:stationVersion,
  units:'Monthly pairs are daily mean temperature in °C and total precipitation in mm per month, averaged over starting years. Simulation dimensions, release routes and durations are illustrative.',
  counts:{trees:catalog.length,cultivars:selected.size,combined:catalog.length+selected.size,
    studies:entries.length,representedTrees:new Set(entries.map(v=>v.species)).size},
  regions,entries}
writeFileSync(new URL('../validation/library.json',import.meta.url),JSON.stringify(report,null,2)+'\n')
const series=Object.values(regions).filter(r=>r.source==='NASA POWER')
console.log(entries.length,'entries,',series.length,'regional archives,',series.reduce((n,r)=>n+r.years.length,0),'complete years')
for(const field of ['temperatureMAE','rainMAE']){
  const values=series.map(x=>x.validation[field]).sort((a,b)=>a-b)
  console.log(field,'median',values[Math.floor(series.length/2)],'max',values.at(-1))
}
