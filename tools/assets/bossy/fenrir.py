"""Ciało FENRIRA: bark, klatka, przednie łapy i kark wyrywające się z lodu planety, zerwana kra dookoła, okucia i ogniwo łańcucha.
Układ gry: początek na powierzchni planety pod głową, +z od planety, +y do góry, x bok; jednostki gry. Głowa (osobny model) jest w (0,0,210).
Szyja ma kości Szyja0..5 (Szyja0 = kark przy barkach, Szyja5 = głowa); prowadzi je motion/boss-forms.js. Kosmyki to prawdziwa geometria, jak na głowie.
blender -b --factory-startup --python tools/assets/bossy/fenrir.py -- <katalog roboczy>        całość: sh tools/assets/bossy/budowa.sh fenrir"""
import os, sys, math
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bmesh
from mathutils import Vector, noise as mnoise
from mathutils.bvhtree import BVHTree
from lib import *
W = sys.argv[sys.argv.index('--') + 1]; os.makedirs(W, exist_ok=True); RND = np.random.RandomState(7); V = lambda *a: np.array(a, float); R0 = 400.
unit = lambda v: v / max(np.linalg.norm(v), 1e-9)
def grunt(x, y): return math.sqrt(max(1., R0 * R0 - x * x - y * y)) - R0
# —————————————————— mapy: sierść, kosmyk, lód, skała, żelazo ——————————————————
T = 1024; REC = dict(siersc=(0, 0, 512, 512), kosmyk=(512, 0, 256, 512), pazur=(768, 0, 256, 256), lod=(0, 512, 512, 512), skala=(512, 512, 256, 512), zelazo=(768, 256, 256, 512), ogniwo=(768, 768, 256, 256))
def mapy():
    col = np.zeros((T, T, 3)); nor = np.zeros((T, T, 3)) + [.5, .5, 1]; orm = np.ones((T, T, 3))
    for k, (x, y, w, h) in REC.items():
        U, S = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); o = np.ones(U.shape + (3,)); n = fbm2(U * 6 + 3, S * 6, None); met = U * 0; du, dv = 1.2 / w, 1.2 / h
        if k == 'siersc': st = fbm2(U * 60 + 3 * fbm2(U * 5, S * 3), S * 5); c = mix(o * lin('#2c608f'), lin('#7fb4dc'), .5 + .55 * st + .2 * n); ht = .02 * st; ro = .82 + 0 * U
        elif k == 'kosmyk':
            p = np.abs(U - .5) * 2; st = fbm2(U * 26 + 1.5 * n, S * 2.5); c = mix(o * lin('#255a8c'), lin('#6ba9d8'), sm(.0, .55, S + .25 * st)); c = mix(c, lin('#d5ecfb'), sm(.55, 1.05, S + .22 * st)); c = c * (.72 + .28 * (1 - p ** 3))[..., None]; ht = .045 * st + .05 * (1 - p); ro = .7 - .12 * S
        elif k == 'pazur': c = mix(o * lin('#0d1420'), lin('#5d7f9c'), sm(.0, .9, S) * (.6 + .4 * n)); ht = .01 * n; ro = .25 + 0 * U
        elif k == 'lod':
            p = 1 - np.abs(fbm2(U * 5 + n * .6, S * 5 + 9)) * 5; ry = sm(.72, .98, p); q = 1 - np.abs(fbm2(U * 13, S * 13 + 3)) * 5; ry2 = sm(.8, .99, q); c = mix(o * lin('#2f86b4'), lin('#a8dcf2'), .5 + .6 * n); c = mix(c, lin('#eefaff'), .8 * ry + .4 * ry2); ht = .03 * n + .03 * ry; ro = .16 + .3 * ry + .1 * ry2
        elif k == 'skala': st = np.abs(fbm2(U * 4, S * 7)); c = mix(o * lin('#2a3644'), lin('#566a7d'), .3 + 1.1 * st); c = mix(c, lin('#a9c6d6'), sm(.2, .6, fbm2(U * 4 + 4, S * 5)) * .6); ht = .06 * st; ro = .85 + 0 * U
        else:
            ht = U * 0; c = mix(o * lin('#3a3f49'), lin('#7f8794'), .45 + .5 * n); ro = .42 + .2 * n; met = .85 + 0 * U
            if k == 'zelazo':       # obręcz: ramy, nity, plecionka i runy
                p = np.abs(U - .5) * 2; f = (S * 4) % 1; i = np.floor(S * 4); a = (U - .5) * 2; pl = np.minimum(np.abs(a - .42 * np.sin(f * 2 * np.pi)), np.abs(a + .42 * np.sin(f * 2 * np.pi))); splot = 1 - sm(.05, .13, pl)
                q = (f - .5) * 2; run = np.minimum(np.minimum(np.abs(a) + 9 * (np.abs(q) > .8), np.abs(a * .9 - q * .5 - .2) + 9 * (np.abs(a - .22) > .24)), np.abs(a * .9 + q * .5 + .2) + 9 * (np.abs(a + .22) > .24)); znak = np.where(i % 2 == 0, splot, 1 - sm(.05, .12, run)) * (p < .62)
                nit = 1 - sm(.0, .035, np.maximum(np.hypot((p - .82) * .5, (((S * 8) % 1) - .5) * .5) - .055, 0)); ht = .1 * sm(.62, .66, p) + .06 * nit + .08 * znak - .1 * sm(.96, 1, p); c = mix(c * .55, c * 1.5, np.maximum(znak, nit)); szron = sm(.1, .5, fbm2(U * 8 + 2, S * 16)); c = mix(c, lin('#d8edf7'), .35 * szron); met = met * (1 - .6 * szron); ro = ro + .2 * szron
        cav = zaglebienia(ht, False); s = (slice(y, y + h), slice(x, x + w)); col[s] = enc(c * (.55 + .45 * cav)[..., None]); nor[s] = normalne(ht, du, dv, False); orm[s] = np.stack([cav, np.clip(ro, .06, 1), np.clip(met, 0, 1)], -1)
    return {n: obraz('fenrir_' + n, a, W, n == 'kolor') for n, a in dict(kolor=col, normalne=nor, orm=orm).items()}
