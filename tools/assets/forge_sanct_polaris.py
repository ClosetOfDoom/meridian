# Sanktuarium Polaris ("Os Swiata"): kry, wrzeciono osi, lod, lupek, wrak statku (Blender 5.2, bez platnych uslug).
#   sh tools/assets/sanct-build.sh polaris KATALOG_ROBOCZY [--no-bake] [--tex] [--spp 256]
# Uklad (kry, schody, bryly, slonce) czytany z motion/sanctuaries/polaris.js, wiec siatka zgadza sie z fizyka gry.
import sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_sanct_run import *
D = layout_of('polaris')
S = lambda k: [q for q in D['solids'] if q['k'] == k]
FL = {f['id']: f for f in D['floors']}
AX = D['axis']

ICE = (.80, .92, 1); DEEP = (.42, .62, .80); SNOW = (.93, .96, 1)
SLATE = (.86, .90, 1); SILVER = (1, 1, 1); WOOD = (1, 1, 1)


# ————————————————————————— tekstury —————————————————————————
def cracks(n, pts, seed, w, warp=14):
    """siec pekniec: granice komorek Woronoja z zaburzeniem, kafelkowalna."""
    r = np.random.default_rng(seed)
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    xx = xx + tnoise(n, 1.7, seed + 1) * warp; yy = yy + tnoise(n, 1.7, seed + 2) * warp
    a = np.full((n, n), 1e9, np.float32); b = a.copy()
    for px, py in r.uniform(0, n, (pts, 2)):
        dx = np.abs(xx - px) % n; dy = np.abs(yy - py) % n
        d = np.hypot(np.minimum(dx, n - dx), np.minimum(dy, n - dy)).astype(np.float32)
        b = np.where(d < a, a, np.minimum(b, d)); a = np.minimum(a, d)
    return np.exp(-((b - a) / w) ** 2)


def tex_ice(n=1024):
    big, mid, fine = tnoise(n, 1.9, 1), tnoise(n, 1.3, 2), tnoise(n, .7, 3)
    k1 = cracks(n, 9, 5, 2.6) * np.clip(.65 + .5 * tnoise(n, 2, 6), 0, 1)
    k2 = cracks(n, 70, 9, 2.0) * np.clip(.1 + .6 * tnoise(n, 2, 7), 0, 1)
    fro = np.clip(tnoise(n, 1.6, 12) * .55 - .25, 0, 1)              # szron
    t = np.clip(.42 + .13 * big + .06 * mid, 0, 1)[..., None]
    c = np.array([.075, .185, .30]) * (1 - t) + np.array([.30, .50, .63]) * t
    c = c * (1 + .04 * fine)[..., None]
    a = np.clip(.34 * k1 + .14 * k2 + .50 * fro, 0, 1)[..., None]
    c = c * (1 - a) + np.array([.80, .90, .96]) * a
    png(OUT + '/tex_ice.png', c)
    png(OUT + '/tex_ice_n.png', normal_map(.5 * big + .22 * mid + .05 * fine - 1.3 * k1 - .6 * k2 + .3 * fro, .55))
    # glebia: R = pekniecia pod powierzchnia, G = pecherzyki i mgla
    r = np.random.default_rng(3); m = n // 2
    yy, xx = np.mgrid[0:m, 0:m].astype(float); bub = np.zeros((m, m))
    for px, py, s in np.c_[r.uniform(0, m, (150, 2)), r.uniform(1.2, 5.5, 150)]:
        dx = np.abs(xx - px); dy = np.abs(yy - py); d = np.hypot(np.minimum(dx, m - dx), np.minimum(dy, m - dy))
        bub = np.maximum(bub, np.exp(-((d - s) / 1.1) ** 2) + .4 * (d < s))
    k = cracks(m, 9, 21, 7, 20) * .8 + cracks(m, 26, 22, 2.2, 10) * .7
    png(OUT + '/tex_ice_d.png', np.stack([np.clip(k * (.7 + .3 * tnoise(m, 1.6, 23)), 0, 1), np.clip(bub * .8 + .16 * tnoise(m, 2, 24), 0, 1), np.zeros((m, m))], -1))


def tex_snow(n=512):
    h = .9 * tnoise(n, 1.9, 31) + .3 * tnoise(n, 1.1, 32) + .10 * tnoise(n, .3, 33)
    # zaspy ulozone wiatrem: fale poprzeczne
    yy, xx = np.mgrid[0:n, 0:n] / n * 2 * math.pi
    h = h + .35 * np.sin(yy * 6 + xx + 1.1 * tnoise(n, 2, 34))
    png(OUT + '/tex_snow_n.png', normal_map(h, .35))


def tex_slate(n=512):
    lay = tnoise(n, 1.5, 41, lo=2); mid, fine = tnoise(n, 1.2, 42), tnoise(n, .6, 43)
    st = np.floor(lay * 3.2) / 3.2                                    # tarasy lupania
    ed = np.clip(np.abs(np.gradient(st)[0]) + np.abs(np.gradient(st)[1]), 0, .4) / .4
    c = np.array([.25, .285, .35]) * (1 + .20 * st + .10 * mid + .08 * fine)[..., None]
    c = c + ed[..., None] * np.array([.10, .12, .15]) + np.clip(tnoise(n, 1.7, 44) - 1.1, 0, 1)[..., None] * np.array([.10, .14, .13])
    png(OUT + '/tex_slate.png', c); png(OUT + '/tex_slate_n.png', normal_map(1.5 * st + .3 * mid + .12 * fine, .5))


