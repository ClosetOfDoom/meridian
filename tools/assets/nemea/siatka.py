# LAS NEMEI: klocki geometrii roslin (numpy): rura z kora, karta lisci, kepa, wstega, rozeta, grzyb. Uzywa ich drzewa.py.
import math
import numpy as np
q = .25
T = {'kora_o': (0, 0, .125, 1), 'kora_s': (.125, 0, .25, 1), 'o1': (q, .75, .5, 1), 'o2': (.5, .75, .75, 1), 'oG': (.75, .75, 1, 1),
     's1': (q, .5, .5, .75), 's2': (.5, .5, .75, .75), 'sG': (.75, .5, 1, .75), 'paproc': (q, .25, .375, .5), 'palma': (.375, .25, .5, .5),
     'banan': (.5, .25, .625, .5), 'szeroki': (.625, .25, .75, .5), 'dlon': (.75, .25, 1, .5), 'pnacze1': (q, 0, .3125, .25), 'pnacze2': (.3125, 0, .375, .25),
     'broda': (.375, 0, .4375, .25), 'sznur': (.4375, 0, .5, .25), 'sciolka': (.5, 0, .75, .25), 'runo': (.75, 0, 1, .25)}
UP = np.array([0., 1, 0])
nrm = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
lerp = lambda a, b, t: a + (b - a) * t
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
PX = 4.7      # jednostek na szerokosc kolumny kory (256 px): ta sama gestosc teksela na pniu i galezi
VX = 38.0     # jednostek na pelna wysokosc kolumny

class G:
    def __init__(s): s.d = {k: [] for k in 'pntwlc'}; s.i = []; s.n = 0
    def add(s, p, n, t, w, l, c, idx):
        p = np.asarray(p, float).reshape(-1, 3); m = len(p)
        f = lambda a, k: np.broadcast_to(np.asarray(a, float), (m, k))
        for k, a, d in (('p', p, 3), ('n', nrm(f(n, 3)), 3), ('t', t, 2), ('w', w, 2), ('l', l, 2), ('c', c, 4)): s.d[k].append(np.array(f(a, d)))
        s.i.append(np.asarray(idx, np.int64).reshape(-1) + s.n); s.n += m
    def out(s): return {k: np.concatenate(v) for k, v in s.d.items()}, np.concatenate(s.i)

def grid(a, b):
    """indeksy siatki a x b (a wierszy)"""
    r = (np.arange(a - 1)[:, None] * b + np.arange(b - 1)[None]).ravel()
    return np.stack([r, r + 1, r + b + 1, r, r + b + 1, r + b], 1)

def tile(name, u, v, ins=.004):
    u0, v0, u1, v1 = T[name]; return np.stack([u0 + ins + (u1 - u0 - 2 * ins) * u, v0 + ins + (v1 - v0 - 2 * ins) * v], -1)

def frames(P):
    t = nrm(np.gradient(P, axis=0)); a = np.cross(t[0], [0, 0, 1.] if abs(t[0][2]) < .8 else [1., 0, 0]); X = [nrm(a)]
    for k in range(1, len(P)): X.append(nrm(X[-1] - t[k] * np.dot(X[-1], t[k])))
    X = np.array(X); return t, X, np.cross(t, X)

def orient(V, C, N, I):
    """normalne na zewnatrz osi C, trojkaty zgodne z normalnymi"""
    if np.sum(N * (V - C), -1).mean() < 0: N = -N
    v = V.reshape(-1, 3); fn = np.cross(v[I[:, 1]] - v[I[:, 0]], v[I[:, 2]] - v[I[:, 0]]); s = np.sum(fn * N.reshape(-1, 3)[I[:, 0]], 1).sum()
    return N, (I if s > 0 else I[:, ::-1])

