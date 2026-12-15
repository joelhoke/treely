import * as T from 'three'
import {randomSource,smooth,type Species,type Specimen} from '../engine/index.js'
import {leafSurface,leafTile} from './textures.js'

// Fine grain and dark surface litter read at the same scale as the root.
// Generate the material once. A seek only changes transforms.
function earthSurface(seed:number){
  const rng=randomSource(seed+612),canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=192
  const ctx=canvas.getContext('2d')!
  for(let x=0;x<canvas.width;x++){
    const depth=32+5*Math.sin(x*.053)+9*Math.sin(x*.019)+rng()*7
    const soil=ctx.createLinearGradient(0,0,0,192)
    soil.addColorStop(0,'#291b0f')
    soil.addColorStop(depth/192,'#482c1a')
    soil.addColorStop(.62,'#805437')
    soil.addColorStop(1,'#53311e')
    ctx.fillStyle=soil;ctx.fillRect(x,0,1,192)
  }
  for(let i=0;i<29000;i++){
    const size=.45+3.9*rng()**5
    ctx.fillStyle=i%3?'#1c10084d':'#d9b88663'
    ctx.fillRect(768*rng(),192*rng(),size,size*.64)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

// The local datum moves down by the depth of the bud as the cut face closes.
// This leaves both ground shaders intact. Only the new stem contributes height.
export function rootSucker(p:Species,seed:number){
  const group=new T.Group(),shell=new T.Group(),cut=new T.Group()
  const L=p.origin.mm/1000,rng=randomSource(seed+593),V=T.Vector3
  group.scale.setScalar(L)
  group.name='Root sucker'
  cut.name='Soil cutaway'
  group.add(cut)
  const map=earthSurface(seed)
  const soil=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.04,roughness:1})
  const root=new T.MeshStandardMaterial({color:0x986037,bumpMap:map,bumpScale:.018,roughness:.87})
  const shoot=new T.MeshStandardMaterial({color:0x99ad49})
  const skin=leafSurface(p,false,false)
  const leaf=new T.MeshStandardMaterial({map:skin.map,alphaTest:.4,color:p.colors[2],side:T.DoubleSide})
  function mesh(parent:T.Object3D,g:T.BufferGeometry,m:T.Material){
    const part=new T.Mesh(g,m)
    part.castShadow=part.receiveShadow=true
    parent.add(part)
    return part
  }
  // A band of textured earth behind the section, with a lip at the surface.
  const section=new T.BoxGeometry(10,1.68,4,104,21,12)
  const surface=section.getAttribute('position')
  for(let i=0;i<surface.count;i++){
    const x=surface.getX(i),z=surface.getZ(i),y=surface.getY(i)
    surface.setY(i,y+.025*Math.sin(14*x+7*z)+.017*Math.cos(8*z-5*x))
    surface.setZ(i,z+.047*Math.sin(x*5+y*8)+.021*Math.cos(11*y-13*x))
  }
  section.computeVertexNormals()
  const block=mesh(cut,section,soil)
  block.position.set(0,.16,-2.18)
  const pebble=new T.IcosahedronGeometry(1,0)
  const grains=new T.InstancedMesh(pebble,soil,420)
  for(let i=0;i<grains.count;i++){
    const a=.012+.064*rng(),top=i<120
    grains.setMatrixAt(i,new T.Matrix4().makeScale(1.6*a,.75*a,a).setPosition(
      9*rng()-4.5,top?1:rng()*1.6-.61,top?-.21-rng()*1.6:-.166))
    grains.setColorAt(i,new T.Color().setScalar(.55+1.6*rng()))
  }
  cut.add(grains)
  const radius=p.origin.width/2
  function tube(points:T.Vector3[],r:number,taper=.94){
    const path=new T.CatmullRomCurve3(points)
    const geometry=new T.TubeGeometry(path,36,r,12)
    const pos=geometry.getAttribute('position'),v=new V()
    for(let i=0;i<=36;i++){
      const center=path.getPointAt(i/36)
      for(let j=0;j<=12;j++){
        const k=i*13+j
        const breadth=(1-taper*i/36)*(1+.061*Math.sin(i*1.3+j*Math.PI/3))
        v.fromBufferAttribute(pos,k).sub(center).multiplyScalar(breadth).add(center)
        pos.setXYZ(k,v.x,v.y,v.z)
      }
    }
    geometry.computeVertexNormals()
    return mesh(cut,geometry,root)
  }
  const lateral=tube([new V(-3.43,-.17,-.58),new V(-1.2,.09,0),new V(),new V(1.3,.08,.04),new V(3.44,-.08,-.52)],radius*1.25,.4)
  lateral.name='Established lateral root'
  for(let i=-5;i<=5;i++){
    const a=rng()-.5,t=.5+i*.083
    const start=(lateral.geometry as T.TubeGeometry).parameters.path.getPoint(t)
    const x=start.x
    const strand=tube([start,new V(x+a*.34,-.19,.09),new V(x+a,-.31,.18),new V(x+2*a,-.63,.1)],radius*(.14+.25*rng()))
    for(let j=1;j<=3;j++){
      const fork=(strand.geometry as T.TubeGeometry).parameters.path.getPoint(.14*j)
      tube([fork,fork.clone().add(new V(-.37*a,-.06,.034)),fork.clone().add(new V(-a,-.16-.16*rng(),.059))],.014)
    }
  }
  const bud=mesh(group,new T.SphereGeometry(1,18,14),shoot)
  const scales=Array.from({length:3},(_,i)=>{
    const scale=mesh(bud,new T.SphereGeometry(1,10,8),shoot)
    const a=i*2*Math.PI/3
    scale.position.set(.69*Math.cos(a),.08,.69*Math.sin(a))
    scale.rotation.set(.29*Math.sin(a),0,-.29*Math.cos(a))
    scale.scale.set(.45,1.13,.45)
    return scale
  })
  const stalk=mesh(group,new T.CylinderGeometry(.044,.074,1,12),shoot)
  const leaves=Array.from({length:4},(_,i)=>{
    const g=new T.PlaneGeometry(p.leafWidth/p.leafLength,1,6,12).translate(0,.5,0)
    leafTile(g,i)
    return mesh(group,g,leaf)
  })
  function update(s:Specimen,foliage:boolean){
    const m=s.maturity
    group.visible=m<.255
    if(!group.visible)return
    const emerge=smooth((m-.017)/.036),close=smooth((m-.068)/.063)
    cut.position.y=.59-1.601*close
    // Bring the back wall down just before it reaches the scene floor.
    block.scale.y=1-.21*close
    block.position.y=.16-.147*close
    grains.scale.y=1-.345*close
    cut.visible=close<1
    const bottom=Math.max(0,cut.position.y)
    const y=cut.position.y+1+(.14-1)*(1-emerge)+s.seedling.extension/L
    const shrink=1-smooth((m-.171)/.084)
    stalk.position.y=(y+bottom)/2
    stalk.scale.set(shrink,Math.max(.001,y-bottom),shrink)
    const b=(.063+.059*smooth(m/.032))*(1-smooth((m-.086)/.061))
    bud.position.y=y
    bud.scale.set(b,b*1.73,b)
    for(const scale of scales)scale.visible=m<.112
    leaves.forEach((blade,i)=>{
      const v=smooth((m-.074-i*.007)/.042)
      blade.visible=foliage&&v>0
      blade.rotation.order='YXZ'
      blade.rotation.set(.16+v*(1.19-i*.18),i*2.4+1.23,0)
      blade.position.y=y*(.74+.082*i)
      blade.scale.setScalar(v*(1.32-i*.098)*shrink)
    })
  }
  function dispose(){
    group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose()})
    grains.dispose();map.dispose()
    for(const m of [soil,root,shoot,leaf])m.dispose()
    skin.map.dispose();skin.normal?.dispose()
  }
  return {group,shell,update,dispose}
}
