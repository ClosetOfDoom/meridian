"""Dodatki drapieżnika: liściaste ostrza grzywy, palce, pazury, zęby, uszy, oczy. Każda funkcja dopisuje do wspólnej listy ścian z UV i wagami.
UV dodatków leżą w pasku u dołu atlasu (RECT), wspólnym dla wszystkich sztuk danego rodzaju. Układ osi jak w predator_shape (x, f, z)."""
import numpy as np
import predator_shape as S
V = S.V
STRIP = .125
RECT = dict(blade=(.005, .005, .115, .115), frill=(.125, .005, .115, .115), toe=(.25, .005, .15, .115), ear=(.41, .005, .11, .115), eye=(.53, .005, .115, .115), claw=(.655, .005, .06, .115), tooth=(.725, .005, .05, .115), brow=(.785, .005, .1, .115), sole=(.895, .005, .1, .115))
class Parts:
    def __init__(s): s.v, s.f, s.uv, s.w, s.kind = [], [], [], [], []
    def vert(s, p, w): s.v.append(np.asarray(p, float)); s.w.append(dict(w)); return len(s.v) - 1
    def face(s, ids, uv, kind):
        x, y, w, h = RECT[kind]; s.f.append(tuple(ids)); s.uv.append([(x + w * min(max(u, 0), 1), y + h * min(max(t, 0), 1)) for u, t in uv]); s.kind.append(kind)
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
    d = unit(b - a); up = unit(S.Z - d * d[2]); s = np.cross(d, up); prev = None; L = np.linalg.norm(b - a)
    for i in range(rings):
        u = i / (rings - 1) * .86; rr = r * np.interp(u, [0, .35, .6, .86], [.8, .96, 1.02, .62]); c = a + d * L * u + up * (r * .2 * np.sin(np.pi * u))
        ids = [P.vert(c + rr * (np.cos(t) * s + np.sin(t) * up * (.92 if np.sin(t) > 0 else .8)), w) for t in np.arange(sides) * 2 * np.pi / sides - np.pi / 2]
        if prev:
            for k in range(sides): q = (k + 1) % sides; P.face([prev[k], prev[q], ids[q], ids[k]], [(k / sides, u0), ((k + 1) / sides, u0), ((k + 1) / sides, u), (k / sides, u)], 'toe')
        prev = ids; u0 = u
    tip = P.vert(a + d * L * 1.0 - up * r * .1, w)
    for k in range(sides): q = (k + 1) % sides; P.face([prev[k], prev[q], tip], [(k / sides, .86), ((k + 1) / sides, .86), ((k + .5) / sides, 1)], 'toe')
def eye(P, c, r, fwd, w, sides=10, rings=3):
    f = unit(fwd); s = unit(np.cross(f, S.Z)); u = np.cross(s, f); prev = None
    for i in range(rings, 0, -1):
        a = i / rings * 1.45; ids = []; uv = []
        for k in range(sides): t = k * 2 * np.pi / sides; ids.append(P.vert(c + r * (np.cos(a) * f + np.sin(a) * (np.cos(t) * s + np.sin(t) * u)), w)); uv.append((.5 + .5 * a / 1.45 * np.cos(t), .5 + .5 * a / 1.45 * np.sin(t)))
        if prev:
            for k in range(sides): q = (k + 1) % sides; P.face([prev[0][k], prev[0][q], ids[q], ids[k]], [prev[1][k], prev[1][q], uv[q], uv[k]], 'eye')
        prev = (ids, uv)
    t = P.vert(c + r * f, w)
    for k in range(sides): q = (k + 1) % sides; P.face([prev[0][k], prev[0][q], t], [prev[1][k], prev[1][q], (.5, .5)], 'eye')

def surface(f, th, z=None):
    """punkt i normalna skóry na przekroju f; th w stopniach od grzbietu"""
    st = S.ST; z = np.interp(f, [a[0] for a in st], [a[1] for a in st]) if z is None else z; a = np.radians(th); F = lambda p: S.body_sdf(p, ('torso', 'neck', 'head', 'hind'), False)
    p = S.cast(F, V(0, f, z)[None], V(np.sin(a), 0, np.cos(a))[None], 1.9); n = S.grad(F, p)[0]; return p[0], unit(n)
