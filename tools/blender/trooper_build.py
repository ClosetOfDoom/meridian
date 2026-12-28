"""STUDIO STWORZEŃ – rodzina dwunożna: najeźdźcy Dominium. Zbir (lekki, tkanina i ostrze na przedramieniu) i brutal (ciężki, płyty pancerza, skrzydła i ogon).
Punkt wyjścia: istniejące modele z assets/meshy (rzeźba i barwa). Tu powstają: poprawna skóra (rogi, skrzydła, ogon i płaszcz mają własne kości), pancerz i broń dopasowane do bryły,
mapy normalnych, szorstkości i świecenia, trzy poziomy szczegółów oraz klipy walki z kinematyką odwrotną rąk i nóg.
blender -b --factory-startup --python tools/blender/trooper_build.py -- --forma zbir|brutal --work <katalog> [--glb plik.glb] [--blend plik.blend]
Całość z optymalizacją: sh tools/assets/trooper-build.sh <forma>. Układ: x lewa, y tył, z góra; jednostki gry (wysokość jak CAST w motion/cast.js)."""
import os, sys, math, time
sys.dont_write_bytecode = True; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import bpy, bmesh, numpy as np
from collections import defaultdict
from types import SimpleNamespace
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import creature_moves as Mv, creature_paint as PT
from creature_paint import srgb, lin, noise, fbm, mix, cells
A = sys.argv[sys.argv.index('--') + 1:]
def opt(k, d=None): return A[A.index(k) + 1] if k in A else d
FORMA = opt('--forma', 'zbir'); ZB = FORMA == 'zbir'; NAME = {'zbir': 'mob_raider', 'brutal': 'mob_brute'}[FORMA]; WORK = opt('--work'); T0 = time.time(); os.makedirs(WORK, exist_ok=True)
def log(*a): print('[%s %5.1f s]' % (NAME, time.time() - T0), *a, flush=True)
V = lambda *a: np.array(a, float); unit = Mv.unit
def sm(a, b, x): t = np.clip((np.asarray(x, float) - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
KS = (7.6 if ZB else 8.4) / 1.8; SHY = -.05 if ZB else .16      # metry modelu -> jednostki gry; środek ciała nad początkiem układu
G_ = lambda p: (np.asarray(p, float) + [0, SHY, 0]) * KS
# ————————————————————————————— 1. model źródłowy —————————————————————————————
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '..', '..', 'assets', 'meshy', NAME + '.glb'))
src = next(o for o in bpy.data.objects if o.type == 'MESH' and o.vertex_groups); gn = [g.name for g in src.vertex_groups]; mw = np.array(src.matrix_world)
P0 = np.empty(len(src.data.vertices) * 3, np.float32); src.data.vertices.foreach_get('co', P0); P0 = P0.reshape(-1, 3) @ mw[:3, :3].T + mw[:3, 3]; W0 = np.zeros((len(P0), len(gn)))
for v in src.data.vertices:
    for x in v.groups: W0[v.index, x.group] = x.weight
