# Sanktuarium Deneba ("Cicha Przystan"): gniazdo z wikliny w nurcie Drogi Mlecznej, dwa wachlarze stojacych pior, most w ksztalcie skrzydla (Blender 5.2, bez platnych uslug).
#   sh tools/assets/sanct-build.sh cygnus KATALOG_ROBOCZY [--no-bake] [--tex] [--spp 256]
# Uklad czytany z motion/sanctuaries/cygnus.js, wiec siatka zgadza sie z fizyka gry. Rzeka gwiazd, puch i klucz ptakow powstaja w motion/sanctuaries/cygnus-view.js.
import sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_sanct_run import *
D = layout_of('cygnus')
S = lambda k: [q for q in D['solids'] if q['k'] == k]
FL = {f['id']: f for f in D['floors']}
NEST = FL['nest']; NY = NEST['y']
CREAM = (1, .97, .92); LAV = (.62, .60, .84); GOLD = (1, .84, .62); BARK = (.74, .60, .48); ASH = (.86, .82, .78)


# ————————————————————————— tekstury —————————————————————————
def tex_wicker(n=1024):
    """splot wierzbowych pretow: dlugie, falujace witki o zmiennej grubosci, przeplatane co kilka zeber."""
    k, m = 18, 3; yy, xx = np.mgrid[0:n, 0:n] / n; w = .22 * tnoise(n, 2.4, 1) + .16 * np.sin(2 * math.pi * (xx * 3 + 2 * np.sin(2 * math.pi * yy))); row = (yy * k + w) % k; i = np.floor(row).astype(int) % k; v = row - np.floor(row) - .5
    r = np.random.default_rng(3); off = r.uniform(0, 1, k)[i]; th = r.uniform(.72, 1.0, k)[i]; u = xx * m + off; over = np.cos(u * 2 * math.pi); tone = r.uniform(-1, 1, k)[i]
    rod = np.sqrt(np.clip(1 - (v / (.5 * th)) ** 2, 0, 1)); dip = .5 + .5 * over; h = rod * (.62 + .38 * dip); g = np.sin((v * 7 + .5 * tnoise(n, 1.7, 4)) * math.pi); f = tnoise(n, .9, 5); kn = np.exp(-((u % 1 - .5) / .02) ** 2) * (tone > .3)
    t = np.clip(.56 + .20 * tone + .05 * g + .05 * f, 0, 1); c = ramp(t, [(.40, .30, .23), (.58, .46, .34), (.72, .61, .47), (.84, .77, .64)]) * (.26 + .74 * np.clip(rod * (.70 + .30 * dip), 0, 1) ** .8)[..., None] * (1 - .35 * kn)[..., None]
    png(OUT + '/tex_wicker.png', c); png(OUT + '/tex_wicker_n.png', normal_map(9 * h + .22 * g + .8 * kn, .5))


def tex_moss(n=640):
    """mech: kepki, jasniejsze czubki, male biale i blekitne kwiatki jak gwiazdy."""
    r = np.random.default_rng(8); yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); h = np.zeros((n, n), np.float32); P = np.c_[r.uniform(0, n, (900, 2)), r.uniform(12, 30, 900)]
    for px, py, s in P:
        x0, y0 = int(px - s), int(py - s); ix = np.arange(x0, int(px + s) + 1); iy = np.arange(y0, int(py + s) + 1); d = np.hypot(ix[None] - px, iy[:, None] - py) / s
        q = np.sqrt(np.clip(1 - d * d, 0, 1)) * s / 30; a, b = np.ix_(iy % n, ix % n); h[a, b] = np.maximum(h[a, b], q)
    f, m, g = tnoise(n, .5, 9), tnoise(n, 1.8, 10), tnoise(n, 1.1, 11); t = np.clip(.12 + .75 * h + .10 * m + .07 * f, 0, 1)
    c = ramp(t, [(.045, .085, .075), (.11, .19, .13), (.24, .33, .19), (.44, .50, .29)]) * (1 + .10 * g)[..., None]
    for px, py in r.uniform(0, n, (120, 2)):                                             # kwiatki: piec platkow
        s = r.uniform(3.2, 5.5); ix = np.arange(int(px - s - 1), int(px + s + 2)); iy = np.arange(int(py - s - 1), int(py + s + 2)); dx, dy = ix[None] - px, iy[:, None] - py; an = np.arctan2(dy, dx); d = np.hypot(dx, dy) / s
        k = np.clip((.45 + .55 * np.abs(np.cos(an * 2.5)) - d) * 4, 0, 1)[..., None]; col = np.where((d < .22)[..., None], [.95, .72, .30], [.86, .88, 1.0] if r.uniform() < .6 else [.62, .72, 1.0]); a, b = np.ix_(iy % n, ix % n); c[a, b] = c[a, b] * (1 - k) + col * k
    png(OUT + '/tex_moss.png', c); png(OUT + '/tex_moss_n.png', normal_map(4 * h + .06 * f + .25 * g, .5))


