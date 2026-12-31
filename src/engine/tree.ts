import {openCrown} from './openCrown.js'
import {growthForm} from './expansion/forms.js'
import {selectCultivar} from './cultivars.js'
import {axisExtension,development,fall,type Debris,type Lifecycle} from './development.js'
import { getSpecies, modelVersion, type Species } from './catalog.js'

export type Point = [number,number,number]
export interface Branch {
  id:number
  parent:number
  /** Point on the parent axis, zero-based. */
  site:number
  order:number
  kind:'stem'|'branch'|'frond'|'root'
  offset:number
  path:Point[]
  radius:number[]
  /** Time at which each internode starts to extend. */
  buds:number[]
  duration:number
  shed:number
  light:number
}
export interface Model {
  version:string
  species:Species
  treeVariety?:string
  seed:number
  /** Original fruit-bearing branch and replay slot, before reshaping. */
  harvest?:{front:number,focus:number}
  axes:Branch[]
  points:number
  sample:(settings:{maturity:number,season?:number,lifecycle?:Lifecycle})=>Specimen
}
export interface Specimen extends ReturnType<typeof development> {
  debris:Debris[]
  model:Model
  maturity:number
  /** XYZ and radius in meters, indexed by axis.offset + local point. */
  centers:Float32Array
  height:number
  spread:number
  dbh:number|null
  bounds:[Point,Point]
  active:number
}
export const clamp=(x:number,min=0,max=1)=>Math.min(max,Math.max(min,x))
export const smooth=(t:number)=>{const k=clamp(t);return k*k*(3-2*k)}
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t
export function randomSource(seed:number) {
  let s=seed>>>0
  return ()=>{
    s=(s+0x6D2B79F5)|0
    let z=Math.imul(s^(s>>>15),1|s)
    z=(z+Math.imul(z^(z>>>7),61|z))^z
    return ((z^(z>>>14))>>>0)/4294967296
  }
}
const {PI,sin,cos,hypot,max,min,abs,pow}=Math
const turn=PI*(3-Math.sqrt(5))
const plus=(p:Point,d:number,a:number,y:number):Point=>[p[0]+d*cos(a),p[1]+y,p[2]+d*sin(a)]
const delta=(p:Point,q:Point):Point=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
const absLength=(a:Point,b:Point)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
function sample(model:Model,maturity:number,season?:number,lifecycle?:Lifecycle):Specimen {
  if(!Number.isFinite(maturity)||maturity<0||maturity>1) throw RangeError('Maturity must be between 0 and 1')
  const centers=new Float32Array(model.points*4)
  let left=0,right=0,back=0,front=0,height=0,active=0,dbh:number|null=null
  const state=development(model.species,maturity,season,lifecycle)
  const t=state.phase,debris:Debris[]=[]
  height=state.seedling.extension
  const stout=t*(.13+.87*smooth(t*1.72)), elongate=axisExtension(t)
  // Primary growth gives the new leader a green stem before secondary
  // thickening takes over. A palm first establishes a wide basal axis.
  // The woody leader belongs to the same specimen on either route.
  // Bud depth only scales the young shoot, never the mature stem.
  const {origin}=model.species
  const firstRadius=origin.route==='palm'?.017:origin.route==='propagule'?.005:
    clamp(origin.mm*.00009,.00048,.0014)
  const leader=(firstRadius+Math.min(.15,t)*(origin.route==='palm'?.21:.021))
  const swell=model.species.form==='bottle'?.26+.74*smooth((t-.17)/.73):1
  // Before the first bud opens the seedling is the entire specimen.
  if(t>0)for(const axis of model.axes){
    const {buds,path,duration,radius,shed,offset,parent,kind}=axis
    if(t<=buds[0])continue
    if(t>=shed){
      if(t-shed<.165)debris.push(fall(model,axis,t))
      continue
    }
    const root=kind==='root', stem=parent===-1
    const idx=stem?0:4*(model.axes[parent].offset+axis.site)
    let x=centers[idx],y=centers[idx+1],z=centers[idx+2]
    const thickness=stem||t===1?stout:stout*pow(clamp((t-buds[0])/(1-buds[0])),.43)
    const lengthScale=elongate*(kind==='frond'?pow(t,.41):root&&axis.site===1?stout:1)
    active++
    for(let j=0;j<path.length;j++){
      const k=(offset+j)*4, p=path[j]
      let g=1
      if(j){
        const prev=path[j-1]
        g=smooth((t-buds[j])/duration)
        const f=g*lengthScale
        x+=(p[0]-prev[0])*f
        y+=(p[1]-prev[1])*f
        if(stem&&j===1)y+=state.seedling.extension
        z+=(p[2]-prev[2])*f
        if(root) {
          if(model.species.form==='mangrove'){
            const progress=smooth((t-buds[path.length-1])/duration)
            y=mix(y,path[j][1]*elongate,progress*j/(path.length-1))
          }
          y=max(-.03,y)
        }
        if(kind==='frond')y=max(.018,y)

      }
      centers[k]=x; centers[k+1]=y;centers[k+2]=z
      const girth=radius[j]*thickness*g
      if(stem){
        const immature=leader*smooth((t-buds[j])/.021)*(.61+.39*g)
        centers[k+3]=max(immature,girth*swell*(.13+.87*smooth((t-buds[j])/.39)))
        if(j>0&&centers[k-3]<=1.3&&y>1.3){
          dbh=2*mix(centers[k-1],centers[k+3],(1.3-centers[k-3])/(y-centers[k-3]))
        }
      }else centers[k+3]=girth
      if(!root && g>0) {
        left=min(x,left);right=max(x,right);front=max(z,front);back=min(z,back);height=max(y,height)
      }
    }
  }
  return {model,maturity,...state,debris,centers,height,spread:((right-left)+(front-back))*.5,dbh,bounds:[[left,0,back],[right,height,front]],active}
}

