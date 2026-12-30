import type { Branch, Point, Specimen } from './tree.js'
import type { Species } from './catalog.js'
import {dispersalSite} from './dispersal.js'
import {fruitDevelopment} from './phenophase.js'

// Keep the source dataset's license distinct from the permissions for the specimen.
export function specimenAttribution({survey,treeVariety}:Species) {
  const dimensions=survey.crown
    ? 'Adult dimensions combine 30% log-linear fit and 70% open-grown reference.'
    : 'No fit was used. Adult dimensions come from an estimated open-grown reference.'
  return {
    treely:{
      license:'Treely export license',
      licenseUrl:'https://github.com/joelhoke/treely/blob/main/EXPORT_LICENSE.md'
    },
    tallo:{
      title:'Tallo v1.0.0', creators:'Jucker et al. (2022)',
      sourceUrl:'https://doi.org/10.5281/zenodo.6637599',
      paperUrl:'https://doi.org/10.1111/gcb.16302',
      license:'CC BY 4.0', licenseUrl:'https://creativecommons.org/licenses/by/4.0/',
      changes:'Treely counts records with matching names and positive measurements, excluding flagged heights and crown radii. '+dimensions+
        (treeVariety?' Cultivar adjustments are illustrative and use no cultivar-specific Tallo fit.':'')
    }
  }
}

export function pointAt(s:Specimen,b:Branch,j:number):Point {
  const k=4*(b.offset+j)
  return [s.centers[k],s.centers[k+1],s.centers[k+2]]
}
export function measure(s:Specimen,b:Branch) {
  const {centers:c}=s, parent=s.model.axes[b.parent]
  let length=0,last=0
  for(let j=1;j<b.path.length;j++) {
    const k=4*(b.offset+j)
    length+=Math.hypot(c[k]-c[k-4],c[k+1]-c[k-3],c[k+2]-c[k-2])
    if(c[k+3]>0)last=j
  }
  const vec=(k:number)=>[c[k]-c[k-4],c[k+1]-c[k-3],c[k+2]-c[k-2]]
  const u=vec((b.offset+1)*4),v=parent?vec((parent.offset+Math.max(1,b.site))*4):[0,1,0]
  const dot=u.reduce((acc,x,i)=>acc+x*v[i],0)/(Math.hypot(...u)*Math.hypot(...v))
  return {id:b.id,parent:b.parent,kind:b.kind,order:b.order,site:b.site,
    length_m:length,base_diameter_m:2*c[b.offset*4+3],tip_diameter_m:2*c[(b.offset+last)*4+3],
    angle_deg:Number.isFinite(dot)?Math.acos(Math.min(1,Math.max(-1,dot)))*180/Math.PI:null}
}
export function measurements(s:Specimen) {
  return s.model.axes.filter(b=>s.centers[4*b.offset+3]>0).map(b=>measure(s,b))
}
export function toCSV(s:Specimen) {
  const rows=measurements(s)
  const header=['model_version','species','seed','maturity','season',...Object.keys(rows[0]??measure(s,s.model.axes[0]))]
  return [header,...rows.map(r=>[s.model.version,s.model.species.id,s.model.seed,s.maturity,s.season,...Object.values(r)])].map(r=>r.join(',')).join('\r\n')+'\r\n'
}
export function toJSON(s:Specimen) {
  const {model,maturity,height,spread,dbh}=s
  return JSON.stringify({version:model.version,species:model.species.id,treeVariety:model.treeVariety,seed:model.seed,maturity,lifecycle:s.origin===model.species.rootOrigin?'root':undefined,profile:model.species,
    attribution:specimenAttribution(model.species),
    units:'meters, Y up. Stage is normalized development. Coordinates describe woody axes and frond midribs.',
    height,spread,dbh,phase:s.phase,season:s.season,seasonName:s.seasonName,seedling:s.seedling,reproduction:s.reproduction,
    reproductiveSite:maturity===1?dispersalSite(s):null,
    development:model.species.display&&maturity>.55?fruitDevelopment(model.species,s.season):null,
    detached:s.debris.map(({id,elapsed,airborne})=>({id,elapsed,airborne})),
    branches:measurements(s).map(row=>{
      const b=model.axes[row.id]
      return {...row,exposure:b.light,points:b.path.map((_,j)=>[...pointAt(s,b,j),s.centers[4*(b.offset+j)+3]])}
    })})
}
