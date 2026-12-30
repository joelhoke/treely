import {forms,template} from '../engine/expansion/forms.js'
import {clamp,mix,smooth,type Branch,type Model} from '../engine/index.js'
import type {Form} from '../engine/registry.js'

type Structure='mosaic'|'fibrous'|'plates'|'paper'|'ribbon'|'smooth'|'rings'|'knobs'
export interface BarkProfile {
  structure:Structure
  /** Typical feature width in metres, axial aspect and relief as a fraction of radius. */
  width:number
  aspect:number
  depth:number
  /** Inspect height as a fraction of the live tree. */
  focus:number
}
const type=(structure:Structure,width:number,aspect:number,depth:number,focus:number):BarkProfile=>
  ({structure,width,aspect,depth,focus})
const smoothSkin=type('smooth',.24,1.7,.009,.135)
const fine=type('smooth',.16,2.4,.019,.12)
const scale=type('plates',.13,1.7,.037,.12)
const block=type('plates',.22,1.24,.068,.104)
const split=type('plates',.19,3.1,.054,.108)
const strand=type('fibrous',.19,6,.057,.12)
const ribbon=type('ribbon',.22,5,.035,.19)
const sheet=type('paper',.31,.33,.041,.17)
const palm=type('rings',.22,.94,.039,.18)
const cane=type('rings',.14,.75,.025,.16)
const knobs=type('knobs',.16,1.6,.012,.14)

// Appearance is independent of the source of the photographic grain. Shared
// habits use the same parameters, never the same seed or material coordinates.
const surfaces={
  pine:type('plates',.28,1.49,.084,.12),ginkgo:split,maple:scale,
  sequoia:type('fibrous',.57,7,.118,.102),palm,spruce:scale,araucaria:block,larch:split,
  oak:split,birch:sheet,willow:split,baobab:smoothSkin,thorn:split,dragon:fine,kapok:smoothSkin,
  brazil:split,jacaranda:scale,gum:ribbon,banyan:smoothSkin,mangrove:fine,
  apple:scale,cherry:fine,peach:scale,pear:scale,pomegranate:fine,orange:smoothSkin,
  olive:split,mango:scale,avocado:scale,cacao:fine,coffee:smoothSkin,magnolia:smoothSkin,
  tulip:split,dogwood:block,horse:scale,flamboyant:smoothSkin,cassia:fine,spathodea:fine,
  cypress:strand,redwood:type('fibrous',.58,7.6,.093,.105),
  plumeria:smoothSkin,marginata:cane,fiddle:smoothSkin,kentia:palm,coco:palm,nutmeg:fine,
  jabuticaba:type('mosaic',.19,1.3,.017,.16),cork:type('plates',.18,1.63,.113,.11),
  norfolk:scale,corn:cane,rubber:smoothSkin,ponytail:block,money:smoothSkin,weeping:smoothSkin,
  umbrella:smoothSkin,commonFig:smoothSkin,yakushima:scale,chonta:palm,toromiro:split,
  jellyfish:fine,dentelle:fine,cucumber:smoothSkin,bermuda:ribbon,azores:strand,ohia:split,
  maga:fine,ipe:split,orchid:fine,sausage:scale,cashew:split,rambutan:scale,jackfruit:fine,
  daisy:scale,cabbage:scale,japanese:smoothSkin,bottlebrush:strand,joshua:strand,
  rainbow:type('ribbon',.24,6.4,.028,.22),horoeka:fine,traveler:cane,
  aspen:smoothSkin,zelkova:scale,lomatia:scale,locust:split,blackwood:split,
  blackSpruce:scale,bigleaf:split,beech:type('smooth',.38,2.1,.005,.15),strangler:smoothSkin,
  barringtonia:fine,sandbox:knobs,apitong:split,blackMangrove:split,banksia:block,whitebark:scale,
  cannonball:scale,dawn:strand,douglas:split,redcedar:strand,bristle:split,lebanon:split,
  kauri:scale,wollemi:knobs,alerce:strand,sycamore:type('mosaic',.176,1.16,.038,.196),
  sweetgum:split,elm:split,liveOak:block,lime:split,chestnut:split,hornbeam:fine,
  paperBirch:type('paper',.44,.32,.049,.185),dove:scale,sakura:fine,yulan:smoothSkin,
  goldenRain:split,queens:type('mosaic',.26,1.8,.02,.17),silk:fine,parasol:smoothSkin,judas:scale,
  winterThorn:scale,grandidier:smoothSkin,mopane:split,fever:smoothSkin,marula:scale,coral:fine,
  nere:split,shea:block,silkFloss:knobs,guanacaste:fine,hevea:fine,trumpet:cane,fernTree:smoothSkin,
  parana:scale,lenga:scale,tabaquillo:sheet,bottle:smoothSkin,
  mountainAsh:type('fibrous',.28,6,.059,.145),flame:smoothSkin,sheoak:split,macadamia:fine,
  pohutukawa:strand,kowhai:split,rimu:scale,euphrates:split,paloVerde:smoothSkin,ironwood:split,
  pepper:split,khejri:split,frankincense:type('paper',.21,.9,.05,.148),canaryPine:block,
  phantom:ribbon,breadfruit:fine,lychee:scale,durian:scale,starfruit:fine,tamarind:split,
  cinnamon:fine,clove:fine,persimmon:block
}
export const profiles:Record<Form,BarkProfile>={...surfaces,
  ...Object.fromEntries(Object.entries(forms).map(([id,t])=>[id,surfaces[t.bark]])) as Record<keyof typeof forms,BarkProfile>
}

