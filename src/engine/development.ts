import {growthForm,template} from './expansion/forms.js'
import {reproductiveState} from './reproduction.js'
import type {Species} from './catalog.js'
import type {Model, Branch} from './tree.js'
const clamp=(x:number)=>Math.min(1,Math.max(0,x))
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)}
const ramp=(t:number,a:number,b:number)=>smooth((t-a)/(b-a))
export type SeasonKind='reverse'|'evergreen'|'temperate'|'seasonal'|'exchange'|'flowering'
import {additions} from './additions.js'
const cycles=new Map<string,SeasonKind>(additions.map(p=>[p.form,
  p.form==='winterThorn'?'reverse':
  ['paloVerde','frankincense','phantom','flame','bottle','kowhai','guanacaste','hevea','silkFloss','fernTree','grandidier','mopane','fever','marula','coral','nere','shea'].includes(p.form)?'seasonal':
  ['beech','locust','bigleaf','persimmon','euphrates','lenga','sakura','yulan','dove','goldenRain','silk','parasol','judas','sycamore','sweetgum','elm','lime','chestnut','hornbeam','paperBirch','dawn','aspen','zelkova','japanese','commonFig'].includes(p.form)?'temperate':
  ['queens','plumeria','cucumber','ipe','orchid','sausage'].includes(p.form)?'seasonal':
  p.display.bloom==='cone'?'evergreen':'flowering']))
export const phenology=(form:string):SeasonKind=>
  template(form)?.season??cycles.get(form)??(form==='brazil'?'exchange':
  ['maple','ginkgo','birch','willow','oak','larch','apple','cherry','peach','pear','pomegranate','tulip','horse','dogwood','cypress'].includes(form)?'temperate':
  ['baobab','kapok','jacaranda','thorn','cassia','flamboyant'].includes(form)?'seasonal':
  ['mango','orange','coffee','cacao','olive','magnolia','spathodea','avocado'].includes(form)?'flowering':'evergreen')
export const shedsLeaves=(form:string)=>!['evergreen','flowering'].includes(phenology(form))
/** Map display time to the leaf flush. On early-flowering trees,
 * flower opening precedes full leaf expansion. */
export function leafSeason(p:Species,t:number){
  const delay=flushDelay(p.form)
  return t-delay*ramp(t,0,.155)*(1-ramp(t,.155,.31))
}
export function flushDelay(form:string){
  if(form==='chilopsisLinearis')return -.06
  if(form==='acerRubrum')return .155
  if(['prunusArmeniaca','prunusDomestica','prunusMume','prunusCerasus','prunusAmygdalus','prunusSalicina'].includes(form))return .096
  form=growthForm(form)
  return ['flame','kowhai','coral','yulan','judas'].includes(form)?.155:form==='sakura'?.096:form==='ipe'?.155:form==='orchid'?.115:['cherry','peach'].includes(form)?.096:
    ['cassia','flamboyant','dogwood','pear'].includes(form)?.077:form==='apple'?.066:0
}
// Development and annual phenology are independent clocks. Grow in full
// leaf by default. The four fixed stages also serve as comparison plates.
export const fullLeaf=.39
export const seasonStops=[.155,fullLeaf,.656,.947] as const
export const seasonIndex=(t:number)=>t<.22?0:t<.54?1:t<.86?2:3
/** Travel through live foliage states. After leaf fall, return to green
 * through bud break so a fallen leaf never flies back up into the crown. */
