import {test} from 'node:test'
import assert from 'node:assert/strict'
import {hasFlight,catalog,contactAt,generateTree,releaseAt,replayTiming} from '../src/engine/index.js'
import {playbackProgress,playbackSeconds} from '../src/lifecycle.js'
import {growthFrame} from '../src/render/framing.js'

test('seedling framing is continuous through the first wood and reversible across the atlas',()=>{
  for(const p of catalog){
    const m=generateTree({species:p.id})
    for(const compact of [true,false]){
      const frame=(maturity:number)=>growthFrame(m.sample({maturity}),compact?.46:1.78,32,compact,true,0,0,.315)
      const onset=frame(.135)
      let previous=frame(0)
      for(let i=1;i<=340;i++){
        const at=i/1000,pose=frame(at)
        const change=Math.abs(Math.log(pose.distance/previous.distance))
        const displacement=Math.hypot(pose.x-previous.x,pose.y-previous.y)/pose.distance
        const label=p.id+' at '+at+(compact?' portrait':' desktop')
        // 0.1% of maturity is 20ms at normal speed. An instantaneous
        // allowance used to change the distance by over 20x here.
        assert.ok(change<(Math.abs(at-.135)<.005?.032:.095),label+' zoom '+change)
        assert.ok(displacement<.026,label+' pan '+displacement)
        previous=pose
      }
      assert.deepEqual(frame(.135),onset,p.id+' reverse seek')
      if(p.form==='horoeka'){
        assert.ok(frame(.14).distance/frame(.13).distance<1.23)
        const retirement=.135+.865*.52
        assert.ok(Math.abs(frame(retirement-1e-6).distance/frame(retirement+1e-6).distance-1)<.0001)
      }
    }
  }
})

test('the atlas playback curve preserves replay anchors, seeking and physical playback',()=>{
  for(const p of catalog.filter(p=>hasFlight(p.origin))){
    const adult=generateTree({species:p.id}).sample({maturity:1})
    const clock=replayTiming(adult,'cinematic'),physical=replayTiming(adult)
    const {approachSeconds,contactSeconds,duration}=clock
    assert.equal(playbackProgress(clock,approachSeconds),releaseAt)
    assert.equal(playbackProgress(clock,contactSeconds),contactAt)
    assert.equal(playbackProgress(clock,duration),1)
    let last=0
    for(let i=1;i<=400;i++){
      const time=i/400*duration
      const t=playbackProgress(clock,time)
      assert.ok(t>last&&t<=1,p.id+' progress at '+time)
      assert.ok(Math.abs(playbackSeconds(clock,t)-time)<1e-8,p.name)
      assert.equal(playbackProgress(physical,time),physical.progress(time))
      last=t
    }
    if(p.form==='rainbow'){
      const fallAt=(seconds:number)=>clock.fall.at(clock.physicalElapsed(clock.secondsAt(playbackProgress(clock,seconds))-approachSeconds)).distance
      const rim=p.display!.fruitLength/2,halfSeed=clock.size/2
      assert.ok(fallAt(approachSeconds+.1)+halfSeed<rim,'kernel still inside')
      assert.ok(fallAt(approachSeconds+.18)-halfSeed>rim,'kernel clears the capsule')
      assert.ok(clock.fall.height-fallAt(contactSeconds-.1)<2*clock.size,'final approach')
    }
  }
})
