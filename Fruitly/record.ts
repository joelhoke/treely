import {lastPosition} from '../src/engine/fruitly/release.js'
import {availableYears,locations,speciesId,cohorts,weatherVersion,stationVersion,varieties,version,type Individual,type Season,type Variety} from '../src/engine/fruitly/index.js'
import type {Member} from '../src/engine/fruitly/crop.js'
import type {Cut} from '../src/render/fruitly/cut.js'
import {sectionLimit} from './slice.js'

export interface StudyRecord {
  version:string
  weatherVersion?:string
  cohort?:number
  variety:string
  individual:Individual
  season:Season
  position:number
  align:'stage'|'date'
  cut:Cut|null
  previousCuts?:Cut[]
  seedCuts?:Cut[]
  camera?:{direction:number[],zoom:number}
  secondCycle:boolean
  tree?:{species:string,treeVariety?:string,seed:number,member:number,mode:string,branch?:number,node?:number,slot?:number,cluster?:number}
}
export {speciesId}
const uint=(n:number)=>Number.isInteger(n)&&n>=0&&n<=4294967295
const inRange=(n:number,max=1,min=0)=>Number.isFinite(n)&&min<=n&&n<=max
const siteKeys=['branch','node','slot','cluster'] as const
const modes=['specimen','tree','branch']
export const compatibleModel=(v:Variety,id:string)=>id===version||!v.profile&&id==='1.0.0'
export function savedCuts(q:URLSearchParams,v:Variety,key:'cut'|'seedCut'='cut'){
  const max=sectionLimit(v)
  const cuts=q.getAll(key).map(value=>{
    const [tilt,rotation,depth]=value.split(',').map(Number)
    return {tilt,rotation,depth}
  })
  return cuts.every(c=>inRange(c.tilt,90,-90)&&inRange(c.rotation,180,-180)&&inRange(c.depth,max,-max))?cuts:[]
}
export function savedTree(q:URLSearchParams,v:Variety):StudyRecord['tree']{
  const species=speciesId[v.kind]
  if(q.get('species')!==species||!q.has('member'))return
  const member=Number(q.get('member')),seed=Number(q.get('seed')??42),mode=q.get('mode')??'branch'
  if(!uint(member)||!uint(seed)||!modes.includes(mode))return
  const tree:NonNullable<StudyRecord['tree']>={species,seed,member,mode:'specimen'}
  if(q.has('treeVariety')){
    if(q.get('treeVariety')!==v.key||v.studyKind!=='cultivar')return
    tree.treeVariety=v.key
  }
  for(const key of siteKeys){
    if(!q.has(key))continue
    const value=Number(q.get(key))
    if(!uint(value))return
    tree[key]=value
  }
  return tree
}

// Older links carry the absolute member. Studio imports use a base site
// and a separate year offset. Resolve both against the current tree first.
export function restoreMember(sites:Member[],member:number,later:number,tree?:StudyRecord['tree']){
  const n=sites.length
  const cohort=later||Math.floor(member/n)
  let base=member%n
  if(tree?.node!==undefined&&tree.branch!==undefined){
    const at=(m:Member)=>m.site.branch===tree.branch&&m.site.site===tree.node&&
      (tree.slot===undefined||m.index===tree.slot)
    if(!at(sites[base])||tree.cluster!==undefined&&sites[base].cluster!==tree.cluster){
      const found=sites.find(m=>at(m)&&(tree.cluster===undefined||m.cluster===tree.cluster))
      if(found)base=found.number
    }
  }
  return base+cohort*n
}

