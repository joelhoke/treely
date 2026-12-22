import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import type {Frame} from '../src/engine/fruitly/index.js'
import type {Study} from '../src/render/fruitly/specimen.js'
import type {Surfaces} from '../src/render/fruitly/surfaces.js'
import {grid} from '../src/render/fruitly/geometry.js'
import {contour,podAxis} from '../src/render/fruitly/morphology.js'

export type Direction=1|-1
type Shot={study:Study,frame:Frame,camera:T.PerspectiveCamera,target:T.Vector3}
const up=new T.Vector3(0,1,0)

// Match the two shots in units of camera distance. At every point in the
// turn their bearings differ by a quarter revolution, even when zoomed in.
function align(a:Shot,b:Shot,angle:number){
  const ratio=b.camera.position.distanceTo(b.target)/a.camera.position.distanceTo(a.target)
  return new T.Matrix4().makeTranslation(b.target)
    .multiply(new T.Matrix4().makeScale(ratio,ratio,ratio))
    .multiply(new T.Matrix4().makeRotationY(-angle))
    .multiply(new T.Matrix4().makeTranslation(a.target.clone().negate()))
}

// Build a temporary target in the mesh's own coordinates. Keep the original
// geometry and its pigment UVs intact for scrubbing, sectioning and export.
function target(mesh:T.Mesh,other:T.Mesh|T.Vector3,transform:T.Matrix4,quarter:number,sampled?:T.BufferGeometry){
  const original=mesh.geometry,geometry=new T.BufferGeometry().copy(original)
  const local=mesh.matrixWorld.clone().invert().multiply(transform)
  const {position,normal,uv}=original.attributes
  const p=position.clone(),n=normal.clone()
  if(other instanceof T.Mesh){
    local.multiply(other.matrixWorld)
    const to=sampled??other.geometry
    // Each skin latitude repeats its first point at the seam. Match the
    // facing longitude, otherwise the equator shrinks during the turn.
    const cols=quarter?Math.round(1/uv.getX(1)):0
    for(let i=0;i<p.count;i++){
      const col=i%(cols+1)
      const j=quarter?i-col+(col+cols+quarter*cols/4)%cols:i
      p.copyAt(i,to.attributes.position as T.BufferAttribute,j)
      n.copyAt(i,to.attributes.normal as T.BufferAttribute,j)
    }
    sampled?.dispose()
    p.applyMatrix4(local)
    n.applyNormalMatrix(new T.Matrix3().getNormalMatrix(local))
  }else{
    const point=other.applyMatrix4(local)
    for(let i=0;i<p.count;i++)p.setXYZ(i,point.x,point.y,point.z)
  }
  geometry.morphAttributes.position=[p]
  geometry.morphAttributes.normal=[n]
  geometry.boundingSphere=null
  mesh.geometry=geometry
  mesh.updateMorphTargets()
  return {
    weight(t:number){mesh.morphTargetInfluences![0]=t},
    dispose(){
      mesh.geometry=original
      mesh.morphTargetInfluences=mesh.morphTargetDictionary=undefined
      geometry.dispose()
    }
  }
}

// An intact pod can be one skin or several hinged walls with seeds
// inside. Only match walls that still meet. Exposed interiors, bristles
// and separate scales need independent silhouettes.
function closedPod({study,frame}:Shot){
  const anatomy=frame.h.v.profile?.anatomy
  if(anatomy!=='pods'&&anatomy!=='capsule')return
  const walls:T.Mesh[]=[]
  for(const o of study.head.children){
    if(!o.visible||o.name==='Seed coat group')continue
    if(!(o instanceof T.Mesh)||o.name!=='Valve'&&o.name!=='Skin')return
    walls.push(o)
  }
  return walls.length?walls:undefined
}

// A valve's UV wraps around its rim and comes back along the inner wall.
// Recover each vertex's longitude and depth within that wall, then sample
// the other fruit at the same height, a quarter turn around the axis.
function podTarget(mesh:T.Mesh,from:Frame,to:Frame,turn:number){
  const {position,uv}=mesh.geometry.attributes
  const cols=Math.round(1/uv.getX(1)),rows=position.count/(cols+1)-1
  const depth=from.h.v.profile!.depth
  return grid(cols,rows,(u,v)=>{
    const y=Math.sin((v-.5)*Math.PI)
    let angle=u*2*Math.PI,ratio=1
    if(mesh.name==='Valve'&&Math.abs(y)<1){
      const i=Math.round(v*rows)*(cols+1)+Math.round(u*cols)
      const cx=podAxis(from,y),x=position.getX(i)-cx,z=position.getZ(i)/depth
      angle=Math.atan2(z,x)
      const [outer,,back]=contour(from,angle,y,true)
      ratio=Math.hypot(x,z)/Math.hypot(outer-cx,back/depth)
    }
    const [x,b,z]=contour(to,angle+turn*Math.PI/2,y,true),cx=podAxis(to,y)
    return [cx+(x-cx)*ratio,b,z*ratio]
  },true)
}

// An extra leaf grows from the stalk. Calyx lobes and apple sepals
// emerge from their respective poles as the silhouette changes species.
function attachment(study:Study,name:string){
  if(name==='Leaf')return study.root.getWorldPosition(new T.Vector3())
  const skin=study.tissues[0].mesh,p=skin.geometry.attributes.position
  return skin.localToWorld(new T.Vector3().fromBufferAttribute(p,name.startsWith('Calyx')?p.count-1:0))
}

