import {grainGLSL,jewelGLSL} from './materials.js'

// A cut remains exactly planar. Sample the volume intersected by that plane
// for relief and wetness instead of deforming individual tissue caps.
export const tissueGLSL=`
 #include <common>
 #include <lights_pars_begin>
 ${grainGLSL}
 #ifdef RUBY
   varying vec3 dome;
   ${jewelGLSL}
 #endif
 varying vec3 viewPoint, faceNormal, radial;
 uniform float swell;
 uniform mat4 toTissue;
 vec3 lightSection(vec3 pigment,vec2 slope,float gloss,float diffusion){
   vec3 N=normalize(faceNormal);
   vec3 V=normalize(-viewPoint);
   vec3 n=reliefNormal(viewPoint,N,slope);
   vec3 diffuse=vec3(0.),shine=vec3(0.);
   float reach=radius*diffusion;
   vec3 tint=mix(pigment,sqrt(max(vec3(0.),pigment)),.42)*vec3(1.,.86,.59);
   #if NUM_HEMI_LIGHTS > 0
     for(int i=0;i<NUM_HEMI_LIGHTS;i++){
       diffuse+=getHemisphereLightIrradiance(hemisphereLights[i],n)*pigment;
     }
   #endif
   #if NUM_DIR_LIGHTS > 0
     for(int i=0;i<NUM_DIR_LIGHTS;i++){
       vec3 L=directionalLights[i].direction;
       vec3 power=directionalLights[i].color;
       float nl=dot(n,L);
       // Estimate thickness to the peel along the incoming ray. Thin
       // offcuts pick up more transmitted light than a cut through the core.
       float b=dot(radial,L);
       float path=sqrt(b*b+max(0.,radius*radius-dot(radial,radial)))-b;
       diffuse+=power*(pigment*max(0.,nl)+.47*scatter(pigment,tint,nl,path,reach));
       vec3 H=normalize(L+V);
       if(kind==3.){
         // A narrow reflection on the juice film over a broader, softer lobe.
         float nh=clamp(dot(n,H),0.,1.);
         float glint=pow(nh,189.);
         float sheen=pow(nh,48.);
         float fresnel=pow(1.-clamp(dot(n,V),0.,1.),3.);
         shine+=power*max(nl,0.)*gloss*(glint*(.94+fresnel)+.079*sheen);
         continue;
       }
       float wet=pow(clamp(dot(n,H),0.,1.),mix(15.,54.,gloss));
       wet+=.041*pow(clamp(dot(n,H),0.,1.),8.);
       float rim=pow(1.-clamp(dot(V,n),0.,1.),3.);
       shine+=power*max(0.,nl)*gloss*(wet*(.34+.48*rim)+.021*rim);
     }
   #endif
   return shoulder(max(vec3(0.),diffuse*.323)+shine);
 }

 // Sample a meniscus over a fixed physical footprint. Directly taking
 // screen derivatives of a sharp specular ridge gives pairs of bright
 // pixels at close range. The centered samples also soften cell junctions.
 float pulpHeight(vec3 p){
   vec4 lobe=grainAt(p);
   return .19*(.5-lobe.r)+.047*smoothstep(.06,.55,lobe.g);
 }
 float filmSlope(vec3 p,vec3 dp,vec3 mm){
   float scale=.121/max(length(mm),.001);
   vec3 stepP=dp*scale;
   return (pulpHeight(p+stepP)-pulpHeight(p-stepP))*(.5/scale);
 }

 // Stretch a packed 3D cell field toward the segment's axis. It fans
 // out under the rind and narrows toward the pith. Both the exposed
 // vesicles and the tissue between them use these same coordinates.
 vec3 cutPulp(vec3 local,float cloud,float mid){
   vec3 along=local*vec3(1.,.79,1.);
   float r=length(along);
   vec3 ray=along/(.123+.877*r);
   vec4 curl=grainAt(ray*1.21+local*.48);
   vec4 broad=grainAt(local*.82);
   vec4 kink=grainAt(local*2.76+ray*1.32);
   vec3 flow=ray+.022*(vec3(kink.a,kink.r,curl.a)-.5)+.072*(vec3(curl.a,broad.a,curl.r)-.5);
   vec3 field=flow*1.81+local*(.029+.223*r*r*r);
   vec4 lobe=grainAt(field);
   vec4 fibers=grainAt(flow*4.32+local*.47);
   vec4 film=grainAt(local*4.19+flow*.86);
   vec4 fold=grainAt(local*11.3+flow*2.21);
   vec4 mist=grainAt(local*28.+flow*4.68);
   float pool=film.a-.5;
   float juice=clamp(.29+.71*swell,0.,1.);
   // G is distance to a shared wall, B identifies its nearest cell.
   // Thin walls transmit gold. Half-submerged ones are barely visible.
   float wall=lobe.g+.049*mid+.052*pool;
   float vein=1.-smoothstep(.039,.186,wall);
   float silk=1.-smoothstep(.038,.194,fibers.g);
   float fill=1.-smoothstep(.05,.77,wall);
   float transmission=(.27+.73*curl.a)*(.35*vein+.069*fill)+.097*silk;
   float pigment=.655+.175*(lobe.b-.5)+.37*(broad.a-.5)+.21*(lobe.a-.5)+.11*cloud+.083*(fold.a-.5)+.056*(mist.r-.5);
   vec2 slope=vec2(filmSlope(field,dFdx(field),dFdx(viewPoint)),
                   filmSlope(field,dFdy(field),dFdy(viewPoint)));
   slope*=.27+.63*smoothstep(.06,.98,r);
   // A film straddles several cells. Its shallower folds break the long
   // radial reflections into smaller, scattered highlights.
   vec3 ripple=vec3(pool,film.r-.5,fibers.a-.5)*.48;
   ripple+=(vec3(fold.a,fold.r,kink.a)-.5)*.35+(vec3(mist.a,mist.r,fold.g)-.5)*.23;
   slope+=vec2(dot(ripple,dFdx(local)),dot(ripple,dFdy(local)))*radius;
   float gloss=.43+.48*lobe.b+.37*pool+.46*(mist.a-.5);
   #ifdef JUICE
     // Only the raised portion of a cut sac catches the light. The
     // surrounding film flows into its neighbors without an oval outline.
     float id=hash(vec3(sac.z,phase,4.7));
     float x=sac.x;
     float y=sac.y+(1.-x*x)*(.64*(id-.5)+.28*(curl.a-.5));
     float shoulder=1.-smoothstep(.46,.99,length(sac.xy));
     float crest=(1.-smoothstep(.04,.78,abs(y+.18*mid)))*shoulder*sac.w;
     pigment+=crest*(.043+.101*id+.25*pool);
     float roll=-y*shoulder*sac.w*(.31+.32*id);
     slope+=roll*vec2(dFdx(sac.y),dFdy(sac.y));
     gloss+=crest*.34;
   #endif
   vec3 amber=mix(tissue,vec3(1.,.57,.14),.39);
   vec3 tint=tissue*(pigment+.033*mid)+amber*transmission;
   tint*=vec3(1.13,.98,.34)+vec3(.19,.31,.08)*(1.-smoothstep(.11,.81,r));
   // The generic orange transmission suppresses most of the blue
   // channel. Retain the pink component of Cara Cara juice instead.
   #ifdef PINK_NAVEL
     vec3 coral=mix(tissue,vec3(1.,.42,.27),.38);
     tint=(tissue*(pigment+.06*mid)+coral*transmission)*vec3(1.58,.97,1.07);
     slope*=1.33;
     gloss*=1.21;
   #endif
   return lightSection(tint,slope*juice,gloss*juice,.34);
 }

 uniform float stain;
 vec3 sectionDetail(vec3 c,vec3 p,float cloud,float mid,float fine,float wall){
   vec3 local=(toTissue*vec4(point,1.)).xyz;
   #ifdef RUBY
     // A thin pool rounds up more steeply against the enclosing skin.
     // The local distortion follows the grain of this particular seed.
     // A plane skimming the skin only leaves a shallow film. Measure
     // its offset in the aril's own coordinates so that a tiny cap
     // doesn't shade like another whole aril on top of the first one.
     vec3 axis=normalize(cross(dFdx(local),dFdy(local)));
     float fullness=1.-smoothstep(.305,.545,abs(dot(local,axis)));
     float d2=min(1.,dot(dome,dome))*fullness;
     vec3 ripple=grainAt(local*.39).arg-.5;
     vec3 n=normalize(normalize(faceNormal)*sqrt(1.-.97*d2)+dome*(.19+.6*fullness)+ripple*.26);
     return jewelLight(tissue,local*2.,n,normalize(-viewPoint),.84+.16*fullness-.43*d2*d2);
   #endif
   if(kind==3.)return cutPulp(local,cloud,mid);
   if(kind==11.){
     // Fibers radiate out of the spongy central column into the septa.
     vec2 d=local.xz;
     float a=atan(d.y,d.x)+.13*sin(11.*local.y+phase);
     vec3 fan=vec3(cos(a),sin(a),local.y);
     float ray=grainAt(fan*.57+local*2.8).a;
     float split=smoothstep(.52,.87,ray+.31*mid)*smoothstep(.006,.036,length(d));
     float cord=grainAt(local*vec3(9.,.71,9.)).r;
     float fissure=smoothstep(.69,.93,grainAt(fan*1.25+local*1.95).a+.23*mid);
     c*=1.-.61*split-.38*(cord-.5)-.37*fissure;
     c+=vec3(.078,.062,.031)*(1.-split);
     c+=vec3(.079,.041,.006)*(1.-smoothstep(0.,.071,length(d)));
     return lightSection(c,slopeOf(.084*cord-.084*split-.062*fissure),.21,.16);
   }
   vec3 q=warp(p);
   vec4 pore=grainAt(q*5.3);
   vec4 tissueCell=grainAt(q.zxy*13.77);
   vec4 grain=grainAt(q.yzx*34.5);
   float pit=1.-smoothstep(.044,.245,tissueCell.r);
   float film=1.-smoothstep(.035,.273,tissueCell.g);
   float pulp=tissueCell.a-.5;
   float fleck=grain.r-.5;
   float relief=.009*pulp+.007*fleck,gloss=.095,diffusion=.08;
   local*=2.;
   float edge=length(local);
   #ifdef POMEGRANATE
   if(kind==1.||kind==5.||kind==12.){
     // Spongy mesocarp, flushed along the outer edge, continues into
     // papery septa. Keep this on the fruit, even as the plane turns.
     float r=length(p)+.016*mid+.009*pulp;
     float blister=1.-smoothstep(.08,.36,pore.r+.22*pulp);
     float mesh=1.-smoothstep(.025,.24,grain.g);
     c=tissue*(1.06+.21*cloud+.23*mid+.19*pulp+.18*fleck-.34*pit-.18*blister+.068*mesh);
     if(kind==1.){
       c*=.66+.34*smoothstep(.856,.913,r);
       c=mix(c,vec3(.92,.27,.112),.69*smoothstep(.918,1.037,r));
     }
     return lightSection(c,slopeOf(.037*pulp-.054*pit+.019*mesh-.045*blister+.017*fleck),.085,.13);
   }
   #endif
   if(kind==1.||kind==2.){
     float r=length(p);
     // Fine vascular bundles sweep around the apple core. In cherries
     // they radiate out from the stone through the softer mesocarp.
     vec3 strand=q;
     if(pome){
       strand.xz*=1.+.47*p.y*p.y;
       strand.y*=.15;
     }else{
       strand*=.26+.54/max(.23,r);
       strand.y-=.24*r;
     }
     vec4 fiber=grainAt(strand*5.86);
     float vein=smoothstep(.57,.9,fiber.a+.21*pulp);
     float ray=1.-smoothstep(.025,.18,fiber.r+.14*pulp);
     float cell=film*.6-pit*.7+pulp;
     // The outer cortex becomes denser and slightly less translucent
     // where the vascular strands turn back toward the peel.
     float cortex=smoothstep(.72,.994,length(local)+.038*pulp);
     float bundle=1.-smoothstep(.024,.14,fiber.g+.04*fleck);
     c*=1.+.23*cell+.12*fleck+.18*vein-.12*ray-.081*cortex;
     c+=vec3(.054,.043,.014)*bundle*(.22+.72*cortex);
     relief+=.011*bundle-.006*pit;
     relief+=(pome?.018:.008)*cell+.011*vein-.014*ray+.005*fine;
     gloss=pome?.32:.65;diffusion=pome?.16:.28;
     #ifdef PAWPAW
       float fold=grainAt(local*3.7+cloud).a-.5;
       c*=vec3(1.08,.84,.44)*(1.+.34*fold+.39*cloud);
       relief+=.039*fold+.013*cell;
       gloss=.91;
     #endif
     if(stain>0.){
       // Pigment feathers outward along individual fibers of peach flesh.
       float pitDistance=length(p*vec3(1.,.83,1.18));
       float tint=1.-smoothstep(.335,.54,pitDistance+.063*mid+.05*cloud+.038*pulp-.07*vein);
       c*=mix(vec3(1.),vec3(.77,.115,.095),stain*tint);
     }
     if(pome){
       float bundle=abs(sin(5.*(atan(p.z,p.x)+phase+.12*cloud)));
       float ring=abs(length(p.xz)-.52+.52*p.y*p.y+.037*mid);
       float channel=exp(-14.*bundle-19.*ring);
       c*=1.-.34*channel;
       relief-=.041*channel;
       if(kind==2.){
         float border=smoothstep(.73,1.06,edge+.16*mid);
         c*=1.+.18*border;
         c+=vec3(.071,.058,.032)*(vein+.32*film);
         relief+=.018*vein+.016*border;
       }
     }else{
       float halo=1.-smoothstep(.34,.64,r+.044*cloud+.037*mid);
       c*=1.-.39*halo+.18*vein;
       c+=vec3(.071,.019,.009)*(ray+.37*vein)*(.38+halo);
     }
   }else if(kind==4.||kind==5.){
     vec4 thread=grainAt(q*vec3(15.1,1.41,15.1));
     float fiber=thread.a-.5;
     float hole=1.-smoothstep(.046,.29,pore.r+.17*pulp);
     float sponge=kind==4.?.29:1.;
     float lumen=1.-smoothstep(.051,.214,grainAt(q*vec3(6.8,2.26,6.8)).g+.093*film);
     c+=vec3(.065,.046,.016)*lumen;
     relief+=.012*lumen;
     c*=1.+.16*fiber+sponge*(.15*film-.42*hole-.15*pit);
     relief+=.047*fiber+sponge*(.016*film-.053*hole-.037*pit);
     gloss=kind==4.?.47:.12;diffusion=.13;
   }else if(kind==7.||(kind==8.&&citrus)){
     float oil=1.-smoothstep(.02,.32,pore.r+.12*pulp);
     c*=1.-.31*oil+.22*pulp+.1*film;
     c+=vec3(.164,.058,.005)*oil;
     relief+=.024*pulp-.055*oil;gloss=.38;
   }else if(kind==12.){
     float strand=grainAt(local*vec3(12.,.84,12.)).a-.5;
     c*=.94+.42*strand+.085*film-.14*pit;
     relief+=.054*strand+.012*film;gloss=.13;
   }else if(kind==14.){
     vec3 bundle=local+.061*warp(local*1.32);
     float fiber=grainAt(bundle*vec3(17.,.98,17.)).a-.5;
     float filament=grainAt(bundle*vec3(41.,2.35,41.)).r-.5;
     float split=1.-smoothstep(.044,.19,grainAt(bundle*vec3(8.,.61,8.)).g+.091*filament);
     c*=.96+.51*fiber+.32*filament+.119*film-.21*split;
     relief+=.047*fiber-.023*split;
     relief+=.023*fiber+.009*filament;gloss=.085;diffusion=.21;
   }else if(kind==13.){
     float wet=grainAt(local*vec3(2.3,.71,2.3)).a-.5;
     c*=1.+.24*wet+.21*film-.22*smoothstep(.73,1.,edge);
     float membrane=smoothstep(.76,.98,edge+.05*wet);
     c+=vec3(.151,.052,.037)*membrane;
     relief+=.027*wet+.014*film-.025*membrane;gloss=.88;diffusion=.44;
   }else if(kind==9.){
     // The stone has coarse, dry grain and deep grooves.
     float wood=grainAt(local*vec3(2.3,.56,2.3)).a-.5;
     float grain=smoothstep(.59,.93,grainAt(local*vec3(1.7,2.45,1.7)+pulp*.074).a+.21*wood);
     float edgeShade=smoothstep(.84,1.08,edge+.06*wood);
     float seam=1.-smoothstep(.04,.15,grainAt(local*vec3(4.7,1.13,4.7)+.12*wood).g);
     c*=.98+.58*wood-.39*pit+.22*film-.27*grain-.23*edgeShade-.15*seam;
     relief-=.011*seam;
     relief+=.039*wood-.031*pit+.009*film+.016*grain;gloss=.13;
   }else if(kind==6.||kind==10.){
     float fiber=grainAt(local*vec3(3.7,.5,3.7)).a-.5;
     float margin=smoothstep(.7,1.,edge+.05*pulp);
     c*=1.+.28*fiber+.11*film-.24*margin;
     c.g*=1.-.07*margin;
     relief+=.017*fiber+.007*film;gloss=.36;
   }
   if(pome&&kind!=6.)gloss*=smoothstep(.99,1.15,wall);
   return lightSection(c,slopeOf(relief)*(.09+.91*swell),gloss,diffusion);
 }
`
