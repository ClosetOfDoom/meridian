# Studio inspekcyjne bohatera: widoki, zblizenia i 13 poz diagnostycznych na jednym arkuszu.
# blender -b --factory-startup --python tools/blender/inspect_rig.py -- --in model.glb --out katalog [--set widoki,zblizenia,pozy] [--only nazwa,nazwa] [--clay] [--px 520] [--blend plik.blend] [--miara: tylko rozciagniecie krawedzi, bez renderu]
# Osie po imporcie: przod -Y, gora Z, lewa strona postaci +X. Pozy ustawiane sa obrotami kosci w ukladzie postaci (bez zapisu do modelu).
import bpy, sys, os, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets'))
import bpy_common as C

A = C.parse(C.args_after_dashes(), {'--in': str, '--out': str, '--set': str, '--only': str, '--clay': bool, '--px': int, '--blend': str, '--miara': bool})
SETS = (A['--set'] or 'widoki,zblizenia,pozy').split(','); ONLY = set((A['--only'] or '').split(',')) - {''}
PX = A['--px'] or 520; OUT = os.path.abspath(A['--out']); os.makedirs(OUT, exist_ok=True)
sc = C.reset_scene(); objs = C.import_glb(A['--in'])
arm = [o for o in objs if o.type == 'ARMATURE'][0]; mesh = [o for o in objs if o.type == 'MESH' and o.vertex_groups]
arm.animation_data_clear()
P = 'mixamorig:'

def rest():
    for b in arm.pose.bones:
        b.rotation_mode = 'QUATERNION'; b.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()

def rot(name, axis, deg):
    b = arm.pose.bones[P + name]; h = b.head.copy()
    b.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-h) @ b.matrix
    bpy.context.view_layer.update()

def move(name, v):
    b = arm.pose.bones[P + name]; b.matrix = Matrix.Translation(Vector(v)) @ b.matrix; bpy.context.view_layer.update()

def fist(side, k=1.0):
    s = 1 if side == 'Left' else -1
    for i, d in (('Middle1', 62), ('Middle2', 78), ('Middle3', 55)):
        b = arm.pose.bones[P + side + 'Hand' + i]; b.rotation_quaternion = Quaternion((1, 0, 0), math.radians(d * k)) @ b.rotation_quaternion
    bpy.context.view_layer.update()

# (nazwa, funkcja, [kamery]); kamera = (azymut, wysokosc deg, cel, wysokosc kadru)
F, SD, BK, TQ = 0, 90, 180, 35
def p_up():
    for s, k in (('Left', -1), ('Right', 1)): rot(s + 'Shoulder', 'Y', k * 25); rot(s + 'Arm', 'Y', k * 135)
def p_fwd():
    for s in ('Left', 'Right'): rot(s + 'Arm', 'X', -90)
def p_t():
    for s, k in (('Left', -1), ('Right', 1)): rot(s + 'Arm', 'Y', k * 80)
def p_over():
    rot('Spine1', 'X', 10)
    for s, k in (('Left', 1), ('Right', -1)): rot(s + 'Shoulder', 'X', -15); rot(s + 'Arm', 'X', -160); rot(s + 'Arm', 'Y', k * 12); rot(s + 'ForeArm', 'X', -45)
    fist('Left'); fist('Right')
def p_down():
    rot('Spine', 'X', 14); rot('Spine1', 'X', 10); rot('RightArm', 'X', -40); rot('RightArm', 'Z', 25); rot('RightForeArm', 'X', -15); rot('LeftArm', 'X', -45); rot('LeftArm', 'Z', -35); rot('LeftForeArm', 'X', -30)
    fist('Left'); fist('Right')
def p_elbow():
    for s in ('Left', 'Right'): rot(s + 'Arm', 'X', -30); rot(s + 'ForeArm', 'X', -125)
def legs(lt, lk, rt, rk):
    rot('LeftUpLeg', 'X', lt); rot('LeftLeg', 'X', lk); rot('LeftFoot', 'X', -(lt + lk)); rot('RightUpLeg', 'X', rt); rot('RightLeg', 'X', rk); rot('RightFoot', 'X', -(rt + rk))
def p_crouch():
    move('Hips', (0, .12, -.42)); rot('Spine', 'X', 22); rot('Spine1', 'X', 12); legs(-100, 118, -92, 112)
    for s in ('Left', 'Right'): rot(s + 'Arm', 'X', -20)
def runarms(a, b):
    rot('LeftArm', 'X', a); rot('LeftForeArm', 'X', -85); rot('RightArm', 'X', b); rot('RightForeArm', 'X', -85)
def p_runc():
    rot('Spine', 'X', 10); legs(-32, 22, 18, 75); rot('RightFoot', 'X', 45); runarms(30, -45)
def p_runf():
    rot('Spine', 'X', 12); legs(-70, 75, 32, 40); rot('RightFoot', 'X', 55); rot('LeftFoot', 'X', 10); runarms(40, -55)
def p_one():
    rot('Hips', 'Y', 4); legs(-90, 95, 0, 0); rot('LeftArm', 'Y', -35); rot('RightArm', 'Y', 35)
