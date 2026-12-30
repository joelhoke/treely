import * as T from 'three'
import {catalog,cultivarsFor,smooth} from './engine/index.js'
import {clusters,coordinates,statusLabel,type Pin,type Cluster} from './geography.js'
import {icon} from './icons.js'

const rad=Math.PI/180
const coastMs=270,holdMs=100
// Three's SphereGeometry puts the middle of an equirectangular
// image at +X and increases longitude towards -Z.
function point(lat:number,lon:number){
  const ring=Math.cos(lat*rad)
  return new T.Vector3(ring*Math.cos(lon*rad),Math.sin(lat*rad),-ring*Math.sin(lon*rad))
}
const places=catalog.map(p=>point(p.location.latitude,p.location.longitude))
const labels:[string,number,number][]=[
  ['Africa',9,19],['Asia',47,89],['Europe',55,21],['Australia',-25,134],
  ['North America',48,-107],['South America',-12,-58],['Atlantic Ocean',16,-39],
  ['Indian Ocean',-18,78],['Pacific Ocean',4,-149],['Pacific Ocean',4,161],
  ['Seychelles',-4.5,55.6],['Rapa Nui',-27.16,-109.43],['St Helena',-15.96,-5.69],
  ['Madagascar',-19,47],['Japan',36,139],['Socotra',12.5,54],['Galápagos',-.6,-90.3],
  ['New Zealand',-42,173],['Hawaiʻi',20,-155],['Azores',38,-28]
]

