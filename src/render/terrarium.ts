import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {randomSource, smooth, shedsLeaves, leafSeason, type Model, type Specimen} from '../engine/index.js'
import {lights,shadowLight,type Lighting} from './world.js'
import type {ReplayScene} from './dispersal.js'
import {plantingBed} from './substrate.js'

const dimensions=new WeakMap<Model,{width:number,top:number,depth:number}>()

// Fit a single physical case for the entire life of this individual. Use the
// crown's furthest axis on each side, including asymmetric and leaning trees.
export function caseSize(model:Model){
  const existing=dimensions.get(model)
  if(existing)return existing
  const {height:h,bounds:[low,high]}=model.sample({maturity:1})
  const span=2*Math.max(-low[0],-low[2],high[0],high[2])
  const margin=['coco','traveler'].includes(model.species.form)?model.species.leafLength*1.22:
    Math.max(h*.065,Math.min(.12*h,model.species.leafLength))
  const width=Math.max(h*.69,span+2*margin)
  const size={width,top:h+Math.max(.158*h,margin*1.6),depth:Math.min(width*.126,h*.161)}
  dimensions.set(model,size)
  return size
}

// Fit all eight corners in the room left by the controls. Return the
// camera and target separately so orbit, travel and replay share one pose.
export function casePose(model:Model,camera:T.PerspectiveCamera,target:T.Vector3,angle:number,shift:number,lift:number){
  const {width:w,top,depth}=caseSize(model)
  const sin=Math.sin(angle),cos=Math.cos(angle),pitch=.206
  const up=Math.sin(pitch),forward=Math.cos(pitch)
  const slope=Math.tan(camera.fov*Math.PI/360)
  const kx=slope*camera.aspect*(1-2*Math.abs(shift))*.86
  const ky=slope*(1-2*Math.abs(lift))*(camera.aspect<1?.68:.816)
  const middle=(top-depth)*.5
  let distance=0
  for(const x of [-w*.5,w*.5])for(const z of [-w*.5,w*.5])for(const y of [-depth,top]){
    const along=x*sin+z*cos,dy=y-middle
    const near=along*forward+dy*up
    distance=Math.max(distance,near+Math.abs(x*cos-z*sin)/kx,near+Math.abs(dy*forward-along*up)/ky)
  }
  // A slightly higher optical centre leaves the lower controls unobstructed.
  const offset=lift?0:Math.min(.13*(top+depth),distance*slope*(camera.aspect<1?.171:.09))
  target.set(0,middle-offset,0)
  camera.position.set(sin*forward,up,cos*forward).multiplyScalar(distance).add(target)
}

function backdrop(lightMode:T.IUniform<boolean>){
  const mat=new T.ShaderMaterial({
    depthWrite:false,depthTest:true,uniforms:{lightMode},
    vertexShader:`
      varying vec2 film;
      void main(){
        film=(position.xy+projectionMatrix[2].xy)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      uniform bool lightMode;
      varying vec2 film;
      void main(){
        vec2 p=film*vec2(2.7,3.05);
        float light=exp(-dot(p,p)*1.7);
        float falloff=exp(-dot(p-vec2(-.32,.2),p-vec2(-.32,.2))*3.3);
        vec3 ink=vec3(.00155,.0021,.0025)+light*vec3(.004,.006,.007)+falloff*vec3(.0035,.005,.0055);
        if(lightMode){
          ink=vec3(.72,.765,.724)+light*vec3(.2,.17,.14)+falloff*vec3(.067,.052,.035);
        }
        gl_FragColor=vec4(ink,1.);
        #include <colorspace_fragment>
      }`})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  quad.frustumCulled=false;quad.renderOrder=100
  return quad
}