def uv(k, u, v): x, y, w, h = REC[k]; e = 3; return ((x + e + min(1, max(0, u)) * (w - 2 * e)) / T, 1 - (y + e + min(1, max(0, v)) * (h - 2 * e)) / T)
# —————————————————— krzywa szyi (ta sama co w grze) ——————————————————
A, DA = V(0, -58, 62), unit(V(0, .25, 1)); B, DB = V(0, -34, 200), unit(V(0, .75, .66)); NK = 6
def krzywa(t, a=A, da=DA, b=B, db=DB): L = .9 * np.linalg.norm(b - a); return (2 * t ** 3 - 3 * t * t + 1) * a + (t ** 3 - 2 * t * t + t) * L * da + (-2 * t ** 3 + 3 * t * t) * b + (t ** 3 - t * t) * L * db
# —————————————————— bryła ——————————————————
def kula(c, r, sk=(1, 1, 1), kier=None): return (V(*c), r, V(*sk))
KULE = [((0, -88, 8), 74, (1.02, 1, 1.05)), ((0, -62, 34), 62, (1.05, 1, 1)), ((0, -38, -10), 66, (1.05, .8, 1)), ((60, -70, 20), 44, (1, 1.15, 1)), ((-60, -70, 20), 44, (1, 1.15, 1)), ((0, -122, 26), 40, (1.15, .8, 1)), ((0, -20, -34), 60, (1.1, .8, 1))]
LAPA = [((74, -84, 26), 37), ((104, -112, 26), 32), ((126, -130, 12), 26), ((144, -134, -8), 23), ((158, -134, -26), 22), ((170, -132, -40), 25)]
def bryla():
    bm = bmesh.new()
    def add(c, r, sk=(1, 1, 1)): q = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r); [setattr(v, 'co', Vector((v.co.x * sk[0] + c[0], v.co.y * sk[1] + c[1], v.co.z * sk[2] + c[2]))) for v in q['verts']]
    for c, r, sk in KULE: add(c, r, sk)
    for m in (1, -1):
        for (a, ra), (b, rb) in zip(LAPA, LAPA[1:]):
            for t in np.linspace(0, 1, 6): add(((a[0] + (b[0] - a[0]) * t) * m, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t), ra + (rb - ra) * t)
        for k in range(4): s = (k - 1.5) * 13; add(((184 + 4 * (1.5 - abs(k - 1.5))) * m, -132 + s, -52 + -abs(s) * .1), 12, (1.35, .9, .9))
    for t in np.linspace(0, 1, 16): p = krzywa(t); add(p, 57 + (37 - 57) * t ** .8 + 4 * math.sin(t * 3.1))
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('b', me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active = o; o.select_set(True)
    for typ, kw in (('REMESH', dict(mode='VOXEL', voxel_size=3.2)), ('SMOOTH', dict(factor=.6, iterations=14)), ('DECIMATE', dict(ratio=.16))):
        m = o.modifiers.new(typ, typ); [setattr(m, k, v) for k, v in kw.items()]; bpy.ops.object.modifier_apply(modifier=typ)
    v = np.array([q.co for q in o.data.vertices]); f = [tuple(p.vertices) for p in o.data.polygons]; nn = np.array([q.normal for q in o.data.vertices]); bpy.data.objects.remove(o); return v, f, nn
TS = np.linspace(0, 1, 60); CU = np.array([krzywa(t) for t in TS])
def wagi(p):    # t najbliższego punktu szyi; barki trzyma Tulow
    d = np.linalg.norm(CU - p, axis=1); i = int(d.argmin()); t = TS[i]
    if t <= .02 or d[i] > 75 or p[2] < 40: return {'Tulow': 1.}
    k = t * (NK - 1); a = min(int(k), NK - 2); f = k - a; w = {'Szyja%d' % a: 1 - f, 'Szyja%d' % (a + 1): f}; s = float(sm(.02, .3, t) * sm(40, 66, p[2]))
    return {**{q: x * s for q, x in w.items() if x * s > .01}, **({'Tulow': 1 - s} if s < .99 else {})}
def kosmyk(M, p, d, n, L, w, wg, c, segs=2, bend=.35):
    d = unit(d); n = unit(n - d * (n @ d)); s = np.cross(d, n); prev = None; q = np.array(p, float)
    for i in range(segs + 1):
        u = i / segs; hw = w * .5 * float(np.interp(u, [0, .3, .65, 1], [.75, 1, .62, 0])); th = w * .16 * (1 - u)
        ids = [M.v(q - s * hw, wg, c), M.v(q + n * th, wg, c), M.v(q + s * hw, wg, c)] if u < 1 else [M.v(q, wg, c)]
        if prev:
            a = (i - 1) / segs
            for j in range(2):
                if len(ids) == 3: M.f([prev[j], prev[j + 1], ids[j + 1], ids[j]], [uv('kosmyk', j / 2, a), uv('kosmyk', (j + 1) / 2, a), uv('kosmyk', (j + 1) / 2, u), uv('kosmyk', j / 2, u)])
                else: M.f([prev[j], prev[j + 1], ids[0]], [uv('kosmyk', j / 2, a), uv('kosmyk', (j + 1) / 2, a), uv('kosmyk', .5, 1)])
        prev = ids; d = unit(d + n * bend * (.55 - u) / segs * 2 + V(0, -.12, 0) / segs); q = q + d * L / segs
PAS = []         # punkty obręczy: kosmyki kończą się przed żelazem
def cialo(M, G):
    v, f, nn = bryla(); wv = [wagi(p) for p in v]
    # cień między kosmykami: podstawa ciemniejsza
    ids = [M.v(p, w, .62) for p, w in zip(v, wv)]
    for t in f:
        c = v[list(t)].mean(0); nx = np.cross(v[t[1]] - v[t[0]], v[t[2]] - v[t[0]]); ax = int(np.abs(nx).argmax()); ab = [(1, 2), (0, 2), (0, 1)][ax]; base = np.floor(c[list(ab)] / 60) * 60; M.f([ids[i] for i in t], [uv('siersc', *(((v[i][list(ab)] - base) / 60 * .5 + .25).tolist())) for i in t])
    tri = np.array([t for t in f if len(t) == 3]); a, b, c = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]; ar = np.linalg.norm(np.cross(b - a, c - a), axis=1); cum = np.cumsum(ar); cum /= cum[-1]; kand = []
    bvh = BVHTree.FromPolygons([Vector(p) for p in M.p], [q for q in M.fa]); okucia(G, bvh); pas = np.array(PAS)
    for _ in range(60000):
        i = int(np.searchsorted(cum, RND.rand())); x, y = RND.rand(2)
        if x + y > 1: x, y = 1 - x, 1 - y
        p = a[i] + (b[i] - a[i]) * x + (c[i] - a[i]) * y; kand.append((p, unit(sum(nn[tri[i, j]] * q for j, q in enumerate((1 - x - y, x, y)))), i))
    kom = {}; ile = 0
    for p, n, i in kand:
        if p[2] < grunt(p[0], p[1]) - 6: continue
        t = TS[int(np.linalg.norm(CU - p, axis=1).argmin())]; szyja = p[2] > 45 and abs(p[0]) < 75; lapa = abs(p[0]) > 100; L = 30 + 14 * float(sm(.1, .6, t)) if szyja else 13 if abs(p[0]) > 150 else 19 if lapa else 30
        if abs(p[0]) > 178: continue
        if szyja and t > .9: L = 17       # pod żuchwą krótka, przylegająca sierść
        r = L * .195; k = tuple(np.floor(p / r).astype(int))
        if any(np.linalg.norm(p - q) < r for dx in (-1, 0, 1) for dy in (-1, 0, 1) for dz in (-1, 0, 1) for q in kom.get((k[0] + dx, k[1] + dy, k[2] + dz), ())): continue
        kom.setdefault(k, []).append(p)
        # włos leży do tyłu (od głowy ku planecie) i w dół, na łapach wzdłuż kończyny
        kier = V(0, -.55, -1) if not lapa else V(math.copysign(.7, p[0]), -.25, -.75); kier = kier + .28 * (RND.rand(3) - .5) * 2; d = unit(kier - n * (kier @ n) + n * .34); LL = L * (.8 + .5 * RND.rand())
        if L == 17: d = unit(d - n * .2)
        for u in (0, .2, .4, .6, .8, 1.):
            if np.linalg.norm(pas - (p + d * LL * u), axis=1).min() < 14.5: LL *= max(0, u - .2); break
        if LL < 7: continue
        kosmyk(M, p - n * 1.5, d, n, LL, LL * .27, wagi(p), .74 + .42 * RND.rand()); ile += 1
    print('KROK kosmyki', ile)
    for m in (1, -1):
        for k in range(4): s = (k - 1.5) * 13; stozek(M, V((196 + 4 * (1.5 - abs(k - 1.5))) * m, -132 + s, -56 - abs(s) * .1), unit(V(.75 * m, s * .012, -.62)), 25, 6.5, 'pazur', {'Tulow': 1.}, 6, V(.6 * m, 0, .8))
