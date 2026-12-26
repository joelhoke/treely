import {catalog,type Form,type Species as Tree} from '../catalog.js'
import type {Variety} from './index.js'
import {supportsStudy} from './eligible.js'

// Reuse the measured/estimated envelope, bearing site, flower and provenance
// from Treely. Carriers shown only during establishment use organ.ts (mm).
const carriers:Partial<Record<Form,[number,number,string]>>={
  pine:[110,98,'#96592d'],sequoia:[35,52,'#815530'],spruce:[31,90,'#91603a'],larch:[21,33,'#72462b'],
  maple:[12,34,'#b98b52'],palm:[208,285,'#ad7334'],oak:[15,27.1,'#945324'],birch:[10,26,'#926643'],
  willow:[4,7,'#aca36b'],baobab:[78,167,'#856039'],thorn:[12,67,'#7f5534'],dragon:[12,12,'#e48735'],
  kapok:[46,134,'#a68660'],brazil:[140,139,'#795238'],jacaranda:[49,51,'#745030'],gum:[21,19,'#95744f'],
  banyan:[12,14,'#b34532'],mangrove:[44,82,'#795730']
}
export type Surface='wax'|'velvet'|'grain'|'pebbles'|'wood'|'silk'|'scales'|'fibre'|'spines'
type Anatomy='stone'|'pome'|'berry'|'seed'|'aril'|'beans'|'fig'|'multiple'|'aggregate'|'coffee'|'pods'|'capsule'|'husk'|'nut'|'wing'|'cone'|'fleshyCone'|'empty'|'propagule'|'cashew'|'coconut'|'pomegranate'
type Shape='round'|'pear'|'seam'|'ribbed'|'star'|'oval'|'plate'|'beaded'|'tube'|'taper'|'spindle'|'lobed'|'heart'|'nut'|'wing'|'cone'|'flat'|'hook'
export interface Profile {
  anatomy:Anatomy,surface:Surface,shape:Shape,seeds:number,days:number,retain:number,
  // Separating scales, exposing seeds and shedding the carrier are different events.
  opening:'none'|'valves'|'scales'|'burst'|'breakup',remnant:'whole'|'cup'|'case'|'axis'|'shed',
  cone:boolean,releaseSeeds:boolean,site:'stem'|'limb'|'terminal'|'crown',
  petals:number,flowerSize:number,cluster:number,latitude:number,biome:string,
  seedLength:number,wings:number,depth:number,density:number,sources:string[][]
}
// Days from set, retention and visible seed counts are simulation parameters.
// Dense structures show representative units. No inferred count is a yield.
const trait=(anatomy:Anatomy,shape:Shape,surface:Surface,seeds:number,days:number,retain=18,flesh='#f9dfad')=>
  ({anatomy,shape,surface,seeds,days,retain,flesh})
