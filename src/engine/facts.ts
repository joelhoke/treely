import {additionFields} from './additions.js'
import type {Form} from './registry.js'
export interface FunFact {
  text:string
  sourceTitle:string
  sourceUrl:string
}

const fact=(text:string,sourceTitle:string,sourceUrl:string):FunFact=>({text,sourceTitle,sourceUrl})

// The form key is unique to a species. Require a citation for every profile.
export const funFacts:Record<Form,FunFact>= {
  ...additionFields('fact'),
  pine:fact(
    'A stone pine cone takes three years to mature, and fertilization happens about two years after pollination.',
    'EUFORGEN · Italian stone pine',
    'https://www.euforgen.org/fileadmin/templates/euforgen.org/upload/Publications/Technical_guidelines/Technical_guidelines_Pinus_pinea.pdf'),
  ginkgo:fact(
    'Ginkgo pollen produces sperm that can swim. Among living seed plants, only ginkgo and cycads share this trait.',
    'Harvard Arnold Arboretum · Ginkgo',
    'https://arboretum.harvard.edu/plant-bios/ginkgo/'),
  maple:fact(
    'When sugar maple sap contains 2% sugar, it takes about 43 gallons of sap to make a single gallon of syrup.',
    'University of Minnesota Extension · Homemade maple syrup',
    'https://extension.umn.edu/natural-resources/forestry-and-wildlife/forestry/gathering-wild-grown-plants-and-fungi/homemade-maple-syrup'),
  sequoia:fact(
    'A giant sequoia can hold seeds in closed cones for 20 years. Hot air from a fire dries the cones, releasing seeds onto newly exposed soil.',
    'National Park Service · Giant sequoias',
    'https://www.nps.gov/seki/learn/nature/bigtrees.htm'),
  palm:fact(
    'Coconut water and the white flesh lining the shell are two forms of the same tissue, the endosperm that feeds the embryo.',
    'Library of Congress · The edible parts of a coconut',
    'https://ask.loc.gov/science/faq/308429'),
  spruce:fact(
    'Violin makers have long favored Norway spruce for the soundboard, the part that helps turn the strings’ vibrations into sound.',
    'University of Vermont · Soundboards of string instruments',
    'https://libraryexhibits.uvm.edu/omeka/exhibits/show/uvmtrees/norwayspruce/soundboards-of-string-instrume'),
  araucaria:fact(
    'Monkey puzzle seeds, known as piñones, were once a staple food for Mapuche communities in Chile.',
    'Royal Botanic Garden Edinburgh · Araucanía',
    'https://chileanendemics.rbge.org.uk/regions/ix'),
  larch:fact(
    'Look for tiny pink “larch roses” at the shoot tips in spring. These clusters of scales turn into brown cones after pollination.',
    'Woodland Trust · European larch',
    'https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/european-larch'),
  oak:fact(
    'Across the UK, oaks like this one support more than 2,300 species. No other native tree there supports such a variety of life.',
    'Woodland Trust · English oak',
    'https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/english-oak'),
  birch:fact(
    'Silver birch roots gather hard-to-reach nutrients across a wide area. Each autumn the tree delivers them to the soil surface in its fallen leaves.',
    'Woodland Trust · Silver birch',
    'https://www.woodlandtrust.org.uk/trees-woods-and-wildlife/british-trees/a-z-of-british-trees/silver-birch'),
  willow:fact(
    'Linnaeus named this Chinese willow after Babylon. He mistook it for the tree where the exiles hung their harps in Psalm 137.',
    'University of Washington · Weeping willow',
    'https://faculty.washington.edu/smott/Plants2025.pdf#page=15'),
  baobab:fact(
    'After dark, bats pollinate the baobab’s large white flowers. Birds and insects visit the blooms too.',
    'South African National Biodiversity Institute · African baobab',
    'https://pza.sanbi.org/adansonia-digitata'),
  thorn:fact(
    'An umbrella thorn can grow two kinds of thorns side by side. Sometimes a single pair has one straight thorn and one hooked thorn.',
    'South African National Biodiversity Institute · Umbrella thorn',
    'https://pza.sanbi.org/vachellia-tortilis'),
  dragon:fact(
    'On Socotra, the dragon’s blood tree collects water from the air. Its dense crown catches tiny droplets as fog passes through the leaves.',
    'Biological Conservation · Dragon’s blood trees and plant diversity on Socotra',
    'https://www.sciencedirect.com/science/article/pii/S0006320716300581'),
  kapok:fact(
    'The silky fibers surrounding kapok seeds can support up to 30 times their own weight in water. That buoyancy made them useful as filling for life jackets.',
    'Getty Research Institute · Kapok fiber',
    'https://www.getty.edu/vow/AATFullDisplay?find=apple&logic=AND&note=&subjectid=300014057'),
  brazil:fact(
    'A Brazil nut flower hides its entrance beneath a hood. Only bees strong enough to push the hood and petals apart can pollinate it efficiently.',
    'New York Botanical Garden · Bertholletia excelsa',
    'https://sweetgum.nybg.org/science/projects/lp/taxon-details/?irn=133412'),
  jacaranda:fact(
    'In a study of blue jacarandas in two Brazilian neighborhoods, bumblebees did most of the pollinating. Many other visitors simply took nectar.',
    'Unisanta BioScience · Floral visitors of blue jacaranda',
    'https://periodicos.unisanta.br/BIO/en/article/view/3245'),
  gum:fact(
    'The petals and sepals of a blue gum bud form a little cap. When it falls off, rows of white stamens spring into view.',
    'Australian National Botanic Gardens · Tasmanian blue gum',
    'https://www.anbg.gov.au/emblems/eucalyptus-globulus-official-desc.html'),
  banyan:fact(
    'A banyan fig holds hundreds of flowers on the inside. A tiny wasp squeezes through a narrow opening to pollinate them.',
    'National Tropical Botanical Garden · Indian banyan',
    'https://ntbg.org/database/plants/detail/Ficus-benghalensis'),
  mangrove:fact(
    'Red mangroves filter seawater at the surface of their roots, keeping most of the salt out of the tree.',
    'Florida Museum of Natural History · Mangrove adaptations',
    'https://www.floridamuseum.ufl.edu/southflorida/habitats/mangroves/adaptations/'),
  apple:fact(
    'Plant a Granny Smith seed and the tree will probably bear very different apples. Growers preserve the variety by grafting a piece of a Granny Smith branch onto another tree.',
    'University of Illinois Extension · Grafting in the orchard',
    'https://extension.illinois.edu/blogs/flowers-fruits-and-frass/2026-04-14-grafting-important-age-old-skill-aspiring-orchardists'),
  cherry:fact(
    'Sweet cherry trees offer ants a sugary reward. Tiny glands outside the flowers secrete nectar that draws the ants in.',
    'Brigitte Marazzi · Extrafloral nectaries and ants',
    'https://www4.ti.ch/fileadmin/DT/temi/mcsn/Botanica/documentazione/Marazzi_Nettari_Bollettino_2018.pdf#page=1'),
  peach:fact(
    'A nectarine is a smooth-skinned peach. A change in a gene that controls tiny hairs on the fruit can switch off the familiar fuzz.',
    'PubMed · Genes controlling peach skin texture',
    'https://pubmed.ncbi.nlm.nih.gov/35023174/'),
  pear:fact(
    'The grit you feel when you bite into a pear comes from clusters of thick-walled cells called stone cells.',
    'University of Texas at Austin · Stone cells',
    'https://www.sbs.utexas.edu/mauseth/weblab/webchap5scler/5.3-1.htm'),
  pomegranate:fact(
    'A pomegranate tree bears two kinds of flowers. Some supply pollen alone. Only flowers with both male and female parts can grow into fruit.',
    'University of California · Pomegranate production',
    'https://ucanr.edu/sites/default/files/2010-06/19305.pdf#page=5'),
  orange:fact(
    'The little button at the end of a Washington navel orange is a second, miniature fruit tucked inside the first.',
    'UC Riverside Citrus Variety Collection · Washington navel orange',
    'https://citrusvariety.ucr.edu/crc1241A'),
  olive:fact(
    'An olive tree can sprout again after a fire. Sometimes the new growth appears only on the side of the trunk that stayed cooler.',
    'Agriculture Victoria · Recovery from fire damage in olive groves',
    'https://agriculture.vic.gov.au/crops-and-horticulture/fruit-and-nuts/orchard-management/recovery-from-fire-damage-in-olive-groves'),
  mango:fact(
    'One mango seed can hold several embryos. This trait is common in varieties from Southeast Asia.',
    'Texas A&M AgriLife · Mango',
    'https://aggie-horticulture.tamu.edu/fruit-nut/fact-sheets/mango/'),
  avocado:fact(
    'An avocado flower opens twice. It can receive pollen the first time, then it closes and usually reopens the next day to shed its own pollen.',
    'University of California · Avocado flower structure',
    'https://ucanr.edu/sites/alternativefruits/files/291781.pdf#page=7'),
  cacao:fact(
    'Tiny midges pollinate cacao in the wild. In the glasshouses at Kew, gardeners do the job with a paintbrush.',
    'Royal Botanic Gardens, Kew · Cacao tree',
    'https://www.kew.org/plants/cacao-tree'),
  coffee:fact(
    'Arabica coffee arose when two wild coffee species crossed. It carries two sets of chromosomes from each parent, four sets in all.',
    'Texas A&M Borlaug Institute · The origin of Arabica coffee',
    'https://borlaug.tamu.edu/wp-content/uploads/sites/2/2021/06/CCRE-Working-Paper-No.-2.pdf#page=2'),
  magnolia:fact(
    'Beetles pollinate magnolias. The flower’s tough, seed-bearing parts withstand the beetles’ jaws as they search for pollen.',
    'Smithsonian Gardens · The botany of magnolias',
    'https://gardens.si.edu/learn/blog/the-botany-of-magnolias/'),
  tulip:fact(
    'The tulip tree earned the nickname “canoe tree” because people hollowed out its long, straight trunks to make dugout canoes.',
    'USDA Natural Resources Conservation Service · Tulip poplar',
    'https://plants.sc.egov.usda.gov/DocumentLibrary/plantguide/pdf/pg_litu.pdf#page=3'),
  dogwood:fact(
    'Weavers once used shuttles made from the hard, dense wood of flowering dogwood to carry thread back and forth across their looms.',
    'University of North Florida Botanical Garden · Flowering dogwood',
    'https://www.unf.edu/botanical-garden/plants/cornus-florida.html'),
  horse:fact(
    'Yellow spots on horse chestnut petals guide pollinators to nectar. After pollination the spots turn red and the flower makes much less nectar.',
    'Journal of Ecology · Horse chestnut biology',
    'https://harvardforest1.fas.harvard.edu/publications/pdfs/Thomas_JEcology_2019.pdf#page=13'),
  flamboyant:fact(
    'Count the petals on a royal poinciana flower. Four spread out in scarlet, while a larger fifth petal stands upright, streaked with white and yellow.',
    'Asia-Pacific International University · Royal poinciana',
    'https://www.apiu.edu/delonix-regia-aiu-plant-profile/'),
  cassia:fact(
    'Golden shower flowers divide the work among their stamens. The middle-sized ones feed bees, while the largest produce the pollen that can fertilize other flowers.',
    'AoB PLANTS · Division of labor in Cassia fistula flowers',
    'https://pmc.ncbi.nlm.nih.gov/articles/PMC8420109/'),
  spathodea:fact(
    'An unopened African tulip tree bud holds enough water to squirt a tiny jet through a pinhole.',
    'USDA Forest Service · African tulip tree',
    'https://research.fs.usda.gov/treesearch/42351'),
  cypress:fact(
    'A bald cypress growing in water can send woody spikes called “knees” up from its roots. Their exact purpose remains a mystery.',
    'Texas Tech University · Bald cypress',
    'https://www.depts.ttu.edu/plantresources/Pages/directories/landscape-info-sheets/woody-info/Taxodium_distichum.php?v=preview'),
  redwood:fact(
    'Coast redwoods can drink through their leaves and even their bark, absorbing moisture directly from summer fog.',
    'Stanford University · Coast redwood',
    'https://trees.stanford.edu/ENCYC/SEQsem.htm')
}