def stozek(M, p, d, L, r, k, wg, n=6, wyg=None, segs=3):
    d = unit(d); s = unit(np.cross(d, V(.31, .9, .22))); u = np.cross(s, d); prev = None; q = np.array(p, float)
    for i in range(segs + 1):
        t = i / segs; ids = [M.v(q + (s * math.cos(a) + u * math.sin(a)) * r * (1 - t) ** .75, wg) for a in np.arange(n) * 2 * np.pi / n] if t < 1 else [M.v(q, wg)]
        if prev:
            for j in range(n): b = (j + 1) % n; g = lambda x, y: uv(k, x / n, y); M.f([prev[j], prev[b], ids[b], ids[j]] if t < 1 else [prev[j], prev[b], ids[0]], [g(j, t - 1 / segs), g(j + 1, t - 1 / segs), g(j + 1, t), g(j, t)] if t < 1 else [g(j, t - 1 / segs), g(j + 1, t - 1 / segs), g(j + .5, 1)])
        prev = ids; q = q + d * L / segs; d = unit(d - (wyg if wyg is not None else 0) * .5 / segs)
def krysztal(M, p, d, L, r, k, n=6):
    """słup lodu: nierówny graniastosłup ze ściętym czubkiem; ściany płaskie (własne wierzchołki)"""
    d = unit(d); s = unit(np.cross(d, V(.3, .2, .93))); u = np.cross(s, d); kat = np.sort(RND.rand(n) * .6 + np.arange(n)) * 2 * np.pi / n; ra = r * (.75 + .5 * RND.rand(n)); dol = [p + (s * math.cos(a) + u * math.sin(a)) * q for a, q in zip(kat, ra)]; ce = p + d * L * (.72 + .1 * RND.rand()); gor = [ce + (s * math.cos(a) + u * math.sin(a)) * q * .72 + d * L * .1 * RND.rand() for a, q in zip(kat, ra)]; cz = p + d * L + (s * (RND.rand() - .5) + u * (RND.rand() - .5)) * r * .7; w = {'Tulow': 1.}; c = .8 + .35 * RND.rand(); o = RND.rand() * .5
    for j in range(n):
        b = (j + 1) % n; M.f([M.v(dol[j], w, c * .75), M.v(dol[b], w, c * .75), M.v(gor[b], w, c), M.v(gor[j], w, c)], [uv(k, o + .0, .1), uv(k, o + .4, .1), uv(k, o + .4, .9), uv(k, o, .9)]); M.f([M.v(gor[j], w, c), M.v(gor[b], w, c), M.v(cz, w, c * 1.2)], [uv(k, o, .5), uv(k, o + .4, .5), uv(k, o + .2, .9)])
