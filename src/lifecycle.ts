import {fruitSeason} from './engine/traits.js'
import { enclosedFlowers,fullLeaf, fruitDevelopment, mix, seasonStops, smooth, type ReplayTiming, type Species } from './engine/index.js'

// Invert studyStage for the attached, scrub-able part of a Fruitly study.
// Cones and establishment-only organs have a single mature view in Treely.
export function seasonForStudy(p:Species,position:number){
  if(!p.display||p.display.bloom==='cone'||!Number.isFinite(position)||position>=6)return fruitSeason(p.display,seasonStops[2])
  const at=Math.max(0,position)
  const stops=[.04,.155,.18,.255,fruitDevelopment(p,.39).drupe?.346:.353,.451,.624]
  const i=Math.floor(at)
  return fruitSeason(p.display,mix(stops[i],stops[i+1],at-i))
}

// Give a small kernel time to clear its capsule, paying back the delay
// before the final descent. The last 35% and all rebounds run on the
// original clock, with unit slope and no braking on approach to the soil.
export function playbackProgress(clock:ReplayTiming,seconds:number){
  const {approachSeconds,airborneSeconds,size}=clock
  const t=seconds-approachSeconds,window=Math.min(.93,.65*airborneSeconds)
  if(clock.dispersalPacing==='physical'||t<=0||t>=window)return clock.progress(seconds)
  const initial=Math.min(1,.065+size*12)
  return clock.progress(approachSeconds+t*mix(initial,1,smooth(t/window)))
}

// Invert the monotonic playback curve once when opening a paused link.
export function playbackSeconds(clock:ReplayTiming,progress:number){
  let lo=0,hi=clock.duration
  for(let i=0;i<45;i++){
    const mid=(lo+hi)/2
    if(playbackProgress(clock,mid)<progress)lo=mid
    else hi=mid
  }
  return (lo+hi)/2
}

// Give early growth extra time, easing back to a constant rate by the
// handoff. The inverse lets a seek start at any age in either direction.
function growthClock(seconds:number,extra:number,handoff:number){
  const b=seconds*handoff+2*extra
  return {
    time(m:number){
      const u=Math.min(1,m/handoff)
      return m*seconds+extra*u*(2-u)
    },
    age(t:number){
      if(t>=seconds*handoff+extra)return Math.min(1,(t-extra)/seconds)
      return handoff*2*t/(b+Math.sqrt(b*b-4*extra*t))
    }
  }
}
const rootClock=growthClock(20,3.3,.135)
export function advanceGrowth(tree:Pick<Species,'origin'>,maturity:number,seconds:number){
  if(tree.origin.route!=='sucker'||maturity>=.135)return Math.min(1,maturity+seconds/20)
  return rootClock.age(rootClock.time(maturity)+seconds)
}

// In Inspect, keep the emergence and the rapid change of scale from
// shoot to sapling legible even on a direct trip to the adult tree.
const inspectClock=growthClock(3,3.3,.35)
export function stageTransition(from:number,to:number){
  const a=inspectClock.time(from),b=inspectClock.time(to)
  const duration=from===to?0:500+900*Math.abs(b-a)
  return {to,duration,at(ms:number){
    if(ms>=duration)return to
    if(ms<=0)return from
    return inspectClock.age(mix(a,b,smooth(ms/duration)))
  }}
}

// Age and season are normally independent. During playback, give flowering
// trees one reversible reproductive season. The juvenile canopy turns over
// before reproduction starts at .55.
export function floweringStage(tree:Species,maturity:number){
  if(!tree.display||tree.display.bloom==='cone')return
  const ramp=(a:number,b:number)=>smooth((maturity-a)/(b-a))
  const pollination=enclosedFlowers(tree.form)||tree.display.petals===0
  const [bloom,set,ripe]=seasonStops
  if(maturity<=.55)return {season:mix(fullLeaf,1.04,ramp(.38,.55))%1}
  if(maturity<.8)return {
    season:mix(.04,bloom,ramp(.55,.72)),
    label:maturity<.66?'Budding':'Bloom'
  }
  if(tree.display.kind==='none')return {season:mix(bloom,set,ramp(.8,.96)),label:maturity<.89?'Flower fall':undefined}
  if(maturity<.91){
    const season=mix(bloom,set,ramp(.8,.91))
    return {season:fruitSeason(tree.display,season),label:season<.184?'Bloom':season<.277?(pollination?'Pollination':'Petal fall'):'Fruit set'}
  }
  const season=mix(set,ripe,ramp(.91,.99))
  return {season:fruitSeason(tree.display,season),label:maturity===1?undefined:season<.45?'Fruit set':season<.624?'Ripening':'Ripe fruit'}
}