type Trait=ReturnType<typeof trait>
const traits:Partial<Record<Form,Trait>>={}
function group(t:Trait,forms:string){
  for(const key of forms.split(' ') as Form[]){
    if(traits[key])throw Error('Duplicate anatomy '+key)
    traits[key]=t
  }
}
group(trait('stone','seam','velvet',1,108,12,'#ffc754'),'peach')
group(trait('pome','pear','grain',8,145,16,'#fff1bf'),'pear')
group(trait('seed','pear','pebbles',1,285,60,'#dfed93'),'avocado')
group(trait('beans','ribbed','grain',35,159,20,'#ffedcb'),'cacao')
group(trait('pods','tube','wood',32,184,73,'#553022'),'cassia')
group(trait('fig','pear','velvet',92,90,7,'#cd564a'),'commonFig')
group(trait('empty','oval','grain',0,125,16,'#c5a06d'),'zelkova')
group(trait('multiple','oval','pebbles',22,134,12,'#ffebbc'),'breadfruit')
group(trait('stone','oval','wax',1,165,30,'#c8b944'),'olive')
group(trait('stone','hook','wax',1,126,15,'#ffb92d'),'mango')
group(trait('coffee','seam','wax',2,234,29,'#f9d693'),'coffee')
group(trait('stone','oval','wax',1,120),'dogwood dentelle cinnamon clove pepper')
group(trait('stone','seam','wax',1,58,8,'#be5365'),'sakura')
group(trait('stone','oval','grain',1,128),'marula dove shea')
group(trait('berry','round','wax',3,96),'marginata corn umbrella horoeka dragon')
group(trait('berry','oval','grain',16,86),'cucumber')
group(trait('aril','oval','spines',1,112,7,'#fcf5de'),'rambutan')
group(trait('aril','round','pebbles',1,108,10,'#fffae4'),'lychee')
group(trait('berry','round','wax',4,178,32,'#ff9c36'),'persimmon')
group(trait('pomegranate','ribbed','grain',264,164,30,'#fff3d7'),'pomegranate')
group(trait('aggregate','cone','grain',24,143,27),'magnolia yulan')
group(trait('aggregate','cone','silk',34,146,65),'tulip')
group(trait('fig','round','grain',55,63,11,'#d77554'),'fiddle weeping strangler banyan')
group(trait('fig','oval','grain',49,74,10,'#c56752'),'rubber')
group(trait('aril','seam','grain',1,242,9),'nutmeg')
group(trait('cashew','pear','wax',1,65,7,'#ffcc77'),'cashew')
group(trait('berry','star','wax',5,83,9,'#ffe067'),'starfruit')
group(trait('coconut','ribbed','fibre',1,343,65,'#be915b'),'palm')
group(trait('coconut','lobed','fibre',1,2220,119,'#be915b'),'coco')
group(trait('propagule','pear','grain',1,298,49,'#ced27e'),'mangrove')
group(trait('propagule','plate','grain',1,97,16,'#cde38c'),'blackMangrove')
group(trait('stone','oval','fibre',1,401,28),'kentia')
group(trait('stone','oval','wax',1,229,25),'chonta')
group(trait('berry','round','wax',3,38,6,'#fff6df'),'jabuticaba')
group(trait('multiple','oval','spines',48,147,14,'#ffd357'),'jackfruit')
group(trait('capsule','ribbed','wood',15,134,36),'traveler')
group(trait('husk','ribbed','fibre',1,185,19),'barringtonia')
group(trait('berry','round','wood',53,334,68,'#b8a46c'),'cannonball')
group(trait('aril','ribbed','spines',8,121,9,'#ffdb6d'),'durian')
group(trait('pods','flat','wood',6,102,47),'judas locust silk ironwood paloVerde fever')
group(trait('pods','beaded','fibre',9,132,63),'thorn toromiro blackwood coral kowhai khejri')
group(trait('pods','flat','wood',18,231,93),'flamboyant nere')
group(trait('pods','spindle','wood',13,145,49),'plumeria ipe orchid trumpet')
group(trait('pods','hook','wood',6,158,47),'parasol winterThorn bottle flame')
group(trait('pods','plate','silk',1,93,34),'mopane fernTree')
group(trait('pods','plate','wood',11,211,49),'guanacaste')
group(trait('pods','beaded','grain',6,236,45,'#994724'),'tamarind')
group(trait('capsule','spindle','silk',12,32,9),'willow aspen euphrates')
group(trait('capsule','oval','velvet',24,196,79),'baobab grandidier')
group(trait('capsule','spindle','fibre',28,118,27,'#fff9df'),'kapok silkFloss')
group(trait('capsule','plate','wood',16,202,122),'jacaranda')
group(trait('capsule','nut','wood',13,230,200),'gum bottlebrush rainbow mountainAsh pohutukawa ohia')
group(trait('capsule','spindle','wood',16,141,41),'spathodea phantom')
group(trait('capsule','ribbed','silk',3,119,22),'ponytail goldenRain')
group(trait('capsule','ribbed','wood',13,164,24),'money joshua queens')
// Retain the study's representative count and calendar. The ripe wall
// softens and can be eaten before the seeds drop (Francis, USDA Forest Service).
group(trait('capsule','round','grain',13,164,24,'#f5edd5'),'maga')
group(trait('capsule','ribbed','wood',3,120,16),'frankincense hevea')
group(trait('capsule','ribbed','grain',12,147,34),'jellyfish')
group(trait('capsule','ribbed','wood',14,147,34),'sandbox')
group(trait('capsule','tube','grain',45,273,78),'sausage')
group(trait('aggregate','cone','wood',32,247,420),'banksia')
group(trait('aggregate','cone','wood',56,247,420),'sheoak')
group(trait('nut','nut','wax',1,151,25),'oak cork liveOak')
group(trait('husk','round','wood',17,433,34),'brazil')
group(trait('husk','round','spines',1,140,15),'horse')
group(trait('husk','taper','spines',2,126,13),'beech')
group(trait('husk','round','spines',3,126,13),'chestnut')
group(trait('husk','taper','grain',1,126,13),'lenga')
group(trait('husk','seam','grain',1,209,19),'macadamia')
group(trait('wing','wing','silk',1,134,34),'maple japanese bigleaf apitong lime hornbeam tabaquillo')
group(trait('aggregate','spindle','silk',24,106,35),'birch paperBirch')
group(trait('wing','plate','silk',1,36,10),'elm')
group(trait('wing','taper','fibre',1,49,17),'daisy cabbage')
group(trait('aggregate','round','fibre',1248,178,105),'sycamore')
group(trait('aggregate','round','spines',36,184,96),'sweetgum')
group(trait('cone','cone','scales',52,830,116),'pine')
group(trait('cone','cone','scales',38,478,530),'sequoia')
group(trait('cone','cone','scales',48,138,73),'spruce douglas')
group(trait('cone','cone','scales',30,144,276),'larch')
group(trait('cone','cone','scales',30,147,420),'blackSpruce')
group(trait('cone','round','scales',14,173,38),'cypress dawn alerce')
group(trait('cone','cone','scales',19,143,51),'redwood redcedar')
group(trait('cone','cone','scales',43,479,89),'whitebark bristle lebanon canaryPine yakushima')
group(trait('cone','round','scales',55,518,24),'norfolk kauri wollemi parana')
group(trait('fleshyCone','round','wax',2,421,68,'#b8af7e'),'bermuda azores')
group(trait('fleshyCone','oval','wax',1,474,37,'#be4829'),'rimu')

