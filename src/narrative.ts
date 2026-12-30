import {enclosedFlowers,isConifer,type Form,type Species} from './engine/index.js'

// These describe the forms in the atlas, in the order they appear on screen.
// Keep the shorter cues for the brief stages near germination and fruit set.
type CrownStage='Sapling'|'Juvenile'|'Growing'|'Maturing'|'Mature'
import {additions} from './engine/additions.js'
const crowns:Record<string,Record<CrownStage,string>>={
  ...Object.fromEntries(additions.map(p=>[p.form,{
    Sapling:p.young,Juvenile:p.leaf+' emerge along the growing shoot.',
    Growing:p.description.split('. ')[0]+'.',Maturing:p.description.split('. ').at(-1)!,Mature:p.fact.text
  }])),
  pine:{
    Sapling:'Short blue-green needles grow singly along the young shoots.',
    Juvenile:'The first side branches spread out around the stem.',
    Growing:'Longer needles emerge in pairs as the pine gains height.',
    Maturing:'Lower branches fall away as the upper limbs reach outward.',
    Mature:'The longest limbs lift their tips to form the pine’s broad umbrella.'
  },
  ginkgo:{
    Sapling:'The first fan-shaped blades unfold on slender stalks.',
    Juvenile:'Each vein forks repeatedly as it crosses the widening fan.',
    Growing:'Long shoots carry leaves spaced well apart.',
    Maturing:'Short, slow-growing shoots gather fans into tight clusters.',
    Mature:'Clusters of fans trace the older wood beneath the long outer shoots.'
  },
  maple:{
    Sapling:'The first lobed leaves follow the two narrow seed leaves.',
    Juvenile:'Buds face one another across the stem.',
    Growing:'Pairs of shoots extend from those opposing buds.',
    Maturing:'Each new fork carries the outer twigs farther from the trunk.',
    Mature:'The many paired forks support a dense, rounded crown.'
  },
  sequoia:{
    Sapling:'Tiny pointed leaves overlap along the shoots.',
    Juvenile:'The central shoot climbs above each new ring of branches.',
    Growing:'The base widens as the trunk rises through the crown.',
    Maturing:'Heavy branches curve upward and divide into slender sprays.',
    Mature:'Deep folds run up the broad base of the towering trunk.'
  },
  palm:{
    Sapling:'A folded spear opens into a frond above the husk.',
    Juvenile:'Successive fronds spiral around a single growing tip.',
    Growing:'Older fronds bend outward as new spears rise through the center.',
    Maturing:'The oldest fronds drop, exposing more of the slender trunk.',
    Mature:'Every frond in the crown grew from the same point at the top.'
  },
  spruce:{
    Sapling:'Short needles spread in all directions around each shoot.',
    Juvenile:'A new tier of branches forms below the leading shoot.',
    Growing:'The older, lower tiers reach farthest from the trunk.',
    Maturing:'Fine shoots begin to hang from the long lower limbs.',
    Mature:'Curtains of drooping twigs hang beneath a single pointed spire.'
  },
  araucaria:{
    Sapling:'Each new leaf overlaps the one below it.',
    Juvenile:'Stiff triangular leaves wrap around the growing shoots.',
    Growing:'Branches radiate from the trunk in evenly spaced tiers.',
    Maturing:'The ends of the long limbs turn upward.',
    Mature:'The gaps between tiers reveal the sweep of each armored branch.'
  },
  larch:{
    Sapling:'The first slender needles spread around the young stem.',
    Juvenile:'Short shoots carry little rosettes of soft needles.',
    Growing:'Longer branches extend below the upright leading shoot.',
    Maturing:'Slender twigs hang from the open tiers of branches.',
    Mature:'Each autumn the larch sheds its needles, leaving the short shoots in place.'
  },
  oak:{
    Sapling:'The first leaves open while the acorn still feeds the shoot.',
    Juvenile:'Rounded lobes take shape on either side of each leaf.',
    Growing:'The trunk thickens below a widening fork.',
    Maturing:'Large limbs twist outward, each supporting many smaller branches.',
    Mature:'Follow a single heavy limb out to the fine twigs at the crown’s edge.'
  },
  birch:{
    Sapling:'Small, toothed leaves open along the stem.',
    Juvenile:'The leaf blades widen into pointed diamonds.',
    Growing:'Fine shoots spread away from the upright trunk.',
    Maturing:'The outer twigs begin to droop below the main branches.',
    Mature:'Dark horizontal marks stand out against the pale, peeling bark.'
  },
  willow:{
    Sapling:'Narrow leaves line the first flexible shoots.',
    Juvenile:'The main branches reach upward from the trunk.',
    Growing:'New twigs bend down from the rising limbs.',
    Maturing:'Long sprays of leaves hang farther below the crown.',
    Mature:'Inside the curtain of leaves, the heavy branches still point upward.'
  },
  baobab:{
    Sapling:'Simple leaves appear above the two seed leaves.',
    Juvenile:'Later leaves divide into leaflets that share one stalk.',
    Growing:'The trunk swells as it builds up water-storing tissue.',
    Maturing:'Thick limbs spread from the top of the widening trunk.',
    Mature:'The massive trunk supports a surprisingly short crown of irregular forks.'
  },
  thorn:{
    Sapling:'Tiny leaflets line both sides of each leaf division.',
    Juvenile:'Low forks send branches out in several directions.',
    Growing:'The spreading limbs leave a wide opening below the crown.',
    Maturing:'Fine twigs fill the spaces between the long branches.',
    Mature:'The outer shoots meet at nearly the same height, forming a flat canopy.'
  },
  dragon:{
    Sapling:'Long, narrow leaves gather around the growing tip.',
    Juvenile:'The stem thickens beneath the cluster of pointed leaves.',
    Growing:'As the lower leaves fall, more of the trunk comes into view.',
    Maturing:'The stem forks repeatedly. Each new tip carries a rosette of leaves.',
    Mature:'From below, you can trace the forks that hold up the dense green dome.'
  },
  kapok:{
    Sapling:'Leaflets spread like fingers from a single stalk.',
    Juvenile:'A strong central stem rises above the lower shoots.',
    Growing:'The lower trunk clears as the crown climbs higher.',
    Maturing:'Tall ridges at the base spread into broad supporting roots.',
    Mature:'Above the buttressed trunk, long horizontal limbs carry the crown in tiers.'
  },
  brazil:{
    Sapling:'The first oblong leaves expand above the thick seed.',
    Juvenile:'The central shoot rises above the short side branches.',
    Growing:'As lower branches drop, a long stretch of trunk emerges.',
    Maturing:'Large leaves cluster near the tips of the upper branches.',
    Mature:'The crown can replace old leaves while keeping part of its canopy green.'
  },
  jacaranda:{
    Sapling:'The first divided leaves open along the young stem.',
    Juvenile:'Rows of paired leaflets give each leaf a feathery outline.',
    Growing:'The main limbs arc away from the stem.',
    Maturing:'Smaller branches spread across the gaps between the arches.',
    Mature:'The fine divisions of each leaf let light through the broad crown.'
  },
  gum:{
    Sapling:'The first leaves are pale and nearly round.',
    Juvenile:'Pairs of young leaves face each other across the stem.',
    Growing:'Longer leaves begin to alternate along the new shoots.',
    Maturing:'The blades curve and hang down from the outer twigs.',
    Mature:'The adult leaves are long and sickle-shaped. The first ones were round.'
  },
  banyan:{
    Sapling:'A tiny fig seed has produced its first broad leaves.',
    Juvenile:'The young trunk supports a spreading fan of branches.',
    Growing:'Long horizontal limbs reach well beyond the trunk.',
    Maturing:'Aerial roots descend from the branches toward the ground.',
    Mature:'Roots that reach the soil thicken into pillars beneath the crown.'
  },
  mangrove:{
    Sapling:'Pairs of glossy leaves open above the water.',
    Juvenile:'New shoots grow in opposite pairs on the young stem.',
    Growing:'Prop roots arch outward from the lower trunk into the mud.',
    Maturing:'More roots descend from low branches and fork on the way down.',
    Mature:'The branching stilts spread the tree’s weight across the soft tidal bed.'
  },
  apple:{
    Sapling:'Toothed leaves unfold above the smooth seed leaves.',
    Juvenile:'Short side shoots begin to fill out the young tree.',
    Growing:'The main limbs spread apart.',
    Maturing:'Short fruiting shoots form along the larger branches.',
    Mature:'The spreading limbs carry short spurs where new apples can form.'
  },
  cherry:{
    Sapling:'The first oval leaves open above the split stone.',
    Juvenile:'Fine teeth line the edges of the pointed leaves.',
    Growing:'The main limbs turn upward.',
    Maturing:'The rising branches open outward and divide into finer twigs.',
    Mature:'Clusters of cherries can hang from a single short shoot, each on its own stalk.'
  },
  peach:{
    Sapling:'The first narrow leaves unfold above the seed leaves.',
    Juvenile:'Long blades with finely toothed edges line the shoots.',
    Growing:'The forks open into a low crown.',
    Maturing:'Slender shoots spread out along the main limbs.',
    Mature:'Inside each peach, a deeply pitted stone protects the next seed.'
  },
  pear:{
    Sapling:'The first glossy leaves unfold above the seed leaves.',
    Juvenile:'Oval leaves spread along the rising shoots.',
    Growing:'The side branches angle upward.',
    Maturing:'The lower limbs extend farther than the high ones.',
    Mature:'A broad base and rising branches give the pear its tapered outline.'
  },
  pomegranate:{
    Sapling:'The first narrow leaves open in opposite pairs.',
    Juvenile:'Several low branches spread away from the young stem.',
    Growing:'New forks widen the low crown.',
    Maturing:'Fine shoots fill the space between the spreading branches.',
    Mature:'The little crown on each pomegranate is part of the original flower.'
  },
  orange:{
    Sapling:'The first blades expand above the buried seed reserves.',
    Juvenile:'A narrow green wing runs along each leaf stalk.',
    Growing:'Short branches build a compact evergreen crown.',
    Maturing:'Overlapping oval leaves fill the outer canopy.',
    Mature:'The orange keeps its leaves as a new crop of flowers and fruit develops.'
  },
  olive:{
    Sapling:'Pairs of narrow leaves open along the new shoot.',
    Juvenile:'The leaves show a silvery underside as they turn.',
    Growing:'Low forks spread out from the thickening stem.',
    Maturing:'Many short shoots grow from the twisting limbs.',
    Mature:'Under the narrow evergreen leaves, each olive encloses a single stone.'
  },
  mango:{
    Sapling:'A leafy shoot rises above the large seed.',
    Juvenile:'Long, leathery blades hang from the young branches.',
    Growing:'Branches spread outward and divide near their tips.',
    Maturing:'The outer shoots form a broad, dense crown.',
    Mature:'A slender stalk supports each mango and the large, flat seed inside it.'
  },
  avocado:{
    Sapling:'A central shoot rises between the two halves of the seed.',
    Juvenile:'Broad leaves alternate along the extending stem.',
    Growing:'The main stem divides into spreading limbs.',
    Maturing:'Overlapping leaves form a dense evergreen crown.',
    Mature:'The two thick halves of an avocado seed store food for the next shoot.'
  },
  cacao:{
    Sapling:'The first tapering leaves open above the seed leaves.',
    Juvenile:'Large blades hang from the young branches.',
    Growing:'The upper branches spread above an exposed stretch of trunk.',
    Maturing:'Older wood beneath the canopy becomes a site for flowers.',
    Mature:'Cacao can carry its heavy pods directly on the trunk below the leaves.'
  },
  coffee:{
    Sapling:'The first pair of leaves opens above the seed coat.',
    Juvenile:'The edges of the new leaves ripple as the blades expand.',
    Growing:'Pairs of side branches extend from the upright stem.',
    Maturing:'Successive pairs of branches build distinct tiers.',
    Mature:'Inside a coffee cherry, two seeds usually lie side by side.'
  },
  magnolia:{
    Sapling:'The first broad leaves open above the seed leaves.',
    Juvenile:'Thick, glossy blades spread from the extending shoots.',
    Growing:'Stout side branches reach away from the trunk.',
    Maturing:'The growing tips extend beyond the older evergreen leaves.',
    Mature:'Each cone-shaped fruit cluster develops from a single magnolia flower.'
  },
  tulip:{
    Sapling:'A notch appears at the tip of the young leaves.',
    Juvenile:'Four broad lobes give the leaves their distinctive outline.',
    Growing:'A straight shoot leads the crown upward.',
    Maturing:'The crown rises above a long, clear trunk.',
    Mature:'Each upright fruit cluster can release a shower of tiny winged fruits.'
  },
  dogwood:{
    Sapling:'Two oval leaves open opposite each other.',
    Juvenile:'Curved veins follow the leaf margins toward the tip.',
    Growing:'Paired branches spread sideways.',
    Maturing:'Horizontal branches build a series of low tiers.',
    Mature:'Each cluster of tiny flowers can produce several red, single-seeded fruits.'
  },
  horse:{
    Sapling:'The young shoot draws on food stored inside the conker.',
    Juvenile:'Leaflets fan out from the end of a shared stalk.',
    Growing:'Strong branches angle upward.',
    Maturing:'The spreading limbs support a canopy of large, divided leaves.',
    Mature:'A green capsule protects the glossy brown conker until it splits open.'
  },
  flamboyant:{
    Sapling:'Tiny leaflets unfold along both sides of the divided leaf.',
    Juvenile:'Low branches radiate from the young trunk.',
    Growing:'The longest branches reach outward.',
    Maturing:'Wide limbs lift many fine shoots to the same level.',
    Mature:'A canopy of fernlike leaves stretches far beyond the low forks.'
  },
  cassia:{
    Sapling:'Paired leaflets open along a shared stalk.',
    Juvenile:'The leaf stalk ends in a final pair of leaflets.',
    Growing:'The upper limbs spread apart.',
    Maturing:'The branching tips extend over open spaces in the crown.',
    Mature:'Inside each long, dark pod, the seeds sit in separate chambers.'
  },
  spathodea:{
    Sapling:'The first divided leaves open along the stem.',
    Juvenile:'A single leaflet extends beyond the last pair on each leaf.',
    Growing:'Tall limbs spread into a broad crown.',
    Maturing:'Clusters of shoots gather at the ends of the branches.',
    Mature:'Upright capsules split open to release flat, winged seeds.'
  },
  cypress:{
    Sapling:'Fine needles line the young shoots in two rows.',
    Juvenile:'The upright shoot rises above new tiers of branches.',
    Growing:'Ridges spread outward at the base of the trunk.',
    Maturing:'The trunk tapers as the branches carry finer sprays.',
    Mature:'In autumn the feathery shoots turn russet and fall with their needles.'
  },
  redwood:{
    Sapling:'Small, flat needles open along the first shoots.',
    Juvenile:'The leading shoot grows taller than the branches around it.',
    Growing:'Lower branches drop away as the crown rises.',
    Maturing:'Short branches keep the crown narrow above the thickening trunk.',
    Mature:'Even this towering redwood bears its seeds in small woody cones.'
  }
}