function displayFloor(lightMode:T.IUniform<boolean>){
  const material=new T.ShaderMaterial({
    depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,uniforms:{lightMode},
    vertexShader:`
      varying vec2 spot;
      void main(){
        spot=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform bool lightMode;
      varying vec2 spot;
      void main(){
        float d=length(max(abs(spot)-.5,0.));
        float r=length(spot);
        float pool=exp(-.96*dot(spot+vec2(.3,.18),spot+vec2(.3,.18)));
        float shade=(1.-.82*exp(-d*24.))*(1.-.7*exp(-d*4.));
        float textureNoise=fract(sin(dot(floor(gl_FragCoord.xy),vec2(47.68,19.03)))*8753.25);
        vec3 ground=(vec3(.002,.0026,.0033)+vec3(.016,.018,.021)*pool)*shade*(.96+.08*textureNoise);
        if(lightMode){
          // Keep a narrow contact line under the frame and let a much
          // softer shadow spread away from the bright side of the studio.
          float penumbra=length(max(abs(spot-vec2(.095,-.06))-.44,0.));
          float contact=(1.-.69*exp(-d*60.))*(1.-.31*exp(-d*12.));
          ground=(vec3(.775,.797,.748)+vec3(.17,.146,.115)*pool)*contact;
          ground*=1.-.26*exp(-12.*penumbra*penumbra);
          ground+=.012*(textureNoise-.5);
        }
        gl_FragColor=vec4(ground,1.-smoothstep(1.1,3.75,r));
        #include <colorspace_fragment>
      }`})
  const plane=new T.Mesh(new T.PlaneGeometry(8,8).rotateX(-Math.PI/2),material)
  plane.renderOrder=1
  return plane
}

// A very soft, view-dependent reflection can use the branching graph itself.
// Two side projections of the mature shoot tips occupy 32 KiB. The glass
// never needs a mirror camera or a copy of the live scene.
function crownImage(model:Model,width:number,top:number){
  const n=128,mask=new Uint8Array(n*n*2)
  // Connect the stem samples so the reflected crown has a trunk even
  // when long internodes fall several texels apart.
  const stem=model.axes[0]
  for(let j=1;j<stem.path.length;j++){
    const [x,y,z]=stem.path[j-1],[u,v,w]=stem.path[j]
    const steps=Math.ceil(n*Math.max(Math.abs(y-v)/top,Math.abs(x-u)/width,Math.abs(z-w)/width))
    const r=Math.max(1,Math.round(n*stem.radius[j]/width))
    for(let k=0;k<steps;k++){
      const t=k/steps,row=Math.floor(n*(y+(v-y)*t)/top)
      if(row<0||row>=n)continue
      for(let side=0;side<2;side++){
        const col=Math.floor(n*(.5+(side===0?x+(u-x)*t:-z-(w-z)*t)/width))
        for(let i=Math.max(0,col-r);i<=Math.min(n-1,col+r);i++)mask[2*(row*n+i)+side]=94
      }
    }
  }
  for(const branch of model.axes){
    if(branch.kind==='root'||branch.shed<=1||branch.order<1)continue
    const path=branch.path
    const radius=branch.order>=model.species.orders-1?2:1
    for(let j=1;j<path.length;j++){
      const [x,y,z]=path[j]
      const row=Math.floor(n*y/top)
      for(let side=0;side<2;side++){
        const col=Math.floor(n*(.5+(side===0?x:-z)/width))
        const tone=Math.floor(69+94*branch.light+52*(j/path.length))
        for(let b=-radius;b<=radius;b++)for(let a=-radius;a<=radius;a++){
          if(a*a+b*b>radius*radius||col+a<0||row+b<0||col+a>=n||row+b>=n)continue
          const k=2*((row+b)*n+col+a)+side
          mask[k]=Math.max(mask[k],tone-(a*a+b*b)*19)
        }
      }
    }
  }
  const texture=new T.DataTexture(mask,n,n,T.RGFormat)
  texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
  texture.generateMipmaps=true;texture.needsUpdate=true
  return texture
}