def tex_feather(n=768):
    """choragiewka piora: U w poprzek (stosina w srodku), V wzdluz; promienie ukosne, rozszczepienia, cien przy stosinie."""
    yy, xx = np.mgrid[0:n, 0:n] / n; e = np.abs(xx - .5) * 2; s = yy - .16 * e ** 1.3; w = .0025 * tnoise(n, 2.2, 21); p = (s + w) * 96
    j = np.floor(p).astype(int) % 96; r = np.random.default_rng(5); tone = r.uniform(-1, 1, 96)[j]; b = np.abs(np.cos((p % 1) * math.pi)); a, f = tnoise(n, 1.9, 22), tnoise(n, .8, 23)
    sp = np.zeros((n, n))
    for q in (.13, .31, .46, .68, .83):                                                 # rozszczepienia choragiewki
        for sd in (0, 1):
            d = (s - q - .04 * sd + .5) % 1 - .5; sp = np.maximum(sp, np.exp(-(d / (.0016 + .004 * e)) ** 2) * (e > .45) * ((xx > .5) == bool(sd)))
    c = ramp(np.clip(.60 + .07 * tone + .10 * a + .18 * e - .25 * np.exp(-(e / .10) ** 2), 0, 1), [(.50, .48, .64), (.72, .70, .80), (.88, .86, .86), (.98, .95, .90)]) * (.86 + .14 * b)[..., None] * (1 - .55 * sp)[..., None] * (1 + .02 * f)[..., None]
    k = np.clip(1 - e / .035, 0, 1)[..., None] ** .5; c = c * (1 - k) + np.array([.84, .72, .56]) * k
    png(OUT + '/tex_feather.png', c); png(OUT + '/tex_feather_n.png', normal_map(1.3 * b + 6 * np.sqrt(np.clip(1 - (e / .04) ** 2, 0, 1)) - 3 * sp + .3 * a, .5))


def tex_stone(n=400):
    a, m, f = tnoise(n, 1.8, 31), tnoise(n, 1.2, 32), tnoise(n, .5, 33); cr = np.exp(-(tnoise(n, 1.9, 34) / .06) ** 2) * np.clip(.6 + a, 0, 1)
    c = ramp(np.clip(.5 + .16 * a + .10 * m, 0, 1), [(.24, .23, .30), (.38, .37, .44), (.52, .50, .54), (.68, .65, .64)]) * (1 + .09 * f - .35 * cr)[..., None]
    png(OUT + '/tex_stone.png', c); png(OUT + '/tex_stone_n.png', normal_map(1.0 * a + .7 * m + .04 * f - 1.4 * cr, .5))


def tex_sand(n=512):
    yy, xx = np.mgrid[0:n, 0:n] / n * 2 * math.pi; p = yy * 8 + 1.0 * np.sin(xx * 2) + 1.0 * tnoise(n, 2.2, 41); h = (np.sin(p) * .5 + .5) ** 1.4 + .25 * tnoise(n, 1.4, 42) + .06 * tnoise(n, .3, 43); png(OUT + '/tex_sand_n.png', normal_map(h, .35))


# ————————————————————————— narzedzia —————————————————————————
def quill(b, L, w, bow=0.0, col=CREAM, tip=LAV, seed=0, two=True, y0=.10, cup=.10, rows=(17, 9, 5), sr=.55):
    """pioro wzdluz +Y (lico +Z): choragiewka o nierownym brzegu, stosina, naga dudka u nasady."""
    k = rows[b.lod]; r = np.random.default_rng(seed); t = np.linspace(y0, 1, k + 1); f = np.minimum(1, np.maximum(0, (1 - t) / .24)) ** .62 * np.minimum(1, (t - y0 * .6) / .20) ** .7; f[-1] = .02; u = (np.linspace(-1, 1, 7), np.linspace(-1, 1, 5), np.array([-1, 0, 1.]))[b.lod]
    jag = 1 - .10 * np.abs(np.sin(t[:, None] * np.array([23, 31]) + seed)) * (t[:, None] > .2); P = []; C = []
    for i, tt in enumerate(t):
        q = w * f[i] * np.where(u < 0, jag[i, 0], jag[i, 1] * .82) * u; P.append(np.stack([q + bow * tt ** 2, tt * L - .20 * np.abs(q), -cup * np.abs(q) - .02 * w * np.sin(tt * 17 + seed) * np.abs(u)], -1)); m = np.clip((tt - .45) / .55, 0, 1) ** 1.6 * (.55 + .45 * np.abs(u)); C.append(np.array(col) * (1 - m[:, None]) + np.array(tip) * m[:, None])
    P = np.array(P); C = np.array(C).reshape(-1, 3); uv = (np.tile(u * .5 + .5, (k + 1, 1)), np.tile(t[:, None] * max(1, round(L / 60)), (1, len(u)))); key = b.key
    for s in ((1, -1) if two else (1,)):
        b.key = key + ('v' if s > 0 else 'w'); b.w = .55; b.grid(P + [0, 0, .12 * s], 'feather', uvs=uv, col=(1, 1, 1), var=.05, flip=s < 0); b.C[-1] = np.clip(b.C[-1] * C, 0, 1); outward(b, (0, L / 2, -400 * s)); b.w = 1
    b.key = key + 's'; tt = np.linspace(0, .97, (9, 5, 3)[b.lod]); b.w = .5; b.tube(np.stack([bow * tt ** 2, tt * L, 0 * tt], -1), sr * w * .11 * (1 - .85 * tt), 'feather', 7, up=(0, 0, 1), col=GOLD, uvs=None, tile=50); b.w = 1; b.key = key


