# asset-preview: render kontrolny modelu GLB z kilku katow + kamera gameplayowa, arkusz kontaktowy JPG.
# blender -b --factory-startup --python tools/assets/asset_preview.py -- --in a.glb [b.glb ...] --out arkusz.jpg
#   [--labels "przed" "po"] [--views przod bok tyl34 gra] [--size 300] [--clip Walking --t 0.25] [--wire] [--fov 70]
# Kazdy plik to jeden wiersz arkusza; --wire dokleja kafelek z siatka (Workbench) do oceny topologii i cieniowania normalnych.
import os, sys, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import bpy_common as C

A = C.parse(C.args_after_dashes(), {'--in': list, '--out': str, '--labels': list, '--views': list, '--size': int,
                                     '--clip': str, '--t': float, '--wire': bool, '--fov': float, '--quality': int})
views = A['--views'] or ['przod', 'bok', 'tyl34', 'przod34', 'gra']
res = A['--size'] or 300
rows = []
tmp = C.tmpdir()
for i, f in enumerate(A['--in']):
    lab = A['--labels'][i] if i < len(A['--labels']) else os.path.basename(f)
    row = []
    for v in views + (['siatka'] if A['--wire'] else []):
        C.reset_scene()
        objs = C.import_glb(f)
        if A['--clip']:
            C.set_action(objs, A['--clip'], A['--t'] or 0.0)
        else:
            # poza spoczynkowa szkieletu (bez klipu), zeby porownywac geometrie i wagi w tej samej pozie
            for o in objs:
                if o.type == 'ARMATURE':
                    if o.animation_data:
                        o.animation_data.action = None
                    for pb in o.pose.bones:
                        pb.matrix_basis.identity()
        bpy.context.view_layer.update()
        mn, mx = C.mesh_bbox(objs)
        center = (mn + mx) / 2; size = mx - mn
        tris = C.tri_count(objs)
        vv = 'przod34' if v == 'siatka' else v
        C.add_lights(center, size)
        cam = C.make_camera(center, size, vv, fov=A['--fov'] if vv == 'gra' else None)
        txt = f'{lab} | {v} | {tris} tri' if v == views[0] or v == 'siatka' else v
        C.label(cam, txt, 15, res)
        if v == 'siatka':
            sc = bpy.context.scene
            sc.render.engine = 'BLENDER_WORKBENCH'
            sh = sc.display.shading
            sh.light = 'MATCAP'; sh.color_type = 'SINGLE'; sh.single_color = (0.8, 0.8, 0.8)
            sh.show_cavity = False
            for o in objs:
                if o.type == 'MESH':
                    m = o.modifiers.new('wf', 'WIREFRAME'); m.thickness = max(size) * 0.0012; m.use_replace = False
        row.append(C.render_tile(os.path.join(tmp, f'tile_{i}_{v}.png'), res))
    rows.append(row)
C.save_sheet(rows, os.path.abspath(A['--out']), A['--quality'] or 80)
