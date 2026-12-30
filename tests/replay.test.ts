import test from 'node:test'
import assert from 'node:assert/strict'
import {createCanvas} from '@napi-rs/canvas'
import * as T from 'three'
import {smooth,hasFlight,catalog,generateTree,contactAt,releaseAt,replayParent,fruitDevelopment,bloomTransition,seasonStops,dispersalSite} from '../src/engine/index.js'
import {fruitSeason} from '../src/engine/traits.js'
import {floweringStage} from '../src/lifecycle.js'
import {makeDisplay} from '../src/render/bloom.js'
import {dispersal} from '../src/render/dispersal.js'
import {makeOrgan} from '../src/render/organ.js'
import {germination} from '../src/render/germination.js'
import {fruitGeometry} from '../src/render/fruit.js'
import {pericarp} from '../src/render/pericarp.js'
import {structures} from '../src/render/structures.js'
import {woodPoint} from '../src/render/attachment.js'

test('sweet oranges keep a round rind and shallow poles at every level of detail',()=>{
  const p=catalog.find(p=>p.form==='orange')!
  for(const [detailed,distant] of [[true,false],[false,false],[false,true]]){
    const g=fruitGeometry(p.display!.kind,detailed,p.form,distant)
    const pos=g.getAttribute('position'),point=new T.Vector3()
    for(let i=0;i<pos.count;i++){
      const radius=point.fromBufferAttribute(pos,i).length()
      assert.ok(Math.abs(radius-.5)<.015,'orange rind at vertex '+i)
    }
    assert.ok(pos.getY(0)<.5&&pos.getY(pos.count-1)<-.49)
    g.dispose()
  }
})

test('rambutan hairs follow the collapsing rind and rewind with it',()=>{
  const p=catalog.find(p=>p.form==='rambutan')!
  const fruit=new T.Mesh(fruitGeometry(p.display!.kind,true,p.form),new T.MeshStandardMaterial())
  const parts=structures(p.form,new T.Group(),fruit,new T.Mesh())
  const rind=pericarp(fruit,p,42)
  const hairs=fruit.getObjectByName('Rind hairs') as T.InstancedMesh
  const ripe=hairs.instanceMatrix.array.slice()
  assert.ok(hairs.visible&&hairs.count>0)
  rind.update(.46)
  const soft=hairs.instanceMatrix.array.slice(0,16*hairs.count)
  assert.ok(hairs.count>0&&soft.length<ripe.length)
  const top=new T.Box3().setFromBufferAttribute(fruit.geometry.getAttribute('position')).max.y
  for(let i=0;i<hairs.count;i++)assert.ok(soft[16*i+13]<top+.04,'Hair above the rind')
  rind.update(.69)
  assert.equal(hairs.count,0)
  assert.equal(hairs.visible,false)
  rind.update(.46)
  assert.deepEqual(hairs.instanceMatrix.array.slice(0,16*hairs.count),soft)
  rind.update(0)
  assert.ok(hairs.visible)
  assert.deepEqual(hairs.instanceMatrix.array.slice(0,16*hairs.count),ripe)
  parts.dispose();rind.dispose();fruit.material.dispose();fruit.geometry.dispose()
})

// Check the photographed geometry, including the outside of a fruit or the
// tip of a rotating wing, rather than just its nominal tracking pivot.
function checkFraming(object:T.Object3D,camera:T.PerspectiveCamera,focus:T.Vector2,label:string){
  const point=new T.Vector3()
  let nearest=Infinity,farthest=0,edge=0
  object.traverseVisible(part=>{
    if(!(part instanceof T.Mesh))return
    const vertices=part.geometry.getAttribute('position')
    const view=new T.Matrix4().multiplyMatrices(camera.matrixWorldInverse,part.matrixWorld)
    const instance=new T.Matrix4(),posed=new T.Matrix4()
    for(let j=0;j<(part instanceof T.InstancedMesh?part.count:1);j++){
      if(part instanceof T.InstancedMesh)part.getMatrixAt(j,instance)
      posed.multiplyMatrices(view,instance)
      for(let i=0;i<vertices.count;i++){
      point.fromBufferAttribute(vertices,i).applyMatrix4(posed)
      nearest=Math.min(nearest,-point.z)
      farthest=Math.max(farthest,-point.z)
      point.applyMatrix4(camera.projectionMatrix)
      edge=Math.max(edge,Math.abs(point.x),Math.abs(point.y))
      }
    }
  })
  assert.ok(nearest>camera.near&&farthest<camera.far&&edge<1,label+' projected edge '+edge)
  assert.ok(nearest>=focus.x-1e-8&&farthest<=focus.y+1e-8,label+' falls outside focus')
}

