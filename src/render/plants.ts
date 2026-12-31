import {leafForm} from '../engine/expansion/forms.js'
import {windShader,prevailing,neighborhood} from './wind.js'
import {bladeLimit,juvenileScale,leafletOpening,sway,windField,visibleRadius,fitBlade,firstFlush,juvenileGuard,juvenileShader} from './attachment.js'
import {organTextures} from './fruit.js'
import {makeOrgan,type ShootFruit} from './organ.js'
import {makeDisplay} from './bloom.js'
import * as T from 'three'
import {germination} from './germination.js'
import { leafSeason, shedsLeaves, randomSource, clamp, smooth, mix, type BloomRenewal, type Branch, type Model, type Specimen } from '../engine/index.js'
import {axisExtension} from '../engine/development.js'
import {barkBase,grainStrength,surfaces,trunkSurface} from './bark.js'
import {sides,type Timber} from './junction.js'
import {grain,barkSeed,youngBark} from './barkField.js'
import {coverAxis,packBark} from './barkMesh.js'
import {bakedShoot,preloadShoots} from './bakes.js'
import {leafSurface} from './textures.js'
const {PI,cos,sin}=Math
const TAU=2*PI
const V=T.Vector3
const attr=(a:number[],n:number)=>new T.Float32BufferAttribute(a,n)
export function skeleton(m:Model) {
  const pos:number[]=[],normal:number[]=[],uv:number[]=[],meta:number[]=[],indices:number[]=[]
  const starts:number[]=[],bark:number[]=[]
  const form=m.species.form
  const stemSides=form==='sequoia'||form==='redwood'?160:form==='sycamore'?96:64
  const wood:Timber={stemSides,pos,normal,uv,meta,indices,starts,bark,layers:[],seams:[],rows:new Map(),relief:[],tintedRims:[]}
  const seed=barkSeed(m),surface=surfaces[m.species.form]
  const tangent=new V(),u=new V(),v=new V(),radial=new V(),unitNormal=new V()
  for(const b of m.axes) {
    const N=sides(b,stemSides)
    starts.push(pos.length/3)
    const k=b.path.length-1
    let len=0
    const cable=form==='bruguieraGymnorhiza'&&b.kind==='root'&&b.site===0
    const collar=b.order>0&&b.kind==='branch'&&b.shed>1&&b.order<3
    const detail=cable||!b.order||(collar||b.kind==='root'&&b.order===1)&&b.radius[0]>=Math.max(.052,.075*m.axes[0].radius[2])
    const mapping=grain(seed,b,surface[1],surface[0]==='jolcham_oak_bark_01')
    for(let j=0;j<=k;j++){
      const prev=b.path[Math.max(0,j-1)],next=b.path[Math.min(k,j+1)]
      tangent.set(next[0]-prev[0],next[1]-prev[1],next[2]-prev[2]).normalize()
      if(cable&&b.path[j][1]<=0)tangent.set(0,next[1]>prev[1]?1:-1,0)
      if(!j)u.set(Math.abs(tangent.x)<.9?1:0,0,Math.abs(tangent.x)<.9?0:1)
      v.crossVectors(tangent,u).normalize()
      u.crossVectors(v,tangent).normalize()
      if(j)len+=new V(...b.path[j]).distanceTo(new V(...prev))
      for(let i=0;i<=N;i++){
        const a=TAU*i/N
        radial.copy(u).multiplyScalar(cos(a)).addScaledVector(v,sin(a))
        let scale=1+(.035*sin(5*a+j*.38)+.016*cos(11*a+j*.51)+.008*sin(21*a+j*.84))*(b.order<2?1:.3)
          +(b.order===0?.23*Math.exp(-.82*j)*cos(a*7):0)
        if(cable){
          // Low fluted feet spread into the soft bed. Keep the outer
          // flange level even on an inclined, asymmetrical knee.
          const foot=1-smooth(Math.max(0,b.path[j][1])/.102)
          const phase=1.27*b.id+j*.16
          const fold=.23*cos(3*a+phase)+.146*sin(5*a-phase)+.093*sin(7*a+phase)
          scale*=1+fold*.27+foot*(.58+fold*1.12)
          radial.y*=1-foot
        }
        const z=pos.length/3
        pos.push(radial.x*scale,radial.y*scale,radial.z*scale)
        unitNormal.copy(radial).addScaledVector(tangent,.07).normalize()
        normal.push(unitNormal.x,unitNormal.y,unitNormal.z)
        // Stems and collars receive the full continuous warp after refinement.
        // Fine twigs use just the same seeded offsets and variable scale.
        if(collar||detail)uv.push(i/N,len)
        else uv.push(mapping.u+i/N*mapping.repeats+.046*sin(a+len),mapping.v+len/mapping.scale+.036*cos(a))
        meta.push(b.offset+j,b.id,b.order,0)
        if(!collar&&!detail&&j&&i)indices.push(z-N-2,z-N-1,z,z-N-2,z,z-1)
      }
    }
    if(collar||detail)coverAxis(wood,m,b,mapping,detail)
  }
  const g=new T.BufferGeometry()
  // Prickles share the interpolated trunk radius and attachment index, so
  // wind, picking and both kinds of GLB follow the same record.
  if(['silkFloss','sandbox','wollemi'].includes(m.species.form)){
    const random=randomSource(m.seed+9435),bubble=m.species.form==='wollemi'
    const g=new T.ConeGeometry(1,1,7).translate(0,.5,0)
    for(let i=0;i<(bubble?1150:520);i++){
      const a=random()*TAU,t=.21+random()*23,r=.036+.078*random()
      const start=pos.length/3
      const direction=new V(cos(a),0,sin(a))
      const q=new T.Quaternion().setFromUnitVectors(new V(0,1,0),direction)
      const point=new V(),base=direction.multiplyScalar(.91)
      for(let j=0;j<g.attributes.position.count;j++){
        point.fromBufferAttribute(g.attributes.position,j).multiply(new V(r,bubble?.188:.34,r)).applyQuaternion(q).add(base)
        pos.push(...point.toArray())
        normal.push(...point.fromBufferAttribute(g.attributes.normal,j).applyQuaternion(q).toArray())
        uv.push(g.attributes.uv.getX(j)*.1,t+g.attributes.uv.getY(j)*.1)
        meta.push(t,0,0,0)
      }
      for(const index of g.index!.array)indices.push(start+index)
    }
    g.dispose()
  }
  const parentBark=new T.BufferAttribute(new Float32Array(pos.length),3)
  // Two normalized channels for bark weight and branch-to-parent radius.
  const fork=new T.BufferAttribute(new Uint16Array(pos.length/3*2),2,true)
  for(let i=0;i<bark.length;i+=6){
    parentBark.setXYZ(bark[i],bark[i+1],bark[i+2],bark[i+3])
    fork.setXY(bark[i],bark[i+4],clamp(bark[i+5]))
  }
  g.userData.stemSides=stemSides
  packBark(g,wood,m)
  if(m.species.habit?.twig||form==='bruguieraGymnorhiza'){
    // The material carries the brighter of mature and juvenile colours.
    // Normalize the mature pigment against that same base after packing.
    const tint=g.getAttribute('barkTint')
    const [red,green,blue]=woodRatio(m.species,m.species.colors[0])
    for(let i=0;i<tint.count;i++){
      let silt=0
      if(form==='bruguieraGymnorhiza'){
        const axis=m.axes[meta[4*i+1]]
        if(axis.kind==='root'&&axis.site===0)continue
        if(axis.kind==='root'||axis.kind==='stem'){
          const j=meta[4*i]-axis.offset,k=Math.floor(j)
          const h=mix(axis.path[k][1],axis.path[Math.min(k+1,axis.path.length-1)][1],j-k)
          silt=(1-smooth((h-.017)/.096))*(.44+.21*sin(23*uv[2*i]))
        }
      }
      tint.setXYZ(i,tint.getX(i)*mix(red,.93,silt),tint.getY(i)*mix(green,.84,silt),tint.getZ(i)*mix(blue,.68,silt))
    }
  }
  g.setAttribute('parentBark',parentBark)
  g.setAttribute('fork',fork)
  g.setAttribute('position',attr(pos,3));g.setAttribute('normal',attr(normal,3));g.setAttribute('uv',attr(uv,2))
  g.setAttribute('info',attr(meta,4));g.setIndex(indices)
  g.normalizeNormals()
  return g
}

