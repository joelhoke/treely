import {graphics,surface,ramp} from '../../../scripts/reel/design.js'
import {apple,orchard,plane} from './orchard.js'
import {mount} from '../../studio.ts'
import {View} from '../../view.ts'
import {treeStudy} from '../../attachment.ts'
import {LeafSway} from '../../sway.ts'
import {dayForStage,sample} from '../../../src/engine/fruitly/index.ts'
import {Vector3} from 'three'
import {titles} from './titles.js'
import {library} from './library.js'
import {specimens} from './specimens.js'
import {fps,duration,bloomStart,details,detailStart} from './timing.mjs'

let config,tree,ui,body,view,close,btn
async function image(src){
  const im=new Image();im.src=src;await im.decode();return im
}
export async function init(opts){
  config=opts
  tree=apple()
  await Promise.all(['530 88px "DM Sans Variable"','400 24px "IBM Plex Mono"','400 110px "Instrument Serif"','italic 400 110px "Instrument Serif"'].map(async font=>{
    if(!(await document.fonts.load(font,'Treely')).length)throw Error('Missing font '+font)
  }))
  if(!opts.studio)return
  // Keep the real responsive Studio controls at delivery resolution. Capture
  // the chrome once, then sample a continuous orbit at the film's own clock.
  const host=document.querySelector('main')
  close=await mount(host,tree,()=>{},undefined,false,plane)
  const root=host.shadowRoot,pane=root.querySelector('#pane0')
  const style=document.createElement('style')
  style.textContent='.pane canvas{visibility:hidden}*{transition:none!important;animation:none!important}'
  root.appendChild(style)
  await document.fonts.ready
  await Promise.all(Array.from(root.querySelectorAll('.brand img'),im=>im.decode()))
  btn=root.getElementById('atlas').getBoundingClientRect()
  const {h}=await treeStudy(tree)
  const frame=sample(h,dayForStage(h,6))
  view=new View(pane,new LeafSway(),()=>{},()=>{})
  view.display({frame,cuts:[]})
  const cut={...plane,tilt:view.stemTilt(0)}
  view.display({frame,cuts:[cut]})
  body=view.cutDirection(cut)
}
export async function run(png){
  const {portrait:v,scale,indices}=config
  if(png)ui=await image('data:image/png;base64,'+png)
  const w=v?1080:1920,h=v?1920:1080
  const out=surface(w*scale,h*scale),c=out.getContext('2d',{alpha:false})
  c.scale(scale,scale);c.imageSmoothingQuality='high'
  const art={logo:await image('/tree.svg')}
  const g=graphics(c,art,w,h),{layer}=g
  const type=await titles(w,h,c,g,image)
  const gallery=indices.some(i=>i>=174&&i<detailStart)?await library(c,w,h,g,image):null
  const resolution=scale===1?1.5:scale
  const branch=indices.some(i=>i<129||i>=bloomStart*fps)?await orchard(w,h,resolution,tree):null
  const subjects=indices.some(i=>i>=detailStart&&i<bloomStart*fps)?await specimens(w,h,resolution,indices):null
  // Integrate a short shutter in 3D, then composite the controls once.
  // At edit points hold the incoming frame inside its own shot.
  function expose(t,n,start,draw){
    if(scale<1)n=1
    for(let i=0;i<n;i++){
      const dt=((i+.5)/n-.5)*.43/fps
      layer(1/(i+1),()=>draw(Math.max(start,t+dt)))
    }
  }
  function treely(t){
    // Growth, camera and type share a clock that reaches zero on the loop.
    const ending=t>=bloomStart,k=ending?t-duration:t
    const n=k>-3.1&&k<-1.22?4:k>3.76&&k<4.12?5:k>=2.5&&k<3.35?3:1
    expose(k,n,ending?bloomStart-duration:0,time=>c.drawImage(branch.draw(time),0,0,w,h))
    type.hero(k)
  }
  const overlay=surface(w*scale,h*scale),app=overlay.getContext('2d',{alpha:false})
  function studio(t){
    const p=ramp(t,4.13,5.84)
    const direction=body.clone().applyAxisAngle(new Vector3(0,1,0),.053+p*.86)
    view.setPose({direction,zoom:1})
    app.drawImage(ui,0,0,overlay.width,overlay.height)
    app.drawImage(view.canvas,0,0,overlay.width,overlay.height)
    c.drawImage(overlay,0,0,w,h)
    type.varieties(t,btn)
  }
  const background=surface(w*scale,h*scale),b=background.getContext('2d')
  b.scale(scale,scale)
  const light=b.createRadialGradient(v?607:1270,v?940:464,6,v?607:1270,v?940:464,1140)
  light.addColorStop(0,'#293937');light.addColorStop(.51,'#161f20');light.addColorStop(1,'#080d10')
  b.fillStyle=light;b.fillRect(0,0,w,h)
  function fruit(t,i){
    const detail=details.find(shot=>i>=shot.start&&i<shot.end)
    const n=t<12.18?3:t<13?1:t<13.74?6:t>17.08?5:3
    const start=detail?detail.start/fps:t<13?11:t<14.5?13:14.5
    expose(t,n,start,time=>{
      app.drawImage(background,0,0)
      const paint=(gl,alpha=1)=>{
        app.globalAlpha=alpha
        app.drawImage(gl,0,0,overlay.width,overlay.height)
        app.globalAlpha=1
      }
      if(detail)paint(subjects.macro(detail.key,(time-start)*fps/(detail.end-detail.start)))
      else if(t<13)subjects.turn(time,paint)
      else if(t<14.5)paint(subjects.free(time))
      else paint(subjects.across(time))
      c.drawImage(overlay,0,0,w,h)
    })
    if(detail)type.macro(detail,t-start)
    else if(t<14.5)type.swipe(t,subjects.swipe)
    else type.preset(t)
  }
  for(const i of indices){
    const t=i/fps
    c.save()
    if(i<129||t>=bloomStart)treely(t)
    if(i>=117&&i<185)layer(ramp(t,4.06,4.28),()=>studio(t))
    if(i>=174&&i<detailStart){
      // Open the collection from the actual Varieties button. An opaque
      // iris keeps the figures clear of the controls beneath them.
      if(i<185){
        const ratio=w/innerWidth,x=ratio*(btn.x+.5*btn.width),y=ratio*(btn.y+.5*btn.height)
        c.beginPath()
        c.arc(x,y,ramp(t,5.77,6.13)*Math.hypot(w-x,h-y),0,2*Math.PI)
        c.clip()
      }
      gallery(t)
    }
    if(i>=detailStart&&t<bloomStart)fruit(t,i)
    c.restore()
    await window.saveFrame(i,out.toDataURL('image/jpeg',.987).split(',')[1])
  }
  subjects?.dispose();branch?.dispose();view?.dispose();close?.()
}
