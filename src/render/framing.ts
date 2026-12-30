import {leafForm} from '../engine/expansion/forms.js'
import {Spherical,Vector3} from 'three'
import {collar} from './rootWindow.js'
import {mix,smooth,type Model,type Specimen} from '../engine/index.js'
import {bladeLimit,juvenileScale} from './attachment.js'

type Outline=Pick<Specimen,'model'|'maturity'|'height'|'spread'|'seedling'|'phase'|'bounds'|'origin'>
const guides=new WeakMap<Model,Outline[]>(),rootGuides=new WeakMap<Model,Outline[]>()
const step=.024

// Only retain the outline. The complete center buffers can be several MB
// per tree, and neither wind nor the seasonal clock moves these bounds.
function guide({model,origin}:Specimen,i:number){
  const root=origin===model.species.rootOrigin
  const cache=root?rootGuides:guides
  let samples=cache.get(model)
  if(!samples)cache.set(model,samples=[])
  if(!samples[i]){
    const {maturity,height,spread,seedling,phase,bounds}=model.sample({maturity:i*step,lifecycle:root?'root':undefined})
    samples[i]={model,maturity,height,spread,seedling,phase,bounds,origin}
  }
  return samples[i]
}
function fit(s:Outline,aspect:number,compact:boolean,shift:number,lift:number,angle:number){
  const h=s.height,w=s.spread
  const form=leafForm(s.model.species.form),origin=s.origin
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
  return {visible,y}
}

// Follow the live orbit down the trunk before moving in on the bud. Work
// relative to the collar, so its position matches in both views. Shift the
// reference point from the old stem to the new one while still wide.
export function rootDescent(from:{eye:Vector3,target:Vector3,progress:number},eye:Vector3,target:Vector3,unit:number){
  const p=from.progress,t=smooth(p)
  const start=new Spherical().setFromVector3(from.eye.clone().sub(from.target))
  const end=new Spherical().setFromVector3(eye.clone().sub(target))
  const offset=new Vector3(collar.x*unit,0,collar.z*unit)
  const aim=target.clone().sub(offset)
  // Leave room to pull back from a bark, flower or branch close-up.
  const clearance=Math.max(0,from.target.distanceTo(aim)-.48*start.radius)
  const distance=start.radius*Math.pow(end.radius/start.radius,t)+clearance*.72*Math.sin(Math.PI*t)
  const yaw=end.theta-start.theta
  const turn=start.theta+Math.atan2(Math.sin(yaw),Math.cos(yaw))*smooth(p/.84)
  // A close orbit can put tall groundcover between the lens and the
  // trunk. Hold a higher arc until the camera faces the open side.
  const pitch=.15+.31*(1-smooth((start.radius/end.radius-1.5)/2.8))
  const level=mix(start.phi,Math.PI/2-pitch,smooth(p/.44))
  const tilt=mix(level,end.phi,smooth((p-.44)/.54))
  offset.multiplyScalar(smooth(p/.67))
  target.lerpVectors(from.target,aim,smooth(p/.72)).add(offset)
  eye.setFromSphericalCoords(distance,tilt,turn).add(target)
  return offset
}

/** Evaluate the same automatic pose during playback, seeking and landing. */
export function growthFrame(s:Specimen,aspect:number,fov:number,compact:boolean,terrarium:boolean,shift=0,lift=0,angle=0){
  const m=s.maturity,l=s.seedling.length,origin=s.origin
  let {visible,y}=fit(s,aspect,compact,shift,lift,angle)
  if(m>0&&m<.28){
    // Cubic B-spline over the growing outline. Anticipate a new leader
    // without chasing each internode. Interpolate scale in stops and
    // keep the soil at a consistent fraction of the image.
    const k=Math.floor(m/step),t=m/step-k
    const weights=[(1-t)**3,4-6*t*t+3*t**3,1+3*t+3*t*t-3*t**3,t**3]
    let log=0,ground=0
    for(let i=0;i<4;i++){
      const frame=fit(guide(s,Math.max(0,k-1+i)),aspect,compact,shift,lift,angle)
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
  if(origin.route==='sucker'&&m<.135){
    // From a three-quarter view of the parent, move in on the bud and
    // descend to the shoot. Leave extra room for the open Inspect panel.
    const zoom=smooth((m-.012)/.065),follow=smooth((m-.018)/.046)
    const level=smooth((m-.041)/.062),handoff=smooth((m-.094)/.041)
    const width=Math.max(.25,aspect*(1-2*Math.abs(shift))),height=Math.max(.25,1-2*Math.abs(lift))
    const wide=l*Math.max(15.6/height,22.4/width)
    const tip=s.seedling.extension
    const close=Math.max((l*1.44+tip*1.33)/height,(l*1.12+tip*1.24)/width)
    const zoomSpan=wide*Math.pow(close/wide,zoom)
    const span=zoomSpan*Math.pow(visible/zoomSpan,handoff)
    const target=mix(-1.16*l,tip*.61-.23*l*(1-level),follow)
    return {x:mix(l*1.06*(1-follow),x,handoff),y:mix(target,y,handoff),
      distance:span/(2*Math.tan(fov*Math.PI/360)),
      sweep:mix(-.4,sweep,smooth((m-.054)/.081)),elevation:mix(.74,elevation,level)}
  }
  return {x,y,distance,sweep,elevation}
}
