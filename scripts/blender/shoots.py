# SPDX-FileCopyrightText: 2026 Joel Hoke
# SPDX-License-Identifier: GPL-3.0-or-later

"""Build conifer shoots in metres, render their texture sheets and write the study mesh."""
import bpy
import math
from math import sin, cos, pi
from mathutils import Vector as V
import numpy as np
import random
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[2]
tiles = root / 'src/render/bakes'
tiles.mkdir(parents=True,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=16
scene.cycles.max_bounces=2
scene.cycles.use_denoising=False
scene.render.film_transparent=True
scene.render.image_settings.file_format='PNG'
scene.render.image_settings.color_mode='RGBA'
scene.view_settings.view_transform='Standard'
scene.render.resolution_x=scene.render.resolution_y=512
scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Diffuse vault')
scene.world.use_nodes=True
scene.world.node_tree.nodes.get('Background').inputs[1].default_value=2.3
scene.world.node_tree.nodes.get('Background').inputs[0].default_value=(.79,.84,.87,1)
def add(name,data):
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    return obj
cam=bpy.data.cameras.new('Shoot')
cam.type='ORTHO'
cam.clip_start=.0001
scene.camera=add('Camera',cam)
scene.camera.rotation_euler=(pi/2,0,0)
for pos,power in [((-1,-1,1.7),2.6),((.6,-1,.24),1.2)]:
    sun=bpy.data.lights.new('Sun','SUN')
    sun.energy=power;sun.angle=.5
    add('Sun',sun).rotation_euler=(-V(pos)).to_track_quat('-Z','Y').to_euler()

material=bpy.data.materials.new('Shoot')
material.use_nodes=True
nodes=material.node_tree.nodes
color=nodes.new('ShaderNodeVertexColor')
color.layer_name='Pigment'
shader=nodes.get('Principled BSDF')
shader.inputs['Roughness'].default_value=.68
material.node_tree.links.new(color.outputs[0],shader.inputs[0])
material.node_tree.links.new(color.outputs[0],shader.inputs['Emission Color'])
shader.inputs['Emission Strength'].default_value=.245
up=V((0,0,1))
turn=pi*(3-math.sqrt(5))
def radial(a): return V((cos(a),sin(a),0))
def tube(points,radii,hue,sides=4):
    for j,p in enumerate(points):
        tangent=(points[min(j+1,len(points)-1)]-points[max(0,j-1)]).normalized()
        if not j: x=tangent.orthogonal().normalized()
        y=tangent.cross(x).normalized()
        x=y.cross(tangent).normalized()
        for k in range(sides):
            a=2*pi*k/sides
            q=p+(x*cos(a)+y*sin(a))*radii[j]
            idx=len(verts)
            verts.append(tuple(q))
            pigment.append([v*(.61+.39*j/(len(points)-1)) for v in hue]+[1])
            if j:
                z=idx+1 if k+1<sides else idx-k
                faces.append((idx-sides,z-sides,z,idx))
def twig(base,end,n):
    axis=(end-base).normalized()
    right=axis.orthogonal().normalized()
    around=axis.cross(right)
    r=.0045 if pine else .002
    tube([base,end],[r,r*.52],(.52,.34,.17),8)
    tube([end,end+axis*r*2,end+axis*r*3.8],[r*.76,r,.0001],(.67,.43,.24),7)
    for i in range(n):
        t=(i+rand(.1,.8))/n
        site=base.lerp(end,.06+.94*t)
        phi=turn*i+rand(-.18,.18)
        d=cos(phi)*right+sin(phi)*around
        f=(d+axis*(.42+t*.76)).normalized()
        if pine or larch:
            end_sheath=site+f*(.012 if pine else .0045)
            tube([site,end_sheath],[.0017,.00135],(.58,.43,.27),4)
            site=end_sheath
        count=2 if pine else 15 if larch else 1
        for j in range(count):
            if pine:
                length=rand(.10,.18)
                u=(f+axis*((j-.5)*.18)+d.cross(axis)*((j-.5)*.163)).normalized()
                radii=[.00075,.00076,.00073,.00067,.00053,.00004]
            elif larch:
                length=rand(.021,.036)
                u=(f+axis*.6+radial(j*turn)*.67).normalized()
                radii=[.00047,.0006,.00053,.00009]
            elif form=='sequoia':
                length=rand(.006,.013)
                u=(f+axis*1.6).normalized()
                radii=[.00183,.00145,.00004]
            else:
                length=rand(.013,.025)
                u=(f+axis*rand(-.64,.25)).normalized()
                radii=[.00081,.00078,.00006]
            bend=(up*rand(-.32,.1)+axis*rand(-.08,.38)+d.cross(axis)*rand(-.13,.13))*length
            points=[site+length*u*s+bend*s*s for s in np.linspace(0,1,len(radii))]
            light=rand(.36,.69)+t*.19
            tube(points,radii,(light,light*1.04,light*.83),4 if pine else 3)
for form in ['pine','sequoia','spruce','larch']:
    rand=random.Random(247).uniform
    pine=form=='pine';larch=form=='larch'
    verts=[];faces=[];pigment=[]
    length=.307 if pine else .25 if larch else .204
    arms=3 if pine else 19 if form=='sequoia' else 10
    start=V((0,0,0));end=up*length
    twig(start,end,198 if pine else 44 if larch else 132)
    for i in range(arms):
        t=(.29+.08*i) if pine else .14+.7*i/arms
        a=pi*i+rand(-.79,.79)
        d=radial(a)*length*((.65-.64*t)*rand(.72,1.11) if not pine else .38)
        new=end*(.81 if pine else .52+.54*t)+d
        twig(end*t,new,107 if pine else 18 if larch else int(90-42*t))
    mesh=bpy.data.meshes.new(form)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    colors=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    colors.data.foreach_set('color',np.array(pigment,np.float32).ravel())
    mesh.polygons.foreach_set('use_smooth',np.ones(len(faces),np.bool_))
    shoot=add(form,mesh)
    shoot.data.materials.append(material)
    p=np.array(verts)
    span=max(p[:,2].max(),2*abs(p[:,0]).max())*1.015
    scene.camera.location=(0,-1.1,span/2)
    cam.ortho_scale=span
    source = root / '.cache' / 'shoots' / (form+'.png')
    source.parent.mkdir(parents=True,exist_ok=True)
    scene.render.filepath=str(source)
    print(form,len(verts),'vertices',span,'m',flush=True)
    bpy.ops.render.render(write_still=True)
    subprocess.run(['cwebp','-quiet','-lossless','-exact','-m','5',str(source),'-o',str(tiles/(form+'.webp'))],check=True)
    if pine:
        # Indexed, quantized shoot for the interactive study. Convert Z-up to Y-up.
        positions=p[:,[0,2,1]].copy()
        positions[:,2]*=-1
        tri=np.array(faces,dtype='<u4')[:,[0,1,2,0,2,3]].ravel()
        with (tiles/'pine.bin').open('wb') as output:
            np.array([len(verts),len(tri)],dtype='<u4').tofile(output)
            np.rint(positions*60000).astype('<i2').tofile(output)
            np.rint(np.array(pigment)[:,:3]*255).astype('u1').tofile(output)
            output.write(bytes(-output.tell()%4))
            tri.tofile(output)
        scene.render.resolution_x=scene.render.resolution_y=1024
        scene.render.filepath=str(root/'reviews/pinus-pinea/shoot.png')
        scene.render.image_settings.color_mode='RGBA'
        bpy.ops.render.render(write_still=True)
        scene.render.resolution_x=scene.render.resolution_y=512
    bpy.data.objects.remove(shoot,do_unlink=True)
    bpy.data.meshes.remove(mesh)
