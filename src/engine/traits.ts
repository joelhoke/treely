// Dimensions in metres describe a representative flower or floral display
// and one fruit, capsule or cone. They are illustrative display parameters.
export const enclosedFlowers=(form:string)=>['strangler','fiddle','weeping','commonFig','rubber','ficusReligiosa','ficusRacemosa','ficusMacrophylla'].includes(form)
export type FruitShape='none'|'round'|'drupe'|'pear'|'ribbed'|'pod'|'cone'|'stone'|'capsule'
type Bloom='single'|'spray'|'candle'|'hanging'|'trumpet'|'cup'|'cone'
export function display(bloom:Bloom,petals:number,color:string,diameter:number,kind:FruitShape,fruitColor:string,fruitLength:number,fruitWidth:number,site:'terminal'|'limb'|'stem'='terminal',whole=false){
  return {bloom,petals,color,diameter,kind,fruitColor,fruitLength,fruitWidth,site,whole}
}
export type Display=ReturnType<typeof display>&{ripeSeason?:number}

// Reproductive stages use a common cycle. Shorten the interval after
// peak bloom for early fruit, leaving foliage on the annual clock.
export function fruitTime(d:Display|undefined,season:number){
  if(!d?.ripeSeason||season<=.155)return season
  return Math.min(1,.155+(season-.155)*.501/(d.ripeSeason-.155))
}
export function fruitSeason(d:Display|undefined,time:number){
  if(!d?.ripeSeason||time<=.155)return time
  return .155+(time-.155)*(d.ripeSeason-.155)/.501
}
// Each reference scene represents one plausible habitat within the native range.
// Dimensions in mm describe the structure in view, including the husk for coconut.
type Route='sucker'|'lift'|'retained'|'palm'|'propagule'|'spear'
type Kind='float'|'twin'|'root'|'nut'|'acorn'|'husk'|'samara'|'wing'|'double'|'grain'|'cotton'|'pod'|'pencil'
type Biome='coast'|'deciduous'|'montane'|'beach'|'boreal'|'river'|'dry'|'island'|'rainforest'|'subtropical'|'eucalypt'|'tidal'
export type Origin={deposited?:'fork'|'cache',biome:Biome,habitat:string,kind:Kind,route:Route,mm:number,width:number,cotyledons:number,description:string,refs:string[][]}
export function origin(biome:Biome,habitat:string,kind:Kind,route:Route,mm:number,width:number,cotyledons:number,description:string,...refs:string[][]):Origin {
  return {biome,habitat,kind,route,mm,width,cotyledons,description,refs}
}

export const hasFlight=(o:Origin)=>o.route!=='sucker'&&!o.deposited
export const isConifer=(family:string)=>['Pinaceae','Cupressaceae','Araucariaceae','Podocarpaceae'].includes(family)

// Dimensionless animation controls. Stiffness and damping control the
// return to equilibrium. Droop is the static tip sag in blade lengths.
export interface FoliageTraits {
  stiffness:number
  damping:number
  droop:number
  torsion:number
  flutter:number
}
export function foliageTraits(form:string,length:number,width:number,family:string):FoliageTraits{
  const traits=(stiffness:number,damping:number,droop:number,torsion:number,flutter:number)=>
    ({stiffness,damping,droop,torsion,flutter})
  if(isConifer(family))return traits(.94,.87,.068,.055,.055)
  if(['fiddle','rubber'].includes(form))return traits(.88,.91,.18,.12,.16)
  if(['marginata','corn','ponytail'].includes(form))return traits(.29,.59,form==='ponytail'?.81:.53,.56,.59)
  if(['dragon','joshua'].includes(form))return traits(.93,.74,.087,.08,.13)
  if(form==='plumeria')return traits(.68,.71,.17,.26,.36)
  if(['traveler','coco'].includes(form))return traits(.78,.86,.25,.18,.12)
  if(family==='Arecaceae')return traits(.46,.62,form==='kentia'?.49:.24,.35,.49)
  if(form==='aspen')return traits(.24,.39,.095,.96,1)
  if(['maple','birch','willow','japanese','weeping','bottlebrush'].includes(form))return traits(.34,.49,.122,.75,.94)
  const mass=Math.min(1,Math.sqrt(length*width)*3)
  return traits(.46+.34*mass,.53+.25*mass,.122,.52-.25*mass,.71-.46*mass)
}
