import type {OriginalForm} from './registry.js'

/** Editorial map pins within the cited ranges, never occurrence records. */
export interface Place {
  point:[label:string,latitude:number,longitude:number]
  status?:'native'|'historical'|'uncertain'|'domesticated'
  source?:string
  aliases?:string[]
  islands?:string[]
  endemic?:boolean
  houseplant?:boolean
}

const kew=(taxon:string)=>'https://powo.science.kew.org/taxon/urn%3Alsid%3Aipni.org%3Anames%3A'+taxon
export const places:Record<OriginalForm,Place>={
  pine:{source:kew('263221-1'),point:['Andalusia, Spain',37.1,-6.55],aliases:['Italian stone pine'],status:'uncertain'},
  ginkgo:{source:kew('262125-1'),point:['Tianmu Shan, China',30.33,119.44],status:'uncertain',aliases:['Maidenhair tree']},
  maple:{source:kew('56795-1'),point:['Vermont, USA',44.1,-72.8]},
  sequoia:{source:kew('234727-2'),point:['Sierra Nevada, USA',36.57,-118.75],aliases:['Sierra redwood']},
  palm:{point:['Luzon, Philippines',13.9,121.4],islands:['Luzon'],status:'uncertain',aliases:['Coconut']},
  spruce:{source:kew('262609-1'),point:['Innlandet, Norway',61.1,10.7]},
  araucaria:{source:kew('261681-1'),point:['Araucanía, Chile',-38.68,-71.6],aliases:['Pehuén']},
  larch:{source:kew('262420-1'),point:['Tyrol, Austria',47.1,11.3]},
  oak:{source:kew('304293-2'),point:['Sherwood Forest, England',53.2,-1.07],aliases:['Pedunculate oak']},
  birch:{source:kew('295174-1'),point:['Southern Finland',61.5,25.3]},
  willow:{source:kew('777133-1'),point:['Northern China',36.1,112.1],status:'uncertain'},
  baobab:{source:kew('558628-1'),point:['Tarangire, Tanzania',-3.9,36.1]},
  thorn:{source:kew('77087190-1'),point:['Amboseli, Kenya',-2.66,37.27],aliases:['Acacia tortilis']},
  dragon:{source:kew('534145-1'),point:['Diksam Plateau, Socotra',12.49,53.98],islands:['Socotra'],endemic:true},
  kapok:{point:['Amazonas, Brazil',-3.2,-60.5],aliases:['Silk cotton tree']},
  brazil:{source:kew('591270-1'),point:['Acre, Brazil',-10.6,-68.2]},
  jacaranda:{source:kew('130936-2'),point:['Jujuy, Argentina',-24.1,-65.3]},
  gum:{source:kew('592965-1'),point:['Southeast Tasmania, Australia',-42.9,147.2],islands:['Tasmania']},
  banyan:{source:kew('852482-1'),point:['Karnataka, India',13.2,77.1],aliases:['Banyan fig']},
  mangrove:{source:kew('30061148-2'),point:['Florida Bay, USA',25.18,-80.8]},
  apple:{point:['Tian Shan, Kazakhstan',43.12,77.15],status:'domesticated'},
  cherry:{source:kew('30093848-2'),point:['Black Forest, Germany',48.2,8.3]},
  peach:{point:['Yangtze Valley, China',30.5,120],status:'domesticated'},
  pear:{point:['Caucasus, Georgia',42.2,43.4],status:'domesticated'},
  pomegranate:{source:kew('554129-1'),point:['Zagros, Iran',33.3,48.5],status:'uncertain'},
  orange:{point:['Guangxi, China',23.6,108.3],status:'domesticated',aliases:['Citrus × sinensis']},
  olive:{source:kew('610675-1'),point:['Crete, Greece',35.2,24.6],islands:['Crete'],status:'uncertain'},
  mango:{source:kew('69913-1'),point:['Assam, India',26.5,93.7],status:'uncertain'},
  avocado:{source:kew('325643-2'),point:['Puebla, Mexico',18.9,-97.9],status:'uncertain'},
  cacao:{point:['Upper Amazon, Ecuador',-2.3,-77.3],aliases:['Cocoa tree']},
  coffee:{source:kew('747038-1'),point:['Kaffa, Ethiopia',7.25,36.2]},
  magnolia:{source:kew('554723-1'),point:['Mississippi, USA',31.3,-89.4]},
  tulip:{source:kew('30197364-2'),point:['Great Smoky Mountains, USA',35.6,-83.5],aliases:['Yellow poplar']},
  dogwood:{source:kew('271574-1'),point:['Virginia, USA',37.4,-78.9]},
  horse:{source:kew('781594-1'),point:['Pindus Mountains, Greece',39.8,21.3]},
  flamboyant:{source:kew('491231-1'),point:['Western Madagascar',-18.8,44.9],islands:['Madagascar'],endemic:true,aliases:['Flame tree']},
  cassia:{source:kew('484507-1'),point:['Kerala, India',10.2,76.6],aliases:['Indian laburnum']},
  spathodea:{source:kew('110661-1'),point:['Ashanti, Ghana',6.7,-1.5]},
  cypress:{source:kew('30052311-2'),point:['Louisiana, USA',30.1,-91.3]},
  redwood:{source:kew('263741-1'),point:['Humboldt County, California, USA',40.4,-123.95]}
}
