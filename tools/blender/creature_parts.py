"""STUDIO STWORZEŃ – dodatki: ostrza, palce, pazury, zęby, oczy, rogi, kopyta, płyty, karty futra. Każda funkcja dopisuje do wspólnej listy ścian z UV i wagami.
UV dodatków leżą w pasku u dołu atlasu (S.STRIP, S.RECT gatunku), wspólnym dla wszystkich sztuk danego rodzaju. Układ osi jak w creature_shape (x, f, z)."""
import numpy as np
from creature_shape import V, X, Z, sm, grad
class Parts:
    def __init__(s, rect): s.rect = rect; s.v, s.f, s.uv, s.w, s.kind, s.col, s.nor = [], [], [], [], [], {}, {}
    def vert(s, p, w): s.v.append(np.asarray(p, float)); s.w.append(dict(w)); return len(s.v) - 1
    def face(s, ids, uv, kind):
        x, y, w, h = s.rect[kind]; s.f.append(tuple(ids)); s.uv.append([(x + w * min(max(u, 0), 1), y + h * min(max(t, 0), 1)) for u, t in uv]); s.kind.append(kind)
def unit(v): return v / max(np.linalg.norm(v), 1e-9)
LEAF = lambda u: np.interp(u, [0, .12, .38, .7, 1], [.5, .78, 1., .66, .0])
def blade(P, base, d, n, L, W, w, segs=3, bend=.25, thick=.16, kind='blade', wide=LEAF, cup=0., curl=None):
    """liść: przekrój rombu (lewa krawędź, grzbiet, prawa krawędź, spód), wygięty łukiem; d kierunek, n strona grzbietowa"""
    d = unit(d); n = unit(n - d * (n @ d)); s = np.cross(d, n); prev = None; c = np.array(base, float); dd = d.copy()
    for i in range(segs):
        u = i / segs; hw = W * .5 * wide(u); t = max(W * thick * (1 - .75 * u), .012)
        ids = [P.vert(c - s * hw + n * cup * hw, w), P.vert(c + n * t, w), P.vert(c + s * hw + n * cup * hw, w), P.vert(c - n * t * .55, w)]
        if prev:
            u0 = (i - 1) / segs; UU = [0, .5, 1, .5]
            for k in range(4):
                a, b = k, (k + 1) % 4; P.face([prev[a], prev[b], ids[b], ids[a]], [(UU[a], u0), (UU[b], u0), (UU[b], u), (UU[a], u)], kind)
        prev = ids; h = L / segs; dd = unit(d + n * bend * ((i + .5) / segs - .15) * 2 + (0 if curl is None else curl * ((i + .5) / segs) ** 1.3)); c = c + dd * h
    tip = P.vert(c, w); u0 = (segs - 1) / segs; UU = [0, .5, 1, .5]
    for k in range(4): a, b = k, (k + 1) % 4; P.face([prev[a], prev[b], tip], [(UU[a], u0), (UU[b], u0), (.5, 1)], kind)
    return c
def cone(P, base, d, n, L, r, w, kind, sides=5, segs=2, bend=.5):
    """kieł lub pazur: wygięty stożek otwarty u nasady"""
    d = unit(d); n = unit(n - d * (n @ d)); c = np.array(base, float); prev = None
    for i in range(segs):
        u = i / segs; rr = r * (1 - u * .8); s = np.cross(d, n)
        ids = [P.vert(c + rr * (np.cos(a) * s + np.sin(a) * n), w) for a in np.arange(sides) * 2 * np.pi / sides]
        if prev:
            for k in range(sides): b = (k + 1) % sides; P.face([prev[k], prev[b], ids[b], ids[k]], [(k / sides, (i - 1) / segs), ((k + 1) / sides, (i - 1) / segs), ((k + 1) / sides, u), (k / sides, u)], kind)
        prev = ids; c = c + d * L / segs; d = unit(d - n * bend / segs); n = unit(n - d * (n @ d))
    tip = P.vert(c, w)
    for k in range(sides): b = (k + 1) % sides; P.face([prev[k], prev[b], tip], [(k / sides, (segs - 1) / segs), ((k + 1) / sides, (segs - 1) / segs), ((k + .5) / sides, 1)], kind)
def toe(P, a, b, r, w, sides=8, rings=4):
    """palec: owalna kapsuła od śródstopia do czubka"""
    d = unit(b - a); up = unit(Z - d * d[2]); s = np.cross(d, up); prev = None; L = np.linalg.norm(b - a)
    for i in range(rings):
        u = i / (rings - 1) * .86; rr = r * np.interp(u, [0, .35, .6, .86], [.8, .96, 1.02, .62]); c = a + d * L * u + up * (r * .2 * np.sin(np.pi * u))
        ids = [P.vert(c + rr * (np.cos(t) * s + np.sin(t) * up * (.92 if np.sin(t) > 0 else .8)), w) for t in np.arange(sides) * 2 * np.pi / sides - np.pi / 2]
        if prev:
            for k in range(sides): q = (k + 1) % sides; P.face([prev[k], prev[q], ids[q], ids[k]], [(k / sides, u0), ((k + 1) / sides, u0), ((k + 1) / sides, u), (k / sides, u)], 'toe')
        prev = ids; u0 = u
    tip = P.vert(a + d * L * 1.0 - up * r * .1, w)
    for k in range(sides): q = (k + 1) % sides; P.face([prev[k], prev[q], tip], [(k / sides, .86), ((k + 1) / sides, .86), ((k + .5) / sides, 1)], 'toe')
