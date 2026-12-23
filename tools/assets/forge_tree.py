# FORGE: drzewo z Meshy (tree_broad.glb) - normalne "objetosciowe" dla korony, wygladzony pien, zszyte szwy UV.
# blender -b --factory-startup --python tools/assets/forge_tree.py -- --in assets/meshy/tree_broad.glb --blend wy.blend --glb wy.glb [--blend-k 0.75]
# W grze (motion/sight.js detailedTree) drzewo ma MeshBasicMaterial, a jasnosc wierzcholka liczona jest z normalnej:
#   s = .85 + .45*max(0, .82*ny + .42*nx + .38*nz) + ...  -> plaskie normalne kepek lisci daja kanciaste plamy swiatla.
# Tu kepki dostaja normalne od srodka kepki (z domieszka od srodka korony), pien - normalne wazone polem scian.
# Geometria, UV i tekstura bez zmian (jedna siatka, jeden material: wymog motion/cast.js i free.js loadProp).
import os, sys, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from mathutils import Vector
import bpy_common as C

A = C.parse(C.args_after_dashes(), {'--in': str, '--blend': str, '--glb': str, '--blend-k': float})
K = A['--blend-k'] if A['--blend-k'] is not None else 0.45      # udzial wygladzonej normalnej kepki (reszta: elipsoida korony)
bpy.ops.wm.read_factory_settings(use_empty=True)
objs = C.import_glb(A['--in'])
ob = next(o for o in objs if o.type == 'MESH'); ob.name = 'Tree'
me = ob.data
nv0, nf0 = len(me.vertices), len(me.polygons)

# 1. zszycie szwow UV (wierzcholki o tej samej pozycji)
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bm.to_mesh(me); bm.free()
nv1 = len(me.vertices)

# 2. klasyfikacja scian: lisc / pien po kolorze tekstury w srodku UV sciany
mat = me.materials[0]
img = next(n.image for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image)
W_, H_ = img.size
px = np.array(img.pixels[:], np.float32).reshape(H_, W_, img.channels)
uvl = me.uv_layers.active.data
uv = np.empty(len(me.loops) * 2, np.float32); uvl.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
loop_start = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_start', loop_start)
loop_total = np.empty(len(me.polygons), np.int32); me.polygons.foreach_get('loop_total', loop_total)
fuv = np.array([uv[s:s + t].mean(0) for s, t in zip(loop_start, loop_total)])
xi = np.clip((fuv[:, 0] % 1) * W_, 0, W_ - 1).astype(int); yi = np.clip((fuv[:, 1] % 1) * H_, 0, H_ - 1).astype(int)
col = px[yi, xi, :3]
leaf = (col[:, 1] > col[:, 0] * 1.05) & (col[:, 1] > col[:, 2] * 1.15)
print('SCIANY lisci %d / pnia %d' % (leaf.sum(), (~leaf).sum()))

# 3. kepki lisci = spojne wyspy scian lisci
bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table(); bm.verts.ensure_lookup_table()
island = -np.ones(len(bm.faces), np.int32); nisl = 0
for f in bm.faces:
    if not leaf[f.index] or island[f.index] >= 0:
        continue
    st = [f]; island[f.index] = nisl
    while st:
        a = st.pop()
        for e in a.edges:
            for g in e.link_faces:
                if leaf[g.index] and island[g.index] < 0:
                    island[g.index] = nisl; st.append(g)
    nisl += 1
co = np.array([v.co[:] for v in bm.verts], np.float32)
# srodek kepki: srednia wierzcholkow wyspy wazona polem scian
centers = np.zeros((nisl, 3)); area = np.zeros(nisl)
for f in bm.faces:
    i = island[f.index]
    if i >= 0:
        a = f.calc_area(); centers[i] += np.array(f.calc_center_median()) * a; area[i] += a
centers /= np.maximum(area, 1e-9)[:, None]
leaf_v = np.zeros(len(co), bool)
for f in bm.faces:
    if leaf[f.index]:
        for v in f.verts:
            leaf_v[v.index] = True
crown = co[leaf_v].mean(0) if leaf_v.any() else co.mean(0)
inward = sum(1 for f in bm.faces if leaf[f.index] and np.dot(np.array(f.normal), np.array(f.calc_center_median()) - centers[island[f.index]]) < 0)
print('NAWINIECIE: sciany lisci skierowane do srodka kepki: %d z %d' % (inward, leaf.sum()))
print('KEPKI', nisl, 'srodek korony', np.round(crown, 3))

# 4. normalne: pien - wazone polem i katem (gladko, ostre > 60 st.), kepki - radialne od srodka kepki i korony
vn_trunk = np.zeros_like(co); vn_leaf = np.zeros_like(co)
for f in bm.faces:
    n = np.array(f.normal); a = f.calc_area()
    for v in f.verts:
        (vn_leaf if leaf[f.index] else vn_trunk)[v.index] += n * a
# korona jako elipsoida: gradient (x/a^2, y/b^2, z/c^2) od srodka korony
ext = (co[leaf_v].max(0) - co[leaf_v].min(0)) / 2 if leaf_v.any() else np.ones(3)
loop_normals = []
for f in bm.faces:
    for l in f.loops:
        v = l.vert
        if leaf[f.index]:
            d1 = vn_leaf[v.index]; d1 = d1 / max(np.linalg.norm(d1), 1e-9)          # wygladzona normalna guzow kepki
            d2 = (co[v.index] - crown) / ext ** 2; d2 /= max(np.linalg.norm(d2), 1e-9)   # objetosc calej korony
            n = K * d1 + (1 - K) * d2
            # bez korekty do normalnej sciany: wglebienia miedzy guzami kepki (ok. 1/3 scian lisci) maja swiecic jak reszta kepki
        else:
            n = vn_trunk[v.index]
            fn = np.array(f.normal)
            if np.linalg.norm(n) < 1e-9 or (n / np.linalg.norm(n)) @ fn < math.cos(math.radians(60)):
                n = fn                                   # ostra krawedz (np. korzenie): normalna sciany
        n = n / max(np.linalg.norm(n), 1e-9)
        loop_normals.append(Vector(n))
