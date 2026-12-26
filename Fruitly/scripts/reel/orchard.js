import {fruitDevelopment,generateTree} from '../../../src/engine/index.ts'
import {studyStage} from '../../../src/engine/fruitly/eligible.ts'
import {createTreeRenderer} from '../../../src/render/index.ts'
import {treeFruit} from '../../canopy.ts'
import {surface,ramp} from '../../../scripts/reel/design.js'
import {track} from '../../../scripts/reel/track.js'
import {surfaceDepth,sweepCut} from '../../slice.ts'

export const apple=()=>generateTree({species:'malus-domestica',seed:42})
export const plane={tilt:0,rotation:0,depth:0}

// Treely's own apple, with the Inspect shoot and the shared canopy active.
// The blossom and ripening lead straight into the first frame on repeat.
export async function orchard(w,h,scale,tree){
  const vertical=h>w
  const gl=surface(w*scale,h*scale)
  const r=createTreeRenderer(gl,{interactive:true,preloadSpecies:tree.species.id})
  const fruit=await treeFruit(tree)
  await r.ready
  const ripe=tree.sample({maturity:1,season:.656})
  const detail=fruit.update(6,undefined,0,r.camera,gl.height,true)
  const outside={...plane,depth:surfaceDepth(detail.root,detail.head,fruit.preview.frame.width/2,plane)}
  console.log('Royal Gala',fruit.preview.frame.h.p.seed,fruit.preview.frame.h.c.s.year)
  function draw(t){
    const season=track(t,[[-3.5,.155],[-3.1,.167],[-2.73,.18],[-2.51,.20],[-2.31,.248],
      [-2.16,.268],[-1.78,.31],[-1.26,.451],[-.62,.63],[-.44,.656]])
    const s=season===.656?ripe:tree.sample({maturity:1,season})
    const phase=fruitDevelopment(tree.species,season)
    const stage=studyStage(phase.phase,season,phase.drupe)
    const handoff=ramp(t,3.77,4.11)
    const cut=t>=2.5?sweepCut(outside,plane,(t-2.5)/.85):undefined
    const body=fruit.update(stage,cut,0,r.camera,gl.height,true)
    if(!body||fruit.preview.illustrative)throw Error('Missing Fruitly specimen at '+stage)
    let zoom=track(t,[[-3.5,1.48],[-1.94,1.59],[-.91,1.44],[.09,1.51],[2.34,1.66],[3.76,1.71]])
    if(t<-.9){
      // Compensate for Inspect's changing live fit. Keep a continuous focal
      // distance as the last petal leaves the much smaller young apple.
      const d=tree.species.display
      const fit=1000*Math.max(body.span,Math.min(d.diameter*.36,d.fruitLength*.52))
      const room=track(t,[[-3.5,27.8],[-2.91,25.5],[-2.29,12.8],[-1.84,12.7],[-.9,0]])
      zoom=fit/Math.hypot(room,fruit.preview.frame.width/zoom)
    }
    r.camera.zoom=zoom*(1-handoff)+(vertical?1.52:1.283)*handoff
    r.draw(s,{setting:'terrarium',lighting:'studio',time:4+t,wind:.95,litter:false,reproductiveFocus:true,
      panelShift:(vertical?0:-.207)*(1-handoff)+.005*handoff,panelLift:vertical?-.072+.131*handoff:-.018*(1-handoff),
      fruitLayer:fruit.layer,fruitDetail:body,fruitSweep:!!cut})
    fruit.afterDraw()
    return gl
  }
  draw(0);await r.whenReady()
  return {draw,dispose(){r.dispose();fruit.dispose()}}
}
