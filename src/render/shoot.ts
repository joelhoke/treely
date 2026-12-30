import {leafForm} from '../engine/expansion/forms.js'
import {Blade,Springs,prevailing,bladeBudget,gust,tipWave} from './wind.js'
import * as T from 'three'
import {ginkgoSpur} from './ginkgo.js'
import {pineStudy} from './bakes.js'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { randomSource,type Species } from '../engine/index.js'
import {thinSurface} from './fruit.js'
import {leafSurface,leafTile} from './textures.js'

/** Isolated 3D shoot study at leaf scale. Only allocate it while the inspector is open. */
export function shootStudy(canvas:HTMLCanvasElement,p:Species,juvenile:boolean,seed=42,compact=false) {
  const rng=randomSource(p.count),springs=new Springs(),direction=prevailing(seed)
  const blades:Blade[]=[]
  const limit=bladeBudget(compact)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.003,60)
  const gpu=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
  const orbit=new OrbitControls(camera,canvas),group=new T.Group()
  const f=leafForm(p.form),pine=f==='canaryPine'||f==='bristle'||f==='pine'||f==='yakushima'||f==='whitebark',flat=['dawn','douglas','kauri','wollemi'].includes(f)||f==='redwood'||f==='cypress'
  const fan=f==='ginkgo',palm=['palm','kentia','chonta'].includes(f),scales=['rimu','parana','redcedar','alerce','araucaria','sequoia','norfolk','bermuda','azores'].includes(f)
  const needles=f==='lebanon'||pine||flat||scales||f==='blackSpruce'||f==='spruce'||f==='larch'
  const pair=['clove','cinnamon','pohutukawa','queens','blackMangrove','bigleaf','japanese','rainbow','ipe','sausage','ohia','jellyfish','jabuticaba','maple','mangrove','dogwood','horse','olive','pomegranate','coffee','spathodea'].includes(f)||palm||(f==='gum'&&juvenile)
  const key=new T.DirectionalLight(0xfff6d9,2.3)
  key.position.set(-3,5,4)
  scene.add(new T.HemisphereLight(0xf6fffa,0xd1dbaf,2.15),key,group)
  const twig=new T.MeshStandardMaterial({color:f==='sheoak'?0x657b3b:palm?0x95834b:p.habit?.twig??p.colors[0],roughness:.88})
  const skin=leafSurface(p,juvenile,needles)
  const blade=new T.MeshStandardMaterial({map:skin.map,normalMap:skin.normal,alphaTest:.41,side:T.DoubleSide,roughness:.78,vertexColors:true})
  if(!fan){
    if(needles){blade.bumpMap=skin.map;blade.bumpScale=.00024}
    blade.roughness=['rubber','fiddle','umbrella','pear','cherry','coffee','magnolia'].includes(f)?.53:.7
    thinSurface(blade,false)
  }
  const V=T.Vector3
  const stemH=needles?1.43:fan?.67:1.15
  function stick(a:T.Vector3,b:T.Vector3,r:number){
    const mesh=new T.Mesh(new T.CylinderGeometry(r*.67,r,a.distanceTo(b),12),twig)
    mesh.position.lerpVectors(a,b,.5)
    mesh.quaternion.setFromUnitVectors(new V(0,1,0),b.clone().sub(a).normalize())
    group.add(mesh)
  }
  let disposeSpur:(()=>void)|undefined
  if(!fan)stick(new V(),new V(0,stemH,0),f==='alerce'?.052:scales?.14:needles?.037:.021)
  const coords:number[]=[],uv:number[]=[],idx:number[]=[],colors:number[]=[]
  const loquat=p.form==='eriobotryaJaponica',bur=p.form==='quercusMacrocarpa'
  const coral=f==='japanese'&&p.habit?.leafLobes===7
  if(loquat)blade.roughness=.39
  const shade=new T.Color(juvenile&&pine?'#507264':p.colors[1]),lit=new T.Color(p.colors[2])
  const width=f==='mountainAsh'&&juvenile?.41:f==='euphrates'&&juvenile?.164:f==='bottle'&&juvenile?.85:f==='blackwood'&&juvenile?.56:f==='horoeka'&&juvenile?.029:flat||scales?p.leafWidth/p.leafLength:needles?f==='larch'?.038:pine&&!juvenile?.013:.062:juvenile&&f==='gum'?.91:p.leafWidth/p.leafLength
  function lamina(origin:T.Vector3,az:number,elevation:number,len:number,roll:number) {
    const a=new V(Math.cos(az),0,Math.sin(az))
    const forward=a.clone().multiplyScalar(Math.cos(elevation)).add(new V(0,Math.sin(elevation),0))
    const side=new V(-a.z,0,a.x).applyAxisAngle(forward,roll)
    const normal=side.clone().cross(forward)
    const i=blades.length
    const spring=new Blade(i,az*4.7,p.foliage).orient(origin,forward.clone().multiplyScalar(len),side.clone().multiplyScalar(width*len))
    if(i<limit)springs.blades.set(i,spring)
    blades.push(spring)
    const green=shade.clone().lerp(lit,.16+.78*rng())
    if(loquat)green.set(i<4?'#406338':'#abbe58').lerp(lit,.12*(i%4))
    if(bur)green.lerp(new T.Color('#9cb749'),.28)
    if(coral)green.lerp(new T.Color('#c3d94c'),.38)
    const curve=rng()*.14-.07
    const warp=needles||palm?0:.029*len
    for(let j=0;j<=16;j++){
      const t=j/16
      const pivot=origin.clone().addScaledVector(forward,t*len)
      pivot.y-=(scales?.01:p.foliage.droop)*t*t*len
      pivot.addScaledVector(normal,Math.sin(Math.PI*t)*curve*len)
      for(let k=0;k<=4;k++){
        const u=k*.25-.5, i=coords.length/3
        const point=pivot.clone().addScaledVector(side,width*len*u).addScaledVector(normal,width*len*(u*u*.32+.14*t*u))
        point.addScaledVector(normal,warp*(u*Math.sin(7*t+az)+u*u*Math.sin(22*t+az))*t)
        point.addScaledVector(side,warp*Math.sin(4*t)*t)
        if(loquat){
          const rib=(t-.105-Math.abs(u)*(.1+.19*Math.sin(Math.PI*t)))/.06
          point.addScaledVector(normal,.014*len*Math.sin(2*Math.PI*rib)*Math.abs(u)*t)
        }
        coords.push(...point.toArray());uv.push(u+.5,t)
        const v=(.64+.42*t-.12*Math.abs(u))*(1-.32*Math.exp(-22*t))
        colors.push(green.r*v,green.g*v,green.b*v)
        if(k&&j)idx.push(i-6,i-5,i,i-6,i,i-1)
      }
    }
  }
  if(f==='sheoak'){
    for(let j=0;j<10;j++){
      const a=j*2.4,base=new V(0,.24+j*.094,0)
      for(let k=0;k<8;k++){
        const tip=base.clone().add(new V(.09*Math.cos(a),.118-.018*k,.09*Math.sin(a)))
        stick(base,tip,.011)
        for(let i=0;i<7;i++)stick(tip,tip.clone().add(new V(.015*Math.cos(i*.898),.018,.015*Math.sin(i*.898))),.004)
        base.copy(tip)
      }
    }
  }else if(f==='horoeka'&&juvenile){
    for(let j=0;j<15;j++)lamina(new V(0,.39+j*.05,0),j*2.4,-.94+randomSource(j)()*.23,.96,.08)
  }else if(f==='coco'||f==='traveler'){
    lamina(new V(0,stemH,0),.15,1.27,1.85,1.36)
  }else if(f==='larch'){
    for(let j=0;j<7;j++){
      const az=j*2.4,base=new V(0,(.19+.13*j)*stemH,0)
      const tip=base.clone().add(new V(.105*Math.cos(az),.075,.105*Math.sin(az)))
      stick(base,tip,.041)
      for(let i=0;i<19;i++){
        const a=i*2.4
        lamina(tip,az+.92*Math.sin(a),.75+.52*Math.cos(a)+.23*rng(),.39+.23*rng(),.89)
      }
    }
  }else if(['marginata','corn','ponytail','joshua','plumeria','cabbage'].includes(f)){
    const count=f==='plumeria'?10:['corn'].includes(f)?16:34
    for(let j=0;j<count;j++){
      const t=j/count
      lamina(new V(0,stemH*(.79+.21*t),0),2.4*j,t*1.54-.14,.84+.31*rng(),.14*rng())
    }
  }else if(needles||f==='dragon'){
    const n=f==='dragon'?36:scales?64:flat?48:pine&&!juvenile?25:88
    for(let j=0;j<n;j++){
      const az=j*2.39996,y=(.23+.76*j/n)*stemH,origin=new V(0,y,0)
      if(f==='dawn'||f==='wollemi')origin.y=(.23+.76*(j-j%2)/n)*stemH
      if(f==='lebanon'){
        const a=Math.floor(j/11)*2.4
        origin.y=(.23+.76*Math.floor(j/11)/8)*stemH
        lamina(origin,a+(j%11-5)*.17,.36+.09*(j%5),.41+.14*rng(),.8)
      }else if(f==='alerce'){
        origin.y=(.23+.76*Math.floor(j/3)*3/n)*stemH
        lamina(origin,j*2*Math.PI/3,.78,.35,.39)
      }else if(flat)
        lamina(origin,(f==='wollemi'&&j%4>1?.63:0)+(j%2?Math.PI:0)+.13*rng(),.15+.21*j/n,.51+.16*rng(),1.1)
      else if(pine&&!juvenile) {
        const end=origin.clone().add(new V(Math.cos(az)*.047,.045,Math.sin(az)*.047))
        stick(origin,end,.013)
        const elevation=.48+.75*j/n
        for(const sign of f==='yakushima'||f==='bristle'||f==='whitebark'?[-2,-1,0,1,2]:f==='canaryPine'&&!['pinusContorta','pinusBanksiana','pinusSylvestris','pinusPinaster'].includes(p.form)?[-1,0,1]:[-1,1])
          lamina(end,az+sign*.099,elevation+sign*.038,.73+rng()*.27,.47)
      }else lamina(origin,az,.34+j/n*.95,.62+.31*rng(),.34)
    }
  }else if(!juvenile&&(loquat||bur)){
    // Alternating nodes crowd together at the end of the extension.
    const count=loquat?9:7
    for(let j=0;j<count;j++){
      const t=j/(count-1),az=2.4*j+.18*Math.sin(j)
      const at=stemH*(.56+.44*(1-(1-t)**1.7))
      lamina(new V(0,at,0),az,.06+t*(loquat?1.13:.93),(1.08+.33*rng())*(1-.29*t*t),.84+.59*rng())
    }
  }else if(coral&&!juvenile){
    for(let j=0;j<3;j++)for(let k=0;k<2;k++)
      lamina(new V(0,(.26+.35*j)*stemH,0),k*Math.PI+j*1.61-.57,.16+.33*j,.91-.09*j+.17*rng(),1.05+.52*rng())
  }else if(fan){
    canvas.className='ginkgo-study'
    disposeSpur=ginkgoSpur(group,p,()=>render())
  }else {
    const n=palm?11:pair||f==='macadamia'?2:4
    for(let j=0;j<n;j++)for(let k=0;k<(f==='macadamia'?3:pair?2:1);k++){
      const az=f==='macadamia'?k*Math.PI*2/3+j:pair?k*Math.PI+(palm?.06:j*.8-.45):j*2.4
      lamina(new V(0,(.3+.68*j/n)*stemH,0),az,palm?.4:.28+j*.15,.75+.28*rng(),1.23)
    }
  }
  if(f==='rubber'){
    const sheath=new T.Mesh(new T.ConeGeometry(.076,.56,21),new T.MeshStandardMaterial({color:'#d47071',roughness:.46}))
    sheath.name='Stipule';sheath.position.y=stemH+.25;group.add(sheath)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
  if(skin.map.userData.leafAtlas)for(const {index} of blades)leafTile(geo,index%4,index*85,85)
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals()
  if(!fan)group.add(new T.Mesh(geo,blade))
  else geo.dispose()
  group.rotation.set(fan?.04:needles?.18:.24,fan?0:-.1,fan?0:-.28)
  orbit.enablePan=false
  const box=new T.Box3(),point=new V()
  let fitDistance=0
  function fit(){
    // Fit the actual silhouette in both axes, accounting for the depth of
    // leaves facing the viewer. Preserve any user rotation and relative zoom.
    const zoom=fitDistance?camera.position.length()/fitDistance:1
    group.position.set(0,0,0)
    box.setFromObject(group,true)
    group.position.sub(box.getCenter(point))
    group.updateMatrixWorld(true)
    const slope=Math.tan(camera.fov*Math.PI/360)*.88
    fitDistance=0
    for(const part of group.children){
      const vertices=(part as T.Mesh).geometry.getAttribute('position')
      for(let i=0;i<vertices.count;i++){
        point.fromBufferAttribute(vertices,i).applyMatrix4(part.matrixWorld)
        fitDistance=Math.max(fitDistance,point.z+Math.max(Math.abs(point.x)/camera.aspect,Math.abs(point.y))/slope)
      }
    }
    orbit.minDistance=fitDistance*.2;orbit.maxDistance=fitDistance*2.5
    if(!camera.position.lengthSq())camera.position.z=1
    camera.position.setLength(fitDistance*zoom)
    orbit.update()
  }
  const render=()=>gpu.render(scene,camera)
  const controller=new AbortController()
  const real=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.68})
  if(f==='pine'&&!juvenile)pineStudy(controller.signal).then(mesh=>{
    if(controller.signal.aborted){mesh.dispose();return}
    for(const old of group.children)(old as T.Mesh).geometry.dispose()
    group.clear()
    const color=mesh.getAttribute('color')
    for(let i=0;i<color.count;i++){
      if(color.getY(i)>color.getX(i)){
        const t=color.getX(i)
        color.setXYZ(i,t*.32,t*.51,t*.103)
      }
    }
    group.add(new T.Mesh(mesh,real))
    group.scale.setScalar(10)
    fit()
    render()
  }).catch(()=>{/* Keep the procedural study when the mesh cannot be loaded. */})
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h||canvas.width===w*2&&canvas.height===h*2)return
    camera.aspect=w/h;camera.updateProjectionMatrix()
    gpu.setSize(w*2,h*2,false);fit();render()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  orbit.addEventListener('change',render)
  const base=geo.getAttribute('position').array.slice(),v=new V(),pos=geo.getAttribute('position')
  let previous=NaN,previousWind=NaN
  function animate(time:number,wind:number){
    if(previous===time&&previousWind===wind)return
    if(time<previous||time-previous>.25||!wind){
      springs.clear()
      for(const leaf of blades.slice(0,limit)){
        leaf.q.fill(0);leaf.v.fill(0);leaf.weight=0;springs.blades.set(leaf.index,leaf)
      }
    }
    previous=time;previousWind=wind
    springs.advance(time,wind,direction)
    group.rotation.z=(fan?0:-.28)+wind*.022*Math.sin(1.63*time+direction.x)
    if(!fan&&group.children.some(o=>(o as T.Mesh).geometry===geo)){
      for(const leaf of blades){
        const {q,normal,length,width,index,phase}=leaf
        const load=gust(leaf.base,time,direction)
        for(let j=0;j<=16;j++){
          const t=j/16
          const flutter=.076*p.foliage.flutter*wind*tipWave(time,t,phase,8,load)
          for(let k=0;k<=4;k++){
            const id=index*85+j*5+k,u=k/4-.5
            const motion=t*(length*(q[0]+(q[1]+flutter)*t+q[3]*u*u)+width*q[2]*u)
            v.fromArray(base,3*id).addScaledVector(normal,motion)
            pos.setXYZ(id,v.x,v.y,v.z)
          }
        }
      }
      pos.needsUpdate=true;geo.computeVertexNormals()
    }
    render()
  }
  function dispose(){
    controller.abort();disposeSpur?.();real.dispose()
    observer.disconnect();orbit.dispose()
    group.children.forEach(mesh=>(mesh as T.Mesh).geometry.dispose())
    const sheath=group.getObjectByName('Stipule') as T.Mesh<T.BufferGeometry,T.Material>|undefined
    sheath?.material.dispose()
    twig.dispose();skin.map.dispose();skin.normal?.dispose();blade.dispose();gpu.dispose();gpu.forceContextLoss()
  }
  return Object.assign(dispose,{animate})
}
