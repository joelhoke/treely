import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {catalog,registry,fruitDevelopment,generateTree} from '../src/engine/index.js'
import {clusters,normalize,searchText,statusLabel} from '../src/geography.js'

test('original recipe order and all forty-six waves have stable, complete profiles',()=>{
  assert.equal(registry.length,408)
  const ids=registry.slice(0,40).map(p=>p.id+'\n').join('')
  assert.equal(createHash('sha256').update(ids).digest('hex'),'4d9799700ebe59e7702be45f92c8e0e19d77cb8507e6ab86bbd51d773d2366a1')
  const original=registry.slice(0,80).map(p=>p.id+'\n').join('')
  assert.equal(createHash('sha256').update(original).digest('hex'),'e1e0fb893efb376fa77289c5b4ea12e6daf90a23c34ab1641a375b77926e8360')
  const added=catalog.slice(40,80)
  assert.deepEqual(added.filter(p=>p.survey.crown).map(p=>[p.form,p.survey.n]),[['cork',3256],['ipe',95],['horoeka',28]])
  assert.equal(added.filter(p=>p.islandEndemic).length,16)
  assert.equal(added.filter(p=>p.houseplant).length,10)
  assert.equal(catalog.filter(p=>p.survey.crown).length,121)
  assert.equal(catalog.slice(80,160).filter(p=>p.survey.crown).length,21)
  for(const p of catalog.slice(40)){
    assert.ok(p.display&&(p.form==='lomatia'?p.display.kind==='none'&&p.display.fruitLength===0:p.display.fruitLength>0)&&p.origin.mm>0,p.id)
    assert.ok(p.origin.habitat&&p.origin.description&&p.description&&p.leaf)
    assert.ok(Object.values(p.foliage).every(v=>v>0&&v<=1))
    if(p.family==='Moraceae'&&p.scientific.startsWith('Ficus '))assert.match(fruitDevelopment(p,.155).note,/Cutaway/)
  }
})

test('every pin has a range source and land in the local map near its representative coordinates',async()=>{
  const img=await loadImage('public/globe/earth.webp')
  const ctx=createCanvas(img.width,img.height).getContext('2d')
  ctx.drawImage(img,0,0)
  const seen=new Set<string>()
  for(const p of catalog){
    const {latitude,longitude,label,status,source}=p.location
    assert.ok(label&&statusLabel[status]&&p.nativeRegion&&Math.abs(latitude)<=90&&Math.abs(longitude)<=180,p.id)
    assert.equal(new URL(source).protocol,'https:',p.id)
    if(p.islandEndemic)assert.ok(p.islands.length>0,p.id)
    seen.add(latitude+','+longitude)
    // Allow three texels for coastlines and sub-pixel islands. Water has red=43.
    const x=Math.floor((180+longitude)*img.width/360),y=Math.floor((90-latitude)*img.height/180)
    const pixels=ctx.getImageData(x-3,y-3,7,7).data
    assert.ok(pixels.some((v,i)=>i%4===0&&v>75),p.id+' · '+label)
  }
  assert.equal(seen.size,catalog.length)
  assert.equal(catalog.find(p=>p.form==='toromiro')!.location.status,'historical')
})

test('geographic search handles diacritics, aliases, islands and separated clusters',()=>{
  for(const [query,form] of [['ohIa lehua','ohia'],['dracaena marginata','marginata'],['Lord Howe','kentia'],['Rapa Nui','toromiro'],['purple ipe','ipe']]){
    assert.ok(searchText(catalog.find(p=>p.form===form)!).includes(normalize(query)),query)
  }
  const pins=catalog.map(({location:p},index)=>({x:p.longitude,y:p.latitude,index}))
  const groups=clusters(pins,15)
  assert.ok(groups.length>1&&groups.length<pins.length)
  assert.deepEqual(groups.flatMap(g=>g.members).sort((a,b)=>a-b),pins.map(p=>p.index))
  assert.equal(clusters(pins,.00001).length,pins.length)
})

test('traveler’s leaves rise in two ranks while the coco de mer crown radiates',()=>{
  for(const seed of [1,42,284]){
    for(const form of ['traveler','coco']){
      const p=catalog.find(p=>p.form===form)!
      const crown=generateTree({species:p.id,seed}).axes.filter(b=>b.kind==='frond'&&b.shed>1)
      assert.equal(crown.length,p.count)
      const offsets=crown.map(({path})=>{
        const dx=path.at(-1)![0]-path[0][0],dz=path.at(-1)![2]-path[0][2]
        return Math.abs(Math.sin(Math.atan2(dz,dx)-.29))
      })
      if(form==='traveler')assert.ok(Math.max(...offsets)<.04)
      else assert.ok(Math.max(...offsets)>.9)
    }
  }
})

test('globe merges and splits use different distances with stable geographic representatives',()=>{
  const at=(x:number)=>[{index:3,x,y:0},{index:7,x:0,y:0}]
  let groups=clusters(at(43),50,[],7)
  assert.equal(groups[0].index,7)
  for(const gap of [49,52,50,56]){
    groups=clusters(at(gap),50,groups)
    assert.deepEqual(groups,[{x:0,y:0,index:7,members:[7,3]}])
  }
  groups=clusters(at(58),50,groups)
  assert.equal(groups.length,2)
  for(const gap of [52,48,51,49]){
    groups=clusters(at(gap),50,groups,7)
    assert.equal(groups.length,2)
    assert.equal(groups.find(g=>g.index===3)?.x,gap)
  }
  groups=clusters(at(46),50,groups,7)
  assert.deepEqual(groups[0].members,[7,3])
  assert.deepEqual(clusters(at(46).slice(0,1),50,groups)[0].members,[3])
})
