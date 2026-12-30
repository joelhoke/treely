import {fruitTraits} from './collection.js'
import {clamp,smooth} from '../tree.js'
import type {Form} from '../registry.js'
import type {History,Variety,Frame} from './index.js'

// One illustrative path per study. The part leaving the branch is not
// necessarily the part that germinates. See Fruitly/LIBRARY.md for sources.
export type ReleaseAction='feed'|'gnaw'|'split'|'open'|'burst'|'breakup'|'whole'
export type ReleaseRoute={action:ReleaseAction;when:'tree'|'ground'|'intact';unit:string}
const onTree=new Set<Form>(['cacao','maga','cherry','sakura','coffee','cashew','commonFig','fiddle','weeping','banyan','strangler','rubber',
  'jabuticaba','dogwood','dragon','corn','marginata','horoeka','umbrella','pepper','cinnamon','clove','dentelle','olive','rimu'])
const onGround=new Set<Form>(['apple','orange','pear','peach','mango','avocado','persimmon','breadfruit','jackfruit','lychee','rambutan',
  'kentia','chonta','dove','marula','shea','cucumber','starfruit','tamarind','sausage','khejri','winterThorn','guanacaste','baobab','grandidier'])
const split=new Set<Form>(['durian','horse','macadamia','pomegranate','cannonball','cassia','kowhai'])
export const feedsOnTree=(kind:Form)=>onTree.has(kind)||fruitTraits[kind]?.fate==='tree'
export const feedsAfterLanding=(kind:Form)=>onGround.has(kind)||fruitTraits[kind]?.fate==='ground'
const splits=(kind:Form)=>split.has(kind)||fruitTraits[kind]?.fate==='split'
const gnawed=(kind:Form)=>kind==='brazil'||fruitTraits[kind]?.fate==='gnaw'
export const afterLanding=(kind:Form)=>feedsAfterLanding(kind)||gnawed(kind)||splits(kind)

export function releaseRoute(v:Variety):ReleaseRoute{
  const k=v.kind,p=v.profile,a=p?.anatomy
  const unit=k==='sycamore'?'Achene':k==='apple'||a==='pome'?'Pip':k==='cherry'||a==='stone'?'Pit':a==='beans'||a==='coffee'?'Bean':
    k==='cashew'||a==='husk'&&k!=='barringtonia'?'Nut':a==='nut'?'Acorn':
    a==='wing'?'Winged fruit':a==='propagule'?'Propagule':a==='coconut'?'Husked fruit':'Seed'
  if(gnawed(k))return {action:'gnaw',when:'ground',unit}
  if(feedsOnTree(k)||feedsAfterLanding(k))return {action:'feed',when:feedsOnTree(k)?'tree':'ground',unit}
  if(splits(k))return {action:'split',when:'ground',unit}
  if(p?.releaseSeeds)return {action:p.opening==='burst'?'burst':p.opening==='breakup'?'breakup':'open',when:'tree',unit}
  return {action:'whole',when:'intact',unit:unit==='Seed'?(p?.cone?'Cone':'Fruit'):unit}
}
export function hasSeeds(h:History){return !h.reason&&h.seeds>0}
export function finalLabel(h:History){
  const route=releaseRoute(h.v)
  if(!h.seeds)return 'Seedless'
  return route.unit
}

// Keep every dated event, including growth=6.8 and the old release at 7.
// A close-up after that event uses a separate clock, never invented weather.
export function lastPosition(v:Variety){
  const route=releaseRoute(v)
  return v.profile&&route.action!=='whole'&&!(route.action==='feed'&&route.when==='tree')?8:7
}

export function releaseState(h:History,progress:number){
  const {action,when,unit}=releaseRoute(h.v)
  const t=clamp(progress)
  const opening=action==='open'||action==='burst'||action==='breakup'
  const eating=action==='feed'||action==='gnaw'
  const scoop=opening||action==='whole'?0:clamp(t/(h.seeds?.74:.96))
  const free=smooth(clamp((t-(opening?.02:.54))/(opening?.84:.39)))
  const focus=h.seeds&&action!=='whole'?smooth(clamp((t-(opening?.14:.64))/(opening?.80:.30))):0
  const stage=t>=.94?finalLabel(h):action==='gnaw'?'Gnawing':action==='feed'?'Feeding':
    action==='split'?'Splitting':action==='burst'?'Burst':action==='breakup'?'Breaking up':action==='whole'?'Detached':'Release'
  const note=!h.seeds?'This fruit formed no seeds to disperse.':
    unit==='Pip'?h.seeds===1?'Feeding exposes the core and frees the only pip.':`Feeding exposes the core. Follow one of the ${h.seeds} pips.`:
    h.v.kind==='brazil'?'An agouti gnaws through the fallen shell. Some nuts are buried for later.':
    action==='gnaw'?'The husk falls around the nut. Gnawing exposes its deeply ridged shell.':
    h.v.kind==='maga'?'Birds and bats carry off the soft fruit and drop seeds after feeding.':
    h.v.kind==='cacao'?'Animals eat the pulp on the tree, freeing the beans.':
    h.v.kind==='sycamore'?'Each tiny fruit carries a seed and a tuft of hairs.':
    (h.v.profile?.structure??h.v.kind)==='banksia'?'The woody valves part to release winged seeds.':
    h.v.kind==='palm'?'The fibrous husk travels with the coconut.':
    h.v.kind==='pomegranate'?'The rind splits. Follow one seed with its juicy covering, then cut through the aril to find the kernel.':
    h.v.kind==='corylusColurna'?'The dry bracts curl back. Each nut slips out of its cup with the shell still around the kernel.':
    h.v.kind==='cashew'?'The fleshy stalk is eaten. The nut stays in its shell.':
    unit==='Pit'&&action==='whole'?'The thin wall remains around the hard pit as the fruit falls.':
    unit==='Pit'?'The flesh is eaten. The seed stays protected inside the pit.':
    unit==='Winged fruit'&&h.v.kind==='ostryaVirginiana'?'A dry, inflated bract travels with the small nutlet.':
    unit==='Winged fruit'?'The wing stays attached and slows the fall.':
    unit==='Propagule'?'The young plant begins developing on the parent.':
    unit==='Acorn'?'The acorn separates from its cup with its shell intact.':
    eating?(when==='ground'?'Feeding on the fallen fruit frees the seeds.':'Feeding on the tree frees the seeds.'):
    action==='burst'?'The dry fruit bursts and scatters its seeds.':
    action==='split'?'The fallen fruit splits open and exposes its contents.':
    action==='whole'?'The covering travels with the seed. Use Section to look inside.':
    h.v.profile?.cone?'The scales part to release the seeds.':'The fruit opens and releases its seeds.'
  return {action,when,unit,t,scoop,free,focus,stage,note}
}
export type ReleaseState=ReturnType<typeof releaseState>
export function withRelease(frame:Frame,progress:number):Frame{
  if(frame.h.reason)return frame
  const releaseView=releaseState(frame.h,progress)
  const detached=releaseView.when==='ground'||releaseView.t>=.94
  return {...frame,stage:!progress?frame.stage:releaseView.stage,releaseView,attached:!detached&&frame.attached}
}
export const inspection=(f:Frame)=>!!f.releaseView&&f.releaseView.t>=.94&&f.h.seeds>0
export const canSection=(f?:Frame)=>!!f&&(f.releaseView?inspection(f):f.attached)
