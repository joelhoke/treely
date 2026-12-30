import {newCultivars} from './cultivarData.js'
import type {Form,Species} from './catalog.js'
import type {Variety} from './fruitly/index.js'
import type {Profile} from './fruitly/profiles.js'
import {foliageTraits} from './traits.js'

// The atlas can load selections without loading Fruitly or its weather data.
// All identifiers belong to exactly one parent. The original 17 are also URL keys.
export type Habit={
  height?:number,width?:number,branches?:number,angle?:number,forks?:boolean,
  leaf?:string,leafLength?:number,leafWidth?:number,leafLobes?:5|7,spring?:string,foliage?:[string,string],
  autumn?:[string,string],twig?:string,description?:string,source?:string
}
type Fruit=Partial<Pick<Variety,'width'|'aspect'|'skin'|'ground'|'flesh'|'flower'|'bloom'|'heat'|'fertility'>>
type Anatomy=Partial<Pick<Profile,'shape'|'surface'|'seeds'|'cluster'|'flowerSize'>>
export type Cultivar=Fruit & {
  kind:Form,key:string,name:string,note:string,source:string,
  habit?:Habit,profile?:Anatomy
}

const nfc='https://www.nationalfruitcollection.org.uk/full2.php?'
const osu='https://extension.oregonstate.edu/catalog/pnw-604-sweet-cherry-cultivars-fresh-market'
const ucr='https://citrusvariety.ucr.edu/'
// Diameter (mm), length ratio, bloom offset and thermal sums are modeling parameters.
// References describe tendencies, not fitted measurements for individual specimens.
function variety(key:string,name:string,kind:Form,skin:string,ground:string,flesh:string,flower:string,width:number,aspect:number,bloom:number,heat:number,fertility:Variety['fertility'],note:string,source:string):Variety{
  return {studyKind:'cultivar',key,name,kind,skin,ground,flesh,flower,width,aspect,bloom,heat,fertility,note,source}
}
export const legacyVarieties=[
  variety('gala','Royal Gala','apple','#be2722','#f5c256','#fff0c2','#e67092',78,.92,0,1550,'cross','A rounded cone with fine ridges and broken red stripes over a golden ground.',nfc+'fruit=apple&id=6285'),
  variety('granny','Granny Smith','apple','#83ae30','#b5cf56','#eff3ca','#dc88a8',82,.94,5,1930,'cross','Green skin, pale lenticels and a firm, light interior.',nfc+'acc4=1976145'),
  variety('russet','Egremont Russet','apple','#92632e','#d5ae56','#f4d9a1','#ea9da8',69,.83,2,1660,'cross','A low, round profile with dry, bronze russet across the skin.',nfc+'fruit=apple&id=1817'),
  variety('pearl','Pink Pearl','apple','#df884d','#f0d984','#ec6893','#df5483',73,.94,-3,1460,'cross','Pink blossoms and rosy flesh beneath a pale golden skin.','https://www.extension.arizona.edu/sites/default/files/2025-09/az2160-recommended-fruit-varieties-for-the-central-arizona-highlands-apple.pdf#page=16'),
  variety('regina','Regina','cherry','#43091c','#821326','#8b142e','#f6e8e7',31,.98,8,865,'cross','Late, dark cherries with a slow swell while the stone hardens.',osu),
  variety('rainier','Rainier','cherry','#df3426','#ffd761','#ffe797','#f4e7de',29,.92,1,700,'cross','A warm blush on yellow skin, with pale flesh and a single stone.',osu),
  variety('lapins','Lapins','cherry','#771026','#b31a2e','#b72635','#faeee9',30,.90,-4,815,'self','Dense clusters of dark red cherries. Its own pollen can fertilize a flower.',osu),
  variety('valencia','Valencia','orange','#ee7415','#f5a325','#ffaf24','#fff5d4',79,1.04,2,4380,'self','Late fruit can hang through the next flowering cycle.','https://class.ucanr.edu/sites/default/files/2020-09/335669.pdf#page=2'),
  variety('navel','Washington Navel','orange','#e86c13','#fb9b24','#ffac29','#fffadc',90,1.03,0,3200,'seedless','A small second fruit at the blossom end. Seedless fruit can develop without fertilization.',ucr+'crc1241B'),
  variety('moro','Moro','orange','#dc531e','#ed871f','#941934','#fff4e5',74,.98,3,3460,'self','The flesh can darken to burgundy even when the outer rind stays orange.',ucr+'crc3830')
]

