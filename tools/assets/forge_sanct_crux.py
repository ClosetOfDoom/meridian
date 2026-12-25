# Sanktuarium Acruxa ("Cztery Strony"): Krzyz Poludnia z szesciokatnych slupow bazaltu, cztery filary stron swiata, mapa z patykow, lodz z kleszczowym zaglem, misa z woda (Blender 5.2, bez platnych uslug).
#   sh tools/assets/sanct-build.sh crux KATALOG_ROBOCZY [--no-bake] [--tex] [--spp 256]
# Uklad czytany z motion/sanctuaries/crux.js, wiec siatka zgadza sie z fizyka gry. Lustro wody, znaki na filarach, gwiazdy i mapa z pamieci powstaja w motion/sanctuaries/crux-view.js.
import sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_sanct_run import *
D = layout_of('crux')
S = lambda k: [q for q in D['solids'] if q['k'] == k]
FL = {f['id']: f for f in D['floors']}
HR = D['hex']['r']; SQ = math.sqrt(3)
W1 = (1, 1, 1); BASALT = np.array([.125, .140, .185]); LICHEN = np.array([.025, .235, .215]); RUST = np.array([.27, .11, .05]); TEAK = (.42, .17, .07); PALEW = (.72, .44, .22); ROPE = (.70, .50, .28); SHELL = (.50, .34, .27)


# ————————————————————————— tekstury —————————————————————————
def tex_basalt(n=768):
    """bazalt: drobne pecherzyki, pionowe spekania, jasniejsze przetarcia; barwe daje kolor wierzcholkow."""
    a, m, f = tnoise(n, 1.9, 3), tnoise(n, 1.35, 4), tnoise(n, .7, 5); r = np.random.default_rng(2); yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); h = np.zeros((n, n))
    for px, py, s in np.c_[r.uniform(0, n, (900, 2)), r.uniform(1.4, 5, 900) * np.where(r.uniform(size=900) > .93, 2, 1)]:
        x0, y0 = int(px), int(py); w = int(s) + 2; iy, ix = np.mgrid[y0 - w:y0 + w + 1, x0 - w:x0 + w + 1]; q = np.clip(1 - np.hypot(ix - px, iy - py) / s, 0, 1); h[iy % n, ix % n] = np.maximum(h[iy % n, ix % n], q)
    cr = np.exp(-(tnoise(n, 2.0, 8) / .035) ** 2) * np.clip(.3 + m, 0, 1); v = np.clip(.62 + .12 * a + .10 * m + .05 * f, 0, 1)[..., None] * np.array([1, 1, 1.02]); png(OUT + '/tex_basalt.png', v * (1 - .55 * np.minimum(h * 1.6, 1) - .45 * cr)[..., None]); png(OUT + '/tex_basalt_n.png', normal_map(.8 * m + .25 * f - 2.6 * h - 1.4 * cr, .5))


