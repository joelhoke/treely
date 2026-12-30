import * as T from 'three'

// Keep the full-resolution subject and depth untouched. Gather the defocused
// image at half width and height, then resolve the silhouette at native size.
export function macroLens(compact:boolean) {
  const depth=new T.DepthTexture(1,1,T.UnsignedIntType)
  const buffer=new T.WebGLRenderTarget(1,1,{depthTexture:depth,samples:compact?0:2,colorSpace:T.SRGBColorSpace})
  const soft=new T.WebGLRenderTarget(1,1,{depthBuffer:false,colorSpace:T.SRGBColorSpace})
  const u={picture:{value:buffer.texture},distanceMap:{value:depth},blurred:{value:soft.texture},
    cutout:{value:false},focus:{value:new T.Vector2()},opacity:{value:1},ratio:{value:1},near:{value:1},far:{value:1},amount:{value:1}}
  const vertexShader=`
    varying vec2 coord;
    void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
  `
  const lens=`
    uniform sampler2D picture,distanceMap;
    uniform vec2 focus;
    uniform bool cutout;
    uniform float opacity,ratio,near,far,amount;
    varying vec2 coord;
    float blur(vec2 p){
      float z=texture2D(distanceMap,p).x;
      float inv=(1.-z)/near+z/far;
      return smoothstep(.068,.68,max(focus.x*inv-1.,1.-focus.y*inv));
    }
  `
  const gather=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader,
    fragmentShader:lens+`
      void main(){
        float circle=blur(coord);
        // Empty taps carry no colour or weight across a sharp edge.
        if(circle<.012){gl_FragColor=vec4(0.);return;}
        float theta=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        vec2 spin=vec2(cos(theta),sin(theta));
        vec2 radius=vec2(1./ratio,1.)*circle*amount;
        vec4 sampleColor=texture2D(picture,coord);
        float weight=1.;
        const int N=`+(compact?10:18)+`;
        for(int i=1;i<=N;i++){
          spin=mat2(-.737368,.67549,-.67549,-.737368)*spin;
          vec2 p=coord+radius*spin*sqrt(float(i)/float(N));
          float w=smoothstep(.14*circle,.8*circle,blur(p));
          sampleColor+=w*texture2D(picture,p);weight+=w;
        }
        gl_FragColor=vec4(sampleColor.rgb/weight,cutout?sampleColor.a/weight:1.);
      }`})
  const resolve=new T.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,uniforms:u,vertexShader,
    fragmentShader:lens+`
      uniform sampler2D blurred;
      void main(){
        // The clear part of a transparent study must stay clear through
        // both passes. Average coverage with the same taps as colour.
        vec4 sharp=texture2D(picture,coord);
        float coverage=cutout?sharp.a:1.;
        vec3 rgb=sharp.rgb;
        if(amount>.00026){
          float circle=blur(coord);
          if(circle*amount>.00026){
            // Resolve neighbouring disk samples to soften grain on backlit edges.
            vec2 d=.61*circle/vec2(textureSize(blurred,0));
            vec2 e=vec2(d.x,-d.y);
            vec4 disk=.25*(texture2D(blurred,coord+d)+texture2D(blurred,coord-d)
                         +texture2D(blurred,coord+e)+texture2D(blurred,coord-e));
            if(cutout){
              float w=smoothstep(.00026,.0016,circle*amount);
              coverage=mix(coverage,disk.a,w);
              rgb=mix(rgb,disk.rgb,w);
            }else if(disk.a>.01){
              vec3 background=disk.rgb/disk.a;
              float luma=dot(background,vec3(.2126,.7152,.0722));
              background=mix(background,vec3(luma),.057*circle);
              rgb=mix(rgb,background,smoothstep(.00026,.0016,circle*amount));
            }
          }
        }
        gl_FragColor=vec4(rgb/max(.001,coverage),opacity*coverage);
        #include <colorspace_fragment>
      }`})
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),resolve)
  plane.frustumCulled=false
  const screen=new T.Scene(),view=new T.OrthographicCamera(-1,1,1,-1,0,1)
  screen.add(plane)
  return {
    render(renderer:T.WebGLRenderer,scene:T.Scene,camera:T.PerspectiveCamera,distance:number,amount:number,focus?:T.Vector2,opacity=1,cutout=false){
      const {width,height}=renderer.domElement
      buffer.setSize(width,height)
      if(focus)u.focus.value.copy(focus)
      else u.focus.value.set(distance,distance)
      u.cutout.value=cutout
      u.opacity.value=opacity
      u.amount.value=(compact?.013:.018)*amount
      u.ratio.value=camera.aspect;u.near.value=camera.near;u.far.value=camera.far
      const clear=renderer.autoClear,previous=renderer.getRenderTarget()
      try{
        renderer.setRenderTarget(buffer)
        renderer.render(scene,camera)
        if(u.amount.value>.00026){
          soft.setSize(Math.ceil(width/2),Math.ceil(height/2))
          renderer.setRenderTarget(soft)
          plane.material=gather
          renderer.render(screen,view)
        }
        plane.material=resolve
        renderer.setRenderTarget(previous)
        if(opacity<1)renderer.autoClear=false
        renderer.render(screen,view)
      }finally{
        renderer.setRenderTarget(previous)
        renderer.autoClear=clear
      }
    },
    dispose(){buffer.dispose();soft.dispose();plane.geometry.dispose();gather.dispose();resolve.dispose()}
  }
}
