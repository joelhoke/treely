import {Vector3} from 'three'
import {smooth,mix,clamp,type Specimen} from '../engine/index.js'

// Renderer-only taper. The first woody segment already includes the
// shoot extension, but its architectural radii start at zero.
export function shootRadius(s:Specimen){
  const l=s.seedling.length
  return l*(s.origin.route==='palm'?.059:s.origin.route==='propagule'?.026:clamp(.0013/l,.028,.126))
}
export function visibleRadius(s:Specimen,k:number){
  let r=s.centers[k+3]
  if(!s.active||s.maturity>=.27||s.origin.route==='sucker')return r
  // A small palm can acquire the girth of a coconut while still only a
  // few centimetres tall. Keep the first blades clear of the leader.
  if(s.origin.route==='palm'&&k<4*s.model.axes[0].path.length){
    const limit=Math.max(shootRadius(s),.049*s.height)*(k?.72:1)
    r=mix(Math.min(r,limit),r,smooth((s.maturity-.215)/.055))
  }
  if(k>4||s.maturity>=.22)return r
  const live=shootRadius(s)*(k?.68:1)
  return mix(live,Math.max(live,r),smooth((s.maturity-.135)/.036))+
    Math.min(0,r-live)*smooth((s.maturity-.171)/.049)
}

// A newly emerged leaf unfolds in proportion to its supporting shoot.
// Relax this limit as the first crown takes over. Use the same physical
// length in the vertex shader, contact solver and exported stills.
export function bladeLimit(s:Pick<Specimen,'height'|'maturity'>){
  return s.maturity>=.25?0:.82*s.height/Math.max(1e-7,1-smooth((s.maturity-.205)/.045))
}
export function juvenileScale(limit:number,length:number){
  return limit?1/Math.sqrt(1+(length/limit)**2):1
}
// Each young pinnate frond has 20 internodes. Keep the leaflets folded
// against the rachis while their attachment points are still coincident.
export function leafletOpening(s:Specimen,k:number,length:number){
  if(s.phase>=.19)return 1
  const c=s.centers,span=Math.hypot(c[k]-c[k-4],c[k+1]-c[k-3],c[k+2]-c[k-2])
  return mix(clamp(4.6*span/Math.max(1e-9,length)),1,smooth((s.phase-.079)/.111))
}

export function prevailing(seed:number){
  const angle=(Math.imul(seed,2654435761)>>>0)*Math.PI/2147483648
  return new Vector3(Math.cos(angle),.12,Math.sin(angle)).normalize()
}

// The large eddies travel downwind. The smaller ripple runs across the front.
export function gust(p:Vector3,t:number,d:Vector3){
  const along=p.dot(d),cross=p.z*d.x-p.x*d.z
  return .51+.32*Math.sin(1.93*t-.83*along+.28*p.y)+.19*Math.sin(3.12*t-1.54*along+cross*.57)
}

// The woody frame lags the local gust and bends slowly downwind. Use one
// continuous field so coincident ends of a fork always move together.
const directions=new WeakMap<Specimen['model'],Vector3>()
export function sway(out:Vector3,s:Specimen,time:number,wind:number){
  if(!wind||out.y<=0)return out
  let d=directions.get(s.model)
  if(!d){d=prevailing(s.model.seed);directions.set(s.model,d)}
  const height=Math.max(.01,s.height),h=Math.min(1,out.y/height)
  const load=gust(out,time-.22-.23*h,d)
  const lean=.68*Math.sin(1.37*time-1.4*h)+.87*load
  const side=.21*h*Math.sin(1.12*time-.35*(out.z*d.x-out.x*d.z))
  const scale=.003*height*wind*h*h
  out.x+=scale*(d.x*lean-d.z*side)
  out.y-=scale*.047*lean*lean
  out.z+=scale*(d.z*lean+d.x*side)
  return out
}
export function woodPoint(out:Vector3,s:Specimen,offset:number,time:number,wind:number){
  return sway(out.fromArray(s.centers,offset),s,time,wind)
}

export const windField=`
uniform vec3 windDirection;
float pressure(vec3 p,float t){
  float along=dot(p,windDirection),crosswind=p.z*windDirection.x-p.x*windDirection.z;
  return .51+.32*sin(1.93*t-.83*along+.28*p.y)+.19*sin(3.12*t-1.54*along+crosswind*.57);
}
vec3 sway(vec3 x){
  if(breeze==0.||x.y<=0.)return x;
  float h=clamp(x.y/heightTree,0.,1.);
  float load=pressure(x,uTime-.22-.23*h);
  float lean=.68*sin(1.37*uTime-1.4*h)+.87*load;
  float side=.21*h*sin(1.12*uTime-.35*(x.z*windDirection.x-x.x*windDirection.z));
  vec2 along=windDirection.xz*lean+vec2(-windDirection.z,windDirection.x)*side;
  return x+vec3(along.x,-.047*lean*lean,along.y)*(.003*heightTree*breeze*h*h);
}
`

// A fading guard over the juvenile interval, independent of gusts. Use the
// lowest possible margin of the curved sheet, not just the central tip.
export const juvenileGuard=(m:number)=>1-smooth((m-.50)/.09)
export function firstFlush(phase:number,seed:number,death:number){
  const opening=smooth((phase-.001-.006*seed)/.012)
  const retirement=1-(1-smooth((phase-.21)/.18))*smooth((phase-death+.018)/.018)
  return opening*retirement
}
const bladeNormal=new Vector3()
export function fitBlade(x:Vector3,y:Vector3,height:number,curve:number,guard:number){
  if(!guard)return 1
  const length=y.length(),width=x.length()
  const floor=Math.max(0,.92*height)
  const demand=Math.max(0,-y.y)+.5*Math.abs(x.y)+(curve+.085)*length
  const stress=guard*clamp((demand-floor)/Math.max(1e-9,length))
  if(!stress)return 1
  // Raise a crowded blade, relax the droop and narrow the unfolding
  // margins. Re-orthogonalize before calculating the final floor limit.
  y.y+=.48*length*stress
  y.setLength(length)
  x.addScaledVector(y,-x.dot(y)/(length*length)).setLength(width*(1-.26*stress))
  const bend=1-.48*stress
  const ny=Math.abs(bladeNormal.crossVectors(x,y).normalize().y)
  const low=Math.max(0,-y.y)+.5*Math.abs(x.y)+(curve*bend*ny+.085)*length
  const room=mix(1,Math.min(1,floor/Math.max(1e-9,low)),guard)
  x.multiplyScalar(room);y.multiplyScalar(room)
  return bend
}
export const juvenileShader=`
uniform float juvenile,curveBound;
float fitBlade(inout vec3 x,inout vec3 y,float height){
  float l=length(y),w=length(x);
  float floorY=max(0.,.92*height);
  float demand=max(0.,-y.y)+.5*abs(x.y)+(curveBound+.085)*l;
  float stress=juvenile*clamp((demand-floorY)/max(1e-9,l),0.,1.);
  if(stress==0.)return 1.;
  y.y+=.48*l*stress;
  y=normalize(y)*l;
  x=normalize(x-y*dot(x,y)/(l*l))*w*(1.-.26*stress);
  float bend=1.-.48*stress;
  float ny=abs(normalize(cross(x,y)).y);
  float low=max(0.,-y.y)+.5*abs(x.y)+(curveBound*bend*ny+.085)*l;
  float room=mix(1.,min(1.,floorY/max(1e-9,low)),juvenile);
  x*=room;y*=room;
  return bend;
}
`
