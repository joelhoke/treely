import * as T from 'three'
import type {forms} from '../engine/expansion/forms.js'
import {randomSource,smooth,type Species} from '../engine/index.js'

// A seed, nut or stone is the exposed dispersal unit at the end of replay.
// This table follows the taxon accounts in the atlas. Pigments and ratios
// illustrate surface differences. The engine retains the reference length.
type Shape='pit'|'almond'|'stone'|'pip'|'walnut'|'pecan'|'hickory'|'chestnut'|'citrus'|
  'eye'|'bean'|'sapote'|'angular'|'ridged'|'date'|'coffee'|'palm'|'triangle'|'wing'|'acorn'|'float'|'pencil'
type Wing='maple'|'pine'|'ash'|'disc'|'rim'|'bract'|'bladder'|'lime'|'paired'|'three'|'four'|'sal'
type Finish=[shape:Shape,pigment:string,breadth:number,wing?:Wing]

const coats:Record<keyof typeof forms,Finish>={
  prunusArmeniaca:['pit','#ce9253',1],
  prunusDomestica:['pit','#b97f4e',.91],
  prunusCerasus:['stone','#dca363',1.18],
  pyrusPyrifolia:['pip','#522a18',.92],
  cydoniaOblonga:['pip','#743b21',.87],
  diospyrosVirginiana:['pip','#894423',1.03],
  juglansRegia:['walnut','#be884e',1.06],
  caryaIllinoinensis:['pecan','#b87842',1],
  prunusSalicina:['pit','#cd954a',.96],
  eriobotryaJaponica:['eye','#642c14',1.14],
  ziziphusJujuba:['pit','#b7834a',.82],
  asiminaTriloba:['bean','#472619',1.07],
  cornusMas:['pit','#d9ad73',.87],
  morusAlba:['pip','#dab36d',1],
  morusRubra:['pip','#c89353',.89],
  amelanchierArborea:['pip','#814424',1],
  prunusAmygdalus:['almond','#dfb57a',.79],
  pistaciaVera:['pit','#f2ddb2',.84],
  juglansNigra:['walnut','#59412a',1.1],
  caryaOvata:['hickory','#e1bf8a',1.16],
  caryaLaciniosa:['hickory','#c8a86d',1.19],
  castaneaMollissima:['chestnut','#8a401d',1.09],
  castaneaCrenata:['chestnut','#733218',1.12],
  corylusColurna:['chestnut','#a06230',1],
  citrusLimon:['citrus','#efe1b2',.87],
  citrusMaxima:['citrus','#eee4b6',.93],
  citrusReticulata:['citrus','#f5e4aa',.88],
  citrusMedica:['citrus','#f3dca3',.9],
  citrusAurantiifolia:['citrus','#fbecbd',.94],
  citrusAustralasica:['citrus','#e6d3a3',.84],
  aegleMarmelos:['pip','#ceb583',1.03],
  limoniaAcidissima:['pip','#d2ae70',.92],
  dimocarpusLongan:['eye','#22191a',1.29],
  garciniaMangostana:['bean','#8c5234',1.09],
  lansiumDomesticum:['bean','#839047',.87],
  nepheliumRamboutanAke:['pip','#a36f44',1.08],
  sandoricumKoetjape:['bean','#b08149',1.08],
  syzygiumJambos:['stone','#9b7849',1.17],
  syzygiumCumini:['bean','#c8ab78',1.12],
  syzygiumSamarangense:['stone','#b78a59',1.25],
  psidiumGuajava:['angular','#e1c182',1.07],
  accaSellowiana:['pip','#d8b078',.98],
  manilkaraZapota:['sapote','#231918',.86],
  pouteriaSapota:['sapote','#552510',1],
  chrysophyllumCainito:['sapote','#482113',.9],
  diospyrosNigra:['pip','#50311d',1.03],
  lucumaCampechiana:['sapote','#683116',1.12],
  lucumaBifera:['sapote','#562610',1.13],
  annonaCherimola:['bean','#2c211b',.88],
  annonaMuricata:['bean','#3d2419',.94],
  annonaSquamosa:['bean','#351f16',.83],
  annonaGlabra:['bean','#be9459',1.04],
  ingaEdulis:['bean','#54341f',1.13],
  theobromaGrandiflorum:['bean','#a26943',1.07],
  eugeniaUniflora:['stone','#ca9d62',1.2],
  spondiasMombin:['ridged','#c29961',1.02],
  sideroxylonSpinosum:['hickory','#ab7641',1.15],
  irvingiaGabonensis:['pit','#9d6837',.98],
  dacryodesEdulis:['ridged','#b68a5c',1.12],
  gambeyaAlbida:['sapote','#6d351c',.93],
  diospyrosMespiliformis:['pip','#532712',1.07],
  balanitesAegyptiaca:['ridged','#cc9c59',.93],
  ceratoniaSiliqua:['bean','#74321d',1.09],
  treculiaAfricana:['stone','#b5844d',1.01],
  phoenixDactylifera:['date','#ae6837',.84],
  phoenixCanariensis:['date','#85502c',.98],
  elaeisGuineensis:['palm','#392417',1.19],
  bactrisGasipaes:['palm','#512c1d',1.21],
  euterpeOleracea:['palm','#af8b56',1.32],
  arengaPinnata:['palm','#623b24',1.15],
  borassusFlabellifer:['palm','#a7723d',1.24],
  jubaeaChilensis:['palm','#8c592e',1.29],
  laurusNobilis:['stone','#946342',1.27],
  camphoraOfficinarum:['stone','#906338',1.18],
  canangaOdorata:['pip','#322218',.87],
  moringaOleifera:['angular','#705036',1.18,'three'],
  pimentaDioica:['stone','#6e3f26',1.19],
  canariumOvatum:['triangle','#6b4027',.91],
  azadirachtaIndica:['ridged','#cfac73',.89],
  coffeaCanephora:['coffee','#9b9966',1],
  quercusAlba:['acorn','#995929',1.01],
  quercusRubra:['acorn','#874724',1.16],
  quercusVelutina:['acorn','#733e1c',1.13],
  quercusMacrocarpa:['acorn','#a76932',1.09],
  quercusPalustris:['acorn','#855128',1.16],
  quercusBicolor:['acorn','#aa7340',1.03],
  quercusMuehlenbergii:['acorn','#925523',1.08],
  quercusPhellos:['acorn','#784522',1.12],
  acerRubrum:['wing','#934d2c',1.08,'maple'],
  acerSaccharinum:['wing','#a79144',1.18,'maple'],
  acerNegundo:['wing','#977337',.9,'maple'],
  acerPensylvanicum:['wing','#b88d45',.97,'maple'],
  betulaNigra:['wing','#9e6834',1.12,'disc'],
  betulaAlleghaniensis:['wing','#9b5e2d',1.03,'disc'],
  carpinusCaroliniana:['ridged','#b49745',1.08,'bract'],
  ostryaVirginiana:['ridged','#b7843c',1.08,'bladder'],
  cercisCanadensis:['bean','#7c3819',.89],
  celtisOccidentalis:['stone','#b88c57',1.21],
  gleditsiaTriacanthos:['bean','#834423',1],
  gymnocladusDioicus:['eye','#432215',1.22],
  catalpaSpeciosa:['wing','#b58649',1.07,'paired'],
  tiliaAmericana:['ridged','#98712a',1.15,'lime'],
  nyssaSylvatica:['ridged','#ae8651',.98],
  sassafrasAlbidum:['stone','#654021',1.13],
  populusDeltoides:['pip','#bd884b',.93],
  salixNigra:['pip','#bc9352',.9],
  fraxinusPennsylvanica:['wing','#b08545',.9,'ash'],
  fraxinusAmericana:['wing','#9a6b34',.98,'ash'],
  alnusRubra:['wing','#9c6339',.9,'rim'],
  prunusSerotina:['stone','#c89859',1.19],
  ilexOpaca:['ridged','#d3a65d',.88],
  aesculusGlabra:['eye','#763c1e',1.13],
  quercusLobata:['acorn','#a66230',.86],
  quercusAgrifolia:['acorn','#8d4c23',.84],
  quercusKelloggii:['acorn','#8e5227',.95],
  quercusGarryana:['acorn','#b37536',1.01],
  arbutusMenziesii:['angular','#c59153',1.07],
  umbellulariaCalifornica:['stone','#a66f37',1.18],
  aesculusCalifornica:['eye','#924918',1.09],
  quercusChrysolepis:['acorn','#9f632e',.96],
  fagusSylvatica:['triangle','#8b4222',.87],
  quercusPetraea:['acorn','#9b5727',.98],
  quercusIlex:['acorn','#985021',.89],
  quercusPubescens:['acorn','#a36031',.97],
  tiliaPlatyphyllos:['ridged','#9b7432',1.13,'lime'],
  fraxinusExcelsior:['wing','#a6753b',.89,'ash'],
  ulmusGlabra:['wing','#9d7546',1.09,'disc'],
  alnusGlutinosa:['wing','#9b5c31',.95,'rim'],
  acerPlatanoides:['wing','#ac8648',1.12,'maple'],
  acerCampestre:['wing','#91642d',1.04,'maple'],
  acerPseudoplatanus:['wing','#92713d',1.18,'maple'],
  populusTremula:['pip','#a47846',.9],
  populusNigra:['pip','#cfa459',.97],
  salixAlba:['pip','#bc854d',.92],
  sorbusAucuparia:['pip','#7a4023',.89],
  malusSylvestris:['pip','#562917',.98],
  cercidiphyllumJaponicum:['wing','#99653d',.82,'pine'],
  zelkovaSerrata:['angular','#916533',1.15],
  ulmusParvifolia:['wing','#af8443',1.14,'disc'],
  cornusKousa:['ridged','#95602d',1.09],
  pistaciaChinensis:['stone','#725236',1.24],
  styphnolobiumJaponicum:['bean','#8c5c31',1.06],
  paulowniaTomentosa:['wing','#bc924b',1.04,'disc'],
  liriodendronChinense:['wing','#ac7446',.83,'ash'],
  cercisChinensis:['bean','#7b3f24',.95],
  lagerstroemiaIndica:['wing','#915227',.96,'pine'],
  styraxJaponicus:['pit','#b58a4a',1.07],
  stewartiaPseudocamellia:['angular','#b97e39',.92],
  prunusMume:['pit','#bb8247',1.11],
  magnoliaStellata:['eye','#ce4427',.98],
  camelliaJaponica:['eye','#874520',1.14],
  magnoliaKobus:['eye','#d13d1e',1.02],
  pinusStrobus:['wing','#974c2c',1.09,'pine'],
  pinusPonderosa:['wing','#533421',1.12,'pine'],
  pinusLambertiana:['wing','#5c3521',1.08,'pine'],
  pinusContorta:['wing','#251c18',1.02,'pine'],
  pinusTaeda:['wing','#6a442b',.98,'pine'],
  pinusPalustris:['wing','#7c4925',1.11,'pine'],
  pinusBanksiana:['wing','#402520',.91,'pine'],
  pinusRadiata:['wing','#61412e',1.13,'pine'],
  abiesBalsamea:['angular','#9e673b',1.14,'pine'],
  abiesProcera:['angular','#b27c47',1.17,'pine'],
  abiesConcolor:['angular','#a86936',1.09,'pine'],
  piceaSitchensis:['wing','#604021',1.01,'pine'],
  piceaGlauca:['wing','#764628',.93,'pine'],
  piceaPungens:['wing','#633a23',.96,'pine'],
  tsugaCanadensis:['wing','#aa6b38',1.07,'pine'],
  larixOccidentalis:['wing','#9b512e',1.02,'pine'],
  pinusSylvestris:['wing','#322621',.97,'pine'],
  pinusPinaster:['wing','#432c1d',1.15,'pine'],
  abiesAlba:['angular','#b8874c',1.12,'pine'],
  cedrusDeodara:['angular','#9f6431',1.17,'pine'],
  chamaecyparisObtusa:['angular','#9e622e',.88,'rim'],
  cupressusSempervirens:['angular','#8a5628',.96,'rim'],
  cryptomeriaJaponica:['angular','#986030',.91,'rim'],
  pinusWallichiana:['wing','#523621',.95,'pine'],
  khayaIvorensis:['wing','#99602c',1.22,'disc'],
  miliciaExcelsa:['pip','#c08d47',.92],
  pericopsisElata:['bean','#9b5826',1.13],
  entandrophragmaCylindricum:['wing','#9d5b2a',.84,'pine'],
  pterocarpusSoyauxii:['wing','#9e6130',1.13,'disc'],
  lovoaTrichilioides:['wing','#944c24',.89,'pine'],
  pentaclethraMacrophylla:['bean','#5a2a14',1.12],
  triplochitonScleroxylon:['wing','#946335',1.16,'maple'],
  adansoniaZa:['bean','#6e523d',1.07],
  senegaliaSenegal:['bean','#9d5b29',1.11],
  vachelliaErioloba:['bean','#80401c',1.17],
  vachelliaDrepanolobium:['bean','#7d4726',1.05],
  combretumImberbe:['ridged','#9d6932',1.17,'four'],
  dalbergiaMelanoxylon:['bean','#865432',1.16],
  trichiliaEmetica:['eye','#421c11',.95],
  aloidendronDichotomum:['wing','#513326',.91,'rim'],
  tectonaGrandis:['ridged','#b38b56',1.32],
  shoreaRobusta:['ridged','#8b6032',1.11,'sal'],
  dalbergiaSissoo:['bean','#94481f',1.06],
  madhucaLongifolia:['sapote','#652f17',.96],
  ficusReligiosa:['angular','#d0a564',1.04],
  ficusRacemosa:['angular','#c49852',1.01],
  neolamarckiaCadamba:['angular','#b69259',.94],
  phyllanthusEmblica:['ridged','#d5af6f',1.11],
  swieteniaMacrophylla:['wing','#894621',1.08,'pine'],
  cedrelaOdorata:['wing','#b87337',.96,'pine'],
  ochromaPyramidale:['pip','#703f20',.93],
  swieteniaMahagoni:['wing','#995427',1.14,'pine'],
  burseraSimaruba:['eye','#a23521',1.14],
  guaiacumOfficinale:['eye','#be3b25',.96],
  dipteryxOdorata:['walnut','#38221a',.85],
  hymenaeaCourbaril:['bean','#94471e',1.09],
  erythrinaCristaGalli:['bean','#70321f',1.02],
  handroanthusChrysotrichus:['wing','#996133',1.09,'paired'],
  tabebuiaRosea:['wing','#aa6733',1.13,'paired'],
  embothriumCoccineum:['wing','#965628',.99,'pine'],
  lumaApiculata:['pip','#998049',.88],
  crinodendronHookerianum:['bean','#673723',.97],
  samaneaSaman:['bean','#703313',1.05],
  nothofagusDombeyi:['triangle','#995025',.9],
  eucalyptusCamaldulensis:['angular','#ad783f',1.04],
  eucalyptusPauciflora:['angular','#483128',.9],
  eucalyptusMarginata:['angular','#4d3023',.97],
  eucalyptusDiversicolor:['angular','#633b23',1.02],
  corymbiaMaculata:['angular','#642f1f',1.12],
  corymbiaCitriodora:['angular','#9a592f',1.03],
  eucalyptusCoolabah:['angular','#95663a',.93],
  corymbiaFicifolia:['angular','#50291a',1.01,'rim'],
  adansoniaGregorii:['bean','#5b3922',1.04],
  acaciaPycnantha:['bean','#2f201b',.96],
  grevilleaRobusta:['wing','#774c28',1.07,'disc'],
  banksiaIntegrifolia:['wing','#4a3126',1.05,'pine'],
  ficusMacrophylla:['angular','#a27342',.99],
  araucariaBidwillii:['pit','#a46a37',.85],
  araucariaCunninghamii:['wing','#98642d',.89,'rim'],
  melaleucaLeucadendra:['angular','#795032',1.05],
  cordylineAustralis:['eye','#2a221c',.95],
  podocarpusTotara:['stone','#504331',1.12],
  dacrycarpusDacrydioides:['eye','#25201d',1.22],
  vitexLucens:['ridged','#9c663c',1.02],
  acaciaKoa:['bean','#62311e',1.07],
  aleuritesMoluccanus:['ridged','#73502f',1.27],
  pandanusTectorius:['angular','#bc7734',1.17],
  erythrinaSandwicensis:['bean','#db411e',.94],
  lagunculariaRacemosa:['float','#899446',.95],
  avicenniaMarina:['float','#899d44',1.04],
  excoecariaAgallocha:['stone','#5c3623',1.07],
  bruguieraGymnorhiza:['pencil','#788536',1],
  chilopsisLinearis:['wing','#b37b3d',1.01,'paired'],
  fouquieriaColumnaris:['wing','#a97237',1.09,'rim'],
  burseraMicrophylla:['eye','#aa3621',.96],
  dracaenaDraco:['stone','#ac7c43',1.17]
}

