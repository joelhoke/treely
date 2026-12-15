import * as T from 'three'
import {enclosedFlowers,smooth} from '../engine/index.js'

const {sin,cos,PI}=Math
const V=T.Vector3

/** Fine structures use local fractions of a bloom or a ripe fruit. All
 * pieces inherit the attachment transform, including during replay. */
export function structures(form:string,head:T.Group,body:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>,petals:T.Mesh){
  const pieces:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>[]=[]
  function part(parent:T.Object3D,g:T.BufferGeometry,color:string,name:string){
    const mesh=new T.Mesh(g,new T.MeshStandardMaterial({color,side:T.DoubleSide,roughness:.65}))
    mesh.name=name;parent.add(mesh);pieces.push(mesh)
    return mesh
  }
  function bead(parent:T.Object3D,name:string,color:string,x:number,y:number,z:number,r:number,h=r){
    const m=part(parent,new T.SphereGeometry(1,16,12),color,name)
    m.position.set(x,y,z);m.scale.set(r,h,r)
    return m
  }
  function strand(parent:T.Object3D,name:string,color:string,points:T.Vector3[],width:number){
    return part(parent,new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length*3,width,6),color,name)
  }
  const fig=enclosedFlowers(form)
  const released:((detached:boolean)=>void)[]=[]
  const changes:((ripe:number,shed:number)=>void)[]=[]
  if(form==='douglas'||form==='bristle'){
    for(let i=0;i<36;i++){
      const y=.4-i*.023,a=i*2.4,r=.39*Math.sqrt(1-4*y*y)
      for(const j of form==='douglas'?[-1,0,1]:[0]){
        const tooth=part(body,new T.ConeGeometry(j?.041:.057,j?.104:.168,5),'#dbb375','Cone scale tip')
        tooth.position.set(r*cos(a)-j*.06*sin(a),y,r*sin(a)+j*.06*cos(a))
        tooth.quaternion.setFromUnitVectors(new V(0,1,0),new V(.55*cos(a),-1,.55*sin(a)).normalize())
      }
    }
  }
  if(form==='banksia'){
    petals.visible=false
    strand(head,'Spike axis','#93724b',[new V(),new V(0,0,.24),new V(0,0,.56)],.064)
    for(let i=0;i<105;i++){
      const a=i*2.4,z=.55*i/105
      strand(head,'Paired styles','#edd183',[new V(0,0,z),new V(.115*cos(a),.115*sin(a),z),new V(.17*cos(a),.17*sin(a),z+.045)],.012)
    }
    // Each woody pair opens about a separate hinge on the persistent axis.
    for(let i=0;i<21;i++){
      const a=i*2.4,y=.38-i*.037,r=.46*Math.sqrt(1-4*y*y)
      for(const sign of [-1,1]){
        const lip=bead(body,'Follicle lip','#9e764b',r*cos(a),y,r*sin(a),.16,.032)
        lip.scale.z=.095
        lip.rotation.order='YXZ';lip.rotation.y=PI/2-a
        changes.push(ripe=>{
          const open=smooth((ripe-.49)/.46)
          lip.rotation.x=sign*.68*open
          lip.position.y=y+sign*(.022+.03*open)
        })
      }
    }
  }
  if(form==='silkFloss'){
    body.material.visible=false
    for(let i=0;i<5;i++){
      const a=2*i*PI/5
      // Five curved sectors pivot about the persistent end of the capsule.
      const g=new T.SphereGeometry(.5,14,24,-PI/5,2*PI/5)
      g.translate(0,-.45,0)
      const valve=part(body,g,'#967442','Capsule valve')
      valve.position.y=.45
      valve.rotation.order='YXZ'
      changes.push(ripe=>valve.rotation.set(0,a,-.69*smooth((ripe-.34)/.64),'YXZ'))
    }
    for(let i=0;i<49;i++){
      const a=i*2.4,y=.35-i*.0146,r=.374*Math.sqrt(1-5*y*y)
      const tuft=bead(body,'Floss','#fffaef',r*cos(a),y,r*sin(a),.171,.117)
      const seed=bead(body,'Dark seed','#2e1b13',1.39*r*cos(a),y,1.39*r*sin(a),.047,.021)
      changes.push(ripe=>{
        const open=smooth((ripe-.38)/.51)
        tuft.scale.set(.172,.116,.172).multiplyScalar(open)
        seed.visible=open>.46
      })
    }
  }
  if(form==='sandbox'){
    body.material.visible=false
    for(let i=0;i<14;i++){
      const a=2*PI*i/14
      const segment=bead(body,'Capsule chamber','#936139',0,0,0,.085,.46)
      segment.scale.z=.24
      segment.rotation.order='YXZ';segment.rotation.y=a
      changes.push(ripe=>{
        const t=smooth((ripe-.973)/.027)
        segment.position.set(sin(a)*(.24+.28*t),-.16*t,cos(a)*(.24+.28*t))
        segment.rotation.x=1.19*t
      })
    }
  }
  if(form==='barringtonia'||form==='cannonball'){
    for(let i=0;i<73;i++){
      const a=i*2.4,r=.12+.31*(i%9)/9,hood=form==='cannonball'
      const end=new V(r*cos(a),.27+.095*cos(i),hood?.12+r*.37*sin(a):r*sin(a))
      strand(head,'Stamen','#fff2bf',[new V(),new V(end.x*.36,.19,hood?.34:.34*end.z),end],.005)
      bead(head,'Anther',hood?'#ffc336':'#ee79ac',end.x,end.y,end.z,.014)
    }
  }
  if(form==='silk'){
    petals.visible=false
    for(let i=0;i<102;i++){
      const a=i*2.4,r=.16+.32*Math.sqrt(i/102)
      const tip=new V(r*cos(a),.39-.43*r*r,r*sin(a))
      strand(head,'Silk filament',i%4?'#f979ac':'#ffd9cf',[new V(),new V(tip.x*.31,.18,tip.z*.31),tip],.006)
      bead(head,'Anther','#ffe395',tip.x,tip.y,tip.z,.009)
    }
  }
  if(form==='khejri'){
    petals.visible=false
    strand(head,'Raceme','#9a954b',[new V(),new V(.02,0,.32),new V(0,0,.72)],.018)
    for(let i=0;i<72;i++){
      const a=i*2.4
      bead(head,'Floret',i%2?'#e4d881':'#fcf2ae',.051*cos(a),.051*sin(a),i*.01,.038)
    }
  }
  if(form==='sheoak'){
    petals.visible=false
    for(let i=0;i<30;i++){
      const a=2.4*i,r=.39*Math.sqrt(i/30)
      strand(head,'Stigma','#e34830',[new V(),new V(r*.6*cos(a),.17,r*.6*sin(a)),new V(r*cos(a),.4-r*r,r*sin(a))],.015)
    }
  }
  if(form==='bottle'||form==='flame'){
    const split=new T.Group()
    body.add(split)
    for(let i=0;i<8;i++){
      const x=.12*(i%2?1:-1),y=.32-i*.09
      bead(split,'Follicle lining','#c58338',x,y,.21,.14,.081)
      if(i!==3)bead(split,'Seed in follicle','#ffbe38',x,y,.29,.104,.055)
    }
    for(const side of [-1,1]){
      const edge=bead(split,'Follicle lip','#4b3122',side*.286,0,.23,.091,.44)
      edge.rotation.z=side*.14
    }
    changes.push(ripe=>split.scale.setScalar(smooth((ripe-.49)/.38)))
  }
  if(form==='parasol'){
    for(const side of [-1,1])for(let i=0;i<3;i++)
      bead(body,'Marginal seed','#483326',side*.39,.22-i*.208,.16,.121,.048)
  }
  if(form==='dove'){
    bead(head,'Flower head','#702134',0,.052,0,.065)
    for(let i=0;i<46;i++){
      const a=i*2.4,r=.069*Math.sqrt(i/46)
      bead(head,'Anther',i%3?'#873448':'#eeb55b',r*cos(a),.053+Math.sqrt(.0049-r*r),r*sin(a),.008)
    }
  }
  if(['blackwood','fever','nere'].includes(form)){
    petals.visible=false
    for(let i=0;i<86;i++){
      const a=i*2.4,z=2*i/85-1,r=Math.sqrt(1-z*z)
      const d=new V(r*cos(a),z,r*sin(a))
      const floret=bead(head,'Stamens',form==='nere'?'#ad3021':form==='fever'?'#fbb919':'#f5dc88',.27*d.x,.27*d.y,.27*d.z,.049,.158)
      floret.quaternion.setFromUnitVectors(new V(0,1,0),d)
    }
  }
  if(fig){
    // Open toward the viewer along the local floral axis. The rim and
    // enclosed flowers are visible without a clipping plane.
    petals.visible=false
    const wall=part(head,new T.SphereGeometry(.46,48,28,0,2*PI,PI/2,PI/2),'#749439','Syconium wall')
    wall.scale.y=.69
    const lip=part(head,new T.TorusGeometry(.432,.029,12,64),'#e9bf86','Cut receptacle')
    lip.rotation.x=PI/2
    // The ostiole lies at the pole opposite the stalk.
    bead(head,'Ostiole','#743b30',0,-.065,.384,.052,.042)
    for(let j=0;j<74;j++){
      const a=2.4*j,r=.38*Math.sqrt((j+.32)/74)
      if(r*sin(a)>.303&&Math.abs(r*cos(a))<.066)continue
      const floret=bead(head,'Enclosed flower',j%4?'#eb8c74':'#fff0b3',r*cos(a),-.28*Math.sqrt(1-(r/.44)**2),r*sin(a),.031,.051)
      floret.quaternion.setFromUnitVectors(new V(0,1,0),new V(-r*cos(a),.31,-r*sin(a)).normalize())
    }
    changes.push((_,shed)=>{
      body.material.visible=shed>.32
      head.children.slice(1).forEach(p=>p.visible=shed<.72)
    })
  }
  if(form==='nutmeg'){
    const seed=bead(body,'Nutmeg seed','#512d20',0,0,0,.27,.36)
    for(let i=0;i<15;i++){
      const a=i*2*PI/15
      strand(body,'Mace','#d62912',Array.from({length:10},(_,j)=>{
        const t=j*.31,b=a+.15*sin(3*t+i)
        return new V(.287*sin(t)*cos(b),.37*cos(t),.287*sin(t)*sin(b))
      }),.016)
    }
    const kernel=body.children.slice()
    released.push(detached=>{for(const m of kernel)m.visible=!detached})
    const pos=body.geometry.getAttribute('position'),rest=pos.array.slice()
    body.material.side=T.DoubleSide
    changes.push(ripe=>{
      const t=smooth((ripe-.42)/.58)
      seed.visible=t>0
      for(let i=0;i<pos.count;i++){
        const x=rest[i*3],y=rest[3*i+1],z=rest[3*i+2]
        const split=t*(1-.8*y)*Math.exp(-12*x*x)
        pos.setXYZ(i,x*(1+.55*t),y,z-split*.81)
      }
      pos.needsUpdate=true;body.geometry.computeVertexNormals()
    })
  }
  if(form==='plumeria'){
    const pair=part(body,body.geometry.clone(),'#765038','Second follicle')
    // Rotate in physical space before applying the long, narrow pod scale.
    const pos=pair.geometry.getAttribute('position'),rest=pos.array.slice()
    changes.push(ripe=>{
      const angle=.45+.34*ripe,ratio=.24/.029
      for(let i=0;i<pos.count;i++){
        const x=rest[i*3],y=rest[i*3+1]-.45
        pos.setXY(i,x*cos(angle)-y*ratio*sin(angle),.45+y*cos(angle)+x*sin(angle)/ratio)
      }
      pos.needsUpdate=true;pair.geometry.computeVertexNormals()
    })
  }
  if(form==='daisy'||form==='cabbage'){
    for(let i=0;i<46;i++){
      const a=i*2.4,r=.19*Math.sqrt(i/46)
      bead(head,'Disc floret',i%2?'#eba820':'#f6c746',r*cos(a),.096-.24*r,r*sin(a),.026,.047)
    }
  }
  if(form==='traveler'){
    const bract=bead(head,'Boat bract','#607942',.13,-.061,0,.16,.09)
    bract.scale.x=.57
  }
  if(['euphrates','aspen','beech','zelkova','chestnut','paperBirch','hornbeam','elm','sycamore','sweetgum'].includes(form)){
    petals.visible=false
    const catkin=['euphrates','aspen','chestnut','paperBirch','hornbeam'].includes(form)
    if(catkin)strand(head,'Catkin axis','#87a04b',[new V(),new V(.012,.01,.27),new V(.02,0,.58)],.019)
    for(let i=0;i<(catkin?22:7);i++){
      const a=i*2.4,r=catkin?.068:.134,h=catkin?i*.026:0
      bead(head,'Flower','#a6b049',r*cos(a),r*sin(a),h,r*.83,r)
      bead(head,'Stigma','#ac4c37',1.6*r*cos(a),1.6*r*sin(a),h,r*.37)
    }
    if(form==='euphrates'||form==='aspen'||form==='paperBirch'){
      for(let i=0;i<11;i++){
        const a=2.4*i,y=.45-i*.106
        bead(body,'Capsule','#8c9340',cos(a)*.44,y,sin(a)*.44,.32,.147)
      }
    }
  }
  if(form==='hornbeam'||form==='lime'){
    for(const j of form==='lime'?[0]:[-1,0,1]){
      const bract=bead(body,'Dispersal bract','#a9aa55',j*.85,1.21,0,.48,j?1.25:2.31)
      bract.position.y=j?1.05:2.13
      bract.scale.z=.064;bract.rotation.z=-j*.81
    }
  }
  if(['beech','chestnut','sweetgum','sycamore'].includes(form)){
    for(let i=0;i<95;i++){
      const a=i*2.4,y=2*i/94-1,r=Math.sqrt(1-y*y)
      const d=new V(r*cos(a),y,r*sin(a))
      const tip=part(body,new T.ConeGeometry(.026,form==='sycamore'?.052:form==='chestnut'?.25:.14,5),'#a77c42','Husk bristle')
      tip.position.copy(d).multiplyScalar(.53)
      tip.quaternion.setFromUnitVectors(new V(0,1,0),d)
    }
  }
  if(form==='japanese'||form==='bigleaf'){
    // Paired samaras diverge from a shared stalk. Use the same local
    // coordinate frame as the separating, spinning seed in replay.
    body.material.visible=false
    for(const side of [-1,1]){
      const wing=bead(body,'Samara wing','#b45636',side*.89,.12,0,.31,.63)
      wing.scale.z=.055
      wing.rotation.z=side*1.19
      const nut=bead(body,'Nutlet','#823b20',side*.32,.315,0,.33,.119)
      changes.push(ripe=>wing.material.color.set('#aec342').lerp(new T.Color('#b45636'),ripe))
      if(side===1)released.push(detached=>{wing.visible=nut.visible=!detached})
    }
  }
  if(form==='bottlebrush'){
    petals.visible=false
    strand(head,'Extending shoot','#779144',[new V(),new V(0,.48,0),new V(0,1.07,0)],.026)
    for(let j=0;j<124;j++){
      const a=j*2.4,t=.84*j/124
      strand(head,'Filament','#db1f22',[new V(0,t,0),new V(.1*cos(a),t+.02,.1*sin(a)),new V(.181*cos(a),t+.105,.181*sin(a))],.006)
    }
  }
  if(form==='maga'){
    strand(head,'Staminal column','#fff1bc',[new V(),new V(0,.21,0),new V(.05,.43,0)],.032)
    for(let j=0;j<22;j++)bead(head,'Anther','#edaf24',.051*sin(j*2.4)+.031,.21+j*.01,.051*cos(j*2.4),.016)
  }
  if(form==='cashew'){
    const nut=strand(body,'True fruit','#7b8061',[new V(0,-.4,0),new V(.11,-.58,0),new V(.02,-.74,0),new V(-.16,-.72,0)],.127)
    changes.push((ripe,shed)=>nut.scale.setScalar(.75+.6*shed-.35*ripe))
  }
  if(form==='lychee'){
    petals.visible=false
    for(let i=0;i<43;i++){
      const a=i*2.4,r=.32*Math.sin(i*.083),k=i*.014
      strand(head,'Panicle branch','#8d983e',[new V(),new V(0,0,.67*k),new V(r*cos(a),r*sin(a),k)],.008)
      bead(head,'Petal-free flower','#ffedb4',r*cos(a),r*sin(a),k,.046)
    }
  }
  if(form==='breadfruit'){
    petals.visible=false
    bead(head,'Female flower head','#8ba544',0,.1,0,.288,.322)
    for(let i=0;i<140;i++){
      const a=i*2.4,y=2*i/139-1,r=.282*Math.sqrt(1-y*y)
      bead(head,'Pistillate flower','#c1c76b',r*cos(a),.1+.318*y,r*sin(a),.045)
    }
  }
  if(form==='persimmon'){
    const cup=new T.Group()
    cup.name='Persistent calyx'
    body.add(cup)
    for(let j=0;j<4;j++){
      const a=j*PI/2
      const lobe=bead(cup,'Calyx lobe','#5a7034',.19*cos(a),.43,.19*sin(a),.108,.225)
      lobe.quaternion.setFromUnitVectors(new V(0,1,0),new V(cos(a),-.37,sin(a)).normalize())
      lobe.scale.z=.053
    }
    changes.push((_,shed)=>cup.scale.setScalar(shed))
  }
  if(form==='clove'){
    for(let i=0;i<4;i++){
      const a=i*PI/2
      const bud=new T.Group();head.add(bud)
      bud.rotation.z=.83;bud.rotateOnWorldAxis(new V(0,1,0),a)
      bead(bud,'Hypanthium','#b42c31',0,.26,0,.064,.28)
      bead(bud,'Clove bud','#e76650',0,.5,0,.093)
    }
  }
  if(form==='rambutan'||form==='durian'){
    // Reuse the rind attachment for soft hairs or stiff pyramidal spines.
    const spiny=form==='durian'
    const hair=part(body,new T.ConeGeometry(1,1,5,3),'#c55318','Flexible hairs')
    const hairs=new T.InstancedMesh(hair.geometry,hair.material,330),pin=new T.Object3D()
    hair.visible=false;body.add(hairs)
    for(let i=0;i<hairs.count;i++){
      const n=new V().setFromSphericalCoords(1,Math.acos(1-2*(i+.5)/hairs.count),i*2.4)
      pin.position.copy(n).multiplyScalar(spiny?.533:.539)
      pin.quaternion.setFromUnitVectors(new V(0,1,0),n)
      if(spiny)pin.scale.set(.061,.105+.017*cos(i*11),.061)
      else{pin.rotateZ(.47*sin(7*i));pin.scale.set(.012,.15+.035*cos(i*11),.012)}
      pin.updateMatrix();hairs.setMatrixAt(i,pin.matrix)
    }
    changes.push(ripe=>hair.material.color.set('#8ba637').lerp(new T.Color(spiny?'#948736':'#d1371a'),ripe))
    hairs.name=spiny?'Rind spines':'Rind hairs'
  }
  if(form==='jellyfish'){
    const valves=new T.Group();body.add(valves)
    for(let i=0;i<19;i++){
      const a=2*PI*i/19
      const flap=bead(valves,'Capsule valve','#c68a4f',.47*cos(a),-.1,.47*sin(a),.069,.38)
      flap.quaternion.setFromUnitVectors(new V(0,1,0),new V(cos(a),-.22,sin(a)).normalize())
    }
    changes.push(ripe=>{valves.scale.setScalar(smooth((ripe-.3)/.65))})
  }
  if(form==='cork'||form==='liveOak'){
    petals.visible=false
    // A small pistillate flower above an incipient cup, distinct from
    // the dangling male catkins represented in the canopy.
    bead(head,'Young cup','#878d35',0,0,0,.24,.21)
    for(let i=0;i<3;i++){
      const a=i*2*PI/3
      strand(head,'Stigma','#a34624',[new V(0,.08,0),new V(.11*cos(a),.27,.11*sin(a)),new V(.27*cos(a),.29,.27*sin(a))],.031)
    }
    released.push(detached=>{body.material.visible=!detached})
    const cup=part(body,new T.SphereGeometry(.53,36,16,0,2*PI,0,1.17),'#776033','Acorn cup')
    cup.position.y=.019
    for(let i=0;i<4;i++){
      const ring=part(body,new T.TorusGeometry(.47-.039*i,.027,5,26),'#937550','Cup scales')
      ring.rotation.x=PI/2;ring.position.y=.22+.067*i
    }
  }
  return {
    detach(value:boolean){for(const fn of released)fn(value)},
    update(ripe:number,shed:number){for(const change of changes)change(ripe,shed)},
    dispose(){body.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()});for(const m of pieces){m.geometry.dispose();m.material.dispose()}}
  }
}