def skin(g, V, P, bark, w, col, moss, ao, m=None, mossy=None, v0=0):
    """powloka rury: V (n,k,3), os P; u zygzakiem (bez szwu i przeciekania kolumn), stala gestosc teksela"""
    n, k = V.shape[:2]
    du = np.empty_like(V); du[:, 1:-1] = V[:, 2:] - V[:, :-2]; du[:, 0] = V[:, 1] - V[:, -2]; du[:, -1] = du[:, 0]
    N, I = orient(V, P[:, None], nrm(np.cross(np.gradient(V, axis=0), du)), grid(n, k))
    seg = np.linalg.norm(np.diff(V, axis=1), axis=2); tot = np.maximum(seg.sum(1), 1e-6); cum = np.concatenate([np.zeros((n, 1)), np.cumsum(seg, 1)], 1)
    m = m or 2 * max(1, int(round(np.median(tot) / PX / 2)))
    while m > 2 and (k - 1) % m: m -= 2   # zagiecia kory tylko na wierzcholkach
    U = (1 - np.abs((cum / tot[:, None] * m) % 2 - 1)) * np.minimum(1, tot / m / PX)[:, None]
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); a, _, b, _ = T[bark]
    uv = np.stack([a + .003 + (b - a - .006) * U, np.repeat((L / VX + v0)[:, None], k, 1)], -1)
    c = np.ones((n, k, 4)); c[..., 3] = 0; c[..., :3] = col
    if ao is not None: ao = np.asarray(ao, float); c[..., :3] *= (ao if ao.ndim == 2 else np.repeat(ao[:, None], k, 1))[..., None]
    if moss or mossy is not None:
        mk = (np.clip(N[..., 1] * 1.3 - .15, 0, 1) * moss if mossy is None else mossy(N))[..., None]; lum = c[..., :3].mean(-1, keepdims=True) if ao is not None else 1
        c[..., :3] = c[..., :3] * (1 - mk) + np.array([.62, .96, .42]) * mk * np.minimum(1, lum * 1.05)
    W = np.zeros((n, k, 2)); W[..., 0] = np.asarray(w[0], float).reshape(-1, 1) if np.ndim(w[0]) else w[0]; W[..., 1] = w[1]
    g.add(V, N.reshape(-1, 3), uv.reshape(-1, 2), W.reshape(-1, 2), (0, 0), c.reshape(-1, 4), I)

def tube(g, P, R, sides, bark, w=(0, 0), col=(1, 1, 1), m=None, moss=0, ao=None, close=False):
    P = np.asarray(P, float); n = len(P); t, X, Y = frames(P); th = np.linspace(0, 2 * np.pi, sides + 1); R = np.asarray(R, float); R = np.repeat(R[:, None], sides + 1, 1) if R.ndim == 1 else R
    V = P[:, None] + R[..., None] * (X[:, None] * np.cos(th)[None, :, None] + Y[:, None] * np.sin(th)[None, :, None]); V[:, -1] = V[:, 0]; skin(g, V, P, bark, w, col, moss, ao, m)
    if close:
        pts = np.concatenate([V[-1], [P[-1]]]); k = sides + 1; cc = np.ones((k + 1, 4)); cc[:, :3] = np.array(col) * 1.25; cc[:, 3] = 0; uvc = tile('kora_s', np.append(.5 + .4 * np.cos(th), .5), np.append(.02 + .02 * np.sin(th), .02)); g.add(pts, t[-1], uvc, (0, 0), (0, 0), cc, [[j, j + 1, k] for j in range(k - 1)])

def bez(a, b, c, d, n):
    t = np.linspace(0, 1, n)[:, None]; a, b, c, d = map(lambda x: np.asarray(x, float), (a, b, c, d)); return a * (1 - t) ** 3 + 3 * b * t * (1 - t) ** 2 + 3 * c * t * t * (1 - t) + d * t ** 3

def basis(n, roll):
    n = nrm(n); a = nrm(np.cross(n, UP if abs(n[1]) < .95 else np.array([1., 0, 0]))); b = np.cross(n, a); return a * math.cos(roll) + b * math.sin(roll), b * math.cos(roll) - a * math.sin(roll)

def card(g, c, n, s, roll, name, NF, col, w, ph, lod, rng, bend=.16):
    """karta lisci: LOD0 siatka 3x3 wygieta w czasze, LOD1 piramidka (4 tr.), LOD2 kwadrat; NF(p) = normalna z kuli kepy"""
    X, Y = basis(n, roll); n = nrm(n)
    if lod == 0: k = np.array([[x, y] for y in (-1, 0, 1) for x in (-1, 0, 1)], float); I = grid(3, 3)
    elif lod == 1: k = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]], float); I = [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]
    else: k = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]], float); I = [[0, 1, 2], [0, 2, 3]]
    r2 = (k ** 2).sum(1); P = c + .5 * s * (k[:, :1] * X + k[:, 1:] * Y) - n * (bend * s * r2 / 2)[:, None]
    uv = tile(name, k[:, 0] * (-1 if rng.random() < .5 else 1) * .5 + .5, k[:, 1] * .5 + .5); C = np.ones((len(k), 4)); C[:, :3] = np.asarray(col)[None] * (.96 + .20 * (P - c)[:, 1:2] / s)
    g.add(P, .74 * NF(P) + .26 * n, uv, (w, ph), np.stack([.25 + .75 * r2 / 2, np.zeros(len(k))], 1), C, I)

