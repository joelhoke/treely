import {randomSource} from '../engine/index.js'

type Canvas=CanvasRenderingContext2D

// A tapered vascular strand, with a shallow channel on each side. Branchlets
// start on the same quadratic as the parent, including on curved veins.
export function vein(c:Canvas,x:number,y:number,u:number,v:number,w:number,forks=0,bow=0){
  const dx=u-x,dy=v-y,cx=(x+u)*.5-dy*bow,cy=(y+v)*.5+dx*bow
  const scale=w/Math.max(.001,Math.hypot(dx,dy))
  c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(cx,cy,u,v)
  c.strokeStyle='#53542739';c.lineWidth=w*2.1;c.stroke()
  c.beginPath();c.moveTo(x-dy*scale*.6,y+dx*scale*.6)
  c.quadraticCurveTo(cx-dy*scale*.53,cy+dx*scale*.53,u,v)
  c.quadraticCurveTo(cx+dy*scale*.53,cy-dx*scale*.53,x+dy*scale*.6,y-dx*scale*.6)
  c.fillStyle=w>.006?'#ffffcee6':'#ffffd6bb';c.fill()
  for(let i=0;i<forks;i++){
    const t=(i+1.5)/(forks+2),a=2*t*(1-t),side=i%2?-1:1
    const px=x+t*dx-a*dy*bow,py=y+t*dy+a*dx*bow
    const d=.19*(1-t*.51),h=side*d*.69
    c.beginPath();c.moveTo(px,py)
    c.quadraticCurveTo(px+.4*d*dx-h*dy,py+.4*d*dy+h*dx,px+d*dx-h*dy,py+d*dy+h*dx)
    c.lineWidth=w*.34;c.strokeStyle='#ffffd16e';c.stroke()
  }
}

// Draw from sinus to sinus. Keep the actual tip of each lobe as the
// destination of its lateral vein so the two can't drift apart.
export function oakOutline(c:Canvas,stick:number,variant:number){
  const rng=randomSource(1609+variant),tips:number[][]=[]
  const count=variant===1?4:5
  c.moveTo(0,stick)
  for(const side of [-1,1]){
    const points=[[0,stick,0]]
    for(let i=0;i<count;i++){
      const t=(i+.45)/count,level=stick+.73*t+.042*(rng()-.5)
      const width=(.216+.235*Math.sin(2.57*t))*(.935+.105*rng())
      const x=side*width,y=i?level+.026*t:stick+.023
      const neck=(.55+.19*rng())*x
      points.push([x,y,(.32+.105*rng())/count],[neck,stick+.73*(i+1)/count-.03,.18/count])
      tips.push([x,y,Math.max(stick+.008,level-.057-.117*t)])
    }
    points.push([side*(.12+.049*rng()),.921,.05],[0,.993,0])
    if(side>0)points.reverse()
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      c.bezierCurveTo(a[0]||side*.094,a[1]-side*a[2],b[0]||side*.094,b[1]+side*b[2],b[0],b[1])
    }
  }
  return tips
}

// Pigment varies at several scales. Derive a separate tangent-space normal
// from vein relief BEFORE adding freckles, which shouldn't emboss the leaf.
export function leafDetail(c:Canvas,relief:Canvas,seed:number){
  const n=c.canvas.width,img=c.getImageData(0,0,n,n),color=img.data
  const bump=relief.createImageData(n,n),normal=bump.data,h=new Float32Array(n*n)
  const rng=randomSource(1283+seed),field=Float32Array.from({length:256*256},()=>rng()-.5)
  function noise(x:number,y:number){
    const i=x|0,j=y|0,k=256*j+i,dx=x-i,dy=y-j
    return (1-dy)*(field[k]+dx*(field[k+1]-field[k]))+dy*(field[k+256]+dx*(field[k+257]-field[k+256]))
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,k=i*4
    if(!color[k+3])continue
    const mottling=noise(x/41,y/38),grain=noise(x/9,y/12),cell=noise(x/3.4,y/3.4)
    const fleck=Math.max(0,grain+cell*.58-.415)*192
    const light=mottling*47+grain*29+cell*19+9*(rng()-.5)
    h[i]=color[k+1]+mottling*97+grain*33+cell*13
    color[k]+=light*1.21+fleck*.33
    color[k+1]+=light*.84-fleck*.54
    color[k+2]+=light*.68-mottling*24-fleck
  }
  for(let i=0;i<h.length;i++){
    const k=i*4,z=h[i]
    const x=((h[i-1]||z)-(h[i+1]||z))*.011,y=((h[i+n]||z)-(h[i-n]||z))*.011
    const scale=z?127/Math.sqrt(1+x*x+y*y):0
    normal[k]=128+x*scale;normal[k+1]=128+y*scale
    normal[k+2]=z?128+scale:255;normal[k+3]=255
  }
  c.putImageData(img,0,0);relief.putImageData(bump,0,0)
}

