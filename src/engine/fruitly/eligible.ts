import {fruitTime,type Display} from '../traits.js'
import type {Form} from '../registry.js'

// Treely also shows carriers during establishment, before Inspect is available.
// Ginkgo and monkey puzzle show a seed alone. Lomatia has flowers only.
export const supportsStudy=(form:Form)=>form!=='ginkgo'&&form!=='araucaria'&&form!=='lomatia'

// Illustrative Treely dates are mapped to positions, never calendar dates.
// At .422 a stone fruit's phase reads “Fruit set” again. Keep moving
// forward through the expansion interval until ripening starts at .451.
export function studyStage(phase:string,season:number,drupe=false,display?:Display){
  season=fruitTime(display,season)
  const fraction=(start:number,end:number)=>Math.max(0,Math.min(.999,(season-start)/(end-start)))
  switch(phase){
    case 'Rest':return 0
    // The spring stop is fully open. Continue through petal fall without
    // jumping from a mature flower straight to a bare ovary.
    case 'New bud':case 'Bloom':case 'Enclosed flowers':
      return season<.155?fraction(.04,.155):1+fraction(.155,.18)
    case 'Petal fall':case 'Pollination':return 2+fraction(.18,.255)
    case 'Fruit set':
      if(drupe&&season>=.422)return 4+fraction(.346,.451)
      // Without a separate pit-hardening interval, traverse expansion too.
      return drupe?3+fraction(.255,.346):3+2*fraction(.255,.451)
    case 'Pit hardening':return 4+fraction(.346,.451)
    case 'Ripening':return 5+fraction(.451,.624)
    default:return 6
  }
}