for(const [pacing,seed] of [['physical',42],['cinematic',42],['cinematic',179]] as const)test(`all species (seed ${seed}) stay framed and sharp in ${pacing} flight and match germination at landing`,()=>{
  // The carrier shares its geometry and materials with the opening seedling.
  // Exercise those real meshes without needing a browser or WebGL context.
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(512,512)},configurable:true})
  try{
    for(const species of catalog.filter(p=>hasFlight(p.origin))){
      const model=generateTree({species:species.id,seed})
      const adult=model.sample({maturity:1})
      const group=new T.Group(),sprout=germination(species,seed)
      const organ=makeOrgan(sprout,null,adult)
      const parent={group,organ}
      group.add(sprout.group,organ.group)
      const unit=organ.group.getObjectByName('Dispersal unit')!
      const fruit=organ.fruit
      const shot=dispersal(parent,adult,pacing)
      assert.equal(shot.group.children.length,0)
      if(species.display)assert.ok(organ.site.index>=0,species.id+' belongs to a fruiting cohort')
      if(species.display){
        // Also check the hero geometry. This is a separate, curved mesh
        // from the batched canopy spurs and moves with the selected node.
        const spur=organ.borne.getObjectByName('Fruiting spur') as T.Mesh<T.TubeGeometry>
        const stalk=organ.borne.getObjectByName('Fruit stalk') as T.Mesh<T.TubeGeometry>
        const {branch,site}=organ.site
        const offset=(model.axes[branch].offset+site)*4
        for(const [season,time] of [[.155,.43],[.32,2.34],[.656,4.56]]){
          const stage=model.sample({maturity:1,season})
          organ.update(stage,true,time,1,-1)
          group.updateMatrixWorld(true)
          assert.ok(organ.group.visible,species.id)
          const anchor=woodPoint(new T.Vector3(),stage,offset,time,1)
          const point=(mesh:T.Mesh<T.TubeGeometry>,at:number)=>mesh.localToWorld(mesh.geometry.parameters.path.getPoint(at))
          assert.ok(point(spur,0).distanceTo(anchor)<1e-7,species.id+' tracked spur on live branch')
          // Apricot bears laterally at knot 3 of five intervals. The last
          // two intervals continue beyond the fruit on the same twig.
          const fork=species.form==='prunusArmeniaca'?3/5:1
          assert.ok(point(spur,fork).distanceTo(point(stalk,0))<1e-7,species.id+' stalk on tracked spur')
          if(fork<1)assert.ok(point(spur,1).distanceTo(point(stalk,0))>species.display.fruitWidth,
            species.id+' twig extends beyond the lateral attachment')
          if(fruit){
            const connection=fruit.worldToLocal(point(stalk,1))
            assert.ok(connection.length()<.49,species.id+' tracked stalk enters skin')
            if(species.form==='orange')assert.ok(connection.y>.46&&connection.y<.486,'stalk seated in orange socket')
          }
        }
        const ripe=model.sample({maturity:1,season:fruitSeason(species.display,.656)})
        organ.update(ripe,true,0,0,-1,false)
        assert.ok(spur.visible&&stalk.visible&&organ.group.visible)
        if(fruit)assert.ok(fruit.visible)
        organ.update(adult,true,0,0,-1)
      }
      const before=new T.Vector3()
      assert.equal(!!fruit,!!shot.timing.carrier)
      const camera=new T.PerspectiveCamera(32,1.33,.000001,5000)
      const eye=new T.Vector3(.13,.15,.5),aim=new T.Vector3(0,.11,0)
      const target=new T.Vector3()
      for(const aspect of [.46,1.78]){
        camera.aspect=aspect
        camera.updateProjectionMatrix()
        const releaseEye=new T.Vector3(),releaseAim=new T.Vector3()
        for(const time of [0,.32,.427,.447,releaseAt-.000001,releaseAt,.478,.55,.62,.7,.766,.808,.837,.8599,contactAt,.889,.943,1]){
          target.set(0,adult.height*.5,0)
          camera.position.set(.3,adult.height*.51,adult.height*3)
          organ.update(replayParent(adult,time),true,0,0,-1)
          const pose=shot.move(time,camera,target,eye,aim)
          group.updateMatrixWorld(true)
          shot.group.updateMatrixWorld(true)
          const piece=fruit??organ.unit
          const reference=species.display??shot.timing.carrier
          if(time>=.427&&time<=releaseAt){
            const label=species.id+' at release, '+time+' aspect '+aspect
            const body=fruit??organ.borne.getObjectByName(species.display?.bloom==='cone'?'Cone':'Dry fruit')
            if(body)checkFraming(body,camera,pose.focus,label)
            const distance=camera.position.distanceTo(target)
            const shortSide=2*distance*Math.tan(camera.fov*Math.PI/360)*Math.min(aspect,1)
            assert.ok(shortSide>=1.55*organ.releaseSpan,label+' cropped housing')
            if(time<releaseAt){
              releaseEye.copy(camera.position);releaseAim.copy(target)
            }else{
              assert.ok(camera.position.distanceTo(releaseEye)<distance*1e-6,label+' camera jump')
              assert.ok(target.distanceTo(releaseAim)<distance*1e-6,label+' pivot jump')
            }
            if(species.form==='traveler'){
              const valves=organ.borne.getObjectsByProperty('name','Capsule valve')
              assert.equal(valves.length,3)
              assert.ok(organ.unit.visible&&unit.getObjectByName('Blue aril'))
              const seat=new T.Vector3(.044,-.73,.087)
              const valve=valves.find(v=>v.getObjectByName('Seeds') instanceof T.InstancedMesh&&
                (v.getObjectByName('Seeds') as T.InstancedMesh).count===13)!
              assert.ok(valve.children[0].localToWorld(seat).distanceTo(organ.unit.getWorldPosition(new T.Vector3()))<1e-7)
            }
          }
          if(reference&&time===releaseAt){
            const body=fruit??organ.borne.getObjectByName(species.display?.bloom==='cone'?'Cone':'Dry fruit')!
            const {fruitWidth:w,fruitLength:l}=reference
            const size=body.getWorldScale(new T.Vector3())
            assert.ok(size.distanceTo(new T.Vector3(w,l,w))<1e-7,species.id+' size at release')
          }
          if(time<releaseAt){
            assert.ok(piece.parent===organ.group,species.id)
            piece.getWorldPosition(before)
          }else{
            assert.ok(piece.parent===shot.group,species.id)
            assert.ok(shot.group.getObjectByName('Dispersal unit')===unit,species.id)
            if(time===releaseAt)assert.ok(piece.getWorldPosition(new T.Vector3()).distanceTo(before)<1e-7,species.id+' continuity')
          }
          if(fruit&&time>contactAt){
            assert.equal(fruit.position.x,organ.unit.position.x)
            assert.equal(fruit.position.z,organ.unit.position.z)
            assert.ok(organ.unit.position.y<=fruit.position.y+1e-7)
          }
          assert.ok(unit.matrixWorld.elements.every(Number.isFinite),species.id)
          assert.ok(camera.position.distanceTo(target)>0)
          assert.equal(group.visible,pose.parentOpacity>0)
          if(time>=releaseAt&&time<=contactAt){
            const label=species.id+' '+time+' at aspect '+aspect
            checkFraming(unit,camera,pose.focus,label)
            if(fruit)checkFraming(fruit,camera,pose.focus,label)
            const {fall,releaseHeight}=shot.timing
            const seconds=shot.timing.secondsAt(time)-shot.timing.approachSeconds
            const support=(shot.touchdown-shot.timing.contactHeight)*smooth(seconds/shot.timing.airborneSeconds)
            const height=releaseHeight-fall.at(shot.timing.physicalElapsed(seconds)).distance+support
            assert.ok(Math.abs(unit.parent!.position.y-height)<1e-8,label)
            if(fruit)assert.ok(Math.abs(fruit.position.y-height)<1e-8,label)
            if(time<contactAt)assert.equal(pose.impact+pose.floating,0)
            else if(species.form==='mangrove')assert.equal(pose.impact,1)
          }
          if(time===contactAt){
            if(species.origin.route!=='propagule'&&species.origin.kind!=='float'){
              const bounds=fruit?new T.Box3().setFromBufferAttribute(fruit.geometry.getAttribute('position')):
                new T.Box3().setFromObject(unit,true)
              if(fruit){
                const point=new T.Vector3(),vertices=fruit.geometry.getAttribute('position')
                bounds.makeEmpty()
                for(let i=0;i<vertices.count;i++)bounds.expandByPoint(point.fromBufferAttribute(vertices,i).applyMatrix4(fruit.matrixWorld))
              }
              assert.ok(Math.abs(bounds.min.y)<1e-6,species.id+' oriented contact '+bounds.min.y)
            }
            shot.showParent(false)
            assert.ok(!group.visible&&unit.parent!.visible&&unit.visible)
            if(fruit)assert.ok(fruit.visible)
            shot.showParent(true)
          }
        }
      }
      assert.ok(camera.position.distanceTo(eye)<1e-8)
      assert.ok(target.distanceTo(aim)<1e-8)
      const landed=unit.matrixWorld.elements.slice()
      shot.dispose()
      assert.ok(organ.unit.parent===organ.group)
      if(fruit)assert.ok(fruit.parent===organ.group)
      assert.ok(group.visible&&group.position.length()===0)
      sprout.update(shot.seed,true)
      group.updateMatrixWorld(true)
      assert.ok(sprout.shell.matrixWorld.elements.every((n,i)=>Math.abs(n-landed[i])<1e-8),species.id)
      organ.dispose();sprout.dispose()
    }
  }finally{
    if(prior)Object.defineProperty(globalThis,'document',prior)
    else Reflect.deleteProperty(globalThis,'document')
  }
})