def tex_wood(n=512):
    yy, xx = np.mgrid[0:n, 0:n].astype(float); r = np.random.default_rng(5)
    c = np.zeros((n, n, 3)); h = np.zeros((n, n)); q = n // 8
    g = tnoise(n, 1.4, 51)
    for i in range(8):
        s = slice(i * q, (i + 1) * q); v = np.arange(q) / q
        w = np.sin((yy[s] * .5 + 5 * tnoise(n, 2.2, 60 + i)[s] + 2 * g[s])) * .5 + .5
        e = np.clip(np.minimum(v, 1 - v) / .05, 0, 1)[:, None]
        joint = np.clip(np.abs(((xx[s] - r.uniform(0, n) + n / 2) % n) - n / 2) / 3, 0, 1)
        t = r.uniform(.8, 1.2)
        c[s] = (np.array([.40, .315, .26]) * t * (1 + .22 * (w - .5) + .10 * g[s])[..., None]) * (.25 + .75 * e * joint)[..., None]
        h[s] = 2.5 * e * joint + .5 * w
    fr = np.clip(tnoise(n, 1.5, 71) * .6 - .15, 0, .85)[..., None]
    png(OUT + '/tex_wood.png', c * (1 - fr) + np.array([.62, .70, .78]) * fr); png(OUT + '/tex_wood_n.png', normal_map(h, .45))


def tex_silver(n=512):
    a, f = tnoise(n, 1.5, 81), tnoise(n, .8, 82)
    yy, xx = np.mgrid[0:n, 0:n] / n
    # pasy grawerunku: podzialka katowa i fala, jak na kole nawigacyjnym
    v = (yy * 4) % 1; u = xx * 24
    tick = (np.abs(u % 1 - .5) > .44) & (v > .12) & (v < np.where((np.floor(u + .5) % 6) == 0, .5, .3))
    line = (np.abs(v - .10) < .012) | (np.abs(v - .90) < .012) | (np.abs(v - .70 - .07 * np.sin(xx * 2 * math.pi * 8)) < .014)
    k = (tick | line).astype(float)
    k = (k + np.roll(k, 1, 0) + np.roll(k, 1, 1) + np.roll(k, -1, 0) + np.roll(k, -1, 1)) / 5
    c = np.array([.60, .66, .74]) * (1 + .06 * a + .04 * f)[..., None] * (1 - .62 * k)[..., None]
    png(OUT + '/tex_silver.png', c); png(OUT + '/tex_silver_n.png', normal_map(.3 * a + .15 * f - 2.2 * k, .5))


# ————————————————————————— narzedzia —————————————————————————
def facet(P):
    """siatka -> plaskie scianki: kazdy wewnetrzny wiersz i kolumna podwojone, normalna na czworokat (zdegenerowane paski wypadaja przy eksporcie)."""
    P = np.asarray(P, float); nv, nu = P.shape[0] - 1, P.shape[1] - 1
    a, b, c, d = P[:-1, :-1], P[:-1, 1:], P[1:, 1:], P[1:, :-1]
    N = np.cross(c - a, d - b); N /= np.maximum(np.linalg.norm(N, axis=2, keepdims=True), 1e-9)
    iv = np.repeat(np.arange(nv + 1), 2)[1:-1]; iu = np.repeat(np.arange(nu + 1), 2)[1:-1]
    qv = np.repeat(np.arange(nv), 2); qu = np.repeat(np.arange(nu), 2)
    return P[iv][:, iu], N[qv][:, qu]


def fgrid(b, P, mat, out, **k):
    """scianki; out: punkt wewnetrzny, od ktorego normalne maja odchodzic."""
    Q, N = facet(P)
    m = np.abs(N).sum(2) > .1
    b.grid(Q, mat, N=N, flip=(((Q[m] - np.asarray(out, float)) * N[m]).sum(1)).mean() < 0, **k)


def corners(f):
    n = len(f['R']); a = np.arange(n + 1) * 2 * math.pi / n; R = np.array(f['R'] + f['R'][:1])
    return np.stack([f['x'] + R * np.sin(a), f['z'] + R * np.cos(a)], -1)


def outline(f, sub):
    c = corners(f)
    return np.concatenate([c[i] + (c[i + 1] - c[i]) * np.arange(sub)[:, None] / sub for i in range(len(c) - 1)] + [c[-1:]])


def up(P):
    return np.tile([0., 1., 0.], P.shape[:2] + (1,))


def top_of(b, f, mat='ice', col=ICE, tile=64, nr=3):
    """gorna plaszczyzna kry: UV z polozenia, wiec bez szwow miedzy krami."""
    q = outline(f, 4 if b.lod == 0 else 1); c = np.array([f['x'], f['z']])
    p = c + (q[None] - c) * np.linspace(1, 0.002, nr + 1)[:, None, None]
    P = np.stack([p[..., 0], np.full(p.shape[:2], float(f['y'])), p[..., 1]], -1)
    b.grid(P, mat, uvs=(P[..., 0] / tile, P[..., 2] / tile), N=up(P), col=col, var=.12)


