import {enclosedFlowers} from './traits.js'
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
  const cone=d?.bloom==='cone',drupe=stone.includes(f),core=pome.includes(f)
  const buds=ramp(season,.04,.143),shed=ramp(season,.183,.277)
  const size=cone?.7+.3*ramp(season,.21,.55)*(1-ramp(season,.78,.99)):
    buds*(1-ramp(season,.705,.866))
  const swell=drupe?.44*ramp(season,.2,.346)+.56*ramp(season,.422,.607):ramp(season,.197,.558)
  const ripe=ramp(season,.4,.647)
  const enclosed=enclosedFlowers(f)
  const phase=cone?'Cones':!size?'Rest':season<.18?(enclosed?'Enclosed flowers':'Bloom'):season<.255?(enclosed?'Pollination':'Petal fall'):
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
  if(f==='dogwood')note='Four showy bracts surround a cluster of tiny flowers. Individual flowers can set red drupes.'
  if(enclosed)note=season<.255?
    'Cutaway · The fig’s flowers face inward. A tiny opening called the ostiole connects the cavity to the outside.':
    'The fleshy receptacle enlarges around many small, one-seeded fruits.'
  if(f==='japanese'&&season>.255)note='Two winged fruits develop side by side. Each separates and spins away with one seed.'
  if(f==='nutmeg'&&season>.27)note='The yellow wall splits around a dark seed. The red net is the aril, the spice called mace.'
  if(f==='plumeria'&&season>.27)note='Two follicles develop from one flower. Each splits along one seam to free winged seeds.'
  if(f==='cork')note=season<.255?'Small male flowers hang in catkins. Female flowers develop separately.':'A scaly cup encloses the base of the acorn.'
  if(f==='jabuticaba')note='Older wood bears both the white flowers and the purple berries that follow them.'
  if(cone)note=['azores','bermuda'].includes(f)?'The fleshy, fused scales form a berry-like seed cone.':'Seeds develop on the scales of the cone.'
  if(f==='traveler')note='The boat-shaped bract protects the flowers. The capsule opens to reveal seeds wrapped in blue arils.'
  if(f==='bottlebrush')note='Scarlet filaments surround the axis. The leafy shoot grows beyond the flower cluster.'
  if(f==='daisy'||f==='cabbage')note='A ring of ray florets surrounds the tiny disc florets of a single flower head.'
  if(f==='jackfruit')note='Tiny flowers share a dense spike. Many of their structures fuse to form one multiple fruit.'
  if(f==='cashew'&&season>.21)note='The green hook is the true fruit. The red cashew apple develops from its swollen stalk.'
  if(f==='rambutan'&&season>.3)note='Soft spines cover the ripening rind. A fleshy coating surrounds the single seed.'
  if(f==='ipe'&&season<.21)note='Pink trumpets open in clusters while the branches are still bare.'
  if(f==='sausage')note='Dark flowers open at night. Long, strong stalks suspend woody fruit below the spreading branches.'
  if(f==='jellyfish'&&season>.27)note='The capsule spreads into a parasol of narrow valves around a central column.'
  if(f==='toromiro')note=season<.255?'Reconstruction from cultivated trees. The broad upper petal forms a banner.':'The growing pod holds a row of hard seeds.'
  return {size,shed,swell,ripe,phase,note,core,drupe}
}

/** If replay starts out of season, develop the same site to ripeness
 * before release. Restore the chosen season as the parent fades. */
export function replayParent(s:Specimen,t:number):Specimen{
  const p=s.model.species
  if(!p.display||s.season>=.647&&s.season<=.705)return s
  const next=s.season>.705?1.656:.656
  // When starting at fruit set, let the lens reach the woody capsule
  // before it opens. An earlier start still needs the full bloom cycle.
  const open=p.form==='traveler'&&s.season>=.31&&s.season<.52
  const season=mix(s.season,next,open?ramp(t,.16,.43):ramp(t,.005,.39))%1
  return {...s,season,reproduction:reproductiveState(p.display,1,season),seasonName:seasonName(p,season)}
}

