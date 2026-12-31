import {mangrovePoint,mangroveTube} from './fruitly/geometry.js'
import {coneDirection} from '../engine/fruitly/collection.js'
import * as T from 'three'
import {smooth,type Display,type Model,type Specimen} from '../engine/index.js'
import {woodPoint} from './attachment.js'
import {fruitSites} from '../engine/dispersal.js'
import {fruitGeometry,organTextures,type OrganTextures} from './fruit.js'
import {willowTrumpet} from './desertWillow.js'

const V=T.Vector3,up=new V(0,1,0),{sin,cos,PI}=Math

/** Optional camera-dependent flowers and fruit. The display owns the live branch poses. */
export interface FruitLayer {
  group:T.Group
  readonly flowering:boolean
  readonly skin?:T.Texture
  update(fruit:T.InstancedMesh,sites:Uint16Array,camera:T.PerspectiveCamera,height:number,compact:boolean,budget:number):void
}

// Petals fan out from a receptacle in local +Y. Roll the edges, thin
// the throat and cup the perianth. One shared mesh per flower type.
export const petalGrid={steps:12,across:8}
export function corolla(d:Display,form:string,detail:'study'|'canopy'|'distant'='canopy'){
  if(form==='chilopsisLinearis')return willowTrumpet(detail)
  const points:number[]=[],colors:number[]=[],tex:number[]=[],indices:number[]=[]
  const bruguiera=form==='bruguieraGymnorhiza'
  const tint=new T.Color(bruguiera?'#ffdfa2':d.color),center=new T.Color(form==='dove'?'#741932':form==='dogwood'?'#9cbe38':'#ffb51f')
  const tone=new T.Color()
  const brush=['mountainAsh','pohutukawa','silk','money','ohia','bottlebrush','jabuticaba','rainbow'].includes(form)
  const cup=d.bloom==='cup',bell=d.bloom==='trumpet'
  const close=detail==='study',far=detail==='distant'
  const {steps,across}=close?petalGrid:far?{steps:3,across:2}:{steps:5,across:4}
  for(let k=0;k<d.petals;k++){
    const az=k*2*PI/d.petals
    const inner=(form==='yulan'||form==='magnolia')&&k%3===0
    for(let j=0;j<=steps;j++)for(let i=0;i<=across;i++){
      const t=j/steps,u=i*2/across-1
      const a=az+(form==='plumeria'?.88*t:form==='orchid'?.12*sin(t*6+k):0)
      const notch=form==='sakura'&&i===across/2?.073:form==='dogwood'&&i===across/2?.086:close&&form==='cherry'?.041*Math.exp(-u*u*57):0
      let r=.047+t*(inner?.247:bell?.405:.453)-t**5*(.09*u*u+notch)
      if(form==='dentelle'&&j===steps&&i%2===1)r*=.54
      const width=((form==='ironwood'||form==='kowhai'||form==='coral'||form==='judas'||form==='toromiro'||form==='locust')&&k===0?.34:form==='plumeria'?.214:bell?.29:form==='dogwood'?.236:.178)*Math.pow(sin(PI*t*.79),.77)*u
      const h=t*((form==='ironwood'||form==='kowhai'||form==='coral'||form==='judas'||form==='toromiro'||form==='locust')?(k===0?.12:.51):form==='dentelle'?.46:inner?.55:cup?.356:bell?.61:.092)+.069*u*u*t+.036*sin(k*23+t*4)*t
      // Bake the overlap shadow into each unfurling petal.
      const tip=close?r*(1+.039*sin(9*k)+t*t*(.012*cos(8*u+k)+.023*u*sin(k*17))):r
      const bend=close?t*(.04*u*sin(k*31)+.017*sin(u*6+t*3+k)+.025*u*u*cos(t*7+k)):0
      const span=close?width*(1+.053*sin(k*11)+.063*u*cos(k*7)):width
      if(form==='dove'){
        const length=k?.57:.89
        points.push((k?1:-1)*(.025+.215*t+.081*sin(PI*t))+.84*span,.11*t+.032*cos(u*6)*t,length*t+.047*t*t+.19*span)
      }else points.push(tip*cos(a)-span*sin(a),h+bend+(form==='queens'?.067*sin(18*u+9*t)*t:0),tip*sin(a)+span*cos(a))
      const light=close?(.67+.33*t+.042*sin(k*21+2*t))*(1-.22*(1-t)*Math.max(0,-u)):.81+.19*t+.079*sin(i+k)
      tone.copy(tint).lerp(center,(1-t)**3*(close?.42:.67)).multiplyScalar(light)
      if(form==='orchid'&&k===0)tone.lerp(new T.Color('#84235d'),.64)
      if(form==='ipe'&&t<.29)tone.set('#eab838')
      if(form==='tulip'&&j===Math.round(steps*.4))tone.set('#ff7a20')
      colors.push(tone.r,tone.g,tone.b);tex.push(i/across,t)
      const n=points.length/3-1
      if(j&&i)indices.push(n-across-2,n-1,n,n-across-2,n,n-across-1)
    }
  }
  // Small apetalous flowers still need a rounded disk in the close study.
  const sides=close&&d.petals===0?24:12
  if(far){
    // A single pollen disk is sufficient behind the focal plane.
    const top=points.length/3
    points.push(0,.08,0);colors.push(center.r,center.g,center.b);tex.push(.5,.5)
    for(let i=0;i<6;i++){
      const a=PI*i/3
      points.push(.093*cos(a),.011,.093*sin(a))
      colors.push(center.r,center.g,center.b);tex.push(.5,.5)
      indices.push(top,top+1+(i+1)%6,top+1+i)
    }
  }else for(let j=0;j<4;j++)for(let i=0;i<=sides;i++){
    const a=2*PI*i/sides,r=.093*cos(j*PI/6)
    points.push(r*cos(a),.011+.069*sin(j*PI/6),r*sin(a))
    colors.push(center.r,center.g,center.b);tex.push(i/12,j/3)
    const n=points.length/3-1
    if(j&&i)indices.push(n-sides-2,n-1,n,n-sides-2,n,n-sides-1)
  }
  // Rounded anthers and fine filaments only need their full profile in Inspect.
  if(!far&&(d.bloom==='single'||cup))for(let i=0;i<(brush?(close?98:21):close?21:11);i++){
    const a=i*2.4,h=(brush?.34:.112)+(brush?.13:.041)*cos(i*1.94),sides=close?6:3
    const reach=close?.91+.24*sin(i*7):1
    const radii=close?[.006,.004,.005,.015,.013,.002]:[.009,.006,.019,.006]
    const offsets=close?[.024,.061,.119,.126,.129,.129]:[.026,.085,.1,.104]
    const levels=close?[.035,h*.63,h,h+.005,h+.016,h+.021]:[.035,h*.8,h,h+.018]
    for(let j=0;j<radii.length;j++)for(let k=0;k<sides;k++){
      const off=offsets[j]*reach*(brush?3.2:1),angle=2*PI*k/sides+a,n=points.length/3
      const radius=radii[j]*(close&&j>=3?1+.19*sin(2*angle+i):1)
      points.push(off*cos(a)+radius*cos(angle),levels[j],off*sin(a)+radius*sin(angle))
      const pollen=close&&j>=3
      colors.push(pollen?.84+.16*cos(i*13):1,pollen?.31+.16*sin(angle*3+i):j<2?.77:.39,j<2?.39:.022)
      if(brush){
        tone.set(form==='money'?(j>=3?'#ec4143':'#fffadc'):form==='mountainAsh'||form==='jabuticaba'||form==='rainbow'?'#fffdeb':'#ed1923')
        colors.splice(colors.length-3,3,tone.r,tone.g,tone.b)
      }
      tex.push(.5,.5)
      if(j){
        const neighbor=k===sides-1?n-sides+1:n+1
        indices.push(n-sides,n,neighbor,n-sides,neighbor,neighbor-sides)
      }
    }
  }
  if(bruguiera){
    // The small corolla sits in the mouth of the projecting red calyx.
    for(let i=0;i<points.length;i+=3){
      points[i]*=.42;points[i+1]+=.44;points[i+2]*=.42
    }
    if(!close){
      // Batch the canopy flower into one draw. Inspect keeps the calyx
      // separate so it remains on the ovary during petal fall.
      const tube=mangroveTube(d.petals,false),blade=mangrovePoint(false)
      tone.set(d.color)
      for(let i=0;i<=d.petals;i++){
        const part=i?blade:tube,base=points.length/3
        const a=(i+.5)*2*PI/d.petals,p=part.attributes.position
        for(let j=0;j<p.count;j++){
          const x=p.getX(j),z=p.getZ(j)
          points.push(x*cos(a)-z*sin(a),p.getY(j),z*cos(a)+x*sin(a))
          colors.push(tone.r,tone.g,tone.b);tex.push(.5,.5)
        }
        for(const index of part.index!.array)indices.push(base+index)
      }
      blade.dispose();tube.dispose()
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(tex,2))
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  g.setIndex(indices);g.computeVertexNormals()
  return g
}

export function makeDisplay(model:Model,tracked:number,bark:T.Texture|null,shared?:OrganTextures){
  const p=model.species,d=p.display
  if(!d)return
  const group=new T.Group(),{sites,fruitCount}=fruitSites(model,d),f=p.form
  const panicle=d.bloom==='hanging'||d.bloom==='candle'
  const cone=d.bloom==='cone'
  const willow=f==='chilopsisLinearis'
  const upright=coneDirection[f]==='upright'||['wollemi','lebanon','redcedar','yulan','banksia'].includes(f)||f==='spathodea'||f==='magnolia'||f==='tulip'
  const cluster=cone?0:f==='dove'?1:panicle?11:d.bloom==='spray'?6:d.bloom==='cup'||f==='dogwood'?1:d.bloom==='single'?3:4
  const stem=d.site==='stem'
  const flowerSize=Math.max(d.diameter,p.width*(willow?.012:f==='acerRubrum'?.016:f==='ipe'?.041:f==='ohia'?.027:f==='plumeria'?.051:panicle?.062:stem?.012:f==='cherry'||f==='peach'?.03:d.bloom==='single'?.023:.037))
  // Each fruit uses the same dimensions in metres as Inspect and dispersal.
  // Only the flower clusters scale with crown width.
  const {fruitLength:length,fruitWidth:width}=d
  const path=new T.CylinderGeometry(1,1,1,5,1)
  function batch(g:T.BufferGeometry,count:number,name:string){
    const mat=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:g.hasAttribute('color'),roughness:.64})
    const mesh=new T.InstancedMesh(g,mat,count)
    mesh.name=name;mesh.frustumCulled=false
    mesh.receiveShadow=true;mesh.castShadow=true
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.count=0;group.add(mesh)
    return mesh
  }
  const flowers=batch(cone?new T.SphereGeometry(.01):corolla(d,f),Math.max(1,sites.length*cluster),'Flowers')
  const fruit=batch(fruitGeometry(d.kind,false,f,false,p.treeVariety),fruitCount,cone?'Cones':'Fruit')
  // Instance indices can change as fruit sets. Keep the permanent site ID
  // for its markings and level of detail across seasonal and wind updates.
  const fruitIds=new Uint16Array(fruitCount)
  const flowerIds=new Uint16Array(sites.length*cluster)
  let layer:FruitLayer|undefined
  function refine(next:FruitLayer|undefined,camera:T.PerspectiveCamera,height:number,compact:boolean,budget:number){
    // The flowers along one Chilopsis raceme are at different stages.
    // Keep their individual poses instead of repeating the tracked blossom.
    if(willow&&next?.flowering)next=undefined
    const blooming=next?.flowering
    const batch=blooming?flowers:fruit
    if(!group.visible||!batch.count)next=undefined
    if(layer!==next){
      layer?.group.removeFromParent()
      layer=next
      if(layer)group.add(layer.group)
    }
    // Both native batches can overlap during petal fall. The shared model
    // already contains the flower's ovary and handles that transition.
    fruit.visible=!layer&&fruit.count>0
    flowers.visible=(!layer||willow)&&flowers.count>0
    layer?.update(batch,blooming?flowerIds:fruitIds,camera,height,compact,budget)
  }
  const full=flowers.geometry,assets=shared??organTextures(f)
  const fullFruit=fruit.geometry
  let distant:T.BufferGeometry|undefined,smallFruit:T.BufferGeometry|undefined
  function defocus(enabled:boolean){
    if(!cone)flowers.geometry=enabled&&flowers.visible&&flowers.count?(distant??=corolla(d!,f,'distant')):full
    fruit.geometry=enabled&&fruit.visible&&fruit.count?(smallFruit??=fruitGeometry(d!.kind,false,f,true,p.treeVariety)):fullFruit
  }
  if(!cone){
    if(['fiddle','weeping','commonFig','rubber'].includes(f)){
      flowers.material.color.set('#709046')
    }
    flowers.material.map=assets.petals
    flowers.material.roughness=.84
    fruit.material.map=assets.skin.map
    fruit.material.roughness=f==='cherry'||f==='apple'||f==='coffee'?.35:.59
    fruit.material.bumpMap=fruit.material.map
    fruit.material.bumpScale=.009
  }
  const stalk=batch(path,sites.length*(cluster+2),'Pedicels')
  // A load-bearing spur follows the last woody internodes and extends
  // to the foot of the green pedicel. Keep its transforms in GLB as well.
  const wood=batch(new T.CylinderGeometry(.73,1,1,9),sites.length*4,'Fruiting spurs')
  wood.material.map=bark
  const batches=[flowers,fruit,stalk,wood]
  const spur=new V(),lower=new V(),upper=new V(),woodColor=new T.Color('#b09976')
  const trs=new T.Matrix4(),rotation=new T.Quaternion(),scale=new V(),v=new V(),mid=new V()
  const root=new V(),top=new V(),tip=new V(),dir=new V(),axis=new V(),radial=new V()
  const green=new T.Color('#85a93c'),ripe=new T.Color(d.fruitColor),stemColor=new T.Color('#60712b'),tint=new T.Color()
  function put(mesh:typeof fruit,point:T.Vector3,direction:T.Vector3,w:number,h:number,color:T.Color){
    rotation.setFromUnitVectors(up,direction)
    trs.compose(point,rotation,scale.set(w,h,w))
    mesh.setMatrixAt(mesh.count,trs);mesh.setColorAt(mesh.count++,color)
  }
  function stalkTo(a:T.Vector3,b:T.Vector3,radius:number){
    v.subVectors(b,a)
    const length=v.length()
    if(length>1e-6)put(stalk,mid.lerpVectors(a,b,.5),v.normalize(),radius,length,stemColor)
  }
  function timber(a:T.Vector3,b:T.Vector3,radius:number){
    v.subVectors(b,a)
    const length=v.length()
    if(length>1e-6)put(wood,mid.lerpVectors(a,b,.5),v.normalize(),radius,length+radius*1.28,woodColor)
  }
  // A 5–10 cm terminal raceme on new wood. Individual flowers have
  // pedicels under 1 cm and open successively from the base to the tip.
  function raceme(i:number,az:number,rand:number,season:number,adult:number){
    const start=.067+.027*rand
    const extent=adult*smooth((season-start)/.04)*(1-smooth((season-.247)/.053))
    if(extent<.001)return
    axis.copy(radial).multiplyScalar(.47+rand*.61)
    axis.y=.88-.35*rand;axis.normalize()
    top.copy(root).addScaledVector(axis,(.056+.038*rand)*extent)
    stalkTo(root,top,.0012*extent)
    for(let j=0;j<cluster;j++){
      const age=season-start-.018*j
      const growth=adult*smooth(age/.026)*(1-smooth((age-.081)/.049))
      if(growth<.001)continue
      const open=smooth((age-.013)/.033)
      const a=az+j*2.4
      dir.set(cos(a),.27+.17*j-.46*open,sin(a)).normalize()
      tip.lerpVectors(root,top,j/(cluster-1))
      const span=(.006+.003*rand)*growth
      put(stalk,mid.copy(tip).addScaledVector(dir,span*.5),dir,.00074*growth,span,stemColor)
      tip.addScaledVector(dir,span)
      const size=flowerSize*(.83+.17*rand)*growth
      flowerIds[flowers.count]=i*cluster+j
      put(flowers,tip,dir,size*(.19+.81*open),size*(.57+.43*open),tint.setScalar(.93+.16*rand))
    }
  }
  // Each floral cluster opens around a moving attachment. Bake the unit
  // poses once per site. Wind, growth and petal fall only translate and
  // scale those poses. A row holds a 4×4 transform and an RGB colour.
  const stride=19,rows=1+cluster+(cluster>1?cluster:0)
  let layout:Float32Array|undefined
  const mainLength=panicle?.94:.39
  function clusterAt(i:number,az:number,rand:number,size:number,time:number,wind:number){
    const data=layout??=new Float32Array(sites.length*rows*stride)
    const start=i*rows*stride
    // The bottom-right element of an initialized affine matrix is 1.
    if(data[start+15]===0){
      let k=start
      function store(point:T.Vector3,direction:T.Vector3,w:number,h:number,color:T.Color){
        rotation.setFromUnitVectors(up,direction)
        trs.compose(point,rotation,scale.set(w,h,w)).toArray(data,k)
        color.toArray(data,k+16)
        k+=stride
      }
      const height=d!.bloom==='hanging'?-1:d!.bloom==='candle'?1:(rand-.21)*1.37
      axis.copy(radial).multiplyScalar(panicle?.17:1);axis.y=height;axis.normalize()
      top.copy(axis).multiplyScalar(mainLength)
      store(mid.copy(top).multiplyScalar(.5),axis,.017,mainLength,stemColor)
      for(let j=0;j<cluster;j++){
        const t=(j+.46)/cluster,a=az+j*2.4
        dir.set(cos(a),panicle?.12:.43+rand,sin(a))
        if(!panicle)dir.addScaledVector(axis,cluster===1?2:.94)
        if(d!.bloom==='cup')dir.y+=2
        dir.normalize()
        tip.copy(top).multiplyScalar(panicle?t:1)
        const spread=panicle?.143*(1-t*.54):f==='acerRubrum'?.54+.13*cos(j*4):cluster>1?.36:0
        if(spread){
          store(mid.copy(tip).addScaledVector(dir,spread*.5),dir,.009,spread,stemColor)
          tip.addScaledVector(dir,spread)
        }
        const diameter=panicle?.257-.055*t:f==='acerRubrum'?.43+.09*sin(j*7):d!.bloom==='spray'?.51:cluster===1?1:.86
        tint.setScalar(.88+.26*rand)
        if(f==='apple'||f==='cherry')tint.g*=.78+.21*t
        store(tip,dir,diameter,diameter,tint)
      }
    }
    for(let j=0;j<rows;j++){
      if(!j&&size*mainLength<=1e-6)continue
      // The main pedicel comes first, followed by (side pedicel, flower)
      // pairs. Solitary flowers sit directly on the main pedicel.
      const mesh=j===0||(cluster>1&&j%2===1)?stalk:flowers
      const at=start+j*stride,n=mesh.count++,dest=n*16,m=mesh.instanceMatrix.array
      if(mesh===flowers)flowerIds[n]=i*cluster+Math.floor((j-1)/2)
      for(let q=0;q<12;q++)m[dest+q]=data[at+q]*size
      if(f==='dove'&&mesh===flowers){
        const swing=.22*wind*sin(4.2*time+rand*32)
        for(let c=0;c<12;c+=4){
          const x=m[dest+c],y=m[dest+c+1]
          m[dest+c]=x*cos(swing)-y*sin(swing);m[dest+c+1]=x*sin(swing)+y*cos(swing)
        }
      }
      m[dest+12]=root.x+size*data[at+12]
      m[dest+13]=root.y+size*data[at+13]
      m[dest+14]=root.z+size*data[at+14]
      m[dest+15]=1
      mesh.setColorAt(n,tint.fromArray(data,at+16))
    }
  }
  let previous:Specimen|undefined,prevTime=-1,prevOrder=-2,prevWind=-1
  function update(s:Specimen,show:boolean,time:number,wind:number,order:number){
    const state=s.reproduction
    group.visible=!!(show&&state&&s.maturity>.55)
    if(!state||!group.visible)return
    const tick=wind?time:-1
    const fixed=previous?.maturity===s.maturity&&prevTime===tick&&prevWind===wind&&prevOrder===order
    if(fixed&&previous===s)return
    const keepWood=fixed&&!state.bloom&&!previous?.reproduction?.bloom
    prevWind=wind
    previous=s;prevTime=tick;prevOrder=order
    const {bloom,fruit:set,ripe:r}=state
    const adult=smooth((s.maturity-.55)/.29)
    const c=s.centers
    const node=(out:T.Vector3,k:number)=>woodPoint(out,s,k,time,wind)
    for(const mesh of batches)if(mesh!==wood||!keepWood)mesh.count=0
    for(let i=0;i<sites.length;i++){
      // The tracked site is rendered once, as a persistent detailed organ.
      if(i===tracked)continue
      const {offset:k,az,rand,order:branchOrder}=sites[i]
      if(!c[k+3]||(order>=0&&branchOrder!==order))continue
      const g=willow?bloom:smooth((bloom-rand*.15)/.84),growth=i<fruitCount?smooth((set-rand*.083)/.91):0
      const bearing=i<fruitCount
      if(!bearing&&!g)continue
      node(root,k)
      radial.set(cos(az),0,sin(az))
      // Fruiting wood persists at the same node through petal fall and
      // winter. The other blossoms need only a short, fine shoot.
      const radius=bearing?Math.max(.0019,Math.min(.014,width*.075))*adult:
        Math.min(.0022,flowerSize*.015)*g
      if(!stem&&!keepWood){
        // An unbroken sleeve joins the visible wood on the parent side,
        // including tips that taper below a pixel at atlas scale.
        for(let j=0;j<Math.min(3,sites[i].site);j++){
          const end=k-j*4
          node(lower,end-4);node(upper,end)
          timber(lower,upper,radius*(1+.19*j))
        }
      }
      const reach=f==='jabuticaba'?.004:bearing?adult*Math.min(.156,Math.max(.027,width*.52)):g*Math.min(.015,flowerSize*.068)
      spur.copy(root).addScaledVector(radial,(stem?c[k+3]:0)+reach)
      spur.y+=reach*(.23+.25*rand)
      if(!keepWood)timber(root,spur,radius)
      root.copy(spur)
      if(g){
        if(willow)raceme(i,az,rand,s.season,adult)
        else clusterAt(i,az,rand,flowerSize*(.82+.38*rand)*g,time,wind)
      }
      if(growth){
        const size=(.77+rand*.42)*growth
        const l=length*size,w=width*size
        const sign=upright?1:-1
        top.copy(root).addScaledVector(radial,stem?w*(f==='jabuticaba'?.05:.32):w*.16)
        if(f==='sausage')top.y-=.68+1.42*rand
        top.y+=sign*(willow?.008*growth:l*(stem?.14:f==='cherry'||f==='sycamore'?.8:.46))
        dir.copy(radial).multiplyScalar(stem?.11+.39*rand:.24*rand);dir.y=sign;dir.normalize()
        tip.copy(top).addScaledVector(dir,l*.48)
        stalkTo(root,tip,Math.min(radius*.89,Math.max(.00045,w*.035)))
        tint.copy(green).lerp(ripe,Math.min(1,r*(.85+rand*.31))).multiplyScalar(.82+.39*rand)
        if(stem){
          tint.g*=.56+.63*rand
          tint.r*=.65+.61*rand
        }
        fruitIds[fruit.count]=i
        put(fruit,tip,dir.negate(),w,l,tint)
      }
    }
    for(const mesh of batches){
      mesh.visible=mesh.count>0
      if(!mesh.visible||mesh===wood&&keepWood)continue
      // Only upload the active prefix as flowers drop and fruit sets.
      const matrix=mesh.instanceMatrix
      matrix.clearUpdateRanges();matrix.addUpdateRange(0,mesh.count*16)
      matrix.needsUpdate=true
      const color=mesh.instanceColor
      if(color){
        color.clearUpdateRanges();color.addUpdateRange(0,mesh.count*3)
        color.needsUpdate=true
      }
    }
  }
  function dispose(){
    defocus(false);distant?.dispose();smallFruit?.dispose()
    if(!shared)assets.dispose()
    for(const obj of batches){obj.dispose();obj.material.dispose();obj.geometry.dispose()}
  }
  return {group,batches,update,defocus,refine,dispose}
}
