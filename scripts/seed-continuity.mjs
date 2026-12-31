// node --expose-gc --import tsx scripts/seed-continuity.mjs
// Optional --only excoecariaAgallocha,chilopsisLinearis,gala or --offset 400 --limit 8
import {mkdir,writeFile} from 'node:fs/promises'
import {parseArgs} from 'node:util'
import {createCanvas} from '@napi-rs/canvas'
import {Box3,Group,PerspectiveCamera,Vector3} from 'three'
import {catalog,cultivars,generateTree,hasFlight,replayParent} from '../src/engine/index.ts'
import {contactAt,releaseAt,releaseMotion,releaseProgress} from '../src/engine/dispersal.ts'
import {supportsStudy} from '../src/engine/fruitly/eligible.ts'
import {closeup} from '../Fruitly/closeup.ts'
import {dispersal} from '../src/render/dispersal.ts'
import {germination} from '../src/render/germination.ts'
import {makeOrgan} from '../src/render/organ.ts'

globalThis.document={createElement:()=>createCanvas(1,1)}
const options=Object.fromEntries(['only','offset','limit','seed'].map(key=>[key,{type:'string'}]))
const {values:args}=parseArgs({options})
const seed=Number(args.seed??42),offset=Number(args.offset??0),limit=Number(args.limit??catalog.length+cultivars.length)
if(![offset,seed,limit].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Expected non-negative integers')
const roster=[
  ...catalog.map(({id,form})=>({id,form})),
  ...cultivars.map(({kind:form,key:treeVariety})=>({id:catalog.find(p=>p.form===form).id,form,treeVariety}))
]
const selected=args.only?.split(',')
const matches=(p,key)=>p.treeVariety?p.treeVariety===key:p.id===key||p.form===key
for(const key of selected??[])if(!roster.some(p=>matches(p,key)))throw Error('No entry for '+key)
const batch=roster.filter(p=>!selected||selected.some(key=>matches(p,key))).slice(offset,offset+limit)
if(!batch.length)throw Error('Empty batch')

function visible(root){
  const meshes=[]
  root.traverseVisible(o=>{
    if(o.isMesh&&o.material.visible&&o.material.opacity>0&&o.geometry.drawRange.count>0)meshes.push(o)
  })
  return meshes
}
const matrices=meshes=>meshes.flatMap(o=>o.matrixWorld.elements)
const near=(a,b,tolerance=1e-8)=>a.length===b.length&&a.every((n,i)=>Math.abs(n-b[i])<=tolerance)
function snapshot(meshes){
  return meshes.map(mesh=>{
    const {geometry,material}=mesh
    const {color,map,opacity,roughness,side}=material
    const rgb=color?.toArray()
    const vertices=geometry.attributes.position
    const version=vertices.version,shape=vertices.array.slice()
    return {mesh,matches:o=>o&&o.geometry===geometry&&geometry.attributes.position===vertices&&
      (vertices.version===version||near(vertices.array,shape))&&
      o.material.type===material.type&&o.material.map===map&&o.material.roughness===roughness&&o.material.side===side&&
      o.material.opacity===opacity&&(!rgb||near(o.material.color.toArray(),rgb))}
  })
}

function checkStart(model,sprout,check){
  const lifecycle=sprout.section?'root':'seed'
  let initial,pose
  for(const maturity of [0,.012,.05,.09,.12,.15,0]){
    sprout.update(model.sample({maturity,lifecycle,season:.656}),true)
    sprout.group.updateMatrixWorld(true)
    const meshes=visible(sprout.group)
    const parts=sprout.section?meshes:visible(sprout.shell)
    check(meshes.length>0&&matrices(meshes).every(Number.isFinite),lifecycle+' invalid start at '+maturity)
    if(!initial){
      initial=snapshot(parts)
      pose=matrices(parts)
      check(parts.length>0&&parts.every(o=>o.geometry.attributes.position.array.every(Number.isFinite)),lifecycle+' invalid geometry')
    }else if(maturity===0||lifecycle==='seed'&&maturity<=.09){
      check(initial.every(({mesh,matches},i)=>meshes.includes(mesh)&&parts[i]===mesh&&matches(mesh)),lifecycle+' changed at '+maturity)
      if(maturity===0)check(near(pose,matrices(parts)),lifecycle+' changed after rewind')
    }
  }
  return {initial,pose}
}

function checkFlight(s,plant,start,check,preview){
  const {organ,group}=plant
  const film=dispersal(plant,s,'cinematic')
  const {timing}=film
  const {unit,fruit}=organ
  const camera=new PerspectiveCamera(32,1.4,.000001,5000),eye=new Vector3(.13,.15,.5),aim=new Vector3(0,.11,0)
  const length=s.origin.mm/1000
  const shell=visible(unit.children[0])
  const materials=shell.map(o=>o.material)
  const mode=preview?'study':'free'
  const after=t=>timing.progress(timing.contactSeconds+t)
  const exposureAt=e=>.36+e*(timing.settleSeconds-.36)
  function seek(t){
    const label=mode+' '+t.toFixed(8)+' '
    const detail=preview?.release(releaseProgress(preview.route,t,timing))
    const target=new Vector3(0,s.height*.5,0)
    camera.position.set(.3,s.height*.51,s.height*3)
    organ.update(replayParent(s,t),true,0,0,-1)
    const frame=film.move(t,camera,target,eye,aim,false,undefined,detail)
    group.updateMatrixWorld(true)
    film.group.updateMatrixWorld(true)
    const view=[...camera.position.toArray(),...target.toArray(),...frame.focus.toArray()]
    check(view.every(Number.isFinite)&&camera.position.distanceTo(target)>0,label+'invalid view')
    const pose=matrices(shell)
    if(t>=releaseAt){
      const rendered=visible(film.group)
      check(rendered.length>0&&matrices(rendered).every(Number.isFinite)&&pose.every(Number.isFinite),label+'missing or invalid moving body')
      if(preview)check(!!detail,label+'missing release study')
      const {exposure}=releaseMotion(t,timing)
      if(!timing.carrier||exposure>=.9-1e-9){
        check(shell.length===start.initial.length&&start.initial.every(({matches},i)=>
          rendered.includes(shell[i])&&shell[i].material===materials[i]&&matches(shell[i])),label+'missing or changed seed')
        // The remaining fruit is allowed alongside an exposed seed, but
        // never a second copy of the seed selected from its interior.
        const remains=new Set(timing.carrier&&exposure<1?visible(detail?.body.root??fruit):[])
        const duplicate=o=>o.name!=='Aril'&&detail?.body.freed?.active.has(o)
        const extra=rendered.find(o=>!shell.includes(o)&&(!remains.has(o)||duplicate(o)))||
          (group.visible&&detail&&visible(group).find(duplicate))
        check(!extra,label+'duplicate or stray mesh '+(extra?.name??''))
        if(t===contactAt&&s.origin.route!=='propagule'&&s.origin.kind!=='float'){
          const ground=new Box3().setFromObject(unit,true).min.y
          check(Math.abs(ground)<1e-6,label+'contact at '+ground+' m')
        }
        if(detail&&s.model.species.form==='acerRubrum'){
          check(shell.some(o=>o.userData.individual===detail.frame.h.p.seed),label+'wrong maple wing')
        }
      }
      if(t===1){
        check(near(pose,start.pose),label+'landing differs from growth zero')
        check(camera.position.distanceTo(eye)<1e-7&&target.distanceTo(aim)<1e-7,label+'landing view changed')
      }
    }
    preview?.afterDraw()
    const attached=t<releaseAt
    const piece=timing.carrier?(detail?.body.root??fruit):unit
    return {pose,view,release:!attached||piece.visible?piece.matrixWorld.toArray():undefined}
  }
  try{
    const attached=seek(releaseAt-1e-8)
    const detached=seek(releaseAt)
    if(attached.release){
      const a=attached.release,b=detached.release
      check(near(a.slice(12,15),b.slice(12,15),length*.001),mode+' release position jump')
      // The basis includes both rotation and scale. Allow 0.1% of the
      // current size, even for a fruit whose coordinates are millimetres.
      const scale=Math.max(...a.slice(0,12).map(Math.abs))
      check(near(a.slice(0,12),b.slice(0,12),.001*scale),mode+' release rotation or size jump')
    }
    const flight=seek(.58)
    seek(contactAt)
    seek(after(.03))
    // Straddle the old swaps in physical seconds. Compare the visible
    // shell in seed lengths, including its orientation and scale.
    function boundary(seconds){
      const before=seek(after(seconds-1e-6)),afterwards=seek(after(seconds+1e-6))
      check(near(before.pose,afterwards.pose,.01*length),mode+' discontinuity at contact + '+seconds+'s')
    }
    boundary(.37)
    if(timing.carrier){
      seek(after(exposureAt(.54)))
      seek(after(exposureAt(.9)))
      boundary(exposureAt(.98))
    }
    const settled=seek(1-1e-8)
    const landed=seek(1)
    check(near(settled.pose,landed.pose,.001*length),mode+' last-frame jump')
    seek(releaseAt-1e-7)
    const rewind=seek(.58)
    check(near(flight.pose,rewind.pose)&&near(flight.view,rewind.view),mode+' changed on rewind')
    seek(1)
  }finally{film.dispose()}
}

// A bird carries the seed away. The parent close-up must still use the
// same shell as the seed the viewer will see in the fork or cache.
function checkDeposit(s,organ,start,preview,check){
  const {group,unit}=organ
  let shown=false
  for(const t of [.5,.92,1,.92]){
    const {body}=preview.release(t)
    organ.update(s,true,0,0,-1,true,undefined,body)
    group.updateMatrixWorld(true)
    if(body.freed){
      const rendered=visible(group),shell=visible(unit)
      check(shell.length===start.initial.length&&start.initial.every(({matches},i)=>
        rendered.includes(shell[i])&&matches(shell[i])),'missing or changed carried seed at '+t)
      check(matrices(shell).every(Number.isFinite),'invalid carried seed pose')
      check(!rendered.some(o=>body.freed.active.has(o)&&o.name!=='Aril'),'duplicate carried seed at '+t)
      shown=true
    }
    preview.afterDraw()
  }
  const {body}=preview.release(.92)
  organ.update(s,true,0,0,-1)
  check(shown&&!unit.visible&&!body.root.parent&&organ.body.visible,'carried fruit failed to reset')
  check([...body.freed.active].every(o=>o.visible),'hidden carried seed after release')
}

async function audit(row){
  const model=generateTree({species:row.id,treeVariety:row.treeVariety,seed})
  const p=model.species
  const s=model.sample({maturity:1,season:.656})
  const check=(ok,message)=>{if(!ok&&!row.issues.includes(message))row.issues.push(message)}
  const sprout=germination(p,seed)
  let preview,organ
  try{
    row.start=p.origin.deposited??p.origin.route
    const start=checkStart(model,sprout,check)
    if(p.rootOrigin){
      const root=germination({...p,origin:p.rootOrigin},seed)
      try{checkStart(model,root,check);row.alternateRoot=true}finally{root.dispose()}
    }
    if(!hasFlight(p.origin)&&!p.origin.deposited){row.route='in place';return}
    organ=makeOrgan(sprout,null,s)
    if(p.origin.deposited){
      preview=await closeup(model)
      row.route='in place'
      row.study=preview.seeded.v.key
      checkDeposit(s,organ,start,preview,check)
      row.carried=true
      return
    }
    const group=new Group()
    group.add(sprout.group,organ.group)
    const plant={group,organ}
    checkFlight(s,plant,start,check)
    row.free=true
    if(!supportsStudy(p.form)){row.route='seed only';return}
    preview=await closeup(model)
    const {route}=preview
    if(!route){row.route='no seeded study';return}
    row.route=route.when+'.'+route.action
    row.study=preview.seeded.v.key
    row.substituted=preview.substituted
    if(route.action==='whole'&&!preview.release(1))return
    checkFlight(s,plant,start,check,preview)
    row.detailed=true
  }finally{
    preview?.dispose()
    organ?.dispose()
    sprout.dispose()
  }
}

const folder=new URL('../.cache/lifecycle-audit/',import.meta.url)
await mkdir(folder,{recursive:true})
const name='seed-continuity'+(seed===42?'':'-'+seed)+(selected?'-sample':batch.length<roster.length?'-'+offset+'-'+batch.length:'')+'.json'
const entries=[]
const started=performance.now()
for(const entry of batch){
  const row={...entry,issues:[]}
  try{await audit(row)}catch(error){row.issues.push(error.stack??String(error))}
  entries.push(row)
  if(row.issues.length)console.error(row.treeVariety??row.form,row.issues[0])
  if(entries.length%20===0){
    global.gc?.()
    console.log(entries.length+'/'+batch.length,Math.round((performance.now()-started)/1000)+'s')
  }
}
const failed=entries.filter(row=>row.issues.length).length
await writeFile(new URL(name,folder),JSON.stringify({seed,total:entries.length,failed,entries},null,2)+'\n')
console.log(entries.length+' checked, '+failed+' failed. .cache/lifecycle-audit/'+name)
if(failed)process.exitCode=1
