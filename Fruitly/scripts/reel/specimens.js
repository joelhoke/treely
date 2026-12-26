// Studio passes. All scales below refer to the nominal fruit width in film
// pixels. Keeping one camera for the blade and the subject pins the seam to
// the drawn stroke even with an off-axis projection.
import * as T from 'three'
import {mix} from '../../../src/engine/index.ts'
import {climate,dayForStage,develop,individual,locations,prepareWeather,sample,varieties} from '../../../src/engine/fruitly/index.ts'
import {specimen} from '../../../src/render/fruitly/specimen.ts'
import {surfaces} from '../../../src/render/fruitly/surfaces.ts'
import {direction} from '../../../src/render/fruitly/cut.ts'
import {latestHarvest} from '../../season.ts'
import {fruitMorph} from '../../turn.ts'
import {flip,planeGuide,sliceFromStroke,surfaceDepth,sweepCut} from '../../slice.ts'
import {ramp,surface} from '../../../scripts/reel/design.js'
import {track} from '../../../scripts/reel/track.js'
import {details} from './timing.mjs'

const V=T.Vector3,up=new V(0,1,0),front=new V(0,0,1)
const pose=(yaw,pitch)=>new V().setFromSphericalCoords(1,Math.PI/2-pitch,yaw)
async function model(key){
  const v=varieties.find(v=>v.key===key)
  await prepareWeather(v)
  const id=individual(42),s=latestHarvest(v,locations(v.kind)[0],id)
  if(key==='valencia')s.year=2020
  const h=develop(v,climate(v,s),id),maps=surfaces(h)
  let whole
  function build(tilt,stage=6,cut=null){
    const frame=sample(h,dayForStage(h,stage))
    if(!frame.attached||h.reason)throw Error('No ripe specimen for '+key)
    const study=specimen(frame,maps,cut,true)
    study.root.rotation.z=tilt
    const target=study.head.getWorldPosition(new V())
    return {study,frame,target,diameter:frame.width*.001}
  }
  return {build,ripe(tilt){return whole??=build(tilt)},dispose(){whole?.study.dispose();maps.dispose()}}
}

