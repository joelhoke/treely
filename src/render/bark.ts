import {additionFields} from '../engine/additions.js'
import type {Form} from '../engine/registry.js'
import * as T from 'three'
import {randomSource,smooth,type Species} from '../engine/index.js'
import { bark } from './textures.js'
import {profiles} from './barkField.js'

// The scan supplies surface structure. The species controls the colour,
// longitudinal scale in metres, and relief strength. See DATA.md for donors.
export const surfaces:Record<Form,[string,number,number]>={
  ...additionFields('bark'),
  pine:['pine_bark',1.92,1.04],ginkgo:['bark_brown_01',1.23,.82],
  maple:['trident_maple_bark',1.68,.84],sequoia:['metasequoia_bark',2.69,1.18],
  palm:['palm_tree_bark',1.21,.74],spruce:['chinese_cedar_bark',1.57,.73],
  araucaria:['pine_bark',1.42,.93],larch:['metasequoia_bark',1.45,.89],
  oak:['jolcham_oak_bark_01',1.74,1.06],birch:['sakura_bark',1.36,.52],
  willow:['bark_willow',1.07,1.09],baobab:['bark_bluegum',2.86,.38],
  thorn:['bark_brown_01',.92,1.04],dragon:['japanese_hackberry_bark',1.83,.71],
  kapok:['japanese_hackberry_bark',1.75,.45],brazil:['trident_maple_bark',1.82,.93],
  jacaranda:['bark_brown_01',1.53,.69],gum:['bark_bluegum',1.82,.45],
  banyan:['bark_bluegum',1.54,.57],mangrove:['japanese_hackberry_bark',.88,.85],
  apple:['bark_brown_01',1.04,0.78],
  cherry:['sakura_bark',1.2,0.78],
  peach:['sakura_bark',0.79,0.87],
  pear:['jolcham_oak_bark_01',1.09,0.92],
  pomegranate:['japanese_hackberry_bark',0.72,0.74],
  orange:['japanese_hackberry_bark',0.87,0.55],
  olive:['bark_willow',0.84,1.29],
  mango:['trident_maple_bark',1.17,0.86],
  avocado:['bark_brown_01',1.03,0.83],
  cacao:['japanese_hackberry_bark',0.72,0.66],
  coffee:['bark_bluegum',0.65,0.47],
  magnolia:['japanese_hackberry_bark',1.22,0.54],
  tulip:['trident_maple_bark',1.48,0.99],
  dogwood:['jolcham_oak_bark_01',0.68,0.91],
  horse:['trident_maple_bark',1.33,0.88],
  flamboyant:['bark_bluegum',1.24,0.53],
  cassia:['bark_brown_01',1.14,0.79],
  spathodea:['japanese_hackberry_bark',1.37,0.62],
  cypress:['metasequoia_bark',1.52,1.04],
  redwood:['metasequoia_bark',2.42,1.33]
}

// The pale substrates leave room for the layers' linear-space pigments.
const substrates:Partial<Record<Form,string>>={
  sycamore:'#f4eed9',rainbow:'#fff9e2',paperBirch:'#f8f2e7'
}
export const barkBase=(p:Species)=>new T.Color(substrates[p.form]??p.colors[0])
export const grainStrength=(phase:number)=>.052+.948*smooth((phase-.083)/.35)

// Apply the young stem's reduced contrast to the exported map without
// touching the live texture. Match the shader's linear-light interpolation.
export function bakeGrain(canvas:HTMLCanvasElement,p:Species,phase:number){
  const strength=grainStrength(phase)
  if(strength>=1)return
  const ctx=canvas.getContext('2d')!,img=ctx.getImageData(0,0,canvas.width,canvas.height)
  const base=barkBase(p),color=new T.Color(),lookup=new Uint8ClampedArray(256*3)
  for(let i=0;i<256;i++){
    color.setScalar(i/255).convertSRGBToLinear().lerp(base,1-strength).convertLinearToSRGB()
    color.multiplyScalar(255).toArray(lookup,i*3)
  }
  const a=img.data
  for(let i=0;i<a.length;i+=4)for(let j=0;j<3;j++)a[i+j]=lookup[3*a[i+j]+j]
  ctx.putImageData(img,0,0)
}

