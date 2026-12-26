// Woodland. The portrait arrangement shares the instruments and field recordings.
// Source takes and credits are in README.md. Run from the Treely root.
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync} from 'node:fs'

const updates=process.argv.includes('--updates')
const short=updates?await import('./aspen.mjs'):process.argv.includes('--portrait')?await import('./woodland-15.mjs'):null
const rate=48000, frames=(short?15:30)*rate, tau=2*Math.PI
const {sin,cos,exp,sqrt}=Math
const db=d=>10**(d/20)
const hz=key=>440*2**((key-69)/12)
const sample=t=>Math.round(t*rate)
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const bus=()=>new Float32Array(frames*2)
const forest=bus(),calls=bus(),air=bus(),notes=bus(),details=bus()
let seed=4863
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function read(path,filter){
  const bytes=execFileSync('ffmpeg',['-v','error','-i','scripts/reel/audio/'+path,
    '-af',filter,'-ar',String(rate),'-ac','2','-f','f32le','-'],{maxBuffer:24*1024**2})
  return new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4)
}
const trees=read('grunewald.flac','highpass=f=103,equalizer=f=680:t=q:w=0.66:g=-3,lowpass=f=12800')
const bird=read('blackbird.ogg','highpass=f=980,lowpass=f=8400,equalizer=f=3200:t=q:w=1.3:g=-2.5')

function layer(bus,start,duration,pan,amplitude,fn){
  const first=sample(start),length=sample(duration)
  const left=amplitude*sqrt(1-pan),right=amplitude*sqrt(1+pan)
  for(let j=0;j<length&&first+j<frames;j++){
    const t=j/rate,k=2*(first+j),v=fn(t,j)*ease((duration-t)/.012)
    if(k<0)continue
    bus[k]+=v*left;bus[k+1]+=v*right
  }
}
function envelope(t,keys){
  for(let k=1;k<keys.length;k++){
    const [to,y]=keys[k],[from,x]=keys[k-1]
    if(t<to)return x+(y-x)*ease((t-from)/(to-from))
  }
  return keys.at(-1)[1]
}
// Unbroken stereo canopy. Set the perspective closer to the ground for the seed.
const levels=short?.levels??[[0,20],[3,20],[8,21],[11.7,17],[14,18],[15,16],[17,15],[21,17],[23,13],[25,12],[26.4,17],[27.7,12],[28.5,19],[30,18]]
for(let i=0;i<frames;i++){
  const amp=db(envelope(i/rate,levels))
  forest[i*2]=trees[i*2]*amp;forest[i*2+1]=trees[i*2+1]*amp
}
// A second, breezier passage of the same recording follows the canopy and fruit.
for(const [time,source,len,gain,pan] of short?.breezes??[
  [1.74,30.6,2.5,4,.33],[6.67,34.2,2.43,4,-.43],[10.06,32.09,3.24,6,.22],
  [16.02,31,.84,4,-.05],[17.31,34.84,1.38,4,.38],[19.55,31.7,3.86,5,-.46],
  [23.22,30.24,1.05,4,.3],[25.06,33,1.92,6,.2],[26.58,34.7,1.26,7,-.25]
]){
  layer(forest,time,len,pan,db(gain),(t,j)=>trees[2*(sample(source)+j)]*sin(Math.PI*t/len)**2)
}
// Four different calls. Leave room for the quieter trills at the ends.
for(const [time,source,len,pan,gain] of short?.birds??[
  [.10,1.02,2.65,.37,-18.5],[6.82,6.4,2.8,-.55,-21],
  [14.95,13.31,3.37,.45,-22.5],[27.82,21.27,2.17,-.33,-18]
]){
  layer(calls,time,len,pan,db(gain),(t,j)=>{
    const k=2*(sample(source)+j)
    const v=(bird[k]+bird[k+1])*.5
    return .38*Math.tanh(v/.33)*ease(t/.27)*ease((len-t)/.32)
  })
}

// Use the actual wind waveform to excite a bank of tuned string resonances.
// Each partial decays independently. Both stereo channels excite different strings.
function harp(at,duration,key,level,rise=1.65,release=2){
  const length=sample(duration),first=sample(at)
  // Give the lowest notes a stable centre on a mono speaker.
  if(key<60)layer(air,at,duration,0,level*.8,t=>{
    const phase=tau*hz(key)*t+.07*sin(2.53*t)
    return (sin(phase)+.23*sin(2*phase))*ease(t/rise)*ease((duration-t)/release)
  })
  for(const [partial,strength] of [[1,1],[2,.29],[3,.115],[4,.047]]){
    const hold=.67+random()*.48
    const decay=exp(-1/(rate*hold)),b=decay*decay
    for(let side=0;side<2;side++){
      const f=hz(key)*partial*(1+(side-.5)*.0021)
      const a=2*decay*cos(tau*f/rate)
      const v=new Float32Array(length)
      // Pre-roll each resonator so the note is already moving when it fades in.
      let u=0,w=0,energy=0
      for(let j=-rate;j<length;j++){
        const ix=(j+first+frames)%frames
        const y=a*u-b*w+trees[ix*2+side]
        w=u;u=y
        if(j>=0){v[j]=y;energy+=y*y}
      }
      const scale=level*strength/sqrt(energy/length)
      for(let j=0;j<length&&first+j<frames;j++){
        if(first+j<0)continue
        const t=j/rate
        air[(first+j)*2+side]+=v[j]*scale*ease(t/rise)*ease((duration-t)/release)
      }
    }
  }
}
const harmony=short?.harmony??[
  // Opening fifths, then the gallery opens into a sixth.
  [-1.28,7.85,46,.023],[-.8,7.29,53,.015],[.29,5.48,62,.009],[2.04,4.84,55,.009],
  [4.39,5.76,39,.022],[4.9,5.91,58,.012],[5.39,5.22,55,.011],[5.8,4.45,65,.006],
  [8.31,6.92,41,.024],[8.89,6.02,53,.015],[9.3,5.3,60,.011],[10.13,4.98,62,.008],
  // The seed gets a quieter opening. Upper voices return as the crown grows.
  [13.44,6.67,43,.018,2.16],[14.05,6.58,50,.014],[14.86,5.68,58,.008],
  [17.74,5.9,39,.023],[17.9,6.27,55,.011],[18.63,4.9,58,.012],[19.47,4.86,65,.006],
  [20.99,5.04,46,.024],[21.22,5.93,53,.016],[21.38,4.66,62,.012],[21.58,4.52,69,.005],
  [24.01,4.13,41,.019],[24.58,3.64,60,.009],[25.06,3.04,53,.012],
  [26.41,4.03,46,.022,1.3,1.6],[26.88,3.59,58,.014,1.18,1.6],[27.11,3.18,62,.009,1.25,1.6]
]
for(const chord of harmony)harp(...chord)

