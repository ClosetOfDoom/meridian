# Klipy na prawdziwej siatce bohatera: arkusz faz (wiersz = klip) albo klatki filmu. Skora liczona jak w grze (glbfk), wiec widac to, co pokaze three.js.
# blender -b --factory-startup --python tools/blender/preview_actions.py -- --in model.glb --clips klipy.glb --only ML_Run,ML_Walk --out arkusz.jpg [--frames 8] [--az 90] [--px 260]
#   film: --video plik.mp4 [--fps 60] [--tempo 0.25] [--petle 3]   obrot: --turn 24 (jedna faza, 24 katy)
import bpy, sys, os, math, subprocess, tempfile, shutil
import numpy as np
from mathutils import Vector
H = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True; sys.path[:0] = [H, os.path.join(H, '..', 'assets')]
import bpy_common as C, glbfk
A = C.parse(C.args_after_dashes(), {'--in': str, '--clips': str, '--only': str, '--out': str, '--frames': int, '--az': float, '--px': int, '--video': str, '--fps': int, '--tempo': float, '--petle': int, '--turn': int})
m = glbfk.Model(A['--in']); cl = glbfk.Model(A['--clips']) if A['--clips'] else m; names = (A['--only'].split(',') if A['--only'] else list(cl.anims)) or [None]
px = A['--px'] or 260; az = 90 if A['--az'] is None else A['--az']; sc = C.reset_scene(); objs = C.import_glb(A['--in']); arm = [o for o in objs if o.type == 'ARMATURE']
mesh = sorted([o for o in objs if o.type == 'MESH' and o.vertex_groups], key=lambda o: -len(o.data.vertices)); ob = mesh[0]; total = sum(len(p['p']) for p in m.parts)
if len(ob.data.vertices) != total: sys.exit(f'inna liczba wierzcholkow po imporcie: {len(ob.data.vertices)} / {total}')
for o in mesh: o.modifiers.clear()
ob.parent = None; ob.matrix_world.identity()
def pose(name, t):
    P = np.concatenate([m.skin(cl.sample(name, t) if name else None, i) for i in range(len(m.parts))]); ob.data.vertices.foreach_set('co', np.c_[P[:, 0], -P[:, 2], P[:, 1]].ravel()); ob.data.update()
bpy.ops.mesh.primitive_plane_add(size=40); fl = bpy.context.object; mt = bpy.data.materials.new('z'); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.32, .32, .34, 1); fl.data.materials.append(mt)
w = sc.world or bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .52, .56, 1)
for loc, e, s in (((-2.6, -3.2, 3.6), 330, 2.), ((3.4, -1.8, 2.2), 230, 2.5), ((.8, 3.4, 3.), 260, 1.5)):
    l = bpy.data.lights.new('L', 'AREA'); l.energy = e; l.size = s; o = bpy.data.objects.new('L', l); o.location = loc; o.rotation_euler = (Vector((0, 0, 1))-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
cam = bpy.data.objects.new('K', bpy.data.cameras.new('K')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 70
def look(a, d=6.2):
    r = math.radians(a); cam.location = (math.sin(r)*d, -math.cos(r)*d, 1.25); cam.rotation_euler = (Vector((0, 0, .98))-cam.location).to_track_quat('-Z', 'Y').to_euler()
sc.render.resolution_x = px; sc.render.resolution_y = int(px*1.2)//2*2; sc.render.image_settings.file_format = 'PNG'
T = tempfile.mkdtemp(); k = 0
def shot():
    global k; sc.render.filepath = f'{T}/{k:04d}.png'; bpy.ops.render.render(write_still=True); k += 1
ff = shutil.which('ffmpeg')
try:
    if A['--turn']:
        pose(names[0] if A['--clips'] else None, 0)
        for i in range(A['--turn']): look(i*360/A['--turn']); shot()
        cols = min(8, A['--turn'])
        if A['--video']: subprocess.run([ff, '-y', '-loglevel', 'error', '-framerate', str(A['--fps'] or 24), '-i', f'{T}/%04d.png', '-pix_fmt', 'yuv420p', '-crf', '18', A['--video']], check=True)
    elif A['--video']:
        look(az); fps = A['--fps'] or 60
        for n in names:
            d = cl.duration(n); N = int(round(d*(A['--petle'] or 2)*fps/(A['--tempo'] or 1)))
            for i in range(N): pose(n, (i/fps*(A['--tempo'] or 1)) % d); shot()
        subprocess.run([ff, '-y', '-loglevel', 'error', '-framerate', str(fps), '-i', f'{T}/%04d.png', '-pix_fmt', 'yuv420p', '-crf', '18', A['--video']], check=True)
    else:
        look(az); cols = A['--frames'] or 8
        for n in names:
            d = cl.duration(n)
            for i in range(cols): pose(n, d*i/cols); shot()
    if A['--out']: subprocess.run([ff, '-y', '-loglevel', 'error', '-i', f'{T}/%04d.png', '-vf', f'tile={cols}x{math.ceil(k/cols)}', '-frames:v', '1', '-q:v', '3', A['--out']], check=True)
finally: shutil.rmtree(T)
print('GOTOWE', A['--out'] or '', A['--video'] or '', names, k, 'klatek')
