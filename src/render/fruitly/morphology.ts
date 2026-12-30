import type {Frame,Variety} from '../../engine/fruitly/index.js'
import type {Profile} from '../../engine/fruitly/profiles.js'

// A canopy needs the same contour without loading a weather archive or
// constructing a full development history for each neighboring fruit.
export type ContourInput={
  wilt:number
  h:Pick<Frame['h'],'phase'|'skinPhase'|'skew'> & {
    v:Pick<Variety,'kind'|'key'> & {profile?:Pick<Profile,'shape'|'depth'|'seeds'|'surface'|'structure'>}
  }
}
import {smooth} from '../../engine/tree.js'
import {undulation} from './microstructure.js'

const {sin,cos,abs,pow,PI,sqrt}=Math

// The simple tree mesh and the sectionable specimen use the same
// shoulder, six grooves, recessed stem and hollow persistent calyx.
// Return radius in half-widths and height as a fraction of fruit length.
export function pomegranateProfile(angle:number,y:number,phase:number){
  const s=sqrt(Math.max(0,1-y*y))
  const fold=6*angle+.48*y+.29*sin(3*angle+phase)+.14*sin(2*angle-2*y)
  const r=pow(s,.83)*(.994+.048*y-.05*y*y+(.022-.011*y)*cos(fold)-.006*cos(2*fold))
  const b=.5*y+.012*s*s*sin(2*angle+y)-.046*pow(Math.max(y,0),26)
  return [r,b]
}

export function calyxPoint(u:number,v:number,phase:number,colors:number[]):[number,number,number]{
  const a=u*2*PI,t=1-abs(2*v-1),b=a+phase
  const tooth=pow(.5+.5*cos(6*a+.28*sin(3*a)+.34*cos(2*b)),1.85)
  const length=.093+(.082+.026*sin(5*b)+.017*cos(3*b))*tooth
  const curl=t*t*(.028+.043*tooth+.014*cos(5*b))
  const outer=v>=.5
  const lip=(outer?.009:-.009)*sqrt(1-t**4)
  const r=(.079+.06*(1-t)**4+curl+lip+.009*sin(6*a+t)+.005*sin(12*b-4*t))*Math.min(1,t*8)
  const angle=b+.13*t*sin(4*b)
  const y=.046-t*length-.009*sin(3*b)*t+.007*cos(12*b)*t*t
  const dry=smooth((t-.31)/.63)
  const shade=(outer?1:.36+.32*t)*(.91+.16*sin(9*a)+.12*sin(25*b+3*t))
  colors.push(shade*(1-.54*dry),shade*(.85+.43*dry),shade*(.84-.22*dry))
  return [r*cos(angle),y,r*sin(angle)]
}

// The slightly curved suture divides two unequal apricot cheeks. Both
// the indentation and its darker pigment use these same coordinates.
export function apricotSeam(a:number,y:number,phase:number){
  return Math.max(0,cos(a-phase+.5*PI-.068*sin(3.4*y+phase)))**49
}

