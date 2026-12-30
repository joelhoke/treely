import {dispersalSite,fruitSites} from '../dispersal.js'
import {clamp,type Model,type Specimen} from '../tree.js'
import {cohorts,cohortOffset,develop,idSeed,individual,sample,type Climate,type Frame,type History,type Individual,type Variety} from './index.js'
type Site=ReturnType<typeof fruitSites>['sites'][number]
export type Member={site:Site,cluster:number,index:number,number:number,individual:Individual,light:number}
function atSite(seed:number,cycle:number,light:number,index:number){
  const p=individual(seed,cycle)
  p.exposure=clamp(.47*light+.61*p.exposure+.035*index,.35,1)
  p.competition=clamp(p.competition+.075*index)
  return p
}
export function orchardSites(m:Model,v:Variety,cycle:number){
  if(m.species.form!==v.kind||m.treeVariety&&m.treeVariety!==v.key)throw RangeError('Incompatible tree and fruit study')
  const adult=m.sample({maturity:1}),tracked=dispersalSite(adult)
  const d=m.species.display,profile=v.profile
  const placed=d?fruitSites(m,d):null
  const limit=profile?Math.min(placed?.fruitCount??96,120):v.kind==='cherry'?172:142
  const sites=placed?.sites.slice(0,limit)??[]
  // Keep Treely's exact spur even when it is beyond the overview budget.
  const appended=placed&&tracked.index>=sites.length?placed.sites[tracked.index]:undefined
  if(appended)sites.push(appended)
  function add(branch:number,site:number,az:number){
    const b=m.axes[branch]
    sites.push({branch,site,az,order:b.order,offset:4*(b.offset+site),rand:.5,rank:1})
  }
  if(!sites.length){
    add(tracked.branch,tracked.site,Math.PI/2)
    if(profile?.site==='crown'){
      for(let j=1;j<6;j++)add(tracked.branch,tracked.site,Math.PI/2+j*Math.PI/3)
    }else for(const b of m.axes){
      if(b.kind!=='branch'||b.id===tracked.branch||b.shed<1||b.order!==m.species.orders)continue
      const k=b.path.length-1
      add(b.id,k,Math.atan2(b.path[k][2],b.path[k][0]))
      if(sites.length>=limit)break
    }
  }
  const count=profile?.cluster??(v.kind==='cherry'?v.key==='lapins'?5:4:3)
  const members:Member[]=[]
  for(const [rank,site] of sites.entries()){
    // Several flowers can share a node. The ranked slot is an integer
    // identifier, unlike a rendered azimuth which can vary by platform.
    const cluster=site===appended?tracked.index:rank
    const b=m.axes[site.branch]
    for(let index=0;index<count;index++){
      const seed=profile?idSeed(m.seed,v.key,site.branch,site.site,cluster,index):idSeed(m.seed,v.key,site.branch,site.site,index)
      const p=atSite(seed,cycle,b.light,index)
      members.push({site,index,cluster,number:members.length,individual:p,light:b.light})
    }
  }
  return members
}
export function focusedMember(model:Model,sites:Member[]){
  const {branch,site,index}=dispersalSite(model.sample({maturity:1}))
  const same=sites.filter(m=>m.site.branch===branch&&m.site.site===site)
  return (same.find(m=>m.cluster===index)??same[0])?.number??0
}
// A link from an earlier release may refer to a later flowering cycle.
// Recover that one individual without simulating its siblings.
export function siteIndividual({individual:p,light,index}:Member,cohort:number){
  return cohort?atSite(p.seed,p.cycle+cohort,light,index):p
}
// A red maple node has two independent fruit histories. A paired view
// references the other slot, without adding a third member or point load.
function sister(sites:Member[],here:Member){
  const other=sites[here.number+(here.index===0?1:-1)]
  return other?.site===here.site&&other.cluster===here.cluster&&other.index!==here.index?other:undefined
}
export function pairedSamara(h:History,sites?:Member[],member=0):History{
  if(h.v.kind!=='acerRubrum')return h
  const here=sites?.[member]
  const other=here&&sites&&sister(sites,here)
  if(sites&&!other)return h
  // Studio specimens without a tree address use adjacent even/odd seeds.
  // Reopening either half gives the same pair without another random draw.
  const slot=here?.index??(h.p.seed&1)
  const p=other?.individual??individual((h.p.seed^1)>>>0,h.p.cycle)
  return {...h,samara:{slot,other:develop(h.v,h.c,p)}}
}
export function cropHistory(sites:Member[],v:Variety,c:Climate){
  const runs:History[]=sites.map(({individual:p})=>develop(v,c,p))
  const next:History[]=[]
  for(let i=1;i<cohorts(v);i++){
    const offset=cohortOffset(c,i)
    for(const site of sites)next.push(develop(v,c,siteIndividual(site,i),offset))
  }
  if(v.kind==='acerRubrum'){
    const original=runs.slice()
    for(const [i,m] of sites.entries()){
      const other=sister(sites,m)
      if(other)runs[i]={...original[i],samara:{slot:m.index,other:original[other.number]}}
    }
  }
  return {runs,next,sites}
}
export type Crop=ReturnType<typeof cropHistory>
export const memberHistory=(c:Crop,i:number)=>i<c.runs.length?c.runs[i]:c.next[i-c.runs.length]
// Apply point loads to a copy. Displacement is accumulated from parent to child,
// so endpoints at branch forks share a position. The original model stays measurable.
export function loadedTree(rest:Specimen,sites:Member[],frames:Frame[],others:Frame[],day:number){
  const {model}=rest,centers=rest.centers.slice(),mass=new Float64Array(model.points),moment=new Float64Array(model.points)
  let count=0,grams=0
  for(const [i,{site}] of sites.entries()){
    for(let j=i;j<frames.length+others.length;j+=sites.length){
      const f=j<frames.length?frames[j]:others[j-frames.length]
      if(!f?.attached||f.day<f.h.set)continue
      count++;grams+=f.mass;mass[site.offset/4]+=f.mass/1000
    }
  }
  for(let j=model.axes.length-1;j>=0;j--){
    const b=model.axes[j]
    if(b.parent<0)continue
    for(let k=b.path.length-1;k>0;k--){
      const j=b.offset+k,n=j*4
      const lever=Math.hypot(centers[n]-centers[n-4],centers[n+2]-centers[n-2])
      moment[j-1]+=moment[j]+mass[j]*lever
      mass[j-1]+=mass[j]
    }
    const fork=model.axes[b.parent].offset+b.site
    mass[fork]+=mass[b.offset]
    moment[fork]+=moment[b.offset]
  }
  const restAt=rest.centers
  for(const b of model.axes){
    if(b.parent<0||b.kind==='root')continue
    const start=4*b.offset,parent=4*(model.axes[b.parent].offset+b.site)
    let bend=restAt[parent+1]-centers[parent+1]
    for(let j=0;j<b.path.length;j++){
      const k=start+4*j
      if(j&&mass[k/4]>0){
        const dx=restAt[k]-restAt[k-4],dz=restAt[k+2]-restAt[k-2]
        const flex=.23/(1+(b.radius[j]/.008)**3)
        bend+=Math.hypot(dx,dz)*flex*(1-Math.exp(-mass[k/4]*2-moment[k/4-1]*8))*(.4+.6*j/b.path.length)
      }
      centers[k+1]-=bend
    }
  }
  const {c}=frames[0].h
  const fromBloom=frames[0].h.v.profile?(day-frames[0].h.bloom+365.25*10+32)%365.25-32:day%c.stride-frames[0].h.bloom
  // Full leaf through summer, then the parent engine's autumn pigments.
  const season=clamp(.118+Math.min(fromBloom,80)/297+Math.max(0,fromBloom-80)/332,.002,.999)
  return {s:{...rest,centers,season},count,grams}
}
export function sampleCrop(rest:Specimen,crop:Crop,day:number){
  const frames=crop.runs.map(h=>sample(h,day)),others=crop.next.map(h=>sample(h,day))
  return {...loadedTree(rest,crop.sites,frames,others,day),frames,others}
}
