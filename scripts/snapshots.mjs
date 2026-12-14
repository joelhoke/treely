// Run only to deliberately regenerate atlas thumbnails and visual baselines.
import {createServer} from 'vite'
import {randomBytes} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const key=randomBytes(20).toString('hex')
const ids=[...readFileSync('src/engine/catalog.ts','utf8').matchAll(/profile\('([^']+)'/g)].map(m=>m[1].toLowerCase().replace(' ','-'))
const files=new Set(ids.flatMap(id=>[id,id+'-25',id+'-65',id+'-0',id+'-autumn',id+'-winter',id+'-bloom']))
const server=await createServer({
  server:{host:'127.0.0.1',port:4213,strictPort:true,hmr:false,watch:{ignored:["**/.cache/**"]},cors:false},
  plugins:[{name:'treely-reference-captures',configureServer(vite){
    vite.middlewares.use('/save',async(req,res)=>{
      const id=req.url?.slice(1)
      if(req.method!=='POST'||req.headers['x-capture']!==key||!files.has(id)){res.writeHead(403).end();return}
      const chunks=[]
      for await(const chunk of req)chunks.push(chunk)
      const b=Buffer.concat(chunks)
      if(b.toString('ascii',8,12)!=='WEBP'||b.length>250000){res.writeHead(400).end();return}
      const folder=ids.includes(id)?'atlas':'baseline'
      mkdirSync('.cache/'+folder,{recursive:true})
      writeFileSync('.cache/'+folder+'/'+id+'.webp',b)
      res.end('saved')
    })
  },transformIndexHtml(html){return html.replace('name="record" content=""','name="record" content="'+key+'"')}}]
})
await server.listen()
console.log('Open http://127.0.0.1:4213/tests/visual.html and select Record.')
