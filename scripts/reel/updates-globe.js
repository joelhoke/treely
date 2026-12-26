// The atlas projection and marker grouping, sampled at the film's fixed clock.
// Keep the same grouping history in single-frame checks and full renders.
import * as T from 'three'
import {catalog,clamp,mix,smooth} from '../../src/engine/index.ts'
import {clusters} from '../../src/geography.ts'
import {cream,ink,lime,ramp} from './design.js'
import {track} from './track.js'

export async function atlasPass(c,art,g,w,h,scale,target){
  const portrait=w<h,rad=Math.PI/180
  const site=catalog.findIndex(p=>p.id===target)
  const {latitude,longitude}=catalog[site].location
  const points=catalog.map(({location:l})=>{
    const ring=Math.cos(l.latitude*rad),a=l.longitude*rad
    return new T.Vector3(ring*Math.cos(a),Math.sin(l.latitude*rad),-ring*Math.sin(a))
  })
  const gpu=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
  gpu.setSize(w*scale,h*scale,false)
  const scene=new T.Scene(),map=await new T.TextureLoader().loadAsync('/globe/earth.webp')
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=Math.min(4,gpu.capabilities.getMaxAnisotropy())
  const earth=new T.Mesh(new T.SphereGeometry(1,192,128),
    new T.MeshPhongMaterial({map,shininess:8,specular:0x112528}))
  const camera=new T.OrthographicCamera(-1,1,1,-1,.1,10)
  camera.position.z=3
  const key=new T.DirectionalLight(0xfff5d4,1.94)
  key.position.set(-2.7,4.1,5.4)
  scene.add(earth,new T.AmbientLight(0xe3f2ff,1.67),key)
  const {circle,rect,text,layer}=g
  const frames=new Map()
  let groups=[],owners=new Map()
  const pins=new Map()
  // The last shot leads into the first on a loop.
  for(let frame=-54;frame<75;frame++){
    const t=frame/30,push=ramp(t,1.79,2.50)
    const lon=track(t,[[-4,-173],[0,9],[1.36,80],[2.39,longitude]])
    const lat=track(t,[[-2,35],[0,19],[1.34,13],[2.38,latitude]])
    const x=portrait?w/2:mix(w*.71,w*.5,push)
    const y=portrait?mix(1104,h*.5,push):h*.5
    const radius=(portrait?433:444)*(1+.047*t)*Math.exp(push*1.14)
    earth.rotation.set(lat*rad,-Math.PI/2-lon*rad,0)
    const projected=points.map((point,index)=>{
      const v=point.clone().applyQuaternion(earth.quaternion)
      const px=x+radius*v.x,py=y-radius*v.y
      const opacity=smooth((v.z-.035)/.196)*smooth(Math.min(px,py,w-px,h-py)/76)
      return {x:px,y:py,index,opacity}
    })
    const first=!groups.length
    const gap=92+push*13
    groups=clusters(projected.filter(p=>p.opacity>0),gap,groups,site)
    const next=new Map()
    for(const group of groups){
      const i=group.index
      for(const j of group.members)next.set(j,i)
      if(!pins.has(i))pins.set(i,{peer:owners.get(i)??i,fade:first?1:0})
      const pin=pins.get(i)
      if(pin.count!==group.members.length){
        pin.old=pin.count
        pin.count=group.members.length
        pin.changed=frame
      }
    }
    const markers=[]
    for(const [i,pin] of pins){
      if(!next.has(i)){pins.delete(i);continue}
      const leaving=next.get(i)!==i
      if(leaving)pin.peer=next.get(i)
      pin.fade=clamp(pin.fade+(leaving?-1:1)/(30*.16))
      if(!pin.fade){pins.delete(i);continue}
      const a=smooth(pin.fade),p=projected[i],q=projected[pin.peer]
      markers.push({i,x:mix(q.x,p.x,a),y:mix(q.y,p.y,a),opacity:a*p.opacity,
        count:pin.count,old:pin.old,change:smooth((frame-pin.changed)/4)})
    }
    owners=next
    markers.sort((a,b)=>(a.i===site)-(b.i===site))
    frames.set(frame,{x,y,radius,lon,lat,markers,push})
  }
  function draw(frame){
    const {x,y,radius,lon,lat,markers,push}=frames.get(frame)
    const halo=c.createRadialGradient(x-55,y-60,36,x,y,radius*1.94)
    halo.addColorStop(0,'#557571');halo.addColorStop(.54,'#21423f')
    halo.addColorStop(.75,'#122c2a');halo.addColorStop(1,'#0b201e')
    rect(0,0,w,h,halo)
    camera.left=-x/radius;camera.right=(w-x)/radius
    camera.top=y/radius;camera.bottom=(y-h)/radius
    camera.updateProjectionMatrix()
    earth.rotation.set(lat*rad,-Math.PI/2-lon*rad,0)
    gpu.render(scene,camera)
    c.drawImage(gpu.domElement,0,0,w,h)
    for(const p of markers)layer(p.opacity,()=>{
      c.translate(p.x,p.y)
      const highlight=p.i===site?ramp(frame,48,72):0
      const size=1+push*.11+highlight*.28
      c.scale(size,size)
      if(highlight){
        c.beginPath();c.arc(0,0,40+23*highlight,0,Math.PI*2)
        c.strokeStyle='rgba(231,249,166,'+highlight*.85+')'
        c.lineWidth=3;c.stroke()
        circle(0,0,42,lime)
      }
      c.shadowColor='#001a1b89';c.shadowBlur=13*scale;c.shadowOffsetY=5*scale
      circle(0,0,37,cream)
      c.shadowColor='transparent'
      circle(0,0,35.5,highlight>.5?lime:'#edf0db')
      const {leaf}=art.plates[p.i]
      c.drawImage(leaf,-36,-32,72,64)
      function badge(n,amount){
        if(n>1)layer(amount,()=>{
          circle(26,-26,17,lime)
          text(String(n),26,-19,n>9?19:21,{align:'center',color:ink,w:690})
        })
      }
      badge(p.old,1-p.change)
      badge(p.count,p.change)
    })
  }
  function dispose(){
    earth.geometry.dispose();earth.material.dispose();map.dispose()
    gpu.dispose();gpu.forceContextLoss()
  }
  return {draw,dispose}
}