// The lower pair of lobes and the broad terminal blade of a bur oak
// are separated by two opposing cuts almost to the midrib.
export function burOakOutline(c:Canvas,stick:number,variant:number){
  const rng=randomSource(4105+variant),tips:number[][]=[]
  c.moveTo(0,stick)
  for(const side of [-1,1]){
    const waist=.045+.026*rng(),shift=.026*(rng()-.5)
    const edge=[
      [0,stick],[.12,.228],[.26,.274],[.19,.312],[.35,.376],[.295,.425],
      [waist,.495+shift],[.32,.55],[.465,.648],[.346,.666],[.436,.766],
      [.293,.76],[.28,.888],[.157,.851],[.105,.955],[0,.993]
    ]
    for(let i=1;i<edge.length-1;i++){
      const point=edge[i]
      point[0]*=.88+.14*rng()
      point[1]+=i===6?0:.032*(rng()-.5)
      if([2,4,8,10,12].includes(i))tips.push([side*point[0],point[1],point[1]-(i===8?.16:.11)])
    }
    if(side===1)edge.reverse()
    for(let i=1;i<edge.length;i++){
      const prev=edge[Math.max(0,i-2)],a=edge[i-1],b=edge[i],next=edge[Math.min(edge.length-1,i+1)]
      c.bezierCurveTo(side*(a[0]+(b[0]-prev[0])*.16),a[1]+(b[1]-prev[1])*.23,
        side*(b[0]-(next[0]-a[0])*.16),b[1]-(next[1]-a[1])*.23,side*b[0],b[1])
    }
  }
  return tips
}

export function loquatRibs(c:Canvas,stick:number,variant:number){
  const rng=randomSource(186+variant)
  for(const side of [-1,1])for(let i=0;i<13;i++){
    const y=stick+(i+.12+.2*rng())*.06
    const rise=.048+.1*Math.sin(Math.PI*y),x=side*.51
    // Shading in the folds feeds the tangent-space relief in leafDetail.
    const fold=c.createLinearGradient(0,y-.022,-side*.012,y+.038)
    fold.addColorStop(0,'#f9ffd500')
    fold.addColorStop(.34,'#393c1a86')
    fold.addColorStop(.62,'#f7ffd98a')
    fold.addColorStop(1,'#fcffdf00')
    c.save()
    c.transform(1,rise/x,0,1,0,0)
    c.fillStyle=fold;c.fillRect(Math.min(x,0),y-.024,Math.abs(x),.064)
    c.restore()
    vein(c,0,y,x,y+rise,.014-.005*y,12,-.012*side)
  }
  vein(c,0,stick,0,1,.033)
}

export function coralMapleOutline(c:Canvas,variant:number){
  const rng=randomSource(926+variant)
  for(let l=-3;l<=3;l++){
    const a=l*.609+.035*(rng()-.5),length=(.68-.107*Math.abs(l))*(.96+.04*rng())
    const count=12-Math.abs(l)*2
    // Teeth lean out toward the lobe apex. Use uneven basal shoulders.
    for(let j=-count*2;j<=count*2;j++){
      const u=j/(2*count),t=Math.abs(u),tooth=j%2?.017+.026*rng():0
      const b=a+.29*u
      const r=length*(.21+.79*(1-t**.9)+.42*tooth)
      const edge=Math.sign(u)*(length*.033*Math.sin(Math.PI*t)+tooth*length*.92)
      c.lineTo(r*Math.sin(b)+edge*Math.cos(a),.31+r*Math.cos(b)-edge*Math.sin(a))
    }
  }
  c.lineTo(0,.29)
}