def plyta(M, p, n, R, h, k, sk=.8):
    """tafla kry albo skały wypchnięta i przechylona"""
    n = unit(n); s = unit(np.cross(n, V(.2, .4, .9))); u = np.cross(s, n); m = RND.randint(5, 8); a = np.sort((np.arange(m) + .7 * RND.rand(m)) * 2 * np.pi / m); r = R * (.65 + .5 * RND.rand(m)); w = {'Tulow': 1.}; g = [p + (s * math.cos(x) + u * math.sin(x)) * q for x, q in zip(a, r)]; d = [q * sk + p * (1 - sk) - n * h for q in g]; T_ = [uv(k, .5 + .45 * math.cos(x) * q / R / 1.2, .5 + .45 * math.sin(x) * q / R / 1.2) for x, q in zip(a, r)]
    gi = [M.v(q, w, 1.1) for q in g]; M.f(gi, T_)
    for j in range(m): b = (j + 1) % m; M.f([M.v(g[j], w, .85), M.v(d[j], w, .6), M.v(d[b], w, .6), M.v(g[b], w, .85)], [uv('skala' if k == 'lod' and h > 18 else k, x, y) for x, y in ((0, 0), (0, .5), (.6, .5), (.6, 0))])
def kra(M):
    # wał kruszywa: tafle odchylone na zewnątrz, między nimi słupy lodu i odłamki skały
    for ring, (n, R, tilt, siz) in enumerate(((17, 128, .85, 34), (22, 165, .5, 40), (20, 215, .22, 44))):
        for j in range(n):
            a = 2 * np.pi * (j + .7 * RND.rand()) / n; rr = R * (.92 + .2 * RND.rand()); x, y = rr * math.cos(a), rr * math.sin(a) * .92 - 62
            if abs(x) > 105 and -175 < y < -92 and ring > 0: continue
            z = grunt(x, y); out = unit(V(x, y + 62, 0)); up = unit(V(x, y, z + R0)); nn = unit(up * 1 - out * tilt * (.6 + .7 * RND.rand())); plyta(M, V(x, y, z) + up * (6 + 12 * RND.rand() * (1.2 - ring * .4)), nn, siz * (.7 + .5 * RND.rand()), 14 + 14 * RND.rand(), 'lod' if RND.rand() < .68 else 'skala')
    for j in range(46):
        a = RND.rand() * 2 * np.pi; rr = 105 + 85 * RND.rand() ** 1.4; x, y = rr * math.cos(a), rr * math.sin(a) * .92 - 62
        if abs(x) > 95 and -180 < y < -88: continue
        z = grunt(x, y); up = unit(V(x, y, z + R0)); krysztal(M, V(x, y, z) - up * 10, up + unit(V(x, y + 62, 0)) * (.25 + .5 * RND.rand()), 26 + 62 * RND.rand() ** 2, 7 + 9 * RND.rand(), 'lod' if RND.rand() < .85 else 'skala')
    # sople na przedramionach i pod klatką, szron w karku
    for m in (1, -1):
        for j in range(9): t = j / 8; q = V(92 + 66 * t, -138 - 6 * math.sin(3 * t), 22 - 52 * t); stozek(M, q * V(m, 1, 1), V(0, -1, -.1), 16 + 22 * RND.rand(), 3.6, 'lod', {'Tulow': 1.}, 5, None, 2)
    for j in range(8): x = (j - 3.5) * 13; stozek(M, V(x, -150 + abs(x) * .3, 34), V(0, -1, .05), 18 + 26 * RND.rand(), 4.2, 'lod', {'Tulow': 1.}, 5, None, 2)
