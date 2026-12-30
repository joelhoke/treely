import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {availableYears,climate,dayForStage,develop,example,locations,prepareWeather,sample,varieties} from '../../src/engine/fruitly/index.ts'
import {withRelease} from '../../src/engine/fruitly/release.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'
import {defaultSeason} from '../season.ts'

const maps={body:{bump:new T.Texture(),color:new T.Texture(),pigment:new T.Texture(),update(){}},
  cells:new T.Data3DTexture(),petal:new T.Texture(),leaf:new T.Texture()}
async function study(t,key){
  const v=varieties.find(v=>v.key===key)
  await prepareWeather(v)
  const place=locations(v.kind)[0],c=climate(v,defaultSeason(availableYears(v,place),place))
  const h=develop(v,c,example(v,c))
  const view=(stage,cut=false)=>{
    const f=stage===8?withRelease(sample(h,h.release),1):sample(h,dayForStage(h,stage))
    const obj=specimen(f,maps,cut?{tilt:0,rotation:0,depth:0}:null,true)
    t.after(()=>obj.dispose())
    return obj
  }
  return {h,view}
}
const parts=(body,name)=>body.tissues.filter(t=>t.mesh.name===name).map(t=>t.mesh)
for(const key of ['cedrusDeodara','abiesBalsamea','abiesConcolor','abiesProcera','abiesAlba','piceaPungens','pinusStrobus']){
  test(key+' scales overlap beyond the seed seats, with heels fixed to the axis',async t=>{
    const {h,view}=await study(t,key)
    const body=view(6),late=view(6.8),ripe=parts(body,'Cone scale'),open=parts(late,'Cone scale')
    assert.ok(ripe.length>h.seeds)
    assert.equal(ripe.length,open.length)
    assert.equal(parts(body,'Scale seed').length,h.seeds)
    const hinge=o=>new T.Vector3(-.5,0,0).multiply(o.scale).applyQuaternion(o.quaternion).add(o.position)
    assert.ok(ripe.every((o,i)=>hinge(o).distanceTo(hinge(open[i]))<.0001))
    const spray=body.root.getObjectByName('Needle spray')
    assert.ok(spray.geometry.attributes.position.count>1000,'both wood and needles are present')
    assert.ok(spray.geometry.attributes.position.array.every(Number.isFinite))
    if(key==='abiesProcera'||key==='abiesAlba'){
      const bracts=parts(body,'Bract')
      assert.equal(bracts.length,ripe.length)
      assert.ok(bracts.every(o=>!(o.geometry instanceof T.SphereGeometry)))
    }
    if(key==='abiesBalsamea')assert.ok(body.head.getObjectByName('Cone scale resin'))
    if(h.v.profile.remnant==='axis'){
      const release=view(8)
      assert.ok(!release.head.getObjectByName('Cone scale resin')?.visible)
      assert.ok(!release.head.getObjectByName('Bract group')?.visible)
    }
  })
}
test('Banksia keeps the bent styles and opens adjacent follicles by different amounts',async t=>{
  const {view}=await study(t,'banksia')
  const ripe=view(6),opening=view(6.4),empty=view(7)
  assert.ok(ripe.head.getObjectByName('Persistent styles'))
  assert.ok(empty.head.getObjectByName('Persistent styles'))
  const lips=parts(ripe,'Follicle lip')
  const rotations=parts(opening,'Follicle lip').map((m,i)=>m.quaternion.angleTo(lips[i].quaternion))
  assert.ok(Math.max(...rotations)-Math.min(...rotations)>.12)
  const coastal=await study(t,'banksiaIntegrifolia')
  assert.ok(!coastal.view(6).head.getObjectByName('Persistent styles'),'coastal banksia sheds its styles')
})
test('The Turkish hazel shell has longitudinal streaks and a visible pale base after release',async t=>{
  const {view}=await study(t,'corylusColurna')
  const body=view(8,true)
  const [shell]=parts(body,'Nut shell')
  const colors=shell.geometry.getAttribute('color')
  assert.ok(colors)
  let low=Infinity,high=-Infinity
  for(let i=0;i<colors.count;i++){
    low=Math.min(low,colors.getX(i))
    high=Math.max(high,colors.getX(i))
  }
  assert.ok(high>low*2)
  assert.equal(parts(body,'Seed scar').length,1)
  assert.ok(view(6).head.getObjectByName('Husk hairs'))
})
