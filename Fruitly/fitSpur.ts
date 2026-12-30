import * as T from 'three'

// Perspective distance needed to keep a supporting shoot inside the
// left and right canvas edges at normal zoom. Test only its small meshes,
// including leaves reparented under the cutting frame after a section.
export function fitSpur(root:T.Group,target:T.Vector3,eye:T.Vector3,tanHalfWidth:number){
  const horizontal=new T.Vector3(eye.z,0,-eye.x)
  if(!horizontal.lengthSq())horizontal.x=1
  horizontal.normalize()
  const p=new T.Vector3()
  let length=0
  root.traverseVisible(o=>{
    if(!(o instanceof T.Mesh)||!['Leaf','Fruiting spur','Panicle','Axillary bud'].includes(o.name))return
    o.updateWorldMatrix(true,false)
    const pos=o.geometry.getAttribute('position')
    for(let i=0;i<pos.count;i++){
      p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).sub(target)
      length=Math.max(length,p.dot(eye)+Math.abs(p.dot(horizontal))/(tanHalfWidth*.93))
    }
  })
  return length
}
