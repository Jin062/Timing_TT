"""Far fewer triangles for slow phones: python3 lighten.py <in.glb> <out.glb>. Each part keeps the share it needs to hold its outline."""
import sys
import bpy
KEEP = dict(Body=.20, Collar=.35, Eyes=.25, Hair=.22, Shirt=.28, Shoes=.20, Shorts=.25, Socks=.16, Wear=.40)
src, dst = sys.argv[1:3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
n = 0
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name in KEEP]:
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    if o.name != 'Hair':
        bpy.ops.mesh.remove_doubles(threshold=1e-5)
    bpy.ops.object.mode_set(mode='OBJECT')
    m = o.modifiers.new('less', 'DECIMATE')
    m.ratio = KEEP[o.name]
    with bpy.context.temp_override(object=o, active_object=o):
        bpy.ops.object.modifier_move_to_index(modifier=m.name, index=0)
        bpy.ops.object.modifier_apply(modifier=m.name)
    for p in o.data.polygons:
        p.use_smooth = True
    n += len(o.data.polygons)
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.name not in KEEP]:
    bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_yup=True, export_skins=True, export_animations=False, export_tangents=False, export_vertex_color='ACTIVE')
print('lighter', src.split('/')[-1], n)