def blades(b, items, col, tip, w=.34):
    """zdzbla: items = [(x, y, z, wysokosc, dx, dz)]; jedna siatka, bez mapy swiatla (material leaf)."""
    items = items[::(1, 2, 5)[b.lod]]; m = (3, 2, 2)[b.lod]; w = w * (1, 1.6, 3)[b.lod]; P = []; N = []; F = []; C = []
    for x, y, z, h, dx, dz in items:
        a = math.atan2(dx, dz) + 1.57; ox, oz = math.sin(a) * w, math.cos(a) * w; o = len(P)
        for i in range(m + 1):
            t = i / m; q = (1 - t) ** .6; cx, cz = x + dx * t * t, z + dz * t * t; yy = y + h * t - .25 * (abs(dx) + abs(dz)) * t * t
            for e in (-1, 1):
                P.append((cx + ox * e * q, yy, cz + oz * e * q)); N.append((dx * .2, 1, dz * .2)); C.append(np.array(col) * (.35 + .65 * t) * (1 - t) + np.array(tip) * t)
            if i < m:
                j = o + i * 2; F += [(j, j + 1, j + 3), (j, j + 3, j + 2)]
    b.raw(P, N, np.zeros((len(P), 2)), np.full((len(P), 2), .5), F, 'leaf', (1.5, 1.5), col=(1, 1, 1), var=.12); b.C[-1] = np.clip(b.C[-1] * np.array(C), 0, 1)


def grass(b, f, n, seed, h=(3, 7), band=(.72, .985), col=(.20, .27, .20), tip=(.62, .68, .50), skip=()):
    r = np.random.default_rng(seed); it = []; c = corners(f); m = len(c) - 1
    for _ in range(n):
        i = r.integers(m); s = r.uniform(); k = r.uniform(*band) ** .8; p = (c[i] + (c[i + 1] - c[i]) * s - [f['x'], f['z']]) * k + [f['x'], f['z']]; hh = r.uniform(*h); a = r.uniform(0, 6.28)
        if all(math.hypot(p[0] - x, p[1] - z) > q for x, z, q in skip) and off_path(*p):
            it.append((p[0], f['y'] - .2, p[1], hh, math.sin(a) * hh * .35, math.cos(a) * hh * .35))
    b.key = 'grass%d' % seed; blades(b, it, col, tip)


def off_path(x, z, m=2.5):
    """poza schodami, kladkami i ich wargami."""
    for f in D['floors']:
        if 'a' in f:
            a, c = np.array(f['a'], float), np.array(f['b'], float); L = np.linalg.norm(c - a); u = (c - a) / L; q = np.array([x, z]) - a; s = q @ u
            if -14 < s < L + 14 and abs(q[0] * u[1] - q[1] * u[0]) < f['w'] + m:
                return False
    return True


