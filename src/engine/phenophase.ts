import {fruitTraits,studyNote} from './fruitly/collection.js'
import {feedsAfterLanding,feedsOnTree} from './fruitly/release.js'
import {fruitTime,fruitSeason,enclosedFlowers,hasFlight} from './traits.js'
import {mix,smooth,type Specimen} from './tree.js'
import type {Species} from './catalog.js'
import {reproductiveState} from './reproduction.js'
import {seasonName,seasonStops} from './development.js'
import {releaseAt,contactAt,releaseMotion,type ReplayTiming} from './dispersal.js'

const ramp=(v:number,a:number,b:number)=>smooth((v-a)/(b-a))
const stone=['peach','cherry','olive','mango','dogwood']
const pome=['apple','pear']
const aggregates=['magnolia','tulip']

/** Advance to the next flowering season. Hold the starting pose for the
 * drop, pass through rest, then give the expanding bud its own time. */
export function bloomTransition(from:number){
  const duration=4600,to=seasonStops[0]
  function at(ms:number){
    const t=ms/duration
    if(t<=.5)return mix(from,1.04,ramp(t,.18,.5))%1
    return mix(.04,to,ramp(t,.5,1))
  }
  function renewal(ms:number){
    const t=Math.max(0,Math.min(1,ms/duration))
    const drop=Math.min(1,t/.18),refocus=ramp(t,.16,.5)
    const phase=drop<1?'Fruit drop':t<=.5?'Rest':t<.85?'New bud':'Bloom'
    return {from,drop,refocus,progress:t,phase}
  }
  return {duration,to,at,renewal}
}
export type BloomRenewal=ReturnType<ReturnType<typeof bloomTransition>['renewal']>

/** One successful fruit set, independent of the number of flowers in the
 * canopy. Stages are illustrative, normalized phenology, never calendar dates. */