test('each canopy fruit joins a woody spur on a live branch through wind and season changes',async()=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(512,512)},configurable:true})
  try{
    const {fruitSites}=await import('../src/engine/dispersal.js')
    const m=new T.Matrix4()
    for(const p of catalog.filter(p=>p.display&&p.display.kind!=='none')){
      const model=generateTree({species:p.id,seed:42})
      const {sites,fruitCount}=fruitSites(model,p.display!)
      const chosen=dispersalSite(model.sample({maturity:1}))
      assert.ok(chosen.index>=0&&chosen.index<fruitCount,p.name)
      assert.equal(sites[chosen.index].branch,chosen.branch)
      assert.equal(sites[chosen.index].site,chosen.site)
      const display=makeDisplay(model,chosen.index,null)!
      const [flowers,fruit,stalk,wood]=display.batches
      if(p.display!.petals){
        // A cached cluster follows the moving spur, even when reopening
        // it after petal drop. Solitary flowers have no side pedicel.
        const single=p.display!.bloom==='cup'||p.form==='dogwood'||p.form==='dove'
        for(const [season,time,wind] of [[.155,0,0],[.227,2.45,1],[.155,4,.5]]){
          display.update(model.sample({maturity:1,season:fruitSeason(p.display,season)}),true,time,wind,-1)
          assert.ok(flowers.count>0,p.name)
          stalk.getMatrixAt(single?0:1,m)
          const tip=new T.Vector3(0,.5,0).applyMatrix4(m)
          flowers.getMatrixAt(0,m)
          assert.ok(tip.distanceTo(new T.Vector3().setFromMatrixPosition(m))<.00001,p.name+' flower attachment')
        }
      }
      let positions:Float32Array|undefined
      for(const season of [.155,.248,.39,.656,.947]){
        const stage=model.sample({maturity:1,season})
        display.update(stage,true,0,0,-1)
        // The fruit-bearing cohort comes first in each matrix buffer, even
        // when the branch is bare or occupied by flowers instead of fruit.
        const n=sites.slice(0,fruitCount).reduce((total,site,i)=>
          i===chosen.index||!stage.centers[site.offset+3]?total:total+1+(p.display!.site==='stem'?0:Math.min(site.site,3)),0)
        assert.ok(wood.count>=n&&n>0,p.id+' has year-round wood')
        const pose=wood.instanceMatrix.array.slice(0,n*16) as Float32Array
        if(positions)assert.deepEqual(positions,pose,p.id+' fixed fruit support')
        positions=pose
      }
      for(const [season,time,wind] of [[.39,0,0],[.656,1.24,1],[.656,3.61,.51]]){
        const s=model.sample({maturity:1,season:fruitSeason(p.display,season)})
        display.update(s,true,time,wind,-1)
        assert.ok(fruit.count>0&&wood.count>0)
        let fruitId=0,woodId=0,stemId=0
        for(let i=0;i<fruitCount;i++){
          const site=sites[i],k=site.offset
          if(i===chosen.index||!s.centers[k+3])continue
          const label=p.id+' on '+site.branch+':'+site.site
          const point=woodPoint(new T.Vector3(),s,k,time,wind)
          if(p.display!.site!=='stem')woodId+=Math.min(3,site.site)
          wood.getMatrixAt(woodId++,m)
          const thickness=new T.Vector3().setFromMatrixScale(m).x
          const woodBase=new T.Vector3(0,-.5,0).applyMatrix4(m)
          const woodTip=new T.Vector3(0,.5,0).applyMatrix4(m)
          assert.ok(point.distanceTo(woodBase)<thickness,label+' wood joins live axis')
          stalk.getMatrixAt(stemId++,m)
          const stalkBase=new T.Vector3(0,-.5,0).applyMatrix4(m)
          const stalkTip=new T.Vector3(0,.5,0).applyMatrix4(m)
          assert.ok(stalkBase.distanceTo(woodTip)<thickness,label+' stalk enters spur')
          fruit.getMatrixAt(fruitId++,m)
          assert.ok(stalkTip.distanceTo(new T.Vector3().setFromMatrixPosition(m))<1e-5,label+' stalk enters fruit')
        }
        assert.equal(fruitId,fruit.count)
      }
      display.dispose()
    }
  }finally{
    if(prior)Object.defineProperty(globalThis,'document',prior)
    else Reflect.deleteProperty(globalThis,'document')
  }
})