def tasma(M, pts, nor, sz, gr, wg, obwod):
    """żelazna obręcz: przekrój trapezu prowadzony po punktach zamkniętej krzywej"""
    n = len(pts); prof = [(-.5, 0), (-.46, 1), (.46, 1), (.5, 0)]; R = []
    for i in range(n): t = unit(pts[(i + 1) % n] - pts[i - 1]); s = np.cross(t, nor[i]); R.append([(pts[i] + s * a * sz + nor[i] * (b * gr - 2), wg(pts[i])) for a, b in prof])
    for i in range(n):
        k = (i + 1) % n; a, b = i / n * obwod, (i + 1) / n * obwod; a, b = a % 1, a % 1 + (b - a)
        for j in range(3): U = [(0, .06), (.06, .94), (.94, 1)][j]; ids = [M.v(*R[i][j]), M.v(*R[k][j]), M.v(*R[k][j + 1]), M.v(*R[i][j + 1])]; M.f(ids, [uv('zelazo', U[0], a), uv('zelazo', U[0], b), uv('zelazo', U[1], b), uv('zelazo', U[1], a)])
def pierscien(M, c, n, R, r, wg, k='ogniwo', N=14, m=6):
    n = unit(n); s = unit(np.cross(n, V(.3, .8, .5))); u = np.cross(s, n); S = [[M.v(c + (s * math.cos(a) + u * math.sin(a)) * (R + r * math.cos(b)) + n * r * math.sin(b), wg) for b in np.arange(m) * 2 * np.pi / m] for a in np.arange(N) * 2 * np.pi / N]
    for i in range(N):
        for j in range(m): a, b = (i + 1) % N, (j + 1) % m; M.f([S[i][j], S[a][j], S[a][b], S[i][b]], [uv(k, i / N, j / m), uv(k, (i + 1) / N, j / m), uv(k, (i + 1) / N, (j + 1) / m), uv(k, i / N, (j + 1) / m)])
