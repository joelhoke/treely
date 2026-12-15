import {test} from 'node:test'
import assert from 'node:assert/strict'
import {hasFlight,catalog,contactAt,generateTree,releaseAt,replayTiming} from '../src/engine/index.js'
import {playbackProgress,playbackSeconds} from '../src/lifecycle.js'
import {Vector3} from 'three'
import {growthFrame,rootDescent} from '../src/render/framing.js'

test('a root replay starts at the live pose and lands exactly on the wide X-ray before the macro view',()=>{
  for(const p of catalog.filter(p=>p.origin.route==='sucker'||p.rootOrigin)){
    const m=generateTree({species:p.id})
    const root=(maturity:number)=>m.sample({maturity,lifecycle:'root'})
    for(const [aspect,shift,lift] of [[1.78,0,0],[1.78,.17,0],[.46,0,0],[.46,0,.22]]){
      const frame=(t:number)=>growthFrame(root(t),aspect,32,aspect<1,true,shift,lift,.315)
      const wide=frame(0),tight=frame(.077),l=root(0).seedling.length
      assert.ok(wide.distance>5*tight.distance,p.id)
      assert.ok(wide.elevation>.5&&frame(.102).elevation<.22)
      assert.ok(Math.abs(tight.x)<l*.01)
      const aim=new Vector3(wide.x,wide.y,0)
      const eye=new Vector3(Math.sin(wide.sweep),wide.elevation,Math.cos(wide.sweep)).multiplyScalar(wide.distance).add(aim)
      for(const [start,pan] of [
        [new Vector3(6,4,-8),new Vector3(.57,1.5,-.11)],
        [new Vector3(.035,.93,.3),new Vector3(0,.91,0)],
        [new Vector3(-.66,3.1,.64),new Vector3(-.67,3.09,.51)]
      ]){
        const at=(progress:number)=>{
          const pos=eye.clone(),target=aim.clone()
          const offset=rootDescent({eye:start,target:pan,progress},pos,target,l)
          assert.ok(pos.y>0&&Number.isFinite(pos.distanceTo(target)))
          return {pos,target,offset}
        }
        const zero=at(0),one=at(1)
        assert.ok(zero.pos.distanceTo(start)+zero.target.distanceTo(pan)+zero.offset.length()<1e-9)
        assert.ok(one.pos.distanceTo(eye)+one.target.distanceTo(aim)<1e-9)
        const half=at(.5)
        let previous=zero
        for(let i=1;i<=200;i++){
          const current=at(i/200)
          const stride=current.pos.distanceTo(previous.pos)/current.pos.distanceTo(current.target)
          assert.ok(stride<.11,'step '+i+' · '+stride)
          previous=current
        }
        assert.deepEqual(at(.5),half)
      }
    }
  }
})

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
      assert.ok(Math.abs(fallAt(contactSeconds-.1)-clock.fall.at(clock.fall.seconds-.1).distance)<1e-8,'final approach at physical speed')
    }
  }
})
