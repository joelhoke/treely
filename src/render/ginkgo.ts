import * as T from 'three'
import {randomSource,type Species} from '../engine/index.js'
import {thinSurface} from './fruit.js'
import {trunkSurface} from './bark.js'
const {sin,cos,PI,abs}=Math
const V=T.Vector3

// UV space here follows the expanding fan, not a rectangular leaf card.
// Start with paired strands, each dividing repeatedly towards the margin.
function venation(){
  const c=document.createElement('canvas')
  c.width=1024;c.height=512
  const ctx=c.getContext('2d')!,rng=randomSource(456)
  ctx.fillStyle='#e0ecba';ctx.fillRect(0,0,1024,512)
  function split(x:number,y:number,end:number,w:number,level:number){
    const next=level===5?-.01:y-(.144+rng()*.031)
    const mid=(x+end)*.5
    const path=new Path2D()
    path.moveTo(1024*x,512*y)
    path.bezierCurveTo(1024*mid,512*y,1024*end,512*(y+next)*.5,1024*end,512*next)
    ctx.lineWidth=1+4.9/(level+1)
    ctx.strokeStyle='#516c2950';ctx.stroke(path)
    ctx.lineWidth=.7+3/(level+1)
    ctx.strokeStyle='#f9ffcf';ctx.stroke(path)
    if(level<5)for(const sign of [-1,1])split(end,next,end+sign*w/4,w/2,level+1)
  }
  for(let i=0;i<5;i++)split(.1+.2*i,1,.1+.2*i,.2,0)
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8
  return t
}

// Units in the shoot study are decimetres. Five individual petioles arise
// from closely spaced leaf scars. Each fan has its own angular width and curl.
export function ginkgoSpur(group:T.Group,p:Species,redraw:()=>void){
  const bark=trunkSurface(p)
  let active=true
  bark.ready.then(()=>{if(active)redraw()})
  const veins=venation()
  const wood=new T.MeshStandardMaterial({map:bark.map,normalMap:bark.normal,roughness:.91})
  const bud=new T.MeshStandardMaterial({color:0x664324,roughness:.84})
  const scales=new T.MeshStandardMaterial({color:0xb97631,roughness:.85})
  const stalk=new T.MeshStandardMaterial({color:0x749722,roughness:.72})
  const lamina=new T.MeshStandardMaterial({map:veins,side:T.DoubleSide,vertexColors:true,roughness:.64,
    bumpMap:veins,bumpScale:.00021,emissive:0x71971a,emissiveMap:veins,emissiveIntensity:.28})
  thinSurface(lamina,false)
  const add=(g:T.BufferGeometry,mat:T.Material)=>{
    const m=new T.Mesh(g,mat);group.add(m);return m
  }
  const rail=new T.CubicBezierCurve3(new V(-.97,-.209,-.11),new V(-.46,-.151,0),new V(.21,-.145,0),new V(.97,-.078,.11))
  const woodGeo=new T.TubeGeometry(rail,64,.061,28,false)
  const uv=woodGeo.getAttribute('uv')
  for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getY(j),uv.getX(j)*2.8)
  add(woodGeo,wood)
  const knot=add(new T.CylinderGeometry(.048,.066,.143,16),bud)
  knot.position.set(0,-.053,0)
  for(let i=0;i<29;i++){
    const a=i*2.39996
    const scar=add(new T.SphereGeometry(1,10,7),i%4?bud:scales)
    scar.scale.set(.023,.011+.001*(i%4),.032)
    scar.position.set(.044*sin(a),-.107+i*.0047,.044*cos(a))
    scar.rotation.order='YXZ';scar.rotation.set(.29,a,.1*cos(i*4))
  }
  // Tip of petiole, fan orientation, roll, lamina length, and sinus depth.
  const fans=[
    [-.39,.237,-.395,-1.04,-1.03,.385,.057],
    [.474,.298,.276,1.132,-.33,.423,.036],
    [-.473,.297,.192,-1.096,.32,.418,.132],
    [.333,.614,-.188,.474,-.36,.419,.055],
    [-.133,.658,.035,-.192,.11,.474,.032]
  ]
  for(const [j,[x,y,z,theta,roll,len,notch]] of fans.entries()){
    const root=new V((j%2?1:-1)*.018,.004,.014*sin(j))
    const tip=new V(x,y,z)
    const dir=new V(sin(theta),cos(theta),.14*cos(j)).normalize()
    const lateral=new V(cos(theta),-sin(theta),0).applyAxisAngle(dir,roll)
    const normal=lateral.clone().cross(dir).normalize()
    const curve=new T.CubicBezierCurve3(root,new V(.15*x,.22+.12*y,.27*z),tip.clone().addScaledVector(dir,-.163),tip)
    add(new T.TubeGeometry(curve,26,.0107+.0012*(j%3),9,false),stalk)
    const pts:number[]=[],idx:number[]=[],colors:number[]=[],uvs:number[]=[]
    const N=144,M=24
    for(let row=0;row<=M;row++){
      const t=row/M
      for(let i=0;i<=N;i++){
        const u=i/N*2-1,angle=u*(.46+.72*t**.55)
        const r=t*len*(1-.122*u*u+.041*cos(8*u+j)+.017*sin(27*u+1.73*j)+.009*cos(53*u+j)-notch*Math.exp(-abs(u)*31))
        const wave=.019*sin(11*u+j)+.008*cos(34*u+j)+.003*sin(72*u+j)
        const q=tip.clone().addScaledVector(dir,r*(.29+.71*cos(angle)))
          .addScaledVector(lateral,r*sin(angle)+.009*u)
          .addScaledVector(normal,(.08*u*u+.091*sin(j+1)+wave)*t**1.44)
        q.y-=.072*t*t*(j===2?1.7:.51)
        pts.push(q.x,q.y,q.z);uvs.push(i/N,t)
        const bright=(.36+.56*t+.21*t*t+.067*cos(19*u+j)+.047*sin(47*u))*(j===0?.67:j===4?1.05:.96)
        colors.push(bright*(.37+.09*t),bright*.773,.029+.01*t)
        const k=pts.length/3-1
        if(row&&i)idx.push(k-N-2,k-N-1,k,k-N-2,k,k-1)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2))
    g.setIndex(idx);g.computeVertexNormals()
    add(g,lamina)
  }
  return ()=>{active=false;bark.dispose();bark.map.dispose();veins.dispose()
    for(const m of [wood,stalk,scales,bud,lamina])m.dispose()}
}
