// Optional offline preparation of the shipped CC0 bark albedo and normal maps.
// Input URLs and hashes come from the Poly Haven API. See DATA.md for credits.
import {createHash} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const dir='.cache/materials', out='src/render/bakes/bark'
for(const d of [dir,out])mkdirSync(d,{recursive:true})
function get(url,file){
  const {protocol,hostname}=new URL(url)
  if(protocol!=='https:'||!['api.polyhaven.com','dl.polyhaven.org'].includes(hostname))throw Error('Unexpected asset host')
  if(!existsSync(file))execFileSync('curl',['-L','-fsS','--retry','1','--max-time','40','-A','Treely/1.0 botanical atlas',url,'-o',file])
  return readFileSync(file)
}
for(const id of ['pine_bark','bark_brown_01','trident_maple_bark','metasequoia_bark','palm_tree_bark','bark_bluegum','bark_willow','jolcham_oak_bark_01','japanese_hackberry_bark','sakura_bark','chinese_cedar_bark']){
  try{
    const metadata=JSON.parse(get('https://api.polyhaven.com/files/'+id,dir+'/'+id+'.json'))
    for(const [k,name] of [['Diffuse','diff'],['nor_gl','normal']]){
      const {md5,url}=metadata[k]['1k'].jpg
      const file=dir+'/'+id+'-'+name+'.jpg'
      const bytes=get(url,file)
      if(createHash('md5').update(bytes).digest('hex')!==md5) throw Error('Checksum failure '+file)
      const size=k==='Diffuse'&&['palm_tree_bark','jolcham_oak_bark_01'].includes(id)?['-resize','1024','1024']:[]
      execFileSync('cwebp',['-quiet',...size,'-q',k==='Diffuse'?'86':'83','-m','5',file,'-o',out+'/'+id+'-'+name+'.webp'])
      console.log(id,name,md5)
    }
  }catch(e){console.error(id,e.message);process.exitCode=1}
}
