# FORGE3: stado roslinozercow z jednego modelu (animal_grazer po FORGE): body0 = dorosly bez zmian, body1 = mlode (guzki zamiast rogow, wieksza glowa
# i uszy, krotki pysk, smukly tulow), body2 = przywodca (dlugie rozlozyste rogi, grzywa na szyi i klatce, ciezszy przod). Wspolny szkielet, klipy i tekstura.
# blender -b --factory-startup --python tools/assets/forge_herd.py -- --in assets/forge/animal_grazer/animal_grazer.glb --blend wy.blend --glb wy.glb
import os, sys, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import bpy_common as C
from forge_kit import hsh
A = C.parse(C.args_after_dashes(), {'--in': str, '--blend': str, '--glb': str})
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(A['--in']), bone_heuristic='BLENDER')
scn = list(bpy.context.scene.objects); arm = next(o for o in scn if o.type == 'ARMATURE'); ob = next(o for o in scn if o.type == 'MESH' and o.find_armature())
bpy.context.view_layer.update(); M = np.array(ob.matrix_world); MI = np.linalg.inv(M); me = ob.data; N = len(me.vertices)
gn = [g.name for g in ob.vertex_groups]; gi = {n: i for i, n in enumerate(gn)}
co = np.array([(M @ np.append(v.co, 1))[:3] for v in me.vertices]); W = np.zeros((N, len(gn)))
for i, v in enumerate(me.vertices):
    for g in v.groups: W[i, g.group] = g.weight
W /= W.sum(1, keepdims=True)
bone = {b.name: (np.array(arm.matrix_world @ b.head_local), np.array(arm.matrix_world @ b.tail_local)) for b in arm.data.bones}
# kolor wierzcholka z tekstury (sRGB) - do rozpoznania rogow i doboru barw siersci
mat = me.materials[0]; im = next(n for n in mat.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image).image; w, h = im.size
px = np.array(im.pixels[:], np.float32).reshape(h, w, im.channels)[..., :3]; uv = np.zeros((N, 2)); ul = me.uv_layers.active
for l in me.loops: uv[l.vertex_index] = ul.uv[l.index].vector
col = px[np.clip((uv[:, 1] % 1 * h).astype(int), 0, h - 1), np.clip((uv[:, 0] % 1 * w).astype(int), 0, w - 1)]
sat = 1 - col.min(1) / np.maximum(col.max(1), 1e-3); head = W[:, gi['Head']] > .5
# rogi: zalew od wierzcholkow po krawedziach (szwy sklejone polozeniem), stop na rudej siersci czaszki
key = {}; wid = np.array([key.setdefault(tuple(c), len(key)) for c in np.round(co, 4)]); nb = [set() for _ in key]
for e in me.edges: i, j = wid[e.vertices[0]], wid[e.vertices[1]]; nb[i].add(j); nb[j].add(i)
okv = head & (co[:, 2] > .575) & (np.abs(co[:, 0]) < .175) & ~((sat > .72) & (col.max(1) > .55)); good = np.zeros(len(key), bool); good[wid[okv]] = True; good[wid[head & (co[:, 2] > .69)]] = True
seen = set(wid[head & (co[:, 2] > .74)].tolist()); st = list(seen)
while st:
    for j in nb[st.pop()]:
        if good[j] and j not in seen: seen.add(j); st.append(j)
horn = np.isin(wid, list(seen))
ear = head & ~horn & (np.abs(co[:, 0]) > .105) & (co[:, 2] > .46)
print('ROGI', int(horn.sum()), 'USZY', int(ear.sum()), co[horn].min(0).round(3), co[horn].max(0).round(3))


def perp(k):
    """k: kosc -> skala prostopadle do osi kosci (x, reszta); wynik mieszany wagami skory"""
    out = np.zeros_like(co)
    for g, n in enumerate(gn):
        a, b = bone[n]; d = (b - a) / np.linalg.norm(b - a); r = co - a; ax = (r @ d)[:, None] * d; p = r - ax; s = k.get(n, k.get(n.split('_')[0], (1, 1))); p = p * np.array([s[0], s[1], s[1]]); out += W[:, g:g + 1] * (a + ax + p)
    return out


HJ = bone['Head'][0]


