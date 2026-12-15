import {rootSucker,type ParentBark} from './sucker.js'
import {restingShell} from '../engine/dispersal.js'
import {blueAril} from './traveler.js'
import * as T from 'three'
import {randomSource,clamp,smooth,type Specimen,type Species} from '../engine/index.js'
const {cos,sin,PI}=Math
const V=T.Vector3
const attr=(a:number[],n:number)=>new T.Float32BufferAttribute(a,n)
function grainTexture(seed:number,fibers:boolean) {
  const c=document.createElement('canvas')
  c.width=512;c.height=256
  const ctx=c.getContext('2d')!,rand=randomSource(seed)
  ctx.fillStyle='#e8d7bc';ctx.fillRect(0,0,512,256)
  for(let i=0;i<24000;i++){
    const x=rand()*512,y=rand()*256
    ctx.beginPath();ctx.moveTo(x,y)
    ctx.strokeStyle=rand()<.48?'#44291645':'#fff6e330'
    ctx.lineWidth=rand()*1.8+.12
    ctx.quadraticCurveTo(x+rand()*4,y+rand()*4,x+rand()*3,y+(fibers?46:11)*rand());ctx.stroke()
  }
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
export function germination(p:Species,seed:number,bark?:ParentBark){
  if(p.origin.route==='sucker')return rootSucker(p,seed,bark)
  const group=new T.Group(),shell=new T.Group()
  const o=p.origin,acorn=o.kind==='acorn',palm=o.route==='palm',prop=o.route==='propagule'
  const rest=restingShell(p)
  const pit=['peach','cherry','olive','mango','dogwood','avocado','oak'].includes(p.form)
  const lift=o.route==='lift'&&!pit,L=o.mm/1000
  group.scale.setScalar(L)
  group.add(shell)
  const map=grainTexture(seed,palm)
  const floater=o.kind==='float'
  const coats:Record<string,string>={
    locust:'#542c1c',ironwood:'#b66934',khejri:'#b7824b',tamarind:'#491e10',paloVerde:'#64402a',
    hevea:'#905840',lychee:'#3f1d11',whitebark:'#553c2c',macadamia:'#7b4123',persimmon:'#733316',
    silkFloss:'#281916',yulan:'#bc4027',goldenRain:'#2a211a',coral:'#ba190d',rimu:'#352b1e',
    flame:'#efad28',bottle:'#efad28',kowhai:'#efad28'
  }
  const seedColor=coats[p.form]??(floater?p.display!.fruitColor:prop?'#526629':palm?'#905224':acorn?'#8c4a1f':p.form==='ginkgo'?'#cdb888':p.form==='pine'?'#62402c':'#785338')
  const skin=new T.MeshStandardMaterial({color:seedColor,map,bumpMap:map,bumpScale:.09,roughness:acorn?.46:.74})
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
  for(let i=0;i<=34;i++){
    const v=i/34
    const r=o.width*.5*(acorn?Math.pow(sin(PI*v),.32)*(1.21-.42*v):prop?Math.pow(sin(PI*v),.24):
      Math.pow(sin(PI*v),palm?.49:.54)*(1.14-.28*v))
    profile.push(new T.Vector2(r,v-1))
  }
  const slices=p.form==='peach'?96:42
  const coat=new T.LatheGeometry(profile,slices)
  const a=coat.getAttribute('position')
  for(let i=0;i<a.count;i++){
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
  coat.computeVertexNormals()
  const body=mesh(shell,coat,skin)
  let upper:T.Mesh|undefined
  if(pit){
    // Split the lathed surface on the suture. Hinge the upper half at
    // the far end while a radicle and shoot emerge at the near end.
    const rim=coat.clone(),index=coat.index!.array
    const half=index.length/2
    rim.setIndex(new T.BufferAttribute(index.slice(half),1))
    coat.setIndex(new T.BufferAttribute(index.slice(0,half),1))
    skin.side=T.DoubleSide
    upper=mesh(shell,rim,skin)
    upper.rotation.z=-PI/2
    const inside=mesh(shell,new T.SphereGeometry(1,28,16),new T.MeshStandardMaterial({color:p.form==='avocado'?'#e7d295':'#b28a53'}))
    inside.scale.set(.435,o.width*.31,o.width*.31)
    inside.position.x=-.49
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
  if(acorn||palm||o.kind==='nut'&&p.form!=='traveler'){
    const cap=mesh(shell,new T.SphereGeometry(1,24,12),scar)
    cap.position.x=-.974;cap.scale.set(.035,o.width*(acorn?.369:.18),o.width*(acorn?.369:.18))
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
  if(o.kind==='samara'||o.kind==='wing'||o.kind==='double'&&p.form!=='elm'){
    const bilateral=o.kind==='double',bract=p.form==='hornbeam'
    if(bract||p.form==='lime')membrane.color.set('#bea556')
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
  const green=new T.MeshStandardMaterial({color:0x95ad4c,roughness:.82})
  const ivory=new T.MeshStandardMaterial({color:0xf5d8a2})
  const bladeMat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.83})
  const traveler=p.form==='traveler'
  const n=o.cotyledons||(traveler?1:palm?3:2)
  const thin=n>3||p.form==='maple'||o.route==='spear'&&!traveler
  const sheet=blade(thin)
  const leaves=Array.from({length:n},()=>mesh(group,sheet,bladeMat))
  const normal=new V(),side=new V(),tangent=new V()
  function tube(material:T.Material){
    const res=20,N=9
    const g=new T.BufferGeometry()
    const idx:number[]=[]
    for(let i=1;i<=res;i++)for(let j=0;j<N;j++){
      const k=i*N+j,r=i*N+(j+1)%N
      idx.push(k-N,r-N,r,k-N,r,k)
    }
    const pos=new T.BufferAttribute(new Float32Array((res+1)*N*3),3)
    g.setAttribute('position',pos);g.setIndex(idx)
    const stem=mesh(group,g,material)
    stem.frustumCulled=false
    return (curve:T.CubicBezierCurve3,radius:number,visible:boolean)=>{
      stem.visible=visible
      if(!visible)return
      const pt=new V()
      for(let i=0;i<=res;i++){
        const t=i/res
        curve.getPoint(t,pt);curve.getTangent(t,tangent)
        normal.crossVectors(tangent,new V(0,0,1)).normalize()
        side.crossVectors(tangent,normal).normalize()
        const rr=radius*(1-.32*t)
        for(let j=0;j<N;j++){
          const f=j*PI*2/N
          pos.setXYZ(i*N+j,pt.x+rr*(cos(f)*normal.x+sin(f)*side.x),pt.y+rr*(cos(f)*normal.y+sin(f)*side.y),pt.z+rr*(cos(f)*normal.z+sin(f)*side.z))
        }
      }
      pos.needsUpdate=true;g.computeVertexNormals()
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
  const stem=tube(green),root=tube(ivory)
  const roots=Array.from({length:prop?7:0},()=>tube(ivory))
  const lean=.73+.42*rnd(),curl=rnd()-.5
  const unfurl=leaves.map(()=>({delay:.013*rnd(),roll:.38*(rnd()-.5)}))
  function update(s:Specimen,foliage:boolean){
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
    const tip=new V(.23*hook,Math.max(base,e),.39*curl*hook)
    const drop=pit?0:v.release
    if(upper){
      const split=smooth((m-.012)/.059)*(p.form==='avocado'?.54:.36)
      upper.rotation.z=-PI/2+split
      upper.position.set(cos(split)-1,sin(split),0)
    }
    const buried=smooth((m-.218)/.089)
    shell.visible=buried<1
    // The empty coat peels off to one side before falling past the
    // cotyledons. A short roll decays on the ground beside the stem.
    const tumble=sin(PI*drop),slip=lift?1-smooth((drop-.07)/.86):0
    const roll=lift?smooth((m-.14)/.022):0
    shell.position.set(prop?v.drift/L:tip.x*slip+1.35*drop+.18*roll,
      prop?Math.max(e,.82*v.rise):base+(lift?(tip.y-base)*(1-drop*drop)+.22*tumble:0),
      tip.z*slip-drop*(.32+.27*curl))
    shell.rotation.set(.28*tumble,drop*(.31+.41*curl)+.27*roll,prop?v.pitch:rest.angle+(lift?-1.36*v.rise+drop*1.36+.27*tumble:0))
    if(floater){
      shell.position.x+=v.drift/L
      shell.rotation.z+=.11*sin(m*94)*(v.drift/L)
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
    const r=clamp(.0013/L,.028,.126)
    const h=tip.y
    const shoot=smooth((m-.029)/.026)*(1-smooth((m-.19)/.067))
    stem(new T.CubicBezierCurve3(new V(),new V(-.25*hook,h*.53,0),new V(-.66*hook,h*.78+.76*hook,.32*curl*hook),tip),
      (palm?.059:r)*shoot,!prop&&shoot>0)
    const baseY=base*(1-v.rise),radicle=smooth(v.root*4)*(1-smooth((m-.18)/.08))
    root(new T.CubicBezierCurve3(new V(0,baseY,0),new V(.34*v.root,baseY,0),new V(.24*v.root,baseY-.43*v.root,.12*v.root),new V(.26*v.root,baseY-(fork?3.1:.89)*v.root,.17*v.root)),
      r*.68*radicle,!prop&&!palm&&radicle>0)
    const len=palm?.87:prop?.26:clamp(.043/L,.54,5.6)
    for(let i=0;i<n;i++){
      const leaf=leaves[i]
      const {delay,roll}=unfurl[i]
      const opening=smooth((m-(prop?.096:.086)-delay)/.055)
      const spent=smooth((m-.199-.019*(i%3))/.069)
      leaf.visible=foliage&&opening>0&&spent<1
      if(!leaf.visible)continue
      const spread=(traveler?.36:palm?.45:prop?.92:n>3?1.32:1.04)*smooth((opening-.08)/.92)
      leaf.rotation.order='YXZ'
      leaf.rotation.set(spread*(1+.08*sin(i*51.3))+.22*smooth((m-.16)*12)+.69*spent,
        i*2*PI/n+1.29+roll*(1-opening),.05*sin(i)+roll*sin(PI*opening))
      leaf.position.copy(tip)
      const length=len*(.86+.14*sin(i*8.6))*opening*(1-spent)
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
