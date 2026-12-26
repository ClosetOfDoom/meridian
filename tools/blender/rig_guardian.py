# Nowy szkielet straznika gwiazdozbioru na istniejacej siatce (bez zmiany ksztaltu, uv i tekstur).
# blender -b --factory-startup --python tools/blender/rig_guardian.py -- --id leo --in assets/living/b_leo.glb --glb wy.glb [--blend wy.blend] [--diag katalog]
# --in: GLB bez meshopt albo .blend (Orion: assets/forge/b_orion/b_orion.blend z poprawionymi normalnymi i mapa metalu).
# Kosci maja w spoczynku obrot zerowy w ukladzie modelu (glTF), wiec motion/guardian.js podaje obroty wprost wokol osi modelu.
# Wagi: najblizsza kapsula kosci (odleglosc / promien) + strefy z guardians_cfg.py -> czyszczenie wysp -> dyfuzja po powierzchni -> max 4.
import os, sys, math, json
sys.dont_write_bytecode = True
H = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [H, os.path.join(H, '..', 'assets')]
import bpy, bmesh
import numpy as np
from mathutils import Vector, Euler, Matrix
import bpy_common as C
from guardians_cfg import CFG
from guardians_poses import POSES

A = C.parse(C.args_after_dashes(), {'--id': str, '--in': str, '--glb': str, '--blend': str, '--diag': str, '--size': int})
cid = A['--id']; cfg = CFG[cid]; BN = list(cfg['B']); IX = {n: i for i, n in enumerate(BN)}
src = os.path.abspath(A['--in'])
if src.endswith('.blend'):
    bpy.ops.wm.open_mainfile(filepath=src)
else:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=src, bone_heuristic='BLENDER')
scn = list(bpy.context.scene.objects)
ob = next(o for o in scn if o.type == 'MESH' and o.vertex_groups)
arm0 = ob.find_armature()
if arm0:
    arm0.animation_data_clear()
    for b in arm0.pose.bones: b.matrix_basis.identity()
bpy.context.view_layer.update()
M = ob.matrix_world.copy()
for m in list(ob.modifiers): ob.modifiers.remove(m)
ob.vertex_groups.clear(); ob.parent = None; ob.matrix_world = Matrix.Identity(4)
ob.data.transform(M)
for o in list(bpy.data.objects):
    if o is not ob: bpy.data.objects.remove(o, do_unlink=True)
for a in list(bpy.data.actions): bpy.data.actions.remove(a)
ob.name = ob.data.name = 'guardian_' + cid

g2b = lambda p: Vector((p[0], -p[2], p[1]))
bm = bmesh.new(); bm.from_mesh(ob.data)
n0 = len(bm.verts)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bm.verts.ensure_lookup_table(); bm.verts.index_update()

def arrays():
    bm.verts.ensure_lookup_table(); bm.verts.index_update(); bm.edges.index_update()
    P = np.array([v.co[:] for v in bm.verts]); P = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)
    E = np.array([[e.verts[0].index, e.verts[1].index] for e in bm.edges])
    return P, E

def components(n, E):
    par = np.arange(n)
    while True:
        a, b = par[E[:, 0]], par[E[:, 1]]; m = np.minimum(a, b); new = par.copy()
        np.minimum.at(new, E[:, 0], m); np.minimum.at(new, E[:, 1], m)
        new = new[new]
        if (new == par).all(): return par
        par = new

def labels(P):
    D = np.empty((len(P), len(BN)))
    for i, n in enumerate(BN):
        b = cfg['B'][n]; h, t, r = np.array(b[1], float), np.array(b[2], float), b[3]
        s = np.array(b[4], float) if len(b) > 4 else np.ones(3)
        d = t - h; k = np.clip(((P - h) @ d) / max(1e-9, d @ d), 0, 1)
        D[:, i] = np.linalg.norm((P - h - k[:, None] * d) * s, axis=1) / r
    ban = cfg.get('ban')
    if ban:
        for n, mask in ban(P).items(): D[mask, IX[n]] = 9e9
    L = D.argmin(1)
    for n, mask in cfg['zones'](P).items(): L[mask] = IX[n]
    return L, D

