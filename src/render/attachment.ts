import {Vector3} from 'three'
import {smooth,type Specimen} from '../engine/index.js'

// A newly emerged leaf unfolds in proportion to its supporting shoot.
// Relax this limit as the first crown takes over. Use the same physical
// length in the vertex shader, contact solver and exported stills.
export function bladeLimit(s:Pick<Specimen,'height'|'maturity'>){
  return s.maturity>=.25?0:.82*s.height/Math.max(1e-7,1-smooth((s.maturity-.205)/.045))
}
export function juvenileScale(limit:number,length:number){
  return limit?1/Math.sqrt(1+(length/limit)**2):1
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
