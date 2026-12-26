// Build both delivery sizes from the original frame sequences and use one
// AAC encode for all four movies. No second-generation video compression.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdirSync,statSync,readFileSync,copyFileSync,writeFileSync,renameSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {music} from './music.mjs'
import {duration,fps,frames} from './timing.mjs'

const home=fileURLToPath(new URL('../../',import.meta.url))
const cache=join(home,'.cache/reel'),out=resolve(process.env.REEL_DIR??join(home,'../reel'))
const check=process.argv.includes('--verify')
const mix=join(cache,'orchard.m4a'),raw=join(cache,'orchard.f32')
const credit='Orchard • Grunewald by dbspin (CC0). Common blackbird in southern Finland by Oona Räisänen (public domain).'
const summary='Follow a Royal Gala from its branch in Treely into Fruitly Studio. Explore 167 fruit and cone studies, including American sycamore and old man banksia. Morph a pear into a pomegranate, slice it freehand and pick a cross section of a Valencia orange.'
const filter='scale=iw:ih:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p,setsar=1,sidedata=mode=delete:type=ICC_PROFILE,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709'
const run=(program,args)=>execFileSync(program,['-v','error',...args],{encoding:'utf8'})
const ffmpeg=(...args)=>run('ffmpeg',['-nostdin','-y',...args])
let audio
function verify(path,portrait){
  const {streams:[v,a],format}=JSON.parse(run('ffprobe',['-show_streams','-show_format','-of','json',path]))
  const [w,h]=portrait?[1080,1920]:[1920,1080]
  assert.deepEqual([v.width,v.height,v.codec_name,v.pix_fmt,v.color_space,v.avg_frame_rate,+v.nb_frames],
    [w,h,'h264','yuv420p','bt709',fps+'/1',frames])
  assert.deepEqual([a.codec_name,+a.sample_rate,a.channels],['aac',48000,2])
  for(const stream of [v,a,format])assert.equal(+stream.duration,duration)
  const digest=ffmpeg('-i',path,'-map','0:a:0','-c','copy','-f','hash','-hash','sha256','-')
  audio??=digest
  assert.equal(digest,audio,'Audio streams differ')
  ffmpeg('-xerror','-i',path,'-map','0:v','-map','0:a','-f','null','-')
  console.log(w+' × '+h,'·',frames,'frames ·',duration,'s ·',(+format.size/1e6).toFixed(2)+' MB',path)
}
if(!check){
  mkdirSync(out,{recursive:true})
  writeFileSync(raw,music())
  ffmpeg('-f','f32le','-ar','48000','-ac','2','-i',raw,'-af','volume=2dB','-c:a','aac','-b:a','256k',mix)
}
for(const shape of ['Portrait','Landscape']){
  const portrait=shape==='Portrait',base='Treely-Fruitly-'+duration+'s-'+shape
  const source=join(cache,'film',shape.toLowerCase())
  if(!check){
    for(let i=0;i<frames;i++)assert(statSync(join(source,String(i).padStart(4,'0')+'.jpg')).size>10000)
  }
  for(const share of [false,true]){
    const name=base+(share?'-Share':'')+'.mp4',path=join(out,name)
    if(check){verify(path,portrait);continue}
    const temp=join(cache,name)
    const settings=share?['-crf','19','-maxrate','5400k','-bufsize','8400k','-preset','medium']:['-crf','15','-preset','slow']
    ffmpeg('-framerate',String(fps),'-start_number','0','-i',join(source,'%04d.jpg'),'-i',mix,
      '-map','0:v:0','-map','1:a:0','-t',String(duration),'-vf',filter,'-c:v','libx264',...settings,
      '-profile:v','high','-level:v','4.1','-g','60','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-c:a','copy','-movflags','+faststart','-metadata','title=Treely · Now with the Fruitly studio',
      '-metadata','description='+summary,'-metadata','comment='+credit,'-metadata:s:a:0','handler_name=Orchard',temp)
    verify(temp,portrait)
    renameSync(temp,path)
  }
  const cover=join(out,base+'.jpg')
  if(!check){
    copyFileSync(join(source,'0000.jpg'),cover)
    assert(readFileSync(cover).equals(readFileSync(join(source,'0000.jpg'))))
  }
  const dimensions=run('ffprobe',['-show_entries','stream=width,height','-of','csv=p=0:s=x',cover]).trim()
  assert.equal(dimensions,portrait?'1080x1920':'1920x1080')
}
console.log('All four audio streams match.',audio.trim())