BACK = V(0, -1, 0)
def mane_w(f):
    b = S.spine_w(f); k = .62 * float(S.sm(.5, 1.5, f)); m = float(S.sm(1.5, 2.1, f)); w = {a: v * (1 - k) for a, v in b.items()}
    w['ManeN'] = k * m; w['ManeS'] = k * (1 - m); return w
def accessories(lod=0):
    """zwraca (części parzyste po lewej, części na osi); lod 0/1/2"""
    H, C = Parts(), Parts(); seg = (3, 2, 2)[lod]; rng = np.random.RandomState(11)
    # grzywa: rzędy liściastych ostrzy od czubka głowy przez kark i łopatki, malejące do lędźwi
    rows = [(3.42, .62, .26, .5), (3.12, .85, .3, .62), (2.8, 1.05, .34, .72), (2.45, 1.18, .37, .78), (2.08, 1.22, .38, .78), (1.7, 1.14, .37, .72), (1.3, 1.0, .35, .62), (.9, .84, .31, .52), (.5, .68, .28, .42), (.1, .54, .24, .34),
            (-.35, .42, .2, .26), (-.8, .36, .18, .22), (-1.25, .32, .17, .2), (-1.7, .3, .16, .18), (-2.15, .28, .15, .16)]
    if lod == 2: rows = rows[1:9:2]
    for i, (f, L, W, up) in enumerate(rows):
        p, n = surface(f, 0); p[0] = 0; n = unit(V(0, n[1], n[2])); blade(C, p - n * .1, BACK + n * (up + .42), V((-1) ** i, 0, 0), L * 1.05, W * 1.25, mane_w(f), seg, bend=.1 * (f > 0), thick=.13, curl=BACK * .75 - n * .2)
    side = [(17, .9, 0), (36, .84, .5), (56, .76, 0), (77, .66, .5), (99, .55, 0)]
    for th, k, off in side if lod < 2 else side[1:4:2]:
        fs = [3.2, 2.86, 2.52, 2.16, 1.8, 1.42, 1.04, .66] if th < 40 else [3.05, 2.7, 2.34, 1.98, 1.6] if th < 80 else [2.95, 2.62, 2.28]
        if lod == 1: fs = fs[::2] if th > 40 else fs
        if lod == 2: fs = fs[1::3]
        for f0 in fs:
            f = f0 - off * .18; p, n = surface(f, th); L = np.interp(f, [.4, 1.2, 2.2, 3.2], [.42, .72, 1.0, .7]) * k * (.92 + .16 * rng.rand()); w = mane_w(f); n2 = unit(n + V(0, .1, 0))
            blade(H, p - n * .06, BACK + n * (.34 + .1 * rng.rand()) + V(0, 0, -.16 * th / 90), n2, L, .3 * (.9 + .2 * rng.rand()) * (1.25 if lod else 1), w, seg, bend=-.12 if th > 50 else .02)
    # policzki
    for f, z, L in ([(3.2, 4.5, .66), (3.22, 4.24, .72), (3.3, 4.0, .6)] if lod < 2 else [(3.2, 4.3, .7)]):
        p = S.cast(lambda q: S.body_sdf(q, ('neck', 'head'), False), V(0, f, z)[None], V(1, 0, 0)[None], 1.6)[0]; blade(H, p - V(.05, 0, 0), V(.42, -1, -.12 - (4.5 - z) * .5), V(1, .3, 0), L, .27, {'Head': 1.}, seg, bend=.1)
    # brwi: rogowe płytki opadające do nosa, dalej wystające za głowę
    blade(H, V(.17, 4.27, 4.7), V(.36, -1, .33), V(-.15, .1, 1), 1.25, .3, {'Head': 1.}, max(seg, 2) + (lod == 0), bend=.34, thick=.3, kind='brow', wide=lambda u: np.interp(u, [0, .2, .5, .8, 1], [.6, .95, .9, .5, .05]))
    if lod < 2: blade(H, V(.3, 3.5, 4.98), V(.4, -1, .42), V(-.2, .2, 1), .62, .2, {'Head': 1.}, 2, bend=.3, thick=.3, kind='brow')
    # uszy
    blade(H, V(.4, 3.16, 4.94), V(.5, -.42, .9), V(.45, .75, -.1), .62, .4, {'EarL': .85, 'Head': .15}, seg, bend=.12, thick=.05, kind='ear', cup=.55, wide=lambda u: np.interp(u, [0, .25, .5, .8, 1], [.62, 1, .92, .5, 0]))
    if lod < 2:
        eye(H, S.EYE[0] + V(.012, .02, 0), S.EYE[1] * 1.03, V(.72, .69, .1), {'Head': 1.}, (10, 7)[lod], (3, 2)[lod])
        # zęby: kły i drobne zęby wzdłuż warg
        hd, jw = {'Head': 1.}, {'Jaw': 1.}; ns = (5, 4)[lod]
        cone(H, V(.22, 4.62, 4.08), V(.06, .1, -1), V(0, -1, 0), .52, .09, hd, 'tooth', ns + (lod == 0), 3 if not lod else 2, .35); cone(H, V(.145, 4.5, 3.92), V(.1, .12, 1), V(0, -1, 0), .32, .065, jw, 'tooth', ns, 2, .3)
        if lod == 0:
            for x, f, L in ((.06, 4.76, .13), (.13, 4.72, .15)): cone(H, V(x, f, 4.1), V(0, .1, -1), V(0, -1, 0), L, .035, hd, 'tooth', 4, 1); cone(H, V(x * .8, f - .13, 3.93), V(0, .1, 1), V(0, -1, 0), L, .032, jw, 'tooth', 4, 1)
            for i, f in enumerate((4.38, 4.2, 4.02, 3.84)):
                x = .27 + .035 * i; cone(H, V(x, f, 4.07), V(.05, 0, -1), V(0, -1, 0), .2 - .02 * i, .06, hd, 'tooth', 4, 1); cone(H, V(x * .82, f - .1, 3.96 + .02 * i), V(.05, 0, 1), V(0, -1, 0), .18 - .02 * i, .055, jw, 'tooth', 4, 1)
    # palce i pazury
    if lod < 2:
        for b, t, wi, wo, r in ((S.FL['ball'], S.FL['tip'], 'ToeIn_L', 'ToeOut_L', .19), (S.HL['ball'], S.HL['tip'], 'ToeHIn_L', 'ToeHOut_L', .172)):
            for k, (x, l) in enumerate(((-.27, .8), (-.093, 1), (.093, 1), (.27, .8))):
                a = V(b[0] + x * .85, b[1] + .02, .235); e = V(b[0] + x * 1.25, b[1] + .1 + (t[1] - b[1]) * 1.16 * l, .15); w = {wi if x < 0 else wo: 1.}
                toe(H, a, e, r, w, (8, 5)[lod], (4, 3)[lod]); cone(H, e + V(0, -.05, .05), V(x * .2, 1, -.1), S.Z, .36, .078, w, 'claw', (5, 4)[lod], (2, 1)[lod], .75)
    # ostrogi z liści na łokciach i piętach
    for p, d, L, w in ((V(.8, .74, 2.16), V(.2, -1, .34), .7, {'Forearm_L': .8, 'UpperArm_L': .2}), (V(.72, -2.5, 1.26), V(.12, -1, .35), .44, {'Hock_L': .8, 'Shin_L': .2})):
        if lod < 2: blade(H, p, d, V(0, .3, 1), L, .2, w, 2, bend=.25); 
        if lod == 0: blade(H, p + V(.02, .02, .2), d + V(.1, 0, .15), V(0, .3, 1), L * .7, .16, w, 2, bend=.25)
    # koniec ogona: wachlarz ostrzy
    t = S.TAIL[6]; w = {'Tail6': 1.}
    blade(C, t - V(0, -.12, 0), V(0, -1, .22), S.Z, 1.15, .4, w, seg, bend=.15, kind='frill')
    for k, (sx, sz, L) in enumerate(((.42, .3, .92), (.3, -.18, .8), (.16, .72, .8))):
        if lod == 2 and k: continue
        blade(H, t - V(0, -.3 - .1 * k, 0), V(sx, -1, sz), unit(V(-.2, .2, 1)), L, .32, w, seg, bend=.12, kind='frill')
    if lod < 2:
        for f, L in ((-4.9, .4), (-5.5, .5), (-6.05, .62)): blade(C, V(0, f, np.interp(-f, [4.5, 5.2, 5.9, 6.6], [2.78, 2.55, 2.5, 2.62]) + .13), V(0, -1, .5), S.Z, L, .2, S.chain_w(V(0, f, 2.6), [V(0, -1.6, 3.55)] + S.TAIL, ['Hips'] + ['Tail%d' % k for k in range(1, 7)], [.3, .3, .32, .32, .32, .32]), 2, kind='frill')
    return H, C
