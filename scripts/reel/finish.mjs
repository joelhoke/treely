// Both sizes use the original frame sequence. The smaller copy keeps the master mix.
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,copyFileSync,renameSync,statSync} from 'node:fs'
import assert from 'node:assert/strict'

const portrait=process.argv.includes('--portrait')
const updates=process.argv.includes('--updates')
const short=portrait||updates
const duration=short?15:30
const prefix=updates?(portrait?'updates-vertical-':'updates-'):(portrait?'hype-':'')
const frames='.cache/reel/'+prefix+'film/'
const base=updates?'reel/Treely-Updates-15s-'+(portrait?'Vertical':'Landscape'):
  portrait?'reel/Treely-Hype-15s-Vertical':'reel/Treely-Overview'
const master=base+'.mp4',share=base+'-Share.mp4'
const natureMaster=base+'-Nature.mp4',natureShare=base+'-Nature-Share.mp4'
const soundtrack='reel/Treely-Nature.wav'
const credits='Forest recorded by dbspin in Grunewald (CC0). Common blackbird recorded by Oona Räisänen in Finland (public domain).'
const sources='Illustrative models. Filtered counts and fitted proportions derived from Tallo v1.0.0, Jucker et al., 2022. https://doi.org/10.5281/zenodo.6637599 · Paper https://doi.org/10.1111/gcb.16302 · CC BY 4.0 https://creativecommons.org/licenses/by/4.0/ Bark textures from Poly Haven (CC0).'
const args=['-nostdin','-hide_banner','-loglevel','error','-y']
function ffmpeg(...options){
  execFileSync('ffmpeg',[...args,...options],{stdio:'inherit'})
}
function streamHash(path,stream){
  return execFileSync('ffmpeg',['-v','error','-i',path,'-map','0:'+stream+':0',
    '-c','copy','-f','hash','-hash','sha256','-'],{encoding:'utf8'}).trim()
}
function verify(path,picture){
  const info=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',path]))
  const [video,audio]=info.streams
  assert.equal(video.codec_name,'h264')
  assert.equal(video.width,portrait?1080:1920);assert.equal(video.height,portrait?1920:1080)
  assert.equal(video.avg_frame_rate,'30/1')
  assert.equal(+video.nb_frames,duration*30)
  assert.equal(audio.codec_name,'aac')
  assert.equal(audio.channels,2)
  assert.equal(+audio.sample_rate,48000)
  for(const stream of [video,audio,info.format])assert.equal(+stream.duration,duration)
  if(picture)assert.equal(streamHash(path,'v'),streamHash(picture,'v'),'Picture differs from '+picture)
  ffmpeg('-xerror','-i',path,'-map','0:v','-map','0:a','-f','null','-')
  console.log(path,(+info.format.size/1e6).toFixed(1)+' MB',video.nb_frames+' frames',info.format.duration+' seconds')
}
function encode(small){
  const temp='.cache/reel/'+prefix+(small?'share.mp4':'master.mp4')
  const mix=updates?'updates':portrait?'woodland-15':'score'
  const inputs=small?['-i',master]:['-f','f32le','-ar','48000','-ac','2','-i','.cache/reel/'+mix+'.f32']
  const limits=small?['-crf','19','-maxrate','5800k','-bufsize','9200k','-preset','medium']:['-crf','16','-preset','slow']
  const soundtrack=small?['-map_metadata','1','-c:a','copy']:[
    '-c:a','aac','-b:a','256k','-ar','48000','-af',updates?'volume=7.6dB':portrait?'volume=6.4dB':'volume=1.5dB',
    '-metadata',updates?'title=Treely · 160 tree species':'title=Treely · A living atlas of trees'+(portrait?' (15s)':''),
    '-metadata',updates?
      'description=Explore 160 species on the globe, including star fruit, durian and Grandidier’s baobab. Follow a quaking aspen from a root bud into the canopy to see the new wind and shadow animation.':
      portrait?
      'description=Explore 40 tree species. See how field measurements shape a stone pine, export a sugar maple at any stage and follow an apple from seed to fruit and back to seed.':
      'description=Explore 40 tree species in Terrarium and Habitat. See how field measurements shape a stone pine, inspect ginkgo bark and leaves, export a sugar maple at any stage and follow an apple tree from seed to fruit and back to seed.',
    '-metadata','comment='+sources+(updates?' Globe relief from Natural Earth (public domain).':'')+(short?' '+credits:''),
    ...(short?['-metadata:s:a:0',updates?'handler_name=Woodland · Aspen':'handler_name=Woodland · 15s']:[])
  ]
  const videoFilter='scale=iw:ih:in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709:flags=lanczos+accurate_rnd,format=yuv420p,setsar=1'
  const tags=small||short?',sidedata=mode=delete:type=ICC_PROFILE,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709':''
  ffmpeg('-framerate','30','-start_number','0','-i',frames+'%04d.jpg',...inputs,
    '-map','0:v:0','-map','1:a:0','-t',String(duration),'-vf',videoFilter+tags,
    '-c:v','libx264',...limits,'-profile:v','high','-level:v','4.1',
    '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-g','60',
    ...soundtrack,'-movflags','+faststart',temp)
  verify(temp)
  renameSync(temp,small?share:master)
}

