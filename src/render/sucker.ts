import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {randomSource,smooth,mix,type Species,type Specimen} from '../engine/index.js'
import {leafSurface,leafTile} from './textures.js'
import {collar as parentCollar,parentOpacity,soilWindow,windowBed} from './rootWindow.js'

export type ParentBark={map:T.Texture,normal:T.Texture,strength:number}
const V=T.Vector3,{PI,cos,sin}=Math
const {x:trunkX,z:trunkZ}=parentCollar
const budSeat=new V(0,-1,0)

// The parent is a local study of the root collar, sharing the bark maps
// loaded by the specimen. Its radius varies around each buttress.
function parentBase(section:T.Group,p:Species,unit:number,bark?:ParentBark){
  const radius=Math.min(2.56,Math.max(2.1,p.diameter/(2*unit)))
  const mat=new T.MeshStandardMaterial({map:bark?.map??null,normalMap:bark?.normal??null,
    color:bark?'#d0c7ad':p.colors[0],roughness:.91,vertexColors:true})
  mat.normalScale.setScalar((bark?.strength??1)*1.42)
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying float collarHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n collarHeight=position.y;')
    shader.fragmentShader='varying float collarHeight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float edge=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);
      float glint=exp(-abs(collarHeight-.015)*25.);
      // Below the rim, the bark darkens into the branching root tissue.
      vec3 subsoil=vec3(.34,.16,.049)*(.63+.54*normal.y)+vec3(.29,.19,.07)*edge;
      outgoingLight=mix(.82*outgoingLight,subsoil,1.-smoothstep(-.62,.02,collarHeight));
      outgoingLight+=vec3(.17,.49,.58)*(.62*edge*exp(-.2*max(0.,collarHeight))+.78*glint);
      #include <opaque_fragment>`)
  }
  const sides=96,rows=63,points:number[]=[],uv:number[]=[],colors:number[]=[],faces:number[]=[]
  for(let j=0;j<=rows;j++){
    const y=40*(j/rows)**2.45-.96
    const flare=Math.exp(-Math.max(0,y)*.72)
    for(let i=0;i<=sides;i++){
      const a=i*2*PI/sides,lane=a+.034*sin(1.25*y+a*5)
      const lobe=(.5+.5*cos(7*lane+.38*sin(lane*3)))**3
      const r=radius*(.61+.39*smooth((y+.96)/1.18))*(1+.041*cos(3*a)+.027*sin(9*lane)+.016*sin(18*a+y*.6)
        +(.075+.27*lobe)*flare-.013*y)
      points.push(trunkX+.07*y+r*cos(a),y,trunkZ+.12*sin(y*.4)+r*sin(a))
      uv.push(i*2/sides,y/7.4)
      const light=(.77+.15*lobe+.11*sin(11*a+.5*y))*(.66+.34*smooth((y+.3)/1.4))
      colors.push(light,light,light)
      if(j&&i){
        const n=j*(sides+1)+i
        faces.push(n-sides-2,n-1,n,n-sides-2,n,n-sides-1)
      }
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(faces);g.computeVertexNormals()
  const stem=new T.Mesh(g,mat)
  stem.name='Parent trunk';stem.castShadow=stem.receiveShadow=true
  section.add(stem)
  return {radius,mat}
}

// Keep the true centre of every fork. Taper the tube around that line
// and sample its radius again at the start of each daughter root.
function rootSystem(section:T.Group,p:Species,rng:()=>number,{radius,mat}:ReturnType<typeof parentBase>){
  const main=new T.MeshStandardMaterial({vertexColors:true,roughness:.85})
  const fibrous:T.BufferGeometry[]=[]
  const warm=new T.Color('#884719'),pale=new T.Color('#e8b06c'),tip=new T.Color('#89a796')
  const pigment=new T.Color(),v=new V()
  const network=new T.Group()
  network.name='Root network';section.add(network)
  // A soft radiograph edge preserves the cylinder's shading in the centre.
  main.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 rootPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n rootPoint=position;')
    shader.fragmentShader='varying vec3 rootPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),1.6);
      float mineral=fract(sin(dot(floor(rootPoint*131.),vec3(53.38,19.91,41.19)))*4543.92);
      float glow=exp(-.89*dot(rootPoint.xz,rootPoint.xz));
      outgoingLight=(.2*outgoingLight+diffuseColor.rgb*(.51+.35*mineral))*(.72+.28*smoothstep(-3.,-.4,rootPoint.y));
      outgoingLight+=vec3(.59,.46,.29)*rim+vec3(.064,.135,.117)*glow;
      #include <opaque_fragment>`)
  }
  const heavy:T.BufferGeometry[]=[],flares:T.BufferGeometry[]=[]
  function root(points:T.Vector3[],base:number,end:number,order:number,tracked=false){
    const path=new T.CatmullRomCurve3(points)
    const steps=order===0?44:order===1?15:9,sides=order===0?14:order===1?8:5
    const tube=new T.TubeGeometry(path,steps,1,sides)
    const pos=tube.getAttribute('position'),colors:number[]=[]
    const thickness=(t:number)=>mix(base,end,1-(1-t)**(order?1.12:1.64))
    for(let j=0;j<=steps;j++){
      const t=j/steps,c=path.getPointAt(t),r=thickness(t)
      for(let i=0;i<=sides;i++){
        const k=j*(sides+1)+i,a=i*2*PI/sides
        v.fromBufferAttribute(pos,k).sub(c)
        const light=(.66+.38*v.y+.085*sin(23*t+4*a))*(.4+.6*smooth((c.y+3.25)/1.8))
        v.multiplyScalar(r*(1+.075*cos(3*a+9*t)+.033*sin(37*t))).add(c)
        pos.setXYZ(k,v.x,v.y,v.z)
        pigment.copy(warm).lerp(pale,Math.min(1,.27*order+.58*t))
          .lerp(tip,tracked?smooth((t-.27)/.19):0).multiplyScalar(light)
        colors.push(pigment.r,pigment.g,pigment.b)
      }
    }
    tube.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    tube.computeVertexNormals()
    // Taper bark-covered flares into the first section of each woody
    // root. Both the bark and the amber tissue meet along its centreline.
    if(!order&&points[0]!==budSeat){
      const out=path.getPointAt(.35).sub(points[0]).setY(0).normalize()
      const toe=Math.min(.76,(radius+.78)/path.getLength())
      const start=points[0].clone().addScaledVector(out,radius*.51).setY(2.56+.52*out.x)
      const shoulder=points[0].clone().addScaledVector(out,radius*.983).setY(.48)
      const bridge=new T.CatmullRomCurve3([start,shoulder,path.getPointAt(toe*.95),path.getPointAt(toe*1.14)])
      const flare=new T.TubeGeometry(bridge,24,1,14)
      const a=flare.getAttribute('position'),uv=flare.getAttribute('uv'),shade=[]
      for(let j=0;j<=24;j++){
        const t=j/24,c=bridge.getPointAt(t)
        const r=mix(radius*.286,thickness(toe)*.68,smooth((t-.31)/.68))*(.5+.5*smooth(t/.36))
        for(let i=0;i<=14;i++){
          const k=j*15+i,lobe=sin(i*6*PI/14+.6*t)
          v.fromBufferAttribute(a,k).sub(c).normalize()
          const light=(.76+.11*lobe+.18*v.y)*(.46+.54*smooth((c.y+.63)/.98))
          v.multiplyScalar(r*(1.05+.12*lobe)).add(c)
          a.setXYZ(k,v.x,v.y,v.z)
          uv.setXY(k,i/20,t*.53)
          shade.push(light,light,light)
        }
      }
      flare.setAttribute('color',new T.Float32BufferAttribute(shade,3))
      flare.computeVertexNormals()
      flares.push(flare)
    }
    if(tracked){
      const lateral=new T.Mesh(tube,main)
      lateral.name=points[0]===budSeat?'Root fork':'Established lateral root'
      network.add(lateral)
    }else (order===0?heavy:fibrous).push(tube)
    return {path,thickness}
  }
  function growFork(start:T.Vector3,a:number,length:number,width:number,order:number){
    const pts=[start]
    let heading=a
    const pitch=.04+rng()*.54
    for(let i=1;i<=5;i++){
      heading+=(rng()-.5)*.93
      const d=length/5
      const end=pts[i-1].clone().add(new V(d*cos(heading),d*(-pitch+.8*(rng()-.5)),d*sin(heading)))
      if(end.y<-windowBed.depth||Math.abs(end.x-windowBed.x)>windowBed.width/2||Math.abs(end.z)>windowBed.length/2)break
      pts.push(end)
    }
    if(pts.length<3)return
    const {path,thickness}=root(pts,width,.007,order)
    if(order>=3)return
    for(let i=0;i<2;i++){
      const t=.21+.37*i+.16*rng()
      growFork(path.getPointAt(t),a+(i%2?1:-1)*(.45+rng()),length*(.32+.46*rng()),
        Math.max(.012,thickness(t)*.52),order+1)
    }
  }
  function divide(branch:ReturnType<typeof root>,count:number){
    for(let i=0;i<count;i++){
      const t=.22+.74*(i+rng()*.8)/count
      const base=branch.path.getPointAt(t)
      if(Math.hypot(base.x,base.z)<1.24)continue
      const v=branch.path.getTangentAt(t)
      const a=Math.atan2(v.z,v.x)+(i%2?1:-1)*(.56+rng()*.95)
      growFork(base,a,1.35+rng()*2.17,Math.min(.122,.55*branch.thickness(t)),1)
    }
  }
  const collar=new V(trunkX,-.34,trunkZ)
  const r=p.origin.width*.5
  // The selected lateral passes through the shoot's base exactly.
  const lateral=root([collar,new V(3.62,-.61,-1.27),new V(2.52,-.84,-.83),
    new V(1.19,-1.02,-.25),budSeat,new V(-1.15,-1.09,-.18),
    new V(-2.65,-1.25,-.45),new V(-4.37,-1.47,-1.21),new V(-6.22,-1.85,-.95)],r*3.48,.027,0,true)
  divide(lateral,10)
  // Keep the area directly behind the young stem open.
  for(const [t,a] of [[.57,1.81],[.65,3.98],[.71,2.34],[.78,5.2]]){
    growFork(lateral.path.getPointAt(t),a,1.91,.075,1)
  }
  divide(root([budSeat,new V(-.47,-1.28,.87),new V(-.88,-1.43,1.16),
    new V(-.92,-1.64,1.84),new V(-2.78,-2,3.67)],r*1.22,.015,0,true),4)
  const routes=[[.49,3.7],[1.14,6.7],[1.72,7.61],[2.03,8.1],[3.79,6.85],[4.47,4.8],[5.2,4.94]]
  for(const [i,[a,reach]] of routes.entries()){
    const points=[collar]
    let bearing=a
    for(let j=1;j<=8;j++){
      const t=j/8
      bearing+=.107*(rng()-.5)
      const x=trunkX+reach*t*cos(bearing),z=trunkZ+reach*t*sin(bearing)
      if(Math.abs(x-windowBed.x)>windowBed.width/2||Math.abs(z)>windowBed.length/2)break
      points.push(new V(x,-.21-t*(1.73+.69*sin(i*6.87))+.17*sin(i+j*1.9),z))
    }
    if(points.length>2)divide(root(points,.39+.092*radius+rng()*.16,.028,0),7)
  }
  for(const [pieces,name] of [[flares,'Root flares'],[heavy,'Structural roots'],[fibrous,'Feeder roots']] as const){
    const mesh=new T.Mesh(mergeGeometries(pieces),pieces===flares?mat:main)
    mesh.castShadow=mesh.receiveShadow=pieces===flares
    mesh.name=name;network.add(mesh)
    pieces.forEach(g=>g.dispose())
  }
}