F0 = np.array([list(p.vertices) for p in src.data.polygons]); LI = np.array([list(p.loop_indices) for p in src.data.polygons]); uv = np.empty(len(src.data.loops) * 2, np.float32); src.data.uv_layers[0].data.foreach_get('uv', uv); UV = uv.reshape(-1, 2)[LI].astype(float)
_, ix, inv = np.unique(np.round(P0 / 2e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); P, W0, F = P0[ix].astype(float), W0[ix], inv[F0]
im = next(i for i in bpy.data.images if i.size[0] > 64); SRC = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(SRC); SRC = SRC.reshape(im.size[1], im.size[0], 4)[..., :3].astype(float); arm0 = src.parent
J0 = {b.name: np.array(arm0.matrix_world @ b.head_local) for b in arm0.data.bones}
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
for a_ in list(bpy.data.actions): bpy.data.actions.remove(a_)
log('źródło', len(P), 'wierzch.', len(F), 'trójkątów')
# ————————————————————————————— 2. szkielet —————————————————————————————
LR = ('Left', 'Right'); PAR = {'Hips': 'Root', 'Spine02': 'Hips', 'Spine01': 'Spine02', 'Spine': 'Spine01', 'neck': 'Spine', 'Head': 'neck'}; JT = {n: J0[n] for n in PAR}; TL_ = {}
for s in LR:
    for a, p in (('Shoulder', 'Spine'), ('Arm', s + 'Shoulder'), ('ForeArm', s + 'Arm'), ('Hand', s + 'ForeArm'), ('UpLeg', 'Hips'), ('Leg', s + 'UpLeg'), ('Foot', s + 'Leg'), ('ToeBase', s + 'Foot')): PAR[s + a] = p; JT[s + a] = J0[s + a]
sgn = lambda s: 1 if s == 'Left' else -1
def bone(n, p, at, to=None): PAR[n] = p; JT[n] = V(*at); TL_[n] = V(*(to if to is not None else V(*at) + V(0, 0, .08)))
if ZB:
    for s in LR: m = sgn(s); bone('Naram' + s[0], s + 'Shoulder', (m * .2, .03, 1.44)); bone('Plaszcz%s1' % s[0], 'Hips', (m * .13, .1, .96)); bone('Plaszcz%s2' % s[0], 'Plaszcz%s1' % s[0], (m * .23, .19, .56))
    bone('PlaszczT1', 'Hips', (0, .15, .96)); bone('PlaszczT2', 'PlaszczT1', (0, .27, .56)); bone('Ostrze', 'RightForeArm', (-.655, .035, 1.455), (-1.2, .03, 1.455))
else:
    for s in LR: m = sgn(s); bone('Skrzydlo%s1' % s[0], 'Spine', (m * .16, .1, 1.08)); bone('Skrzydlo%s2' % s[0], 'Skrzydlo%s1' % s[0], (m * .52, .2, 1.04)); bone('Naram' + s[0], s + 'Shoulder', (m * .22, -.13, 1.13)); bone('Karwasz' + s[0], s + 'ForeArm', JT[s + 'ForeArm']); bone('Nagolennik' + s[0], s + 'Leg', JT[s + 'Leg'])
    TP = [V(-.03, .06, .62), V(-.06, .2, .42), V(-.04, .34, .22), V(.1, .46, .09), V(.36, .54, .06), V(.58, .52, .14), V(.72, .46, .37)]
    for i in range(6): bone('Ogon%d' % (i + 1), 'Ogon%d' % i if i else 'Hips', TP[i], TP[i + 1])
    bone('Napiersnik', 'Spine', (0, -.3, 1.0)); bone('Helm', 'Head', (0, -.36, 1.3)); bone('Fartuch1', 'Hips', (0, -.29, .7)); bone('Fartuch2', 'Fartuch1', (0, -.29, .42))
BN = list(PAR); BI = {n: i for i, n in enumerate(BN)}
# ————————————————————————————— 3. skóra —————————————————————————————
N = len(P); W = np.zeros((N, len(BN)))
for i, n in enumerate(gn): W[:, BI[{'headfront': 'Head', 'head_end': 'Head'}.get(n, n)]] += W0[:, i]
x, y, z = P.T; ED = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0)
def put(mask, w):      # w: {kość: waga (liczba albo tablica dla maski)}
    W[mask] = 0
    for n, a in w.items(): W[mask, BI[n]] = np.broadcast_to(np.asarray(a, float), (N,))[mask] if np.ndim(a) and len(a) == N else a
def chain(t, names):      # t 0..len: łagodne przejście między ogniwami
    w = {}; c = np.clip(t, 0, len(names) - 1e-6)
    for i, n in enumerate(names): a = sm(i - .3, i + .3, c) if i else np.ones_like(c); b = sm(i + .7, i + 1.3, c) if i < len(names) - 1 else np.zeros_like(c); w[n] = a * (1 - b)
    return w
def seg(p, a, b): d = b - a; t = np.clip(((p - a) @ d) / (d @ d), 0, 1); return np.linalg.norm(p - a - t[:, None] * d, axis=1), t
for s in LR:       # noga nie trzyma drugiej strony, ręka nie trzyma nogi
    o = sgn(s) * x < -.01
    for a in ('UpLeg', 'Leg', 'Foot', 'ToeBase'): W[o, BI[s + a]] = 0
RIG = np.zeros(N, bool)
if ZB:
    d = np.min([np.minimum(seg(P, J0[s + 'UpLeg'], J0[s + 'Leg'])[0] / 1.25, seg(P, J0[s + 'Leg'], J0[s + 'Foot'])[0]) for s in LR], 0); rgb = np.zeros((N, 3)); H_, W_ = SRC.shape[:2]
    rgb[F.ravel()] = SRC[np.clip((UV.reshape(-1, 2)[:, 1] * H_).astype(int), 0, H_ - 1), np.clip((UV.reshape(-1, 2)[:, 0] * W_).astype(int), 0, W_ - 1)]; fio = (rgb[:, 0] + rgb[:, 2]) / 2 - rgb[:, 1] * 1.3 > .06
    back = (y > .02) | (np.abs(x) > .2); cl = (z < .97) & (z > .11) & back & ((d > .125) | (d > .085) & fio & (y > .1)); t = np.clip((.96 - z) / .42, 0, 1.99); a = np.arctan2(x, y - .02)      # kąt od osi pleców, + lewa
    kl, kp = sm(.35, 1.05, a), sm(.35, 1.05, -a); w = {}
    for k, n in ((kl, 'L'), (kp, 'R'), (1 - kl - kp, 'T')):
        for b, q in chain(t, ['Plaszcz%s1' % n, 'Plaszcz%s2' % n]).items(): w[b] = k * q
    top = sm(.97, .86, z); w = {b: q * top for b, q in w.items()}; w['Hips'] = 1 - top; put(cl, w); CL = cl
    for s in LR: m = sgn(s); q = (m * x > .17) & (m * x < .43) & (z > 1.475) | (m * x > .24) & (m * x < .43) & (z > 1.45); put(q, {'Naram' + s[0]: 1.}); RIG |= q & (z > 1.5)
    q = (z > 1.52) & (np.abs(x) < .16); put(q, {'Head': 1.}); RIG |= q & (z > 1.56)