test('canopy fruit keeps species dimensions through ripening, seeking and season changes',t=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(512,512)},configurable:true})
  t.after(()=>{
    if(prior)Object.defineProperty(globalThis,'document',prior)
    else Reflect.deleteProperty(globalThis,'document')
  })
  const matrix=new T.Matrix4(),size=new T.Vector3()
  for(const p of catalog){
    if(!p.display||p.display.kind==='none')continue
    const {fruitLength,fruitWidth}=p.display
    const model=generateTree({species:p.id,seed:42})
    const display=makeDisplay(model,dispersalSite(model.sample({maturity:1})).index,null)!
    const [,fruit]=display.batches
    function measure(maturity:number,season=floweringStage(p,maturity)?.season??seasonStops[2]){
      display.update(model.sample({maturity,season}),true,0,0,-1)
      assert.ok(fruit.count>0,p.name)
      const lengths=[]
      for(let i=0;i<fruit.count;i++){
        fruit.getMatrixAt(i,matrix)
        size.setFromMatrixScale(matrix)
        const scale=size.y/fruitLength
        assert.ok(scale>0&&scale<=1.2,p.name+' fruit size at '+maturity)
        assert.ok(Math.abs(size.x/fruitWidth-scale)<1e-6&&Math.abs(size.z-size.x)<1e-6,p.name+' proportions')
        lengths.push(size.y)
      }
      return lengths
    }
    const developing=measure(.88)
    measure(.91)
    measure(.95)
    const ripe=measure(1)
    assert.ok(ripe.every(l=>l>=.75*fruitLength),p.name+' ripe size')
    if(p.display.bloom!=='cone')assert.ok(Math.max(...developing)<Math.min(...ripe),p.name+' fruit growth')
    assert.deepEqual(measure(.88),developing,p.name+' rewind')
    assert.deepEqual(measure(1),ripe,p.name+' replay')
    measure(1,fruitSeason(p.display,seasonStops[1]))
    assert.deepEqual(measure(1,fruitSeason(p.display,seasonStops[2])),ripe,p.name+' ripe season')
    display.dispose()
  }
})

