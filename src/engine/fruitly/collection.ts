import type {Form} from '../registry.js'
import type {Profile} from './profiles.js'

// Attachment follows the species, independent of the scale profile or how
// the mature cone comes apart.
export const coneDirection:Partial<Record<Form,'upright'|'pendent'>>={
  cedrusDeodara:'upright',abiesAlba:'upright',abiesBalsamea:'upright',
  abiesProcera:'upright',abiesConcolor:'upright',piceaPungens:'pendent',pinusStrobus:'pendent'
}

// Keep the opening of the fruit separate from the fate of its seed. A dry
// pod may separate on the twig, travel intact, or be eaten after landing.
type Dispersal='tree'|'ground'|'whole'|'split'|'gnaw'|'valves'|'burst'|'axis'|'scales'
type Trait=Pick<Profile,'anatomy'|'shape'|'surface'|'seeds'|'days'|'retain'|'structure'|'valves'> & {
  fate:Dispersal
  flesh:string
  cue?:string
}
type Details=Pick<Trait,'cue'|'structure'|'valves'>
// These are illustration parameters, including the number of seed seats in
// dense structures. The last two numbers model growth and retention in days.
const fruit=(anatomy:Trait['anatomy'],shape:Trait['shape'],surface:Trait['surface'],fate:Dispersal,
  seeds:number,days:number,retain:number,flesh:string,details:Details={}):Trait=>
  ({anatomy,shape,surface,fate,seeds,days,retain,flesh,...details})
const acorn=(days:number,shape:Trait['shape']='nut')=>fruit('nut',shape,'wax','whole',1,days,21,'#f6d897')
const samara=(days:number,structure?:Form)=>fruit('wing',structure==='elm'?'plate':'wing','silk','whole',1,days,24,'#deb67f',{structure})
const cone=(seeds:number,days:number,retain:number,structure?:Form,round=false,fallsApart=false)=>
  fruit('cone',round?'round':'cone','scales',fallsApart?'axis':'scales',seeds,days,retain,'#ca975e',{structure})
const gum=(seeds:number,days:number,valves:number)=>fruit('capsule','nut','wood','valves',seeds,days,302,'#c48e57',{valves})
const floss=(structure:'willow'|'aspen'|'kapok',n:number,days:number)=>fruit('capsule','spindle','silk','valves',n,days,11,'#fffce4',{structure})

