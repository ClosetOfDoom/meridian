# lod-preview: poziomy LOD obok siebie z liczba trojkatow (ta sama kamera dla wszystkich, kadr z LOD0).
# blender -b --factory-startup --python tools/assets/lod_preview.py -- --in lod0.glb lod1.glb lod2.glb --out arkusz.jpg
#   [--views przod34 siatka] [--size 300]
# Pliki z EXT_meshopt_compression nie wczytaja sie w Blenderze - podawaj wersje przed kompresja (asset-optimize --no-meshopt).
import os, sys
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import bpy_common as C

A = C.parse(C.args_after_dashes(), {'--in': list, '--out': str, '--views': list, '--size': int, '--quality': int})
views = A['--views'] or ['przod34', 'siatka']
res = A['--size'] or 300
tmp = C.tmpdir()
frame = None
rows = []
for v in views:
    row = []
    for i, f in enumerate(A['--in']):
        C.reset_scene()
        objs = C.import_glb(f)
        for o in objs:
            if o.type == 'ARMATURE' and o.animation_data:
                o.animation_data.action = None
        bpy.context.view_layer.update()
        mn, mx = C.mesh_bbox(objs)
        if frame is None:
            frame = ((mn + mx) / 2, mx - mn)
        center, size = frame
        C.add_lights(center, size)
        cam = C.make_camera(center, size, 'przod34' if v == 'siatka' else v)
        C.label(cam, f'LOD{i} | {C.tri_count(objs)} tri | {os.path.getsize(f) // 1024} KB' + (' | siatka' if v == 'siatka' else ''), 14, res)
        if v == 'siatka':
            sc = bpy.context.scene
            sc.render.engine = 'BLENDER_WORKBENCH'
            sh = sc.display.shading
            sh.light = 'MATCAP'; sh.color_type = 'SINGLE'; sh.single_color = (0.8, 0.8, 0.8)
            for o in objs:
                if o.type == 'MESH':
                    m = o.modifiers.new('wf', 'WIREFRAME'); m.thickness = max(size) * 0.0012; m.use_replace = False
        row.append(C.render_tile(os.path.join(tmp, f'lod_{v}_{i}.png'), res))
    rows.append(row)
C.save_sheet(rows, os.path.abspath(A['--out']), A['--quality'] or 80)
