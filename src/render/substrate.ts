import * as T from 'three'
import {randomSource,smooth,type Model,type Specimen} from '../engine/index.js'
import {cutGround} from './rootWindow.js'
import {tidalWater} from './tide.js'
import type {ReplayScene} from './dispersal.js'

// All coordinates here are fractions of the bed width. The tree, its
// seed and the dispersal trajectory keep their original metre coordinates.
export function plantingBed(model:Model,compact:boolean,grain:T.DataTexture,depth:number,budDepth:T.IUniform<number>){
  const group=new T.Group()
  const p=model.species,biome=p.origin.biome,rng=randomSource(model.seed+711*p.count)
  const dry=['dry','island','eucalypt'].includes(biome)
  const beach=biome==='beach',tidal=biome==='tidal'
  const wet=tidal||biome==='river'||biome==='rainforest'
  const scree=biome==='montane'||biome==='boreal'
  const warm=dry||beach
  const seed=rng()*6.28
  const {sin,cos,PI}=Math
  // Low groundcover along the camera's arc from soil to sapling. Keep
  // the planting fixed so a scrub or orbit never makes scenery pop in.
  function clearance(x:number,z:number){
    const r=Math.hypot(x,z)
    const facing=(.435*x+.9*z)/Math.max(.001,r)
    // Root playback starts on the other side of the bud before orbiting
    // into the usual close-up. Keep the whole arc clear of tall fronds.
    const opening=p.rootOrigin||p.origin.route==='sucker'?(-.39*x+.92*z)/Math.max(.001,r):facing
    return smooth((Math.max(facing,opening)-.69)/.21)
  }
  function height(x:number,z:number){
    // Leave a continuous, level landing patch around the seed.
    const clear=smooth((Math.hypot(x,z)-.085)/.126)
    const bank=.5+.24*sin(13*x+7*z+seed)+.17*cos(21*z-14*x)+.09*cos(43*z+25*x)
    return clear*(.002+bank**2*(tidal?.028:warm?.04:.065))*(.68-.6*z)*(1-.67*clearance(x,z))
  }
  // Local occlusion and the damp halo around each cushion are fixed in
  // bed coordinates. Bake them once instead of sampling a second shadow map.
  const n=128,coverage=new Uint8Array(n*n*2)
  const contact=new T.DataTexture(coverage,n,n,T.RGFormat)
  contact.magFilter=contact.minFilter=T.LinearFilter
  function footprint(x:number,z:number,r:number,moss:boolean){
    const a=(x+.5)*n,b=(z+.5)*n,radius=1.63*r*n
    for(let j=Math.max(0,Math.floor(b-radius));j<Math.min(n,b+radius);j++){
      for(let i=Math.max(0,Math.floor(a-radius));i<Math.min(n,a+radius);i++){
        const f=Math.max(0,1-((i-a)**2+(j-b)**2)/(radius*radius)),k=(j*n+i)*2
        coverage[k]=Math.min(255,coverage[k]+f*f*268)
        if(moss)coverage[k+1]=Math.min(255,coverage[k+1]+f*150)
      }
    }
  }
  const shadow={value:new T.Vector4(0,0,1,0)},size={value:1}
  function surface(kind:'soil'|'stone'|'moss',paint:string){
    const mat=new T.MeshLambertMaterial({color:paint})
    mat.customProgramCacheKey=()=>'treely-bed-'+kind
    mat.onBeforeCompile=s=>{
      s.uniforms.grains={value:grain};s.uniforms.contacts={value:contact};s.uniforms.contact=shadow;s.uniforms.bedWidth=size
      s.vertexShader='varying vec3 bedPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          bedPoint=(instanceMatrix*vec4(position,1.)).xyz;
        #else
          bedPoint=position;
        #endif`)
      s.fragmentShader=`
        varying vec3 bedPoint;
        uniform sampler2D grains,contacts;
        uniform vec4 contact;
        uniform float bedWidth;
        float grit(vec2 p){return texture2D(grains,p/256.,-.56).r;}
        `+s.fragmentShader.replace('#include <color_fragment>',`
          #include <color_fragment>
          vec2 st=bedPoint.xz+bedPoint.y*vec2(.82,-.41);
          vec2 crossGrain=bedPoint.zy+bedPoint.x*vec2(-.56,1.1);
          if(max(abs(bedPoint.x),abs(bedPoint.z))>.49999){
            st=vec2(abs(bedPoint.x)>.49999?bedPoint.z:bedPoint.x,bedPoint.y);
            crossGrain=st.yx;
          }
          float g=grit(st*172.)-.5,coarse=grit(crossGrain*58.)-.5;
          float fine=grit(crossGrain*736.)+grit(st*939.)-1.;
          vec2 zone=texture2D(contacts,bedPoint.xz+.5).rg;
          `+(kind==='soil'?`
          float top=smoothstep(-.036,.001,bedPoint.y+g*.021+coarse*.038);
          vec3 compost=vec3(.013,.007,.004);
          float layer=bedPoint.y+.014*coarse+.006*g;
          compost*=.62+.46*smoothstep(-.09,-.036,layer);
          float mineral=smoothstep(.76,.94,g+.5+.31*coarse);
          compost+=vec3(.071,.054,.038)*mineral;
          vec2 surface=bedPoint.xz*bedWidth;
          float grain=mix(grit(st*431.),grit(surface*1782.),top)-.5;
          diffuseColor.rgb=mix(compost,diffuseColor.rgb,top);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.042,.059,.011),top*zone.y*.84);
          diffuseColor.rgb*=max(.13,.89+.72*coarse+.89*g+.94*fine+.78*grain);
          diffuseColor.rgb*=1.-top*zone.x*.87;
          diffuseColor.rgb+=vec3(.042,.035,.029)*smoothstep(.45,.62,grain+fine*.61)*(1.-top);
          diffuseColor.rgb*=.47+.53*smoothstep(.0,.139,length(bedPoint.xz));
          vec2 offset=(surface-contact.xy)/max(.00001,contact.z);
          diffuseColor.rgb*=1.-.83*contact.w*exp(-dot(offset,offset));
          `:kind==='stone'?`
          float strata=smoothstep(.88,1.,sin(st.y*198.+st.x*72.+coarse*3.+g*.5));
          diffuseColor.rgb*=max(.17,.71+coarse*.42+g*.53+fine*.69+strata*.13);
          diffuseColor.rgb*=.24+.76*smoothstep(.0,.085,bedPoint.y);
          `:`
          float sun=smoothstep(.46,.83,grit(st*684.)+.15*coarse+.7*fine);
          diffuseColor.rgb*=max(.16,.65+.43*coarse+.42*g+fine*.94+.45*sun);
          diffuseColor.rgb+=vec3(.014,.016,.003)*sun;
          diffuseColor.rgb*=.21+.79*smoothstep(.0,.079,bedPoint.y);
          `))
    }
    if(p.rootOrigin||p.origin.route==='sucker')cutGround(mat,budDepth)
    return mat
  }
  const earth=surface('soil',beach?'#bca17a':dry?'#937258':tidal?'#3b3530':'#403223')
  const slab=new T.BoxGeometry(1,depth,1,48,1,48).translate(0,-depth/2,0)
  const a=slab.getAttribute('position')
  for(let i=0;i<a.count;i++)if(a.getY(i)>-depth/2)a.setY(i,height(a.getX(i),a.getZ(i)))
  slab.computeVertexNormals()
  const dirt=new T.Mesh(slab,earth)
  dirt.receiveShadow=true
  group.add(dirt)
  const stamp=new T.Object3D(),color=new T.Color()
  // Varied angular stones, cushions and gravel each use one instanced draw.
  function batch(moss:boolean,n:number,detail:number){
    const geo=new T.IcosahedronGeometry(1,detail)
    const pos=geo.getAttribute('position')
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
      const r=1+(.125*sin(4*x+5*y+2*z)+.087*cos(7*z+3*y)+.06*sin(14*y-7*x))*(moss?.6:1)
      pos.setXYZ(i,x*r,y*r,z*r)
    }
    if(!moss)geo.computeVertexNormals()
    const mesh=new T.InstancedMesh(geo,surface(moss?'moss':'stone','#ffffff'),n)
    mesh.castShadow=detail>0;mesh.receiveShadow=true;group.add(mesh)
    mesh.count=0
    return (x:number,z:number,r:number,h:number,tint:string,value:number)=>{
      const scale=1-clearance(x,z)*Math.max(0,1-.081*Math.hypot(x,z)/h)
      h*=scale;r*=Math.sqrt(scale)
      if(detail)footprint(x,z,r,moss)
      const k=mesh.count++
      stamp.position.set(x,height(x,z)-h*.08,z)
      stamp.rotation.set((rng()-.5)*.47,rng()*PI,(rng()-.5)*.4)
      stamp.scale.set(r,h,r*(.56+.45*rng()));stamp.updateMatrix()
      mesh.setMatrixAt(k,stamp.matrix)
      mesh.setColorAt(k,color.set(tint).multiplyScalar(value))
    }
  }
  const count=compact?92:154,stones=batch(false,count,1)
  const pads=warm?28:compact?108:168,moss=batch(true,pads,compact?1:2)
  const gravel=compact?310:580,pebble=batch(false,gravel,0)
  const stoneTones=warm?['#ae825e','#c19d78','#745748']:scree?['#737776','#454848','#898581']:['#6c685d','#92836e','#464440']
  const mossTones=warm?['#847742','#745934','#625d38']:wet?['#354c24','#526b27','#304628']:['#455821','#64712b','#3b4c1b']
  const anchors=Array.from({length:14},(_,i)=>{
    const angle=i*2.4+seed,r=.25+rng()*.157
    return [r*cos(angle),r*sin(angle)]
  })
  function site(i:number,scatter:number){
    const [x,z]=anchors[i%anchors.length],dx=x+scatter*(rng()-.5),dz=z+scatter*(rng()-.5)
    const limit=(a:number)=>Math.max(-.445,Math.min(.445,a))
    const push=Math.max(1,.14/Math.max(.001,Math.hypot(dx,dz)))
    return [limit(dx*push),limit(dz*push)]
  }
  for(let i=0;i<count;i++){
    const [x,z]=site(i,.19)
    const r=Math.min(.495-Math.max(Math.abs(x),Math.abs(z)),i<8?.049+.033*rng():.012+.043*rng()**3)
    stones(x,z,r,r*(i<8?.82+.64*rng():.32+.52*rng()),stoneTones[i%3],.64+.92*rng())
  }
  for(let i=0;i<pads;i++){
    const [x,z]=site(i,.34)
    const r=Math.min(.5-Math.max(Math.abs(x),Math.abs(z)),.018+.071*rng()**2)
    moss(x,z,r,r*(.21+.23*rng()),mossTones[i%3],.55+.77*rng())
  }
  for(let i=0;i<gravel;i++){
    const x=(rng()-.5)*.965,z=(rng()-.5)*.965
    const r=(.002+.014*rng()**3)*smooth((Math.hypot(x,z)-.07)/.06)
    if(r>.001)pebble(x,z,r,r*(.5+.48*rng()),stoneTones[i%3],.44+1.23*rng())
  }

  // Small clumps of grass or fern fronds around the rock outcrops.
  const vertices:number[]=[],colors:number[]=[],faces:number[]=[]
  function ribbon(x:number,y:number,z:number,bearing:number,length:number,rise:number,half:number){
    const k=vertices.length/3,dx=cos(bearing),dz=sin(bearing)
    for(let j=0;j<5;j++){
      const t=j*.25,w=half*(.014+sin(PI*t)**.7)
      const l=length*t*(.49+.51*t),b=y+rise*(1.71*t-.71*t*t)
      for(const sign of [-1,1]){
        vertices.push(x+l*dx-sign*dz*w,b+sign*w*.28,z+l*dz+sign*dx*w)
        const sun=.36+.86*t+sign*.064
        colors.push(color.r*sun,color.g*sun,color.b*sun)
      }
      if(j){const n=k+2*j;faces.push(n-2,n-1,n,n,n-1,n+1)}
    }
  }
  const patches=warm?17:wet?35:24
  for(let i=0;i<patches;i++){
    const [x,z]=site(i,.24),y=height(x,z),fern=!warm&&i<8
    const span=(.036+rng()*.051)*(wet?1.25:1)*(1-.88*clearance(x,z))
    for(let j=0;j<(fern?6:15);j++){
      const a=j*2.4+i,h=span*(.48+.64*rng()),l=span*(.23+.42*rng())
      color.set(warm?'#b0974d':j%2?'#7d9839':'#54752b').multiplyScalar(.55+.7*rng())
      ribbon(x,y,z,a,l,h,fern?.0011:warm?.0028:.0043)
      if(fern)for(let k=1;k<8;k++)for(const sign of [-1,1]){
        const t=k/8,d=l*t*(.49+.51*t)
        ribbon(x+d*cos(a),y+h*(1.71*t-.71*t*t),z+d*sin(a),a+sign*1.03,(1-t*.75)*span*.26,.009,.0035)
      }
    }
  }
  const blades=new T.BufferGeometry()
  blades.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  blades.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  blades.setIndex(faces);blades.computeVertexNormals()
  const undergrowth=new T.Mesh(blades,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  undergrowth.receiveShadow=true;group.add(undergrowth)
  const water=tidal?pool(grain):undefined
  if(water)group.add(water.mesh)
  contact.needsUpdate=true
  return {group,dispose(){contact.dispose()},update(s:Specimen,time:number,transition?:ReplayScene){
    size.value=group.parent!.scale.x
    if(transition)shadow.value.copy(transition.fruitShadow)
    else shadow.value.w=0
    water?.update(s,time,size.value,transition)
  }}
}

