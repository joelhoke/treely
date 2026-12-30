import * as T from 'three'
import {ramp,type Frame} from '../../engine/fruitly/index.js'
import {curve,leaf,grid,type XYZ} from './geometry.js'

type Material=T.MeshStandardMaterial
type Attach=(name:string,g:T.BufferGeometry,m:Material,parent:T.Group,x?:number,y?:number,z?:number)=>T.Mesh<T.BufferGeometry,Material>
type Surface=(color:string,opts?:T.MeshStandardMaterialParameters)=>Material
const {sin,cos,PI}=Math
const supports=new Set(['prunusArmeniaca','diospyrosVirginiana','castaneaMollissima','juglansRegia',
  'quercusMacrocarpa','eriobotryaJaponica','asiminaTriloba','sycamore','bruguieraGymnorhiza','corylusColurna'])
export const hasSpur=(f:Frame)=>supports.has(f.h.v.kind)

// The studio follows one specimen. Show a short length of the wood which
// supports its pedicel. All positions, including lateral insertions, are in
// the same millimetre space as the stalk. The tree has its own live shoot.
function spurSpan(f:Frame){
  const base=f.h.v.kind==='bruguieraGymnorhiza'?.62:.27
  return Math.max(f.width,f.h.v.width*(base+(1-base)*ramp(f.progress,0,.86)))
}
export function fruitingSpur(f:Frame,root:T.Group,part:Attach,surface:Surface,ball:(n:number)=>T.BufferGeometry,
  bump:T.Texture,lamina:T.Texture){
  const {h,progress:t}=f,k=h.v.kind
  const apricot=k==='prunusArmeniaca',persimmon=k==='diospyrosVirginiana',loquat=k==='eriobotryaJaponica'
  const chestnut=k==='castaneaMollissima',walnut=k==='juglansRegia',oak=k==='quercusMacrocarpa'
  const mangrove=k==='bruguieraGymnorhiza',hazel=k==='corylusColurna'
  const leafless=mangrove||persimmon||oak||k==='sycamore'||apricot&&t<.06
  const scale=spurSpan(f)
  const r=scale*(mangrove?.11:apricot?.086:persimmon?.045:loquat?.063:hazel?.038:.052)
  const axis:XYZ[]=persimmon?[[-.53,-1.03,-.29],[-.21,-.41,-.12],[0,0,0],[.148,.338,-.03]]:
    apricot?[[-.61,-.22,-.13],[-.27,-.07,-.04],[0,0,0],[.51,.26,-.065]]:
    loquat?[[.24,.54,-.26],[.05,.23,-.12],[0,0,0]]:
    hazel?[[-.45,.39,-.21],[-.22,.17,-.13],[0,0,0],[.24,-.042,-.17],[.55,-.16,-.24]]:
    walnut||chestnut?[[-.61,-.23,-.21],[-.37,-.07,-.06],[0,0,0],[.28,.16,-.05],[.56,.25,-.12]]:
    [[-.58,.32,-.1],[-.28,.13,-.05],[0,0,0],[.32,-.047,-.1],[.51,-.16,-.2]]
  const path=axis.map(p=>p.map(v=>v*scale) as XYZ)
  const wood=surface(loquat?'#907536':apricot?'#68392c':oak?'#78813c':'#705036',
    {bumpMap:bump,bumpScale:.29,roughness:.81,vertexColors:true,side:T.DoubleSide})
  const branch=curve(path,r,.66,true),pos=branch.getAttribute('position'),uv=branch.getAttribute('uv'),pigment=[]
  const point=new T.Vector3()
  for(let i=0;i<pos.count;i++){
    const u=uv.getX(i),a=uv.getY(i)*2*PI
    const groove=sin(a*5+u*9)+.42*cos(9*a-12*u)
    const knob=Math.exp(-((u-.32)**2)*490)+Math.exp(-((u-.73)**2)*730)
    const ridge=1+.24*knob+.061*groove
    point.fromBufferAttribute(pos,i).lerp(branch.parameters.path.getPointAt(u),1-ridge)
    pos.setXYZ(i,point.x,point.y,point.z)
    const c=.88+.17*groove+.26*knob+.11*cos(u*32)
    pigment.push(c,c*.95,c*.91)
  }
  branch.setAttribute('color',new T.Float32BufferAttribute(pigment,3));branch.computeVertexNormals()
  part(loquat?'Panicle':'Fruiting spur',branch,wood,root)
  const scaleMat=surface(apricot?'#892b29':loquat?'#948548':'#583624',{bumpMap:bump,bumpScale:.17})
  for(const u of [.32,.73]){
    const node=branch.parameters.path.getPointAt(u)
    const bud=part('Axillary bud',ball(10),scaleMat,root,node.x,node.y+.81*r,node.z+.3*r)
    bud.scale.set(r*1.28,r*1.97,r*1.18)
    bud.rotation.z=-.49+u
  }
  if(leafless)return scale*.00076
  const green=surface(loquat?'#96ba89':hazel?'#d4ffbc':'#dbf0b5',{map:lamina,bumpMap:lamina,bumpScale:.22,side:T.DoubleSide,roughness:.56})
  const length=scale*(chestnut?1.06:loquat?1.09:hazel?1.02:.81)*(apricot?ramp(t,.06,.4):1)
  // Keep neighboring blades behind the study. The oblong loquat has
  // pronounced corrugations along the secondary veins.
  for(const sign of walnut||loquat||hazel?[-1,1]:[1]){
    const at=branch.parameters.path.getPointAt(loquat?.46:sign===1?.73:.25)
    const size=length*(sign===1?1:.82)
    const g=leaf(size,size*(loquat?.195:chestnut?.16:hazel?.39:.23),loquat?.48:.26,true,!chestnut)
    const p=g.getAttribute('position'),uv=g.getAttribute('uv')
    for(let i=0;i<p.count;i++){
      const u=uv.getX(i)-.5,t=uv.getY(i)
      const rib=sin(PI*22*(t-.23*Math.abs(u)))
      const tooth=chestnut||loquat||hazel?Math.max(0,cos(PI*40*t))**3:0
      if(hazel){
        const edge=Math.abs(2*u)
        p.setX(i,p.getX(i)-.098*size*sin(PI*t)*edge)
        p.setZ(i,p.getZ(i)*(1.26-.44*t-.043*cos(PI*16*t)*edge))
      }
      p.setZ(i,p.getZ(i)*(1+tooth*.13*Math.abs(2*u)**4))
      p.setY(i,p.getY(i)-.17*size*sin(PI*t)+(loquat?.018:.004)*size*rib*Math.abs(u)*sin(PI*t))
    }
    g.computeVertexNormals()
    const blade=part('Leaf',g,green,root,at.x,at.y,at.z)
    blade.rotation.order='YZX'
    blade.rotation.set(-.74,sign===1?.52:PI-.33,loquat?-.07:sign===1?.12:-.24)
    if(loquat)blade.rotation.set(sign===1?-.85:1.01,sign===1?.64:PI-.41,sign===1?.08:.39)
    if(hazel)blade.rotation.set(sign===1?-.94:.94,sign===1?.97:PI-.62,sign===1?-.54:-.76)
  }
  return length*.001
}