// Parse only typed model inputs. Saved measurements, UI strings and event
// descriptions are evidence for comparison and are never used to set outcomes.
export function replayQuery(records:StudyRecord[],target?:'treely'){
  if(!Array.isArray(records)||!records.length||records.length>2)throw Error('Invalid study file')
  const [a,b]=records
  const v=varieties.find(v=>v.key===a.variety),p=a.individual,s=a.season
  if(!v||!compatibleModel(v,a.version)||!uint(p.seed)||!uint(p.cycle)||!inRange(p.exposure)||!inRange(p.competition)||
     !inRange(a.position,lastPosition(v))||!locations(v.kind).includes(s.place))throw Error('Unsupported specimen record')
  const dataVersion=v.profile?weatherVersion:stationVersion
  const cohort=a.cohort??(a.secondCycle?1:0)
  if(!uint(cohort)||cohort>=cohorts(v)||cohort>p.cycle)throw Error('Invalid cohort')
  const q=new URLSearchParams({model:version,archive:dataVersion,variety:v.key,individual:String(p.seed),crop:String(p.cycle),growth:String(a.position),
    site:s.place,light:String(p.exposure),competition:String(p.competition)})
  for(const [i,r] of records.entries()){
    const e=r.season
    if(r.version!==a.version||(r.cohort??(r.secondCycle?1:0))!==cohort||r.weatherVersion!==undefined&&r.weatherVersion!==dataVersion||
      r.individual.exposure!==p.exposure||r.individual.competition!==p.competition||r.variety!==v.key||r.individual.seed!==p.seed||r.individual.cycle!==p.cycle||e.place!==s.place||
      !Number.isInteger(e.year)||!inRange(e.year,9999,1900)||
      !(e.weatherSeed===null?availableYears(v,e.place).includes(e.year):uint(e.weatherSeed)))throw Error('Invalid season')
    q.set(i?'other':'year',String(e.year))
    if(e.weatherSeed!==null)q.set(i?'otherWeather':'weather',String(e.weatherSeed))
  }
  if(b||a.align==='stage')q.set('align',a.align==='stage'?'stage':'date')
  const maxSectionDepth=sectionLimit(v)
  const previous=a.previousCuts??[]
  if(!Array.isArray(previous)||previous.length&&!a.cut)throw Error('Invalid sections')
  const seedCuts=a.seedCuts??[]
  if(!Array.isArray(seedCuts))throw Error('Invalid seed sections')
  for(const [key,planes] of [['cut',a.cut?[...previous,a.cut]:[]],['seedCut',seedCuts]] as const)for(const {tilt,rotation,depth} of planes){
    if(!inRange(tilt,90,-90)||!inRange(rotation,180,-180)||!inRange(depth,maxSectionDepth,-maxSectionDepth))throw Error('Invalid section')
    q.append(key,[tilt,rotation,depth].join(','))
  }
  if(a.camera){
    const {direction:d,zoom}=a.camera
    if(!Array.isArray(d)||d.length!==3||!d.every(n=>inRange(n,1,-1))||Math.hypot(...d)<.001||!inRange(zoom,4.000001,.179999))throw Error('Invalid camera')
    q.set('pose',[...d,zoom].join(','))
  }
  if(cohort)q.set('later',String(cohort))
  const tree=a.tree
  if(tree){
    if(!uint(tree.member)||!uint(tree.seed)||tree.species!==speciesId[v.kind])throw Error('Check the tree species')
    q.set('fruitly','1');q.set('species',tree.species);q.set('seed',String(tree.seed));q.set('member',String(tree.member))
    if(tree.treeVariety!==undefined){
      if(tree.treeVariety!==v.key||v.studyKind!=='cultivar')throw Error('Check the tree variety')
      q.set('treeVariety',v.key)
    }
    q.set('mode','specimen')
    if(!modes.includes(tree.mode))throw Error('Invalid tree view')
    for(const key of siteKeys){
      const value=tree[key]
      if(value===undefined)continue
      if(!uint(value))throw Error('Invalid tree attachment')
      q.set(key,String(value))
    }
    if(cohort)q.set('crop',String(p.cycle-cohort))
  }else if(target==='treely'){
    // Browsing or editing a seed breaks the link to the original spur.
    // Reopen Fruitly on its host without inventing an attachment.
    q.set('fruitly','1');q.set('species',speciesId[v.kind]);q.set('mode','specimen')
    if(v.studyKind==='cultivar')q.set('treeVariety',v.key)
  }
  return q
}

/** Display the primary study on a tree. A standalone study is an illustration
 * on the selected tree, never an invented branch observation. */
export function treeViewQuery(record:StudyRecord,seed=42){
  const q=replayQuery([record],'treely')
  q.delete('fruitly')
  q.set('onTree','1')
  if(!record.tree)q.set('seed',String(seed))
  q.set('view',record.position<2?'bloom':'fruit')
  // An opened or departed structure cannot be put back on a stalk.
  if(record.position>6){
    q.set('growth','6')
    q.delete('cut')
    q.delete('seedCut')
  }
  return q
}
