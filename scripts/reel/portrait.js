// Fifteen-second portrait cut. Compose in camera space at 9:16 from the outset.
import {Vector3} from 'three'
import {generateTree,mix,replayTiming} from '../../src/engine/index.ts'
import {floweringStage} from '../../src/lifecycle.ts'
import {createTreeRenderer} from '../../src/render/index.ts'
import {casePose} from '../../src/render/terrarium.ts'
import {ink,cream,sage,lime,fadeIn,ramp,surface,loadArt,graphics} from './design.js'
import {track} from './track.js'

const W=1080,H=1920,X=W/2,fps=30,frames=15*fps
const preview=[0,9,22,36,44,45,52,64,74,89,90,97,105,112,119,129,139,145,149,150,
  158,174,185,203,209,210,222,229,238,245,251,260,266,271,277,285,291,295,301,308,
  314,320,324,329,336,342,348,354,360,366,372,380,387,393,398,402,408,413,418,424,433,449]
const lifeIn=7,travelIn=9.55,travelOut=10.36,releaseIn=11.96,impact=13.25
const growth=[[0,0],[.21,0],[.39,.039],[.70,.088],[.92,.129],[1.16,.18],[1.42,.25],
  [1.72,.441],[1.98,.72],[2.3,.954],[2.45,1]]
const seasons=[[travelIn,.155],[10.46,.155],[10.61,.18],[10.98,.255],[11.44,.451],[11.83,.624],[releaseIn,.656]]
const center={align:'center'},green={...center,color:ink},italic={...center,ital:true}

