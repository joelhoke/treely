import {track} from './track.js'
import {shoot} from './shoot.js'
import {floweringStage} from '../../src/lifecycle.ts'
import {Vector3} from 'three'
import {createTreeRenderer} from '../../src/render/index.ts'
import {casePose} from '../../src/render/terrarium.ts'
import {generateTree,mix,fruitDevelopment,replayTiming} from '../../src/engine/index.ts'
import {W,H,ink,cream,sage,lime,fadeIn,ramp,surface,loadArt,graphics} from './design.js'

const fps=30,frames=30*fps
const moments=[0,.8,1.85,2.24,2.62,3.5,3.92,4.26,4.90,5.57,5.97,6.29,6.85,7.45,7.97,8.79,
  8.96,9.25,9.8,10.4,10.99,11.17,11.36,11.6,11.9,12.16,12.75,13.33,13.9,14.33,14.99,15.31,
  15.66,16.05,16.44,16.9,17.32,17.88,18.47,18.97,19.25,19.66,20.2,20.65,21.09,21.42,21.77,22.12,
  22.53,22.94,23.28,23.55,23.77,24,24.4,24.75,25.15,25.6,25.86,26.26,26.79,27.06,27.35,27.56,
  27.67,27.86,28.1,28.29,28.45,28.6,28.75,28.92,29.13,29.84]