// A soft wooden attack, followed by ringing overtones like a wind chime.
// The first three notes answer the opening blackbird phrase two octaves lower.
function chime(at,key,level,pan,tail=2.3){
  const w=tau*hz(key),time=tail*(1+random()*.13)
  const modes=[[1,.74,1],[1.0022,.26,.94],[2.008,.23,.47],[3.015,.078,.24],[4.079,.047,.39],[6.32,.049,.08]]
  layer(notes,at,time*1.8,pan,level,t=>{
    let y=0
    for(const [m,g,d] of modes)y+=g*sin(w*m*t+.024*sin(7*t))*exp(-2.26*t/(time*d))
    return y*ease(t/.016)*ease((1.8*time-t)/.54)
  })
}
for(const event of short?.chimes??[
  [.25,53,.031,.09,3.2],[1.09,46,.049,-.05,3.74],[2.57,74,.042,-.27],[3.14,70,.05,.2],[3.39,67,.044,-.16],
  [4.65,62,.039,.12],[5.46,65,.046,.35],[6.19,58,.054,-.08,2.9],
  [8.97,70,.034,.34],[9.25,74,.027,.08],[9.78,72,.039,-.2],
  [10.65,53,.064,.01,3.42],[11.91,67,.038,-.29],[13.04,65,.041,.13],[13.53,60,.04,-.08],
  [15.28,50,.039,.08,3.12],[16.79,74,.021,.19,2.72],[17.05,55,.035,-.33],[18.44,58,.044,.29],
  [19.48,62,.038,-.14],[20.02,65,.041,.15],[20.99,67,.05,-.24],[21.28,70,.04,.24],
  [22.48,74,.055,.06,3],[23.64,77,.029,-.34],[24.42,74,.037,.24],
  [25.39,72,.04,.16],[26.02,65,.036,-.28],[27.75,58,.064,.02,2.67],[27.94,65,.041,-.2,2.52],
  [28.98,74,.025,.26,1.39]
])chime(...event)

// A brief dry contact and a softer rebound under the apple landing.
short?.rhythm({layer,details,trees,sample,hz,ease})
for(const [time,level] of short?.contacts??[[27.67,.14],[27.83,.036]]){
  layer(details,time,.29,0,level,(t,j)=>{
    const a=tau*(77*t+.65*(1-exp(-64*t)))
    const rustle=trees[(sample(35.41)+j)*2]*37
    return ease(t/.004)*(sin(a)*exp(-18*t)+.46*sin(2.12*a)*exp(-26*t)+rustle*exp(-41*t))
  })
}

// Damped, diffuse reflections for the chimes and calls. The grove is already stereo.
function reflections(side){
  const wet=new Float32Array(frames)
  for(const len of [1499,1789,1999,2243,2447,2693,2861,3163]){
    const size=len+side*64,ring=new Float32Array(size)
    const decay=.001**(size/rate/3.67)
    let filtered=0
    for(let i=0,j=0;i<frames;i++,j=(j+1)%size){
      const k=i*2+side,other=k+(side?-1:1)
      const source=notes[k]+.28*notes[other]+.47*calls[k]+.08*air[k]
      const delayed=ring[j]
      filtered+=.32*(delayed-filtered)
      ring[j]=source+filtered*decay
      wet[i]+=.158*delayed
    }
  }
  for(const len of [769,619,449,211]){
    const size=len+side*38,ring=new Float32Array(size)
    for(let i=0,j=0;i<frames;i++,j=(j+1)%size){
      const old=ring[j],next=wet[i]+old*.61
      ring[j]=next;wet[i]=old-next*.61
    }
  }
  return wet
}
const room=[reflections(0),reflections(1)]
const mix=bus()
for(let i=0;i<frames;i++){
  const fade=ease(i/(rate*(short?.009:.175)))*ease((frames-1-i)/(rate*(short?.49:.88)))
  for(let channel=0;channel<2;channel++){
    const k=i*2+channel
    const v=forest[k]+calls[k]+.88*air[k]+1.12*notes[k]+.83*details[k]+1.15*room[channel][i]
    mix[k]=fade*v
  }
}
mkdirSync('.cache/reel',{recursive:true})
writeFileSync('.cache/reel/'+(updates?'updates':short?'woodland-15':'nature')+'.f32',Buffer.from(mix.buffer))
