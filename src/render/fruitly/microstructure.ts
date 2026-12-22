import * as T from 'three'
import {randomSource} from '../../engine/tree.js'

// One periodic volume for translucent cells, pores and grain. Store distance
// to a center, thickness of the nearest wall, a cell ID and smooth noise.
// Sampling in the specimen's rest space avoids UV seams and polar stretching.
const count=8,pitch=10,size=count*pitch
let source:Uint8Array|undefined
function volume(){
  const n=size**3,bytes=new Uint8Array(n*4)
  const first=new Float32Array(n).fill(4),second=first.slice()
  const rand=randomSource(0x4ce12),weights=Float32Array.from({length:count**3},rand)
  const jitter=()=>pitch*(.16+.68*rand())
  for(let z=0;z<count;z++)for(let y=0;y<count;y++)for(let x=0;x<count;x++){
    const cx=x*pitch+jitter(),cy=y*pitch+jitter(),cz=z*pitch+jitter(),id=rand()*255
    // Visit just the neighborhood of each center and wrap all six faces.
    const range=1.3*pitch
    for(let k=Math.ceil(cz-range);k<=cz+range;k++){
      const layer=((k+size)%size)*size
      for(let j=Math.ceil(cy-range);j<=cy+range;j++){
        const row=(layer+(j+size)%size)*size
        const yz=(j-cy)**2+(k-cz)**2
        for(let i=Math.ceil(cx-range);i<=cx+range;i++){
          const p=row+(i+size)%size,d=((i-cx)**2+yz)/(pitch*pitch)
          if(d<first[p]){
            second[p]=first[p];first[p]=d;bytes[p*4+2]=id
          }else if(d<second[p])second[p]=d
        }
      }
    }
  }
  function blend(t:number){return t*t*(3-2*t)}
  function pair(x:number,y:number,z:number,t:number){
    const i=(z*count+y)*count
    return weights[i+x]*(1-t)+weights[i+(x+1)%count]*t
  }
  for(let k=0,p=0;k<size;k++)for(let j=0;j<size;j++)for(let i=0;i<size;i++,p++){
    const x=Math.floor(i/pitch),y=Math.floor(j/pitch),z=Math.floor(k/pitch)
    const a=blend(i/pitch-x),b=blend(j/pitch-y),c=blend(k/pitch-z)
    const v=(y+1)%count,w=(z+1)%count
    const low=pair(x,y,z,a)*(1-b)+pair(x,v,z,a)*b
    const high=pair(x,y,w,a)*(1-b)+pair(x,v,w,a)*b
    const d=Math.sqrt(first[p])
    bytes[4*p]=Math.min(255,255*d)
    bytes[4*p+1]=Math.min(255,450*(Math.sqrt(second[p])-d))
    bytes[4*p+3]=255*(low*(1-c)+high*c)
  }
  return bytes
}

// The CPU field is immutable. A study owns one GPU texture, including both
// halves during a swipe. Tree and branch views don't request it.
export function microstructure(){
  const t=new T.Data3DTexture(source??=volume(),size,size,size)
  t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter
  t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping
  t.generateMipmaps=true;t.needsUpdate=true
  return t
}

// Trilinear rest-space sampling for the larger depressions and ripples.
// The section tracer, picking ray and both halves use the displaced vertices.
function sample(x:number,y:number,z:number,channel:number){
  const a=source??=volume()
  // Adding one to a tiny negative coordinate at a pole can round to one.
  x=(x-Math.floor(x))*size%size
  y=(y-Math.floor(y))*size%size
  z=(z-Math.floor(z))*size%size
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z)
  const u=x-i,v=y-j,w=z-k
  const p=((k*size+j)*size+i)*4+channel
  const dx=i===size-1?4-4*size:4
  const dy=(j===size-1?4-4*size:4)*size
  const dz=(k===size-1?4-4*size:4)*size*size
  const row=(n:number)=>a[n]*(1-u)+a[n+dx]*u
  return ((row(p)*(1-v)+row(p+dy)*v)*(1-w)+(row(p+dz)*(1-v)+row(p+dy+dz)*v)*w)/255
}
export function undulation(x:number,y:number,z:number,phase:number){
  const fold=sample(x*2.4+phase,y*2.4,z*2.4,3)-.5
  const ripple=sample(z*5.1,y*5.1+phase,x*5.1,3)-.5
  const hollow=sample(x*4+phase,y*4,z*4-phase,0)
  return fold+.46*ripple-.42*Math.max(0,1-hollow*2.55)**2
}
