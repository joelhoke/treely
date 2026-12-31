import {afterLanding,feedsOnTree,type ReleaseRoute} from './fruitly/release.js'
import {clamp,smooth,randomSource,type Model,type Specimen,type Point} from './tree.js'
import {fruitTime,hasFlight} from './traits.js'
import type {Display} from './reproduction.js'
import {development} from './development.js'
import type {Species} from './catalog.js'

/** Legacy duration for uniform playback. Use replayTiming(adult) for real time. */
export const replaySeconds=5.6
export const releaseAt=.46,contactAt=.86
export type DispersalPacing='physical'|'cinematic'

export function fruitSites(model:Model,d:Display){
  const rng=randomSource(model.seed+42547)
  const sites:{branch:number,site:number,offset:number,order:number,az:number,rand:number,rank:number}[]=[]
  const stem=d.site==='stem',p=model.species
  const crown=p.origin.route==='palm'||['traveler'].includes(p.form)
  const bunch=p.form==='jabuticaba'
  for(const b of model.axes){
    if(stem?b.kind!=='stem':b.kind!=='branch'||b.shed<1||b.order!==model.species.orders)continue
    const n=b.path.length-1
    for(let j=0;j<(crown?14:bunch?234:stem?73:1);j++){
      const k=crown?Math.round(n*(.54+.15*rng())):bunch?Math.round(n*(.079+.61*rng())):stem?Math.round(n*(.093+.405*(j<17?(j*7%17)/17:rng()))):d.site==='limb'&&rng()<.39?n-1:n
      const [x,,z]=b.path[k]
      sites.push({branch:b.id,site:k,offset:4*(b.offset+k),order:b.order,az:stem?j*2.4:Math.atan2(z,x)+2*rng()-1,rand:rng(),rank:stem&&j<17?2+rng():rng()*.83+.17*b.light})
    }
  }
  // Keep an exposed spur in the sampled fruiting cohort. Ranking only
  // by light can put every ripe fruit behind the outermost foliage.
  if(!stem&&sites.length){
    const front=sites.find(b=>b.branch===model.harvest?.front)??sites.reduce((a,b)=>model.axes[a.branch].path[a.site][2]>model.axes[b.branch].path[b.site][2]?a:b)
    front.rank=2
  }
  sites.sort((a,b)=>b.rank-a.rank)
  sites.length=Math.min(sites.length,d.bloom==='cone'?177:d.bloom==='single'?1110:570)
  const fruitCount=stem?Math.min(crown?7:bunch?174:p.form==='jackfruit'?8:17,sites.length):Math.min(Math.ceil(sites.length*.37),['coffee','cherry'].includes(model.species.form)?270:155)
  return {sites,fruitCount}
}

/** Choose a live, outward-facing attachment from the sampled parent.
 * Palms carry fruit at the crown, cacao on the trunk. */
export function dispersalSite(s:Specimen){
  const {model,centers:c}=s,f:string=model.species.form
  const trunk=f==='palm'||model.species.display?.site==='stem'
  let best=-Infinity,branch=0,site=0,index=-1
  // Choose within the very same cohort that sets fruit in the canopy.
  // Index is stable through the annual cycle, including winter dormancy.
  if(model.species.display){
    const {sites,fruitCount}=fruitSites(model,model.species.display)
    for(let j=0;j<fruitCount;j++){
      const a=sites[j],k=a.offset
      if(s.maturity===1&&j===model.harvest?.focus&&c[k+3]){branch=a.branch;site=a.site;index=j;break}
      if(!c[k+3]||c[k+1]<s.height*(trunk?.22:.28))continue
      const score=trunk?c[k+2]-.1*Math.abs(c[k+1]-.35*s.height)+.09*Math.sin(a.az):c[k+2]
      if(score>best){branch=a.branch;site=a.site;index=j;best=score}
    }
  }
  if(index<0)for(const b of model.axes){
    if(trunk?b.kind!=='stem':b.kind!=='branch')continue
    const j=trunk?Math.round((b.path.length-1)*(f==='palm'?.53:.345)):b.path.length-1
    const i=(j+b.offset)*4
    if(!c[i+3]||!trunk&&c[i+1]<s.height*.32)continue
    const score=c[i+2]-.14*Math.abs(c[i])-.12*Math.abs(c[i+1]-.69*s.height)
    if(score>best){branch=b.id;site=j;best=score}
  }
  const k=4*(model.axes[branch].offset+site)
  return {branch,site,index,point:[c[k],c[k+1],c[k+2]] as Point,radius:c[k+3]}
}

