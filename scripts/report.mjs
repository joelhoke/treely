// Embed local review measurements so the comparison also works from a file URL.
import {readFileSync, writeFileSync} from 'node:fs'
import {catalog} from '../src/engine/index.ts'
const path='reviews/index.html'
const html=readFileSync(path,'utf8')
const profiles=[...catalog.slice(0,5),catalog[0]]
const report=profiles.map(({name,scientific,id},i)=>{
  const path=id+(i===5?'/before':'')
  const row=JSON.parse(readFileSync('reviews/'+path+'/metrics.json','utf8'))
  const {height,spread,dbh,activeAxes,triangles,maxAttachmentGap_m,views,seed}=row
  if(Object.keys(views).length!==3||row.species!==id)throw Error('Incomplete render for '+id)
  return {name,scientific,path,height,spread,dbh,activeAxes,triangles,maxAttachmentGap_m,views,seed}
})
writeFileSync(path,html.replace(/^const specimens=.*$/m,'const specimens='+JSON.stringify(report)))
