import {shedsLeaves} from '../engine/index.js'
import * as T from 'three'
import {cutGround} from './rootWindow.js'
import {tide} from './tide.js'
import type {ReplayScene} from './dispersal.js'
import {randomSource,type Specimen} from '../engine/index.js'
import {forestFloor,grove,habitatSettings} from './habitat.js'
export const lights={
  'golden-hour':{name:'Golden hour',sky:'#ffe8b9',light:'#ffdf96',power:6.4,fill:'#e0eaff',bounce:'#cfa670',ambient:1.42,angle:-159,alt:3.2},
  daylight:{name:'Daylight',sky:'#deeff2',light:'#fff4e2',power:3.31,fill:'#dbf0ff',bounce:'#b7af78',ambient:1.84,angle:42,alt:48},
  overcast:{name:'Overcast',sky:'#d5dedb',light:'#e4edf9',power:1.15,fill:'#eef6ff',bounce:'#b5ad86',ambient:2.36,angle:-20,alt:52},
  studio:{name:'Studio',sky:'#d2d2c8',light:'#ffefdc',power:3.23,fill:'#fffefa',bounce:'#ddd5c5',ambient:1.95,angle:-48,alt:38}
}
export type Lighting=keyof typeof lights
function noiseMap() {
  const rnd=randomSource(300)
  const t=new T.DataTexture(Uint8Array.from({length:256*256},()=>rnd()*256),256,256,T.RedFormat)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.minFilter=t.magFilter=T.LinearFilter
  t.needsUpdate=true
  return t
}
const noise=`
uniform sampler2D uNoise;
float hash2(vec2 p){
  vec2 u=fract(p);
  return texture2D(uNoise,(floor(p)+u*u*(3.-2.*u)+.5)/256.).r;
}
float fbm(vec2 p){
  float n=0., w=.5;
  for(int i=0;i<6;i++){
    n+=w*hash2(p);
    p=mat2(1.78,-1.16,1.16,1.78)*p+vec2(.3,2.8);
    w*=.5;
  }
  return n;
}
`
function skyField(tex:T.DataTexture) {
  const uniforms={uNoise:{value:tex},mode:{value:0},sun:{value:new T.Vector3()},relief:{value:1},water:{value:0},drought:{value:0},winter:{value:0}}
  const material=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:true,
    vertexShader:`
    varying vec3 ray;
    varying vec2 v;
    void main(){
      v=position.xy;
      vec2 rayXY=(v+projectionMatrix[2].xy)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
      ray=vec3(rayXY,-1.)*mat3(viewMatrix);
      gl_Position=vec4(position.xy,1.,1.);
    }`,
    fragmentShader:noise+`
    uniform vec3 sun;
    uniform float mode,relief,water,drought,winter;
    varying vec3 ray;
    varying vec2 v;
    void main(){
      vec3 d=normalize(ray);
      float h=max(.0,d.y);
      float day=1.-step(.5,abs(mode-1.));
      float fog=1.-step(.5,abs(mode-2.));
      float gold=1.-max(day,fog);
      vec3 horizon=mix(vec3(.92,.935,.897),vec3(1.,.806,.59),gold);
      vec3 zenith=mix(vec3(.257,.557,.748),vec3(.066,.287,.48),gold);
      zenith=mix(zenith,vec3(.55,.627,.67),fog);
      horizon=mix(horizon,vec3(.94,.76,.52),.31*drought);
      zenith=mix(zenith,vec3(.37,.47,.58),winter*.61);
      float glow=pow(max(0.,dot(normalize(sun),d)),19.);
      vec3 c=mix(horizon,zenith,1.-exp(-5.28*h));
      vec2 p=d.xz/(h+.105);
      float density=fbm(p*1.02+vec2(4.1,3.27));
      float detail=fbm(p*vec2(3.,8.)+density*3.1);
      float cloud=smoothstep(.44,.777,density*.64+detail*.36)*(.76-.31*fog);
      vec3 cloudColor=mix(vec3(1.,.977,.906),vec3(1.,.865,.677),gold);
      c=mix(c,cloudColor,cloud);
      c+=glow*mix(vec3(.17),vec3(.37,.23,.1),gold);
      float dist=length(normalize(sun)-d);
      c+=gold*vec3(.53,.31,.113)*exp(-6.*dist)+gold*vec3(.68,.68,.56)*(1.-smoothstep(.011,.015,dist));
      // Several ridgelines share a periodic world-space bearing. A fine skyline suggests distant woods.
      if(d.y<.195){
        vec2 uv=d.xz*vec2(4.,3.);
        for(int i=0;i<5;i++){
          float layer=float(i),r=layer*.25;
          vec2 q=uv*(1.+.49*layer)+vec2(layer*4.+13.1,layer*11.3);
          float ridge=-.008-.011*layer+(.096-.039*r)*(fbm(q)-.42);
          ridge+=.0036*r*hash2(uv*234.);
          ridge=(ridge+.013)*relief-.013;
          if(water==1.)ridge*=smoothstep(.12,.71,abs(d.x));
          if(water==1.)ridge-=.025;
          float mask=1.-smoothstep(ridge-.0017,ridge+.0017,d.y);
          vec3 farHill=mix(vec3(.64,.729,.766),vec3(.766,.661,.508),gold);
          vec3 nearHill=mix(vec3(.21,.34,.32),vec3(.206,.287,.229),gold);
          vec3 hill=mix(farHill,nearHill,pow(r,1.28));
          hill=mix(hill,vec3(.56,.331,.209),r*drought*.39);
          if(relief>2.9)hill=mix(hill,vec3(.88,.89,.91),.70*smoothstep(.065,.196,d.y+.05*(fbm(uv*31.)-.4))*(1.-drought));
          hill+=vec3(.108,.106,.072)*((fbm(q*vec2(5.,12.)+vec2(1.,d.y*67.))-.46)*1.65);
          hill=mix(hill,horizon,.26*smoothstep(0.,.067,ridge-d.y)+.33*glow+.15*fog);
          c=mix(c,hill,mask);
        }
      }
      if(mode>2.5)c=mix(vec3(.858,.858,.818),vec3(.6,.645,.659),smoothstep(-.3,1.3,v.y));
      c+=.012*(texture2D(uNoise,gl_FragCoord.xy/256.).r-.5);
      gl_FragColor=vec4(pow(max(c,vec3(0.)),vec3(2.2)),1.);
      #include <colorspace_fragment>
    }`})
  const sky=new T.Mesh(new T.PlaneGeometry(2,2),material)
  // Fill empty pixels after all opaque surfaces, before the fading ground.
  sky.renderOrder=100
  sky.frustumCulled=false
  return sky
}
function field(tex:T.DataTexture,uniforms:Record<string,T.IUniform>) {
  const geometry=new T.PlaneGeometry(60,60,4,4).rotateX(-Math.PI/2)
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,transparent:true})
  mat.forceSinglePass=true
  mat.onBeforeCompile=s=>{
    s.uniforms.uNoise={value:tex}
    Object.assign(s.uniforms,uniforms)
    s.vertexShader='varying vec3 ground;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n ground=position;')
    s.fragmentShader=noise+'uniform vec3 soil,moss; uniform vec4 fruitShadow; uniform float sceneHeight,water,treeSize,elapsed,winter; varying vec3 ground;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        float far=smoothstep(1.,5.,length(ground));
        vec2 fieldPoint=ground.xz*sceneHeight;
        float d=length(fieldPoint);
        float f=fbm(fieldPoint*.48)+.13*hash2(fieldPoint*9.);
        float grit=hash2(fieldPoint*1540.)+.48*hash2(fieldPoint*382.)+.41*hash2(fieldPoint*60.);
        grit+=(1.-smoothstep(.05,1.,d))*(.58*hash2(fieldPoint*6221.)+.32*hash2(fieldPoint*19052.)-.31);
        float clear=smoothstep(.028,1.24,d);
        diffuseColor.rgb=mix(soil,moss,clear*smoothstep(.13,.87,f));
        diffuseColor.rgb*=mix(.17,.84,clear)*(.32+.62*grit)*(.35+.95*f);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.43,.95,.68),winter*.85);
        float occlusion=smoothstep(.0,.28*treeSize,d);
        diffuseColor.rgb*=.47+.53*occlusion;
        if(fruitShadow.w>0.){
          vec2 offset=(fieldPoint-fruitShadow.xy)/fruitShadow.z;
          diffuseColor.rgb*=1.-.79*fruitShadow.w*exp(-dot(offset,offset));
        }
        float shore=water==1.?smoothstep(-.53,-.47,ground.z+.065*f):
          water==2.?smoothstep(-.34,-.25,ground.z+ground.x*.35+.15*f)*smoothstep(-2.1,-1.7,ground.z+ground.x*.35):
          water==3.?1.-smoothstep(.035,.16,length(ground.xz)):1.;
        float wet=1.-shore;
        float swell=water>0.?fbm(fieldPoint*vec2(1.2,12.)+elapsed*.078):0.;
        vec3 lagoon=mix(water==1.?vec3(.026,.23,.26):vec3(.037,.13,.14),vec3(.47,.59,.61),clamp(.27*far+swell*swell,0.,1.));
        float shine=pow(max(0.,1.-abs(ground.x+.35)*.9),11.)*smoothstep(.42,.77,swell);
        lagoon+=vec3(1.,.65,.31)*shine*.58;
      `)
      .replace('#include <opaque_fragment>',`
        outgoingLight=mix(outgoingLight,lagoon,wet);
        outgoingLight=mix(outgoingLight,vec3(.292,.29,.221),.41*far);
        diffuseColor.a=1.-smoothstep(water==1.?9.:3.45,water==1.?18.:7.,length(ground));
        #include <opaque_fragment>`)
  }
  const mesh=new T.Mesh(geometry,mat)
  mesh.receiveShadow=true
  return mesh
}
export function meadowGeometry(compact:boolean) {
  const rng=randomSource(36473)
  const pos:number[]=[],col:number[]=[],index:number[]=[]
  const green=new T.Color('#697031'),straw=new T.Color('#dfb558'),c=new T.Color()
  for(let i=0;i<21600;i++) {
    const d=.135+Math.pow(rng(),.89)*3.05, a=rng()*Math.PI*2
    const x=d*Math.cos(a),z=d*Math.sin(a), zone=.57+.21*Math.cos(x*8+z*13)+.17*Math.sin(z*7-x*26)
    const height=(.008+.038*rng()**2)*(.53+zone)*Math.min(1,d*.76)
    c.copy(green).lerp(straw,Math.min(1,.68*rng()+zone*.35)).multiplyScalar(.25+.5*rng())
    for(let j=0;j<5;j++){
      const X=x+(rng()-.5)*.042,Z=z+(rng()-.5)*.042, angle=rng()*6.283
      const h=height*(.42+rng()*.68), w=.0008+.0018*rng(),u=w*Math.cos(angle),v=w*Math.sin(angle)
      const k=pos.length/3
      pos.push(X-u,-.001,Z-v,X+u,-.001,Z+v,X+h*(rng()-.18),h,Z+h*(rng()-.41))
      col.push(c.r*.33,c.g*.32,c.b*.37,c.r*.5,c.g*.5,c.b*.48,c.r*1.9,c.g*1.79,c.b*1.49)
      index.push(k,k+1,k+2)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setIndex(index)
  const normals=new Float32Array(pos.length)
  for(let i=1;i<normals.length;i+=3)normals[i]=1
  g.setAttribute('normal',new T.BufferAttribute(normals,3))
  if(compact)g.setDrawRange(0,Math.round(index.length/6)*3)
  return g
}
function meadow(g:T.BufferGeometry) {
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  mat.onBeforeCompile=s=>{
    s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\n normal *= faceDirection;')
  }
  const grass=new T.Mesh(g,mat)
  grass.receiveShadow=true
  return grass
}

// Keep shadow resolution and bias identical across the two environments.
export function shadowLight(compact:boolean,dir:T.Vector3){
  const source=new T.DirectionalLight()
  const resolution=compact?1024:2048
  source.castShadow=true
  source.shadow.mapSize.set(resolution,resolution)
  source.shadow.bias=-.00029
  // PCFSoft uses a fixed footprint. Keep the map in plant coordinates
  // through an orbit and scale the clip planes down to millimetre seeds.
  function shadowBounds(h:number,w:number,offset?:T.Vector3){
    const extent=Math.max(h*.76,w*.73)
    source.target.position.set(offset?.x??0,h*.5,offset?.z??0)
    source.position.copy(source.target.position).addScaledVector(dir,extent*2.2)
    const cam=source.shadow.camera
    cam.near=extent*.05;cam.far=extent*4.5;cam.left=cam.bottom=-extent;cam.right=cam.top=extent
    cam.updateProjectionMatrix()
    source.shadow.normalBias=extent*.00145
  }
  return {source,shadowBounds}
}
export function environment(scene:T.Scene,compact:boolean,blades:T.BufferGeometry) {
  const tex=noiseMap(),salt=tide(noise,tex)
  const ground={soil:{value:new T.Color()},moss:{value:new T.Color()},sceneHeight:{value:1},
    fruitShadow:{value:new T.Vector4(0,0,1,0)},
    water:{value:0},treeSize:{value:1},elapsed:{value:0},winter:{value:0}}
  const sky=skyField(tex), terrain=new T.Group(),earth=field(tex,ground),grass=meadow(blades)
  const budDepth={value:0}
  cutGround(earth.material,budDepth)
  let forest:ReturnType<typeof grove>|undefined,stones:ReturnType<typeof forestFloor>|undefined,id=''
  const grit=new T.IcosahedronGeometry(1,0)
  let pebbles:T.IcosahedronGeometry|undefined
  function clear(){
    if(forest){terrain.remove(forest.group);forest.dispose()}
    if(stones){terrain.remove(stones);stones.dispose();pebbles?.dispose();stones.material.dispose()}
  }
  terrain.add(earth,grass,salt.group)
  const studio=new T.Mesh(new T.PlaneGeometry(6,6).rotateX(-Math.PI/2),new T.ShadowMaterial({opacity:.22,transparent:true}))
  studio.receiveShadow=true
  terrain.add(studio)
  const {source,shadowBounds}=shadowLight(compact,sky.material.uniforms.sun.value)
  const hemi=new T.HemisphereLight(),bounce=new T.DirectionalLight(0xffdfb7,0)
  scene.add(hemi,source,source.target,bounce,sky,terrain)
  const fog=new T.Fog('#fff2d4',1,60)
  scene.fog=fog
  function set(key:Lighting,angle:number,s:Specimen,h:number,time:number,
    transition?:ReplayScene,cameraDistance=0,eyeHeight=0) {
    const blend=transition?.environment??0
    const spec=s.model.species,w=s.spread*(1-blend),H=spec.height,habitat=spec.origin.biome
    const [soil,moss,relief,water]=habitatSettings(spec)
    if(id!==spec.id){
      clear();id=spec.id
      forest=grove(spec);stones=forestFloor(spec);pebbles=stones.geometry
      if(spec.rootOrigin||spec.origin.route==='sucker')cutGround(stones.material,budDepth)
      terrain.add(forest.group,stones)
      earth.scale.setScalar(H)
      grass.scale.setScalar(Math.min(14,H*.72))
      grass.material.color.set(habitat==='dry'||habitat==='coast'?0xffe5ae:0x92df92)
      ground.moss.value.set(moss);ground.soil.value.set(soil)
      ground.water.value=water;ground.sceneHeight.value=H
    }
    ground.treeSize.value=h;ground.elapsed.value=time
    if(transition)ground.fruitShadow.value.copy(transition.fruitShadow)
    else ground.fruitShadow.value.w=0
    forest!.update(s.season)
    ground.winter.value=!shedsLeaves(s.model.species.form)?0:Math.min(1,Math.max(0,(s.season-.569)*4,1-s.season*4.7))
    const natural=key!=='studio'
    // Above the forest floor the pebbles occupy only a few defocused pixels.
    // Keep the same positions, scales and colours at both levels of detail.
    stones!.geometry=eyeHeight>2.5?grit:pebbles!
    forest!.group.visible=stones!.visible=earth.visible=natural
    grass.visible=natural&&!water&&habitat!=='island'
    grass.scale.y=Math.min(14,H*.72)*Math.min(1,.007+h*.194)
    studio.visible=!natural;studio.scale.setScalar(h)
    const p=lights[key],a=angle*Math.PI/180,alt=p.alt*Math.PI/180
    const direction=new T.Vector3(Math.sin(a)*Math.cos(alt),Math.sin(alt),Math.cos(a)*Math.cos(alt))
    salt.group.visible=natural&&water===3&&(spec.form!=='barringtonia'||s.seedling.water>0||!!transition)
    if(salt.group.visible)salt.update(s,time,direction,key==='golden-hour',transition)
    const m=sky.material.uniforms
    m.sun.value.copy(direction)
    m.water.value=water;m.relief.value=relief;m.drought.value=habitat==='island'||habitat==='dry'?1:0
    m.winter.value=habitat==='deciduous'||habitat==='boreal'||habitat==='montane'||habitat==='river'?ground.winter.value:0
    if(natural)grass.material.color.set(habitat==='dry'||habitat==='coast'?0xffe5ae:0x92df92).lerp(new T.Color(0xe1bc89),ground.winter.value*.85)
    // Soft side fill from illuminated terrain at sunset. The shadow caster
    // stays aligned with the sun disc for all bearings.
    bounce.position.set(Math.cos(a),.52,-Math.sin(a))
    bounce.intensity=key==='golden-hour'?2.38+1.28*Math.max(0,1-s.maturity*(1-blend)*4):0
    m.mode.value=Object.keys(lights).indexOf(key)
    source.color.set(p.light);source.intensity=p.power
    hemi.color.set(p.fill);hemi.groundColor.set(p.bounce);hemi.intensity=p.ambient
    // Keep the parent's entire shadow in the map as the camera descends.
    // Shrinking its projection around the seed would clip the tree mid-fade.
    if(transition&&transition.parentOpacity>0)shadowBounds(s.height,s.spread,transition.worldOffset)
    else shadowBounds(transition?.shadowHeight??h,w)
    fog.color.set(p.sky)
    // A portrait viewport or open panel backs the camera away from the
    // specimen. Keep the same depth of haze behind the tree as it moves.
    const retreat=Math.max(0,cameraDistance-Math.max(w,h)*2.7)
    fog.near=H*.73+Math.max(w,h)*1.92+retreat;fog.far=H*8.87+retreat
  }
  function reflect(gpu:T.WebGLRenderer,camera:T.PerspectiveCamera){
    if(!salt.group.visible||!terrain.visible)return
    const showSky=sky.visible
    terrain.visible=sky.visible=false
    try{salt.reflect(gpu,scene,camera,compact)}
    finally{terrain.visible=true;sky.visible=showSky}
  }
  return {set,sky,terrain,source,reflect,shadowBounds,budDepth,get ready(){return forest?.ready},dispose(){
    clear();grit.dispose();salt.dispose();tex.dispose()
    grass.material.dispose()
    for(const mesh of [earth,studio,sky]){mesh.geometry.dispose();mesh.material.dispose()}
    scene.remove(hemi,source,source.target,bounce,sky,terrain)
    if(scene.fog===fog)scene.fog=null
    source.shadow.dispose()
  }}
}
