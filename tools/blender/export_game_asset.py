# Eksport wybranej kolekcji/obiektow z .blend do GLB gry i od razu kontrola validate_glb.
# blender -b plik.blend --python tools/blender/export_game_asset.py -- --out assets/x.glb [--obj nazwa,nazwa] [--bez-klipow]
import bpy, sys, os, subprocess, shutil
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', 'assets')]; import bpy_common as C
A = C.parse(C.args_after_dashes(), {'--out': str, '--obj': str, '--bez-klipow': bool}); want = set((A['--obj'] or '').split(','))-{''}
for o in bpy.context.scene.objects: o.select_set(o.type in ('MESH', 'ARMATURE', 'EMPTY') and (not want or o.name in want))
bpy.ops.export_scene.gltf(filepath=os.path.abspath(A['--out']), export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_animations=not A['--bez-klipow'], export_animation_mode='ACTIONS', export_optimize_animation_size=True, export_def_bones=False, export_image_format='AUTO')
py = shutil.which('python'); sys.exit(subprocess.run([py, os.path.join(H, 'validate_glb.py'), A['--out']]).returncode if py else 0)
