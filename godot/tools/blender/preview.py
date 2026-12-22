import bpy, math
from mathutils import Vector


def render(path, J):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 8
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 3
    sc.render.film_transparent = False
    w = bpy.data.worlds.new('w')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .6, .7, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = .55
    sc.world = w
    tmp = []
    for loc, e, s in (((-2, -3, 3.4), 160, 1.2), ((2.6, 1.6, 2.8), 130, .8)):
        l = bpy.data.lights.new('k', 'AREA')
        l.energy, l.size = e, s
        o = bpy.data.objects.new('k', l)
        o.location = loc
        o.rotation_euler = (Vector((0, 0, 1.1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(o)
        tmp.append(o)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c'))
    sc.collection.objects.link(cam)
    sc.camera = cam
    h = J['head']['head'][2]
    views = [('body', (1.5, -4.2, 1.35), (0, 0, .93), 52, (560, 900)), ('face', (.32, -.78, h + .10), (0, -.02, h + .03), 62, (700, 700)),
             ('back', (-1.4, 4.2, 1.5), (0, 0, .93), 52, (560, 900)), ('feet', (.9, -.9, .55), (0, -.05, .1), 42, (700, 500))]
    for n, loc, tgt, lens, res in views[:3]:
        cam.location = loc
        cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
        cam.data.lens = lens
        sc.render.resolution_x, sc.render.resolution_y = res
        sc.render.filepath = path.replace('.png', f'_{n}.png')
        bpy.ops.render.render(write_still=True)
    for o in tmp + [cam]:
        bpy.data.objects.remove(o)