def p_twist():
    for b, d in (('Spine', 18), ('Spine1', 18), ('Spine2', 14)): rot(b, 'Z', d)
    rot('Head', 'Z', 25)
def p_bow():
    rot('Spine1', 'Z', -25); rot('LeftArm', 'Y', -85); rot('RightArm', 'Y', 80); rot('RightForeArm', 'Z', 140); rot('Head', 'Z', 55); fist('Left'); fist('Right')
def p_shield():
    rot('LeftArm', 'X', -65); rot('LeftForeArm', 'X', -30); rot('LeftForeArm', 'Z', -60); rot('Spine', 'X', 8); legs(-35, 35, 12, 15); fist('Left')
def p_fly():
    rot('Hips', 'X', 75); rot('Neck', 'X', -30); rot('Head', 'X', -35); rot('LeftArm', 'X', 20); rot('RightArm', 'X', -165); rot('LeftUpLeg', 'X', 8); rot('RightUpLeg', 'X', -18); rot('RightLeg', 'X', 30)
    for s in ('Left', 'Right'): rot(s + 'Foot', 'X', 45)
def p_fist():
    fist('Left'); fist('Right')

W = (0, 0, .97); BIG = 2.15
SHOTS = {
 'widoki': [('przod', rest, [(F, 4, W, BIG)]), ('bok', rest, [(SD, 4, W, BIG)]), ('tyl', rest, [(BK, 4, W, BIG)]), ('trzy_czwarte', rest, [(TQ, 8, W, BIG)]), ('trzy_czwarte_tyl', rest, [(145, 8, W, BIG)]), ('z_gory', rest, [(TQ, 50, W, BIG)])],
 'zblizenia': [('glowa', rest, [(25, 3, (0, 0, 1.74), .5)]), ('glowa_bok', rest, [(90, 3, (0, 0, 1.74), .5)]), ('tors', rest, [(F, 0, (0, 0, 1.35), .75)]), ('bark', rest, [(50, 15, (.17, 0, 1.45), .5)]), ('dlon_zew', rest, [(80, 0, (.29, -.03, .92), .32)]), ('dlon_przod', rest, [(0, 0, (.28, -.03, .92), .32)]), ('piesc', p_fist, [(80, 0, (.29, -.03, .92), .32)]), ('piesc_przod', p_fist, [(-20, 0, (.28, -.03, .92), .32)]),
   ('kolano', rest, [(25, 0, (.16, 0, .58), .5)]), ('buty_przod', rest, [(15, 12, (0, 0, .15), .7)]), ('but_bok', rest, [(90, 4, (.23, -.03, .15), .5)]), ('podeszwy', rest, [(20, -70, (0, 0, .05), .75)])],
 'barki': [('up', p_up, [(TQ, 8, (.1, 0, 1.45), .8), (145, 15, (.1, 0, 1.45), .8)]), ('t', p_t, [(TQ, 8, (.15, 0, 1.4), .8), (145, 25, (.15, 0, 1.4), .8)]), ('nad', p_over, [(-20, 6, (0, 0, 1.45), .9), (60, 8, (.1, 0, 1.45), .8)]), ('fwd', p_fwd, [(60, 10, (.1, 0, 1.4), .8), (130, 10, (.1, 0, 1.4), .8)]), ('biodra', p_crouch, [(50, 10, (.05, -.05, .75), .9), (90, 0, (.1, 0, .75), .9)]), ('bieg', p_runf, [(60, 6, (.1, -.1, .85), .9), (20, 6, (0, -.1, .8), .9)])],
 'pozy': [('rece_w_gorze', p_up, [(F, 4, (0, 0, 1.15), 2.5), (BK, 4, (0, 0, 1.15), 2.5)]), ('rece_w_przod', p_fwd, [(TQ, 8, W, BIG), (150, 8, W, BIG)]), ('T', p_t, [(F, 4, W, BIG), (BK, 20, W, BIG)]), ('miecz_nad_glowa', p_over, [(TQ, 6, (0, 0, 1.15), 2.5), (SD, 4, (0, 0, 1.15), 2.5)]), ('miecz_w_dol', p_down, [(TQ, 6, W, BIG), (-60, 6, W, BIG)]), ('lokiec', p_elbow, [(SD, 4, W, BIG), (TQ, 4, (0, 0, 1.35), 1.)]),
   ('przysiad', p_crouch, [(SD, 4, (0, 0, .75), 1.8), (TQ, 8, (0, 0, .75), 1.8)]), ('bieg_kontakt', p_runc, [(SD, 4, W, BIG), (TQ, 6, W, BIG)]), ('bieg_lot', p_runf, [(SD, 4, W, BIG), (145, 6, W, BIG)]), ('jedna_noga', p_one, [(TQ, 6, W, BIG), (SD, 4, W, BIG)]), ('skret', p_twist, [(F, 4, W, BIG), (TQ, 8, (0, 0, 1.3), 1.)]), ('luk', p_bow, [(F, 4, W, BIG), (BK, 8, W, BIG)]), ('tarcza', p_shield, [(TQ, 6, W, BIG), (-40, 6, W, BIG)]), ('lot', p_fly, [(SD, 4, (0, 0, 1.15), 2.8), (TQ, 25, (0, 0, 1.15), 2.8)])],
}

