import assert from 'node:assert/strict'
import test from 'node:test'
import {generateTree,dispersalSite} from '../src/engine/index.js'
import {focusedMember,orchardSites} from '../src/engine/fruitly/crop.js'
import {varieties} from '../src/engine/fruitly/index.js'
import {skeleton} from '../src/render/plants.js'

function crown(species:string,seed=42,treeVariety?:string){
  const tree=generateTree({species,seed,treeVariety}),s=tree.sample({maturity:1})
  const limbs=tree.axes.filter(b=>b.kind==='branch'&&b.shed>1)
  const primary=limbs.filter(b=>b.order===1)
  const tips=limbs.filter(b=>b.order===tree.species.orders).map(b=>b.path.at(-1)![1]/s.height).sort((a,b)=>a-b)
  return {tree,s,primary,base:primary[0].path[0][1]/s.height,lower:tips[Math.floor(.1*tips.length)],ratio:s.spread/s.height}
}
test('open-grown crowns carry live terminal sprays in the lower third',()=>{
  for(const id of ['juglans-regia','castanea-mollissima','corylus-colurna','punica-granatum']){
    const {base,lower}=crown(id)
    assert.ok(base<.16,id+' fork '+base)
    assert.ok(lower<.34,id+' lower tenth '+lower)
  }
  const maple=crown('acer-palmatum',42,'japanese-bloodgood')
  assert.ok(maple.ratio<1.15&&maple.lower<.36)
})
test('deodar outer shoots turn down and the other open-grown conifers spread at the base',()=>{
  const cedar=crown('cedrus-deodara')
  const ends=cedar.tree.axes.filter(b=>b.order===cedar.tree.species.orders&&b.shed>1)
  assert.ok(ends.filter(b=>b.path.at(-1)![1]<b.path[0][1]).length/ends.length>.82)
  for(const id of ['abies-concolor','picea-pungens','pinus-strobus']){
    const {ratio,lower}=crown(id)
    assert.ok(ratio>.42,id+' width '+ratio)
    assert.ok(lower<(id==='pinus-strobus'?.22:.14),id+' lower tenth '+lower)
  }
})
test('Bruguiera cable centerlines remain continuous below ground while the visible knees vary in shape',()=>{
  const m=generateTree({species:'bruguiera-gymnorhiza'})
  const knees=m.axes.filter(a=>a.kind==='root'&&a.site===0)
  const tops=knees.flatMap(b=>b.path.filter((v,j)=>v[1]>0&&v[1]>b.path[j-1][1]&&v[1]>b.path[j+1][1]).map(v=>v[1]))
  assert.ok(Math.max(...tops)/Math.min(...tops)>1.9)
  const mesh=skeleton(m),info=mesh.getAttribute('info'),index=mesh.getIndex()!
  try{
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),axis=m.axes[info.getY(a)]
      if(axis.kind!=='root'||axis.site!==0)continue
      const heights=[a,index.getX(i+1),index.getX(i+2)].map(v=>axis.path[Math.round(info.getX(v))-axis.offset][1])
      if(heights.every(h=>h<=0))assert.equal(new Set([info.getX(a),info.getX(index.getX(i+1)),info.getX(index.getX(i+2))]).size,1,'only the foot cap meets mud')
    }
  }finally{mesh.dispose()}
})
test('changes in silhouette preserve the original harvest addresses of the matched specimens',()=>{
  for(const [species,branch,index,seed] of [
    ['corylus-colurna',2384,0,2267088173],['cedrus-deodara',2386,0,4076170894],
    ['abies-concolor',4917,19,1444556081],['picea-pungens',4098,23,2291171637],
    ['pinus-strobus',2894,51,2525812547],['bruguiera-gymnorhiza',793,0,73616712],
    ['juglans-regia',5549,0,837330620],['castanea-mollissima',3494,0,4104815361],
    ['punica-granatum',1521,0,2138859813],['acer-palmatum',1252,0,426327414]
  ] as const){
    const {tree,s}=crown(species,42,species==='acer-palmatum'?'japanese-bloodgood':undefined)
    const chosen=dispersalSite(s)
    assert.deepEqual([chosen.branch,chosen.site,chosen.index],[branch,3,index],species)
    const sites=orchardSites(tree,varieties.find(v=>v.key===(tree.treeVariety??tree.species.form))!,0)
    assert.equal(sites[focusedMember(tree,sites)].individual.seed,seed,species)
  }
})
test('red maple opens into thick ascending forks without moving either saved fruit pair',()=>{
  for(const [seed,branch,identity] of [[31,4541,1909486025],[42,2922,2385594430]]){
    const {tree,s,primary,base}=crown('acer-rubrum',seed)
    assert.ok(base<.12)
    for(const limb of primary.slice(0,2)){
      assert.ok(limb.radius[0]>.5*tree.axes[0].radius[limb.site])
      assert.ok(limb.path.at(-1)![1]-limb.path[0][1]>.2*s.height)
    }
    assert.equal(dispersalSite(s).branch,branch)
    const sites=orchardSites(tree,varieties.find(v=>v.key==='acerRubrum')!,0)
    assert.equal(sites[focusedMember(tree,sites)].individual.seed,identity)
  }
})