const {PI,cos,sin,abs,exp}=Math
export function seedFinish(p:Species){
  if(!Object.hasOwn(coats,p.form))return
  const [shape,color,ratio,wing]=coats[p.form as keyof typeof coats]
  // Selected walnut walls follow the observed oval and round outlines.
  // The germinating embryo continues to represent the parent species.
  const breadth=p.treeVariety==='juglansRegia-chandler'?.95:p.treeVariety==='juglansRegia-sexton'?1.14:ratio
  const ridged=['pit','almond','walnut','coffee','date','hickory','ridged'].includes(shape)
  const polished=['eye','bean','chestnut','sapote','pip','acorn'].includes(shape)
  const roughness=polished?.31:ridged?.82:shape==='stone'?.63:.72
  const relief=polished?.021:ridged?.11:.055
  // Form and specimen determine a separate seed-coat stream. Changes to
  // texture density cannot change cotyledon angles or the sprout timeline.
  let hash=0
  for(const letter of p.form)hash=(Math.imul(hash,31)+letter.charCodeAt(0))>>>0
  return {shape,color,breadth,wing,hash,roughness,relief,slices:ridged?96:64,rings:ridged?52:36}
}
type Coat=NonNullable<ReturnType<typeof seedFinish>>

export function surfaceMarks(c:CanvasRenderingContext2D,coat:Coat,seed:number){
  const r=randomSource(seed+coat.hash+711),k=coat.shape
  const pores=k==='almond'||k==='pit'||k==='stone'||k==='ridged'
  const striped=k==='pecan'||k==='acorn'||k==='chestnut'||k==='palm'||k==='date'
  if(striped)for(let i=0;i<48;i++){
    const x=(i+r()*.71)*512/48
    const y=r()*86-36
    c.lineWidth=.7+r()*(k==='pecan'?5:2.9)
    c.strokeStyle=i%3===0?'#ffefc535':k==='pecan'?'#391c0fb5':'#57281239'
    c.beginPath();c.moveTo(x,y)
    c.bezierCurveTo(x-4,y+64,x+5,y+138,x+1,y+108+r()*170);c.stroke()
  }
  const n=pores?560:k==='wing'||k==='angular'||k==='pecan'?1250:180
  for(let i=0;i<n;i++){
    const x=r()*512,y=256*r()
    const width=(.35+r()**2*(pores?2.9:1.4)),length=width*(k==='pecan'?1+r()*8:.58+r()*1.26)
    const tilt=(r()-.5)*(k==='pecan'?.15:1.17)
    if(pores){
      c.fillStyle='#fff0d89a';c.beginPath();c.ellipse(x+.9,y+1.1,width*1.17,length*1.13,tilt,0,2*PI);c.fill()
    }
    c.fillStyle=pores?'#51331cb5':k==='pecan'?'#3a190ba8':r()<.55?'#442a183e':'#fff4d953'
    c.beginPath();c.ellipse(x,y,width,length,tilt,0,2*PI);c.fill()
  }
}

