import {clamp,mix,randomSource,smooth,type Model,type Point} from './tree.js'
import {dispersalSite,fruitSites} from './dispersal.js'

const {sin,cos,PI,hypot}=Math

// Approximate ranges for an isolated specimen, from a more sheltered or
// raised crown to one with light near the ground. These are shape controls,
// not an age, a survey prediction, or a fitted response to the weather.
function habit(m:Model,open:number){
  const form=m.species.form
  const range=(a:number,b:number)=>mix(a,b,open)
  // First permanent fork as a fraction of the leader, leader length and
  // horizontal reach relative to the scaffold sampled by the profile.
  if(m.treeVariety==='japanese-bloodgood')return {base:range(.15,.052),leader:range(1,1.22),reach:range(.91,.66)}
  if(m.treeVariety)return
  switch(form){
    case 'acerRubrum':return {base:range(.112,.044),leader:range(.92,.824),reach:range(1.09,1.24)}
    case 'corylusColurna':return {base:range(.17,.085),leader:range(.91,.777),reach:range(1.07,1.24)}
    case 'juglansRegia':return {base:range(.21,.067),leader:range(.94,.835),reach:1}
    case 'castaneaMollissima':return {base:range(.18,.037),leader:range(.93,.815),reach:range(1.04,1.18)}
    case 'pomegranate':return {base:range(.22,.12),leader:.99,reach:range(.93,.82)}
    case 'cedrusDeodara':return {base:range(.18,.123),leader:1.14,reach:1}
    case 'abiesConcolor':return {base:range(.158,.077),leader:range(.98,.833),reach:range(1.12,1.56)}
    case 'piceaPungens':return {base:range(.128,.065),leader:.97,reach:range(1.08,1.27)}
    case 'pinusStrobus':return {base:range(.233,.117),leader:range(.98,.832),reach:range(1.13,1.56)}
  }
}

/**
 * Grow the permanent crown from the same buds. Run after competition,
 * thinning and timing so a new posture never costs a bud or random draw.
 * Child segments always start on the repositioned parent, including the
 * short-lived branches active during the juvenile transition.
 */
