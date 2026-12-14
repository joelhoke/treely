import * as T from 'three'
import {bakedShoot} from './bakes.js'
import { randomSource, type Species } from '../engine/index.js'
const {PI,sin,cos,floor}=Math
function sheet(n:number) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  return canvas.getContext('2d')!
}
function texture(c:CanvasRenderingContext2D) {
  const map=new T.CanvasTexture(c.canvas)
  map.anisotropy=4
  map.colorSpace=T.SRGBColorSpace
  return map
}
// A sampled bark tile, periodic in both directions. Ridge gradients double as shallow relief.
export function bark(p:Species) {
  const n=512,c=sheet(n),img=c.createImageData(n,n), rng=randomSource(p.count+99)
  const values=Float32Array.from({length:256*256},rng)
  function noise(x:number,y:number,a:number,b:number) {
    const i=floor(x*a),j=floor(y*b)
    let u=x*a-i,v=y*b-j
    u=u*u*(3-2*u);v=v*v*(3-2*v)
    const at=(i:number,j:number)=>values[((j+b)%b)*256+((i+a)%a)]
    return (1-v)*(at(i,j)*(1-u)+at(i+1,j)*u)+v*(at(i,j+1)*(1-u)+at(i+1,j+1)*u)
  }
  const f=p.form, smooth=['gum','birch','baobab','kapok','palm','banyan'].includes(f)
  const tint=new T.Color(p.colors[0]).convertLinearToSRGB()
  const height=new Float32Array(n*n)
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const x=i/n,y=j/n
    const u=x+.043*noise(x,y,9,5)+.017*noise(x,y,36,14)+.005*noise(x,y,105,60)
    const v=y+.083*noise(x,y,4,7)+.018*noise(x,y,24,30)
    const fine=noise(u,v,135,43)-.5, grain=rng()-.5
    const cell=noise(u,v,f==='sequoia'?63:27,f==='pine'?13:6)
    let relief=.85*cell+.35*noise(u,v,60,17)+.29*fine+.14*grain
    if(smooth)relief=.39+.22*cell+.32*noise(u,y,10,4)+grain*.108
    if(f==='palm')relief-=.36*Math.pow(.5+.5*cos(2*PI*(y*9+v*.24)),9)
    if(f==='birch')relief-=.68*Math.max(0,noise(x,y,8,97)-.74)*3
    if(f==='pine'||f==='oak'||f==='sequoia'||f==='maple'){
      // Warp a periodic Voronoi network. The two nearest distances meet at
      // the dark fissures between bark plates. Sequoia fibres are longer.
      const nx=f==='pine'?16:f==='sequoia'?37:24,ny=f==='sequoia'?4:f==='pine'?6:9
      const x0=nx*(u+.009*fine),y0=ny*(v+.021*fine)
      let a=3,b=3,flake=0
      for(let l=floor(y0)-1;l<=floor(y0)+1;l++)for(let k=floor(x0)-1;k<=floor(x0)+1;k++){
        const key=(l+ny)%ny*nx+(k+nx)%nx
        const dx=x0-k-.14-.72*values[key],dy=y0-l-.1-.8*values[key+1301]
        const d=dx*dx+dy*dy
        if(d<a){b=a;a=d;flake=values[key+6720]}
        else if(d<b)b=d
      }
      const fissure=Math.min(1,Math.max(0,(Math.sqrt(b)-Math.sqrt(a))*(f==='pine'?5.8:8)))
      const fiber=noise(u,v,168,22)-.5
      relief=-.04+.28*cell+fissure*(.4+.36*flake)+.19*fine+.24*fiber+.18*grain
      if(f==='sequoia')relief+=.29*fiber
    }
    height[j*n+i]=relief
  }
  for(let k=0;k<height.length;k++){
    const slope=height[k]-height[(k+1)%height.length]
    const h=.36+height[k]+slope*.54
    img.data[k*4]=255*tint.r*h;img.data[k*4+1]=255*tint.g*h;img.data[k*4+2]=255*tint.b*h
    img.data[k*4+3]=255
  }
  c.putImageData(img,0,0)
  const t=texture(c)
  t.wrapS=t.wrapT=T.RepeatWrapping
  return t
}

