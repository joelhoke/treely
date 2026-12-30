import type {Form} from './registry.js'
import type {Cultivar} from './cultivars.js'

// Keys are stable URL suffixes scoped to their parent form. Size, colour,
// timing, branch ratios and seed counts are representative model choices.
// The sources document the traits being illustrated, not numerical fits.
type Selection=[slug:string,name:string,note:string,traits:Partial<Omit<Cultivar,'key'|'name'|'note'|'kind'>>]
function pair(kind:Form,source:string,a:Selection,b:Selection):Cultivar[]{
  return [a,b].map(([slug,name,note,traits])=>({key:kind+'-'+slug,kind,name,note,source,...traits}))
}

const fps='https://fps.ucdavis.edu/treedetails.cfm?v='
const ucr='https://citrusvariety.ucr.edu/'
const ifas='https://ask.ifas.ufl.edu/publication/'
const os='https://landscapeplants.oregonstate.edu/plants/acer-palmatum-'
const pear='https://ucanr.edu/program/uc-small-farms-network/asian-pears'
const pecan='https://pecanbreeding.uga.edu/cultivars/recommended-list/'
const jujube='https://jujube.nmsu.edu/varieties/'
const pawpaw='https://plants.ces.ncsu.edu/plants/asimina-triloba-'
const missouri='https://extension.missouri.edu/media/wysiwyg/Extensiondata/Pub/pdf/agguides/agroforestry/'
const coffee='https://varieties.worldcoffeeresearch.org/varieties/'