# ————————————————————————— budowla —————————————————————————
def nest(b):
    """gniazdo: misa z wikliny, krawedz z grubych splecionych galezi, sterczace witki, puch na dnie."""
    f = NEST; r0, W, H = 84, f['wall'], f['deep']; b.key = 'nestTop'
    q = outline(f, 3 if b.lod == 0 else 1); p = q[None] * np.linspace(1, .46, 5)[:, None, None]; P = np.stack([p[..., 0], np.full(p.shape[:2], float(NY)), p[..., 1]], -1); a = np.arange(len(q)) / (len(q) - 1); b.grid(P, 'wicker', uvs=(np.tile(a * 10, (5, 1)), np.hypot(P[..., 0], P[..., 2]) / 42), N=up(P), col=(1, .97, .92), var=.14)
    n = b.seg(80, 24); a = np.linspace(0, 2 * math.pi, n + 1); K = (13, 9, 5)[b.lod]; P = []; C = []
    for i, t in enumerate(np.linspace(0, 1, K + 1)):
        s = (1 - t ** 1.75) ** .72 if t < 1 else .01; yy = NY - 8 - (W + H - 8) * t; j = 1 + .025 * np.sin(a * 24 + t * 9) + .03 * noise3(np.stack([np.sin(a) * 2, np.cos(a) * 2, 0 * a + t * 3], -1), 1, 5); j[-1] = j[0]
        P.append(np.stack([np.sin(a) * 88.5 * s * j, yy + 0 * a, np.cos(a) * 88.5 * s * j], -1)); C.append(np.tile(np.array(ASH) * (1 - t) + np.array((.42, .36, .46)) * t, (n + 1, 1)))
    P = np.array(P); b.key = 'bowl'; b.w = .4; b.grid(P, 'wicker', uvs=(np.tile(np.linspace(0, 14, n + 1), (len(P), 1)), P[..., 1] / 36), wrap=True, flip=True, var=.14); b.C[-1] = np.clip(b.C[-1] * np.array(C).reshape(-1, 3), 0, 1); outward(b, (0, -30, 0)); b.w = 1
    r = np.random.default_rng(17)
    for i in range(28):                                                                  # luzne galezie oplatajace mise
        if b.lod == 2 and i % 3:
            continue
        a0, sp, t0 = r.uniform(0, 6.28), r.uniform(.5, 1.2) * r.choice([-1, 1]), r.uniform(.0, .55); tt = np.linspace(0, 1, (10, 7, 5)[b.lod]); t = t0 + .22 * np.sin(tt * 3.1 + r.uniform(0, 3)) * r.uniform(-1, 1) + .06 * tt; t = np.clip(t, .0, .9); a = a0 + sp * tt; R_ = 90.5 * (1 - t ** 1.75) ** .72
        b.key = 'loose%d' % i; b.tube(np.stack([np.sin(a) * R_, NY - 8 - (W + H - 8) * t, np.cos(a) * R_], -1), np.linspace(1.5, .5, len(tt)) * r.uniform(.6, 1.2), 'wicker', 6, col=np.array(ASH) * r.uniform(.6, 1), tile=22, var=.2)
    for i, q in enumerate(S('rail')):
        a0, a1 = q['a0'] * RAD, q['a1'] * RAD; arc = a1 - a0; m = max(6, int(arc / 6.28 * (60, 34, 20)[b.lod])); a = np.linspace(a0, a1, m + 1); rr = lambda R_, y: np.stack([np.sin(a) * R_, y + 0 * a, np.cos(a) * R_], -1)
        b.key = 'rimB%d' % i; b.grid(np.array([rr(89.2, -13), rr(90, -4), rr(89, 2.6), rr(86, 4.6), rr(83, 2.6), rr(82.2, -1), rr(82.6, NY - .4)]), 'wicker', tile=34, col=ASH, var=.16)
        P_, N_ = b.P[-1], b.N[-1]; mid = np.stack([P_[:, 0], 0 * P_[:, 0], P_[:, 2]], -1); mid = mid / np.linalg.norm(mid, axis=1, keepdims=True) * 86 + [0, -4, 0]
        if ((P_ - mid) * N_).sum() < 0:
            b.N[-1] = -N_; b.F[-1] = b.F[-1][:, ::-1]
        ns = (8, 5, 3)[b.lod]
        for k in range(ns):                                                              # warkocz grubych galezi
            ph = k * 2 * math.pi / ns; w = a * 7 + ph; b.key = 'rimS%d_%d' % (i, k); cr = 2.9 + .35 * np.sin(a * 13 + k); b.tube(np.stack([np.sin(a) * (86 + np.cos(w) * cr), .9 + np.sin(w) * cr, np.cos(a) * (86 + np.cos(w) * cr)], -1), 1.15 + .25 * np.sin(a * 9 + k * 2), 'wicker', 6, col=np.array([ASH, BARK, (1, .92, .82)][k % 3]), tile=46, var=.22)
        for e, s in ((a0, -1), (a1, 1)):                                                 # konce brzegu: peki zawiazanych witek
            b.key = 'rimE%d_%d' % (i, s); c = (math.sin(e) * 86, 0, math.cos(e) * 86); b.ball((c[0], -1.0, c[2]), 5.0, 'wicker', 14, sq=1.1, disp=.12, seed=3, col=BARK, tile=18)
            b.key = 'rimT%d_%d' % (i, s); b.lathe([(2.6, 3), (1.9, 8), (2.4, 12), (1.0, 17), (.1, 19)], 'wicker', 9, hard=False, cx=c[0], cz=c[2], col=ASH, tile=16)
        for k in range(int(arc / 6.28 * 90)):                                            # witki sterczace na zewnatrz
            if b.lod == 2 or (b.lod == 1 and k % 2):
                continue
            t = a0 + arc * r.uniform(.02, .98); L = r.uniform(6, 17); d = np.array([math.sin(t + r.uniform(-.7, .7)), r.uniform(.05, .75), math.cos(t + r.uniform(-.7, .7))]); p = np.array([math.sin(t) * 89, r.uniform(-7, 2), math.cos(t) * 89]); b.key = 'twig%d_%d' % (i, k); b.w = .5; b.tube([p, p + d * L * .5 + [0, .6, 0], p + d * L], [.55, .36, .05], 'wicker', 4, col=np.array(ASH) * r.uniform(.6, 1), tile=14); b.w = 1
    # wyspa z mchu: cztery oble progi
    for i in range(4):
        r1, r_ = 42 - 12 * (i + 1) / 4, 42 - 12 * i / 4; y = NY + i; b.key = 'tread%d' % i; b.lathe([(r_, y - .3), (r_, y + .70), (r_ - .3, y + 1.0), (r1 - .3, y + 1.0)], 'moss', 48, col=(1, 1, 1), tile=30, var=.16)
    b.key = 'isle'; n = b.seg(64, 16); a = np.linspace(0, 2 * math.pi, n + 1); s = np.linspace(1, .002, 5)[:, None] * 30.02; P = np.stack([s * np.sin(a), 0 * s * a, s * np.cos(a)], -1); b.grid(P, 'moss', uvs=(P[..., 0] / 34, P[..., 2] / 34), N=up(P), col=(1, 1, 1), var=.2)