def eye(P, c, r, fwd, w, sides=10, rings=3):
    f = unit(fwd); s = unit(np.cross(f, Z)); u = np.cross(s, f); prev = None
    for i in range(rings, 0, -1):
        a = i / rings * 1.45; ids = []; uv = []
        for k in range(sides): t = k * 2 * np.pi / sides; ids.append(P.vert(c + r * (np.cos(a) * f + np.sin(a) * (np.cos(t) * s + np.sin(t) * u)), w)); uv.append((.5 + .5 * a / 1.45 * np.cos(t), .5 + .5 * a / 1.45 * np.sin(t)))
        if prev:
            for k in range(sides): q = (k + 1) % sides; P.face([prev[0][k], prev[0][q], ids[q], ids[k]], [prev[1][k], prev[1][q], uv[q], uv[k]], 'eye')
        prev = (ids, uv)
    t = P.vert(c + r * f, w)
    for k in range(sides): q = (k + 1) % sides; P.face([prev[0][k], prev[0][q], t], [prev[1][k], prev[1][q], (.5, .5)], 'eye')
# ————————————————————————————— rogi, racice, płyty —————————————————————————————
def tube(P, pts, rad, w, kind, sides=7, flat=None, caps=True, twist=0.):
    """róg albo kieł: rura wzdłuż łamanej pts (wygładzonej przez gatunek) o promieniach rad; flat = (oś, spłaszczenie); w: wagi albo funkcja numeru pierścienia"""
    pts = [np.asarray(p, float) for p in pts]; n = len(pts); prev = None; u = None; wf = w if callable(w) else (lambda i: w); s = 0; Ls = [0]
    for i in range(1, n): Ls.append(Ls[-1] + np.linalg.norm(pts[i] - pts[i - 1]))
    for i in range(n):
        d = unit(pts[min(i + 1, n - 1)] - pts[max(i - 1, 0)]); u = unit(np.cross(d, Z if abs(d[2]) < .9 else X)) if u is None else unit(u - d * (u @ d)); q = np.cross(d, u); v = Ls[i] / Ls[-1]
        if rad[i] < 1e-3: ids = [P.vert(pts[i], wf(i))]
        else:
            ids = []
            for k in range(sides):
                a = k * 2 * np.pi / sides + twist * v; o = np.cos(a) * u + np.sin(a) * q
                if flat is not None: o = o - flat[0] * (o @ flat[0]) * (1 - flat[1])
                ids.append(P.vert(pts[i] + o * rad[i], wf(i)))
        if prev:
            pi, pv = prev
            for k in range(sides):
                b = (k + 1) % sides; u0, u1 = k / sides, (k + 1) / sides
                if len(ids) == 1: P.face([pi[k], pi[b], ids[0]], [(u0, pv), (u1, pv), ((u0 + u1) / 2, v)], kind)
                else: P.face([pi[k], pi[b], ids[b], ids[k]], [(u0, pv), (u1, pv), (u1, v), (u0, v)], kind)
        prev = (ids, v)
