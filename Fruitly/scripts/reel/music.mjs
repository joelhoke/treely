// Orchard, 120 bpm, ten bars plus two closing beats. Cues are in seconds.
// The two field recordings and their credits live with Treely's Woodland.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {duration} from './timing.mjs'
const {sin,exp,PI,sqrt,cos,tanh}=Math
const rate=48000,N=duration*rate,tau=2*PI
const hz=n=>440*2**((n-69)/12)
const sample=t=>Math.round(t*rate)
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
const bus=()=>new Float32Array(2*N)
function take(file,filter){
  const path=fileURLToPath(new URL('../../../scripts/reel/audio/'+file,import.meta.url))
  const buf=execFileSync('ffmpeg',['-nostdin','-v','error','-i',path,'-af',filter,
    '-ar',String(rate),'-ac','2','-f','f32le','-'],{maxBuffer:18*1024**2})
  return new Float32Array(buf.buffer,buf.byteOffset,buf.byteLength/4)
}
export function music(){
  const trees=take('grunewald.flac','highpass=f=160,lowpass=f=11200')
  const birds=take('blackbird.ogg','highpass=f=1020,lowpass=f=7300')
  let seed=215
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1)
  const mix=bus(),room=bus()
  // Wrap releases around the downbeat for a clean loop.
  function play(at,len,pan,gain,wet,voice){
    const start=sample(at),l=gain*sqrt(1-pan),r=gain*sqrt(1+pan)
    for(let j=0;j<sample(len);j++){
      const t=j/rate,k=2*((start+j+N)%N)
      const y=voice(t,j)*smooth((len-t)/.015)
      mix[k]+=l*y;mix[k+1]+=r*y
      room[k]+=wet*l*y;room[k+1]+=wet*r*y
    }
  }
  // Wind below the instruments and three phrases of blackbird.
  for(let i=0;i<N;i++){
    const t=i/rate,level=1.67+.67*cos(t*tau*2/duration)
    const u=smooth((t-(duration-.5))/.5)
    for(let j=0;j<2;j++){
      const k=2*i+j
      mix[k]=level*((1-u)*trees[k+rate]+u*trees[(k+rate)%(2*N)])
    }
  }
  for(const [time,cue,len,pan,vol] of [[.04,6.4,2.45,.33,.115],[5.73,13.32,2.18,-.39,.093],[17.28,1.05,2.48,.28,.118]]){
    play(time,len,pan,vol*.87,.72,(t,i)=>{
      const k=2*(sample(cue)+i)
      return .41*tanh((birds[k]+birds[k+1])*1.4)*smooth(t/.15)*smooth((len-t)/.3)
    })
  }
  // Warm detuned strings and a plucked bass. Thin out under the free cut.
  const chords=[[38,57,62,66],[43,55,59,62],[47,54,59,62],[45,52,57,61],[43,55,59,62],
    [38,54,57,64],[40,55,59,62],[43,55,59,62],[45,52,57,62],[38,54,57,62]]
  function bass(at,n,vel){
    play(at,1.35,0,vel,0,t=>{
      const p=tau*hz(n)*(t+.0014*(1-exp(-100*t)))
      return smooth(t/.008)*(sin(p)*exp(-2.3*t)+.44*sin(2*p)*exp(-4*t)+.26*sin(3*p)*exp(-8*t))
    })
  }
  for(const [bar,[root,...notes]] of chords.entries()){
    const start=bar*2
    const sustain=bar===chords.length-1?duration-start+.91:2.91
    for(const [i,n] of notes.entries())for(const side of [-1,1]){
      const w=tau*hz(n)*(1+.00152*side),phi=2.8*noise()
      play(start-.28+i*.048,sustain,.48*side,.0104,.52,t=>{
        const a=w*t+phi+.061*sin(18*t+phi)
        return (sin(a)+.21*sin(2*a)+.09*sin(3*a))*smooth(t/.58)*smooth((sustain-t)/.94)
      })
    }
    if(bar!==6)bass(start,root,.114)
    if([0,2,3,4,5,7].includes(bar))bass(start+1.253,root+7,.074)
    if(bar===6)bass(13,root,.137)
  }
  // Tuned wood, with an octave pair and a short inharmonic attack.
  function bell(at,n,pan,gain,time=1){
    const w=tau*hz(n)
    play(at,1.77*time,pan,gain,.94,t=>{
      const p=w*t+.032*sin(t*14.5)
      return smooth(t/.006)*(.8*sin(p)*exp(-2.85*t/time)+.2*sin(1.003*p)*exp(-3.3*t/time)
        +.29*sin(p*2.004)*exp(-7*t/time)+.28*sin(p*3.991)*exp(-15*t)+.14*sin(p*6.71)*exp(-53*t))
    })
  }
  const melody=[
    [0,62],[.5,69],[.75,66],[1.25,64],[1.5,62],
    [2,59],[2.5,62],[3,67],[3.25,71],[3.75,69],
    [4,66],[4.5,62],[4.75,59],[5.25,57],[5.75,61],
    [6,64],[6.25,69],[6.75,71],[7,73],[7.5,76],[7.75,73],
    [8,71],[8.25,67],[8.75,62],[9,74],[9.25,71],[9.75,67],
    [10,69],[10.5,66],[10.75,64],[11,62],[11.5,57],[11.75,62],
    [12,64],[12.25,67],[13,71],[13.5,67],[13.75,64],
    [14,62],[14.5,59],[14.75,62],[15.25,67],[15.5,71],
    [16,69],[16.25,76],[16.5,73],[17,69],[17.25,64],
    [17.5,66],[18,62],[18.5,69],[18.75,66],[19.25,64],[19.5,62],[20,69],[20.25,74]]
  for(const [at,n] of melody){
    const main=Number.isInteger(at),level=main?.082:at*2%1?.047:.066
    bell(at+.011,n,.23*noise(),level*(n>72?.79:1),main?1.26:.85)
    if(main&&at!==12)bell(at+.032,n-12,-.18,.057,1.38)
  }
  // Muted kick, fingertip taps and brushes made from the wind recording.
  function thump(at,level){
    play(at,.44,0,level,0,(t,i)=>{
      const p=tau*(57.1*t+.81*(1-exp(-53*t)))
      return smooth(t/.0028)*(sin(p)*exp(-10*t)+.44*sin(2*p)*exp(-13*t)
        +.22*sin(3.27*p)*exp(-23*t)+trees[2*(sample(32.49)+i)]*14*exp(-49*t))
    })
  }
  for(const at of [0,.75,1,1.5,2,2.5,3.25,3.75,4,4.75,5,5.75,6,6.75,7,7.5,7.75,8,8.75,9,9.75,10,10.5,11,11.75,12,13,13.75,14,14.5,15,15.5,16,16.75,17.5,18,19]){
    thump(at,Number.isInteger(at)?.158:.086)
  }
  function brush(at,len,power,pan,sharp=false){
    const offset=sample(30.4+(at*3.24)%5.3)
    let low=0,high=0
    play(at,len,pan,power*(sharp?.94:.62),.19,(t,i)=>{
      const v=trees[2*(offset+i)]
      high+=.085*(v-high);low+=.42*(v-low)
      return (low-high)*(sharp?smooth(t/.004)*exp(-3.3*t/len):sin(PI*t/len)**2)
    })
  }
  for(let k=0;k<36;k++){
    const at=k/2
    if(at>=12.34&&at<13)continue
    if(k%2)brush(at+.003,.15,9.5,-.31,true)
    brush(at+.26,.11,6.6,.37,true)
  }
  for(const [at,len,power,pan] of [[2.41,.89,4,.16],[3.65,.57,6,-.19],[5.64,.69,5.6,.18],[7.17,.5,6,-.1],
    [8.03,.34,4,.23],[8.8,.38,4,-.21],[9.35,.57,5,.23],[10.26,.43,4,-.13],
    [11.1,.93,5.5,.12],[12.35,.57,10,-.26],[12.67,.46,13,.29],
    [13.14,.82,5,.38],[15.58,.94,6,.21],[17.03,.6,8,-.2],[18.16,.56,4,.31]])brush(at,len,power,pan)
  for(const t of [2.5,3.77,5.74,11.17,15.5])bell(t,81,.11,.04,.18)
  // A short fibrous snap and a two-note release at the blade's exit.
  let lp=0
  play(12.973,.16,.33,.085,.21,t=>{
    const n=noise();lp+=.51*(n-lp)
    return smooth(t/.002)*(lp*exp(-34*t)+sin(tau*(196*t+.94*(1-exp(-97*t))))*exp(-42*t))
  })
  bell(13.06,78,.25,.038,.61);bell(13.145,83,-.14,.024,.4)
  // Diffuse stereo reflections. Pre-roll one full loop to settle the delays.
  for(let side=0;side<2;side++){
    for(const size of [1399,1777,1913,2239,2753,3181,3449]){
      const len=size+83*side,ring=new Float32Array(len)
      const decay=.001**(len/(rate*2.38))
      let damp=0
      for(let j=-N,k=0;j<N;j++,k=(k+1)%len){
        const i=2*(j<0?j+N:j)+side,v=ring[k]
        damp+=.36*(v-damp)
        ring[k]=room[i]+damp*decay
        if(j>=0)mix[i]+=.108*v
      }
    }
  }
  for(let i=0;i<2*N;i++){
    const f=smooth(i/(rate*.008))*smooth((2*N-1-i)/(rate*.016))
    mix[i]=.86*f*tanh(mix[i]*2.48)
  }
  return Buffer.from(mix.buffer)
}