bm.free()
for p in me.polygons:
    p.use_smooth = True
me.normals_split_custom_set(loop_normals)
print('NORMALNE', len(loop_normals), 'petli; wierzcholki', nv0, '->', nv1, '; sciany', nf0)

# 5. okluzja otoczenia (AO) wypalona w teksturze: gra nadpisuje kolory wierzcholkow (detailedTree), wiec AO musi byc w albedo.
#    AO na wierzcholek: 48 promieni w polkuli (rozklad cosinusowy) w BVH siatki, zasieg 22% wysokosci; potem rasteryzacja w UV.
from mathutils.bvhtree import BVHTree
from mathutils import Vector as V3
dg = bpy.context.evaluated_depsgraph_get()
bvh = BVHTree.FromObject(ob, dg)
Hh = float(co[:, 2].max() - co[:, 2].min()); reach = 0.22 * Hh
rng = np.random.default_rng(7)
NR = 48
u1, u2 = rng.random(NR), rng.random(NR)
dirs_local = np.stack([np.sqrt(u1) * np.cos(2 * np.pi * u2), np.sqrt(u1) * np.sin(2 * np.pi * u2), np.sqrt(1 - u1)], 1)
# normalna do AO: geometryczna (wygladzona po scianach), nie stylizowana
vn_geo = vn_leaf + vn_trunk
vn_geo /= np.maximum(np.linalg.norm(vn_geo, axis=1, keepdims=True), 1e-9)
ao = np.ones(len(co), np.float32)
for i in range(len(co)):
    n = vn_geo[i]
    t = np.cross(n, [0, 0, 1] if abs(n[2]) < 0.9 else [1, 0, 0]); t /= np.linalg.norm(t); b = np.cross(n, t)
    hit = 0
    o = V3(co[i] + n * 0.002 * Hh)
    for d in dirs_local:
        w = t * d[0] + b * d[1] + n * d[2]
        if bvh.ray_cast(o, V3(w), reach)[0] is not None:
            hit += 1
    ao[i] = 1 - hit / NR
print('AO srednia %.3f, min %.3f' % (ao.mean(), ao.min()))
AO_STR = 0.65
bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
uvlay = bm.loops.layers.uv.active
tex = px[..., :3].copy(); shade = np.ones((H_, W_), np.float32); cover = np.zeros((H_, W_), bool)
for f in bm.faces:
    if len(f.loops) != 3:
        continue
    P2 = np.array([[l[uvlay].uv.x * W_, l[uvlay].uv.y * H_] for l in f.loops])
    vals = np.array([ao[l.vert.index] for l in f.loops])
    x0, y0 = np.floor(P2.min(0)).astype(int); x1, y1 = np.ceil(P2.max(0)).astype(int)
    x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W_ - 1), min(y1, H_ - 1)
    if x1 < x0 or y1 < y0:
        continue
    gx, gy = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
    (ax, ay), (bx, by), (cx, cy) = P2
    den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(den) < 1e-12:
        continue
    l1 = ((by - cy) * (gx - cx) + (cx - bx) * (gy - cy)) / den
    l2 = ((cy - ay) * (gx - cx) + (ax - cx) * (gy - cy)) / den
    l3 = 1 - l1 - l2
    m = (l1 >= -0.02) & (l2 >= -0.02) & (l3 >= -0.02)     # lekki margines: brak szczelin miedzy trojkatami
    v = l1 * vals[0] + l2 * vals[1] + l3 * vals[2]
    ys, xs = (gy[m] - 0.5).astype(int), (gx[m] - 0.5).astype(int)
    shade[ys, xs] = 1 - AO_STR * (1 - np.clip(v[m], 0, 1)); cover[ys, xs] = True
bm.free()
# poszerz pokrycie o 2 teksele (filtrowanie i mipmapy nie wciagaja niezacienionych krawedzi wysp)
for _ in range(2):
    sh2 = shade.copy(); cv2 = cover.copy()
    for dy_, dx_ in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        nb = np.roll(np.roll(shade, dy_, 0), dx_, 1); nc = np.roll(np.roll(cover, dy_, 0), dx_, 1)
        grow = nc & ~cv2
        sh2[grow] = nb[grow]; cv2 |= grow
    shade, cover = sh2, cv2
tex *= shade[..., None]
out = np.concatenate([tex, np.ones((H_, W_, 1), np.float32)], 2)
img2 = bpy.data.images.new('tree_albedo_ao', W_, H_, alpha=False)
img2.pixels.foreach_set(out.ravel())
img2.file_format = 'JPEG'
img2.pack()
for n_ in mat.node_tree.nodes:
    if n_.type == 'TEX_IMAGE' and n_.image == img:
        n_.image = img2
print('AO w teksturze: pokrycie %.1f%% tekseli, srednie przyciemnienie %.3f' % (100 * cover.mean(), 1 - shade[cover].mean()))

os.makedirs(os.path.dirname(os.path.abspath(A['--blend'])), exist_ok=True)
bpy.context.preferences.filepaths.save_version = 0   # bez kopii .blend1
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend']), compress=True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(A['--glb']), export_format='GLB', export_normals=True, export_yup=True,
                          export_animations=False, export_skins=False, export_image_format='JPEG', export_jpeg_quality=90)
print('ZAPIS', A['--blend'], A['--glb'])