// Hashing an axis identity avoids coupling bark to any of the engine's RNGs.
function hash(n:number){
  n=Math.imul(n^(n>>>16),0x7feb352d)
  n=Math.imul(n^(n>>>15),0x846ca68b)
  return ((n^(n>>>16))>>>0)/4294967296
}
export function barkSeed(m:Model){
  let k=m.seed^0x13697d23
  for(const c of m.species.form)k=Math.imul(k^c.charCodeAt(0),16777619)
  return k
}
export function grain(seed:number,b:Branch,metres:number,double:boolean){
  const k=seed^Math.imul(b.id+1,0x39e4b37b)
  const scale=(b.kind==='frond'?.42:b.order?Math.min(metres,.23+b.radius[0]*7):metres)*(.84+.32*hash(k))
  const radius=b.order?b.radius[0]:b.radius[2]
  const repeats=Math.max(1,Math.round(radius*2*Math.PI/scale*(double?2:1)))
  return {k,scale,repeats,u:hash(k+1),v:hash(k+2)}
}
type Grain=ReturnType<typeof grain>

// Continuous noise in cylindrical coordinates. Only the angular axis wraps.
// A long stem never returns to the first row of a pattern.
function noise(k:number,u:number,y:number,n:number){
  const x=(u-Math.floor(u))*n,i=Math.floor(x),j=Math.floor(y)
  const f=smooth(x-i),a=k+Math.imul(j,7919),b=a+7919,z=i+1===n?0:i+1
  return mix(mix(hash(a+i),hash(a+z),f),mix(hash(b+i),hash(b+z),f),smooth(y-j))*2-1
}

export function warp(g:Grain,u:number,v:number,verticalWarp:number){
  // Keep an integral wrap, with slow bends along the grain. Distort both
  // maps together. The donor is the finest scale in the finished material.
  const {k,repeats:n}=g
  const x=noise(k+3542,u,v*.83,n+1),y=noise(k-3167,u,v*.55,n+2)
  return [g.u+n*u+.108*x+.026*noise(k+724,u,v*2.1,3*n+2),
    g.v+v+verticalWarp*(.117*y+.035*noise(k+927,u,v*1.76,n*2+1))]
}

export interface Skin {
  height:number
  delay:number
  r:number
  g:number
  b:number
  /** Signed distance proxy for outer bark. Positive on retained plates. */
  mask:number
  lip:number
}

// Linear reflectance relative to the material's pale underlying bark.
export function youngBark(form:Form):[number,number,number]{
  switch(template(form)?.bark??form){
    case 'sycamore':return [.29,.304,.223]
    case 'paperBirch':return [.34,.224,.168]
    case 'rainbow':return [.36,.47,.19]
    default:return [1,1,1]
  }
}

