import {mix} from '../../src/engine/index.ts'

// Interpolate a stage or camera track with continuous speed, including the holds.
export function track(t,keys){
  if(t<=keys[0][0])return keys[0][1]
  const slope=i=>(keys[i+1][1]-keys[i][1])/(keys[i+1][0]-keys[i][0])
  function tangent(i){
    if(i===0||i===keys.length-1)return 0
    const a=slope(i-1),b=slope(i)
    return a*b>0?2*a*b/(a+b):0
  }
  for(let i=1;i<keys.length;i++)if(keys[i][0]>t){
    const [x0,a]=keys[i-1],[x1,b]=keys[i],d=x1-x0,u=(t-x0)/d
    return mix(a,b,u*u*(3-2*u))+d*u*(1-u)*((1-u)*tangent(i-1)-u*tangent(i))
  }
  return keys.at(-1)[1]
}
