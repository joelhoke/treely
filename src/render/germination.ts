import {rootSucker,type ParentBark} from './sucker.js'
import {shootRadius,woodPoint} from './attachment.js'
import {supportSurface} from './impact.js'
import {restingShell} from '../engine/dispersal.js'
import {blueAril} from './traveler.js'
import {seedFinish,shapeCoat,surfaceMarks,seedWings} from './seedCoats.js'
import * as T from 'three'
import {randomSource,clamp,mix,smooth,type Specimen,type Species} from '../engine/index.js'
const {cos,sin,PI}=Math
const V=T.Vector3
const attr=(a:number[],n:number)=>new T.Float32BufferAttribute(a,n)
function grainTexture(seed:number,fibers:boolean,finish:ReturnType<typeof seedFinish>) {
  const c=document.createElement('canvas')
  c.width=512;c.height=256
  const ctx=c.getContext('2d')!,rand=randomSource(seed+(finish?.hash??0))
  ctx.fillStyle='#e8d7bc';ctx.fillRect(0,0,512,256)
  for(let i=0;i<24000;i++){
    const x=rand()*512,y=rand()*256
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.strokeStyle=rand()<.48?'#44291645':'#fff6e330'
    ctx.lineWidth=rand()*1.8+.12
    ctx.quadraticCurveTo(x+rand()*4,y+rand()*4,x+rand()*3,y+(fibers?46:11)*rand());ctx.stroke()
  }
  if(finish)surfaceMarks(ctx,finish,seed)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t
}
function blade(slender:boolean) {
  const pos:number[]=[],idx:number[]=[],colors:number[]=[]
  for(let j=0;j<=14;j++)for(let i=0;i<=4;i++){
    const v=j/14,u=i*.25-.5
    const w=(slender?.046:.37)*Math.pow(sin(PI*v),.64)*(.65+.7*v)
    const x=u*w,k=pos.length/3
    pos.push(x,v,.16*v*v+Math.abs(x)*.31)
    const l=.63+.56*v+(i===2?.27:0)
    colors.push(.34*l,.65*l,.087*l)
    if(j&&i)idx.push(k-6,k-5,k,k-6,k,k-1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',attr(pos,3));g.setAttribute('color',attr(colors,3))
  g.setIndex(idx);g.computeVertexNormals();return g
}
// Dimensions in this group are fractions of dispersal-unit length. The
// magnification for a 2 mm birch seed is set by the camera, never the mesh.
export function germination(p:Species,seed:number,bark?:ParentBark,timber?:T.BufferGeometry){
  if(p.origin.route==='sucker')return rootSucker(p,seed,bark)
  const group=new T.Group(),shell=new T.Group()
  const o=p.origin,acorn=o.kind==='acorn',palm=o.route==='palm',prop=o.route==='propagule'
  const rest=restingShell(p)
  const pit=p.display?.kind==='drupe'||p.origin.kind==='acorn'||['peach','cherry','olive','mango','dogwood','avocado','oak'].includes(p.form)
  const lift=o.route==='lift'&&!pit,L=o.mm/1000
  group.scale.setScalar(L)
  group.add(shell)
  const finish=seedFinish(p)
  const map=grainTexture(seed,palm,finish)
  const floater=o.kind==='float'
  const coats:Record<string,string>={
    locust:'#542c1c',ironwood:'#b66934',khejri:'#b7824b',tamarind:'#491e10',paloVerde:'#64402a',
    hevea:'#905840',lychee:'#3f1d11',whitebark:'#553c2c',macadamia:'#7b4123',persimmon:'#733316',
    silkFloss:'#281916',yulan:'#bc4027',goldenRain:'#2a211a',coral:'#ba190d',rimu:'#352b1e',
    flame:'#efad28',bottle:'#efad28',kowhai:'#efad28'
  }
  const seedColor=finish?.color??coats[p.form]??(floater?p.display!.fruitColor:prop?'#526629':palm?'#905224':acorn?'#8c4a1f':p.form==='ginkgo'?'#cdb888':p.form==='pine'?'#62402c':'#785338')
  const skin=new T.MeshStandardMaterial({color:seedColor,map,bumpMap:map,bumpScale:.09,roughness:acorn?.46:.74})
  if(finish){
    skin.vertexColors=true
    if(!floater)skin.color.set(0xffffff)
    skin.roughness=finish.roughness
    skin.bumpScale=finish.relief
  }
  if(['lychee','tamarind','hevea','locust','macadamia','persimmon'].includes(p.form)){
    skin.roughness=.29
    skin.bumpScale=.028
  }
  const scar=new T.MeshStandardMaterial({color:'#b68b5b',map,roughness:.92})
  const membrane=new T.MeshStandardMaterial({color:'#cfb276',side:T.DoubleSide,map,roughness:.85})
  function mesh(parent:T.Group,g:T.BufferGeometry,m:T.Material){
    const v=new T.Mesh(g,m);v.castShadow=v.receiveShadow=true;parent.add(v);return v
  }
  const profile:T.Vector2[]=[]
  const rings=finish?.rings??34
  for(let i=0;i<=rings;i++){
    const v=i/rings
    const r=o.width*.5*(acorn?Math.pow(sin(PI*v),.32)*(1.21-.42*v):prop?Math.pow(sin(PI*v),.24):
      Math.pow(sin(PI*v),palm?.49:.54)*(1.14-.28*v))
    profile.push(new T.Vector2(r,v-1))
  }
  const slices=finish?.slices??(p.form==='peach'?96:42)
  const coat=new T.LatheGeometry(profile,slices)
  const a=coat.getAttribute('position')
  if(finish)shapeCoat(coat,p,finish,seed)
  else for(let i=0;i<a.count;i++){
    const x=a.getX(i),y=a.getY(i),z=a.getZ(i),ph=Math.atan2(z,x)
    const furrow=p.form==='peach'?.054*sin(ph*17+4*sin(11*y+2*ph))+.04*cos(27*ph+22*y)-.15*Math.exp(-Math.abs(x)*115):0
    const riffle=1+furrow+(palm?.063* cos(ph*3):p.form==='ginkgo'?.057*cos(ph*2):.012*cos(7*ph))+.009*sin(13*ph+7*y)
    if(p.form==='barringtonia'){
      const box=(1+.32*y)*(1+.14*cos(4*ph))
      a.setXYZ(i,x*box,y,z*box)
    }else if(['locust','khejri','ironwood','tamarind','paloVerde','coral','guanacaste','persimmon','starfruit'].includes(p.form)){
      const notch=.29*Math.exp(-65*(y+.53)**2)
      a.setXYZ(i,x*(1+.115*cos(2*ph)),y,z*.66-(z>0?z*notch:0))
    }else if(p.form==='blackMangrove'||p.form==='sandbox')a.setXYZ(i,x,y,z*.53)
    else if(p.form==='beech'||p.form==='lenga'){
      const ridge=1+.24*cos(3*ph)
      a.setXYZ(i,x*ridge,y,z*ridge)
    }else if(p.form==='coco'){
      const groove=Math.exp(-180*x*x)
      a.setXYZ(i,x*riffle,y+.17*groove*Math.max(0,-2*y-1),z*(.77-.39*groove))
    }else a.setXYZ(i,x*riffle,y,z*riffle*(o.kind==='double'?.64:.99))
  }
  if(!finish)coat.computeVertexNormals()
  const body=mesh(shell,coat,skin)
  let upper:T.Mesh|undefined,inside:T.Mesh|undefined
  if(pit||lift||palm||o.route==='retained'&&!floater){
    // Split the lathed surface on the suture. Hinge the upper half at
    // the far end while a radicle and shoot emerge at the near end.
    const rim=coat.clone(),kernel=coat.clone(),index=coat.index!.array
    const half=index.length/2
    rim.setIndex(new T.BufferAttribute(index.slice(half),1))
    coat.setIndex(new T.BufferAttribute(index.slice(0,half),1))
    skin.side=T.DoubleSide
    upper=mesh(shell,rim,skin)
    upper.rotation.z=-PI/2
    // Follow every cross-section, including the flattened floaters and
    // deeply notched grains. A generic ellipsoid can pierce a closed coat.
    inside=mesh(shell,kernel,new T.MeshStandardMaterial({color:p.form==='avocado'?'#e7d295':'#b28a53'}))
    inside.name='Seed interior'
    inside.rotation.z=-PI/2
    inside.scale.set(.82,1,.82)
  }
  shell.name='Dispersal unit'
  if(prop){
    const tip=new T.MeshStandardMaterial({color:0x904628})
    const ring=new T.MeshStandardMaterial({color:0xc8bd53})
    const point=mesh(shell,new T.SphereGeometry(1,20,12),tip)
    point.scale.set(.092,.024,.024);point.position.x=-.92
    const collar=mesh(shell,new T.CylinderGeometry(.023,.028,.047,20),ring)
    collar.rotation.z=Math.PI/2;collar.position.x=-.058
    const bud=mesh(shell,new T.SphereGeometry(1,16,12),new T.MeshStandardMaterial({color:0x87ac36}))
    bud.position.x=.014;bud.scale.set(.048,.017,.019)
  }
  if(p.form==='blackwood'){
    skin.color.set('#291b16')
    const loop=new T.TorusGeometry(.414,.049,8,48,5.95)
    const cord=mesh(shell,loop,new T.MeshStandardMaterial({color:'#bf3617'}))
    cord.position.x=-.54
    cord.scale.set(1.22,.79,1)
  }
  if(p.form==='traveler'){
    skin.color.set('#24191a');skin.roughness=.4
    const aril=blueAril(o.width)
    aril.castShadow=aril.receiveShadow=true
    shell.add(aril)
  }
  body.rotation.z=-PI/2
  if(acorn||palm||o.kind==='nut'&&p.form!=='traveler'&&!finish){
    const cap=mesh(shell,new T.SphereGeometry(1,24,12),scar)
    const radius=o.width*(acorn?.369:.18)*(finish?.breadth??1)
    cap.position.x=-.974;cap.scale.set(.035,radius,radius)
  }
  if(p.form==='elm'){
    const disc=mesh(shell,new T.SphereGeometry(1,28,12),membrane)
    disc.rotation.x=.46
    disc.scale.set(.85,.072,.72);disc.position.x=-.5
  }
  if(o.kind==='twin'){
    for(const side of [-1,1]){
      const wing=mesh(shell,blade(false),membrane)
      wing.name='Long calyx wing'
      wing.rotation.order='ZYX';wing.rotation.set(.32*side,.39*side,PI/2+.37*side)
      wing.position.set(-.83,side*.12,0);wing.scale.set(1.87,4.35,2.45)
    }
  }
  if(finish)seedWings(shell,p,finish,membrane)
  else if(o.kind==='samara'||o.kind==='wing'||o.kind==='double'&&p.form!=='elm'){
    const bilateral=o.kind==='double',bract=p.form==='hornbeam'
    if(bract||p.form==='lime')membrane.color.set('#bea556')
    if(p.treeVariety==='japanese-bloodgood')membrane.color.set(p.display!.fruitColor)
    for(const side of bract?[-1,0,1]:bilateral?[-1,1]:[1]){
      const g=blade(false)
      const wing=mesh(shell,g,membrane)
      wing.rotation.order='ZYX';wing.rotation.y=1.23;wing.rotation.z=1.43+side*(bilateral?1.12:.19)
      wing.position.set(-.48,0,0);wing.scale.setScalar(bilateral?(side>0?.92:1.08):o.kind==='samara'?3.21:2.16)
      if(bract){wing.rotation.z=1.51+side*.59;wing.scale.set(1.39,side?1.42:2.34,1.2)}
      if(p.form==='lime'){wing.position.x=-.86;wing.scale.set(.93,2.11,.96)}
    }
  }
  const rnd=randomSource(seed+728)
  if(o.kind==='cotton'){
    const fluff=new T.MeshStandardMaterial({color:0xf3ebda})
    for(let i=0;i<22;i++){
      const hair=mesh(shell,new T.SphereGeometry(1,5,5),fluff)
      hair.position.set(-1.12,.24*rnd(),rnd()-.5)
      hair.rotation.z=1.02+.86*rnd();hair.scale.set(.012,.61+rnd()*.7,.012)
    }
  }
  const support=supportSurface(shell)
  const green=new T.MeshLambertMaterial({color:0x95ad4c})
  const ivory=new T.MeshStandardMaterial({color:0xf5d8a2})
  const bladeMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83})
  const traveler=p.form==='traveler'
  const cotyledons=o.cotyledons
  const n=cotyledons+(traveler?1:palm?3:2)
  const thin=cotyledons>3||p.form==='maple'||o.route==='spear'&&!traveler
  const sheet=blade(thin),first=thin?blade(cotyledons>3||o.route==='spear'):sheet
  const leaves=Array.from({length:n},(_,i)=>{
    const cot=i<cotyledons
    const leaf=mesh(group,cot?sheet:first,bladeMat)
    leaf.name=cot?'Cotyledon':'First true leaf'
    return leaf
  })
  const normal=new V(),side=new V(),tangent=new V(),front=new V(0,0,1)
  function tube(material:T.Material,name:string){
    const res=20,N=material===green&&timber?Number(timber.userData.stemSides):12
    const g=new T.BufferGeometry(),idx:number[]=[]
    const ends=(res+1)*N
    for(let j=0;j<N;j++){
      const next=(j+1)%N
      idx.push(ends,next,j,ends+1,res*N+j,res*N+next)
      for(let i=1;i<=res;i++){
        const k=i*N+j,r=i*N+next
        idx.push(k-N,r-N,r,k-N,r,k)
      }
    }
    const pos=new T.BufferAttribute(new Float32Array((ends+2)*3),3)
    g.setAttribute('position',pos);g.setIndex(idx)
    const tube=mesh(group,g,material),pt=new V(),base=new V(),top=new V()
    tube.name=name;tube.frustumCulled=false
    return (curve:T.CubicBezierCurve3,radius:number,visible:boolean,join=0)=>{
      tube.visible=visible
      if(!visible)return
      pos.setXYZ(ends,...curve.v0.toArray());pos.setXYZ(ends+1,...curve.v3.toArray())
      for(let i=0;i<=res;i++){
        const t=i/res
        curve.getPoint(t,pt);curve.getTangent(t,tangent)
        normal.crossVectors(tangent,front).normalize()
        side.crossVectors(tangent,normal).normalize()
        const rr=radius*(1-.32*t)
        for(let j=0;j<N;j++){
          const f=j*PI*2/N
          base.copy(normal).multiplyScalar(cos(f)).addScaledVector(side,sin(f)).multiplyScalar(rr)
          if(join&&timber){
            const rings=timber.getAttribute('position')
            top.fromBufferAttribute(rings,j).multiplyScalar(radius*(1-t))
            top.addScaledVector(tangent.fromBufferAttribute(rings,N+1+j),radius*.68*t)
            base.lerp(top,join)
          }
          pos.setXYZ(i*N+j,pt.x+base.x,pt.y+base.y,pt.z+base.z)
        }
      }
      pos.needsUpdate=true;g.computeVertexNormals()
      if(join&&timber){
        const normals=g.getAttribute('normal'),rings=timber.getAttribute('normal')
        for(let i=0;i<ends;i++){
          const t=Math.floor(i/N)/res
          base.fromBufferAttribute(rings,i%N).lerp(top.fromBufferAttribute(rings,N+1+i%N),t)
          normal.fromBufferAttribute(normals,i).lerp(base,join).normalize()
          normals.setXYZ(i,normal.x,normal.y,normal.z)
        }
      }
    }
  }
  // A compact section of the germination site recedes before the woody graph.
  const site=new T.Group()
  group.add(site)
  const fork=o.deposited==='fork'
  if(o.deposited){
    // A shallow pocket, open toward the viewer. Keep the tracked seed
    // free of debris and use an independent stream for site dressing.
    const scatter=randomSource(seed+6734)
    const soil=new T.MeshStandardMaterial({map,color:0x634029,bumpMap:map,bumpScale:.087,roughness:.97})
    for(let i=0;i<77;i++){
      const a=2.4*i,r=(fork?.64:1.02)+scatter()*(fork?.6:1.02)
      const stone=mesh(site,new T.DodecahedronGeometry(.031+scatter()*.129),i%7?soil:scar)
      stone.position.set(-.46+r*cos(a),fork?-.04-.078*r:.042*scatter(),r*sin(a)*(fork?.72:1))
      stone.scale.y=.42+scatter()*.73;stone.rotation.y=a
    }
    if(fork){
      const humus=mesh(site,new T.SphereGeometry(1,26,15),soil)
      humus.scale.set(1.52,.3,1);humus.position.set(-.39,-.303,-.08)
    }
  }
  if(fork){
    site.name='Host fork'
    for(const sign of [-1,1]){
      const limb=new T.CatmullRomCurve3([new V(-.4,-4,-.44),new V(-.33,-1.1,-.51),new V(-.4+sign*1.35,.24,-.72),new V(sign*3.7,3,-1.3)])
      mesh(site,new T.TubeGeometry(limb,34,.81,17),skin)
    }
  }else if(o.deposited==='cache'){
    site.name='Nutcracker cache'
    for(const sign of [-1,1]){
      const nut=mesh(site,coat,skin)
      nut.rotation.z=-1.33+sign*.37
      nut.rotation.y=sign*.46
      nut.position.set(.02+sign*.78,.24,-.76)
    }
    const litter=new T.MeshStandardMaterial({color:0x9e672e})
    const scatter=randomSource(seed+497)
    for(let i=0;i<12;i++){
      const needle=mesh(site,new T.CylinderGeometry(.007,.022,.87+scatter()*.61,5),litter)
      const angle=2.4*i
      needle.rotation.set(0,angle+scatter(),1.51)
      needle.position.set(-.49+1.3*cos(angle),.065,1.21*sin(angle))
    }
  }
  const stem=tube(green,'Emerging shoot'),root=tube(ivory,'Radicle')
  const roots=Array.from({length:prop?7:0},()=>tube(ivory,'Anchor root'))
  const lean=.73+.42*rnd(),curl=rnd()-.5
  const unfurl=leaves.map(()=>({delay:.013*rnd(),roll:.38*(rnd()-.5)}))
  const mouth=new V(),junction=new V(),tip=new V(),pivot=new V(),ground=new V()
  const shellCenter=new V(),atNode=new V()
  function update(s:Specimen,foliage:boolean,time=0,wind=0){
    const m=s.maturity,v=s.seedling
    group.visible=v.visible
    if(!group.visible)return
    const close=smooth((m-.089)/.045)
    group.position.y=fork?2.35*L*(1-close):0
    site.visible=!!o.deposited&&close<1
    site.position.y=fork?-1.35*close:-.61*close
    site.scale.setScalar(1-close)
    const water=v.water/L
    const e=v.extension/L,base=prop?0:floater?Math.max(rest.base,water+.27*rest.base):rest.base
    const arch=sin(PI*v.rise)*lean,hook=lift?arch:.34*arch
    // Hold the coat on the shoot until the folded seed leaves emerge.
    const drop=lift?clamp((m-.122)/.029):0
    const r=shootRadius(s)/L,rootRadius=.68*r*smooth(v.root*4)
    const split=upper?smooth((m-(floater?.052:.008))/.047)*(p.form==='avocado'?.49:pit?.31:.16):0
    if(upper&&inside){
      upper.rotation.z=-PI/2+split
      upper.position.set(cos(split)-1,sin(split),0)
      // The embryo moves with the kernel as the coat opens. Keep the
      // junction just inside its nose, even on wide-opening stones.
      const tilt=split*.5
      inside.rotation.z=-PI/2+tilt
      inside.position.set(cos(tilt)-1,sin(tilt),0)
      mouth.set(0,-.2*rootRadius,0).applyQuaternion(inside.quaternion).add(inside.position)
    }
    const buried=smooth((m-.218)/.089)
    shell.visible=prop?!s.active:buried<1
    shell.rotation.set(0,0,prop?v.pitch:rest.angle-(lift?1.36*v.rise:0))
    if(floater)shell.rotation.z+=.11*sin(m*94)*(v.drift/L)
    shell.position.set(prop||floater?v.drift/L:0,prop?Math.max(e,.82*v.rise):base,0)
    junction.copy(mouth).applyQuaternion(shell.quaternion).add(shell.position)
    tip.set(.23*hook,e,.39*curl*hook)
    if(lift){
      tip.y=Math.max(junction.y,e)
      if(floater)tip.x+=v.drift/L
      shell.position.add(tip).sub(junction)
      junction.copy(tip)
      if(drop>0){
        // Peel away from the axis, accelerate under gravity, then tumble
        // about the centre. The lower rim follows the soil as it rocks.
        shellCenter.set(-.5,0,0).applyQuaternion(shell.quaternion).add(shell.position)
        const peel=smooth(drop/.39)
        const roll=smooth((m-.151)/.023),rock=sin(roll*PI*2)*(1-roll)
        shellCenter.x-=.64*peel+.67*drop+.18*roll
        shellCenter.z-=drop*(.4+.27*curl)
        shell.rotation.set(.39*sin(PI*drop)+.13*rock,(.31+.41*curl)*drop+.28*roll,
          rest.angle-1.36+1.36*drop+.23*sin(PI*drop)+.14*rock)
        pivot.set(-.5,0,0).applyQuaternion(shell.quaternion)
        const floor=support(shell.quaternion,shell.scale)+pivot.y
        shellCenter.y=mix(shellCenter.y,floor,drop*drop)+.073*Math.abs(rock)
        shell.position.copy(shellCenter).sub(pivot)
      }
    }else if(!prop){
      // Grow from the kernel toward the first node on all three axes.
      // A short palm shoot must clear even a tall nut before bending away.
      tip.addScaledVector(junction,1-v.rise)
    }
    if(prop){
      tip.copy(shell.position)
      for(const [i,grow] of roots.entries()){
        const angle=i*2.39996,reach=v.root*(.18+.046*(i%4))
        const q=new V().set(-.89,0,0).applyQuaternion(shell.quaternion).add(tip)
        const b=q.clone().add(new V(cos(angle)*reach,-reach*.38,sin(angle)*reach))
        grow(new T.CubicBezierCurve3(q,q.clone().lerp(b,.4),b,b.clone().add(new V(0,-.23*v.root,0))),.007*v.root,v.root>0)
      }
    }
    shell.position.y-=buried*(prop?1.1:o.width*.91)
    // A radicle first emerges through the aperture. The shoot grows
    // between that same junction and the seed as the hypocotyl lifts.
    ground.copy(junction).multiplyScalar(1-smooth(v.rise*(lift?4.2:1.28)))
    const shoot=new T.CubicBezierCurve3(ground,ground.clone().lerp(tip,.36).add(new V(-.26*hook,0,0)),
      ground.clone().lerp(tip,.74).add(new V(-.64*hook,.53*hook,.31*curl*hook)),tip)
    if(!lift){
      // A retained seed stays beside the stem. Bend out of the opening
      // at the tip of the shoot without curling back through the kernel.
      shoot.v1.x=shoot.v2.x=ground.x
      shoot.v1.z=shoot.v2.z=ground.z
    }
    // Turn the root onto the shoot's tangent as the two meet. The young
    // shoot starts at the root's width and thickens as it straightens.
    const emergence=smooth(v.rise*7)
    const exit=new V(.16,-.08,0).lerp(new V().subVectors(ground,shoot.v1).setLength(.21),emergence)
    const rootTip=new V(.18*v.root,base*(1-v.rise)-(fork?3.1:.98)*v.root,.12*v.root)
    const radicle=rootRadius*(1-smooth((m-.18)/.08))
    root(new T.CubicBezierCurve3(ground,exit.multiplyScalar(v.root).add(ground),
      rootTip.clone().add(new V(.08*v.root,.38*v.root,0)),rootTip),radicle,!prop&&radicle>0)
    const girth=r*mix(.68,1,smooth(v.rise)),join=smooth((m-.11)/.025)
    stem(shoot,girth*emergence,!prop&&!s.active&&emergence>0,join)
    if(s.active)woodPoint(atNode,s,4,time,wind).divideScalar(L)
    // On palms the first blades stay on the elongating leader while
    // there is too little space between frond nodes for open leaflets.
    const len=palm?.87+.18*Math.max(0,s.height/L-1):prop?.26:clamp(.043/L,.54,5.6)
    for(let i=0;i<n;i++){
      const leaf=leaves[i],cot=i<cotyledons,j=cot?i:i-cotyledons
      const {delay,roll}=unfurl[i]
      const start=cot?(lift?.099:.086):cotyledons?.128:prop?.096:.083
      const opening=smooth((m-start-delay*.52-(cot?.001:.014)*j)/(cot?(lift?.043:.031):.046))
      const spent=smooth((m-(cot?.165:palm?.211:.202)-.008*(j%4))/.056)
      leaf.visible=foliage&&opening>0&&spent<1
      if(!leaf.visible)continue
      const rank=cot?cotyledons:n-cotyledons
      const insertion=cot?.867:1-.066*(rank-1-j)
      if(s.active){
        const node=Math.max(.00001,s.centers[5]/L)
        leaf.position.copy(atNode).multiplyScalar(insertion*(palm?1:Math.min(1,e/node)))
      }else if(prop)leaf.position.copy(tip)
      else shoot.getPoint(insertion,leaf.position)
      const spread=(traveler?.39:palm?.51:prop?.92:cot?1.24:.88)*opening
      const angle=1.29+(cot?0:PI/2)+j*2*PI/rank
      leaf.rotation.order='YXZ'
      leaf.rotation.set(.19+spread*(1+.08*sin(i*51.3))+.32*spent,
        angle+roll*(1-opening),.05*sin(i)+roll*sin(PI*opening))
      const length=Math.min(len*(cot?.83:1),leaf.position.y*1.4)*(.88+.12*sin(i*8.6))*opening*(1-spent)
      leaf.scale.set(length*(.21+.79*opening),length,length)
    }
  }
  function dispose(){
    group.traverse(v=>{if(v instanceof T.Mesh)v.geometry.dispose()})
    const materials=new Set<T.Material>([skin,scar,green,ivory,membrane,bladeMat])
    group.traverse(v=>{if(v instanceof T.Mesh)materials.add(v.material)})
    materials.forEach(m=>m.dispose());map.dispose()
  }
  return {group,shell,section:undefined,update,dispose}
}
