import {fruitTraits} from '../engine/fruitly/collection.js'
import * as T from 'three'
import {supportSurface} from './impact.js'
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
  const feeding=fruitTraits[f]?.fate==='tree'
  const hard=fruitTraits[f]?.anatomy==='husk'||['durian','tamarind','lychee','macadamia','grandidier','cannonball','horse','cacao','brazil','pomegranate'].includes(f)
  const stone=fruitTraits[f]?.anatomy==='stone'||['peach','cherry','olive','mango','dogwood'].includes(f)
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
      feeding?fruitTraits[f]!.flesh:f==='cannonball'?'#cbe0cd':hard?'#d5b37c':f==='avocado'?'#c6d779':stone||f==='orange'?'#ffb754':'#edd59e'}))
  tissue.name='Inner fruit wall';tissue.frustumCulled=false;fruit.add(tissue)
  // Three's standard depth material tests texture alpha only. The holes
  // in both walls come from the fourth vertex-colour component.
  const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,vertexColors:true})
  depth.onBeforeCompile=shader=>{
    shader.vertexShader='varying float wallAlpha;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nwallAlpha=color.a;')
    shader.fragmentShader='varying float wallAlpha;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',
      'diffuseColor.a*=wallAlpha;\n#include <alphatest_fragment>')
  }
  fruit.customDepthMaterial=tissue.customDepthMaterial=depth
  const inside=lining.getAttribute('position'),flesh=lining.getAttribute('color')
  const companions=new T.Group()
  companions.name='Companion seeds'
  if(!feeding)fruit.add(companions)
  const many=f==='grandidier'||f==='cannonball'||f==='pomegranate'||f==='cacao',pod=f==='brazil'
  const n=f==='breadfruit'?14:f==='durian'?7:f==='tamarind'||f==='starfruit'||f==='persimmon'?4:many?56:pod?8:f==='coffee'?1:f==='apple'||f==='pear'?5:f==='orange'?4:0
  const kernel=new T.SphereGeometry(1,16,12)
  const pip=kernel.getAttribute('position')
  for(let i=0;i<pip.count;i++){
    const x=pip.getX(i),y=pip.getY(i),z=pip.getZ(i)
    const taper=1-(f==='cacao'?.12:.38)*y
    const furrow=.21*Math.exp(-65*x*x)
    pip.setXYZ(i,x*taper+.13*y*y,y,z*(.88-furrow)*taper)
  }
  kernel.computeVertexNormals()
  const coat=new T.MeshStandardMaterial({color:f==='pomegranate'?'#c52928':f==='coffee'?'#a6ab79':f==='cacao'||f==='orange'?'#fff2cf':'#603821',roughness:many?.31:.66})
  const radius=f==='breadfruit'?.057:f==='durian'?.086:f==='tamarind'?.234:many?.055:pod?.095:f==='coffee'?.17:.038
  // Freed pips and scraps move in ground coordinates. Cancel the parent's
  // tilt and anisotropic scale so a fallen pod cannot rotate the floor.
  const flake=new T.DodecahedronGeometry(1,0)
  const rind=new T.MeshStandardMaterial({color:hard?'#7e5537':'#a77139',roughness:.94})
  const floorOf=[kernel,flake].map(g=>supportSurface(new T.Mesh(g,coat)))
  companions.matrixAutoUpdate=false
  const surface=new T.Vector3()
  const scatter=Array.from({length:feeding?0:n+(hard?7:11)},(_,i)=>{
    const chip=i>=n,angle=i*2.39996+.23*rnd()
    const item=new T.Mesh(chip?flake:kernel,chip?rind:coat)
    item.name=chip?'Fruit wall fragment':'Companion seed'
    item.castShadow=item.receiveShadow=true
    companions.add(item)
    const radial=chip?.37:f==='breadfruit'||f==='durian'||f==='coffee'?.225:many?.142+rnd()*.066:pod?.268:.105
    const origin=new T.Vector3(cos(angle)*radial,!chip&&(many||f==='breadfruit'||f==='durian')?(i/n-.5)*.54:0,sin(angle)*radial)
    // A scrap peels off the collapsing wall, which may already be well
    // below the surface of the ripe fruit at its release time.
    let vertex=-1,nearest=Infinity
    if(chip)for(let j=0;j<count;j++){
      const d=surface.fromBufferAttribute(pos,j).distanceToSquared(origin)
      if(d<nearest){nearest=d;vertex=j}
    }
    if(f==='tamarind'&&!chip){
      const y=(i<2?i-2:i-1)*.159
      origin.set(.46*(1-4*y*y),y,0)
    }
    const r=chip?.031+.052*rnd():radius*(.89+.18*rnd())
    const shape=chip?new T.Vector3(1,.16+.2*rnd(),.41+.42*rnd()):
      new T.Vector3(1,f==='tamarind'?.48:f==='coffee'?1.38:1.54,.78)
    const start=(chip?.31:.21)+rnd()*.24
    return {item,origin,vertex,shape:shape.multiplyScalar(r),angle,chip,start,duration:.103+.115*rnd(),
      range:.32+.51*rnd(),spin:(rnd()-.5)*4.1,retire:.7+.08*rnd()}
  })
  const vertical=new T.Vector3(),normal=new T.Vector3(),inverse=new T.Quaternion()
  function debris(e:number,slump:number){
    companions.visible=e>.12&&e<.94
    if(!companions.visible)return
    fruit.updateMatrix()
    companions.matrix.copy(fruit.matrix).invert()
    companions.matrixWorldNeedsUpdate=true
    const width=fruit.scale.x
    for(const {item,origin,vertex,shape,angle,chip,start,duration,range,spin,retire} of scatter){
      const t=clamp((e-start)/duration),roll=1-(1-t)**2
      const life=(1-ramp(e,retire,retire+.15))*(chip?ramp(e,start-.04,start+.02):ramp(e,.12,.2))
      item.visible=life>0
      if(!item.visible)continue
      item.scale.copy(shape).multiplyScalar(width*life)
      item.rotation.set(chip?.38*(1-t):mix(.22*sin(angle),PI/2,roll),-angle+spin*roll,.28*cos(angle)*(1-t)+.19*sin(t*12)*(1-t),'YXZ')
      const floor=floorOf[+chip](item.quaternion,item.scale)
      item.position.copy(origin).applyMatrix4(fruit.matrix)
      item.position.y=mix(item.position.y,floor,slump)
      if(chip)item.position.lerp(surface.fromBufferAttribute(pos,vertex).applyMatrix4(fruit.matrix),1-roll)
      item.position.x+=width*range*roll*cos(angle)
      item.position.z+=width*range*roll*sin(angle)
      const hop=Math.max(0,sin((t-.61)*PI/.39))*(1-t)*width*.24
      item.position.y=mix(Math.max(floor,item.position.y),floor,clamp(t/.61)**2)+hop
    }
  }
  const tint=new T.Color(),old=new T.Color('#745337'),bruise=new T.Color('#5b3924')
  function point(x:number,y:number,z:number,peach=false){
    const a=Math.atan2(x,z),seam=Math.abs(sin(a*sectors*.5))
    const patch=.39*sin(13*x+3*z)*cos(y*14+5*z)+.12*sin(36*z+16*y)+.042*sin(x*66+y*46)
    const front=.5+z*.7+y*.32
    const time=hard?.13+.12*(1-front)+.03*patch:.25+.49*(1-front)+.21*patch
    return {x,y,z,a,seam,patch,time,blush:peach?clamp(.47+.64*x+.32*y+.11*patch):0}
  }
  // The detailed shell already carries its own cultivar markings.
  const baked=Array.from({length:count},(_,i)=>point(pos.getX(i),pos.getY(i),pos.getZ(i),f==='peach'))
  const blushColor=new T.Color('#ed5250')
  // Both the atlas shell and a detailed bitten shell use the same decay
  // field. Compute it in the final pose so the collapsed wall rests on soil.
  function collapse(e:number,rotation:T.Quaternion,center:number,damage=0,spot?:T.Vector3){
    const opening=f==='cannonball'?ramp(e,.01,.22):ramp(e,.12,.64)
    // Local normal gives height in metres. Its inverse-scale counterpart
    // converts a vertical collapse in metres back into the rind frame.
    vertical.set(0,1,0).applyQuaternion(inverse.copy(rotation).invert())
    normal.copy(vertical).multiply(fruit.scale)
    vertical.divide(fruit.scale)
    const width=fruit.scale.x
    return ({x,y,z,a,seam,patch,time,blush}:ReturnType<typeof point>)=>{
      const bruiseAt=spot&&!hard?damage*Math.exp(-8*((x-spot.x)**2+(y-spot.y)**2+(z-spot.z)**2))*(1+.27*patch):0
      const exposed=ramp(e,time-.13*bruiseAt,time+.22-.13*bruiseAt)
      const dry=ramp(e,.12+.19*patch,.55+.19*patch)
      const fold=hard?opening:ramp(e,.11+.10*patch,.73+.13*patch)
      const stretch=hard?1+fold*(.24+.57*(.5+y)):1+fold*(.12+.15*patch)
      const dent=1-.071*bruiseAt
      const px=x*stretch*dent+fold*.022*sin(22*a)
      const pz=z*stretch*dent+fold*.03*cos(17*a)
      const py=y*dent
      const height=center+normal.x*px+normal.y*py+normal.z*pz
      const target=width*(.011+(hard?.19:.069)*(.5+y)+.043*patch+.014*sin(8*a))
      const sink=fold===0?0:height-Math.max(0,mix(height,target,fold))
      const dx=px-vertical.x*sink,dy=py-vertical.y*sink,dz=pz-vertical.z*sink
      tint.setScalar(1).lerp(blushColor,blush).lerp(bruise,clamp(dry*(hard?.34:.88)+bruiseAt*.88))
      tint.multiplyScalar(1+patch*.4*dry)
      const seamOpen=hard?ramp(e,time,time+.09)*(1-ramp(seam,0,opening*(.28+.42*(y+.5))+.029)):0
      const end=hard?ramp(e,.69+.09*patch+.11*(.5-y),.91+.055*patch):ramp(e,.73+.12*patch,.9+.08*patch)
      const loss=Math.max(seamOpen,end)
      return {dx,dy,dz,fold,dry,loss,exposed}
    }
  }
  let last=-1,previousDamage=-1
  function update(e:number,damage=0,spot?:T.Vector3){
    if(last===e&&previousDamage===damage)return
    last=e;previousDamage=damage
    const slump=ramp(e,.14,.75)
    const cavity=hard?.934:.89
    if(calyx)calyx.visible=e<.14
    const cap=fruit.getObjectByName('Persistent calyx')
    if(cap)cap.visible=e<.29
    tissue.visible=e>0&&e<.93
    if(feeding){
      // Remove successive patches without pulling a hanging fruit down
      // to the ground. The inner wall follows the skin a little later.
      for(let i=0;i<count;i++){
        const {x,y,z,time}=baked[i]
        inside.setXYZ(i,x*cavity,y*cavity,z*cavity)
        const start=clamp((time-.08)*.96)*.83
        skin.setW(i,1-ramp(e,start,start+.14))
        flesh.setW(i,1-ramp(e,start+.07,start+.21))
      }
      skin.needsUpdate=flesh.needsUpdate=inside.needsUpdate=true
      return
    }
    const center=spot?fruit.position.y:.5
    const deform=collapse(e,fruit.quaternion,center,damage,spot)
    for(let i=0;i<count;i++){
      const {dx,dy,dz,fold,dry,loss,exposed}=deform(baked[i])
      pos.setXYZ(i,dx,dy,dz)
      const low=(1-cavity)*center*fold
      inside.setXYZ(i,dx*cavity-vertical.x*low,dy*cavity-vertical.y*low,dz*cavity-vertical.z*low)
      skin.setXYZW(i,tint.r,tint.g,tint.b,1-Math.max(loss,hard?0:exposed*.79))
      tint.setScalar(1).lerp(old,dry*.71)
      flesh.setXYZW(i,tint.r,tint.g,tint.b,1-Math.max(loss,hard?0:exposed*.568))
    }
    debris(e,slump)
    updateHairs?.(slump)
    skin.needsUpdate=pos.needsUpdate=flesh.needsUpdate=inside.needsUpdate=true
    g.computeVertexNormals()
    if(tissue.visible)lining.computeVertexNormals()
  }
  // Each release pose owns a private pair of meshes. The two materials
  // meet along the same cut and share positions. Deform those positions
  // just once, including on redraws of a paused frame.
  function weatherRemains(head:T.Group,rotation:T.Quaternion,e:number,active:Set<T.Object3D>,seeds:Set<T.Object3D>){
    const rind=head.getObjectByName('Skin') as Body|undefined
    const pulp=(head.getObjectByName('Bite')??head.getObjectByName('Split edge')) as Body|undefined
    if(!rind||!pulp||e<=0||rind.customDepthMaterial===depth)return
    const vertices=rind.geometry.attributes.position
    const deform=collapse(e,rotation,fruit.position.y)
    function paint(mesh:Body){
      const source=mesh.geometry.attributes.color
      const target=new T.BufferAttribute(new Float32Array(vertices.count*4),4)
      mesh.geometry.setAttribute('color',target)
      mesh.material.vertexColors=true;mesh.material.side=T.DoubleSide;mesh.material.alphaTest=.48
      mesh.customDepthMaterial=depth
      return (i:number,alpha:number)=>{
        target.setXYZW(i,tint.r*(source?.getX(i)??1),tint.g*(source?.getY(i)??1),tint.b*(source?.getZ(i)??1),alpha)
      }
    }
    const paintRind=paint(rind),paintPulp=paint(pulp)
    for(let i=0;i<vertices.count;i++){
      const v=point(vertices.getX(i),vertices.getY(i),vertices.getZ(i))
      const {dx,dy,dz,dry,exposed,loss}=deform(v)
      vertices.setXYZ(i,dx,dy,dz)
      const alpha=1-Math.max(loss,hard?0:exposed*.72)
      paintRind(i,alpha)
      tint.setScalar(1).lerp(old,dry*.83)
      paintPulp(i,alpha)
    }
    for(const mesh of [rind,pulp]){
      mesh.geometry.computeVertexNormals()
      mesh.geometry.boundingSphere=null
    }
    // The tracked pip belongs to the camera. Its neighbours leave their
    // actual chambers as the core gives way, without a second set of seeds.
    let i=0
    const offset=new T.Vector3(),roll=new T.Vector3()
    for(const part of head.children){
      if(!part.visible||part===rind||part===pulp||active.has(part)&&part.name!=='Aril')continue
      const seed=seeds.has(part)
      const t=seed?ramp(e,.17+.1*sin(i*9),.68):ramp(e,.03,.46)
      const size=1-(seed?ramp(e,.65,.92):t)
      part.scale.multiplyScalar(size)
      part.visible=size>0
      if(!part.visible)continue
      offset.copy(part.position).divide(rind.scale)
      if(seed){
        const a=i++*2.399963+seedPhase
        roll.set(cos(a),0,sin(a)).applyQuaternion(inverse).divide(fruit.scale)
        offset.addScaledVector(roll,t*fruit.scale.x*(.42+.19*sin(i*13)))
      }
      const height=fruit.position.y+normal.dot(offset)
      const floor=seed?.031*fruit.scale.x*size:0
      offset.addScaledVector(vertical,(floor-height)*t)
      part.position.copy(offset).multiply(rind.scale)
    }
  }
  const seedPhase=seed*.137
  update(0)
  return {update,weatherRemains,hard,dispose(){
    flake.dispose();rind.dispose();depth.dispose();kernel.dispose();coat.dispose();lining.dispose();tissue.material.dispose()
  }}
}
