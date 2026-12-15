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
  if(form==='japanese'){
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
  if(form==='rambutan'){
    // Curved soft spines share a draw call.
    const hair=part(body,new T.ConeGeometry(1,1,5,3),'#c55318','Flexible hairs')
    const hairs=new T.InstancedMesh(hair.geometry,hair.material,330),pin=new T.Object3D()
    hair.visible=false;body.add(hairs)
    for(let i=0;i<hairs.count;i++){
      const n=new V().setFromSphericalCoords(1,Math.acos(1-2*(i+.5)/hairs.count),i*2.4)
      pin.position.copy(n).multiplyScalar(.539)
      pin.quaternion.setFromUnitVectors(new V(0,1,0),n)
      pin.rotateZ(.47*sin(7*i));pin.scale.set(.012,.15+.035*cos(i*11),.012)
      pin.updateMatrix();hairs.setMatrixAt(i,pin.matrix)
    }
    changes.push(ripe=>hair.material.color.set('#8ba637').lerp(new T.Color('#d1371a'),ripe))
    hairs.name='Rind hairs'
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
  if(form==='cork'){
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