KOTWY = [(-116, -50, 50), (116, -50, 50), (0, -178, 62), (0, 58, 8)]       # te same punkty bierze gra (kości Kotwa0..3)
def okucia(M, bvh):
    def rzut(c, d):
        q = bvh.ray_cast(Vector(c + d * 260), Vector(-d)); return (np.array(q[0]), np.array(q[1])) if q[0] else (c + d * 60, d)
    def obrecz(c, a, b, n, sz, gr, wg, obw):
        P = [rzut(c, unit(a * math.cos(t) + b * math.sin(t))) for t in np.arange(n) * 2 * np.pi / n]; p = np.array([q[0] for q in P])
        for _ in range(3): p = (np.roll(p, 1, 0) + 2 * p + np.roll(p, -1, 0)) / 4
        no = [unit(q - c - unit(np.cross(a, b)) * ((q - c) @ unit(np.cross(a, b)))) for q in p]; p = p + np.array(no) * 7; PAS.extend(p); PAS.extend((p + np.roll(p, 1, 0)) / 2); tasma(M, p, no, sz, gr, wg, obw)
    T1 = {'Tulow': 1.}; obrecz(V(0, -72, 40), V(1, 0, 0), unit(V(0, 1, -.35)), 48, 25, 6, lambda p: T1, 9)
    c = krzywa(.42); t = unit(krzywa(.46) - krzywa(.38)); b = unit(np.cross(t, V(1, 0, 0))); obrecz(c, V(1, 0, 0), b, 40, 20, 6, lambda p: {'Szyja2': .9, 'Szyja3': .1}, 7)
    for m in (1, -1): c = V(133 * m, -131, 5); t = unit(V(.72 * m, -.05, -.65)); a = unit(np.cross(t, V(0, 1, 0))); obrecz(c, a, np.cross(t, a), 20, 22, 5, lambda p: T1, 3)
    for k in KOTWY: q = V(*k); d = unit(q - V(0, -62, 24)); pt, no = rzut(V(0, -62, 24), d); pierscien(M, q, np.cross(d, unit(V(.2, .4, .8))), 13, 4, T1); stozek(M, pt, d, np.linalg.norm(q - pt) - 9, 6, 'ogniwo', T1, 8, None, 2); krok = unit(q - pt); [krazek(M, pt + no * 2 + krok * 2, no, 15, 6, T1)]
