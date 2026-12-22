import * as T from 'three'
import {ramp,type Frame} from '../../engine/fruitly/index.js'
import {grid,stone} from './geometry.js'
import {contour} from './morphology.js'

const {PI,cos,sin,sqrt,pow,min,max}=Math,tau=2*PI
type Shell='outer'|'inside'|'hole'|'skin'
type Add=(name:string,g:T.BufferGeometry,x:number,y:number,z:number,dx:number,dy:number,dz:number,
  color:string|T.Color,layer:number,show?:Shell)=>T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
type Shape=(key:string,create:()=>T.BufferGeometry)=>T.BufferGeometry
// A separate, tapered woody scale with a thicker shield at its free end.
// Local X is radial, local Y is along the axis.
function scale(){
  return grid(20,16,(u,v)=>{
    const a=u*tau,x=sin(PI*(v-.5)),r=pow(max(0,cos(PI*(v-.5))),.61)*(.76+.32*x)
    return [x*.5,r*sin(a)*.5-.085*x*x,r*cos(a)*.5]
  },true)
}
// The narrow heel of a conifer scale joins the axis. A ridged shield
// widens toward the outside and folds around the central growth scar.
function coneScale(thin:boolean,close:boolean){
  return grid(close?32:14,close?28:12,(u,v)=>{
    const a=u*tau,theta=a+.055*sin(6*a)
    const end=ramp(v,.7,1)
    const r=pow(v,.54)*pow(max(0,1-end),.44)
    const facet=.95+.047*cos(6*a)+.02*cos(3*a)
    const shield=(thin?.23:.39)*r*ramp(v,.02,.76)
    const x=-.5+v+.072*end*end-.026*end*sin(a)*r
    const y=(thin?.56:.8)*r*sin(theta)*.52-.14*v*v+.087*r*cos(a)**2
    return [x+shield*.09*facet,y,.53*r*cos(theta)*facet]
  },true)
}
export function segmented(f:Frame){
  const p=f.h.v.profile
  return p&&(f.h.v.kind==='sandbox'||p.anatomy==='cone'||p.anatomy==='aggregate'||p.releaseSeeds&&f.opening>0)
}
export function structures(f:Frame,cut:boolean,close:boolean,add:Add,shape:Shape,ball:(n?:number)=>T.BufferGeometry,cupOnly=false){
  const {h,width:w,height:l,progress:t}=f,{v,phase}=h,p=v.profile!
  const {anatomy:a}=p
  const z=w*p.depth,grow=ramp(t,0,.54),filled=f.day>=h.set&&h.seeds>0
  const embryo=.15+.85*grow
  const brown=new T.Color('#bdca75').lerp(new T.Color(v.skin),ramp(t,.33,.94))
  const coat=new T.Color('#ffefc2').lerp(new T.Color('#68331b'),ramp(t,.12,.74))
  // Most uncut specimens require no auxiliary sphere at all.
  const unit=()=>ball(close?18:10),fine=()=>ball(close?38:14)
  const blade=()=>shape('scale',scale)
  const part=(name:string,x:number,y:number,b:number,dx:number,dy:number,dz:number,color:string|T.Color,layer=3,show?:Shell)=>
    add(name,unit(),x*w,y*l,b*z,dx*w,dy*l,dz*z,color,layer,show)
  const shell=(name:string,x:number,y:number,b:number,dx:number,dy:number,dz:number,color:string|T.Color,layer=3,show?:Shell)=>
    add(name,fine(),x*w,y*l,b*z,dx*w,dy*l,dz*z,color,layer,show)
  const radial=(o:T.Mesh,angle:number,tilt=0)=>{
    o.rotation.order='YXZ';o.rotation.y=-angle;o.rotation.z=tilt
    return o
  }
  const seed=(x:number,y:number,b:number,dx:number,dy:number,dz:number,ang=0,visible=false)=>{
    const size=embryo
    const seed=part(filled?'Seed coat':'Ovule',x,y,b,dx*size,dy*size,dz*size,coat,5,visible?'inside':undefined)
    radial(seed,ang)
    if(filled&&cut)radial(part('Kernel',x,y,b,dx*size*.78,dy*size*.87,dz*size*.76,'#fbe5a0',6),ang)
  }
  if(v.kind==='rimu'){
    // A naked seed sits clear of the fleshy cone. There is no second,
    // enclosed seed inside the receptacle.
    const d=.29+.71*grow,y=-.174-.166*d
    shell(filled?'Exposed seed':'Ovule',0,y,0,.64*d,.39*d,.64*d,filled?'#38291e':'#bdb06d',0,'outer')
    if(cut&&filled)shell('Kernel',0,y,0,.46*d,.31*d,.46*d,'#ffdf9e',4)
    return
  }
  if(v.kind==='sandbox'){
    // One flattened seed per chamber. The radial walls remain separate
    // solids, so an oblique cut through an opening can reveal air.
    const g=shape('chamber'+close,()=>grid(close?32:12,close?28:10,(u,q)=>{
      const y=sin((q-.5)*PI),r=pow(max(0,1-y*y),.46),a=tau*u
      const x=.24*r*cos(a)
      return [x,.49*y,.221*(.257+x)*r*sin(a)]
    },true))
    shell('Receptacle',0,.375,0,.38,.275,.38,'#845333',0,'outer')
    const split=pow(f.opening,4)
    for(let i=0;i<p.seeds;i++){
      const theta=phase+tau*i/p.seeds,r=.257+.261*split,x=r*cos(theta),b=r*sin(theta),y=-.16*split
      const shade=brown.clone().multiplyScalar(.94+.11*cos(i*13+h.skinPhase))
      radial(add('Chamber wall',g,x*w,y*l,b*z,w,l,z,shade,0,'outer'),theta,-1.13*split)
      if(!cut||f.released)continue
      radial(part('Locule',x,y,b,.34,.73,.082,'#573019',1),theta,-1.13*split)
      const d=filled?embryo:.14
      radial(part(filled?'Seed coat':'Ovule',x,y,b,.30*d,.61*d,.072*d,coat,2),theta,-1.13*split)
      if(filled)radial(part('Kernel',x,y,b,.258*d,.56*d,.059*d,'#ffdfaa',3),theta,-1.13*split)
    }
    return
  }
  if(a==='cone'||a==='aggregate'){
    const tall=v.aspect>1.5,round=p.shape==='round',n=p.seeds
    const axis=a==='cone'?'Cone axis':'Receptacle'
    const paired=v.kind==='banksia'||v.kind==='sheoak'
    const diam=paired?.57:.245
    shell(axis,0,0,0,diam,.974,diam,'#805129',0,'skin')
    if(cut)shell('Core column',0,0,0,diam*.61,.938,diam*.61,'#ddaf6b',1)
    const thin=tall||v.kind==='larch'||v.kind==='redcedar'
    const woody=a==='cone'?shape('shield'+close,()=>coneScale(thin,close)):blade(),bract=v.kind==='douglas'||v.kind==='bristle'
    for(let i=0;i<n;i++){
      const q=(i+.5)/n,y=.44-.88*q,theta=phase+i*2.399963
      const flare=pow(sin(PI*q),round?.47:.64)*(round?1:1+.47*y)
      const radius=.17+.325*flare
      const width=(.85+flare)*min(.235,1.56/sqrt(n))*(1-.29*f.opening)
      const height=l*min(.28,tall?.76/sqrt(n):1.14/sqrt(n))*(1-.29*f.opening)
      const tilt=-(tall?.75:.52)+.36*f.opening-.09*sin(i*11)
      const len=(radius-.05)*w/cos(tilt)
      const ctr=(radius+.05)/2,x=cos(theta),b=sin(theta)
      const shade=brown.clone().multiplyScalar(.85+.23*cos(17*i+h.skinPhase))
      const name=a==='cone'?'Cone scale':v.kind==='tulip'?'Samara':'Fruit unit'
      if(paired){
        // Paired woody lips pivot about the same point on the spike.
        const label=v.kind==='banksia'?'Follicle lip':'Bract pair'
        const lip=w*(radius-.13)
        for(const sign of [-1,1]){
          const pivot=sign*(.127+.385*f.opening)
          const lift=lip*.5*sin(pivot)
          const center=.13*w+lip*.5*cos(pivot)
          radial(add(label,woody,center*x,l*y+lift,center*b,lip,height*.61,w*width,shade,0,'outer'),theta,pivot)
        }
        if(filled&&!f.released&&(cut||close)){
          const inner=radius*.71
          radial(part('Wing',x*inner,y,b*inner,.16,.019,.121,'#dfb670',0,'outer'),theta)
          radial(part('Scale seed',x*inner,y,b*inner,.091,.044,.088,coat,1,'inside'),theta)
          if(cut)radial(part('Kernel',x*inner,y,b*inner,.067,.032,.065,'#fbe6ad',2),theta)
        }
        continue
      }
      radial(add(name,woody,w*x*ctr,l*y,z*b*ctr,len,height,w*width,shade,0,'outer'),theta,tilt)
      if(bract&&close)radial(part('Bract',x*radius,y-.028,b*radius,.14,.036,.062,'#e6b578',0,'outer'),theta,-.65)
      if(filled&&!f.released&&(cut||close)){
        const d=min(.14,1.06/sqrt(n))*embryo,r=radius*(.54+.16*f.opening)
        const center=y+height/l*.35-.032*f.opening
        const red=v.kind==='magnolia'||v.kind==='yulan'
        radial(part('Scale seed',r*x,center,r*b,d,d*w/l*.83,d*.59,red?'#ca3317':coat,1,'inside'),theta,tilt*.6)
        if(cut)radial(part('Kernel',r*x,center,r*b,d*.74,d*w/l*.61,d*.4,'#efce88',2),theta,tilt*.6)
      }
    }
    return
  }
  if(segmented(f)){
    // Each open valve is a closed shell of its own. Do not cap the air
    // between the two walls, even when a later swipe crosses a prior face.
    const n=a==='pods'?2:['hevea','goldenRain','traveler'].includes(v.kind)?3:5
    for(let i=0;i<n;i++){
      const middle=phase+i*tau/n
      const g=grid(close?44:20,close?96:38,(u,q)=>{
        const y=sin((q-.5)*PI),a=middle+cos(u*tau)*PI/n
        const [x,b,d]=contour(f,a,y,close)
        // Outer sweep winds in the direction of increasing azimuth. Return
        // inside the wall, tapering thickness to zero at the two poles.
        const s=1-.08*(1+sin(u*tau))*(1-y*y),opening=.38*f.opening*(1-y)*.5
        return [x*s+opening*cos(middle),b,d*s+opening*sin(middle)*p.depth]
      },true)
      add('Valve',g,0,0,0,w,l,w,brown,0,'skin')
    }
  }
  if(v.kind==='pomegranate'||v.kind==='persimmon'){
    const end=v.kind==='pomegranate',n=end?6:4
    const y=end?-.467:.405,sepals=blade()
    for(let i=0;i<n;i++){
      const theta=phase+i*tau/n,r=end?.098:.152
      radial(add('Calyx lobe',sepals,r*w*cos(theta),l*y,r*z*sin(theta),
        w*(end?.194:.461),l*(end?.059:.079),w*(end?.106:.211),
        end?'#943c23':'#687127',0,'outer'),theta,end?-1.1:-.26)
    }
  }
  if(a==='nut'&&(!f.released||cupOnly)){
    // Sweep up the inside of the cup and back over its rim. At
    // abscission the acorn travels alone, leaving this bowl on the twig.
    const cup=shape('cup'+close,()=>grid(close?60:22,close?40:16,(u,q)=>{
      const a=tau*u,side=sin((q-.5)*PI),arc=PI*.5*(1-Math.abs(side))
      const r=(.47+.044*Math.tanh(side*15))*sin(arc)
      return [r*cos(a),.192+(.298+.061*side)*cos(arc),r*sin(a)]
    },true))
    add('Cup',cup,0,0,0,w,l,z,'#7e542c',0,'outer')
    if(close)for(let i=0;i<80;i++){
      const angle=2.4*i+phase,y=(i+.5)/80,r=.509*sqrt(1-y*y)
      radial(part('Cup scale',r*cos(angle),.206+.338*y,r*sin(angle),.107,.078,.15,i%2?'#805f36':'#926b37',0,'outer'),angle,-.78*y)
    }
    if(cupOnly)return
  }
  if(a==='wing'){
    const n=v.kind==='apitong'?2:v.kind==='cabbage'?13:v.kind==='hornbeam'?3:1
    for(let i=0;i<n;i++){
      const theta=phase+i*tau/n
      const angle=v.kind==='elm'?0:v.kind==='cabbage'?-.55:-.21
      const vein=v.kind==='cabbage'?.02:v.kind==='elm'?.962:.56
      // The membrane is thin through the depth. Its vein starts at the
      // seed-bearing end, independent of the viewer's direction.
      const offset=-.27*l*sin(angle)
      const wing=add('Wing',fine(),offset*cos(theta),.069*l,offset*sin(theta),w*vein,.84*l,.077*z,'#ceb477',0,'outer')
      radial(wing,theta,angle)
      if(close&&v.kind!=='cabbage'&&angle)for(const k of [-1,0,1]){
        const reach=offset+w*vein*k*.095
        const rib=add('Wing vein',unit(),reach*cos(theta),.069*l,reach*sin(theta),.021*w,.702*l,.088*z,'#a17d46',0,'outer')
        radial(rib,theta,angle-.14*k*w/l)
      }
    }
  }
  if(a==='cashew'&&filled){
    const nut=shell('Nut',.09,-.58,0,.53,.28,.38,'#737044',0,'outer')
    nut.rotation.z=.57
    if(cut)shell('Kernel',.09,-.58,0,.39,.17,.23,'#f9ddaa',2).rotation.z=.57
  }
  if(v.kind==='mangrove'&&filled){
    const length=1.96*ramp(t,.09,.93)
    if(length>.001){
      const y=-.4-length*.5
      shell('Propagule',0,y,0,.255,length,.255,'#83923e',0,'outer')
      if(cut)shell('Embryo',0,y,0,.14,length*.98,.14,'#ede0b0',2)
    }
  }
  if((p.surface==='spines'||a==='multiple')&&t>0){
    const n=v.kind==='horse'?65:close?288:86
    const hair=v.kind==='rambutan'||v.kind==='chestnut'
    const spikes=v.kind==='breadfruit'?ball(close?12:8):shape('point',()=>{
      if(!hair)return new T.ConeGeometry(.5,1,v.kind==='durian'?5:8)
      // Flexible, recurved hairs on rambutan. Stiffer needles in a burr.
      const bend=v.kind==='rambutan'?1.4:.29
      return grid(7,9,(u,q)=>{
        const r=.46*pow(1-q,.65)
        return [r*cos(u*tau)+bend*q*q,q-.5,r*sin(u*tau)]
      },true)
    })
    for(let i=0;i<n;i++){
      const y=(i+.5)*2/n-1,theta=phase+i*2.399963,rad=sqrt(1-y*y)
      const [x,b,d]=contour(f,theta,y,close)
      const axis=new T.Vector3(cos(theta)*rad,y*w/l,sin(theta)*rad).normalize()
      const len=w*(hair?.185:a==='multiple'?.054:.115)*(.84+.15*cos(i*52))*embryo
      const size=w*(hair?.033:1.95/sqrt(n))*embryo
      const tip=add(a==='multiple'?'Floret':'Spine',spikes,
        x*w+axis.x*len*.34,b*l+axis.y*len*.34,d*w+axis.z*len*.34,size,len,size,
        brown.clone().multiplyScalar(.95+.26*sin(i*9+h.skinPhase)),0,'outer')
      tip.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis)
      if(hair)tip.rotateY(theta+.63*sin(17*i))
    }
  }
  if(!cut&&!segmented(f))return
  // Inside an unopened ovary, distinguish the ovules from the kernels,
  // pulp and hard coats that only develop after successful fruit set.
  if(!filled&&a!=='fig'&&a!=='pome'&&a!=='empty'){
    const count=min(8,p.seeds)
    for(let i=0;i<count;i++){
      const theta=phase+i*tau/count,r=count>1?.12:0
      part('Ovule',r*cos(theta),0,r*sin(theta),.095,.142,.095,'#f9df9e',3)
    }
    return
  }
  if(a==='stone'){
    const stoneWidth=min(.75,max(.24,p.seedLength/v.width*(v.kind==='peach'?.88:.62)))
    const d=stoneWidth*(1.31-.31*grow),length=min(.78,p.seedLength/(v.width*v.aspect))*1.04
    const depth=v.kind==='mango'?.52:1
    const color=new T.Color('#dae19c').lerp(new T.Color('#b87a40'),ramp(t,.18,.49))
    add('Endocarp',shape('stone',()=>stone(f)),0,0,0,w*d,l*length,z*d*.83*depth,color,3)
    shell('Seed coat',0,0,0,d*.58*embryo,length*.76*embryo,d*.48*embryo*depth,coat,4)
    shell('Kernel',0,0,0,d*.49*embryo,length*.68*embryo,d*.39*embryo*depth,'#ffe6b4',5)
  }else if(a==='seed'){
    shell('Seed coat',0,-.119,0,.62*embryo,.69*w/l*embryo,.62*embryo,coat,3)
    for(const sign of [-1,1])shell('Cotyledon',sign*.133*embryo,-.119,0,.307*embryo,.632*w/l*embryo,.546*embryo,'#e8ca86',4)
    shell('Embryo',0,-.119+.125*embryo,0,.068*embryo,.14*embryo,.066*embryo,'#fbf5bd',5)
  }else if(a==='fig'){
    const y=p.shape==='pear'?-.082:0
    shell('Chamber cavity',0,y,0,.49,.51,.49,'#a74235',4,'hole')
    for(let i=0;i<p.seeds;i++){
      const q=2*(i+.5)/p.seeds-1,r=.245*sqrt(1-q*q),angle=i*2.399963+phase
      const x=r*cos(angle),b=r*sin(angle)
      const flower=part('Inner flower',x,.255*q+y,b,.048,.092,.048,i%3?'#f8ad7e':'#ffdd95',6,'inside')
      flower.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(x,q*.245,b).normalize())
      if(filled)part('Achene',x,.255*q+y,b,.026*embryo,.034*embryo,.026*embryo,'#f1da95',7)
    }
  }else if(a==='coconut'){
    shell('Endocarp',0,0,0,.756,.736,.756,'#674023',2)
    shell('Endosperm',0,0,0,.682,.66,.682,'#fff7e4',3)
    shell('Liquid',0,0,0,.625-.19*grow,.602-.192*grow,.625-.19*grow,'#bccdc0',4)
    part('Embryo',.05,.28,0,.083,.099,.088,'#e1cf91',5)
  }else if(a==='aril'&&v.kind!=='durian'||a==='nut'||a==='husk'&&p.seeds===1||a==='propagule'){
    const single=(a==='aril'?.59:.77)*embryo
    if(a==='aril')shell('Aril',0,0,0,.873,.875,.873,v.kind==='nutmeg'?'#ce371c':'#fffae5',2)
    shell('Endocarp',0,0,0,single,single*.935,single,coat,3)
    shell(a==='propagule'?'Embryo':'Kernel',0,0,0,single*.82,single*.81,single*.82,a==='aril'?'#926242':'#f6df9f',4)
  }else if(a==='coffee'){
    for(const sign of [-1,1])shell('Bean',sign*.18,0,0,.362*embryo,.753*embryo,.684*embryo,'#abc17a',4)
  }else if(a==='beans'){
    shell('Placenta',0,0,0,.18,.83,.18,'#efd89b',2)
    for(let i=0;i<35;i++){
      const row=Math.floor(i/5),theta=i*tau/5+phase+row*.07,y=(row-3)*.1
      const r=.21*(1-3*y*y),x=cos(theta)*r,b=sin(theta)*r
      radial(part('Pulp',x,y,b,.241,.143,.233,'#fff6d9',3),theta)
      radial(part('Bean',x,y,b,.146*embryo,.099*embryo,.146*embryo,'#8a4935',4),theta)
      radial(part('Cotyledon',x,y,b,.121*embryo,.085*embryo,.126*embryo,'#b27b89',5),theta)
    }
  }else if(a==='pods'||a==='capsule'){
    const line=a==='pods'&&v.kind!=='guanacaste'||v.aspect>3
    const n=p.seeds
    const floss=['silkFloss','kapok','aspen','euphrates','willow'].includes(v.kind)
    // Each tuft has a tapered, rippled outline. Its ridges run along
    // the local axis of the fibers even after the pod starts to split.
    const tuftMesh=floss?shape('floss'+close,()=>grid(close?32:14,close?20:10,(u,q)=>{
      const a=u*tau,y=sin((q-.5)*PI)
      const strand=1+.095*cos(a*9+2*y)+.041*sin(a*13-3*y)+.081*y
      const r=.5*strand*pow(max(0,1-y*y),.62)
      return [r*cos(a),y*.5+.032*r*sin(a*6),r*sin(a)+.144*y*y]
    },true)):null
    if(!segmented(f)&&!floss&&v.kind!=='cassia'&&v.kind!=='tamarind')
      shell('Locule',0,0,0,.69,.89,.65,'#765032',2)
    if(!f.released)for(let i=0;i<n;i++){
      const q=(i+.5)/n-.5,y=q*(line?.86:.63),theta=i*2.399963+phase
      const r=line?0:.207*sqrt(1-3.8*y*y)
      const x=line&&p.shape==='beaded'?.12*(4*y*y-.5):r*cos(theta)
      if(floss||v.kind==='traveler'){
        const blue=!floss,angle=i*2.399963+phase
        const spread=sqrt(1-4*y*y)*(.224+.09*f.opening)
        const axis=spread*cos(angle),b=spread*sin(angle),uncovered=!!segmented(f)
        const loose=.65+.35*grow+.31*f.opening
        const size=(blue?.146:.267)*loose
        const tuft=add(blue?'Blue aril':'Floss',tuftMesh??unit(),axis*w,y*l,b*z,
          size*w,(blue?.89:1.59)*size*w,size*z*(blue?1:.83),
          blue?'#2679d4':i%2?'#fffce9':'#efe9dd',3,uncovered?'inside':undefined)
        radial(tuft,angle,blue?0:.43*sin(11*i))
        const r=spread+size*.395
        radial(part('Seed coat',r*cos(angle),y,r*sin(angle),.089,.116/v.aspect,.094,
          '#38231b',5,uncovered?'inside':undefined),angle)
        if(cut)radial(part('Kernel',r*cos(angle),y,r*sin(angle),.066,.083/v.aspect,.07,'#e1c895',6),angle)
        continue
      }
      if(v.kind==='cassia'&&i>0)part('Partition',0,y-.43/n,0,.875,.12/n,.875,'#bc9061',3)
      const d=line?min(.6,.68*v.aspect/n):min(.36,.87/Math.cbrt(n))
      seed(x,y,r*sin(theta),d,line?.69/n:d/v.aspect,line?.42:d,line?0:theta,!!segmented(f))
    }
  }else if(a==='wing'){
    seed(0,p.shape==='wing'?-.246:0,0,p.shape==='wing'?.52:.49,.264,.59)
  }else if(a==='multiple'||a==='pomegranate'||a==='berry'||a==='fleshyCone'||a==='aril'||a==='husk'){
    const n=p.seeds,aril=a==='pomegranate'||a==='aril'
    if(a==='multiple')shell('Core column',0,0,0,.242,.88,.242,'#f4daa6',3)
    if(aril)for(let j=0;j<5;j++){
      const theta=phase+j*tau/5
      radial(part('Partition',.19*cos(theta),0,.19*sin(theta),.44,.74,.025,'#edce8f',2),theta)
    }
    for(let i=0;i<n;i++){
      const theta=phase+(aril?(i%5+.3+.41*(Math.floor(i/5)%2))*tau/5:i*2.399963)
      const y=n<=5?0:((i+.5)/n-.5)*.67
      const r=(n===1?0:a==='berry'?.133:.25)*sqrt(1-4*y*y),x=r*cos(theta),b=r*sin(theta)
      const d=min(a==='berry'?.167:.383,1/Math.cbrt(n)*.67)
      if(aril||a==='multiple')radial(part(aril?'Aril':'Floret pulp',x,y,b,d*1.07,d/v.aspect,d*.86,aril&&a!=='aril'?i%2?'#c31838':'#f63752':v.flesh,3),theta)
      seed(x,y,b,d*.71,min(.44,d/v.aspect*.8),d*.54,theta)
    }
  }else if(a==='empty')shell('Unfilled chamber',0,0,0,.414,.424,.392,'#866547',3)
}
