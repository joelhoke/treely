import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {catalog,generateTree} from '../src/engine/index.js'

test('Blender review meshes match the active axes in the five seeded models',()=>{
  for(const p of catalog.slice(0,5)){
    const job=JSON.parse(readFileSync('reviews/'+p.id+'/metrics.json','utf8'))
    const tree=generateTree({species:p.id,seed:job.seed})
    const s=tree.sample({maturity:1})
    assert.equal(job.version,tree.version)
    assert.equal(job.activeAxes,s.active)
    for(const dim of ['height','spread','dbh'] as const)assert.ok(Math.abs(job[dim]-s[dim]!)<1e-5)
    assert.equal(job.maxAttachmentGap_m,0)
    assert.ok(job.triangles>20000&&job.triangles<1000000)
    for(const key of ['front','side','oblique']){
      const view=job.views[key]
      assert.ok(view.occupancy>.08&&view.occupancy<.84,p.name+' silhouette coverage')
      assert.equal(view.widthBandsTopFirst.length,10)
      assert.ok(view.aspect>0&&view.aspect<2)
    }
  }
})
test('Open-grown pine photo study and Blender silhouette',()=>{
  const job=JSON.parse(readFileSync('reviews/pinus-pinea/metrics.json','utf8'))
  // Approximate screen projections from La Gavotte. These are artistic
  // acceptance tolerances for this seed and camera, not population limits.
  const reference={aspect:734/630,diameterFraction:40/630,depth:260/630}
  assert.ok(Math.abs(job.views.front.aspect-reference.aspect)<.13)
  assert.ok(Math.abs(job.dbh/job.height-reference.diameterFraction)<.018)
  assert.ok(Math.abs(job.views.front.crownDepthAboveQuarterWidth-reference.depth)<.09)
  assert.equal(catalog[0].params['Needles per adult fascicle'].value,2)
  const {axes}=generateTree({species:'pinus-pinea',seed:42})
  assert.ok(axes.some(b=>b.buds[0]>.4&&b.shed<1&&b.shed>.72))
})
test('Blender study data contain connected indices within the mesh bounds',()=>{
  const data=readFileSync('src/render/bakes/pine.bin')
  const n=data.readUInt32LE(0),k=data.readUInt32LE(4)
  assert.ok(n>10000&&k>n&&k%3===0)
  const offset=Math.ceil((8+9*n)/4)*4
  assert.equal(data.length,offset+k*4)
  for(let i=0;i<k;i++)assert.ok(data.readUInt32LE(offset+i*4)<n)
})
test('Specialized growth and rosette development',()=>{
  const m=generateTree({species:'dracaena-cinnabari'})
  const tips=m.axes.filter(b=>b.order===m.species.orders)
  assert.equal(tips.length,m.species.count*2**(m.species.orders-1))
  assert.ok(tips.every(b=>b.buds.at(-1)!+b.duration<.95))
  for(const id of ['ficus-benghalensis','rhizophora-mangle']){
    const m=generateTree({species:id})
    const s=m.sample({maturity:1})
    const props=m.axes.filter(b=>b.kind==='root'&&b.path[0][1]>1)
    assert.ok(props.length>=5)
    assert.ok(props.every(b=>s.centers[4*(b.offset+b.path.length-1)+1]<=.001))
  }
})
