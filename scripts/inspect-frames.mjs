// Inspect shots are reviewed at their captured resolution, without rescaling.
// Keep references outside the app and npm package. Acceptance is explicit.
import assert from 'node:assert/strict'
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {mkdirSync,writeFileSync} from 'node:fs'
const [label='current',mode='compare']=process.argv.slice(2)
assert(/^[a-z0-9-]+$/i.test(label)&&['compare','record'].includes(mode))
const directory='.cache/inspect-review/'+label, baseline='tests/inspect-baseline'
const width=1440,height=900,canvas=createCanvas(width,height),ctx=canvas.getContext('2d')
const checks=[]
async function read(file,rect){
  const image=await loadImage(file)
  assert.equal(image.width,width,file)
  assert.equal(image.height,height,file)
  ctx.drawImage(image,0,0)
  return ctx.getImageData(...rect).data
}
function difference(a,b){
  let sum=0
  for(let i=0;i<a.length;i+=4)for(let j=0;j<3;j++)sum+=Math.abs(a[i+j]-b[i+j])
  return +(sum*4/(3*a.length)).toFixed(3)
}
if(mode==='record')mkdirSync(baseline,{recursive:true})
for(const form of ['pear','cherry'])for(const light of ['daylight','golden-hour']){
  for(const view of ['bloom','fruit','bark','shoot']){
    const name=[form,light,view].join('-'),reference=baseline+'/'+name+'.webp'
    // Test the actual subject at native size, excluding text and variable UI.
    const rect=view==='shoot'?[1000,196,370,192]:[224,198,528,474]
    const pixels=await read(directory+'/'+name+'.png',rect)
    if(mode==='record')writeFileSync(reference,await canvas.encode('webp',94))
    const expected=await read(reference,rect)
    const error=difference(pixels,expected)
    checks.push({name,error})
    console.log(name,error)
  }
}
writeFileSync(directory+'/inspect.json',JSON.stringify(checks,null,2))
assert.deepEqual(checks.filter(check=>check.error>4),[],'Inspect changed. Review the PNGs before accepting new references.')
console.log('Passed',checks.length,'native-resolution Inspect views')