def cliff(b, f, seed):
    """lod pod kra: pekniety prog i klin schodzacy w dol, ten sam obrys co bryla kolizji (ROCK)."""
    q = outline(f, (4, 2, 1)[b.lod]); c = np.array([f['x'], f['z']]); n = len(q) - 1
    y, W, H = f['y'], f['wall'], f['deep']
    rows = [(1, y)]
    m = 2 if b.lod == 0 else 1
    for i in range(1, m + 1):
        rows.append((1.0 - .012 * i, y - W * .5 * i / m)); rows.append((1.02 - .03 * i, y - W * .5 * i / m - .8))
    rows.append((.985, y - W))
    for t in np.linspace(0, 1, (9, 6, 4)[b.lod])[1:]:
        rows.append(((1 - t ** 1.55) ** .8 if t < 1 else .004, y - W - H * t))
    P = []
    a = np.arange(n + 1) / n * 2 * math.pi
    for i, (s, yy) in enumerate(rows):
        k = min(1, max(0, i - 1) / 4); d = np.stack([np.sin(a), np.cos(a), np.full(n + 1, yy * .02)], -1)
        j = 1 + k * (.19 * noise3(d * 3.1 + seed, 1.0, seed) + .10 * noise3(d * 9 + seed, 1.0, seed + 1))
        yn = yy + k * (H * .055) * noise3(d * 5 + seed * 2, 1.0, seed + 2)
        p = c + (q - c) * (s * j)[:, None]
        p[-1] = p[0]; yn[-1] = yn[0]
        P.append(np.stack([p[:, 0], yn if s > .01 else np.full(n + 1, yy), p[:, 1]], -1))
    b.w = .30
    fgrid(b, np.array(P), 'ice', (c[0], y - W, c[1]), col=ICE, var=.22, tile=70, dirt=(y - W - H, y - 4, DEEP))
    b.w = 1


def icicles(b, f, seed, n):
    """wielkie sople zwisajace spod kry: kazda ma inna sylwetke."""
    g = np.random.default_rng(seed); y, W, H = f['y'], f['wall'], f['deep']; r0 = float(np.mean(f['R']))
    for i in range(n):
        a = i * 2.39996 + g.uniform(-.3, .3); s = g.uniform(.30, .80); q = (1 - s ** 1.25) ** (1 / 1.55)
        r, h = r0 * g.uniform(.07, .13), H * g.uniform(.45, .95)
        b.key = '%sIce%d' % (f['id'], i)
        b.push(move(f['x'] + math.sin(a) * r0 * s, y - W - H * q + r, f['z'] + math.cos(a) * r0 * s) @ rot((1, 0, 0), 180)); b.w = .3
        crystal(b, 0, 0, 0, r, h, g.uniform(0, 7), g.uniform(0, 6), seed + i, 6); b.w = 1
        b.pop()


def drift(b, x, z, y, rx, rz, h, yaw=0, seed=0, n=18, nr=4):
    """zaspa: plaski kopczyk o postrzepionym brzegu."""
    m = b.seg(n, 8); nr = nr if b.lod == 0 else 2
    a = np.linspace(0, 2 * math.pi, m + 1); t = np.linspace(1, .001, nr + 1)[:, None]
    d = np.stack([np.sin(a), np.cos(a), np.zeros(m + 1) + seed * .37], -1)
    e = 1 + .20 * noise3(d * 1.7, 1.0, seed) + .10 * noise3(d * 4.3, 1.0, seed + 1)
    u, v = np.sin(a) * rx * e * t, np.cos(a) * rz * e * t
    cy, sy = math.cos(yaw * RAD), math.sin(yaw * RAD)
    X, Z = x + u * cy + v * sy, z - u * sy + v * cy
    P = np.stack([X, y - .06 + (h + .06) * (1 - t ** 2.2) * np.ones_like(X), Z], -1)
    b.grid(P, 'snow', uvs=(X / 26, Z / 26), col=SNOW, var=.05, wrap=True, w=.8)
    # brzeg: kanal B w dol, material gry rozsypuje go w ziarno
    b.C[-1][:, 2] = np.clip(b.C[-1][:, 0] * (.52 + .52 * np.repeat(np.clip((1 - t[:, 0]) * 2.4, 0, 1), m + 1)), 0, 1)


def slab(b, c, h, yaw, seed, taper=0.0, tilt=None, jag=.06, tile=22):
    """nieregularna plyta lupka: osmiobok, plaskie scianki, gorna plaszczyzna dokladnie na c.y + h.y."""
    r = np.random.default_rng(seed); hx, hy, hz = h
    k = min(hx, hz) * .34; s = lambda: k * r.uniform(.3, 1)
    q = np.array([(hx - s(), hz), (hx, hz - s()), (hx, -hz + s()), (hx - s(), -hz), (-hx + s(), -hz), (-hx, -hz + s()), (-hx, hz - s()), (-hx + s(), hz)])
    q = np.concatenate([q, q[:1]]); M = move(*c) @ rot((0, 1, 0), yaw)
    if tilt is not None:
        M = M @ rot(*tilt)
    b.push(M)
    e = 1 - jag * r.uniform(.2, 1, (9, 1)); e[-1] = e[0]
    t = 1 - taper
    ring = lambda s, y: np.stack([(q * s)[:, 0], np.full(9, float(y)), (q * s)[:, 1]], -1)
    P = np.array([ring(e, -hy), ring(1.0, -hy * .2), ring(1 - taper * .55, hy * .55), ring(t, hy - min(.25, hy * .3)), ring(t * .985, hy)])
    if b.lod:
        P = P[[0, 4]] if b.lod == 2 else P[[0, 2, 4]]
    fgrid(b, P, 'slate', (0, 0, 0), col=SLATE, tile=tile, var=.16)
    T = np.array([ring(t * .985, hy), ring(.002, hy)])
    b.grid(T, 'slate', uvs=(T[..., 0] / tile + seed * .31, T[..., 2] / tile), N=up(T), col=SLATE, var=.16)
    b.pop()


