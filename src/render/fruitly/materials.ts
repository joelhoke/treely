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
  #ifdef FALLEN_FRUIT
    uniform vec4 bruise;
  #endif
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
    float ring=1.-smoothstep(.018,.094,abs(d-.163-.025*fine));
    float oil=1.-smoothstep(.04,.20,d);
    height=.085*ripple+.13*pebbling+.014*lip-.097*pit+.025*fine-.014*speck+.005*textureGrain;
    albedo*=1.+.17*ripple+.19*pebbling-.21*pit+.06*lip+.13*fine-.11*speck+.11*textureGrain;
    albedo+=vec3(.18,.11,.019)*oil*(.14+1.12*gland.b);
    roughnessFactor=.49+.13*wax+.09*fine+.18*pit-.065*lip;
    height+=.016*ring;
    albedo*=1.+.074*ring-.043*speck;
    sheen=.37;
    reach=radiusMM*.119;
  #elif defined(CHERRY)
    vec4 pore=grainAt(P*1.85);
    float dotMask=1.-smoothstep(.025,.144,pore.r+.026*speck);
    height=.017*wax+.009*ripple+.0024*fine-.012*dotMask;
    // Blush follows the lengthwise bloom. Tiny translucent pores and
    // wax share a footprint but have different specular responses.
    vec4 blush=grainAt(P*vec3(4.1,1.67,4.1)+.07*pebble.a);
    float bloomWax=blush.a-.5;
    albedo*=1.+.14*wax+.105*ripple+.046*fine+.17*bloomWax;
    albedo+=vec3(.021,.012,.009)*smoothstep(.59,.89,blush.b+.22*speck)*(.98-.62*ripeness);
    height+=.008*bloomWax+.003*textureGrain;
    albedo=mix(albedo,vec3(.85,.49,.18),dotMask*(.035+.16*pore.b));
    roughnessFactor=.32+.065*wax+.046*ripple+.067*dotMask-.052*ripeness+.091*bloomWax;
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
    float stripe=streak.a-.5;
    albedo*=1.+.182*stripe+.042*textureGrain;
    height+=.018*stripe+.005*textureGrain;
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
  #elif defined(BITE)
    // Broken cells catch small, damp highlights. The field lives on the
    // cut surface, independent of mesh density and camera distance.
    vec4 pulp=grainAt(P*vec3(13.,9.,13.));
    float pores=1.-smoothstep(.08,.24,pulp.g+.1*fine);
    float torn=pulp.a-.5;
    height=.022*torn-.019*pores+.012*fine+.005*textureGrain;
    albedo*=.83+.13*ripple+.19*torn+.13*fine-.09*pores;
    roughnessFactor+=.21*torn+.13*fine;
    sheen=.26;
    diffusion=.21;
  #elif defined(NUT_COAT)
    vec4 striae=grainAt(P*vec3(12.8,1.04,12.8)+.26*pebble.g);
    float line=1.-smoothstep(.044,.177,striae.g+.11*fine);
    float band=striae.a-.5;
    height=.019*band+.006*fine-.014*line;
    albedo*=.94+.38*band-.18*line+.11*textureGrain+.28*wax;
    albedo+=vec3(.046,.013,.003)*smoothstep(.14,.48,band);
    roughnessFactor=.274+.085*band+.069*fine;sheen=1.24;diffusion=.11;
  #elif defined(ARIL)
    float film=grainAt(P*vec3(2.8,1.13,2.8)).a-.5;
    height=.012*film+.002*textureGrain;
    albedo*=.91+.29*film+.17*ripple;
    roughnessFactor=.205+.052*film;sheen=1.21;diffusion=.64;reach=radiusMM*.38;
  #elif defined(CORK)
    float pit=1.-smoothstep(.06,.27,pebble.r+.12*fine);
    float scab=smoothstep(.12,.4,wax+.31*ripple);
    height=.22*ripple-.13*pit+.044*textureGrain-.074*scab;
    albedo*=.91+.38*ripple-.31*pit+.24*fine+.34*textureGrain-.18*scab;
    roughnessFactor=.85+.083*fine;sheen=.08;diffusion=.032;
  #elif defined(SKIN_VELVET)
    // Short translucent hairs produce a warm diffuse rim at grazing angles.
    vec4 fibers=grainAt(P*vec3(29.,7.,29.)+mottle.yzx*.15);
    float nap=fibers.a-.5;
    float filament=1.-smoothstep(.08,.34,fibers.g+.17*fine);
    height=.011*ripple+.016*nap+.005*textureGrain+.012*filament;
    albedo*=.94+.14*ripple+.11*fine+.2*nap;
    albedo+=vec3(.13,.087,.048)*(.29+.4*nap+.51*filament);
    sheen=.18;roughnessFactor=.86+.08*nap+.064*filament;diffusion=.39;
  #elif defined(CELL_RIND)
    float pit=1.-smoothstep(.075,.24,dust.r+.19*speck);
    height=.054*ripple-.039*pit+.017*textureGrain;
    albedo*=1.+.26*wax+.29*ripple+.22*textureGrain-.32*pit;
    roughnessFactor=.69+.13*speck;sheen=.25;diffusion=.12;
  #elif defined(SKIN_PEBBLES) || defined(SKIN_SPINES)
    float island=smoothstep(.05,.42,pebble.g+.1*ripple);
    float pore=smoothstep(.12,.34,pebble.r);
    height=.29*island+.037*pore+.015*fine+.009*textureGrain;
    albedo*=.73+.35*island+.13*ripple+.16*fine+.19*pore;
    float crack=1.-smoothstep(.038,.159,pebble.g+.091*fine);
    albedo*=1.-.19*crack+.19*wax+.081*textureGrain;
    height-=.041*crack;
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
    #ifdef SKIN_FIBRE
      vec4 ropes=grainAt(P*vec3(14.6,1.08,14.6)+.22*pebble.rga);
      float trench=1.-smoothstep(.065,.235,ropes.g+.064*fine);
      height+=.122*(ropes.a-.5)-.086*trench;
      albedo*=.95+.42*(ropes.a-.5)-.27*trench+.18*textureGrain;
    #endif
    #ifdef SKIN_WOOD
      vec4 knots=grainAt(P*vec3(3.3,1.,3.3)+.09*pebble.b);
      float fleck=1.-smoothstep(.045,.206,knots.r+.15*fine);
      albedo*=.94+.33*wax+.17*fine-.25*fleck;
      height+=.048*ripple-.062*fleck+.021*speck;
    #endif
    #ifdef SKIN_SILK
      float ribs=grainAt(P*vec3(16.,.66,16.)+.2*strand.a).g;
      height=height*.28+.022*ribs;albedo*=.91+.17*ribs;sheen=.48;diffusion=.61;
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
  #ifdef FALLEN_FRUIT
    // The impact mark stays fixed on the peel as the fruit rolls.
    vec3 offset=.5*fruitPoint-bruise.xyz;
    float damage=bruise.w*exp(-8.*dot(offset,offset))*(1.+.27*ripple+.08*fine);
    albedo*=mix(vec3(1.),vec3(.105,.041,.018),clamp(.88*damage,0.,1.));
    roughnessFactor+=.16*damage;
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
export function dressSurface(material:T.MeshStandardMaterial,f:Frame,cells:T.Data3DTexture,inner=false,part='',bruise?:T.Vector4){
  const v=f.h.v
  const finish=v.profile?.surface
  const special=part==='Bite'?'BITE':part==='Nut'||part==='Receptacle'||part==='Socket lining'?'CORK':
    ['Nut shell','Pip','Seed coat','Exposed seed','Scale seed'].includes(part)?'NUT_COAT':
    ['Aril','Blue aril','Mace','Liquid'].includes(part)?'ARIL':
    ['Cup lining','Pod lining','Floss','Dry pulp'].includes(part)?'SKIN_VELVET':
    v.profile?.anatomy==='multiple'&&!part?'CELL_RIND':undefined
  const mode=special??(inner?'CARPEL':!finish?v.kind.toUpperCase():finish==='wax'?'CHERRY':finish==='grain'?'APPLE':'SKIN_'+finish.toUpperCase())
  const prefix='#define '+mode+'\n'+(special&&part?'#define CARPEL\n':'')+(!inner&&v.key==='russet'?'#define RUSSET\n':'')+
    (bruise?'#define FALLEN_FRUIT\n':'')
  material.onBeforeCompile=s=>{
    if(bruise)s.uniforms.bruise={value:bruise}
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