const ages=[
  [.35,.62,.28],[.59,.68,.31],[.85,.59,.25],[.78,.36,.17],
  [.46,.21,.16],[.36,.21,.34],[.33,.45,.27]
]
// The field is sampled once, on the full-grown, unwound axis. Pigment and
// elevation share boundaries. Visibility during growth is evaluated separately.
export function barkField(m:Model,b:Branch,g:Grain){
  const form=template(m.species.form)?.bark??m.species.form,p=profiles[form],k=g.k
  const radius=b.radius[b.order?0:2]
  const n=clamp(Math.round(2*Math.PI*radius/p.width),3,b.order?6:form==='sequoia'?28:23)
  const period=(p.structure==='rings'?p.width:2*Math.PI*radius/n)*p.aspect
  const amplitude=p.depth*(b.order?.66:1)
  const peel=['paper','ribbon','mosaic'].includes(p.structure)
  return (u:number,length:number,y:number,r:number,bud:number):Skin=>{
    u-=Math.floor(u)
    const v=length/period
    const bend=noise(k+534,u,v*.64,4),weather=noise(k-768,u,v*.42,5)
    const curl=noise(k+134,u,v*1.8,n+2)
    const x=u+(.51*bend+.19*curl)/n
    const z=v+.34*weather+.15*noise(k-328,u,v,n)
    const a=noise(k+731,x,z,n),d=noise(k+188,x,z*2.4,2*n+1)
    const fine=noise(k+1356,u,v*4.2,3*n+1)
    const variation=.17*d+.08*fine
    const field=.91*a+variation+.18*weather
    const fade=smooth((r-.012)/.084)*smooth(r/(radius*.38))
    const depth=amplitude*fade
    let height=0,mask=1,lip=0,light=.89+.08*field
    let red=1,green=1,blue=1,delay=.08+.12*(.5+.5*weather)
    switch(p.structure){
      case 'fibrous':{
        // A varying lateral phase splits ridges and sends subsidiary grooves
        // down their flanks. Giants retain the deepest channels at the foot.
        const stocking=form==='mountainAsh'?1-smooth((y+.03*weather-.108)/.099):1
        const channel=n*x+.23*a+.22*weather+.051*d
        const wave=Math.cos(2*Math.PI*channel)
        const split=(.5+.5*Math.cos(2*Math.PI*(channel*1.77+.4*curl+u*(Math.round(n*1.77)-n*1.77))))**4
        const gully=(.5+.5*wave)**2.85*(.88+.29*weather)+.28*split
        const h=.21+.24*a+.13*d+.051*fine-1.14*gully
        const strength=stocking*(1-.62*smooth((y-.12)/.56))
        height=h*strength
        light=.89+strength*(.14*a+.19*variation-.63*gully)
        if(form==='mountainAsh')light*=1-.47*stocking
        break
      }
      case 'plates':{
        if(m.species.form==='diospyrosVirginiana'){
          const col=x*n+.12*d
          const row=z+.38*noise(k+234,Math.floor(col)/n,0,n)
          const gap=Math.max(Math.abs(col-Math.round(col)),Math.abs(row-Math.round(row))*.87)
          const furrow=smooth((gap-.26+.04*fine)*5)
          height=.49+.21*d-1.4*furrow
          light=.96+.18*d+.12*weather-.57*furrow
          break
        }
        const crack=(1-smooth(Math.abs(field)*3.8))
        height=.27+.27*a+.38*d-.96*crack
        light=.87+.12*a+.12*d-.35*crack
        break
      }
      case 'mosaic':{
        const plane=form==='sycamore'
        const pale=plane?smooth((y+.035*weather+.018*bend-.085)/.264):.55
        mask=field+.21*d+.147*fine+.65-1.14*pale
        if(plane)mask+=.16*fine+.079*curl-.19
        const old=smooth(mask*5),edge=1-smooth(Math.abs(mask)*6)
        const crack=1-smooth(4.3*Math.abs(.67*a+.39*d+.21*fine))
        const base=(.39*a+.34*d+.22*fine-.91*crack)*(1-pale)
        height=base+(.2+.16*weather+.13*d)*old-.31*edge
        lip=.14+1.04*smooth(.46+curl+.34*d)
        if(plane){
          const chalk=smooth(.33-mask*2.1)
          const ochre=smooth(.5+weather+.54*curl)
          light=mix(.184+.207*pale+.069*weather+.051*d+.048*fine,.45+.49*pale+.09*weather,chalk)
          lip*=.43+1.26*smooth(.54+fine+.46*d)
          light*=1.32-.32*crack*(1-pale)-.38*edge
          red=.87+.34*chalk+.16*ochre
          green=.85+.05*ochre+.10*chalk
          blue=1.16-.18*ochre-.53*chalk
          delay+=.15*chalk+.085*edge
        }else light=.67+.25*smooth(-2*mask)+.14*weather
        break
      }
      case 'ribbon':
      case 'paper':{
        const paper=p.structure==='paper'
        mask=field+.04
        height=.21*field+.08*curl
        lip=.22+.84*smooth(.41+.72*curl+.27*bend)
        light=.8+.13*weather+.11*d
        if(form==='rainbow'){
          const age=clamp(Math.floor(7*(.5+.44*field+.22*weather)),0,6)
          ;[red,green,blue]=ages[age]
          light=.91+.11*curl
        }else if(paper){
          light=.86+.08*weather+.073*d-.34*smooth((fine-.6)*3)
          if(form==='paperBirch')delay+=.16
        }
        break
      }
      case 'rings':{
        const scar=(.5+.5*Math.cos(2*Math.PI*(v+.21*weather+.046*curl)))**3
        light=.93+.062*field-.23*scar
        height=.16*field+.39-.97*scar
        break
      }
      default:height=.59*field+.18*bend
    }
    if(b.kind==='root'){
      lip=0
      light*=.84
    }
    return {height:clamp(depth*height,-.105,.105),delay:clamp(delay+.43*bud,0,.61),
      r:clamp(red*light),g:clamp(green*light),b:clamp(blue*light),
      mask,lip:peel?depth*lip:0}
  }
}