export function seasonTransition(from:number,to:number){
  if(![from,to].every(v=>Number.isFinite(v)&&v>=0&&v<1))throw RangeError('Expected season fractions in [0,1)')
  const delta=to-from+(from>=.659&&to<from?1:0)
  const duration=Math.abs(delta)<.000001?0:Math.min(3550,790+Math.abs(delta)*4050)
  return {
    to,duration,
    at:(ms:number)=>ms>=duration?to:(from+delta*smooth(ms/duration))%1
  }
}
export const seasonName=(p:Species,position:number)=>{
  if(p.display?.kind==='none')return ['Bloom','New growth','Full leaf','Rest'][seasonIndex(position)]
  const kind=phenology(p.form)
  if(kind==='evergreen')return 'Evergreen'
  // This clock begins at leaf flush. For a Sahelian winter thorn that
  // puts full leaf in drought and the bare interval in the rains.
  const names=kind==='reverse'?['Rains end','Dry season','First rains','Wet season']:kind==='flowering'?['Bloom','Fruit set','Ripe fruit','Rest']:
    kind==='temperate'?['Spring','Summer','Autumn','Winter']:
    kind==='exchange'?['New flush','Wet season','Leaf change','Dry season']:['Leaf flush','Wet season','Drying','Dry season']
  return names[seasonIndex(position)]
}
export type Lifecycle='seed'|'root'
export function development(p:Species,m:number,season=fullLeaf,lifecycle?:Lifecycle){
  if(!Number.isFinite(season)||season<0||season>1)throw RangeError('Season must be between 0 and 1')
  const o=lifecycle==='root'?p.rootOrigin??p.origin:p.origin
  if(lifecycle!==undefined&&lifecycle!==(o.route==='sucker'?'root':'seed'))throw RangeError('Unsupported lifecycle for '+p.name)
  const L=o.mm*.001,prop=o.route==='propagule'
  const x=clamp((m-.135)/.865)
  const phase=x*(.25+.75*smooth(x/.19))
  const lift=o===p.rootOrigin?Math.max(.067,L*1.53):prop?L*.82:o.route==='palm'?L*.64:Math.max(.012,Math.min(.067,L*3.05))
  // Salt-water depth is measured above the bed, in metres. Start with
  // a floating hypocotyl, then rotate the heavier basal end into sediment.
  const floater=o.kind==='float',ebb=ramp(m,.017,.073)
  const water=floater?L*(.74-.74*ebb)+(p.form==='blackMangrove'?.047*ramp(m,.25,.84):0):prop?.041+.174*ramp(m,.315,.94):0
  const turn=prop?ramp(m,.026,.088):0
  const drift=floater?.58*L*(1-ebb):prop?L*.39*(1-ramp(m,0,.089)):0
  const pitch=floater?-.12:.073+(Math.PI*.5-.073)*turn
  const floatTop=water+L*(.018+.498*Math.sin(pitch))
  const sucker=o.route==='sucker'
  const extension=(sucker||floater?lift*ramp(m,.053,.124):prop?floatTop+(lift-floatTop)*turn:lift*ramp(m,.037,.111))*(1-ramp(m,.236,.383))
  const seedling={
    length:L,extension,water,drift,pitch,root:floater?ramp(m,.054,.095):prop?ramp(m,.072,.135):ramp(m,.009,.066),rise:floater?ramp(m,.053,.124):prop?turn:ramp(m,.037,.111),
    open:prop?ramp(m,.096,.148):ramp(m,.086,.143),release:o.route==='lift'?ramp(m,.108,.148):0,
    visible:m<.36,route:o.route,
    stage:o.deposited==='fork'&&m<.09?(m<.033?'Host fork':'Aerial root'):
      o.deposited==='cache'&&m<.035?'Bird cache':
      floater&&m<.093?(m<.036?'Floating':m<.059?'Stranding':'Rooting'):
      sucker&&m<.192?(m<.026?'Root bud':m<.053?'Root sucker':m<.094?'Emerging':'Young shoot'):
      prop&&m<.108?(m<.051?'Floating':m<.082?'Settling':'Rooting'):m<.035?(o.kind==='acorn'?'Acorn':o.kind==='husk'?'Fruit':'Seed'):
      m<.093?(prop?'Rooting':'Sprouting'):m<.192?'Seedling':m<.34?'Sapling':m<.5?'Juvenile':m<.73?'Growing':m<1?'Maturing':'Mature'
  }
  return {origin:o,phase,seedling,reproduction:reproductiveState(p.display,m,season),season:season===1?0:season,seasonName:seasonName(p,season===1?0:season)}
}
// The growing centerlines, attached bark and shed limbs share this scale.
export const axisExtension=(phase:number)=>.32+.68*phase**.67
export interface Debris {id:number,elapsed:number,airborne:boolean,points:Float32Array}
const cache=new WeakMap<Branch,{shape:Float32Array,center:number[],bearing:number,slope:number}>()
// Evaluate the parent chain exactly at separation. The transform is a function
// of the requested time, so a reverse scrub recreates the same falling branch.
function atRelease(m:Model,b:Branch){
  const existing=cache.get(b)
  if(existing)return existing
  let base=b
  while(base.parent>=0&&m.axes[base.parent].shed===base.shed)base=m.axes[base.parent]
  const t=b.shed,scale=axisExtension(t)
  const stout=t*(.13+.87*smooth(t*1.72))
  function get(a:Branch){
    const out=new Float32Array(a.path.length*4)
    if(a.parent>=0){
      const parent=get(m.axes[a.parent])
      out.set(parent.subarray(a.site*4,a.site*4+3))
    }
    const thickness=stout*(a.parent<0?1:clamp((t-a.buds[0])/(1-a.buds[0]))**.43)
    for(let i=0;i<a.path.length;i++){
      const g=i?smooth((t-a.buds[i])/a.duration):1
      if(i)for(let j=0;j<3;j++){
        const k=i*4+j
        out[k]=out[k-4]+(a.path[i][j]-a.path[i-1][j])*scale*g*(a.kind==='frond'?t**.41:1)
      }
      if(i&&a.kind==='frond')out[i*4+1]=Math.max(.018,out[i*4+1])
      out[i*4+3]=a.radius[i]*thickness*g
    }
    return out
  }
  const origin=get(base),e=origin.length-4,center=Array.from(origin.slice(0,3))
  const dx=origin[e]-center[0],dz=origin[e+2]-center[2]
  const v={shape:base===b?origin:get(b),center,bearing:Math.atan2(dz,dx),slope:Math.atan2(origin[e+1]-center[1],Math.hypot(dx,dz))}
  cache.set(b,v)
  return v
}
export function fall(m:Model,b:Branch,t:number):Debris {
  const {shape,center,bearing,slope}=atRelease(m,b)
  const elapsed=t-b.shed
  const duration=.027+.02*Math.sqrt(center[1]/m.species.height)
  const u=clamp(elapsed/duration),angle=-slope*smooth(u)
  const ca=Math.cos(bearing),sa=Math.sin(bearing),c=Math.cos(angle),s=Math.sin(angle)
  const points=new Float32Array(shape.length)
  const drift=m.species.height*.022*u
  for(let i=0;i<shape.length;i+=4){
    const x=shape[i]-center[0],y=shape[i+1]-center[1],z=shape[i+2]-center[2]
    const along=x*ca+z*sa,side=z*ca-x*sa
    const forward=along*c-y*s+drift
    points[i]=center[0]+ca*forward-sa*side
    points[i+1]=Math.max(shape[i+3]*.47,center[1]*(1-u*u)+along*s+y*c)
    points[i+2]=center[2]+sa*forward+ca*side
    points[i+3]=shape[i+3]
  }
  return {id:b.id,elapsed,airborne:u<1,points}
}