export function openCrown(m:Model){
  const rng=randomSource(m.seed+0xa814),open=rng(),shape=habit(m,open)
  if(!shape)return
  const {axes,species:p}=m,stem=axes[0],f=p.form
  const cedar=f==='cedrusDeodara',fir=f==='abiesConcolor',spruce=f==='piceaPungens',pine=f==='pinusStrobus'
  const hazel=f==='corylusColurna',walnut=f==='juglansRegia',chestnut=f==='castaneaMollissima'
  const shrub=f==='pomegranate'&&open>.38,maple=m.treeVariety==='japanese-bloodgood',red=f==='acerRubrum'
  // The front-most spur gets a special slot in the fruit lottery. Keep
  // both that slot and the original adult replay on the same woody sites.
  const adult=m.sample({maturity:1})
  if(p.display){
    const first=fruitSites(m,p.display).sites[0]
    m.harvest={front:first.branch,focus:dispersalSite(adult).index}
  }
  const n=stem.path.length-1,H=stem.path[n][1]*shape.leader
  const first=Math.min(...axes.filter(b=>b.kind==='branch'&&b.shed>1&&b.order===1).map(b=>b.site))
  const crownBase=shrub?first/n:shape.base
  const level=(j:number)=>clamp((j-first)/(n-first))
  const lean=PI*2*rng()
  stem.path=stem.path.map(([x,,z],j)=>{
    const t=j/n
    // A sheltered side lets one leader take more sky, especially in
    // Bloodgood. The hazel retains its straight principal axis.
    const offset=H*(maple?.126:red?.09:cedar?.061:shrub?.039:0)*t**(cedar?9:2)
    const whorl=level(j)**(walnut||chestnut?1.39:hazel?1.16:1)
    const y=H*(j<first?crownBase*j/first:mix(crownBase,1,whorl))
    const bend=red?H*.036*sin(level(j)*5.7)*smooth(level(j)*3.1):0
    return [x+offset*cos(lean)+bend,y,z+offset*sin(lean)-.68*bend]
  })
  // Re-establish the same diameter at the original measurement plane.
  const j=stem.path.findIndex(v=>v[1]>1.3),a=stem.path[j-1][1]
  const dbh=2*mix(stem.radius[j-1],stem.radius[j],(1.3-a)/(stem.path[j][1]-a))
  const factor=adult.dbh!/dbh
  stem.radius=stem.radius.map(r=>r*factor)

  const levels=new Float32Array(axes.length),reaches=new Float32Array(axes.length)
  let rank=0
  for(const b of axes){
    if(!b.order)continue
    const primary=b.order===1,live=b.kind==='branch'&&b.shed>1
    const u=levels[b.id]=primary?level(b.site):levels[b.parent]
    const path=b.path,start=path[0],end=path[path.length-1]
    // Some pomegranates retain their low canes. The trained tree form
    // uses the same buds higher up, without adding a second set of shoots.
    if(shrub&&live&&primary)b.site=Math.max(1,Math.round(n*u**1.44))
    const base=axes[b.parent].path[b.site]
    if(!live){
      b.path=path.map(([x,y,z],i)=>[
        x+base[0]-start[0],
        y+(base[1]-start[1])*(b.kind==='root'?1-i/(path.length-1):1),
        z+base[2]-start[2]
      ])
      continue
    }
    // Open space between adjacent whorls lets lower laterals turn into
    // uneven gaps, while their insertions remain clustered on the stem.
    const slot=primary?rank++/p.count:u
    const sway=rng()*2-1,droop=.65+.7*rng()
    const d=hypot(end[0]-start[0],end[2]-start[2]),dy=end[1]-start[1]
    let reach=primary?shape.reach:reaches[b.parent]
    if(primary){
      if(cedar)reach*=1.04-.72*u**1.6
      if(spruce||fir)reach*=1-.027*u
      if(pine)reach*=1+.64*u
      if(hazel)reach*=1+.12*u
      if(maple)reach*=.91+.21*sway
      if(red)reach*=u===0?.88:1-.09*u
      if(chestnut)reach*=1+.22*(1-u)*u-.22*u*u
      if(shrub)reach*=.9+.12*sway+.44*u
    }
    reaches[b.id]=reach
    const terminal=b.order===p.orders
    const conifer=cedar||fir||pine||spruce
    const rise=hazel?.114+.032*u:chestnut?.151+.036*u:walnut?.134+.032*u:maple?.084+.065*u:
      shrub?.252+.037*u:.19+.091*u
    // The lowest red maple pair rises as two strong secondary leaders.
    // Shorter lateral limbs above them spread toward the outer canopy.
    const leader=red&&u===0
    const sweep=primary&&shrub&&u<.25
    const floor=H*(.022+.016*droop)
    const skirt=walnut||chestnut?(.019+.066*sin(PI*clamp(u/.39)))*(1-smooth((u-.27)/.16)):0
    const lift=H*(rise+.052*sway-skirt-(sweep&&slot<.14?.078:0))
    b.path=path.map(([x,y,z],j):Point=>{
      if(!j)return base
      const t=j/(path.length-1),bow=sin(PI*t),drift=y-start[1]-dy*t
      let vertical=y-start[1],radial=reach
      if(conifer){
        if(cedar){
          // Horizontal bough, then hanging lateral fans and whip tips.
          if(primary)vertical=drift*.55+d*(.11*bow+(.15*u+.067*sway-.11)*t)
          else if(b.order===2)vertical=drift+d*(.083*bow+(.13*sway-.095)*t)
          else{
            vertical=drift*.67-(terminal?1.52:.85)*droop*d*t**1.4
            radial*=1-.51*t
          }
        }else if(pine){
          if(primary)vertical=drift*.65+(.12+.24*sway)*d*t-.067*d*bow
          else vertical+=d*(terminal?.32:.16)*t
        }else{
          // Less vertical overlap between whorls at the lower skirt.
          if(primary){
            const spread=spruce?.68:.56
            vertical=drift*.51+(((spruce?.17:.089)*sway+.09*u-.052)*d+spread*(slot-u)*H)*t-.044*d*bow
          }else{
            vertical=vertical*.84+d*t*(terminal?.23:.033)
            if(spruce)vertical+=d*t*(.31*sway+.074)
          }
        }
      }else if(primary){
        if(red){
          vertical=H*(leader?.568:.179+.074*(1-u)+.068*sway+.101*sin(u*PI))*t+.38*drift
          radial*=1+.12*bow
        }else if(hazel){
          // Ease into the rising tip without the almost vertical elbow
          // that a heavily front-loaded horizontal reach would produce.
          const along=t*(1+.85*(1-t))
          radial*=1-.54*t*(1-t)/along
          vertical=t*t*lift+(y-start[1]-dy*t*t)*.81+H*.021*bow*bow*sin(6*t+4*sway)
        }else {
          const arch=(sweep?.109:shrub?.07:maple?.012:walnut||chestnut?.039:.058)*(1-u)*bow
          vertical=t*lift+arch*H+drift*.75
          if(sweep)radial*=.46+.54*t
        }
      }else{
        // Retain the upturned distal forks while letting the outer sprays
        // of the lowest scaffolds sweep back toward the ground.
        const down=(walnut?.36:chestnut?.32:hazel?.18:shrub?.3:.12)*(1-u)
        if(hazel)vertical=drift+t*clamp(dy,-d,d*1.28)
        const fan=maple?1.05:hazel?.87:shrub?.78:.48
        vertical=vertical*(.68+.13*u)+d*t*(fan*sway+.078*u-(terminal||b.order===3?down:0))
      }
      return [base[0]+radial*(x-start[0]),Math.max(Math.min(floor,base[1]),base[1]+vertical),base[2]+radial*(z-start[2])]
    })
    if(red){
      const support=axes[b.parent].radius[b.site]
      const gain=primary&&leader?support*.68/b.radius[0]:primary?1.67-.47*u:1.61
      b.radius=b.radius.map(r=>Math.min(.8*support,gain*r))
    }
    if(hazel&&b.order===2)b.radius=b.radius.map(r=>r*1.15)
    if(primary&&(hazel||walnut||chestnut||sweep)){
      const multiplier=sweep?1.62:1+(hazel?.27:.48)*(1-u)
      b.radius=b.radius.map(r=>Math.min(axes[b.parent].radius[b.site]*.78,r*multiplier))
    }
  }
}
