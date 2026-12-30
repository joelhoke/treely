import {leafForm} from '../engine/expansion/forms.js'
import * as T from 'three'
import {bakedShoot} from './bakes.js'
import {burOakOutline,coralMapleOutline,leafDetail,loquatRibs,oakOutline,vein} from './venation.js'
import { clamp, randomSource, type Species } from '../engine/index.js'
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
    if(f==='pine'||f==='oak'||f==='sequoia'||(f==='maple'||f==='bigleaf')){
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

export function leafSurface(p:Species,juvenile=false,single=false) {
  const f=leafForm(p.form)
  const spray=single||['canaryPine','rimu','sheoak','parana','dawn','douglas','redcedar','wollemi','alerce','bristle','lebanon','kauri'].includes(f)||['whitebark','blackSpruce','pine','sequoia','larch','spruce','norfolk','yakushima','bermuda','azores','cypress','redwood','araucaria'].includes(f)
  const atlas=!spray&&!['coco','traveler','ginkgo','palm','kentia','chonta','marginata','corn','ponytail','dragon','joshua','cabbage'].includes(f)
  const n=atlas?768:512,c=sheet(n),size=atlas?n/2:n
  const tile=!single&&!juvenile&&bakedShoot(f)
  if(tile)c.drawImage(tile,0,0,n,n)
  else for(let i=0;i<(atlas?4:1);i++){
    c.save()
    c.translate((i%2+.5)*size,n-Math.floor(i/2)*size);c.scale(size,-size)
    c.beginPath();c.rect(-.5,0,1,1);c.clip()
    if(atlas){
      // Vary lean, width and length about the same petiole insertion.
      c.transform([.99,.94,.96,.91][i],0,[0,.017,-.012,.024][i],[.995,.978,.957,.989][i],0,0)
    }
    drawLeaf(c,p,juvenile,single,i)
    c.restore()
  }
  const map=texture(c)
  map.userData.leafAtlas=atlas
  if(spray)return {map,normal:null}
  const relief=sheet(n)
  leafDetail(c,relief,p.count)
  const normal=new T.CanvasTexture(relief.canvas)
  normal.anisotropy=map.anisotropy
  return {map,normal}
}
export type LeafSurface=ReturnType<typeof leafSurface>

// Non-instanced studies and static exports use the same four UV quadrants
// as the canopy and its alpha-tested shadow pass.
export function leafTile(g:T.BufferGeometry,tile:number,start=0,count=g.getAttribute('uv').count){
  const uv=g.getAttribute('uv')
  for(let i=start;i<start+count;i++)
    uv.setXY(i,(uv.getX(i)+tile%2)*.5,(uv.getY(i)+Math.floor(tile/2))*.5)
}

function drawLeaf(c:CanvasRenderingContext2D,p:Species,juvenile:boolean,single:boolean,variant:number){
  const f=leafForm(p.form),rng=randomSource(819+variant*313)
  c.lineCap='round'
  const line=(x:number,y:number,u:number,v:number,w:number,col:string)=>{
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=w;c.strokeStyle=col;c.stroke()
  }
  const tone=(l:number)=>'hsl(68,6%,'+l+'%)'
  const leaflet=(x:number,y:number,a:number,len:number,w:number)=>{
    c.save();c.translate(x,y);c.rotate(a)
    c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-w,len*.4,-w,len*.67,0,len);c.bezierCurveTo(w,len*.67,w,len*.4,0,0)
    c.fillStyle=tone(74+19*rng());c.fill()
    if(w>.05){
      c.clip()
      for(let i=0;i<7;i++)for(const side of [-1,1]){
        const t=(i+.43+rng()*.4)/9
        vein(c,0,len*t,side*w*.76,len*(t+.18),.0027,2,side*.1)
      }
      vein(c,0,0,0,len,.0065)
    }else line(0,0,0,len*.85,.004,'#f7ffe78e')
    c.restore()
  }
  if(single){
    c.beginPath();c.moveTo(-.34,0);c.lineTo(.34,0);c.quadraticCurveTo(.52,.56,0,1);c.quadraticCurveTo(-.52,.56,-.34,0)
    c.fillStyle='#f3fed8';c.fill()
    line(-.14,.03,-.04,.89,.22,'#bfcdbb')
  } else if(f==='coco'){
    const palmyra=p.form==='borassusFlabellifer'
    const outline=palmyra
      ? [[-.039,.54],[-.027,.87],[-.011,1],[0,.91],[.013,.99],[.028,.85],[.039,.54]]
      : [[-.032,.73],[-.021,.94],[0,1],[.024,.93],[.032,.73]]
    for(let j=-19;j<=19;j++){
      const a=j*(palmyra?.074:.061),r=.96-(palmyra?.21:.34)*Math.abs(a)**2
      const X=(angle:number,d:number)=>(palmyra?.69:.76)*d*sin(angle),Y=(angle:number,d:number)=>.02+d*cos(angle)
      c.beginPath();c.moveTo(0,0)
      for(const [off,d] of outline)
        c.lineTo(X(a+off,r*d),Y(a+off,r*d))
      c.fillStyle=tone(j%2?92:74);c.fill()
      line(0,0,X(a,r),Y(a,r),.006,'#f9ffd5')
    }
  } else if(f==='sheoak'){
    line(0,0,0,.59,.021,tone(69))
    for(let i=0;i<30;i++){
      const x=(rng()-.5)*.88,y=i*.017
      for(let j=0;j<9;j++){
        const t=j/9,u=(j+1)/9
        line(x*t,y+.47*t,x*u,y+.47*u,.012,tone(67+28*rng()))
        line(x*t-.006,y+.47*t,x*t+.006,y+.47*t,.006,tone(42))
      }
    }
  } else if(['canaryPine','rimu','parana','redcedar','alerce','bristle','lebanon','whitebark','blackSpruce','pine','sequoia','larch','spruce','norfolk','yakushima','bermuda','azores'].includes(f)){
    // Needles grow in pairs on stone pine. Radial shoots are crossed in 3D at each node.
    const levels=f==='sequoia'?102:56
    line(0,0,0,.78,.021,'#999070')
    for(let i=0;i<levels;i++){
      const t=i/levels, y=.72*t+.025*rng(), w=(.43-.14*t)*(.55+.45*rng())*(f==='pine'?1:.87)
      const x=(i%2?1:-1)*w, top=y+(.13+.16*(1-t))*(.68+.32*rng())
      const count=f==='bristle'||f==='yakushima'||f==='whitebark'?5:f==='pine'&&!juvenile?2:f==='larch'||f==='lebanon'?7:3
      for(let j=0;j<count;j++){
        c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(.55*x,y+.042,x*(1-j*.12),top+.09*rng())
        c.lineWidth=f==='rimu'?.025:f==='parana'?.066:f==='redcedar'||f==='alerce'?.035:f==='sequoia'?.026:juvenile?.012:.0085
        c.strokeStyle=tone((.46+t*.23+rng()*.37)*100);c.stroke()
      }
    }
    for(let i=0;i<38;i++)line(0,.55+rng()*.17,(rng()-.5)*.46,.8+rng()*.2,.009,tone(74+rng()*26))
  } else if(['dawn','douglas','wollemi','kauri','cypress','redwood'].includes(f)){
    const flat=f==='redwood'
    line(0,0,0,.982,flat?.031:.018,'#9a8a58')
    const pairs=f==='dawn'||f==='wollemi',levels=f==='kauri'?14:f==='wollemi'?32:46
    for(let i=0;i<levels;i++){
      const t=(pairs?i-i%2:i)/levels,side=i%2?1:-1
      const w=(.25+.21*sin(t*PI))*(1-.55*t**5)*(.89+rng()*.11)
      leaflet(0,.02+t*.91,side*(1.42-.25*t-.89*t**6),w,f==='kauri'?.122:f==='wollemi'?.051:flat?.036:.021)
    }
  } else if(['khejri','paloVerde','phantom'].includes(f)){
    const pairs=f==='phantom'?5:2,leaflets=f==='paloVerde'?3:f==='khejri'?10:4
    line(0,0,0,.68,.021,tone(70))
    for(let j=0;j<pairs;j++)for(const side of [-1,1]){
      const y=.15+.53*j/(pairs-1),dx=side*(.35-.11*j/pairs)
      line(0,y,dx,y+.18,.012,tone(73))
      for(let i=1;i<=leaflets;i++)for(const s of [-1,1])
        leaflet(dx*i/leaflets,y+.18*i/leaflets,side*(s*1.13-.46),f==='khejri'?.081:.13,f==='khejri'?.017:.059)
    }
  } else if(['starfruit','lychee','tamarind','ironwood','pepper','frankincense','kowhai','tabaquillo','marula','goldenRain','locust','cassia','spathodea','toromiro','sausage','rambutan'].includes(f)){
    const odd=['starfruit','pepper','frankincense','kowhai','tabaquillo','marula','goldenRain','locust','spathodea','toromiro','sausage'].includes(f),pairs=f==='lychee'?3:f==='starfruit'?4:f==='tamarind'?13:f==='pepper'?11:f==='ironwood'?4:f==='tabaquillo'?2:f==='kowhai'?11:f==='toromiro'?9:odd?6:5
    line(0,0,0,odd?.75:.711,.018,'#bab997')
    for(let i=0;i<pairs;i++)for(const side of [-1,1])
      leaflet(0,.115+i*(odd?.62:.596)/(pairs-1),side*(1.2-.081*i+.081*(rng()-.5)),.365+.075*sin(PI*i/pairs),f==='tabaquillo'?.142:f==='lychee'?.132:f==='starfruit'?.122:f==='tamarind'?.039:f==='pepper'?.028:f==='kowhai'?.037:f==='toromiro'?.053:odd?.08:.103)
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
    } else if(f==='mopane'||f==='coral'||f==='hevea'){
    line(0,0,0,.36,.024,'#cbbe70')
    for(const side of [-1,1])leaflet(0,.33,side*(f==='coral'?1.04:.55),.56,.23)
    if(f!=='mopane')leaflet(0,.33,0,.67,.29)
  } else if(['fernTree','guanacaste','winterThorn','fever','nere'].includes(f)||f==='silk'||f==='blackwood'&&juvenile||f==='jacaranda'||f==='thorn'||f==='flamboyant'){
    line(0,0,0,1,.013,'#cccbb8')
    for(let i=0;i<(f==='flamboyant'?14:12);i++)for(const sign of [-1,1]){
      const y=i/(f==='flamboyant'?16:14)+.045,l=.395*Math.pow(sin((i+2)*PI/(f==='flamboyant'?17:15)),.56)
      line(0,y,sign*l,y+.14,.008,'#ddddcc')
      for(let m=1;m<=12;m++)for(const s of [-1,1])leaflet(sign*l*m/12,y+.14*m/12,sign*(s*.85-.46),.059,.012)
    }
  } else if(['silkFloss','grandidier','baobab','kapok','money','umbrella','ipe'].includes(f)){
    line(0,0,0,.38,.013,'#bbbda4')
    const fingers=f==='umbrella'?5:f==='ipe'?2:3
    for(let i=-fingers;i<=fingers;i++)leaflet(0,.38,i*(fingers===5?.44:.51),.61-Math.abs(i)*.054,f==='money'?.095:.072)
  } else {
    const g=c.createLinearGradient(-.47,0,.47,0)
    g.addColorStop(0,'#e5e6bd');g.addColorStop(.27,'#c7d2ac');g.addColorStop(.48,'#edf0cd')
    g.addColorStop(.516,'#c5cba1');g.addColorStop(.77,'#e2e6bf');g.addColorStop(1,'#d0d7a6')
    c.fillStyle=g
    const stick=['sycamore','sweetgum'].includes(f)?.39:f==='aspen'?.31:f==='ginkgo'?.484:(f==='maple'||f==='bigleaf')||f==='japanese'?.29:f==='tulip'?.27:['palm','dragon','araucaria','marginata','corn','ponytail','joshua','kentia','chonta','traveler'].includes(f)?0:.105
    if(stick){
      const width=clamp(.009*p.leafLength/p.leafWidth,.022,.093)
      line(0,0,0,stick+.055,f==='ginkgo'?.027:width,'#b6b88c')
    }
    c.beginPath()
    let lobes:number[][]=[]
    if(f==='oak'){
      lobes=(p.form==='quercusMacrocarpa'?burOakOutline:oakOutline)(c,stick,variant)
    }else if(f==='ginkgo'){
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
    } else if(f==='orchid'||f==='maga'){
      const cleft=f==='orchid'?.73:1
      c.moveTo(0,stick)
      c.bezierCurveTo(-.58,-.06,-.69,.92,-.22,.98)
      c.quadraticCurveTo(-.1,1,0,cleft)
      c.quadraticCurveTo(.1,1,.22,.98)
      c.bezierCurveTo(.69,.92,.58,-.06,0,stick)
    } else if(f==='flame'||f==='bottle'&&juvenile||f==='parasol'||f==='commonFig'||f==='cucumber'){
      for(let i=0;i<5;i++){
        const a=(i-2)*.79
        for(let j=-24;j<=24;j++){
          const t=j/24,r=(.65-.112*Math.abs(i-2))*(f==='bottle'?.12+.88*cos(PI*.5*t)**1.3:.39+.61*cos(PI*.5*t)**.6)
          c.lineTo(r*sin(a+.395*t),.32+r*cos(a+.395*t))
        }
      }
    } else if(f==='breadfruit'){
      // Forari averages nine lateral lobes. Follow one margin outward
      // from the petiole, then return along the opposite margin.
      for(const side of [-1,1]){
        const count=side<0?5:4
        for(let i=0;i<count;i++){
          const j=side<0?i:count-1-i,y=stick+(.77-stick)*j/count
          const x=side*(.29+.18*sin(PI*(j+.5)/count))
          if(!i&&side>0)c.quadraticCurveTo(.12,.89,.08,.77)
          const step=(.77-stick)/count
          if(side<0){
            c.quadraticCurveTo(.81*x,y-.018,x,y+.127)
            c.quadraticCurveTo(x*.88,y+.174,side*.08,y+step)
          }else{
            c.quadraticCurveTo(x*.88,y+.174,x,y+.127)
            c.quadraticCurveTo(.81*x,y-.018,side*.08,y)
          }
        }
        if(side<0)c.quadraticCurveTo(-.12,.89,0,1)
      }
    } else if(f==='trumpet'){
      for(let j=0;j<=256;j++){
        const a=j*PI/128,r=.29+.19*cos(4*a)**2
        c.lineTo(r*sin(a),.51+r*cos(a))
      }
    } else if(f==='sweetgum'||f==='sycamore'){
      for(let j=-120;j<=120;j++){
        const a=j*PI/120,r=.48-.16*Math.abs(a)/PI
        const notch=(1+cos(a*5))*.5
        const d=r*((f==='sweetgum'?.52:.73)+(f==='sweetgum'?.48:.27)*notch**1.72)*(1+.05*sin(a*37))
        c.lineTo(d*sin(a),.51+d*cos(a))
      }
    } else if(f==='japanese'&&p.habit?.leafLobes===7){
      coralMapleOutline(c,variant)
    } else if(f==='japanese'){
      const five=p.habit?.leafLobes===5,count=five?2:3
      for(let l=-count;l<=count;l++){
        const a=l*(five?.79:.609)
        for(let j=-18;j<=18;j++){
          const t=j/18,r=(.68-.12*Math.abs(l))*(1-(five?.5:.76)*Math.abs(t)**.77)*(j%2?.952:1)
          const theta=a+(five?.39:.301)*t
          c.lineTo(r*sin(theta),.31+r*cos(theta))
        }
      }
      c.lineTo(0,stick)
    } else if((f==='maple'||f==='bigleaf')) {
      const half=[[0,1],[.064,.861],[.127,.917],[.105,.79],[.185,.818],[.118,.62],[.218,.68],[.23,.78],[.298,.72],[.423,.76],[.4,.658],[.488,.632],[.314,.511],[.4,.471],[.229,.429],[.32,.38],[.402,.38],[.331,.334],[.366,.267],[.24,.28],[.201,.212],[.113,.282],[0,.304]]
      for(const v of half)c.lineTo(v[0],v[1])
      for(const v of half.reverse())c.lineTo(-v[0],v[1])
    } else {
      for(const side of [-1,1])for(let j=0;j<=100;j++){
        const t=side<0?j/100:1-j/100,y=stick+t*(1-stick)
        let w=sin(t*PI)**.75
        if(['apple','cherry','pear','peach'].includes(f))
          w=sin(t*PI)**(f==='pear'?.55:f==='peach'?.83:.74)*(1.15-.34*t+.041*(j%2))
        if(['kentia','chonta','marginata','corn','ponytail','joshua'].includes(f))w=(1-t)**.53*(.75+.62*sin(PI*t))
        if(f==='horoeka'&&juvenile)w=(1-t)**.43*(.81+.27*(j%3===0?1:0))
        if(f==='euphrates')w=juvenile?sin(PI*t)**.73:sin(PI*t**1.22)**.51*(.93+.09*(j%5===1&&t>.41?1:0))
        if(f==='daisy')w*=1.12-.27*t+.038*(j%2)
        if(f==='cabbage')w=sin(PI*t**1.38)**.49
        if(f==='rainbow')w*=1.17-.36*t
        if(f==='bottlebrush')w=sin(PI*t)**.56
        if(f==='cashew')w=sin(PI*t**1.51)**.46
        if(f==='ohia')w=sin(PI*t)**.57
        if(f==='jackfruit')w=sin(PI*t)**.66
        if(f==='rubber')w=sin(PI*t)**.55*(1-.12*t)
        if(f==='weeping')w*=1.22-.54*t-.25*Math.exp(-((t-.87)**2)/.007)
        if(f==='fiddle')w=Math.pow(sin(PI*t),.43)*(1.04-.41*Math.exp(-((t-.41)**2)/.025)+.08*sin(41*t))
        if(f==='plumeria')w=sin(PI*t**1.56)**.58
        if(f==='dentelle')w*=.93+.061*(j%2)
        if(f==='cork')w*=.9+.09*sin(t*61)
        if(f==='jabuticaba')w*=1.13-.21*t
        if(f==='nutmeg')w*=1.16-.41*t+.052*sin(38*t)
        if(['traveler'].includes(f))w=sin(PI*t)**.28*(1-.21*(j%13===0?1:0))
        if(f==='coffee')w*=1+.061*sin(46*t)
        if(f==='pomegranate'||f==='olive')w=w**.71*(.94+.12*t)
        if(f==='magnolia'||f==='avocado')w=w**.86*(.83+.36*t)
        if(f==='mango'||f==='cacao')w*=1.05-.17*t-.11*Math.exp(-((t-.88)**2)/.007)
        if(f==='orange')w=t<.17?.13*sin(t/.17*PI):sin((t-.17)/.83*PI)**.66
        if(f==='aspen')w=sin(PI*t**.82)**.48*(1+.039*sin(112*t))
        if(f==='judas'||f==='dove')w=sin(PI*t**.64)**(f==='judas'?.44:.64)*(f==='dove'?1+.047*sin(92*t):1)
        if(f==='shea'||f==='yulan')w=sin(PI*t**1.38)**.59
        if(f==='sakura')w=sin(PI*t**.83)**.79*(1+.041*sin(118*t))
        if(f==='queens')w=sin(PI*t)**.59
        if(f==='barringtonia')w=sin(PI*t**1.6)**.54
        if(f==='strangler'||f==='apitong'||f==='blackMangrove')w=sin(PI*t)**.58
        if(f==='sandbox')w=sin(PI*t**.56)**.62*(1+.035*sin(150*t))
        if(f==='banksia')w=sin(PI*t**1.3)**.43*(.91+.114*sin(112*t))
        if(f==='cannonball')w=sin(PI*t**1.26)**.57
        if(['paperBirch','elm','hornbeam','chestnut','lime'].includes(f)){
          const t0=f==='elm'?t+.076*side*sin(PI*t):t
          w=sin(PI*t0**(f==='lime'?.49:f==='paperBirch'?.76:.92))**.67*(1+(f==='chestnut'?.099:.051)*sin(89*t)+.027*sin(174*t))
        }
        if(p.form==='eriobotryaJaponica'){
          const tooth=(t*19+.14*side+variant*.37)%1
          w=sin(PI*t**1.28)**.53*(.96+(t>.18?.079*tooth:0))
        }
        if(f==='liveOak')w=sin(PI*t**1.27)**.62
        if(f==='lenga')w=sin(PI*t**1.02)**.61*(1+.071*sin(10*PI*t)+.053*sin(20*PI*t))
        if(f==='beech')w=sin(PI*t**.91)**.68*(1+.052*sin(74*t))
        if(f==='blackwood')w=sin(PI*t)**.63
        if(f==='zelkova')w=sin(PI*t**.84)**.68*(1+.118*sin(42*t+side))
        if(f==='lomatia')w=sin(PI*t)**.46*(.18+.86*((1+sin(t*53+side-1.8))/2)**.43)
        if(f==='birch')w=Math.min(1,t*3.5)*(1-t)*1.4+sin(t*121)*.041
        if(f==='palm'||f==='dragon')w=(1-t)**.45*(.84+.43*sin(PI*t))
        if(f==='araucaria')w=1-t*t
        if(f==='banyan'||f==='mangrove'||f==='brazil'||(f==='gum'&&juvenile))w=sin(PI*t)**.5
        if(f==='willow')w+=.023*sin(t*164)
        const edge=1+.024*sin(19*t+side+variant)+.012*sin(51*t+side*4+variant*3)
        c.lineTo(.464*w*side*edge+(f==='gum'&&!juvenile?.1*sin(t*PI):.012*sin(2*PI*t)),y)
      }
    }
    c.closePath();c.fill()
    c.lineWidth=.004;c.strokeStyle='#f6eaaa93';c.stroke()
    if(f==='blackwood')for(const i of [-2,-1,1,2]){
      c.beginPath();c.moveTo(0,stick);c.quadraticCurveTo(i*.29,.48,0,.99)
      c.strokeStyle='#faf7b4a0';c.lineWidth=.009;c.stroke()
    }
    if(f==='marginata'){c.strokeStyle='#bd2939';c.lineWidth=.049;c.stroke()}
    c.save();c.clip()
    const joint=c.createLinearGradient(0,stick,0,stick+.32)
    joint.addColorStop(0,'#342f176e');joint.addColorStop(1,'#59402200')
    c.fillStyle=joint;c.fillRect(-.5,0,1,1)
    if(f==='ginkgo'){
      for(let j=-11;j<=11;j++)for(const step of [-1,1])for(const k of [-1,1]){
        const a=j*.108,b=a+step*.027,d=b+k*.0135
        const X=(r:number,a:number)=>r*sin(a)*1.047,Y=(r:number,a:number)=>stick+r*(.145+.855*cos(a))
        line(0,stick,X(.14,a),Y(.14,a),.004,'#f1f8bd')
        line(X(.14,a),Y(.14,a),X(.27,b),Y(.27,b),.003,'#edf6c7')
        line(X(.27,b),Y(.27,b),X(.55,d),Y(.55,d),.002,'#ffffe4')
      }
    }else if(p.form==='eriobotryaJaponica'){
      loquatRibs(c,stick,variant)
    }else if(f==='cinnamon'){
      for(const i of [-1,0,1]){
        c.beginPath();c.moveTo(0,stick);c.quadraticCurveTo(i*.62,.53,0,.986)
        c.strokeStyle='#fffa94';c.lineWidth=.014;c.stroke()
      }
    }else if(f==='breadfruit'){
      vein(c,0,stick,0,1,.021,12)
      for(const side of [-1,1]){
        const count=side<0?5:4
        for(let j=0;j<count;j++){
          const y=stick+(.77-stick)*j/count
          vein(c,0,y+.024,side*.49,y+.128,.013,7)
        }
      }
    }else if(f==='oak'){
      for(const [x,y,base] of lobes)vein(c,0,base,x,y,.006,9,.073*Math.sign(x))
      for(const side of [-1,1])vein(c,0,.79,side*.14,.944,.004,5)
      vein(c,0,stick,0,.99,.014)
    }else if((f==='maple'||f==='bigleaf')){
      for(const side of [-1,1]){
        vein(c,0,.306,side*.422,.759,.009,10,side*.03)
        vein(c,0,.306,side*.365,.272,.007,8)
        for(const [x,y,a,b] of [[.066,.377,.23,.78],[.2,.511,.488,.632],[.12,.294,.4,.38],[0,.55,.185,.818],[0,.696,.127,.918]])
          vein(c,side*x,y,side*a,b,.005,6)
      }
      vein(c,0,stick,0,1,.013,12)
    }else if(['sycamore','sweetgum','orchid','maga','commonFig','cucumber','japanese'].includes(f)){
      const step=f==='japanese'?(p.habit?.leafLobes===5?.79:.609):f==='flame'||f==='bottle'&&juvenile||f==='parasol'||f==='commonFig'||f==='cucumber'?.79:.38
      for(let k=-Math.floor(1.9/step);k<=Math.floor(1.9/step);k++)
        vein(c,0,stick,.8*sin(k*step),stick+.8*cos(k*step),.008,11)
    }else{
      const parallel=['plumeria','traveler','corn','marginata'].includes(f)
      if(parallel)for(let k=0;k<33;k++)for(const sign of [-1,1]){
        const t=(k+.5)/34
        if(['corn','marginata'].includes(f))line(sign*t*.31,0,sign*t*.05,.94,.003,'#fffede77')
        else line(0,t,.51*sign,t+.103,.006,'#feffdb99')
      }
      if(!parallel)for(const side of [-1,1]){
        if(f==='dogwood')for(let j=0;j<6;j++){
          const y=stick+j*.115
          c.beginPath();c.moveTo(0,y);c.quadraticCurveTo(side*(.67-.088*j),y+.13,side*.105,.93)
          c.lineWidth=.006;c.strokeStyle='#ffffecba';c.stroke()
        }
        else for(let j=0;j<10;j++){
          const t=(j+.26+rng()*.34)/11,y=stick+t*(1-stick)
          const x=side*(.31+.19*sin(PI*t)),rise=(1-y)*(.23+.1*rng())
          vein(c,0,y,x,y+rise,f==='fiddle'?.011:.0057-.002*t,8,side*(.085+.06*rng()))
        }
      }
      vein(c,0,stick,0,1,f==='fiddle'?.024:.013)
    }
    c.restore()
  }
}