// Microrelief below the mesh resolution. Photographic and synthetic slopes
// are composed in the same OpenGL tangent frame. Canvas rows run toward -V.
function microrelief(a:Uint8ClampedArray,normal:HTMLCanvasElement,form:Form,seed:number){
  const n=normal.width,ctx=normal.getContext('2d')!,img=ctx.getImageData(0,0,n,n)
  const pixels=img.data,rng=randomSource(seed+3291),grid=Float32Array.from({length:65536},rng)
  const height=new Float32Array(n*n)
  const paper=form==='paperBirch'||form==='birch',plane=form==='sycamore'
  function noise(u:number,v:number,nx:number,ny:number){
    const x=u*nx,y=v*ny,i=Math.floor(x),j=Math.floor(y),f=smooth(x-i),g=smooth(y-j)
    const a=(i+nx)%nx,b=(a+1)%nx,c=(j+ny)%ny,d=(c+1)%ny
    return ((1-f)*grid[a+256*c]+f*grid[b+256*c])*(1-g)+((1-f)*grid[a+256*d]+f*grid[b+256*d])*g-.5
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x/n,v=y/n,i=y*n+x
    const warp=noise(u,v,17,13),fuzz=noise(u,v,139,121)
    const s=u+.024*warp+.004*fuzz,t=v+.009*noise(u,v,26,9)+.002*fuzz
    let tone,h
    if(form==='diospyrosVirginiana'){
      // Distorted vertical fissures meet shorter, offset cross cracks.
      // Both axes tile exactly, including the last column's offset.
      const col=(s+.005*noise(u,v,62,34)+1)*33
      const iCol=Math.floor(col),dx=Math.abs(col-iCol-.5)
      const row=(t+.011*noise(u,v,69,34)+1)*26+grid[iCol%33]*1.5
      const iRow=Math.floor(row),dy=Math.abs(row-iRow-.5)
      const wear=grid[iCol%33+256*(iRow%26)]
      const channel=smooth((dx-.302-.035*wear)*8.2)
      const split=smooth((dy-.368+.022*warp)*10.8)
      const crack=Math.max(channel,split*(.69+.31*wear))
      const ridge=smooth((.48-Math.hypot(dx*.74,dy*.72))*4)
      const moss=smooth((noise(s,t,42,45)+.56*fuzz-.32)*9)*(1-crack)
      tone=.69+.43*wear+.38*fuzz+.16*ridge-.62*crack
      h=.64*ridge-2.65*crack+.28*fuzz+.22*warp
      a[4*i]=a[4*i]*.75+69*moss
      a[4*i+1]=a[4*i+1]*.82+97*moss
      a[4*i+2]=a[4*i+2]*.97+89*moss
    }else if(paper){
      const line=noise(s,t,19,119)+.11*warp+.14*fuzz
      const scar=smooth((line-.338)*11)
      tone=1-.79*scar+.08*fuzz
      h=-scar*1.25+.15*fuzz
    }else if(plane){
      const island=noise(s,t,24,23)+.57*noise(s,t,55,49)+.39*fuzz
      const flake=smooth((island-.198)*17)
      const scale=smooth((island+.15)*14)
      tone=1.04-.16*flake-.065*scale+.13*fuzz+.12*warp
      h=.45*flake+.31*scale+.24*fuzz
    }else{
      const strand=noise(u+.011*noise(u,v,13,3)+.002*warp,v,72,7)
      const slit=smooth((strand-.18)*7)
      tone=1-.29*slit+.093*warp+.15*fuzz
      h=-1.17*slit+.26*fuzz
    }
    for(let c=0;c<3;c++)a[4*i+c]*=tone
    height[i]=h
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,k=4*i
    const dx=height[y*n+(x+n-1)%n]-height[y*n+(x+1)%n]
    const dy=height[((y+1)%n)*n+x]-height[((y+n-1)%n)*n+x]
    const z=Math.max(.25,pixels[k+2]/127.5-1)
    const sx=(pixels[k]/127.5-1)/z+dx*.64,sy=(pixels[k+1]/127.5-1)/z+dy*.64
    const gain=127.5/Math.sqrt(1+sx*sx+sy*sy)
    pixels[k]=127.5+gain*sx;pixels[k+1]=127.5+gain*sy;pixels[k+2]=127.5+gain
  }
  ctx.putImageData(img,0,0)
}