export const gravity=9.80665
const defaultSettle=1.35

/** Position of the dispersal unit at the first growth frame. */
export function restingShell(p:Species){
  const o=p.origin
  const base=o.width*(o.route==='palm'?.39:.29)
  const angle=o.route==='lift'?-.15:-.12
  return {base,angle}
}

function carrierFor(p:Species){
  if(feedsOnTree(p.form))return null
  if(p.display&&(p.display.whole||afterLanding(p.form)))return p.display
  switch(p.form){
    case 'ginkgo':return {kind:'drupe' as const,fruitLength:.03,fruitWidth:.026,fruitColor:'#e6ae48'}
    case 'baobab':return {kind:'round' as const,fruitLength:.167,fruitWidth:.078,fruitColor:'#856039'}
    case 'brazil':return {kind:'round' as const,fruitLength:.139,fruitWidth:.14,fruitColor:'#795238'}
    default:return null
  }
}

/** Vertical fall from rest with quadratic drag. Distance is in metres,
 * velocities in m/s. The inverse log-cosh expression stays finite even
 * for tall trees with slow, wind-dispersed seeds. */
export function fallingBody(height:number,terminalSpeed:number){
  if(!Number.isFinite(height)||height<=0||!Number.isFinite(terminalSpeed)||terminalSpeed<=0)
    throw RangeError('Expected positive drop height and terminal speed')
  const distanceScale=terminalSpeed**2/gravity
  const a=height/distanceScale
  const tau=a+Math.log1p(Math.sqrt(-Math.expm1(-2*a)))
  const seconds=tau*terminalSpeed/gravity
  function at(elapsed:number){
    const t=clamp(elapsed/seconds),x=t*tau
    const logCosh=x<1?Math.log1p(2*Math.sinh(.5*x)**2):x+Math.log1p(Math.exp(-2*x))-Math.LN2
    return {distance:t===1?height:Math.min(height,distanceScale*logCosh),speed:terminalSpeed*Math.tanh(x)}
  }
  return {height,terminalSpeed,seconds,at}
}

/** The persistent spur also supports flowers on sterile specimens. */
export function reproductiveAttachment(s:Specimen){
  const p=s.model.species,o=p.origin,L=o.mm*.001,site=dispersalSite(s)
  const wing=['wing','twin','double','samara','cotton'].includes(o.kind)
  const carrier=carrierFor(p)
  const size=!hasFlight(o)?p.display!.fruitLength||p.display!.diameter*.24:carrier?.fruitLength??L*(o.kind==='twin'?5.4:o.kind==='samara'?4.24:wing?2.9:1)
  const clearance=p.form==='chilopsisLinearis'?.09:p.display?.site==='stem'?site.radius+.64*p.display.fruitWidth:
    Math.max(['dawn','douglas','wollemi','lebanon','alerce','redcedar'].includes(p.form)?p.height*.032:0,size*.86,site.radius*1.85,p.leafLength*(p.form==='pine'?2.41:p.form==='palm'?.5:1.64),
    p.display?Math.min(.53,p.width*.046)+.52*size:0)
  const holder=p.display&&!carrier?p.display:undefined
  const hanging=holder?.kind==='pod'
  const releaseHeight=site.point[1]-(p.form==='sausage'?1.42:p.form==='jabuticaba'?.009:p.form==='pine'?.132:
    Math.min(.69,size*.91+clearance*.18+(hanging?holder.fruitLength:0)))
  return {site,size,carrier,wing,clearance,releaseHeight}
}

/** Keep release and contact at stable normalized keyframes for scrubbing.
 * Only the display clock changes. fall.at() always takes physical seconds. */
