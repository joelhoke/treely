// Artwork and controls at 1920 x 1080. Reuse Treely's type, symbols and catalog plates.
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import {icon} from '../../src/icons.ts'
import {catalog,clamp,smooth,randomSource} from '../../src/engine/index.ts'

export const W=1920,H=1080
export const cream='#fffdf2',lime='#e5efae',ink='#17342b',sage='#446853'
export const ramp=(t,a,b)=>smooth((t-a)/(b-a))
export const out=t=>1-(1-clamp(t))**3
export const fadeIn=(t,a,d=.38)=>out((t-a)/d)
export function surface(w=W,h=H){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c
}
async function image(src){
  const im=new Image()
  im.src=src
  try { await im.decode() } catch { throw Error('Unreadable image '+src.slice(0,180)) }
  return im
}
const family={display:'"Instrument Serif"',body:'"DM Sans Variable"',mono:'"IBM Plex Mono"'}
export function typography(c){
  function text(s,x,y,px,{font='body',w=400,ital=false,align='left',color=cream,spacing=0}={}){
    c.font=(ital?'italic ':'')+w+' '+px+'px '+family[font]
    c.fillStyle=color
    c.textAlign=align
    c.letterSpacing=spacing+'px'
    c.textBaseline='alphabetic'
    c.fillText(s,x,y)
    return c.measureText(s).width
  }
  const title=(s,x,y,px,opts={})=>text(s,x,y,px,{font:'display',spacing:-px*.018,...opts})
  const mono=(s,x,y,px,opts={})=>text(s,x,y,px,{font:'mono',spacing:px*.079,...opts})
  return {text,title,mono}
}
export async function loadArt(){
  const icons={}
  await Promise.all(['530 88px '+family.body,'400 24px '+family.mono,'400 110px '+family.display,'italic 400 110px '+family.display].map(async font=>{
    const faces=await document.fonts.load(font,'Treely')
    if(!faces.length)throw Error('Missing font '+font)
  }))
  const names=['sources','image','studio','code','table','export','pause','play','grid','orbit','replay','check',
    'inspect','leaf','flower','evergreen','conifer','left','right','case','habitat']
  for(const name of names){
    for(const [id,color] of [['',cream],['-green',ink],['-lime',lime]]){
      const svg=icon(name,160).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replaceAll('currentColor',color)
      icons[name+id]=await image('data:image/svg+xml,'+encodeURIComponent(svg))
    }
  }
  const logo=await image('/tree.svg')
  const plates=await Promise.all(catalog.map(async p=>{
    const leaf=await image('/atlas/'+p.id+'.webp')
    const bloom=p.display&&p.display.bloom!=='cone'?await image('/atlas/'+p.id+'-bloom.webp'):null
    return {leaf,bloom,name:p.name}
  }))
  const paper=surface(),ctx=paper.getContext('2d')
  const bg=ctx.createRadialGradient(1210,440,150,1210,440,1470)
  bg.addColorStop(0,'#faf9ef')
  bg.addColorStop(.57,'#f1f1e6')
  bg.addColorStop(1,'#e3e7d7')
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)
  const noise=ctx.getImageData(0,0,W,H),rnd=randomSource(110)
  for(let i=0;i<noise.data.length;i+=4){
    const g=6*(rnd()-.5)
    for(let j=0;j<3;j++)noise.data[i+j]+=g
  }
  ctx.putImageData(noise,0,0)
  return {icons,plates,logo,paper}
}
export function graphics(c,art,width=W,height=H){
  const {text,title,mono}=typography(c)
  function layer(a,fn){
    if(a<=0)return
    c.save();c.globalAlpha*=clamp(a);fn();c.restore()
  }
  function symbol(id,x,y,d){
    c.drawImage(art.icons[id],x-d/2,y-d/2,d,d)
  }
  function line(x,y,x2,y2,color,width=1.5){
    c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2)
    c.lineWidth=width;c.strokeStyle=color;c.stroke()
  }
  function circle(x,y,r,color){
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()
  }
  function rect(x,y,w,h,color,r=0,stroke=null,lw=1.5){
    c.beginPath();c.roundRect(x,y,w,h,r)
    if(color){c.fillStyle=color;c.fill()}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke()}
  }
  function gradient(x,y,x2,y2,stops){
    const g=c.createLinearGradient(x,y,x2,y2)
    for(const [offset,color] of stops)g.addColorStop(offset,color)
    c.fillStyle=g;c.fillRect(0,0,width,height)
  }
  function vignette(strength=.21){
    const x=width/2,y=height/2-50
    const g=c.createRadialGradient(x,y,300,x,y,1190)
    g.addColorStop(0,'rgba(7,20,12,0)');g.addColorStop(1,'rgba(7,20,12,'+strength+')')
    c.fillStyle=g;c.fillRect(0,0,width,height)
  }
  function mark(x,y,size){
    c.drawImage(art.logo,x-size*.095,y-size*.96,size*1.14,size*1.2)
    text('Treely',x+size*1.21,y,size,{w:575,spacing:-.057*size})
  }
  function slider(x,y,len,m,word,paused=false){
    const end=x+len,start=x+82
    circle(x+26,y,26,cream)
    symbol((paused?'play':'pause')+'-green',x+26,y,25)
    const p=start+m*(end-start)
    line(start,y,end,y,'#fffdec68',3.5)
    for(let k=0;k<=40;k++){
      const i=start+(end-start)*k/40,r=k%5===0?13:6
      line(i,y-r,i,y+r,'#fffdec69',1.5)
    }
    line(start,y,p,y,cream,4)
    circle(p,y,10,cream)
    text(word,x,y-62,36,{w:510,spacing:-1})
    mono(Math.round(m*100)+'%',end,y-62,29,{align:'right',spacing:0})
  }
  return {text,title,mono,symbol,line,circle,rect,gradient,vignette,mark,layer,slider}
}