export async function specimens(w,h,scale,indices){
  const v=h>w,gl=surface(w*scale,h*scale)
  const gpu=new T.WebGLRenderer({canvas:gl,alpha:true,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
  gpu.localClippingEnabled=true
  gpu.setClearColor(0,0)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,w/h,.0002,30)
  const key=new T.DirectionalLight(0xfff4e5,2.24),edge=new T.DirectionalLight(0xffebcb,2.6)
  const fill=new T.HemisphereLight(0xfffffa,0xe8d6c4,1.34),bounce=new T.DirectionalLight(0xffebd4,.35)
  const lights=new T.Group()
  lights.add(key,edge,bounce,fill)
  const guide=planeGuide()
  guide.group.visible=false
  scene.add(lights,guide.group)
  const models={}
  for(const {key,start,end} of [...details,{key:'pear',start:330,end:435},
    {key:'pomegranate',start:330,end:435},{key:'valencia',start:435,end:525}]){
    if(indices.some(i=>i>=start&&i<end))models[key]=await model(key)
  }
  function lens(shot,x,y,size,eye,normal=up){
    const distance=shot.diameter*h/(2*size*Math.tan(camera.fov*Math.PI/360))
    camera.position.copy(shot.target).addScaledVector(eye,distance)
    camera.up.copy(normal)
    camera.setViewOffset(w,h,w/2-x,h/2-y,w,h)
    camera.lookAt(shot.target)
    camera.updateMatrixWorld()
    shot.camera=camera.clone()
  }
  // The key rakes across the new surface geometry in the macros.
  function draw(shot,macro=false,extra=null){
    lights.quaternion.copy(camera.quaternion)
    key.position.set(-4,4,macro?1.25:4)
    const spike=shot.frame.h.v.kind==='banksia'
    key.intensity=spike?3.36:macro?2.75:2.24
    edge.position.set(3,2,-3)
    edge.intensity=macro?3.3:2.25
    fill.intensity=macro&&!spike?1.03:1.46
    bounce.position.set(2,-1,3)
    scene.add(shot.study.root)
    shot.study.updateCut()
    if(extra){scene.add(extra.study.root);extra.study.updateCut()}
    gpu.render(scene,camera)
    shot.study.root.removeFromParent()
    extra?.study.root.removeFromParent()
    return gl
  }
  function macro(name,p){
    let shot
    if(name==='jackfruit'){
      shot=models.jackfruit.ripe(-.45)
      lens(shot,v?612:1445,v?1210:587,mix(965,1430,p),pose(-.32+p*.48,.24-p*.2))
    }else if(name==='rambutan'){
      shot=models.rambutan.ripe(.115)
      lens(shot,v?540:1468,v?1170:580,mix(1280,897,p),pose(.24+p*.51,.13+p*.18))
    }else if(name==='sycamore'){
      // The tufts flare just before the patches of achenes detach.
      // Finish with the exposed core still surrounded by a fringe.
      shot=models.sycamore.build(-.24,6.66+.235*ramp(p,-.13,1.08))
      lens(shot,v?540:1542,v?1160:570,mix(1290,1040,p),pose(-.45+p*.5,.14+p*.47))
    }else{
      // Tilt the upright spike into frame. Pause at the double seed
      // inside each open follicle before it would fall away at stage 7.
      shot=models.banksia.build(Math.PI-.36,6+.84*ramp(p,-.06,.91))
      lens(shot,v?534:1440,v?1220:550,mix(945,1170,p),pose(-.33+.71*p,.14-.3*p))
    }
    draw(shot,true)
    if(name==='sycamore'||name==='banksia')shot.study.dispose()
    return gl
  }

  // Align and interpolate the original latitude meshes with Studio's own
  // morph (including the stalks and leaves). Each skin is lit separately.
  const x=v?540:1318,y=v?1130:610
  const pearSize=v?560:460,redSize=v?710:660
  const pear=models.pear?.ripe(-.13),red=models.pomegranate?.ripe(-.195)
  const eye=pose(.18,-.053)
  const swipe=[[x-redSize*.64,y-redSize*.227],[x+redSize*.64,y+redSize*.227]]
  let morph,slice,half,piece,axis,normal,initial
  if(red){
    lens(pear,x,y,pearSize,eye)
    lens(red,x,y,redSize,eye)
    morph=fruitMorph(pear,red,1)
    if(!morph)throw Error('Expected a geometric morph')
    const [start,end]=swipe.map(([x,y])=>new T.Vector2(2*x/w-1,1-2*y/h))
    slice=sliceFromStroke(camera,red.study.head,red.study.contact,red.frame.width/2,{start,end})
    if(!slice)throw Error('Stroke missed the pomegranate')
    console.log('Pear → pomegranate / section',JSON.stringify(slice.cut))
    half=models.pomegranate.build(-.195,6,slice.cut)
    piece=models.pomegranate.build(-.195,6,flip(slice.cut))
    initial=piece.study.root.quaternion.clone()
    axis=slice.axis
    normal=direction(slice.cut).applyQuaternion(half.study.head.getWorldQuaternion(new T.Quaternion()))
  }
  function turn(t,paint){
    const u=ramp(t,11.16,12.19),amount=ramp(t,11.22,12.11)
    morph.mix(amount)
    // Both renders occupy the same silhouette even at mid-turn.
    if(amount<1){
      lens(pear,x,y,pearSize,eye.clone().applyAxisAngle(up,u*Math.PI/2))
      paint(draw(pear),1)
    }
    if(amount>0){
      lens(red,x,y,redSize,eye.clone().applyAxisAngle(up,(u-1)*Math.PI/2))
      paint(draw(red),amount)
    }
  }
  function free(t){
    const a=t-13,move=ramp(t,13.2,14.26)
    const spin=new T.Quaternion().setFromAxisAngle(axis,-1.47*move)
    const size=track(t,[[13,redSize],[13.5,redSize*.98],[14.32,v?866:847],[14.68,v?896:868]])
    lens(half,x,y-(v?126:77)*move,size,eye.clone().applyQuaternion(spin),up.clone().applyQuaternion(spin))
    if(a<.91){
      // The offcut rolls about the section centroid. Gravity acts in the
      // original camera plane while the camera pivots to inspect the face.
      const d=half.diameter,pivot=half.target.clone().addScaledVector(normal,d*.5*slice.cut.depth)
      const rotation=new T.Quaternion().setFromAxisAngle(axis,-4.75*Math.max(0,a-.04))
      const root=piece.study.root
      root.quaternion.copy(initial).premultiply(rotation)
      root.position.copy(pivot).negate().applyQuaternion(rotation).add(pivot)
        .addScaledVector(normal,1.29*d*a).addScaledVector(new V(1,0,0),d*1.29*a)
        .addScaledVector(up,-4.4*d*a*a)
      return draw(half,false,piece)
    }
    return draw(half)
  }

  const target={tilt:90,rotation:0,depth:0}
  let orange,from,section
  if(models.valencia){
    orange=models.valencia.ripe(-.14)
    from={...target,depth:surfaceDepth(orange.study.root,orange.study.head,orange.frame.width/2,target)}
    section=models.valencia.build(-.14,6,from)
  }
  function across(t){
    const u=ramp(t,15.36,17.19)
    const zoom=ramp(t,17,17.63)
    const shot=t<15.5?orange:section
    const cut=sweepCut(from,target,(t-15.5)/1.06)
    if(shot===section)section.study.moveCut(cut)
    const size=track(t,[[14.5,v?632:560],[15.5,v?675:600],[16.5,v?804:774],[17,v?862:847],[17.77,v?2250:2210]])
    const sight=pose(.49-t*.019,.29)
    const axis=direction(target).applyQuaternion(shot.study.head.getWorldQuaternion(new T.Quaternion()))
    const rotation=new T.Quaternion().setFromUnitVectors(sight,axis)
    const q=new T.Quaternion().slerp(rotation,u*.991)
    lens(shot,x+(v?0:40*u),mix(v?1200:640,v?1015:540,u)+zoom*63,size,
      sight.applyQuaternion(q),up.clone().applyQuaternion(q))
    const opacity=ramp(t,15.59,15.77)*(1-ramp(t,16.58,16.81))
    guide.group.visible=opacity>0
    for(const mesh of guide.group.children){
      const m=mesh.material
      m.userData.base??=m.opacity
      m.opacity=opacity*m.userData.base
    }
    if(guide.group.visible)guide.place(shot.study.head,shot.frame.width/2,cut)
    draw(shot)
    guide.group.visible=false
    return gl
  }
  return {macro,turn,swipe,free,across,dispose(){
    morph?.dispose()
    for(const part of [half,piece,section])part?.study.dispose()
    for(const m of Object.values(models))m.dispose()
    guide.dispose();gpu.dispose();gpu.forceContextLoss()
  }}
}