def tex_wood(n=512):
    k = 4; r = np.random.default_rng(2); xx = np.arange(n)[None] * np.ones((n, 1)); q = n / k; i = np.minimum((xx // q).astype(int), k - 1); u = xx / q - i; st = r.uniform(-1, 1, k)[i]; w = tnoise(n, 2.1, 3)
    s = np.fft.ifft2(np.fft.fft2(np.random.default_rng(5).standard_normal((n, n))) * np.exp(-(np.fft.fftfreq(n)[:, None] * 90) ** 2) * np.exp(-(np.fft.fftfreq(n)[None] * 5) ** 2)).real; s /= s.std(); g = np.sin((u * 5 + st * 7 + w) * 2 * math.pi); seam = np.clip(1 - np.minimum(u, 1 - u) * q / 3, 0, 1)
    png(OUT + '/tex_wood.png', np.array([.80, .77, .72]) * (1 + .07 * st + .06 * g + .08 * s)[..., None] * (1 - .8 * seam)[..., None]); png(OUT + '/tex_wood_n.png', normal_map(.6 * g + .7 * s - 4 * seam, .45))


def tex_sail(n=640):
    """zagiel z plecionki pandanusa: jodelka pasm, pas czerwonych zebow i gwiazda-krzyz."""
    yy, xx = np.mgrid[0:n, 0:n] / n; k = 40; i = (xx * k).astype(int); j = (yy * k).astype(int); over = ((i + 2 * j) % 4) < 2; u = np.where(over, yy * k % 1, xx * k % 1); rib = np.sin(u * math.pi); r = np.random.default_rng(3); t = r.uniform(-1, 1, (k + 1, k + 1))[j, i]; a = tnoise(n, 1.8, 4)
    c = np.array([.80, .62, .38]) * (.74 + .26 * rib + .07 * t + .05 * a)[..., None]; z = np.abs(((xx * 10) % 1) - .5) * 2; band = (yy > .52) & (yy < .74); red = band & ((yy - .52) / .22 > z); c = np.where(red[..., None], c * [.92, .26, .16], c); c = np.where((((yy > .485) & (yy < .505)) | ((yy > .755) & (yy < .775)))[..., None], c * [.30, .20, .20], c)
    png(OUT + '/tex_sail.png', c); png(OUT + '/tex_sail_n.png', normal_map(1.6 * rib + .3 * a, .4))


# ————————————————————————— bazalt —————————————————————————
def mid(i, j):
    return 1.5 * HR * i, SQ * HR * (j + .5 * (i % 2))


CELL = {}
for _k, _runs in D['hex']['cells'].items():
    for _i, _a, _b in _runs:
        for _j in range(_a, _b + 1):
            CELL[(_i, _j)] = _k
HA = np.arange(6) * math.pi / 3 + math.pi / 6                     # naroza slupka: krawedzie patrza w ±z
NB = lambda i, j: [(i, j + 1), (i + 1, j + (i % 2)), (i + 1, j - 1 + (i % 2)), (i, j - 1), (i - 1, j - 1 + (i % 2)), (i - 1, j + (i % 2))]


def tread(z):
    f = FL['road']; a, c = f['a'][1], f['b'][1]; s = a - z; d = (a - c) / f['n']; h = (f['y1'] - f['y0']) / f['n']
    return f['y1'] if s > a - c else f['y0'] + (min(f['n'] - 1, max(0, int(s // d))) + 1) * h


def columns():
    """slupki: gora (y), dol, barwa."""
    g = np.random.default_rng(4); out = {}
    for (i, j), k in CELL.items():
        x, z = mid(i, j); f = FL.get(k, {}); u = g.uniform(); y = tread(z) if k == 'road' or k == 'landing' and abs(x) <= FL['road']['w'] and z < FL['road']['a'][1] else f['y']
        if 'R' in f:
            d = math.hypot(x - f['x'], z - f['z']); R = np.mean(f['R']); q = min(1, d / R) if R > 14 else .5; t = (1 - q ** 1.25) ** .645; low = y - f['wall'] * (.8 + .5 * u) - f['deep'] * t * (.80 + .28 * g.uniform())
        else:
            e = abs(x) if k in ('road', 'armN') else abs(z); low = y - (15 - .45 * e) * (.75 + .5 * u)
        flatz = math.hypot(x, z) < 46 or k == 'road'; w = noise3(np.array([[x, 0, z]]) * 1.0, .035, 6)[0]; m = np.clip(.5 + .8 * w + .35 * g.uniform(-1, 1), 0, 1) ** 2.2 * .8
        c = BASALT * g.uniform(.74, 1.22) * (1 - m) + LICHEN * g.uniform(.8, 1.15) * m; c = c * .55 + RUST * .45 if g.uniform() > .955 else c
        out[(i, j)] = (x, z, y + (0 if flatz else g.uniform(-.14, .14)), low, c)
    return out


def basalt(b):
    C = columns(); groups = {}
    for k, v in CELL.items():
        groups.setdefault(v, []).append(k)
    bev = .42 if b.lod == 0 else 0
    for name, cells in groups.items():
        P, N, U, L, F, Cc = [], [], [], [], [], []; xs = np.array([C[c][:2] for c in cells]); lo = xs.min(0) - HR; sz = xs.max(0) + HR - lo; SP, SN, SU, SL, SF, SC = [], [], [], [], [], []; quads = []; BP, BL, BF, BC = [], [], [], []
        for c in cells:
            x, z, y, low, col = C[c]; ring = lambda r: np.stack([x + np.sin(HA) * r, z + np.cos(HA) * r], -1); o = len(P); inner = ring(HR - bev * 1.3)
            for q in inner:
                P.append((q[0], y, q[1])); N.append((0, 1, 0))
            F += [(o, o + 1, o + 2), (o, o + 2, o + 3), (o, o + 3, o + 5), (o + 3, o + 4, o + 5)]; Cc += [col] * 6; o2 = len(P)
            if bev:                                                                        # sfazowana krawedz slupka
                for q, a in zip(ring(HR + .01), HA):
                    P.append((q[0], y - bev, q[1])); N.append((math.sin(a), 1, math.cos(a)))
                Cc += [col * .55] * 6
                for e in range(6):
                    h = (e + 1) % 6; F += [(o + e, o2 + e, o2 + h), (o + e, o2 + h, o + h)]
            r0 = ring(HR); m = len(BP); BP += [(q[0], low, q[1]) for q in r0]; BF += [(m, m + 2, m + 1), (m, m + 3, m + 2), (m, m + 5, m + 3), (m + 3, m + 5, m + 4)]; BC += [col * .6] * 6
            for e in range(6):                                                            # sciany tylko tam, gdzie sasiad ich nie zaslania
                h = (e + 1) % 6; am = HA[e] + math.pi / 6; nx, nz = math.sin(am), math.cos(am); nb = C.get(cell_at(x + nx * SQ * HR, z + nz * SQ * HR)); spans = [(y - bev, low)] if nb is None else [s for s in ((y - bev, max(nb[2] - bev, low)), (min(nb[3], y), low)) if s[0] - s[1] > (.06, .06, 3)[b.lod]]
                for t1, t0 in spans:
                    quads.append((r0[e], r0[h], t1, t0, (nx, 0, nz), col))
        to = lambda A: np.stack([(np.array(A)[:, 0] - lo[0]) / sz[0], (np.array(A)[:, 2] - lo[1]) / sz[1]], -1)
        P = np.array(P); b.key = name; b.raw(P, N, P[:, [0, 2]] / 30, to(P), F, 'basalt', tuple(sz), var=.10); b.C[-1] = np.clip(b.C[-1] * np.array(Cc), 0, 1)
        BP = np.array(BP); b.key = name + 'U'; b.raw(BP, [(0, -1, 0)] * len(BP), BP[:, [0, 2]] / 30, to(BP), BF, 'basalt', tuple(sz * .3), var=.10); b.C[-1] = np.clip(b.C[-1] * np.array(BC), 0, 1)
        nq = max(1, len(quads)); w = math.ceil(math.sqrt(nq * 2)); hgt = math.ceil(nq / w)
        for i, (p, q, t1, t0, n, col) in enumerate(quads):
            o = len(SP); SP += [(p[0], t1, p[1]), (q[0], t1, q[1]), (q[0], t0, q[1]), (p[0], t0, p[1])]; SN += [n] * 4; u = (hash((round(p[0]), round(p[1]))) % 97) / 9; SU += [(u, -t1 / 30), (u + HR / 30, -t1 / 30), (u + HR / 30, -t0 / 30), (u, -t0 / 30)]
            cx, cy = (i % w) / w, (i // w) / hgt; e0, e1, f0, f1 = .15 / w, .85 / w, .12 / hgt, .88 / hgt; SL += [(cx + e0, cy + f0), (cx + e1, cy + f0), (cx + e1, cy + f1), (cx + e0, cy + f1)]; dk = np.clip(1 - (t1 - t0) / 60, .45, 1); SC += [col, col, col * dk, col * dk]
            a, bb, c_ = np.array(SP[o]), np.array(SP[o + 1]), np.array(SP[o + 2]); ok = np.cross(bb - a, c_ - a) @ np.array(n) > 0; SF += [(o, o + 1, o + 2), (o, o + 2, o + 3)] if ok else [(o, o + 2, o + 1), (o, o + 3, o + 2)]
        b.key = name + 'S'; b.raw(SP, SN, SU, SL, SF, 'basalt', (w * 2.4, hgt * 3.2), var=.12); b.C[-1] = np.clip(b.C[-1] * np.array(SC), 0, 1)
        for k in (0, 1):                                                                   # obieg gornych i dolnych trojkatow
            f = b.F[-2 - k]; base = f.min(); p = b.P[-2 - k]; v = np.cross(p[f[:, 1] - base] - p[f[:, 0] - base], p[f[:, 2] - base] - p[f[:, 0] - base])[:, 1]; bad = v < 0 if k else v > 0; f[bad] = f[bad][:, [0, 2, 1, 1]]


def cell_at(x, z):
    i = round(x / (1.5 * HR)); return i, round(z / (SQ * HR) - .5 * (i % 2))


def prism(b, key, x, z, r, y0, y1, col, turn=0, tip=.5):
    a = np.arange(7) * math.pi / 3 + math.pi / 6 + turn; at = lambda q, y: np.stack([x + np.sin(a) * q, 0 * a + y, z + np.cos(a) * q], -1); ys = np.linspace(y1 - tip, y0, (5, 3, 2)[b.lod]); b.key = key; fgrid(b, [at(r - tip, y1)] + [at(r, y) for y in ys], 'basalt', (x, y0, z), tile=30, col=col, var=.2); b.key = key + 'T'; flat(b, [at(r - tip, y1), at(.01, y1)], (0, 1, 0), 'basalt', tile=30, col=np.array(col) * 1.1)


def pillars(b):
    g = np.random.default_rng(8)
    for n, x, z, y, h, az, hs in D['pillars']:
        t = az * RAD; prism(b, 'pl' + n, x, z, 8.4, y - .5, y + h, BASALT * 1.0, t, .9)
        for k, q in enumerate(hs):
            a = t + k * math.pi / 3; m = .55 * g.uniform(); prism(b, 'pc%s%d' % (n, k), x + 11.6 * math.sin(a), z + 11.6 * math.cos(a), 5.0, y - .5, y + q, (BASALT * (1 - m) + LICHEN * m) * g.uniform(.8, 1.15), t, .6)
        b.key = 'cup' + n; b.lathe([(2.0, y + h), (3.0, y + h + 1.2), (5.2, y + h + 3.6), (4.6, y + h + 3.8), (2.6, y + h + 2.0), (.05, y + h + 1.8)], 'shell', 12, hard=False, cx=x, cz=z, tile=14, col=SHELL)


# ————————————————————————— rzeczy zeglarza —————————————————————————
def stick(b, key, p, q, r=.32, col=PALEW, mat='wood'):
    b.key = key; b.tube([p, (np.array(p, float) + np.array(q, float)) / 2, q], r, mat, 5, tile=12, col=col)


def chart(b):
    """mapa z patykow: luki fal, muszle-wyspy; najdluzszy patyk wskazuje poludnie."""
    c = D['chart']; b.push(move(c['x'], 0, c['z']) @ rot((0, 1, 0), c['yaw'])); L = b.lod
    for s in (-1, 1):
        stick(b, 'cp%d' % s, (s * 8.6, 0, 0), (s * 8.6, 17, 0), .6, TEAK)
    for i, y in enumerate((3, 16)):
        stick(b, 'ch%d' % i, (-9.4, y, 0), (9.4, y, 0), .45, TEAK)
    for i, (p, q) in enumerate((((-8, 4), (8, 15)), ((8, 4), (-8, 15)), ((0, 3), (0, 16)), ((-8, 9.5), (8, 9.5)), ((-4, 3), (-7, 16)), ((4, 3), (7, 16)))):
        if L < 2 or i < 4:
            stick(b, 'cs%d' % i, (*p, .1), (*q, .1), .26)
    t = np.linspace(-1, 1, (11, 6, 3)[L])
    for i, (x, y, r, a) in enumerate(((0, 9.5, 4.5, 0), (0, 9.5, 4.5, 180), (0, 9.5, 6.2, 90), (0, 9.5, 6.2, 270))):
        q = a * RAD + t * 1.0; b.key = 'cw%d' % i; b.tube(np.stack([x + np.sin(q) * r, y + np.cos(q) * r * .85, 0 * q + .2], -1), .22, 'wood', 5, up=(0, 0, 1), tile=12, col=ROPE)
    for i, (x, y) in enumerate(((0, 9.5), (0, 14.8), (0, 4.2), (-5.2, 9.5), (5.2, 9.5), (-3.4, 12.4), (4.6, 6.2))):
        b.key = 'csh%d' % i; b.ball((x, y, .5), .75 if i else 1.1, 'shell', 8, sq=.7, tile=8, col=SHELL)
    b.pop()


def canoe(b):
    """dwukadlubowa lodz oceaniczna: zagiel-kleszcze, poklad, splot lin."""
    c = D['canoe']; b.push(move(c['x'], 0, c['z'])); n = (25, 13, 7)[b.lod]; t = np.linspace(-1, 1, n); a = np.linspace(0, math.pi, (9, 6, 4)[b.lod]); top = -14 + 5.5 * np.abs(t) ** 4; w = 3.0 * np.sqrt(np.clip(1 - np.abs(t) ** 2.6, 0, 1)) + .12; dp = 7.6 * (1 - .75 * np.abs(t) ** 3); z = t * 31
    for s in (-1, 1):
        x = s * 9; b.key = 'hu%d' % s; b.grid(np.stack([np.stack([x + np.cos(q) * w, top - np.sin(q) ** .8 * dp, z], -1) for q in a]), 'wood', tile=20, col=TEAK); outward(b, (x, -15, 0)); b.key = 'hd%d' % s; flat(b, [np.stack([x + e * w, top - .15, z], -1) for e in (-1, 1)], (0, 1, 0), 'wood', col=PALEW, tile=16); b.key = 'hr%d' % s
        for e in (-1, 1):
            b.key = 'hr%d%d' % (s, e); b.tube(np.stack([x + e * w, top, z], -1), .34, 'wood', 5, tile=14, col=(.55, .08, .04))
        for e in (-1, 1):                                                                  # dziobnice z zawinieciem
            q = np.linspace(0, 1, 9); b.key = 'pr%d_%d' % (s, e); b.tube(np.stack([0 * q + x, -8.6 + 7 * q - 1.5 * np.sin(q * 6) * q, e * (30.6 + 3.4 * np.sin(q * 3.6))], -1), .75 - .4 * q, 'wood', 6, up=(1, 0, 0), tile=14, col=(.55, .08, .04))
    for i in range((9, 9, 3)[b.lod]):
        b.key = 'dk%d' % i; b.box((0, -12.6, -12 + 24 * i / (8 if b.lod < 2 else 2)), (11.4, .45, (1.35, 1.35, 4.2)[b.lod]), 0, 'wood', faces='XxZzYy', tile=20, col=PALEW)
    for i, zz in enumerate((-19, 19)):
        stick(b, 'cb%d' % i, (-11, -13.2, zz), (11, -13.2, zz), .6, TEAK)
    b.key = 'mast'; b.tube([(0, -12, -6), (0, 12, -6), (0, 36, -6)], [1.0, .85, .6], 'wood', 8, tile=18, col=TEAK); u = np.linspace(0, 1, (13, 7, 4)[b.lod]); v = np.linspace(0, 1, (9, 5, 3)[b.lod]); foot = np.array([0, -10., 14])
    y1 = lambda u: np.stack([0 * u, -10 + 58 * u, 14 - 32 * u - 9 * np.sin(u * math.pi)], -1); y2 = lambda u: np.stack([0 * u + 3 * u, -10 + 22 * u + 17 * u ** 3, 14 + 24 * u + 5 * np.sin(u * math.pi)], -1); A, B = y1(u), y2(u); P = np.array([A * (1 - q) + B * q + np.stack([6.5 * np.sin(q * math.pi) * u, -9 * np.sin(q * math.pi) * u ** 3, 0 * u], -1) for q in v]); uv = np.tile(u, (len(v), 1)); uv = (v[:, None] * np.ones(len(u)) * 1.2, 1 - uv)
    for s in (1, -1):
        b.key = 'sail%d' % s; b.grid(P + [.07 * s, 0, 0], 'sail', uvs=uv, col=W1, var=.06)
        if b.N[-1][:, 0].mean() * s < 0:
            b.N[-1] = -b.N[-1]; b.F[-1] = b.F[-1][:, ::-1]
    b.key = 'ya'; b.tube(A, .6, 'wood', 6, up=(1, 0, 0), tile=16, col=TEAK); b.key = 'yb'; b.tube(B, .6, 'wood', 6, up=(1, 0, 0), tile=16, col=TEAK)
    for i, (p, q) in enumerate((((0, 35, -6), (-9, -12, 26)), ((0, 35, -6), (9, -12, 26)), ((0, 35, -6), (0, -12, -30)))):
        stick(b, 'rp%d' % i, p, q, .14, ROPE)
    b.key = 'tie'; b.tube([(11, -12.5, 6), (17, -16.5, 7), (24, -17.5, 7), (31, -14.2, 7)], .3, 'wood', 5, tile=10, col=ROPE); b.pop()


def bits(b):
    q = S('bowl')[0]; y = q['y0']; b.key = 'bowl'; b.lathe([(3.4, y - .4), (3.0, y + 1.4), (4.4, y + 2.6), (6.3, y + 4.6), (6.0, y + 5.2), (5.4, y + 5.0), (4.8, y + 4.2)], 'shell', 28, hard=False, cx=q['x'], cz=q['z'], tile=22, col=SHELL)
    for i in range(6 if b.lod < 2 else 3):                                                   # stojace kamienie za misa
        a = (190 + 70 * i / (5 if b.lod < 2 else 2) + 5) * RAD; prism(b, 'st%d' % i, q['x'] + math.sin(a) * 11.5, q['z'] + math.cos(a) * 11.5, 2.4, y - .5, y + 7 + 5 * math.sin(i * 1.3 + .6), BASALT * .9 + LICHEN * .15, i, .4)
    for i, (x, z, y) in enumerate(D['glass']):                                              # szklane plywaki w siatce ze sznura
        b.key = 'gl%d' % i; b.ball((x, y + 2.2, z), 2.1, 'glass', 14, col=((.06, .60, .50), (.08, .34, .75), (.16, .60, .22))[i % 3], tile=10); a = np.linspace(0, 2 * math.pi, b.seg(16, 7) + 1)
        for k in range(3 if b.lod < 2 else 1):
            w = k * math.pi / 3; b.key = 'gn%d_%d' % (i, k); b.tube(np.stack([x + np.sin(a) * math.cos(w) * 2.2, y + 2.2 + np.cos(a) * 2.2, z + np.sin(a) * math.sin(w) * 2.2], -1), .17, 'wood', 4, up=(math.sin(w), 0, -math.cos(w)), tile=6, col=ROPE)
        b.key = 'gr%d' % i; b.tube(np.stack([x + np.sin(a) * 1.9, 0 * a + y + .35, z + np.cos(a) * 1.9], -1), .45, 'wood', 5, tile=6, col=ROPE)


def build(lod, rects):
    b = Mesh(lod, rects); basalt(b); pillars(b); chart(b); canoe(b); bits(b)
    return b


def mech():
    out = {}; white = dict(col=W1, var=0)
    def node(n):
        m = Mesh(0); m.key = n; out[n] = m
        return m
    m = node('star')                                                                        # czteroramienna gwiazda
    a = np.arange(9) * math.pi / 4; r = np.where(np.arange(9) % 2, 1.1, np.where(np.arange(9) % 4 == 0, 6.2, 4.0))
    for s in (1, -1):
        m.key = 'st%d' % s; fgrid(m, [np.stack([np.sin(a) * r, np.cos(a) * r, 0 * a], -1), np.stack([0 * a, 0 * a, 0 * a + 1.3 * s], -1)], 'glow', (0, 0, 0), **white)
    m = node('bergs'); g = np.random.default_rng(3)                                          # glaz pola asteroid
    m.ball((0, 0, 0), 1, 'glow', 8, disp=.35, seed=4, **white)
    return out


def textures():
    tex_basalt(); tex_wood(); tex_sail()


run('crux', D, ('basalt', 'wood', 'sail', 'shell', 'glass', 'glow'), build, mech, textures, ('assets/living/b_crux.glb', 50, 200), dist=60)