const sour='https://ag.purdue.edu/department/hla/extension/extension-publications-library/ext-pubs/ho-9-w.html'
const avocadoTrees='https://avocado.ucr.edu/avocado-faqs'
const fps='https://fps.ucdavis.edu/treedetails.cfm?v='
const legacyHabit:Partial<Record<string,Habit>>={
  gala:{height:.88,width:.85,description:'Compact growth keeps the fruiting spurs close together.',source:'https://aggie-horticulture.tamu.edu/fruit-nut/wp-content/uploads/sites/6/2015/04/apples_2015.pdf#page=3'},
  granny:{height:1.08,width:.91,angle:-9,description:'Branches rise steeply from the trunk.',source:'https://ag.missouristate.edu/StateFruit/_Files/B40TrainingandPruningDeciduousFruitTrees.pdf#page=27'},
  rainier:{height:1.06,width:1.04,description:'Vigorous limbs carry yellow cherries with a pink blush.',source:sour},
  lapins:{height:1.07,width:.83,angle:-11,description:'Upright branches meet at narrow angles above tight fruit clusters.',source:'https://ucanr.edu/sites/default/files/2011-03/80969.pdf#page=1'},
  navel:{height:.91,width:1.05,angle:7,description:'The crown is rounded and the branches droop slightly.'},
  moro:{height:.96,width:1.09,angle:5,description:'Spreading branches make a rounded canopy above clusters of blood oranges.',source:ucr+'crc3811'}
}

export const originalSelections:Cultivar[]=[
  {kind:'peach',key:'redhaven',name:'Redhaven peach',ground:'#ffd04e',skin:'#d43e2e',source:fps+'1259',
    habit:{height:1.05,width:1.13,angle:5,description:'Vigorous spreading branches hold downy peaches.'},
    note:'A fine coat of down covers the red blush. Yellow flesh deepens to red near the stone.'},
  {kind:'peach',key:'fantasia',name:'Fantasia nectarine',ground:'#ffbc36',skin:'#ad1825',flesh:'#ffb932',heat:141,
    profile:{surface:'wax'},source:fps+'624',habit:{height:1.07,width:1.04,description:'Vigorous shoots bear large blossoms and smooth nectarines.'},
    note:'A glossy, smooth skin and firm yellow flesh surround a single stone.'},
  {kind:'avocado',key:'hass',name:'Hass',aspect:1.43,skin:'#362535',ground:'#423635',source:'https://californiaavocado.com/avocado101/avocado-varieties/',
    habit:{width:1.1,angle:5,source:avocadoTrees,description:'Spreading limbs carry avocados with a rough skin.'},
    note:'Pebbled skin darkens as it ripens. The ripe study illustrates the color after picking.'},
  {kind:'avocado',key:'fuerte',name:'Fuerte',skin:'#678530',ground:'#a2b441',profile:{surface:'wax'},
    source:'https://californiaavocado.com/wp-content/uploads/2023/01/2023-A-Primer-for-Fresh-California-Avocados-Lessons-1-5-Lab-Sessions-6-10-1-19-23.pdf#page=10',
    habit:{height:1.06,width:1.24,angle:9,source:'https://www.ucanr.edu/sites/default/files/2013-05/166823.pdf#page=30',description:'Long spreading branches extend the evergreen canopy.'},
    note:'A slender neck and thin green skin surround creamy pale flesh.'},
  {kind:'persimmon',key:'fuyu',name:'Fuyu',source:'https://ucanr.edu/site/mg-sonoma/persimmons',
    habit:{height:1.06,width:.93,angle:-7,description:'Vigorous branches grow upright.',source:'https://fruitsandnuts.ucdavis.edu/persimmon-scion-rooststock-selection'},
    note:'Firm flesh under a glossy, flattened orange surface.'},
  {kind:'persimmon',key:'hachiya',name:'Hachiya',source:'https://ucanr.edu/site/mg-sonoma/persimmons',
    habit:{height:1.06,width:.93,angle:-7,description:'Strong upright shoots carry the pointed fruit.',source:'https://mytexas.ag.tamu.edu/wp-content/uploads/2026/03/persimmons.pdf#page=5'},
    aspect:1.23,skin:'#ea5926',profile:{shape:'heart'},note:'Broad shoulders narrow to a pointed tip. The orange flesh softens at maturity.'},
  {kind:'breadfruit',key:'forari',name:'Forari',source:'https://ntbg.org/database/breadfruit/detail/forari',
    note:'A seeded breadfruit. Numerous flower units merge around a central core.'}
]

