import * as T from 'three'
import {coneDirection,fruitTraits} from '../engine/fruitly/collection.js'
import {needleSpray} from './fruitly/needleSpray.js'
import {reproductiveAttachment} from '../engine/dispersal.js'
import {hasFlight,smooth,fruitDevelopment,type BloomRenewal,type Specimen} from '../engine/index.js'
import {fruitGeometry,dressFruit,organTextures,thinSurface,type OrganTextures} from './fruit.js'
import {woodPoint} from './attachment.js'
import {leafTile,type LeafSurface} from './textures.js'
import {flowerStudy} from './flower.js'
import {pericarp} from './pericarp.js'
import {supportSurface} from './impact.js'
import {travelerSeat} from './traveler.js'
import type {Study} from './fruitly/specimen.js'
import type {germination} from './germination.js'
const V=T.Vector3,pi=Math.PI

/** A detailed specimen in millimetres, with its origin at the live socket. */
export interface ShootFruit {
  root:T.Group
  head:T.Group
  freed?:Study['freed']
  span:number
  socketDiameter:number
  center:()=>T.Vector3
  updateCut:()=>void
}

/** The tree owns this node throughout growth, inspection and replay. */
export function makeOrgan(sprout:ReturnType<typeof germination>,foliage:LeafSurface|null,s:Specimen,bark:T.Texture|null=null,shared?:OrganTextures){
  const p=s.model.species,o=p.origin,L=o.mm/1000,form:string=p.form
  const assets=shared??organTextures(form,p.treeVariety)
  const seed=s.model.sample({maturity:0,season:s.season})
  const timing=reproductiveAttachment(s)
  const {site,size,carrier,wing,clearance,releaseHeight}=timing
  const base=new V(...site.point)
  const prop=o.route==='propagule',pine=form==='pine'
  const group=new T.Group(),borne=new T.Group(),unit=new T.Group()
  group.add(borne,unit)
  sprout.update(seed,true)
  const shell=sprout.shell.clone()
  sprout.group.visible=false
  const rest=shell.quaternion.clone()
  const centroid=new V(-.5,0,0)
  const end=centroid.clone().applyQuaternion(rest).add(shell.position).multiplyScalar(L)
  shell.position.set(.5*L,0,0);shell.quaternion.identity();shell.scale.setScalar(L)
  if(hasFlight(o)||o.deposited)unit.add(shell)
  // These fruits leave with their wall intact. Grow the actual released
  // surface from the flower, using the dry-fruit mesh only for its pose.
  const intact=o.kind==='twin'||o.kind==='float'
  const wings=shell.children.filter(child=>child.name==='Long calyx wing')
    .map(child=>({child,scale:child.scale.clone()}))
  // A replay can begin in any season. Sample the full calyx before
  // ripening changes its scale on the attached unit.
  const ripeWings=wings.length?supportSurface(unit):undefined
  const coat=intact?shell.children[0] as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>:null
  const coatColor=coat?.material.color.clone(),unripe=new T.Color('#79a33a')
  if(coat)coat.material=coat.material.clone()
  function ripen(ripe:number){
    if(coat)coat.material.color.copy(unripe).lerp(coatColor!,ripe)
    for(const {child,scale} of wings)child.scale.copy(scale).multiplyScalar(.04+.96*ripe)
  }
  const items:T.Mesh[]=[]
  function part(parent:T.Group,g:T.BufferGeometry,color:string){
    const item=new T.Mesh(g,new T.MeshStandardMaterial({color,roughness:.73}))
    parent.add(item);items.push(item);return item
  }
  const fruit=carrier?part(group,fruitGeometry(carrier.kind,true,form,false,p.treeVariety),carrier.fruitColor):null

  if(fruit){
    fruit.name='Falling fruit'
    fruit.geometry.computeBoundingSphere()
    dressFruit(fruit.material,form,assets)
  }
  const start=base.clone()
  // Continue outward as well as forward so the twig has a natural
  // lateral run in the macro view. Cacao stays close to its trunk.
  if(p.display?.site!=='stem')start.x+=.72*clearance
  start.z+=clearance
  // Carry the open valves beyond the other capsules on the same stem.
  if(form==='traveler')start.z+=1.76*p.display!.fruitLength
  start.y=releaseHeight
  // The tip enters the socket, including the cherry's recessed stem end.
  const insertion=form==='orange'?.478*size:carrier?.kind==='round'?.385*size:form==='cherry'?.408*size:carrier?.47*size:.445*L
  const joint=start.clone().add(new V(0,insertion,0))
  const d=p.display
  const holder=d&&!carrier?part(borne,fruitGeometry(d.kind,true,form,false,p.treeVariety),d.fruitColor):null
  let vessel:T.Object3D|null=holder
  if(holder){
    holder.name=d?.kind==='none'?'Flower base':d?.bloom==='cone'?'Cone':'Dry fruit'
    dressFruit(holder.material,form,assets)
    holder.material.roughness=.79
  }
  const insertionLength=holder&&d?d.fruitLength*(form==='cherry'?.408:.45):insertion
  const dry=holder&&d
  const upright=coneDirection[p.form]==='upright'||['lebanon','redcedar','wollemi','magnolia','tulip','spathodea','banksia'].includes(form)
  const attachment=pine?joint.clone().add(new V(-.018,.085,0)):joint.clone()
  // A dispersal unit still enclosed by a fruit starts inside its wall.
  // Retain the original attachment for the older open dry fruit studies.
  const enclosed=d&&!['lebanon','redcedar','wollemi','magnolia','tulip','spathodea','horse','cassia','flamboyant','cypress','redwood'].includes(form)
  if(dry&&upright&&(d.bloom==='cone'||form==='banksia'))attachment.y=start.y-insertionLength
  else if(dry&&enclosed)attachment.y=start.y+insertionLength
  else if(dry&&upright){
    attachment.y=start.y-.095*dry.fruitLength
    attachment.z-=dry.fruitWidth*.21
  }else if(dry)attachment.y+=dry.fruitLength*.90
  if(form==='rimu')attachment.y+=L*.53
  if(form==='traveler'&&dry)attachment.addScaledVector(travelerSeat,-dry.fruitLength)
  const blossom=d?flowerStudy(p,d,attachment,(fruit??holder)!,insertionLength,assets):undefined
  if(blossom)borne.add(blossom.group)
  // Keep a textured, reversible rind when the full sectionable study
  // has not loaded yet. On the tree only the covering is consumed.
  const wall=fruit??(fruitTraits[p.form]?.fate==='tree'?holder:null)
  const coating=wall?pericarp(wall,p,s.model.seed):undefined
  // Build wood up to a short fruit stalk. The endpoints are shared in
  // tree coordinates, so neither resizing nor wind can open a gap.
  const leafy=!!(carrier||prop||o.kind==='acorn'||d)
  const apricot=form==='prunusArmeniaca'
  const coneWidth=coneDirection[p.form]&&d?d.fruitWidth:0
  const stemLength=coneWidth&&upright?.065*coneWidth:apricot?.0032:form==='sausage'?1.04:form==='peach'?.009:form==='cherry'?.026:form==='pear'?.03:
    form==='apple'?.023:form==='cacao'?.016:form==='sycamore'&&d?d.fruitWidth*.84:Math.min(.053,Math.max(.008,size*.28))
  const fork=attachment.clone().add(new V(-.42*stemLength,(upright?-1:1)*stemLength,-.27*stemLength))
  if(apricot)fork.set(attachment.x+stemLength,attachment.y+.42*stemLength,attachment.z)
  if(form==='sycamore')fork.set(attachment.x-.13*stemLength,attachment.y+stemLength,attachment.z)
  if(form==='sausage')fork.set(base.x,attachment.y+stemLength,base.z+.09)
  const control=fork.clone().lerp(attachment,.54)
  control.x+=stemLength*.068
  const petiole=new T.QuadraticBezierCurve3(fork,control,attachment)
  // The flare should stay narrower than the socket even on tiny drupes.
  const thickness=coneWidth?coneWidth*(upright?.072:.039):form==='zelkova'?.00031:pine?.0045:form==='cherry'?.00049:form==='banksia'?.0041:
    Math.min(.0044,(d?.fruitWidth||size)*.042,Math.max(.00068,.019*size))
  const stem=part(borne,new T.TubeGeometry(petiole,24,thickness,9,false),apricot?'#642c18':coneWidth||form==='banksia'?'#645141':'#77813c')
  stem.name='Fruit stalk'
  // A flared insertion and a dark collar at each end of the pedicel.
  const stemPos=stem.geometry.getAttribute('position'),stalkTint:number[]=[]
  const axisPoints=new Float32Array(stemPos.count*3)
  for(let j=0;j<=24;j++){
    const t=j/24,at=petiole.getPointAt(t)
    const flare=.62*Math.exp(-t*19)+.88*Math.exp(-(1-t)*23)
    for(let i=0;i<=9;i++){
      const k=j*10+i,v=new V().fromBufferAttribute(stemPos,k)
      at.toArray(axisPoints,k*3)
      const ridge=Math.sin(6*pi*i/9)
      v.sub(at).multiplyScalar(1+flare+.043*ridge).add(at)
      stemPos.setXYZ(k,v.x,v.y,v.z)
      const shade=(1-flare*.57)*(.91+.09*ridge)
      stalkTint.push(shade,shade,shade*.87)
    }
  }
  stem.geometry.setAttribute('color',new T.Float32BufferAttribute(stalkTint,3))
  stem.geometry.computeVertexNormals();stem.material.vertexColors=true
  // Narrow the stalk for a bud without moving either end. Always start
  // from the original rings so rewinding never accumulates deformation.
  const matureStem=stemPos.array.slice()
  let lastRadius=1
  function fitStalk(ratio:number){
    if(ratio===lastRadius)return
    lastRadius=ratio
    for(let i=0;i<axisPoints.length;i++)
      stemPos.array[i]=axisPoints[i]+(matureStem[i]-axisPoints[i])*ratio
    stemPos.needsUpdate=true
    stem.geometry.computeVertexNormals()
  }
  const supportLeaves:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[]
  // Follow the supporting wood back to the parent internode. Two blades
  // on the extension keep the attachment legible against distant foliage.
  const branch=s.model.axes[site.branch]
  const joints:T.Mesh[]=[]
  const woodRadius=coneWidth?.092*coneWidth:apricot?.096*size:Math.min(Math.max(.067*size,pine?.008:.0026),.013)
  const direction=new V(),up=new V(0,1,0),lower=new V(),upper=new V()
  if(branch.kind==='branch'){
    for(let i=0;i<site.site;i++){
      const link=part(borne,new T.CylinderGeometry(.83,1,1,9),bark?'#ba9e7b':p.colors[0])
      link.name='Supporting shoot'
      link.material.map=bark
      joints.push(link)
    }
  }
  {
    const arch=base.clone().lerp(fork,.51)
    arch.x-=Math.min(.042,.078*clearance)
    arch.y+=.071*clearance
    const elbow=fork.clone().add(new V(-Math.min(.25*clearance,.74*size),.093*size,-Math.min(.28*clearance,.36*size)))
    const path=[base,arch,elbow,fork]
    if(apricot){
      elbow.copy(fork).add(new V(.32*size,1.42*size,-.18*size))
      arch.lerp(elbow,.36)
      // Continue the twig behind the small spur. The bearing joint stays
      // fixed at the fourth knot through wind, growth and reverse playback.
      path.push(fork.clone().add(new V(.062*size,-.37*size,-.14*size)),
        fork.clone().add(new V(-.26*size,-1.53*size,-.81*size)))
    }
    const twig=new T.CatmullRomCurve3(path)
    const steps=apricot?168:32,sides=apricot?22:10
    const shaft=new T.TubeGeometry(twig,steps,woodRadius,sides,false)
    const pigments:number[]=[]
    const a=shaft.getAttribute('position'),uv=shaft.getAttribute('uv'),point=new V(),center=new V()
    for(let i=0;i<=steps;i++){
      const u=i/steps
      twig.getPointAt(u,center)
      for(let j=0;j<=sides;j++){
        const k=i*(sides+1)+j,angle=2*pi*j/sides
        let taper=.55*u
        if(apricot){
          const fold=Math.sin(9*u+5*angle)+.52*Math.sin(52*u-3*angle)
          const grain=Math.sin(86*u+3.7*Math.cos(11*u+5*angle))*.11+.05*Math.sin(7*angle+251*u)
          const fleck=Math.max(0,Math.cos(18*angle+74*u)*Math.cos(143*u))**7
          taper=.24*u+.04*fold+.29*grain
          const tone=.88+.173*fold+grain*1.6+.53*fleck
          pigments.push(tone,tone*.84+.46*fleck,tone*.94+.49*fleck)
        }
        point.fromBufferAttribute(a,k).lerp(center,taper)
        a.setXYZ(k,point.x,point.y,point.z)
        uv.setXY(k,j/sides,u*5)
      }
    }
    const wood=part(borne,shaft,bark?'#ba9e7b':p.colors[0])
    wood.material.map=bark
    const collar=part(borne,new T.SphereGeometry(.49*woodRadius,12,9),p.colors[0])
    collar.position.copy(fork);collar.material.map=bark
    wood.name='Fruiting spur'
    if(apricot){
      // A short knotted fruiting spur on last year's red-brown wood.
      shaft.setAttribute('color',new T.Float32BufferAttribute(pigments,3))
      shaft.computeVertexNormals()
      wood.material.vertexColors=true
      wood.material.roughness=.49
      for(const [i,t] of [.501,.628,.711,.827].entries()){
        const base=twig.getPoint(t),side=i%2?-1:1
        const bud=part(borne,new T.SphereGeometry(woodRadius*(i===2?.62:.47),14,10),p.colors[0])
        bud.position.copy(base).addScaledVector(new V(.67*side,.1,.39),woodRadius)
        bud.material.map=bark
        bud.scale.y=1.51
        bud.rotation.z=.56*side
        bud.name='Spur bud'
      }
    }
    if(coneWidth){
      const spray=part(borne,needleSpray(form,s.model.seed),'#ffffff')
      spray.name='Needle spray'
      spray.material.vertexColors=true
      spray.position.copy(fork);spray.scale.setScalar(coneWidth)
      supportLeaves.push(spray)
    }else if(leafy&&p.display?.site!=='stem'&&form!=='palm'){
      for(const side of [-1,1]){
        const base=twig.getPoint(apricot?(side<0?.366:.27):prop?.55:side<0?.64:.86)
        const length=Math.min(p.leafLength,size*(['nere','fever'].includes(form)?.81:1.71))
        const width=length*p.leafWidth/p.leafLength
        const skin=new T.PlaneGeometry(width,length,5,12).translate(0,length/2,0)
        const a=skin.getAttribute('position')
        for(let k=0;k<a.count;k++){
          const t=a.getY(k)/length
          a.setZ(k,.17*Math.abs(a.getX(k))+.24*length*t*t)
        }
        skin.computeVertexNormals()
        const leaf=part(borne,skin,p.colors[2])
        supportLeaves.push(leaf)
        leaf.position.copy(base)
        leaf.rotation.order='ZXY'
        leaf.rotation.set(side>0?.74:-.53,.1,side*(pi*.5-.34))
        if(foliage){
          if(foliage.map.userData.leafAtlas)leafTile(skin,side>0?1:2)
          leaf.material.map=foliage.map
          leaf.material.normalMap=foliage.normal
          thinSurface(leaf.material,false)
        }
        leaf.material.side=T.DoubleSide;leaf.material.alphaTest=.35
      }
    }
  }
  // These additional carriers belong to the dispersal model. The close-up
  // supplies the entire fruit or cone, including its scales and cup.
  const carriers=new T.Group()
  borne.add(carriers)
  if(pine){
    // A ripe pine nut slips out from beneath the scales of an open cone.
    const cone=new T.Group();carriers.add(cone)
    vessel=cone
    cone.position.copy(joint);cone.rotation.z=.22
    cone.position.y+=.009
    // Faceted, flared woody scales around a central spindle.
    const core=part(cone,new T.CylinderGeometry(.017,.011,.084,12),'#452513')
    core.position.y=.04
    const plate=new T.DodecahedronGeometry(1,2)
    const points=plate.getAttribute('position')
    for(let i=0;i<points.count;i++){
      const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
      points.setXYZ(i,x*(.8+.3*z),y*(.78+.28*z)+.15*z*z,Math.tanh(1.75*z))
    }
    const layers=[new T.InstancedMesh(plate,new T.MeshStandardMaterial({roughness:.89}),52),
      new T.InstancedMesh(new T.DodecahedronGeometry(1),new T.MeshStandardMaterial({color:'#522e17'}),52)]
    const unit=new T.Object3D()
    for(let i=0;i<52;i++){
      const v=i/52,a=i*2.39996,r=.009+.029*Math.sin(Math.pow(v,.74)*pi)
      unit.position.set(Math.cos(a)*r,.088*v,Math.sin(a)*r)
      unit.scale.set(.021,.014,.021);unit.rotation.order='YXZ';unit.rotation.set(.44,pi/2-a,.093)
      unit.updateMatrix()
      layers[0].setMatrixAt(i,unit.matrix)
      layers[0].setColorAt(i,new T.Color(i%3?'#96592d':'#6a3d21').multiplyScalar(.86+.22*Math.sin(i*3.93)))
      unit.position.set(Math.cos(a)*(r+.019),.088*v-.006,Math.sin(a)*(r+.019))
      unit.scale.set(.006,.0036,.0034);unit.updateMatrix()
      layers[1].setMatrixAt(i,unit.matrix)
    }
    for(const mesh of layers){items.push(mesh);cone.add(mesh)}
  }
  if(o.kind==='acorn'&&!d){
    const cap=part(carriers,new T.SphereGeometry(1,24,12,0,2*pi,0,pi*.53),'#806330')
    cap.position.copy(joint);cap.position.y-=.12*L;cap.scale.set(.349*L,.226*L,.349*L)
  }
  if(prop){
    const fruit=part(carriers,fruitGeometry('pear'),'#795730')
    fruit.position.copy(joint);fruit.position.y+=.016
    fruit.scale.set(.022,.041,.022)
  }
  // Other dry fruits and cones stay on the parent after release.
  if(!d&&!carrier&&!pine&&!prop){
    const supporting:Record<string,[number,number,string]>={
      spruce:[.09,.031,'#91603a'],larch:[.033,.021,'#72462b'],sequoia:[.052,.035,'#815530'],
      gum:[.019,.021,'#95744f'],jacaranda:[.051,.049,'#745030'],kapok:[.134,.046,'#a68660'],
      willow:[.007,.004,'#aca36b'],birch:[.026,.01,'#926643'],banyan:[.014,.012,'#b34532'],
      thorn:[.067,.012,'#7f5534'],dragon:[.012,.012,'#e48735'],baobab:[.167,.078,'#856039']
    }
    const shape=supporting[form]
    if(shape){
      const [length,width,color]=shape
      const cone=part(carriers,fruitGeometry(['spruce','larch','sequoia'].includes(form)?'cone':'capsule'),color)
      vessel=cone
      cone.scale.set(width,length,form==='jacaranda'?width*.44:width)
      cone.position.copy(joint);cone.position.y+=length*.44
    }
  }
  // Include the tracked petal, stalk and seed meshes in the same light
  // pass as their instanced neighbours, including after detachment.
  group.traverse(child=>{
    if(child instanceof T.Mesh)child.castShadow=child.receiveShadow=true
  })
  group.name='Reproductive site'
  group.userData={branch:site.branch,site:site.site,index:site.index}
  borne.name='Persistent attachment'
  const from=new T.Quaternion().setFromAxisAngle(new V(0,0,1),wing?-pi/2:pi/2)
  const subject=new T.Box3().setFromObject(unit,true).getBoundingSphere(new T.Sphere())
  const offset=4*(s.model.axes[site.branch].offset+site.site)
  const keyOrder=s.model.axes[site.branch].order
  const aim=new V(),autumn=new T.Color('#b68031')
  // Measure the ripe housing in tree space before wind or a replay moves
  // the parent. The seed can sit well below the centre of a pod or cone.
  const releaseOffset=new V()
  let releaseSpan=Math.max(size,carrier?.fruitWidth??0)
  if(o.kind==='twin')releaseSpan=5.4*L
  if(vessel){
    blossom?.update(d?.ripeSeason??.656)
    const bounds=new T.Box3().setFromObject(vessel,true).expandByPoint(start)
    const extent=bounds.getSize(new V())
    releaseSpan=Math.max(releaseSpan,extent.x,extent.y,extent.z)
    bounds.getCenter(releaseOffset).sub(start)
  }
  let span=size
  function restore(){
    if(unit.parent!==group)group.add(unit)
    if(fruit&&fruit.parent!==group)group.add(fruit)
    coating?.update(0)
  }
  // Fruitly supplies a seat in millimetres. Keep the germination shell
  // in metres and replace only the selected coat, including its wings.
  const seat=new V(),sizeAtSeat=new V()
  const xAxis=new V(1,0,0),yAxis=new V(0,1,0),zAxis=new V(0,0,1)
  const socket=new T.Quaternion(),local=new T.Quaternion()
  const mapleWing=form==='acerRubrum'?unit.getObjectByName('Seed wing'):undefined
  let hidden:Set<T.Object3D>|undefined
  function clearSeat(){
    if(hidden)for(const part of hidden)if(part.name!=='Aril')part.visible=true
    hidden=undefined
  }
  function seatSeed(freed:NonNullable<Study['freed']>,head:T.Group,free?:number,pose=from){
    // The juicy pomegranate aril stays with the collapsing fruit.
    hidden=freed.active
    for(const part of hidden)if(part.name!=='Aril')part.visible=false
    unit.visible=true
    const chosen=freed.chosen.mesh
    chosen.getWorldPosition(seat)
    if(free===undefined&&!mapleWing)return
    const {x,y,z}=chosen.scale,span=Math.max(x,y,z)
    chosen.getWorldQuaternion(socket)
    socket.multiply(local.setFromUnitVectors(xAxis,span===x?xAxis:span===y?yAxis:zAxis))
    if(mapleWing)mapleWing.userData.individual=chosen.userData.individual
    if(free===undefined)return
    const parent=unit.parent!
    parent.worldToLocal(unit.position.copy(seat))
    socket.premultiply(parent.getWorldQuaternion(local).invert())
    // Fit the closed chamber, reaching full size by release.
    const fit=Math.min(1,span*head.getWorldScale(sizeAtSeat).x/L)
    unit.scale.setScalar(fit+(1-fit)*free)
    unit.quaternion.copy(socket).slerp(pose,free)
  }
  let study:ShootFruit|undefined
  function update(sample:Specimen,show:boolean,time:number,wind:number,order:number,leaves=true,renewal?:BloomRenewal,detail?:ShootFruit){
    clearSeat()
    if(study!==detail){
      study?.root.removeFromParent()
      study=detail
      if(study)group.add(study.root)
      else fitStalk(1)
      carriers.visible=!study
    }
    const c=sample.centers
    const phase=d?fruitDevelopment(p,sample.season):undefined
    const scale=smooth((sample.maturity-.55)/.29)
    group.visible=!!(show&&c[offset+3]&&scale>0&&(order<0||order===keyOrder))
    if(!group.visible){aim.copy(base);span=size;return}
    carriers.visible=!study
    const carrying=!phase||phase.size>0
    stem.visible=carrying
    if(holder)holder.visible=carrying&&d?.kind!=='none'&&!intact
    if(blossom)blossom.group.visible=carrying
    for(const leaf of supportLeaves){
      leaf.visible=leaves&&carrying
      if(coneWidth)continue
      const flush=phase&&['prunusArmeniaca','acerRubrum','flame','kowhai','coral','yulan','judas','ipe','orchid'].includes(form)?smooth((sample.season-.18)/.13):phase&&['cherry','peach','apple','pear'].includes(form)?smooth((sample.season-.12)/.18):1
      const growth=smooth((flush-.14)/.86)
      leaf.visible=leaf.visible&&growth>0
      leaf.scale.setScalar(growth)
      leaf.material.color.set(p.colors[2])
      if(phase&&['cherry','peach','apple','pear'].includes(form))leaf.material.color.lerp(autumn,smooth((sample.season-.52)/.21))
    }
    woodPoint(group.position,sample,offset,time,wind)
    group.scale.setScalar(scale)
    group.position.addScaledVector(base,-scale)
    // The spur starts exactly on the last moving node. Thicken the
    // supporting internodes back to their junction with the parent axis.
    upper.copy(base)
    for(let i=0;i<joints.length;i++){
      const link=joints[i]
      woodPoint(lower,sample,offset-4*(i+1),time,wind).sub(group.position).divideScalar(scale)
      direction.subVectors(upper,lower)
      const radius=woodRadius*(1.15+.19*i)
      link.position.lerpVectors(lower,upper,.5)
      link.scale.set(radius,direction.length()+1.28*radius,radius)
      link.quaternion.setFromUnitVectors(up,direction.normalize())
      upper.copy(lower)
    }
    if(unit.parent===group){
      blossom?.detach(false)
      unit.position.copy(start);unit.quaternion.copy(from)
      unit.visible=hasFlight(o)&&(!phase||!enclosed&&phase.size>=.999&&phase.swell>=.999&&phase.ripe>=.98)
      unit.scale.setScalar(phase?smooth((phase.ripe-.2)/.48):1)
      if((form==='rimu'||form==='silkFloss'||form==='traveler')&&phase){
        const reveal=smooth((phase.ripe-.735)/.21)
        unit.visible=reveal>0&&phase.size===1
        unit.scale.setScalar(reveal)
      }
      if(fruit){
        fruit.visible=carrying
        fruit.rotation.set(0,0,0)
        fruit.position.copy(start)
        fruit.scale.set(carrier!.fruitWidth,carrier!.fruitLength,carrier!.fruitWidth)
      }
      if(blossom&&renewal&&renewal.progress<=.5){
        stem.visible=true
        unit.visible=false
        blossom.dropFruit(renewal)
      }else if(blossom&&carrying)blossom.update(sample.season,time,wind)
      if(intact&&holder&&phase){
        const dropping=renewal&&renewal.progress<=.5
        unit.visible=dropping?holder.visible:carrying
        holder.visible=false
        unit.position.copy(holder.position)
        unit.quaternion.copy(holder.quaternion).multiply(from)
        unit.scale.setScalar(holder.scale.y/L)
        ripen(dropping?fruitDevelopment(p,renewal.from).ripe:phase.ripe)
      }
    }
    aim.copy(blossom?.aim??start).multiplyScalar(scale).add(group.position)
    span=(blossom?.span??size)*scale
    if(study){
      const body=fruit??holder
      if(body)body.visible=false
      if(blossom)blossom.group.visible=false
      unit.visible=false
      // Use the existing pedicel for wind, orientation and attachment. The
      // detail replaces only the reproductive body, never the parent shoot.
      const root=study.root
      root.position.copy(attachment)
      if(blossom&&body)root.quaternion.copy(body.quaternion)
      else root.rotation.set(0,0,upright?pi:0)
      if(apricot&&phase)root.rotateZ(-1.13*phase.shed)
      const dropping=renewal&&renewal.progress<=.5
      // Give the open petals clearance from the stalk. Ease back onto
      // the fruit axis as they fall, including when scrubbing backwards.
      if(phase&&d?.bloom!=='cone'&&!dropping&&phase.shed<1)
        root.rotateX((upright?-.22:.46)*(1-phase.shed))
      // Fruitly already models the small closed bud. Only use Treely's
      // emergence scale for its first appearance and final disappearance.
      const emergence=phase&&sample.season<.155&&d?.bloom!=='cone'?smooth((sample.season-.04)/.018):phase?.size??1
      const growth=dropping?1:emergence
      root.scale.setScalar(.001*growth)
      fitStalk(Math.min(1,Math.max(.07,study.socketDiameter*growth*.18/thickness)))
      aim.copy(study.center())
      if(dropping){
        // Keep this same skin during the drop. The camera stays trained
        // on the stalk, just as it does for the native blossom transition.
        const travel=span*2.7*renewal.drop**2
        root.position.y-=travel
        root.position.x+=travel*.073
      }
      study.updateCut()
      // A bird carries the seed offscreen. Use its eventual cache or
      // fork model even before the cut to the new location.
      if(o.deposited&&study.freed)seatSeed(study.freed,study.head,study.freed.focus,rest)
      // Spray diameter describes the entire spray, not this one berry.
      const room=d?Math.min(d.diameter*.36,d.fruitLength*.52):0
      span=Math.max(study.span,room)*scale
      aim.y+=span*(upright?-.07:.083)
    }
  }
  function dispose(){
    clearSeat()
    blossom?.dispose();coating?.dispose();coat?.material.dispose()
    for(const mesh of items){if(mesh instanceof T.InstancedMesh)mesh.dispose();mesh.geometry.dispose();(mesh.material as T.Material).dispose()}
    if(!shared)assets.dispose()
    group.removeFromParent()
  }
  update(s,true,0,0,-1)
  // During a release the detailed body occupies this one socket. Do not
  // change the shared material or the visibility of any neighboring shoot.
  function replaceBody(){
    if(holder)holder.visible=false
    if(blossom)blossom.group.visible=false
    if(fruit)fruit.visible=false
    carriers.visible=false
    return {attachment,holder}
  }
  return {group,unit,fruit,body:fruit??holder,borne,ripeWings,seatSeed,clearSeat,seat,socket,replaceBody,detach:()=>{
    if(intact)ripen(1)
    blossom?.detach(true)
  },seed,subject,start,rest,from,end,site,aim,releaseSpan,releaseOffset,get span(){return span},coating,update,restore,dispose}
}
export type Organ=ReturnType<typeof makeOrgan>