def headed(v, k, muzzle, ears):
    """powiekszenie glowy wokol stawu, skrocenie pyska, uszy"""
    wh = W[:, gi['Head']:gi['Head'] + 1]; q = co - HJ; far = np.clip((-q[:, 1] - .10) / .28, 0, 1)[:, None]; q = q * k; q[:, 1:2] *= 1 - (1 - muzzle) * far; r = v * (1 - wh) + (HJ + q) * wh + (v - co) * 0
    for s in (-1, 1):
        m = ear & (co[:, 0] * s > 0); root = r[m][np.argsort(np.abs(co[m][:, 0]))[:12]].mean(0); t = np.clip((np.abs(co[m][:, 0]) - .105) / .06, 0, 1)[:, None]; r[m] = root + (r[m] - root) * (1 + (ears - 1) * t)
    return r


def horns(v, fn):
    for s in (-1, 1):
        m = horn & (co[:, 0] * s > 0); z = co[m][:, 2]; base = v[m][z < z.min() + .05].mean(0); t = (z - z.min()) / np.ptp(z); v[m] = fn(v[m], base, t[:, None], s)
    return v


class Fur:
    """kosmyki: splaszczone stozki z ciemnej siersci tego samego atlasu, wagi jak skora pod nimi"""
    def __init__(s): s.v, s.f, s.uv, s.w = [], [], [], []
    def lock(s, i, p, d, L, r, tex, nrm):
        o = len(s.v); d = d / np.linalg.norm(d); sd = np.cross(d, nrm); sd /= np.linalg.norm(sd) + 1e-9; up = np.cross(sd, d); g = np.array([0, 0, -1.])
        for t, k in ((0, .75), (.35, 1.), (.72, .62)):
            c = p + d * L * t + g * L * .30 * t * t
            for a in range(5):
                q = a * 2 * math.pi / 5; s.v.append(c + sd * math.cos(q) * r * k + up * math.sin(q) * r * k * .5); s.uv.append(tex); s.w.append(W[i])
        s.v.append(p + d * L + g * L * .30); s.uv.append(tex); s.w.append(W[i])
        for a in range(5):
            b = (a + 1) % 5
            for k in (0, 5): s.f.append((o + k + a, o + k + b, o + k + 5 + b, o + k + 5 + a))
            s.f.append((o + 10 + a, o + 10 + b, o + 15))


# --- mlode ---
b1 = perp({'Pelvis': (.80, .80), 'Spine': (.76, .74), 'Chest': (.76, .78), 'Neck1': (.78, .80), 'Neck2': (.84, .86), 'Thigh': (.82, .84), 'UpperArm': (.84, .86), 'Shin': (.90, .90), 'Forearm': (.92, .92), 'Tail1': (.9, .9)})
b1 = headed(b1, np.array([1.30, 1.22, 1.30]), .74, 1.28); b1 = horns(b1, lambda v, b, t, s: b + (v - b) * np.concatenate([.6 * (1 - t) + .02, .6 * (1 - t) + .02, t * 0 + .13], 1))
# --- przywodca ---
b2 = perp({'Pelvis': (1.06, 1.04), 'Spine': (1.12, 1.06), 'Chest': (1.24, 1.16), 'Neck1': (1.34, 1.26), 'Neck2': (1.26, 1.20), 'UpperArm': (1.24, 1.20), 'Forearm': (1.12, 1.12), 'Thigh': (1.12, 1.08)})
b2 = headed(b2, np.array([1.08, 1.06, 1.08]), 1.0, 1.0)
def big(v, b, t, s):
    q = (v - b) * np.array([1.25, 1.25, 1.75]); q[:, 0] += s * (.30 * t[:, 0] ** 1.4 - .16 * np.clip(t[:, 0] - .72, 0, 1) * 2.2); q[:, 1] += .20 * np.sin(t[:, 0] * math.pi * .9); return b + q
