# animation-preview: arkusz klatek klipu z boku i z przodu (wiersze = widoki, kolumny = fazy klipu).
# blender -b --factory-startup --python tools/assets/animation_preview.py -- --in model.glb --clip walk --out arkusz.jpg
#   [--frames 8] [--views bok przod] [--size 220] [--label tekst] [--ghost]
# Kamera stoi w miejscu (kadr liczony z obwiedni calego klipu), wiec widac przesuniecia korzenia i ewentualny poslizg stop.
import os, sys, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
from mathutils import Vector
import bpy_common as C

A = C.parse(C.args_after_dashes(), {'--in': str, '--clip': str, '--out': str, '--frames': int, '--views': list,
                                     '--size': int, '--label': str, '--quality': int})
nf = A['--frames'] or 8
views = A['--views'] or ['bok', 'przod']
res = A['--size'] or 220
tmp = C.tmpdir()
rows = []
for v in views:
    C.reset_scene()
    objs = C.import_glb(A['--in'])
    # obwiednia ze wszystkich faz, zeby kamera nie skakala
    mn = Vector((1e9,) * 3); mx = Vector((-1e9,) * 3)
    for k in range(nf):
        C.set_action(objs, A['--clip'], k / nf)
        bpy.context.view_layer.update()
        a, b = C.mesh_bbox(objs)
        mn = Vector(map(min, mn, a)); mx = Vector(map(max, mx, b))
    center = (mn + mx) / 2; size = mx - mn
    C.add_lights(center, size)
    cam = C.make_camera(center, size, v)
    row = []
    for k in range(nf):
        f0, f1 = C.set_action(objs, A['--clip'], k / nf)
        for o in list(bpy.data.objects):
            if o.name.startswith('lbl'):
                bpy.data.objects.remove(o)
        t = (f1 - f0) * k / nf / bpy.context.scene.render.fps
        txt = (f"{A['--label'] or os.path.basename(A['--in'])} | {A['--clip']} | {v} | " if k == 0 else '') + f't={t:.2f}s'
        C.label(cam, txt, 13, res)
        row.append(C.render_tile(os.path.join(tmp, f'anim_{v}_{k}.png'), res))
    rows.append(row)
C.save_sheet(rows, os.path.abspath(A['--out']), A['--quality'] or 80)
