import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {climate,develop,individual,locations,prepareWeather,sample,varieties} from '../../src/engine/fruitly/index.ts'
import {withRelease} from '../../src/engine/fruitly/release.ts'
import {fruitGeometry} from '../../src/render/fruit.ts'
import {pomegranateCup} from '../../src/render/fruitly/geometry.ts'
import {direction} from '../../src/render/fruitly/cut.ts'
import {specimen} from '../../src/render/fruitly/specimen.ts'
import {latestHarvest} from '../season.ts'

const v=varieties.find(v=>v.key==='pomegranate')
await prepareWeather(v)
function harvest(id){
  const plant=individual(id)
  return develop(v,climate(v,latestHarvest(v,locations(v.kind)[0],plant)),plant)
}
const maps={body:{bump:new T.Texture(),color:new T.Texture(),pigment:new T.Texture(),update(){}},
  cells:new T.Data3DTexture(),petal:new T.Texture(),leaf:new T.Texture()}
const long={tilt:0,rotation:0,depth:0},across={...long,tilt:90}
const meshes=(body,name)=>body.tissues.filter(t=>t.mesh.name===name).map(t=>t.mesh)
const batch=body=>body.head.getObjectByName('Aril group')
const bounds=o=>{
  o.updateMatrix()
  o.geometry.computeBoundingBox()
  return o.geometry.boundingBox.clone().applyMatrix4(o.matrix)
}

test('Tree and export meshes keep six crown points and a recessed stem socket at every scale',()=>{
  const cup=pomegranateCup(0,false)
  for(const [detailed,distant] of [[true,false],[false,false],[false,true]]){
    const body=fruitGeometry('ribbed',detailed,v.kind,distant)
    body.computeBoundingBox()
    assert.ok(body.boundingBox.max.y>.45&&body.boundingBox.max.y<.49)
    const {position,color}=detailed?cup.attributes:body.attributes
    assert.equal(color.count,position.count)
    // Count distinct tips around the lip, independent of mesh resolution.
    const tips=new Set()
    for(let i=0;i<position.count;i++){
      if(position.getY(i)-(detailed?.5:0)>-.57)continue
      const angle=Math.atan2(position.getZ(i),position.getX(i))
      tips.add((6+Math.round(3*angle/Math.PI))%6)
    }
    assert.equal(tips.size,6)
    body.dispose()
  }
  cup.dispose()
})

test('Pomegranate chambers fit the whole aril, repeat across reloads and vary by individual',()=>{
  const positions=[]
  for(const id of [42,173,42]){
    const h=harvest(id),frame=sample(h,h.ripe)
    const whole=specimen(frame,maps,null,false,.5)
    assert.equal(batch(whole),undefined)
    assert.equal(meshes(whole,'Aril').length,0)
    const skin=bounds(meshes(whole,'Skin')[0]),cup=bounds(meshes(whole,'Calyx')[0])
    assert.ok(cup.min.y<skin.min.y&&cup.max.y>skin.min.y)
    whole.dispose()

    const body=specimen(frame,maps,long,true)
    assert.equal(meshes(body,'Partition').length,1+3+6)
    assert.equal(batch(body).count,h.seeds)
    for(const name of ['Aril','Seed coat','Kernel'])assert.equal(meshes(body,name).length,h.seeds)
    positions.push(batch(body).instanceMatrix.array.slice())
    const cavity=meshes(body,'Chamber cavity')[0]
    cavity.updateMatrix()
    const inv=cavity.matrix.clone().invert(),matrix=new T.Matrix4(),p=new T.Vector3()
    const vertices=batch(body).geometry.attributes.position
    let farthest=0
    for(let i=0;i<h.seeds;i++){
      batch(body).getMatrixAt(i,matrix)
      matrix.premultiply(inv)
      for(let j=0;j<vertices.count;j++)
        farthest=Math.max(farthest,p.fromBufferAttribute(vertices,j).applyMatrix4(matrix).length())
    }
    assert.ok(farthest<=cavity.geometry.parameters.radius,'no aril protrudes into the rind')
    body.dispose()
  }
  assert.deepEqual(positions[0],positions[2])
  assert.notDeepEqual(positions[0],positions[1])
})

test('Moving and repeating a cut keeps each juice film on the plane of its own cut',()=>{
  const h=harvest(42),frame=sample(h,h.ripe),body=specimen(frame,maps,long,true)
  const films=o=>o.head.children.filter(m=>m.name==='Aril · section')
  function inspect(o,cut){
    const n=direction(cut),p=new T.Vector3(),all=films(o)
    assert.ok(all.length>30,'dense cut through several chambers')
    for(const face of all){
      const {position,rim}=face.geometry.attributes
      assert.equal(rim.count,position.count)
      assert.equal(p.fromBufferAttribute(rim,0).length(),0)
      for(let i=0;i<position.count;i++){
        const distance=p.fromBufferAttribute(position,i).dot(n)-cut.depth*o.cutRadius
        assert.ok(Math.abs(distance)<.002)
      }
    }
    return all.map(m=>m.renderOrder).sort()
  }
  const initial=inspect(body,long)
  body.moveCut(across)
  const middle=inspect(body,across)
  const oblique={tilt:21,rotation:-12,depth:.15}
  body.moveCut(oblique)
  inspect(body,oblique)
  body.moveCut(long)
  assert.deepEqual(inspect(body,long),initial)
  body.dispose()
  const wedge=specimen(frame,maps,[long,across],true)
  assert.equal(films(wedge).length,initial.length+middle.length)
  assert.ok(films(wedge).every(m=>m.material.clippingPlanes.length===1))
  wedge.dispose()
})