// Preserve the two polar attachment points. The meridian x=0 is the
// actual seam between the hinged halves, so the suture opens with the coat.
export function shapeCoat(g:T.LatheGeometry,p:Species,coat:Coat,seed:number){
  const pos=g.getAttribute('position'),uv=g.getAttribute('uv'),tint=new Float32Array(pos.count*3)
  const {shape:k,breadth}=coat
  const phase=2*PI*randomSource(seed+coat.hash+139)()
  const blackWalnut=p.form==='juglansNigra'
  const stripe=p.form==='aesculusGlabra'||p.form==='aesculusCalifornica'||p.form==='dimocarpusLongan'
  const pod=p.origin.kind==='pod'
  const finish=new T.Color(coat.color),hilum=new T.Color('#d6b784')
  for(let i=0;i<pos.count;i++){
    const u=uv.getX(i),v=uv.getY(i),a=u*2*PI,s=sin(a),c=cos(a)
    const swell=Math.max(0,sin(PI*v)),end=1-v
    const seam=exp(-215*s*s),lip=exp(-240*(abs(s)-.119)**2)
    const irregular=sin(7*a+11*v+phase)*.012+sin(13*a-17*v)*.008
    let r=breadth*(1+irregular),depth=1,bend=0,shade=1,scar=0
    if(k==='pit'||k==='almond'||k==='stone'){
      const groove=sin(11*a+3.4*sin(9*v+3*a+phase))*.016+sin(23*a-19*v)*.01
      const lined=k!=='stone'
      r*=1+(lined?.074:.038)*lip-(lined?.106:.06)*seam+groove
      depth=k==='pit'?.68:k==='almond'?.74:.94
      shade=(1-.61*seam+.11*lip+4*groove)
    }else if(k==='walnut'){
      // Wrinkled sutural plates. The winding furrows deepen toward the
      // shoulders and interrupt the paler bands on either side of the seam.
      const contour=sin(12*a+3.1*sin(15*v+3*a+phase))+cos(24*v+2.4*sin(7*a-19*v))
      const valley=exp(-6.4*(contour+.47)**2)
      const depth=blackWalnut?.175:p.form==='juglansRegia'&&p.treeVariety?.058:.105
      r*=1.02+contour*.031-depth*valley+.083*lip-.092*seam
      shade=(1-.46*valley-.57*seam+.25*lip+.11*contour)
    }else if(k==='hickory'||k==='pecan'||k==='triangle'||k==='ridged'||k==='angular'){
      const ribs=k==='triangle'?3:k==='hickory'||k==='pecan'?4:k==='ridged'?8:5
      const ridge=cos(ribs*a+.18*sin(7*v+phase))
      const high=k==='triangle'?.174:k==='hickory'?.092:k==='pecan'?.026:.077
      r*=(1+high*ridge)*(k==='hickory'?1.11:1)
      shade=1+ridge*high*2.1-(k==='pecan'||k==='hickory'?.32*seam:0)
      depth=k==='angular'?.72:k==='pecan'?.94:1
    }else if(k==='coffee'||k==='date'){
      // One longitudinal channel on the flat face, never a through hole.
      const track=s+(k==='coffee'?.09:.026)*sin(7*v)
      const furrow=c>0?exp(-80*track*track):0
      shade=1-.73*furrow
      depth=c>0?(k==='coffee'?.58:.89)-.38*furrow:.97
      r*=1+.055*swell
    }else if(k==='bean'||k==='pip'||k==='sapote'||k==='citrus'){
      const kidney=k==='bean',hook=k==='sapote'||k==='citrus'
      const notch=exp(-49*(v-.53)**2)
      if(kidney){
        bend=.081*notch
        r*=1-.125*notch+.095*swell
        depth=.57
        scar=c>0?exp(-70*(s+.73)**2-121*(v-.52)**2):0
      }else{
        depth=hook?.73:.62
        r*=1+.21*(.49-v)
        bend=(hook?.113:.068)*v*v
        scar=c>0?exp(-67*(s-.28)**2-(hook?8:72)*(v-.56)**2):0
      }
      shade=1-.18*seam+.06*lip
    }else if(k==='eye'||k==='chestnut'||k==='acorn'){
      if(k==='chestnut'){
        r*=1+.48*(.46-v)
        depth=.77
        scar=smooth((.18-v)/.09)
      }else if(k==='eye'){
        r*=.89+.21*swell
        if(stripe)scar=c>0?smooth((1-(s/.47)**2-((v-.296)/.174)**2)*4):0
      }else{
        shade=1+.058*sin(23*a+v*2)+.047*sin(35*a-6*v)
        scar=smooth((.1-v)/.06)
      }
    }else if(k==='palm'||k==='pencil'){
      r*=1+.043*cos(3*a)+.012*cos(13*a+.9*sin(5*v))
      shade=1+.084*sin(27*a+3*v)
    }else if(k==='float'){
      depth=.65
      r*=1+.065*cos(4*a)
    }else if(k==='wing'){
      r*=1+.07*cos(3*a)+.07*(.5-v)
      bend=.067*swell
      depth=.6
    }
    // In flattened pods the displayed unit is already a thin enclosing wall.
    if(pod)depth*=.67
    const x=pos.getX(i),z=pos.getZ(i)
    pos.setXYZ(i,x*r+bend*swell*p.origin.width,v-1,z*r*depth)
    const m=Math.max(.11,shade)*(1-.13*end)
    // Floaters use a changing material colour as they ripen in the parent.
    // Keep the remaining coats in linear RGB for portable glTF vertex colour.
    tint[3*i]=Math.min(1,k==='float'?m:m*(1-scar)*finish.r+scar*hilum.r)
    tint[3*i+1]=Math.min(1,k==='float'?m:m*(1-scar)*finish.g+scar*hilum.g)
    tint[3*i+2]=Math.min(1,k==='float'?m:m*(1-scar)*finish.b+scar*hilum.b)
  }
  g.setAttribute('color',new T.BufferAttribute(tint,3))
  g.computeVertexNormals()
  const n=g.getAttribute('normal'),right=coat.slices*(coat.rings+1),avg=new T.Vector3(),other=new T.Vector3()
  for(let j=0;j<=coat.rings;j++){
    avg.fromBufferAttribute(n,j).add(other.fromBufferAttribute(n,right+j)).normalize()
    n.setXYZ(j,avg.x,avg.y,avg.z);n.setXYZ(right+j,avg.x,avg.y,avg.z)
  }
}