// The two walls meet along a curved axis on a hook or a flattened pod.
// Measure both the thickness of a valve and its longitude from this axis.
export function podAxis(f:ContourInput,y:number){
  const shape=f.h.v.profile!.shape
  return .04*f.h.skew*y+(shape==='hook'?.172*y*y-.047:
    shape==='beaded'||shape==='flat'?.12*(y*y-.5):f.h.v.kind==='sausage'?.095*y*y-.04:0)
}
// Coordinates in units of mature width, length, width. Frame dimensions
// are applied by the specimen. Never sample time in the surface field.
export function contour(f:ContourInput,a:number,y:number,detail=false):[number,number,number]{
  const {phase,v,skinPhase}=f.h,p=v.profile!
  const s=sqrt(Math.max(0,1-y*y)),angle=a-phase
  let r=s,x=0,depth=p.depth,b=y*.5
  switch(p.shape){
    case 'pear':
      r=s*(.9-.33*y-.12*y*y+.065*cos(4*y+1.6))
      // A single, broad seed fills an avocado's lower half. A pear has a
      // stronger shoulder and a longer neck. A fig narrows into its stalk.
      if(v.kind==='avocado')r=s*(v.key==='hass'?.96-.175*y:.921-.25*y-.09*y*y)
      if(v.kind==='commonFig')r=pow(s,.86)*(.92-.31*y-.15*y*y)
      x=(v.kind==='avocado'?.02:.048)*y*y
      if(v.kind==='cashew'){
        const rib=.04*cos(5*angle+.48*y)
        r=pow(s,.67)*(.935-.355*y+rib-.085*y*y)
        b+=.088*pow(Math.max(0,-y),11)
        x=.014*y*y
      }
      break
    case 'seam':
      r=pow(s,.83)*(1+.09*y-.105*pow(Math.max(0,cos(angle)),33))
      b-=.094*pow(Math.max(0,y),12)
      break
    case 'heart':r=pow(s,.91)*(1+.33*y-.17*y*y);break
    case 'ribbed':{
      const n=v.kind==='cacao'?10:v.kind==='sandbox'?12:v.kind==='palm'||v.kind==='hevea'?3:v.kind==='barringtonia'?4:v.kind==='durian'||v.kind==='money'?5:6
      const lobes=cos(n*angle+y*.42)
      r=pow(s,v.kind==='cacao'?1.18:.8)*(1-.053*lobes+.024*cos(n*angle*2+y*.84)+.06*y)
      break
    }
    case 'star':r=pow(s,.73)*(.65+.35*pow(.5+.5*cos(5*angle),3));break
    case 'tube':
      if(v.kind==='sausage'){
        r=pow(s,.34)*(.94+.057*sin(4*y-.6)+.014*cos(7*angle+.54*y))
      }else r=pow(s,.18)*(.98+.018*cos(p.seeds*PI*y))
      break
    case 'flat':
    case 'beaded':
      r=pow(s,.53)*(p.shape==='flat'?1:.86+.14*cos(PI*y*p.seeds))
      break
    case 'taper':
      r=v.kind==='lenga'?pow(s,1.06)*(.83+.166*y+.069*cos(2*angle-1.14*y)):pow(s,1.19)*(1+.21*y)
      break
    case 'spindle':r=pow(s,1.31);break
    case 'plate':r=pow(s,.86);break
    case 'lobed':r=pow(s,.8)*(1-.27*pow(abs(sin(a)),7));break
    case 'hook':r=pow(s,.82)*(1-.19*y);break
    case 'nut':r=pow(s,.69)*(1+.12*y);break
    case 'wing':r=pow(s,.89)*(.38+.48*Math.exp(-((y+.63)**2)*9));break
    case 'cone':r=pow(s,.88)*(1+.26*y);break
    case 'oval':r=pow(s,.87);break
  }
  // Depress the stem and flower poles independently. The pedicel and
  // style bases sample this same contour and stay seated as it grows.
  const upper=Math.max(0,y),lower=Math.max(0,-y)
  switch(v.kind){
    case 'prunusArmeniaca':{
      const cleft=apricotSeam(a,y,phase)
      r=pow(s,.96)*(1+.053*y-.13*cleft-.023*cleft**5+.04*sin(angle))
      b=.5*y-.12*upper**15+.026*lower**23-.044*cleft*upper**4*s
      break
    }
    case 'diospyrosVirginiana':
      // Narrow the blossom end, keeping the stalk pole and seed seats fixed.
      r=pow(s,.88)*(.84+.077*y+.018*cos(4*angle+.21*y))
      b+=.034*s*s*y-.081*lower**2
      x+=.016*s*s
      break
    case 'prunusCerasus':
    case 'prunusSerotina':
      r=pow(s,.86)*(1+.084*y-.049*pow(Math.max(0,cos(angle)),94))
      b+=.024*lower**18-(v.kind==='prunusCerasus'?.127:.064)*upper**18
      break
    case 'pyrusPyrifolia':
      r=pow(s,.82)*(1+.023*cos(5*angle+.16*y)*y*y-.023*y)
      b+=.087*lower**17-.113*upper**16
      break
    case 'cydoniaOblonga':
      r*=1+.045*cos(5*angle+.27*y)+.022*cos(2*angle+y)
      b+=.088*lower**11-.034*upper**12
      break
    case 'citrusLimon':
    case 'citrusMedica':
      r*=.98+.031*y+.018*cos(6*angle+y)
      b-=(v.kind==='citrusLimon'?.074:.05)*lower**28
      if(v.kind==='citrusMedica')r*=1+.043*sin(12*angle+3*y+.52*sin(8*y+angle))
      break
    case 'citrusMaxima':
      r*=.99-.108*y-.03*y*y
      break
    case 'citrusReticulata':
      b+=.042*lower**17-.048*upper**15
      r*=1+.015*cos(10*angle+.38*y)*y*y
      break
    case 'phoenixDactylifera':
      r*=1+.016*cos(18*angle+.65*sin(4*y+angle))+.012*sin(11*angle+5*y)
      break
    case 'eriobotryaJaponica':
      r*=1-.098*y+.022*cos(5*angle+phase)*y*y
      b+=.045*lower**19
      break
    case 'asiminaTriloba':
      x+=.097*y*y-.034
      r*=1-.08*y+.016*cos(3*angle)
      break
  }
  if(v.kind==='pomegranate')[r,b]=pomegranateProfile(angle,y,phase)
  if(v.kind==='money')r=pow(s,1.12)*(.96-.14*y+.049*cos(5*angle-.46*y))
  if(v.kind==='horse')r=pow(s,.89)*(1-.034*pow(.5+.5*cos(3*angle+.21*y),22))
  if(v.kind==='palm')r=pow(s,.95)*(1-.12*y-.035*cos(3*angle))
  if(v.kind==='jackfruit')r=pow(s,.59)*(.964-.062*y+.016*sin(6*angle+2*y))
  // Leave the distal end for rimu's exposed seed, as in Treely's organ view.
  if((p.structure??v.kind)==='rimu')b=.15+.7*b
  const ripple=.012*sin(3*a+phase+2*y)+.009*cos(5*a+phase)-f.wilt*.028*cos(15*a+4*y)
  r*=.5+s*ripple
  x+=podAxis(f,y)
  if(detail){
    const d=undulation(r*cos(a),b,r*sin(a),skinPhase)
    r+=s*d*(p.surface==='pebbles'?.013:p.surface==='wax'?.003:.006)
  }
  return [x+r*cos(a),b,r*sin(a)*depth]
}