export function fruitDevelopment(p:Species,season:number){
  const f=p.form,d=p.display
  season=fruitTime(d,season)
  if(d?.kind==='none')return {
    size:ramp(season,.04,.143)*(1-ramp(season,.184,.301)),shed:ramp(season,.183,.277),swell:0,ripe:0,
    phase:season<.04||season>=.301?'Rest':season<.184?'Bloom':'Flower fall',
    note:'Crimson flowers with yellow anthers appear irregularly. No fruit or seed has been recorded.',core:false,drupe:false
  }
  const cone=d?.bloom==='cone',drupe=stone.includes(f)||fruitTraits[f]?.anatomy==='stone',core=pome.includes(f)||fruitTraits[f]?.anatomy==='pome'
  const buds=ramp(season,.04,.143),shed=ramp(season,.183,.277)
  const size=cone?.7+.3*ramp(season,.21,.55)*(1-ramp(season,.78,.99)):
    buds*(1-ramp(season,.705,.866))
  const swell=drupe?.44*ramp(season,.2,.346)+.56*ramp(season,.422,.607):ramp(season,.197,.558)
  const ripe=ramp(season,.4,.647)
  const enclosed=enclosedFlowers(f)
  const phase=cone?'Cones':!size?'Rest':season<.18?(enclosed?'Enclosed flowers':'Bloom'):season<.255?(enclosed||d?.petals===0?'Pollination':'Petal fall'):
    drupe&&season>=.346&&season<.422?'Pit hardening':season<.451?'Fruit set':season<.624?'Ripening':'Mature fruit'
  let note=season<.18?'Follow a single flower through successful pollination and fruit set.':
    season<.255?'After fertilization, the floral parts wither and the ovary begins to swell.':
    core?'The floral cup forms most of the flesh around a core of seed chambers.':
    drupe?'The inner fruit wall forms a protective stone around the seed.':
    aggregates.includes(f)?'Many ovaries of one flower form an aggregate of small fruits.':
    f==='cacao'?'A flower attached to the trunk develops into a ribbed pod containing many seeds.':
    f==='coffee'?'Two seeds usually develop side by side inside the coffee cherry.':
    f==='pomegranate'?'A leathery rind surrounds many seeds with a fleshy outer layer.':
    d?.kind==='pod'?'The ovary lengthens into a pod with a row of seeds.':
    d?.kind==='capsule'?'The dry capsule encloses the developing seeds.':
    'The ovary develops into a fruit while the ovules develop into seeds.'
  if(phase==='Pit hardening')note='Growth slows while the inner wall hardens. The flesh expands again before ripening.'
  if(f==='silkFloss')note=season<.25?'Five pink petals surround a pale staminal column.':'The capsule separates into valves around a mass of white floss and dark seeds.'
  if(f==='dove')note='Two white bracts hang beside the purple flower head. The fertile flower can form a single drupe.'
  if(f==='chilopsisLinearis'&&season<.255)note=season<.18?
    'Trumpets open in sequence from the base of each cluster toward the tip of a new shoot.':
    'The five lobes form a single flower tube. It falls away from the developing ovary.'
  if(f==='sandbox')note='The flat capsule dries into a ring of chambers. Each chamber holds a single seed.'
  if(f==='banksia')note=season<.255?'Hundreds of curved styles give the cream flower spike its brushlike outline.':
    'Woody follicles form in the old spike. Each pair of valves can open to release two winged seeds.'
  if(f==='sycamore')note=season<.255?'Tiny flowers form a round red head on a slender stalk.':
    'The green head dries to a tawny ball. Each tiny fruit leaves with a tuft of hairs when the head breaks up.'
  if(f==='apitong')note='Two sepals grow into long wings that remain attached to the fruit.'
  if(f==='cannonball')note='Woody fruit hangs on long stalks growing from the trunk.'
  if(f==='zelkova')note='Small flowers sometimes form in the leaf axils. Their fruit has no known viable seed.'
  if(f==='euphrates'||f==='aspen')note='On female trees, rows of small capsules open along a hanging catkin to release cottony seeds.'
  if(f==='dogwood')note='Four showy bracts surround a cluster of tiny flowers. Individual flowers can set red drupes.'
  if(enclosed)note=season<.255?
    'Cutaway · The fig’s flowers face inward. A tiny opening called the ostiole connects the cavity to the outside.':
    'The fleshy receptacle enlarges around many small, one-seeded fruits.'
  if((f==='japanese'||f==='bigleaf')&&season>.255)note='Two winged fruits develop side by side. Each separates and spins away with one seed.'
  if(f==='nutmeg'&&season>.27)note='The yellow wall splits around a dark seed. The red net is the aril, the spice called mace.'
  if(f==='plumeria'&&season>.27)note='Two follicles develop from one flower. Each splits along one seam to free winged seeds.'
  if(f==='cork')note=season<.255?'Small male flowers hang in catkins. Female flowers develop separately.':'A scaly cup encloses the base of the acorn.'
  if(f==='jabuticaba')note='Older wood bears both the white flowers and the purple berries that follow them.'
  if(cone)note=['azores','bermuda'].includes(f)?'The fleshy, fused scales form a berry-like seed cone.':'Seeds develop on the scales of the cone.'
  if(f==='rimu')note='The receptacle ripens red below a single exposed seed. Birds feed on the fleshy base.'
  if(f==='sheoak')note='Pairs of woody bracts separate to release small winged nuts. Sheoak is a flowering tree.'
  if(f==='traveler')note='The boat-shaped bract protects the flowers. The capsule opens to reveal seeds wrapped in blue arils.'
  if(f==='bottlebrush')note='Scarlet filaments surround the axis. The leafy shoot grows beyond the flower cluster.'
  if(f==='daisy'||f==='cabbage')note='A ring of ray florets surrounds the tiny disc florets of a single flower head.'
  if(f==='breadfruit')note='The female flower head develops into one multiple fruit. This seeded variety is Forari from Vanuatu.'
  if(f==='clove')note='Crimson buds are harvested for cloves. Buds left on the tree can open and set dark purple fruit.'
  if(f==='persimmon')note='The four broad calyx lobes persist as a leafy cap. This fruit developed after pollination.'
  if(f==='jackfruit')note='Tiny flowers share a dense spike. Many of their structures fuse to form one multiple fruit.'
  if(f==='cashew'&&season>.21)note='The green hook is the true fruit. The red cashew apple develops from its swollen stalk.'
  if(f==='rambutan'&&season>.3)note='Soft spines cover the ripening rind. A fleshy coating surrounds the single seed.'
  if(f==='ipe'&&season<.21)note='Pink trumpets open in clusters while the branches are still bare.'
  if(f==='sausage')note='Dark flowers open at night. Long, strong stalks suspend woody fruit below the spreading branches.'
  if(f==='jellyfish'&&season>.27)note='The capsule spreads into a parasol of narrow valves around a central column.'
  if(f==='toromiro')note=season<.255?'Reconstruction from cultivated trees. The broad upper petal forms a banner.':'The growing pod holds a row of hard seeds.'
  const entry=fruitTraits[f]
  if(phase==='Pollination'&&!enclosed)note='Pollen reaches the receptive part of a female flower. The ovary begins to swell.'
  if(entry&&!enclosed&&phase!=='Pit hardening'&&(cone||season>=.255&&size>0))
    note=studyNote(f,entry.anatomy)
  return {size,shed,swell,ripe,phase,note,core,drupe}
}