else:
    skr = (y > .1) & (np.abs(x) > .15) & (y < .35) & (z > .28) & ~((x > .5) & (z < .45) & (y > .33)); og = (y > .1) & (z < .8) & ~skr
    for s in LR:
        m = sgn(s); q = skr & (m * x > 0); t = np.clip((m * x - .16) / .36, 0, 1.99); w = chain(t, ['Skrzydlo%s1' % s[0], 'Skrzydlo%s2' % s[0]]); k = sm(.15, .27, m * x + .3 * (y - .14)); w = {n: a * k for n, a in w.items()}; w['Spine'] = 1 - k; put(q, w)
    D_ = np.stack([seg(P, TP[i], TP[i + 1])[0] for i in range(6)], 1); T_ = np.stack([i + seg(P, TP[i], TP[i + 1])[1] for i in range(6)], 1); w_ = 1 / (D_ + .02) ** 4; t = (T_ * w_).sum(1) / w_.sum(1); w = chain(t, ['Ogon%d' % (i + 1) for i in range(6)]); k = sm(.08, .24, y + .35 * (.62 - z)); w = {n: a * k for n, a in w.items()}; w['Hips'] = 1 - k; put(og, w)
    q = (z > 1.29) & (np.abs(x) > .22) | (z > 1.33) & (y < .0) | (z > 1.24) & (y < -.3); put(q, {'Head': 1.}); RIG |= q
    q = (y < -.2) & (np.abs(x) < .105) & (z < .66); put(q, {'Fartuch1': sm(.36, .5, z), 'Fartuch2': 1 - sm(.36, .5, z)}); CL = q
W /= W.sum(1)[:, None] + 1e-12; W[W.sum(1) < .5, BI['Hips']] = 1; deg = np.bincount(ED.ravel(), minlength=N)[:, None]; keep = W.copy()
for _ in range(5):
    S_ = np.zeros_like(W); np.add.at(S_, ED[:, 0], W[ED[:, 1]]); np.add.at(S_, ED[:, 1], W[ED[:, 0]]); W = .5 * W + .5 * S_ / deg; W[RIG] = keep[RIG]
if ZB:      # szew płaszcza z nogą (jedna siatka): przejście wag rozłożone na kilka rzędów, żeby w biegu nie rozciągał się jeden trójkąt
    ce = W[:, [i for n, i in BI.items() if n.startswith('Plaszcz')]].sum(1); sz = (sm(.02, .2, ce) * sm(.02, .2, 1 - ce))[:, None]
    for _ in range(4): S_ = np.zeros_like(sz); np.add.at(S_, ED[:, 0], sz[ED[:, 1]]); np.add.at(S_, ED[:, 1], sz[ED[:, 0]]); sz = np.maximum(sz, S_ / deg)
    for _ in range(16): S_ = np.zeros_like(W); np.add.at(S_, ED[:, 0], W[ED[:, 1]]); np.add.at(S_, ED[:, 1], W[ED[:, 0]]); W = W + .6 * sz * (S_ / deg - W); W[RIG] = keep[RIG]
for s in LR:
    o = sgn(s) * x < -.02
    for a in ('UpLeg', 'Leg', 'Foot', 'ToeBase'): W[o, BI[s + a]] = 0
