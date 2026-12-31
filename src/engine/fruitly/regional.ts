import {studies} from './profiles.js'
import {regionIndex} from './regionIndex.js'
import {records as archive} from './records.js'
import {stationYears} from './stationYears.js'
import type {Variety,Weather} from './index.js'
import type {Profile} from './profiles.js'
import {clamp} from '../tree.js'

export const weatherVersion='power-ag-2024.1'
export const stationVersion='ghcn-power-2024.1'
// Keep synchronous station access for headless callers. In the web builds
// only orchard studies need the four stations' daily observations.
export const records:typeof archive=import.meta.env?.PROD?{}:archive
const regions:typeof records={}
for(const p of studies){
  const row=regionIndex[p.form]
  if(!row)continue
  const {label:name,latitude:lat,longitude:lon}=p.location
  regions[p.form]={name,lat,lon,id:'NASA POWER',power:row.url,noaa:'',years:{}}
}
export const weatherAt=(place:string)=>regions[place]??records[place]
export async function prepareWeather(v:Variety){
  if(!v.profile){
    if(!Object.keys(records).length)Object.assign(records,(await import('./records.js')).records)
    return
  }
  const region=regions[v.kind]
  if(!Object.keys(region.years).length)region.years=(await regionIndex[v.kind].load()).default
}
export const cohorts=(v:Variety)=>v.profile?Math.ceil((v.profile.days+v.profile.retain)/365):v.key==='valencia'?2:1
export function openingDay(p:Profile){
  const lat=Math.abs(p.latitude)
  const spring=lat>26?Math.round(75+(lat-26)*1.85):p.biome==='dry'?112:63
  return spring+(p.latitude<0?182:0)
}
// Shift the typical local opening with the fortnight leading up to it.
// Cooler springs delay opening. In dry habitats, a rain pulse can advance it.
// These are illustrative responses, not fitted flowering observations.
export function seasonOpening(p:Profile,days:Weather[]){
  const target=openingDay(p)
  let heat=0,rain=0
  for(let i=target-14;i<target;i++){
    const d=days[i]
    heat+=(d.lo+d.hi)/28
    rain+=d.rain
  }
  const delay=p.biome==='dry'?8-rain*.68:
    Math.abs(p.latitude)<26?(24-heat)*.8:(12-heat)*1.6
  return target+clamp(Math.round(delay),-10,12)
}
// Include the last cohort's complete development and post-maturity interval.
// A missing calendar year must never look like a failed crop.
export function yearsNeeded(v:Variety){
  if(!v.profile)return v.kind==='orange'?2:1
  const p=v.profile
  // 12 days of climate delay, up to 14 of individual/exposure variation
  // and 16 to cone set. Allow for both rounded rates and the release day.
  return cohorts(v)-1+Math.ceil((openingDay(p)+43+Math.ceil(p.days*1.12)+p.retain)/365)
}
export function windows(years:number[],n:number){
  const all=new Set(years)
  return years.filter(y=>Array.from({length:n},(_,i)=>all.has(y+i)).every(Boolean)).sort((a,b)=>b-a)
}
// Saved study validation runs before prepareWeather, including across regions.
export const availableYears=(v:Variety,place:string)=>windows(regionIndex[place]?.years??stationYears[place],yearsNeeded(v))

// Last resort for a pin with no complete year. Prefer resampling consecutive
// spells at the pin whenever possible. The phase follows local summer.
export function synthetic(p:Profile,n:number,rng:()=>number):Weather[]{
  const dry=p.biome==='dry',lat=Math.abs(p.latitude)
  const mountain=p.biome==='montane',summer=p.latitude<0?17:199
  const mean=27-Math.max(0,lat-18)*.54-(mountain?5:0)
  let anomaly=0
  return Array.from({length:n},(_,i)=>{
    const warm=Math.cos(2*Math.PI*(i-summer)/n)
    anomaly=.76*anomaly+(rng()-.5)*4
    const t=mean+warm*(1.7+Math.max(0,lat-14)*.27)+anomaly
    const wet=rng()<(dry?.075:p.biome==='rainforest'?.62:.34)+.06*warm
    const range=(dry?8:5)+rng()*2-(wet?2:0)
    return {lo:t-range,hi:t+range,light:clamp(20+warm*lat*.19-(wet?8:0),1,34),rain:wet?-(dry?3:8)*Math.log(1-rng()):0}
  })
}