export const newCultivars:Cultivar[]=[
  // Orchard pilot
  ...pair('prunusCerasus','https://ag.purdue.edu/department/hla/extension/extension-publications-library/ext-pubs/ho-9-w.html',
    ['montmorency','Montmorency','A bright red skin hides pale flesh and clear juice.',{
      width:23,aspect:.91,skin:'#d93328',flesh:'#ffdfad',heat:60,fertility:'self',
      habit:{height:1.08,width:1.15,angle:7,description:'Vigorous limbs spread above the trunk.'}}],
    ['english-morello','English Morello','Later fruit darkens to burgundy right through the flesh.',{
      width:20,aspect:.97,skin:'#601528',flesh:'#a42134',heat:72,fertility:'self',
      habit:{height:.8,width:.92,angle:10,description:'A low, spreading tree bears tart cherries.'}}]),
  ...pair('pyrusPyrifolia',pear,
    ['shinseiki','Shinseiki','Round early pears have yellow skin and pale, firm flesh.',{
      width:74,aspect:.91,skin:'#f1d15a',flesh:'#fff6d8',heat:136}],
    ['hosui','Hosui','The large, juicy fruit has bronze skin and white flesh.',{
      width:91,aspect:.94,skin:'#b8752c',flesh:'#fff6e3',heat:147,
      habit:{branches:.82,angle:6,description:'Wide gaps between the limbs give the crown a loose outline.'}}]),
  ...pair('juglansRegia','https://fruitsandnuts.ucdavis.edu/walnut-cultivar-table',
    ['chandler','Chandler','The husk encloses an oval, smooth nut with a light shell.',{
      width:47,aspect:1.18,skin:'#89913e',flesh:'#e4c48c',heat:154,profile:{shape:'oval'}}],
    ['sexton','Sexton','Clusters of flowers give rise to large, round nuts.',{
      width:52,aspect:1.03,skin:'#80923b',flesh:'#debb82',heat:148,bloom:-7,profile:{shape:'round',cluster:3},
      habit:{branches:1.23,forks:true,description:'Forked branches divide repeatedly in a dense crown.'}}]),
  ...pair('caryaIllinoinensis',pecan+'pawnee.html',
    ['pawnee','Pawnee','The green shuck opens early in the season around a large pecan.',{
      width:29,aspect:1.64,heat:155,flesh:'#cb9258'}],
    ['desirable','Desirable','A later shuck split reveals a large nut with broad kernel halves.',{
      width:32,aspect:1.54,heat:181,flesh:'#bc8144',source:pecan+'desirable.html'}]),

  // Temperate and subtropical fruit
  ...pair('prunusArmeniaca','https://ucanr.edu/site/uc-master-gardeners-santa-clara-county/apricot',
    ['blenheim','Blenheim','Soft orange cheeks enclose a single stone in this early apricot.',{
      width:44,aspect:1.05,skin:'#ef923b',ground:'#ffb849',flesh:'#ffb045',heat:87,fertility:'self'}],
    ['tilton','Tilton','The shoulders of a large, heart-shaped apricot taper to a narrow tip.',{
      width:52,aspect:1.13,skin:'#ffad58',flesh:'#ff9b3f',heat:94,fertility:'self',profile:{shape:'heart'},
      habit:{height:1.07,width:1.07,description:'Long shoots extend from a vigorous framework.'},source:'https://ngr.ucdavis.edu/treedetails.cfm?v=1520'}]),
  ...pair('prunusDomestica','https://plantpathology.ca.uky.edu/files/mw_home_fruit_productn_b591.pdf#page=23',
    ['stanley','Stanley','Blue-purple skin surrounds yellow flesh in an elongated plum.',{
      width:40,aspect:1.37,skin:'#4b3264',flesh:'#edc852',heat:129,fertility:'self',
      habit:{height:1.08,width:1.07,description:'A vigorous crown forms above a short trunk.'}}],
    ['green-gage','Green Gage','Greenish yellow skin covers a small rounded plum.',{
      width:37,aspect:1.02,skin:'#b0b948',ground:'#e3d75d',flesh:'#e2d365',heat:121,fertility:'self',profile:{shape:'round'}}]),
  ...pair('cydoniaOblonga','https://ucanr.edu/sites/default/files/2025-03/UC%20Plant_Quince.pdf#page=2',
    ['smyrna','Smyrna','Fine brown down coats the large yellow fruit.',{
      width:103,aspect:1.15,skin:'#c6a34a',flesh:'#ffe4b7',profile:{surface:'velvet'}}],
    ['pineapple','Pineapple','The golden skin gives way to pale flesh with a pineapple aroma.',{
      width:88,aspect:1.19,skin:'#eebe2c',flesh:'#fff7dd'}]),
  ...pair('diospyrosVirginiana','https://www.arboretum.purdue.edu/explorer/plants/22471/',
    ['meader','Meader','A self-fertile American persimmon with orange fruit beneath the broad calyx.',{
      width:38,aspect:.91,skin:'#dc7e30',flesh:'#f1a24b',heat:147,fertility:'self'}],
    ['yates','Yates','Large fruits deepen to orange-red as the pulp softens.',{
      width:48,aspect:.9,skin:'#da5321',flesh:'#ee8736',heat:142,
      source:'https://beautifulbeginningsnursery.com/product/yates-juhl-american-persimmon/'}]),
  ...pair('prunusSalicina','https://ucanr.edu/site/uc-master-gardeners-humboldt-del-norte-counties/plums',
    ['santa-rosa','Santa Rosa','Purple skin contrasts with amber flesh in this early plum.',{
      width:55,aspect:1.02,skin:'#781842',ground:'#bc3854',flesh:'#ffbb3f',heat:89}],
    ['satsuma','Satsuma','Both skin and flesh are red in this small round plum.',{
      width:42,aspect:.96,skin:'#992642',flesh:'#c02c41',heat:106,profile:{shape:'round'}}]),
  ...pair('eriobotryaJaponica','https://depts.washington.edu/hortlib/pal/loquat-trees-in-the-puget-sound/',
    ['big-jim','Big Jim','A large orange loquat surrounds a few glossy brown seeds.',{
      width:46,aspect:1.24,skin:'#e98d21',flesh:'#fda23a'}],
    ['champagne','Champagne','Cut through the yellow skin to find pale, juicy flesh.',{
      width:35,aspect:1.35,skin:'#f9ca45',flesh:'#fff2cd',source:ifas+'ST235'}]),
  ...pair('ziziphusJujuba',jujube+'eating.html',
    ['li','Li','A broad, almost round jujube browns as it ripens.',{
      width:34,aspect:1.11,skin:'#9f4829',ground:'#d5b055',flesh:'#fff1c3',profile:{shape:'round'},
      habit:{height:1.05,width:1.15,angle:9,description:'Loaded branches reach out to form a spreading tree.'}}],
    ['lang','Lang','The American Lang selection has a pear-shaped fruit with a red-brown skin.',{
      width:26,aspect:1.55,skin:'#903520',flesh:'#fbefca',profile:{shape:'pear'},source:jujube+'drying.html',
      habit:{height:1.09,width:.82,angle:-12,description:'Nearly thornless limbs grow upright on mature trees.'}}]),
  ...pair('asiminaTriloba',pawpaw+'sunflower/',
    ['sunflower','Sunflower','The large fruit ripens yellow, with buttery yellow flesh around the seed row.',{
      width:72,aspect:1.65,skin:'#cfb643',ground:'#a1ac45',flesh:'#ffdc60',heat:144}],
    ['overleese','Overleese','A late oval pawpaw has creamy yellow-orange pulp around the seeds.',{
      width:75,aspect:1.48,skin:'#adb34b',flesh:'#ffb741',heat:157,source:pawpaw+'overleese/'}]),

  // Nuts
  ...pair('prunusAmygdalus',fps+'1064',
    ['nonpareil','Nonpareil','An early almond with a long kernel inside a thin shell.',{
      width:29,aspect:1.54,heat:164,flesh:'#dfba85'}],
    ['mission','Mission','A smaller kernel develops in a harder shell. The crop ripens later.',{
      width:26,aspect:1.37,heat:192,flesh:'#b58b5a',source:fps+'981',
      habit:{height:1.13,width:1.1,description:'A large crown spreads above the orchard floor.'}}]),
  ...pair('pistaciaVera','https://ucanr.edu/site/california-pistachio-research/climate-cultivars',
    ['kerman','Kerman','A pale shell encloses a green kernel in the later crop.',{
      width:15,aspect:1.46,skin:'#d99c76',flesh:'#bfd16d',heat:155}],
    ['golden-hills','Golden Hills','The earlier crop develops green kernels within split shells.',{
      width:16,aspect:1.41,skin:'#dfae72',flesh:'#b9cb69',heat:141,
      habit:{width:.78,angle:-12,description:'Short, upright branches characterize the mature crown.',source:'https://ucanr.edu/sites/default/files/2011-02/74209.pdf#page=20'}}]),
  ...pair('castaneaMollissima',missouri+'af1007.pdf#page=5',
    ['qing','Qing','A spiny burr opens over shiny, dark chestnuts.',{
      width:79,aspect:.98,skin:'#92934a',heat:115,
      habit:{height:.84,width:.95,angle:8,description:'A compact crown spreads on wide branch angles.'}}],
    ['peach','Peach','Large nuts fill the ripening burr of this Chinese chestnut.',{
      width:88,aspect:1.02,skin:'#a39a4a',heat:120}]),
  ...pair('juglansNigra',missouri+'af1011.pdf#page=3',
    ['sparrow','Sparrow','An early crop of nuts in thick husks matures on shoots that leaf out late.',{
      width:52,aspect:.97,skin:'#82933c',bloom:5,heat:148}],
    ['emma-k','Emma K','A midseason black walnut with nuts borne on lateral shoots.',{
      width:53,aspect:1.01,skin:'#91a145',bloom:-4,heat:162}]),

  // Citrus and tropical fruit
  ...pair('citrusLimon',ucr+'crc3005',
    ['eureka','Eureka','Bright lemons hang on the outside of the canopy.',{
      width:60,aspect:1.42,skin:'#ffd936',flesh:'#fff195',profile:{seeds:4},
      habit:{width:1.14,branches:.8,angle:8,description:'Widely spreading branches leave the canopy open.'}}],
    ['lisbon','Lisbon','The fruit is sheltered within the leafy canopy.',{
      width:62,aspect:1.38,skin:'#f7d223',flesh:'#ffe987',profile:{seeds:6},source:ifas+'HS402',
      habit:{height:1.12,width:1.04,branches:1.24,description:'A dense, vigorous crown covers the fruit.'}}]),
  ...pair('citrusMaxima',ucr+'crc4122',
    ['hirado-buntan','Hirado Buntan','The standard selection has a broad yellow fruit with pale flesh and many seeds.',{
      width:176,aspect:.86,skin:'#ead14e',flesh:'#fff0af',profile:{seeds:12}}],
    ['thong-dee','Thong Dee','A smooth, light yellow peel wraps segments of pink flesh.',{
      width:151,aspect:.91,skin:'#e7df76',flesh:'#ffaca2',source:ucr+'crc3927'}]),
  ...pair('dimocarpusLongan',ifas+'MG049',
    ['kohala','Kohala','A brown shell surrounds a translucent aril and a single dark seed.',{
      width:28,aspect:.97,heat:125}],
    ['biew-kiew','Biew Kiew','Later clusters hold pale, juicy arils under the thin shell.',{
      width:29,aspect:.98,heat:142}]),
  ...pair('psidiumGuajava',ifas+'MG045',
    ['homestead','Homestead','The center of a Homestead guava is sweet and pink.',{
      width:80,aspect:1.09,skin:'#dbd658',flesh:'#f68883'}],
    ['supreme','Supreme','Pale flesh surrounds the central mass of seeds.',{
      width:77,aspect:1.14,skin:'#bed25b',flesh:'#fff4db'}]),
  ...pair('accaSellowiana',ifas+'HS1424',
    ['coolidge','Coolidge','This self-fertile selection sets green, oval fruits.',{
      width:41,aspect:1.46,fertility:'self',source:'https://ucanr.edu/blog/real-dirt/article/feijoa-pineapple-guava'}],
    ['mammoth','Mammoth','A large feijoa with a soft, seeded center develops after cross-pollination.',{
      width:53,aspect:1.39,fertility:'cross'}]),
  ...pair('manilkaraZapota',ifas+'MG057',
    ['alano','Alano','A smooth brown skin surrounds sweet pulp in a rounded sapodilla.',{
      width:64,aspect:1.07,skin:'#b48458',flesh:'#c48b5a',profile:{shape:'round',surface:'wax'}}],
    ['hasya','Hasyá','The oval fruit has a rougher skin and reddish brown flesh.',{
      width:70,aspect:1.36,skin:'#af8355',flesh:'#a75034',profile:{surface:'grain'}}]),
  ...pair('annonaCherimola','https://ucanr.edu/sites/default/files/2026-04/cultivars%20ellstrand.1.pdf#page=6',
    ['fino-de-jete','Fino de Jete','Shallow impressions cover the heart-shaped fruit.',{
      width:104,aspect:1.1,skin:'#90aa4f',profile:{surface:'grain'}}],
    ['el-bumpo','El Bumpo','Raised bumps mark the individual carpels beneath the green skin.',{
      width:111,aspect:1.03,skin:'#82a14d',profile:{surface:'pebbles'},source:'https://ucanr.edu/sites/default/files/2015-07/216533.pdf#page=62'}]),
  ...pair('phoenixDactylifera','https://naes.agnt.unr.edu/PMS/Pubs/2002-3222.pdf#page=9',
    ['medjool','Medjool','A plump soft date has deep brown skin around the elongated stone.',{
      width:27,aspect:1.86,skin:'#7f3823',flesh:'#b6622e'}],
    ['deglet-noor','Deglet Noor','A narrow semi-dry date turns amber as the flesh ripens.',{
      width:19,aspect:2.04,skin:'#bd6d2d',flesh:'#e49d48'}]),

  // Existing parents. Apple, cherry and orange keep the original station
  // model, in thermal units. The other parents use regional growing days.
  ...pair('apple','https://extension.rutgers.edu/fs1303',
    ['honeycrisp','Honeycrisp','Red flush spreads over yellow-green skin above crisp, pale flesh.',{
      width:84,aspect:.89,skin:'#c32c22',ground:'#e0cf56',flesh:'#fff1ce',flower:'#f6c2ca',bloom:1,heat:1570}],
    ['fuji','Fuji','Pink-red markings cover the yellow background of a late apple.',{
      width:80,aspect:.95,skin:'#c74848',ground:'#d8c96b',flesh:'#fff0b6',flower:'#efb2c6',bloom:3,heat:2010}]),
  ...pair('cherry','https://extensionpubs.unl.edu/publication/g2354/2023/html/view',
    ['bing','Bing','A firm, dark red cherry develops around a single pit.',{
      width:29,aspect:.99,skin:'#59071e',ground:'#8b1024',flesh:'#90162a',flower:'#fff7ee',bloom:0,heat:759}],
    ['stella','Stella','The self-fertile flowers set dark, heart-shaped cherries.',{
      width:27,aspect:1.05,skin:'#411121',ground:'#64142a',flesh:'#751125',flower:'#fffdf4',bloom:1,heat:827,fertility:'self',
      habit:{width:.83,angle:-10,description:'Steep branches give the tree an upright outline.'}}]),
  ...pair('peach',fps+'595',
    ['elberta','Elberta','A crimson blush covers golden skin. The yellow flesh separates from its stone.',{
      width:79,aspect:1.03,skin:'#e5482c',ground:'#ffc73c',flesh:'#ffbb42',heat:130,profile:{surface:'velvet'}}],
    ['belle-of-georgia','Belle of Georgia','A red cheek marks the pale skin of a white-fleshed freestone peach.',{
      width:74,aspect:1.01,skin:'#ce2a3e',ground:'#fff2c4',flesh:'#fff3d9',heat:130,source:fps+'4609',profile:{surface:'velvet'},
      habit:{height:1.08,width:1.09,description:'A vigorous crown holds the ripening crop.'}}]),
  ...pair('pear','https://extension.okstate.edu/fact-sheets/growing-and-producing-pears-in-oklahoma',
    ['bartlett','Bartlett','A full, rounded base narrows to a short neck. The skin ripens yellow.',{
      width:74,aspect:1.36,skin:'#f2d32f',ground:'#a7bf46',flesh:'#ffefc3',heat:138}],
    ['bosc','Bosc','A long neck and bronze russet coat mark the fruit.',{
      width:68,aspect:1.77,skin:'#a9632e',ground:'#c08b34',flesh:'#fff3cb',heat:161,source:'https://treefruit.wsu.edu/variety/bosc/'}]),
  ...pair('pomegranate','https://postharvest.ucdavis.edu/produce-facts-sheets/pomegranate',
    ['wonderful','Wonderful','A glossy red rind encloses chambers full of ruby arils.',{
      width:104,aspect:.97,skin:'#ac1422',ground:'#e44f3c',flesh:'#ffe5c6',heat:173}],
    ['parfianka','Parfianka','Dark red arils surround soft seeds beneath the red rind.',{
      width:90,aspect:.94,skin:'#c32c34',ground:'#f35c4b',flesh:'#fff0d8',heat:160,
      source:'https://crec.ifas.ufl.edu/media/crecifasufledu/extension/pomegranates/pdf/Highlands_County_poms_Nov_2011.pdf#page=16'}]),
  ...pair('orange','https://extension.arizona.edu/publication/oranges-southern-arizona',
    ['cara-cara','Cara Cara','An ordinary orange rind conceals pink flesh and a secondary fruit at the navel.',{
      width:87,aspect:1.04,skin:'#ec6b14',ground:'#f59927',flesh:'#fb8768',flower:'#fff9db',bloom:0,heat:3290,fertility:'seedless'}],
    ['tarocco','Tarocco','Blood-orange pigments can color the segments red as the fruit matures.',{
      width:81,aspect:1.08,skin:'#ed651d',ground:'#f99425',flesh:'#c03626',flower:'#fff6e2',bloom:2,heat:3550,fertility:'self'}]),
  ...pair('olive','https://cesonoma.ucanr.edu/files/27180.pdf#page=3',
    ['arbequina','Arbequina','Small rounded olives hang in clusters along the slender shoots.',{
      width:15,aspect:1.22,skin:'#432238',flesh:'#b4a644',profile:{cluster:4}}],
    ['koroneiki','Koroneiki','A heavy crop of tiny olives forms around narrow stones.',{
      width:11,aspect:1.56,skin:'#311a31',flesh:'#aa9a37',profile:{cluster:5}}]),
  ...pair('mango',ifas+'MG216',
    ['haden','Haden','The skin turns red over a yellow background as the large mango ripens.',{
      width:97,aspect:1.26,skin:'#db4535',ground:'#f9bd31',flesh:'#ffb226'}],
    ['pickering','Pickering','A light blush breaks across yellow skin over rich orange flesh.',{
      width:85,aspect:1.32,skin:'#f27e6e',ground:'#ffda49',flesh:'#ffa81f',source:'https://www.mangodatabase.com/variety-details/37/pickering',
      habit:{height:.37,width:.46,description:'Short, tightly spaced limbs form a compact, bushy canopy.',source:'https://fairchildgarden.org/wp-content/uploads/2024/09/PLANT-DESCRIPTION.pdf#page=6'}}]),
  ...pair('avocado','https://avocado.ucr.edu/variety-list',
    ['reed','Reed','Green skin encloses a large, nearly spherical avocado.',{
      width:102,aspect:1.09,skin:'#538234',ground:'#79a13c',flesh:'#d7df77',heat:322,profile:{shape:'round',surface:'pebbles'},
      habit:{width:.66,angle:-15,description:'Steep branches rise in a narrow column.',source:'https://avocado.ucr.edu/avocado-faqs'}}],
    ['bacon','Bacon','A smooth green skin covers unusually pale flesh around a large seed.',{
      width:82,aspect:1.4,skin:'#547d2d',ground:'#789641',flesh:'#e9f0ad',heat:244,profile:{shape:'oval',surface:'wax'}}]),
  ...pair('coffee',coffee+'bourbon',
    ['bourbon','Bourbon','Red cherries develop in the leaf axils of a tall Arabica coffee plant.',{
      habit:{height:1.1,width:1.06,description:'Pairs of lateral shoots extend from a tall central leader.'}}],
    ['caturra','Caturra','Compact shoots carry cherries on a naturally short descendant of Bourbon.',{
      source:coffee+'caturra',habit:{height:.63,width:.72,description:'Shorter internodes bring successive layers of foliage close together.'}}]),
  ...pair('commonFig','https://ucanr.edu/sites/default/files/2015-04/208329.pdf#page=1',
    ['brown-turkey','Brown Turkey','Green shoulders fade into a reddish purple base around a rose-colored interior.',{
      width:56,aspect:1.19,skin:'#974650',ground:'#acb455',flesh:'#da7668',heat:88}],
    ['black-mission','Black Mission','The skin deepens to nearly black over sweet pink pulp.',{
      width:48,aspect:1.37,skin:'#341c34',ground:'#52254a',flesh:'#ce4a61',heat:96}]),
  ...pair('lychee',ifas+'MG051',
    ['brewster','Brewster','An uneven red rind encloses a translucent aril and a brown seed.',{
      width:34,aspect:1.14,skin:'#cd322d',flesh:'#fff7e7',heat:115,
      habit:{height:1.12,width:.96,angle:6,description:'A vigorous, erect crown has broad angles where the limbs meet.',source:'https://pmc.ncbi.nlm.nih.gov/articles/PMC7121025/'}}],
    ['mauritius','Mauritius','Clusters of red fruit form more regularly than on Brewster in Florida.',{
      width:32,aspect:1.18,skin:'#dc4139',flesh:'#fff5df',heat:107}]),
  ...pair('persimmon',ifas+'MG242',
    ['jiro','Jiro','A squat orange fruit has shallow grooves along the sides and firm flesh.',{
      width:83,aspect:.73,skin:'#ec7926',ground:'#ff9d31',flesh:'#ffa83e',profile:{shape:'ribbed'}}],
    ['saijo','Saijo','The tapering orange fruit softens to a translucent, jelly-like pulp.',{
      width:54,aspect:1.39,skin:'#f48624',ground:'#fab93a',flesh:'#ed721f',profile:{shape:'heart'}}]),
  ...pair('starfruit',ifas+'MG269',
    ['arkin','Arkin','Five ridges extend along the yellow fruit. A cross section follows the star.',{
      width:75,aspect:1.64,skin:'#f6cc35',flesh:'#ffe587'}],
    ['kary','Kary','The ridges turn a deep yellow to orange as this Hawaiian selection ripens.',{
      width:69,aspect:1.68,skin:'#efa42a',flesh:'#ffcc60'}]),

  // Ornamentals share their parent's fruit wherever evidence concerns the foliage or bracts alone.
  ...pair('japanese',os+'bloodgood',
    ['bloodgood','Bloodgood','Red-winged fruits hang in clusters above the dark foliage.',{
      skin:'#ab2437',habit:{height:.79,width:.76,branches:1.05,leaf:'Five lobes and deep red-purple blades',
        leafLobes:5,spring:'#bc3752',foliage:['#50152b','#ac3442'],autumn:['#d6272e','#8e1130'],
        description:'Deep purple leaves cover a small rounded crown.'}}],
    ['sango-kaku','Sango-kaku','Coral tones stand out on young stems after leaf fall.',{
      source:os+'sango-kaku',habit:{height:.98,width:.68,angle:-12,branches:1.26,twig:'#e43737',
        leaf:'Light green blades with five to seven lobes',leafLength:.05,leafWidth:.057,leafLobes:7,spring:'#cc725b',foliage:['#4a752d','#c2d758'],autumn:['#f8ca3c','#ed7d4a'],
        description:'Fine, upright branches carry pale green leaves which turn yellow and red in autumn.'}}]),
  ...pair('dogwood',ifas+'ST186',
    ['cherokee-chief','Cherokee Chief','Four red bracts frame a head of tiny flowers. The red fruits develop separately.',{
      flower:'#d73857',habit:{width:.61,angle:-6,description:'A narrow crown carries showy red bracts.'}}],
    ['cherokee-princess','Cherokee Princess','A broad white frame of four bracts surrounds each flower head.',{
      flower:'#fffdf6',bloom:-5,profile:{flowerSize:56},source:'https://www.arboretum.purdue.edu/explorer/plants/170/'}])
]
