// Run from the project root after refreshing Fruitly/validation/library.json.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {catalog,cultivars,phenology} from '../src/engine/index.ts'
import {expansion} from '../src/engine/expansion/index.ts'
import {newCultivars} from '../src/engine/cultivarData.ts'
import {fruitTraits} from '../src/engine/fruitly/collection.ts'

const library=JSON.parse(readFileSync('Fruitly/validation/library.json','utf8'))
const studies=new Map(library.entries.map(e=>[e.key,e]))
const parents=new Map(catalog.map(p=>[p.form,p]))
const trees=expansion.map(row=>parents.get(row.form))
const fits=trees.filter(p=>p.survey.crown).length
const views=trees.reduce((n,p)=>n+4+(p.display.bloom==='cone'?0:1)+(phenology(p.form)==='evergreen'?0:2),0)
const names=new Set(newCultivars.map(c=>c.key))
const file='reviews/expansion-505.md'
assert.equal(library.counts.combined,catalog.length+cultivars.length)
const lines=[
  '# Trees and varieties in the 505 collection','',
  'The atlas grew from 160 tree profiles and 17 named varieties to **'+catalog.length+' trees and '+cultivars.length+' named varieties**. Each generic fruit or cone belongs to its tree. The [Fruitly inventory](../Fruitly/validation/library.json) lists '+studies.size+' studies, including the varieties. It gives their anatomy, dimensions, release routes, evidence and available weather years.','',
  'The '+trees.length+' new tree profiles start with orchard and nut trees. The remaining groups cover forests, streets, parks and unusual habitats around the world. Each row links to the tree and reproductive plates, its botanical account and its representative location. Coordinates locate a region for browsing. They do not identify a measured specimen.','',
  'The [Tallo fit](../DATA.md) uses exact scientific names. '+fits+' of these trees have a fit. The other '+(trees.length-fits)+' use estimated proportions only. The last column shows the valid pair count and, when fitted, the sampled height domain in metres. A dash means the model uses reference estimates.','',
  'The review set includes '+views.toLocaleString('en-US')+' tree views from seed through maturity, with bloom and seasonal views where applicable. Tree scale uses instanced foliage and simplified reproductive surfaces. Inspect and Studio use the detailed sections. Shape, timing, colour, dispersal and seed counts are illustrative. The images and regression checks are for visual comparison, and the roster remains open to botanical review.','',
  '![A selection of trees, their seed coats and their fruit or cones](expansion-505.jpg)','',
  '## New trees',''
]
const link=(label,url)=>'['+label.replaceAll('|','\\|')+']('+url.replaceAll('(','%28').replaceAll(')','%29')+')'
const plate=(key,text)=>link(text,'../Fruitly/plates/'+key+'.webp')
for(const [i,p] of trees.entries()){
  const e=studies.get(p.form),t=fruitTraits[p.form],s=p.survey,l=p.location
  assert.equal(e?.species,p.id)
  assert.equal(e.studyKind,'species')
  assert.equal(e.surface,t.surface)
  if(i%8===0)lines.push('### '+(1+i/8)+'. '+p.name+' to '+trees[i+7].name,'',
    '| Tree | Botanical account | Representative place | Study and surface | Pairs · height range |',
    '| --- | --- | --- | --- | ---: |')
  lines.push('| '+[
    link(p.name,'../public/atlas/'+p.id+'.webp'),
    link('*'+p.scientific+'*',p.funFact.sourceUrl),
    link(l.label,l.source)+' · '+l.status,
    plate(e.key,t.anatomy+' · '+t.surface),
    s.n.toLocaleString('en-US')+' · '+(s.bounds?s.bounds.join('–'):'—')
  ].join(' | ')+' |')
  if(i%8===7)lines.push('')
}
lines.push('## Named varieties','',
  'The first 17 selections keep their existing keys. The remaining '+names.size+' are new. Open a [variety comparison](cultivars.md) with the same seed and stage. A linked tree description records a documented difference. Other selections retain their parent’s growth and leaves.','',
  '| Parent | Variety and source | Tree model | Study key |','| --- | --- | --- | --- |')
for(const c of cultivars){
  const p=parents.get(c.kind),h=c.habit,e=studies.get(c.key)
  assert.equal(e?.treeVariety,c.key)
  assert.equal(e.species,p.id)
  lines.push('| '+[p.name,link(c.name,c.source),h?.description?link(h.description,h.source??c.source):'Parent form',plate(c.key,'`'+c.key+'`')].join(' | ')+' |')
}
lines.push('','Regenerate this file with `node --import tsx scripts/expansion.mjs` from the project root. The [review guide](README.md) explains how to record plates and compare frames.','')
const text=lines.join('\n')
if(process.argv.includes('--check'))assert.ok(readFileSync(file,'utf8')===text,'Refresh '+file)
else writeFileSync(file,text)
