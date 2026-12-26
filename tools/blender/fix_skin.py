# Naprawa skory Meridiana w Blenderze: wagi "bone heat" na zespawanej siatce + sztywne czesci zbroi + peleryna na Spine2.
# blender -b --factory-startup --python tools/blender/fix_skin.py -- --in zrodlo.glb --out wynik.glb [--blend plik.blend] [--maska motion/mask.js]
# Podmienia tylko JOINTS_0/WEIGHTS_0: kolejnosc wierzcholkow, klipy, tekstury i odcisk siatki (motion/mask.js) zostaja.
import bpy, sys, os, re
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, os.path.join(H, '..', 'assets')]
import numpy as np, bpy_common as C
from glbskin import *
A = C.parse(C.args_after_dashes(), {'--in': str, '--out': str, '--blend': str, '--maska': str})
SRC = os.path.abspath(A['--in']); g, b = load(SRC); P = g['meshes'][0]['primitives'][0]; j, w, N = skin(g, b); I = N.index
p = view(g, b, P['attributes']['POSITION']).copy(); uv = view(g, b, P['attributes']['TEXCOORD_0']).copy(); f = view(g, b, P['indices']).reshape(-1, 3).astype(int)
ss = lambda x, a, c: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (c - a), 0, 1))
a = list(map(int, re.search(r'cape\s*=\s*\[([^\]]*)\]', open(A['--maska'] or os.path.join(H, '..', '..', 'motion', 'mask.js')).read()).group(1).split(',')))
cape = np.zeros(len(p), bool)
for i in range(0, len(a), 2): cape[a[i]:a[i] + a[i + 1]] = 1
# spawanie po pozycji, ale peleryna i cialo osobno (stykaja sie przy udach i lydkach)
u, inv = np.unique(np.c_[np.round(p, 5), cape], axis=0, return_inverse=True); inv = inv.ravel(); n = len(u); cu = u[:, 3] > 0; u = u[:, :3]
cu &= u[:, 1] < 1.5 # przy barkach peleryna przechodzi w naramienniki

# 1. bone heat bez platu peleryny (inaczej przejmuje rece i nogi)
C.reset_scene(); objs = C.import_glb(SRC); arm = [o for o in objs if o.type == 'ARMATURE'][0]; model = [o for o in objs if o.type == 'MESH' and o.vertex_groups][0]
F = inv[f]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]; FB = F[~cu[F].any(1)]
me = bpy.data.meshes.new('cialo'); me.from_pydata([(x, -z, y) for x, y, z in u.tolist()], [], FB.tolist()); ob = bpy.data.objects.new('cialo', me); bpy.context.scene.collection.objects.link(ob)
act = arm.animation_data.action if arm.animation_data else None; arm.animation_data_clear()
for pb in arm.pose.bones: pb.matrix_basis.identity()
for o in bpy.context.scene.objects: o.select_set(False)
ob.select_set(True); arm.select_set(True); bpy.context.view_layer.objects.active = arm; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
W = np.zeros((n, len(N)))
for v in me.vertices:
    for q in v.groups: W[v.index, I(ob.vertex_groups[q.group].name.split(':')[-1])] = q.weight
miss = W.sum(1) < .01; W[miss & (cu | (u[:, 2] < -.12)), I('Spine2')] = 1; miss &= W.sum(1) < .01; print('bez wag, brane od najblizszego sasiada:', int((miss & ~cu).sum()))
for i in np.where(miss & ~cu)[0]: k = np.where(~miss)[0]; W[i] = W[k[((u[k] - u[i]) ** 2).sum(1).argmin()]]
W /= W.sum(1, keepdims=True)
bpy.data.objects.remove(ob)

# 2. zloto z tekstury koloru (plyty zbroi)
im = [i for i in bpy.data.images if i.size[0] and i.colorspace_settings.name == 'sRGB'][0]; iw, ih = im.size; px = np.empty(iw * ih * 4, np.float32); im.pixels.foreach_get(px); px = px.reshape(ih, iw, 4)
c = px[np.clip(((1 - uv[:, 1]) * ih).astype(int), 0, ih - 1) % ih, (uv[:, 0] % 1 * iw).astype(int) % iw, :3]; gv = (c[:, 0] > .4) & (c[:, 0] > c[:, 2] * 1.55); gold = np.zeros(n); np.add.at(gold, inv, gv); gold = gold > 0
E = np.unique(np.sort(np.concatenate([FB[:, [0, 1]], FB[:, [1, 2]], FB[:, [2, 0]]]), 1), axis=0)
def comp(m):
    r = np.arange(n); e = E[m[E].all(1)]
    while True:
        k = r.copy(); q = np.minimum(r[e[:, 0]], r[e[:, 1]]); np.minimum.at(r, e[:, 0], q); np.minimum.at(r, e[:, 1], q)
        if (k == r).all(): return r
def largest(m):
    r = comp(m); r[~m] = -1; k, q = np.unique(r[m], return_counts=True); return r == k[q.argmax()]
def smooth(M, m, it):
    M = M.copy()
    for _ in range(it):
        s = np.zeros_like(M); d = np.zeros(n); e = E
        np.add.at(s, e[:, 0], M[e[:, 1]]); np.add.at(s, e[:, 1], M[e[:, 0]]); np.add.at(d, e[:, 0], 1); np.add.at(d, e[:, 1], 1); q = m & (d > 0); M[q] = .5 * M[q] + .5 * s[q] / d[q, None]
    return M
