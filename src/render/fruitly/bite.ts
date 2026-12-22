import * as T from 'three'
import {smooth} from '../../engine/tree.js'
import type {Frame} from '../../engine/fruitly/index.js'
import type {Tissue} from './cut.js'

// Rind and surface spines move together on either side of the seam.
export function valveOffset(x:number,y:number,z:number,scoop:number){
  const seam=x+.027*Math.sin(16*y)+.018*Math.sin(4*y+11*z)
  const gap=scoop*.22*Math.max(0,1-(y+.4)**2)
  return Math.sign(seam)*gap
}

// Work on a private shell. The unmodified fruit is shared by earlier dates,
// the other pane and the section tool. Coordinates here are in fruit widths.
export function bite(f:Frame,shell:Tissue['mesh']){
  const {action,scoop}=f.releaseView!
  const split=action==='split',gnaw=action==='gnaw'||f.h.v.kind==='cacao'
  const depth=f.h.v.profile?.depth??1
  const skin=shell.geometry.clone(),p=skin.attributes.position
  const color=new T.Color(gnaw?'#d7a565':f.h.v.flesh)
  if(f.h.v.kind==='cacao')color.set('#ffebbe')
  const lining=new T.Color(gnaw?'#ab723d':f.h.v.kind==='orange'?'#fff3ce':'#f0d496')
  const shades=new Float32Array(3*p.count),edge=new Float32Array(p.count)
  const {sin,cos,sqrt,abs,max,min}=Math
  // Overlapping jaws advance one at a time. Gnawing widens one hole,
  // while feeding works around the fruit, leaving a narrow centre.
  const n=gnaw?8:7,teeth=[]
  for(let i=0;i<n;i++){
    const amount=smooth(n*scoop-i)
    if(!amount)break
    const angle=gnaw?.24+.29*cos(2.4*i):.75+i*2.39
    const r=gnaw?.536-.015*i:.588
    const radius=(gnaw?.176+.022*i:.35+.032*i+.024*sin(i*17))*(.16+.84*amount)
    teeth.push({x:r*sin(angle),y:(gnaw?.21:.146)*sin(i*4.3+.35),z:r*cos(angle),radius})
  }
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)/depth
    const length=sqrt(x*x+y*y+z*z)||1
    const grain=sin(157*x+cos(193*y))*cos(172*z-123*y)
    let cut=0
    if(split){
      const seam=x+.027*sin(16*y)+.018*sin(4*y+11*z)
      const gap=scoop*.22*max(0,1-(y+.4)**2)
      cut=min(.051,max(0,(gap-abs(seam))*1.7))
      p.setX(i,x+valveOffset(x,y,z,scoop))
    }else{
      for(const tooth of teeth){
        const dx=x-tooth.x,dy=y-tooth.y,dz=z-tooth.z
        const overlap=tooth.radius**2-dx*dx-dy*dy-dz*dz
        if(overlap<=0)continue
        const proj=(x*dx+y*dy+z*dz)/length
        const notch=proj+sqrt(proj*proj+overlap)
        cut=max(cut,notch*min(1,overlap*79))
      }
      if(cut){
        const scale=max(.104,1-(cut+.003*grain)/length)
        p.setXYZ(i,x*scale,y*scale,z*depth*scale)
      }
    }
    edge[i]=cut
    const shade=.99-.71*cut+.09*grain+.033*sin(257*(x-z))
    const rim=max(0,1-cut*(gnaw?13:36))
    shades[i*3]=shade*(color.r+(lining.r-color.r)*rim)
    shades[i*3+1]=shade*(color.g+(lining.g-color.g)*rim)
    shades[i*3+2]=shade*(color.b+(lining.b-color.b)*rim)
  }
  const index=skin.index!,outside:number[]=[],inside:number[]=[]
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    if(split&&Math.max(p.getX(a),p.getX(b),p.getX(c))-Math.min(p.getX(a),p.getX(b),p.getX(c))>Math.max(.036,scoop*.102))continue
    const triangles=edge[a]+edge[b]+edge[c]>0?inside:outside
    triangles.push(a,b,c)
  }
  skin.setIndex(outside);skin.computeVertexNormals()
  shell.geometry=skin
  if(split)shell.material.side=T.DoubleSide
  const g=new T.BufferGeometry()
  g.setAttribute('position',p)
  g.setAttribute('color',new T.BufferAttribute(shades,3))
  g.setIndex(inside);g.computeVertexNormals()
  const bite=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:gnaw?.82:.46,side:T.DoubleSide}))
  bite.name=split?'Split edge':'Bite'
  bite.scale.copy(shell.scale)
  shell.parent!.add(bite)
}
