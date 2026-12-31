import * as T from 'three'
import {shedsLeaves,randomSource,smooth,type Species} from '../engine/index.js'
// The RGB values are sRGB colors for the two ground materials.
// Relief, water mode (none, sea, stream, tidal), and horizon density follow.
export const settings={
  coast:[0xb59262,0xc2b561, .65,0,30],
  deciduous:[0x71543a,0x819351,1.12,0,105],
  montane:[0x744a34,0x66704a,3.85,0,65],
  beach:[0xbb955d,0xffe6a3,.48,1,21],
  boreal:[0x564538,0x739159,2.02,0,140],
  river:[0x614128,0x829946,.92,2,69],
  dry:[0x995931,0xdba547,.42,0,12],
  island:[0x94513a,0xb48a65,2.66,0,24],
  rainforest:[0x55412c,0x477344,1.89,0,188],
  subtropical:[0x875432,0x809644,1.36,0,96],
  eucalypt:[0x9b6035,0xa69855,1.38,0,72],
  tidal:[0x59483a,0x705837,.37,3,109]
}
export const habitatSettings=(p:Species)=>settings[p.origin.biome]
const down=new T.Vector3(0,1,0)
// Static metre-space silhouettes at three depths. Only the interactive tree
// is measured. Background specimens use the generated mature WebP plates.
export function grove(p:Species){
  const pending:Promise<void>[]=[]
  const plates=import('./habitatImages.js')
  let disposed=false
  const load=(id:string)=>{
    const tx=new T.Texture()
    pending.push(plates.then(async({habitatImage})=>{
      if(disposed)return
      const image=new Image()
      image.src=habitatImage(id).href
      await image.decode()
      if(!disposed){tx.image=image;tx.needsUpdate=true}
    }).catch(()=>{
      console.warn('Missing habitat image for '+id)
    }))
    tx.colorSpace=T.SRGBColorSpace
    return tx
  }
  const tx=load(p.id),seasonal=shedsLeaves(p.form)
  const bare=seasonal?load(p.id+'-winter'):tx
  const winter={value:0},amber={value:0}
  const group=new T.Group()
  const rng=randomSource(285+p.count)
  const [, , ,water,count]=habitatSettings(p),H=p.height
  const plane=new T.PlaneGeometry(1.128,1).translate(0,.344,0)
  const materials=[0,1,2].map(i=>new T.MeshBasicMaterial({
    map:tx,color:new T.Color(1,1,.9).multiplyScalar(.64+i*.11),
    transparent:false,alphaTest:.37,side:T.DoubleSide,fog:false
  }))
  materials.forEach((mat,i)=>{
    mat.onBeforeCompile=s=>{
      // A backdrop may sit between the lens and the specimen as the camera
      // retreats. Keep only the side and rear of the grove at any azimuth.
      s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        vec2 foot=instanceMatrix[3].xz;
        if(dot(foot,cameraPosition.xz)>.48*length(foot)*length(cameraPosition.xz))gl_Position=vec4(2.,0.,0.,1.);
      `)
      s.uniforms.bare={value:bare};s.uniforms.winter=winter;s.uniforms.amber=amber
      s.fragmentShader='uniform sampler2D bare; uniform float winter,amber;\n'+s.fragmentShader.replace('#include <map_fragment>',`
        vec4 leaf=texture2D(map,vMapUv);
        leaf.rgb=mix(leaf.rgb,vec3(.29,.079,.009),amber*.8);
        vec4 rest=texture2D(bare,vMapUv);
        float edge=fract(sin(dot(floor(vMapUv*vec2(370.,328.)),vec2(32.89,7.349)))*593.71);
        diffuseColor*=mix(leaf,rest,smoothstep(edge*.82,edge*.82+.18,winter));
      `).replace('#include <opaque_fragment>',
        'outgoingLight=mix(outgoingLight*.69,vec3(.27,.26,.20),'+(.28+i*.25).toFixed(2)+');\n#include <opaque_fragment>')
    }
    mat.customProgramCacheKey=()=>p.id+i
  })
  for(let i=0;i<3;i++){
    const n=Math.round(count*(i===0?.27:i===1?.52:1))
    const trees=new T.InstancedMesh(plane,materials[i],n)
    const obj=new T.Object3D()
    let k=0
    for(let j=0;j<n;j++){
      const a=(j+rng())*Math.PI*2/n,side=Math.abs(Math.sin(a)),facing=Math.cos(a)
      const d=H*(2.52+i*1.61+rng()*1.76)
      if(facing>0&&side<.13+.14*(2-i)&&i!==2)continue
      if(water===1&&facing>.01&&side<.64)continue
      if(water===2&&side<.19&&i===0)continue
      const size=H*(.31+.81*rng())*(i===0?.76:1)
      obj.position.set(Math.sin(a)*d,-(.056+i*.031)*H,-facing*d)
      obj.quaternion.setFromAxisAngle(down,-a)
      obj.scale.set(size*(rng()>.5?1:-1)*(.83+.42*rng()),size,size)
      obj.updateMatrix()
      trees.setMatrixAt(k++,obj.matrix)
    }
    trees.count=k
    group.add(trees)
  }
  return {group,ready:Promise.all(pending),update(phase:number){
    winter.value=seasonal?1-smooth((phase-.015)/.199)+smooth((phase-.658)/.197):0
    amber.value=seasonal?smooth((phase-.51)/.22)*(1-winter.value):0
  },dispose(){disposed=true;group.children.forEach(tree=>(tree as T.InstancedMesh).dispose());tx.dispose();if(bare!==tx)bare.dispose();plane.dispose();materials.forEach(m=>m.dispose())}}
}
// A layer of fixed-size mineral grains and curled litter for the ground close-up.
export function forestFloor(p:Species){
  const random=randomSource(p.count+712)
  const g=new T.IcosahedronGeometry(1,2)
  const pos=g.getAttribute('position')
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    const r=1+.084*Math.sin(x*11+y*7-z*3)
    pos.setXYZ(i,x*r,y*r,z*r)
  }
  const mat=new T.MeshStandardMaterial({roughness:1,flatShading:false})
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 pebble;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n pebble=position;')
    s.fragmentShader='varying vec3 pebble;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float speck=fract(sin(dot(floor(pebble*77.),vec3(51.9,128.4,33.3)))*537.7);
      diffuseColor.rgb*=(.66+speck*.43)*(.58+.35*smoothstep(.0,.96,pebble.y));
    `)
  }
  const mesh=new T.InstancedMesh(g,mat,1100)
  const obj=new T.Object3D()
  const base=new T.Color(habitatSettings(p)[0])
  const unit=p.origin.mm*.001
  for(let j=0;j<mesh.count;j++){
    const d=Math.max(unit*.9,.00049)+Math.pow(random(),3)*2.14
    const a=random()*6.283
    const length=Math.min(.048,d*(.006+random()**2*.048))
    obj.position.set(d*Math.cos(a),-.04*length,d*Math.sin(a))
    obj.scale.set(length,(.09+.35*random())*length,length*(.36+.53*random()))
    obj.rotation.set(random()*.23,random()*Math.PI,random()*.17)
    obj.updateMatrix()
    mesh.setMatrixAt(j,obj.matrix)
    mesh.setColorAt(j,base.clone().lerp(new T.Color(0xb1a28f),random()*.49).multiplyScalar(.09+random()*.41))
  }
  mesh.castShadow=mesh.receiveShadow=true
  return mesh
}
