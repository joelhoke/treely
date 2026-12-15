// Rebuild only from the fixed Zenodo release. No network access during builds.
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const bytes = readFileSync(process.argv[2] ?? '.cache/Tallo.csv')
if (createHash('md5').update(bytes).digest('hex') !== '39bc05164a8cafa237c9b5fea5d73544')
  throw new Error('Expected Tallo.csv v1.0.0, https://zenodo.org/records/6637599')
import {registry} from '../src/engine/registry.ts'
const names=registry.map(p=>p.scientific)
if(new Set(names).size!==names.length)throw Error('Duplicate scientific name')
const groups = new Map(names.map(name => [name,[]]))
// Tallo v1.0.0 stores numeric or quoted plain fields with no embedded separators.
for (const line of bytes.toString().split(/\r?\n/).slice(1)) {
  if (!line) continue
  const fields = line.replaceAll('"','').split(',')
  if (fields.length !== 13) throw Error('Unexpected data format')
  const [,,,,name,,,d,h,r,badH,badR] = fields
  if (groups.has(name) && badH !== 'Y' && badR !== 'Y' && +h>0 && +r>0 && +d>0)
    groups.get(name).push([+h,+d/100,2*r])
}
const round = n => +n.toPrecision(6)
const mean = a => a.reduce((a,b)=>a+b,0)/a.length
// Fit both responses against the SAME observed heights. No age inference.
function fit(rows,col) {
  const x=rows.map(r=>Math.log(r[0])), y=rows.map(r=>Math.log(r[col]))
  const a=mean(x),b=mean(y)
  const beta=mean(x.map((v,i)=>(v-a)*(y[i]-b)))/mean(x.map(v=>(v-a)**2))
  const residuals=y.map((v,i)=>v-b-beta*(x[i]-a))
  return {intercept:round(b-beta*a), exponent:round(beta), logRmse:round(Math.sqrt(mean(residuals.map(x=>x*x))))}
}
const result = Object.fromEntries([...groups].map(([name,rows])=>{
  rows.sort((a,b)=>a[0]-b[0])
  const n=rows.length
  const data={n}
  if(n>=25 && rows[0][0]<rows.at(-1)[0]){
    data.bounds=[rows[0][0],rows.at(-1)[0]]
    data.diameter=fit(rows,1)
    data.crown=fit(rows,2)
  }
  return [name,data]
}))
console.table(Object.entries(result).map(([name,{n,bounds}])=>({name,n,bounds})))
writeFileSync('src/engine/allometry.ts',`// Generated with npm run data from Jucker et al. 2022, doi:10.5281/zenodo.6637599 (CC BY 4.0).
export interface Fit {intercept:number, exponent:number, logRmse:number}
export interface Survey {n:number, bounds?:number[], diameter?:Fit, crown?:Fit}
export const tallo:Record<string,Survey> = ${JSON.stringify(result,null,2)}\n`)