def rigid(t, **bones):
    """t: 0..1 na wierzcholek; miesza wagi ku stalemu zestawowi"""
    B = np.zeros(len(N))
    for k, v in bones.items(): B[I(k)] = v
    W[:] = W * (1 - t[:, None]) + B / B.sum() * t[:, None]
x, y, z = u.T; ax = abs(x); rep = {}
W = smooth(W, ~cu, 3); W0 = W.copy()
# emblemat: krazek na piersi sztywny na Spine2, przejscie 4 cm
r = np.hypot(x, y - 1.375); rigid((1 - ss(r, .115, .165)) * (z > .03), Spine2=.75, Spine1=.25); rep['emblemat'] = int(((r < .115) & (z > .03)).sum())
# maska i helm: sztywno na Head
t = ss(y, 1.665, 1.70) * (~cu); rigid(t, Head=1); rep['maska'] = int((t > .99).sum())
# pas na biodrach
t = np.minimum(ss(y, .985, 1.03), 1 - ss(y, 1.115, 1.16)) * (ax < .21) * gold * ~cu * (W[:, [I(q + k) for q in ("Left", "Right") for k in ("Arm", "ForeArm", "Hand")]].sum(1) < .3); rigid(t * .85, Hips=1, Spine=.15); rep['pas'] = int((t > .5).sum())
for s, k in (('Left', 1), ('Right', -1)):
    sd = x * k
    # naramiennik: najwieksza zlota plyta barku; obraca sie z obojczykiem i w polowie z ramieniem
    m = largest(gold & (sd > .10) & (y > 1.36) & (y < 1.66) & ~cu); B = np.zeros((n, len(N))); q = ss(sd, .10, .27) * (.5 + .4 * ss(1.50 - y, 0, .13)); B[:, I('Spine2')] = (1 - ss(sd, .09, .17)) * .6; B[:, I(s + 'Arm')] = q * (1 - B[:, I('Spine2')]); B[:, I(s + 'Shoulder')] = 1 - B.sum(1); W[m] = B[m]; rep['naramiennik ' + s] = int(m.sum())
    # karwasz przy nadgarstku i plyta lokcia: przedramie
    L = W[:, [I(s + 'ForeArm'), I(s + 'Hand')]].sum(1) > .4
    m = gold & L & (y < 1.10); rigid(m * 1., **{s + 'ForeArm': 1}); rep['karwasz ' + s] = int(m.sum())
    m = gold & (y > 1.10) & (y < 1.32) & (W[:, [I(s + 'ForeArm'), I(s + 'Arm')]].sum(1) > .6); rigid(m * ss(1.32 - y, .02, .09) * .8, **{s + 'ForeArm': 1}); rep['lokiec ' + s] = int(m.sum())
    # podeszwa i obcas: pieta sztywna na Foot, przodostopie na ToeBase z lagodnym zgieciem w srodku stopy
    m = (sd > 0) & (y < .10); T = ss(z, .055, .125); B = np.zeros((n, len(N))); B[:, I(s + 'ToeBase')] = T; B[:, I(s + 'Foot')] = 1 - T; lo = (1 - ss(y, .06, .10))[:, None]; W[m] = (W * (1 - lo) + B * lo)[m]
# miekka tkanina kombinezonu wokol sztywnych plyt: dogladzenie bez ruszania plyt, maski i emblematu
hard = np.abs(W - W0).sum(1) > .25
W = smooth(W, ~cu & ~hard & (y > .10), 4)
# biodro i plyta biodrowa: szerokie przejscie udo-miednica (waskie gniotlo plyte przy uniesionym kolanie)
hipz = ~cu & (y > .74) & (y < 1.10) & (ax > .06) & (W[:, [I(q + k) for q in ('Left', 'Right') for k in ('ForeArm', 'Hand', 'HandMiddle1')]].sum(1) < .1) & ~(hard & (y > 1.03)); W = smooth(W, hipz, 30)
# 3. peleryna: jak w motion/skin.js (Spine2, gora miesza sie z barkami)
D = dense(j, w, len(N)); V = W[inv]; q = np.where(cape)[0]; t = 1 - ss(p[q, 1], 1.44, 1.58); V[q] *= (1 - t)[:, None]; V[q, I('Spine2')] += t
put(j, w, V, N); g['meshes'][0].setdefault('extras', {})['meridianSkin'] = 2; save(os.path.abspath(A['--out']), g, b)
print('SKORA', rep, '| srednia zmiana wagi', round(float(abs(V - D).sum(1).mean() / 2), 3))
if A['--blend']:
    model.vertex_groups.clear(); G = [model.vertex_groups.new(name='mixamorig:' + k) for k in N]
    for k in range(len(N)):
        for i in np.where(V[:, k] > .004)[0]: G[k].add([int(i)], float(V[i, k]), 'REPLACE')
    if act: arm.animation_data_create().action = act
    os.makedirs(os.path.dirname(os.path.abspath(A['--blend'])), exist_ok=True); bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend'])); print('BLEND', A['--blend'])