k4 = np.sort(W, 1)[:, -4][:, None]; W[W < np.maximum(k4, .01)] = 0; W /= W.sum(1)[:, None]; PG = G_(P); JG = {n: G_(p) for n, p in JT.items()}; JG['Root'] = np.zeros(3); TG = {n: G_(p) for n, p in TL_.items()}
# ————————————————————————————— 4. pancerz i broń —————————————————————————————
RECT = dict(plyta=(.5, .5, .25, .5), lama=(.75, .75, .25, .25), kolec=(.75, .5, .125, .25), ostrze=(.5, .25, .5, .25), karw=(.875, .5, .125, .25), spod=(.5, 0, .5, .25)); BVH = BVHTree.FromPolygons([tuple(p) for p in PG], [tuple(f) for f in F])
class Part:
    def __init__(s): s.v, s.f, s.uv, s.w = [], [], [], []
    def grid(s, sh, kind, w, back=.1):
        """siatka (n, m, 3) z grubością: wierzch, zawinięty brzeg i spód; kind = pole mapy"""
        pts, mid = sh; n, m = pts.shape[:2]; X_, Y_, w_, h_ = RECT[kind]; b0 = len(s.v); d1, d2 = np.gradient(pts, axis=0), np.gradient(pts, axis=1); nn = np.cross(d1, d2); nn /= np.linalg.norm(nn, axis=-1)[..., None] + 1e-9
        flip = (nn * (pts - mid)).sum() < 0; nn = -nn if flip else nn
        inn = pts - nn * back; s.v += [p for p in pts.reshape(-1, 3)] + [p for p in inn.reshape(-1, 3)]; s.w += [w(p) if callable(w) else {w: 1.} for p in pts.reshape(-1, 3)] * 2; I = lambda i, j, k=0: b0 + k * n * m + i * m + j; U = lambda i, j: (X_ + w_ * (.02 + .96 * j / (m - 1)), Y_ + h_ * (.02 + .96 * i / (n - 1)))
        def q(ids, uvs):
            if flip: ids, uvs = ids[::-1], uvs[::-1]
            s.f.append(ids); s.uv.append(uvs)
        for i in range(n - 1):
            for j in range(m - 1): c = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; q([I(*a) for a in c], [U(*a) for a in c]); q([I(*a, 1) for a in c[::-1]], [(.75 + .1 * a[1] / m, .1 + .1 * a[0] / n) for a in c[::-1]])
        ring = [(0, j) for j in range(m)] + [(i, m - 1) for i in range(1, n)] + [(n - 1, j) for j in range(m - 2, -1, -1)] + [(i, 0) for i in range(n - 2, 0, -1)]
        for a, b in zip(ring, ring[1:] + ring[:1]): q([I(*a), I(*b), I(*b, 1), I(*a, 1)], [U(*a), U(*b), U(*b), U(*a)])
    def spike(s, a, b, r, w, k=6, bend=V(0, 0, 0), rings=3):
        d = unit(b - a); e = unit(np.cross(d, V(.3, .2, 1))); g = np.cross(d, e); X_, Y_, w_, h_ = RECT['kolec']; b0 = len(s.v)
        for i in range(rings): t = i / rings; c = a + (b - a) * t + bend * t * t; s.v += [c + (e * math.cos(6.2832 * j / k) + g * math.sin(6.2832 * j / k)) * r * (1 - t) ** .8 for j in range(k)]; s.w += [{w: 1.}] * k
        s.v.append(b + bend); s.w.append({w: 1.})
        for i in range(rings):
            for j in range(k):
                u0, u1, v0, v1 = X_ + w_ * j / k, X_ + w_ * (j + 1) / k, Y_ + h_ * (.02 + .96 * i / rings), Y_ + h_ * (.02 + .96 * (i + 1) / rings); j1 = (j + 1) % k
                if i < rings - 1: s.f.append([b0 + i * k + j, b0 + i * k + j1, b0 + i * k + k + j1, b0 + i * k + k + j]); s.uv.append([(u0, v0), (u1, v0), (u1, v1), (u0, v1)])
                else: s.f.append([b0 + i * k + j, b0 + i * k + j1, b0 + rings * k]); s.uv.append([(u0, v0), (u1, v0), ((u0 + u1) / 2, v1)])
def cast(o, d, lim, dflt):
    h = BVH.ray_cast(Vector(o), Vector(d), lim); return h[3] if h[0] is not None else dflt      # z wnętrza bryły na zewnątrz: skrzydło ani ręka obok nie zawyża płyty
def shell(axis0, axis1, up, t, an, n, m, off, rad, lim, edge=0., cut=None, cap=9.):
    """płat dopasowany do bryły: promienie z osi axis0->axis1; t (od, do) wzdłuż osi, an (od, do) kąt wokół niej w stopniach, 0 = kierunek up"""
    d = unit(axis1 - axis0); e = unit(up - d * (up @ d)); g = np.cross(d, e); R_ = np.zeros((n, m)); O_ = np.zeros((n, m, 3)); D_ = np.zeros((n, m, 3))
    for i in range(n):
        for j in range(m):
            u, v = i / (n - 1), j / (m - 1); a = math.radians(an[0] + (an[1] - an[0]) * v); q = cut(u, v) if cut else 0; O_[i, j] = axis0 + (axis1 - axis0) * (t[0] + (t[1] - t[0]) * u + q); D_[i, j] = e * math.cos(a) + g * math.sin(a); R_[i, j] = cast(O_[i, j], D_[i, j], lim, rad)
    R_ = np.minimum(R_, cap)
    for _ in range(3): Q = np.pad(R_, 1, mode='edge'); R_ = np.maximum(R_, (Q[:-2, 1:-1] + Q[2:, 1:-1] + Q[1:-1, :-2] + Q[1:-1, 2:]) / 4)
    u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, m), indexing='ij'); return O_ + D_ * (R_ + off + edge * np.maximum(np.abs(u), np.abs(v))** 4)[..., None], O_