export function fruitMorph(a:Shot,b:Shot,direction:Direction){
  const ready=(s:Shot)=>s.frame.attached&&!s.frame.wilt&&!s.frame.releaseView&&!s.frame.opening&&
    s.frame.day>=s.frame.h.set&&!s.study.moveCut&&
    !s.study.head.children.some(m=>m instanceof T.Mesh&&m.geometry.hasAttribute('color'))
  if(!ready(a)||!ready(b))return
  const firstWalls=closedPod(a),secondWalls=closedPod(b)
  const skin=(s:Shot)=>s.study.tissues[0].mesh.geometry.attributes
  const simple=(s:Shot)=>s.study.tissues[0]?.mesh.name==='Skin'
  const sameGrid=simple(a)&&simple(b)&&skin(a).position.count===skin(b).position.count&&
    Math.round(1/skin(a).uv.getX(1))%4===0
  if(!sameGrid&&!(firstWalls&&secondWalls))return
  a.study.root.updateMatrixWorld(true);b.study.root.updateMatrixWorld(true)
  const forward=align(a,b,direction*Math.PI/2),back=forward.clone().invert()
  const old:ReturnType<typeof target>[]=[],next:ReturnType<typeof target>[]=[]
  const seeds:T.Object3D[]=[]
  if(!sameGrid&&firstWalls&&secondWalls){
    for(const x of firstWalls)old.push(target(x,secondWalls[0],back,0,podTarget(x,a.frame,b.frame,direction)))
    for(const y of secondWalls)next.push(target(y,firstWalls[0],forward,0,podTarget(y,b.frame,a.frame,-direction)))
    // The seeds are normally hidden by the closed valves. Keep them
    // inside when a wide pod narrows to the diameter of a slender one.
    for(const shot of [a,b])for(const o of shot.study.head.children){
      if(o.name==='Seed coat group'&&o.visible){seeds.push(o);o.visible=false}
    }
  }
  for(const name of ['Skin','Pedicel','Stalk scar','Leaf','Sepal','Calyx','Calyx lobe','Navel','Style','Stigma','Style scar']){
    if(!sameGrid&&name==='Skin')continue
    const first=a.study.root.getObjectsByProperty('name',name)
    const second=b.study.root.getObjectsByProperty('name',name)
    for(let i=0;i<Math.max(first.length,second.length);i++){
      const x=first[i],y=second[i]
      const match=x instanceof T.Mesh&&y instanceof T.Mesh&&x.geometry.attributes.position.count===y.geometry.attributes.position.count
      const shift=name==='Skin'?direction:0
      if(x instanceof T.Mesh)old.push(target(x,match?y:attachment(b.study,name),back,shift))
      if(y instanceof T.Mesh)next.push(target(y,match?x:attachment(a.study,name),forward,-shift))
    }
  }
  return {
    mix(t:number){for(const x of old)x.weight(t);for(const y of next)y.weight(1-t)},
    dispose(){
      for(const part of [...old,...next])part.dispose()
      for(const o of seeds)o.visible=true
    }
  }
}

function orbit(shot:Shot,angle:number){
  const c=shot.camera.clone()
  c.position.sub(shot.target).applyAxisAngle(up,angle).add(shot.target)
  c.lookAt(shot.target)
  return c
}

// Blend complete, depth-tested views. Blending individual transparent
// tissues would show the far side of each fruit through the cut face.
export class ModelTurn {
  private progress=0
  private texture:T.FramebufferTexture
  private material:T.ShaderMaterial
  private quad:FullScreenQuad
  private morph?:ReturnType<typeof fruitMorph>
  constructor(private gpu:T.WebGLRenderer,private direction:Direction,private previous?:Shot&{maps:Surfaces}){
    const {width,height}=gpu.domElement
    this.texture=new T.FramebufferTexture(width,height)
    // An interrupted turn or a shared canopy has only one live scene.
    // Start the next transition from exactly the last displayed frame.
    if(!previous)gpu.copyFramebufferToTexture(this.texture)
    this.material=new T.ShaderMaterial({
      uniforms:{image:{value:this.texture}},
      vertexShader:'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'uniform sampler2D image; varying vec2 v; void main(){gl_FragColor=texture2D(image,v);}',
      transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,
      blendSrc:T.ConstantAlphaFactor,blendDst:T.OneMinusConstantAlphaFactor
    })
    this.quad=new FullScreenQuad(this.material)
  }
  advance(dt:number){
    this.progress+=Math.min(.08,dt)/1.15
    return this.progress>=1
  }
  draw(current:Shot,render:(study:Study,camera:T.PerspectiveCamera,frame:Frame)=>void){
    const {gpu,previous}=this
    if(previous&&this.progress===0&&!this.morph)this.morph=fruitMorph(previous,current,this.direction)
    // Use Treely's split orbit and a shorter dissolve when the silhouettes
    // cannot coincide, particularly for two different section faces.
    const split=previous&&!this.morph
    const angle=this.direction*Math.PI/(split?4:2)
    const t=T.MathUtils.smoothstep(this.progress,0,1)
    const mix=T.MathUtils.smoothstep(this.progress,split?.28:.12,split?.72:.88)
    if(previous){
      this.morph?.mix(mix)
      if(mix<1){
        render(previous.study,orbit(previous,angle*t),previous.frame)
        if(!mix)return
        gpu.copyFramebufferToTexture(this.texture)
      }
    }
    render(current.study,orbit(current,angle*(t-1)),current.frame)
    if(mix<1){
      this.material.blendAlpha=1-mix
      gpu.autoClear=false
      this.quad.render(gpu)
      gpu.autoClear=true
    }
  }
  dispose(){
    this.morph?.dispose()
    this.previous?.study.dispose();this.previous?.maps.dispose()
    this.texture.dispose();this.material.dispose();this.quad.dispose()
  }
}
