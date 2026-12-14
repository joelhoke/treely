// Original 12-bar cue in D. Synthesize stems locally at 48 kHz, with no sample files.
import {mkdirSync,writeFileSync} from 'node:fs'
const sr=48000,n=30*sr,beat=60/96,tau=Math.PI*2
const {sin,cos,exp,sqrt}=Math
const hz=p=>440*2**((p-69)/12)
let seed=77331
function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const noise=()=>2*rand()-1
const bus=()=>new Float32Array(n),left=bus(),right=bus(),sendL=bus(),sendR=bus()
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
function voice(time,duration,volume,pan,wet,sample){
  const start=Math.round(time*sr),stop=Math.min(n,start+Math.round(duration*sr))
  const l=volume*sqrt((1-pan)/2),r=volume*sqrt((1+pan)/2)
  for(let i=Math.max(0,start);i<stop;i++){
    const t=(i-start)/sr
    const v=sample(t)*ease((duration-t)/.065)
    left[i]+=v*l;right[i]+=v*r;sendL[i]+=v*l*wet;sendR[i]+=v*r*wet
  }
}
// Felt attack over pairs of slightly detuned, stretched strings.
function keys(b,p,g=1,length=2.25,pan=.1,glint=false){
  const f=hz(p),omega=tau*f,at=b*beat
  const strength=.195*g*Math.pow(330/f,.16)
  const body=length*(.86+.19*rand()),decay=1.77/body
  let tap=0
  voice(at,body+1.6,strength,pan,.45,t=>{
    tap+=.25*(noise()-tap)
    const a=omega*t
    const bass=sin(a+.06*sin(a*2.001)*exp(-11*t))*.71+.29*sin(a*1.0017)
    const color=.35*sin(a*2.0011)+.125*sin(a*3.004)+.13*sin(a*4.009)+.041*sin(a*5.015)
    const sparkle=glint?.157*sin(a*4.024)*exp(-2.7*t)+.072*sin(a*6.8)*exp(-7*t):0
    const felt=.43*tap*exp(-36*t)+.076*sin(a*7.12)*exp(-17*t)
    return ease(t/.0065)*(bass*exp(-decay*t)+color*exp(-4.7*t/body)+felt+sparkle)*exp(-6*Math.max(0,t-body))
  })
}
// Soft bowed harmonics swell behind the plucked motif.
function strings(b,beats,p,g){
  const dur=beats*beat,f=hz(p),at=b*beat
  for(let v=0;v<3;v++){
    const osc=tau*f*(1+(v-1)*.0032+noise()*.0005)
    const start=rand()*tau,rate=3.8+rand(),pan=(v-1)*.64+noise()*.12
    voice(at-.17+rand()*.1,dur+1.01,.022*g,pan,.59,t=>{
      const amp=ease(t/.68)*ease((dur+1.01-t)/1.22)*(.87+.13*sin(3.1*t+start))
      const a=osc*t+.10*sin(tau*rate*t+start)+.28*sin(t*1.53+start)+start
      return amp*(sin(a)+.29*sin(2*a)+.13*sin(3*a)+.061*sin(4*a)+.045*sin(5*a))
    })
  }
}
function bass(b,p,g,dur){
  const w=hz(p)*tau
  voice(b*beat,dur+.18,.17*g,0,.12,t=>{
    const a=w*t+.23*(1-exp(-51*t))
    return ease(t/.031)*exp(-1.14*t)*ease((dur+.18-t)/.25)*
      (sin(a)+.44*sin(2*a)*exp(-.87*t)+.12*sin(3*a)*exp(-3*t))
  })
}
// The chord changes follow the gallery, inspection, export and seasonal cuts.
const chords=[
  [0,4,38,[54,57,62,64],.87],
  [4,4,37,[52,57,59,64],.97],
  [8,2,35,[50,54,57,62],.94],
  [10,4,31,[50,55,59,62],.92],
  [14,3,33,[52,57,62,64],.88],
  [17,3,42,[54,57,61,64],.94],
  [20,4,31,[50,55,57,59],.92],
  [24,4,35,[50,54,57,62],.65],
  [28,4,31,[50,55,59,62],.9],
  [32,4,42,[54,57,62,64],1.15],
  [36,2,40,[52,55,59,62],1.1],
  [38,2,42,[54,57,62,66],1.02],
  [40,2,43,[55,59,62,66],.94],
  [42,3,33,[52,57,62,64],.75],
  [45,3,38,[50,57,62,66],.94]
]
for(const [b,len,root,notes,g] of chords){
  bass(b,root,g,len*beat)
  notes.forEach((p,i)=>strings(b,len,p,g*(1-i*.085)))
  keys(b+.02,notes[0]-12,.34*g,1.92,-.25)
  const steps=[0,2,1,3,2,1,3,1]
  for(let k=0;k<len*2;k++){
    const p=notes[steps[k]],a=b+.5*k
    if(a>=44||a>=23&&a<26||a<3&&k%2)continue
    const pulse=k%4===0?.53:k%2?.285:.34
    keys(a+.012+noise()*.013,p,pulse*g*(1+noise()*.18),1.16,(k%2?1:-1)*(.28+rand()*.24))
  }
}
const motif=[
  [0,69,.84],[.54,74,.8],[1.53,76,.67],[2.5,78,.83],[3.55,76,.52],
  [4,73,.76],[5.5,69,.56],[6,71,.67],[7.5,73,.59],[8,74,.9],[9,78,.62],[9.5,81,.48],
  [10,79,.83],[11.5,74,.61],[12.5,71,.66],[13.5,69,.46],[14,76,.82],[15.5,74,.63],[16,73,.66],
  [17,69,.85],[17.5,73,.54],[18,76,.7],[19,78,.67],[20,74,.94],[21,71,.49],[21.5,69,.47],
  [22,67,.64],[23,66,.43],[24,62,.73],[25.5,66,.51],[26.5,69,.59],[27.5,71,.45],
  [28,74,.8],[29,71,.47],[30,69,.64],[30.5,71,.32],[31.5,74,.55],[32,78,.9],[33,76,.56],
  [34,74,.69],[35.5,78,.51],[36,79,.85],[37,83,.6],[38,81,.89],[39.5,76,.51],[40,78,.82],
  [41,74,.65],[42,76,.69],[42.5,73,.51],[43,69,.55],[44,64,.43],[45,62,.77],[45.07,69,.66],[45.16,74,.79]
]
for(const [b,p,g] of motif)keys(b+.009*noise(),p,g,b>=45?2.68:2.17,.06+noise()*.15,true)
// Hollow wood and brushed seed percussion.
function wood(time,level,pitch,pan){
  const w=hz(pitch)*tau
  let low=0
  voice(time,.29,level,pan,.38,t=>{
    low+=.28*(noise()-low)
    return ease(t/.0017)*(sin(w*t)*exp(-26*t)+.46*sin(w*2.72*t)*exp(-53*t)+low*1.7*exp(-63*t))
  })
}
function brush(time,level,pan,seconds=.116){
  let lo=0,hi=0
  voice(time,seconds,level,pan,.24,t=>{
    const v=noise()
    lo+=.16*(v-lo);hi+=.76*(v-hi)
    return (hi-lo)*ease(t/.012)*exp(-3.7*t/seconds)
  })
}
function thud(time,g){
  let lp=0
  voice(time,.39,g,0,.17,t=>{
    lp+=.14*(noise()-lp)
    return ease(t/.003)*(sin(tau*(66*t+.88*(1-exp(-60*t))))*exp(-14*t)+lp*.9*exp(-29*t))
  })
}
for(let b=4;b<44;b++){
  if(b>=23&&b<28)continue
  const soft=b<10||b>=32?1:.76
  if(b%2===0)thud(beat*b,.094*soft)
  if(b%4===2)wood(beat*b+.008,.061*soft,b%8===2?66:62,-.28)
  brush((b+.5)*beat+noise()*.012,.051*soft,.27*noise())
  if(b%2)brush((b+.78)*beat,.022*soft,-.52,.075)
}
wood(10.76,.09,74,.33);wood(13.9,.068,78,.24)
thud(27.67,.19);wood(27.676,.095,45,-.07);brush(27.66,.09,.04,.24)
thud(27.84,.07)
// Air in the grove, swells on cuts and the fall, a few short bird calls.
function air(at,dur,level,pan,swell){
  let slow=0,fast=0
  voice(at,dur,level,pan,.43,t=>{
    const v=noise(),e=sin(Math.PI*t/dur)**2
    fast+=(.08+swell*e*.31)*(v-fast)
    slow+=.022*(v-slow)
    return (fast-slow)*e*(.8+.2*sin(8.7*t))
  })
}
for(let i=0;i<24;i++)air(i*1.26-.72,2.1+rand()*1.2,.022,noise()*.85,0)
for(const [at,dur,g] of [[1.95,.95,.042],[5.73,1.02,.036],[9.91,1.31,.038],[14.21,1.22,.048],[21.87,1.08,.051],[25.21,1.31,.069],[26.58,1.65,.076]]){
  air(at,dur,g,-.63,.68);air(at+.087,dur,g,.63,.71)
}
function birds(at,pan){
  for(let i=0;i<3;i++){
    const d=[.17,.11,.22][i]
    let phase=0
    voice(at+[0,.205,.349][i],d,.014,pan,.93,t=>{
      const u=t/d
      phase+=tau*(1870+570*sin(u*3.35+i*.91)+i*158+45*sin(33*u))/sr
      return sin(phase)*sin(Math.PI*u)**2
    })
  }
}
birds(.72,.6);birds(15.52,-.69);birds(21.22,.71);birds(28.55,-.66)
// Diffuse stereo room, with damped feedback and short early reflections.
function room(input,other,offset){
  const out=bus()
  for(const size of [1487,1627,1777,1867,2063,2237,2539,2789]){
    const delay=size+offset,ring=new Float32Array(delay)
    const decay=Math.pow(.001,delay/sr/1.96)
    let filtered=0
    for(let i=0,j=0;i<n;i++,j=(j+1)%delay){
      const v=ring[j]
      filtered+=.56*(v-filtered)
      ring[j]=input[i]+.23*other[i]+decay*filtered
      out[i]+=v*.139
    }
  }
  for(const size of [631,487,349,181]){
    const delay=size+offset,ring=new Float32Array(delay)
    for(let i=0,j=0;i<n;i++,j=(j+1)%delay){
      const old=ring[j],next=out[i]+old*.58
      ring[j]=next;out[i]=old-next*.58
    }
  }
  return out
}
const lroom=room(sendL,sendR,0),rroom=room(sendR,sendL,53)
const mix=new Float32Array(n*2)
for(let i=0;i<n;i++){
  const a=ease(i/(sr*.019))*ease((n-i)/(sr*1.02))
  const delay=Math.round(.46875*sr)
  const echo=src=>i>delay?src[i-delay]*.166:0
  mix[i*2]=a*Math.tanh(1.33*(left[i]+lroom[i]+echo(sendR)))
  mix[i*2+1]=a*Math.tanh(1.33*(right[i]+rroom[i]+echo(sendL)))
}
mkdirSync('.cache/reel',{recursive:true})
writeFileSync('.cache/reel/score.f32',Buffer.from(mix.buffer))
