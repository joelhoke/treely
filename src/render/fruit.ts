import * as T from 'three'
import {randomSource} from '../engine/index.js'
import type {FruitShape} from '../engine/reproduction.js'
import {grid} from './fruitly/geometry.js'
import {calyxPoint,pomegranateProfile} from './fruitly/morphology.js'

// Distant crowns share the rind's instance and draw call. Join the two
// grids at the closed lower pole. The tracked fruit has a separate cup
// so the flower and the falling fruit can both use the attachment.
function pomegranate(detailed:boolean,distant:boolean){
  const body=detailed?52:distant?8:19,lip=detailed?0:distant?4:8
  const colors:number[]=[]
  const g=grid(detailed?84:distant?18:36,body+lip,(u,v)=>{
    const row=Math.round(v*(body+lip))-lip
    if(row<0){
      const [x,y,z]=calyxPoint(u,1+row/lip,0,colors)
      return [x,y-.5,z]
    }
    if(lip)colors.push(1,1,1)
    const a=u*Math.PI*2
    const [r,y]=pomegranateProfile(a,Math.sin(Math.PI*(row/body-.5)),0)
    return [.5*r*Math.cos(a),y,.5*r*Math.sin(a)]
  },true)
  if(lip)g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}

// A fruit hangs by its top. Unit dimensions, with Y up.
export function fruitGeometry(kind:FruitShape,detailed=false,form='',distant=false){
  if(form==='pomegranate')return pomegranate(detailed,distant)
  const g=new T.SphereGeometry(.5,detailed?80:distant?12:32,detailed?52:distant?8:21)
  const a=g.getAttribute('position')
  for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i),z=a.getZ(i),az=Math.atan2(z,x)
    if(form==='orange'){
      // Round shoulders and a shallow stem socket, with just a trace
      // of the blossom scar at the opposite pole.
      const pole=x*x+z*z
      const dent=y>0?.014*Math.exp(-130*pole):-.004*Math.exp(-160*pole)
      a.setXYZ(i,x,y-dent,z)
      continue
    }
    const cherry=detailed&&form==='cherry'
    const r=cherry?1+.18*y-.13*y*y-.039*Math.exp(-72*(x+.08*z)**2)*Math.max(0,z*2):kind==='pear'?1-.61*y-.14*Math.cos(y*6-1):
      kind==='ribbed'?(1+.091*Math.cos(10*az))*(.97+.17*y-.44*y*y):
      kind==='cone'?1+.44*y+.079*Math.cos(11*az+8*y)*Math.sin(44*y):
      kind==='capsule'?1+.073*Math.sin(7*az)*Math.cos(27*y):
      kind==='pod'?1.1+.039*Math.cos(61*y):kind==='round'?1+.16*y+.019*Math.sin(5*az):1+.015*Math.sin(5*az)
    const dent=cherry&&y>0?.078*Math.exp(-43*(x*x+z*z)):kind==='round'?.083*Math.exp(-36*(x*x+z*z))*Math.sign(y):0
    if(['khejri','ironwood','paloVerde','mopane','nere','fever','locust','coral','judas','silk'].includes(form)){
      const seam=1+.12*Math.cos(32*y)
      a.setXYZ(i,x*seam,y,z*.37*seam);continue
    }
    if(form==='rimu'){
      a.setXYZ(i,x,.15+.7*y,z);continue
    }
    if(form==='kowhai'){
      const bead=.77+.21*Math.cos(42*y)
      a.setXYZ(i,x*bead+.37*y*y,y,z*bead);continue
    }
    if(form==='winterThorn'){
      const bend=(.5-y)*4.27
      a.setXYZ(i,1.31*(1-Math.cos(bend))+x*Math.cos(bend),.45-.26*Math.sin(bend)-x*.17*Math.sin(bend),z*.47)
      continue
    }
    if(form==='guanacaste'){
      const angle=(.5-y)*5.25
      const radial=.35+.32*x
      a.setXYZ(i,radial*Math.sin(angle),.09+radial*Math.cos(angle),z*.32);continue
    }
    if(form==='phantom'||form==='frankincense'){
      const bulge=1+.15*Math.cos(3*az)
      a.setXYZ(i,x*bulge,y,z*bulge);continue
    }
    if(form==='goldenRain'||form==='hevea'){
      const bulge=(1+.225*Math.cos(3*az))*(1+.36*y)
      a.setXYZ(i,x*bulge,y,z*bulge);continue
    }
    if(form==='elm'){
      a.setXYZ(i,x,y,z*(.092+.54*Math.exp(-35*(x*x+y*y))));continue
    }
    if(form==='barringtonia'){
      const box=(1+.32*(y-.5))*(1+.14*Math.cos(4*az))
      a.setXYZ(i,x*box,y,z*box);continue
    }
    if(form==='starfruit'){
      const ridge=.52+.51*(.5+.5*Math.cos(5*az))**2.7
      a.setXYZ(i,x*ridge,y,z*ridge);continue
    }
    if(form==='tamarind'){
      const lobe=1+.16*Math.cos(32*y)
      a.setXYZ(i,x*lobe+.46*(1-4*y*y),y,z*lobe*.75);continue
    }
    if(form==='lychee'||form==='breadfruit'){
      const scale=1+(form==='lychee'?.053:.033)*Math.cos(21*az+2*y)*Math.cos(62*y)
      a.setXYZ(i,x*scale,y,z*scale);continue
    }
    if(form==='durian')continue
    if(form==='jackfruit'){
      const scale=1+.055*Math.cos(32*az+3*y)*Math.cos(97*y)
      a.setXYZ(i,x*scale,y,z*scale);continue
    }
    if(form==='sausage'){
      const scale=1.19-.32*Math.pow(Math.abs(y)*2,7)
      a.setXYZ(i,x*scale+.16*y*y,y,z*scale);continue
    }
    a.setXYZ(i,x*r+(kind==='stone'?.36*y*y:kind==='pod'?.62*y*y:0),y-dent,z*r*(kind==='pod'?.39:1))
  }
  g.computeVertexNormals()
  return g
}