// The nature mix can be applied without running the browser or re-encoding a frame.
async function nature(){
  await import('./nature.mjs')
  const wav='.cache/reel/nature.wav',large='.cache/reel/nature.mp4',small='.cache/reel/nature-share.mp4'
  ffmpeg('-f','f32le','-ar','48000','-ac','2','-i','.cache/reel/nature.f32',
    '-af','volume=6.8dB','-c:a','pcm_s24le','-metadata','title=Treely · Woodland',
    '-metadata','comment='+credits,wav)
  for(const [original,output] of [[master,large],[share,small]]){
    const originalCredits=execFileSync('ffprobe',['-v','error','-show_entries','format_tags=comment',
      '-of','default=nw=1:nk=1',original],{encoding:'utf8'}).trim()
    const audioOptions=output===large?['-c:a','aac','-b:a','256k']:['-c:a','copy']
    ffmpeg('-i',original,'-i',output===large?wav:large,'-map','0:v:0','-map','1:a:0',
      '-map_metadata','0','-c:v','copy',...audioOptions,
      '-metadata','title=Treely · A living atlas of trees (Nature mix)',
      '-metadata','comment='+originalCredits+' '+credits,
      '-metadata:s:a:0','handler_name=Woodland','-movflags','+faststart',output)
    verify(output,original)
  }
  assert.equal(streamHash(large,'a'),streamHash(small,'a'))
  renameSync(large,natureMaster)
  renameSync(small,natureShare)
  renameSync(wav,soundtrack)
}

if(process.argv.includes('--verify')){
  verify(master)
  verify(share)
  if(short)assert.equal(streamHash(master,'a'),streamHash(share,'a'))
  else if(existsSync(natureMaster)||existsSync(natureShare)){
    verify(natureMaster,master)
    verify(natureShare,share)
    assert.equal(streamHash(natureMaster,'a'),streamHash(natureShare,'a'))
  }
}else if(!short&&process.argv[2]==='--nature'){
  await nature()
}else{
  for(let i=0;i<duration*30;i++){
    const path=frames+String(i).padStart(4,'0')+'.jpg'
    assert(existsSync(path)&&statSync(path).size>10000,'Missing or empty frame '+path)
  }
  mkdirSync('reel',{recursive:true})
  if(short)await import('./nature.mjs')
  else await import('./score.mjs')
  encode(false)
  copyFileSync(frames+(short?'0000.jpg':'0057.jpg'),base+'.jpg')
  encode(true)
  if(short)assert.equal(streamHash(master,'a'),streamHash(share,'a'))
  else await nature()
}