export function leafTexture(p:Species,juvenile=false,single=false) {
  const n=512,c=sheet(n),f=p.form,rng=randomSource(819)
  const tile=!single&&!juvenile&&bakedShoot(f)
  if(tile){c.drawImage(tile,0,0,n,n);return texture(c)}
  c.scale(n,n);c.translate(.5,1);c.scale(1,-1)
  c.lineCap='round'
  const line=(x:number,y:number,u:number,v:number,w:number,col:string)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  const tone=(l:number)=>'hsl(68,6%,'+l+'%)'
  const leaflet=(x:number,y:number,a:number,len:number,w:number)=>{
    c.save();c.translate(x,y);c.rotate(a)
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-w,len*.4,-w,len*.67,0,len);c.bezierCurveTo(w,len*.67,w,len*.4,0,0)
    c.fillStyle=tone(71+25*rng());c.fill()
    line(0,0,0,len*.85,.004,'#f7ffe78e');c.restore()
  }
  if(single){
    c.beginPath();c.moveTo(-.34,0);c.lineTo(.34,0);c.quadraticCurveTo(.52,.56,0,1);c.quadraticCurveTo(-.52,.56,-.34,0)
    c.fillStyle='#f3fed8';c.fill()
    line(-.14,.03,-.04,.89,.22,'#bfcdbb')
  } else if(['pine','sequoia','larch','spruce'].includes(f)){
    // Needles grow in pairs on stone pine. Radial shoots are crossed in 3D at each node.
    const levels=f==='sequoia'?102:56
    line(0,0,0,.78,.021,'#999070')
    for(let i=0;i<levels;i++){
      const t=i/levels, y=.72*t+.025*rng(), w=(.43-.14*t)*(.55+.45*rng())*(f==='pine'?1:.87)
      const x=(i%2?1:-1)*w, top=y+(.13+.16*(1-t))*(.68+.32*rng())
      const count=f==='pine'&&!juvenile?2:f==='larch'?7:3
      for(let j=0;j<count;j++){
        c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(.55*x,y+.042,x*(1-j*.12),top+.09*rng())
        c.lineWidth=f==='sequoia'?.026:juvenile?.012:.0085
        c.strokeStyle=tone((.46+t*.23+rng()*.37)*100);c.stroke()
      }
    }
    for(let i=0;i<38;i++)line(0,.55+rng()*.17,(rng()-.5)*.46,.8+rng()*.2,.009,tone(74+rng()*26))
  } else if(f==='cypress'||f==='redwood'){
    const flat=f==='redwood'
    line(0,0,0,.982,flat?.031:.018,'#9a8a58')
    for(let i=0;i<46;i++){
      const t=i/46,side=i%2?1:-1
      const w=(.25+.21*sin(t*PI))*(1-.55*t**5)*(.89+rng()*.11)
      leaflet(0,.02+t*.91,side*(1.42-.25*t-.89*t**6),w,flat?.036:.021)
    }
  } else if(f==='cassia'||f==='spathodea'){
    const odd=f==='spathodea',pairs=odd?6:5
    line(0,0,0,odd?.75:.81,.018,'#bab997')
    for(let i=0;i<pairs;i++)for(const side of [-1,1])
      leaflet(0,.115+i*(odd?.112:.166),side*(1.17-.08*i),.37+.075*sin(PI*i/pairs),odd?.08:.111)
    if(odd)leaflet(0,.72,0,.28,.084)
  } else if(f==='horse'){
    line(0,0,0,.365,.025,'#bdb481')
    for(let i=-3;i<=3;i++){
      const len=.632-Math.abs(i)*.089
      c.save();c.translate(0,.36);c.rotate(i*.486)
      c.beginPath()
      for(const side of [-1,1])for(let j=0;j<=52;j++){
        const t=side===1?j/52:1-j/52
        c.lineTo(side*len*(.12+.096*t)*sin(PI*t**1.42)**.69*(1+.05*(j%2)),len*t)
      }
      c.fillStyle=tone(77+20*rng());c.fill();line(0,0,0,len*.97,.006,'#fcffdd')
      c.restore()
    }
  } else if(f==='jacaranda'||f==='thorn'||f==='flamboyant'){
    line(0,0,0,1,.013,'#cccbb8')
    for(let i=0;i<(f==='flamboyant'?14:12);i++)for(const sign of [-1,1]){
      const y=i/(f==='flamboyant'?16:14)+.045,l=.395*Math.pow(sin((i+2)*PI/(f==='flamboyant'?17:15)),.56)
      line(0,y,sign*l,y+.14,.008,'#ddddcc')
      for(let m=1;m<=12;m++)for(const s of [-1,1])leaflet(sign*l*m/12,y+.14*m/12,sign*(s*.85-.46),.059,.012)
    }
  } else if(f==='baobab'||f==='kapok'){
    line(0,0,0,.38,.013,'#bbbda4')
    for(let i=-3;i<=3;i++)leaflet(0,.38,i*.51,.61-Math.abs(i)*.054,.072)
  } else {
    const g=c.createLinearGradient(-.46,.12,.33,1);g.addColorStop(0,'#9f9f7b');g.addColorStop(.48,'#e9eaca');g.addColorStop(.51,'#cbcfad');g.addColorStop(1,'#ffffec')
    c.fillStyle=g
    const stick=f==='ginkgo'?.484:f==='maple'?.29:f==='tulip'?.27:f==='palm'||f==='dragon'||f==='araucaria'?0:.105
    if(stick)line(0,0,0,stick+.055,f==='ginkgo'?.027:.022,'#b6b88c')
    c.beginPath()
    if(f==='ginkgo'){
      c.moveTo(0,stick)
      for(let j=-70;j<=70;j++){
        const t=j/70,a=t*1.216,r=.474+.018*cos(9*t)+.008*sin(25*t)+.004*cos(56*t)-.048*Math.exp(-Math.abs(t)*37)
        c.lineTo(1.047*r*sin(a),stick+r*(.145+.855*cos(a)))
      }
      c.lineTo(0,stick)
    } else if(f==='tulip'){
      const half=[[0,.27],[.2,.21],[.34,.28],[.49,.59],[.31,.55],[.39,.96],[.18,.89],[0,.87]]
      for(const [x,y] of half)c.lineTo(x,y)
      for(const [x,y] of half.reverse())c.lineTo(-x,y)
    } else if(f==='maple') {
      const half=[[0,1],[.064,.861],[.127,.917],[.105,.79],[.185,.818],[.118,.62],[.218,.68],[.23,.78],[.298,.72],[.423,.76],[.4,.658],[.488,.632],[.314,.511],[.4,.471],[.229,.429],[.32,.38],[.402,.38],[.331,.334],[.366,.267],[.24,.28],[.201,.212],[.113,.282],[0,.304]]
      for(const v of half)c.lineTo(v[0],v[1])
      for(const v of half.reverse())c.lineTo(-v[0],v[1])
    } else {
      for(const side of [-1,1])for(let j=0;j<=100;j++){
        const t=side<0?j/100:1-j/100,y=stick+t*(1-stick)
        let w=sin(t*PI)**.75
        if(['apple','cherry','pear','peach'].includes(f))
          w=sin(t*PI)**(f==='pear'?.55:f==='peach'?.83:.74)*(1.15-.34*t+.041*(j%2))
        if(f==='coffee')w*=1+.061*sin(46*t)
        if(f==='pomegranate'||f==='olive')w=w**.71*(.94+.12*t)
        if(f==='magnolia'||f==='avocado')w=w**.86*(.83+.36*t)
        if(f==='mango'||f==='cacao')w*=1.05-.17*t-.11*Math.exp(-((t-.88)**2)/.007)
        if(f==='orange')w=t<.17?.13*sin(t/.17*PI):sin((t-.17)/.83*PI)**.66
        if(f==='oak')w=w**.66*(.79+.195*sin(t*29))*(.73+.48*t)
        if(f==='birch')w=Math.min(1,t*3.5)*(1-t)*1.4+sin(t*121)*.041
        if(f==='palm'||f==='dragon')w=(1-t)**.45*(.84+.43*sin(PI*t))
        if(f==='araucaria')w=1-t*t
        if(f==='banyan'||f==='mangrove'||f==='brazil'||(f==='gum'&&juvenile))w=sin(PI*t)**.5
        if(f==='willow')w+=.023*sin(t*164)
        const edge=1+.018*sin(19*t+side)+.009*sin(51*t+side*4)
        c.lineTo(.464*w*side*edge+(f==='gum'&&!juvenile?.1*sin(t*PI):.012*sin(2*PI*t)),y)
      }
    }
    c.closePath();c.fill();c.save();c.clip()
    const joint=c.createLinearGradient(0,stick,0,stick+.23)
    joint.addColorStop(0,'#28231293');joint.addColorStop(1,'#59402200')
    c.fillStyle=joint;c.fillRect(-.5,0,1,1)
    if(f==='ginkgo'){
      for(let j=-11;j<=11;j++)for(const step of [-1,1])for(const k of [-1,1]){
        const a=j*.108,b=a+step*.027,d=b+k*.0135
        const X=(r:number,a:number)=>r*sin(a)*1.047,Y=(r:number,a:number)=>stick+r*(.145+.855*cos(a))
        line(0,stick,X(.14,a),Y(.14,a),.004,'#f1f8bd')
        line(X(.14,a),Y(.14,a),X(.27,b),Y(.27,b),.003,'#edf6c7')
        line(X(.27,b),Y(.27,b),X(.55,d),Y(.55,d),.002,'#ffffe4')
      }
    }else{
      line(0,stick,0,1,.009,'#feffd1')
      for(const side of [-1,1]){
        if(f==='maple')for(const [x,y] of [[.44,.76],[.39,.27]])line(0,.31,side*x,y,.008,'#fffdd2')
        if(f==='dogwood')for(let j=0;j<6;j++){
          const y=stick+j*.115
          c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(side*(.67-.088*j),y+.13,side*.105,.93)
          c.lineWidth=.006;c.strokeStyle='#ffffecba';c.stroke()
        }
        else for(let j=0;j<10;j++){
          const t=(j+.26+rng()*.34)/11,y=stick+t*(1-stick)
          const x=side*(.26+.21*sin(PI*t)),rise=(1-y)*(.23+.11*rng())
          const mid=y+rise*.61
          c.beginPath();c.moveTo(0,y)
          c.quadraticCurveTo(x*.55,mid,x,y+rise*1.18)
          c.lineWidth=.0044-.002*t;c.strokeStyle='#fffedaab';c.stroke()
          for(let k=1;k<=4;k++){
            const u=.15*k+.04*rng(),base=y+rise*1.2*u
            line(x*u,base,x*(u+.19),base+.025+.043*rng(),.0018,'#faffe45c')
          }
        }
      }
    }
    c.restore()
  }
  return texture(c)
}