def wings(b):
    for i, q in enumerate(D['quills']):
        b.push(move(q['x'], q['y'], q['z']) @ rot((0, 1, 0), q['yaw']) @ rot((0, 0, 1), -q['lean'])); s = 1 if q['lean'] > 0 else -1; b.key = 'q%d' % i; k = i % 7
        quill(b, q['L'], q['w'], bow=0, col=(1, .97, .93), tip=(.42, .44, .92) if k % 2 else (.58, .50, .94), seed=i, sr=.95)
        # drugie, krotsze pioro pokrywowe u nasady
        b.push(move(s * q['w'] * .35, q['L'] * .06, 1.1) @ rot((0, 0, 1), -s * 5)); b.key = 'c%d' % i; quill(b, q['L'] * .46, q['w'] * .72, col=(1, .93, .84), tip=(.92, .86, .92), seed=20 + i, rows=(14, 7, 3), sr=.7); b.pop()
        b.key = 'bind%d' % i                                                             # wiazanie u nasady
        for j in range(3 if b.lod < 2 else 1):
            y = q['L'] * .085 + j * 3.4; v = np.linspace(0, 2 * math.pi, 9 if b.lod == 0 else 7); b.tube(np.stack([np.cos(v) * 3.1, y + .5 * np.sin(v * 2), np.sin(v) * 3.1], -1), 1.0, 'wicker', 5, col=BARK, tile=12)
        b.pop()