/** If replay starts out of season, develop the same site to ripeness
 * before release. Restore the chosen season as the parent fades. */
export function replayParent(s:Specimen,t:number):Specimen{
  const p=s.model.species
  const clock=fruitTime(p.display,s.season)
  if(!hasFlight(s.origin)||!p.display||clock>=.647&&clock<=.705)return s
  const next=fruitSeason(p.display,.656)+(clock>.705?1:0)
  // When starting at fruit set, let the lens reach the woody capsule
  // before it opens. An earlier start still needs the full bloom cycle.
  const open=['traveler','silkFloss','sandbox','banksia'].includes(p.form)&&s.season>=.31&&s.season<.52
  const season=mix(s.season,next,open?ramp(t,.105,.292):ramp(t,.005,.282))%1
  return {...s,season,reproduction:reproductiveState(p.display,1,season),seasonName:seasonName(p,season)}
}

export function releaseStage(s:Specimen,t:number,timing:ReplayTiming){
  const {form:f,origin:o,display:d}=s.model.species
  const {exposure:e,sinceContact}=releaseMotion(t,timing)
  const anatomy=fruitTraits[f]?.anatomy
  const pit=stone.includes(f)||anatomy==='stone',pip=pome.includes(f)||anatomy==='pome'
  const phase=(label:string,note:string)=>({label,note})
  if(t<releaseAt){
    if(d&&d.bloom!=='cone'){
      const at=fruitDevelopment(s.model.species,replayParent(s,t).season)
      if(at.phase!=='Mature fruit')return phase(at.phase,at.phase==='Rest'?'The next flowering cycle begins on this branch.':at.note)
    }
    if(t>.29&&feedsOnTree(f))return phase('Feeding',f==='cacao'?'Animals bite into the pod on the trunk and feed on the pulp. A bean comes free.':
      pit?'The flesh is eaten on the tree. The pit stays intact.':'Feeding on the tree frees the seed.')
    if(f==='sycamore')return phase('Breaking up','The dry head breaks apart. Each tiny fruit carries its seed and a tuft of hairs.')
    if(f==='silkFloss')return phase('Silk floss','The capsule opens. Fine white fibers surround the dark seeds.')
    if(f==='sandbox')return phase('Burst','As the capsule dries, its segments spring apart.')
    if(f==='banksia')return phase('Follicle','Two woody lips open to free a winged seed.')
    if(f==='apitong')return phase('Winged fruit','Two long wings grow from the calyx.')
    if(o.kind==='float')return phase('Buoyant fruit','The fruit will travel by water.')
    if(o.route==='propagule')return phase('Vivipary','The young plant grows while still attached to its parent.')
    if(f==='ginkgo')return phase('Seed coat','The soft outer layer belongs to the seed itself.')
    if(f==='palm')return phase('Coconut','The seed and its fibrous husk descend together.')
    if(f==='traveler')return phase('Open capsule','Three woody sections spread apart, revealing rows of blue arils.')
    if(anatomy==='fleshyCone')return phase('Fleshy cone',studyNote(f,anatomy))
    if(anatomy==='husk')return phase('Husk',studyNote(f,anatomy))
    if(d?.bloom==='cone'&&d.whole)return phase('Fleshy cone','A whole seed cone leaves the juniper shoot.')
    if(f==='pine'||d?.bloom==='cone')return phase('Cone','A seed is released from between the scales.')
    if(f==='oak'||f==='cork'||anatomy==='nut')return phase('Acorn','A shallow cup holds the base of the acorn.')
    if(f==='dragon')return phase('Dispersal','A single round seed comes free of the orange fruit.')
    if(f==='brazil')return phase('Dispersal','The heavy, woody fruit carries a whole cluster of seeds.')
    if(f==='maple'||o.kind==='samara')return phase('Dispersal','A single wing extends from one side of the fruit.')
    if(o.kind==='cotton')return phase('Dispersal','Fine silky fibers surround the seed.')
    if(aggregates.includes(f))return phase('Aggregate',f==='tulip'?'One winged fruit breaks away from the upright cluster.':'A red-coated seed comes free of the cone-shaped cluster.')
    if(f==='cassia')return phase('Dry pod','Seeds are freed when the tough, chambered pod is broken.')
    if(d?.kind==='pod'||f==='spathodea')return phase('Dry fruit','The seed separates from its dry fruit.')
    if(d?.whole)return phase('Mature fruit','The fruit separates from its stalk at maturity.')
    return phase('Dispersal',timing.wing?'A winged seed separates from the tree.':'A seed comes free above the ground.')
  }
  if(f==='cannonball'&&t>=contactAt)return phase('Impact','The brittle shell cracks and exposes the seeds in pale pulp.')
  if(o.kind==='float')return t<contactAt?phase('Falling','The fruit drops into the water.'):phase('Floating','The fruit drifts toward the shore.')
  if(f==='apitong'&&t<contactAt)return phase('Spinning','Two wings turn together above the fruit.')
  if(f==='sandbox'&&t<contactAt)return phase('Scattering','A flat seed flies clear of its chamber.')
  // Keep one short caption through the brief impact before feeding or opening.
  if(timing.carrier&&sinceContact<.36){
    return phase(t<contactAt?'Falling':'Landing',f==='ginkgo'?'The fleshy seed drops to the ground.':'The fruit drops to the ground.')
  }
  if(t<contactAt){
    if(f==='cacao')return phase('Bean','A bean leaves the bitten pod on the trunk.')
    if(feedsOnTree(f)&&pit)return phase('Pit','The pit falls with the seed protected inside.')
    if(o.kind==='cotton')return phase('Falling','The fibers catch the air and slow the fall.')
    if(o.kind==='samara')return phase('Falling','The wing spins around the seed, slowing its descent.')
    if(o.kind==='double')return phase('Falling','Thin wings catch the air and slow the fall.')
    if(timing.wing)return phase('Falling','The thin wing catches the air and slows the falling seed.')
    if(o.route==='propagule')return phase('Falling','A living propagule falls toward the water.')
    if(f==='palm')return phase('Falling','The thick husk cushions the seed.')
    if(f==='traveler')return phase('Falling','A dark seed slips from the lower section, still wrapped in its blue aril.')
    if(f==='oak'||f==='cork'||anatomy==='nut')return phase('Falling','The acorn falls clear of its cup.')
    return phase('Falling','The seed drops away from the branch.')
  }
  if(o.route==='propagule')return phase('Floating','The buoyant propagule can drift before it tips upright and anchors in mud.')
  if(f==='palm')return phase('Intact husk','The embryo draws on endosperm inside the coconut as the first shoot emerges.')
  if(f==='oak'||f==='cork'||anatomy==='nut')return phase('Acorn','The shell protects the embryo. The root emerges first.')
  if(o.kind==='samara')return phase('Landing','The wing comes to rest beside the seed.')
  if(o.kind==='cotton')return phase('Landing','The seed settles among its silky fibers.')
  if(f==='cacao')return phase('Landing','A moist bean can germinate soon after release.')
  if(f==='banksia')return phase('Landing','The winged seed comes to rest on the soil.')
  if(f==='dragon')return phase('Landing','The seed rests on the soil. Its first shoot will be a narrow green spear.')
  if(!timing.carrier)return phase('Landing',o.description.split('. ')[0].replace(/\.$/,'')+'.')
  if(feedsAfterLanding(f)&&e>=.64&&e<.88)return phase('Decay','The remaining flesh breaks down around the seed.')
  if(feedsAfterLanding(f))return phase(e<.64?'Feeding':pip?'Pip':pit?'Pit':'Seed',
    pip?'Bites expose the core. Follow one pip as it comes free.':pit?'The flesh is eaten after the fruit falls. The pit stays intact.':'Feeding on the fallen fruit frees the seeds.')
  if(f==='cassia'||f==='kowhai')return phase('Dry pod','The fallen pod breaks apart and releases its seeds.')
  if(f==='durian')return phase('Rind','The spiny rind splits open, exposing the seeds inside.')
  if(f==='macadamia')return phase('Husk','The husk splits, leaving a hard round shell around the kernel.')
  if(f==='horse')return e<.64?phase('Capsule','The husk opens along seams to reveal the glossy conker.'):phase('Conker','The seed retains its large food reserves.')
  if(f==='brazil')return e<.62?phase('Gnawing','An agouti gnaws through the woody fruit after it falls.'):phase('Seed','The agouti carries away an intact seed. Some cached seeds germinate.')
  if(f==='ginkgo')return e<.66?phase('Soft coat','The fleshy outer coat breaks down around the seed.'):phase('Stony coat','The resistant inner coat still protects the embryo.')
  if(f==='pomegranate')return phase('Arils','A split rind exposes the fleshy coverings around individual seeds.')
  if(e<.42)return phase('Softening','In this time-lapse, fallen fruit softens and its flesh begins to decay.')
  return phase('Seed exposed','The flesh breaks down, exposing the seed within.')
}