export function replayTiming(s:Specimen,dispersalPacing:DispersalPacing='physical'){
  if(s.maturity!==1)throw RangeError('Dispersal requires a mature parent')
  const p=s.model.species,o=p.origin,L=o.mm*.001
  if(!hasFlight(s.origin))throw RangeError('Establishment starts in place')
  const {site,size,carrier,wing,clearance,releaseHeight}=reproductiveAttachment(s)
  const {angle,base}=restingShell(p)
  const seedling=development(p,0).seedling
  const landing=o.kind==='float'?seedling.water+L*(base*.27-.5*Math.sin(angle)):o.route==='propagule'?seedling.extension-.5*L*Math.sin(seedling.pitch):L*(base-.5*Math.sin(angle))
  const contactHeight=Math.max(landing,(carrier?.fruitLength??0)*(carrier?.kind==='round'?.426:.49))
  // Size-based and flight-mode proxies, not measurements of individual fruit.
  const diameter=carrier?.fruitWidth??L*o.width
  const terminalSpeed=o.kind==='cotton'?.7:o.kind==='samara'?1.22:
    o.kind==='twin'?2.14:o.kind==='wing'?1.58:o.kind==='double'?1.48:
    Math.sqrt((o.route==='propagule'?11500:23500)*diameter)
  const fall=fallingBody(releaseHeight-contactHeight,terminalSpeed)
  const airborneSeconds=dispersalPacing==='cinematic'?Math.min(3,fall.seconds):fall.seconds
  function physicalElapsed(elapsed:number){
    if(airborneSeconds===fall.seconds)return elapsed
    // Ease the surplus time into the middle of the shot. The quintic has
    // zero slope and curvature at both joins, preserving velocity and acceleration.
    const u=clamp((elapsed-.35)/(airborneSeconds-.35-.65))
    return elapsed+(fall.seconds-airborneSeconds)*u*u*u*(10+u*(6*u-15))
  }
  const clock=fruitTime(p.display,s.season)
  const approachSeconds=(p.display&&p.display.bloom!=='cone'&&(clock<.31||clock>.705)?5.6:2.45)+(feedsOnTree(p.form)?2.25:0)
  const settleSeconds=carrier?5.8:o.route==='propagule'?2.05:defaultSettle
  const contactSeconds=approachSeconds+airborneSeconds
  const duration=contactSeconds+settleSeconds
  function progress(seconds:number){
    if(seconds<approachSeconds)return releaseAt*clamp(seconds/approachSeconds)
    if(seconds<contactSeconds)return releaseAt+(contactAt-releaseAt)*(seconds-approachSeconds)/airborneSeconds
    if(seconds>=duration)return 1
    return contactAt+(1-contactAt)*(seconds-contactSeconds)/settleSeconds
  }
  function secondsAt(t:number){
    if(t<releaseAt)return approachSeconds*clamp(t/releaseAt)
    if(t<contactAt)return approachSeconds+airborneSeconds*(t-releaseAt)/(contactAt-releaseAt)
    return contactSeconds+settleSeconds*clamp((t-contactAt)/(1-contactAt))
  }
  return {dispersalPacing,airborneSeconds,physicalElapsed,secondsAt,settleSeconds,site,carrier,size,wing,clearance,releaseHeight,contactHeight,fall,approachSeconds,contactSeconds,duration,progress}
}
export type ReplayTiming=ReturnType<typeof replayTiming>

// Attached feeding and dry openings finish before flight. A fruit that
// travels whole must survive impact before its first bite or split.
export function releaseProgress(route:ReleaseRoute,t:number,timing:ReplayTiming){
  if(route.when==='tree')return clamp((t-.29)/(releaseAt-.29))
  if(route.when==='ground')return releaseMotion(t,timing).exposure
  return t>=releaseAt?1:0
}

export function releaseMotion(t:number,timing?:ReplayTiming){
  const flight=clamp((t-releaseAt)/(contactAt-releaseAt))
  const landed=clamp((t-contactAt)/(1-contactAt))
  const approach=smooth(t/.39),settle=smooth(landed)
  const seconds=timing?.airborneSeconds??(contactAt-releaseAt)*replaySeconds
  const elapsed=flight*seconds
  const remaining=timing?1-timing.fall.at(timing.physicalElapsed(elapsed)).distance/timing.fall.height:1-flight*flight
  const sinceContact=landed*(timing?.settleSeconds??defaultSettle)
  // The fade spans the last part of the descent and the first moments
  // after impact. A slow samara keeps its parent in view for most of flight.
  const fadeDuration=Math.min(1.28,.25+.8*seconds)
  const parentOpacity=1-smooth((elapsed-seconds+sinceContact+fadeDuration-.25)/fadeDuration)
  // Let impact play in real time, then compress the longer biological interval.
  const exposure=clamp((sinceContact-.36)/((timing?.settleSeconds??defaultSettle)-.36))
  return {approach,flight,elapsed,settle,sinceContact,remaining,parentOpacity,exposure,
    label:t<releaseAt?'Dispersal':t<contactAt?'Falling':'Landing'}
}