def bridge(b):
    """most-skrzydlo: stopnie to zachodzace na siebie piora, po bokach opadaja lotki."""
    f, lip = FL['wing'], FL['wingLip']; a, c = np.array(f['a']), np.array(f['b']); L = np.linalg.norm(c - a); u = (c - a) / L; yaw = math.atan2(*u) / RAD; n = f['n']; d = L / n; h = (f['y1'] - f['y0']) / n; W = f['w']; v = np.array([u[1], -u[0]])
    M = move(a[0], f['y0'], a[1]) @ rot((0, 1, 0), yaw); b.push(M)                       # z w gore mostu, x w bok
    for i in range(n):
        y = (i + 1) * h; z = i * d; b.key = 'st%d' % i; m = (6, 4, 2)[b.lod]; x = np.linspace(-1, 1, m + 1) * (W + .5); dip = .0 * x; tone = .92 + .08 * (i % 2)
        P = np.array([np.stack([x, y - .02 + 0 * x, np.full(m + 1, z + d + .6)], -1), np.stack([x, y + 0 * x, np.full(m + 1, z)], -1), np.stack([x, y - 1.35 + 0 * x, z - .35 + 0 * x], -1)]); uv = (np.tile(np.linspace(.04, .96, m + 1), (3, 1)), np.array([.0, .20, .24])[:, None] * np.ones(m + 1) + i * .19)
        b.grid(P[:2], 'feather', uvs=(uv[0][:2], uv[1][:2]), N=up(P[:2]), col=np.array(CREAM) * tone, var=.08); orient(b, (0, 1, 0)); flat(b, P[1:], (0, .1, -1), 'feather', uvs=(uv[0][1:], uv[1][1:]), col=(.72, .68, .80))
        t = (i + .5) / n; ln = 24 + 40 * math.sin(math.pi * min(1, t * 1.15 + .02)) ** 1.2
        for s in (-1, 1):                                                                # lotka i pokrywa po kazdej stronie
            for g, (k, dr, zz, w, up_) in enumerate(((1.0, 30 + 10 * t, .5, 6.4, -.7), (.52, 17, .2, 5.4, -.25))):
                b.push(move(s * (W - 3.5), y + up_ - .3, z + d * zz) @ rot((0, 1, 0), s * 90 + s * (18 - 34 * t)) @ rot((1, 0, 0), 90 + dr) @ rot((0, 1, 0), 0)); b.key = 'pf%d_%d_%d' % (i, s, g); quill(b, ln * k + 6, w, col=(1, .96, .92) if g else (.95, .92, .96), tip=(.44, .46, .92) if not g else (.86, .80, .90), seed=i * 4 + g + (s > 0) * 2, y0=.06, cup=-.10, rows=(11, 5, 3), sr=.8, two=True); b.pop()
    b.pop()
    # kosc skrzydla pod mostem: gruby konar z lokciem, wrasta w brzeg i lache
    tt = np.linspace(0, 1, (18, 10, 5)[b.lod]); p = a[None] + (c - a)[None] * tt[:, None] - u[None] * 6 * (1 - tt)[:, None] + u[None] * 4 * tt[:, None]; y = f['y0'] + (f['y1'] - f['y0']) * tt - 5.5 - 7 * np.sin(math.pi * tt) ** 1.0
    b.key = 'bone'; b.tube(np.stack([p[:, 0], y, p[:, 1]], -1), 3.6 + 1.6 * np.abs(tt - .5) * 2, 'wicker', 10, col=ASH, tile=30)
    for s in (-1, 1):
        b.key = 'bone%d' % s; o = v[None] * s * (7 + 2 * np.sin(tt * 9 + s))[:, None]; b.tube(np.stack([p[:, 0] + o[:, 0], y + 3.6, p[:, 1] + o[:, 1]], -1), 1.5, 'wicker', 7, col=BARK, tile=20)
    a2, c2 = np.array(lip['a']), np.array(lip['b']); q = (a2 + c2) / 2 + u * .0; b.key = 'wlip'; b.box((q[0], lip['y'] - 1.1, q[1]), (W + .4, 1.12, np.linalg.norm(c2 - a2) / 2 + .4), yaw, 'wicker', faces='YZzXx', col=ASH, tile=34)


def root(b):
    """kladka z dwoch splecionych konarow na wysepke z misa."""
    f, lip = FL['root'], FL['rootLip']; a, c = np.array(f['a']), np.array(f['b']); L = np.linalg.norm(c - a); u = (c - a) / L; yaw = math.atan2(*u) / RAD; n = f['n']; d = L / n; h = (f['y1'] - f['y0']) / n; W = f['w']; b.push(move(a[0], f['y0'], a[1]) @ rot((0, 1, 0), yaw))
    for i in range(n):
        y = (i + 1) * h
        for j in range(3):                                                               # deski z polan na kazdym stopniu
            b.key = 'pl%d_%d' % (i, j); b.box((.25 * ((i + j) % 3 - 1), y - .8, (i + (j + .5) / 3) * d), (W + .5, .8, d / 6 - .12 + (.12 if b.lod else 0)), 0, 'wicker', rnd=.25, faces='YZzXx' if b.lod == 0 else 'YzXx', col=np.array(ASH) * (.8 + .1 * ((i * 3 + j) % 3)), tile=24)
        b.key = 'plU%d' % i; b.box((0, y - .9, (i + .5) * d), (W - .6, .55, d / 2), 0, 'wicker', faces='YZzy', col=(.3, .26, .3), tile=24)
    tt = np.linspace(-.12, 1.08, (18, 13, 6)[b.lod])
    for s in (-1, 1):
        for g in (0, 1):
            w = tt * 11 + g * math.pi; b.key = 'rt%d_%d' % (s, g); b.tube(np.stack([s * (W + 1.0) + np.cos(w) * 1.0, (f['y1'] - f['y0']) * tt - 1.6 + np.sin(w) * 1.0 - 3 * np.sin(math.pi * np.clip(tt, 0, 1)) * .3, tt * L], -1), 1.05 + .3 * np.sin(tt * 17 + g), 'wicker', 7, col=BARK if g else ASH, tile=18)
    b.pop(); a2, c2 = np.array(lip['a']), np.array(lip['b']); q = (a2 + c2) / 2; b.key = 'rlip'; b.box((q[0], lip['y'] - .8, q[1]), (W + .3, .82, np.linalg.norm(c2 - a2) / 2 + .3), yaw, 'wicker', faces='YZzXx', col=ASH, tile=24)


