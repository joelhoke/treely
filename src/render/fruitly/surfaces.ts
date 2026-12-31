import * as T from 'three'
import {clamp,randomSource,mix} from '../../engine/tree.js'
import type {Frame,History} from '../../engine/fruitly/index.js'
import {apricotSeam} from './morphology.js'
import {microstructure} from './microstructure.js'
const tau=Math.PI*2
function canvas(w:number,h:number){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')!
}
function map(ctx:CanvasRenderingContext2D,srgb=true){
  const t=new T.CanvasTexture(ctx.canvas)
  if(srgb)t.colorSpace=T.SRGBColorSpace
  t.wrapS=T.RepeatWrapping;t.anisotropy=4
  return t
}
function rgb(hex:string){
  const x=parseInt(hex.slice(1),16)
  return [x>>16,(x>>8)&255,x&255]
}
// Periodic fields run around the axis, with much slower variation along a stripe.
function field(r:()=>number,n:number,m:number){
  const a=Float32Array.from({length:n*(m+1)},()=>r()-.5)
  return (u:number,v:number)=>{
    const x=(u+1)*n,y=v*m,i=Math.floor(x),row=Math.floor(y),j=row*n
    const p=i%n,q=p+1===n?0:p+1,f=x-i,g=y-row
    return mix(mix(a[j+p],a[j+q],f),mix(a[j+n+p],a[j+n+q],f),g)
  }
}
export function skin(h:History){
  const r=randomSource(h.skinSeed),v=h.v,orange=v.kind==='orange'||v.profile?.anatomy==='citrus',apple=v.kind==='apple'
  const persimmon=v.kind==='diospyrosVirginiana',apricot=v.kind==='prunusArmeniaca'
  const speckled=apple||v.kind==='pyrusPyrifolia'
  const redStone=v.kind==='peach'||v.kind==='prunusArmeniaca'||v.kind==='prunusSalicina'
  // Modulate the cultivar palette with light and water during coloring.
  // The map stays fixed in fruit space as it fades in during ripening.
  const start=Math.max(h.set,h.ripe-28),days=Math.max(1,h.ripe-start)
  const light=(h.c.sun[h.ripe]-h.c.sun[start])/days
  const moisture=(h.c.water[h.ripe]-h.c.water[start])/days
  const aspect=h.phase+(r()-.5)*1.3,band=h.phase+(r()-.5)*4
  const tint=clamp((light-22)*.014+(moisture-.4)*.18,-.1,.1)+(r()-.5)*.19
  const w=768,b=384,ripe=canvas(w,b),green=canvas(w,b),out=canvas(w,b),height=canvas(w,b)
  const pixels=ripe.createImageData(w,b),relief=height.createImageData(w,b)
  const ground=rgb(v.ground),blush=rgb(v.skin)
  // Many species specify a single ripe colour. Build the lighter, warm
  // cheek from that pigment rather than blending it with itself. Use an
  // independent field so a change here never moves a scar or lenticel.
  const plain=v.ground===v.skin,pomegranate=v.kind==='pomegranate'
  const patches=field(randomSource(h.skinSeed+497),9,6)
  const woody=v.profile&&['wood','scales','fibre'].includes(v.profile.surface)
  if(plain)for(let c=0;c<3;c++){
    const value=ground[c]
    ground[c]=mix(value,[254,203,109][c],woody?.154:.217)
    blush[c]=value*(woody?.74:.816)
  }
  if(v.kind==='eriobotryaJaponica')for(let c=0;c<3;c++){
    ground[c]=[253,186,56][c]
    blush[c]=[225,116,30][c]
  }
  if(persimmon)for(let c=0;c<3;c++){
    ground[c]=mix(ground[c],[255,175,100][c],.83)
    blush[c]=mix(blush[c],[194,43,20][c],.91)
  }
  if(apricot)for(let c=0;c<3;c++){
    ground[c]=mix(ground[c],[255,167,18][c],.87)
    blush[c]=mix(blush[c],[246,71,29][c],.85)
  }
  const coarse=field(r,18,10),medium=field(r,44,26),stripe=field(r,138+Math.floor(r()*60),7),fine=field(r,350,135)
  const fibrous=v.profile?.surface==='fibre'||v.profile?.surface==='wood'
  const colors=pixels.data,depth=relief.data
  for(let j=0,k=0;j<b;j++){
    const y=j/b,falloff=1-.37*Math.pow(Math.abs(y-.5)*2,7)
    const latitude=apricot?Math.cos(y*Math.PI):0,bandShade=v.key==='gala'?.33*Math.cos(y*tau):0
    for(let i=0;i<w;i++,k+=4){
      const u=i/w,a=coarse(u,y),t=u+.002*Math.sin(y*14+u*6.28)+.005*a
      const m=medium(u,y),s=stripe(t,y),l=fine(u,y),grain=r()-.5
      const sunny=.5+.5*Math.cos(t*tau+aspect)
      let blushLevel=.28+sunny*.6+.34*a+.15*m+.085*l
      if(v.key==='gala')blushLevel=clamp(.66+(.24+sunny*.12)*Math.sin(tau*t*5+.4*y+band)+.20*sunny+.89*s+.37*a+.15*m+.14*l-bandShade)
      if(v.key==='pearl'||v.key==='rainier')blushLevel=clamp((sunny-.43)*1.4+.52*a+.2*m-.5*(y-.2))
      if(v.key==='granny')blushLevel=.55+.4*a+.2*m+.1*s
      if(v.key==='russet')blushLevel=.5+.8*a+.3*l+.6*grain+.44*m
      if(orange)blushLevel=(v.key==='moro'||v.key==='orange-tarocco'?.27:.55)+.28*a+sunny*.28+.1*m
      blushLevel+=tint*(v.key==='granny'?.55:1)
      if(redStone)blushLevel=.136+sunny*.93+.58*a+.21*m+.17*s-.19*y
      const cloud=patches(t,y)
      if(plain)blushLevel=.68-.39*sunny+.69*cloud+.47*a+.19*m+.12*l+.13*(y-.5)+tint
      if(pomegranate)blushLevel=.674+.388*sunny+.58*cloud+.49*a+.26*m+.22*l+.14*grain+.23*(y-.5)+tint
      if(apricot)blushLevel=.045+.57*sunny**2-.22*y+.17*cloud+.099*a+.09*m+tint
      if(v.kind==='eriobotryaJaponica')blushLevel=.2+.32*sunny+.43*cloud+.16*a+.22*m+.12*l
      if(persimmon)blushLevel=1.74*y-.36+.25*sunny+.33*cloud+.19*a+.12*m+tint
      const pore=(fibrous?s*37:0)+grain*(orange?24:speckled?17:7)+m*8+s*6+a*18+l*13
      const cleft=apricot?apricotSeam(tau*u,latitude,h.phase):0
      const shade=falloff*(1+.085*cloud+.048*a+.035*m)*(1-.21*cleft**3)
      const strength=clamp(blushLevel)
      for(let c=0;c<3;c++){
        const color=(mix(ground[c],blush[c],strength)+pore)*shade
        colors[k+c]=persimmon?mix(color,[54,20,11][c],clamp((y+.038*a-.86)*13)):color
      }
      depth[k]=depth[k+1]=depth[k+2]=122+grain*(orange?120:45)+m*13+l*(v.key==='russet'?88:42)
      colors[k+3]=depth[k+3]=255
    }
  }
  ripe.putImageData(pixels,0,0);height.putImageData(relief,0,0)
  green.fillStyle=orange?'#5c8332':apple?'#92b945':'#98b33e';green.fillRect(0,0,w,b)
  // Painted flecks are only used in the lightweight canopy / export map.
  // In the specimen, color, slope and roughness come from the same 3D pore.
  const flecks=canvas(w,b)
  for(let i=0;i<(orange?16700:speckled?4200:pomegranate?3700:490);i++){
    const x=r()*w,y=r()*b,size=.3+r()**3*(orange?1.3:1.1)
    for(const ctx of [height,flecks]){
      ctx.fillStyle=ctx===height?'rgba(18,18,18,.43)':orange?'rgba(255,211,89,.3)':
        pomegranate&&i%4?'rgba(83,16,13,.52)':'rgba(255,233,166,.57)'
      ctx.beginPath();ctx.ellipse(x,y,size,size*.76,0,0,tau);ctx.fill()
    }
  }
  if(persimmon){
    // Pepper-like spots cluster on the lower cheek. Bake them into the
    // pigment too so they stay fixed in a cut, at canopy scale and in GLB.
    const dots=randomSource(h.skinSeed+775)
    for(let i=0;i<490;i++){
      const x=w*dots(),y=b*(.22+.69*Math.sqrt(dots()))
      const d=.43+1.93*dots()**3
      ripe.fillStyle='rgba(72,19,12,'+(.23+.68*dots())+')'
      ripe.beginPath();ripe.ellipse(x,y,d,d*.82,dots()*tau,0,tau);ripe.fill()
    }
  }
  const marks=canvas(w,b)
  marks.lineCap='round'
  const sx=w*(.12+.28*r()),sy=b*(.26+.5*r())
  if(v.kind==='cherry'||v.kind==='prunusCerasus'){
    for(let i=0;i<2;i++){
      marks.beginPath()
      marks.strokeStyle=i?'#67271d':'#efbb8c'
      marks.lineWidth=i?1.7:3
      for(let j=0;j<24;j++)marks.lineTo(sx+3*Math.sin(.44*j)+.6*j,sy+j*2)
      marks.stroke()
    }
  }else for(let i=0;i<48;i++){
    marks.strokeStyle='rgba(96,43,19,.35)';marks.lineWidth=r()*1.3+.25
    marks.beginPath();const x=sx+r()*11,y=sy+r()*5
    marks.moveTo(x,y);marks.lineTo(x+6*r(),y+r()*4);marks.stroke()
  }
  const color=map(out),bump=map(height,false)
  let last=-1,base:CanvasRenderingContext2D|undefined,pigment:T.CanvasTexture|undefined
  return {color,bump,get pigment(){return pigment??color},
    dispose(){color.dispose();bump.dispose();pigment?.dispose()},
    update(f:Frame,detailed=false){
      const strength=Math.round(clamp((f.progress*.23+f.ripe*.84)*(v.key==='gala'||v.key==='rainier'?.45+.65*f.blush:1))*100)
      const state=strength+(f.scar?101:0)+(detailed?202:0)
      if(state===last)return
      last=state
      out.globalAlpha=1;out.drawImage(green.canvas,0,0)
      out.globalAlpha=strength/100;out.drawImage(ripe.canvas,0,0)
      if(detailed){
        // Preserve the painted texture separately so an intact GLB still
        // shows lenticels even in viewers without the specimen shaders.
        base??=canvas(w,b);pigment??=map(base)
        base.drawImage(out.canvas,0,0)
        if(f.scar)base.drawImage(marks.canvas,0,0)
        pigment.needsUpdate=true
      }
      out.globalAlpha=.5+strength*.005;out.drawImage(flecks.canvas,0,0)
      if(f.scar){out.globalAlpha=1;out.drawImage(marks.canvas,0,0)}
      color.needsUpdate=true
    }
  }
}
function stroke(ctx:CanvasRenderingContext2D,color:string,width:number,points:number[]){
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(points[0],points[1])
  ctx.quadraticCurveTo(points[2],points[3],points[4],points[5]);ctx.stroke()
}
function blade(h:History,petal:boolean){
  const ctx=canvas(512,512),r=randomSource(h.seed+1),apricot=petal&&h.v.kind==='prunusArmeniaca'
  const grad=ctx.createLinearGradient(0,512,0,0)
  grad.addColorStop(0,apricot?'#911e38':petal?'#edcd88':'#88973d')
  if(apricot)grad.addColorStop(.128,'#f6bdcc')
  grad.addColorStop(.3,apricot?'#f7f2f9':petal?'#fff4e9':'#597c2b')
  grad.addColorStop(.75,apricot?'#fffbff':petal?'#fff8f4':'#3c6628')
  grad.addColorStop(1,apricot?'#ffe8f2':petal?h.v.flower:'#748b3a')
  ctx.fillStyle=grad;ctx.fillRect(0,0,512,512)
  if(petal){
    for(let i=0;i<79;i++){
      const x=r()*550-20
      stroke(ctx,'rgba(180,57,85,.099)',r()*1.5+.5,[256+(r()-.5)*170,512,x+80*r()-40,306,x,22*r()])
    }
  }else{
    for(let side=-1;side<=1;side+=2)for(let j=0;j<12;j++){
      const y=j*47+12+r()*15
      for(let k=0;k<23;k++){
        const t=r()
        stroke(ctx,'rgba(185,207,109,.18)',.8,[256+side*t*202,y-90*t,256+side*t*203,y-118*t,256+side*(t*220+41),y-128*t-25])
      }
      stroke(ctx,'rgba(28,54,16,.32)',7,[256,y+2,440*side+256-side*335,y-24,256+side*269,y-130])
      stroke(ctx,'rgba(183,201,95,.59)',3,[256,y,256+side*105,y-28,256+side*269,y-130])
    }
    stroke(ctx,'#bac874',6,[256,512,256,286,256,0])
    stroke(ctx,'#a2b254',13,[256,512,256,468,256,347])
  }
  const tex=ctx.getImageData(0,0,512,512)
  for(let i=0;i<tex.data.length;i+=4){
    const g=(r()-.5)*(petal?10:30)
    for(let c=0;c<3;c++)tex.data[i+c]+=g
  }
  ctx.putImageData(tex,0,0)
  const t=map(ctx);t.wrapS=T.ClampToEdgeWrapping;return t
}
export function surfaces(h:History){
  const body=skin(h)
  // Treely supplies its own foliage and flower. Skip painting two unused
  // canvases for every tree and defer microscopic relief until it is visible.
  let cells:T.Data3DTexture|undefined,leaf:T.CanvasTexture|undefined,petal:T.CanvasTexture|undefined
  // A pane keeps these normalized meshes for one individual and season.
  // Growth transforms, the cut plane and per-frame materials are separate.
  const shapes=new Map<string,T.BufferGeometry>()
  function shape(name:string,build:()=>T.BufferGeometry){
    let g=shapes.get(name)
    if(!g){g=build();shapes.set(name,g)}
    return g
  }
  return {body,shape,get leaf(){return leaf??=blade(h,false)},get petal(){return petal??=blade(h,true)},
    get cells(){return cells??=microstructure()},
    dispose(){
      for(const g of shapes.values())g.dispose()
      shapes.clear()
      cells?.dispose();body.dispose();leaf?.dispose();petal?.dispose()
    }}
}
export type Surfaces=ReturnType<typeof surfaces>
