# Podgląd klipów z forge_locomotion.py na prawdziwej siatce bohatera: arkusz kolejnych klatek (bok, przód, tył) i plik .blend z akcjami.
import bpy, os, sys, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'))
import bpy_common as C
B = Matrix(((1, 0, 0, 0), (0, 0, -1, 0), (0, 1, 0, 0), (0, 0, 0, 1))); QB = B.to_quaternion() # glTF -> Blender
VIEW = {'bok': (90, 4), 'przod': (0, 4), 'tyl': (180, 6), 'trzy': (40, 10), 'bokP': (-90, 4), 'gora': (90, 60)}
def scene(px, frame):
    sc = C.reset_scene(); objs = C.import_glb(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'meridian_hero.glb'))
    arm = [o for o in objs if o.type == 'ARMATURE'][0]; arm.animation_data_clear()
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    for b in arm.pose.bones: b.rotation_mode = 'QUATERNION'; b.matrix_basis = Matrix.Identity(4)
    me = bpy.data.meshes.new('ziemia'); v, f, mi = [], [], []; n = 24; s = .5
    for i in range(-n, n):
        for k in range(-n, n): q = len(v); v += [(i*s, k*s, 0), (i*s+s, k*s, 0), (i*s+s, k*s+s, 0), (i*s, k*s+s, 0)]; f.append((q, q+1, q+2, q+3)); mi.append((i+k) % 2)
    me.from_pydata(v, [], f); fl = bpy.data.objects.new('ziemia', me); sc.collection.objects.link(fl)
    for c in (.30, .36): m = bpy.data.materials.new('z'); m.use_nodes = True; p = m.node_tree.nodes['Principled BSDF']; p.inputs['Base Color'].default_value = (c, c, c*1.05, 1); p.inputs['Roughness'].default_value = .9; me.materials.append(m)
    me.polygons.foreach_set('material_index', mi)
    bg = sc.world.node_tree.nodes['Background']; bg.inputs[0].default_value = (.5, .52, .56, 1); bg.inputs[1].default_value = 1.
    for loc, e, sz in (((-2.6, -3.2, 3.6), 330, 2.), ((3.4, -1.8, 2.2), 230, 2.5), ((.8, 3.4, 3.), 260, 1.5)):
        l = bpy.data.lights.new('L', 'AREA'); l.energy = e; l.size = sz; o = bpy.data.objects.new('L', l); o.location = loc; o.rotation_euler = (Vector((0, 0, 1))-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    cam = bpy.data.objects.new('K', bpy.data.cameras.new('K')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 85
    sc.render.resolution_x = px; sc.render.resolution_y = int(px*1.25); sc.eevee.taa_render_samples = 8; sc.render.image_settings.file_format = 'PNG'
    return sc, arm, fl, cam
def apply(arm, P):
    r = P.r
    for k in r.order:
        b = arm.pose.bones['mixamorig:'+k]; rest = b.bone.matrix_local.to_quaternion(); L = QB @ P.L[k] @ QB.inverted()
        b.rotation_quaternion = rest.inverted() @ L @ rest
        if k == 'Hips': b.location = rest.inverted() @ (QB @ P.root)
def run(R, clips, opt):
    px = int(opt('--px', 230)); n = int(opt('--klatki', 8)); views = opt('--widoki', 'bok,przod').split(','); sc, arm, fl, cam = scene(px, None); out = opt('--sheet')
    if out:
        os.makedirs(out, exist_ok=True)
        for name, (dur, ps, ex) in clips.items():
            tiles = {v: [] for v in views}; loop = 'stride' in ex; N = len(ps)-1
            for i in range(n):
                q = i/n if loop else i/(n-1); P = ps[round(q*N)]; apply(arm, P); fr = 2.35
                a = math.radians(ex.get('dir', 0)); fl.location = (-(math.sin(a)*ex.get('stride', 0)*q) % 1, (math.cos(a)*ex.get('stride', 0)*q) % 1, 0) if loop else (0, 0, 0)
                for v in views:
                    az, el = (math.radians(x) for x in VIEW[v]); d = fr*1.25/1.25/(2*math.tan(cam.data.angle/2)); w = Vector((math.sin(az)*math.cos(el), -math.cos(az)*math.cos(el), math.sin(el)))
                    cam.location = Vector((0, 0, .98))+w*d; cam.rotation_euler = (-w).to_track_quat('-Z', 'Y').to_euler(); f = os.path.join(out, f'_{v}{i}.png'); sc.render.filepath = f; bpy.ops.render.render(write_still=True)
                    im = bpy.data.images.load(f); a_ = np.empty(im.size[0]*im.size[1]*4, np.float32); im.pixels.foreach_get(a_); tiles[v].append(a_.reshape(im.size[1], im.size[0], 4)); bpy.data.images.remove(im); os.remove(f)
            cols = min(n, 8); S = []
            for r0 in range(0, n, cols):
                for v in views:
                    row = tiles[v][r0:r0+cols]; row += [np.zeros_like(row[0])]*(cols-len(row)); S.append(np.concatenate(row, 1))
            S = np.concatenate(S[::-1], 0); im = bpy.data.images.new('S', S.shape[1], S.shape[0]); im.pixels.foreach_set(S.ravel()); im.filepath_raw = os.path.join(out, name+'.jpg'); im.file_format = 'JPEG'; im.save(); print('ARKUSZ', im.filepath_raw)
    if opt('--blend'):
        ad = arm.animation_data_create()
        for name, (dur, ps, ex) in clips.items():
            act = bpy.data.actions.new(name); act.use_fake_user = True; slot = act.slots.new(id_type='OBJECT', name=arm.name); ad.action = act; ad.action_slot = slot; prev = {}
            for i, P in enumerate(ps):
                apply(arm, P); fr = 60*dur*i/(len(ps)-1)
                for b in arm.pose.bones:
                    q = b.rotation_quaternion
                    if b.name in prev and q.dot(prev[b.name]) < 0: b.rotation_quaternion = -q
                    prev[b.name] = b.rotation_quaternion.copy(); b.keyframe_insert('rotation_quaternion', frame=fr)
                arm.pose.bones['mixamorig:Hips'].keyframe_insert('location', frame=fr)
        sc.render.fps = 60; p = os.path.abspath(opt('--blend')); os.makedirs(os.path.dirname(p), exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=p); print('BLEND', p)
