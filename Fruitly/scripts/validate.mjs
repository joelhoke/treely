// node --import tsx scripts/validate.mjs
import {records,availableYears,locations,legacyVarieties as varieties,climate,dateIndex,dateAt,individual,develop,sample} from '../../src/engine/fruitly/index.ts'
import {generateTree} from '../../src/engine/index.ts'
import {cropHistory,orchardSites} from '../../src/engine/fruitly/crop.ts'
import {speciesId} from '../record.ts'
const average=a=>a.reduce((n,x)=>n+x,0)/a.length
const mean=a=>+average(a).toFixed(2)
const windowStats=days=>{
 let wet=0,dry=0,wetMax=0,dryMax=0,cold=0
 for(const w of days){
   wet=w.rain>=1?wet+1:0;dry=w.rain<1?dry+1:0
   wetMax=Math.max(wetMax,wet);dryMax=Math.max(dryMax,dry)
   cold+=Number(w.lo<0)
 }
 return [wetMax,dryMax,cold]
}
const report={weather:[],bloom:[],examples:[]}
for(const [place,station] of Object.entries(records)){
 const monthTemp=[],monthRain=[],monthLight=[],stats=[[],[],[]]
 // Single-year climate here isolates the withheld station year even for citrus.
 const ys=Object.keys(station.years).map(Number)
 for(const year of ys){
   const ref=climate(varieties[0],{place,year,weatherSeed:null}).daily
   for(let seed=0;seed<10;seed++){
     const c=climate(varieties[0],{place,year,weatherSeed:seed})
     for(let m=0;m<12;m++){
       const days=a=>a.slice(dateIndex(year,new Date(Date.UTC(year,m,1))),dateIndex(year,new Date(Date.UTC(year,m+1,1))))
       const diff=f=>Math.abs(average(days(ref).map(f))-average(days(c.daily).map(f)))
       monthTemp.push(diff(w=>(w.hi+w.lo)/2))
       monthLight.push(diff(w=>w.light))
       monthRain.push(diff(w=>w.rain))
     }
     const r=windowStats(ref),s=windowStats(c.daily)
     stats.forEach((a,i)=>a.push(Math.abs(s[i]-r[i])))
   }
 }
 report.weather.push({place,years:ys.length,months:monthTemp.length,meanAbsoluteErrors:{
   temperatureC:mean(monthTemp),rainMmPerDay:mean(monthRain),solarMJm2perDay:mean(monthLight),
   longestWetDays:mean(stats[0]),longestDryDays:mean(stats[1]),freezingDays:mean(stats[2])}})
}
// Regional full bloom dates, USDA NASS Washington Tree Fruit Acreage Report
// 2011 p.67. Broad seasonal checks only, no same-year or cultivar ground truth.
for(const [place,kind,date] of [['yakima','apple',30],['yakima','cherry',20],['wenatchee','apple',28],['wenatchee','cherry',15]]){
 const bloom=[],size=[],vs=varieties.filter(v=>v.kind===kind)
 for(const year of availableYears(vs[0],place))for(const v of vs){
   const c=climate(v,{place,year,weatherSeed:null})
   for(let seed=0;seed<100;seed++){
     const h=develop(v,c,individual(seed))
     bloom.push(h.bloom-dateIndex(year,new Date(Date.UTC(year,3,date))))
     if(!h.reason)size.push(sample(h,h.end).width)
   }
 }
 report.bloom.push({place,kind,usualBloom:'Apr '+date,n:bloom.length,biasDays:mean(bloom),absoluteDifferenceDays:mean(bloom.map(Math.abs)),
   meanRipeWidthMm:mean(size),retainedPct:+(100*size.length/bloom.length).toFixed(1)})
}
for(const v of varieties){
 const place=locations(v.kind)[0],species=speciesId[v.kind],model=generateTree({species,seed:42})
 for(const weatherSeed of [null,731]){
   const c=climate(v,{place,year:2020,weatherSeed}),sites=orchardSites(model,v,0)
   const {runs}=cropHistory(sites,v,c)
   const fruit=Array.from({length:100},(_,i)=>develop(v,c,individual(i)))
   const good=fruit.find(x=>!x.reason)
   report.examples.push({variety:v.key,place,weatherSeed,studioRipe:good.p.seed,studioLoss:fruit.find(x=>x.dropped).p.seed,
     treeRipe:runs.findIndex(x=>!x.reason),treeLoss:runs.findIndex(x=>x.dropped),
     ripeDate:dateAt(2020,good.end).toISOString().slice(0,10)})
 }
}
console.log(JSON.stringify(report,null,2))
