import * as T from 'three'
import {smooth} from '../engine/index.js'

// Camera, excavation and trunk are measured in multiples of bud depth.
// The new stem stays fixed at x=z=0 while the parent occupies the far bank.
export const collar={x:5.48,z:-1.63}
export const windowBed={x:1,z:0,width:14.6,length:11.6,depth:3.4}
export const parentOpacity=(m:number)=>1-smooth((m-.071)/.031)

// Clip in world metres, independently of the habitat terrain scale or case
// width. A zero uniform closes the window for the clean pass of the dissolve.
export function cutGround(mat:T.Material,unit:T.IUniform<number>){
  const prepare=mat.onBeforeCompile,key=mat.customProgramCacheKey()
  mat.customProgramCacheKey=()=>key+'-soil-window'
  mat.onBeforeCompile=(shader,gpu)=>{
    prepare.call(mat,shader,gpu)
    shader.uniforms.budDepth=unit
    shader.vertexShader='varying vec2 soilPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vec4 soilPos=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        soilPos=instanceMatrix*soilPos;
      #endif
      soilPoint=(modelMatrix*soilPos).xz;
    `)
    const {x,z,width,length}=windowBed
    shader.fragmentShader='varying vec2 soilPoint; uniform float budDepth;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
      #include <clipping_planes_fragment>
      if(budDepth>0. && all(lessThan(abs(soilPoint/budDepth-vec2(${x},${z})),vec2(${width/2},${length/2}))))discard;
    `)
  }
}

// The sides of the excavation sit behind the roots. Their pigment is baked
// locally so it still reads in shade and travels with an early-stage GLB.
export function soilWindow(group:T.Group,rng:()=>number){
  const {x,z,width:w,length:d,depth:h}=windowBed
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const c=canvas.getContext('2d')!
  c.fillStyle='#37261b';c.fillRect(0,0,512,512)
  for(let i=0;i<42000;i++){
    const u=rng()*512,v=rng()*512,r=i<320?6+rng()*19:.45+3.3*rng()**4
    c.fillStyle=i<320?(i%3?'#1d130e29':'#ce9c5e35'):i%4?'#150f0b44':'#dfa87477'
    c.fillRect(u,v,r,r*.71)
  }
  for(let i=0;i<250;i++){
    const u=rng()*512,v=rng()*512,r=1+5*rng()**2
    c.beginPath();c.ellipse(u,v,r,r*(.41+.44*rng()),rng()*3.14,0,Math.PI*2)
    c.fillStyle=i%3?'#19141088':'#a97f4c93';c.fill()
    c.strokeStyle='#e6b98e36';c.lineWidth=.45;c.stroke()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const walls=new T.BoxGeometry(w+.012,h+.018,d+.012)
  // The top is open even in exported models, which do not run shaders.
  const top=walls.groups[2],indices=walls.index!.array
  walls.setIndex([...indices.slice(0,top.start),...indices.slice(top.start+top.count)])
  walls.clearGroups()
  const soil=new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:1})
  soil.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight=diffuseColor.rgb;\n #include <opaque_fragment>')
  }
  const earth=new T.Mesh(walls,soil)
  earth.name='Soil profile'
  earth.position.set(x,-h/2,z)
  group.add(earth)
  // Partially buried gravel gives the section a visible floor, distinct
  // from the nearer plane of the transparent cover.
  const gravel=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),
    new T.MeshStandardMaterial({roughness:1}),260)
  gravel.name='Soil minerals'
  const stone=new T.Object3D()
  for(let i=0;i<gravel.count;i++){
    const r=.05+.21*rng()**3
    stone.position.set(x+(w-.68)*(rng()-.5),-h+r*.08,z+(d-.68)*(rng()-.5))
    stone.rotation.set(.52*rng(),6.283*rng(),.53*rng())
    stone.scale.set(r*1.29,r*(.45+.47*rng()),r)
    stone.updateMatrix()
    gravel.setMatrixAt(i,stone.matrix)
    gravel.setColorAt(i,new T.Color(i%3?'#644c38':'#352c21').multiplyScalar(.28+.57*rng()))
  }
  group.add(gravel)
  // Glancing highlights in a thin transparent sheet. The optical edges
  // follow the aperture exactly, even on a steep orbit.
  const overlay=new T.Group()
  overlay.name='X-ray overlay'
  group.add(overlay)
  const glass=new T.MeshBasicMaterial({color:'#688d95',transparent:true,opacity:.036,depthWrite:false})
  const pane=new T.Mesh(new T.PlaneGeometry(w,d).rotateX(-Math.PI/2),glass)
  pane.name='X-ray window'
  pane.renderOrder=3
  pane.position.set(x,.003,z)
  overlay.add(pane)
  // Front faces trace the volume through the intact soil on the near
  // side. View-dependent culling keeps the far edges behind the trunk.
  const edgeLight=new T.MeshBasicMaterial({color:'#78c7d9',transparent:true,depthTest:false,depthWrite:false,opacity:.15})
  edgeLight.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 sideUv;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n sideUv=uv;')
    shader.fragmentShader='varying vec2 sideUv;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      vec2 edge=min(sideUv,1.-sideUv);
      float d=min(edge.x*4.,edge.y);
      diffuseColor.a*=.21+1.42*exp(-d*20.)+2.8*exp(-d*226.);
    `)
  }
  // Leave both horizontal faces open so no blended face obscures the shoot.
  const sides=new T.BoxGeometry(w,h,d)
  const index=sides.index!
  const wallsOnly=sides.groups.filter(g=>g.materialIndex!==2&&g.materialIndex!==3)
  sides.setIndex(wallsOnly.flatMap(g=>Array.from(index.array.slice(g.start,g.start+g.count))))
  sides.clearGroups()
  const volume=new T.Mesh(sides,edgeLight)
  volume.name='Section depth'
  volume.position.set(x,-h/2,z);volume.renderOrder=4
  overlay.add(volume)
  const frame=new T.Group()
  frame.position.set(x,.024,z)
  frame.name='Window rim'
  overlay.add(frame)
  const shine=new T.MeshBasicMaterial({color:'#b1edf8',transparent:true,opacity:.76,depthWrite:false})
  const tint=new T.MeshBasicMaterial({color:'#5ac9ea',transparent:true,opacity:.21,depthWrite:false})
  function edge(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material){
    const bar=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
    bar.position.set(x,y,z);bar.renderOrder=4;frame.add(bar)
  }
  for(const side of [-1,1]){
    for(const [b,m] of [[.022,shine],[.095,tint]] as const){
      edge(side*w/2,0,0,b,b,d+b,m)
      edge(0,0,side*d/2,w,b,b,m)
    }
    for(const end of [-1,1])edge(side*w/2,-h/2,end*d/2,.032,h,.032,tint)
    edge(side*w/2,-h+.045,0,.043,.039,d,tint)
    edge(0,-h+.045,side*d/2,w,.039,.043,tint)
  }
  return {map,edgeLight,overlay}
}