test('a persistent reproductive site keeps its ovary as the petals fall and fruit fills',()=>{
  for(const p of catalog.filter(p=>p.display&&p.display.kind!=='none'&&p.display.bloom!=='cone')){
    let previous=0
    for(let i=0;i<=100;i++){
      const state=fruitDevelopment(p,fruitSeason(p.display,.155+.501*i/100))
      assert.equal(state.size,1)
      assert.ok(state.swell>=previous)
      assert.ok(state.shed<1||state.swell>0)
      previous=state.swell
    }
    assert.equal(previous,1)
  }
  const peach=catalog.find(p=>p.form==='peach')!
  assert.equal(fruitDevelopment(peach,.38).phase,'Pit hardening')
  assert.equal(fruitDevelopment(peach,.35).swell,fruitDevelopment(peach,.412).swell)
})

test('a fruit drops away from the stationary stalk before the next flower opens',()=>{
  const prior=Object.getOwnPropertyDescriptor(globalThis,'document')
  Object.defineProperty(globalThis,'document',{value:{createElement:()=>createCanvas(512,512)},configurable:true})
  try{
    for(const p of catalog.filter(p=>p.display&&p.display.kind!=='none'&&p.display.bloom!=='cone')){
      const tree=generateTree({species:p.id}).sample({maturity:1,season:fruitSeason(p.display,.656)})
      const sprout=germination(p,42),organ=makeOrgan(sprout,null,tree)
      const body=['twin','float'].includes(p.origin.kind)?organ.unit:organ.fruit??organ.borne.getObjectByName('Dry fruit')!
      const stem=organ.borne.getObjectByName('Fruit stalk')!
      const petals=organ.borne.getObjectByName('Floral parts')!.children[0]
      const cycle=bloomTransition(tree.season)
      function frame(t:number){
        const ms=t*cycle.duration
        organ.update({...tree,season:cycle.at(ms)},true,0,0,-1,true,cycle.renewal(ms))
        assert.ok(organ.group.visible&&stem.visible&&organ.span>0,p.name)
        assert.ok(organ.aim.toArray().every(Number.isFinite))
      }
      frame(0)
      const start=body.position.clone(),size=body.scale.clone(),aim=organ.aim.clone()
      frame(.08)
      assert.ok(body.visible&&body.position.y<start.y&&body.scale.equals(size),p.name)
      assert.ok(aim.distanceTo(organ.aim)<1e-7)
      const drop=body.position.clone()
      frame(.16)
      assert.ok(body.position.y<drop.y)
      frame(.08)
      assert.deepEqual(body.position,drop)
      frame(.4)
      assert.ok(!body.visible&&!organ.unit.visible)
      frame(.68)
      const bud=petals.scale.x
      assert.ok(petals.visible&&bud>0,p.name)
      frame(1)
      assert.ok(petals.visible&&petals.scale.x>bud&&body.visible,p.name)
      const flowerAim=organ.aim.clone()
      organ.update({...tree,season:.155},true,0,0,-1)
      assert.ok(flowerAim.distanceTo(organ.aim)<1e-7,p.name)
      organ.update(tree,true,0,0,-1)
      assert.ok(body.position.equals(start)&&body.visible&&!petals.visible,p.name)
      organ.dispose();sprout.dispose()
    }
  }finally{
    if(prior)Object.defineProperty(globalThis,'document',prior)
    else Reflect.deleteProperty(globalThis,'document')
  }
})
