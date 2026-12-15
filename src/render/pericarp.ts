import * as T from 'three'
import {clamp,mix,randomSource,smooth,type Species} from '../engine/index.js'

const ramp=(v:number,a:number,b:number)=>smooth((v-a)/(b-a))
const {sin,cos,PI}=Math
type Body=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>

// The hairs are separate instances. Store each ripe pose relative to the
// nearest vertex on the rind so seeks rebuild it from the same attachment.
function bindHairs(fruit:Body,skin:T.BufferAttribute){
  const hairs=fruit.getObjectByName('Rind hairs')??fruit.getObjectByName('Rind spines'),g=fruit.geometry
  if(!(hairs instanceof T.InstancedMesh)||!(g instanceof T.SphereGeometry))return
  const {widthSegments:w,heightSegments:h}=g.parameters,pos=g.getAttribute('position')
  const center=new T.Vector3(),root=new T.Vector3(),pose=new T.Matrix4(),shade=new T.Color()
  const anchors=Array.from({length:hairs.count},(_,i)=>{
    const local=new T.Matrix4()
    hairs.getMatrixAt(i,local)
    center.setFromMatrixPosition(local)
    const u=(Math.atan2(center.z,-center.x)/(2*PI)+1)%1
    const v=Math.acos(center.y/center.length())/PI
    const k=Math.round(v*h)*(w+1)+Math.round(u*w)
    local.setPosition(center.sub(root.fromBufferAttribute(pos,k)))
    return {k,local}
  })
  hairs.frustumCulled=false
  hairs.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return (slump:number)=>{
    const length=1-smooth((slump-.04)/.86)
    let count=0
    for(const {k,local} of anchors){
      const alpha=skin.getW(k),cut=fruit.material.alphaTest
      const size=length*smooth((alpha-cut)/(1-cut))
      if(size<=0)continue
      pose.makeScale(size,size*(1-.75*slump),size)
      pose.setPosition(root.fromBufferAttribute(pos,k)).multiply(local)
      hairs.setMatrixAt(count,pose)
      hairs.setColorAt(count++,shade.fromBufferAttribute(skin,k))
    }
    hairs.count=count
    hairs.visible=count>0
    hairs.instanceMatrix.needsUpdate=true
    if(hairs.instanceColor)hairs.instanceColor.needsUpdate=true
  }
}

/** The skin and pulp stay wrapped around the same seed. The visible front
 * erodes first so a section through the inside is legible. Hard coverings
 * part in sections instead of following the soft-fruit collapse. */