def clean(L, P, E):
    n = len(L); loose = components(n, E); sizes = np.bincount(loose, minlength=n); main = sizes.argmax()
    for c in np.unique(loose):
        if c == main: continue
        idx = np.where(loose == c)[0]
        if sizes[c] < 900: L[idx] = np.bincount(L[idx], minlength=len(BN)).argmax()
    for _ in range(12):
        same = L[E[:, 0]] == L[E[:, 1]]; comp = components(n, E[same]); cs = np.bincount(comp, minlength=n)
        big = np.zeros(len(BN), int)
        for c in np.unique(comp): big[L[c]] = max(big[L[c]], cs[c])
        bad = (cs[comp] < np.maximum(30, .18 * big[L])) & (cs[comp] < big[L]) & (loose == main)
        if not bad.any(): break
        for c in np.unique(comp[bad]):
            m = comp == c; e = E[m[E[:, 0]] ^ m[E[:, 1]]]
            if not len(e): continue
            o = np.where(m[e[:, 0]], L[e[:, 1]], L[e[:, 0]]); L[m] = np.bincount(o, minlength=len(BN)).argmax()
    return L

P, E = arrays(); L, D = labels(P); L = clean(L, P, E)

# rozciecie na granicy grup (dlon zlana z poreczami): sciana nalezy do strony wiekszosci swoich wierzcholkow
for a, b in cfg.get('rip', []):
    ai = {IX[x] for x in a}; bi = {IX[x] for x in b}
    def side(f):
        l = [int(L[v.index]) for v in f.verts]
        return 1 if sum(x in ai for x in l) >= 2 else 2 if sum(x in bi for x in l) >= 1 else 0
    fs = {f.index: side(f) for f in bm.faces}
    cut = [e for e in bm.edges if len(e.link_faces) == 2 and {fs[e.link_faces[0].index], fs[e.link_faces[1].index]} == {1, 2}]
    lay = bm.faces.layers.int.new('strona')
    for f in bm.faces: f[lay] = fs[f.index]
    keep = bm.verts.layers.int.new('etykieta')
    for v in bm.verts: v[keep] = int(L[v.index])
    bmesh.ops.split_edges(bm, edges=cut)
    P, E = arrays(); _, D = labels(P); L = np.array([v[keep] for v in bm.verts])
    aa = np.array(sorted(ai)); bb = np.array(sorted(bi))
    for v in bm.verts:
        t = [f[lay] for f in v.link_faces]; i = v.index
        if not t: continue
        if L[i] in ai and t.count(2) and not t.count(1): L[i] = bb[D[i, bb].argmin()]
        elif L[i] in bi and t.count(1) and not t.count(2): L[i] = aa[D[i, aa].argmin()]
    bm.faces.layers.int.remove(lay); bm.verts.layers.int.remove(keep)
    print('ROZCIECIE', len(cut), 'krawedzi')

n = len(P); W = np.zeros((n, len(BN))); W[np.arange(n), L] = 1
rigid = np.isin(L, [IX[x] for x in cfg['rigid']]); W0 = W.copy()
deg = np.bincount(E.ravel(), minlength=n).astype(float); deg[deg == 0] = 1
free = ~rigid
for x in cfg.get('hard', []): free &= L != IX[x]
extra = np.isin(L, [IX[x] for x in cfg.get('extra_smooth', [])])
for it in range(cfg['smooth'] * (3 if extra.any() else 1)):
    S = np.zeros_like(W); np.add.at(S, E[:, 0], W[E[:, 1]]); np.add.at(S, E[:, 1], W[E[:, 0]])
    f = free if it < cfg['smooth'] else free & extra
    W[f] = .35 * W[f] + .65 * (S / deg[:, None])[f]
o = np.argsort(-W, 1)[:, 4:]; np.put_along_axis(W, o, 0, 1); W[W < .012] = 0; W /= W.sum(1, keepdims=True)
me = ob.data; bm.to_mesh(me); bm.free()
for x in BN:
    g = ob.vertex_groups.new(name=x); w = W[:, IX[x]]
    for i in np.nonzero(w)[0]: g.add([int(i)], float(w[i]), 'REPLACE')
print('WAGI', cid, 'wierzch', n0, '->', n, ' kosci', len(BN), ' puste', [x for x in BN if not (L == IX[x]).any()])
print('  ', {x: int((L == IX[x]).sum()) for x in BN})

