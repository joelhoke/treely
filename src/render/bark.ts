import {additionFields} from '../engine/additions.js'
import type {Form} from '../engine/registry.js'
import * as T from 'three'
import type { Species } from '../engine/index.js'
import { bark } from './textures.js'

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

export function finishBark(canvas:HTMLCanvasElement,p:Species,source:CanvasImageSource){
  const n=canvas.width=canvas.height=1024
  const c=canvas.getContext('2d')!
  c.drawImage(source,0,0,n,n)
  const img=c.getImageData(0,0,n,n),a=img.data
  const tones=[0,0,0],target=new T.Color(p.colors[0]).convertLinearToSRGB().toArray()
  for(let i=0;i<a.length;i+=4)for(let j=0;j<3;j++)tones[j]+=a[i+j]
  const ratio=tones.map((v,i)=>target[i]*255/(v/(n*n)))
  const blend=['aspen','paperBirch','birch','gum','sequoia','ginkgo','baobab'].includes(p.form)?.89:.6
  for(let i=0;i<a.length;i+=4)for(let j=0;j<3;j++){
    a[i+j]*=1+blend*(ratio[j]-1)
  }
  if(p.form==='sycamore'||p.form==='paperBirch'){
    // Seamless islands of older bark, with a narrow raised edge.
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x*2*Math.PI/n,v=y*2*Math.PI/n
      const patch=Math.sin(4*u+Math.sin(8*v))+Math.cos(5*v+Math.sin(5*u))
        +.49*Math.cos(9*u+11*v)+.22*Math.sin(23*u-9*v)+.093*Math.sin(57*v+37*u)
      const birch=p.form==='paperBirch'
      const mark=birch?Math.sin(v*24+.68*Math.cos(u*3))+.45*Math.cos(4*u+3*v):patch
      const tone=birch?(mark>1.29?.37:1):mark<-.5?.69:mark<-.39?.54:mark<.44?.89:1.14
      const i=(y*n+x)*4
      for(let j=0;j<3;j++)a[i+j]=tone*(.31*a[i+j]+.69*(birch?245-j*8:226-j*17))
    }
  }
  if(p.form==='rainbow'){
    // Overlapping strips shed at different times. The remnant scan
    // supplies microrelief and luminance underneath each new patch.
    const ages=['#87a153','#bbac67','#a16d3d','#78484b','#786382','#aa7651','#78a873']
      .map(hex=>new T.Color(hex).convertLinearToSRGB().toArray())
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const u=x/n*2*Math.PI,v=y/n*2*Math.PI
      const strip=19*u+.61*Math.sin(4*v+2*u)+.26*Math.cos(9*v+4*u)
      const age=Math.floor((strip+2*Math.sin(3*u+v))/Math.PI)
      const peel=v+.31*Math.sin(21*u+v)+.18*Math.cos(89*u-2*v)+.083*Math.sin(201*u+7*v)
      const band=Math.floor(3+2*Math.sin(peel+7*age)+.74*Math.cos(2*peel+age))
      const pigment=ages[((age*11+band*3)%ages.length+ages.length)%ages.length]
      const i=(y*n+x)*4,light=.32+.77*(a[i]+a[i+1]+a[i+2])/480
      for(let c=0;c<3;c++)a[i+c]=.26*a[i+c]+.74*255*pigment[c]*light
    }
  }
  c.putImageData(img,0,0)
}

export function trunkSurface(p:Species){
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
    base.drawImage(procedural.image,0,0,1024,1024)
    procedural.dispose()
    map.needsUpdate=true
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
      finishBark(map.image,p,surface)
      c.width=c.height=1024
      ctx.drawImage(detail,0,0,1024,1024)
      normal.needsUpdate=map.needsUpdate=true
    } catch { if(!stopped){fallback();console.warn('Using procedural bark for '+p.name)} }
  })()
  return {map,normal,strength,ready,dispose(){stopped=true;normal.dispose()}}
}