export function pericarp(fruit:Body,p:Species,seed:number){
  const f=p.form
  const hard=['durian','tamarind','lychee','macadamia','grandidier','cannonball','horse','cacao','brazil','pomegranate'].includes(f)
  const stone=['peach','cherry','olive','mango','dogwood'].includes(f)
  const sectors=f==='durian'?5:f==='cannonball'?4:f==='horse'?3:f==='pomegranate'?5:2
  const rnd=randomSource(seed+9801)
  const calyx=fruit.getObjectByName('Calyx')
  const g=fruit.geometry,pos=g.getAttribute('position')
  const count=pos.count
  const skin=new T.BufferAttribute(new Float32Array(count*4).fill(1),4)
  g.setAttribute('color',skin)
  fruit.material.vertexColors=true
  fruit.material.side=T.DoubleSide;fruit.material.alphaTest=.48
  fruit.frustumCulled=false
  const updateHairs=f==='rambutan'||f==='durian'?bindHairs(fruit,skin):undefined
  // A pulp layer just under the skin exposes the seed cavity progressively.
  const lining=g.clone()
  const tissue=new T.Mesh(lining,new T.MeshStandardMaterial({side:T.DoubleSide,
    vertexColors:true,roughness:.83,alphaTest:.48,color:
      f==='cannonball'?'#cbe0cd':hard?'#d5b37c':f==='avocado'?'#c6d779':stone||f==='orange'?'#ffb754':'#edd59e'}))
  tissue.name='Inner fruit wall';tissue.frustumCulled=false;fruit.add(tissue)
  const inside=lining.getAttribute('position'),flesh=lining.getAttribute('color')
  const companions=new T.Group()
  companions.name='Companion seeds'
  fruit.add(companions)
  const many=f==='grandidier'||f==='cannonball'||f==='pomegranate'||f==='cacao',pod=f==='brazil'
  const n=f==='breadfruit'?14:f==='durian'?7:f==='tamarind'||f==='starfruit'||f==='persimmon'?4:many?56:pod?8:f==='coffee'?1:f==='apple'||f==='pear'?5:f==='orange'?4:0
  const kernel=new T.SphereGeometry(1,12,9)
  const coat=new T.MeshStandardMaterial({color:f==='pomegranate'?'#c52928':f==='coffee'?'#a6ab79':f==='cacao'||f==='orange'?'#fff2cf':'#603821',roughness:many?.31:.66})
  const radius=f==='breadfruit'?.057:f==='durian'?.086:f==='tamarind'?.234:many?.055:pod?.095:f==='coffee'?.17:.038
  for(let i=0;i<n;i++){
    const item=new T.Mesh(kernel,coat)
    const a=i*2.4,rad=f==='breadfruit'||f==='durian'?.226:f==='coffee'?.225:many?.22+rnd()*.115:pod?.268:.105
    item.position.set(cos(a)*rad,many||f==='breadfruit'||f==='durian'?(i/n-.5)*.54:0,sin(a)*rad)
    if(f==='tamarind'){
      const y=(i<2?i-2:i-1)*.159
      item.position.set(.46*(1-4*y*y),y,0)
    }
    const r=radius
    item.scale.set(r,r*(f==='tamarind'?.24:f==='coffee'?1.38:1.54),r*.81)
    item.rotation.set(.22*sin(a),-a,.22*cos(a))
    companions.add(item)
  }
  const prior=companions.children.map(c=>c.position.clone())
  const tint=new T.Color(),old=new T.Color('#745337'),bruise=new T.Color('#5b3924')
  const baked=Array.from({length:count},(_,i)=>{
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const a=Math.atan2(x,z),seam=Math.abs(sin(a*sectors*.5))
    const patch=.39*sin(13*x+3*z)*cos(y*14+5*z)+.12*sin(36*z+16*y)+.042*sin(x*66+y*46)
    const front=.5+z*.7+y*.32
    const time=hard?.13+.12*(1-front)+.03*patch:.25+.49*(1-front)+.21*patch
    return {x,y,z,a,seam,patch,time,blush:f==='peach'?clamp(.47+.64*x+.32*y+.11*patch):0}
  })
  const blushColor=new T.Color('#ed5250')
  let last=-1
  function update(e:number){
    if(last===e)return
    last=e
    const slump=ramp(e,.14,.75)
    const opening=f==='cannonball'?ramp(e,.01,.22):ramp(e,.12,.64)
    const tilt=hard?opening:slump
    const cavity=hard?.934:.89
    if(calyx)calyx.visible=e<.14
    const cap=fruit.getObjectByName('Persistent calyx')
    if(cap)cap.visible=e<.29
    tissue.visible=e>0&&e<.93
    companions.visible=e>.06&&e<.92
    companions.children.forEach((item,i)=>{
      const where=prior[i]
      item.position.copy(where)
      item.position.x*=1+tilt*.69
      item.position.z*=1+tilt*.53
      const r=radius*(1-ramp(e,.74,.93))
      const settled=ramp(e,.28+.015*sin(i),.59+.031*cos(i))
      const surface=['apple','orange','brazil'].includes(f)?.426:.49
      item.position.y=mix(where.y,-surface+r*.77,settled)
      item.rotation.x=mix(.22*sin(i*2.4),PI/2,settled)
      item.rotation.z=.22*cos(i*2.4)*(1-settled)
      item.scale.set(r,r*(f==='tamarind'?.24:f==='coffee'?1.38:1.54),r*.81)
    })
    for(let i=0;i<count;i++){
      const {x,y,z,a,seam,patch,time,blush}=baked[i]
      const exposed=ramp(e,time,time+.23)
      const dry=ramp(e,.12+.19*patch,.55+.19*patch)
      const fold=hard?opening:slump*(.88+.13*patch)
      const stretch=hard?1+fold*(.47+.84*(.5+y)):1+fold*(.09+.14*patch)
      const px=x*stretch+fold*.022*sin(22*a)
      const pz=z*stretch+fold*.03*cos(17*a)
      const py=mix(y,-.48+(hard?.18:.082)*(.5+y)+.043*patch,fold)
      pos.setXYZ(i,px,py,pz)
      inside.setXYZ(i,px*cavity,(py+.5)*cavity-.5,pz*cavity)
      tint.setScalar(1).lerp(blushColor,blush).lerp(bruise,dry*(hard?.34:.88))
      tint.multiplyScalar(1+patch*.4*dry)
      const seamOpen=hard?ramp(e,time,time+.09)*(1-ramp(seam,0,opening*(.28+.42*(y+.5))+.029)):0
      const end=hard?ramp(e,.69+.09*patch+.11*(.5-y),.91+.055*patch):ramp(e,.73+.12*patch,.9+.08*patch)
      const loss=Math.max(seamOpen,end)
      skin.setXYZW(i,tint.r,tint.g,tint.b,1-Math.max(loss,hard?0:exposed*.79))
      tint.setScalar(1).lerp(old,dry*.71)
      flesh.setXYZW(i,tint.r,tint.g,tint.b,1-Math.max(loss,hard?0:exposed*.568))
    }
    updateHairs?.(slump)
    skin.needsUpdate=pos.needsUpdate=flesh.needsUpdate=inside.needsUpdate=true
    g.computeVertexNormals()
    if(tissue.visible)lining.computeVertexNormals()
  }
  update(0)
  return {update,hard,dispose(){
    kernel.dispose();coat.dispose();lining.dispose();tissue.material.dispose()
  }}
}
