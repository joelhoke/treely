import * as T from 'three'
import type {Specimen} from '../engine/index.js'
import type {ReplayScene} from './dispersal.js'

// Both environments use the same sediment plane at Y=0. Fade through
// the last 6 mm of the ebb and omit the surface entirely at low tide.
// A zero-depth sheet would compete with the mud for the same pixels.
export function tidalWater(s:Specimen,transition?:ReplayScene){
  const depth=transition?T.MathUtils.lerp(s.seedling.water,transition.seed.seedling.water,transition.environment):s.seedling.water
  return {depth,coverage:T.MathUtils.smoothstep(depth,0,.006)}
}

// Y=0 is submerged sediment. A second surface at the water line lets the
// living propagule and each descending root pass through it in world space.
export function tide(noise:string,tex:T.DataTexture){
  const mirror=new T.WebGLRenderTarget(1,1)
  const observer=new T.PerspectiveCamera()
  const flip=new T.Matrix4().makeScale(1,-1,1),surface=flip.clone()
  const clip=new T.Plane(new T.Vector3(0,1,0))
  const u={reflection:{value:mirror.texture},uNoise:{value:tex},clock:{value:0},foot:{value:new T.Vector2()},scale:{value:0},
    lightDir:{value:new T.Vector3()},gold:{value:0},impact:{value:0},floating:{value:0},coverage:{value:0}}
  const mat=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec4 projected;
      varying vec3 point;
      void main(){point=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);projected=gl_Position;}
    `,
    fragmentShader:noise+`
      varying vec4 projected;
      varying vec3 point;
      uniform sampler2D reflection;
      uniform vec3 lightDir;
      uniform float clock,scale,gold,impact,floating,coverage;
      uniform vec2 foot;
      float ripple(vec2 p){
        float z=hash2(p*vec2(2.1,4.8)+vec2(clock*.34,-clock*.47));
        float a=hash2(p*vec2(8.3,23.4)+vec2(z+clock*.24,clock*.94));
        return .66*z+.22*a+.12*hash2(p*vec2(32.,101.)+vec2(1.,clock*1.36+a));
      }
      void main(){
        vec3 eye=normalize(cameraPosition-point);
        float d=length(point.xz-cameraPosition.xz);
        vec2 p=point.xz;
        float h=ripple(p);
        vec2 slope=vec2(h-ripple(p+vec2(.006,0)),h-ripple(p+vec2(0,.006)));
        float r=length(p-foot);
        float ring=floating*cos(r*135.-clock*4.)*.026*exp(-r*5.);
        ring+=impact*.14*sin((r-.24*(1.-impact))*154.)*exp(-abs(r-.24*(1.-impact))*23.);
        slope+=ring*(p-foot)/max(.001,r);
        vec3 n=normalize(vec3(slope.x,1.,slope.y));
        vec3 env=reflect(-eye,n);
        float grazing=pow(1.-clamp(dot(n,eye),0.,1.),3.);
        float streak=pow(max(0.,dot(env,lightDir)),48.);
        vec3 tint=mix(vec3(.009,.135,.158),vec3(.013,.21,.19),h);
        vec3 sky=mix(vec3(.48,.68,.79),vec3(.97,.72,.424),gold);
        vec3 reflected=mix(sky,vec3(.086,.26,.31),smoothstep(0.,.8,abs(env.y)));
        vec3 result=mix(tint,reflected,.12+.69*grazing);
        result+=vec3(1.,.94,.81)*streak*(.48+smoothstep(.45,.62,h));
        vec2 uv=.5+vec2(.5,-.5)*projected.xy/projected.w;
        vec4 silhouette=texture2D(reflection,uv+slope*vec2(.118,.235));
        result=mix(result,silhouette.rgb*.69+vec3(.008,.032,.031),
          silhouette.a*(.46+.4*grazing)*(1.-smoothstep(7.,19.,d)));
        result*=mix(.68,1.,smoothstep(0.,.19*scale,length(p)));
        float opacity=mix(.42,.915,clamp(.67*grazing+.11*d,0.,1.));
        gl_FragColor=vec4(result,coverage*opacity*(1.-smoothstep(19.,42.,length(p))));
        #include <colorspace_fragment>
      }`
  })
  const sea=new T.Mesh(new T.PlaneGeometry(112,112).rotateX(-Math.PI/2),mat)
  sea.name='Tidal surface'
  sea.renderOrder=3
  const rippleMat=new T.MeshBasicMaterial({transparent:true,color:0xc5e1d6,opacity:.17,depthWrite:false,side:T.DoubleSide})
  const rings=new T.InstancedMesh(new T.RingGeometry(.967,1,64).rotateX(-Math.PI/2),rippleMat,160)
  rings.frustumCulled=false;rings.renderOrder=4
  const group=new T.Group(),dummy=new T.Object3D()
  group.add(sea,rings)
  function update(s:Specimen,time:number,direction:T.Vector3,golden:boolean,
    transition?:ReplayScene){
    const {depth:y,coverage}=tidalWater(s,transition)
    group.visible=coverage>0
    if(!group.visible)return
    u.coverage.value=coverage
    rippleMat.opacity=.17*coverage
    const seed=transition?.seed.seedling??s.seedling
    const blend=transition?.environment??0
    sea.position.y=y
    u.scale.value=T.MathUtils.lerp(s.height,seed.extension,blend)
    u.clock.value=time;u.lightDir.value.copy(direction)
    u.foot.value.set(seed.drift-.5*seed.length*Math.cos(seed.pitch),0)
    u.gold.value=golden?1:0;u.impact.value=transition?.impact??0
    u.floating.value=transition?.floating??(seed.visible?1:0)
    let k=0
    function place(x:number,z:number,r:number){
      for(const factor of [1.14,1.71]){
        if(k>=160)break
        dummy.position.set(x,y+.0008,z)
        dummy.scale.setScalar(r*factor*(1+.068*Math.sin(3*time+28*x+factor)))
        dummy.updateMatrix()
        rings.setMatrixAt(k++,dummy.matrix)
      }
    }
    if(u.floating.value>0)place(u.foot.value.x,0,(.014+.054*(1-seed.rise))*u.floating.value)
    const offset=transition?.worldOffset
    const c=s.centers
    for(const b of s.model.axes){
      if(b.kind!=='root'&&b.kind!=='stem')continue
      for(let j=1;j<b.path.length;j++){
        const i=(b.offset+j)*4
        if(!(c[i+3]>0)||(c[i-3]-y)*(c[i+1]-y)>0||c[i-3]===c[i+1])continue
        const t=(y-c[i-3])/(c[i+1]-c[i-3])
        place(c[i-4]+(c[i]-c[i-4])*t+(offset?.x??0),c[i-2]+(c[i+2]-c[i-2])*t+(offset?.z??0),
          Math.max(.008,c[i+3]*1.15)*(transition?.parentOpacity??1));break
      }
    }
    rings.count=k;rings.instanceMatrix.needsUpdate=true
  }
  // Reflect the eye across the water line and invert local Y to retain
  // camera handedness. Draw only the portion of the plant above water.
  function reflect(gpu:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,compact:boolean){
    const side=compact?300:540
    mirror.setSize(Math.round(side*Math.min(1,camera.aspect)),Math.round(side*Math.min(1,1/camera.aspect)))
    camera.updateMatrixWorld()
    observer.copy(camera,false)
    observer.matrixAutoUpdate=false
    surface.elements[13]=2*sea.position.y
    observer.matrix.multiplyMatrices(surface,camera.matrixWorld).multiply(flip)
    observer.matrixWorldNeedsUpdate=true
    clip.constant=-sea.position.y
    const planes=gpu.clippingPlanes,shadows=gpu.shadowMap.needsUpdate
    const previous=gpu.getRenderTarget(),alpha=gpu.getClearAlpha()
    try{
      gpu.setRenderTarget(mirror);gpu.setClearAlpha(0)
      gpu.shadowMap.needsUpdate=false;gpu.clippingPlanes=[clip]
      gpu.render(scene,observer)
    }finally{
      gpu.clippingPlanes=planes;gpu.shadowMap.needsUpdate=shadows
      gpu.setClearAlpha(alpha);gpu.setRenderTarget(previous)
    }
  }
  return {group,update,reflect,dispose(){mirror.dispose();mat.dispose();rippleMat.dispose();sea.geometry.dispose();rings.geometry.dispose()}}
}