// The two layers share UVs. Pigment follows broad patches. Relief follows
// pores and lenticels, so a dark blush does not become a dent.
function fruitSkin(form:string){
  const w=512,h=256,rng=randomSource(6827)
  const canvas=document.createElement('canvas'),detail=document.createElement('canvas')
  for(const c of [canvas,detail]){c.width=w;c.height=h}
  const ctx=canvas.getContext('2d')!,nctx=detail.getContext('2d')!
  const im=ctx.createImageData(w,h),nm=nctx.createImageData(w,h),heights=new Float32Array(w*h)
  const cherry=form==='cherry',pear=form==='pear',apple=form==='apple'
  const ruby=form==='pomegranate'
  const grain=form==='orange'||form==='avocado'?.26:pear?.145:cherry?.036:.083
  // Periodic lattice noise wraps the seam. The same seed survives reverse scrubbing.
  const grid=Float32Array.from({length:256*256},()=>rng()-.5)
  function noise(x:number,y:number,f:number){
    const u=x*f,v=y*f*.5,i=Math.floor(u),j=Math.floor(v)
    const a=(u-i)**2*(3-2*(u-i)),b=(v-j)**2*(3-2*(v-j))
    const l=i&(f-1),r=(i+1)&(f-1),row=j*256
    return (1-b)*((1-a)*grid[row+l]+a*grid[row+r])+b*((1-a)*grid[row+256+l]+a*grid[row+256+r])
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=i/w,y=j/h,a=x*2*Math.PI,k=j*w+i
    const fleck=rng(),fine=noise(x,y,128),mid=noise(x,y,32)
    const patch=noise(x,y,8)+.43*mid+.17*fine
    const grainY=mid*.17+fine*.42+rng()-.5
    const warmth=.5+.5*Math.sin(a+2.7*y+.67*patch)
    const stem=Math.exp(-240*y*y),base=Math.exp(-560*(1-y)**2)
    const pore=pear?fleck<.017:apple?fleck<.008:ruby?fleck<.014:fleck<.002
    const russet=pear&&patch+.36*grainY+.4*stem>.41
    const stripe=apple?.5+.5*Math.sin(a*45+2.7*mid+patch):0
    let level=.93+.151*patch+.066*grainY-.42*stem-.14*base
    if(cherry)level+=.12*patch-.14*warmth+.035*fine
    if(form==='cacao')level+=.062*Math.cos(10*a)
    if(ruby)level+=.23*patch+.11*fine+.058*Math.cos(6*a+.86*y)-(pore?.32:0)
    if(pear)level+=.065*grainY-(russet?.14:0)
    if(pore)level-=pear?.31:.13
    const green=pear?1-.13*warmth-.055*mid-(russet?.17:0):apple?1-.23*stripe:cherry?.78+.27*patch:ruby?.71+.6*patch+.3*warmth:1
    const blue=pear?.88-.31*warmth:cherry?.8+.36*warmth+.36*patch:apple?.86+.13*y:1
    im.data[4*k]=255*level;im.data[4*k+1]=255*level*green
    im.data[4*k+2]=255*level*blue;im.data[4*k+3]=255
    heights[k]=grain*(.58*grainY+.49*mid+.31*fine-(pore?.98:0))
  }
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=j*w+i
    const dx=heights[j*w+(i+w-1)%w]-heights[j*w+(i+1)%w]
    const dy=heights[j===h-1?k:k+w]-heights[j===0?k:k-w]
    const scale=127/Math.sqrt(1+dx*dx+dy*dy)
    nm.data[4*k]=128+scale*dx;nm.data[4*k+1]=128+scale*dy
    nm.data[4*k+2]=128+scale;nm.data[4*k+3]=255
  }
  ctx.putImageData(im,0,0);nctx.putImageData(nm,0,0)
  const map=new T.CanvasTexture(canvas),normal=new T.CanvasTexture(detail)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=normal.wrapS=T.RepeatWrapping
  return {map,normal}
}