def cattails(b, i, x, z, y):
    r = np.random.default_rng(50 + i); it = []
    for _ in range(20):
        a, q, h = r.uniform(0, 6.28), r.uniform(.2, 2.6), r.uniform(8, 15); it.append((x + math.sin(a) * q, y - .2, z + math.cos(a) * q, h, math.sin(a) * h * .30, math.cos(a) * h * .30))
    b.key = 'reedL%d' % i; blades(b, it, (.16, .26, .22), (.58, .70, .52), .42)
    for k in range(5):
        a = k * 1.257 + i; q = 1.2 if k else 0; h = 15.5 if k == 0 else r.uniform(9, 13); px, pz = x + math.sin(a) * q, z + math.cos(a) * q; dx, dz = math.sin(a) * q * .9, math.cos(a) * q * .9; b.key = 'reedS%d_%d' % (i, k)
        if b.lod == 2 and k:
            continue
        b.tube([(px, y - .3, pz), (px + dx * .4, y + h * .5, pz + dz * .4), (px + dx, y + h, pz + dz)], [.24, .2, .13], 'wicker', 4, col=(.62, .74, .48), tile=10); c = (px + dx, y + h - 2.0, pz + dz); b.key = 'reedH%d_%d' % (i, k); b.ball(c, .95 if k == 0 else .62, 'lamp' if k == 0 else 'wicker', 9, sq=2.3, col=(1, 1, 1) if k == 0 else (.46, .30, .22), tile=8)


def build(lod, rects):
    b = Mesh(lod, rects); nest(b); wings(b); bridge(b); root(b)
    # lacha piachu z trzcina i wysepka z misa
    f = FL['landing']; b.key = 'land'; top_of(b, f, 'sand', (1, 1, 1), 34, 5); b.key = 'landRock'; rock(b, f, 3, cols=((1, .93, .84), (.56, .54, .74))); g = FL['grain']; b.key = 'islet'; top_of(b, g, 'moss', (1, 1, 1), 30, 3); b.key = 'isletRock'; rock(b, g, 6)
    q = outline(f, 3 if lod == 0 else 1); c = np.array([f['x'], f['z']]); e = c + (q - c) * .99; b.key = 'shore'; w_ = .8 + .3 * np.sin(np.arange(len(e)) * 1.9); w_[-1] = w_[0]; b.tube(np.stack([e[:, 0], np.full(len(e), f['y'] - .55), e[:, 1]], -1), w_, 'moss', 6, col=(.9, 1, .9), tile=22)
    bl = S('boulder'); sk = [(o['x'], o['z'], o['r'] + 1) for o in bl] + [(D['secret']['x'], D['secret']['z'], 7), (S('boat')[0]['x'], S('boat')[0]['z'], 14)]
    grass(b, f, 340, 1, (4, 11), (.80, .985), skip=sk); grass(b, g, 180, 2, (2, 6), (.35, .98), (.10, .17, .13), (.46, .55, .36), skip=sk)
    r = np.random.default_rng(4); it = []
    for _ in range(260):                                                                  # trawa na wyspie i kepki w gniezdzie
        a, q_ = r.uniform(0, 6.28), 43 + 6 * r.uniform() ** 2; h = r.uniform(1.6, 4.2); x, z = math.sin(a) * q_, math.cos(a) * q_
        if off_path(x, z):
            it.append((x, NY - .2, z, h, math.sin(a + 1) * h * .4, math.cos(a + 1) * h * .4))
    b.key = 'tuft'; blades(b, it, (.10, .17, .13), (.48, .56, .38), .30)
    for i, o in enumerate(bl):                                                            # glazy w mchu
        h = o['y1'] - o['y0']; s = h / 1.55 / o['r']; b.key = 'bd%d' % i; y = o['y0'] + h - o['r'] * s; b.ball((o['x'], y, o['z']), o['r'], 'stone', 22, sq=s, disp=.10, seed=i * 3, col=(1, 1, 1), tile=22, var=.2); b.key = 'bm%d' % i
        n = b.seg(20, 7); a = np.linspace(0, 2 * math.pi, n + 1); P = []
        for t in np.linspace(.62, .02, 5 if lod == 0 else 3):
            k = t * (1 + .22 * np.sin(a * 3 + i) + .10 * np.sin(a * 7)); k[-1] = k[0]; d = np.stack([np.sin(a) * np.sin(k * 1.5), np.cos(k * 1.5), np.cos(a) * np.sin(k * 1.5)], -1); P.append(np.array([o['x'], y, o['z']]) + d * o['r'] * (1.035 + .10 * noise3(d * 2.2 + i * 3, 1.0, i * 3))[:, None] * [1, s, 1])
        b.grid(np.array(P), 'moss', wrap=True, tile=18, var=.2); outward(b, (o['x'], y - 3, o['z']))
    for i, (x, z, y) in enumerate(D['reeds']):
        cattails(b, i, x, z, y)
    # lodz z trzciny
    o = S('boat')[0]; b.push(move(o['x'], o['y0'], o['z']) @ rot((0, 1, 0), o['yaw'])); t = np.linspace(-1, 1, (15, 8, 5)[lod]); m = b.seg(16, 8); a = np.linspace(0, math.pi, m + 1); wd = 4.9 * (1 - np.abs(t) ** 2.6) + .25; lift = 4.6 * np.abs(t) ** 3
    for s, nm in ((1.0, 'boatO'), (.84, 'boatI')):
        P = np.stack([wd[:, None] * s * np.cos(a)[None], .15 + (1 - s) * 4 + lift[:, None] + 4.4 * (1 - np.sin(a)[None] * np.minimum(1, wd / 3)[:, None]), np.tile((t * 14.6)[:, None], (1, m + 1))], -1); b.key = nm; b.grid(P, 'wicker', tile=16, col=(1, .90, .72) if s == 1 else (.8, .66, .5)); w = b.N[-1] @ b.T[-1][:3, :3]; L_ = P.reshape(-1, 3); sg = ((L_ - [0, 5, 0]) * [1, 1, .0] * w).sum()
        if (sg < 0) == (s == 1.0):
            b.N[-1] = -b.N[-1]; b.F[-1] = b.F[-1][:, ::-1]
    for s in (-1, 1):
        b.key = 'boatR%d' % s; b.tube(np.stack([s * wd * .94, 4.6 + lift, t * 14.6], -1), .55, 'wicker', 6, col=BARK, tile=10)
    b.key = 'oar'; b.tube([(3.4, 4.9, -9), (-1, 5.6, 2), (-4.4, 6.3, 12)], [.22, .22, .3], 'wicker', 5, col=ASH, tile=10); b.pop()
    # misa na ziarno, zgubione piora
    o = S('bowl')[0]; y = o['y0']; b.key = 'bowlS'; b.lathe([(2.6, y - .3), (2.3, y + .7), (3.2, y + 1.6), (4.7, y + 3.4), (4.95, y + 4.8), (4.6, y + 5.0), (4.3, y + 4.4), (3.0, y + 2.6), (.05, y + 2.1)], 'stone', 30, hard=False, cx=o['x'], cz=o['z'], col=(1, .90, .78), tile=14)
    for i, (x, z, y, an, L, ti) in enumerate(((34, 50, NY, 30, 15, 84), (-30, 62, NY, 200, 18, 83), (62, 6, NY, 100, 13, 85), (-66, 26, NY, 300, 12, 84), (84, 282, -22, 60, 17, 85), (128, 272, -22, 160, 13, 84), (-160, 88, -10, 20, 11, 84))):
        b.key = 'lost%d' % i
        if lod < 2:
            b.push(move(x, y + .25, z) @ rot((0, 1, 0), an) @ rot((1, 0, 0), 90 - (90 - ti) * .25)); quill(b, L, L * .13, bow=L * .12, sr=.35, seed=70 + i, rows=(10, 5, 3), cup=-.03); b.pop()
    return b