// Paper wings have their own UVs. Each raised leading vein sweeps into
// the seed rather than sharing the green cotyledon mesh or its normals.
export function seedWings(shell:T.Group,p:Species,coat:Coat,membrane:T.MeshStandardMaterial){
  const k=coat.wing
  if(!k)return
  const wide=['disc','rim','bladder'].includes(k)
  const plural=k==='paired'||k==='three'||k==='four'||k==='sal'||k==='bract'
  const ribs=k==='sal'?5:k==='four'?4:k==='three'||k==='bract'?3:k==='paired'?2:1
  membrane.color.set(k==='maple'&&p.form==='acerRubrum'?'#ce774f':k==='lime'||k==='bract'?'#caba72':k==='paired'||k==='three'?'#f5e4bc':'#d3b379')
  membrane.vertexColors=true
  for(let j=0;j<ribs;j++){
    const points:number[]=[],colors:number[]=[],uv:number[]=[],indices:number[]=[]
    const rows=36,columns=28,asymmetric=k==='maple'||k==='pine'||k==='ash'
    for(let y=0;y<=rows;y++)for(let x=0;x<=columns;x++){
      const t=y/rows,u=x/columns,q=u*2-1
      const taper=Math.max(0,sin(PI*t))**(wide?.49:k==='maple'?.36:.62)
      const width=wide?(k==='rim'?.31:.59):k==='ash'?.122:k==='paired'?.31:k==='three'||k==='four'?.42:.19
      const radius=taper*width*(asymmetric?.64+.81*t:1)
      const vein=asymmetric?u:.5*abs(q)
      const grain=cos(vein*PI*19-.89*sin(4*t+vein*2))**10
      const mid=exp(-450*vein*vein)
      const edge=exp(-78*(abs(q)-1)**2)
      const w=radius*(1+.035*sin(21*t+j)*q)
      points.push(w*(q+(asymmetric?.61:0)),t,(wide?.032:.061)*t*t+.066*w*q*q+.012*grain*taper+.025*mid*taper)
      uv.push(u,t)
      const l=Math.min(1,(1-.29*grain-.37*mid-.19*edge)*(.88+.25*t))
      colors.push(l,l,.88*l)
      if(x&&y){
        const a=y*(columns+1)+x
        indices.push(a-columns-2,a-columns-1,a,a-columns-2,a,a-1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(points,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(indices);g.computeVertexNormals()
    const wing=new T.Mesh(g,membrane)
    wing.name='Seed wing'
    wing.castShadow=wing.receiveShadow=true
    wing.rotation.order='ZYX'
    const length=k==='maple'?3.16:k==='lime'?2.15:k==='ash'?2.04:k==='paired'?1.18:2.1
    if(wide){
      wing.rotation.set(0,.76,PI/2)
      const span=k==='rim'?1.12:1.47
      wing.position.x=.5*(span-1)
      wing.scale.set(1,span,1)
    }else if(k==='three'||k==='four'){
      wing.rotation.set(0,j*PI*2/ribs,PI/2)
      wing.position.x=.061
      wing.scale.set(1.23,1.12,.85)
    }else{
      const offset=k==='paired'?(j?PI:0):k==='sal'?(j-2)*.49:k==='bract'?(j-1)*.61:.11
      const span=k==='sal'?(j%2?1.16:1.98):k==='bract'?(j===1?2.16:1.31):length
      wing.rotation.set(0,1.08,PI/2+offset)
      wing.position.x=k==='lime'?-.84:-.5
      wing.scale.set(plural?.98:span,span,1)
    }
    shell.add(wing)
  }
}
