import * as T from 'three'
import {catalog} from './engine/index.js'
import {clusters,coordinates,statusLabel,type Pin} from './geography.js'
import {icon} from './icons.js'

const rad=Math.PI/180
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

export function botanicalGlobe(host:HTMLElement,selected:number,choose:(index:number)=>void){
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
  const map=new T.TextureLoader().load('/globe/earth.webp',t=>{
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
  let rotating=!reduce.matches,last=0,raf=0,subset:number[]|undefined
  function rotation(value:boolean){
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
    resize()
  }
  function results(){
    const group=subset??ids
    heading.innerHTML=subset?`<button>${icon('left',16)}All results</button><small>${group.length} nearby</small>`:
      '<h3>Native regions</h3><small>Find on globe</small>'
    if(subset)heading.querySelector('button')!.onclick=()=>{subset=undefined;results()}
    list.innerHTML=group.length?group.map(i=>{
      const p=catalog[i],{location:l}=p
      return `<div class="location" data-index="${i}">
        <button class="open-tree" aria-label="View ${p.name}"><img alt="" src="/atlas/${p.id}.webp"><span>
          <strong>${p.name}</strong><small>${l.label}</small>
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
    if(projected.z<.09||x<18||y<19||x>width-18||y>height-19)return
    return {x,y}
  }
  const buttons=new Map<string,HTMLButtonElement>()
  const place=(el:HTMLElement,p:{x:number,y:number})=>el.style.transform=
    'translate3d('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+'px,0) translate(-50%,-50%)'
  function draw(){
    globe.rotation.set(lat*rad,-Math.PI/2-lon*rad,0)
    gpu.render(scene,camera)
    const pins:Pin[]=[]
    for(const index of ids){
      const p=project(places[index])
      if(p)(index===active?pins.unshift({...p,index}):pins.push({...p,index}))
    }
    const groups=clusters(pins,width<520?40:49)
    const keep=new Set<string>()
    for(const g of groups){
      const key=g.members.join('-')
      let el=buttons.get(key)
      if(!el){
        el=document.createElement('button')
        const p=catalog[g.index],many=g.members.length>1
        el.className='pin'
        el.innerHTML=`<img alt="" src="/atlas/${p.id}.webp">${many?'<b>'+g.members.length+'</b>':''}`
        el.title=many?g.members.map(i=>catalog[i].name).join(' · '):p.name+' · '+p.location.label+' · '+statusLabel[p.location.status]
        el.setAttribute('aria-label',many?'Explore '+g.members.length+' nearby trees, '+el.title:'View '+el.title)
        el.onfocus=()=>rotation(false)
        el.onpointerenter=e=>{if(e.pointerType==='mouse')rotation(false)}
        el.onclick=()=>{
          if(!many){choose(g.index);return}
          rotation(false);subset=g.members
          center(g.index,Math.min(16,zoom*2.3));results()
          list.querySelector<HTMLButtonElement>('button')?.focus({preventScroll:true})
        }
        buttons.set(key,el);markers.append(el)
      }
      place(el,g);keep.add(key)
      el.classList.toggle('current',g.index===active)
    }
    for(const [key,el] of buttons)if(!keep.has(key)){el.remove();buttons.delete(key)}
    const shown:{x:number,y:number}[]=[]
    tags.forEach(({position,el},i)=>{
      const p=project(position)
      el.hidden=!p||p.x<50||p.x>width-50||i>8&&zoom<2.3||
        groups.some(g=>Math.abs(p.x-g.x)<57&&Math.abs(p.y-g.y)<22)||
        shown.some(q=>Math.abs(q.x-p.x)<84&&Math.abs(q.y-p.y)<17)
      if(p&&!el.hidden){place(el,p);shown.push(p)}
    })
  }
  function tick(ms:number){
    if(disposed)return
    if(!document.hidden&&width&&height){
      if(rotating){lon+=Math.min(64,ms-last)*.003;dirty=true}
      if(dirty){dirty=false;draw()}
    }
    last=ms;raf=requestAnimationFrame(tick)
  }
  const pointers=new Map<number,[number,number]>()
  const pinch=()=>{const [a,b]=Array.from(pointers.values());return Math.hypot(b[0]-a[0],b[1]-a[1])}
  function turn(x:number,y:number){
    rotation(false);lon+=x;lat=T.MathUtils.clamp(lat+y,-88,88);dirty=true
  }
  canvas.onpointerdown=e=>{
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,[e.clientX,e.clientY])
    rotation(false)
  }
  canvas.onpointermove=e=>{
    const previous=pointers.get(e.pointerId)
    if(!previous)return
    const distance=pointers.size===2?pinch():0
    pointers.set(e.pointerId,[e.clientX,e.clientY])
    if(distance>0)magnify(zoom*pinch()/distance)
    else turn((previous[0]-e.clientX)*65/radius,(e.clientY-previous[1])*65/radius)
  }
  canvas.onlostpointercapture=e=>{pointers.delete(e.pointerId)}
  canvas.onwheel=e=>{e.preventDefault();magnify(zoom*Math.exp(-e.deltaY*.0017))}
  function reset(){rotation(false);center(ids.includes(selected)?selected:ids[0]??selected,1);subset=undefined;results()}
  canvas.onkeydown=e=>{
    const step=12/zoom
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
  const preference=()=>rotation(!reduce.matches)
  reduce.addEventListener('change',preference)
  preference();center(selected);raf=requestAnimationFrame(tick)
  return {
    filter(indices:number[],searching:boolean){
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
