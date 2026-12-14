// Dimensions in metres describe a representative flower or floral display
// and one fruit, capsule or cone. They are illustrative display parameters.
export type FruitShape='round'|'drupe'|'pear'|'ribbed'|'pod'|'cone'|'stone'|'capsule'
type Bloom='single'|'spray'|'candle'|'hanging'|'trumpet'|'cup'|'cone'
function display(bloom:Bloom,petals:number,color:string,diameter:number,kind:FruitShape,fruitColor:string,fruitLength:number,fruitWidth:number,site:'terminal'|'limb'|'stem'='terminal',whole=false){
  return {bloom,petals,color,diameter,kind,fruitColor,fruitLength,fruitWidth,site,whole}
}
export type Display=ReturnType<typeof display>
export const displays:Partial<Record<string,Display>>={
  apple:display('single',5,'#fff1f3',.043,'round','#cb3028',.078,.082,'limb',true),
  cherry:display('single',5,'#fff5f5',.032,'drupe','#a50923',.024,.024,'limb',true),
  peach:display('single',5,'#f892b8',.042,'drupe','#f78848',.071,.072,'limb',true),
  pear:display('single',5,'#fffdf1',.039,'pear','#c2b344',.105,.071,'limb',true),
  pomegranate:display('cup',6,'#f2391e',.044,'ribbed','#c33328',.088,.09,'limb',true),
  orange:display('single',5,'#fffdec',.034,'round','#ff8d09',.084,.081,'limb',true),
  olive:display('spray',4,'#faf7cf',.055,'drupe','#4a273b',.026,.017,'limb',true),
  mango:display('spray',5,'#ebc392',.25,'stone','#efa948',.135,.092,'terminal',true),
  avocado:display('spray',6,'#e5ed9a',.14,'pear','#425825',.16,.086,'limb',true),
  cacao:display('single',5,'#ffecde',.023,'ribbed','#dc7620',.217,.092,'stem',true),
  coffee:display('single',5,'#fffef5',.027,'drupe','#dc1820',.016,.012,'limb',true),
  magnolia:display('cup',9,'#fffde2',.235,'cone','#b36a45',.117,.043),
  tulip:display('cup',6,'#ffcc54',.064,'cone','#a7924b',.068,.032),
  dogwood:display('single',4,'#fff5ec',.092,'drupe','#c71f1a',.015,.008,'terminal',true),
  horse:display('candle',5,'#ffe9da',.248,'capsule','#92a04c',.06,.055,'terminal',true),
  flamboyant:display('spray',5,'#ff4023',.215,'pod','#643922',.457,.05),
  cassia:display('hanging',5,'#ffcf19',.42,'pod','#503223',.453,.022),
  spathodea:display('trumpet',5,'#ff4f15',.174,'capsule','#926234',.192,.044),
  cypress:display('cone',0,'#bfc16f',.029,'cone','#827342',.031,.03),
  redwood:display('cone',0,'#d6ac64',.012,'cone','#995a2d',.027,.02)
}


/** A normalized visual cycle independent of growth and of foliage retention.
 * No dates, age at first reproduction, pollination or yield are inferred. */
export function reproductiveState(display:Display|undefined,maturity:number,position:number){
  if(!display)return null
  const ramp=(x:number,a:number,b:number)=>{
    const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
    return t*t*(3-2*t)
  }
  const adult=ramp(maturity,.55,.84),t=position%1,cone=display.bloom==='cone'
  const bloom=cone?0:adult*ramp(t,.04,.143)*(1-ramp(t,.184,.301))
  const fruit=adult*(cone?.7+.3*ramp(t,.21,.55)*(1-ramp(t,.78,.99)):
    ramp(t,.219,.48)*(1-ramp(t,.705,.866)))
  const ripe=ramp(t,.38,.647)*(1-ramp(t,.9,1))
  const label=adult===0?'Juvenile':cone?'Cones':bloom>fruit?'Bloom':fruit>0?ripe>.72?'Ripe fruit':'Fruit set':'Rest'
  return {bloom,fruit,ripe:fruit?ripe:0,label}
}