// Side fruit are context on the same panicle. Leave them behind when the
// selected pome falls, and isolate its tissues for a section.
export function loquatSpray(f:Frame,root:T.Group,part:Attach,surface:Surface,skin:T.BufferGeometry,texture:Material){
  const {width:w,height:l}=f,axis=spurSpan(f)
  const fill=ramp(f.progress,.035,.31)
  if(!fill)return
  const rachis=surface('#aa823f',{roughness:.9}),russet=surface('#602e17')
  const end=grid(25,5,(u,t)=>{
    const a=2*PI*u,b=.07+.055*t+.026*cos(a*5)
    return [b*cos(a),t*(.047+.044*cos(5*a)),b*sin(a)]
  },true)
  for(const sign of [-1,1]){
    const d=(sign<0?.78:.65)*fill,x=sign*w*(sign<0?.7:.82),y=l*(sign<0?-.025:-.115),z=-w*(sign<0?.46:.29)
    const stalk=curve([[.05*axis,.23*axis,-.12*axis],[.49*x,y+.18*w,z*.71],[x,y,z]],.036*w,.49,true)
    part('Panicle branch',stalk,rachis,root)
    const tilt=sign*(sign<0?.43:.095)
    const center=new T.Vector3(x,y,z).add(new T.Vector3(0,-.47*l*d,0).applyAxisAngle(new T.Vector3(0,0,1),tilt))
    const pome=part('Neighboring loquat',skin,texture,root,...center.toArray())
    pome.scale.set(w*d,l*d,w*d);pome.rotation.set(0,sign*1.9,tilt,'ZXY')
    const tip=new T.Vector3(0,-.48*l*d,0).applyQuaternion(pome.quaternion).add(center)
    const sepals=part('Persistent calyx',end,russet,root,...tip.toArray())
    sepals.scale.setScalar(w*d);sepals.rotation.z=tilt+PI
  }
}