# normalne: szwy uv zszyte, wygladzenie wazone polem, ostre krawedzie > 55 st.
for p in me.polygons: p.use_smooth = True
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
if me.attributes.get('custom_normal'): me.attributes.remove(me.attributes['custom_normal'])
bpy.ops.object.shade_auto_smooth(angle=math.radians(55))
wn = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); wn.mode = 'FACE_AREA'; wn.weight = 50; wn.keep_sharp = True
for m in list(ob.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

ad = bpy.data.armatures.new('Skeleton'); arm = bpy.data.objects.new('Skeleton', ad); bpy.context.scene.collection.objects.link(arm)
ob.select_set(False); arm.select_set(True); bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for x in BN:
    b = ad.edit_bones.new(x); b.head = g2b(cfg['B'][x][1]); b.tail = b.head + Vector((0, 0, .06)); b.roll = 0
    if cfg['B'][x][0]: b.parent = ad.edit_bones[cfg['B'][x][0]]
bpy.ops.object.mode_set(mode='OBJECT')
ob.parent = arm; mod = ob.modifiers.new('Skeleton', 'ARMATURE'); mod.object = arm

if A['--blend']:
    os.makedirs(os.path.dirname(os.path.abspath(A['--blend'])), exist_ok=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend']), compress=True)
if A['--glb']:
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(A['--glb']), export_format='GLB', export_animations=False, export_yup=True,
                              export_def_bones=False, export_image_format='WEBP', export_image_quality=90)

# diagnoza: mapa etykiet i skrajne pozy
if A['--diag']:
    os.makedirs(A['--diag'], exist_ok=True); res = A['--size'] or 420
    sc = bpy.context.scene; sc.render.engine = 'BLENDER_EEVEE'
    w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.3, .32, .36, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1
    mn, mx = C.mesh_bbox([ob]); cen = (mn + mx) / 2; size = mx - mn
    C.add_lights(cen, size)
    rng = np.random.RandomState(4); col = rng.rand(len(BN), 3) * .85 + .1
    at = me.color_attributes.new('lab', 'FLOAT_COLOR', 'POINT')
    at.data.foreach_set('color', np.concatenate([W @ col, np.ones((n, 1))], 1).astype(np.float32).ravel())
    mat = bpy.data.materials.new('lab'); mat.use_nodes = True; nt = mat.node_tree
    vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'lab'; nt.links.new(vc.outputs[0], nt.nodes['Principled BSDF'].inputs['Base Color'])
    old = me.materials[0]
    def tile(v, t, k=.62):
        cam = C.make_camera(cen, size, v, dist_k=k); lb = C.label(cam, t, 18, res)
        px = C.render_tile(os.path.join(C.tmpdir(), 'g_%s.png' % cid), res)
        bpy.data.objects.remove(lb); bpy.data.objects.remove(cam); return px
    C.VIEWS.update({'lewo': (90, 0), 'prawo': (-90, 0), 'tyl': (180, 0), 'prawo34': (-45, 8), 'lewo34': (45, 8), 'tylp': (-145, 10)})
    me.materials[0] = mat
    C.save_sheet([[tile(v, v) for v in ('przod', 'lewo', 'tyl', 'prawo')]], os.path.join(A['--diag'], cid + '_wagi.jpg'))
    me.materials[0] = old
    rows = []
    for name, pose in POSES[cid].items():
        for pb in arm.pose.bones: pb.matrix_basis.identity()
        for x, e in pose.items():
            pb = arm.pose.bones[x]; pb.rotation_mode = 'QUATERNION'
            # kosc osiowa: jej lokalne x,y,z = x,y,z ukladu glTF
            pb.rotation_quaternion = Euler([math.radians(t) for t in e[:3]], 'XYZ').to_quaternion()
            if len(e) > 3: pb.location = Vector(e[3:6])
        bpy.context.view_layer.update()
        rows.append([tile(v, name + ' ' + v) for v in ('przod34', 'przod', 'lewo34', 'tyl34', 'tylp')])
    C.save_sheet(rows, os.path.join(A['--diag'], cid + '_pozy.jpg'))
print('GOTOWE', cid)
