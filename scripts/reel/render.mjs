// Headless, fixed-time capture. Run from the root of the Treely project.
import { createServer } from 'vite'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const mode=process.argv[2]??'preview'
const args=process.argv.slice(3)
const portrait=args.includes('--portrait'),updates=args.includes('--updates')
const prefix=updates?(portrait?'updates-vertical-':'updates-'):(portrait?'hype-':'')
const dir='.cache/reel/'+prefix+mode
if(!['preview','film','check'].includes(mode)) throw Error('Unknown capture mode')
mkdirSync(dir,{recursive:true})
const browser=process.env.CHROME_BIN||[
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome','/usr/bin/chromium'
].find(existsSync)
if(!browser)throw Error('Set CHROME_BIN to your local Chrome/Chromium executable')
const key=randomBytes(20).toString('hex')
const range=args.filter(a=>a!=='--portrait'&&a!=='--updates').map(Number)
const frames=portrait||updates?450:900
if(!range.every(n=>Number.isInteger(n)&&n>=0&&n<frames)) throw Error('Expected frame numbers between 0 and '+(frames-1))
if(mode==='film'&&(range.length>2||range[0]>range[1]))throw Error('Use film [firstFrame [lastFrame]]')
const settings={mode,range,portrait,updates}
let finish
const done=new Promise(resolve=>{finish=resolve})
let watchdog
function pulse(){
  clearTimeout(watchdog)
  watchdog=setTimeout(()=>finish('No frames received for 120 seconds'),120000)
}
const start=Date.now()
let count=0
const vite=await createServer({
  configFile:false,logLevel:'error',
  server:{host:'127.0.0.1',hmr:false,watch:null,cors:false},
  plugins:[{name:'local-reel-capture',configureServer(server){
    server.middlewares.use('/capture',async(req,res)=>{
      if(req.method!=='POST'||req.headers['x-reel']!==key){res.writeHead(403).end();return}
      const chunks=[]
      for await(const c of req)chunks.push(c)
      const data=Buffer.concat(chunks)
      const name=req.url.slice(1)
      if(name==='log')console.log(data.toString())
      else if(name==='end'||name==='error'){
        res.end();finish(name==='error'?data.toString():null);return
      }else if(/^\d{4}\.jpg$/.test(name)&&data.readUInt16BE(0)===0xffd8){
        writeFileSync(dir+'/'+name,data)
        if(++count%30===0||count===1)console.log(name,count,((Date.now()-start)/1000).toFixed(1)+'s')
      }else{res.writeHead(400).end();return}
      pulse()
      res.end('ok')
    })
  },transformIndexHtml(html){
    return html.replace('/* settings */', 'window.reel='+JSON.stringify({...settings,key}))
  }}]
})
await vite.listen()
const profile=mkdtempSync(join(tmpdir(),'treely-reel-'))
const child=spawn(browser,['--headless','--no-default-browser-check','--no-first-run','--disable-extensions',
  '--disable-background-networking','--disable-sync','--mute-audio','--enable-gpu','--disable-background-timer-throttling',
  '--disable-renderer-backgrounding','--force-color-profile=srgb','--user-data-dir='+profile,
  vite.resolvedUrls.local[0]+'scripts/reel/capture.html'],{stdio:['ignore','ignore','pipe']})
let log=''
child.stderr.on('data',b=>{log=(log+b).slice(-3000)})
child.on('error',e=>finish(e.message))
child.on('exit',(code,signal)=>finish('Chrome exited '+(code??signal)))
process.once('SIGINT',()=>finish('Stopped'))
pulse()
const error=await done
clearTimeout(watchdog)
if(child.exitCode===null&&child.signalCode===null){
  const stopped=new Promise(resolve=>child.once('exit',resolve))
  child.kill()
  await stopped
}
await vite.close()
child.stderr.destroy()
rmSync(profile,{recursive:true,force:true})
if(error){console.error(error,log);process.exitCode=1}
else console.log('Captured',count,'frames in',((Date.now()-start)/1000).toFixed(1)+'s')