def crystal(b, x, z, y, r, h, lean, az, seed, n=6):
    """slup lodu: graniastoslup ze skosnym ostrzem, pochylony ku azymutowi az (radiany)."""
    g = np.random.default_rng(seed); a = np.arange(n + 1) * 2 * math.pi / n + g.uniform(0, 6)
    j = g.uniform(.82, 1.08, n + 1); j[-1] = j[0]
    b.push(move(x, y, z) @ rot((math.cos(az), 0, -math.sin(az)), lean))
    ring = lambda s, yy, k=0: np.stack([np.sin(a) * r * s * j, yy + k * np.cos(a - 1.1) * r * .55, np.cos(a) * r * s * j], -1)
    P = np.array([ring(1.05, -5), ring(1.0, h * .12), ring(.86, h * .70, 1), ring(.42, h * .90, .8), ring(.01, h)])
    fgrid(b, P, 'ice', (0, h * .4, 0), col=(.92, 1, 1), var=.12, tile=40, w=.7, dirt=(y - 4, y + h * .5, (.62, .78, .92)))
    b.pop()


def star4(b, x, z, y, r, ri, yaw=0, mat='silver', n=4, long=None, w=.5):
    """plaska gwiazda nawigacyjna (roza wiatrow): kazde ramie z dwoch polowek o innym odcieniu."""
    for i in range(n):
        for s in (-1, 1):
            a = (yaw + i * 360 / n) * RAD; e = a + s * math.pi / n; L = r * (long[i % len(long)] if long else 1)
            P = np.array([[[x, y, z], [x + L * math.sin(a), y, z + L * math.cos(a)]], [[x, y, z], [x + ri * math.sin(e), y, z + ri * math.cos(e)]]])
            b.grid(P, mat, uvs=(P[..., 0] / 20, P[..., 2] / 20), N=up(P), col=(1, 1, 1) if s > 0 else (.55, .62, .72), var=.03, w=w)
            du, dv = P[0, 1] - P[0, 0], P[1, 1] - P[0, 0]
            if np.cross(du, dv)[1] < 0:                                  # obieg zgodny z normalna w gore
                b.F[-1] = b.F[-1][:, ::-1]