// structure selects a shared organ construction, never a second identity.
// Weather, attachments, seeded draws and export keys remain species-specific.
export const fruitTraits:Partial<Record<Form,Trait>>={
  // 01 · Orchard pilot
  prunusArmeniaca:fruit('stone','seam','velvet','ground',1,90,9,'#ffb64c',{cue:'A fine seam runs from the stalk to the tip. Two cheeks of orange flesh surround one hard stone.'}),
  prunusDomestica:fruit('stone','seam','wax','ground',1,124,11,'#eec452',{cue:'A thin waxy bloom covers the skin. A longitudinal groove follows one edge of the stone.'}),
  prunusCerasus:fruit('stone','round','wax','tree',1,63,8,'#ffb586',{cue:'A slender stem meets the depression above a single round pit.'}),
  pyrusPyrifolia:fruit('pome','round','grain','ground',8,144,15,'#fff5ce',{cue:'The round, speckled pome has a central core with five chambers.'}),
  cydoniaOblonga:fruit('pome','pear','velvet','ground',10,161,25,'#ffedbc',{cue:'Five central chambers hold rows of dark pips. The cutaway shows two representative pips per chamber.'}),
  diospyrosVirginiana:fruit('berry','round','wax','ground',6,155,48,'#e98a39',{structure:'persimmon',cue:'Four persistent calyx lobes sit above the softening flesh and flat brown seeds.'}),
  juglansRegia:fruit('husk','oval','grain','valves',1,151,18,'#d3b76e',{valves:2,cue:'The green hull cracks open. A raised seam runs around the hard shell protecting the folded kernel.'}),
  caryaIllinoinensis:fruit('husk','oval','grain','valves',1,181,26,'#ad783d',{valves:4,cue:'Four shuck segments separate from the tip and curl away from a tapering, thin-shelled nut.'}),

  // 02 · Temperate fruit
  prunusSalicina:fruit('stone','seam','wax','ground',1,100,12,'#ffce5e'),
  eriobotryaJaponica:fruit('pome','oval','velvet','ground',3,135,10,'#ffc965',{cue:'A persistent flower end marks the base of a pome with a few large, smooth brown seeds.'}),
  ziziphusJujuba:fruit('stone','oval','wax','ground',1,137,27,'#ffefc3'),
  asiminaTriloba:fruit('berry','oval','grain','ground',9,147,8,'#ffcf63',{cue:'Two rows of broad, glossy seeds lie in soft yellow pulp beneath a thin green skin.'}),
  cornusMas:fruit('stone','oval','wax','tree',1,164,16,'#bb382e'),
  morusAlba:fruit('multiple','oval','pebbles','tree',36,51,5,'#f6debe'),
  morusRubra:fruit('multiple','oval','pebbles','tree',42,56,7,'#9a3351'),
  amelanchierArborea:fruit('pome','round','wax','tree',6,55,6,'#cc7179',{cue:'A miniature pome retains a five-pointed calyx at its tip.'}),

  // 03 · Nuts
  prunusAmygdalus:fruit('husk','seam','velvet','valves',1,175,33,'#cead85',{valves:2,cue:'The fuzzy hull separates along a seam, exposing a pitted shell around one edible seed.'}),
  pistaciaVera:fruit('husk','oval','grain','split',1,147,13,'#dec68c',{cue:'A thin fleshy hull covers the pale shell and a green kernel. This study follows a split shell.'}),
  juglansNigra:fruit('husk','round','grain','gnaw',1,159,21,'#a39453',{cue:'The thick husk remains around the dark, deeply ridged shell when the fruit falls.'}),
  caryaOvata:fruit('husk','round','grain','valves',1,152,24,'#cfac6a',{valves:4,cue:'Four thick husk sections peel back around a pale, ridged nut.'}),
  caryaLaciniosa:fruit('husk','oval','grain','valves',1,164,25,'#c19962',{valves:4,cue:'A four-part husk surrounds a large, thick-shelled nut.'}),
  castaneaMollissima:fruit('husk','round','spines','valves',3,118,12,'#e5bc76',{structure:'chestnut'}),
  castaneaCrenata:fruit('husk','round','spines','valves',3,128,15,'#e2c68f',{structure:'chestnut'}),
  corylusColurna:fruit('husk','oval','fibre','valves',3,151,27,'#be8f59',{valves:9,cue:'Narrow, divided bracts surround the hard nut. A pale scar marks its base.'}),

  // 04 · Citrus and relatives
  citrusLimon:fruit('citrus','oval','pebbles','ground',6,194,37,'#ffed96'),
  citrusMaxima:fruit('citrus','round','pebbles','ground',9,219,40,'#ffe4a8',{cue:'Thick white pith surrounds large segments packed with elongated juice sacs.'}),
  citrusReticulata:fruit('citrus','round','pebbles','ground',5,213,35,'#ff9420'),
  citrusMedica:fruit('citrus','oval','pebbles','ground',7,191,33,'#f8e8a1',{cue:'The broad layer of white pith occupies much of the section, leaving a small segmented center.'}),
  citrusAurantiifolia:fruit('citrus','round','pebbles','ground',7,141,15,'#deee8d'),
  citrusAustralasica:fruit('citrus','oval','pebbles','ground',4,161,17,'#b3d581',{cue:'The long, narrow rind surrounds small round juice vesicles.'}),
  aegleMarmelos:fruit('berry','round','wood','ground',32,324,41,'#dd9439'),
  limoniaAcidissima:fruit('berry','round','wood','ground',38,222,38,'#975430'),

  // 05 · Tropical Asia
  dimocarpusLongan:fruit('aril','round','grain','tree',1,132,11,'#fff8db'),
  garciniaMangostana:fruit('aril','round','grain','ground',6,115,10,'#fff8ea',{cue:'Beneath a thick purple rind, white lobes surround the center. Only some lobes develop large seeds.'}),
  lansiumDomesticum:fruit('aril','oval','grain','tree',5,144,9,'#fff6dc'),
  nepheliumRamboutanAke:fruit('aril','oval','pebbles','tree',1,115,7,'#fff7d5'),
  sandoricumKoetjape:fruit('aril','round','velvet','ground',4,139,12,'#fff8de'),
  syzygiumJambos:fruit('berry','round','wax','tree',2,89,8,'#f8eeba'),
  syzygiumCumini:fruit('berry','oval','wax','tree',1,78,7,'#783962'),
  syzygiumSamarangense:fruit('berry','pear','wax','tree',1,61,7,'#ffedd9'),

  // 06 · Guavas and sapotes
  psidiumGuajava:fruit('berry','round','grain','ground',59,133,9,'#e99578'),
  accaSellowiana:fruit('berry','oval','grain','ground',42,167,8,'#f8df98'),
  manilkaraZapota:fruit('berry','oval','grain','ground',5,205,15,'#b36e3b'),
  pouteriaSapota:fruit('berry','oval','grain','ground',1,452,27,'#e17238'),
  chrysophyllumCainito:fruit('berry','round','wax','ground',8,159,18,'#ecdaeb',{cue:'A cross section reveals the radiating seed chambers that give star apple its name.'}),
  diospyrosNigra:fruit('berry','round','wax','ground',5,203,12,'#64321e',{structure:'persimmon'}),
  lucumaCampechiana:fruit('berry','heart','wax','ground',3,164,18,'#f6b331'),
  lucumaBifera:fruit('berry','oval','grain','ground',2,242,12,'#e49335'),

  // 07 · Tropical America
  annonaCherimola:fruit('syncarp','heart','pebbles','ground',28,186,10,'#fff8df'),
  annonaMuricata:fruit('syncarp','oval','spines','ground',54,159,10,'#fffaef'),
  annonaSquamosa:fruit('syncarp','heart','pebbles','ground',32,127,7,'#fff4d8'),
  annonaGlabra:fruit('syncarp','oval','grain','ground',42,128,18,'#f5bb67'),
  ingaEdulis:fruit('pods','beaded','fibre','ground',14,126,22,'#fffae0',{cue:'A long green pod holds a row of dark seeds wrapped in soft white pulp.'}),
  theobromaGrandiflorum:fruit('beans','oval','velvet','ground',35,162,12,'#fff4c9'),
  eugeniaUniflora:fruit('berry','ribbed','wax','tree',1,32,4,'#ec6736'),
  spondiasMombin:fruit('stone','oval','wax','ground',1,132,10,'#ed993a'),

  // 08 · Africa and the Mediterranean
  sideroxylonSpinosum:fruit('stone','oval','grain','ground',1,382,43,'#d9ab4f'),
  irvingiaGabonensis:fruit('stone','oval','wax','ground',1,125,10,'#efae42',{structure:'mango'}),
  dacryodesEdulis:fruit('stone','oval','wax','tree',1,147,18,'#b3ca67'),
  gambeyaAlbida:fruit('berry','round','grain','ground',5,182,16,'#e59742'),
  diospyrosMespiliformis:fruit('berry','round','wax','ground',5,160,31,'#cb9a48',{structure:'persimmon'}),
  balanitesAegyptiaca:fruit('stone','oval','grain','ground',1,212,53,'#936036'),
  ceratoniaSiliqua:fruit('pods','flat','grain','ground',11,308,33,'#88401f'),
  treculiaAfricana:fruit('multiple','round','pebbles','ground',68,159,22,'#ffe4ad'),

  // 09 · Palms
  phoenixDactylifera:fruit('stone','oval','wax','ground',1,192,20,'#ce8338',{cue:'One long seed with a deep longitudinal furrow runs through the center of the date.'}),
  phoenixCanariensis:fruit('stone','oval','wax','tree',1,184,32,'#e5a649'),
  elaeisGuineensis:fruit('stone','oval','fibre','ground',1,165,19,'#dd7820'),
  bactrisGasipaes:fruit('stone','oval','grain','ground',1,126,14,'#ed9439'),
  euterpeOleracea:fruit('stone','round','wax','tree',1,174,9,'#683343'),
  arengaPinnata:fruit('berry','round','grain','ground',3,365,38,'#efd490'),
  borassusFlabellifer:fruit('berry','round','fibre','ground',3,180,21,'#f6a42b'),
  jubaeaChilensis:fruit('stone','round','fibre','ground',1,219,34,'#e8bd64'),

  // 10 · Productive trees
  laurusNobilis:fruit('stone','oval','wax','tree',1,161,34,'#b0a747'),
  camphoraOfficinarum:fruit('stone','round','wax','tree',1,159,43,'#aaa455'),
  canangaOdorata:fruit('berry','oval','wax','tree',7,99,15,'#bee688'),
  moringaOleifera:fruit('capsule','tube','fibre','valves',17,92,41,'#bf965c',{valves:3}),
  pimentaDioica:fruit('berry','round','grain','tree',2,122,12,'#995435'),
  canariumOvatum:fruit('stone','oval','wax','ground',1,314,27,'#bd986c'),
  azadirachtaIndica:fruit('stone','oval','wax','tree',1,83,7,'#f4da79'),
  coffeaCanephora:fruit('coffee','seam','wax','tree',2,283,29,'#efb36d'),

  // 11 · North American oaks. Red oak group acorns develop across two growing seasons.
  quercusAlba:acorn(151,'oval'),
  quercusRubra:acorn(512),
  quercusVelutina:acorn(509,'round'),
  quercusMacrocarpa:acorn(157),
  quercusPalustris:acorn(501,'round'),
  quercusBicolor:acorn(151,'oval'),
  quercusMuehlenbergii:acorn(145),
  quercusPhellos:acorn(506,'round'),

  // 12 · North American samaras and catkins
  acerRubrum:samara(37,'maple'),
  acerSaccharinum:samara(42,'maple'),
  acerNegundo:samara(150,'maple'),
  acerPensylvanicum:samara(123,'maple'),
  betulaNigra:fruit('aggregate','spindle','silk','axis',28,38,13,'#d3a05d',{structure:'birch'}),
  betulaAlleghaniensis:fruit('aggregate','spindle','silk','axis',32,140,92,'#c6985d',{structure:'birch'}),
  carpinusCaroliniana:samara(140,'hornbeam'),
  ostryaVirginiana:fruit('wing','oval','silk','whole',1,129,24,'#ddac6c',{cue:'A papery bladder encloses a single small nutlet.'}),

  // 13 · Eastern woodland
  cercisCanadensis:fruit('pods','flat','wood','valves',7,140,81,'#af7343'),
  celtisOccidentalis:fruit('stone','round','grain','tree',1,153,94,'#ad7c46'),
  gleditsiaTriacanthos:fruit('pods','flat','fibre','ground',16,141,77,'#a76439'),
  gymnocladusDioicus:fruit('pods','flat','wood','whole',5,159,126,'#987741'),
  catalpaSpeciosa:fruit('capsule','tube','wood','valves',27,129,93,'#ab7147',{valves:2}),
  tiliaAmericana:samara(92,'lime'),
  nyssaSylvatica:fruit('stone','oval','wax','tree',1,130,17,'#a95a5a'),
  sassafrasAlbidum:fruit('stone','oval','wax','tree',1,112,11,'#e5bf6b'),

  // 14 · Riparian forests
  populusDeltoides:floss('aspen',15,47),
  salixNigra:floss('willow',14,24),
  fraxinusPennsylvanica:samara(149),
  fraxinusAmericana:samara(164),
  alnusRubra:fruit('aggregate','oval','wood','scales',28,156,96,'#b0794d'),
  prunusSerotina:fruit('stone','round','wax','tree',1,103,10,'#812542'),
  ilexOpaca:fruit('berry','round','wax','tree',4,193,83,'#e2a33e',{cue:'The scarlet fruit contains several small hard stones.'}),
  aesculusGlabra:fruit('husk','round','spines','split',1,126,14,'#403023',{structure:'horse'}),

  // 15 · Western North America
  quercusLobata:acorn(153,'oval'),
  quercusAgrifolia:acorn(159,'taper'),
  quercusKelloggii:acorn(515,'oval'),
  quercusGarryana:acorn(147,'oval'),
  arbutusMenziesii:fruit('berry','round','pebbles','tree',24,162,67,'#e27d3e'),
  umbellulariaCalifornica:fruit('stone','oval','wax','ground',1,219,12,'#bdbd73'),
  aesculusCalifornica:fruit('husk','pear','grain','split',1,148,22,'#553523',{structure:'horse',cue:'A smooth, pear-shaped capsule holds one to three glossy brown seeds. A pale scar marks each seed.'}),
  quercusChrysolepis:acorn(516),

  // 16–17 · European broadleaves
  fagusSylvatica:fruit('husk','taper','spines','valves',2,138,12,'#f4d4a6',{structure:'beech'}),
  quercusPetraea:acorn(145),
  quercusIlex:acorn(170,'oval'),
  quercusPubescens:acorn(151),
  tiliaPlatyphyllos:samara(106,'lime'),
  fraxinusExcelsior:samara(155),
  ulmusGlabra:samara(41,'elm'),
  alnusGlutinosa:fruit('aggregate','oval','wood','scales',32,161,111,'#a57454'),
  acerPlatanoides:samara(153,'maple'),
  acerCampestre:samara(137,'maple'),
  acerPseudoplatanus:samara(142,'maple'),
  populusTremula:floss('aspen',14,40),
  populusNigra:floss('aspen',16,42),
  salixAlba:floss('willow',18,29),
  sorbusAucuparia:fruit('pome','round','wax','tree',4,112,81,'#e59545',{cue:'Small round pomes hang in clusters and retain a star-shaped calyx.'}),
  malusSylvestris:fruit('pome','round','wax','ground',7,147,34,'#ffeab4',{cue:'Five seed chambers sit inside a small spherical pome.'}),

  // 18–19 · East Asian shade and flowering trees
  cercidiphyllumJaponicum:fruit('pods','hook','wood','valves',14,171,71,'#ab733f',{structure:'bottle'}),
  zelkovaSerrata:fruit('stone','plate','grain','whole',1,151,17,'#caa175'),
  ulmusParvifolia:samara(49,'elm'),
  cornusKousa:fruit('multiple','round','pebbles','ground',17,121,13,'#edac56'),
  pistaciaChinensis:fruit('stone','round','wax','tree',1,150,45,'#99af54'),
  styphnolobiumJaponicum:fruit('pods','beaded','grain','whole',6,115,85,'#c1aa51'),
  paulowniaTomentosa:fruit('capsule','heart','wood','valves',26,146,73,'#b18d6d',{valves:2}),
  liriodendronChinense:fruit('aggregate','cone','silk','axis',36,154,68,'#d8ad56',{structure:'tulip'}),
  cercisChinensis:fruit('pods','flat','grain','valves',8,139,54,'#a87844'),
  lagerstroemiaIndica:fruit('capsule','round','wood','valves',21,90,118,'#d7ab70',{valves:6}),
  styraxJaponicus:fruit('stone','oval','grain','whole',1,125,25,'#c7ae77'),
  stewartiaPseudocamellia:fruit('capsule','taper','wood','valves',9,111,62,'#af874c',{valves:5}),
  prunusMume:fruit('stone','seam','velvet','ground',1,119,9,'#edcd68'),
  magnoliaStellata:fruit('aggregate','cone','grain','scales',18,165,19,'#ff845a',{structure:'magnolia'}),
  camelliaJaponica:fruit('capsule','round','wood','valves',3,208,31,'#b38252',{valves:3}),
  magnoliaKobus:fruit('aggregate','cone','grain','scales',22,161,23,'#f3885d',{structure:'magnolia'}),

  // 20 · Pine cones
  pinusStrobus:cone(52,488,44,'spruce'),
  pinusPonderosa:cone(47,501,68,'pine'),
  pinusLambertiana:cone(84,496,56,'pine'),
  pinusContorta:cone(34,491,197,'pine'),
  pinusTaeda:cone(48,534,64,'pine'),
  pinusPalustris:cone(64,548,48,'pine'),
  pinusBanksiana:cone(30,487,216,'pine'),
  pinusRadiata:cone(43,514,194,'pine'),

  // 21 · Fir scales leave their axes, spruce and hemlock scales open in place.
  abiesBalsamea:cone(48,119,29,'spruce',false,true),
  abiesProcera:cone(66,136,21,'douglas',false,true),
  abiesConcolor:cone(50,132,21,'spruce',false,true),
  piceaSitchensis:cone(51,146,84,'spruce'),
  piceaGlauca:cone(43,125,38,'spruce'),
  piceaPungens:cone(48,139,101,'spruce'),
  tsugaCanadensis:cone(22,144,83,'spruce'),
  larixOccidentalis:cone(28,121,182,'larch'),

  // 22 · European and Asian conifers
  pinusSylvestris:cone(41,496,173,'pine'),
  pinusPinaster:cone(55,552,139,'pine'),
  abiesAlba:cone(54,138,26,'spruce',false,true),
  cedrusDeodara:cone(49,397,67,'lebanon',false,true),
  chamaecyparisObtusa:cone(10,169,86,'cypress',true),
  cupressusSempervirens:cone(12,518,135,'cypress',true),
  cryptomeriaJaponica:cone(25,175,124,'cypress',true),
  pinusWallichiana:cone(64,507,86,'pine'),

  // 23 · African rainforests
  khayaIvorensis:fruit('capsule','round','wood','valves',19,206,36,'#b58155',{valves:5}),
  miliciaExcelsa:fruit('multiple','oval','pebbles','tree',41,82,11,'#c8c76d'),
  pericopsisElata:fruit('pods','flat','wood','whole',2,213,66,'#bf9749'),
  entandrophragmaCylindricum:fruit('capsule','spindle','wood','valves',20,212,54,'#b46b4d',{valves:5}),
  pterocarpusSoyauxii:samara(152,'elm'),
  lovoaTrichilioides:fruit('capsule','oval','wood','valves',13,180,43,'#b6926f',{valves:4}),
  pentaclethraMacrophylla:fruit('pods','flat','wood','burst',7,210,36,'#936b34'),
  triplochitonScleroxylon:samara(121),

  // 24 · Arid habitats
  adansoniaZa:fruit('capsule','oval','velvet','ground',28,201,79,'#fff8de',{structure:'baobab'}),
  senegaliaSenegal:fruit('pods','flat','fibre','valves',5,132,73,'#bb8154'),
  vachelliaErioloba:fruit('pods','hook','velvet','ground',11,177,106,'#a4744d'),
  vachelliaDrepanolobium:fruit('pods','flat','fibre','valves',6,126,68,'#a47147'),
  combretumImberbe:fruit('wing','plate','silk','whole',1,152,50,'#c89247',{cue:'Four thin wings radiate from the fruit around a single seed.'}),
  dalbergiaMelanoxylon:fruit('pods','flat','silk','whole',2,126,58,'#ae705e'),
  trichiliaEmetica:fruit('capsule','round','grain','valves',6,125,20,'#cf693c',{valves:3}),
  aloidendronDichotomum:fruit('capsule','oval','wood','valves',15,89,58,'#bd9165',{valves:3}),

  // 25 · South Asia
  tectonaGrandis:fruit('stone','round','grain','whole',1,161,67,'#ad784d'),
  shoreaRobusta:fruit('wing','wing','silk','whole',1,62,8,'#bc9954',{cue:'Three long wings and two shorter ones surround the nut.'}),
  dalbergiaSissoo:fruit('pods','flat','silk','whole',3,177,96,'#b8834c'),
  madhucaLongifolia:fruit('berry','oval','wax','ground',2,92,12,'#dbbb5f'),
  ficusReligiosa:fruit('fig','round','wax','tree',56,54,11,'#bd5245'),
  ficusRacemosa:fruit('fig','round','grain','tree',62,59,8,'#dd564b'),
  neolamarckiaCadamba:fruit('multiple','round','pebbles','ground',72,95,12,'#f6be52'),
  phyllanthusEmblica:fruit('stone','ribbed','wax','ground',1,186,31,'#dce176'),

  // 26 · Tropical American forests
  swieteniaMacrophylla:fruit('capsule','oval','wood','valves',37,309,39,'#ab6f43',{valves:5}),
  cedrelaOdorata:fruit('capsule','oval','wood','valves',24,238,52,'#aa7a49',{valves:5}),
  ochromaPyramidale:floss('kapok',32,112),
  swieteniaMahagoni:fruit('capsule','oval','wood','valves',26,274,51,'#c59167',{valves:5}),
  burseraSimaruba:fruit('capsule','oval','grain','valves',1,271,27,'#bf544b',{valves:3}),
  guaiacumOfficinale:fruit('capsule','heart','grain','valves',2,108,14,'#bb5636',{valves:2}),
  dipteryxOdorata:fruit('stone','oval','grain','ground',1,192,19,'#a87344'),
  hymenaeaCourbaril:fruit('pods','oval','wood','ground',4,255,44,'#ceae7e'),

  // 27 · South America
  erythrinaCristaGalli:fruit('pods','beaded','fibre','valves',6,99,36,'#9e633c'),
  handroanthusChrysotrichus:fruit('capsule','tube','velvet','valves',24,74,28,'#c18857',{valves:2}),
  tabebuiaRosea:fruit('capsule','tube','wood','valves',32,83,35,'#ce9c70',{valves:2}),
  embothriumCoccineum:fruit('pods','hook','wood','valves',11,124,36,'#986837',{structure:'bottle'}),
  lumaApiculata:fruit('berry','round','wax','tree',5,89,19,'#774d55'),
  crinodendronHookerianum:fruit('capsule','round','grain','valves',8,91,35,'#bf7c45',{valves:4}),
  samaneaSaman:fruit('pods','flat','wood','ground',14,207,51,'#684026'),
  nothofagusDombeyi:fruit('husk','taper','grain','valves',3,139,16,'#bb8b59',{structure:'beech'}),

  // 28 · Gums
  eucalyptusCamaldulensis:gum(18,239,4),
  eucalyptusPauciflora:gum(15,265,3),
  eucalyptusMarginata:gum(17,302,3),
  eucalyptusDiversicolor:gum(21,254,3),
  corymbiaMaculata:gum(16,289,3),
  corymbiaCitriodora:gum(17,284,3),
  eucalyptusCoolabah:gum(16,261,4),
  corymbiaFicifolia:gum(19,299,3),

  // 29 · Australia
  adansoniaGregorii:fruit('capsule','oval','velvet','ground',26,184,54,'#fff6df',{structure:'baobab'}),
  acaciaPycnantha:fruit('pods','flat','fibre','valves',9,126,44,'#9d6739'),
  grevilleaRobusta:fruit('pods','flat','wood','valves',2,94,39,'#987041'),
  banksiaIntegrifolia:fruit('aggregate','cone','wood','scales',32,247,284,'#b78553',{structure:'banksia'}),
  ficusMacrophylla:fruit('fig','round','grain','tree',61,68,10,'#d77150'),
  araucariaBidwillii:cone(65,524,56,'parana',true,true),
  araucariaCunninghamii:cone(52,506,62,'parana',true,true),
  melaleucaLeucadendra:gum(12,142,3),

  // 30 · Pacific islands
  cordylineAustralis:fruit('berry','round','wax','tree',6,122,21,'#f2f1d7'),
  podocarpusTotara:fruit('fleshyCone','oval','wax','tree',1,154,25,'#c7412a',{structure:'rimu'}),
  dacrycarpusDacrydioides:fruit('fleshyCone','oval','wax','tree',1,179,21,'#db4522',{structure:'rimu'}),
  vitexLucens:fruit('stone','round','wax','tree',1,149,11,'#ea904d'),
  acaciaKoa:fruit('pods','flat','wood','valves',9,147,52,'#ad805d'),
  aleuritesMoluccanus:fruit('husk','round','grain','split',1,170,25,'#c9ac80'),
  pandanusTectorius:fruit('multiple','round','pebbles','whole',42,287,42,'#e58e2d',{cue:'Wedge-shaped fruit units meet around the central axis. Each unit can disperse independently.'}),
  erythrinaSandwicensis:fruit('pods','beaded','fibre','valves',3,74,37,'#a85c39'),

  // 31 · Coasts and extreme habitats
  lagunculariaRacemosa:fruit('propagule','ribbed','grain','whole',1,88,11,'#d6d993'),
  avicenniaMarina:fruit('propagule','plate','grain','whole',1,93,14,'#bedb89'),
  excoecariaAgallocha:fruit('capsule','ribbed','grain','burst',3,112,20,'#ab8049',{valves:3}),
  bruguieraGymnorhiza:fruit('propagule','pear','grain','whole',1,208,28,'#acd184',{structure:'mangrove'}),
  chilopsisLinearis:fruit('capsule','tube','wood','valves',23,101,45,'#bb8658',{valves:2,cue:'The ovary lengthens into a slender hanging capsule that splits to release winged seeds.'}),
  fouquieriaColumnaris:fruit('capsule','oval','fibre','valves',6,76,23,'#e2c698',{valves:3}),
  burseraMicrophylla:fruit('capsule','oval','grain','valves',1,104,29,'#93472a',{valves:3}),
  dracaenaDraco:fruit('berry','round','wax','tree',1,152,34,'#ee9c43')
}

const cues:Record<Profile['anatomy'],string>={
  citrus:'A leathery peel surrounds spongy white pith. Thin membranes enclose segments filled with juice sacs.',
  syncarp:'Carpels of a single flower contribute to the fruit. Each fleshy unit can hold a seed.',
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

// Share anatomical notes without pulling Studio or the climate archives
// into a tree-only request.
export function studyNote(kind:Form,anatomy:Profile['anatomy']){
  const entry=fruitTraits[kind]
  return entry?.cue??features[entry?.structure??kind]??cues[anatomy]
}
