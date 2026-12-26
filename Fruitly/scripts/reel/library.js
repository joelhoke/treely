import {randomSource} from '../../../src/engine/index.ts'
import {varieties} from '../../../src/engine/fruitly/index.ts'
import {ramp,cream,lime} from '../../../scripts/reel/design.js'

// Pull back from a handful of orchard studies to every plate in the picker.
// The central gutter stays fixed so the two numbers never cross the fruit.
export async function library(c,w,h,g,image){
  const v=h>w,cols=v?12:21,rows=v?7:4
  const {title,mono,layer,line}=g
  const fruits=await Promise.all(varieties.map(async f=>({
    key:f.key,im:await image('/Fruitly/plates/'+f.key+'.webp')
  })))
  const count=fruits.length,kinds=new Set(varieties.map(f=>f.kind)).size
  if(count!==rows*cols*2-1)throw Error('Reframe the collection for the new study count')
  const preferred=['gala','rambutan','starfruit','bottle','valencia','pear','pine','granny','chestnut','moro','redhaven',
    'cacao','regina','forari','flame','pomegranate','mango','commonFig','lychee','jackfruit','fantasia','lapins','banyan','durian']
  const near=preferred.map(key=>fruits.find(f=>f.key===key))
  const rest=fruits.filter(f=>!near.includes(f))
  const rand=randomSource(1106)
  for(let i=rest.length-1;i>0;i--){
    const j=Math.floor(rand()*(i+1))
    ;[rest[i],rest[j]]=[rest[j],rest[i]]
  }
  const slots=[]
  const gap=v?222:151
  const dx=(w-44)/cols,dy=(h*.5-gap-18)/rows
  for(const side of [-1,1])for(let row=0;row<rows;row++){
    const n=cols-Number(row===rows-1&&side===1)
    for(let col=0;col<n;col++){
      const x=col-(n-1)/2
      slots.push({x,row,side,order:Math.hypot(x,row*(v?1.2:2.5))+.52*rand()})
    }
  }
  slots.sort((a,b)=>a.order-b.order)
  slots.forEach((slot,i)=>slot.im=(i<near.length?near[i]:rest[i-near.length]).im)
  return t=>{
    const zoom=1+(v?1.48:1.7)*(1-ramp(t,5.91,7.26))**1.25
    const bg=c.createRadialGradient(w/2,h/2,72,w/2,h/2,1200)
    bg.addColorStop(0,'#1b2928');bg.addColorStop(1,'#080d10')
    c.fillStyle=bg;c.fillRect(0,0,w,h)
    for(const {x,side,row,im,order} of slots){
      const fly=ramp(t,5.79+order*.012,6.17+order*.015)
      const px=w/2+(x*dx+side*16*(zoom-1)*(row%2?-1:1))*zoom
      const py=h/2+side*(gap+dy*(row+.5)*zoom+(1-fly)*109)
      const size=Math.min(dx,dy)*zoom*(.69+.33*fly)
      if(Math.abs(px-w/2)>w/2+size||Math.abs(py-h/2)>h/2+size)continue
      layer(fly,()=>c.drawImage(im,px-size/2,py-size/2,size,size))
    }
    const alpha=ramp(t,5.86,6.12)
    layer(alpha,()=>{
      const y=h/2+(1-alpha)*26
      const head={align:'center',color:cream}
      if(v){
        title(count+' studies',w/2,y-40,153,head)
        title('Fruit & cones',w/2,y+60,91,{...head,ital:true})
      }else title(count+' fruit & cone studies',w/2,y+18,142,head)
      const offset=v?151:103
      mono('ACROSS '+kinds+' TREE SPECIES',w/2,y+offset,v?36:33,{color:lime,align:'center'})
      const edge=v?318:290
      for(const sign of [-1,1])line(w/2+sign*edge,y+offset-12,w/2+sign*(edge+65),y+offset-12,lime,2)
    })
  }
}