function petalTexture(){
  const n=256,c=document.createElement('canvas'),rng=randomSource(9711)
  c.width=c.height=n
  const ctx=c.getContext('2d')!
  const g=ctx.createLinearGradient(0,0,0,n)
  g.addColorStop(0,'#fffaf6');g.addColorStop(.48,'#f9f5ef');g.addColorStop(1,'#dcc3a7')
  ctx.fillStyle=g;ctx.fillRect(0,0,n,n)
  ctx.lineCap='round'
  function vein(x:number,y:number,dx:number,l:number,level:number){
    const x1=x+dx,y1=y-l
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.bezierCurveTo(x+dx*.27+2,y-l*.31,x1-dx*.35-3,y-l*.79,x1,y1)
    ctx.lineWidth=.55+level*.53
    ctx.strokeStyle='rgba(162,87,74,'+(.048+level*.035)+')';ctx.stroke()
    if(level)for(const dir of [-1,1])vein(x1,y1,.79*dx+dir*(4+7*rng()),l*(.86+.32*rng()),level-1)
  }
  for(let j=0;j<11;j++)vein(128+(j-5)*10,n,(j-5)*4.9,63+6*rng(),3)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  return map
}

// Cache only CPU sources by surface family. Independent plant textures may be
// disposed at either end of a species transition without invalidating a peer.
const skins=new Map<string,ReturnType<typeof fruitSkin>>()
let veins:T.CanvasTexture|undefined
function sharedSkin(form:string){
  const family=['cherry','pear','apple','cacao','pomegranate'].includes(form)?form:
    form==='orange'||form==='avocado'?'orange':'plain'
  let original=skins.get(family)
  if(!original){original=fruitSkin(family);skins.set(family,original)}
  return {map:original.map.clone(),normal:original.normal.clone()}
}

// One owner per plant, shared by the foreground organ and its instanced peers.
export function organTextures(form:string){
  let skin:ReturnType<typeof fruitSkin>|undefined,petals:T.CanvasTexture|undefined
  return {
    get skin(){return skin??=sharedSkin(form)},
    get petals(){return petals??=(veins??=petalTexture()).clone()},
    dispose(){skin?.map.dispose();skin?.normal.dispose();petals?.dispose()}
  }
}
export type OrganTextures=ReturnType<typeof organTextures>

// A soft sky reflection around the waxy edge, without a second scene render.
// Texture variation drives local roughness independently of the ripening tint.
export function dressFruit(mat:T.MeshStandardMaterial,form:string,assets:OrganTextures){
  mat.map=assets.skin.map;mat.normalMap=assets.skin.normal
  mat.roughness=form==='cherry'?.29:form==='apple'||form==='coffee'?.38:form==='pear'?.61:.54
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+.24*(.79-sampledDiffuseColor.r),.25,.92);
    `).replace('#include <opaque_fragment>',`
      vec3 V=normalize(vViewPosition);
      vec3 reflectedRay=inverseTransformDirection(reflect(-V,normal),viewMatrix);
      float sky=smoothstep(-.12,.47,reflectedRay.y);
      // Break the horizon like light filtering through a crown.
      float canopy=dot(reflectedRay,vec3(9.,3.,7.));
      float opening=smoothstep(.03,.6,reflectedRay.y+.09*sin(canopy)+.04*sin(canopy*3.1));
      float rim=pow(1.-saturate(dot(V,normal)),3.);
      float gloss=1.-smoothstep(.24,.74,roughnessFactor);
      vec3 skyColor=mix(vec3(.26,.21,.12),vec3(.73,.85,1.),sky);
      outgoingLight+=skyColor*gloss*(.004+opening*(.032+.21*rim))*smoothstep(.0,.08,1.-vMapUv.y);
      vec3 shoulder=max(outgoingLight-.66,vec3(0.));
      outgoingLight-=shoulder-shoulder/(1.+2.95*shoulder);
      #include <opaque_fragment>
    `)
  }
  mat.customProgramCacheKey=()=>'treely-fruit'
}

export function thinSurface(mat:T.MeshStandardMaterial,petal:boolean){
  const atlas=mat.map?.userData.leafAtlas
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 localUv=${atlas?'fract(vMapUv*2.)':'vMapUv'};
      float edge=abs(localUv.x-.5)*2.;
      float rear=max(0.,dot(-normal,directionalLights[0].direction));
      vec3 light=directionalLights[0].color;
      float thickness=smoothstep(.01,.74,localUv.y)*(.42+.58*edge);
      outgoingLight+=diffuseColor.rgb*light*rear*thickness*`+(petal?'.067':'.095')+`;
      vec3 shoulder=max(outgoingLight-.66,vec3(0.));
      outgoingLight-=shoulder-shoulder/(1.+2.95*shoulder);
      #include <opaque_fragment>
    `)
  }
  mat.customProgramCacheKey=()=>petal?'treely-petal':atlas?'treely-blade-atlas':'treely-blade'
}