export function finishBark(canvas:HTMLCanvasElement,p:Species,source:CanvasImageSource,normal:HTMLCanvasElement,seed:number){
  const n=canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')!
  c.drawImage(source,0,0,n,n)
  const img=c.getImageData(0,0,n,n),a=img.data
  const tones=[0,0,0],target=new T.Color(p.colors[0]).convertLinearToSRGB().toArray()
  for(let i=0;i<a.length;i+=4)for(let j=0;j<3;j++)tones[j]+=a[i+j]
  const ratio=tones.map((v,i)=>target[i]*255/(v/(n*n)))
  // Do not paint the large plates into a repeating donor tile.
  const f=p.form,kind=profiles[f].structure
  const base=substrates[f]?barkBase(p).convertLinearToSRGB().multiplyScalar(255).toArray():undefined
  const contrast=f==='sycamore'?.21:f==='rainbow'?.18:kind==='smooth'?.57:kind==='fibrous'?.77:.88
  const blend=['aspen','paperBirch','birch','gum','sequoia','ginkgo','baobab'].includes(f)?.89:.65
  for(let j=0;j<3;j++){
    const mean=tones[j]/(n*n)
    const center=base?.[j]??mean*1.055*(1+blend*(ratio[j]-1))
    for(let i=j;i<a.length;i+=4)a[i]=center+(a[i]-mean)*contrast
  }
  if(['sycamore','paperBirch','birch','sequoia','redwood','diospyrosVirginiana'].includes(f))microrelief(a,normal,f,seed)
  c.putImageData(img,0,0)
}

export function trunkSurface(p:Species,seed=42){
  const [id,,strength]=surfaces[p.form]
  // Allocate the final dimensions before WebGL's first upload. A tint covers
  // the short interval before decode; procedural synthesis is a failure path.
  const placeholder=document.createElement('canvas')
  placeholder.width=placeholder.height=1024
  const base=placeholder.getContext('2d')!
  base.fillStyle=p.colors[0];base.fillRect(0,0,1024,1024)
  const map=new T.CanvasTexture(placeholder)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  function fallback(){
    const procedural=bark(p)
    finishBark(placeholder,p,procedural.image,c,seed)
    procedural.dispose()
    normal.needsUpdate=map.needsUpdate=true
  }
  const c=document.createElement('canvas')
  c.width=c.height=1024
  const ctx=c.getContext('2d')!
  ctx.fillStyle='rgb(128,128,255)';ctx.fillRect(0,0,1024,1024)
  const normal=new T.CanvasTexture(c)
  normal.wrapS=normal.wrapT=T.RepeatWrapping
  normal.anisotropy=map.anisotropy=8
  let stopped=false
  const ready=(async()=>{
    if(typeof Image==='undefined')return fallback()
    const load=async(name:string)=>{
      const image=new Image()
      image.src=new URL(`./bakes/bark/${name}.webp`,import.meta.url).href
      await image.decode()
      return image
    }
    try {
      const [surface,detail]=await Promise.all([load(id+'-diff'),load(id+'-normal')])
      if(stopped)return
      ctx.drawImage(detail,0,0,1024,1024)
      finishBark(map.image,p,surface,c,seed)
      normal.needsUpdate=map.needsUpdate=true
    } catch { if(!stopped){fallback();console.warn('Using procedural bark for '+p.name)} }
  })()
  return {map,normal,strength,ready,dispose(){stopped=true;normal.dispose()}}
}
