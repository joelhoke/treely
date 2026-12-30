// Promote only plates produced by a reviewed Record run.
import {copyFileSync,existsSync} from 'node:fs'
import {catalog,shedsLeaves,phenology} from '../src/engine/index.ts'

const from=process.argv.includes('--505')?160:process.argv.includes('--expansion')?80:0
const jobs=[]
for(const [i,p] of catalog.entries()){
  if(i<from)continue
  const file=p.id+'.webp'
  const adult='.cache/atlas/'+file
  jobs.push([adult,'public/atlas/'+file],[adult,'src/render/bakes/habitat/'+file])
  const studies=['25','65']
  if(i>=40||['pine','oak','ginkgo','sequoia','palm','maple','mangrove'].includes(p.form))studies.push('0')
  if(p.display&&p.display.bloom!=='cone')studies.push('bloom')
  if(phenology(p.form)!=='evergreen')studies.push('autumn','winter')
  for(const pass of studies){
    const name=p.id+'-'+pass+'.webp',source='.cache/baseline/'+name
    jobs.push([source,'tests/baseline/'+name])
    if(pass==='winter'&&shedsLeaves(p.form))jobs.push([source,'src/render/bakes/habitat/'+name])
    if(pass==='bloom')jobs.push([source,'public/atlas/'+name])
  }
}
for(const [from] of jobs)if(!existsSync(from))throw Error('Missing plate '+from)
for(const [from,to] of jobs)copyFileSync(from,to)
console.log(jobs.length,'files from',new Set(jobs.map(job=>job[0])).size,'views')