def curve(pts, n):
    """gładka krzywa (Catmull-Rom) przez punkty, n próbek"""
    p = np.array(pts, float); p = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); out = []
    for t in np.linspace(0, len(pts) - 1, n):
        i = min(int(t), len(pts) - 2); u = t - i; a, b, c, d = p[i:i + 4]; out.append(.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return out
def hoof(P, a, b, r, w, side=0., sides=7):
    """racica: od pęciny do czubka, płaska podeszwa na z=0; side: odchylenie na zewnątrz"""
    d = unit(np.asarray(b, float) - a); prev = None; top = np.asarray(a, float); f0, f1 = top[1], b[1]
    # pierścienie: pęcina, koronka, krawędź podeszwy; kształt łezki zwężonej do przodu
    rows = [(top[2] + r * .5, .62, .0, 0), (top[2] * .62 + r * .1, .92, .12, .25), (r * .62, 1.0, .2, .55), (0.0, 1.12, .34, .97)]
    for z, k, push, v in rows:
        ids = []
        for i in range(sides):
            t = i * 2 * np.pi / sides - np.pi / 2; x, f = np.cos(t) * r * k * .78, np.sin(t) * r * k; f = f * (1.5 if f > 0 else .95); x *= 1 - .35 * max(0, f / (r * 1.6)); ids.append(P.vert(V(a[0] + x + side * push, f0 + (f1 - f0) * push * 1.6 + f, z), w))
        if prev:
            for i in range(sides): q = (i + 1) % sides; P.face([prev[0][i], prev[0][q], ids[q], ids[i]], [(i / sides, prev[1]), ((i + 1) / sides, prev[1]), ((i + 1) / sides, v), (i / sides, v)], 'hoof')
        prev = (ids, v)
    P.face(prev[0][::-1], [(.5 + .5 * np.cos(i), .985) for i in range(sides)], 'hoof')
# ————————————————————————————— sierść z kart —————————————————————————————
class Skin:
    """połowa siatki klatkowej po wygładzeniu: punkty skóry z wagami dla kart sierści"""
    def __init__(s, v, faces, w):
        s.v = np.asarray(v); s.w = w; T = []
        for f in faces: T += [(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1)]
        s.T = np.array(T); a, b, c = s.v[s.T[:, 0]], s.v[s.T[:, 1]], s.v[s.T[:, 2]]; s.area = np.linalg.norm(np.cross(b - a, c - a), axis=1) / 2
    def sample(s, n, rng):
        t = rng.choice(len(s.T), n, p=s.area / s.area.sum()); r = rng.rand(n, 2); m = r.sum(1) > 1; r[m] = 1 - r[m]; B = np.stack([1 - r.sum(1), r[:, 0], r[:, 1]], 1); return t, B, np.einsum('ij,ijk->ik', B, s.v[s.T[t]])
    def weights(s, t, b):
        w = {}
        for k, i in zip(b, s.T[t]):
            for n, q in s.w[i].items(): w[n] = w.get(n, 0) + q * k
        w = dict(sorted(w.items(), key=lambda a: -a[1])[:4]); q = sum(w.values()); return {n: a / q for n, a in w.items()}
def coat(P, S, skin, rule, paint, seed=3, n=26000, segs=2, kinds=('fur0', 'fur1', 'fur2'), field=None):
    """karty sierści na lewej połowie ciała. rule(p, n) -> dict tablic: r odstęp (0 = brak), L długość, W szerokość, d kierunek włosa, lift odchylenie od skóry, sag opadanie, cup wypukłość.
    paint(p, n) -> kolor liniowy skóry w miejscu nasady. Zwraca liczbę kart."""
    rng = np.random.RandomState(seed); t, B, p = skin.sample(n, rng); f = field or S.body_sdf; g = grad(f, p); nn = g / (np.linalg.norm(g, axis=1)[:, None] + 1e-9); R = rule(p, nn); r = np.broadcast_to(R['r'], len(p)); ok = np.where(r > 0)[0]; acc = []; Q = np.zeros((0, 3))
    for i in ok:   # rozrzut Poissona ze zmiennym odstępem
        if len(Q) and (((Q - p[i]) ** 2).sum(1) < r[i] ** 2).any(): continue
        acc.append(i); Q = np.vstack([Q, p[i]])
    acc = np.array(acc); C = paint(p[acc], nn[acc]); get = lambda k, d=0.: np.broadcast_to(R.get(k, d), len(p)); L, W, lift, sag, cup = get('L'), get('W'), get('lift', .3), get('sag', .25), get('cup', .3)
    for m, i in enumerate(acc):
        N = nn[i]; d = unit(R['d'][i] - N * (R['d'][i] @ N)); j = rng.rand(4); yaw = (j[0] - .5) * .5; s0 = np.cross(d, N); d = unit(d + s0 * yaw); dd = unit(d + N * lift[i] * (.8 + .4 * j[1])); l, wd = L[i] * (.82 + .36 * j[2]), W[i] * (.85 + .3 * j[3]) * .5
        c = p[i] - N * .06 - d * l * .06; w = skin.weights(t[i], B[i]); col = np.clip(C[m] * (.86 + .28 * rng.rand()), 0, 1); kind = kinds[rng.randint(len(kinds))]; prev = None; fl = rng.rand() < .5
        for a in range(segs + 1):
            v = a / segs; s = unit(np.cross(dd, N)); up = unit(np.cross(s, dd)); hw = wd * (1 - .12 * v); ids = []
            for q in (-1, 0, 1):
                k = P.vert(c + s * hw * q + up * (cup[i] * hw * (1 - q * q) - .02), w); P.col[k] = col; P.nor[k] = unit(N + s * q * .45 + d * .22 * v); ids.append(k)
            if prev is not None:
                for q in (0, 1): u0, u1 = (q / 2, q / 2 + .5) if not fl else (1 - q / 2, .5 - q / 2); P.face([prev[q], prev[q + 1], ids[q + 1], ids[q]], [(u0, v - 1 / segs), (u1, v - 1 / segs), (u1, v), (u0, v)], kind)
            prev = ids
            if a < segs: c = c + dd * l / segs; dd = unit(dd - N * sag[i] / segs * (1 + v) - Z * sag[i] * .7 / segs * (1 + v))
    return len(acc)
