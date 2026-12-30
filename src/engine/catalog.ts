import type {Habit} from './cultivars.js'
import {alternateRoot} from './rootOrigins.js'
import {enclosedFlowers} from './traits.js'
import {displays} from './reproduction.js'
import {funFacts} from './facts.js'
export type {FunFact} from './facts.js'
import { phenology, fullLeaf, shedsLeaves, flushDelay } from './development.js'
import { origins } from './origins.js'
import { tallo, type Fit } from './allometry.js'

export const modelVersion = '1.1.0'
export const foundations = [
  ['Jucker et al. · Tallo v1.0.0 · CC BY 4.0', 'https://zenodo.org/records/6637599'],
  ['Jucker et al. · Global tree allometry (2022)', 'https://doi.org/10.1111/gcb.16302'],
  ['Barthélémy & Caraglio · Plant architecture (2007)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2802949/'],
  ['Pałubicki et al. · Self-organizing tree models (2009)', 'https://wp.faculty.wmi.amu.edu.pl/Self.html']
]
import {registry, type Form} from './registry.js'
import {foliageTraits} from './traits.js'
export {registry, type Form} from './registry.js'
export type {FoliageTraits} from './traits.js'
export type Evidence = 'measured'|'literature-derived'|'estimated'
export interface Parameter {value:number|string, unit:string, evidence:Evidence, source:string}
function profile({id,scientific,name,form,region,family,leaf,description,values,colors,reference,url,extra,place}:typeof registry[number]) {
  const {point:[label,latitude,longitude],aliases=[],islands=[],houseplant=false,endemic=false,status='native',source=url}=place
  const location={label,latitude,longitude,status,source,approximate:true}
  const foliage=foliageTraits(form,values[8],values[9],family)
  const [height,spread,dbh,base,count,orders,angle,dominance,leafLength,leafWidth] = values
  const survey=tallo[scientific]
  const origin=origins[form]
  const cycle=phenology(form),display=displays[form]
  const seasonal=cycle==='exchange'?[['Brazil nut · Phenology in Roraima','https://doi.org/10.1590/S0104-77602011000100015']]:
    cycle==='temperate'?[['Archetti · Autumn colors','https://www.fs.usda.gov/nrs/pubs/jrnl/2009/nrs_2009_archetti_001.pdf']]:[]
  if(enclosedFlowers(form))seasonal.push(['Kew · Inside a fig','https://www.kew.org/plants/fig'])
  if(form==='larch')seasonal.push(['RHS · European larch','https://www.rhs.org.uk/plants/9835/larix-decidua/details'])
  if(form==='ginkgo')seasonal.push(['Flora of China · Petioles, blades and short shoots','https://www.iplant.cn/foc/pdf/Ginkgo.pdf'])
  const rootOrigin=alternateRoot(form,origin,dbh)
  const refs = [[reference,url],...(extra?[extra]:[]),...origin.refs]
  for(const ref of rootOrigin?.refs??[])if(!refs.some(([,url])=>url===ref[1]))refs.push(ref)
  refs.push(...seasonal,...foundations)
  const params:Record<string,Parameter> = {}
  const item=(key:string,value:number|string,unit:string,evidence:Evidence='estimated',source='Treely · reference specimen')=>{
    params[key]={value,unit,evidence,source}
  }
  item('Foliage cycle',cycle,'','estimated','Treely · seasonal display model')
  if(display){
    const cone=display.bloom==='cone'
    if(!cone){
      item('Flower display',display.bloom,'','estimated',reference)
      item('Display width or length',display.diameter,'m')
      item('Petals, tepals or bracts shown',display.petals,'count')
      item('Bloom colour',display.color,'sRGB')
      item('Peak bloom',.155,'cycle fraction')
    }
    item('Bearing position',display.site,'','estimated',reference)
    if(display.kind!=='none'){
      item(cone?'Cone length':'Fruit length',display.fruitLength,'m')
      item(cone?'Cone width':'Fruit width',display.fruitWidth,'m')
      item('Ripe colour',display.fruitColor,'sRGB')
    }
    item('First reproduction',.55,'development fraction')
  }
  if(form==='mangrove'){
    item('Water depth above bed','0.041–0.215','m')
    item('Anchorage starts',.072,'development fraction')
    item('Dispersal unit','Viviparous propagule','','literature-derived',origin.refs[0][0])
  }
  if(shedsLeaves(form)){
    item('Full leaf',fullLeaf,'cycle fraction')
    item('Leaf expansion','0.022–0.222','foliage phase')
    if(flushDelay(form))item('Leaf delay at bloom',flushDelay(form),'cycle fraction')
    item('Leaf release','0.659–0.842','cycle fraction')
    if(cycle==='exchange')item('Retained canopy',.43,'fraction','estimated','Treely · illustrative partial exchange')
  }
  item('Proportions',survey.bounds?'Tallo calibrated':'Reference-based estimate','','estimated',survey.bounds?foundations[0][0]:reference)
  item('Habitat scene',origin.habitat,'','estimated','Treely · representative site')
  item('Starting structure',origin.kind,'','estimated','Treely · visual approximation')
  item(origin.route==='sucker'?'Bud depth':'Starting length',origin.mm,'mm',form==='oak'?'literature-derived':'estimated',form==='oak'?origin.refs[1][0]:'Treely · nominal size')
  if(rootOrigin)item('Root lifecycle bud depth',rootOrigin.mm,'mm','estimated','Treely · root window')
  item('Width to length',origin.width,'ratio')
  if(origin.route!=='sucker')item('Exposed cotyledons',origin.cotyledons,'count',form==='pine'||form==='sequoia'?'literature-derived':'estimated',
    form==='pine'?origin.refs[1][0]:form==='sequoia'?origin.refs[0][0]:'Treely · seedling study')
  item('Leaf form',leaf,'','literature-derived',reference)
  item('Paired trees',survey.n,'trees','measured',foundations[0][0])
  // Shrink toward a wider, solitary specimen rather than extrapolating stand measurements.
  function blend(key:string,design:number,fit?:Fit) {
    item('Reference '+key,design,'m')
    if (!fit || !survey.bounds) return design
    const h=Math.min(survey.bounds[1],Math.max(survey.bounds[0],height))
    const prediction = Math.exp(fit.intercept)*Math.pow(h,fit.exponent)
    item('Fit height',h,'m','estimated','Tallo · clamped reference height')
    item('Fitted '+key,+prediction.toFixed(3),'m','estimated','Tallo · log-linear regression')
    return +(.7*design+.3*prediction).toFixed(4)
  }
  const width=blend('spread',spread,survey.crown), diameter=blend('diameter',dbh,survey.diameter)
  item('Target height',height,'m')
  item('Target spread',width,'m','estimated',survey.crown?'70% reference + 30% Tallo fit':'Treely · reference specimen')
  item('Target diameter',diameter,'m','estimated',survey.diameter?'70% reference + 30% Tallo fit':'Treely · reference specimen')
  item('Crown base',base,'H')
  item(form==='palm'?'Retained fronds':'Primary buds',count,'')
  item('Branch orders',orders,'')
  item('Primary angle',angle,'°')
  item('Apical dominance',dominance,'0–1')
  item('Foliage length',leafLength,'m')
  item('Foliage width',leafWidth,'m')
  if(form==='ginkgo'){
    item('Usual petiole length','5–8','cm','literature-derived','Flora of China · Ginkgo')
    item('Usual blade width','5–8','cm','literature-derived','Flora of China · Ginkgo')
    item('Leaves per displayed short shoot','4–5','count')
  }
  if(form==='pine'){
    item('Adult needle length','10–18','cm','literature-derived',reference)
    item('Juvenile needle length','1.5–4','cm','literature-derived',reference)
    item('Needles per adult fascicle',2,'needles','literature-derived',reference)
    item('Scaffold inclination','30–60','° above horizontal','literature-derived',reference)
    item('Canopy tilt',.079,'H per crown radius','estimated','Treely · open-grown photographic study')
  }
  return { id,aliases,nativeRegion:region,islands,islandEndemic:endemic,houseplant,location,foliage,scientific,name,form,region,family,leaf,description,funFact:funFacts[form],
    height,width,diameter,base,count,orders,angle,dominance,leafLength,leafWidth,colors,refs,survey,params,origin,rootOrigin,display }
}
export type Species = ReturnType<typeof profile> & {treeVariety?:string,habit?:Habit}
export const catalog:Species[]=registry.map(profile)
export function getSpecies(id:string):Species {
  const p=catalog.find(v=>v.id===id)
  if (!p) throw new RangeError('Unknown species '+id)
  return p
}
