import * as T from 'three'
import {randomSource} from '../../engine/tree.js'
const {cos,sin,PI,pow}=Math
const V=T.Vector3

// A fruiting shoot in units of ripe cone width. The origin is the socket,
// +Y is the upright direction. A short section accompanies the specimen
// in Studio, while the longer branch in Inspect joins the parent wood.
export function needleSpray(kind:string,seed:number,compact=false){
  const rng=randomSource(seed+8471)
  const pine=kind==='pinusStrobus',spruce=kind==='piceaPungens',cedar=kind==='cedrusDeodara'
  const fir=!pine&&!spruce&&!cedar,balsam=kind==='abiesBalsamea'
  const green=new T.Color(balsam?'#679541':cedar?'#6a9c82':spruce?'#629394':pine?'#4a7743':'#618e68')
  const pale=new T.Color(balsam?'#aace79':pine?'#82a772':'#b3cec3')
  const p:number[]=[],colors:number[]=[],index:number[]=[]
  const up=new V(0,1,0),out=new V(0,0,1)
  // Tangential rings let a needle change from an almost round insertion
  // to a flattened blade with paler flanks. All sprays share one draw call.
  function sweep(n:number,sides:number,point:(t:number)=>T.Vector3,width:number,wood:boolean,shade:number){
    const axis=new V(),side=new V(),normal=new V()
    let pos=point(0)
    for(let j=0;j<=n;j++){
      const t=j/n,end=j===n?pos:point((j+1)/n)
      if(j!==n)axis.subVectors(end,pos).normalize()
      if(!j)side.crossVectors(axis,Math.abs(axis.y)>.85?out:up).normalize()
      normal.crossVectors(axis,side).normalize()
      side.crossVectors(normal,axis).normalize()
      const offset=p.length/3
      const profile=wood?(.99-.39*t+.07*cos(35*t)):pow(sin(PI*t),fir?.21:.49)*(1.22-.34*t)
      for(let i=0;i<sides;i++){
        const a=2*PI*i/sides
        const r=width*profile
        const x=r*cos(a),z=r*sin(a)*(wood?1:fir?.33:.73)
        p.push(pos.x+x*side.x+z*normal.x,pos.y+x*side.y+z*normal.y,pos.z+x*side.z+z*normal.z)
        const c=wood?new T.Color('#664432').multiplyScalar(.72+.47*sin(17*i+3*t)):
          green.clone().lerp(pale,.27*t+((i===1||i===3)&&!pine?.55:0)).multiplyScalar(shade*(.32+.71*t))
        colors.push(c.r,c.g,c.b)
        if(j<n){
          const l=offset+i,m=offset+(i+1)%sides
          index.push(l,m,l+sides,m,m+sides,l+sides)
        }
      }
      pos=end
    }
  }
  function shoot(start:T.Vector3,end:T.Vector3,arc:T.Vector3,main:boolean){
    const axis=end.clone().sub(start)
    const point=(t:number)=>start.clone().addScaledVector(axis,t).addScaledVector(arc,sin(PI*t))
    const count=Math.ceil(axis.length()*(pine?12:cedar?8:fir?64:58))
    sweep(16,9,point,main?.066:.042,true,1)
    for(let i=0;i<count;i++){
      const t=(i+.26+.64*rng())/count,base=point(t)
      const along=point(t+.005).sub(base).normalize()
      const side=new V().crossVectors(along,up).normalize()
      const normal=new V().crossVectors(side,along).normalize()
      const a=i*2.399963+.22*rng(),size=.74+.45*rng()
      const bundle=cedar?24:pine?5:1
      const pad=side.clone().multiplyScalar(cos(a)).addScaledVector(normal,.41+.66*sin(a)).normalize()
      for(let k=0;k<bundle;k++){
        const angle=cedar?k*2.4+6*rng():pine?a+.31*(rng()-.5):a
        const spread=side.clone().multiplyScalar(cos(angle)).addScaledVector(normal,sin(angle))
        const direction=cedar?pad.clone().addScaledVector(spread,rng()).addScaledVector(along,1.5*(rng()-.42)):
          spread.multiplyScalar(pine?.48:1).addScaledVector(up,fir?.24:.13).addScaledVector(along,pine?1:.31+.74*rng())
        const length=(pine?(compact?1.19:1.64):cedar?.468:spruce?.56:balsam?.61:.45)*size*(.81+.30*rng())
        const width=(pine?.013:cedar?.012:spruce?.024:balsam?.038:.024)*size
        const tip=direction.normalize().multiplyScalar(length)
        const curve=up.clone().multiplyScalar(length*(fir?.17:pine?-.19:.05)).addScaledVector(spread,length*(rng()-.5)*.22)
        sweep(6,5,u=>{
          const t=fir?sin(u*PI*.5):u
          return base.clone().addScaledVector(tip,t).addScaledVector(curve,t*t)
        },width,false,.78+.61*rng())
      }
    }
  }
  const extent=compact?(cedar?.62:.83):1.51
  for(const side of [-1,1]){
    const tip=new V(side*extent*(compact&&side>0?.81:1),.114+side*(compact?.215:.29),-.11*side)
    shoot(new V(),tip,new V(0,-.05,.03),true)
    if(!compact){
      const fork=tip.clone().multiplyScalar(.42).add(new V(0,-.048,.029))
      const end=tip.clone().add(new V(side>0?.33:.42,side>0?.42:1.74,-.54))
      shoot(fork,end,new V(side*.22,-.21,.04),false)
      const front=tip.clone().add(new V(-side*.45,.04,.86))
      shoot(fork,front,new V(side*.19,.031,.09),false)
    }
  }
  const mesh=new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(p,3))
  mesh.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  mesh.setIndex(index);mesh.computeVertexNormals()
  return mesh
}