def core(g, c, rad, name, col, w, ph, lod, rng):
    nu, nv = ((9, 5), (7, 4), (6, 3))[lod]; th = np.linspace(0, 2 * np.pi, nu + 1); fi = np.linspace(-.42 * np.pi, .5 * np.pi, nv + 1); j = 1 + .14 * np.clip(rng.standard_normal((nv + 1, nu + 1)), -1.6, 1.6); j[:, -1] = j[:, 0]; j[-1] = j[-1, 0]
    D = np.stack([np.cos(fi)[:, None] * np.cos(th)[None], np.repeat(np.sin(fi)[:, None], nu + 1, 1), np.cos(fi)[:, None] * np.sin(th)[None]], -1); P = c + D * rad * j[..., None]
    uv = tile(name, .5 + .27 * D[..., 0] + .06 * D[..., 1], .5 + .27 * D[..., 2] - .22 * D[..., 1])   # rzut z gory ze sciagnieciem bokow: bez luster i smug
    C = np.ones((nv + 1, nu + 1, 4)); C[..., :3] = np.array(col) * (.34 + .30 * (D[..., 1:2] * .5 + .5)); N, I = orient(P, np.broadcast_to(c, P.shape), nrm(D / rad), grid(nv + 1, nu + 1))
    g.add(P, N.reshape(-1, 3), uv.reshape(-1, 2), (w, ph), (.12, 0), C.reshape(-1, 4), I)

def clump(g, c, rad, kind, crown, col, w, ph, lod, rng, cards=22, size=5.2, down=-.35, corek=.74):
    """kepa: ciemny rdzen z lisci + karty na elipsoidzie; pozorny rozmiar liscia staly miedzy LOD (gestszy kafel na wiekszej karcie)"""
    rad = np.asarray(rad, float); cc, cr = crown; seed = int(rng.integers(1 << 30)); rng = np.random.default_rng(seed)
    n = max(4, int(round(cards * (1, .46, .24)[lod]))); sz = size * (1, 1.55, 2.05)[lod]; names = ((kind + '1', kind + '2'), (kind + 'G',), (kind + 'G',))[lod]
    core(g, c, rad * corek * (1, 1, 1.06)[lod], kind + 'G', col, w, ph, lod, rng)
    NF = lambda P: nrm(.68 * nrm((P - c) / rad) + .32 * nrm((P - cc) / cr) + np.array([0, .12, 0])); o = rng.uniform(0, 6.28)
    for i in range(n):
        y = 1 - (1 - down) * (i + .5) / n; r = math.sqrt(max(0, 1 - y * y)); a = i * 2.399963 + o + rng.uniform(-.25, .25); d = np.array([r * math.cos(a), y, r * math.sin(a)]); p = c + d * rad * rng.uniform(.84, 1.02); radial = lod == 0 and rng.random() < .26
        nn = nrm(d / rad * rad.mean() + rng.normal(0, .8 if radial else .28, 3) + UP * .22); ao = lerp(.60, 1.08, (d[1] * .5 + .5) ** .8) * lerp(.74, 1.06, float(np.clip((p[1] - cc[1]) / cr[1] * .5 + .5, 0, 1)))
        card(g, p, nn, sz * rng.uniform(.84, 1.16), rng.uniform(0, 6.28), names[int(rng.integers(len(names)))], NF, np.array(col) * ao * (1 + rng.normal(0, .045, 3) * np.array([1.2, .7, .8])), w, ph, lod, rng)

def ribbon(g, P, wd, name, face, col, w, ph, v=(1, 0), lf=.5, cross=False, nup=0., rows=1, curl=0):
    """wstega wzdluz lamanej (pnacza, liany, liscie); face = kierunek normalnej; rows=2 daje zagiety nerw"""
    P = np.asarray(P, float); n = len(P); t = nrm(np.gradient(P, axis=0)); face = np.broadcast_to(np.asarray(face, float), (n, 3)); sd = nrm(np.cross(t, face)); nn = nrm(np.cross(sd, t)); cs = np.linspace(-1, 1, rows + 1)
    V = P[:, None] + sd[:, None] * (cs[None, :, None] * wd * .5) + nn[:, None] * (np.abs(cs)[None, :, None] * wd * curl); uv = tile(name, np.repeat((cs * .5 + .5)[None], n, 0), np.repeat(np.linspace(v[0], v[1], n)[:, None], rows + 1, 1)); N = nrm(nn[:, None] + sd[:, None] * cs[None, :, None] * .35 + UP * nup)
    C = np.ones((n, rows + 1, 4)); col = np.asarray(col, float); C[..., :3] = col if col.ndim == 1 else col[:, None]; W = np.zeros((n, rows + 1, 2)); W[..., 0] = np.asarray(w, float).reshape(-1, 1) if np.ndim(w) else w; W[..., 1] = ph
    l = np.zeros((n, rows + 1, 2)); l[..., 0] = np.asarray(lf, float).reshape(-1, 1) if np.ndim(lf) else lf; g.add(V, N.reshape(-1, 3), uv.reshape(-1, 2), W.reshape(-1, 2), l.reshape(-1, 2), C.reshape(-1, 4), grid(n, rows + 1))
    if cross: ribbon(g, P, wd, name, np.cross(t, face), col, w, ph, v, lf, False, nup, rows, curl)

