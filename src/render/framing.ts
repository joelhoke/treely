import {mix,smooth,type Model,type Specimen} from '../engine/index.js'
import {bladeLimit,juvenileScale} from './attachment.js'

type Outline=Pick<Specimen,'model'|'maturity'|'height'|'spread'|'seedling'|'phase'|'bounds'>
const guides=new WeakMap<Model,Outline[]>()
const step=.024

// Only retain the outline. The complete center buffers can be several MB
// per tree, and neither wind nor the seasonal clock moves these bounds.
function guide(model:Model,i:number){
  let samples=guides.get(model)
  if(!samples)guides.set(model,samples=[])
  if(!samples[i]){
    const {maturity,height,spread,seedling,phase,bounds}=model.sample({maturity:i*step})
    samples[i]={model,maturity,height,spread,seedling,phase,bounds}
  }
  return samples[i]
}
function fit(s:Outline,aspect:number,compact:boolean,shift:number,lift:number,angle:number){
  const h=s.height,w=s.spread
  const {form,origin}=s.model.species
  const m=s.maturity,l=s.seedling.length
  const early=1-smooth((m-.145)/.14)
  const span=l*(origin.kind==='twin'?5.5:origin.kind==='samara'?4.3:origin.kind==='wing'?2.92:origin.kind==='cotton'?2.37:origin.kind==='double'?2.25:1.5)
  const headroom=(form==='mangrove'?.49:1)*early*(s.seedling.open*Math.min(.047,5.9*l)+l*.96)
  const edge=Math.max(-s.bounds[0][0],s.bounds[1][0])
  const reach=Math.max(-s.bounds[0][2],s.bounds[1][2])
  const large=['fernTree','trumpet','coco','traveler','marginata','corn','ponytail','fiddle','rubber','plumeria','joshua'].includes(form)
  // The first woody node has no full-sized leaves. Make space as its
  // blades unfold, then ease out of the long juvenile Horoeka silhouette.
  const fan=form==='traveler'||form==='coco'
  const unfold=smooth((m-(fan?.173:.14))/(fan?.064:.055))
  const blade=form==='horoeka'?.44*(1-smooth((s.phase-.44)/.16)):
    large?s.model.species.leafLength*(.29+.71*Math.sqrt(s.phase)):0
  const allowance=unfold*blade*juvenileScale(bladeLimit(s),blade)
  // Horoeka's juvenile blades hang below their insertion. They need
  // horizontal room, while the leader remains the highest point.
  const above=form==='horoeka'?0:allowance*.95
  const top=Math.max(h+above,h+.025*(1-early),h*(form==='palm'?1.07:1.047),h*.99+reach*.21,h*.97+s.bounds[1][2]*.291,h+headroom)
  const fill=.55-.177*smooth((m-.165)/.116)+.33*smooth((m-.23)/.75)
    +(form==='mountainAsh'?.215*smooth((m-.16)/.08)*(1-smooth((m-.39)/.42)):0)
  // A side panel shifts the projection and reduces usable horizontal
  // space. Account for both when framing a broad or asymmetric crown.
  const room=Math.max(.46,1-2*Math.abs(shift))
  const ratio=(form==='flamboyant'?.732:compact?.84:.782)*room
  const vertical=Math.max(.25,1-2*Math.abs(lift))
  const shorter=Math.min(vertical,aspect*room)
  const radius=angle?Math.hypot(edge*Math.cos(angle),reach*Math.sin(angle)):edge
  const visible=Math.max(top/(fill*vertical),Math.max(w,radius*1.87+1.42*allowance)/(aspect*ratio*(.63+.37*smooth((m-.17)/.73))),
    span*(1.57+early*.07)/shorter,
    2.18*headroom/shorter)
  let y=top*(compact?.45:.487)
  if(origin.route==='propagule')y=mix(s.seedling.water+.009+.049*s.seedling.rise,y,smooth((m-.12)/.116))
  if(origin.kind==='float')y+=s.seedling.water*(1-smooth(m/.15))
  if(origin.deposited==='fork')y+=l*2.35*(1-smooth((m-.089)/.045))
  if(origin.route==='sucker'){
    const reveal=1-smooth((m-.068)/.067)
    return {visible:Math.max(visible,l*5.1*reveal/shorter),y:mix(y,l*1.04,reveal)}
  }
  return {visible,y}
}

/** Evaluate the same automatic pose during playback, seeking and landing. */
export function growthFrame(s:Specimen,aspect:number,fov:number,compact:boolean,terrarium:boolean,shift=0,lift=0,angle=0){
  const m=s.maturity,l=s.seedling.length,{origin}=s.model.species
  let {visible,y}=fit(s,aspect,compact,shift,lift,angle)
  if(m>0&&m<.28){
    // Cubic B-spline over the growing outline. Anticipate a new leader
    // without chasing each internode. Interpolate scale in stops and
    // keep the soil at a consistent fraction of the image.
    const k=Math.floor(m/step),t=m/step-k
    const weights=[(1-t)**3,4-6*t*t+3*t**3,1+3*t+3*t*t-3*t**3,t**3]
    let log=0,ground=0
    for(let i=0;i<4;i++){
      const frame=fit(guide(s.model,Math.max(0,k-1+i)),aspect,compact,shift,lift,angle)
      log+=weights[i]*Math.log(frame.visible)/6
      ground+=weights[i]*frame.y/frame.visible/6
    }
    const follow=smooth(m/.027)*(1-smooth((m-.222)/.058))
    const span=Math.exp(log)
    y=mix(y,ground*span,follow)
    visible=mix(visible,span,follow)
  }
  const distance=visible/(2*Math.tan(fov*Math.PI/360))
  const sweep=angle+.52*(1-smooth(m/.93))-.32*Math.sin(m*Math.PI)
  const tidal=origin.biome==='tidal'
  const elevation=mix(tidal?.32:.112,terrarium?.084:-.092,smooth(m/.52))+.038*Math.sin(2*Math.PI*m)
  const startX=origin.kind==='twin'?-2.04:origin.kind==='float'?0:origin.route==='sucker'||origin.route==='propagule'?0:origin.kind==='samara'?-1.71:-.46
  const x=l*startX*(1-smooth(m/.12))
  return {x,y,distance,sweep,elevation}
}
