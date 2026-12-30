import {BufferAttribute,Vector3 as V,type BufferGeometry} from 'three'
import {clamp,mix,smooth,type Branch,type Model} from '../engine/index.js'
import {barkField,grain,profiles,warp,type Skin} from './barkField.js'
import {joinBranch,sides,type Timber} from './junction.js'

// Extra rings are appended, leaving original growth nodes (in particular
// the two rings shared with the emerging shoot) at their offsets.
function subdivide(g:Timber,b:Branch,parent:Branch|undefined,pitch:number){
  const {pos,meta,uv,normal}=g,N=sides(b,g.stemSides),start=g.starts[b.id]
  const rows:number[][]=[],rings=[start]
  const R=parent?.radius[b.site]??0,r=b.radius[0],main=b.order===1
  let length=0
  for(let j=1;j<b.path.length;j++){
    const a=start+(j-1)*(N+1),z=a+N+1
    const step=uv[2*z+1]-uv[2*a+1]
    const collar=parent&&length<(main?2:1.3)*R+1.3*r?
      clamp(Math.ceil(step/(r*(main?.26:.65))),1,main?10:5):1
    const t=(j-1)/b.path.length
    const amount=smooth(b.radius[j-1]/(r*.32))*(1-.65*smooth((t-.36)/.39))
    const count=Math.max(collar,clamp(Math.ceil(step/pitch*amount),1,parent?3:11))
    const row=[a]
    for(let k=1;k<count;k++){
      const t=k/count
      row.push(pos.length/3)
      rings.push(pos.length/3)
      for(let i=0;i<=N;i++){
        for(let c=0;c<3;c++){
          pos.push(mix(pos[3*(a+i)+c],pos[3*(z+i)+c],t))
          normal.push(mix(normal[3*(a+i)+c],normal[3*(z+i)+c],t))
        }
        uv.push(i/N,length+step*t)
        meta.push(b.offset+j-1+t,b.id,b.order,0)
      }
    }
    rows.push(row)
    rings.push(z);length+=step
  }
  g.rows.set(b.id,rows)
  return rings
}

// Split triangles on the outer-bark contour. Each crossing is shared by
// adjacent faces. It has a top and bottom at the same growth coordinate,
// with a separate pair of vertices for the sharp, shaded cut edge.
function peelingFaces(g:Timber,rings:number[],N:number){
  const {pos,normal,meta,uv,indices,layers}=g
  const cuts=new Map<number,number>(),stride=pos.length/3,ends=new Set(rings.map(i=>i+N))
  function cut(a:number,b:number){
    const key=Math.min(a,b)*stride+Math.max(a,b)
    const prior=cuts.get(key)
    if(prior!==undefined)return prior
    const start=pos.length/3
    cuts.set(key,start)
    if(ends.has(a)&&ends.has(b)){
      const left=cuts.get(key-N*(stride+1))!
      for(let i=0;i<4;i++)g.seams.push(left+i,start+i)
    }
    const A=layers[a],B=layers[b]
    const t=clamp(A.mask/(A.mask-B.mask),.025,.975)
    const height=mix(A.height,B.height,t),lip=mix(A.lip,B.lip,t)
    const delay=mix(A.delay,B.delay,t)
    for(let i=0;i<4;i++){
      const high=i%2===1
      const base=high===(A.mask>0)?A:B
      const light=i>=2?.46:high?.91:1.04
      layers[start+i]={height:height+lip*(high?1:-.12),delay,
        r:clamp(light*base.r),g:clamp(light*base.g),b:clamp(light*base.b),mask:0,lip:0}
      for(let c=0;c<3;c++){
        pos.push(mix(pos[3*a+c],pos[3*b+c],t))
        normal.push(mix(normal[3*a+c],normal[3*b+c],t))
      }
      uv.push(mix(uv[2*a],uv[2*b],t),mix(uv[2*a+1],uv[2*b+1],t))
      meta.push(mix(meta[4*a],meta[4*b],t),meta[4*a+1],meta[4*a+2],0)
    }
    return start
  }
  return (i:number,j:number,k:number)=>{
    const a=layers[i].mask>0,b=layers[j].mask>0,c=layers[k].mask>0
    if(a===b&&b===c){indices.push(i,j,k);return}
    if(a===b)[i,j,k]=[k,i,j]
    else if(a===c)[i,j,k]=[j,k,i]
    const side=Number(layers[i].mask>0)
    const p=cut(i,j),q=cut(i,k)
    const x=p+side,y=q+side,h=p+1-side,l=q+1-side
    indices.push(i,x,y,h,j,k,h,k,l,y+2,x+2,h+2,y+2,h+2,l+2)
  }
}