export {newCultivars}
export const cultivars:readonly Cultivar[]=[
  ...legacyVarieties.map(v=>({...v,habit:legacyHabit[v.key]})),...originalSelections,...newCultivars
]
const index=new Map<Form,Cultivar[]>()
for(const c of cultivars){
  const list=index.get(c.kind)??[]
  list.push(c)
  index.set(c.kind,list)
}
export function cultivarsFor(form:Form):readonly Cultivar[]{
  return index.get(form)??[]
}

// Select the same study for canopy and close-up without mutating a parent
// profile or its historical weather archive. Regional heat is in growing days.
export function studyFor(parent:Variety,c:Cultivar):Variety{
  if(c.kind!==parent.kind)throw RangeError('Mismatched parent for '+c.key)
  const {habit,profile,...fruit}=c
  const p=parent.profile
  return {...parent,...fruit,studyKind:'cultivar',...(p?{
    profile:{...p,...profile,days:fruit.heat??p.days,sources:[[c.name,c.source],...p.sources]}
  }:{})}
}

// These ratios are illustrative translations of reported habit. Tallo surveys
// and parent species are immutable. Nothing is inferred from a cultivar name.
export function selectCultivar(p:Species,key?:string):Species{
  if(key===undefined)return p
  const c=cultivarsFor(p.form).find(v=>v.key===key)
  if(!c)throw RangeError('Unknown cultivar '+key+' for '+p.scientific)
  const h=c.habit,d=p.display,source=h?.source??c.source
  const height=p.height*(h?.height??1),width=p.width*(h?.width??1)
  const diameter=p.diameter*Math.sqrt((h?.height??1)*(h?.width??1))
  const count=Math.round(p.count*(h?.branches??1)),angle=p.angle+(h?.angle??0)
  const leafLength=h?.leafLength??p.leafLength,leafWidth=h?.leafWidth??p.leafWidth
  const colors:Species['colors']=h?.foliage?[p.colors[0],...h.foliage]:p.colors
  const display=d?{...d,fruitColor:c.skin??d.fruitColor,color:c.flower??d.color,
    diameter:c.profile?.flowerSize?c.profile.flowerSize*.002:d.diameter,
    fruitWidth:c.width===undefined?d.fruitWidth:c.width*.001,
    fruitLength:c.aspect===undefined?d.fruitLength:c.aspect*(c.width===undefined?d.fruitWidth:c.width*.001)}:undefined
  const title=c.name+' · '+new URL(c.source).hostname.replace(/^www\./,'')
  const refs=[[title,c.source],...(source===c.source?[]:[[c.name+' · habit',source]]),...p.refs]
  const params:Species['params']={...p.params,Cultivar:{value:c.name,unit:'',evidence:'literature-derived',source:title}}
  if(h?.description)params['Tree habit']={value:h.description,unit:'',evidence:'literature-derived',
    source:source===c.source?title:c.name+' · habit'}
  function adjusted(field:string,value:number|string){
    const param=p.params[field]
    if(param&&param.value!==value)params[field]={...param,value,evidence:'estimated',source:'Treely · cultivar illustration'}
  }
  if(h?.height||h?.width)adjusted('Proportions','Scaled from the parent species')
  adjusted('Target height',height)
  adjusted('Target spread',width)
  adjusted('Target diameter',diameter)
  adjusted('Primary buds',count)
  adjusted('Primary angle',angle)
  adjusted('Foliage length',leafLength)
  adjusted('Foliage width',leafWidth)
  if(h?.leaf)adjusted('Leaf form',h.leaf)
  if(display){
    adjusted('Ripe colour',display.fruitColor)
    adjusted('Bloom colour',display.color)
    adjusted('Fruit length',display.fruitLength)
    adjusted('Fruit width',display.fruitWidth)
    adjusted('Display width or length',display.diameter)
  }
  return {...p,treeVariety:key,habit:h,display,height,width,diameter,count,angle,leafLength,leafWidth,
    leaf:h?.leaf??p.leaf,description:[h?.description,c.note].filter(Boolean).join(' '),
    colors,refs,params,foliage:foliageTraits(p.form,leafLength,leafWidth,p.family)}
}
