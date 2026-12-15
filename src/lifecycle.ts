import { enclosedFlowers,fullLeaf, mix, seasonStops, smooth, type ReplayTiming, type Species } from './engine/index.js'

// In a macro shot a tiny seed can clear the capsule between two display
// frames. Give separation and touchdown more screen time, borrowing it
// from mid-flight. The original trajectory, keyframes and duration stay
// available for physical playback and direct links.
export function playbackProgress(clock:ReplayTiming,seconds:number){
  const {approachSeconds,airborneSeconds,contactSeconds,size,fall}=clock
  if(clock.dispersalPacing==='physical'||seconds<=approachSeconds||seconds>=contactSeconds+.36)
    return clock.progress(seconds)
  const depart=Math.min(.52,airborneSeconds*.32),land=Math.min(.62,airborneSeconds*.36)
  const initial=Math.min(.68,.065+size*4)
  const final=Math.min(.56,4*size/fall.at(fall.seconds).speed)
  const elapsed=seconds-approachSeconds,left=contactSeconds-seconds
  if(left<=0){
    // Carry the same rate into the first rebound.
    return clock.progress(contactSeconds-left*mix(final,1,smooth(-left/.36)))
  }
  // Integrate smooth speed ramps and solve for the common cruising speed.
  const a=.5*depart,b=.6*land
  const cruise=(airborneSeconds-initial*a-final*b)/(airborneSeconds-a-b)
  if(elapsed<depart){
    const x=elapsed/depart
    return clock.progress(approachSeconds+elapsed*mix(initial,cruise,x*x*(1-.5*x)))
  }
  if(left<land){
    const x=left/land
    return clock.progress(contactSeconds-left*mix(final,cruise,x**3*(1-.6*x)))
  }
  return clock.progress(approachSeconds+initial*a+(elapsed-a)*cruise)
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

// Age and season are normally independent. During playback, give flowering
// trees one reversible reproductive season. The juvenile canopy turns over
// before reproduction starts at .55.
export function floweringStage(tree:Species,maturity:number){
  if(!tree.display||tree.display.bloom==='cone')return
  const ramp=(a:number,b:number)=>smooth((maturity-a)/(b-a))
  const enclosed=enclosedFlowers(tree.form)
  const [bloom,set,ripe]=seasonStops
  if(maturity<=.55)return {season:mix(fullLeaf,1.04,ramp(.38,.55))%1}
  if(maturity<.8)return {
    season:mix(.04,bloom,ramp(.55,.72)),
    label:maturity<.66?'Budding':'Bloom'
  }
  if(tree.display.kind==='none')return {season:mix(bloom,set,ramp(.8,.96)),label:maturity<.89?'Flower fall':undefined}
  if(maturity<.91){
    const season=mix(bloom,set,ramp(.8,.91))
    return {season,label:season<.184?'Bloom':season<.277?(enclosed?'Pollination':'Petal fall'):'Fruit set'}
  }
  const season=mix(set,ripe,ramp(.91,.99))
  return {season,label:maturity===1?undefined:season<.45?'Fruit set':season<.624?'Ripening':'Ripe fruit'}
}