type FlowerCues={bloom:string,set:string,ripening:string,ripe:string}
const flowers:Partial<Record<Form,FlowerCues>>={
  apple:{
    bloom:'Pink buds open into five pale petals on each short spur.',
    set:'The floral cup swells around the core.',
    ripening:'A red blush spreads over the skin.',
    ripe:'The pips sit inside the core.'
  },
  cherry:{
    bloom:'Clusters of white flowers open along the branches.',
    set:'A tiny cherry swells at the end of a stalk.',
    ripening:'Green cherries turn deep red.',
    ripe:'Each cherry holds one stone.'
  },
  peach:{
    bloom:'Pink flowers open along the shoots before the long leaves fill in.',
    set:'A hard stone forms inside the young peach.',
    ripening:'The flesh swells around the stone.',
    ripe:'The fuzzy skin turns gold.'
  },
  pear:{
    bloom:'White blossoms open before the new leaves fill the crown.',
    set:'The floral cup begins to swell.',
    ripening:'Each pear widens below its narrow neck.',
    ripe:'Pips fill the core.'
  },
  pomegranate:{
    bloom:'Crinkled scarlet petals open above a thick flower cup.',
    set:'The flower cup stays on the young fruit.',
    ripening:'The leathery rind deepens to red.',
    ripe:'Seeds fill the chambers.'
  },
  orange:{
    bloom:'Fragrant white flowers open among the evergreen leaves.',
    set:'Small green oranges take shape.',
    ripening:'The rind changes from green to orange.',
    ripe:'The fruit is full size.'
  },
  olive:{
    bloom:'Sprays of tiny cream flowers open between the narrow leaves.',
    set:'A small green olive forms around a stone.',
    ripening:'The skin darkens to violet.',
    ripe:'The olive is fully dark.'
  },
  mango:{
    bloom:'Tiny flowers open in broad sprays at the tips of the branches.',
    set:'A flat stone forms inside the young mango.',
    ripening:'The fruit swells on its slender stalk.',
    ripe:'The skin turns golden.'
  },
  avocado:{
    bloom:'Sprays of yellow-green flowers open among the broad leaves.',
    set:'A single seed grows inside each fruit.',
    ripening:'The lower end of the fruit fills out.',
    ripe:'The skin stays green.'
  },
  cacao:{
    bloom:'Look below the leaves. Tiny flowers open directly on the trunk.',
    set:'Small pods form against the bark.',
    ripening:'Ridges stand out on the swelling pods.',
    ripe:'The pods turn orange.'
  },
  coffee:{
    bloom:'White flowers cluster where pairs of leaves meet the stem.',
    set:'Small green coffee cherries form.',
    ripening:'The cherries turn bright red.',
    ripe:'The beans are the seeds.'
  },
  magnolia:{
    bloom:'Large ivory flowers open at the ends of stout shoots.',
    set:'Many tiny fruits form from one flower.',
    ripening:'The cluster takes on a cone shape.',
    ripe:'Red seeds lie inside.'
  },
  tulip:{
    bloom:'Upright, cup-shaped flowers open high in the crown.',
    set:'A cluster of winged fruits forms.',
    ripening:'The wings dry around the central stalk.',
    ripe:'The fruits can spin away.'
  },
  dogwood:{
    bloom:'Four broad white bracts frame a cluster of tiny flowers.',
    set:'Small fruits form in a tight cluster.',
    ripening:'The fruits turn bright red.',
    ripe:'Each holds one stone.'
  },
  horse:{
    bloom:'Tall clusters of white flowers rise above the fan-shaped leaves.',
    set:'A green capsule encloses the seed.',
    ripening:'The conker fills out inside its husk.',
    ripe:'The husk is ready to split.'
  },
  flamboyant:{
    bloom:'Scarlet flowers gather in clusters above the fine leaflets.',
    set:'Flat pods begin to lengthen.',
    ripening:'The long pods darken and harden.',
    ripe:'Seeds line each woody pod.'
  },
  cassia:{
    bloom:'Chains of yellow flowers hang below the spreading branches.',
    set:'Slender cylindrical pods hang down.',
    ripening:'The green pods turn dark brown.',
    ripe:'Each seed has its own chamber.'
  },
  spathodea:{
    bloom:'Orange-red trumpets open in clusters at the branch tips.',
    set:'Upright capsules form at the tips.',
    ripening:'Thin wings surround the seeds inside.',
    ripe:'The capsules dry and split.'
  }
}