def mech():
    out = {}; white = dict(col=(1, 1, 1), var=0)
    m = Mesh(0); m.key = 'grain'; out['grain'] = m; r = np.random.default_rng(3)            # kopczyk swiecacego ziarna
    m.lathe([(4.0, 0), (3.2, .9), (1.8, 1.7), (.05, 2.2)], 'glow', 20, hard=False, col=(.72, .62, .48), var=.3)
    for i in range(46):
        a, q = r.uniform(0, 6.28), 3.7 * r.uniform() ** .5; m.key = 'g%d' % i; m.ball((math.sin(a) * q, 2.2 * (1 - (q / 4.1) ** 1.4) + .05, math.cos(a) * q), .30, 'glow', 6, sq=.7, **white)
    m = Mesh(0); m.key = 'bird'; out['bird'] = m                                            # ptak klucza: tulow z szyja, skrzydla osobno (oś z w przod)
    m.tube([(0, 0, -2.6), (0, .15, -1), (0, .1, .6), (0, .25, 2.2), (0, .5, 3.9), (0, .45, 4.6)], [.05, .62, .72, .30, .20, .04], 'glow', 6, **white)
    m = Mesh(0); m.key = 'pinion'; out['pinion'] = m                                       # prawe skrzydlo, zawias w x = 0
    x = np.array([0, 1.8, 3.6, 5.4, 7.0]); f0 = np.array([.9, 1.3, 1.2, .5, -.9]); f1 = np.array([-1.0, -1.2, -1.5, -1.9, -1.6])
    for s in (1, -1):
        flat(m, [np.stack([x, .1 * s + 0 * x, f0], -1), np.stack([x, 0 * x, f1], -1)], (0, s, 0), 'glow', **white)
    return out


def textures():
    tex_wicker(); tex_moss(); tex_feather(); tex_stone(); tex_sand()


run('cygnus', D, ('wicker', 'moss', 'feather', 'stone', 'sand', 'leaf', 'lamp', 'glow'), build, mech, textures, ('assets/living/b_cygnus.glb', 84, 200), dist=60)