function vitrine(height:number,depth:number,crown:T.DataTexture,lightMode:T.IUniform<boolean>){
  const group=new T.Group()
  const bars:T.BufferGeometry[]=[]
  group.name='Glass and frame'
  const opacity={value:1},intensity={value:1},tint={value:new T.Color()}
  function rail(x:number,y:number,z:number,w:number,h:number,d:number){
    bars.push(new T.BoxGeometry(w,h,d).translate(x,y,z))
  }
  const bottom=-depth-.008
  for(const a of [-.5,.5]){
    for(const b of [-.5,.5])rail(a,(height+bottom)/2,b,.008,height-bottom,.008)
    for(const y of [height,bottom]){
      const t=y===height?.009:.017
      rail(a,y,0,.011,t,1.01)
      rail(0,y,a,1.01,t,.011)
    }
  }
  // Narrow satin-metal rails with highlights on their machined edges.
  const metal=new T.ShaderMaterial({transparent:true,uniforms:{fade:opacity,lightMode},
    vertexShader:`
      varying vec3 N;varying vec3 local;varying vec2 edge;
      void main(){
        N=normal;local=position;edge=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform bool lightMode;
      uniform float fade;
      varying vec3 N;varying vec3 local;varying vec2 edge;
      void main(){
        float side=dot(N,vec3(-.42,.89,.28));
        float light=.22+.72*smoothstep(-.5,1.,side);
        float stroke=1.-smoothstep(.01,.22,min(min(edge.x,1.-edge.x),min(edge.y,1.-edge.y)));
        float glint=.14+.86*pow(.5+.5*cos(4.*local.x+3.*local.z+local.y*2.3),5.);
        vec3 albedo=mix(vec3(.004,.005,.007),vec3(.024,.028,.033),light*light);
        albedo+=vec3(.22,.27,.32)*stroke*glint*(.21+light);
        if(lightMode){
          albedo=mix(vec3(.064,.083,.078),vec3(.44,.47,.415),light*light);
          albedo+=vec3(.62,.63,.58)*glint*(.19+.81*stroke);
        }
        gl_FragColor=vec4(albedo,fade);
        #include <colorspace_fragment>
      }`})
  const frame=new T.Mesh(mergeGeometries(bars),metal)
  bars.forEach(g=>g.dispose())
  frame.renderOrder=4
  // Studio-strip reflections only. No transmitted scene, mirrors or second
  // tree render. The top light follows the glass as the camera orbits.
  const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{fade:opacity,lightMode,crown:{value:crown},intensity,tint,ceiling:{value:height},centre:{value:(height-depth)*.5}},
    vertexShader:`
      varying vec3 eye,N,point; varying vec2 pane;uniform float centre;
      void main(){
        eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
        N=normal;pane=uv;point=position+vec3(0.,centre,0.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec3 eye,N,point;varying vec2 pane;
      uniform bool lightMode;
      uniform float fade,ceiling,intensity;uniform vec3 tint;
      uniform sampler2D crown;
      void main(){
        vec3 v=normalize(eye);
        float rim=pow(max(0.,1.-abs(dot(v,N))),3.);
        float top=abs(N.y);
        vec3 ray=reflect(-v,N);
        vec2 d=min(pane,1.-pane);
        float seal=1.-smoothstep(0.,.016,min(d.x,d.y));
        float softbox=exp(-16.*pow(abs(ray.y-.34),2.))*smoothstep(.05,.7,abs(ray.x));
        float edge=pow(smoothstep(.63,1.,pane.y),3.);
        float strip=exp(-105.*pow(abs(pane.x+.12*pane.y-.15),2.));
        float alpha=.004+.053*rim+.028*softbox+.032*edge+.12*seal+.049*strip*edge;
        alpha+=top*(.042+.079*strip+.025*pane.x);
        vec3 colour=vec3(.42,.55,.61);
        if(lightMode){
          // Green glass at grazing angles, with a white reflected strip.
          colour=mix(vec3(.12,.31,.29),vec3(1.),max(strip,softbox)*.84);
          alpha=.012+.15*rim+.08*softbox+.075*edge+.24*seal+.14*strip*edge;
          alpha+=top*(.09+.13*strip+.04*pane.x);
        }
        if(!gl_FrontFacing){
          alpha*=.5;
          float t=-dot(point.xz,ray.xz)/max(.001,dot(ray.xz,ray.xz));
          vec3 q=point+t*ray;
          float u=dot(q.xz,vec2(ray.z,-ray.x))*inversesqrt(max(.001,dot(ray.xz,ray.xz)));
          vec2 uv=vec2(u+.5,q.y/ceiling);
          vec2 canopy=texture2D(crown,uv,1.).rg;
          float mirror=mix(canopy.g,canopy.r,ray.z*ray.z);
          float weight=intensity*mirror*step(0.,t)*smoothstep(.0,.22,uv.y)*(.21+.22*rim+.12*top);
          if(lightMode)weight*=.28;
          colour=mix(colour,tint,weight/(weight+alpha+.0001));
          alpha+=weight;
        }
        gl_FragColor=vec4(colour,fade*alpha);
        #include <colorspace_fragment>
      }`})
  const panels=new T.Mesh(new T.BoxGeometry(1,height+depth,1),glass)
  panels.position.y=(height-depth)*.5
  panels.renderOrder=3
  group.add(panels,frame)
  return {group,opacity,intensity,tint}
}