export function growthNote(p:Species,stage:string):string{
  const {origin:o,form}=p
  const flower=flowers[form]
  switch(stage){
    case 'Root bud':return 'A bud swells on a lateral root of the parent tree.'
    case 'Root sucker':return 'The new shoot grows toward the surface, fed by its parent.'
    case 'Emerging':return 'The bud breaks through the soil surface.'
    case 'Young shoot':return form==='lomatia'?'Deep cuts divide the new leaves.':
      form==='zelkova'?'The first toothed leaves spread apart.':
      isConifer(p.family)?'The first needles spread around the new shoot.':'The first leaves unfold as the shoot grows taller.'
    case 'Flower fall':return 'The crimson flowers fade without producing fruit.'
    case 'Bird cache':return 'A Clark’s nutcracker buried these seeds. One was left behind.'
    case 'Host fork':return 'A bird left this seed in a pocket of humus on another tree.'
    case 'Aerial root':return 'A root follows the host trunk down toward the soil.'
    case 'Stranding':return 'The receding water leaves the fruit on the shore.'
    case 'Floating':if(o.kind==='float')return 'The buoyant fruit drifts with the tide.'
      return 'The young mangrove floats on its side.'
    case 'Settling':return 'The heavier end tips down.'
    case 'Rooting':if(form==='barringtonia')return 'The root grows through the fibrous husk into damp sand.'
      return 'Roots take hold in the mud.'
    case 'Acorn':return 'The pointed end splits.'
    case 'Fruit':return 'The coconut rests on its husk.'
    case 'Seed':
      if(form==='peach'||form==='cherry'||form==='olive'||form==='dogwood')return 'The stone splits open.'
      if(form==='avocado')return 'The two halves part.'
      return 'The first root emerges.'
    case 'Sprouting':
      if(o.route==='palm')return 'A shoot pushes through the husk.'
      if(o.route==='spear')return 'A narrow green spear rises.'
      if(o.route==='retained')return 'The shoot rises above the seed.'
      if(o.kind==='samara')return 'The wing stays behind as the shoot rises.'
      return 'A curved stem lifts the seed coat.'
    case 'Seedling':
      if(o.route==='propagule')return 'The first leaves unfold above the water.'
      if(o.route==='palm')return 'The seed feeds the unfolding shoot.'
      if(o.route==='spear')return 'The first blade opens close to the ground.'
      if(o.route==='retained')return 'Food stored in the seed fuels the first leaves.'
      if(o.cotyledons>2)return `A ring of ${o.cotyledons} seed leaves opens around the shoot.`
      return 'Two seed leaves unfold and begin to catch light.'
    case 'Sapling':case 'Juvenile':case 'Growing':case 'Maturing':case 'Mature':
      return crowns[form][stage]
    case 'Pollination':return !enclosedFlowers(form)?'Pollen reaches the female flower.':'A tiny wasp can carry pollen through the fig’s narrow opening.'
    case 'Budding':
      if(enclosedFlowers(form))return 'A hollow receptacle takes shape beside a leaf.'
      if(form==='jabuticaba'||form==='jackfruit')return 'Buds form on the trunk and heavy branches.'
      if(form==='cacao')return 'Buds appear on the older wood.'
      if(form==='coffee')return 'Buds gather at the bases of the leaves.'
      return p.display?.site==='terminal'?'Flower buds swell at the shoot tips.':'Flower buds swell along the branches.'
    case 'Bloom':
      if(form==='lomatia')return 'Crimson flowers open along a short stalk.'
      if(form==='zelkova')return 'Occasional small flowers open beside the leaves.'
      if(enclosedFlowers(form))return 'Tiny flowers open on the inner wall of the fig.'
      if(form==='ipe')return 'Pink trumpets open before the leaves emerge.'
      if(form==='bottlebrush')return 'A cylinder of red filaments wraps around the shoot.'
      if(form==='plumeria')return 'The petals overlap like the vanes of a pinwheel.'
      if(form==='cork')return 'Small female flowers open near the young leaves.'
      if(form==='jabuticaba')return 'Tufts of white stamens cover patches of bark.'
      if(form==='dentelle')return 'White petals open into narrow, lace-like fringes.'
      return flower?.bloom??'The first flowers open.'
    case 'Petal fall':
      if(form==='dove')return 'The two white bracts fade below the flower head.'
      if(form==='aspen'||form==='euphrates')return 'The pollinated catkin begins to hang lower.'
      if(form==='breadfruit')return 'The female flowers thicken together on a common axis.'
      if(form==='lychee')return 'Small ovaries start to swell along the panicle.'
      if(form==='dogwood')return 'The white bracts fade.'
      if(form==='magnolia'||form==='tulip')return 'The flower sheds its outer parts.'
      return 'The petals fall away.'
    case 'Fruit set':
      if(form==='zelkova')return 'Some flowers form a tiny fruit with no viable seed.'
      if(enclosedFlowers(form))return 'Many little fruits develop together within each fig.'
      if(form==='cashew')return 'The stalk swells behind the hooked fruit.'
      if(form==='japanese')return 'Two wings extend from the paired fruit.'
      if(form==='jackfruit')return 'Fruits from many flowers fuse together.'
      if(form==='plumeria')return 'Two long follicles begin to separate.'
      return flower?.set??'The flower gives way to a young fruit.'
    case 'Ripening':return flower?.ripening??'The fruit begins to ripen.'
    case 'Ripe fruit':
      if(form==='zelkova')return 'The sterile fruit cannot start a new tree.'
      if(form==='nutmeg')return 'The fruit opens to reveal a bright red aril around the seed.'
      if(form==='traveler')return 'The capsule opens around seeds with blue arils.'
      if(form==='jellyfish')return 'The dry valves spread out like spokes.'
      if(form==='rambutan')return 'The soft hairs on the red rind bend outward.'
      return flower?.ripe??'The fruit is ripe.'
    default:return ''
  }
}
