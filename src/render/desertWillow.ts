import * as T from 'three'
import {smooth} from '../engine/tree.js'
import {grid} from './fruitly/geometry.js'

// Chilopsis has a joined bell with five ruffled lobes. The two yellow
// ridges and violet nectar guides run down the lower lip into the throat.
// Coordinates are in open flower diameters, measured from the socket.
export function willowTrumpet(detail:'study'|'canopy'|'distant',open=1){
  const close=detail==='study',far=detail==='distant'
  const lavender=new T.Color('#e7c5f4'),throat=new T.Color('#fff5ed')
  const stripe=new T.Color('#872682'),gold=new T.Color('#ffbd2d')
  const base=new T.Color('#98639b'),tone=new T.Color(),colors:number[]=[]
  const g=grid(close?160:far?10:20,close?32:far?3:5,(u,t)=>{
    const a=2*Math.PI*u,lip=Math.cos(a),lobe=.5+.5*Math.cos(5*a)
    const rim=smooth((t-.59)/.41),flute=Math.sin(a*18+3*t)+.42*Math.sin(33*a+t)
    const fold=.5+.5*Math.cos(5*a+2.4*t)
    const tube=.046+.177*smooth(t/.82)+.014*fold
    const bell=tube+rim*(.096+.16*Math.sqrt(.02+lobe)+.022*lip+.011*flute)
    const bud=(.098+.089*Math.sin(t*Math.PI)+.018*fold)*(1-smooth((t-.75)/.25))
    const r=bud+(bell-bud)*open
    const height=t*.96-open*rim*(.16+.085*lip+.086*lobe-.025*flute)
    const guide=Math.abs(Math.sin(a)),under=smooth((lip-.18)/.47)
    const pale=smooth((t-.08)/.5)*(1-smooth((t-.61)/.33))*(.39+.61*under)
    tone.copy(base).lerp(lavender,smooth(t/.85)).lerp(throat,pale*open)
    if(close){
      const line=guide+.032*Math.sin(9*t+a)
      const mark=under*open*smooth((t-.24)/.24)*(1-smooth((t-.72)/.2))
      tone.lerp(gold,mark*Math.exp(-170*(line-.167)**2))
      tone.lerp(stripe,mark*(.5+.5*Math.cos(33*line+4*t))**5*smooth((guide-.22)/.17))
    }
    tone.multiplyScalar(.89+.13*fold)
    colors.push(tone.r,tone.g,tone.b)
    return [r*Math.sin(a),height,r*lip]
  },true)
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  return g
}
