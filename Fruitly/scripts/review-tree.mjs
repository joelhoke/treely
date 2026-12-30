import {generateTree} from '../../src/engine/index.ts'
import {speciesId} from '../../src/engine/fruitly/index.ts'
import {treeStudy} from '../attachment.ts'

export async function ripeTree(v){
  // A simulated loss leaves only the illustrative fruit, which deliberately
  // has no section controls. Test the next actual attachment in that case.
  const treeVariety=v.studyKind==='cultivar'?v.key:undefined
  for(let seed=42;seed<62;seed++){
    const model=generateTree({species:speciesId[v.kind],seed,treeVariety})
    const {h}=await treeStudy(model)
    if(!h.reason)return model
  }
  throw Error('No mature attachment found')
}