test('A split preserves the full peel and joins both moving lips to textured pith without gaps',()=>{
  const h=harvest(42),f=sample(h,h.release),cache=new Map()
  const shared={...maps,shape(key,make){
    if(!cache.has(key))cache.set(key,make())
    return cache.get(key)
  }}
  const at=t=>specimen(withRelease(f,t),shared,null,true)
  const intact=at(0),original=intact.head.getObjectByName('Skin').geometry
  const start=original.attributes.position.count,source=original.attributes.position.array.slice()
  // Measuring in the closed pose catches dropped triangles even along the
  // back of the fruit, where the camera cannot see the gap.
  function area(index,points){
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
    let sum=0
    for(let i=0;i<index.count;i+=3){
      a.fromBufferAttribute(points,index.getX(i))
      b.fromBufferAttribute(points,index.getX(i+1)).sub(a)
      c.fromBufferAttribute(points,index.getX(i+2)).sub(a)
      sum+=b.cross(c).length()/2
    }
    return sum
  }
  const whole=area(original.index,original.attributes.position)
  const key=(p,i)=>[p.getX(i),p.getY(i),p.getZ(i)].join(',')
  let rest,first
  for(const t of [.13,.52,.74,.13]){
    const body=at(t)
    const skin=body.head.getObjectByName('Skin').geometry
    const wall=body.head.getObjectByName('Split edge').geometry
    const {position,closed,uv}=skin.attributes
    const count=(position.count-start)/2
    assert.ok(Number.isInteger(count)&&count>100)
    assert.equal(uv.count,position.count)
    assert.ok(Math.abs(area(skin.index,closed)-whole)<1e-6)
    const seam=new Set()
    for(let i=start;i<start+count;i++){
      assert.equal(key(closed,i),key(closed,i+count))
      assert.ok(position.getX(i)<=position.getX(i+count))
      seam.add(key(position,i));seam.add(key(position,i+count))
    }
    const face=wall.attributes.position
    assert.equal(wall.attributes.color.count,face.count)
    assert.equal(wall.attributes.closed.count,face.count)
    for(const i of new Set(wall.index.array))seam.delete(key(face,i))
    assert.equal(seam.size,0,'every new peel vertex meets a wall vertex')
    if(rest)assert.deepEqual(wall.attributes.closed.array,rest)
    else rest=wall.attributes.closed.array.slice()
    if(t===.13&&first)assert.deepEqual(face.array,first)
    first??=face.array.slice()
    body.dispose()
  }
  assert.deepEqual(original.attributes.position.array,source)
  intact.dispose()
  for(const geometry of cache.values())geometry.dispose()
})

test('One wrapped seed leaves its batch and carries its offset kernel through release',()=>{
  const h=harvest(42),f=sample(h,h.release)
  const moving=t=>specimen(withRelease(f,t),maps,t===1?long:null,true)
  let offset
  for(const time of [.52,.78,1]){
    const body=moving(time),{selected,active}=body.freed
    const get=name=>selected.find(t=>t.mesh.name===name).mesh
    const aril=get('Aril'),coat=get('Seed coat'),kernel=get('Kernel')
    assert.ok(active.has(aril)&&active.has(coat))
    assert.ok(coat.position.equals(kernel.position))
    const delta=coat.position.clone().sub(aril.position)
    if(offset)assert.ok(delta.distanceTo(offset)<1e-5)
    else offset=delta
    if(time<1){
      assert.equal(batch(body).count,h.seeds-1)
      const rest=new Set(),m=new T.Matrix4()
      for(let i=0;i<batch(body).count;i++){
        batch(body).getMatrixAt(i,m)
        rest.add(m.elements.slice(12,15).join(','))
      }
      const seats=meshes(body,'Aril').filter(o=>o!==aril)
      assert.equal(rest.size,seats.length)
      for(const o of seats)assert.ok(rest.has(o.position.toArray().map(Math.fround).join(',')))
      assert.ok(meshes(body,'Calyx')[0].position.x>0,'the crown follows the opening half')
    }else{
      assert.deepEqual(body.tissues,selected)
      assert.ok(body.head.getObjectByName('Aril · section'))
      assert.equal(batch(body).visible,false)
    }
    body.dispose()
  }
})