export function botanicalGlobe(host:HTMLElement,selected:number,choose:(index:number)=>void,variety:(i:number)=>string|undefined){
  host.innerHTML=`
    <div class="earth">
      <canvas tabindex="0" aria-label="Botanical globe. Drag or use arrow keys to rotate. Use plus and minus to zoom, Home to reset."></canvas>
      <div class="map-labels" aria-hidden="true"></div><div class="markers"></div>
      <div class="map-tools">
        <button data-action="spin"></button>
        <button data-action="out" aria-label="Zoom out on globe">${icon('minus')}</button>
        <button data-action="in" aria-label="Zoom in on globe">${icon('plus')}</button>
        <button data-action="reset" aria-label="Reset globe">${icon('reset')}</button>
      </div>
      <span class="map-key mono">DRAG TO ROTATE</span>
    </div>
    <aside class="locations">
      <div class="place-title"></div>
      <div class="place-list" role="region" aria-label="Geographic results"></div>
      <p class="map-credit">Approximate locations · <a target="_blank" rel="noopener noreferrer" href="https://www.naturalearthdata.com/">Natural Earth</a></p>
    </aside>`
  const get=<E extends HTMLElement=HTMLElement>(q:string)=>host.querySelector<E>(q)!
  const canvas=get<HTMLCanvasElement>('canvas'),earth=get('.earth'),markers=get('.markers')
  const list=get('.place-list'),heading=get('.place-title'),spin=get<HTMLButtonElement>('[data-action=spin]')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const gpu=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,10)
  camera.position.z=3
  let disposed=false,dirty=true
  const map=new T.TextureLoader().load('./globe/earth.webp',t=>{
    if(disposed)t.dispose()
    else {canvas.dataset.relief='ready';dirty=true}
  },undefined,()=>{if(!disposed)get('.map-key').textContent='Relief unavailable'})
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=Math.min(gpu.capabilities.getMaxAnisotropy(),4)
  const globe=new T.Mesh(new T.SphereGeometry(1,160,100),new T.MeshPhongMaterial({
    map,shininess:8,specular:0x112528
  }))
  const light=new T.DirectionalLight(0xfff5d4,1.84)
  light.position.set(-2.7,4.1,5.4)
  scene.add(globe,new T.AmbientLight(0xe3f2ff,1.64),light)
  const tags=labels.map(([text,lat,lon])=>{
    const el=document.createElement('span')
    el.textContent=text
    get('.map-labels').append(el)
    return {el,position:point(lat,lon)}
  })
  let width=0,height=0,radius=0,zoom=1,lon=0,lat=0,active=selected,ids:number[]=[]
  let rotating:boolean,last=0,raf=0,subset:number[]|undefined
  const velocity=new T.Vector2() // drag pixels per millisecond
  const degreesPerPixel=()=>65/radius
  let movedAt=0
  function rotation(value:boolean){
    velocity.set(0,0)
    if(rotating===value)return
    rotating=value
    spin.innerHTML=icon(rotating?'pause':'play',16)
    spin.title=rotating?'Pause rotation':'Rotate globe'
    spin.setAttribute('aria-label',spin.title)
    spin.setAttribute('aria-pressed',String(rotating))
  }
  function resize(){
    width=earth.clientWidth;height=earth.clientHeight
    if(!width||!height)return
    radius=Math.min(width,height)*.45*zoom
    const x=.5*width/radius,y=.5*height/radius
    camera.left=-x;camera.right=x;camera.top=y;camera.bottom=-y
    camera.updateProjectionMatrix()
    gpu.setPixelRatio(Math.min(2,devicePixelRatio));gpu.setSize(width,height,false)
    dirty=true
  }
  const observer=new ResizeObserver(resize)
  observer.observe(earth)
  function magnify(next:number){
    rotation(false)
    zoom=T.MathUtils.clamp(next,.8,16)
    resize()
  }
  function center(i:number,z=zoom){
    const {latitude,longitude}=catalog[i].location
    active=i;lat=latitude;lon=longitude;zoom=z
    recentered=true
    resize()
  }
  function results(){
    const group=subset??ids
    heading.innerHTML=subset?`<button>${icon('left',16)}All results</button><small>${group.length} nearby</small>`:
      '<h3>Native regions</h3><small>Find on globe</small>'
    if(subset)heading.querySelector('button')!.onclick=()=>{subset=undefined;results()}
    list.innerHTML=group.length?group.map(i=>{
      const p=catalog[i],{location:l}=p
      const cultivar=cultivarsFor(p.form).find(v=>v.key===variety(i))
      const label=p.name+(cultivar?' ‘'+cultivar.name+'’':'')
      return `<div class="location" data-index="${i}">
        <button class="open-tree" aria-label="View ${label}"><img loading="lazy" decoding="async" alt="" src="./atlas/${p.id}.webp"><span>
          <strong>${label}</strong><small>${l.label}</small>
          ${l.status==='native'?'':'<em>'+statusLabel[l.status]+'</em>'}
        </span></button>
        <button class="locate" aria-label="Locate ${p.name}" title="Find on globe">${icon('pin')}</button>
        <div class="place-info">
          <span>${p.region}</span>
          ${p.form==='toromiro'?'<span>Reconstruction from cultivated descendants.</span>':''}
          <a href="${l.source}" target="_blank" rel="noopener noreferrer">${coordinates(p)} ${icon('external',12)}</a>
        </div>
      </div>`
    }).join(''):'<p>No trees match this search.</p>'
    list.scrollTop=0
    for(const el of list.querySelectorAll<HTMLElement>('.location')){
      const i=Number(el.dataset.index)
      el.querySelector<HTMLButtonElement>('.open-tree')!.onclick=()=>choose(i)
      el.querySelector<HTMLButtonElement>('.locate')!.onclick=()=>{
        rotation(false);center(i,Math.max(zoom,2));highlight()
        el.scrollIntoView({block:'nearest'})
      }
    }
    highlight()
  }
  function highlight(){
    for(const row of list.querySelectorAll<HTMLElement>('.location')){
      const current=Number(row.dataset.index)===active
      row.classList.toggle('current',current)
      row.querySelector('.locate')!.setAttribute('aria-pressed',String(current))
    }
  }
  const projected=new T.Vector3()
  function project(pos:T.Vector3){
    projected.copy(pos).applyQuaternion(globe.quaternion)
    const x=width/2+projected.x*radius,y=height/2-projected.y*radius
    const alpha=smooth((projected.z-.025)/.17)*smooth((Math.min(x,width-x,y,height-y)-5)/27)
    return {x,y,alpha}
  }
  type Marker={el:HTMLButtonElement,peer:number,phase:number,leaving:boolean}
  const buttons=new Map<number,Marker>()
  const place=(el:HTMLElement,p:{x:number,y:number})=>el.style.transform=
    'translate3d('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+'px,0) translate(-50%,-50%)'
  let previous:Cluster[]=[],owners=new Map<number,number>(),recentered=true,animating=false
  const transitionMs=160
  function badge(face:Element,count:number){
    const old=face.querySelector('b'),text=count>1?String(count):''
    if((old?.textContent??'')===text)return
    if(old){
      old.remove()
      if(!reduce.matches){
        face.querySelector('.old-count')?.remove()
        const out=document.createElement('span')
        out.className='old-count';out.textContent=old.textContent;face.append(out)
        out.animate({opacity:[1,0]},{duration:120}).onfinish=()=>out.remove()
      }
    }
    if(text){
      const current=document.createElement('b')
      current.textContent=text;face.append(current)
      if(!reduce.matches)current.animate({opacity:[0,1]},{duration:140})
    }
  }
  function draw(){
    globe.rotation.set(lat*rad,-Math.PI/2-lon*rad,0)
    gpu.render(scene,camera)
    const pins:Pin[]=[]
    for(const index of ids){
      const {x,y,alpha}=project(places[index])
      if(alpha>0)pins.push({x,y,index})
    }
    const groups=clusters(pins,width<520?40:49,recentered?[]:previous,active)
    const next=new Map<number,number>()
    for(const g of groups){
      for(const id of g.members)next.set(id,g.index)
      const p=catalog[g.index]
      let marker=buttons.get(g.index)
      if(!marker){
        const el=document.createElement('button')
        el.className='pin'
        el.innerHTML=`<span class="pin-icon"><img decoding="async" alt="" src="./atlas/${p.id}.webp"></span>`
        el.onfocus=()=>rotation(false)
        el.onpointerenter=e=>{if(rotating&&e.pointerType==='mouse')rotation(false)}
        const peer=owners.get(g.index)??g.index
        marker={el,peer,phase:recentered||reduce.matches?1:0,leaving:false}
        buttons.set(g.index,marker);markers.append(el)
      }
      // A reversing split reuses both the button and its current phase.
      const {el}=marker
      marker.leaving=false
      if(recentered||g.index===active)marker.phase=1
      const members=g.members.join('-')
      if(el.dataset.members!==members){
        el.dataset.members=members
        const many=g.members.length>1
        badge(el.firstElementChild!,g.members.length)
        el.title=many?g.members.map(i=>catalog[i].name).join(' · '):p.name+' · '+p.location.label+' · '+statusLabel[p.location.status]
        el.setAttribute('aria-label',many?'Explore '+g.members.length+' nearby trees, '+el.title:'View '+el.title)
        el.onclick=()=>{
          if(!many){choose(g.index);return}
          rotation(false);subset=g.members
          center(g.index,Math.min(16,zoom*2.3));results()
          list.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true})
        }
      }
      el.classList.toggle('current',g.index===active)
    }
    for(const [key,marker] of buttons){
      const owner=next.get(key)
      if(owner===key)continue
      if(document.activeElement===marker.el){
        const destination=owner===undefined?canvas:buttons.get(owner)?.el
        ;(destination??canvas).focus({preventScroll:true})
      }
      if(owner===undefined||recentered){
        marker.el.remove();buttons.delete(key)
      }else{
        marker.leaving=true
        marker.peer=owner
        marker.el.classList.remove('current')
      }
    }
    owners=next;previous=groups;recentered=false
    const shown:{x:number,y:number}[]=[]
    tags.forEach(({position,el},i)=>{
      const p=project(position)
      const visible=p.alpha>0&&p.x>=50&&p.x<=width-50&&(i<=8||zoom>=2.3)&&
        !groups.some(g=>Math.abs(p.x-g.x)<57&&Math.abs(p.y-g.y)<22)&&
        !shown.some(q=>Math.abs(q.x-p.x)<84&&Math.abs(q.y-p.y)<17)
      el.style.opacity=String(visible?p.alpha:0)
      if(p.alpha>0)place(el,p)
      if(visible)shown.push(p)
    })
  }
  function animateMarkers(dt:number){
    animating=false
    const step=reduce.matches?1:dt/transitionMs
    for(const [index,marker] of buttons){
      const {el,peer,leaving}=marker
      marker.phase=T.MathUtils.clamp(marker.phase+(leaving?-step:step),0,1)
      if(leaving&&!marker.phase){el.remove();buttons.delete(index);continue}
      const p=project(places[index]),amount=smooth(marker.phase)
      // Interpolate two live projections, never a stale screen coordinate.
      // Once independent, a marker follows the globe with no easing lag.
      if(amount<1){
        const other=project(places[peer])
        p.x+=(other.x-p.x)*(1-amount);p.y+=(other.y-p.y)*(1-amount)
      }
      const opacity=p.alpha*amount
      el.style.opacity=opacity.toFixed(3)
      el.inert=leaving||opacity<.18
      place(el,p)
      animating||=leaving||amount<1
    }
  }
  function tick(ms:number){
    if(disposed)return
    if(!document.hidden&&width&&height){
      const dt=Math.min(64,ms-last)
      if(rotating){lon+=dt*.003;dirty=true}
      else if(!pointers.size&&velocity.lengthSq()){
        // Integrate the decay over the frame so the glide is independent of refresh rate.
        const decay=Math.exp(-dt/coastMs),travel=coastMs*(1-decay)
        drag(velocity.x*travel,velocity.y*travel)
        velocity.multiplyScalar(decay)
        if(velocity.length()<.008)velocity.set(0,0)
      }
      if(dirty||animating){
        if(dirty){dirty=false;draw()}
        animateMarkers(dt)
      }
    }
    last=ms;raf=requestAnimationFrame(tick)
  }
  const pointers=new Map<number,[number,number]>()
  const pinch=()=>{const [a,b]=Array.from(pointers.values());return Math.hypot(b[0]-a[0],b[1]-a[1])}
  function turn(x:number,y:number){
    lon+=x;lat=T.MathUtils.clamp(lat+y,-88,88);dirty=true
    if(Math.abs(lat)===88)velocity.y=0
  }
  function drag(x:number,y:number){
    const scale=degreesPerPixel()
    turn(x*scale,y*scale)
  }
  earth.onpointerdown=e=>{
    const target=e.target as Element
    if(e.button!==0||target.closest('.map-tools'))return
    rotation(false)
    movedAt=e.timeStamp
    pointers.set(e.pointerId,[e.clientX,e.clientY])
    const pin=target.closest('.pin')
    if(pin&&pointers.size===1)pin.setPointerCapture(e.pointerId)
    else for(const id of pointers.keys())canvas.setPointerCapture(id)
  }
  earth.onpointermove=e=>{
    const previous=pointers.get(e.pointerId)
    if(!previous)return
    const dx=previous[0]-e.clientX,dy=e.clientY-previous[1]
    if(!dx&&!dy)return
    // A tap still opens a tree. Transfer a drag to the canvas before its pin can move away.
    if(!canvas.hasPointerCapture(e.pointerId)){
      if(Math.hypot(dx,dy)<5)return
      canvas.setPointerCapture(e.pointerId)
    }
    const distance=pointers.size===2?pinch():0
    pointers.set(e.pointerId,[e.clientX,e.clientY])
    if(pointers.size>1){
      if(distance>0)magnify(zoom*pinch()/distance)
      return
    }
    // Smooth the last few samples, giving more weight to the release direction.
    const gap=e.timeStamp-movedAt
    if(gap>=holdMs)velocity.set(0,0)
    const dt=T.MathUtils.clamp(gap,1,holdMs),blend=1-Math.exp(-dt/38)
    movedAt=e.timeStamp
    velocity.multiplyScalar(1-blend)
    velocity.x+=dx*blend/dt;velocity.y+=dy*blend/dt
    drag(dx,dy)
  }
  earth.onpointerup=e=>{
    if(!pointers.delete(e.pointerId))return
    // A short hold brakes the globe. Limit fast flicks on small screens and at high zoom.
    const age=e.timeStamp-movedAt,maxSpeed=Math.min(1.6,.32/degreesPerPixel())
    velocity.clampLength(0,maxSpeed).multiplyScalar(T.MathUtils.clamp((holdMs-age)/(holdMs-20),0,1))
    if(pointers.size||reduce.matches||velocity.length()<.05)velocity.set(0,0)
    movedAt=e.timeStamp
  }
  earth.onpointercancel=canvas.onlostpointercapture=e=>{
    if(pointers.delete(e.pointerId))velocity.set(0,0)
  }
  canvas.onwheel=e=>{e.preventDefault();magnify(zoom*Math.exp(-e.deltaY*.0017))}
  function reset(){rotation(false);center(ids.includes(selected)?selected:ids[0]??selected,1);subset=undefined;results()}
  canvas.onkeydown=e=>{
    const step=12/zoom
    if(e.key.startsWith('Arrow'))rotation(false)
    switch(e.key){
      case 'ArrowRight':turn(step,0);break
      case 'ArrowLeft':turn(-step,0);break
      case 'ArrowUp':turn(0,step);break
      case 'ArrowDown':turn(0,-step);break
      case '+':case '=':magnify(zoom*1.48);break
      case '-':magnify(zoom/1.48);break
      case 'Home':reset();break
      case ' ':rotation(!rotating);break
      default:return
    }
    e.preventDefault();e.stopPropagation()
  }
  spin.onclick=()=>rotation(!rotating)
  get('[data-action=in]').onclick=()=>magnify(zoom*1.5)
  get('[data-action=out]').onclick=()=>magnify(zoom/1.5)
  get('[data-action=reset]').onclick=reset
  const preference=()=>{rotation(!reduce.matches);dirty=true}
  reduce.addEventListener('change',preference)
  preference();center(selected);raf=requestAnimationFrame(tick)
  return {
    filter(indices:number[],searching:boolean){
      velocity.set(0,0)
      ids=indices;subset=undefined
      if(ids.length&&(searching||!ids.includes(active))){
        rotation(false);center(ids[0],searching&&ids.length<4?2.3:1)
      }
      if(ids.length>1&&!searching){zoom=1;resize()}
      results();dirty=true
    },
    dispose(){
      disposed=true;cancelAnimationFrame(raf);observer.disconnect()
      reduce.removeEventListener('change',preference)
      globe.geometry.dispose();globe.material.dispose();map.dispose()
      gpu.dispose();gpu.forceContextLoss();host.replaceChildren()
    }
  }
}