export function generateTree({species,seed=42,treeVariety}:{species:string,seed?:number,treeVariety?:string}):Model {
  if(!Number.isInteger(seed)||seed<0||seed>4294967295)throw RangeError('Expected an unsigned 32-bit seed')
  const p=selectCultivar(getSpecies(species),treeVariety), f=growthForm(p.form)
  const rng=randomSource(seed), rand=(a:number,b:number)=>mix(a,b,rng())
  const axes:Branch[]=[]
  const H=p.height*rand(.93,1.065), R=p.width*.5*rand(.91,1.085), D=p.diameter*rand(.94,1.065)
  const palm=['palm','kentia','chonta','coco','traveler'].includes(f), pine=f==='pine', flat=pine||['ironwood','khejri','paloVerde'].includes(f)||f==='guanacaste'||['winterThorn','nere','grandidier','fever'].includes(f)||f==='silk'||f==='liveOak'||f==='lebanon'||f==='azores'||f==='commonFig'||f==='thorn'||f==='flamboyant', tier=['canaryPine','parana','dawn','douglas','redcedar','wollemi','alerce','blackSpruce','norfolk','yakushima','spruce','larch','araucaria','sequoia','redwood','cypress'].includes(f)
  const upright=tier||f==='clove'||f==='mountainAsh'||['sweetgum','paperBirch','hornbeam'].includes(f)||f==='apitong'||f==='aspen'||['bermuda','nutmeg','jabuticaba','rainbow','horoeka','daisy','tulip','pear','cherry','coffee','magnolia'].includes(f)||f==='ginkgo'||f==='birch'||f==='gum'
  const opposed=['clove','cinnamon','pohutukawa','queens','dawn','blackMangrove','bigleaf','maple','jellyfish','jabuticaba','japanese','ipe','ohia','sausage','mangrove','olive','dogwood','pomegranate','coffee','horse','spathodea'].includes(f)
  const forked=['dragon','marginata','corn','ponytail','plumeria','joshua','cabbage'].includes(f), pendant=['pepper','sheoak','rimu','willow','birch','weeping','bottlebrush'].includes(f)
  const bend=rand(0,PI*2), twist=rand(0,PI*2)
  let points=0

  // A sparse space occupancy field. Each bud competes with shoots in its cell and above.
  const occupied=new Map<number,number>(), cell=R*.111
  const key=(v:Point)=>Math.floor(v[0]/cell)+128*Math.floor(v[2]/cell)+16384*Math.floor(v[1]/cell)
  const exposure=(v:Point)=>{
    const k=key(v)
    return 1/(1+.32*(occupied.get(k)||0)+.18*(occupied.get(k+16384)||0)+.07*(occupied.get(k+32768)||0))
  }
  const reserve=(v:Point)=>{
    const k=key(v)
    occupied.set(k,(occupied.get(k)||0)+1)
  }

  function axis(parent:Branch|null,site:number,kind:Branch['kind'],path:Point[],r:number,born:number,span:number,
    light=1,shed=2,tip=.14) {
    const count=path.length-1, duration=min(.098,max(.021,span*.46))
    const buds=new Array<number>(path.length),radius=new Array<number>(path.length)
    const intervals=max(1,count-1),extension=max(0,span-duration)
    for(let i=0;i<=count;i++){
      buds[i]=born+max(0,i-1)/intervals*extension
      radius[i]=r*pow(1-(1-tip)*i/count,.84)
    }
    const b:Branch={id:axes.length,parent:parent?.id??-1,site,kind,order:parent?parent.order+1:0,path,radius,buds,offset:points,duration,shed,light}
    points+=path.length;axes.push(b)
    return b
  }
  const cane=['marginata','corn','ponytail','joshua','horoeka','fiddle','rubber','umbrella','plumeria'].includes(f)
  const stemH=H*(palm?(['coco','traveler'].includes(f)?.67:.774):upright?.99:forked?.54:f==='baobab'||f==='cucumber'?.62:flat?.796:.82)
  const N=palm?84:42
  const trunk:Point[]=[]
  for(let i=0;i<=N;i++) {
    const u=i/N
    const wobble=f==='bristle'?.09*sin(u*7)+.16*u:palm?(f==='palm'?.126:.016)*sin(u*2.22):(.013+.035*(1-p.dominance))*u+(pine?.052*sin(u*6.7)*u:0)
    const dist=H*(f==='azores'?wobble+.114*sin(6.3*u)*u:wobble)
    trunk.push([dist*cos(bend)+H*(pine?.021:.007)*sin(u*10)*u,stemH*(palm?1-pow(1-u,3.4):u),dist*sin(bend)+H*.008*sin(u*14)*u])
  }
  const stem=axis(null,0,'stem',trunk,D/2,0,palm?.93:.757,1,2,.025)
  for(let i=0;i<=N;i++){
    const u=i/N
    stem.buds[i]=max(0,(i-1)/(N-1)*(palm?.84:f==='grandidier'?.495:.672))
    stem.radius[i]=D*.5*(palm?(.98-.16*u+ .2*Math.exp(-u*26)):pow(1-.986*u,f==='baobab'?.4:pine?.63:.74)*(1+.72*Math.exp(-u*46)))
  }
  if(f==='phantom')stem.radius=stem.radius.map((_,i)=>D*.5*(1.06-.85*smooth((i/N-.14)/.62)))
  if(f==='bottle')stem.radius=stem.radius.map((_,i)=>D*.5*(.15+.96/(1+Math.exp(20*(i/N-.37)))+.09*Math.exp(-50*i/N)))
  if(f==='silkFloss')stem.radius=stem.radius.map((r,i)=>r*(1+.48*Math.exp(-36*(i/N-.19)**2)))
  if(f==='grandidier'){
    stem.radius=stem.radius.map((_,i)=>D*.5*(1.03-.17*i/N-.69*smooth((i/N-.79)/.21)))
  }
  if(f==='cucumber'){
    stem.radius=stem.radius.map((_,i)=>D*.5*(.17+1.02/(1+Math.exp(13*(i/N-.64)))))
  }
  if(f==='ponytail'||f==='money'){
    for(let j=0;j<stem.radius.length;j++){
      const u=j/N
      stem.radius[j]*=f==='ponytail'?1+2.7*Math.exp(-54*u*u):1+.59*Math.exp(-27*u)
    }
  }
  // Normalize the fluted stem profile at the measurement plane (1.30 m).
  const lo=trunk.findIndex(v=>v[1]>1.3)-1
  const fraction=(1.3-trunk[lo][1])/(trunk[lo+1][1]-trunk[lo][1])
  const factor=D*.5/mix(stem.radius[lo],stem.radius[lo+1],fraction)
  stem.radius=stem.radius.map(r=>r*factor)
  // Give the first leader a head start, so the first frame already has live shoots.
  stem.duration=.067
  const nodeTime=(b:Branch,i:number)=>b.buds[i]+b.duration*.68
  function pathBetween(a:Point,b:Point,n:number,arc:number,noise:number):Point[] {
    const az=rand(0,PI*2), phase=rand(-PI,PI), len=absLength(a,b), amp=noise*len
    const path=new Array<Point>(n+1),dx=cos(az),dz=sin(az)
    path[0]=a
    for(let i=1;i<n;i++){
      const t=i/n, ripple=sin(PI*t)
      const off=ripple*amp*(sin(phase+t*5)+rand(-.45,.45))
      path[i]=[mix(a[0],b[0],t)+dx*off,mix(a[1],b[1],t)+ripple*(arc+amp*rand(-.5,.5)),mix(a[2],b[2],t)+dz*off]
    }
    path[n]=b
    return path
  }
  // Roots are their own axes. Prop roots can descend from the crown.
  function support(parent:Branch,site:number,a:number,reach:number,size:number,arch:number,birth:number) {
    const origin=parent.path[site], end=plus(origin,reach,a,-origin[1]-.015*H)
    axis(parent,site,'root',pathBetween(origin,end,8,arch,.058),size,birth,min(.3,.98-birth),1,2,f==='banyan'||f==='strangler'?.85:.09)
  }
  const knees=p.form==='bruguieraGymnorhiza',stilt=f==='mangrove'&&!knees
  const buttress=knees||f==='dawn'||f==='redcedar'||f==='kapok'||f==='cypress'
  const rootCount=palm?0:stilt?20:10
  for(let i=0;i<rootCount;i++){
    const site=stilt?3+i%10:knees?1+i%3:buttress?3+i%5:1
    support(stem,site,i*turn+rand(-.2,.2),stilt?rand(.23,.55)*R:D*rand(.77,f==='baobab'||f==='cucumber'?1.18:1.9),
      D*(stilt?.15:buttress?.35:f==='baobab'||f==='cucumber'?.136:.239),stilt?H*.064:-D*.06,nodeTime(stem,site)+rng()*.19)
  }

  if(f==='blackMangrove'){
    // Horizontal cable roots and upright breathing roots, distinct from stilts.
    for(let i=0;i<12;i++){
      const a=i*turn
      const path=Array.from({length:11},(_,j):Point=>j?plus(trunk[0],R*.091*j,a+.056*sin(j),-.02):trunk[0])
      const cable=axis(stem,0,'root',path,D*.07,.15,.35)
      for(let j=3;j<=10;j++){
        const h=rand(.17,.4)
        axis(cable,j,'root',[path[j],plus(path[j],.012,a,h*.6),plus(path[j],.02,a,h)],.012,nodeTime(cable,j)+.08,.23)
      }
    }
  }
  if(knees){
    // The cable stays below the sediment between asymmetric knees. The
    // independent stream adds surface detail without changing bud identity.
    const detail=randomSource(seed+0x1e45)
    for(let i=0;i<10;i++){
      const a=i*turn+rand(-.14,.14), path=[trunk[0]],girth=[1]
      let reach=D*rand(1.2,1.9)
      path.push(plus(trunk[0],reach,a,-.02));girth.push(1)
      function knee(start:Point,width:number,height:number,size:number){
        const skew=detail()-.5,turning=detail()-.5,angle=a+turning*1.35
        const taper=size*(.76+.55*detail()),phase=detail()*PI*2,shape=.85+1.25*detail()
        for(let k=0;k<=20;k++){
          const t=k/20,arch=sin(PI*t),knuckle=sin(phase+11*t)
          const along=width*(.5-.5*cos(PI*t)+arch*(.98*skew+.067*knuckle))
          const side=arch*(.24*turning+.028*sin(phase+8*t))*size
          const y=height*arch**shape*(1+.072*knuckle+.48*skew*(2*t-1))
          path.push(plus(plus(start,along,angle,k===0||k===20?0:Math.max(.033,y)),side,angle+PI/2,0))
          girth.push(taper*(1.28-.32*arch+.13*knuckle+.14*sin(phase+19*t)))
        }
      }
      for(let j=0;j<2+i%3;j++){
        const width=rand(.25,.67),height=rand(.268,.62),gap=rand(.29,.91)
        if(gap>.55&&detail()<.54){
          knee(plus(trunk[0],reach+.12,a-.081,-.014),gap*.53,.094+.116*detail(),.72)
        }
        reach+=gap
        knee(plus(trunk[0],reach,a+rand(-.088,.088),-.014),width,height,1)
        reach+=width
      }
      const cable=axis(stem,0,'root',path,D*rand(.077,.109),rand(.13,.24),.52,1,2,.74)
      cable.radius=cable.radius.map((r,j)=>r*girth[j])
    }
  }
  if(stilt){
    // New descending axes fork from elevated prop roots. The distal tips
    // enter the mud, while their arches remain clear of the waterline.
    const primary=axes.filter(b=>b.kind==='root')
    for(const leg of primary){
      leg.radius=leg.radius.map((r,j)=>r*(1.34+.76*j/8))
      const bearing=Math.atan2(leg.path[8][2],leg.path[8][0])
      for(const side of [-1,1]){
        const k=side===1?4:6
        const birth=nodeTime(leg,k)+rand(.025,.114)
        support(leg,k,bearing+side*rand(.55,1.35),rand(.082,.245)*R,D*rand(.04,.084),H*.018,birth)
      }
    }
  }

  if(palm) {
    for(let i=0;i<N;i++){
      const site=i+1, start=stem.buds[site]+.022
      const az=f==='traveler'?(i%2?PI:0)+.29+.032*sin(twist+3*i):i*turn+twist
      const rank=f!=='palm'&&i<N-p.count?.14+.78*((i*7)%13)/13:clamp((N-1-i)/(p.count-1))
      const origin=trunk[site]
      const path:Point[]=[]
      const angle=f==='traveler'?.055+rank*1.37:(-.11+rank*1.75)*p.angle/81
      const len=R*rand(.96,1.15)*(.82+.18*rank)
      const fan=['coco','traveler'].includes(f)
      for(let j=0;j<=20;j++){
        const v=j/20
        const frond=fan?plus(origin,len*v*sin(angle),az,len*v*cos(angle+.26*v)):
          plus(origin,len*v*sin(angle+.3*v),az+.06*v*v,len*v*cos(angle+v*.82))
        frond[1]=Math.max(.039*H,frond[1])
        if(j===0)frond[1]=origin[1]
        path.push(frond)
      }
      axis(stem,site,'frond',path,.006*H,start,min(fan?.055:.105,.988-start),1,i<N-p.count?start+(f==='palm'?.31:.194):2,.035)
    }
  } else {
    // Transient juvenile layers. These are progressively lost as the crown rises.
    for(let i=1;!cane&&i<=Math.floor(N*p.base*H/stemH);i++){
      const site=i, born=stem.buds[i]+(pine?.036:.012)
      for(let j=0;j<(tier||pine?3:2);j++){
        const az=i*turn+j*PI*.67+twist, distance=R*rand(.095,.24)
        const end=plus(trunk[i],distance,az,distance*rand(.42,1.02))
        const juvenile=axis(stem,i,'branch',pathBetween(trunk[i],end,5,0,.055),D*.047,born,.16,.82,(pine?.38:.31)+.47*i/(N*p.base*H/stemH),.05)
        for(let l=0;l<3;l++) {
          const k=l+3, tip=plus(juvenile.path[k],distance*.41,az+(l%2?1:-1),distance*.39)
          axis(juvenile,k,'branch',pathBetween(juvenile.path[k],tip,3,0,.04),D*.019,nodeTime(juvenile,k),.077,.85,juvenile.shed)
        }
      }
    }
    const primaries:Branch[]=[], ceiling:number[]=[]
    const first=Math.ceil(N*p.base*H/stemH)
    for(let i=0;i<p.count;i++){
      const group=opposed?2:tier?(f==='araucaria'?6:5):1
      const level=Math.floor(i/group)/Math.ceil(p.count/group)
      const site=clamp(first+Math.round(level*(N-first))+(tier&&f!=='dawn'&&f!=='araucaria'&&f!=='norfolk'?Math.round(rand(-2,2)):0),first,N)
      const a=twist+Math.floor(i/group)*turn+(i%group)*PI*2/group+rand(-.15,.15)
      const v=trunk[site], shape=tier?(f==='parana'?.97-.15*level:f==='araucaria'?1-.5*level:pow(1-level,.76)):upright?pow(1-level,.46):1-.64*pow(level,1.7)
      const d=R*shape*rand(.55,pine?.95:.81)*(tier?1.12:1)
      const incline=(90-p.angle)*PI/180
      let rise=tier?d*(Math.tan(incline)-.22+.40*level):
        (H-v[1])*(upright?.63:flat?.53:.56)*rand(.68,1.11)*(.72+.45*sin(incline))
      if(forked)rise=(.105+.037*level)*H
      if(cane&&forked)rise=H*rand(.18,.31)
      if(f==='elm')rise*=1.28-.52*level
      if(f==='liveOak')rise*=.23+.71*level
      if(f==='sakura'||f==='judas')rise*=.58+.43*level
      if(f==='parana')rise=(H-v[1])*.77
      if(f==='grandidier')rise*=.67
      if(f==='lebanon')rise=d*(.056+.26*level)
      if(f==='kauri')rise*=.72
      if(f==='japanese')rise*=.33+.56*level
      if(f==='joshua')rise+=H*rand(-.093,.06)
      if(f==='azores')rise*=.5+.37*level
      if(f==='bermuda')rise*=.63+.42*level
      if(f==='nutmeg')rise*=.58+.37*level
      if(f==='cashew'||f==='sausage')rise*=.61+.33*level
      if(f==='ohia')rise*=.58+.61*level
      if(f==='commonFig')rise*=.57+.54*level
      if(f==='cork')rise*=.39+.73*level
      if(f==='baobab')rise*=.81+.33*level
      if(f==='oak')rise*=.39+.74*level
      if(f==='banyan'||f==='strangler')rise*=.65
      if(f==='flamboyant')rise*=.83+.12*level
      if(f==='coffee'||f==='dogwood')rise*=.22+.3*level
      if(f==='peach'||f==='olive')rise*=.57+.46*level
      if(f==='cassia')rise*=.78
      if(f==='cherry')rise*=.56+.53*level
      if(f==='pear')rise*=.71+.38*level
      if(f==='tulip'||f==='magnolia')rise*=.48+.61*level
      if(f==='horse'||f==='avocado'||f==='mango')rise*=.61+.39*level
      if(f==='cacao')rise*=.61+.29*level
      if(pine){
        // Primary leaders rise obliquely. Each sector carries its own smaller domes.
        const incline=clamp(PI*(.185+.104*level+.053*sin(3*a+twist)),PI/6,PI/3)
        rise=Math.min(H*(.9-.186*(d/R)**2)-v[1],d*Math.tan(incline))
      }
      if(f==='ginkgo'||f==='maple')rise*=.54+.43*level
      if(f==='maple')rise*=.97+.3*sin(PI*level)
      const end=plus(v,forked?d*(cane?.81:.55):d,a,rise)
      const radius=min(stem.radius[site]*.84,D*(tier?.073:f==='baobab'?.102:forked?.218:pine?.299:f==='oak'?.225:.166)*rand(.7,1.25)*(1-.56*level))
      const born=nodeTime(stem,site)-.025
      const limb=axis(stem,site,'branch',pathBetween(v,end,9,
        cane&&forked?-.14*d:f==='norfolk'?d*.018:tier?-d*.11:f==='willow'?d*.12:pine?d*.026*sin(a*7):rand(-.08,.1)*d,tier?.037:pine?.068:f==='oak'?.139:f==='baobab'?.109:.087),radius,born,min(.274,.82-born),1,2,tier?.068:pine?.245:forked?.76:f==='baobab'?.34:.22)
      primaries.push(limb)
      ceiling[limb.id]=H*(pine?rand(.942,1.033):!tier&&!flat&&!forked?
        ((f==='maple'||f==='ginkgo'?.56+.494*level:f==='oak'?.47+.59*level:f==='baobab'?.84+.22*level:.726+.32*level)+rand(-.085,.087)):1)
      if(stilt&&i<5){
        const k=3+i%3
        support(limb,k,a+.33,R*rand(.28,.52),D*rand(.07,.145),H*.026,nodeTime(limb,k)+.071)
      }
      if(f==='rubber'&&i<4)support(limb,6+i%3,a,R*.018,D*.035,0,nodeTime(limb,7)+.06)
      if((f==='banyan'||f==='strangler')&&i<12) support(limb,5+i%4,a,R*.033,D*rand(.06,.14),0,nodeTime(limb,8)+.03)
    }
    let generation=primaries
    for(let order=2;order<=p.orders;order++){
      const next:Branch[]=[]
      for(const parent of generation) {
        const n=parent.path.length-1
        const prev=parent.path[0], last=parent.path[n]
        const theta=Math.atan2(last[2]-prev[2],last[0]-prev[0])
        const length=absLength(last,prev)
        const terminal=order===p.orders
        const buds=forked?2:opposed?(order===2?6:4):tier?(order===2?8:order===3?5:3):
          order===2?7:order===3?5:p.orders===4?5:order===4?4:3
        const sign=rng()>.5?1:-1
        for(let j=0;j<buds;j++) {
          // A forked walnut keeps ordinary lateral shoots. The distal two
          // successors share the terminal node and diverge to either side.
          const twin=p.habit?.forks&&j>=buds-2
          const fraction=forked||twin?1:(opposed?(Math.floor(j/2)+1)/(buds/2):(j+1)/buds)
          const site=clamp(Math.round(n*mix(tier?.06:flat?.3:.19,1,fraction)),1,n)
          const start=parent.path[site], radial=hypot(start[0],start[2])/R
          let a=theta+sign*(j%2?1:-1)*(forked?.88:rand(.42,1.46))
          if(twin)a=theta+(j===buds-1?1:-1)*rand(.37,.67)
          else if(j===buds-1&&!forked&&!opposed)a=theta+rand(-.43,.43)
          if(order>2&&!twin)a+=rand(-.5,.5)
          let d=length*(tier?(order===2?.35:.52):forked?.74:.54)*rand(.55,1.07)
          if(!tier)d=min(d,R*(order===2?.33:order===3?.215:.138))
          if(forked)d=R*.295*pow(.73,order-2)
          if(tier && order===2)d*=1.12-.57*fraction
          const tilt=pine?.079*(start[0]*cos(twist)+start[2]*sin(twist))/R:0
          const distal=pine?hypot(start[0]+cos(a)*d,start[2]+sin(a)*d)/R:radial
          const targetH=ceiling[parent.id]-H*((pine?.212:flat?.19:f==='maple'?.151:f==='baobab'?.147:f==='oak'?.129:.235)*distal*distal+tilt)
          let dy=(targetH-start[1])*(forked?.34:flat?.53:.44)*rand(.53,1.21)
          if(pine){
            // Turn the terminal shoots up, maintaining green tufts above older wood.
            if(order>=3)d*=order===3?.88:.76
            dy=order===2?dy:order===3?max(d*.09,dy*.77):max(.18*d,min(.79*d,dy))
            if(order===4)d*=.87
          }
          if(f==='elm')dy=order===2?d*.47:order===3?d*.22:-d*.58
          if(f==='liveOak')dy*=order===2?.37:.56
          if(f==='lebanon')dy=d*(.14+.25*sin(a*3+order))
          if(!flat&&!forked)dy=min(dy,d*rand(.61,1.69))
          if(f==='maple'||f==='ginkgo'){
            if(order>=3)dy+=d*(.21+.62*sin(a*3+theta+j*turn))
            if(f==='maple'&&order===2)dy+=d*.41*sin(a*7.3+theta*2.1)
          }
          if(f==='dogwood'||f==='coffee')dy*=.62
          // Strong leaders and upturned fruiting laterals. The outer crown
          // envelope should not turn a long branch into a pendulous shoot.
          if(p.display&&!tier&&p.orders===5&&f!=='flamboyant'){
            dy=max(-.34*d,dy)+d*(.11+.31*sin(j*turn+a*2))
            if(f==='pear'||f==='tulip')dy+=.18*d
            if(f==='magnolia')dy+=.14*d*cos(theta*2+turn*j)
          }
          if(f==='flamboyant'&&order>=3)d*=.86
          if(f==='japanese')dy*=.51
          if(f==='joshua')dy+=.061*H
          if(f==='orchid'&&order>2)dy-=.32*d
          if(f==='ipe'&&terminal)dy+=.38*d
          if(f==='cassia'&&order===p.orders)dy-=.54*d
          if(f==='norfolk')dy=.15*d*sin(a*4+order)
          else if(tier)dy=d*rand(-.46,.4)+(f==='araucaria'?d*.77:0)
          if(f==='dawn'||f==='redwood'||f==='cypress'){
            const tuft=f==='redwood'?.043:.03
            dy+=H*tuft*(.23+.77*sin(theta*5+j*turn+order))*pow(.68,order-2)
          }
          if(f==='sequoia')dy+=rand(-.009,.048)*H*(1-.35*radial)
          if(f==='douglas'||f==='redcedar'||f==='spruce'||f==='blackSpruce'||f==='larch') {
            if(order>=3)dy-=d*.6
            if(order===2)dy+=H*.023*sin(j*3.1+theta)
            if(order===3)dy-=H*(.011+.02*(.5+.5*sin(j*8)))*(.36+radial)
          }
          if(f==='baobab'&&order>=3)dy+=d*(.13+.68*sin(a*2+theta+j))
          if((f==='oak'||f==='azores')&&order>=2)dy+=d*(.17+.63*sin(a+theta+turn*j))
          if(forked)dy=Math.max(H*.014,dy*.86+H*(.014-.035*radial))
          if(pendant&&order>=(f==='birch'||f==='weeping'?4:3)) {
            d*=f==='willow'?.35:.57
            dy=f==='bottlebrush'?-H*rand(.038,.136):f==='weeping'?-H*rand(.023,.083):-H*rand(.08,f==='willow'?.33:.147)
          }
          const rise=max(-start[1]+H*.025,dy)
          let end=plus(start,d,a,rise), light=exposure(end)
          if(!twin&&light<.7){
            const alt=plus(start,d,a+sign*.72,rise),other=exposure(alt)
            if(other>light){end=alt;light=other}
          }
          if(!opposed && !forked && !twin && light<.6 && rng()>light+.15)continue
          if(light<.54 && !tier && !pendant)end[1]+=d*.136
          reserve(end)
          const startTime=parent.buds[site]+parent.duration*.48
          const born=min(.973,startTime+rand(.002,.023))
          const span=min(1-born, max(.047,.202*pow(.74,order-2)))
          const radius=forked?parent.radius[0]*rand(.59,.68):min(parent.radius[site]*.86,parent.radius[0]*rand(.36,.56))*(terminal?.76:1)
          const curve=pendant&&order>=3?abs(dy)*.086:rand(-.097,.07)*d
          const child=axis(parent,site,'branch',pathBetween(start,end,terminal?3:5,curve,pendant&&terminal?.025:.091),radius,born,span,light,2,forked?.81:.12)
          ceiling[child.id]=ceiling[parent.id]+rand(-.047,.043)*H
          next.push(child)
        }
      }
      generation=next
    }
  }
  // Temporary lateral fans bridge juvenile and adult pine growth. They have
  // their own attachment sites and are lost gradually as the outer shoots fill.
  if(pine){
    for(const limb of axes.filter(b=>b.shed===2&&b.kind==='branch'&&b.order<=2)){
      const primary=limb.order===1
      const n=limb.path.length-1
      for(let j=0;j<(primary?15:5);j++){
        const site=1+Math.floor(j*n/(primary?15:5))
        const t=site/n,birth=nodeTime(limb,site)-.009
        if(birth>.802)continue
        const life=clamp(birth+.252+.056*t+rand(-.045,.07),.58,.962)
        const origin=limb.path[site],a=turn*j+twist+limb.id
        const reach=R*rand(.063,.152)*(primary?1:.62)
        const tip=plus(origin,reach,a,reach*rand(.56,1.41))
        axis(limb,site,'branch',pathBetween(origin,tip,4,-.12*reach,.039),
          min(limb.radius[site]*.42,D*.019),birth,.072,.87,life,.1)
      }
    }
  }
  // Keep the sampled hornbeam scaffold (including the 47° input for
  // total rise) and its bud addresses. Turkish hazel reaches out from
  // the trunk first, then curves up towards the original leader tips.
  if(p.form==='corylusColurna')for(const b of axes){
    if(b.kind!=='branch'||b.shed<=1)continue
    const start=b.path[0],end=b.path[b.path.length-1]
    if(b.order===1){
      for(let i=1;i<b.path.length-1;i++){
        const t=i/(b.path.length-1),reach=t+.85*t*(1-t)
        b.path[i]=b.path[i].map((v,j)=>{
          const drift=v-mix(start[j],end[j],t)
          return mix(start[j],end[j],j===1?t*t:reach)+drift*(.12+.32*t)
        }) as Point
      }
    }else{
      // Taper the displacement through the remaining orders. Keep every
      // fruiting tip (and thus the ranking of saved sites) in place.
      const fork=axes[b.parent].path[b.site],shift=delta(fork,start)
      const remaining=p.orders+1-b.order
      b.path=b.path.map((pt,i)=>{
        const weight=1-i/((b.path.length-1)*remaining)
        return [pt[0]+shift[0]*weight,pt[1]+shift[1]*weight,pt[2]+shift[2]*weight]
      })
    }
  }
  // Estimate conducting area at each fork from the surviving distal shoots.
  // Blend the pipe rule with the species taper and retain the measured DBH plane.
  if(!palm&&!forked){
    // Offsets still address the original nodes, so one buffer covers every fork.
    const loads=new Float64Array(points)
    for(let k=axes.length-1;k>0;k--){
      const b=axes[k]
      if(b.kind==='root'||b.shed<=1)continue
      const tip=b.radius.length-1
      let area=b.radius[tip]**2
      for(let j=tip;j>=0;j--){
        area+=loads[b.offset+j]
        const ratio=Math.sqrt(area)
        b.radius[j]=Math.min(b.radius[j]*1.46,Math.max(.85*b.radius[j],.48*b.radius[j]+.52*ratio))
        area=Math.max(area,b.radius[j]**2)
      }
      loads[axes[b.parent].offset+b.site]+=b.radius[0]**2
    }
  }
  // Interpolate large scaffolds through the original attachment nodes. Keep the
  // same branching graph and retain the original onset times at those nodes.
  const divisions=axes.map(b=>b.kind==='branch'&&b.shed>1?(b.order===1?3:b.order===2?2:1):1)
  for(const b of axes) {
    const factor=divisions[b.id]
    if(b.parent>=0)b.site*=divisions[b.parent]
    if(factor===1)continue
    const path:Point[]=[],radii:number[]=[],buds:number[]=[]
    const last=b.path.length-1
    for(let j=0;j<last;j++){
      const a=b.path[max(j-1,0)],x=b.path[j],y=b.path[j+1],z=b.path[min(j+2,last)]
      for(let k=0;k<factor;k++){
        const t=k/factor
        path.push(x.map((v,i)=>v+.5*t*((y[i]-a[i])+t*((2*a[i]-5*v+4*y[i]-z[i])+t*(3*(v-y[i])+z[i]-a[i])))) as Point)
        radii.push(mix(b.radius[j],b.radius[j+1],t))
        buds.push(mix(b.buds[j],b.buds[j+1],t))
      }
    }
    b.path=[...path,b.path[last]];b.radius=[...radii,b.radius[last]];b.buds=[...buds,b.buds[last]]
  }
  points=0
  for(const b of axes){b.offset=points;points+=b.path.length}

  // Buds on high orders must open after the attachment node. Preserve the
  // overlapping growth windows, then normalize the longest path to maturity.
  let finish=1
  for(const b of axes){
    if(b.parent>=0){
      const parent=axes[b.parent]
      const shift=Math.max(0,parent.buds[b.site]+parent.duration*.24-b.buds[0])
      if(shift)for(let i=0;i<b.buds.length;i++)b.buds[i]+=shift
    }
    finish=max(finish,b.buds[b.buds.length-1]+b.duration)
  }
  // All dragon-tree rosettes are terminal. Reserve time after bifurcation
  // for blades to unfold at the tips, including the last generation.
  // Later flower stalks need live rosette centres by first fruit set.
  if(forked)finish/=p.form==='dragon'?.941:.824
  for(const b of axes){
    b.duration/=finish
    for(let j=0;j<b.buds.length;j++)b.buds[j]/=finish
    if(b.shed<1)b.shed/=finish
  }
  const model:Model={version:modelVersion,species:p,...(treeVariety?{treeVariety}:{}),seed,axes,points,sample:({maturity,season,lifecycle})=>sample(model,maturity,season,lifecycle)}
  openCrown(model)
  return model
}