# ————————————————————————— budowla —————————————————————————
def axis(b):
    b.push(move(AX['x'], 0, AX['z']))
    n = b.seg(54, 18); a = np.linspace(0, 2 * math.pi, n + 1); TW = .030
    Y0, R0 = [-6, 0, 14, 60, 150, 215, 232], [25, 19, 15.5, 12, 9, 10, 12.5]
    Y1, R1 = [-262, -240, -150, -96], [.3, 3.4, 9, 13]
    k = 1 if b.lod == 0 else 2 if b.lod == 1 else 4
    for key, ys, Y, R, w in (('axis', np.linspace(-6, 232, 72 // k + 1), Y0, R0, .8), ('needle', np.linspace(-262, -96, 28 // k + 1), Y1, R1, .35)):
        b.key = key; P = []
        for y in ys:
            f = .46 + .54 * np.abs(np.cos(1.5 * (a - y * TW))) ** .85     # trzy platy skrecone wokol osi
            r = np.interp(y, Y, R); P.append(np.stack([np.sin(a) * r * f, np.full(n + 1, y), np.cos(a) * r * f], -1))
        b.grid(np.array(P), 'ice', wrap=True, col=(.95, 1, 1), var=.10, tile=46, w=w, dirt=(-8, 40, (.66, .82, .95)))
    for i in range(3):                                                    # srebrne zyly na krawedziach platow
        for key, q, Y, R, t in (('vein', np.linspace(2, 230, 60 // k + 1), Y0, R0, .62), ('veinlow', np.linspace(-258, -110, 24 // k + 1), Y1, R1, .5)):
            b.key = key + str(i); r = np.interp(q, Y, R) + .22; c = q * TW + i * 2 * math.pi / 3
            b.tube(np.stack([np.sin(c) * r, q, np.cos(c) * r], -1), t, 'silver', 6, col=SILVER, tile=20)
    for i, (y, r) in enumerate(((52, 13.3), (112, 11.2), (172, 10.3), (-150, 9.8))):   # obrecze z podzialka
        b.key = 'collar%d' % i
        b.lathe([(r - 1, y - 2), (r + .8, y - 1.6), (r + .8, y + 1.6), (r - 1, y + 2)], 'silver', 48, col=SILVER, tile=16)
    # klatka gwiazdy: talerz, szesc zeber, iglica
    b.key = 'cage'
    b.lathe([(9, 228), (13, 231), (15.5, 233), (15.5, 234.4), (6, 235.4), (1, 235.6)], 'silver', 36, col=SILVER, tile=18)
    for i in range(6):
        b.key = 'rib%d' % i
        t = np.linspace(0, 1, b.seg(16, 5) + 1); q = np.sin(t * math.pi) ** .75 * 5.5 + 13.5 * (1 - t ** 2.2) + .6; c = i * math.pi / 3 + .3
        b.tube(np.stack([np.sin(c) * q, 234 + 41 * t, np.cos(c) * q], -1), .95 - .35 * t, 'silver', 7, col=SILVER, tile=16)
    b.key = 'spire'
    b.lathe([(1.6, 273), (3.4, 275), (2.2, 277.5), (1.1, 282), (.05, 304)], 'silver', 12, hard=False, col=SILVER, tile=16)
    b.pop()


def steps(b, id):
    f, lip = FL[id], FL[id + 'Lip']
    a, c = np.array(f['a'], float), np.array(f['b'], float); L = np.linalg.norm(c - a); u = (c - a) / L
    yaw = math.atan2(u[0], u[1]) / RAD; n, h, W = f['n'], (f['y1'] - f['y0']) / f['n'], f['w']; d = L / n
    g = np.random.default_rng(len(id) * 7)
    for i in range(n):
        b.key = '%s%d' % (id, i); y = f['y0'] + (i + 1) * h; p = a + u * (i + .5) * d; e = g.uniform(.1, .6)
        slab(b, (p[0], y - 1.0, p[1]), (W + e, 1.0, d / 2 + .12), yaw, i + 5, jag=.03)
        s = 1 if i % 2 else -1; q = p + np.array([u[1], -u[0]]) * s * W * g.uniform(.62, .85)
        if b.lod == 0:
            b.key = '%ss%d' % (id, i); drift(b, q[0], q[1], y, W * .26, d * .42, .22, yaw, i, n=12, nr=3)
    # warga: wielka plyta wchodzaca w kre
    a2, c2 = np.array(lip['a']), np.array(lip['b']); q = (a2 + c2) / 2; m = np.linalg.norm(c2 - a2) / 2
    b.key = id + 'Lip'; slab(b, (q[0], lip['y'] - 1.45, q[1]), (W + 1.2, 1.5, m + .4), yaw, 77, jag=.02)
    # lodowa belka pod schodami
    b.key = id + 'Beam'
    b.push(move(a[0], 0, a[1]) @ rot((0, 1, 0), yaw)); P = []
    for t in np.linspace(0, 1, 7 if b.lod == 0 else 4):
        z = -3 + (L + 9) * t; yy = f['y0'] + (f['y1'] - f['y0']) * min(1, max(0, (z / L))) - 2.0; k = 7 + 9 * math.sin(math.pi * (.12 + .76 * t)) + g.uniform(-2, 2)
        w = W * (.92 + g.uniform(-.06, .06))
        P.append([[w, yy, z], [w * .9, yy - k * .55, z], [g.uniform(-3, 3), yy - k * 1.35, z], [-w * .9, yy - k * .5, z], [-w, yy, z]])
    fgrid(b, np.array(P), 'ice', (0, (f['y0'] + f['y1']) / 2, L / 2), col=ICE, tile=50, var=.15)
    b.pop()


def ship(b):
    s = D['ship']; b.push(move(s['x'], s['y'], s['z']) @ rot((0, 1, 0), s['yaw']) @ rot((0, 0, 1), 11) @ rot((1, 0, 0), -3))   # +Z = dziob
    # ksztalt kadluba: polszerokosc i wysokosc burty wzdluz osi
    zz = np.array([-40, -34, -22, -8, 8, 20, 30, 37, 42.]); hb = np.array([5.5, 8, 10.3, 11, 10.6, 8.8, 5.8, 2.6, .25]); top = np.array([13, 11.5, 8.6, 7, 7.2, 8.8, 11.4, 14, 17.])
    B = lambda z: np.interp(z, zz, hb); H = lambda z: np.interp(z, zz, top)
    form = lambda t: (1 - np.maximum(0, 1 - t) ** 2.6) ** .62 * (1 + .10 * t)
    v = np.linspace(0, 1, 7)[:, None]; m = b.seg(28, 9)
    for sd in (1, -1):
        for part, (z0, z1, cut_) in enumerate(((-40, -12, .62), (-12, 42, 1.0)) if sd > 0 else ((-40, 42, 1.0),)):
            z = np.linspace(z0, z1, max(4, int(m * (z1 - z0) / 82)) + 1)
            t = v * (1 - (1 - cut_) * (.7 + .5 * np.sin(z * 1.9) ** 2))     # burta wylamana przy rufie: widac wregi
            w = B(z) * form(t); y = -6 + (H(z) + 6) * t
            for lay, off in (('out', 0), ('in', .7)):
                b.key = 'hull%s%d%d' % (lay, sd, part)
                P = np.stack([sd * np.maximum(w - off, .05), y, np.tile(z, (7, 1))], -1)
                b.grid(P, 'wood', flip=(sd > 0) == (lay == 'out'), uvs=(P[..., 2] / 22, t * 1.1 + .02 * part), col=WOOD if lay == 'out' else (.62, .60, .62), var=.18)
            if cut_ == 1:
                b.key = 'gun%d%d' % (sd, part)
                b.tube(np.stack([sd * (w[-1] - .3), y[-1] + .3, z], -1), .75, 'wood', 6, col=(1, .97, .94), tile=12)
    for i, z in enumerate(np.linspace(-36, 30, 12)):                        # wregi
        if b.lod == 2 and i % 2:
            continue
        for sd in (1, -1):
            b.key = 'frame%d_%d' % (i, sd); t = np.linspace(.05, 1.12 if sd > 0 and z < -10 else 1.0, 8 if b.lod == 0 else 5)
            b.tube(np.stack([sd * np.maximum(B(z) * form(t) - .9, .2), -6 + (H(z) + 6) * t, np.full_like(t, z)], -1), .62, 'wood', 5, col=(.9, .86, .84), tile=9)
    b.key = 'stem'; b.tube([(0, -5, 38), (0, 6, 41.6), (0, 14, 43), (0, 19.5, 42.4), (0, 23, 39.6), (0, 24, 36.4)], [1.3, 1.3, 1.15, 1, .8, .5], 'wood', 8, tile=10, cap=True)
    b.key = 'stern'; b.tube([(0, -5, -38), (0, 6, -40.4), (0, 13, -41.5), (0, 18, -43.5)], [1.3, 1.2, 1.1, .7], 'wood', 8, tile=10, cap=True)
    P = np.array([[[-5.6, 13, -40], [5.6, 13, -40]], [[-4.2, 4, -39.6], [4.2, 4, -39.6]], [[-.5, -5, -38.6], [.5, -5, -38.6]]])
    b.key = 'transom'; b.grid(P, 'wood', col=WOOD, tile=20, flip=False); b.key = 'transom2'; b.grid(P + [0, 0, .5], 'wood', col=(.6, .6, .62), tile=20, flip=True)
    for i, z in enumerate(np.arange(4, 34, 2.7)):                           # resztki pokladu na dziobie
        w = B(z) - 1.6
        if w > 1:
            b.key = 'deck%d' % i; b.box((0, H(z) - 3.2 + .12 * (i % 3), z), (w, .25, 1.2), 0, 'wood', faces='YXxyzZ' if b.lod == 0 else 'Y', col=(.95, .95, 1), tile=20)
    b.key = 'mast'; b.lathe([(1.7, -4), (1.6, 10), (1.45, 24), (1.2, 25.5)], 'wood', 10, hard=False, cz=-2, tile=12)
    b.key = 'splint'
    for i in range(5):
        a = i * 1.26; b.tube([(math.sin(a) * .9, 24, -2 + math.cos(a) * .9), (math.sin(a) * 1.0, 27 + 1.7 * math.sin(i * 2.2), -2 + math.cos(a) * 1.0)], [.55, .06], 'wood', 4, tile=8)
    b.key = 'fallen'; b.tube([(2, 9.5, -6), (17, 6.5, -16), (31, 1.2, -25)], [1.15, 1.0, .75], 'wood', 9, tile=12, cap=True)
    b.key = 'yard'; b.tube([(12, 9, -21), (18, 6.6, -16.6), (24, 1, -9)], [.4, .6, .35], 'wood', 7, tile=12)
    b.key = 'hook'; b.tube([(0, 23.6, 36.6), (0, 23.2, 34.6), (0, 21.8, 34)], .22, 'silver', 5, tile=8)
    b.key = 'pile1'; drift(b, 0, 14, 3.9, 6.5, 13, 1.7, 0, 91); b.key = 'pile2'; drift(b, .5, -20, -2.5, 8, 15, 2.6, 0, 92)
    b.pop()
    # tafle lodu i zaspa scisniete wokol kadluba: d wzdluz statku, o w poprzek
    q0 = np.array([s['x'], s['z']]); u = np.array([math.sin(s['yaw'] * RAD), math.cos(s['yaw'] * RAD)]); p = np.array([u[1], -u[0]])
    for i, (d, o, r, h) in enumerate(((-34, 13, 3.4, 9), (-22, 15.5, 4.4, 13), (-4, 15, 3, 8), (14, 14.5, 4.6, 12), (26, 11, 3, 8), (-38, -9, 3.2, 8), (34, -7.5, 2.6, 6))):
        b.key = 'jam%d' % i; q = q0 + u * d + p * o; e = p * o
        crystal(b, q[0], q[1], s['y'], r, h, 24, math.atan2(e[0], e[1]) + .3 * math.sin(i * 2.7), 60 + i, 5)
    for i, (d, o, rx, rz, h) in enumerate(((0, -11.5, 3.2, 34, .5), (4, 12.5, 4.2, 36, .5))):
        b.key = 'berm%d' % i; q = q0 + u * d + p * o; drift(b, q[0], q[1], s['y'], rx, rz, h, s['yaw'], 70 + i, n=30)


def on_way(m):
    """czy punkt lezy w pasie schodow albo kladki."""
    for s in ('lower', 'grand', 'gang'):
        a, c = np.array(FL[s]['a']), np.array(FL[s]['b']); L = np.linalg.norm(c - a); v = (c - a) / L; d = m - a
        if abs(d @ np.array([v[1], -v[0]])) < FL[s]['w'] + 5 and -16 < d @ v < L + 16:
            return True
    return False


def build(lod, rects):
    b = Mesh(lod, rects)
    # 1. kry; snieg nawiany na brzegi, z przerwami na przejscia
    for i, k in enumerate(('heart', 'mid', 'landing', 'wreck')):
        f = FL[k]; b.key = k; top_of(b, f, nr=4 if k == 'heart' else 3); b.key = k + 'Cliff'; cliff(b, f, 11 + i * 3); icicles(b, f, 900 + i * 20, (11, 5, 7, 6)[i])
        q = outline(f, 1); c = np.array([f['x'], f['z']]); g = np.random.default_rng(40 + i)
        for j in range(len(q) - 1):
            m = (q[j] + q[j + 1]) / 2; e = q[j + 1] - q[j]; m = c + (m - c) * (1 - g.uniform(5.5, 8) / np.linalg.norm(m - c))
            if not on_way(m):
                b.key = '%sEdge%d' % (k, j)
                drift(b, m[0], m[1], f['y'], 5.2, np.linalg.norm(e) * .43, .5, math.atan2(e[0], e[1]) / RAD, 100 + i * 20 + j, n=22)
    # 2. kopiec opiekuna: tafle jedna na drugiej
    for k in ('p3', 'p2', 'p1', 'top'):
        f = FL[k]; b.key = k; q = outline(f, 1); t = k == 'top'
        P = np.array([[[x, f['y'] - 1.02, z] for x, z in q], [[x, f['y'], z] for x, z in q]])
        fgrid(b, P, 'ice', (f['x'], f['y'], f['z']), col=(.95, 1, 1), tile=40); b.key = k + 'T'
        top_of(b, f, 'snow' if t else 'ice', SNOW if t else (.95, 1, 1), 26 if t else 64, 2)
    # 3. roza wiatrow w lodzie wokol kopca: polnoc (-Z) wskazuje os swiata
    y = FL['heart']['y']
    b.key = 'rose'; star4(b, 0, 0, y + .05, 61, 9, 45); star4(b, 0, 0, y + .08, 84, 11, 0, long=(1, .93, .70, .93))
    b.key = 'roseR'
    for r0, r1 in ((62.4, 63.6), (66, 66.7)):
        b.ringfloor(r0, r1, y + .06, 'silver', n=96, tile=20, w=.5)
    for i in range(48):
        if i % 6 and b.lod < 2:
            b.key = 'tick%d' % i; b.push(rot((0, 1, 0), i * 7.5)); e = 61 if i % 3 == 0 else 62.6
            P = np.array([[[-.35, y + .06, 66], [.35, y + .06, 66]], [[-.35, y + .06, e], [.35, y + .06, e]]])
            b.grid(P, 'silver', N=up(P), tile=20, w=.5); b.pop()
    p = D['pad']
    b.key = 'padstar'; star4(b, p['x'], p['z'], p['y'] + .05, 34, 5, 8, long=(1, .62)); star4(b, p['x'], p['z'], p['y'] + .08, 15, 3, 53)
    b.key = 'padring'; b.ringfloor(38, 38.9, p['y'] + .05, 'silver', cx=p['x'], cz=p['z'], n=72, tile=20, w=.5)
    # 4. os swiata, 5. schody z plyt lupka
    axis(b)
    for k in ('lower', 'grand', 'gang'):
        steps(b, k)
    # 6. menhiry, krysztaly, kopce drogowskazowe
    for i, q in enumerate(S('menhir')):
        h = q['y1'] - q['y0']; b.key = 'menhir%d' % i
        slab(b, (q['x'], q['y0'] + h / 2 - 1.5, q['z']), (q['hw'], h / 2 + 1.5, q['hd']), q['yaw'], 200 + i, taper=.34, tilt=((1, 0, .4), (-3, 3, 2, -2, 3)[i]), jag=.10, tile=30)
        # znak gwiazdy na licu od strony kopca
        b.key = 'glyph%d' % i; s = 1 if -q['x'] * math.sin(q['yaw'] * RAD) - q['z'] * math.cos(q['yaw'] * RAD) > 0 else -1
        b.push(move(q['x'], q['y0'] + h * .60, q['z']) @ rot((0, 1, 0), q['yaw'] + (0 if s > 0 else 180)) @ rot((1, 0, 0), 90))
        star4(b, 0, 0, q['hd'] * .93 + .25, 3.6, .7, 0, 'frost', long=(1.25, .8)); b.pop()
        b.key = 'mdrift%d' % i; drift(b, q['x'], q['z'], q['y0'], q['hw'] + 2.2, q['hd'] + 2.1, 1.3, q['yaw'], 300 + i)
    g = np.random.default_rng(17)
    for i, q in enumerate(S('shard')):
        h = q['y1'] - q['y0']; az = g.uniform(0, 6.28)
        b.key = 'shard%d' % i; crystal(b, q['x'], q['z'], q['y0'], q['r'], h, 4, az, 400 + i)
        for j in range(3):
            t = az + 2.1 * j + g.uniform(-.4, .4); r = q['r'] * g.uniform(.38, .6); hh = h * g.uniform(.28, .55); lean = g.uniform(12, 24)
            if lod < 2:
                b.key = 'shard%d_%d' % (i, j)
                crystal(b, q['x'] + math.sin(t) * q['r'] * .75, q['z'] + math.cos(t) * q['r'] * .75, q['y0'], r, hh, lean, t, 450 + i * 5 + j, 5)
    for i, q in enumerate(S('cairn')):
        y = q['y0']; g = np.random.default_rng(500 + i)
        for j, (r, h) in enumerate(((3.3, .8), (2.7, .65), (2.9, .5), (2.0, .6), (1.5, .45))):
            b.key = 'cairn%d_%d' % (i, j); dx, dz, yw = g.uniform(-.3, .3), g.uniform(-.3, .3), g.uniform(0, 180)
            if lod == 0 or j in (0, 2):
                slab(b, (q['x'] + dx, y + h, q['z'] + dz), (r, h, r * .86), yw, 510 + i * 7 + j, jag=.12, tile=10)
            y += 2 * h - .04
        b.key = 'lampfoot%d' % i
        b.lathe([(1.15, y), (1.15, y + .3), (.5, y + .6)], 'silver', 10, cx=q['x'], cz=q['z'], col=SILVER, tile=8)
    # 7. wrak i kompas
    ship(b)
    q = S('dioptra')[0]; b.key = 'diobase'
    slab(b, (q['x'], q['y0'] + 1.0, q['z']), (3.3, 1.0, 3.1), 20, 601, tile=10); b.key = 'diocol'
    b.lathe([(1.5, q['y0'] + 2), (1.0, q['y0'] + 3.2), (.95, q['y0'] + 6.4), (2.2, q['y0'] + 7.4), (2.6, q['y0'] + 8), (.1, q['y0'] + 8)], 'silver', 20, cx=q['x'], cz=q['z'], col=SILVER, tile=8)
    # 8. slady lapek: od kopca do kladki wraku
    if lod == 0:
        a, c = np.array([26., 6.]), np.array(FL['gangLip']['b']); v = (c - a) / np.linalg.norm(c - a); nn = np.array([-v[1], v[0]])
        for i in range(int(np.linalg.norm(c - a) / 4.2) - 3):
            m = a + v * (12 + i * 4.2) + nn * ((1.3 if i % 2 else -1.3) + 2.5 * math.sin(i * .55)); b.key = 'paw%d' % i
            for dx, dz, r in ((0, 0, .72), (-.75, 1.0, .3), (-.25, 1.3, .32), (.3, 1.3, .32), (.78, 1.0, .3)):
                e = m + v * dz + nn * dx; t = np.linspace(0, 2 * math.pi, 9)
                P = np.stack([np.stack([e[0] + np.sin(t) * r * k, np.full(9, FL['heart']['y'] + .09), e[1] + np.cos(t) * r * k], -1) for k in (1, .01)])
                b.grid(P, 'snow', N=up(P), col=(.80, .88, 1), var=0, w=.6)
    # wieksze laty sniegu poza droga
    for i, (x, z, k, rx, rz, h, yaw) in enumerate(((-62, 30, 'heart', 20, 34, .45, 20), (70, -30, 'heart', 18, 30, .45, -30), (-40, -95, 'heart', 26, 14, .5, 10), (52, 72, 'heart', 16, 10, .4, 40), (38, -104, 'heart', 22, 12, .5, -12),
                                               (-186, 268, 'landing', 13, 30, .45, 5), (-140, 318, 'landing', 26, 9, .45, 8), (-140, 222, 'landing', 24, 10, .4, -8), (22, 276, 'mid', 18, 10, .4, 20), (232, 96, 'wreck', 24, 12, .45, 50), (176, 92, 'wreck', 12, 9, .4, 0))):
        b.key = 'patch%d' % i; drift(b, x, z, FL[k]['y'], rx, rz, h, yaw, 700 + i, n=30, nr=5)
    return b


def mech():
    out = {}
    def node(name):
        m = Mesh(0); m.key = name; out[name] = m
        return m
    white = dict(col=(1, 1, 1), var=0)
    m = node('star')                                                       # gwiazda przewodnia
    ph = (1 + 5 ** .5) / 2; V = [q for s in (1, -1) for t in (ph, -ph) for q in ((s, t, 0), (0, s, t), (t, 0, s))]
    m.ball((0, 0, 0), 5.2, 'glow', 14, **white)
    for i, v in enumerate(V + [(0, 0, 1), (0, 0, -1), (1, 0, 0), (-1, 0, 0), (0, 1.9, 0), (0, -1.9, 0)]):
        v = np.array(v, float); L = np.linalg.norm(v); d = v / L; e = 9.5 if i < 12 else 13 * max(1, L * .8)
        m.tube([d * 3, d * 4.6, d * e], [1.9, 1.5, .03], 'glow', 5, up=(.3, 1, .2), **white)
    m = node('lamp')                                                        # latarenka na kopcu: krysztal w srebrnej klatce
    m.lathe([(.05, -1.5), (.95, -.4), (.95, .5), (.05, 1.7)], 'frost', 6, **white)
    m = node('lampcage')
    for i in range(3):
        a = i * 2.0944; m.tube([(math.sin(a) * .5, -1.9, math.cos(a) * .5), (math.sin(a) * 1.35, -.3, math.cos(a) * 1.35), (math.sin(a) * 1.2, .9, math.cos(a) * 1.2), (0, 2.3, 0)], .13, 'silver', 4, tile=5)
    m = node('dioring')                                                     # kompas-dioptra: pierscien z podzialka
    m.lathe([(3.6, -.35), (4.3, -.35), (4.3, .35), (3.6, .35), (3.6, -.35)], 'silver', 48, tile=7)
    m.lathe([(3.0, -.1), (3.3, -.1), (3.3, .1), (3.0, .1), (3.0, -.1)], 'silver', 36, col=(.7, .76, .85), tile=7)
    m = node('diorule')                                                     # alidada z celownikami
    m.box((0, 0, 0), (.32, .12, 4.7), 0, 'silver', tile=7)
    for s in (-1, 1):
        m.box((0, .9, 4.2 * s), (.42, .9, .10), 0, 'silver', tile=7)
    m.lathe([(.05, .1), (.55, .3), (.05, .9)], 'frost', 8, **white)
    m = node('shiplamp')
    m.lathe([(1.1, -2.2), (1.35, -1.9), (1.35, -1.5), (.9, -1.4)], 'silver', 8, tile=6); m.lathe([(1.0, 1.2), (1.4, 1.3), (.3, 2.5), (.05, 2.7)], 'silver', 8, tile=6)
    m.lathe([(.85, -1.4), (1.0, 0), (.85, 1.2)], 'frost', 8, hard=False, **white)
    for i in range(4):
        a = i * math.pi / 2; m.tube([(math.sin(a) * 1.15, -1.6, math.cos(a) * 1.15), (math.sin(a) * 1.2, 1.3, math.cos(a) * 1.2)], .12, 'silver', 4, tile=5)
    return out


def textures():
    tex_ice(); tex_snow(); tex_slate(); tex_wood(); tex_silver()


run('polaris', D, ('ice', 'snow', 'slate', 'silver', 'wood', 'glow', 'frost'), build, mech, textures, ('assets/living/b_polaris.glb', 44, 200), dist=60)