def armour(lod):
    M = Part(); g = lambda a, b, c: (a, b, c)[lod]
    if ZB:      # ostrze: osadzone na grzbiecie prawego przedramienia, zawias przy nadgarstku; wzorcowo wysunięte (w spoczynku klipy je składają)
        L = 1.12; n, m = g(15, 9, 5), g(5, 3, 3); u = np.linspace(0, 1, n); v = np.linspace(-1, 1, m); wd = np.interp(u, [0, .08, .3, .62, .86, 1], [.055, .085, .1, .088, .05, .004]); cx = -.655 - (L * u - .16); cy = .035 - .16 * u ** 2.2 + .02 * np.sin(u * 3.1); at = lambda i, j, k: V(cx[i], cy[i] + wd[i] * v[j] * 1., 1.462 + .017 * (1 - abs(v[j]) ** 1.6) * (1 - .6 * u[i]) * k)
        up = np.array([[G_(at(i, j, 1)) for j in range(m)] for i in range(n)]); dn = np.array([[G_(at(i, j, -1)) for j in range(m)] for i in range(n)]); X_, Y_, w_, h_ = RECT['ostrze']
        for pts, fl in ((up, 0), (dn, 1)):
            b0 = len(M.v); M.v += list(pts.reshape(-1, 3)); M.w += [{'Ostrze': 1.}] * (n * m)
            for i in range(n - 1):
                for j in range(m - 1): c = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; c = c[::-1] if fl else c; M.f.append([b0 + a * m + b for a, b in c]); M.uv.append([(X_ + w_ * (.01 + .98 * a / (n - 1)), Y_ + h_ * (.02 + .96 * b / (m - 1))) for a, b in c])
        if lod < 2: h = G_(V(-.655, .035, 1.43)); q = g(8, 6, 4); M.spike(h, h + V(0, 0, .26), .2, 'Ostrze', q, rings=1); M.spike(h + V(0, 0, .02), h + V(0, 0, -.1), .24, 'RightForeArm', q, rings=1)
        for s in LR:
            m_ = sgn(s); a, b = JG[s + 'ForeArm'], JG[s + 'Hand']; M.grid(shell(a, b, V(0, .15, 1), (.18, .98), (-78, 78), g(5, 3, 2), g(7, 5, 3), .05, .3, 1.2, .05), 'karw', s + 'ForeArm', back=.09)
            if s == 'Left' and lod < 2: M.spike(a + (b - a) * .55 + V(0, .1, .3), a + (b - a) * .05 + V(0, .35, .85), .13, s + 'ForeArm', g(6, 4, 3))
        return M
    for s in LR:
        m_ = sgn(s); L_ = s[0]; sh, el, ha = JG[s + 'Arm'], JG[s + 'ForeArm'], JG[s + 'Hand']; c = JG[s + 'Shoulder'] * .35 + sh * .65; ax = unit(V(m_, 0, -.35))
        for i in range(g(3, 3, 1)):      # naramiennik: trzy zachodzące lamy
            a0 = c + ax * (-.75 + .62 * i); M.grid(shell(a0, a0 + ax * (.95 if lod < 2 else 2.), V(0, .1, 1), (0, 1), (-72, 76), g(4, 3, 2), g(11, 6, 5), .3 - .09 * i, .8, 2.4, .05, cap=1.02 - .06 * i), 'plyta' if i == 0 else 'lama', 'Naram' + L_, back=.13)
        for i in range(g(3, 2, 1)): b = c + ax * (-.4 + .55 * i) + V(0, .05, 1.12 - .16 * i); M.spike(b, b + V(m_ * (.38 + .2 * i), .15, .95 - .24 * i), .2 - .03 * i, 'Naram' + L_, g(7, 5, 4), bend=V(m_ * .12, .05, 0))
        M.grid(shell(el, ha, V(0, .2, 1), (.12, 1.02), (-125, 125), g(6, 4, 2), g(13, 7, 5), .07, .42, 1.6, .06), 'karw', 'Karwasz' + L_, back=.1); d = unit(ha - el); M.grid(shell(ha - d * .1, ha + d * .7, V(0, .1, 1), (0, 1), (-75, 75), g(3, 2, 2), g(7, 4, 3), .09, .4, 1.4, .02), 'lama', s + 'Hand', back=.1)
        for i in range(g(3, 3, 0)): b = ha + d * .5 + V(0, -.28 + .28 * i, .34); M.spike(b, b + d * .62 + V(0, 0, .16), .12, s + 'Hand', g(6, 4, 3), rings=2)
        kn, an = JG[s + 'Leg'], JG[s + 'Foot']; M.grid(shell(kn + V(0, 0, .35), an, V(m_ * .25, -1, 0), (0, .92), (-105, 105), g(6, 4, 2), g(11, 6, 4), .09, .45, 1.6, .07), 'karw', 'Nagolennik' + L_, back=.1)
        if lod < 2: b = kn + V(m_ * .1, -.62, .12); M.spike(b, b + V(m_ * .08, -.42, .5), .2, 'Nagolennik' + L_, g(6, 4, 3))
    a = G_(V(0, -.17, .84)); b = G_(V(0, -.2, 1.2)); M.grid(shell(a, b, V(0, -1, 0), (.0, .86), (-74, 74), g(7, 4, 3), g(15, 8, 5), .1, 1., 2.6, .05, cut=lambda u, v: (-.16 * (1 - abs(2 * v - 1)) if u < .2 else 0) - .22 * max(0, 1 - abs(2 * v - 1) * 1.6) * (u > .8)), 'plyta', 'Napiersnik', back=.13)
    c = G_(V(0, -.3, 1.2)); M.grid(shell(c + V(0, .62, 0), c + V(0, -1.45, -.35), V(0, -.35, 1), (0, 1), (-60, 60), g(8, 5, 3), g(9, 5, 3), .1, .6, 2.2, .03, cut=lambda u, v: .12 * (1 - abs(2 * v - 1)) * (u > .8)), 'plyta', 'Helm', back=.12)
    if lod < 2:
        t = c + V(0, -.45, 1.0); M.spike(t, t + V(0, -.35, .8), .2, 'Helm', g(7, 5, 3)); 
        for i in (1, 2): q = JG['Ogon%d' % (i + 1)]; e = TG['Ogon%d' % (i + 1)]; M.grid(shell(q, e, V(0, .3, 1), (.1, .75), (-110, 110), 3, g(9, 5, 3), .06, .4, 1.5, .03), 'lama', 'Ogon%d' % (i + 1), back=.08); M.spike(q + (e - q) * .4 + V(0, .28, .32), q + (e - q) * .4 + V(0, .7, .85), .15, 'Ogon%d' % (i + 1), g(6, 4, 3))
    return M
