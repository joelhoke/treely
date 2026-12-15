import type {Form} from './registry.js'
import {origin,type Origin} from './traits.js'

// Alternate establishment routes require evidence of a shoot arising from
// a root. Layering, coppicing and aerial support roots alone do not qualify.
const sources:Partial<Record<Form,[string,string]>>={
  maple:['US Forest Service · Sugar maple','https://research.fs.usda.gov/silvics/sugar-maple'],
  cherry:['EUFORGEN · Wild cherry','https://www.euforgen.org/species/prunus-avium'],
  olive:['Western Australian Herbarium · Olive','https://library.dbca.wa.gov.au/static/FullTextFiles/631350.pdf#page=138'],
  pomegranate:['APEDA · Pomegranate propagation','https://www.apeda.gov.in/apedawebsite/trade_promotion/study_report/Studies_ExportPromotionOfPomegranateFromIndia.pdf#page=20'],
  spathodea:['UF/IFAS · African tuliptree','https://ask.ifas.ufl.edu/publication/ST600/pdf#page=3'],
  commonFig:['CSBE · Edible fig','https://www.csbe.org/edible-fig-ficus-carica'],
  aspen:['US Forest Service · Quaking aspen','https://research.fs.usda.gov/feis/species-reviews/poptre'],
  locust:['NC State Extension · Black locust','https://plants.ces.ncsu.edu/plants/robinia-pseudoacacia/common-name/false-acacia/'],
  blackwood:['Ecolinc Victoria · Blackwood','https://bwvp.ecolinc.vic.edu.au/fieldguide/flora/blackwood'],
  blackSpruce:['US Forest Service · Black spruce regeneration','https://research.fs.usda.gov/feis/species-reviews/picmar'],
  beech:['US Forest Service · American beech','https://research.fs.usda.gov/silvics/american-beech'],
  alerce:['AGU · Fitzroya regeneration','https://agupubs.onlinelibrary.wiley.com/doi/full/10.1002/2015JG003098'],
  sweetgum:['US Forest Service · Sweetgum','https://research.fs.usda.gov/silvics/sweetgum'],
  elm:['US Forest Service · American elm','https://research.fs.usda.gov/silvics/american-elm'],
  liveOak:['Virginia Tech · Southern live oak','https://weedid.cals.vt.edu/profile/658/'],
  lime:['De Jaegere et al. · Small-leaved lime','https://www.mdpi.com/1999-4907/7/3/56'],
  silk:['NC State · Silktree','https://weeds.ces.ncsu.edu/wp-content/uploads/2018/10/neal_mimosa.pdf#page=2'],
  winterThorn:['ICRAF · Faidherbia albida','https://www.cifor-icraf.org/publications/downloads/Publications/PDFS/85_Faidherbia_albida_in_the_west_african.pdf#page=94'],
  mopane:['PROTA · Mopane','https://www.itto.int/files/itto_project_db_input/2595/Technical/E-PD-479-07-R2-M-Timbers-2-3.pdf#page=14'],
  nere:['Food Plants International · African locust bean','https://www.accessagriculture.org/sites/default/files/2026-01/Potentially%20Important%20Food%20Plants%20of%20The%20Gambia_English.pdf#page=27'],
  shea:['Shea regeneration in northern Togo','https://www.granthaalayahpublication.org/journals/granthaalayah/article/download/4764/4832/26848#page=11'],
  euphrates:['Wiehle et al. · Root suckering in Euphrates poplar','https://edocs.tib.eu/files/e01dd10/62506982X.pdf#page=49'],
  pepper:['University of California · Peruvian pepper tree','https://ucanr.edu/sites/HodelPalmsTrees/files/394059.pdf#page=15'],
  khejri:['Agroforestree Database · Khejri','https://db.agroforestri.id/species/properties/Prosopis_cineraria'],
  breadfruit:['University of Hawaiʻi · Breadfruit propagation','https://gms.ctahr.hawaii.edu/gs/handler/getmedia.ashx?dt=3&g=12&moid=3135#page=9'],
  persimmon:['NC State Extension · Asian persimmon','https://plants.ces.ncsu.edu/plants/diospyros-kaki/common-name/kaki/'],
}

export function alternateRoot(form:Form,seed:Origin,diameter:number){
  const reference=sources[form]
  if(!reference)return
  // Illustrative bud depth in mm. Scale the window to the base of the
  // displayed parent, independently of its seed or fruit dimensions.
  const depth=Math.round(Math.max(34,Math.min(205,diameter*164)))
  const intro=form==='maple'?'Sugar maple rarely sends up root suckers.':
    form==='blackSpruce'?'Black spruce can also sprout from roots, a separate process from branch layering.':
    form==='blackwood'?'Damaged blackwood roots can send up suckers.':
    'A bud on a spreading root can grow into a new stem called a root sucker.'
  return origin(seed.biome,seed.habitat,'root','sucker',depth,.28,0,
    intro+' The young shoot stays connected to the parent as it grows.',reference)
}