def krazek(M, c, n, R, h, wg, N=10):
    n = unit(n); s = unit(np.cross(n, V(.3, .8, .5))); u = np.cross(s, n); A_ = [c + (s * math.cos(a) + u * math.sin(a)) * R for a in np.arange(N) * 2 * np.pi / N]; B_ = [q * .8 + c * .2 + n * h for q in A_]; m = M.v(c + n * h * 1.3, wg)
    for i in range(N): k = (i + 1) % N; M.f([M.v(A_[i], wg), M.v(A_[k], wg), M.v(B_[k], wg), M.v(B_[i], wg)], [uv('ogniwo', i / N, 0), uv('ogniwo', (i + 1) / N, 0), uv('ogniwo', (i + 1) / N, .4), uv('ogniwo', i / N, .4)]); M.f([M.v(B_[i], wg), M.v(B_[k], wg), m], [uv('ogniwo', i / N, .4), uv('ogniwo', (i + 1) / N, .4), uv('ogniwo', .5, .8)])
def ogniwo():
    """jedno ogniwo wzdłuż z, długość 1 (z zakładką), pogrubiane w grze razem ze skalą"""
    M = Siatka(); N, m, r = 16, 6, .105; S = []
    for i in range(N):
        a = i / N * 2 * np.pi; x, z = .2 * math.copysign(abs(math.cos(a)) ** .8, math.cos(a)), .52 * math.copysign(abs(math.sin(a)) ** .75, math.sin(a)); o = unit(V(x * 3, 0, z)); S.append([M.v(V(x, 0, z) + o * r * math.cos(b) + V(0, 1, 0) * r * math.sin(b)) for b in np.arange(m) * 2 * np.pi / m])
    for i in range(N):
        for j in range(m): a, b = (i + 1) % N, (j + 1) % m; M.f([S[i][j], S[i][b], S[a][b], S[a][j]], [uv('ogniwo', i / N, j / m), uv('ogniwo', i / N, (j + 1) / m), uv('ogniwo', (i + 1) / N, (j + 1) / m), uv('ogniwo', (i + 1) / N, j / m)])
    return M
def main():
    czysto(); IM = mapy(); mat = material('fenrir_cialo', IM); vc = mat.node_tree; b = next(x for x in vc.nodes if x.type == 'BSDF_PRINCIPLED')
    M = Siatka(); G = Siatka(); cialo(M, G)
    # okucia rzutowane na samo ciało, bez kosmyków
    kra(G); off = len(M.p); M.p += G.p; M.w += G.w; M.c += G.c; M.fa += [tuple(i + off for i in f) for f in G.fa]; M.uv += G.uv
    o = M.obiekt('fenrir', mat); L = ogniwo().obiekt('ogniwo', mat)
    ca = o.data.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.array([[c, c, c, 1] for c in np.clip(M.c, 0, 1.6)], np.float32).ravel()); o.data.color_attributes.render_color_index = 0; o.data.color_attributes.active_color_index = 0
    # płaskie ściany lodu i płyt są z osobnych wierzchołków, więc gładkie cieniowanie ich nie rozmywa
    ad = bpy.data.armatures.new('Fenrir'); ar = bpy.data.objects.new('Fenrir', ad); bpy.context.scene.collection.objects.link(ar); bpy.context.view_layer.objects.active = ar; bpy.ops.object.mode_set(mode='EDIT')
    bl = lambda p: Vector((p[0], -p[2], p[1]))
    for n, p in [('Tulow', V(0, -60, 0))] + [('Szyja%d' % i, krzywa(i / (NK - 1))) for i in range(NK)] + [('Kotwa%d' % i, V(*k)) for i, k in enumerate(KOTWY)]: e = ad.edit_bones.new(n); e.head = bl(p); e.tail = bl(p) + Vector((0, 0, 12)); e.use_deform = not n.startswith('Kotwa')
    bpy.ops.object.mode_set(mode='OBJECT'); o.parent = ar; o.modifiers.new('A', 'ARMATURE').object = ar
    zapisz([ar, o, L], W, 'fenrir_cialo', export_vertex_color='ACTIVE', export_def_bones=False)
main()
