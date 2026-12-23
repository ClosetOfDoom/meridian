# FORGE2: arkusz kontrolny drzewa (EEVEE): caly widok, pien z bliska, widok z ziemi (oko 1.7 m), z gory, siatka.
# blender -b --factory-startup --python tools/assets/flora_preview.py -- --in a.glb [b.glb ...] --out arkusz.jpg [--size 360]
import bpy, sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy_common as C
from mathutils import Vector

A = C.parse(C.args_after_dashes(), {'--in': list, '--out': str, '--size': int, '--views': list, '--opaque': bool})
res = A['--size'] or 360
views = A['--views'] or ['full', 'trunk', 'below', 'top', 'wire']
rows = []
tmp = C.tmpdir()


def cam_at(loc, target, fov):
    cd = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cd); bpy.context.collection.objects.link(co)
    cd.angle = math.radians(fov); cd.clip_start = 0.05; cd.clip_end = 2000
    co.location = loc
    co.rotation_euler = (target - loc).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = co
    return co


for path in A['--in']:
    tiles = []
    for v in views:
        sc = C.reset_scene()
        w = sc.world.node_tree.nodes.get('Background')
        w.inputs[0].default_value = (0.55, 0.68, 0.85, 1); w.inputs[1].default_value = 1.0
        objs = C.import_glb(path)
        if A['--opaque']:
            for m in bpy.data.materials:
                b = m.node_tree.nodes.get('Principled BSDF') if m.node_tree else None
                if b and b.inputs['Alpha'].is_linked:
                    m.node_tree.links.remove(b.inputs['Alpha'].links[0])
        mn, mx = C.mesh_bbox(objs)
        size = mx - mn; ctr = (mn + mx) / 2
        Hh = size.z
        fl = C.add_lights(ctr, size)
        fl.data.materials[0].node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.16, 0.2, 0.1, 1)
        if v == 'wire':
            sc.render.engine = 'BLENDER_WORKBENCH'
            sc.display.shading.light = 'MATCAP'; sc.display.shading.show_xray = False
            sc.display.shading.color_type = 'SINGLE'
            sc.display.shading.show_cavity = False
            for o in objs:
                mod = o.modifiers.new('w', 'WIREFRAME'); mod.thickness = Hh * 0.0012; mod.use_replace = False
        if v in ('full', 'wire'):
            d = Vector((math.sin(math.radians(-35)), -math.cos(math.radians(-35)), 0.12)).normalized()
            cam = cam_at(ctr + d * Hh * 2.15, ctr, 35)
        elif v == 'trunk':
            t = Vector((0, 0, mn.z + Hh * 0.08))
            cam = cam_at(t + Vector((Hh * 0.17, -Hh * 0.33, Hh * 0.04)), t, 50)
        elif v == 'below':
            eye = Vector((Hh * 0.12, -Hh * 0.38, mn.z + 1.7))
            cam = cam_at(eye, Vector((0, 0, mn.z + Hh * 0.55)), 75)
        elif v == 'top':
            d = Vector((0.2, -0.6, 0.78)).normalized()
            cam = cam_at(ctr + d * Hh * 2.3, ctr, 35)
        C.label(cam, os.path.basename(path) + ' | ' + v + ' | ' + str(C.tri_count(objs)) + ' tri', 13, res)
        tiles.append(C.render_tile(os.path.join(tmp, 'flora_%s.png' % v), res))
    rows.append(tiles)
C.save_sheet(rows, os.path.abspath(A['--out']))