def frondset(g, c, n, L, wd, name, tilt, droop, col, w, ph, rng, seg=5, az=None, vary=.18, lf=1, rows=2, curl=.16):
    """rozeta lisci: wychodza z punktu, unosza sie i opadaja lukiem"""
    a0 = rng.uniform(0, 6.28)
    for i in range(n):
        a = a0 + i * 2.399963 if az is None else az + rng.uniform(-1.1, 1.1); l = L * rng.uniform(1 - vary, 1 + vary); el = tilt + rng.uniform(-.16, .16) + .30 * (i / max(1, n - 1) - .5); d = np.array([math.cos(a), 0, math.sin(a)]); P = [np.array(c, float)]
        for k in range(seg): el -= droop / seg * (1 + .8 * k / seg); P.append(P[-1] + (d * math.cos(el) + UP * math.sin(el)) * l / seg)
        t = np.linspace(0, 1, seg + 1); sh = lerp(.55, 1.05, t)[:, None] * np.array(col) * (1 + rng.normal(0, .05)); ribbon(g, P, wd * l / L, name, UP - d * .25, sh, w, (ph + i * .13) % 1, (0, 1), t ** 1.5 * lf, nup=.7, rows=rows, curl=curl)

def hang(g, top, L, name, wd, rng, ph, n=5, w=.6, col=(1, 1, 1), sway=1.2, cross=True):
    a = rng.uniform(0, 6.28); d = np.array([math.cos(a), 0, math.sin(a)]); t = np.linspace(0, 1, n); P = np.array(top)[None] + d[None] * (np.sin(t * 2.2) * sway * rng.uniform(-1, 1))[:, None] - UP[None] * (t * L)[:, None]; rep = max(1, round(L / wd / 5))
    # kafel powtorzony po dlugosci: liana nie rozciaga lisci
    m = max(2, int(math.ceil(n / rep)))
    for k in range(rep):
        s = np.linspace(k / rep, (k + 1) / rep, m); Q = np.stack([np.interp(s, t, P[:, j]) for j in range(3)], 1); ribbon(g, Q, wd, name, np.array([-d[2], 0, d[0]]), np.array(col), w + (1 - w) * s, ph, lf=s * .8, cross=cross)

def hat(g, p, up, r, n, glow, h=.42):
    """kapelusz grzyba: kopula + blaszki od spodu, swieci spod i brzeg"""
    X, Z = basis(up, 0); th = np.linspace(0, 2 * np.pi, n + 1); ring = np.cos(th)[:, None] * X + np.sin(th)[:, None] * Z; m = n + 1
    P = np.concatenate([p + ring * r, p + ring * r * .66 + up * r * h * .72, np.repeat((p + up * r * h)[None], m, 0)]); N = np.concatenate([nrm(ring + up * .35), nrm(ring * .6 + up), np.repeat(up[None], m, 0)]); C = np.zeros((3 * m, 4)); C[:, :3] = np.repeat(np.array([[.55, 1.5, 1.35], [.42, 1.0, 1.05], [.36, .72, .92]]), m, 0)
    g.add(P, N, tile('szeroki', np.tile(.5 + .02 * np.cos(th), 3), np.repeat([.52, .5, .48], m)), (0, 0), np.stack([np.zeros(3 * m), np.repeat([glow, glow * .30, .05], m)], 1), C, grid(3, m))
    P = np.concatenate([p + ring * r, np.repeat((p + up * r * .10)[None], m, 0)]); C = np.zeros((2 * m, 4)); C[:, :3] = np.repeat(np.array([[.5, 1.5, 1.4], [.45, 1.2, 1.3]]), m, 0); g.add(P, -up, tile('szeroki', np.tile(.5 + .02 * np.cos(th), 2), np.repeat([.5, .48], m)), (0, 0), (0, glow), C, grid(2, m)[:, ::-1])