b2 = horns(b2, big)
fur = Fur(); lum = col.max(1); cand = np.where((sat > .75) & (lum > .24) & (lum < .46) & (col[:, 1] > .24 * lum))[0]; pal = cand[np.argsort(lum[cand])][:: max(1, len(cand) // 6)][:6]; print('BARWY', col[pal].round(2).tolist())
me2 = me.copy(); me2.vertices.foreach_set('co', (np.c_[b2, np.ones(N)] @ MI.T)[:, :3].astype(np.float32).ravel()); me2.update(); nr = np.array([(M[:3, :3] @ v.normal) for v in me2.vertices])
sel = np.where(W[:, gi['Neck1']] + W[:, gi['Neck2']] + .45 * W[:, gi['Chest']] > .45)[0]; sel = sel[(b2[sel, 1] < -.13 - .25 * np.clip(.34 - b2[sel, 2], 0, 1)) & (b2[sel, 2] > -.02) & ~head[sel]]; taken = []
for i in sel[np.argsort([hsh(int(i), 3) for i in sel])]:
    p = b2[i]
    if any(np.linalg.norm(p - q) < .036 for q in taken): continue
    taken.append(p); front = float(np.clip((-p[1] - .2) / .25, 0, 1)); r0 = hsh(int(i), 5); n = nr[i] / (np.linalg.norm(nr[i]) + 1e-9); d = n * .42 + np.array([0, .55, -.62 - .3 * front]); L = (.115 + .06 * r0 + .05 * front) * (1.0 if p[2] < .5 else .8)
    fur.lock(i, p - n * .012, d, L, .034, uv[pal[int(hsh(int(i), 9) * 5.99)]], n)
top = sorted([i for i in range(N) if abs(co[i, 0]) < .02 and W[i, gi['Head']] < .5 and nr[i][2] > .4 and -.62 < co[i, 1] < .25], key=lambda i: co[i, 1]); last = -9
for i in top:                            # grzebien wzdluz karku
    if co[i, 1] - last < .028: continue
    last = co[i, 1]; fur.lock(i, b2[i] - nr[i] * .02, nr[i] * .9 + np.array([0, .75, .1]), .15 + .03 * hsh(int(i), 2), .028, uv[pal[1]], np.array([1., 0, 0]))
chin = np.where(head & (co[:, 2] < .36) & (np.abs(co[:, 0]) < .03) & (co[:, 1] > -.90) & (co[:, 1] < -.78))[0]
for i in chin[:: max(1, len(chin) // 7)]: fur.lock(i, b2[i], np.array([0, .25, -1.]), .13, .020, uv[pal[1]], np.array([0, -1., 0]))
print('KOSMYKI', len(fur.f) // 15)


def build(name, body, ex=None):
    o = ob.copy(); o.data = me.copy(); o.name = o.data.name = name; bpy.context.collection.objects.link(o); d = o.data
    if body is not co:
        d.vertices.foreach_set('co', (np.c_[body, np.ones(N)] @ MI.T)[:, :3].astype(np.float32).ravel())
        # spojne normalne po zmianie ksztaltu (szwy UV polaczone polozeniem)
        d.update(); n = np.array([v.normal for v in d.vertices]) * 1.; key = {}; ar = np.zeros((N, 3))
        for p in d.polygons:
            for v in p.vertices: ar[v] += np.array(p.normal) * p.area
        for i, c in enumerate(np.round(co, 4)): key.setdefault(tuple(c), []).append(i)
        for g in key.values(): ar[g] = ar[g].sum(0)
        d.normals_split_custom_set_from_vertices((ar / (np.linalg.norm(ar, axis=1, keepdims=True) + 1e-12)).tolist())
    if ex:
        x = bpy.data.meshes.new('x'); x.from_pydata([tuple((MI @ np.append(v, 1))[:3]) for v in ex.v], [], ex.f); u = x.uv_layers.new(name=ul.name)
        for l in x.loops: u.data[l.index].uv = ex.uv[l.vertex_index]
        x.materials.append(mat); xo = bpy.data.objects.new('x', x); bpy.context.collection.objects.link(xo); xo.matrix_world = ob.matrix_world.copy()
        for n in gn: xo.vertex_groups.new(name=n)
        for i, wt in enumerate(ex.w):
            for g in np.argsort(-wt)[:4]:
                if wt[g] > .01: xo.vertex_groups[int(g)].add([i], float(wt[g]), 'REPLACE')
        for p in x.polygons: p.use_smooth = True
        bpy.ops.object.select_all(action='DESELECT'); xo.select_set(True); bpy.context.view_layer.objects.active = xo; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
        o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
    d.calc_loop_triangles(); print('SYLWETKA', name, len(d.loop_triangles), 'tri'); return o


V = [build('body0', co), build('body1', b1), build('body2', b2, fur)]
bpy.data.objects.remove(ob); bpy.data.meshes.remove(me2)
os.makedirs(os.path.dirname(os.path.abspath(A['--blend'])), exist_ok=True); bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend']), compress=True)
bpy.ops.object.select_all(action='DESELECT')
for o in V + [arm]: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(A['--glb']), use_selection=True, export_format='GLB', export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=False, export_yup=True, export_def_bones=False, export_image_format='WEBP', export_image_quality=90)
print('ZAPIS', A['--glb'])
