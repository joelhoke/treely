# SPDX-FileCopyrightText: 2026 Joel Hoke
# SPDX-License-Identifier: GPL-3.0-or-later

"""Check a saved pine scene in a new Blender process with script execution off."""
from pathlib import Path
import json
import bpy

folder=Path(__file__).resolve().parents[2] / 'reviews' / 'pinus-pinea'
job=json.loads((folder/'metrics.json').read_text())
bpy.ops.wm.open_mainfile(filepath=str(folder/'pinus-pinea.blend'), load_ui=False, use_scripts=False)
scene=bpy.context.scene
assert scene.camera.data.type=='ORTHO'
triangles=0
for part in job['parts']:
    mesh=scene.objects[part['name']]
    count=len(mesh.data.loop_triangles)
    assert count==part['triangles']
    triangles+=count
    assert mesh['species']==job['species'] and mesh['seed']==job['seed']
    maps=[node.image for node in mesh.active_material.node_tree.nodes if node.type=='TEX_IMAGE']
    assert maps and all(image.packed_file and image.packed_file.size>0 for image in maps)
assert triangles==job['triangles']
print('Packed Cycles scene verified',triangles,'triangles',flush=True)
