import {fruitTime} from '../engine/traits.js'
import {coneDirection,fruitTraits} from '../engine/fruitly/collection.js'
import * as T from 'three'
import {enclosedFlowers,fruitDevelopment,mix,smooth,type BloomRenewal,type Display,type Species} from '../engine/index.js'
import {structures} from './structures.js'
import {travelerCapsule} from './traveler.js'
import {corolla,petalGrid} from './bloom.js'
import {thinSurface,type OrganTextures} from './fruit.js'
import {mangrovePoint,mangroveTube,pomegranateCup} from './fruitly/geometry.js'

const V=T.Vector3,up=new V(0,1,0),{sin,cos,PI}=Math
type Body=T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
const ramp=(v:number,a:number,b:number)=>smooth((v-a)/(b-a))

/** A single flower at the end of a persistent pedicel. Local +Y faces out
 * from the flower. The fruit stays attached at the base as its weight bends
 * the stalk, with remnants of the calyx at the far end of a pome. */
export function flowerStudy(p:Species,d:Display,anchor:T.Vector3,body:Body,insertion:number,assets:OrganTextures){
  const f=p.form,cone=d.bloom==='cone',willow=f==='chilopsisLinearis'
  const cluster=f!=='bottlebrush'&&(d.bloom==='spray'||d.bloom==='candle'||d.bloom==='hanging')
  const diameter=cluster?Math.min(.052,d.diameter*.24):d.diameter
  const upright=coneDirection[f]==='upright'||['lebanon','redcedar','wollemi','banksia'].includes(f)||f==='magnolia'||f==='tulip'||f==='spathodea'
  const group=new T.Group(),head=new T.Group()
  group.name='Floral parts';group.add(head)
  const geometry=corolla(d,f,'study')
  const stride=petalGrid.across+1,vertices=stride*(petalGrid.steps+1)
  let lastPose=-1
  const pos=geometry.getAttribute('position'),original=pos.array.slice()
  const petalMat=new T.MeshStandardMaterial({map:assets.petals,side:T.DoubleSide,
    vertexColors:true,roughness:.77})
  petalMat.bumpMap=assets.petals;petalMat.bumpScale=.00008
  thinSurface(petalMat,true)
  const petals=new T.Mesh(geometry,petalMat)
  petals.frustumCulled=false
  head.add(petals)
  const details=structures(f,head,body,petals)
  const capsule=f==='traveler'?travelerCapsule(body,d,p.origin.mm*.001,p.origin.width):undefined
  const crowned=f==='pomegranate',bruguiera=f==='bruguieraGymnorhiza'
  const point=bruguiera?mangrovePoint(true):undefined
  const calyx=new T.Group(),sepal=bruguiera?mangroveTube(d.petals,true):crowned?pomegranateCup(0,false):new T.SphereGeometry(1,12,8)
  const sepals=new T.MeshStandardMaterial({color:'#739237',roughness:.86,vertexColors:crowned})
  const distal=fruitTraits[f]?.anatomy==='pome'||f==='apple'||f==='pear'||f==='pomegranate'
  // In an inferior ovary the blossom end travels with the fruit, even
  // after abscission. Its local coordinates follow the moving skin.
  calyx.name='Calyx'
  if(distal){
    body.add(calyx)
    if(!crowned)calyx.rotation.x=PI
    calyx.position.y=crowned?-.5:d.kind==='round'?-.409:-.47
  }else group.add(calyx)
  if(point){
    sepals.side=T.DoubleSide
    calyx.add(new T.Mesh(sepal,sepals))
    for(let i=0;i<d.petals;i++){
      const blade=new T.Mesh(point,sepals)
      blade.rotation.y=(i+.5)*2*PI/d.petals
      calyx.add(blade)
    }
  }else if(crowned)calyx.add(new T.Mesh(sepal,sepals))
  else for(let j=0;j<5;j++){
    const leaf=new T.Mesh(sepal,sepals),a=2*PI*j/5
    leaf.scale.set(.045,.125,.017)
    leaf.position.set(.104*sin(a),.017,.104*cos(a))
    leaf.rotation.order='YXZ';leaf.rotation.set(.91,a,0)
    calyx.add(leaf)
  }
  const axis=new V(),out=new V(),fall=new V(),drift=new V(),aim=new V()
  const inverse=new T.Quaternion(),red=new T.Color(d.fruitColor),green=new T.Color('#79a33a')
  let span=diameter
  function update(season:number,time=0,wind=0){
    const {swell,shed,ripe,size}=fruitDevelopment(p,season)
    season=fruitTime(d,season)
    details.update(ripe,shed)
    capsule?.update(ripe)
    const flower=ramp(season,.04,.143)
    const hang=cone?1:ramp(season,.235,.459)
    axis.set(.08*(1-hang),mix(.22,upright?1:-1,hang),1-hang).normalize()
    const initial=d.kind==='none'?0:willow?.026:Math.min(.17,.137*diameter/d.fruitWidth)
    const factor=cone?size:mix(initial,1,swell)*size
    const l=d.fruitLength*factor,w=d.fruitWidth*factor
    body.position.copy(anchor).addScaledVector(axis,insertion*factor)
    body.quaternion.setFromUnitVectors(up,out.copy(axis).negate())
    body.scale.set(w,l,w)
    body.material.color.copy(green).lerp(red,ripe)
    head.position.copy(anchor).addScaledVector(axis,distal?insertion*factor-l*calyx.position.y:0)
    head.quaternion.setFromUnitVectors(up,axis)
    if(f==='bottlebrush')head.quaternion.setFromUnitVectors(up,out.set(.47,-.89,.17).normalize())
    // A longitudinal section meets the pedicel at its upper edge.
    if(enclosedFlowers(f))head.position.addScaledVector(out.set(0,0,1).applyQuaternion(head.quaternion),.426*diameter*flower)
    head.scale.setScalar(diameter*flower)
    head.visible=!cone&&shed<1&&flower>0
    if(willow){
      // The five fused lobes leave together as a tube.
      const drop=ramp(season,.183,.277)
      head.position.y-=diameter*drop*drop
      head.scale.multiplyScalar(1-drop**3)
      head.scale.x*=.25+.75*flower
      head.scale.z=head.scale.x
    }else if(head.visible&&(lastPose!==season||f==='dove')){
      lastPose=season
      // The first rows of the corolla are independent petal surfaces.
      // Break each one away at its own time, in world gravity.
      inverse.copy(head.quaternion).invert()
      fall.set(0,-1,0).applyQuaternion(inverse)
      for(let petal=0;petal<d.petals;petal++){
        const k=petal*vertices,a=petal*PI*2/d.petals
        const delay=.182+.043*((petal*7+3)%11)/11
        const t=ramp(season,delay,delay+.051),bend=ramp(season,.164,delay+.018)
        // Each petal uncurls from the bud before the existing petal fall.
        const fold=1-ramp(season,.062+.008*sin(a),.143)
        drift.set(cos(a),0,sin(a)).multiplyScalar(.57*t).addScaledVector(fall,3*t*t)
        for(let i=k;i<k+vertices;i++){
          const v=i*3,edge=Math.floor((i-k)/stride)/petalGrid.steps,scale=1-ramp(t,.73,1)
          const flutter=f==='dove'?wind*.12*edge*edge*sin(5*time+petal*2+edge*3):0
          const spread=1-fold*(.66+.23*edge)
          pos.setXYZ(i,original[v]*scale*spread+drift.x,
            (original[v+1]+flutter-.29*bend*edge*edge+fold*.39*edge)*scale+drift.y,original[v+2]*scale*spread+drift.z)
        }
      }
      for(let i=d.petals*vertices;i<pos.count;i++){
        const j=3*i,r=1-ramp(season,.19,.24)
        pos.setXYZ(i,original[j]*r,original[j+1]*r,original[j+2]*r)
      }
      pos.needsUpdate=true
      geometry.computeVertexNormals()
    }
    // Keep the sepals behind the corolla, then let them recede on drupes.
    const width=diameter*mix(.68,d.kind==='drupe'?.23:.52,shed)*size*(distal?shed:1)
    calyx.visible=!cone&&width>0&&!enclosedFlowers(f)&&!['bottlebrush','cork'].includes(f)
    if(bruguiera){
      calyx.position.copy(anchor)
      calyx.quaternion.copy(head.quaternion)
      calyx.scale.setScalar(diameter*flower*size)
    }else if(crowned)calyx.scale.setScalar(.66+.34*swell)
    else if(distal)calyx.scale.set(width/w,width/l,width/w)
    else{
      calyx.position.copy(willow?anchor:head.position).addScaledVector(axis,-.097*diameter*(1-shed))
      calyx.quaternion.copy(head.quaternion)
      calyx.scale.setScalar(width)
    }
    sepals.color.set(bruguiera?d.color:'#719642').lerp(outColor,ripe)
    const petalsInView=cone?0:1-ramp(season,.187,.318)
    aim.copy(body.position).lerp(head.position,petalsInView)
    span=mix(Math.max(l,w,diameter*.36),diameter*1.15,petalsInView)
    aim.y+=span*(upright?-.07:.083)
    if((f==='lime'||f==='hornbeam')&&shed){
      span+=3.8*l*shed;aim.y+=1.52*l*shed
    }
    if(f==='dove'){aim.y-=.4*diameter*petalsInView;span*=1-.12*petalsInView}
    if(f==='apitong')span*=1+4.5*ripe
    if(f==='silkFloss')span*=1+.53*ripe
    if(f==='sandbox')span*=1+.56*ripe
    if(f==='bottlebrush')span=mix(Math.max(l,w,.006),diameter*1.15,petalsInView)
    if(f==='bottlebrush')aim.addScaledVector(out.set(.47,-.89,.17),.46*diameter*petalsInView)
    if(f==='japanese'||f==='bigleaf')span*=1+.52*(1-petalsInView)
    if(capsule){
      const open=ramp(ripe,.52,.98)
      aim.y+=.135*l*open
      span*=1+.16*open
    }
  }
  function dropFruit({from,drop,refocus}:BloomRenewal){
    // Keep the original fruit at full size on release. Reconstruct its pose
    // on each frame so neither rotation nor displacement accumulates.
    update(from)
    const travel=span*2.7*drop*drop
    body.visible=drop<1
    group.visible=body.visible
    body.position.y-=travel
    body.position.x+=travel*.073
    body.rotateZ(.44*drop*drop)
    body.rotateY(.68*drop)
    if(!distal)calyx.position.y-=travel
    // Follow the bare stalk, not the departing fruit. Match the exact
    // limiting aim and span of update() as the next bud starts to grow.
    span=mix(span,diameter*1.15,refocus)
    aim.lerp(anchor,refocus)
    aim.y+=refocus*span*(upright?-.07:.083)
  }
  const outColor=new T.Color(crowned?'#af4324':'#75512f')
  function dispose(){details.dispose();capsule?.dispose();geometry.dispose();point?.dispose();sepal.dispose();sepals.dispose();petalMat.dispose()}
  return {group,update,dropFruit,detach:details.detach,aim,get span(){return span},dispose}
}
