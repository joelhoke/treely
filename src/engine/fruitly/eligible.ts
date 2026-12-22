import type {Form} from '../registry.js'

// Treely also shows carriers during establishment, before Inspect is available.
// Ginkgo and monkey puzzle show a seed alone. Lomatia has flowers only.
export const supportsStudy=(form:Form)=>form!=='ginkgo'&&form!=='araucaria'&&form!=='lomatia'

// Illustrative Treely dates are mapped to positions, never calendar dates.
// At .422 a stone fruit's phase reads “Fruit set” again. Keep moving
// forward through the expansion interval until ripening starts at .451.
export function studyStage(phase:string,season:number,drupe=false){
  const fraction=(start:number,end:number)=>Math.max(0,Math.min(.999,(season-start)/(end-start)))
  switch(phase){
    case 'Rest':case 'New bud':return 0
    case 'Bloom':case 'Enclosed flowers':return 1
    case 'Petal fall':case 'Pollination':return 2
    case 'Fruit set':
      if(drupe&&season>=.422)return 4+fraction(.346,.451)
      return 3+fraction(.255,drupe?.346:.451)
    case 'Pit hardening':return 4+fraction(.346,.451)
    case 'Ripening':return 5+fraction(.451,.624)
    default:return 6
  }
}