export function coverAxis(g:Timber,m:Model,b:Branch,grainMap:ReturnType<typeof grain>,detail:boolean){
  const {indices,meta,uv,layers}=g
  const firstFace=indices.length
  const p=profiles[m.species.form],N=sides(b,g.stemSides)
  const parent=b.kind==='branch'?m.axes[b.parent]:undefined
  const peel=['mosaic','paper','ribbon'].includes(p.structure)
  const knee=b.kind==='root'&&b.site===0&&m.species.form==='bruguieraGymnorhiza'
  const pitch=!detail||b.kind==='root'||p.structure==='smooth'?Infinity:Math.max(parent?.31:.042,
    Math.min(p.structure==='fibrous'?.44:Infinity,p.width*p.aspect/(peel?6:4)))
  const rings=subdivide(g,b,parent,pitch),sample=barkField(m,b,grainMap)
  const unroll=detail&&peel&&b.kind!=='root'?peelingFaces(g,rings,N):undefined
  const verticalWarp=p.structure==='rings'||p.structure==='paper'?.128:1
  const limit=parent?3.8*parent.radius[b.site]:0
  for(let row=0;row<rings.length;row++){
    const a=rings[row],s=meta[a*4]-b.offset,j=Math.floor(s),t=s-j,z=Math.min(j+1,b.path.length-1)
    const length=uv[2*a+1],radius=mix(b.radius[j],b.radius[z],t)
    const y=mix(b.path[j][1],b.path[z][1],t)/m.species.height
    const bud=mix(b.buds[j],b.buds[z],t)
    // Keep a continuous, unsplit ring between a peeling patch and a fork
    // or narrow tip. No cut may end part way along an unsplit edge.
    const split=unroll&&(!parent||length>limit)&&radius>(parent?.116:.052)
    if(detail)g.seams.push(a,a+N)
    for(let i=0;i<=N;i++){
      const [u,v]=warp(grainMap,i/N,length/grainMap.scale,verticalWarp)
      uv[2*(a+i)]=u;uv[2*(a+i)+1]=v
      if(detail){
        const s=sample(i/N,length,y,radius,bud)
        if(knee){
          // Irregular cork ridges darken where the knee enters wet mud.
          const angle=2*Math.PI*i/N
          const wrinkle=Math.sin(5*angle+18*length)*Math.sin(7*angle-14*length)
          const grain=.78+.52*wrinkle+.22*Math.cos(angle*8+33*length)
          const sediment=1-smooth((y*m.species.height+.046*wrinkle-.011)/.122)
          const light=clamp(grain,.13,1)
          const cork=.14*smooth((grain-.92)*2.6)
          s.height=clamp(s.height+.112*wrinkle,-.125,.125)
          s.r=mix(.21*light+cork,.94*light,sediment)
          s.g=mix(.17*light+cork,.84*light,sediment)
          s.b=mix(.165*light+cork,.68*light,sediment)
        }
        if(parent&&length<limit){
          s.height*=smooth((length/limit-.25)/.72)
          s.lip=0
        }
        if(!split){s.mask=1;s.lip=0}
        layers[a+i]=s
      }
    }
    // Horizontal foot rims close at the mud surface, including the
    // underside when lifted out for inspection and portable export.
    if(knee&&b.path[j][1]<=0){
      const up=b.path[j+1]?.[1]>0,down=b.path[j-1]?.[1]>0
      if(up||down)for(let i=2;i<N;i++)indices.push(a,a+i-(up?0:1),a+i-(up?1:0))
    }
    if(!row)continue
    // The buried part is still a continuous, growing axis in the model.
    // Omit only the runs beneath the bed from isolated renders and GLBs.
    if(knee&&b.path[j][1]<=0&&b.path[j-1][1]<=0)continue
    const prior=rings[row-1]
    const contour=unroll&&(split||layers[prior].lip>0)
    for(let i=1;i<=N;i++){
      const h=prior+i,l=a+i
      if(contour){unroll(h-1,h,l);unroll(h-1,l,l-1)}
      else indices.push(h-1,h,l,h-1,l,l-1)
    }
  }
  if(parent)joinBranch(g,b,parent,rings)
  if(detail)g.relief.push({start:g.starts[b.id],end:g.pos.length/3,firstFace,lastFace:indices.length})
}