function buildCase(model:Model,compact:boolean,noise:T.DataTexture,budDepth:T.IUniform<number>,lightMode:T.IUniform<boolean>){
  const {width,top,depth}=caseSize(model)
  const group=new T.Group()
  const base=plantingBed(model,compact,noise,depth/width,budDepth)
  const crown=crownImage(model,width,top)
  const lid=vitrine(top/width,depth/width,crown,lightMode)
  const floor=displayFloor(lightMode)
  floor.position.y=-depth/width-.017
  group.add(base.group,lid.group,floor)
  group.scale.setScalar(width)
  return {group,base,lid,width,top,dispose(){
    group.removeFromParent();base.dispose();crown.dispose()
    const materials=new Set<T.Material>(),geometry=new Set<T.BufferGeometry>()
    group.traverse(obj=>{
      if(obj instanceof T.InstancedMesh)obj.dispose()
      if(obj instanceof T.Mesh){materials.add(obj.material);geometry.add(obj.geometry)}
    })
    materials.forEach(m=>m.dispose());geometry.forEach(g=>g.dispose())
  }}
}

export function terrarium(scene:T.Scene,compact:boolean,lightMode={value:false}){
  const sky=backdrop(lightMode),terrain=new T.Group()
  const dir=new T.Vector3(),amber=new T.Color(0xbc702f)
  const {source,shadowBounds}=shadowLight(compact,dir)
  const fill=new T.HemisphereLight(),rim=new T.DirectionalLight()
  scene.add(sky,terrain,source,source.target,fill,rim)
  const rng=randomSource(19047)
  const noise=new T.DataTexture(Uint8Array.from({length:256*256},()=>rng()*256),256,256,T.RedFormat)
  noise.wrapS=noise.wrapT=T.RepeatWrapping
  noise.magFilter=T.LinearFilter;noise.minFilter=T.LinearMipmapLinearFilter
  noise.generateMipmaps=true;noise.needsUpdate=true
  const budDepth={value:0}
  let display:ReturnType<typeof buildCase>|undefined,model:Model|undefined
  function set(key:Lighting,angle:number,s:Specimen,h:number,time:number,transition?:ReplayScene){
    if(!display||model!==s.model){
      display?.dispose()
      model=s.model;display=buildCase(model,compact,noise,budDepth,lightMode);terrain.add(display.group)
    }
    const studio=key==='studio',gold=key==='golden-hour',p=lights[key]
    const a=angle*Math.PI/180,alt=(studio?52:gold?19:p.alt)*Math.PI/180
    dir.set(Math.sin(a)*Math.cos(alt),Math.sin(alt),Math.cos(a)*Math.cos(alt))
    source.color.set(studio?'#fff1d6':p.light)
    source.intensity=studio?5.52:gold?5.5:p.power
    fill.color.set(studio?'#d5e5fa':p.fill)
    fill.groundColor.set(studio?'#aa8964':p.bounce)
    fill.intensity=studio?1.58:p.ambient
    rim.color.set(gold?'#ffedcf':'#d8eeff')
    rim.position.set(-Math.sin(a+.35),.54,-Math.cos(a+.35))
    rim.intensity=studio?2.52:gold?1.98:key==='overcast'?.32:.92
    display.base.update(s,time,transition)
    const season=shedsLeaves(s.model.species.form)?leafSeason(s.model.species,s.season):.39
    const lid=display.lid
    lid.intensity.value=smooth((s.maturity-.75)/.24)*smooth(season/.21)*(1-smooth((season-.67)/.19))
    lid.tint.value.set(s.model.species.colors[2]).lerp(amber,smooth((season-.52)/.17)).multiplyScalar(.38)
    if(transition&&transition.parentOpacity>0)shadowBounds(s.height,s.spread,transition.worldOffset)
    else shadowBounds(transition?.shadowHeight??h,s.spread*(1-(transition?.environment??0)))
  }
  function reflect(_gpu:T.WebGLRenderer,camera:T.PerspectiveCamera){
    if(!display)return
    // Dissolve the walls before the camera crosses them, including manual zoom.
    const {width,top,lid}=display
    const p=camera.position
    const outside=Math.max(Math.abs(p.x)/width,Math.abs(p.z)/width,p.y/top*.5)
    lid.opacity.value=smooth((outside-.59)/.56)
    lid.group.visible=lid.opacity.value>.001
  }
  return {sky,terrain,source,shadowBounds,set,reflect,budDepth,ready:undefined,dispose(){
    display?.dispose();sky.geometry.dispose();sky.material.dispose();source.shadow.dispose();noise.dispose()
    scene.remove(sky,terrain,source,source.target,fill,rim)
  }}
}
