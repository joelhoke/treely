import { fullLeaf, mix, seasonStops, smooth, type Species } from './engine/index.js'

// Age and season are normally independent. During playback, give flowering
// trees one reversible reproductive season. The juvenile canopy turns over
// before reproduction starts at .55.
export function floweringStage(tree:Species,maturity:number){
  if(!tree.display||tree.display.bloom==='cone')return
  const ramp=(a:number,b:number)=>smooth((maturity-a)/(b-a))
  const [bloom,set,ripe]=seasonStops
  if(maturity<=.55)return {season:mix(fullLeaf,1.04,ramp(.38,.55))%1}
  if(maturity<.8)return {
    season:mix(.04,bloom,ramp(.55,.72)),
    label:maturity<.66?'Budding':'Bloom'
  }
  if(maturity<.91){
    const season=mix(bloom,set,ramp(.8,.91))
    return {season,label:season<.184?'Bloom':season<.277?'Petal fall':'Fruit set'}
  }
  const season=mix(set,ripe,ramp(.91,.99))
  return {season,label:maturity===1?undefined:season<.45?'Fruit set':season<.624?'Ripening':'Ripe fruit'}
}