// A shallow mangrove pool picks up the studio light. The water line and
// rings are in metres, with the same contact clock as the outdoor tide.
function pool(grain:T.DataTexture){
  const clock={value:0},foot={value:0},impact={value:0},floating={value:0},coverage={value:0}
  const mat=new T.ShaderMaterial({
    uniforms:{grains:{value:grain},clock,foot,impact,floating,coverage},transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 point;
      void main(){
        point=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
      }`,
    fragmentShader:`
      varying vec3 point;
      uniform sampler2D grains;
      uniform float clock,foot,impact,floating,coverage;
      void main(){
        vec2 p=point.xz,delta=p-vec2(foot,0.);
        float r=length(delta),wave=r-.24*(1.-impact);
        float ring=floating*.032*cos(r*135.-clock*4.)*exp(-r*5.);
        ring+=impact*.14*sin(wave*154.)*exp(-abs(wave)*23.);
        vec2 drift=vec2(.35,-.56)*clock;
        vec2 uv=p*vec2(10.,29.)/256.;
        float a=texture2D(grains,uv+drift/256.).r-.5;
        float b=texture2D(grains,uv*3.4-drift/128.).r-.5;
        vec2 slope=vec2(a*.063+b*.023,b*.029-a*.084)+ring*delta/max(.001,r);
        vec3 n=normalize(vec3(slope.x,1.,slope.y)),eye=normalize(cameraPosition-point);
        float grazing=pow(1.-clamp(dot(n,eye),0.,1.),3.);
        float softbox=exp(-62.*pow(abs(reflect(-eye,n).y-.23),2.));
        vec3 water=mix(vec3(.007,.056,.055),vec3(.075,.14,.159),grazing);
        water+=vec3(.38,.46,.5)*softbox*(.09+.4*grazing);
        water*=1.-.43*floating*exp(-r*22.);
        gl_FragColor=vec4(water,coverage*(.48+.45*grazing));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat)
  mesh.name='Tidal surface'
  mesh.renderOrder=2
  return {mesh,update(s:Specimen,time:number,width:number,transition?:ReplayScene){
    const level=tidalWater(s,transition)
    mesh.visible=level.coverage>0
    if(!mesh.visible)return
    coverage.value=level.coverage
    mesh.position.y=level.depth/width
    const seed=transition?.seed.seedling??s.seedling
    clock.value=time;foot.value=seed.drift-.5*seed.length*Math.cos(seed.pitch)
    impact.value=transition?.impact??0;floating.value=transition?.floating??(seed.visible?1:0)
  }}
}
