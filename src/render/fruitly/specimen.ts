import {Fibers} from './fibers.js'
import {willowTrumpet} from '../desertWillow.js'
import {apricotCup,apricotPetal} from './apricot.js'
import {fruitingSpur,hasSpur,loquatSpray} from './spur.js'
import {valveOffset} from './bite.js'
import {freeSeeds} from './release.js'
import {inspection} from '../../engine/fruitly/release.js'
import {segmented,structures} from './anatomy.js'
import {coneDirection} from '../../engine/fruitly/collection.js'
import {needleSpray} from './needleSpray.js'
import {compoundRind} from './armor.js'
import {contour} from './morphology.js'
import * as T from 'three'
import {clamp,mix,randomSource} from '../../engine/tree.js'
import {pedicelLength,ramp,type Frame} from '../../engine/fruitly/index.js'
import {citrusInterior,hasNavel,isCitrus} from './citrus.js'
import {dressSurface} from './materials.js'
import {mangrovePoint,mangroveTube,petal,leaf,curve,fruitBody,appleCore,pip,stone as stoneShape,type XYZ} from './geometry.js'
import {section,type Tissue,type Cut} from './cut.js'
import type {Surfaces} from './surfaces.js'
const {sin,cos,PI}=Math
const tau=PI*2
type Surface=T.MeshStandardMaterial
type Part=T.Mesh<T.BufferGeometry,Surface>
// Repeated structures share draw calls. Each has an independent tracing mesh
// so the free blade can still find air between scales and re-cut a fragment.
const repeated=new Set(['Wing','Socket lining','Seed separator','Seed coat','Aril','Dry pulp','Spine','Cone scale','Bract','Samara','Fruit unit','Cup scale','Rim scale','Scale seed','Inner flower','Follicle lip','Bract pair','Floss','Chamber wall','Blue aril'])
const ball=(n=24)=>new T.SphereGeometry(.5,n,Math.ceil(n*.72))
export const flowerRadius=(v:Frame['h']['v'])=>v.profile?.flowerSize??(v.kind==='cherry'?11:v.kind==='orange'?13:17)
export function specimen(f:Frame,tex:Surfaces,cut:Cut|readonly Cut[]|null,placement:boolean|'shoot',quality=1,detailed=placement!==false,batch=true){
  const studio=placement===true
  const cuts=cut===null?[]:'depth' in cut?[cut]:cut
  const {h,width:w,height:l,open,progress:t}=f,v=h.v
  const releasing=f.releaseView&&f.releaseView.action!=='whole'
  const contents=!!cuts.length||!!releasing
  const profile=v.profile,pome=profile?.anatomy==='pome'
  const apple=v.kind==='apple',cherry=v.kind==='cherry',orange=isCitrus(v),navel=hasNavel(v)
  const pomegranate=v.kind==='pomegranate',cherryStem=cherry||v.kind==='prunusCerasus'
  // A failed flower dries with some petals and sepals still curled
  // around the ovary. A set fruit loses its petals on the usual schedule.
  const wilt=f.wilt
  const dryFlower=h.dropped&&h.end<h.set
  const shed=dryFlower?f.shed*(1-.31*wilt):f.shed
  const rng=randomSource(h.seed),tissues:Tissue[]=[]
  const root=new T.Group(),hinge=new T.Group(),head=new T.Group()
  root.name='Fruitly · '+v.name
  root.scale.setScalar(.001)
  root.add(hinge);hinge.add(head)
  const materials=new Set<Surface>(),geometries=new Set<T.BufferGeometry>()
  // Cache only seed-dependent geometry. A moving timeline, a paused
  // frame and the other half of a swipe must all sample the same surface.
  const shared=new Set<T.BufferGeometry>()
  function shape(name:string,build:()=>T.BufferGeometry){
    if(!tex.shape)return build()
    const g=tex.shape(name,build)
    shared.add(g)
    return g
  }
  const sphere=(n=24)=>shape('ball'+n,()=>ball(n))
  function surface(color:string,opts:T.MeshStandardMaterialParameters={}){
    const m=new T.MeshStandardMaterial({color,roughness:.68,...opts})
    materials.add(m);return m
  }
  function part(name:string,g:T.BufferGeometry,m:Surface,parent:T.Object3D=head,x=0,y=0,z=0){
    const o=new T.Mesh(g,m);o.name=name;o.position.set(x,y,z)
    parent.add(o);geometries.add(g)
    return o
  }
  function solid(o:Part,color:string|T.Color,layer:number,ellipsoid?:number){
    tissues.push({mesh:o,color:new T.Color(color),layer,ellipsoid})
    return o
  }
  const green=surface('#608033',{side:T.DoubleSide}),bark=surface('#664326',{bumpMap:tex.body.bump,bumpScale:.16})
  green.color.lerp(new T.Color('#71442a'),wilt)
  const stem=pedicelLength(f,rng())
  const structure=profile?.structure??v.kind
  const spike=structure==='banksia',pendant=v.kind==='sycamore'
  const hang=ramp(t,0,.29)
  // In the studio follow the detached specimen. In the orchard its
  // attachment site is left empty when the crop loses its load.
  const detach=f.releaseView?.when==='intact'?ramp(f.releaseView.t,0,.88):
    f.releaseView?.when==='ground'&&!profile?ramp(f.releaseView.t,0,.15):
    profile&&!profile.releaseSeeds&&!h.reason&&f.releaseView?.when!=='tree'?ramp(f.day,h.ripe+(h.release-h.ripe)*.78,h.release):0
  const release=studio?Math.max(detach,ramp(wilt,.91,1)):0
  hinge.position.set(.22*stem*wilt,-stem,stem*.27*(1-hang)*(1-.61*wilt))
  hinge.rotation.x=spike||pendant?-.07:-(.62+1.03*open)*(1-hang)*(1-.72*wilt)-.07
  // A solitary Bruguiera flower hangs below its short pedicel.
  if(v.kind==='bruguieraGymnorhiza')hinge.rotation.x=-.07-.26*(1-hang)
  hinge.rotation.z=h.skew*.33+.49*wilt
  if(v.kind==='diospyrosVirginiana'){
    hinge.rotation.z+=hang*(.82+.085*cos(h.phase))
    hinge.rotation.x-=hang*.94
  }
  head.position.y=-(apple?.322:cherry?.36:.475)*l
  head.position.x=-h.skew*.048*w
  // Put the pole of every asymmetric shell directly on the pedicel.
  // The stalk can otherwise float above a peach's shoulder indentation.
  const separate=segmented(f)
  if(profile&&profile.anatomy!=='cone'&&profile.anatomy!=='aggregate'){
    const [x,y]=contour(f,0,1)
    head.position.set(-x*w,-y*l,0)
  }
  const insertion=profile?Math.min(l*.028,.49):.49
  const anchor:XYZ=[hinge.position.x,hinge.position.y-insertion,hinge.position.z]
  const start:XYZ=[0,0,0],curveX=(rng()-.5)*stem*(pendant||spike?.14:.56)
  const path:XYZ[]=[start,[curveX+.17*stem*wilt,-stem*.41,pendant||spike?anchor[2]*.5:-stem*.48*(1-hang)+stem*.07],anchor]
  // A single continuous stalk is exposed when a sycamore head breaks up.
  if(pendant)path.push(head.position.clone().add(new T.Vector3(0,l*.08,0)).applyEuler(hinge.rotation).add(hinge.position).toArray())
  const pedicel=curve(path,
    (coneDirection[v.kind]?w*(coneDirection[v.kind]==='upright'?.072:.039):
      spike?w*.108:pendant?w*.018:v.kind==='prunusCerasus'?.43:profile?clamp(Math.min(v.width*.016,w*.096),.022,6):orange?1.7:apple?1.05:.52)*(.75+.25*hang),spike?1.07:.76,true)
  if(spike){
    bark.color.set('#5a4a3e')
    const {position,uv}=pedicel.attributes,colors:number[]=[]
    for(let i=0;i<position.count;i++){
      const u=uv.getX(i),a=tau*uv.getY(i)
      const groove=sin(4*a+2*u+h.phase)*cos(2*a-u)
      const collar=ramp(u,.65,.82)-ramp(u,.82,.94)
      const ridge=.92+.38*groove+.73*collar
      colors.push(ridge,ridge*.95,ridge*(1-.26*collar))
      const center=pedicel.parameters.path.getPointAt(u)
      const pt=new T.Vector3().fromBufferAttribute(position,i).lerp(center,-.11*groove-.21*collar)
      position.setXYZ(i,pt.x,pt.y,pt.z)
    }
    pedicel.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    pedicel.computeVertexNormals()
    bark.vertexColors=true
  }
  const stalk=part('Pedicel',pedicel,spike||t>(pendant?.61:.22)&&!cherryStem?bark:green,root)
  // Pivot the lengthwise guide through the core and the near side of the
  // curved stalk's centerline. Free sections always use the exact input plane.
  function stemTilt(rotation:number){
    if(!f.attached||hang<.99)return 0
    head.updateWorldMatrix(true,false);stalk.updateWorldMatrix(true,false)
    const local=head.matrixWorld.clone().invert().multiply(stalk.matrixWorld)
    const angle=rotation*PI/180
    let slope=-Infinity
    for(let i=0;i<=12;i++){
      const p=pedicel.parameters.path.getPointAt(i/12).applyMatrix4(local)
      slope=Math.max(slope,(p.x*sin(angle)+p.z*cos(angle))/p.y)
    }
    return Math.round(clamp(-Math.atan(slope)*180/PI,-12,12)*10)/10
  }
  const twig=part('Stalk scar',sphere(12),spike?surface('#524031'):bark,root)
  twig.scale.set(orange?3.8:2.3,1.3,orange?3.8:2.3)
  if(profile)twig.scale.setScalar(pendant?w*.042:spike?w*.166:Math.min(v.width*.058,w*.32))
  let leafLength=0
  if(studio&&coneDirection[v.kind]){
    const spray=part('Needle spray',shape('needle spray',()=>needleSpray(v.kind,h.skinSeed,true)),
      surface('#ffffff',{vertexColors:true}),root)
    spray.scale.setScalar(w)
    if(coneDirection[v.kind]==='upright')spray.rotation.z=PI
  }
  const onShoot=studio&&hasSpur(f)
  if(onShoot){
    twig.visible=false
    leafLength=fruitingSpur(f,root,part,surface,sphere,tex.body.bump,tex.leaf)*(1-release)
    // Keep all downstream flower and surface draws unchanged.
    if(!pendant){rng();rng()}
    if(v.kind==='bruguieraGymnorhiza'){
      stalk.material=surface('#992140',{bumpMap:tex.body.bump,bumpScale:.13})
      const a=pedicel.attributes.position
      for(let i=0;i<a.count;i++){
        const u=pedicel.attributes.uv.getX(i),axis=pedicel.parameters.path.getPointAt(u)
        const tip=new T.Vector3().fromBufferAttribute(a,i).lerp(axis,-1.2-3.8*u*u)
        a.setXYZ(i,tip.x,tip.y,tip.z)
      }
      pedicel.computeVertexNormals()
    }
  }else if(studio&&!spike&&!pendant&&!profile?.cone&&profile?.site!=='stem'&&profile?.site!=='crown'){
    const leafMat=surface('#ffffff',{map:tex.leaf,bumpMap:tex.leaf,bumpScale:.135,side:T.DoubleSide,roughness:.52,emissive:'#142008',emissiveIntensity:.5})
    const len=(cherryStem?26:profile?Math.min(v.width*.66,110):orange?51:48)*(.8+.28*rng())*(.24+.13*open+.63*ramp(t,0,.77))
    leafLength=len*.001*(1-release)
    const blade=part('Leaf',leaf(len,len*(pomegranate?.175:.236),.19+rng()*.18,true,pomegranate),leafMat,root)
    blade.rotation.set(-.89,-.11,.19)
    if(orange||cherryStem){
      const second=part('Leaf',leaf(len*.77,len*.171,.19,true),leafMat,root)
      second.rotation.set(-.72,Math.PI+.28,.37)
    }
  }
  const cupOnly=!studio&&!f.releaseView&&profile?.anatomy==='nut'&&f.released
  const visible=!!f.releaseView||f.attached||cupOnly||studio&&f.fallen&&(h.dropped||f.released)
  if(studio&&profile?.anatomy==='nut'&&f.released)stalk.visible=false
  if(studio&&f.releaseView?.when==='intact'){
    // The attachment leaves the frame as the lens follows the drop.
    stalk.position.y+=detach**2*(l+w+stem)
    hinge.rotation.z+=detach*(profile?.anatomy==='wing'?-.58:.19)
    hinge.rotation.y+=detach*(profile?.anatomy==='wing'?1.34:.22)
    if(detach===1)stalk.visible=false
  }
  if(!visible){
    head.visible=false;stalk.visible=false
    twig.scale.setScalar(2)
  }
  const close=detailed&&visible
  const cells=close?tex.cells:undefined
  const distantFlower=placement==='shoot'&&quality<.5
  // Treely frames the entire fruit through impact. Honour its mesh
  // budget for the moving wall while keeping the full texture and relief.
  const detail=placement==='shoot'&&releasing?Math.round(quality*256):256
  const resolution=distantFlower?8:close?detail:quality===1?116:48
  const composite=profile?.anatomy==='multiple'||profile?.anatomy==='syncarp'
  const shellMesh=()=>composite?compoundRind(f,close):fruitBody(f,resolution,close)
  // Scales and opening valves have no solid envelope. Skip the otherwise
  // unused full-resolution body, especially while a new cone is growing.
  const body=separate||cupOnly?null:wilt?shellMesh():shape('skin'+resolution,shellMesh)
  const landingSkin=placement==='shoot'&&f.releaseView?.when==='ground'&&body?
    {positions:body.attributes.position.array,bruise:new T.Vector4(0,0,0,0)}:undefined
  tex.body.update(f,!!cells)
  const texture=surface('#ffffff',{map:cells?tex.body.pigment:tex.body.color,bumpMap:cells?null:tex.body.bump,
    bumpScale:orange?.35:v.key==='russet'?.31:.084,roughness:cherry?.27:v.key==='russet'?.84:orange?.56:.44})
  if(cells)dressSurface(texture,f,cells,false,'',landingSkin?.bruise)
  texture.color.lerp(new T.Color('#8d482e'),wilt)
  texture.roughness=mix(texture.roughness,.92,wilt)
  if(body){
    texture.vertexColors=!!body.getAttribute('color')
    const shell=part('Skin',body,texture)
    shell.scale.set(w,l,w)
    if(studio&&v.kind==='eriobotryaJaponica'&&!cuts.length&&release<1&&f.day>=h.set&&!h.reason)
      loquatSpray(f,root,part,surface,body,texture)
    solid(shell,texture.color.clone().set(v.skin).lerp(new T.Color('#739543'),1-f.ripe),0)
  }
  if(release){
    // The camera follows the falling pedicel past its attachment point.
    // Leave the leaves and the abscission scar behind at the branch.
    for(const o of [...root.children]){
      if(o===twig||o.name==='Leaf'||onShoot&&o!==hinge&&o!==stalk){
        o.position.y+=release**2*(stem+leafLength*1000+w)*2
        if(release===1)o.removeFromParent()
      }
    }
  }
  if(profile){
    const finishes=new Map<string,Surface>()
    const hidden=surface('#fcdfac')
    const batches=new Map<string,Tissue[]>()
    // Release day normally draws the empty remnant. Retrieve its last
    // occupied seats to let the very same seeds leave those sockets.
    const seats=releasing?{...f,released:false,opening:pendant?.999:f.opening}:f
    structures(seats,contents,close,(name,g,x,y,z,dx,dy,dz,color,layer,show)=>{
      const tint=new T.Color(color)
      if(show==='fiber'){
        // Decorative strands share a draw call, never touch the blade's
        // hit targets, and have their own private indices while clipped.
        const m=surface('#ffffff',{vertexColors:true,side:T.DoubleSide,roughness:.79})
        m.color.copy(tint)
        const o=part(name,g,m,head,x,y,z)
        o.scale.set(dx,dy,dz)
        return o
      }
      let mat=show==='skin'?texture:hidden
      // A neighboring cone can have as many scales as the selected
      // cone. Batch both, unless a portable, non-instanced GLB is requested.
      const repeat=!!show&&batch&&v.kind!=='acerRubrum'&&repeated.has(name)
      if(show&&show!=='skin'){
        const k=name+show+(repeat?' batch':tint.getHexString())
        let finish=finishes.get(k)
        if(!finish){
          finish=surface(repeat?'#ffffff':tint.getStyle(),{roughness:show==='inside'?.42:.76,side:show==='hole'?T.BackSide:T.FrontSide})
          finish.vertexColors=!!g.getAttribute('color')
          if(cells)dressSurface(finish,f,cells,show!=='outer',name)
          finishes.set(k,finish)
        }
        mat=finish
      }
      if(name==='Spine'&&f.releaseView?.action==='split')
        x+=w*valveOffset(x/w,y/l,z/(w*profile.depth),f.releaseView.scoop)
      const o=part(name,g,mat,head,x,y,z)
      o.scale.set(dx,dy,dz)
      o.visible=!!show&&!repeat
      solid(o,color,layer,!show&&g instanceof T.SphereGeometry?g.parameters.radius:undefined)
      if(repeat){
        const key=name==='Rim scale'?name+g.id:name
        const list=batches.get(key)??[]
        list.push(tissues[tissues.length-1])
        batches.set(key,list)
      }
      return o
    },shape,sphere,cupOnly)
    for(const items of batches.values()){
      const {name,geometry,material}=items[0].mesh
      const copies=new T.InstancedMesh(geometry,material,items.length)
      copies.name=name+' group'
      items.forEach(({mesh,color},i)=>{
        mesh.updateMatrix()
        copies.setMatrixAt(i,mesh.matrix)
        copies.setColorAt(i,color)
        mesh.removeFromParent()
      })
      head.add(copies)
    }
  }
  if(contents&&body){
    const inside=surface('#efe5bc')
    const tissue=(name:string,g:T.BufferGeometry,x:number,y:number,z:number,dx:number,dy:number,dz:number,color:string|T.Color,layer:number)=>{
      const o=part(name,g,inside,head,x,y,z)
      o.scale.set(dx,dy,dz)
      o.visible=false
      return solid(o,color,layer)
    }
    const flesh=new T.Color('#e6edbd').lerp(new T.Color(v.flesh),ramp(t,.05,.95))
    const dry=profile&&['pods','capsule','husk','nut','coconut','wing'].includes(profile.anatomy)
    const coir=profile?.anatomy==='coconut'
    const lining=orange?.977:profile?coir?.966:composite?.908:dry?.882:profile.surface==='pebbles'?.938:.967:.982
    const interior=composite?shape('compound core',()=>fruitBody(f,close?96:36,false)):body
    const layer=orange?'Rind':coir?'Husk fiber':v.kind==='sausage'?'Pulp fiber':composite?'Rag':dry?'Fruit wall':'Flesh'
    tissue(layer,interior,0,0,0,w*lining,l*lining,w*lining,orange?profile?v.skin:'#f3a648':composite?'#ffe6a2':flesh,1)
    const seedColor=new T.Color('#f4e8b6').lerp(new T.Color(orange?'#efdeb3':'#4a2414'),ramp(t,.21,.74))
    if(v.kind==='eriobotryaJaponica'){
      // A loquat's few large pips occupy most of the center together.
      const size=.21+.79*ramp(t,0,.4),filled=f.day>=h.set&&h.seeds>0
      const n=filled?h.seeds:profile!.seeds
      for(let i=0;i<n;i++){
        const a=h.phase+tau*i/n,x=cos(a)*w*.138,z=sin(a)*w*.138
        const g=sphere(close?42:18)
        const pip=tissue(filled?'Pip':'Ovule',g,x,0,z,w*.251*size,l*.377*size,w*.213*size,seedColor,5)
        pip.rotation.y=-a
        if(filled)tissue('Kernel',g,x,0,z,w*.205*size,l*.319*size,w*.174*size,'#ffefbb',6).rotation.y=-a
      }
    }else if(apple||pome){
      const seedGeo=close?shape('pip',pip):sphere(14)
      const size=mix(.54,.31,f.swell)
      const heart=tissue('Core',close?shape('core',()=>appleCore(f)):sphere(32),0,-l*.025,0,w*size*1.25,l*.60,w*size*1.25,flesh.clone().multiplyScalar(.82),2)
      heart.rotation.x=.06
      tissue('Core column',sphere(),0,-l*.04,0,w*.044,l*.735,w*.044,'#dcc687',3)
      for(let i=0;i<5;i++){
        const a=h.phase+tau*i/5,x=cos(a)*w*size*.35,z=sin(a)*w*size*.35
        const pocket=tissue('Seed chamber',sphere(),x,0,z,w*size*.50,l*.34,w*size*.35,'#cf9862',4)
        pocket.rotation.y=-a; pocket.rotateZ(cos(a)*.09)
        const n=tissue('Chamber cavity',sphere(close?44:18),x,0,z,w*size*.446,l*.30,w*size*.305,'#735235',5)
        n.rotation.copy(pocket.rotation)
        n.material=surface('#b7804e',{side:T.BackSide})
        if(cells)dressSurface(n.material,f,cells,true)
        n.visible=true
        for(let j=0;j<2;j++){
          const filled=i+j*5<h.seeds&&f.day>=h.set
          const ovule=filled?ramp(t,0,.27):0
          const dx=filled?Math.min(w*.072,5.2):w*.037
          const seed=tissue(filled?'Pip':'Ovule',seedGeo,x+sin(a)*dx*(j-.5),l*(.019+j*.027),z-cos(a)*dx*(j-.5),dx,l*(.055+.082*ovule),dx*.74,filled?seedColor:'#efd993',6)
          seed.rotation.y=-a;seed.rotateZ(.27)
          seed.material=surface(filled?seedColor.getStyle():'#e2bd80',{roughness:.3})
          if(cells)dressSurface(seed.material,f,cells,true,filled?'Pip':'Ovule')
          seed.visible=true
          if(filled&&releasing){
            const inner=tissue('Kernel',seedGeo,seed.position.x,seed.position.y,seed.position.z,
              seed.scale.x*.78,seed.scale.y*.86,seed.scale.z*.76,'#ffefbb',7)
            inner.quaternion.copy(seed.quaternion)
          }
        }
      }
    }else if(cherry){
      const d=Math.min(w*.77,3.2+7.9*ramp(t,0,.34))
      const stone=new T.Color('#e2e6ad').lerp(new T.Color('#cc914f'),ramp(t,.23,.53))
      tissue('Endocarp',close?shape('stone',()=>stoneShape(f)):sphere(32),0,0,0,d,d*1.17,d*.85,stone,2)
      const kernel=d*(.42+.58*ramp(t,0,.42))
      const insideStone=close?shape('kernel',()=>stoneShape(f,true)):sphere()
      tissue('Seed coat',insideStone,0,0,0,kernel*.74,kernel*.91,kernel*.57,'#945832',3)
      tissue(f.day<h.set?'Ovule':'Kernel',insideStone,0,0,0,kernel*.62,kernel*.84,kernel*.49,'#ffeaba',4)
    }else if(orange){
      tissue('Pith',body,0,0,0,w*.925,l*.925,w*.925,'#fff3cb',2)
      citrusInterior(f,inside,(mesh,color,layer)=>{
        mesh.visible=false;head.add(mesh);solid(mesh,color,layer)
      },close,shape,releasing)
    }
  }
  const end=-(apple?.387:cherry?.47:navel?.43:.483)*l
  const apricot=v.kind==='prunusArmeniaca'
  const crown=surface(apricot?'#982036':'#819240',{side:T.DoubleSide})
  crown.color.lerp(new T.Color('#72532d'),Math.max(wilt,ramp(t,.04,.45)))
  const pollen=surface(apricot?'#e2b746':orange?'#f4c158':'#ed9e18',{roughness:.89})
  const filament=surface(apricot?'#fff1fb':'#ffedbb')
  const spent=Math.max(wilt,ramp(shed,.23,.87))
  filament.color.lerp(new T.Color('#a17448'),spent)
  pollen.color.lerp(new T.Color('#75401f'),spent)
  const d=flowerRadius(v)
  const flowerSize=d*(1-.33*wilt)*(.52+open*.48)*(.94+.09*Math.sin(h.phase))
  // The two flower heads carry their own styles. Retain the profile’s
  // original flower traits for the frost and pollination model.
  const petals=spike||pendant?0:profile?Math.min(profile.petals,14):5
  const flowerScale=profile?d/15:1
  // Attach the styles at the actual blossom pole, including its skew and
  // the depression in a navel orange. Specimens with separate walls have
  // no continuous skin across the pole.
  const pole=body&&!composite?new T.Vector3().fromBufferAttribute(body.attributes.position,0).multiply(new T.Vector3(w,l,w)):
    new T.Vector3(0,end,0)
  const bruguiera=v.kind==='bruguieraGymnorhiza'
  const willow=v.kind==='chilopsisLinearis'
  if(bruguiera){
    const red=surface('#b1193d',{side:T.DoubleSide,roughness:.63,bumpMap:tex.body.bump,bumpScale:.11})
    red.color.lerp(new T.Color('#86422b'),Math.max(wilt,t))
    const span=mix(2*flowerSize,w*1.52,shed)
    const tube=shape('mangrove tube'+close,()=>mangroveTube(petals,close))
    const point=shape('mangrove point'+close,()=>mangrovePoint(close))
    for(let i=0;i<=petals;i++){
      const o=part(i?'Calyx point':'Calyx tube',i?point:tube,red,head,0,.5*l,0)
      o.rotation.order='YXZ';o.rotation.x=PI
      o.rotation.y=tau*i/petals+h.phase
      const angle=tau*i/petals+h.phase
      const size=i?1+.054*sin(7.7*i+angle):1
      o.scale.set(span*size,mix(2.27*l,span,shed),span)
      if(i)o.rotation.z=.026*sin(8.2*i)
      solid(o,red.color,2)
    }
  }else if(apple||pome||shed<1&&petals&&!pomegranate){
    for(let i=0;i<5;i++){
      const blade=part('Sepal',shape('sepal'+i,()=>leaf((apple?6:4)*flowerScale*(1+.07*sin(i)),1.15*flowerScale,.22)),crown,head,0,end,0)
      blade.rotation.order='YXZ';blade.rotation.y=tau*(i+.5)/5
      blade.rotation.z=-1.23+1.33*open-.69*shed-.56*wilt;blade.rotation.x=-.36+.32*sin(i)*wilt
      const a=blade.rotation.y,basal=(1-open)*w*.54
      if(v.kind==='pyrusPyrifolia'||v.kind==='cydoniaOblonga')blade.position.y=pole.y
      blade.position.x+=cos(a)*basal+(apple||pome?pole.x:0)
      blade.position.z-=sin(a)*basal
      blade.scale.setScalar((.9+.10*open)*(apple||pome?1-.48*shed*(1-ramp(t,.02,.63)):1-shed))
    }
  }
  if(orange){
    const seat=v.kind==='citrusReticulata'?.45:.47
    const greenCap=part('Calyx',sphere(16),green,head,0,l*seat,0)
    const radius=Math.max(3.4,w*.15)
    greenCap.scale.set(radius,1.5,radius)
    for(let i=0;i<5;i++){
      const sepal=part('Calyx lobe',leaf(radius*.8,radius*.18,.3),green,head,0,l*(seat+.008),0)
      sepal.rotation.y=i*tau/5
      sepal.rotation.z=-.18
    }
    if(navel&&t>.06){
      const disk=part('Navel',new T.TorusGeometry(w*.047,w*.020,9,32),crown,head,pole.x,pole.y-.23,0)
      disk.scale.setScalar(ramp(t,.06,.18))
      disk.rotation.x=Math.PI/2
    }
  }
  if(shed<1&&petals){
    if(apricot){
      const cup=part('Floral cup',shape('apricot cup',apricotCup),crown,head,0,end,0)
      cup.scale.setScalar(flowerSize*(1-shed))
      solid(cup,crown.color,2)
    }
    const silk=surface('#fffbfa',{side:T.DoubleSide,map:tex.petal,bumpMap:tex.petal,bumpScale:.026,roughness:.69,emissive:'#5d2d24',emissiveIntensity:.13})
    silk.color.lerp(new T.Color(v.flower),profile?.89:(.77*(1-open))+(v.key==='pearl'?.23:0))
    if(apricot){
      silk.color.set('#f5b7cc').lerp(new T.Color('#fffbff'),open)
      silk.emissive.set('#302444')
    }
    if(bruguiera)silk.color.set('#e4a867')
    silk.color.lerp(new T.Color(h.reason==='Cold injury'?'#73452e':'#a96a39'),wilt)
    if(willow){
      // The corolla detaches as one piece. Its four stamens are borne
      // on the inside of the tube, leaving the style on the ovary.
      const lost=dryFlower?0:ramp(shed,.08,.97)
      if(lost<1){
        silk.map=null
        silk.vertexColors=true
        silk.color.set('#ffffff').lerp(new T.Color('#975f49'),wilt)
        const bell=part('Trumpet',willowTrumpet(distantFlower?'distant':close?'study':'canopy',clamp(open-.52*wilt)),silk,head,0,end,0)
        bell.rotation.x=PI+lost*.6
        bell.scale.setScalar(2*flowerSize*(1-lost**3))
        bell.position.y-=flowerSize*1.2*lost
        bell.position.z+=flowerSize*.4*lost
        if(!distantFlower)for(const side of [-1,1])for(const pair of [0,1]){
          const x=side*(.055+.05*pair),y=.51-.11*pair,z=-.104+.04*pair
          const path:XYZ[]=[[x,.26,z],[x,.36,z*.65],[x*.74,y,z*.8]]
          part('Filament',curve(path,.005,.8),filament,bell)
          part('Anther',sphere(9),pollen,bell,...path[2]).scale.set(.014,.022,.011)
        }
      }
    }else for(let i=0;i<petals;i++){
      const a=tau*i/petals+h.phase+(apricot?.128:.06)*sin(i+3)
      // Even the last petal of a many-petalled flower finishes its arc.
      const delay=.62*i/Math.max(1,petals-1)
      const lost=dryFlower&&i>=3?0:ramp(shed,.05+delay,.36+delay)
      if(lost>=1)continue
      const blade=apricot?apricotPetal:petal
      const o=part('Petal '+(i+1),blade(f,i,flowerSize*(.94+.10*cos(i*413+h.phase)),clamp(open+.045*sin(a)-wilt*(.42+.16*sin(a))),distantFlower),silk,head,0,end,0)
      o.rotation.order='YXZ';o.rotation.y=a;o.rotation.z=(.125+.036*cos(i))*open+lost*1.72
      o.position.addScaledVector(new T.Vector3(sin(a),-.18,cos(a)),(1.35*flowerScale*open+lost*flowerSize*.89))
      o.position.z+=flowerSize*.4*lost
      o.position.y-=flowerSize*lost*1.2
      o.rotation.x=.48*wilt*sin(a)
      o.scale.setScalar(1-lost**3)
      if(bruguiera){
        o.rotation.x+=(1.15+.11*sin(7*i))*open
        o.scale.multiply(new T.Vector3(.23,.74,.77))
        if(close){
          const hairs=new Fibers(4)
          const tip=new T.Vector3().fromBufferAttribute(o.geometry.attributes.position,o.geometry.attributes.position.count-1)
          for(const j of [-1,0,1])hairs.strand(q=>tip.clone().add(new T.Vector3(
            j*.062*q,-.047*q*q,.17*q*(1+.14*sin(i+j)) ).multiplyScalar(flowerSize)),
            .011*flowerSize,new T.Color('#a16831'),new T.Color('#fff4d6'))
          const brush=part('Corolla bristles',hairs.geometry(),surface('#ffffff',{vertexColors:true}),head)
          brush.position.copy(o.position);brush.rotation.copy(o.rotation);brush.scale.copy(o.scale)
        }
      }
    }
    // A single pollen disk represents the anthers below screen resolution.
    if(distantFlower&&!willow){
      const r=flowerSize*open*(1-shed)
      part('Pollen disk',sphere(6),pollen,head,0,end-r*.095,0).scale.set(r*.48,r*.26,r*.48)
    }else if(!willow){
      const n=pomegranate?63:apricot?27:profile?Math.max(5,Math.min(25,4*petals)):orange?26:21,budGeo=sphere(9)
      for(let i=0;i<n;i++){
        const a=(pomegranate||apricot?i*2.4:i*tau/n)+.1*sin(i+2)
        const len=flowerSize*((apricot?.42:.33)+.14*sin(i*16+h.phase))
        const delay=.16*(.5+.5*sin(7*i+h.phase))
        const x=sin(a),z=cos(a),s=1-ramp(shed,.37+delay,.84+delay)
        if(!s)continue
        const rad=apricot?flowerSize*(.12+open*(.11+.28*(i%3)/2+.105*cos(4.53*i+h.phase))):
          flowerSize*(.12+.15*open+.05*sin(i)+(pomegranate?.112*(i%3-1)*open:0))
        const tip:XYZ=[x*rad,-len,z*rad]
        const base=flowerScale*(apricot?1.46:1),bend=apricot?.11*rad*sin(7*i+h.phase):0
        const path:XYZ[]=[[x*base,(apricot?.09:-.25)*flowerScale,z*base],[x*rad*.62+z*bend,-len*.59,z*rad*.62-x*bend],tip]
        const rod=part('Filament',curve(path,(apricot?.128:.104)*flowerScale,.8),filament,head,0,end,0)
        rod.scale.setScalar(s)
        const sac=part('Anther',budGeo,pollen,head,x*rad*s,end-len*s,z*rad*s)
        sac.scale.set(.62*s,1.25*s,.58*s).multiplyScalar(flowerScale);sac.rotation.z=.4*cos(i)
        if(apricot){
          sac.scale.multiply(new T.Vector3(.83,.68,.74))
          sac.rotation.set(.81+.46*cos(i*13),a,.51*sin(i*4))
        }
        if(pomegranate)sac.scale.multiplyScalar(.69)
      }
    }
  }
  if(petals&&!distantFlower){
    // Petal fall and loss of the style are separate events. Keep a failed
    // blossom together, and leave the dry styles in the eye of a pome.
    const keep=apple||pome
    const drops=orange||cherry||profile?.anatomy==='stone'
    const age=(Math.min(f.day,h.end)-h.fall)/(h.set-h.fall)
    const dry=Math.max(wilt,ramp(age,-.15,.56))
    const fall=drops&&!dryFlower?clamp((age-.55)/.43):0
    const remain=keep||dryFlower?1:drops?1-ramp(fall,.7,1):1-ramp(age,.47,.97)
    if(drops&&!dryFlower){
      // A small, flattened scar fills the socket as the base loosens.
      const size=ramp(age,.36,.56)*(.275*flowerScale+.011*w)*(navel?1-ramp(t,.06,.18):1)
      if(size>0){
        const scar=part('Style scar',sphere(14),surface('#80562f',{roughness:.94}))
        scar.position.copy(pole)
        scar.scale.set(size,.28*size,size*.92)
      }
    }
    if(remain>0){
      const style=surface(apricot?'#fff5df':'#d4b953'),stigma=surface(apricot?'#e0c576':'#86a137')
      style.color.lerp(new T.Color('#86502a'),dry)
      stigma.color.lerp(new T.Color('#523420'),dry)
      const radius=flowerScale*.16*(1-.48*dry)
      const origin=pole.clone()
      if(fall){
        // Clear the rind, then tumble down in the stalk's reference frame.
        const drop=2.4*Math.max(w,l,stem,d)*fall**2
        const travel=new T.Vector3(.17*d*fall,-drop,0)
        if(placement!=='shoot')travel.applyQuaternion(hinge.quaternion.clone().invert())
        origin.add(travel)
        origin.y-=.44*w*fall
      }
      for(let i=0;i<(keep?5:1);i++){
        const a=i*tau/5+.22*sin(h.phase+i),x=sin(a),z=cos(a)
        const length=flowerSize*(willow?1.07:.45)*(1-dry*(keep?.84:.62))*(1+.12*cos(7*i+h.phase))
        const spread=flowerScale*(1-.48*dry),curl=length*.45*dry
        const point=(u:number):XYZ=>[
          x*spread*u+z*curl*u*u,
          -length*u*(1-.33*dry*u*u),
          z*spread*u-x*curl*u*u]
        const tip=point(1)
        const path:XYZ[]=[[0,radius*.4,0],point(.32),point(.66),tip]
        const rod=part('Style',curve(path,radius,.67,true),style)
        rod.position.copy(origin);rod.scale.setScalar(remain)
        rod.rotation.set(fall*1.13,0,fall*3.6)
        const bud=part('Stigma',sphere(10),stigma)
        bud.position.set(...tip).multiplyScalar(remain).applyQuaternion(rod.quaternion).add(origin)
        bud.scale.setScalar(flowerScale*.68*(1-.74*dry)*remain)
      }
    }
  }
  // Treely already owns the moving pedicel and the two leaves on its spur.
  // Seat the fruit's upper pole at the end of that stalk before tracing a cut.
  if(placement==='shoot'){
    stalk.removeFromParent();twig.removeFromParent()
    hinge.position.set(0,insertion,0);hinge.quaternion.identity()
  }
  // The pedicel and leaves begin in the branch frame. Preserve their world
  // transforms while putting every surface in the same mm space for tracing.
  const maple=v.kind==='acerRubrum'&&separate
  if(maple&&studio&&detach){
    // The camera travels with just the selected half. The sibling stays
    // in the stalk frame until its own abscission, even on reverse seeks.
    const fixed=new T.Group()
    fixed.position.copy(hinge.position);fixed.position.y+=detach**2*(l+w+stem)
    fixed.rotation.set(-.07,0,h.skew*.33)
    root.add(fixed)
    for(const {mesh} of tissues)if(mesh.userData.individual!==h.p.seed){
      fixed.add(mesh)
      mesh.position.add(head.position)
      if(detach===1)mesh.visible=false
    }
    if(detach===1)for(let i=tissues.length-1;i>=0;i--)
      if(tissues[i].mesh.userData.individual!==h.p.seed)tissues.splice(i,1)
  }
  const freed=releasing||maple&&!studio&&f.releaseView?freeSeeds(f,head,tissues,studio,cells):undefined
  const cutRadius=(freed?.span??w)*.5
  if(studio&&inspection(f)){
    for(const part of root.children)if(part!==hinge)part.visible=false
  }
  if(cuts.length&&visible&&!freed){
    for(const part of [...root.children]){
      if(!(part instanceof T.Mesh)||!part.visible)continue
      head.attach(part)
      solid(part,part===stalk?'#d3b270':part.name==='Leaf'?'#b6d065':'#b69862',9)
    }
  }
  const clipping=cuts.length?section(head,tissues,cutRadius,h.phase,cuts,cells?{cells,halfHeight:freed?cutRadius:l*.5,swell:f.swell,
    pomegranate,pinkNavel:v.key==='orange-cara-cara',pawpaw:v.kind==='asiminaTriloba',
    stain:v.kind==='peach'?ramp(t,.52,.93)*(v.key==='redhaven'?1:.4):0}:undefined):null
  const updateCut=clipping?.update??(()=>{})
  const center=()=>{
    const a=new T.Vector3(0,petals?end*(.84+.57*(1-open))*(1-ramp(shed,.6,1)):0,0)
    if(willow)a.y-=flowerSize*.70*(1-ramp(shed,0,.9))
    if(freed)a.lerp(freed.center,freed.focus)
    return head.localToWorld(a)
  }
  const reach=v.kind==='acerRubrum'&&separate?l*1.48:v.kind==='corylusColurna'?w*(1.48+.12*f.opening):profile?.opening==='valves'?w*(1+.63*f.opening):w
  const frameSpan=Math.max(reach,profile?0:apple?13:11,w,structure==='mangrove'?l*(1+3.9*ramp(t,.09,.93)):v.kind==='cashew'?l*1.4:l,(petals?1-ramp(shed,.50,1):0)*flowerSize*(1.49+.99*open),
    cherry&&studio?stem*(.81-(dryFlower?.235*wilt:0))+.66*l:0)*.001
  const span=freed?mix(frameSpan,freed.span*.001,freed.focus):frameSpan
  function dispose(){
    root.traverse(o=>{
      if(o instanceof T.Mesh){materials.add(o.material);geometries.add(o.geometry)}
      if(o instanceof T.InstancedMesh)o.dispose()
    })
    for(const g of geometries)if(!shared.has(g))g.dispose()
    for(const m of materials)m.dispose()
    root.removeFromParent()
  }
  const contact=freed?[...freed.active] as Part[]:tissues.filter(t=>t.layer===0||['Nut shell','Scale seed','Seed coat','Floss','Aril','Blue aril'].includes(t.mesh.name)&&!!separate).map(t=>t.mesh)
  return {root,head,contact,cutRadius,freed,landingSkin,visible,span,center,spurWeight:onShoot?1-release:0,socketDiameter:w*.001,stem:stem*.001,leafLength,stemTilt,updateCut,moveCut:clipping?.move,dispose,tissues}
}
export type Study=ReturnType<typeof specimen>