# ————————————————————————————— 5. mapy —————————————————————————————
def blur(a, r):
    for ax in (0, 1):
        for _ in range(2): c = np.cumsum(np.concatenate([a.take(range(-r, 0), ax), a, a.take(range(0, r + 1), ax)], ax), ax); n = a.shape[ax]; a = (c.take(range(2 * r, 2 * r + n), ax) - c.take(range(0, n), ax)) / (2 * r)
    return a
def paint():
    R = 1024; col = np.zeros((R, 2 * R, 3)); em = np.zeros((R, 2 * R, 3)); ht = np.zeros((R, 2 * R)); ro = np.full((R, 2 * R), .6); s = SRC; r_, g_, b_ = s[..., 0], s[..., 1], s[..., 2]; L = s @ V(.3, .55, .15); c = s.copy()
    if ZB:      # tkanina fiolet, metal chłodniejszy i jaśniejszy na krawędziach: ciało i płaszcz przestają być jedną czarną plamą
        cloth = sm(.03, .12, (r_ + b_) / 2 - g_ * 1.25); met = 1 - cloth; hi = L - blur(L, 5); c = mix(c, np.stack([L * 1.02, L * 1.06, L * 1.22], -1) * 1.2, met * .85); c += (np.clip(hi, 0, 1) * met * 1.6)[..., None] * V(.9, .85, 1.1); c = mix(c, c * V(1.25, 1.1, 1.3), cloth); Lc = np.maximum(c @ V(.3, .55, .15), 1e-4); c = c * np.where(Lc > .14, (.14 + (Lc - .14) * .3) / Lc, 1)[..., None]; eye = sm(.55, .8, r_) * sm(.5, .3, g_ / np.maximum(r_, .01)) * sm(.25, .45, b_); eyec = V(0, 0, 1); rgh = mix(np.full(L.shape + (1,), .56), np.full(L.shape + (1,), .9), cloth)[..., 0]
    else:       # czerwone owijki w barwie Dominium, łuska bez zmian
        red = sm(.42, .6, r_) * sm(.26, .16, g_ / np.maximum(r_, .01)); c = mix(c, np.stack([r_ * .62, r_ * .16, r_ * .8], -1), red); navy = sm(.0, .06, b_ - r_) * sm(.3, .16, L); c = mix(c, np.stack([L * 1.25, L * 1.0, L * 1.7], -1), navy); eye = sm(.86, .97, r_) * sm(.4, .52, g_) * sm(.35, .2, b_); eyec = V(1, 0, 0); rgh = .72 - .2 * sm(.45, .75, L); hi = L - blur(L, 5)
    col[:, :R], em[:, :R], ht[:, :R], ro[:, :R] = c, blur(eye, 1)[..., None] * eyec, np.clip(hi, -.12, .12) * 9 + np.clip(L - blur(L, 14), -.15, .15) * 5, rgh
    yy, xx = np.mgrid[0:R, 0:2 * R]; U, W_ = (xx + .5) / (2 * R), (yy + .5) / R; MET = [lin(srgb(q)) for q in (('#1d1b26', '#4c4660', '#a79fc0') if ZB else ('#1d1a26', '#4a415c', '#857a9a'))]
    def plate(u, v, k):
        p = np.stack([u * 5, v * 5 * k, u * 0 + k], -1); n, n2 = fbm(p), fbm(p * 5 + 3); e = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v) * k); c = mix(np.ones((len(u), 3)) * MET[0], MET[1], sm(-.3, .6, n) * .7); scr = sm(.93, .985, np.abs(np.sin(u * 60 + v * 160 * k + 5 * n)) * (1 - .2 * n2)) * sm(.1, .5, n); edge = sm(.05, .02, e + .02 * n2); c = mix(c, MET[2], np.maximum(edge * .75, scr * .35)); ln = np.exp(-((e - .125) / .012) ** 2); h = -sm(.09, .0, e) * 3 - ln * 2.5 + n2 * .35 - scr * .5
        rv = 1 - sm(.012, .02, np.hypot((u * 8 % 1 - .5) / 8, e - .06)); c = mix(c, MET[2], rv * .7); return c, ln, h + rv * 2.5, .34 + .2 * sm(-.2, .6, n) - .1 * edge, e, n
    def f_plyta(u, v):
        c, ln, h, r, e, n = plate(u, v, 1.); x_ = np.abs(u - .5); chev = np.exp(-((v - .28 - x_ * 1.1) / .016) ** 2) * sm(.3, .26, x_) + np.exp(-((v - .42 - x_ * 1.1) / .012) ** 2) * sm(.22, .18, x_); return c * (1 - .5 * np.maximum(ln, np.clip(chev, 0, 1)))[:, None], np.clip(ln * .55 + chev, 0, 1), h - chev * 3, r
    def f_lama(u, v): c, ln, h, r, e, n = plate(u, v, .5); return c, ln * .35, h, r
    def f_karw(u, v): c, ln, h, r, e, n = plate(u, v, 1.6); gr = np.exp(-(((v * 5) % 1 - .5) / .06) ** 2) * sm(.1, .16, e); return c * (1 - .45 * gr)[:, None], ln * .5, h - gr * 2.2, r
    def f_kolec(u, v): n = fbm(np.stack([u * 6, v * 8, u * 0], -1)); c = mix(np.ones((len(u), 3)) * MET[0], MET[2], sm(.25, 1, v + .2 * n)); return c, u * 0, n, .4 - .15 * v
    def f_ostrze(u, v):
        e = 1 - np.abs(2 * v - 1); n = fbm(np.stack([u * 14, v * 4, u * 0], -1)); c = mix(np.ones((len(u), 3)) * MET[0], MET[1], sm(-.2, .5, n)); c = mix(c, MET[2] * 1.15, sm(.42, .2, e)); run = np.exp(-((e - .74) / .05) ** 2) * sm(.1, .16, u) * sm(.93, .86, u) * sm(-.55, -.3, np.sin(u * 44)); ed = sm(.13, .03, e) * sm(.1, .2, u); return c, np.clip(ed + run * .9, 0, 1), -sm(.42, .3, e) * 2 - run * 2, .25 + .15 * sm(0, .5, n)
    def f_spod(u, v): return np.ones((len(u), 3)) * MET[0] * .5, u * 0, u * 0, .8 + 0 * u
    for k, fn in dict(spod=f_spod, plyta=f_plyta, lama=f_lama, karw=f_karw, kolec=f_kolec, ostrze=f_ostrze).items():
        X_, Y_, w_, h_ = RECT[k]; m = (U >= X_) & (U < X_ + w_) & (W_ >= Y_) & (W_ < Y_ + h_); a, b, h, r = fn((U[m] - X_) / w_, (W_[m] - Y_) / h_); col[m] = PT.enc(np.clip(a, 0, 1)); em[m] = b[:, None] * V(0, 0, 1); ht[m] = h; ro[m] = r
    gy, gx = np.gradient(ht); tn = np.stack([-gx * .55, -gy * .55, np.ones_like(ht)], -1); tn /= np.linalg.norm(tn, axis=-1)[..., None]; ims = {}
    for n, a in dict(kolor=col, normalne=tn * .5 + .5, szorstkosc=np.stack([ro * 0 + 1, ro, ro * 0], -1), swiecenie=PT.enc(np.clip(em, 0, 1))).items():
        i = bpy.data.images.new(NAME + '_' + n, 2 * R, R, alpha=False); i.colorspace_settings.name = 'sRGB' if n in ('kolor', 'swiecenie') else 'Non-Color'; i.pixels.foreach_set(np.concatenate([np.clip(a, 0, 1), np.ones(a.shape[:2] + (1,))], -1).astype(np.float32).ravel()); i.filepath_raw = os.path.join(WORK, n + '.png'); i.file_format = 'PNG'; i.save(); i.pack(); ims[n] = i
    log('mapy'); return ims
