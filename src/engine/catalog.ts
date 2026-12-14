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
export type Form = 'pine'|'ginkgo'|'maple'|'sequoia'|'palm'|'spruce'|'araucaria'|'larch'|'oak'|'birch'|'willow'|'baobab'|'thorn'|'dragon'|'kapok'|'brazil'|'jacaranda'|'gum'|'banyan'|'mangrove'
  |'apple'|'cherry'|'peach'|'pear'|'pomegranate'|'orange'|'olive'|'mango'|'avocado'|'cacao'|'coffee'|'magnolia'|'tulip'|'dogwood'|'horse'|'flamboyant'|'cassia'|'spathodea'|'cypress'|'redwood'
type Values = [height:number, spread:number, dbh:number, crownBase:number, laterals:number, orders:number, angle:number, dominance:number, leafLength:number, leafWidth:number]
export type Evidence = 'measured'|'literature-derived'|'estimated'
export interface Parameter {value:number|string, unit:string, evidence:Evidence, source:string}
function profile(scientific:string, name:string, form:Form, region:string, family:string, leaf:string, description:string,
  values:Values, colors:[string,string,string], reference:string, url:string, extra?:[string,string]) {
  const [height,spread,dbh,base,count,orders,angle,dominance,leafLength,leafWidth] = values
  const survey=tallo[scientific]
  const origin=origins[form]
  const cycle=phenology(form),display=displays[form]
  const seasonal=cycle==='exchange'?[['Brazil nut · Phenology in Roraima','https://doi.org/10.1590/S0104-77602011000100015']]:
    cycle==='temperate'?[['Archetti · Autumn colors','https://www.fs.usda.gov/nrs/pubs/jrnl/2009/nrs_2009_archetti_001.pdf']]:[]
  if(form==='larch')seasonal.push(['RHS · European larch','https://www.rhs.org.uk/plants/9835/larix-decidua/details'])
  if(form==='ginkgo')seasonal.push(['Flora of China · Petioles, blades and short shoots','https://www.iplant.cn/foc/pdf/Ginkgo.pdf'])
  const refs = [[reference,url],...(extra?[extra]:[]),...origin.refs,...seasonal,...foundations]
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
    item(cone?'Cone length':'Fruit length',display.fruitLength,'m')
    item(cone?'Cone width':'Fruit width',display.fruitWidth,'m')
    item('Ripe colour',display.fruitColor,'sRGB')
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
  item('Habitat scene',origin.habitat,'','estimated','Treely · representative site')
  item('Starting structure',origin.kind,'','estimated','Treely · visual approximation')
  item('Starting length',origin.mm,'mm',form==='oak'?'literature-derived':'estimated',form==='oak'?origin.refs[1][0]:'Treely · nominal size')
  item('Width to length',origin.width,'ratio')
  item('Exposed cotyledons',origin.cotyledons,'count',form==='pine'||form==='sequoia'?'literature-derived':'estimated',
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
  return { id:scientific.toLowerCase().replace(' ','-'),scientific,name,form,region,family,leaf,description,funFact:funFacts[form],
    height,width,diameter,base,count,orders,angle,dominance,leafLength,leafWidth,colors,refs,survey,params,origin,display }
}
export type Species = ReturnType<typeof profile>
const conifers='https://www.conifers.org/'
const woods='https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/'
const kew='https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A'
export const catalog = [
  profile('Pinus pinea','Stone pine','pine','Mediterranean Basin','Pinaceae','Paired needles',
    'Short, blue-green juvenile needles give way to longer pairs. Rising scaffold branches spread into a wide umbrella of sunlit shoots.',
    [16,19.8,1.08,.328,13,4,48,.38,.158,.0015],['#875639','#1e382b','#839a48'],
    'The Gymnosperm Database · Pinus pinea',conifers+'pi/Pinus_pinea.php',
    ['EUFORGEN · Italian stone pine','https://www.euforgen.org/fileadmin/templates/euforgen.org/upload/Publications/Technical_guidelines/Technical_guidelines_Pinus_pinea.pdf']),
  profile('Ginkgo biloba','Ginkgo','ginkgo','Eastern China','Ginkgoaceae','Fan-shaped blades',
    'Forking veins spread through the blade. Fans cluster on slow-growing spurs and appear farther apart on extending shoots.',
    [15,10,.6,.19,23,4,41,.78,.115,.078],['#705c48','#55752a','#bdd44e'],
    'Geometric variation in Ginkgo leaves','https://pmc.ncbi.nlm.nih.gov/articles/PMC8611351/',
    ['Ginkgo structure and crown measurements','https://www.mdpi.com/1999-4907/14/9/1809']),
  profile('Acer saccharum','Sugar maple','maple','Eastern North America','Sapindaceae','Opposite, lobed blades',
    'Opposite buds produce paired shoots. Deeply cut lobes and branching palmate veins give each leaf its characteristic outline.',
    [18,14,.67,.19,18,5,51,.53,.132,.137],['#685547','#356034','#a1bf47'],
    'University of Florida · Sugar maple','https://ask.ifas.ufl.edu/publication/ST051'),
  profile('Sequoiadendron giganteum','Giant sequoia','sequoia','Sierra Nevada, California','Cupressaceae','Awl-shaped scales',
    'A broad, fluted base supports a strong central leader. Heavy, upswept limbs carry slender sprays of overlapping pointed leaves.',
    [66,24,5.8,.26,54,4,74,.97,.009,.003],['#924d32','#224437','#79994e'],
    'US Forest Service · Giant sequoia','https://research.fs.usda.gov/feis/species-reviews/seqgig',
    ['Kramer et al. · Redwood branch structure','https://doi.org/10.1093/treephys/tpu011']),
  profile('Cocos nucifera','Coconut palm','palm','Indo-Pacific tropics','Arecaceae','Pinnate fronds',
    'A single growing tip produces a spiral of leaves. Older fronds bend out and down as new spears open at the center.',
    [15,12,.39,.95,28,1,81,1,1.03,.061],['#836649','#396127','#b7c74f'],
    'Kew · Cocos nucifera',kew+'666160-1/general-information',
    ['Dauzat & Eroy · Coconut architecture','https://amapstudio.cirad.fr/_media/dauzat_eroy_1997_light_coconut_eja.pdf']),
  profile('Picea abies','Norway spruce','spruce','Northern & Central Europe','Pinaceae','Radial needles',
    'Layered whorls taper toward a single spire. Lower branches sag beneath curtains of hanging secondary shoots.',
    [23,9,.66,.075,70,4,84,.99,.022,.002],['#684b36','#1f4033','#719553'],
    'The Gymnosperm Database · Norway spruce',conifers+'pi/Picea_abies.php'),
  profile('Araucaria araucana','Monkey puzzle','araucaria','Southern Andes','Araucariaceae','Spiral, triangular scales',
    'Stiff, overlapping leaves armor the branches. Regular tiers of curving limbs rise around an upright stem.',
    [15,11,.82,.32,34,2,88,.94,.048,.023],['#514939','#1d4935','#76984e'],
    'The Gymnosperm Database · Pehuén',conifers+'ar/Araucaria_araucana.php',
    ['Lusk & Le-Quesne · Branch whorls','https://rchn.biologiachile.cl/pdfs/2000/3/Lusk_%26_Le-Quesne_2000.pdf']),
  profile('Larix decidua','European larch','larch','European Alps','Pinaceae','Needle rosettes',
    'Fine, flexible needles form bright rosettes on short shoots. Slender hanging twigs soften the open conical crown.',
    [22,10,.72,.12,52,4,79,.96,.033,.001],['#77563d','#527531','#b1cb51'],
    'The Gymnosperm Database · European larch',conifers+'pi/Larix_decidua.php'),
  profile('Quercus robur','English oak','oak','Europe & Western Asia','Fagaceae','Rounded, lobed blades',
    'A stout bole divides into long, twisting scaffold branches. Blunt lobes flank the midrib of each short-stalked leaf.',
    [18,23,1.36,.155,13,5,58,.32,.112,.071],['#614f3d','#39562b','#94ad40'],
    'Woodland Trust · English oak',woods+'english-oak'),
  profile('Betula pendula','Silver birch','birch','Europe & Northern Asia','Betulaceae','Serrated diamonds',
    'Pale peeling bark and dark lenticels mark the stem. The tips of fine branches hang beneath a loose veil of toothed leaves.',
    [16,9,.42,.21,21,4,47,.81,.061,.042],['#d6cdb5','#53723a','#adcb46'],
    'Woodland Trust · Silver birch',woods+'silver-birch'),
  profile('Salix babylonica','Weeping willow','willow','Northern China','Salicaceae','Narrow lanceolate blades',
    'An ascending framework supports very long pendant branchlets. Narrow leaves alternate down each flexible spray.',
    [12,16,1.04,.18,15,4,49,.42,.117,.017],['#65523a','#667d2d','#c0c857'],
    'University of Florida · Weeping willow','https://ask.ifas.ufl.edu/publication/st576'),
  profile('Adansonia digitata','African baobab','baobab','Sub-Saharan Africa','Malvaceae','Palmately compound',
    'A massive water-storing trunk divides into thick, irregular limbs. Leaflets radiate from a shared petiole.',
    [14,17,4.5,.38,11,4,51,.24,.24,.25],['#92816d','#426330','#a1ba43'],
    'Morphometric diversity in African baobabs','https://pmc.ncbi.nlm.nih.gov/articles/PMC2803429/'),
  profile('Vachellia tortilis','Umbrella thorn','thorn','African savannas & Arabia','Fabaceae','Fine bipinnate leaves',
    'Widely spreading limbs carry level rafts of fine leaflets. The open space beneath the canopy reveals the low forks.',
    [9,17,.65,.22,11,5,62,.26,.061,.04],['#5d4633','#536029','#b4b945'],
    'World Agroforestry · Vachellia tortilis','https://apps.worldagroforestry.org/suitable-tree/node/27386'),
  profile('Dracaena cinnabari','Dragon’s blood tree','dragon','Socotra, Yemen','Asparagaceae','Sword-shaped rosettes',
    'Repeated forks support a dense dome. Elongated, rigid leaves cluster at the tips of the outermost branches.',
    [8,10,.95,.375,5,7,51,.26,.49,.035],['#8a7562','#345641','#9cb54b'],
    'Adolt & Pavliš · Socotran crown development','https://tropicalforestry.cz/wp-content/uploads/2014/02/Age-structure-and-growth-of-Dracaena-cinnabari-populations-on-Socotra_2004_Trees-Structure-and-.pdf'),
  profile('Ceiba pentandra','Kapok','kapok','Tropical Americas & Africa','Malvaceae','Palmate leaflets',
    'Prominent buttresses brace a tall trunk. Horizontal limbs spread in tiers above the forest, bearing clusters of palmate leaves.',
    [36,29,1.95,.48,16,5,69,.61,.29,.31],['#817962','#39623a','#9cbe58'],
    'Kew · Ceiba pentandra',kew+'1166232-2/general-information'),
  profile('Bertholletia excelsa','Brazil nut','brazil','Amazon Basin','Lecythidaceae','Oblong blades',
    'A long, grooved bole carries an elevated crown. Large oblong leaves cluster toward the ends of exposed branches.',
    [34,26,1.65,.54,13,5,52,.57,.29,.11],['#614837','#294b2b','#8ead49'],
    'New York Botanical Garden · Brazil nut','https://sweetgum.nybg.org/science/projects/fg/monograph-details/?irn=28468'),
  profile('Jacaranda mimosifolia','Blue jacaranda','jacaranda','South-central South America','Bignoniaceae','Bipinnate leaves',
    'Arching branches spread into an airy crown. Each compound leaf carries many paired rows of delicate leaflets.',
    [12,14,.62,.22,14,4,51,.45,.34,.2],['#776555','#486835','#aabf49'],
    'SANBI · Jacaranda mimosifolia','https://biodiversityadvisor.sanbi.org/search/detail/352061a0-edb2-43c9-b5b9-ed053ce81552'),
  profile('Eucalyptus globulus','Tasmanian blue gum','gum','Southeastern Australia','Myrtaceae','Sickle-shaped blades',
    'Young opposite leaves are pale and rounded. Later shoots carry long, alternating, pendant blades above a peeling stem.',
    [31,17,1.13,.31,16,5,43,.75,.204,.037],['#b2a087','#416659','#97b990'],
    'Ontogenetic differences in blue gum','https://doi.org/10.2307/2656937'),
  profile('Ficus benghalensis','Indian banyan','banyan','Indian subcontinent','Moraceae','Leathery oval blades',
    'A broad crown extends on long horizontal branches. Descending aerial roots thicken into supporting pillars.',
    [15,34,1.82,.18,16,5,69,.3,.2,.126],['#97816b','#2c512c','#86ad42'],
    'World Flora Online · Ficus benghalensis','https://www.worldfloraonline.org/taxon/wfo-0000687501'),
  profile('Rhizophora mangle','Red mangrove','mangrove','Tropical Atlantic & Eastern Pacific','Rhizophoraceae','Opposite oval blades',
    'Arching stilt roots emerge from the lower stem. Glossy, paired leaves sit on a low, densely branched canopy.',
    [7,8,.32,.29,13,4,53,.56,.115,.054],['#754835','#33542c','#9fb442'],
    'Mangrove architecture and morphology','https://www.sciencedirect.com/science/article/pii/S0272771405002209'),
  profile('Malus domestica','Apple','apple','Central Asia','Rosaceae','Toothed ovate leaves',
    'A spreading crown carries pink buds and five pale petals on fruiting spurs. Rounded pomes ripen on short stalks.',
    [7,8,0.32,0.23,17,4,59,0.45,0.093,0.054],['#6b4836','#35552b','#98bb51'],
    'NC State Extension · Malus domestica','https://plants.ces.ncsu.edu/plants/malus-domestica/'),
  profile('Prunus avium','Sweet cherry','cherry','Europe & Western Asia','Rosaceae','Serrated ovate leaves',
    'Upright scaffolds open outwards. White flowers form in clusters and give way to red, stalked drupes.',
    [16,12,0.52,0.25,19,5,49,0.69,0.119,0.065],['#793d32','#315421','#a0bb4b'],
    'NC State Extension · Prunus avium','https://plants.ces.ncsu.edu/plants/prunus-avium/'),
  profile('Prunus persica','Peach','peach','China','Rosaceae','Lanceolate serrated leaves',
    'Long narrow leaves follow pink flowers along the shoots. Each fuzzy drupe encloses a deeply pitted stone.',
    [5,6,0.23,0.21,14,4,64,0.34,0.142,0.033],['#73503d','#36532c','#91b958'],
    'NC State Extension · Prunus persica','https://plants.ces.ncsu.edu/plants/prunus-persica/'),
  profile('Pyrus communis','European pear','pear','Europe & Western Asia','Rosaceae','Glossy ovate leaves',
    'Ascending limbs give the crown a pyramidal outline. White blossoms precede narrow-necked pomes.',
    [12,8,0.43,0.24,18,5,38,0.84,0.081,0.048],['#594139','#274a2d','#93b142'],
    'NC State Extension · Pyrus communis','https://plants.ces.ncsu.edu/plants/pyrus-communis/'),
  profile('Punica granatum','Pomegranate','pomegranate','Western & Central Asia','Lythraceae','Opposite oblong leaves',
    'Low, spreading branches carry bright, crinkled scarlet flowers. A persistent calyx crowns the leathery fruit.',
    [4.6,5,0.16,0.18,16,4,61,0.35,0.058,0.021],['#91604a','#315831','#aabb43'],
    'NC State Extension · Punica granatum','https://plants.ces.ncsu.edu/plants/punica-granatum/'),
  profile('Citrus sinensis','Sweet orange','orange','Southern China & Southeast Asia','Rutaceae','Elliptic blades with winged petioles',
    'A compact evergreen canopy bears fragrant white blossoms. Round fruit ripen from green to orange.',
    [7.5,7,0.27,0.19,17,4,57,0.54,0.115,0.051],['#7c624b','#1f4925','#7ba638'],
    'NC State Extension · Citrus sinensis','https://plants.ces.ncsu.edu/plants/citrus-x-sinensis/'),
  profile('Olea europaea','Olive','olive','Mediterranean Basin','Oleaceae','Opposite silvery lanceolate leaves',
    'A stout, irregular trunk supports many short branches. Small cream flowers and dark drupes sit among narrow evergreen leaves.',
    [7,9,0.61,0.22,18,4,63,0.41,0.062,0.015],['#81664a','#49593b','#b0b984'],
    'NC State Extension · Olea europaea','https://plants.ces.ncsu.edu/plants/olea-europaea/'),
  profile('Mangifera indica','Mango','mango','South Asia','Anacardiaceae','Leathery lanceolate leaves',
    'Broad terminal sprays of tiny flowers form above long, leathery leaves. Heavy drupes hang from slender stalks.',
    [18,18,0.74,0.25,20,5,58,0.56,0.232,0.064],['#6b4c36','#184125','#89ac50'],
    'NParks Flora & Fauna Web · Mangifera indica','https://www.nparks.gov.sg/florafaunaweb/flora/3/0/3013'),
  profile('Persea americana','Avocado','avocado','Mexico & Central America','Lauraceae','Alternate elliptical leaves',
    'A branching evergreen crown carries yellow-green flower sprays. The green fruit has a single large seed.',
    [14,12,0.49,0.27,18,5,48,0.63,0.174,0.075],['#584331','#24502d','#89b547'],
    'NC State Extension · Persea americana','https://plants.ces.ncsu.edu/plants/persea-americana/'),
  profile('Theobroma cacao','Cacao','cacao','Tropical America','Malvaceae','Large tapering oval leaves',
    'Small flowers emerge directly from older wood. Ridged pods develop on the trunk below a spreading crown.',
    [6,5,0.21,0.39,15,4,68,0.41,0.258,0.092],['#775040','#234c26','#93b349'],
    'Royal Botanic Gardens, Kew · Theobroma cacao','https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A320783-2/general-information'),
  profile('Coffea arabica','Arabica coffee','coffee','East Africa','Rubiaceae','Opposite wavy-edged leaves',
    'Paired lateral branches form tiers. White flowers cluster in the leaf axils and develop into red coffee cherries.',
    [4,3.6,0.112,0.16,22,4,76,0.84,0.132,0.054],['#83644f','#164323','#74a543'],
    'NC State Extension · Coffea arabica','https://plants.ces.ncsu.edu/plants/coffea-arabica/'),
  profile('Magnolia grandiflora','Southern magnolia','magnolia','Southeastern North America','Magnoliaceae','Thick glossy elliptical leaves',
    'Large ivory flowers open at the tips of stout shoots. Conelike clusters of follicles expose red seeds.',
    [21,13,0.68,0.15,21,5,52,0.75,0.199,0.081],['#725844','#183f26','#7d983d'],
    'NC State Extension · Magnolia grandiflora','https://plants.ces.ncsu.edu/plants/magnolia-grandiflora/'),
  profile('Liriodendron tulipifera','Tulip tree','tulip','Eastern North America','Magnoliaceae','Four lobes and a notched apex',
    'A straight leader rises through a high crown. Upright yellow-green cups develop into cones of winged fruits.',
    [31,16,1.03,0.39,21,5,41,0.89,0.149,0.162],['#76634d','#37592e','#b0be4d'],
    'NC State Extension · Liriodendron tulipifera','https://plants.ces.ncsu.edu/plants/liriodendron-tulipifera/'),
  profile('Cornus florida','Flowering dogwood','dogwood','Eastern North America','Cornaceae','Opposite leaves with arching veins',
    'Horizontal tiers support clusters of small flowers framed by four notched bracts. The red fruits are drupes.',
    [7,8,0.26,0.24,16,4,72,0.43,0.113,0.058],['#655143','#31502a','#a9b54b'],
    'NC State Extension · Cornus florida','https://plants.ces.ncsu.edu/plants/cornus-florida/'),
  profile('Aesculus hippocastanum','Horse chestnut','horse','Balkan Peninsula','Sapindaceae','Palmate clusters of seven leaflets',
    'Thick ascending branches bear large palmate leaves and upright white flower panicles. Green capsules enclose glossy brown seeds.',
    [22,18,0.91,0.23,20,5,54,0.63,0.289,0.311],['#685241','#2b5121','#97b543'],
    'NC State Extension · Aesculus hippocastanum','https://plants.ces.ncsu.edu/plants/aesculus-hippocastanum/'),
  profile('Delonix regia','Royal poinciana','flamboyant','Madagascar','Fabaceae','Bipinnate fernlike leaves',
    'Low radiating boughs form a broad parasol. Clusters of scarlet flowers give way to long flattened woody pods.',
    [11,17,0.68,0.25,18,5,71,0.34,0.37,0.202],['#836752','#315926','#9bbb47'],
    'NParks Flora & Fauna Web · Delonix regia','https://www.nparks.gov.sg/florafaunaweb/flora/2/8/2838'),
  profile('Cassia fistula','Golden shower tree','cassia','South & Southeast Asia','Fabaceae','Even-pinnate leaves',
    'Long pendulous racemes of yellow flowers hang below the branches. Dark cylindrical pods follow.',
    [12,10,0.46,0.29,17,4,56,0.52,0.315,0.148],['#765337','#386020','#a7bc47'],
    'NParks Flora & Fauna Web · Cassia fistula','https://www.nparks.gov.sg/florafaunaweb/flora/2/7/2787'),
  profile('Spathodea campanulata','African tulip tree','spathodea','Tropical Africa','Bignoniaceae','Opposite odd-pinnate leaves',
    'Tall spreading limbs carry terminal clusters of orange-red trumpets. Upright capsules open to release winged seeds.',
    [19,14,0.71,0.32,18,5,49,0.71,0.376,0.182],['#816853','#26542a','#93b539'],
    'NParks Flora & Fauna Web · Spathodea campanulata','https://www.nparks.gov.sg/florafaunaweb/flora/3/1/3132'),
  profile('Taxodium distichum','Bald cypress','cypress','Southeastern North America','Cupressaceae','Two-ranked deciduous needles',
    'A fluted, buttressed base supports a tapering leader. Feathery shoots turn russet before falling. Rounded cones break apart at maturity.',
    [26,12,1.05,0.22,48,4,81,0.94,0.021,0.002],['#8c5137','#3d5a2b','#b1bd58'],
    'NC State Extension · Taxodium distichum','https://plants.ces.ncsu.edu/plants/taxodium-distichum/'),
  profile('Sequoia sempervirens','Coast redwood','redwood','Pacific coast of North America','Cupressaceae','Flat evergreen needles',
    'A massive straight trunk rises to a narrow, high crown. Flattened sprays bear short woody cones.',
    [65,16,3.3,0.34,56,4,83,0.98,0.023,0.0026],['#a5472b','#204432','#719a54'],
    'NC State Extension · Sequoia sempervirens','https://plants.ces.ncsu.edu/plants/sequoia-sempervirens/')
]
export function getSpecies(id:string):Species {
  const p=catalog.find(v=>v.id===id)
  if (!p) throw new RangeError('Unknown species '+id)
  return p
}