// Approximate sky occlusion once in crown space, before animating. Sample
// nearby terminal shoots and a widening cone of cells toward the zenith.
function canopyLight(m:Model) {
  const grid=new Map<number,number>(),cell=m.species.width/19
  const absorption=sprayTint[m.treeVariety??m.species.form]?.[3]
  const key=(x:number,y:number,z:number)=>x+128*z+16384*y
  const locations=m.axes.map(b=>{
    const v=b.path[b.path.length-1]
    const i=key(Math.round(v[0]/cell),Math.round(v[1]/cell),Math.round(v[2]/cell))
    if(b.order===m.species.orders&&b.shed>1)grid.set(i,1+(grid.get(i)??0))
    return i
  })
  return locations.map(i=>{
    let exposure=0
    for(let y=1;y<5;y++)for(let x=-1;x<=1;x++)for(let z=-1;z<=1;z++){
      const n=grid.get(i+key(x,y,z))??0
      exposure+=n/(.53+y*y+x*x+z*z)
    }
    return Math.max(absorption?.22:.46,Math.exp(-(absorption??.038)*exposure))
  })
}
// At atlas scale, a card can stand for several adjacent leaves or a
// tuft of needles. Keep the measurements on the close-up shoot intact.
const spraySpan:Partial<Record<Model['species']['form'],number>>={
  pinusStrobus:1.65,pinusLambertiana:2.05,pinusWallichiana:1.75,
  piceaSitchensis:2.25,piceaPungens:1.28,larixOccidentalis:1.7,
  khayaIvorensis:1.8,entandrophragmaCylindricum:1.95,lovoaTrichilioides:1.75,
  swieteniaMacrophylla:1.84,cedrelaOdorata:1.96,dipteryxOdorata:1.72,
  hymenaeaCourbaril:1.52,tabebuiaRosea:1.58,handroanthusChrysotrichus:1.25,
  nothofagusDombeyi:2.1,ficusMacrophylla:1.85,vitexLucens:1.4,
  acerPseudoplatanus:1.35,dacryodesEdulis:1.4,pistaciaChinensis:1.3,
  grevilleaRobusta:1.4,araucariaBidwillii:1.25,podocarpusTotara:1.5,
  eucalyptusDiversicolor:1.26,eucalyptusMarginata:1.22,
  chilopsisLinearis:.81,
}
// Paired shade and new-growth pigments for atlas sprays. Their local
// exposure is sampled on the same bent branches used for export.
const sprayTint:Record<string,[shade:string,sun:string,gain:number,absorption:number]>={
  cedrusDeodara:['#203e38','#bbce98',1.75,.077],
  abiesConcolor:['#214940','#bee1ce',1.96,.242],
  piceaPungens:['#273c58','#adc1d2',1.48,.165],
  pinusStrobus:['#143125','#91b17b',1.55,.238],
  corylusColurna:['#244222','#aecf5c',1.57,.163],
  juglansRegia:['#1a4d37','#c2e583',2.26,.128],
  castaneaMollissima:['#124538','#a4c98b',1.83,.181],
  pomegranate:['#244415','#c1dd53',1.8,.212],
  chilopsisLinearis:['#244c3c','#83ba73',1.5,.132],
  'japanese-bloodgood':['#711327','#ff3548',2.54,.088]
}
function foliage(m:Model,young:boolean,juvenileNeedle=false,flush=false,compact=false,sky:number[]=[]) {
  const p=m.species,f=leafForm(p.form), rng=randomSource(m.seed+(flush?869:young?200:493))
  const spanScale=spraySpan[p.form]??1,leader=m.axes[0].path.at(-1)![1]
  const positions:number[]=[],normals:number[]=[],uv:number[]=[],indices:number[]=[]
  const shade=new T.Color(young?'#507362':p.colors[1]),sun=new T.Color(young?'#b8cf8d':p.colors[2]), color=new T.Color()
  const palette=young?undefined:sprayTint[m.treeVariety??p.form]
  if(palette){shade.set(palette[0]);sun.set(palette[1])}
  const deodar=p.form==='cedrusDeodara',fir=p.form==='abiesConcolor',spruce=p.form==='piceaPungens'
  const walnut=p.form==='juglansRegia'&&!m.treeVariety,chestnut=p.form==='castaneaMollissima'
  const bloodgood=m.treeVariety==='japanese-bloodgood',hazel=p.form==='corylusColurna'
  const dense=p.form==='pomegranate'||bloodgood
  const needles=['canaryPine','rimu','sheoak','parana','dawn','douglas','redcedar','wollemi','alerce','bristle','lebanon','kauri','whitebark','blackSpruce','norfolk','yakushima','bermuda','azores','pine','spruce','sequoia','larch','cypress','redwood'].includes(f)
  const palm=['palm','kentia','chonta'].includes(f),fan=['coco','traveler'].includes(f)
  const rosette=['marginata','corn','ponytail','joshua','plumeria','cabbage'].includes(f)
  const bold=['breadfruit','trumpet','fernTree','fiddle','rubber','umbrella','money','horoeka'].includes(f)
  const dragon=f==='dragon',scale=f==='araucaria'
  const needleScale=['dawn','douglas','redcedar','wollemi','alerce','lebanon','kauri'].includes(f)
  // A lamina bends along its length. The petiole is its local origin.
  const rows=fan?14:p.foliage.droop>.3?10:palm||dragon||['fiddle','plumeria','rubber'].includes(f)?6:f==='ginkgo'&&!compact?4:2
  const aspect=p.leafWidth/p.leafLength
  const fold=!needles&&!fan&&!palm&&aspect>.24?.23*Math.min(1,aspect):0
  const cols=fan?32:fold?2:1
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const v=j/rows
    const curve=p.foliage.droop
    const u=i/cols,k=(cols+1)*j+i
    const pleat=f==='coco'?(i%2?.021:-.021)*v:0
    const x=u-.5,cup=4*fold*v*(1-v)
    positions.push(x,v,-curve*v*v+pleat+cup*x*x)
    normals.push(-2*cup*x,2*v*curve-4*fold*(1-2*v)*x*x,1);uv.push(u,v)
    if(i&&j)indices.push(k-cols-2,k-cols-1,k,k-cols-2,k,k-1)
  }
  const x=new V(),y=new V(),tangent=new V()
  const rand=(a:number,b:number)=>a+(b-a)*rng()
  const nterm=m.axes.filter(b=>b.order===p.orders).length
  const wind=prevailing(m.seed)
  // Occupancy is measured in a small 3D grid of actual blade centres.
  // Test the preceding insertion and the tip cell to avoid piling a
  // whole whorl onto one stalk. Do not consume architectural randomness.
  const density=new Map<number,number>()
  const side=Math.max(p.width/32,.5*p.leafLength)
  function cell(x:number,y:number,z:number){
    return Math.floor(x/side)+256*Math.floor(z/side)+65536*Math.floor(y/side)
  }
  const neighbors: {base:T.Vector3,tip:T.Vector3}[]=[]
  const up=new V(0,1,0),blade=new V(),previousTip=new V(),previousBase=new V()
  const copies=clamp(Math.round(72500/Math.max(nterm,1)),10,45)
  const factor=clamp((p.width/55)/Math.sqrt(p.leafWidth*p.leafLength)*Math.sqrt(2350/Math.max(nterm,2200)),1,5.7)
  const span=factor*(f==='khejri'?2.82:f==='paloVerde'?1.93:f==='tabaquillo'?1.64:f==='sweetgum'?1.69:f==='sycamore'?1.32:f==='kapok'?1.7:f==='willow'?.76:f==='maple'?1.25:f==='ginkgo'?1.25:f==='baobab'?.84:1)
  // Count sprays before consuming any randomness. A single canopy can
  // contain over 100,000 instances, so write directly into the GPU buffers.
  const sprays:{b:Branch,juvenile:boolean,inner:boolean,transition:boolean,count:number}[]=[]
  let capacity=0
  for(const b of m.axes){
    if(b.kind==='root'||((palm||fan) && b.kind!=='frond'))continue
    const n=b.path.length-1, juvenile=b.shed<2&&!palm&&!fan
    const inner=b.order<p.orders && !juvenile
    if(flush&&(juvenile||!inner||b.order===0||b.order>2||b.buds[0]>.68))continue
    if(f==='horoeka'&&young&&b.order>0)continue
    if(young&&!juvenile&&b.order>1) continue
    const transition=juvenile&&f==='pine'&&b.buds[0]>.315&&b.order>=2
    if(transition&&young)continue
    if(!young&&juvenile&&!transition&&(f==='pine'||f==='gum'||f==='mountainAsh'||f==='euphrates'||f==='bottle'||f==='blackwood'))continue
    if(!young&&f==='pine' && b.order===0)continue
    const stem=b.order===0
    const count=fan?1:rosette?(stem?n*4:f==='plumeria'?21:f==='corn'?31:f==='ponytail'?92:61):bold?(stem?n*3:inner?11:14):flush?(b.order===1?224:78):juvenileNeedle?(stem?n*93:juvenile?160:98):transition?33:stem?n*10:palm?158:scale?(b.order===1?180:84):dragon?64:
      juvenile?56:inner?b.order===1?68:20:copies
    sprays.push({b,juvenile,inner,transition,count})
    capacity+=count
  }
  const data=new Float32Array(4*capacity),meta=new Float32Array(4*capacity)
  const dx=new Float32Array(3*capacity),dy=new Float32Array(3*capacity)
  const colors=new Float32Array(3*capacity),air=new Float32Array(3*capacity),cells=new Float64Array(capacity)
  const whorl=f==='macadamia'?3:dragon?64:f==='ginkgo'?4:['clove','cinnamon','pohutukawa','queens','blackMangrove','bigleaf','jellyfish','rainbow','ipe','japanese','ohia','jabuticaba','sausage','maple','mangrove','dogwood','horse','olive','pomegranate','coffee','spathodea'].includes(f)?2:1
  let instances=0
  for(const {b,juvenile,inner,transition,count} of sprays){
    const n=b.path.length-1,stem=b.order===0
    neighbors.length=0
    const facing=rand(0,TAU)
    const baseLight=clamp(.17+.37*b.light+rand(-.18,.28))
    for(let i=0;i<count;i++){
      const group=Math.floor(i/whorl)
      const t=fan?1:rosette&&!stem?.86+.14*i/count:palm?.1+i/count*.9:stem?(i+1)/count:scale?(i+1)/count:dragon?1:inner?.12+.88*(i+1)/count:
        (group+.77)/Math.ceil(count/whorl)
      const along=f==='ginkgo'&&!stem?(group+.81)/Math.ceil(count/whorl):t
      const j=clamp(Math.ceil(along*n),1,n), at=clamp(along*n-j+1)
      const loc=b.path[j],pre=b.path[j-1]
      if(fan||palm||scale||needles)tangent.set(loc[0]-pre[0],loc[1]-pre[1],loc[2]-pre[2]).normalize()
      const angle=facing+group*(whorl===2?PI/2:2.39996)+i%whorl*TAU/whorl
      let len=p.leafLength, width=p.leafWidth
      const birth=b.buds[j]+b.duration*(.14+.58*at)
      let death=b.shed
      if(young)death=Math.min(death,.637+birth*.39)
      if(inner&&!scale&&!dragon && (j<n||stem))death=Math.min(death,birth+(stem?.235:b.order===1?.31:.47))
      if(dense&&!juvenile&&inner&&!stem&&b.order>=2&&i%3!==0)death=2
      if(!juvenile&&inner&&((bloodgood&&b.order===1&&t>.26)||(hazel&&b.order>=2&&i%3===0)))death=2
      if(stem&&needles&&j>n-3&&f!=='pine')death=2
      if(inner&&dragon)death=Math.min(death,birth+.174,.98)
      if(rosette&&inner)death=Math.min(death,birth+(stem?.137:.26))
      if(bold&&stem)death=birth+.207
      if(f==='horoeka'&&stem){
        if(!young&&birth<.389)continue
        if(young&&birth>.49)continue
        if(young)death=Math.min(.53+.074*at,birth+.24)
      }
      if(fan){
        len*=1.18;width*=1.17
        y.copy(tangent)
        x.set(tangent.z,0,-tangent.x).normalize()
        if(f==='traveler'){
          // The two ranks lie in a common plane. Every paddle has its
          // own small roll about the rib, including the juvenile fan.
          x.crossVectors(new V(-.286,0,.958),y).normalize().applyAxisAngle(y,rand(-.24,.24))
        }
        x.addScaledVector(y,-x.dot(y)).normalize()
      }else if(palm) {
        const side=i%2?-1:1
        x.copy(tangent)
        y.set(-tangent.z*side,(f==='kentia'?-.66:-.18)-rng()*.42,tangent.x*side).normalize().addScaledVector(tangent,.2+.48*t).normalize()
        x.addScaledVector(y,-x.dot(y)).normalize()
        len*=.36+.72*sin(t*PI)**.6; width*=1.37
      }else if(scale) {
        y.set(cos(angle),sin(angle),.53*sin(angle*3)).addScaledVector(tangent,.37).normalize()
        x.crossVectors(tangent,y).normalize()
        len*=3.1;width*=2.1
      } else {
        const hang=f==='pepper'||f==='willow'||f==='weeping'||f==='gum'&&!young
        let elev=dragon?rand(-.06,1.48):needles?rand(-.27,1.19):hang?rand(-1.41,-.3):rand(-.76,.66)
        if(!juvenile&&deodar&&b.order>=2)elev=-.88+.39*elev-.42*along
        if(!juvenile&&(chestnut||walnut))elev-=.24+.32*along
        if(f==='horoeka'&&young){elev=rand(-1.32,-.77);len=.51;width=.034}
        if(f==='joshua')elev=-.42+1.97*(i%57)/57
        else if(rosette)elev=stem?rand(.12,1.32):-.27+1.72*i/count
        if(f==='fiddle'||f==='rubber')elev=rand(-.25,.7)
        if(f==='ginkgo')elev=rand(.18,1.12)
        y.set(cos(angle)*cos(elev),sin(elev),sin(angle)*cos(elev))
        if(needles)y.addScaledVector(tangent,juvenileNeedle?.98:f==='pine'?1.05:.59).normalize()
        if(f==='pine'&&!young){y.y+=.3;y.normalize()}
        x.set(-sin(angle),0,cos(angle))
        x.addScaledVector(y,-x.dot(y)).normalize()
        x.applyAxisAngle(y,rand(-1,1)*(needles?2.65:.96))
        if(needles) {
          len=(young?.245:f==='pine'?.518:f==='sequoia'?1.18:.38)*(inner?.87:1)
          width=len*(f==='pine'?.99:.87)
          if(juvenileNeedle){len=.08;width=.0056}
          else if(young&&f==='pine'){
            const size=(stem?.57:1)*(.63+.37*smooth((birth-.045)/.103))
            len*=size;width*=size
          }
          if((f==='blackSpruce'||f==='spruce'||f==='larch')&&!juvenile){len*=1.58;width*=1.24}
          if(f==='norfolk'){len=.76;width=.48}
          if(f==='canaryPine'){len=.83;width=.69}
          if(f==='sheoak'||f==='rimu'){len=f==='rimu'?.74:.61;width=len*.59}
          if(f==='parana'){len=.83;width=.55}
          if(f==='bristle'||f==='yakushima'||f==='whitebark'){len=.54;width=.43}
          if(f==='bermuda'||f==='azores'){len=f==='azores'?.32:.45;width=len*.67}
          if(needleScale){
            len=p.height*.024;width=len*(f==='wollemi'?.9:.73)
          }
          if(f==='cypress'||f==='redwood'){len=f==='redwood'?1.13:.59;width=len*.73}
          if(inner&&!young && f!=='pine'){len*=1.18;width*=1.14}
        }else if(young&&f==='mountainAsh'){len=.5;width=.207}
        else if(young&&f==='euphrates'){len=.094;width=.011+.021*smooth((birth-.19)/.26)}
        else if(young&&f==='bottle'){len=.124;width=.106}
        else if(young&&f==='blackwood'){len=.132;width=.074}
        else if(young&&f==='gum'){len=.106;width=.091}
        else if(rosette||bold){
          const juvenileScale=stem&&bold?clamp(p.height/7.7,1.35,2.7):1
          len*=stem&&rosette?.73:juvenileScale
          width*=rosette?1.48:1.13*juvenileScale
        }
        else if(dragon) {len*=1.32;width*=2.36}
        else {
          len*=span; width*=span
          if(f==='euphrates')width*=.21+.79*smooth((birth-.19)/.39)
        }
      }
      if(!juvenile&&!stem){
        if(deodar){len*=1.18;width*=.52}
        if(fir){len*=1.13;width*=1.16}
        if(spruce){len*=.98;width*=.81}
        if(bloodgood){len*=1.19;width*=1.11}
        if(walnut||chestnut){len*=1.12;width*=1.02}
        if(p.form==='pomegranate'){len*=.82;width*=.88}
        if(hazel){len*=1.12;width*=1.14}
      }
      if(!juvenile&&(spruce||(fir||deodar)&&b.order<=2)){
        const taper=1-.54*smooth((loc[1]/leader-.88)/.115)
        len*=taper;width*=taper
      }
      // Stagger turnover. Old interior cohorts thin as distal buds break.
      const cohort=.5+.5*sin(i*257.18+b.id*94.43)
      if(juvenile&&!transition){
        const age=.094+.173*cohort
        death=Math.min(death-.032-.064*cohort,birth+age)
      }
      if(flush)death=Math.min(.898,birth+.16+.121*cohort)
      const size=spanScale*rand(.69,1.24)*(juvenile&&!transition?.76:flush?.94:1)
      x.multiplyScalar(width*size);y.multiplyScalar(len*size)
      const base=blade.fromArray(pre).lerp(tangent.fromArray(loc),at)
      if(i&&!palm&&!needles&&!scale){
        const epsilon=.26*Math.min(len,width)
        const tipX=base.x+y.x,tipY=base.y+y.y,tipZ=base.z+y.z
        const close=(tipX-previousTip.x)**2+(tipY-previousTip.y)**2+(tipZ-previousTip.z)**2<epsilon**2
        const crossing=(tipX-previousTip.x)*(base.x-previousBase.x)+(tipY-previousTip.y)*(base.y-previousBase.y)+(tipZ-previousTip.z)*(base.z-previousBase.z)<0
        if(close||crossing&&previousBase.distanceToSquared(base)<epsilon**2){
          x.applyAxisAngle(up,.57);y.applyAxisAngle(up,.57)
        }
      }
      // Resolve tightly spaced young neighbours before evaluating wind.
      // Try alternate azimuths without consuming the architectural stream.
      if((stem||juvenile)&&birth<.38&&!palm&&!fan&&!needles){
        const tolerance=.56*width*size
        for(let trial=0;trial<3;trial++){
          const tip=tangent.copy(base).addScaledVector(y,.73)
          if(!neighbors.some(a=>a.base.distanceToSquared(base)<len*len*.25&&a.tip.distanceToSquared(tip)<tolerance*tolerance))break
          const turn=trial===1?-1.16:.58
          x.applyAxisAngle(up,turn);y.applyAxisAngle(up,turn)
        }
        neighbors.push({base:base.clone(),tip:base.clone().addScaledVector(y,.73)})
        if(neighbors.length>6)neighbors.shift()
      }
      previousBase.copy(base);previousTip.copy(base).add(y)
      const pos=base.addScaledVector(y,.61),k=cell(pos.x,pos.y,pos.z)
      const v3=instances*3,v4=instances*4
      cells[instances++]=k;density.set(k,(density.get(k)??0)+1)
      const mass=Math.sqrt(p.leafLength*p.leafWidth)*size
      air[v3+1]=(1-.65*p.foliage.stiffness)/(1+mass);air[v3+2]=1/(1+mass)
      const bright=clamp(baseLight+rand(-.29,.28)+.16*t-.078)
      color.copy(shade).lerp(sun,bright).multiplyScalar(rand(.73,1.18)*(sky[b.id]??1))
      if(palette&&!juvenile){
        const exposed=sky[b.id]??1
        color.multiplyScalar(palette[2]*(.54+.38*exposed+.44*along))
      }
      if(f==='horoeka'&&young)color.multiply(new T.Color('#ffd89a')).lerp(new T.Color('#bb803d'),.19)
      if((f==='clove'||f==='cinnamon'||f==='lychee')&&i>count*.95&&b.id%3===1)
        color.lerp(new T.Color(f==='clove'?'#db7671':'#b9693b'),.77)
      if(f==='rubber'&&i===count-1&&b.order===p.orders&&b.id%4===1){
        color.set('#c26154');x.multiplyScalar(.29);y.multiplyScalar(.71)
      }
      const early=stem?1-smooth((birth-.03)/.095):0
      const open=(young?birth-.007:flush?birth-.006:birth)+.009*rng()+(young&&!juvenileNeedle&&f==='pine'?(stem?.04:.012):0)
        -early*(juvenileNeedle?.021:.014)
      data[v4]=b.offset+j;data[v4+1]=stem&&j===1&&!scale?(.76+.24*at):at
      data[v4+2]=open;data[v4+3]=death
      x.toArray(dx,v3);y.toArray(dy,v3);color.toArray(colors,v3)
      meta[v4]=b.id;meta[v4+1]=b.order;meta[v4+2]=palm||fan?2:young?1:0;meta[v4+3]=rand(0,TAU)
    }
  }
  const g=new T.InstancedBufferGeometry()
  g.userData.fold=fold
  g.userData.pinnate=palm
  g.userData.curve=Math.max(...positions.filter((_,i)=>i%3===2).map(Math.abs))
  g.setAttribute('position',attr(positions,3));g.setAttribute('normal',attr(normals,3));g.setAttribute('uv',attr(uv,2));g.setIndex(indices)
  // Horoeka skips individual leaves during the juvenile transition.
  const inst=(a:Float32Array,n:number)=>new T.InstancedBufferAttribute(a.subarray(0,instances*n),n)
  g.setAttribute('site',inst(data,4));g.setAttribute('bladeX',inst(dx,3));g.setAttribute('bladeY',inst(dy,3))
  g.setAttribute('tint',inst(colors,3));g.setAttribute('instanceInfo',inst(meta,4))
  const upstream=Math.round(wind.x)+256*Math.round(wind.z)
  for(let i=0;i<instances;i++){
    const k=cells[i],load=(density.get(k)??1)-1+1.6*(density.get(k-upstream)??0)+.7*(density.get(k-2*upstream)??0)
    air[3*i]=.21+.79/(1+.042*load)
  }
  g.setAttribute('air',inst(air,3))
  g.setAttribute('detail',new T.InstancedBufferAttribute(new Float32Array(instances*4),4))
  g.instanceCount=instances
  return g
}
const common=`
uniform highp sampler2D centers;
uniform float phase, uTime, heightTree, selected, isolate, breeze, season, litter, retained;
uniform vec3 springTint,fallA,fallB;
vec4 readNode(float k) {
  return texelFetch(centers,ivec2(int(k)%256,int(k)/256),0);
}
${windField}
varying vec3 vPigment;
varying float vHighlight;
`
const woody=`
attribute vec4 info;
attribute vec3 parentBark;
attribute vec2 fork;
attribute vec4 barkShape,barkTint;
uniform vec3 youngWood;
vec3 woodNormal;
uniform float elongation;
varying vec3 vParentBark;
vec3 grow(){
  vec4 node=readNode(info.x);
  vParentBark=vec3(parentBark.xy,fork.x);
  if(fract(info.x)>0.)node=mix(node,readNode(floor(info.x)+1.),fract(info.x));
  // Branches extend faster than their parents thicken. Hold the flare
  // at the live bark radius, relaxing back to the unmodified shoot.
  if(parentBark.z>0.){
    vec4 root=readNode(info.w);
    float scale=parentBark.z/elongation;
    float free=smoothstep(2.,3.8,distance(node.xyz,root.xyz)*scale);
    node.xyz=mix(root.xyz,node.xyz,mix(min(1.,root.w*scale),1.,free));
    float rim=root.w*fork.y;
    float grown=smoothstep(.24,.62,node.w/max(1e-8,rim));
    node.w=mix(node.w,max(node.w,rim),fork.x*grown);
  }
  float growth=smoothstep(barkTint.w,barkTint.w+.38,phase)*smoothstep(0.,.045,node.w);
  woodNormal=mix(normal,barkShape.xyz,growth);
  vHighlight=abs(info.y-selected)<.1?1.:0.;
  vPigment=vec3(mix(.72,1.,smoothstep(0.,.07,node.y/heightTree)));
  vPigment*=mix(vec3(1.09,2.9,.67),vec3(1.),smoothstep(.025,.10,phase));
  if(isolate>-.5&&abs(info.z-isolate)>.1)return vec3(0.);
  vPigment*=mix(youngWood,barkTint.rgb,growth);
  return sway(node.xyz)+position*node.w*(1.+.125*barkShape.w*growth);
}`
const leafy=`
${windShader}
${juvenileShader}
uniform vec4 sight;
uniform float bladeLimit;
uniform bool pinnate;
attribute vec4 site,instanceInfo;
attribute vec3 bladeX,bladeY,tint;
vec3 grow(){
  bladeNormal=vec3(0.,1.,0.);
  vHighlight=abs(instanceInfo.x-selected)<.1?1.:0.;
  vPigment=tint;
  bool frond=instanceInfo.z>1.5;
  if(phase<=site.z||site.w<=site.z||phase>=site.w+(frond?.165:.11)||(isolate>-.5&&abs(instanceInfo.y-isolate)>.1))return vec3(0.);
  vec4 node=readNode(site.x);
  if(node.w<=0.)return vec3(0.);
  vec3 base=mix(readNode(site.x-1.).xyz,node.xyz,site.y);
  // Cut a small window through obstructing sprays for macro studies.
  // Cull whole blades in object coordinates in both colour and depth.
  if(sight.w>0.){
    vec3 delta=sight.xyz-base;
    float t=clamp(dot(delta,bladeY)/max(1e-10,dot(bladeY,bladeY)),0.,1.);
    if(length(delta-t*bladeY)<sight.w+.6*length(bladeX)+.16*length(bladeY))return vec3(0.);
  }
  float seed=instanceInfo.w/6.283185;
  float shift=fract(seed*13.372);
  float g=smoothstep(0.,mix(.014,.033,smoothstep(.02,.23,site.z)),phase-site.z)*(.29+.71*sqrt(phase));
  // Site turnover changes which leaf positions are populated. Only the
  // independent seasonal clock initiates a deciduous abscission event.
  float age=phase-site.w;
  if(season>=0.){
    if(age>=0.)return vec3(0.);
    age=-1.;
  }
  if(season>=0.&&fract(seed*317.65)>=retained){
    float release=.659+.183*seed;
    float flush=smoothstep(.022+.087*shift,.147+.075*shift,season);
    g*=flush;
    if(g<=0.)return vec3(0.);
    float red=smoothstep(release-.212,release-.062,season);
    vec3 spring=mix(springTint*(.49+.47*seed),vPigment,smoothstep(.085,.29,season));
    float shade=clamp(dot(vPigment,vec3(.35,1.,.21))*2.07+.28,.33,1.);
    vPigment=mix(spring,shade*mix(fallA,fallB,shift),red);
    age=max(age,(season-release)*.42);
  }
  if(juvenile>0.){
    g*=smoothstep(.001+.006*seed,.013+.006*seed,phase);
    g*=1.-(1.-smoothstep(.21,.39,phase))*smoothstep(site.w-.018,site.w,phase);
    if(g<=0.)return vec3(0.);
  }
  if(frond) {
    vPigment=mix(vPigment,vec3(.27,.155,.038),smoothstep(-.038,.009,age));
    g*=1.-smoothstep(.037,.052,age);
    age=-1.;
  }
  vPigment*=mix(.59,1.28,clamp(base.y/heightTree,0.,1.));
  if(season<0.&&phase>site.w-.037)vPigment=mix(vPigment,vec3(.33,.177,.038),smoothstep(-.037,0.,phase-site.w));
  if(age>0.){
    if(phase>=1.&&season<0.)return vec3(0.);
    // At atlas scale only a fraction of a cohort is large enough to follow.
    // Thin a dispersed sample, never an entire area of the crown at once.
    float sampleId=fract(seed*738.721);
    float density=mix(.76,.045,smoothstep(.11,.58,phase));
    if(litter<.5||age>.106||sampleId>density||age>.042&&sampleId>density*.53)return vec3(0.);
    float u=clamp(age/(.024+.017*shift),0.,1.);
    float theta=instanceInfo.w*81.+u*9.;
    float floorY=.0018*heightTree;
    base.y=max(floorY,base.y*(1.-u*u));
    base.xz+=heightTree*u*(vec2(.123*shift,0.)+vec2(sin(theta),cos(theta))*.039);
    vec3 wing=bladeX*position.x+bladeY*position.y;
    float ca=cos(theta),sa=sin(theta);
    wing.xy=mat2(ca,sa,-sa,ca)*wing.xy;
    wing.y*=1.-u;
    return base+g*wing;
  }
  vec3 anchor=mix(sway(readNode(site.x-1.).xyz),sway(node.xyz),site.y);
  float opening=bladeLimit>0.?inversesqrt(1.+g*g*dot(bladeY,bladeY)/(bladeLimit*bladeLimit)):1.;
  if(pinnate&&phase<.19){
    float span=length(node.xyz-readNode(site.x-1.).xyz);
    opening*=mix(min(1.,4.6*span/max(1e-9,opening*g*length(bladeY))),1.,smoothstep(.079,.19,phase));
    if(opening<=0.)return vec3(0.);
  }
  vec3 x=bladeX*(.18+.82*g),y=bladeY;
  float bend=1.;
  if(juvenile>0.){
    if(base.y<=0.)return vec3(0.);
    bend=fitBlade(x,y,base.y/max(1e-9,opening*g));
  }
  return anchor+opening*g*deform(anchor,x,y,instanceInfo.w,bend);
}`
type Uniforms=Record<string,T.IUniform>
function flexible(mat:T.MeshLambertMaterial|T.MeshDepthMaterial,uniforms:Uniforms,leaf:boolean) {
  const atlas=leaf&&!!mat.map?.userData.leafAtlas
  mat.onBeforeCompile=(shader)=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader=common+(leaf?leafy:woody)+'\n'+shader.vertexShader
      .replace('#include <begin_vertex>','vec3 transformed = grow();')
    if(atlas)shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      float tile=min(3.,floor(instanceInfo.w*(2./3.14159265)));
      vMapUv=.5*(vMapUv+vec2(mod(tile,2.),floor(tile*.5)));
      #ifdef USE_NORMALMAP
        vNormalMapUv=vMapUv;
      #endif`)
    if(mat instanceof T.MeshLambertMaterial)shader.vertexShader=shader.vertexShader
      .replace('vec3 transformed = grow();','vec3 transformed = posed;')
      .replace('#include <beginnormal_vertex>','vec3 posed = grow(); vec3 objectNormal='+(leaf?'bladeNormal':'woodNormal')+';')
    if(mat instanceof T.MeshLambertMaterial){
      if(!leaf)shader.fragmentShader='uniform float barkWeight; uniform vec4 substrate; varying vec3 vParentBark;\n'+shader.fragmentShader
        .replace('#include <map_fragment>',`
          #include <map_fragment>
          if(vParentBark.z>0.){
            sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,texture2D(map,vParentBark.xy).rgb,vParentBark.z);
          }
          sampledDiffuseColor.rgb=mix(substrate.rgb,sampledDiffuseColor.rgb,substrate.w);
          diffuseColor.rgb=diffuse*sampledDiffuseColor.rgb;`)
        .replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          if(vParentBark.z>0.){
            mat3 frame=getTangentFrame(-vViewPosition,nonPerturbedNormal,vParentBark.xy);
            vec3 grain=texture2D(normalMap,vParentBark.xy).xyz*2.-1.;
            grain.xy*=normalScale;
            normal=normalize(mix(normal,frame*grain,vParentBark.z));
          }
          normal=normalize(mix(nonPerturbedNormal,normal,barkWeight));`)
      shader.fragmentShader='uniform float gloss, heightTree; varying vec3 vPigment; varying float vHighlight;\n'+shader.fragmentShader
        .replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=vPigment;'+
          (leaf?'':'\n diffuseColor.rgb=mix(vec3(.3005,.4179,.0723),diffuseColor.rgb,barkWeight);'))
        .replace('#include <opaque_fragment>',`
          ${leaf?`vec3 sun=directionalLights[0].direction;
          float rear=max(0.,dot(-normal,sun));
          float facing=max(0.,dot(normal,normalize(sun+normalize(vViewPosition))));
          float ridge=smoothstep(.69,.97,sampledDiffuseColor.g);
          float spec=pow(facing,mix(28.,12.,ridge))*(gl_FrontFacing?1.:.44);
          if(!gl_FrontFacing)outgoingLight*=vec3(1.045,1.08,1.16);
          outgoingLight+=diffuseColor.rgb*(vec3(.068,.08,.053)+directionalLights[0].color*
             vec3(.101,.085,.037)*rear*(1.-.49*ridge));
          outgoingLight+=gloss*spec*(1.-.5*ridge)*sqrt(max(vec3(0.),outgoingLight))*vec3(.83,.93,.75);
          `:`
          // Close-range response of scanned bark. The sampled pigment and
          // deviation from the trunk normal distinguish cracks from ridges.
          float detail=barkWeight*(1.-smoothstep(.26,1.25,length(vViewPosition)/heightTree));
          if(detail>0.){
            float value=dot(sampledDiffuseColor.rgb,vec3(.26,.63,.11));
            float ridge=smoothstep(.012,.21,value);
            float rough=mix(.96,.61,ridge);
            float slope=1.-clamp(dot(normal,nonPerturbedNormal),0.,1.);
            float cavity=(1.-ridge)*(.15+.32*slope);
            vec3 eye=normalize(vViewPosition);
            float edge=1.-saturate(dot(eye,normal));
            float shine=saturate(dot(normal,normalize(eye+directionalLights[0].direction)));
            float sheen=pow(shine,6.+19.*(1.-rough))*(1.-rough)+.25*edge*edge;
            outgoingLight*=1.-detail*cavity;
            outgoingLight+=detail*ridge*sheen*.28*sqrt(max(outgoingLight,vec3(0.)));
          }
          `}
          outgoingLight=mix(outgoingLight,vec3(1.,.42,.056),vHighlight*.84);
          #include <opaque_fragment>`)
    }
  }
  mat.customProgramCacheKey=()=>atlas?'treely-leaf-atlas':leaf?'treely-leaf':'treely-wood'
}
function springTint(p:Model['species']){
  if(p.form==='chilopsisLinearis')return new T.Color('#74a966')
  return p.habit?.spring?new T.Color(p.habit.spring):new T.Color(.33,.63,.078)
}
export function palette(f:string,autumn?:[string,string]){
  if(autumn)return autumn.map(c=>new T.Color(c))
  const [a,b]=f==='sweetgum'||f==='lenga'?['#ed6d24','#812135']:f==='japanese'?['#f53418','#9c0722']:f==='dogwood'||f==='pear'?['#df5126','#971431']:f==='dawn'||f==='cypress'?['#c97321','#a03913']:f==='maple'?['#fa9518','#b6230d']:f==='oak'?['#b14d1a','#dd9d2a']:
    f==='aspen'?['#ffd231','#efa614']:f==='ginkgo'?['#ffd52d','#e4a218']:f==='birch'||f==='larch'?['#f3bd2c','#d98519']:['#c8ac42','#bc6b23']
  return [new T.Color(a),new T.Color(b)]
}
// Use the same texture and normalized multipliers for the live material
// and the GLB. A dark adult bark map alone clips the coral red channel.
export function woodProfile(p:Model['species']):Model['species']{
  // The texture also supplies the lighter sediment caught on knee roots.
  if(p.form==='bruguieraGymnorhiza')return {...p,colors:['#c7b599',p.colors[1],p.colors[2]]}
  if(!p.habit?.twig)return p
  const young=new T.Color(p.habit.twig),old=new T.Color(p.colors[0])
  const base=new T.Color(Math.max(young.r,old.r),Math.max(young.g,old.g),Math.max(young.b,old.b))
  return {...p,colors:['#'+base.getHexString(),p.colors[1],p.colors[2]]}
}
function woodRatio(p:Model['species'],pigment:string):[number,number,number]{
  const tint=new T.Color(pigment),wood=barkBase(woodProfile(p))
  const ratio=(channel:number,base:number)=>Math.min(1,channel/Math.max(.001,base))
  return [ratio(tint.r,wood.r),ratio(tint.g,wood.g),ratio(tint.b,wood.b)]
}
function twigPigment(p:Model['species']):[number,number,number]{
  if(p.form==='bruguieraGymnorhiza'){
    const [r,g,b]=woodRatio(p,p.colors[0]),young=youngBark(p.form)
    return [r*young[0],g*young[1],b*young[2]]
  }
  return p.habit?.twig?woodRatio(p,p.habit.twig):youngBark(p.form)
}
export function prepareWood(m:Model){
  const wood=woodProfile(m.species)
  return {wood,surface:trunkSurface(wood,m.seed)}
}
export function plant(m:Model,compact=false,{wood,surface}=prepareWood(m)){
  let disposed=false
  const group=new T.Group()
  // Keep the seed attached to the reproductive study even when another
  // origin is being shown. Build the optional root study only on demand.
  const timber=skeleton(m)
  const primary=germination(m.species,m.seed,surface,timber)
  let sprout=primary,alternate:typeof primary|undefined
  group.add(sprout.group)
  const data=new Float32Array(Math.ceil(m.points/256)*256*4)
  const texture=new T.DataTexture(data,256,data.length/1024,T.RGBAFormat,T.FloatType)
  const [a,b]=palette(leafForm(m.species.form),m.species.habit?.autumn)
  const {stiffness,damping,torsion,flutter}=m.species.foliage
  const direction=prevailing(m.seed)
  const sight=new T.Vector4(0,0,0,0)
  const substrate=new T.Vector4(...barkBase(wood).toArray(),1)
  const u={substrate:{value:substrate},youngWood:{value:new V(...twigPigment(m.species))},juvenile:{value:0},barkWeight:{value:1},sight:{value:sight},bladeLimit:{value:0},elongation:{value:1},mechanics:{value:new T.Vector4(stiffness,damping,torsion,flutter)},windDirection:{value:direction},
    gloss:{value:['rubber','fiddle','umbrella','magnolia','coffee'].includes(m.species.form)?.39:.12},retained:{value:m.species.form==='brazil'?.43:0},season:{value:-1},springTint:{value:springTint(m.species)},fallA:{value:a},fallB:{value:b},litter:{value:1},centers:{value:texture},phase:{value:1},uTime:{value:0},heightTree:{value:1},breeze:{value:1},selected:{value:-1},isolate:{value:-1}}
  const pieces:T.Mesh<T.BufferGeometry,T.MeshLambertMaterial>[]=[]
  const leafThreshold=(index:number)=>m.species.form==='pine'&&index>1?.154:.34
  function add(g:T.BufferGeometry,{map,normal}:{map:T.Texture,normal:T.Texture|null},leaves:boolean){
    const threshold=leaves?leafThreshold(pieces.length):0
    const mat=new T.MeshLambertMaterial({map,normalMap:normal,side:leaves?T.DoubleSide:T.FrontSide,alphaTest:threshold})
    if(!leaves)mat.normalScale.setScalar(surface.strength)
    const uniforms=leaves?{...u,curveBound:{value:g.userData.curve},pinnate:{value:g.userData.pinnate}}:u
    flexible(mat,uniforms,leaves)
    const depth=new T.MeshDepthMaterial({map:leaves?map:null,depthPacking:T.RGBADepthPacking,side:T.DoubleSide,alphaTest:threshold})
    flexible(depth,uniforms,leaves)
    const mesh=new T.Mesh(g,mat)
    mesh.customDepthMaterial=depth
    mesh.frustumCulled=false
    mesh.castShadow=mesh.receiveShadow=true
    group.add(mesh); pieces.push(mesh)
  }
  add(timber,surface,false)
  const leaf=leafSurface(m.species)
  const form=leafForm(m.species.form)
  // Update the existing sheet in place. Its alpha is shared with the shadow
  // material, the flush cohort and the leaves on the tracked spur.
  const foliageReady=bakedShoot(form)?Promise.resolve():preloadShoots(form).then(()=>{
    const tile=bakedShoot(form)
    if(disposed||!tile)return
    const c=leaf.map.image.getContext('2d')!
    c.resetTransform();c.clearRect(0,0,512,512);c.drawImage(tile,0,0,512,512)
    leaf.map.needsUpdate=true
  })
  const sky=canopyLight(m)
  add(foliage(m,false,false,false,compact,sky),leaf,true)
  if(['mountainAsh','euphrates','bottle','blackwood','pine','gum','horoeka'].includes(leafForm(m.species.form)))add(foliage(m,true),leafSurface(m.species,true),true)
  if(m.species.form==='pine')add(foliage(m,true,true),leafSurface(m.species,true,true),true)
  const extra=pieces.length
  if(!['palm','dragon','araucaria','plumeria','marginata','corn','ponytail','fiddle','rubber','umbrella','money','horoeka','coco','traveler','kentia','chonta','joshua','cabbage'].includes(leafForm(m.species.form)))
    add(foliage(m,false,false,true,compact,sky),leaf,true)
  const motion=neighborhood(pieces.slice(1),compact,direction)
  const assets=organTextures(m.species.form,m.treeVariety)
  const organ=makeOrgan(sprout,leaf,m.sample({maturity:1}),surface.map,assets)
  const display=makeDisplay(m,organ.site.index,surface.map,assets)
  group.add(organ.group)
  if(display)group.add(display.group)
  let previous:Specimen|undefined
  function update(s:Specimen,time:number,leaves:boolean,wind:number,order:number,selected:number,lod=1,litter=true,reproductive=leaves,renewal?:BloomRenewal,opening=s,detail?:ShootFruit){
    const next=opening.origin===m.species.rootOrigin?
      alternate??=germination({...m.species,origin:opening.origin},m.seed,surface):primary
    if(next!==sprout){
      sprout.group.removeFromParent()
      sprout=next
      group.add(sprout.group)
    }
    sprout.update(opening,leaves,time,wind)
    u.barkWeight.value=s.origin.route==='sucker'?1:smooth((s.maturity-.135)/.076)
    // A young stem is long before it is thick. Keep the scan pinned to the
    // same points, but temper its slopes while the circumference is small.
    substrate.w=grainStrength(s.phase)
    pieces[0].material.normalScale.setScalar(surface.strength*substrate.w)
    display?.update(s,reproductive,time,wind,order)
    organ.update(s,reproductive,time,wind,order,leaves,renewal,detail)
    // Changing crop loads can replace the centerlines without advancing age.
    if(previous?.centers!==s.centers||previous.phase!==s.phase||previous.origin!==s.origin||u.litter.value!==Number(litter)){
      data.set(s.centers)
      const rings=s.origin.route==='palm'&&s.maturity<.27?m.axes[0].path.length:2
      for(let j=0;j<rings;j++)data[4*j+3]=visibleRadius(s,4*j)
      if(litter)for(const b of s.debris)data.set(b.points,4*m.axes[b.id].offset)
      texture.needsUpdate=true
      previous=s
    }
    pieces[0].visible=s.active>0
    u.phase.value=s.phase
    u.elongation.value=axisExtension(s.phase)
    u.bladeLimit.value=bladeLimit(s)
    u.juvenile.value=juvenileGuard(s.maturity)
    u.season.value=!shedsLeaves(m.species.form)||s.maturity<.152?-1:leafSeason(m.species,s.season)
    u.litter.value=Number(litter)
    u.heightTree.value=Math.max(.01,s.height)
    u.uTime.value=time;u.breeze.value=wind;u.isolate.value=order;u.selected.value=selected
    // The first edge-on petioles cover only a fraction of a pixel. Keep
    // them connected to the stem until the larger leaves have opened.
    const leafCoverage=smooth((s.maturity-.18)/.04)
    for(let j=1;j<pieces.length;j++){
      const piece=pieces[j],g=piece.geometry as T.InstancedBufferGeometry
      piece.material.alphaTest=piece.customDepthMaterial!.alphaTest=mix(.1,leafThreshold(j),leafCoverage)
      piece.visible=leaves&&s.active>0&&(j===1||s.maturity<.93)&&(j!==extra||s.phase<.91)
      // Keep the same attachment locations when reducing geometry. Drop
      // the additional needle ribbons only when subpixel on low-power views.
      if(j===3&&m.species.form==='pine'&&lod<.9&&s.maturity>.45)piece.visible=false
      const site=g.getAttribute('site')
      g.instanceCount=site.count
    }
  }
  function dispose(){
    disposed=true;display?.dispose();organ.dispose();primary.dispose();alternate?.dispose();surface.dispose()
    assets.dispose();texture.dispose()
    for(const map of new Set(pieces.map(m=>m.material.map)))map?.dispose()
    for(const normal of new Set(pieces.slice(1).map(m=>m.material.normalMap)))normal?.dispose()
    for(const mesh of pieces){
      mesh.geometry.dispose();mesh.material.dispose();mesh.customDepthMaterial?.dispose()
    }
  }
  return {group,pieces,motion,sight,update,dispose,display,organ,get sprout(){return sprout},ready:Promise.all([surface.ready,foliageReady]).then(()=>{})}
}
export type Plant=ReturnType<typeof plant>
// Match grow() at the current pose for picking, or at rest for portable exports.
export function bakeWood(g:T.BufferGeometry,s:Specimen,order=-1,time=0,wind=0) {
  const out=new T.BufferGeometry(),info=g.getAttribute('info')
  for(const key of ['position','normal','uv','info'])out.setAttribute(key,g.getAttribute(key).clone())
  const shape=g.getAttribute('barkShape'),tint=g.getAttribute('barkTint')
  const normals=out.getAttribute('normal'),n=new V(),target=new V()
  const [red,green,blue]=twigPigment(s.model.species)
  const color=new T.BufferAttribute(new Uint8Array(info.count*3).fill(255),3,true)
  out.setAttribute('color',color)
  const attr=out.getAttribute('position')
  const c=s.centers,center=new V(),next=new V(),parent=g.getAttribute('parentBark'),fork=g.getAttribute('fork')
  const elongation=axisExtension(s.phase)
  let last=-1,r=0,flare=0
  for(let i=0;i<attr.count;i++){
    const at=info.getX(i),j=Math.floor(at)*4,t=at%1
    if(at!==last){
      center.fromArray(c,j)
      r=visibleRadius(s,j)
      if(t){center.lerp(next.fromArray(c,j+4),t);r=mix(r,visibleRadius(s,j+4),t)}
      flare=0
      if(parent.getZ(i)){
        const root=4*info.getW(i),scale=parent.getZ(i)/elongation
        next.fromArray(c,root)
        const free=smooth((center.distanceTo(next)*scale-2)/1.8)
        center.lerp(next,(1-free)*(1-Math.min(1,c[root+3]*scale)))
        const rim=c[root+3]*fork.getY(i)
        flare=Math.max(0,rim-r)*smooth((r/Math.max(1e-8,rim)-.24)/.38)
      }
      sway(center,s,time,wind)
      last=at
    }
    // Match grow() for ray tests, core/instanced GLB and the Blender studies.
    let radius=r+fork.getX(i)*flare
    const growth=smooth((s.phase-tint.getW(i))/.38)*smooth(radius/.045)
    if(growth>0){
      radius*=1+.125*shape.getW(i)*growth
      n.fromBufferAttribute(normals,i).lerp(target.fromBufferAttribute(shape,i),growth).normalize()
      normals.setXYZ(i,n.x,n.y,n.z)
    }
    if(growth>0||red!==1||green!==1||blue!==1)color.setXYZ(i,mix(red,tint.getX(i),growth),mix(green,tint.getY(i),growth),mix(blue,tint.getZ(i),growth))
    attr.setXYZ(i,center.x+attr.getX(i)*radius,center.y+attr.getY(i)*radius,center.z+attr.getZ(i)*radius)
  }
  const old=g.getIndex()!,idx:number[]=[]
  for(let i=0;i<old.count;i+=3){
    const a=old.getX(i),b=old.getX(i+1),z=old.getX(i+2)
    if(order!==-1 && info.getZ(a)!==order)continue
    if(visibleRadius(s,Math.floor(info.getX(a))*4)>0||visibleRadius(s,Math.floor(info.getX(z))*4)>0)idx.push(a,b,z)
  }
  out.setIndex(idx);out.computeBoundingSphere()
  return out
}
export function bladeAt(g:T.BufferGeometry,s:Specimen,i:number,matrix:T.Matrix4) {
  const site=g.getAttribute('site'),k=site.getX(i)*4,t=site.getY(i),phase=s.phase,c=s.centers
  const info=g.getAttribute('instanceInfo'),seed=info.getW(i)/(2*PI),shift=(seed*13.372)%1
  const cycle=shedsLeaves(s.model.species.form)&&s.maturity>=.152&&
    (s.model.species.form!=='brazil'||(seed*317.65)%1>=.43)
  if(phase>=site.getW(i)||cycle&&s.season>=.659+.183*seed)return false
  const leafOut=cycle?smooth((leafSeason(s.model.species,s.season)-.022-.087*shift)/(.125-.012*shift)):1
  const scale=firstFlush(phase,seed,site.getW(i))*smooth((phase-site.getZ(i))/mix(.014,.033,smooth((site.getZ(i)-.02)/.21)))*(.29+.71*Math.sqrt(phase))*leafOut
  if(!scale||!c[k+3])return false
  const x=new V().fromBufferAttribute(g.getAttribute('bladeX'),i)
  const y=new V().fromBufferAttribute(g.getAttribute('bladeY'),i)
  let size=scale*juvenileScale(bladeLimit(s),y.length()*scale)
  if(g.userData.pinnate)size*=leafletOpening(s,k,size*y.length())
  if(!size)return false
  x.multiplyScalar(size*(.18+.82*scale));y.multiplyScalar(size)
  const height=mix(c[k-3],c[k+1],t),guard=juvenileGuard(s.maturity)
  if(guard&&height<=0)return false
  const bend=fitBlade(x,y,height,g.userData.curve,guard)
  matrix.makeBasis(x,y,new V().crossVectors(x,y).normalize().multiplyScalar(y.length()*bend))
  matrix.setPosition(mix(c[k-4],c[k],t),mix(c[k-3],c[k+1],t),mix(c[k-2],c[k+2],t))
  return true
}
export function pigmentAt(g:T.BufferGeometry,s:Specimen,i:number,color:T.Color,colors:T.Color[]){
  color.fromBufferAttribute(g.getAttribute('tint'),i)
  const seed=g.getAttribute('instanceInfo').getW(i)/(2*PI),shift=(seed*13.372)%1
  if(shedsLeaves(s.model.species.form)&&s.maturity>=.152&&(s.model.species.form!=='brazil'||(seed*317.65)%1>=.43)){
    const red=smooth((s.season-(.659+.183*seed)+.212)/.15)
    const k=clamp((color.r*.35+color.g+.21*color.b)*2.07+.28,.33,1)
    color.lerp(springTint(s.model.species).multiplyScalar(.49+.47*seed),1-smooth((leafSeason(s.model.species,s.season)-.085)/.205))
    color.lerp(colors[0].clone().lerp(colors[1],shift).multiplyScalar(k),red)
  }
  if(!shedsLeaves(s.model.species.form))color.lerp(new T.Color(.33,.177,.038),smooth((s.phase-g.getAttribute('site').getW(i)+.037)/.037))
  return color
}