# studio: szare tlo, podloga na z=0, trzy swiatla
fl = bpy.data.meshes.new('podloga'); s = 6; fl.from_pydata([(-s, -s, 0), (s, -s, 0), (s, s, 0), (-s, s, 0)], [], [(0, 1, 2, 3)]); fo = bpy.data.objects.new('podloga', fl); sc.collection.objects.link(fo)
fm = bpy.data.materials.new('podloga'); fm.use_nodes = True; fm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.32, .33, .35, 1); fm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .9; fl.materials.append(fm)
sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.42, .44, .48, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = .9
for loc, e, sz, col in (((-2.6, -3.2, 3.6), 330, 2., (1, .96, .9)), ((3.2, -1.8, 2.), 130, 2.5, (.85, .92, 1)), ((.8, 3.4, 3.), 260, 1.5, (1, 1, 1))):
    l = bpy.data.lights.new('L', 'AREA'); l.energy = e; l.size = sz; l.color = col; o = bpy.data.objects.new('L', l); o.location = loc; o.rotation_euler = (Vector((0, 0, 1)) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
if A['--clay']:
    cm = bpy.data.materials.new('glina'); cm.use_nodes = True; b = cm.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (.55, .5, .45, 1); b.inputs['Roughness'].default_value = .6
    for m in mesh:
        for i in range(len(m.data.materials)): m.data.materials[i] = cm
cam = bpy.data.objects.new('K', bpy.data.cameras.new('K')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 70
sc.render.resolution_x = PX; sc.render.resolution_y = int(PX * 1.25); sc.render.image_settings.file_format = 'PNG'; sc.eevee.taa_render_samples = 24

def shoot(az, el, target, frame, path):
    d = frame / (2 * math.tan(cam.data.angle / 2)); a, e = math.radians(az), math.radians(el)
    v = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); cam.location = Vector(target) + v * d
    cam.rotation_euler = (-v).to_track_quat('-Z', 'Y').to_euler(); fo.hide_render = el < 0; cam.data.clip_start = .02; sc.render.filepath = path; bpy.ops.render.render(write_still=True)

def sheet(files, out, cols):
    ims = []
    for f in files:
        i = bpy.data.images.load(f); w, h = i.size; a = np.empty(w * h * 4, np.float32); i.pixels.foreach_get(a); ims.append(a.reshape(h, w, 4)); bpy.data.images.remove(i); os.remove(f)
    h, w = ims[0].shape[:2]; rows = math.ceil(len(ims) / cols); S = np.ones((rows * h, cols * w, 4), np.float32) * .1; S[..., 3] = 1
    for n, a in enumerate(ims):
        r = rows - 1 - n // cols; c = n % cols; S[r * h:(r + 1) * h, c * w:(c + 1) * w] = a
    im = bpy.data.images.new('S', cols * w, rows * h); im.pixels.foreach_set(S.ravel()); im.filepath_raw = out; im.file_format = 'JPEG'; im.save()

def coords(o):
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); m = ev.to_mesh(); a = np.empty(len(m.vertices) * 3, np.float32); m.vertices.foreach_get('co', a); ev.to_mesh_clear(); return a.reshape(-1, 3)
if A['--miara']:
    rest(); o = mesh[0]; R0 = coords(o); E = np.empty(len(o.data.edges) * 2, np.int32); o.data.edges.foreach_get('vertices', E); E = E.reshape(-1, 2); L0 = np.linalg.norm(R0[E[:, 0]] - R0[E[:, 1]], axis=1)
    for name, fn, _ in SHOTS['pozy']:
        rest(); fn(); X = coords(o); d = np.linalg.norm(X[E[:, 0]] - X[E[:, 1]], axis=1) - L0; k = np.argsort(-d)[:4]
        print('MIARA', name, 'krawedzie rozciagniete >5 cm:', int((d > .05).sum()), '>3 cm:', int((d > .03).sum()), 'max', round(float(d.max()) * 100, 1), 'cm przy', [tuple(round(float(v), 2) for v in R0[E[i, 0]]) for i in k])
    SETS = []
for st in SETS:
    fs = []
    for name, fn, cams in SHOTS[st]:
        if ONLY and name not in ONLY: continue
        rest()
        if fn is not rest: fn()
        for i, c in enumerate(cams):
            p = os.path.join(OUT, f'_{st}_{name}_{i}.png'); shoot(*c, p); fs.append(p)
        print('POZA', st, name, len(cams))
    if fs: sheet(fs, os.path.join(OUT, st + ('_glina' if A['--clay'] else '') + '.jpg'), 6 if st == 'widoki' else 4 if st == 'zblizenia' else 6)
rest()
if A['--blend']: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend'])); print('BLEND', A['--blend'])
