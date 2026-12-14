// Film the inspector's own five-leaf 3D study with a reproducible orbit.
import {DirectionalLight,Group,HemisphereLight,PerspectiveCamera,Scene,WebGLRenderer} from 'three'
import {ginkgoSpur} from '../../src/render/ginkgo.ts'

export async function shoot(species) {
  const gpu=new WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
  gpu.setSize(1240,848,false)
  const camera=new PerspectiveCamera(33,1240/848,.003,60)
  const key=new DirectionalLight(0xfff6d9,2.3)
  key.position.set(-3,5,4)
  const scene=new Scene(),group=new Group()
  scene.add(new HemisphereLight(0xf6fffa,0xd1dbaf,2.15),key,group)
  let dispose
  await new Promise(ready=>{dispose=ginkgoSpur(group,species,ready)})
  return {
    draw(a){
      const angle=-.88+1.6*a
      const distance=3.18-.39*Math.sin(Math.PI*a)
      camera.position.set(distance*Math.sin(angle),.54+.38*Math.sin(Math.PI*a),distance*Math.cos(angle))
      camera.lookAt(0,.372+.044*Math.sin(Math.PI*a),0)
      gpu.render(scene,camera)
      return gpu.domElement
    },
    close(){
      for(const child of group.children)child.geometry.dispose()
      dispose();gpu.dispose();gpu.forceContextLoss()
    }
  }
}