const cues:Record<Anatomy,string>={
  stone:'A hardening stone encloses a kernel.',pome:'A narrow neck leads to five chambers around a central column.',
  seed:'Two large seed halves sit inside a thin brown coat.',aril:'Flesh wraps the seed beneath a distinct outer wall.',
  berry:'Seeds develop in the soft tissue beneath the skin.',beans:'Five rows of beans nest in pale pulp inside a ribbed wall.',
  fig:'Flowers face inward along the hollow receptacle.',multiple:'Many flowers contribute to the flesh around a common axis.',
  aggregate:'Individual units surround the central axis.',coffee:'Two seeds develop with their flat faces together.',
  pods:'A seam runs along the seed-bearing wall.',capsule:'A dry outer wall protects the developing seeds.',
  husk:'A protective outer layer surrounds the hard shell and kernel.',nut:'A textured cup holds the nut at its attachment.',
  wing:'A light outer structure helps carry the seed.',cone:'Scales develop in a spiral around a woody axis.',
  fleshyCone:'A fleshy structure develops around the seed.',empty:'A small sterile fruit develops without viable seeds.',
  propagule:'A living embryo develops while still attached to the tree.',cashew:'A single curved nut hangs below the fleshy stalk.',
  coconut:'Fibres surround a hard shell, white endosperm and inner cavity.',pomegranate:'Pale partitions divide groups of red arils.'
}
// Follow the structures illustrated by Treely's close-ups and dispersal view.
const features:Partial<Record<Form,string>>={
  maga:'Brown seeds sit in a soft white matrix. Birds and bats can carry the fruit away and drop seeds after feeding.',
  beech:'Four bristly valves part around two triangular nuts. The empty cup can hang on the twig.',
  lenga:'Two smooth, twisting valves cradle a single narrow, three-sided nut.',
  chestnut:'Dense branching spines surround a soft lining. The burr opens around a cluster of glossy nuts.',
  horse:'Widely spaced stout spines cover a green case around one glossy conker.',
  bottle:'The dark follicle opens along one seam. Fine hairs line the pockets around the yellow seeds.',
  money:'Five woody valves peel back to expose rows of brown seeds.',
  sausage:'This heavy fruit falls whole. A section reveals seeds embedded in fibrous pulp inside a thick wall.',
  nutmeg:'Two fleshy valves part around a dark seed wrapped in the red strands of mace.',
  mango:'Fibers fan out from the flattened stone into the flesh.',
  jackfruit:'Adjoining raised cells cover the rind. Yellow bulbs and fibrous strands surround a stout core.',
  rambutan:'Long, flexible hairs taper to pale curled tips above a thin rind and pale aril.',
  rimu:'A single exposed seed develops at the tip of a red fleshy receptacle.',
  silkFloss:'Five valves part around dark seeds packed in white floss.',
  kapok:'Silky fibers surround the seeds inside the dry capsule.',
  sandbox:'Each chamber in the ring encloses one flat seed. The chambers separate at release.',
  banksia:'Pairs of woody valves swell among the spent flowers. Each pair opens to expose two winged seeds, one on each side of a divider.',
  sycamore:'A pendant green ball dries to tawny brown. Each tiny fruit carries one seed and a tuft of hairs that spreads as the head breaks apart.',
  sheoak:'Pairs of woody bracts open around winged nuts.',
  traveler:'The capsule opens around dark seeds with bright blue arils.'
}
function fromTree(p:Tree):Variety[]{
  const kind=p.form,d=p.display,t=traits[kind]
  if(!t)throw Error('Missing Fruitly anatomy for '+kind)
  const [width,length,skin]=d?[d.fruitWidth*1000,d.fruitLength*1000,d.fruitColor]:carriers[kind]!
  const cone=t.anatomy==='cone'||t.anatomy==='fleshyCone'
  const site=kind==='palm'||p.origin.route==='palm'||kind==='traveler'?'crown':d?.site??'limb'
  const petals=cone||t.anatomy==='fig'?0:d?.petals??(['birch','maple','oak','willow'].includes(kind)?0:5)
  const dryCarrier=t.anatomy==='cone'||['pods','capsule','aggregate'].includes(t.anatomy)&&!['maga','tamarind','cassia','sausage','baobab','grandidier','guanacaste'].includes(kind)
  const carrier=dryCarrier&&!['mopane','fernTree','khejri','winterThorn','kowhai'].includes(kind)
  const releaseSeeds=carrier||['beech','chestnut','lenga','nutmeg'].includes(kind)
  const axis=['lebanon','norfolk','parana','kauri','wollemi','sycamore','tulip','birch','paperBirch'].includes(kind)
  const burst=['sandbox','hevea'].includes(kind)
  const opening=kind==='sycamore'?'breakup':!releaseSeeds||axis||kind==='whitebark'?'none':burst?'burst':
    ['aggregate','cone'].includes(t.anatomy)?'scales':'valves'
  const remnant=t.anatomy==='nut'?'cup':!releaseSeeds?'whole':axis?'axis':burst?'shed':'case'
  const depth=t.shape==='plate'?.42:t.shape==='flat'?.23:t.shape==='wing'?.4:kind==='mango'?.78:1
  // Keep two independently identified flowers on a cacao cushion. The
  // trunk angle and local slot both participate in the saved address.
  const paired=['maple','japanese','bigleaf','plumeria','cacao'].includes(kind)
  const cluster=paired?2:site==='stem'||width>105||length>240?1:width<24?4:2
  const profile:Profile={...t,site,cone,petals,releaseSeeds,opening,remnant,depth,latitude:p.location.latitude,biome:p.origin.biome,
    density:cone?.42:t.anatomy==='wing'?.21:dryCarrier?.53:t.anatomy==='coconut'?.69:1,
    cluster,
    flowerSize:Math.min((d?.diameter??width*.001)*500,Math.max(3,width*.7),54),
    seedLength:p.origin.mm,wings:p.origin.kind==='wing'?1:p.origin.kind==='double'?2:0,sources:p.refs.slice(0,3)}
  const base:Variety={kind,key:kind,name:p.name,skin,ground:skin,flesh:t.flesh,flower:d?.color??'#ffebbc',width,
    aspect:length/width,bloom:0,heat:t.days,fertility:kind==='zelkova'?'sterile':kind==='peach'||kind==='coffee'?'self':'cross',
    note:features[kind]??cues[t.anatomy],source:p.refs[0][1],profile}
  if(kind==='pomegranate')return [{...base,ground:'#ffbb78',skin:'#b30e24',
    note:'Trace the thin folds of pith between two tiers of chambers. Each juicy aril surrounds one seed.'}]
  if(kind==='peach')return [
    {...base,key:'redhaven',name:'Redhaven peach',ground:'#ffd04e',skin:'#d43e2e',source:'https://fps.ucdavis.edu/treedetails.cfm?v=1259',
      note:'A fine coat of down covers the red blush. Yellow flesh deepens to red near the stone.'},
    {...base,key:'fantasia',name:'Fantasia nectarine',ground:'#ffbc36',skin:'#ad1825',flesh:'#ffb932',heat:141,
      profile:{...profile,surface:'wax',days:141},source:'https://fps.ucdavis.edu/treedetails.cfm?v=624',
      note:'A glossy, smooth skin and firm yellow flesh surround a single stone.'}]
  if(kind==='avocado')return [
    {...base,key:'hass',name:'Hass',aspect:1.43,skin:'#362535',ground:'#423635',source:'https://californiaavocado.com/avocado101/avocado-varieties/',
      note:'Pebbled skin darkens as it ripens. The ripe study illustrates the color after picking.'},
    {...base,key:'fuerte',name:'Fuerte',skin:'#678530',ground:'#a2b441',profile:{...profile,surface:'wax'},
      source:'https://californiaavocado.com/wp-content/uploads/2023/01/2023-A-Primer-for-Fresh-California-Avocados-Lessons-1-5-Lab-Sessions-6-10-1-19-23.pdf#page=10',
      note:'A slender neck and thin green skin surround creamy pale flesh.'}]
  if(kind==='persimmon'){
    const source='https://ucanr.edu/site/mg-sonoma/persimmons'
    return [{...base,key:'fuyu',name:'Fuyu',source,note:'Firm flesh under a glossy, flattened orange surface.'},
      {...base,key:'hachiya',name:'Hachiya',source,aspect:1.23,skin:'#ea5926',profile:{...profile,shape:'heart'},
        note:'Broad shoulders narrow to a pointed tip. The orange flesh softens at maturity.'}]
  }
  if(kind==='breadfruit')return [{...base,key:'forari',name:'Forari',note:'A seeded breadfruit. Numerous flower units merge around a central core.'}]
  return [base]
}
export const studies=catalog.filter(p=>supportsStudy(p.form))
export const expanded=studies.filter(p=>!['apple','cherry','orange'].includes(p.form)).flatMap(fromTree)
export const speciesId=Object.fromEntries(studies.map(p=>[p.form,p.id]))
export const taxonomy=Object.fromEntries(studies.map(p=>[p.form,p.scientific]))
export const labels=Object.fromEntries(studies.map(p=>[p.form,p.name]))
