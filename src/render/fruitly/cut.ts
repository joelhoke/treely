import * as T from 'three'
import {fibrous,fray,trimFibers} from './fibers.js'
import {tissueGLSL} from './tissues.js'
export interface Cut {tilt:number;rotation:number;depth:number}
export type Tissue={mesh:T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;color:T.Color;layer:number;ellipsoid?:number}
const vec=()=>new T.Vector3()
export function direction(cut:Cut){
  const a=cut.tilt*Math.PI/180,b=cut.rotation*Math.PI/180
  return new T.Vector3(Math.sin(b)*Math.cos(a),Math.sin(a),Math.cos(a)*Math.cos(b))
}
// Consecutive triangles on the normalized skin and segment grids form
// short strips. Their bounds survive changes of scale, orientation and date.
// Only visit strips touched by the section. Small organs cost less to scan.
const stripSize=3*64
const strips=new WeakMap<T.BufferGeometry,T.Box3[]>()
function stripBounds(g:T.BufferGeometry){
  const index=g.index
  if(!index||index.count<stripSize*32)return
  const cached=strips.get(g)
  if(cached)return cached
  const p=g.getAttribute('position'),v=vec(),boxes:T.Box3[]=[]
  for(let i=0;i<index.count;i+=stripSize){
    const box=new T.Box3(),end=Math.min(i+stripSize,index.count)
    for(let j=i;j<end;j++)box.expandByPoint(v.fromBufferAttribute(p,index.getX(j)))
    boxes.push(box)
  }
  strips.set(g,boxes)
  return boxes
}
// A shallow cut through the shoulders can encircle the stem depression.
// Only a ring's parent determines whether it bounds solid tissue or a hole.
type Ring={loop:number[];contour:T.Vector2[];holes:Ring[];hole:boolean}
function contains(contour:T.Vector2[],point:T.Vector2){
  let inside=false
  for(let i=0,j=contour.length-1;i<contour.length;j=i++){
    const a=contour[j],b=contour[i]
    if((a.y>point.y)===(b.y>point.y))continue
    if(point.x<a.x+(point.y-a.y)*(b.x-a.x)/(b.y-a.y))inside=!inside
  }
  return inside
}
// Internal ovules, beans and kernels are transformed spheres. Intersect
// their analytic surface in local space, then transform that disk back to
// the cut. External parts still use their actual triangles for every swipe.
function sectionEllipse(mesh:T.Mesh,plane:T.Plane,radius:number){
  mesh.updateMatrix()
  const local=plane.clone().applyMatrix4(mesh.matrix.clone().invert())
  const d=local.constant,r2=radius*radius-d*d
  if(r2<=0)return null
  const z=local.normal
  const x=vec().crossVectors(z,Math.abs(z.y)<.8?vec().set(0,1,0):vec().set(1,0,0)).normalize()
  const y=vec().crossVectors(z,x)
  const m=new T.Matrix4().makeBasis(x,y,z).setPosition(z.clone().multiplyScalar(-d))
  return new T.CircleGeometry(Math.sqrt(r2),40).applyMatrix4(m.premultiply(mesh.matrix))
}
// Intersect the actual triangles. Join edges in plane coordinates, so a grazing cut
// can split the same tissue into multiple islands, e.g. the shoulders of an apple.
export function trace(mesh:T.Mesh,plane:T.Plane,meniscus=false){
  mesh.updateMatrix()
  const local=plane.clone().applyMatrix4(mesh.matrix.clone().invert())
  const g=mesh.geometry,p=g.getAttribute('position'),index=g.index
  // Many small units reuse one geometry. Eliminate the untouched ones
  // before allocating a contour or traversing any of their triangles.
  if(!g.boundingBox)g.computeBoundingBox()
  if(g.boundingBox&&!g.boundingBox.intersectsPlane(local))return null
  const boxes=stripBounds(g),count=index?.count??p.count
  const v=vec()
  // A small indexed surface reuses the same vertices for six triangles.
  // Larger meshes have strip culling and only touch a few rows.
  const distances=index&&!boxes?new Float32Array(p.count):undefined
  if(distances)for(let i=0;i<p.count;i++)distances[i]=local.distanceToPoint(v.fromBufferAttribute(p,i))
  const distance=(i:number)=>distances?distances[i]:Math.fround(local.distanceToPoint(v.fromBufferAttribute(p,i)))
  const basis=vec().crossVectors(plane.normal,Math.abs(plane.normal.y)<.8?vec().set(0,1,0):vec().set(1,0,0)).normalize()
  const up=vec().crossVectors(plane.normal,basis)
  const points:T.Vector3[]=[],links:Set<number>[]=[],keys=new Map<string,number>()
  const hit=(a:number,b:number)=>{
    if(a>b)[a,b]=[b,a]
    const d=distance(a),u=d/(d-distance(b))
    const q=vec().fromBufferAttribute(p,a).lerp(v.fromBufferAttribute(p,b),u).applyMatrix4(mesh.matrix)
    const key=Math.round(q.dot(basis)*1e4)+','+Math.round(q.dot(up)*1e4)
    let n=keys.get(key)
    if(n===undefined){n=points.length;points.push(q);links.push(new Set());keys.set(key,n)}
    return n
  }
  for(let start=0;start<count;start+=stripSize){
    if(boxes&&!boxes[start/stripSize].intersectsPlane(local))continue
    const end=Math.min(start+stripSize,count)
    for(let i=start;i<end;i+=3){
      const a=index?index.getX(i):i,b=index?index.getX(i+1):i+1,c=index?index.getX(i+2):i+2
      const A=distance(a)<0,B=distance(b)<0,C=distance(c)<0
      if(A===B&&A===C)continue
      const x=A!==B?hit(a,b):hit(a,c),y=B!==C?hit(b,c):hit(a,c)
      if(x!==y){links[x].add(y);links[y].add(x)}
    }
  }
  const rings:Ring[]=[]
  for(let start=0;start<points.length;start++){
    if(!links[start].size)continue
    const loop:number[]=[]
    let current=start
    do{
      loop.push(current)
      const next=links[current].values().next().value
      if(next===undefined)break
      links[current].delete(next);links[next].delete(current)
      current=next
    }while(current!==start)
    if(loop.length<3)continue
    const contour=loop.map(i=>new T.Vector2(points[i].dot(basis),points[i].dot(up)))
    rings.push({loop,contour,holes:[],hole:false})
  }
  if(rings.length>1){
    const area=(ring:Ring)=>Math.abs(T.ShapeUtils.area(ring.contour))
    rings.sort((a,b)=>area(b)-area(a))
    for(let i=1;i<rings.length;i++){
      const ring=rings[i]
      // Find the smallest enclosing ring. A ring inside a hole is solid again.
      for(let j=i-1;j>=0;j--){
        const parent=rings[j]
        if(!contains(parent.contour,ring.contour[0]))continue
        ring.hole=!parent.hole
        if(ring.hole)parent.holes.push(ring)
        break
      }
    }
  }
  const positions:number[]=[],uv:number[]=[],ix:number[]=[],rim:number[]=[]
  for(const ring of rings){
    if(ring.hole)continue
    const n=positions.length/3
    if(meniscus){
      // The swollen aril is convex. A fan gives the shader a continuous
      // radius from zero to its actual cut outline, including grazing cuts.
      // Keep every vertex on the blade, including the centre of the film.
      const center=vec()
      for(const i of ring.loop)center.add(points[i])
      center.divideScalar(ring.loop.length)
      positions.push(...center.toArray());rim.push(0,0,0)
      const d=vec()
      ring.loop.forEach((i,k)=>{
        positions.push(...points[i].toArray())
        rim.push(...d.subVectors(points[i],center).normalize().toArray())
        ix.push(n,n+1+k,n+1+(k+1)%ring.loop.length)
      })
      continue
    }
    const tris=T.ShapeUtils.triangulateShape(ring.contour,ring.holes.map(h=>h.contour))
    for(const tri of tris)ix.push(n+tri[0],n+tri[1],n+tri[2])
    for(const {loop,contour} of [ring,...ring.holes]){
      loop.forEach((i,k)=>{positions.push(...points[i].toArray());uv.push(contour[k].x/80+.5,contour[k].y/80+.5)})
    }
  }
  if(!ix.length)return null
  const result=new T.BufferGeometry()
  result.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  if(meniscus)result.setAttribute('rim',new T.Float32BufferAttribute(rim,3))
  else result.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  result.setIndex(ix);result.computeVertexNormals()
  return result
}
// Each instance is an ellipsoid in the head's mm coordinates. In unit-sphere
// space its exact section is a circle. Only tessellate the circles touched
// by this cut, with a single draw call per intersected batch.
export function intersectSacs(mesh:T.InstancedMesh,plane:T.Plane){
  const p=mesh.instanceMatrix.array,n=plane.normal
  const vertices:number[]=[],uv:number[]=[],indices:number[]=[],cells:number[]=[]
  const normal=vec(),center=vec(),u=vec(),v=vec(),ex=vec(),ey=vec()
  const sides=12
  function transform(w:T.Vector3,out:T.Vector3,j:number){
    out.set(
      p[j]*w.x+p[j+4]*w.y+p[j+8]*w.z,
      p[j+1]*w.x+p[j+5]*w.y+p[j+9]*w.z,
      p[j+2]*w.x+p[j+6]*w.y+p[j+10]*w.z)
  }
  for(let i=0;i<mesh.count;i++){
    const j=i*16
    normal.set(n.x*p[j]+n.y*p[j+1]+n.z*p[j+2],
      n.x*p[j+4]+n.y*p[j+5]+n.z*p[j+6],
      n.x*p[j+8]+n.y*p[j+9]+n.z*p[j+10])
    const d=plane.constant+n.x*p[j+12]+n.y*p[j+13]+n.z*p[j+14]
    const length2=normal.lengthSq()
    if(d*d>=length2)continue
    transform(normal,center,j)
    center.multiplyScalar(-d/length2)
    center.x+=p[j+12];center.y+=p[j+13];center.z+=p[j+14]
    const r=Math.sqrt(1-d*d/length2)
    normal.normalize()
    // Project the sac's long axis onto the section for stable grain.
    u.set(1,0,0)
    if(Math.abs(normal.x)>.999)u.set(0,1,0)
    u.addScaledVector(normal,-u.dot(normal)).normalize().multiplyScalar(r)
    v.crossVectors(normal,u)
    transform(u,ex,j);transform(v,ey,j)
    const first=vertices.length/3
    for(let k=0;k<sides;k++){
      const x=Math.cos(k*2*Math.PI/sides),y=Math.sin(k*2*Math.PI/sides)
      vertices.push(center.x+x*ex.x+y*ey.x,center.y+x*ex.y+y*ey.y,center.z+x*ex.z+y*ey.z)
      uv.push(x,y);cells.push(i,r)
      if(k>1)indices.push(first,first+k-1,first+k)
    }
  }
  if(!vertices.length)return null
  const result=new T.BufferGeometry()
  result.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  result.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  result.setAttribute('cell',new T.Float32BufferAttribute(cells,2))
  result.setIndex(indices)
  return result
}
// Sample the cut surface in the fruit's rest coordinates. The grain travels with
// the tissue when a section moves. The chamber walls and pips remain real meshes.
const vertexShader=`
 #include <clipping_planes_pars_vertex>
 varying vec3 point;
 #ifdef RUBY
   attribute vec3 rim;
   varying vec3 dome;
 #endif
 #ifdef DETAIL
   uniform vec3 planeNormal;
   varying vec3 viewPoint, faceNormal, radial;
 #endif
 #ifdef JUICE
   attribute vec2 cell;
   varying vec4 sac;
 #endif
 void main(){
   vec4 mvPosition=modelViewMatrix*vec4(position,1.);
   #include <clipping_planes_vertex>
   point=position;
   #ifdef RUBY
     dome=dot(rim,rim)>.5?normalize(normalMatrix*rim):vec3(0.);
   #endif
   #ifdef DETAIL
     faceNormal=normalMatrix*(-planeNormal);
     viewPoint=mvPosition.xyz*1000.;
     radial=mat3(modelViewMatrix)*position*1000.;
   #endif
   #ifdef JUICE
     sac=vec4(uv,cell);
   #endif
   gl_Position=projectionMatrix*mvPosition;
 }
`
const fragmentShader=`
 #include <clipping_planes_pars_fragment>
 #ifdef JUICE
   varying vec4 sac;
 #endif
 uniform vec3 tissue;
 uniform float kind, radius, halfHeight;
 #ifndef DETAIL
   uniform float phase;
 #endif
 uniform bool pome, citrus, hollow;
 uniform mat4 cavity[5];
 varying vec3 point;
 float hash(vec3 p){
   p=fract(p*.1031);
   p+=dot(p,p.zyx+31.32);
   return fract((p.x+p.y)*p.z);
 }
 float noise3(vec3 p){
   vec3 u=fract(p),i=floor(p);u=u*u*(3.-2.*u);
   return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),u.x),
                  mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),u.x),u.y),
              mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),u.x),
                  mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),u.x),u.y),u.z);
 }
 #ifdef DETAIL
   ${tissueGLSL}
 #endif
 void main(){
   #include <clipping_planes_fragment>
   float wall=2.;
   if(hollow&&kind!=6.){
     vec3 q=(cavity[0]*vec4(point,1.)).xyz;
     if(dot(q,q)<.244)discard;
   }
   if(pome&&kind!=6.){
     for(int i=0;i<5;i++){
       vec3 q=(cavity[i]*vec4(point,1.)).xyz;
       wall=min(wall,length(q)*2.);
       if(dot(q,q)<.244)discard;
     }
   }
   vec3 p=point/vec3(radius,halfHeight,radius);
   vec3 seed=vec3(phase);
   float r=length(p);
   float cloud=noise3(7.*p+seed)-.5;
   float mid=noise3(42.*p+seed)-.5;
   float grain=hash(floor(365.*p)+seed)-.5;
   #ifdef DETAIL
     grain*=.22;
   #endif
   float fine=noise3(p*147.+seed)-.5;
   vec3 c=tissue*(.93+.14*cloud+.12*mid+.12*grain+.20*fine);
   if(kind==1.||kind==2.){
     c*=1.-.25*smoothstep(.72,1.08,r+cloud*.06);
     #ifndef DETAIL
       c+=vec3(.10,.09,.06)*smoothstep(.24,.45,fine);
     #endif
     if(pome){
       float a=atan(p.z,p.x)+phase+cloud*.07;
       float xz=length(p.xz);
       float channels=abs(sin(5.*a))*28.+abs(xz-.51+.6*p.y*p.y+.048*mid)*19.;
       #ifndef DETAIL
         c*=1.-.30*exp(-channels);
       #endif
       c*=.88+.12*smoothstep(.06,.27,xz);
       c*=1.-.12*smoothstep(.83,1.,r);
     }
   }
   #ifndef DETAIL
   if(kind==3.){
     // Lightweight pigmentation for the branch view.
     float fiber=noise3(p*71.+seed);
     c*=.79+.27*mid+.21*(fiber-.5);
     c+=vec3(.19,.13,.035)*smoothstep(.72,.96,fiber+.24*fine);
   }
   #endif
   if(kind==5.||kind==11.){
     // Porous albedo just inside the peel and in the central axis.
     float pores=noise3(p*88.+.66*seed);
     float veins=noise3(p*vec3(146.,12.,146.)+seed);
     c*=.98+.16*mid-.22*smoothstep(.68,.93,pores+.15*grain);
     c+=vec3(.14,.113,.078)*smoothstep(.54,.87,veins);
   }
   if(kind==7.){
     float glands=noise3(p*58.+seed)+.11*mid;
     c*=.99-.31*smoothstep(.62,.79,glands);
     c+=vec3(.25,.103,.012)*smoothstep(.71,.84,glands);
   }
   if(kind==4.){
     float strand=noise3(p*vec3(117.,17.,117.)+seed);
     c*=.95+.17*(strand-.5);
     c+=vec3(.085,.065,.03)*smoothstep(.6,.85,strand);
   }
   #if defined(JUICE) && !defined(DETAIL)
     float a=hash(vec3(sac.z,phase,4.7));
     float crest=abs(sac.y+(1.-sac.x*sac.x)*.6*(a-.5)+.18*mid);
     float f=(1.-smoothstep(.52,1.,length(sac.xy)))*sac.w;
     c*=1.+f*(.035+.15*a+.19*(1.-smoothstep(.05,.47,crest)));
   #endif
   if(kind==6.)c*=.94+.35*cloud+.26*mid;
   if(pome&&kind!=6.)c*=.45+.55*smoothstep(.98,1.16,wall);
   #ifdef DETAIL
     c=sectionDetail(c,p,cloud,mid,fine,wall);
   #endif
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }
`
const tissueKinds:Record<string,number>={
  'Cup lining':14,'Pod lining':14,'Husk fiber':14,'Dry pulp':14,'Pulp fiber':14,'Stone fiber':14,Rag:14,
  Liquid:13,Mace:13,'Socket lining':9,'Seed separator':12,'Nut shell':9,Nut:9,'Hard wall':9,'Seed bed':12,'Pulp chamber':5,
  'Seed scar':10,
  Floss:14,'Blue aril':13,'Exposed seed':9,'Chamber wall':9,'Follicle lip':9,'Bract pair':9,
  'Cone axis':9,'Cone scale':9,Valve:9,Cup:9,'Cup scale':9,Spine:9,'Fruit wall':12,'Seed coat lining':9,
  'Floret pulp':1,Aril:13,Pulp:13,Bean:10,Cotyledon:10,'Inner flower':6,Achene:6,'Scale seed':10,
  Endosperm:10,Embryo:10,Partition:12,'Fruit unit':9,Locule:9,Propagule:12,Wing:12,Placenta:1,
  Flesh:1,Core:2,Segment:3,'Navel segment':3,
  'Segment membrane':4,'Navel membrane':4,
  Pith:5,'Navel pith':5,'Citrus axis':11,'Navel axis':11,Rind:7,
  'Juice sacs':3,'Navel juice sacs':3,
  Skin:8,Endocarp:9,'Seed coat':9,'Seed chamber':9,
  Kernel:10,'Orange seed':10,'Orange kernel':10,'Citrus seed':10,'Citrus kernel':10,'Core column':10,
}
type Detail={cells:T.Data3DTexture;halfHeight:number;swell:number;stain?:number;pomegranate?:boolean;pinkNavel?:boolean;pawpaw?:boolean}
export function section(head:T.Group,all:Tissue[],radius:number,phase:number,cuts:readonly Cut[],detail?:Detail){
  // The exterior is clipped by every plane. Each section fills one plane
  // and is itself clipped by the others, including faces from earlier cuts.
  const local=cuts.map(()=>new T.Plane()),world=local.map(p=>p.clone())
  const trim:(()=>void)[]=[]
  head.traverse(o=>{
    if(!(o instanceof T.Mesh))return
    o.material.clippingPlanes=world
    const update=trimFibers(o,local)
    if(update)trim.push(update)
  })
  const cavities=all.filter(t=>t.mesh.name==='Chamber cavity').map(({mesh})=>{
    mesh.updateMatrix()
    return mesh.matrix.clone().invert()
  })
  const layers=local.map((plane,i)=>sectionFace(head,all,radius,phase,cavities,plane,world.filter((_,j)=>j!==i),detail))
  const fuzzy=detail&&all.some(t=>fibrous.has(t.mesh.name))
  const tips=new Map<number,T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>>()
  function move(next:Cut|readonly Cut[]){
    if('depth' in next)layers[layers.length-1].move(next)
    else next.forEach((cut,i)=>layers[i].move(cut))
    for(const update of trim)update()
    if(fuzzy)layers.forEach(({faces},i)=>{
      const old=tips.get(i)
      // Section meshes can leave and re-enter the cut. Recover anatomical
      // order so a depth round trip emits the same strand buffer.
      const patches=all.filter(t=>faces.has(t)).map(t=>({mesh:t.mesh,layer:t.layer,geometry:faces.get(t)!.geometry}))
      const g=fray(patches,local[i],local.filter((_,j)=>i!==j),radius,phase)
      if(old){
        old.geometry.dispose()
        if(g)old.geometry=g
        else{old.removeFromParent();old.material.dispose();tips.delete(i)}
      }else if(g){
        const tipsMesh=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,
          roughness:.83,clippingPlanes:world.filter((_,j)=>j!==i)}))
        tipsMesh.name='Cut fibers';tipsMesh.renderOrder=40
        head.add(tipsMesh);tips.set(i,tipsMesh)
      }
    })
  }
  function update(){
    head.updateWorldMatrix(true,false)
    local.forEach((plane,i)=>world[i].copy(plane).applyMatrix4(head.matrixWorld))
  }
  move(cuts)
  return {move,update}
}
function sectionFace(head:T.Group,all:Tissue[],radius:number,phase:number,cavities:T.Matrix4[],
    plane:T.Plane,others:T.Plane[],detail?:Detail){
  const light=detail?{...T.UniformsUtils.clone(T.UniformsLib.lights),cells:{value:detail.cells},
    planeNormal:{value:plane.normal},swell:{value:detail.swell},stain:{value:detail.stain??0}}:{}
  const hollowLayer=all.find(t=>t.mesh.name==='Chamber cavity')?.layer??0
  const uniforms={...light,citrus:{value:all.some(t=>t.mesh.name==='Pith')},
    radius:{value:radius},halfHeight:{value:detail?.halfHeight??radius},
    phase:{value:phase},pome:{value:cavities.length===5},
    cavity:{value:Array.from({length:5},(_,i)=>cavities[i]??new T.Matrix4())}}
  // Reuse the specimen, its materials and clipping plane throughout a sweep.
  // Only the contours intersected by the moving plane need fresh triangles.
  const faces=new Map<Tissue,T.Mesh<T.BufferGeometry,T.ShaderMaterial>>()
  let last:Cut|undefined
  return {faces,move(cut:Cut){
    if(last===cut)return
    last=cut
    plane.normal.copy(direction(cut)).negate()
    plane.constant=cut.depth*radius+.00037
    for(const [index,tissue] of all.entries()){
      const {mesh,color,layer}=tissue
      if(mesh.name==='Chamber cavity')continue
      const juice=mesh instanceof T.InstancedMesh
      const ruby=detail?.pomegranate&&mesh.name==='Aril'
      // A seed is usually well clear of the blade. Reject it in the
      // head's frame before inverting hundreds of individual transforms.
      const span=tissue.ellipsoid??(ruby?.72:0)
      const clear=span&&Math.abs(plane.distanceToPoint(mesh.position))>=span*Math.max(mesh.scale.x,mesh.scale.y,mesh.scale.z)
      const slice=clear?null:juice?intersectSacs(mesh,plane):tissue.ellipsoid?
        sectionEllipse(mesh,plane,tissue.ellipsoid):trace(mesh,plane,ruby)
      const old=faces.get(tissue)
      if(old){
        old.geometry.dispose()
        if(slice)old.geometry=slice
        else{old.removeFromParent();old.material.dispose();faces.delete(tissue)}
      }else if(slice){
        const kind=tissueKinds[mesh.name]??(layer===6?6:0)
        const m=new T.ShaderMaterial({defines:{...(juice?{JUICE:1}:{}),...(detail?{DETAIL:1}:{}),
          ...(detail?.pinkNavel?{PINK_NAVEL:1}:detail?.pawpaw?{PAWPAW:1}:{}),
          ...(ruby?{RUBY:1}:detail?.pomegranate?{POMEGRANATE:1}:{})},
          lights:!!detail,vertexShader,fragmentShader,clipping:true,clippingPlanes:others,
          uniforms:{...uniforms,hollow:{value:cavities.length===1&&layer<hollowLayer},tissue:{value:color},kind:{value:kind},
            ...(detail?{toTissue:{value:juice?mesh.userData.segmentSpace:mesh.matrix.clone().invert()}}:{})},
          // Interior faces are coplanar. Write the silhouette once, then
          // composite tissues in anatomical order without a depth race.
          depthWrite:layer===0||mesh.name==='Pedicel'||mesh.name==='Stalk scar'||mesh.name==='Leaf',side:T.DoubleSide,
          polygonOffset:true,polygonOffsetUnits:layer===0?-2:-12,polygonOffsetFactor:0})
        const face=new T.Mesh(slice,m)
        face.name=mesh.name+' · section'
        // Nested plate edges and overlapping scales can share a layer.
        // Tie-break by anatomical order, regardless of when the moving
        // blade created each face or whether it has since been rebuilt.
        face.renderOrder=20+layer+index/all.length
        head.add(face);faces.set(tissue,face)
      }
    }
  }}
}