export function releaseStage(s:Specimen,t:number,timing:ReplayTiming){
  const {form:f,origin:o,display:d}=s.model.species
  const {exposure:e,sinceContact}=releaseMotion(t,timing)
  const phase=(label:string,note:string)=>({label,note})
  if(t<releaseAt){
    if(d&&d.bloom!=='cone'){
      const at=fruitDevelopment(s.model.species,replayParent(s,t).season)
      if(at.phase!=='Mature fruit')return phase(at.phase,at.phase==='Rest'?'The next flowering cycle begins on this branch.':at.note)
    }
    if(f==='mangrove')return phase('Vivipary','The young plant grows while still attached to its parent.')
    if(f==='ginkgo')return phase('Seed coat','The soft outer layer belongs to the seed itself.')
    if(f==='palm')return phase('Coconut','The seed and its fibrous husk descend together.')
    if(f==='traveler')return phase('Open capsule','Three woody sections spread apart, revealing rows of blue arils.')
    if(d?.bloom==='cone'&&d.whole)return phase('Fleshy cone','A whole seed cone leaves the juniper shoot.')
    if(f==='pine'||d?.bloom==='cone')return phase('Cone','A seed is released from between the scales.')
    if(f==='oak'||f==='cork')return phase('Acorn','A shallow cup holds the base of the acorn.')
    if(f==='dragon')return phase('Dispersal','A single round seed comes free of the orange fruit.')
    if(f==='brazil')return phase('Dispersal','The heavy, woody fruit carries a whole cluster of seeds.')
    if(f==='maple')return phase('Dispersal','A single wing extends from one side of the fruit.')
    if(o.kind==='cotton')return phase('Dispersal','Fine silky fibers surround the seed.')
    if(aggregates.includes(f))return phase('Aggregate',f==='tulip'?'One winged fruit breaks away from the upright cluster.':'A red-coated seed comes free of the cone-shaped cluster.')
    if(f==='cassia')return phase('Dry pod','Seeds are freed when the tough, chambered pod is broken.')
    if(d?.kind==='pod'||f==='spathodea')return phase('Dry fruit','The seed separates from its dry fruit.')
    if(d?.whole)return phase('Mature fruit','The fruit separates from its stalk at maturity.')
    return phase('Dispersal',timing.wing?'A winged seed separates from the tree.':'A seed comes free above the ground.')
  }
  // Keep one short caption through the brief impact before the cutaway.
  if(timing.carrier&&sinceContact<.36){
    return phase(t<contactAt?'Falling':'Landing',f==='ginkgo'?'The fleshy seed drops to the ground.':'The fruit drops to the ground.')
  }
  if(t<contactAt){
    if(o.kind==='cotton')return phase('Falling','The fibers catch the air and slow the fall.')
    if(o.kind==='samara')return phase('Falling','The wing spins around the seed, slowing its descent.')
    if(o.kind==='double')return phase('Falling','Thin wings catch the air and slow the fall.')
    if(timing.wing)return phase('Falling','The thin wing catches the air and slows the falling seed.')
    if(f==='mangrove')return phase('Falling','A living propagule falls toward the water.')
    if(f==='palm')return phase('Falling','The thick husk cushions the seed.')
    if(f==='traveler')return phase('Falling','A dark seed slips from the lower section, still wrapped in its blue aril.')
    if(f==='oak'||f==='cork')return phase('Falling','The acorn falls clear of its cup.')
    return phase('Falling','The seed drops away from the branch.')
  }
  if(f==='mangrove')return phase('Floating','The buoyant propagule can drift before it tips upright and anchors in mud.')
  if(f==='palm')return phase('Intact husk','The embryo draws on endosperm inside the coconut as the first shoot emerges.')
  if(f==='oak'||f==='cork')return phase('Acorn','The shell protects the embryo. The root emerges first.')
  if(o.kind==='samara')return phase('Landing','The wing comes to rest beside the seed.')
  if(o.kind==='cotton')return phase('Landing','The seed settles among its silky fibers.')
  if(f==='dragon')return phase('Landing','The seed rests on the soil. Its first shoot will be a narrow green spear.')
  if(!timing.carrier)return phase('Landing',o.description.split('. ')[0].replace(/\.$/,'')+'.')
  if(f==='horse')return e<.64?phase('Capsule','The husk opens along seams to reveal the glossy conker.'):phase('Conker','The seed retains its large food reserves.')
  if(f==='brazil'||f==='cacao')return e<.62?phase('Opened fruit',f==='brazil'?'Agoutis gnaw through the woody shell. This cutaway shows the exposed nuts.':'Animals can break the pod and feed on the pulp. This cutaway follows one bean.'):phase('Seeds',f==='brazil'?'Some cached seeds escape retrieval and germinate.':'A moist bean can germinate soon after release.')
  if(f==='ginkgo')return e<.66?phase('Soft coat','The fleshy outer coat breaks down around the seed.'):phase('Stony coat','The resistant inner coat still protects the embryo.')
  if(f==='pomegranate')return phase('Arils','A split rind exposes the fleshy coverings around individual seeds.')
  if(e<.42)return phase('Softening','In this time-lapse, fallen fruit softens and its flesh begins to decay.')
  if(pome.includes(f))return phase('Core','Pulp breaks down around the core, exposing several pips. Follow one as it settles.')
  if(stone.includes(f))return phase('Stone','Flesh disappears around the hard stone. The seed remains inside it.')
  if(f==='coffee')return phase('Coffee seeds','The pulp breaks down around two seeds, each still enclosed in parchment.')
  return phase('Seed exposed',f==='avocado'?'Flesh softens around the large seed. Its cotyledons store food for the seedling.':'The flesh breaks down, exposing the seed within.')
}
