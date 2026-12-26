// A 15 second trip from the globe to a single moving leaf, in two camera formats.
import {Vector3} from 'three'
import {catalog,generateTree,mix} from '../../src/engine/index.ts'
import {createTreeRenderer} from '../../src/render/index.ts'
import {woodPoint} from '../../src/render/attachment.ts'
import {cream,lime,ramp,fadeIn,graphics,surface,loadArt} from './design.js'
import {atlasPass} from './updates-globe.js'
import {track} from './track.js'

const fps=30,frames=450
const gallery=[
  ['averrhoa-carambola',.656],
  ['durio-zibethinus',.656],
  ['adansonia-grandidieri',.39]
]
const growth=[[5.5,0],[5.93,.014],[6.45,.034],[6.97,.053],[7.50,.074],[8,.098],
  [8.30,.137],[8.50,.193],[8.75,.295],[9.13,.567],[9.66,.922],[10,1]]
const samples=[0,10,23,37,48,56,63,70,74,75,89,104,105,119,134,135,150,164,
  165,177,190,199,209,217,225,233,239,246,250,255,259,265,272,280,290,300,
  305,310,315,320,325,332,340,350,366,378,388,399,404,405,414,431,449]

export async function run(mode,range,save,log,vertical){
  const w=vertical?1080:1920,h=vertical?1920:1080
  const film=mode==='film',scale=mode==='preview'?.5:1
  const dest=surface(w*scale,h*scale),c=dest.getContext('2d',{alpha:false})
  c.scale(scale,scale);c.imageSmoothingQuality='high'
  const art=await loadArt(),g=graphics(c,art,w,h)
  const {mark,title,mono,text,line,layer,gradient,vignette}=g
  const indices=film?
    Array.from({length:(range[1]??frames-1)-(range[0]??0)+1},(_,i)=>(range[0]??0)+i):
    range.length?range:samples
  const globe=indices.some(i=>i<75||i>=405)?
    await atlasPass(c,art,g,w,h,scale*1.5,gallery[0][0]):null
  const resolution=scale*1.5
  const gl=surface(w*resolution,h*resolution)
  gl.addEventListener('webglcontextlost',()=>{throw Error('WebGL context lost')})
  const r=createTreeRenderer(gl,{interactive:true})
  await r.ready
  const {orbit,camera}=r
  const specimens=gallery.map(([species,season])=>generateTree({species,seed:42}).sample({maturity:1,season}))
  const aspen=generateTree({species:'populus-tremuloides',seed:42})
  const rootCount=catalog.filter(p=>p.rootOrigin||p.origin.route==='sucker').length
  const summer=aspen.sample({maturity:1,season:.49,lifecycle:'root'})
  const habitat={setting:'habitat',lighting:'golden-hour',azimuth:-155,litter:false,autoFrame:true}
  await log((vertical?'Portrait':'Landscape')+' / '+catalog.length+' species / '+rootCount+' root lifecycles')
  let current
  async function warm(s){
    if(current===s.model)return
    current=s.model
    camera.zoom=1
    r.draw(s,habitat)
    await r.whenReady()
    r.draw(s,habitat)
    r.reset()
  }
  function render(s,opts,zoom){
    camera.zoom=zoom
    r.draw(s,{...habitat,...opts})
    c.drawImage(gl,0,0,w,h)
  }
  // Sample the shutter only in 3D. Draw type once at the frame's centre.
  function expose(time,n,draw){
    if(!film)n=1
    for(let i=0;i<n;i++)layer(1/(i+1),()=>draw(time+((i+.5)/n-.5)*.49/fps))
  }
  const align=vertical?'center':'left',left=vertical?w/2:127
  function eyebrow(label,y,px=vertical?38:34){
    const x=vertical?left:left+86
    mono(label,x,y,px,{color:lime,align,spacing:px*.108})
    if(!vertical)line(left,y-px*.36,left+60,y-px*.36,lime,2)
  }
  function wash(){
    vignette(.23)
    if(vertical)gradient(0,0,0,710,[[0,'#061714ed'],[.49,'#081813c9'],[.75,'#071e1780'],[1,'#061c1500']])
    else gradient(0,0,1130,0,[[0,'#061715e2'],[.43,'#061715b9'],[.65,'#0a1f197e'],[1,'#0b1c1600']])
    c.shadowColor='#071b1670';c.shadowBlur=9*scale;c.shadowOffsetY=2*scale
  }
  function atlas(frame){
    const opening=frame<75,time=frame/fps
    globe.draw(opening?frame:frame-frames)
    const a=opening?1-ramp(time,1.62,1.89):1
    layer(a,()=>{
      const size=vertical?113:105
      const x=vertical?w/2-size*1.92:left-9
      const big=opening?0:1-ramp(time,14.05,14.68)
      const y=vertical?315:390
      const zoom=1+big*.50
      const anchor=vertical?w/2:left
      c.translate(anchor,y+big*(vertical?175:211))
      c.scale(zoom,zoom)
      mark(x-anchor,0,size)
    })
    const copy=opening?a:ramp(time,14.23,14.68)
    layer(copy,()=>{
      const y=(1-copy)*18
      title(catalog.length+' tree species',left,(vertical?482:577)+y,vertical?140:137,{align})
      eyebrow((catalog.length-80)+' JUST ADDED',(vertical?574:673)+y)
    })
  }
  function exotic(t,j){
    const s=specimens[j],p=s.model.species
    const close=j<2,shift=vertical?0:-.167
    expose(t,3,time=>{
      const u=time-2.5-j
      const lift=vertical?-.036:0
      const opts={time:time+1.2,wind:1.14,panelLift:lift,panelShift:shift}
      if(close){
        const zoom=(j===0?1.47:1.61)+(j===0?.26:-.26)*u
        render(s,{...opts,reproductiveFocus:true,azimuth:-150},zoom)
      }else{
        // Orbit the baobab in its native setting, keeping the trunk on the
        // same side as the two preceding fruit studies.
        const target=new Vector3(0,s.height*.508,0),yaw=-.14+.27*u
        const eye=new Vector3(Math.sin(yaw),-.11,Math.cos(yaw)).multiplyScalar(s.height*(vertical?3.44:2.43)).add(target)
        render(s,{...opts,focusTravel:{eye,target,progress:0}},1+.09*u)
      }
    })
    wash()
    const y=vertical?291:427
    eyebrow('EXOTIC PLANTS',y)
    const long=j===2
    title(p.name,left,y+(vertical?146:145),long?(vertical?102:94):139,{align})
    text(p.location.label,left,y+222,vertical?43:39,
      {align,color:cream,w:470,spacing:-.7})
  }
  const shift=vertical?0:-.155
  const lift=vertical?-.029:0
  const matureZoom=vertical?1.01:1.14
  function grow(time){
    const maturity=track(time,growth)
    const season=mix(.39,.49,ramp(time,9.3,10))
    const s=maturity===1?summer:aspen.sample({maturity,season,lifecycle:'root'})
    const zoom=track(maturity,[[0,vertical?1.21:1.18],[.02,vertical?1.27:1.26],[.047,1.12],
      [.076,vertical?.915:1],[.092,vertical?.96:1.02],[.126,vertical?1.24:1.46],
      [.17,vertical?1.18:1.43],[.237,1.45],[.303,1.55],[.43,1.43],[.68,1.21],[1,matureZoom]])
    render(s,{time,wind:1.15,panelLift:lift,panelShift:shift},zoom)
  }
  function roots(t){
    expose(t,t<6?2:t<7.7?5:t<9.65?7:3,grow)
    wash()
    const y=vertical?290:461
    const root=1-ramp(t,7.95,8.18),tree=fadeIn(t,8.18,.32)*(1-ramp(t,9.72,10))
    layer(root,()=>{
      eyebrow('NOW IN '+rootCount+' SPECIES',y)
      title('Root lifecycle',left,y+148,vertical?148:136,{align})
    })
    layer(tree,()=>{
      eyebrow('ROOT LIFECYCLE',y)
      title(aspen.species.name,left,y+145,vertical?140:120,{align})
    })
  }
  let wide
  function canopy(time){
    if(!wide){
      camera.zoom=matureZoom
      r.draw(summer,{...habitat,time:10,wind:1.15,panelShift:shift,panelLift:lift})
      wide={eye:camera.position.clone(),target:orbit.target.clone()}
    }
    const progress=Math.max(0,Math.min(1,(time-10)/.92))
    const u=ramp(time,10.54,13.98),wind=mix(1.15,1.6,ramp(time,10,11))
    const season=mix(.49,.655,ramp(time,10.78,13.25))
    const s=season===.49?summer:aspen.sample({maturity:1,season,lifecycle:'root'})
    // A downward twig on the front of this seed-42 crown. Follow its
    // moving attachment, leaving the blades free to turn in the wind.
    const axis=aspen.axes[1475],tip=4*(axis.offset+axis.path.length-1)
    const target=woodPoint(new Vector3(),s,tip,time,wind)
    target.y+=.047
    const yaw=.3-.53*u,dist=(vertical?.64:.334)*(1-.11*u)
    const eye=new Vector3(Math.sin(yaw),-.1+.21*u,Math.cos(yaw)).multiplyScalar(dist).add(target)
    const travel={...wide,progress,to:{eye,target}}
    render(s,{time,wind,autoFrame:false,focusTravel:travel,panelShift:shift,panelLift:lift},mix(matureZoom,1,ramp(progress,0,1)))
  }
  function leaves(t){
    expose(t,t<10.92?10:3,canopy)
    wash()
    const show=fadeIn(t,10.67,.41)
    layer(show,()=>{
      const y=(vertical?316:453)+(1-show)*21
      eyebrow('SMOOTHER MOTION',y)
      title('Wind & shadows',left,y+141,vertical?128:111,{align})
    })
  }
  for(const i of indices){
    const t=i/fps
    c.save()
    if(i<75||i>=405)atlas(i)
    else if(i<165){
      const j=Math.floor((i-75)/30)
      await warm(specimens[j]);exotic(t,j)
    }else{
      await warm(summer)
      if(i<300)roots(t)
      else leaves(t)
    }
    c.restore()
    await save(dest,i)
  }
  r.dispose()
  globe?.dispose()
}
