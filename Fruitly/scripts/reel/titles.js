import {icon} from '../../layout.ts'
import fruitIcon from '../../fruitly.svg'
import {mix} from '../../../src/engine/index.ts'
import {ramp,lime,cream,ink} from '../../../scripts/reel/design.js'

export async function titles(w,h,c,g,image){
  const v=h>w,left=v?w/2:120,align=v?'center':'left'
  const {text,title,mono,line,rect,circle,layer,gradient,mark}=g
  const art={}
  for(const name of ['section','cross','right','left']){
    for(const [suffix,color] of [['',cream],['-green',ink],['-lime',lime]]){
      const svg=icon(name,164).replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" ').replaceAll('currentColor',color)
      art[name+suffix]=await image('data:image/svg+xml,'+encodeURIComponent(svg))
    }
  }
  function symbol(name,x,y,size){
    c.drawImage(art[name],x-size/2,y-size/2,size,size)
  }
  function pointer(t,x,y,size=1){
    const hit=ramp(t,-.09,0)*(1-ramp(t,0,.17))
    const pulse=ramp(t,0,.38)
    c.save();c.translate(x,y);c.scale(size,size)
    c.shadowColor='#0008';c.shadowBlur=8
    layer(1-pulse,()=>{
      circle(0,0,30+pulse*31,'#eefab327')
      rect(-29-pulse*33,-29-pulse*33,58+pulse*66,58+pulse*66,null,66,cream,2.5)
    })
    circle(0,0,17-5*hit,'#10201bd1');circle(0,0,13-5*hit,cream)
    c.restore()
  }
  function eyebrow(label,y){
    mono(label,v?left:left+84,y,v?38:33,{align,color:lime,spacing:v?3.6:3.1})
    if(!v)line(left,y-12,left+56,y-12,lime,2)
  }
  // Match Studio's .brand lettering and icon proportions. Measure the
  // complete line once so the portrait subtitle centers as a single unit.
  const apple=await image(fruitIcon)
  function subtitle(x,y){
    const size=v?84:77,brand=size*.92,width=brand*36/29,height=width*42/40
    x+=title('Now with the',x,y,size)+size*.2
    c.drawImage(apple,x,y-size*.36-height/2,width,height)
    x+=width+brand*6/29
    x+=text('Fruitly',x,y,brand,{w:580,spacing:-brand*1.65/29})+size*.23
    return x+title('studio',x,y,size)
  }
  c.save()
  c.globalAlpha=0
  const subtitleWidth=subtitle(0,0)
  c.restore()
  const subtitleX=v?(w-subtitleWidth)/2:left
  function hero(k){
    if(v)gradient(0,0,0,790,[[0,'#051311ee'],[.68,'#06141596'],[1,'#08181600']])
    else gradient(0,0,1090,0,[[0,'#041412ef'],[.64,'#051411a4'],[1,'#07151200']])
    const intro=1-ramp(k,1.66,1.95)
    layer(intro,()=>{
      const size=v?135:147
      mark(v?w/2-size*1.92:120,(v?345:488)-16*(1-intro),size)
      const base=v?504:677
      const show=ramp(k,-1.14,-.64)
      layer(1-ramp(k,-1.4,-1.05),()=>title('From bloom to fruit',left,base,v?111:104,{align}))
      layer(show,()=>subtitle(subtitleX,base-(v?21:37)+18*(1-show)))
    })
    const call=ramp(k,1.88,2.13)*(1-ramp(k,3.73,3.99))
    layer(call,()=>{
      c.translate(0,19*(1-call))
      eyebrow('TREELY  /  INSPECT',v?243:382)
      title('See inside on the tree',left,v?376:516,v?110:103,{align})
      const x=v?129:left,y=v?492:638
      const picked=k>=2.5
      rect(x,y-46,233,92,picked?'#233627':'#102323df',46,picked?lime:'#ffffff69',2)
      symbol('section'+(picked?'-lime':''),x+49,y,41)
      text('Section',x+85,y+12,35,{w:550,color:picked?lime:cream})
      rect(x+249,y-46,573,92,lime,46)
      text('Inspect in Fruitly Studio',x+290,y+12,37,{w:565,color:ink,spacing:-1.1})
      symbol('right-green',x+774,y+1,34)
      layer(ramp(k,2.05,2.29)*(1-ramp(k,3.82,3.97)),()=>{
        const a=ramp(k,2.1,2.5),b=ramp(k,3.21,3.77)
        pointer(k<3?k-2.5:k-3.77,x+188-96*(1-a)+b*579,y+24+(1-a)*102+39*Math.sin(Math.PI*b),.85)
      })
    })
  }
  function varieties(t,btn){
    const ratio=w/innerWidth
    layer(ramp(t,5.15,5.36)*(1-ramp(t,5.84,6.03)),()=>{
      const u=1-ramp(t,5.16,5.74)
      pointer(t-5.74,(btn.right-15)*ratio+u*(v?160:295),(btn.bottom-5)*ratio+u*241,.76)
    })
  }
  function macro({key,name},elapsed){
    const head=key==='sycamore'||key==='banksia'
    if(v)gradient(0,0,0,735,[[0,'#080e10fa'],[.53,'#080f11df'],[1,'#080f1100']])
    else gradient(0,0,1040,0,[[0,'#080f119c'],[.62,'#080f11a2'],[1,'#080f1100']])
    eyebrow(head?'NEW MODELS':'NEW TEXTURES',v?267:471)
    const size=head?(v?126:key==='banksia'?113:101):151
    const baseline=(v?430:631)-(151-size)*.54
    title(name,left,baseline+12*(1-ramp(elapsed,0,.31)),size,{align})
  }
  function swipe(t,points){
    const change=ramp(t,11.49,11.89),first=1-ramp(t,12.02,12.17),second=ramp(t,12.15,12.34)
    const base=v?407:602,tag=base-158,x=v?540:347,y=tag-12
    layer(1-ramp(t,12.01,12.25),()=>{
      for(const side of [-1,1]){
        const here=x+side*200
        const hit=side>0&&t>11.16
        circle(here,y,34,hit?lime:'#ffffff1c')
        symbol((side>0?'right':'left')+(hit?'-green':''),here,y,34)
      }
      layer(1-ramp(t,11.29,11.56),()=>pointer(t-11.17,x+220,y+16+39*(1-ramp(t,11,11.16)),.72))
    })
    const a=change<.5,settle=ramp(t,11.99,12.29)
    layer(Math.abs(1-2*change),()=>{
      mono(a?'PEAR':'POMEGRANATE',x+settle*(left+210-x)*(v?0:1),tag,v?38:33,
        {color:lime,align:'center',spacing:3})
      if(!v)layer(settle,()=>line(left,tag-12,left+54,tag-12,lime,2))
    })
    layer(first,()=>title('Fruitly Studio',left,base-18*(1-first),v?141:132,{align}))
    layer(second,()=>title('Swipe to slice',left,base+20*(1-second),v?141:132,{align}))
    layer(ramp(t,12.22,12.43)*(1-ramp(t,13,13.2)),()=>{
      const [a,b]=points,p=ramp(t,12.4,12.985)
      const x=mix(a[0],b[0],p),y=mix(a[1],b[1],p)
      c.lineCap='round'
      c.shadowColor='#b9ee52';c.shadowBlur=13
      line(a[0],a[1],x,y,'#d6fa79aa',13)
      line(a[0],a[1],x,y,cream,5)
      circle(a[0],a[1],6,cream)
      pointer(t-12.4,x,y)
    })
  }
  function preset(t){
    layer(1-ramp(t,16.92,17.2),()=>{
      const base=v?354:519
      eyebrow('VALENCIA ORANGE',base-126)
      title('Pick a cross section',left,base,v?112:105,{align})
      const x=v?left-356:left,y=base+116
      const on=t>=15.5
      rect(x,y-54,712,108,'#101a1ce0',32,'#ffffff44',2)
      const slide=ramp(t,15.435,15.55)
      if(slide>0)layer(slide,()=>rect(x+358+18*(1-slide),y-45,327+18*slide,90,lime,25))
      for(const [i,label] of ['Lengthwise','Across'].entries()){
        const active=i===1&&on
        const start=x+(i?413:34)
        symbol('cross'+(active?'-green':''),start+19,y,39)
        text(label,start+59,y+13,39,{w:535,color:active?ink:cream,spacing:-.9})
      }
      layer(ramp(t,14.76,14.97)*(1-ramp(t,15.7,15.94)),()=>{
        const p=1-ramp(t,14.79,15.5)
        pointer(t-15.5,x+635-p*262,y+23+155*p)
      })
    })
  }
  return {hero,varieties,macro,swipe,preset}
}
