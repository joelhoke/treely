import * as T from 'three'
import {randomSource,type Model} from '../../engine/tree.js'
import {sampleCrop,type Crop} from '../../engine/fruitly/crop.js'
import {pedicelLength,type Frame} from '../../engine/fruitly/index.js'
import {plant} from '../plants.js'
import {woodPoint} from '../attachment.js'
import {specimen,type Study} from './specimen.js'
import {surfaces,type Surfaces} from './surfaces.js'
import {fruitBody} from './geometry.js'
const {cos,sin,PI}=Math
export function canopy(model:Model,compact:boolean){
  const wood=plant(model,compact),rest=model.sample({maturity:1})
  const branches=new T.Group(),group=new T.Group()
  group.add(wood.group,branches)
  // Only retain full surfaces for the few siblings in the inspected cluster.
  const nearby=new Map<number,{maps:Surfaces,study?:Study,day?:number,batch?:boolean}>()
  // Retain the old materials until their replacements have acquired the
  // same GPU programs. Disposing the last user forces a shader recompile.
  const retired:Study[]=[]
  function afterDraw(){
    for(const study of retired)study.dispose()
    retired.length=0
  }
  function release(){
    afterDraw()
    for(const entry of nearby.values()){entry.maps.dispose();entry.study?.dispose()}
    nearby.clear()
  }
  const capacity=2000
  const shaft=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,6),new T.MeshStandardMaterial({color:'#675030'}),capacity*2)
  const fruit=new T.InstancedMesh(new T.SphereGeometry(.5,10,7) as T.BufferGeometry,new T.MeshStandardMaterial({roughness:.53}),capacity)
  const buds=new T.InstancedMesh(new T.SphereGeometry(.5,8,6),new T.MeshStandardMaterial(),capacity)
  const petals=new T.InstancedMesh(new T.SphereGeometry(.5,7,4),new T.MeshStandardMaterial(),capacity*5)
  const pickMap=new Map<T.InstancedMesh,number[]>([[fruit,[]],[buds,[]],[petals,[]]])
  const pieces=[shaft,fruit,buds,petals]
  pieces.forEach(m=>{m.frustumCulled=false;branches.add(m)})
  const axis=new T.Vector3(0,1,0),radial=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
  const mat=new T.Object3D(),color=new T.Color(),end=new T.Vector3(),sun=new T.Color(),ripe=new T.Color()
  function stick(start:T.Vector3,tip:T.Vector3,radius:number){
    mat.position.lerpVectors(start,tip,.5);mat.scale.set(radius,start.distanceTo(tip),radius)
    mat.quaternion.setFromUnitVectors(axis,radial.subVectors(tip,start).normalize())
    mat.updateMatrix();shaft.setMatrixAt(shaft.count++,mat.matrix)
  }
  let previous:Crop|undefined,pose:ReturnType<typeof sampleCrop>,last=-1,lastSelection=-1
  function add(mesh:T.InstancedMesh,i:number){
    pickMap.get(mesh)![mesh.count]=i;mat.updateMatrix()
    mesh.setColorAt(mesh.count,color);mesh.setMatrixAt(mesh.count++,mat.matrix)
  }
  function render(crop:Crop,frame:Frame,sel:number,time:number,wind:number,detail:boolean,close=false,batch=true){
    const change=crop!==previous||last!==frame.day||lastSelection!==sel
    if(crop!==previous){
      release();fruit.geometry.dispose()
      fruit.geometry=fruitBody(frame,22)
    }
    if(change){
      pose=sampleCrop(rest,crop,frame.day)
      last=frame.day;lastSelection=sel;previous=crop
    }
    wood.update(pose.s,time,true,wind,-1,-1,1,false,false)
    wood.organ.group.visible=false
    if(wood.display)wood.display.group.visible=false
    for(const m of pieces)m.count=0
    const n=crop.sites.length,turns=1+pose.others.length/n,selectedSite=sel%n
    const cluster=crop.sites[selectedSite].cluster
    const offered=new Set<number>()
    const {v}=frame.h,profile=v.profile
    const cherry=v.kind==='cherry',orange=v.kind==='orange'
    const trunk=profile?.site==='stem'||profile?.site==='crown'
    // Plan all cohort slots at mature size. Surviving fruit cannot slide
    // when another flower fails, or when the timeline is scrubbed backwards.
    const width=v.width*.001,slots=turns*(profile?.cluster??1)
    const spread=slots===1?width*.24:width*.58/sin(PI/slots)
    const cols=Math.ceil(Math.sqrt(slots))
    ripe.set(v.skin)
    for(let k=0;k<n;k++){
      const {site,index}=crop.sites[k]
      const f=pose.frames[k]
      const cup=f.released&&profile?.anatomy==='nut'
      if(!f.attached&&!cup&&!pose.others.length&&selectedSite!==k)continue
      if(!f.attached&&!cup&&selectedSite!==k){
        let visible=false
        for(let j=k;j<pose.others.length;j+=n)if(pose.others[j].attached){visible=true;break}
        if(!visible)continue
      }
      woodPoint(a,pose.s,site.offset,time,wind)
      const az=site.az,outX=cos(az),outZ=sin(az)
      const reach=profile?trunk?pose.s.centers[site.offset+3]+width*.24:.004+spread+width*.33:cherry?.051:.078
      b.copy(a);b.x+=outX*reach;b.z+=outZ*reach;b.y+=trunk?0:reach*.26
      stick(a,b,profile?Math.max(.00008,Math.min(.016,width*.047)):.0027)
      for(let j=0;j<turns;j++){
        const current=j?pose.others[(j-1)*n+k]:f
        const member=k+j*n,active=member===sel
        const retained=current.released&&profile?.anatomy==='nut'
        if(!active&&!current.attached&&!retained)continue
        c.copy(b)
        if(profile){
          const slot=index+j*profile.cluster
          if(trunk){
            // Keep the entire bunch outside the bark. Stagger older and
            // younger crops vertically and across the tangent to the stem.
            const row=Math.floor(slot/cols)
            const side=(slot%cols-(Math.min(cols,slots-row*cols)-1)*.5)*width*1.16
            const outward=width*(.55+row*.25)
            c.x+=outX*outward-outZ*side;c.z+=outZ*outward+outX*side
            c.y-=row*width*v.aspect
          }else{
            const alpha=az+2*PI*slot/slots
            c.x+=cos(alpha)*spread;c.z+=sin(alpha)*spread
            c.y+=width*(.12+.18*sin(slot*4))
          }
        }else{
          const alpha=az+index*2.399+j*1.25
          const gap=(cherry?.022:.048)*(.94+site.rand*.18)
          c.x+=cos(alpha)*gap;c.z+=sin(alpha)*gap;c.y+=gap*(.32*sin(index*4)+.11)
        }
        if(active)end.copy(c)
        stick(b,c,profile?Math.min(.01,width*.045):.00145)
        if(active&&detail||!current.attached&&!retained)continue
        if(close&&crop.sites[k].cluster===cluster){
          offered.add(member)
          if(!nearby.has(member))nearby.set(member,{maps:surfaces(current.h)})
          const entry=nearby.get(member)!
          if(entry.day!==current.day||entry.batch!==batch||!entry.study){
            if(entry.study){
              entry.study.root.removeFromParent()
              retired.push(entry.study)
            }
            entry.study=specimen(current,entry.maps,null,false,.52,false,batch)
            entry.day=current.day;entry.batch=batch
            entry.study.root.traverse(o=>o.userData.blossom=member)
            branches.add(entry.study.root)
          }
          entry.study.root.position.copy(c)
          continue
        }
        const x=current,w=x.width*.001,l=x.height*.001
        const length=profile?pedicelLength(x,randomSource(x.h.seed)())*.001:cherry?.037:orange?.011:.018
        a.copy(c);a.y-=length
        stick(c,a,profile?Math.max(.000073,Math.min(.006,width*.016)):cherry?.0006:.001)
        if(retained){
          mat.position.copy(a);mat.position.y-=l*.12
          mat.scale.set(w,l*.31,w);mat.rotation.set(0,0,0)
          color.set('#815c38');add(fruit,member)
          continue
        }
        a.y-=l*(profile?.475:orange?.48:.335)
        if(profile?.cone||x.day>x.h.fall-1){
          mat.position.copy(a);mat.scale.set(w,l,w);mat.rotation.set(0,x.h.phase,x.h.skew*.3)
          color.set('#87a743').lerp(sun.set(x.h.v.ground).lerp(ripe,x.blush),x.ripe)
          add(fruit,member)
        }
        if(x.shed<1&&!profile?.cone){
          const d=(profile?profile.flowerSize*.001:cherry?.011:orange?.014:.017)*(.63+.37*x.open)
          mat.position.copy(a);mat.scale.setScalar(d*(.94-.55*x.open));mat.rotation.set(0,0,0)
          color.set(x.h.v.flower).lerp(sun.set('#f2c347'),x.open)
          add(buds,member)
          const lobes=Math.min(profile?.petals??5,8)
          if(x.open>.02)for(let j=0;j<lobes;j++){
            const t=j*2*PI/lobes+x.h.phase,r=d*x.open*.57*(1-x.shed*.72)
            mat.position.copy(a);mat.position.x+=cos(t)*r;mat.position.y+=sin(t)*r
            mat.rotation.z=t;mat.scale.set(d*.98,d*.72,d*.25).multiplyScalar(1-x.shed)
            color.set(x.h.v.flower).lerp(sun.set('#fff8ed'),x.open*.9);add(petals,member)
          }
        }
      }
    }
    for(const [i,entry] of nearby){
      if(offered.has(i))continue
      entry.study?.dispose();entry.study=undefined
      if(crop.sites[i%crop.sites.length].cluster!==cluster||!close){
        entry.maps.dispose();nearby.delete(i)
      }
    }
    for(const m of pieces){
      m.instanceMatrix.needsUpdate=true;m.visible=m.count>0
      if(m.instanceColor)m.instanceColor.needsUpdate=true
      m.boundingSphere=null
    }
    return {at:end,pose}
  }
  function pick(ray:T.Raycaster){
    const sibling=ray.intersectObjects([...nearby.values()].flatMap(e=>e.study?[e.study.root]:[]),true)[0]
    if(sibling)return sibling.object.userData.blossom as number
    const hit=ray.intersectObjects([...pickMap.keys()].filter(x=>x.visible),false)[0]
    return hit&&hit.instanceId!=null?pickMap.get(hit.object as T.InstancedMesh)?.[hit.instanceId]:undefined
  }
  function dispose(){
    release();group.removeFromParent();wood.dispose()
    for(const m of pieces){m.dispose();m.geometry.dispose();m.material.dispose()}
  }
  return {group,wood,rest,branches,render,afterDraw,pick,dispose}
}
export type Canopy=ReturnType<typeof canopy>