// One shoot persists through both views. The nodes behind the soil line
// are simply occluded when the ordinary ground returns.
export function rootSucker(p:Species,seed:number,bark?:ParentBark){
  const group=new T.Group(),shell=new T.Group(),section=new T.Group()
  const unit=p.origin.mm/1000,rng=randomSource(seed+593)
  group.scale.setScalar(unit)
  group.name='Root sucker'
  section.name='Soil cutaway'
  group.add(section)
  rootSystem(section,p,rng,parentBase(section,p,unit,bark))
  const soil=soilWindow(section,rng)
  // Soft light at the connection makes the one selected bud legible
  // against the darker roots. It recedes as the camera approaches.
  const glowCanvas=document.createElement('canvas')
  glowCanvas.width=glowCanvas.height=128
  const ctx=glowCanvas.getContext('2d')!
  const halo=ctx.createRadialGradient(64,64,0,64,64,64)
  halo.addColorStop(0,'rgba(228,255,196,.77)')
  halo.addColorStop(.21,'rgba(180,249,185,.36)')
  halo.addColorStop(.47,'rgba(107,220,217,.11)')
  halo.addColorStop(1,'rgba(85,204,214,0)')
  ctx.fillStyle=halo;ctx.fillRect(0,0,128,128)
  const bloom=new T.CanvasTexture(glowCanvas)
  const glow=new T.Sprite(new T.SpriteMaterial({map:bloom,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  glow.position.set(0,-.62,0)
  glow.renderOrder=6;glow.scale.set(3.2,3.2,1)
  soil.overlay.add(glow)
  const stemMat=new T.MeshStandardMaterial({color:'#9db449',roughness:.71})
  const fresh=new T.MeshStandardMaterial({color:'#b2cf57',roughness:.68})
  const skin=leafSurface(p,p.form==='blackwood'||p.form==='euphrates')
  const aspect=!skin.map.userData.leafAtlas?.58:p.form==='blackwood'?.57:p.form==='euphrates'?.26:p.leafWidth/p.leafLength
  const leaf=new T.MeshStandardMaterial({map:skin.map,normalMap:skin.normal,alphaTest:.39,
    color:'#cad57c',side:T.DoubleSide,roughness:.74})
  const stem=new T.Mesh(new T.CylinderGeometry(.035,.073,1,12,22).translate(0,.5,0),stemMat)
  stem.name='Connected shoot';stem.castShadow=true
  group.add(stem)
  const vertices=stem.geometry.getAttribute('position'),original=vertices.array.slice()
  const bud=new T.Group()
  bud.name='Root bud'
  group.add(bud)
  const point=new T.SphereGeometry(1,16,12)
  const a=point.getAttribute('position')
  for(let i=0;i<a.count;i++){
    const y=a.getY(i),r=.96-.46*y
    a.setXYZ(i,r*a.getX(i),y,r*a.getZ(i))
  }
  point.computeVertexNormals()
  for(let i=0;i<3;i++){
    const scale=new T.Mesh(point,fresh)
    scale.rotation.order='YXZ'
    scale.rotation.set(.19,i*2.4,0)
    scale.position.set(.03*sin(i*2.4),.03,.03*cos(i*2.4))
    scale.scale.set(.061,.17-.027*i,.069)
    bud.add(scale)
  }
  const leaves=Array.from({length:5},(_,i)=>{
    const g=new T.PlaneGeometry(aspect,1,8,18).translate(0,.5,0)
    const pos=g.getAttribute('position')
    for(let k=0;k<pos.count;k++){
      const x=pos.getX(k),y=pos.getY(k)
      pos.setZ(k,.39*Math.abs(x)+.15*y*y-.075*sin(y*PI)+x*.28*y)
    }
    g.computeVertexNormals()
    if(skin.map.userData.leafAtlas)leafTile(g,i%4)
    const blade=new T.Mesh(g,leaf)
    blade.name='Unfolding leaf';blade.castShadow=blade.receiveShadow=true
    blade.rotation.order='YXZ'
    group.add(blade)
    return blade
  })
  const light=new T.Color('#e9ffb8'),green=new T.Color('#b8ce72')
  function update(s:Specimen,foliage:boolean){
    const m=s.maturity,fade=parentOpacity(m)
    group.visible=m<.255;section.visible=fade>0
    if(!group.visible)return
    const emerge=smooth((m-.009)/.044),retire=1-smooth((m-.171)/.084)
    const y=-.378*(1-emerge)+s.seedling.extension/unit
    const close=smooth((m-.023)/.042)
    glow.material.opacity=.31*(1-close)
    soil.edgeLight.opacity=.132*(1-close)
    const bend=.12*sin(PI*emerge)+.075*sin(PI*s.seedling.rise)
    const lean=(t:number)=>bend*sin(PI*t)+.032*t*t*retire
    const at=(t:number)=>mix(-1,y,t)
    for(let i=0;i<vertices.count;i++){
      const t=original[i*3+1]
      vertices.setXYZ(i,original[i*3]*retire+lean(t),at(t),original[i*3+2]*retire)
    }
    vertices.needsUpdate=true
    stem.geometry.computeVertexNormals()
    stem.geometry.computeBoundingSphere()
    bud.position.set(lean(1),y,0)
    bud.scale.setScalar((1+.29*sin(PI*emerge))*(1-smooth((m-.089)/.047)))
    bud.visible=m<.136
    stemMat.emissive.copy(light).multiplyScalar((.61-.48*close)*fade)
    fresh.emissive.copy(light).multiplyScalar((.86-.62*close)*fade)
    leaf.emissive.copy(light).multiplyScalar((.63-.53*close)*fade)
    leaf.color.copy(green).lerp(light,fade)
    leaves.forEach((blade,i)=>{
      const phase=smooth((m-.054-i*.006)/.048)
      const length=mix(i<2?.69-i*.079:0,1.15-.097*i,phase)*retire
      const t=1-(.012+.047*(4-i))*smooth(m/.125)
      blade.visible=foliage&&length>0
      blade.position.set(lean(t),at(t),0)
      blade.rotation.set(.61+.16*(i%2)+phase*(.78-i*.117),i*2.7+1.42,.12*sin(5*i+phase))
      blade.scale.set(length*(1.57-.57*phase),length,length)
    })
  }
  function dispose(){
    const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>()
    group.traverse(o=>{
      if(o instanceof T.InstancedMesh)o.dispose()
      if(o instanceof T.Mesh){geometries.add(o.geometry);materials.add(o.material)}
    })
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose())
    glow.material.dispose();bloom.dispose()
    soil.map.dispose();skin.map.dispose();skin.normal?.dispose()
  }
  return {group,shell,section,update,dispose}
}
