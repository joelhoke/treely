import * as T from 'three'
import type {Frame} from '../../engine/fruitly/index.js'

// Use the same radius-relative field at the rind and on its exposed edge.
// Off-axis lookups break up repetition without sliding the grain during growth.
export const grainGLSL=`
  uniform highp sampler3D cells;
  uniform float phase;
  vec4 grainAt(vec3 p){
    // Rotate the lattice away from the principal cutting planes.
    const mat3 basis=mat3(.36,.48,-.8, -.8,.6,0., .48,.64,.6);
    return texture(cells,basis*p+phase*vec3(.39,.67,.83));
  }
  vec3 warp(vec3 p){
    vec4 a=grainAt(p*1.83);
    vec4 b=grainAt(p.yzx*3.07+.29);
    return p+.021*(vec3(a.a,b.a,a.r)-.5);
  }
  // Convert a height in mm to a view-space gradient on the actual surface.
  // A physical footprint keeps a dimple's slope constant when zooming.
  vec3 reliefNormal(vec3 pointMM,vec3 N,vec2 slope){
    vec3 dx=dFdx(pointMM),dy=dFdy(pointMM);
    vec3 x=cross(dy,N),y=cross(N,dx);
    float d=dot(dx,x);
    vec3 g=(x*slope.x+y*slope.y)*sign(d);
    return normalize(N-g/max(max(abs(d),length(g)*.73),1e-10));
  }
  vec2 slopeOf(float height){return vec2(dFdx(height),dFdy(height));}
  // Approximate subsurface diffusion by softening the light terminator.
  // Backlighting decays per channel over the estimated path through the fruit.
  vec3 scatter(vec3 pigment,vec3 tint,float nl,float path,float meanPath){
    float wrap=max(0.,(nl+.42)/1.42);
    vec3 diffuse=pigment*(wrap*.84-max(0.,nl));
    vec3 pass=exp(-vec3(.81,1.12,1.73)*path/max(.02,meanPath));
    return diffuse+tint*pass*max(0.,-nl);
  }
  vec3 shoulder(vec3 light){
    vec3 peak=max(light-.74,vec3(0.));
    return light-peak+peak/(1.+3.85*peak);
  }
`

// All coloration is applied before Three's lighting and output conversion.
// Keep the baked map underneath for the canopy and GLB.
const peelGLSL=`
  varying vec3 fruitPoint;
  uniform float radiusMM, swell, ripeness, lenticel;
`