# ————————————————————————————— 6. siatki —————————————————————————————
COL = bpy.context.scene.collection
def select(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def apply(o, typ, **kw):
    select(o); m = o.modifiers.new('m', typ)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.ops.object.modifier_apply(modifier='m')
def mesh(name, v, f, uv, w):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], [tuple(q) for q in f]); me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array([c for t in uv for c in t], np.float32).ravel()); o = bpy.data.objects.new(name, me); COL.objects.link(o); g = {n: o.vertex_groups.new(name=n) for n in BN}
    for i, q in enumerate(w):
        for n, a in q.items():
            if a > .004: g[n].add([i], a, 'REPLACE')
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return o
WD = [{BN[j]: W[i, j] for j in np.nonzero(W[i])[0]} for i in range(N)]; UVB = UV * [.5, 1]; obs = []; tris = lambda o: sum(len(q.vertices) - 2 for q in o.data.polygons); IM = paint()
mat = bpy.data.materials.new(NAME); mat.use_backface_culling = True; mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']
def tex(n): t = nt.nodes.new('ShaderNodeTexImage'); t.image = IM[n]; return t.outputs[0]
nt.links.new(tex('kolor'), bs.inputs['Base Color']); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex('normalne'), nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal']); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tex('szorstkosc'), sp.inputs[0]); nt.links.new(sp.outputs['Green'], bs.inputs['Roughness']); nt.links.new(sp.outputs['Blue'], bs.inputs['Metallic']); nt.links.new(tex('swiecenie'), bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1
for lod in range(3):
    o = mesh('body%d' % lod, PG, F, UVB, WD)
    if lod: apply(o, 'DECIMATE', ratio=(0, .4, .12)[lod])
    a = tris(o); M = armour(lod); p = mesh('p', M.v, M.f, M.uv, M.w); bm = bmesh.new(); bm.from_mesh(p.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bmesh.ops.triangulate(bm, faces=bm.faces); bm.to_mesh(p.data); bm.free(); p.data.polygons.foreach_set('use_smooth', [True] * len(p.data.polygons))
    if lod < 2: select(p); bpy.ops.object.shade_smooth_by_angle(angle=math.radians(38))
    select(p); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
    if lod == 0: apply(o, 'WEIGHTED_NORMAL', keep_sharp=True, weight=50)
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False); o.data.materials.clear(); o.data.materials.append(mat); obs.append(o); log('body%d' % lod, a, '+', tris(o) - a, 'trójkątów')
# ————————————————————————————— 7. szkielet, klipy, zapis —————————————————————————————
ad = bpy.data.armatures.new('DominiumRig'); arm = bpy.data.objects.new('DominiumRig', ad); COL.objects.link(arm); select(arm); bpy.ops.object.mode_set(mode='EDIT'); r = ad.edit_bones.new('Root'); r.head = (0, 0, 0); r.tail = (0, 0, .5); kid = {}
for n, p in PAR.items(): kid.setdefault(p, n)
for n in BN: e = ad.edit_bones.new(n); e.head = tuple(JG[n]); t = TG.get(n, JG[kid[n]] if n in kid and np.linalg.norm(JG[kid[n]] - JG[n]) > .05 else JG[n] + V(0, 0, .3)); e.tail = tuple(t if np.linalg.norm(t - JG[n]) > .05 else JG[n] + V(0, 0, .3)); e.roll = 0
for n, p in PAR.items(): ad.edit_bones[n].parent = ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
for o in obs: o.parent = arm; o.modifiers.new('Armature', 'ARMATURE').object = arm
import trooper_moves as TM
vb = np.empty(len(obs[1].data.vertices) * 3, np.float32); obs[1].data.vertices.foreach_get('co', vb); WB = np.zeros((len(vb) // 3, len(BN))); gi = [g.name for g in obs[1].vertex_groups]
for v in obs[1].data.vertices:
    for q in v.groups: WB[v.index, BI[gi[q.group]]] = q.weight
KIT = TM.kit(ZB, JG, PAR, BN, vb.reshape(-1, 3).astype(float), WB); TM.build(KIT, arm, log); KIT.report(PG, W, F, log)
if opt('--blend'): bpy.ops.wm.save_as_mainfile(filepath=opt('--blend'))
if opt('--glb'):
    bpy.ops.object.select_all(action='DESELECT')
    for o in [arm] + obs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=opt('--glb'), export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=False, export_optimize_animation_size=False, export_rest_position_armature=True, export_image_format='AUTO', export_influence_nb=4, export_yup=True); log('glb', os.path.getsize(opt('--glb')) // 1024, 'KB')
