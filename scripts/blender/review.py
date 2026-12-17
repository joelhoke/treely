# SPDX-FileCopyrightText: 2026 Joel Hoke
# SPDX-License-Identifier: GPL-3.0-or-later

"""Render a Treely studio job in Blender with identical instance transforms and textures."""
import json
import math
import sys
from pathlib import Path
import bpy
import numpy as np
from mathutils import Vector

folder = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2]).resolve()
out.mkdir(parents=True, exist_ok=True)
job = json.loads((folder / 'job.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
scene.render.engine = 'CYCLES'
scene.cycles.samples = int(sys.argv[3]) if len(sys.argv)>3 else 5
scene.cycles.max_bounces = 3
scene.cycles.transparent_max_bounces = 24
scene.cycles.use_denoising = True
scene.render.resolution_x = scene.render.resolution_y = 640
scene.render.resolution_percentage = 100
scene.render.film_transparent = True
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.file_format = 'PNG'
scene.render.use_persistent_data = True
scene.world = bpy.data.worlds.new('Skylight')
scene.world.use_nodes = True
bg = scene.world.node_tree.nodes.get('Background')
bg.inputs[0].default_value = (.73,.83,1,1)
bg.inputs[1].default_value = .68
scene.view_settings.view_transform = 'AgX'
scene.view_settings.look = 'AgX - Medium High Contrast'
scene.view_settings.exposure = .52

def add(name,data):
    obj = bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    return obj

def material(name, is_leaf):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    graph=mat.node_tree
    connect=graph.links.new
    node=graph.nodes.new
    bsdf=graph.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value=.79
    tex=node('ShaderNodeTexImage')
    tex.image=bpy.data.images.load(str(folder/(name+'.png')))
    tex.image.pack()
    tex.location=(-740,350)
    if is_leaf or (folder/'Bark-colors.bin').exists():
        color=node('ShaderNodeVertexColor')
        color.layer_name='Pigment'
        color.location=(-735,50)
        mix=node('ShaderNodeMixRGB')
        mix.blend_type='MULTIPLY'
        mix.inputs[0].default_value=1
        mix.location=(-390,230)
        connect(tex.outputs[0],mix.inputs[1])
        connect(color.outputs[0],mix.inputs[2])
        connect(mix.outputs[0],bsdf.inputs['Base Color'])
        if not is_leaf:
            return bark_normal(graph,bsdf,mat)
        clip=node('ShaderNodeMath')
        clip.operation='GREATER_THAN'
        clip.inputs[1].default_value=.34
        clip.location=(-340,-50)
        connect(tex.outputs[1],clip.inputs[0])
        connect(clip.outputs[0],bsdf.inputs['Alpha'])
        bsdf.inputs['Specular IOR Level'].default_value=.15
        connect(mix.outputs[0],bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value=.108
    else:
        connect(tex.outputs[0],bsdf.inputs['Base Color'])
        return bark_normal(graph,bsdf,mat)
    return mat

def bark_normal(graph,bsdf,mat):
    node=graph.nodes.new
    connect=graph.links.new
    if (folder/'normal.png').exists():
        detail=node('ShaderNodeTexImage')
        detail.image=bpy.data.images.load(str(folder/'normal.png'))
        detail.image.colorspace_settings.name='Non-Color'
        detail.image.pack()
        detail.location=(-740,-220)
        normal=node('ShaderNodeNormalMap')
        normal.location=(-390,-200)
        normal.inputs['Strength'].default_value=job.get('normalStrength',.85)
        connect(detail.outputs[0],normal.inputs['Color'])
        connect(normal.outputs[0],bsdf.inputs['Normal'])
    else:
        bump=node('ShaderNodeBump')
        bump.location=(-390,-220)
        bump.inputs['Distance'].default_value=.047
        bump.inputs['Strength'].default_value=.56
        connect(bsdf.inputs['Base Color'].links[0].from_socket,bump.inputs['Height'])
        connect(bump.outputs[0],bsdf.inputs['Normal'])
    return mat

lo=[];hi=[]
for part in job['parts']:
    name=part['name']
    def read(suffix, cols, dtype=np.float32):
        return np.fromfile(folder/(name+'-'+suffix+'.bin'),dtype).reshape(-1,cols)
    pos=read('vertices',3)
    uv=read('uv',2)
    tri=read('faces',3,np.int32)
    leaves=name!='Bark'
    if leaves:
        instances=read('instances',19)
        matrices=instances[:,:16].reshape(-1,4,4)
        colors=np.repeat(instances[:,16:],len(pos),axis=0)
        tri=(tri[None,:,:]+np.arange(len(matrices),dtype=np.int32)[:,None,None]*len(pos)).reshape(-1,3)
        pos=((pos@matrices[:,:3,:3])+matrices[:,3:4,:3]).reshape(-1,3)
        uv=np.tile(uv,(len(matrices),1))
    pos=pos[:,[0,2,1]].copy()
    pos[:,1]*=-1
    extent=pos[np.unique(tri)]
    lo.append(extent.min(axis=0));hi.append(extent.max(axis=0))
    mesh=bpy.data.meshes.new(name)
    mesh.vertices.add(len(pos))
    mesh.vertices.foreach_set('co',pos.ravel())
    mesh.loops.add(tri.size)
    mesh.loops.foreach_set('vertex_index',tri.ravel())
    mesh.polygons.add(len(tri))
    mesh.polygons.foreach_set('loop_start',np.arange(0,tri.size,3,dtype=np.int32))
    mesh.polygons.foreach_set('use_smooth',np.ones(len(tri),np.bool_))
    mesh.uv_layers.new(name='UVMap').data.foreach_set('uv',uv[tri.ravel()].ravel())
    if not leaves and (folder/'Bark-colors.bin').exists():
        colors=read('colors',3,np.uint8).astype(np.float32)/255.
    if leaves or (folder/'Bark-colors.bin').exists():
        pigment=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
        pigment.data.foreach_set('color',np.column_stack([colors,np.ones(len(pos),np.float32)]).ravel())
    mesh.update()
    if not leaves and (folder/'Bark-normals.bin').exists():
        normals=read('normals',3)[:,[0,2,1]].copy()
        normals[:,1]*=-1
        mesh.normals_split_custom_set_from_vertices(normals.tolist())
    obj=add(name,mesh)
    obj.data.materials.append(material(name,leaves))
    obj['seed']=job['seed'];obj['species']=job['species'];obj['stage']=job['maturity']

for name,direction,power,color in [('Key',(-.72,-.46,1),3.4,(1,.887,.677)),('Rim',(.24,1,.44),1.9,(1,.91,.75))]:
    lamp=bpy.data.lights.new(name,'SUN')
    lamp.angle=.15
    lamp.energy=power
    lamp.color=color
    add(name,lamp).rotation_euler=(-Vector(direction)).to_track_quat('-Z','Y').to_euler()
lo=np.min(lo,axis=0);hi=np.max(hi,axis=0)
pivot=Vector((hi+lo)/2)
span=float(max(hi-lo))*1.19
cam=bpy.data.cameras.new('Orthographic')
cam.type='ORTHO';cam.ortho_scale=span
cam.clip_end=1000
scene.camera=add('Study',cam)
job['meshExtent_m']=(hi-lo).tolist()
job['triangles']=sum(p['triangles'] for p in job['parts'])
job['views']={}
for view,degrees in [('front',0),('side',90),('oblique',38)]:
    az=math.radians(degrees)
    eye=Vector((math.sin(az),-math.cos(az),.04 if view=='oblique' else 0))
    scene.camera.location=pivot+eye*span*2
    scene.camera.rotation_euler=(-eye).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(out/(view+'.png'))
    if view=='front' and '--save' in sys.argv:
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(out/(job['species']+'.blend')),compress=True)
    bpy.ops.render.render(write_still=True)
    img=bpy.data.images.load(scene.render.filepath,check_existing=False)
    pixels=np.empty(len(img.pixels),np.float32)
    img.pixels.foreach_get(pixels)
    mask=(pixels.reshape(img.size[1],img.size[0],4)[:,:,3]>.48)
    y,x=np.where(mask)
    rect=mask[y.min():y.max()+1,x.min():x.max()+1]
    h,w=rect.shape
    m=rect.mean(axis=1)
    info=dict(aspect=round(w/h,3),occupancy=round(float(rect.mean()),3),
              topThirdFill=round(float(rect[-h//3:].mean()),3),
              crownDepthAboveQuarterWidth=round(float(1-np.where(m>.25)[0].min()/h),3),
              widthBandsTopFirst=[round(float(b.mean()),3) for b in np.array_split(rect[::-1],10)])
    if x.min()*y.min()==0 or x.max()==mask.shape[1]-1 or y.max()==mask.shape[0]-1:
        raise ValueError('Cropped specimen')
    job['views'][view]=info
    print(view,info,flush=True)
    bpy.data.images.remove(img)
    (out/'metrics.json').write_text(json.dumps(job,indent=2))