export async function run(mode,range,save,log){
  const film=mode==='film',scale=mode==='preview'?.5:1
  const dest=surface(W*scale,H*scale),c=dest.getContext('2d',{alpha:false})
  c.scale(scale,scale)
  c.imageSmoothingQuality='high'
  const art=await loadArt()
  const {text,title,mono,symbol,line,circle,rect,layer,gradient,vignette,mark}=graphics(c,art,W,H)
  const gl=surface(scale===1?1620:720,scale===1?2880:1280)
  gl.addEventListener('webglcontextlost',()=>{throw Error('WebGL context lost')})
  const r=createTreeRenderer(gl,{interactive:true})
  await r.ready
  const {camera,orbit}=r
  const [pine,maple,apple,peach,ginkgo]=['pinus-pinea','acer-saccharum','malus-domestica','prunus-persica','ginkgo-biloba']
    .map(species=>generateTree({species,seed:42}))
  const full=pine.sample({maturity:1})
  const specimens=[full,ginkgo.sample({maturity:1,season:.70}),peach.sample({maturity:1,season:.155})]
  const survey=pine.species.survey.n.toLocaleString('en-US')
  const blossom=apple.sample({maturity:1,season:.155}),ripe=apple.sample({maturity:1,season:.656})
  const timing=replayTiming(ripe,'cinematic'),launch=impact-timing.airborneSeconds
  await log(art.plates.length+' species / '+survey+' stone pines / apple release at '+launch.toFixed(3)+'s')
  let lastTree,lastSetting
  async function warm(model,setting){
    if(lastTree===model&&lastSetting===setting)return
    const s=model.sample({maturity:1})
    r.draw(s,{setting,autoFrame:true})
    await r.whenReady()
    r.draw(s,{setting,autoFrame:true})
    lastTree=model;lastSetting=setting
  }
  function aim(target,dist,yaw,pitch){
    camera.position.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(dist).add(target)
    orbit.target.copy(target)
    camera.lookAt(target)
  }
  function render(s,options,zoom=1){
    camera.zoom=zoom
    r.draw(s,options)
    c.drawImage(gl,0,0,W,H)
  }
  // Subframe exposures give fast dolly shots motion blur, leaving the type sharp.
  function expose(t,n,shot){
    if(!film)n=1
    for(let j=0;j<n;j++)layer(1/(j+1),()=>shot(t+((j+.5)/n-.5)*.48/fps))
  }
  function paper(){
    c.save();c.translate(W,0);c.rotate(Math.PI/2)
    c.drawImage(art.paper,0,0);c.restore()
  }
  function brand(y=393){
    const size=154
    mark(X-1.92*size,y,size)
    title('A living atlas of trees',X,y+111,76,italic)
  }
  function opening(t){
    const specimen=specimens[Math.floor(2*t)]
    expose(t,3,time=>{
      const push=fadeIn(time,0,1.43)
      const yaw=-.28+.422*push+.176*time,lift=-.061
      const target=new Vector3()
      casePose(specimen.model,camera,target,yaw,0,lift)
      aim(target,camera.position.distanceTo(target),yaw,mix(.275,.193,push))
      const panelShift=-.038*Math.sin(yaw*4)
      render(specimen,{setting:'terrarium',time,wind:1,azimuth:-15,autoFrame:false,panelLift:lift,panelShift},
        1.014+.027*push+.023*ramp(time,1.25,1.55)-(specimen.model===ginkgo?.04:0))
    })
    brand()
  }
  function atlas(t){
    paper()
    const a=t-1.5
    title(art.plates.length+' tree species',X,356,138,green)
    line(94,414,W-94,414,'#53735387',2)
    const cols=5,rows=Math.ceil(art.plates.length/cols)
    const dy=1232/rows
    art.plates.forEach(({leaf,bloom},i)=>{
      const x=i%cols,y=Math.floor(i/cols)
      const on=fadeIn(a,-.17+.016*x+.026*y,.36)
      const change=bloom?ramp(a,.54+.035*y,.71+.035*y):0
      const scale=on*(1+.11*Math.sin(Math.PI*change))
      const w=dy*1.27*scale,h=w*266/300
      layer(on,()=>{
        c.translate(X+(x-2)*185,438+(y+.5)*dy+37*(1-on))
        layer(1-change,()=>c.drawImage(leaf,-w/2,-h/2,w,h))
        if(change)layer(change,()=>c.drawImage(bloom,-w/2,-h/2,w,h))
      })
    })
  }
  function science(t){
    paper()
    const a=(t-3)/2,h=full.height
    // Keep the camera inside the studio's clear-air zone for the wider lens.
    camera.zoom=.57
    aim(new Vector3(0,h*.516,0),camera.zoom*h*(6.14-.48*fadeIn(a,0,.62)-.13*a),-.23+.54*a,.042)
    const opts={lighting:'studio',wind:0,transparent:true,autoFrame:false,time:t,panelLift:-.014}
    function plate(foliage){
      r.draw(full,{...opts,foliage})
      const base=(1-new Vector3().project(camera).y)*H/2
      const shade=c.createRadialGradient(X,0,0,X,0,237)
      shade.addColorStop(0,'#242c217a');shade.addColorStop(.29,'#333e252d');shade.addColorStop(1,'#333e2500')
      c.save();c.translate(0,base);c.scale(1,.07);rect(X-240,-240,480,480,shade);c.restore()
      c.drawImage(gl,0,0,W,H)
    }
    plate(true)
    const reveal=ramp(t,3.4,3.96)-ramp(t,4.13,4.77)
    if(reveal>0){
      const x=W*(1-reveal)
      c.save();c.beginPath();c.rect(x,0,W-x,H);c.clip()
      paper();plate(false);c.restore()
      layer(Math.min(reveal,1-reveal)*6,()=>line(x,615,x,1366,sage,2))
    }
    title('Field data shapes',X,315,119,green)
    title('the model',X,449,148,{...italic,color:sage})
    // Track the projected edges as the tree turns. The measurement itself
    // is the model's mean of its two perpendicular crown diameters.
    const point=new Vector3()
    let from=X,to=X
    for(let j=0;j<full.centers.length;j+=4){
      if(full.centers[j+1]<h*.3)continue
      const x=(1+point.fromArray(full.centers,j).project(camera).x)*X
      from=Math.min(from,x);to=Math.max(to,x)
    }
    const mid=(from+to)/2
    const open=fadeIn(t,3,.41)
    const l=mix(mid,from,open),right=mix(mid,to,open)
    line(l,608,right,608,sage,2.5)
    for(const x of [l,right]){
      line(x,594,x,622,sage,2.5)
      c.setLineDash([5,9]);line(x,637,x,909,'#55765a80',2);c.setLineDash([])
    }
    mono('CROWN WIDTH   '+full.spread.toFixed(2)+' m',X,570,30,{...green,spacing:1.2})
    text(survey+' stone pines measured',X,1462,55,{...green,w:490,spacing:-1.7})
    text('Tallo  ·  Jucker et al., 2022',X,1545,36,{...center,color:sage,w:480,spacing:-.5})
  }
  function exports(t){
    expose(t,5,time=>{
      const m=track(time,[[5,.415],[5.37,.49],[5.97,.754],[6.72,.976],[7,1]])
      const season=mix(.39,.66,ramp(time,5.64,6.63))
      const s=maple.sample({maturity:m,season})
      const opts={setting:'terrarium',time,wind:.89,azimuth:44,litter:false,autoFrame:true,panelLift:.054}
      render(s,opts,.952+.28*(1-ramp(m,.415,.79)))
    })
    gradient(0,0,0,558,[[0,'#03090ad9'],[.58,'#03090acc'],[1,'#03090a00']])
    gradient(0,1210,0,H,[[0,'#03090a00'],[.42,'#03090ad9'],[1,'#03090aee']])
    title('Export at',X-23,311,119,{align:'right'})
    title('any stage',X,311,119,{ital:true,color:lime})
    const formats=[['studio','GLB'],['image','PNG'],['code','JSON'],['table','CSV']]
    formats.forEach(([icon,name],i)=>{
      const show=fadeIn(t,4.94+.053*i,.29),x=X+(i-1.5)*208
      const glow=ramp(t,6.21,6.51)
      layer(show,()=>{
        c.translate(x,1515+(1-show)*33)
        if(i===0)layer(glow,()=>rect(-91,-70,182,173,'#d9f49222',32,'#e4eeac63',2))
        symbol(icon+(i===0?'-lime':''),0,-10,70)
        text(name,0,73,49,{...center,w:530,color:i===0?lime:cream,spacing:-1.5})
      })
    })
  }
  const view={setting:'habitat',litter:false,wind:0,azimuth:-156,panelLift:0}
  const approachZoom=1.12
  function grow(time){
    const m=track(time-lifeIn,growth)
    const season=floweringStage(apple.species,Math.min(m,.78)).season
    const s=m===1?blossom:apple.sample({maturity:m,season})
    const z=track(m,[[0,1.54],[.035,1.57],[.084,1.11],[.14,1.34],[.18,.86],[.196,.86],
      [.257,1.17],[.45,1.19],[.78,1.11],[1,approachZoom]])
    const panelLift=.044*ramp(m,.011,.065)*(1-ramp(m,.61,1))
    render(s,{...view,time,panelLift,autoFrame:true,wind:.85*(1-ramp(m,.83,1))},z)
  }
  // Couple the two progress lines to the same values passed to Treely.
  function scrub(word1,word2,p,opacity){
    layer(opacity,()=>{
      gradient(0,1160,0,H,[[0,'#050e0800'],[.58,'#04150cb8'],[1,'#04120ede']])
      const x=135,w=784,y=1531,pos=x+p*w
      title(word1,x,y-65,98)
      title(word2,x+w,y-65,98,{align:'right',ital:true})
      line(x,y,x+w,y,'#fffdf273',5)
      for(let j=0;j<=40;j++){
        const at=x+j*w/40,dy=j%5===0?16:7
        line(at,y-dy,at,y+dy,'#fffdf29c',2)
      }
      line(x,y,pos,y,lime,6);circle(pos,y,16,cream)
    })
  }
  let wide
  function follow(time){
    if(!wide){
      camera.zoom=approachZoom
      r.draw(blossom,{...view,time:travelIn,autoFrame:true})
      wide={eye:camera.position.clone(),target:orbit.target.clone()}
    }
    const progress=(time-travelIn)/(travelOut-travelIn)
    const focusTravel=progress<1?{...wide,progress:Math.max(0,progress)}:undefined
    const season=track(time,seasons)
    const s=season===.155?blossom:apple.sample({maturity:1,season})
    const zoom=track(time,[[travelIn,approachZoom],[travelOut,1.61],[10.68,1.73],[11.48,1.53],[releaseIn,1.66]])
    render(s,{...view,time,reproductiveFocus:true,focusTravel},zoom)
  }
  const settle=[[0,0],[.10,.115],[.29,1.53],[.56,4.18],[.78,4.65],[1.08,timing.settleSeconds]]
  let releaseReady=false
  function release(time){
    if(!releaseReady){
      r.draw(ripe,{...view,time:releaseIn,reproductiveFocus:true})
      releaseReady=true
    }
    const elapsed=time<launch?timing.approachSeconds*ramp(time,releaseIn,launch):
      time<impact?timing.approachSeconds+time-launch:
      timing.contactSeconds+track(time-impact,settle)
    const zoom=track(time,[[releaseIn,1.66],[launch,1.24],[impact,1.15],[13.67,1.34],[14.06,1.22],[14.52,1.42],[15,1.52]])
    render(ripe,{...view,time,dispersalPacing:'cinematic',dispersal:timing.progress(elapsed)},zoom)
  }
  function cycle(t){
    if(t<travelIn)expose(t,t>7.35&&t<9.18?10:3,grow)
    else if(t<releaseIn)expose(t,t<travelOut?19:t>10.62&&t<11.34?12:4,follow)
    else expose(t,t<14.32?9:1,release)
    vignette(.26)
    if(t<travelIn+.18)scrub('Seed','Tree',track(t-lifeIn,growth),1-ramp(t,travelIn-.09,travelIn+.18))
    if(t>10.04&&t<12.25)scrub('Bloom','Fruit',(track(t,seasons)-.155)/.501,fadeIn(t,10.04,.34)*(1-ramp(t,11.94,12.25)))
    const opacity=fadeIn(t,13.84,.43)
    layer(opacity,()=>{
      gradient(0,0,0,H,[[0,'#031513e6'],[.31,'#031513bb'],[.46,'#04131116'],[.76,'#04131225'],[1,'#0413129b']])
      brand(393+24*(1-opacity))
    })
  }
  const indexes=mode==='film'?
    Array.from({length:(range[1]??frames-1)-(range[0]??0)+1},(_,i)=>(range[0]??0)+i):
    range.length?range:preview
  for(const i of indexes){
    const t=i/fps
    if(t<releaseIn)r.reset()
    camera.zoom=1
    c.save()
    rect(0,0,W,H,ink)
    if(t<1.5){
      await warm(specimens[Math.floor(2*t)].model,'terrarium')
      opening(t)
    }else if(t<3)atlas(t)
    else if(t<5){
      await warm(pine,'habitat')
      science(t)
    }else if(t<lifeIn){
      await warm(maple,'terrarium')
      exports(t)
    }else{
      await warm(apple,'habitat')
      cycle(t)
    }
    c.restore()
    await save(dest,i)
  }
  r.dispose()
}