const reliefGLSL=`
  vec3 P=warp(fruitPoint);
  vec4 mottle=grainAt(P*2.46);
  vec4 pebble=grainAt(P*6.1);
  vec4 dust=grainAt(P.zxy*27.6);
  vec4 bloom=grainAt(P.yzx*56.7+pebble.a*.12);
  float textureGrain=(bloom.a-.5)+.59*(bloom.r-.5);
  float fine=dust.a-.5;
  float speck=dust.r-.5;
  float ripple=pebble.a-.5;
  float wax=mottle.a-.5;
  float height=0.;
  float sheen=0.;
  float diffusion=.32;
  float reach=radiusMM*.16;
  vec3 albedo=diffuseColor.rgb;
  #ifdef ORANGE
    vec4 gland=grainAt(P*5.3);
    float d=gland.r+.042*speck+.061*fine;
    float pit=1.-smoothstep(.025,.18+.16*gland.b,d);
    float lip=1.-smoothstep(.0,.20,abs(d-.25));
    float pebbling=.52-gland.r;
    float oil=1.-smoothstep(.04,.20,d);
    height=.085*ripple+.13*pebbling+.014*lip-.097*pit+.025*fine-.014*speck+.005*textureGrain;
    albedo*=1.+.17*ripple+.19*pebbling-.21*pit+.06*lip+.13*fine-.11*speck+.11*textureGrain;
    albedo+=vec3(.18,.11,.019)*oil*(.14+1.12*gland.b);
    roughnessFactor=.49+.13*wax+.09*fine+.18*pit-.065*lip;
    sheen=.33;
    reach=radiusMM*.119;
  #elif defined(CHERRY)
    vec4 pore=grainAt(P*1.85);
    float dotMask=1.-smoothstep(.025,.144,pore.r+.026*speck);
    height=.017*wax+.009*ripple+.0024*fine-.012*dotMask;
    albedo*=1.+.12*wax+.067*ripple+.037*fine;
    albedo=mix(albedo,vec3(.85,.49,.18),dotMask*(.035+.16*pore.b));
    roughnessFactor=.31+.06*wax+.036*ripple+.046*dotMask-.042*ripeness;
    sheen=1.;
    reach=radiusMM*.28;
    diffusion=.5;
  #elif defined(APPLE)
    vec4 pore=grainAt(P*3.86);
    float d=pore.r+.064*fine+.038*speck;
    // Mip averaging softens the distance minimum. Keep the pale halo
    // visible at normal viewing distance as well as in a close-up.
    float footprint=min(.075,.24*fwidth(d));
    float pale=1.-smoothstep(.049,.155+.118*pore.b+footprint,d/lenticel);
    float pit=1.-smoothstep(.046,.091,d);
    float lip=1.-smoothstep(.017,.096,abs(d-.155));
    height=.047*ripple+.055*wax+.021*fine-.009*speck-.057*pale+.009*lip+.003*textureGrain;
    albedo*=1.+.083*ripple+.099*fine+.079*wax-.064*speck+.055*textureGrain;
    vec4 streak=grainAt(P*vec3(11.1,2.11,11.1));
    albedo*=1.+.118*(streak.a-.5);
    albedo=mix(albedo,vec3(.98,.74,.38),pale*(.195+.51*pore.b));
    albedo*=1.-.43*pit;
    roughnessFactor=.425+.096*wax+.057*ripple+.045*fine+.15*pale;
    sheen=.59;
    #ifdef RUSSET
      vec4 cork=grainAt(P.yzx*12.6);
      float vein=1.-smoothstep(.055,.26,cork.g+.07*fine);
      float scab=smoothstep(.22,.66,.48+wax+.27*ripple);
      height+=scab*(.018*vein+.045*(cork.r-.5)+.051*fine+.007*textureGrain);
      albedo*=1.+scab*(.19*vein+.43*fine-.35*(cork.r-.5)+.27*textureGrain);
      roughnessFactor+=.14+.22*scab;
      sheen=.18;
      diffusion=.21;
    #endif
  #elif defined(SKIN_VELVET)
    // Short translucent hairs produce a warm diffuse rim at grazing angles.
    vec4 fibers=grainAt(P*vec3(29.,7.,29.)+mottle.yzx*.15);
    float nap=fibers.a-.5;
    float filament=1.-smoothstep(.08,.34,fibers.g+.17*fine);
    height=.011*ripple+.016*nap+.005*textureGrain+.012*filament;
    albedo*=.94+.14*ripple+.11*fine+.2*nap;
    albedo+=vec3(.13,.087,.048)*(.29+.4*nap+.51*filament);
    sheen=.18;roughnessFactor=.86+.08*nap+.064*filament;diffusion=.39;
  #elif defined(SKIN_PEBBLES) || defined(SKIN_SPINES)
    float island=smoothstep(.05,.42,pebble.g+.1*ripple);
    float pore=smoothstep(.12,.34,pebble.r);
    height=.29*island+.037*pore+.015*fine+.009*textureGrain;
    albedo*=.73+.35*island+.13*ripple+.16*fine+.19*pore;
    sheen=.36;roughnessFactor=.64+.13*wax+.1*fine;diffusion=.15;
  #elif defined(SKIN_FIBRE) || defined(SKIN_WOOD) || defined(SKIN_SCALES) || defined(SKIN_SILK)
    vec4 strand=grainAt(P*vec3(9.5,.96,9.5));
    float split=1.-smoothstep(.04,.21,strand.g+.12*fine);
    float cord=strand.a-.5;
    height=.081*cord-.057*split+.013*fine+.014*textureGrain;
    albedo*=1.+.22*ripple+.39*cord-.26*split+.14*textureGrain;
    sheen=.13;roughnessFactor=.81+.12*wax+.09*fine;diffusion=.06;
    #ifdef SKIN_SCALES
      float shield=smoothstep(.42,1.03,fruitPoint.x);
      float scar=1.-smoothstep(.14,.34,length(fruitPoint.yz+vec2(.27,0.))+.075*cord);
      vec4 wood=grainAt(P*vec3(.8,9.,6.));
      float seam=1.-smoothstep(.04,.26,wood.g+.12*speck);
      height+=.072*wood.a-.044*seam-.099*scar*shield;
      albedo*=.84+.4*wood.a-.25*seam+.16*shield-.55*scar*shield;
      albedo+=vec3(.08,.042,.023)*shield*(1.-scar);
    #endif
    #ifdef SKIN_SILK
      height*=.29;sheen=.48;diffusion=.61;
    #endif
  #else
    // Fibers along a pip or a papery carpel wall.
    vec4 seam=grainAt(P*vec3(3.6,.43,3.6));
    float stria=seam.a-.5;
    height=.014*stria+.009*ripple+.003*fine;
    albedo*=.86+.36*stria+.18*ripple+.11*fine;
    roughnessFactor+=.12*stria;
    sheen=.32;
    diffusion=.14;
  #endif
  height*=.11+.89*swell;
  normal=reliefNormal(-vViewPosition*1000.,normal,slopeOf(height));
  diffuseColor.rgb=albedo;
`
const scatteringGLSL=`
  #ifdef SKIN_VELVET
    float fuzz=pow(1.-saturate(abs(dot(nonPerturbedNormal,geometryViewDir))),2.7);
    outgoingLight+=vec3(.42,.29,.16)*fuzz*(.69+.45*filament+.31*textureGrain);
  #endif
  #ifndef CARPEL
    // Occlude the two recessed ends around the stalk and blossom scar.
    float inset=1.-smoothstep(.024,.31,length(fruitPoint.xz));
    outgoingLight*=1.-inset*(fruitPoint.y>0.?.39:.24);
  #endif
  #ifdef CARPEL
    // The chamber receives less direct light deeper inside the core.
    #ifdef FLIP_SIDED
      outgoingLight*=.68+.32*abs(dot(nonPerturbedNormal,geometryViewDir));
    #endif
  #endif
  vec3 tint=mix(albedo,sqrt(max(vec3(0.),albedo)),.48)*vec3(1.,.85,.58);
  #if NUM_DIR_LIGHTS > 0
    for(int i=0;i<NUM_DIR_LIGHTS;i++){
      vec3 L=directionalLights[i].direction;
      float nl=dot(nonPerturbedNormal,L);
      float path=2.*radiusMM*max(0.,-nl);
      // A nearby cut can shorten the ray to the exposed side.
      #if NUM_CLIPPING_PLANES > 0
        for(int j=0;j<NUM_CLIPPING_PLANES;j++){
          float facing=-dot(clippingPlanes[j].xyz,L);
          if(facing>.001){
            float depth=clippingPlanes[j].w-dot(vClipPosition,clippingPlanes[j].xyz);
            path=min(path,1000.*max(0.,depth)/facing);
          }
        }
      #endif
      outgoingLight+=directionalLights[i].color*diffusion*.31831*
        scatter(albedo,tint,nl,path,reach);
    }
  #endif
  // A cool softbox reflection on wax, broken up by the local surface.
  vec3 reflection=inverseTransformDirection(reflect(-geometryViewDir,normal),viewMatrix);
  float fresnel=pow(1.-saturate(dot(normal,geometryViewDir)),3.);
  float sky=smoothstep(-.03,.52,reflection.y);
  float windowLight=smoothstep(.69,.96,dot(reflection,normalize(vec3(-.62,.59,.37))));
  outgoingLight+=vec3(.78,.89,1.)*sheen*(.013+.15*fresnel)*(sky+.54*windowLight);
  outgoingLight=shoulder(outgoingLight);
`
export function dressSurface(material:T.MeshStandardMaterial,f:Frame,cells:T.Data3DTexture,inner=false){
  const v=f.h.v
  const finish=v.profile?.surface
  const mode=inner?'CARPEL':!finish?v.kind.toUpperCase():finish==='wax'?'CHERRY':finish==='grain'?'APPLE':'SKIN_'+finish.toUpperCase()
  const prefix='#define '+mode+'\n'+(!inner&&v.key==='russet'?'#define RUSSET\n':'')
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,{cells:{value:cells},phase:{value:inner?f.h.phase:f.h.skinPhase},radiusMM:{value:f.width*.5},
      swell:{value:f.swell},ripeness:{value:f.ripe},lenticel:{value:v.key==='granny'?1.17:v.key==='russet'?.82:1}})
    s.vertexShader='varying vec3 fruitPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfruitPoint=position*2.;')
    s.fragmentShader=prefix+grainGLSL+peelGLSL+s.fragmentShader
      .replace('#include <normal_fragment_maps>',reliefGLSL)
      .replace('#include <opaque_fragment>',scatteringGLSL+'\n#include <opaque_fragment>')
  }
  material.customProgramCacheKey=()=>'fruitly-relief-'+prefix
}