// Area-weighted normals in metres. The live vertex positions are radial
// offsets in units of node radius, so computing normals on those directly
// would give incorrect slopes. Average duplicate samples at the wrap.
export function packBark(geometry:BufferGeometry,g:Timber,m:Model){
  const {pos,meta,normal,indices,layers,relief}=g,count=pos.length/3
  const shape=new BufferAttribute(new Int16Array(count*4),4,true)
  const tint=new BufferAttribute(new Uint8Array(count*4).fill(255),4,true)
  // Most vertices belong to small twigs. Skip their indices and avoid
  // allocating normal accumulation buffers for the fine crown.
  const end=relief.at(-1)?.end??0
  const points=new Float32Array(3*end),normals=new Float32Array(3*end)
  const a=new V(),b=new V(),v=new V()
  for(const i of g.tintedRims){
    const s=layers[i]
    tint.setXYZW(i,s.r,s.g,s.b,s.delay)
    v.fromArray(normal,3*i).normalize()
    shape.setXYZW(i,v.x,v.y,v.z,0)
  }
  for(const range of relief)for(let i=range.start;i<range.end;i++){
    const s=layers[i]
    const axis=m.axes[meta[4*i+1]],k=meta[4*i]-axis.offset,j=Math.floor(k),z=Math.min(j+1,axis.path.length-1)
    a.set(...axis.path[j]).lerp(b.set(...axis.path[z]),k-j)
    const r=mix(axis.radius[j],axis.radius[z],k-j)
    v.fromArray(pos,3*i).multiplyScalar(r*(1+s.height)).add(a).toArray(points,3*i)
    tint.setXYZW(i,s.r,s.g,s.b,s.delay)
  }
  for(const range of relief)for(let j=range.firstFace;j<range.lastFace;j+=3){
    const x=indices[j],y=indices[j+1],z=indices[j+2]
    v.fromArray(points,x*3)
    a.fromArray(points,y*3).sub(v)
    b.fromArray(points,z*3).sub(v)
    v.crossVectors(a,b)
    for(let k=j;k<j+3;k++){
      const t=indices[k]*3
      normals[t]+=v.x;normals[t+1]+=v.y;normals[t+2]+=v.z
    }
  }
  for(let j=0;j<g.seams.length;j+=2){
    const left=g.seams[j]*3,right=g.seams[j+1]*3
    v.fromArray(normals,left).add(a.fromArray(normals,right))
    v.toArray(normals,left);v.toArray(normals,right)
  }
  for(const range of relief)for(let i=range.start;i<range.end;i++){
    v.fromArray(normals,3*i)
    if(v.lengthSq()<1e-18||meta[4*i+3]!==0)v.fromArray(normal,3*i)
    v.normalize()
    shape.setXYZW(i,v.x,v.y,v.z,clamp(layers[i].height*8,-1,1))
  }
  geometry.setAttribute('barkShape',shape)
  geometry.setAttribute('barkTint',tint)
}