export async function run(mode,range,save,log){
  const film=mode==='film',scaling=mode==='preview'?.5:1
  const art=await loadArt()
  const dest=surface(scaling*W,scaling*H)
  const c=dest.getContext('2d',{alpha:false})
  c.scale(scaling,scaling);c.imageSmoothingQuality='high'
  const {text,title,mono,symbol,rect,circle,line,layer,gradient,vignette,mark,slider}=graphics(c,art)
  const gl=surface(film||mode==='check'?2880:1280,film||mode==='check'?1620:720)
  const r=createTreeRenderer(gl,{interactive:true})
  gl.addEventListener('webglcontextlost',()=>{throw Error('WebGL context lost')})
  await r.ready
  const trees=['pinus-pinea','ginkgo-biloba','acer-saccharum','malus-domestica'].map(species=>generateTree({species,seed:42}))
  const [pine,ginkgo,maple,apple]=trees
  const full=pine.sample({maturity:1})
  const survey=pine.species.survey.n.toLocaleString('en-US')
  await log(art.plates.length+' species / '+art.plates.filter(p=>p.bloom).length+' flowers / '+survey+' pine records')
  const {orbit,camera}=r
  let lastTree,lastSetting
  function aim(target,dist,yaw,pitch){
    const center=new Vector3(...target)
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(dist).add(center)
    camera.lookAt(center)
    orbit.target.copy(center)
  }
  async function warm(model,setting='terrarium'){
    if(lastTree===model&&lastSetting===setting)return
    const s=model.sample({maturity:1})
    r.draw(s,{setting})
    await r.whenReady()
    r.draw(s,{setting})
    lastTree=model;lastSetting=setting
  }
  function render(s,opts,zoom=1){
    camera.zoom=zoom
    r.draw(s,opts)
    c.drawImage(gl,0,0,W,H)
  }
  function hero(t){
    const f=t/2.38,k=1-(1-f)**2.2
    const panelShift=-.184
    const yaw=.062+.185*k+.105*f
    casePose(pine,camera,orbit.target,yaw,panelShift,0)
    const distance=camera.position.distanceTo(orbit.target)
    aim(orbit.target.toArray(),distance,yaw,mix(.267,.205,k))
    render(full,{setting:'terrarium',time:t,wind:.85,azimuth:-15,autoFrame:false,panelShift},mix(1.015,1.055,k))
    layer(.8+.2*fadeIn(t,0),()=>mark(137,545+20*(1-fadeIn(t,0,.67)),153))
    layer(fadeIn(t,.12,.6),()=>title('A living atlas of trees',149,650+26*(1-fadeIn(t,.12,.6)),70,{ital:true}))
  }
  const flowering=art.plates.filter(p=>p.bloom)
  function collection(t){
    const focus=ramp(t,3.72,4.03)
    const exit=ramp(t,5.59,5.91)
    c.drawImage(art.paper,0,0)
    layer(1-exit,()=>{
      const filters=[['grid','All species',217],['flower','Flowers & fruit',260],['leaf','Seasonal foliage',284],
        ['evergreen','Evergreens',229],['conifer','Conifers',193]]
      const first=626
      const x=mix(first,first+filters[0][2]+5,focus)
      rect(x,73,mix(filters[0][2],filters[1][2],focus),70,lime,34,'#91a26f5a')
      let start=first
      for(const [id,label,width] of filters){
        symbol(id+'-green',start+40,107,31)
        text(label,start+68,117,27,{w:535,spacing:-.61,color:ink})
        start+=width+5
      }
      const label=focus<.5?art.plates.length+' tree species':flowering.length+' in bloom'
      layer(Math.abs(1-2*focus),()=>title(label,92,142+35*((focus<.5?0:1)-focus),103,{color:ink,spacing:-2.6}))
      line(96,176,1824,176,'#28403251')
    })
    // Apply the actual flowering filter. Swap rows in a short stagger,
    // so no tree ever slides through a different botanical illustration.
    function grid(list,flowers){
      const cols=flowers?6:8
      for(let i=list.length-1;i>=0;i--){
        const x=i%cols,y=Math.floor(i/cols)
        const plate=list[i]
        const delay=.024*x+.038*y
        const wave=.45*x/(cols-1)
        const on=fadeIn(t,flowers?3.79+wave:2.08+delay,flowers?.40:.51)
        const off=flowers?exit:ramp(t,3.49+wave,3.72+wave)
        const px=960+(x-(cols-1)*.5)*(flowers?283:217),py=flowers?298+y*269:257+y*162
        const w=(flowers?284:188)*(.80+.20*on-.10*off),h=w*266/300
        layer(on*(1-off),()=>{
          c.translate(px,py+36*(1-on)-24*off)
          c.drawImage(flowers?plate.bloom:plate.leaf,-w/2,-h/2,w,h)
          text(plate.name,0,flowers?132:82,flowers?29:22,{align:'center',color:ink,w:525,spacing:-.52})
        })
      }
    }
    if(t<4.18)grid(art.plates,false)
    if(t>=3.79)grid(flowering,true)
  }

  function science(seconds){
    const t=mix(6.24,10.6,(seconds-5.875)/(inspectIn-5.875))
    const u=(t-6.1)/4.55,appear=fadeIn(t,6.1,.68)
    const h=full.height
    const x0=1318,shift=.5-x0/W
    aim([0,h*.507,0],h*(2.75-.18*u+.24*(1-appear)),-.19+.48*u,.035)
    const options={lighting:'studio',time:t,wind:0,autoFrame:false,panelShift:shift,transparent:true}
    function plate(foliage){
      camera.zoom=1
      r.draw(full,{...options,foliage})
      const base=(1-new Vector3().project(camera).y)*H/2
      const shade=c.createRadialGradient(x0,0,0,x0,0,235)
      shade.addColorStop(0,'#242c217a');shade.addColorStop(.28,'#333e252d');shade.addColorStop(1,'#333e2500')
      c.save();c.translate(0,base);c.scale(1,.07);rect(x0-240,-240,480,480,shade);c.restore()
      c.drawImage(gl,0,0,W,H)
    }
    plate(true)
    // Reveal the same axes with foliage turned off, then return to the canopy.
    const reveal=ramp(t,7.43,8.54)-ramp(t,9,10.22)
    if(reveal>0){
      const x=W-1120*reveal
      c.save();c.beginPath();c.rect(x,0,W-x,H);c.clip()
      c.drawImage(art.paper,0,0)
      plate(false)
      c.restore()
      if(reveal<1)layer(Math.min(reveal,1-reveal)*5,()=>line(x,194,x,907,'#476044bd',2))
    }
    const project=(x,y,z)=>new Vector3(x,y,z).project(camera)
    const px=v=>(1+v.x)*W*.5,py=v=>(1-v.y)*H*.5
    const start=px(project(full.bounds[0][0],0,0)),end=px(project(full.bounds[1][0],0,0))
    const center=(start+end)/2
    const size=ramp(t,6.48,7.15)
    layer(size,()=>{
      const l=mix(center,start,size),r=mix(center,end,size)
      line(l,156,r,156,sage,1.8)
      for(const x of [l,r]){
        line(x,145,x,168,sage,2)
        c.setLineDash([4,7]);line(x,177,x,408,'#55765a91');c.setLineDash([])
      }
      mono('CROWN WIDTH   '+full.spread.toFixed(2)+' m',center,118,25,{color:ink,align:'center',spacing:1.2})
    })
    layer(fadeIn(t,7.02,.55),()=>{
      const p=project(0,1.3,0)
      const x=px(p),y=py(p)
      line(x,y,x+118,y-75,sage,2)
      line(x+118,y-75,x+460,y-75,sage,2)
      circle(x,y,9,cream);circle(x,y,5,ink)
      mono('TRUNK DIAMETER',x+142,y-99,23,{color:ink,spacing:1.1})
      title(full.dbh.toFixed(2)+' m',x+142,y-4,61,{color:ink})
    })
    layer(appear,()=>{
      c.save();c.translate(0,(1-appear)*32)
      title('Field data shapes',111,335,105,{color:ink})
      title('the model',111,454,124,{color:sage,ital:true})
      text('Based on measurements',116,583,48,{color:ink,w:435,spacing:-1.2})
      text('of '+survey+' stone pines.',116,645,48,{color:ink,w:435,spacing:-1.2})
      line(117,738,665,738,'#36563f61')
      symbol('sources-green',137,795,38)
      text('Tallo  ·  Jucker et al., 2022',174,806,33,{color:sage,w:510,spacing:-.5})
      c.restore()
    })
  }
  // Accumulate subframes only in the 3D pass. Text and controls remain crisp.
  function exposure(t,shot,count){
    const n=film?count:1
    for(let i=0;i<n;i++){
      const time=t+((i+.5)/n-.5)*.55/fps
      layer(1/(i+1),()=>shot(time))
    }
  }
  const inspectIn=8.9,turnIn=11.2,turnOut=12.03,lifeIn=15.2
  const ginkgoView=ginkgo.sample({maturity:1,season:.40})
  const mapleKeys=[[0,.421],[.86,.421],[1.61,.56],[2.26,.74],[3.15,.93]]
  const exploreOptions={setting:'terrarium',panelShift:.204,panelLift:.092,litter:false,wind:.96,autoFrame:true}
  const changeIn=16.83,changeOut=17.40
  function switcher(t){
    const blend=ramp(t,changeIn,changeOut)
    const x=727,y=49
    layer(fadeIn(t,inspectIn,.37)*(1-ramp(t,17.77,18.22)),()=>{
      rect(x,y,466,80,'#10201fd1',40,'#ffffff36')
      rect(x+8+240*blend,y+8,238-28*blend,64,'#e4eeac21',32,'#e4eeac2a')
      for(const [name,id,dx,active] of [['Terrarium','case',48,1-blend],['Habitat','habitat',289,blend]]){
        layer(.76+.24*active,()=>{
          symbol(id+(active>=.5?'-lime':''),x+dx,y+40,35)
          text(name,x+dx+30,y+51,31,{color:active>=.5?lime:cream,w:530,spacing:-.8})
        })
      }
    })
  }
  let bark
  function inspectTree(t){
    const time=Math.min(turnIn,t)
    if(!bark){
      r.draw(ginkgoView,{...exploreOptions,barkFocus:true,time:inspectIn,wind:0})
      bark={eye:camera.position.clone(),target:orbit.target.clone()}
    }
    const progress=Math.max(0,(time-9.37)/1.06)
    if(progress>=1){
      render(ginkgoView,{...exploreOptions,time})
      return
    }
    const target=new Vector3()
    casePose(ginkgo,camera,target,.315,exploreOptions.panelShift,exploreOptions.panelLift)
    const to={eye:camera.position.clone(),target}
    const focusTravel={...bark,to,progress}
    render(ginkgoView,{...exploreOptions,time,barkFocus:true,focusTravel,wind:.96*ramp(progress,.55,.96)},1+.32*(1-ramp(time,8.65,10.13)))
  }
  let study
  function panel(x,y,w,h){
    c.save()
    c.shadowColor='#07140e46';c.shadowBlur=69;c.shadowOffsetY=16
    rect(x,y,w,h,'#112321c7',48)
    c.restore()
    c.save();c.beginPath();c.roundRect(x,y,w,h,48);c.clip()
    c.filter='blur(35px)';c.drawImage(gl,0,0,W,H);c.filter='none'
    rect(x,y,w,h,'#10201fe2')
    c.restore()
    rect(x,y,w,h,null,48,'#ffffff3c',1.8)
  }
  function inspectPanel(t,x,y,w){
    symbol('inspect-lime',x+630,y+96,53)
    title('Inspect in 3D',x+53,y+123,87)
    const fy=y+171
    c.save()
    c.beginPath();c.roundRect(x+48,fy,w-96,424,24);c.clip()
    const paper=c.createRadialGradient(x+310,fy+112,40,x+310,fy+112,416)
    paper.addColorStop(0,'#f5f5e8');paper.addColorStop(1,'#c3cabb')
    rect(x+48,fy,w-96,424,paper)
    const phase=ramp(t,inspectIn-.24,turnIn+.57)
    c.drawImage(study.draw(phase),x+48,fy,620,424)
    rect(x+70,fy+21,178,46,'#fffff4d9',23)
    symbol('orbit-green',x+98,fy+44,29)
    text('3D shoot',x+123,fy+53,26,{color:ink,w:560,spacing:-.5})
    c.restore()
    text(ginkgo.species.leaf,x+52,y+660,39,{w:530,spacing:-1})
    text('5–8 cm wide',x+52,y+708,33,{color:lime,w:470,spacing:-.65})
  }
  function exportPanel(t,x,y,w){
    symbol('export-lime',x+630,y+96,53)
    title('Export at any stage',x+53,y+123,84,{spacing:-1.8})
    const rows=[
      ['studio','GLB','Static 3D model'],
      ['image','PNG','4K image'],
      ['code','JSON','Geometry and sources'],
      ['table','CSV','Branch measurements']
    ]
    rows.forEach(([id,ext,desc],i)=>{
      const row=fadeIn(t,11.65+i*.061,.40)
      layer(row,()=>{
        const cy=y+245+136*i+14*(1-row)
        line(x+55,cy-68,x+w-55,cy-68,'#fafeea42')
        const select=i===0?ramp(t,14.24,14.55):0
        layer(select,()=>rect(x+33,cy-61,w-66,122,'#d9f49222',20))
        symbol(id+(i===0?'-lime':''),x+82,cy,49)
        text(ext,x+138,cy+14,40,{w:540,spacing:-.9,color:i===0?lime:cream})
        text(desc,x+262,cy+12,35,{w:430,spacing:-.8,color:'#eff4ee'})
      })
    })
  }
  async function explore(t){
    const a=t-turnIn
    const m=track(a,mapleKeys)
    const spring=a=>mix(.39,.665,ramp(a,1.31,3.01))
    const tree=a=>maple.sample({maturity:track(a,mapleKeys),season:spring(a)})
    if(lastTree!==maple||a<0){
      await warm(ginkgo)
      exposure(t,inspectTree,t<10.44?4:1)
      if(a>=0){
        // Let Treely preserve the live ginkgo in its own outgoing scene.
        r.draw(tree(0),{...exploreOptions,time:turnIn,speciesTurn:{direction:1,progress:0}})
        await r.whenReady()
        lastTree=maple
      }
    }
    if(a>=0)exposure(a,time=>{
      const s=tree(time)
      const zoom=1+.48*(1-ramp(s.maturity,.42,.78))
      const speciesTurn=time<turnOut-turnIn?{direction:1,progress:Math.max(0,time/(turnOut-turnIn))}:undefined
      const azimuth=mix(-43,72,ramp(time,.04,.84))
      render(s,{...exploreOptions,time:time+turnIn,azimuth,speciesTurn},zoom)
    },a<3.17?3:1)
    vignette(.12)
    gradient(0,695,0,H,[[0,'#060b0e00'],[.48,'#070c107b'],[1,'#050a0ed1']])
    gradient(0,0,0,189,[[0,'#03060962'],[1,'#03060900']])
    mark(94,110,49)
    switcher(t)
    const visible=fadeIn(t,inspectIn,.37)
    const out=ramp(t,11.36,11.56),incoming=fadeIn(t,11.56,.39)
    if(!study&&out<1)study=await shoot(ginkgo.species)
    layer(visible,()=>{
      const x=1104+(1-visible)*56,y=163,w=716,h=754
      panel(x,y,w,h)
      layer(1-out,()=>{
        inspectPanel(t,x,y,w)
        title(ginkgo.species.name,96,908,98)
        title(ginkgo.species.scientific,98,968,44,{ital:true})
        for(const [id,cx] of [['left',739],['right',840]]){
          const on=id==='right'&&t>11.03
          circle(cx,926,43,on?lime:'#10201f9c')
          symbol(id+(on?'-green':''),cx,926,39)
        }
      })
      layer(incoming,()=>{
        exportPanel(t,x,y,w)
        title(maple.species.name,96,908,92)
        title(maple.species.scientific,98,965,42,{ital:true})
        slider(654,968,360,m,tree(a).seedling.stage,a>=3.15)
      })
    })
  }

  const lifeKeys=[[0,0],[.67,0],[.99,.028],[1.43,.074],[2.02,.128],[2.64,.188],[3.26,.245],
    [3.82,.378],[4.41,.611],[5.08,.856],[5.69,1]]
  const blossom=apple.sample({maturity:1,season:.155})
  const ripe=apple.sample({maturity:1,season:.656})
  const timing=replayTiming(ripe,'cinematic')
  const launch=27.67-timing.airborneSeconds
  const travelIn=21.18,travelOut=22.50,releaseIn=25.74
  const appleView={setting:'habitat',litter:false,wind:0,azimuth:-156}
  let sprout
  async function prepareSprout(){
    const canvas=surface(gl.width,gl.height)
    const studio=createTreeRenderer(canvas,{interactive:true,preloadSpecies:apple.species.id})
    const seed=apple.sample({maturity:0,season:.39})
    studio.draw(seed,{setting:'terrarium'})
    await studio.whenReady()
    const mix=surface(dest.width,dest.height).getContext('2d',{alpha:false})
    mix.imageSmoothingQuality='high'
    return {canvas,studio,mix}
  }
  function growingApple(a){
    const m=track(a,lifeKeys)
    // Hold the blossom season as the canopy reaches its final dimensions,
    // then scrub the actual flowering study on this mature specimen.
    const season=floweringStage(apple.species,Math.min(m,.78)).season
    const s=m===1?blossom:apple.sample({maturity:m,season})
    const zoom=track(m,[[0,1.33],[.038,1.25],[.08,1.05],[.148,1.52],[.182,1.29],[.25,1.38],[.45,1.19],[.85,.98],[1,1]])
    const time=a+lifeIn,wind=.85*(1-ramp(m,.83,1))
    const opts={...appleView,time,wind,autoFrame:true}
    if(time>=changeOut)render(s,opts,zoom)
    else{
      // The two environments use different home bearings. Match the camera
      // and the growth sample so only the light and ground change on the cut.
      const {studio,canvas,mix}=sprout
      camera.zoom=studio.camera.zoom=zoom
      r.draw(s,opts)
      const focusTravel={eye:camera.position,target:orbit.target,progress:0}
      studio.draw(s,{setting:'terrarium',time,wind,litter:false,focusTravel})
      mix.globalAlpha=1
      mix.drawImage(canvas,0,0,dest.width,dest.height)
      mix.globalAlpha=ramp(time,changeIn,changeOut)
      mix.drawImage(gl,0,0,dest.width,dest.height)
      c.drawImage(mix.canvas,0,0,W,H)
    }
    return s
  }
  function life(t){
    const a=t-lifeIn
    let s
    exposure(a,time=>{s=growingApple(time)},a>.2&&a<5.7?3:1)
    vignette(.28)
    lifecycleControls(t,s)
    switcher(t)
  }
  function lifecycleControls(t,s){
    const a=t-lifeIn,m=track(a,lifeKeys)
    const leave=ramp(t,travelIn-.05,travelIn+.24)
    layer(1-leave,()=>gradient(0,680,0,H,[[0,'#09170e00'],[.6,'#08160d53'],[1,'#04130ced']]))
    const show=fadeIn(a,.015,.37)*(1-leave)
    layer(show,()=>{
      const y=(1-show)*28
      title(apple.species.name,102,903+y,114)
      title(apple.species.scientific,105,967+y,45,{ital:true})
      const pressed=ramp(a,.73,.91)
      const reveal=fadeIn(a,.90,.39)
      layer(1-pressed,()=>{
        c.translate(1640,915)
        c.scale(1-.08*pressed,1-.08*pressed)
        rect(-167,-51,334,102,lime,51)
        symbol('play-green',-111,0,39)
        text('Play lifecycle',-74,13,37,{color:ink,w:565,spacing:-1.1})
      })
      layer(reveal,()=>{
        c.translate(29*(1-reveal),0)
        slider(1316,951,499,m,m===1?'Mature tree':s.seedling.stage,m===1)
      })
    })
  }
  const seasonKeys=[[travelIn,.155],[22.81,.155],[23.09,.18],[23.74,.255],[24.64,.451],[25.52,.624],[releaseIn,.656]]
  let wide
  function follow(t){
    if(!wide){
      camera.zoom=1
      r.draw(blossom,{...appleView,time:travelIn,autoFrame:true})
      wide={eye:camera.position.clone(),target:orbit.target.clone()}
    }
    const progress=(t-travelIn)/(travelOut-travelIn)
    const focusTravel=progress<1?{...wide,progress:Math.max(0,progress)}:undefined
    const season=track(t,seasonKeys)
    const s=season===.155?blossom:apple.sample({maturity:1,season})
    const zoom=track(t,[[travelIn,1],[travelOut,1.62],[23.3,1.76],[24.7,1.44],[25.68,1.49],[releaseIn,1.49]])
    render(s,{...appleView,reproductiveFocus:true,focusTravel,time:t},zoom)
  }
  function macro(t){
    exposure(t,follow,t<travelOut?5:2)
    vignette(.28)
    if(t<travelIn+.25)lifecycleControls(t,blossom)
    detailControls(t)
  }
  function detailControls(t){
    const show=fadeIn(t,22.18,.33)*(1-ramp(t,26.02,26.45))
    const season=track(t,seasonKeys)
    const phase=fruitDevelopment(apple.species,season).phase
    layer(show,()=>{
      gradient(0,696,0,H,[[0,'#09170e00'],[.65,'#08160d89'],[1,'#04130ced']])
      title(phase,102,969+(1-show)*14,106,{ital:true})
      // A constant centimetre at the focal plane. As the camera pulls
      // back, a shrinking ruler makes the change in fruit size visible.
      layer(ramp(t,22.31,22.51)*(1-ramp(t,25.43,releaseIn)),()=>{
        const distance=camera.position.distanceTo(orbit.target)
        const width=.01*H*camera.zoom/(distance*2*Math.tan(camera.fov*Math.PI/360))
        line(106,837,106+width,837,cream,2.5)
        for(const cx of [106,106+width])line(cx,824,cx,839,cream,2.5)
        mono('1 cm',126+width,839,28,{spacing:0})
      })
      const x=1304,w=496,y=936
      text('Bloom',x,y-43,34,{w:510,spacing:-.8})
      text('Fruit',x+w,y-43,34,{w:510,spacing:-.8,align:'right'})
      line(x,y,x+w,y,'#fffdec75',4)
      const px=x+w*(season-.155)/.501
      line(x,y,px,y,lime,5)
      circle(px,y,13,cream)
    })
  }
  const settleKeys=[[0,0],[.12,.13],[.34,1.53],[.75,4.18],[1.08,4.65],[1.50,timing.settleSeconds]]
  function release(t){
    // Retain the native air time and contact velocity. Compress the approach
    // and the decay interval to keep the impact on the existing audio cue.
    const elapsed=t<launch?timing.approachSeconds*ramp(t,releaseIn,launch):
      t<27.67?timing.approachSeconds+t-launch:
      timing.contactSeconds+track(t-27.67,settleKeys)
    const zoom=track(t,[[releaseIn,1.49],[launch,1.15],[27.67,1.08],[28.32,1.22],[28.72,.99],[29.23,1.12],[30,1.20]])
    render(ripe,{...appleView,time:t,dispersalPacing:'cinematic',dispersal:timing.progress(elapsed)},zoom)
  }
  let replayReady=false
  function fall(t){
    if(!replayReady){
      // A range can start directly on this frame. Enter replay from the
      // same tracked attachment as the last frame of the study.
      r.draw(ripe,{...appleView,time:releaseIn,reproductiveFocus:true})
      replayReady=true
    }
    exposure(t,release,t<29.18?5:1)
    vignette(.24)
    if(t<26.45)detailControls(t)
    const opacity=fadeIn(t,28.58,.56)
    layer(opacity,()=>{
      gradient(0,0,0,H,[[0,'#081d1ccd'],[.27,'#061715b9'],[.49,'#0617150d'],[.73,'#04141109'],[1,'#0414118e']])
      const y=21*(1-opacity)
      mark(655,294+y,156)
      title('A living atlas of trees',960,405+y,70,{ital:true,align:'center'})
    })
  }

  const indexes=range.length&&mode!=='film'?range:film?
    Array.from({length:(range[1]??frames-1)-(range[0]??0)+1},(_,i)=>(range[0]??0)+i):
    moments.map(t=>Math.round(t*fps))
  for(const i of indexes){
    const t=i/fps
    if(t<turnIn||t>=lifeIn&&t<releaseIn)r.reset()
    camera.zoom=1
    c.save();c.fillStyle=ink;c.fillRect(0,0,W,H)
    if(t<2.38){
      await warm(pine,'terrarium')
      hero(t)
      layer(ramp(t,2.02,2.38),()=>collection(t))
    }else if(t<5.875)collection(t)
    else if(t<inspectIn){
      await warm(pine,'habitat')
      c.drawImage(art.paper,0,0)
      science(t)
      layer(1-fadeIn(t,5.86,.32),()=>c.drawImage(art.paper,0,0))
    }else if(t<lifeIn)await explore(t)
    else{
      await warm(apple,appleView.setting)
      if(!sprout&&t<changeOut+.03)sprout=await prepareSprout()
      if(sprout&&t>=changeOut+.03){sprout.studio.dispose();sprout=undefined}
      if(t<travelIn)life(t)
      else if(t<releaseIn)macro(t)
      else fall(t)
    }
    c.restore()
    await save(dest,i)
  }
  study?.close()
  sprout?.studio.dispose()
  r.dispose()
}
