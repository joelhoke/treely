import type {Vector3} from 'three'
import type {Specimen} from '../engine/index.js'

/** Sample the same moving centerline used by the wood vertex shader. */
export function woodPoint(out:Vector3,s:Specimen,offset:number,time:number,wind:number){
  out.fromArray(s.centers,offset)
  if(wind){
    const height=Math.max(.01,s.height),h=Math.max(0,Math.min(1,out.y/height))
    const dx=height*.0029*wind*h*h*(Math.sin(1.38*time+h*3.3)+.64*Math.sin(time*2.05+out.z*.65+out.x*.29))
    out.x+=dx;out.y+=.08*dx;out.z+=.36*dx
  }
  return out
}
