# Sanktuarium Kasjopei ("Morze, ktore sie boi"): morze w muszli, piec luster w ksztalt W, masa perlowa, rozowe zloto, lawa z luskowych plytek (Blender 5.2, bez platnych uslug).
#   sh tools/assets/sanct-build.sh cassio KATALOG_ROBOCZY [--no-bake] [--tex] [--spp 256]
# Uklad czytany z motion/sanctuaries/cassio.js, wiec siatka zgadza sie z fizyka gry. Woda, odlamki srodkowego lustra i ryby powstaja w motion/sanctuaries/cassio-view.js.
import sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_sanct_run import *
D = layout_of('cassio')
S = lambda k: [q for q in D['solids'] if q['k'] == k]
FL = {f['id']: f for f in D['floors']}
SEA = FL['sea']; BOT = SEA['y']; MIR = D['mirrors']
PEARL = (1, 1, 1); ROSE = (1, 1, 1); CREAM = (1, .97, .94); VIOLET = (.52, .42, .66); BLUSH = (1, .80, .82)


# ————————————————————————— tekstury —————————————————————————
def tex_pearl(n=512):
    """masa perlowa: miekkie warstwice przyrostu, chlodne i rozowe smugi."""
    a, m, f = tnoise(n, 2.1, 1), tnoise(n, 1.5, 2), tnoise(n, .8, 3)
    yy = np.arange(n)[:, None] / n; w = np.sin(2 * math.pi * (6 * yy + .16 * a)); w2 = np.sin(2 * math.pi * (22 * yy + .35 * a))
    t = np.clip(.5 + .22 * a + .14 * w, 0, 1)[..., None]; q = np.clip(.5 + .3 * m, 0, 1)[..., None]
    c = np.array([.70, .64, .70]) * (1 - t) + np.array([.90, .84, .82]) * t
    c = c * (1 - .10 * q) + np.array([.80, .62, .78]) * .10 * q
    png(OUT + '/tex_pearl.png', c * (1 + .035 * w2 + .015 * f)[..., None]); png(OUT + '/tex_pearl_n.png', normal_map(.55 * w + .28 * w2 + .25 * m + .03 * f, .4))


def tex_tile(n=1024):
    """rybia luska: zachodzace na siebie polkola ciemnego kamienia, fuga z rozowego zlota."""
    k = 8; q = n // k; yy, xx = np.mgrid[0:n, 0:n].astype(float); d = np.full((n, n), 9.); idx = np.zeros((n, n)); best = np.full((n, n), -1.)
    rows = k * 2
    for j in range(-1, rows + 2):                                         # wiersze co pol luski, nizszy przykrywa wyzszy
        cy = j * q / 2; off = (j % 2) * q / 2
        i = np.round((xx - off) / q); cx = i * q + off; r = np.hypot(xx - cx, yy - cy) / (q / 2 * 1.02); m = (yy >= cy - 1e-6) & (r <= 1) & (j > best)
        best = np.where(m, j, best); d = np.where(m, r, d); idx = np.where(m, (j % rows) * 31 + (i % k) * 7, idx)
    h = np.sin(idx * 12.9898) * 43758.5453; h = h - np.floor(h); joint = np.exp(-((d - .965) / .035) ** 2) + (d > 1.01)
    joint = np.clip(joint, 0, 1); f, m = tnoise(n, .8, 11), tnoise(n, 1.6, 12); vein = np.exp(-(tnoise(n, 1.9, 13) / .05) ** 2) * np.clip(m, 0, 1)
    c = np.array([.115, .085, .165]) * (.75 + .55 * h + .12 * m + .05 * f)[..., None] + (.10 * (1 - d.clip(0, 1)))[..., None] * np.array([.5, .35, .7]) + vein[..., None] * np.array([.28, .20, .34])
    c = c * (1 - joint[..., None]) + np.array([.62, .40, .36]) * joint[..., None]
    png(OUT + '/tex_tile.png', c); png(OUT + '/tex_tile_n.png', normal_map(1.6 * (1 - d.clip(0, 1) ** 3) - 1.2 * joint + .04 * f, .5))


def tex_rose(n=512):
    """rozowe zloto: fala i perelki w grawerunku."""
    yy, xx = np.mgrid[0:n, 0:n] / n; a, f = tnoise(n, 1.6, 21), tnoise(n, .8, 22); v = (yy * 4) % 1; u = xx * 16
    wave = np.exp(-((v - .5 - .16 * np.sin(2 * math.pi * u / 2)) / .035) ** 2) + np.exp(-((v - .5 + .16 * np.sin(2 * math.pi * u / 2)) / .035) ** 2)
    bead = np.clip(1 - np.hypot((u % 1 - .5) * 1.0, (v - .5) * 4) / .30, 0, 1); line = (np.abs(v - .08) < .02) | (np.abs(v - .92) < .02); k = np.clip(wave + line, 0, 1)
    c = np.array([.80, .53, .47]) * (1 + .06 * a + .03 * f)[..., None] * (1 - .55 * k)[..., None] + bead[..., None] * .10
    png(OUT + '/tex_rose.png', c); png(OUT + '/tex_rose_n.png', normal_map(2.0 * bead ** .5 - 1.6 * k + .15 * a, .5))


def tex_sand(n=512):
    yy, xx = np.mgrid[0:n, 0:n] / n * 2 * math.pi; p = yy * 7 + 1.2 * np.sin(xx * 3) + .8 * tnoise(n, 2.2, 31)
    h = (np.sin(p) * .5 + .5) ** 1.3 + .3 * tnoise(n, 1.4, 33) + .05 * tnoise(n, .4, 34); png(OUT + '/tex_sand_n.png', normal_map(h, .42))


# ————————————————————————— narzedzia —————————————————————————
def flat(b, P, n, mat, **k):
    """plaska siatka o podanej normalnej, obieg dopasowany."""
    P = np.asarray(P, float); n = np.asarray(n, float); b.grid(P, mat, N=np.tile(n / np.linalg.norm(n), P.shape[:2] + (1,)), **k)
    Q, F = b.P[-1], b.F[-1] - (b.n - len(b.P[-1])); v = np.cross(Q[F[:, 2]] - Q[F[:, 0]], Q[F[:, 3]] - Q[F[:, 1]]).sum(0)
    if v @ (b.T[-1][:3, :3] @ n) < 0:
        b.F[-1] = b.F[-1][:, ::-1]


def lines(b, pts, y, w, mat='rose'):
    """plaska listwa wzdluz lamanej [(x,z),...]."""
    p = np.asarray(pts, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); n = np.stack([t[:, 1], -t[:, 0]], -1)
    P = np.stack([np.stack([q[:, 0], np.full(len(q), float(y)), q[:, 1]], -1) for q in (p - n * w, p + n * w)]); flat(b, P, (0, 1, 0), mat, col=ROSE, tile=20, w=.5)


def scallop(b, f, ribs, seed, top=0.0, lip=0.0, cols=(CREAM, BLUSH, VIOLET), n0=4):
    """muszla pod podloga: zebra zbiegajace sie ku zamkowi, warstwice przyrostu; obrys jak bryla kolizji (ROCK). top: ile muszla wystaje nad podloge."""
    R = np.array(f.get('R') or [f['r']] * 72); m = len(R); per = (n0, 3, 2)[b.lod]; n = ribs * per * 2 if b.lod < 2 else ribs * 2; a = np.linspace(0, 2 * math.pi, n + 1)
    A = 2 * math.pi / m; i = np.minimum((a / A).astype(int), m - 1); a0, a1 = i * A, (i + 1) * A; r0, r1 = R[i], R[(i + 1) % m]                  # prosta krawedz wielokata
    base = r0 * r1 * math.sin(A) / np.maximum(r0 * np.sin(a - a0) + r1 * np.sin(a1 - a), 1e-6); y, W, H = f['y'], f['wall'], f['deep']; rib = np.abs(np.cos(a * ribs / 2)) ** .7
    rows = [(1.0, y + top, 0)] if top else [(1.0, y, 0)]; K = (13, 7, 4)[b.lod]
    for t in np.linspace(0, 1, 4 if b.lod == 0 else 2)[1:]:
        rows.append((1.0 - .012 * t, y - W * t, 0))
    for t in np.linspace(0, 1, K + 1)[1:]:
        rows.append(((1 - t ** 1.55) ** .8 if t < 1 else .012, y - W - H * t, t))
    P = []; C = []; tot = top + W + H
    for s, yy, t in rows:
        g = (y + top - yy) / tot; ring = .012 * math.sin(g * 46 + seed) + .008 * math.sin(g * 97)
        q = base * s * (1 + (.050 * rib - .022 + ring) * (1 - .55 * t)); yw = yy + (lip * (rib - .5) if yy > y - .1 and lip else 0) - H * .05 * rib * t * (1 - t)
        P.append(np.stack([f['x'] + np.sin(a) * q, yw * np.ones(n + 1), f['z'] + np.cos(a) * q], -1)); u = min(1, g * 1.15) * 2; c0, c1 = (np.array(cols[int(min(u, 1.999))]), np.array(cols[int(min(u, 1.999)) + 1])); C.append((c0 + (c1 - c0) * (u % 1 if u < 2 else 1)) * (.84 + .16 * rib)[:, None] * (1 + .05 * math.sin(g * 70)))
    P = np.array(P); P[:, -1] = P[:, 0]; b.w = .4; b.grid(P, 'pearl', uvs=(np.tile(a / 6.2832 * ribs / 2, (len(P), 1)), P[..., 1] / 40), wrap=True, flip=True, var=.06); b.C[-1] = np.clip(b.C[-1] * np.array(C).reshape(-1, 3), 0, 1); b.w = 1


def spiral(b, c, r, h, yaw, tilt, seed, col=BLUSH, turns=3.4):
    """slimak morski: rura zwijajaca sie ku szczytowi."""
    k = (54, 26, 12)[b.lod]; t = np.linspace(0, 1, k); a = t * turns * 2 * math.pi; q = (1 - t) ** 1.25; b.push(move(*c) @ rot((0, 1, 0), yaw) @ rot((1, 0, 0), tilt))
    b.tube(np.stack([np.sin(a) * r * .56 * q, h * (1 - (1 - t) ** 1.1) + r * .35, np.cos(a) * r * .56 * q], -1), np.maximum(r * .50 * q, .05), 'pearl', 10, col=col, tile=14, var=.12); b.pop()


def coral(b, x, z, y, r, h, seed, col):
    """koral: rozwidlajace sie galezie."""
    g = np.random.default_rng(seed); stack = [(np.array([x, y - 1.0, z]), np.array([0, 1., 0]), h * .42, r * .24, 0, '')]; deep = (4, 3, 2)[b.lod]
    while stack:
        p, d, L, q, k, nm = stack.pop(); g = np.random.default_rng([seed] + [ord(c) for c in nm]); s = g.standard_normal(3) * .25; m = p + d * L * .5 + s * L * .15; e = p + d * L
        b.key = 'coral%d_%s' % (seed, nm); b.tube([p, m, e], [q, q * .82, q * .66], 'pearl', 6, col=col, tile=12, var=.2)
        if k < deep:
            for j in range(3 if k == 0 else 2):
                a = g.uniform(0, 6.28); o = np.array([math.sin(a), g.uniform(.25, .9), math.cos(a)]); v = d * .8 + o * .75; v /= np.linalg.norm(v); w = e + v * L * .72
                if math.hypot(w[0] - x, w[2] - z) < r * 1.05 and w[1] < y + h * 1.05:
                    stack.append((e, v, L * .72, q * .66, k + 1, nm + str(j)))
                else:
                    stack.append((e, np.array([v[0] * .1, 1, v[2] * .1]), L * .45, q * .66, 9, nm + str(j)))
        else:
            b.key = 'coralE%d_%s' % (seed, nm); b.lod == 0 and b.ball(e, q * .95, 'pearl', 6, col=np.minimum(np.array(col) * 1.25, 1), tile=12)


# ————————————————————————— budowla —————————————————————————
def frame_of(q):
    return move(q['x'], q['c'], q['z']) @ rot((0, 1, 0), q['yaw'])


def mirror(b, i, q):
    a, h = q['a'], q['b']; n = b.seg(48, 18); t = np.linspace(0, 2 * math.pi, n + 1); E = lambda s, z=0.: np.stack([np.sin(t) * a * s, np.cos(t) * h * s, np.full(n + 1, float(z))], -1)
    b.push(frame_of(q)); b.key = 'mir%d' % i
    if i != 2:
        flat(b, [E(1, .7), E(.5, .9), E(.002, 1.)], (0, 0, 1), 'glass', col=(1, 1, 1), var=0, tile=60)
    else:                                                                  # puste srodkowe lustro: zeby szkla przy ramie
        g = np.random.default_rng(6); j = np.array([g.uniform(.62, .97) if k % 2 else g.uniform(.88, .97) for k in range(n)] + [0]); j[-1] = j[0]
        flat(b, [E(1, .7), E(j, .7)], (0, 0, 1), 'glass', col=(1, 1, 1), var=0, tile=60)
    if i != 2:
        b.key = 'mirB%d' % i; r_ = [E(1.02, -.6), E(.92, -2.0), E(.5, -3.2), E(.002, -3.5)]; b.grid(np.array(r_), 'pearl', col=VIOLET, tile=24, wrap=True, flip=False)
        if (b.N[-1] @ b.T[-1][:3, :3])[:, 2].mean() > 0:
            b.N[-1] = -b.N[-1]; b.F[-1] = b.F[-1][:, ::-1]
    b.key = 'frame%d' % i; b.tube(E(1.045), 1.5 + a * .02, 'rose', 9, up=(0, 0, 1), col=ROSE, tile=16); b.key = 'frameI%d' % i; b.tube(E(1.0, .9), .5, 'rose', 6, up=(0, 0, 1), col=(1, .92, .86), tile=10)
    N = 26 if a > 16 else 18                                               # wieniec z perel i lukow
    for k in range(N):
        v = (k + .5) * 2 * math.pi / N; p = np.array([math.sin(v) * (a * 1.045 + 3.2), math.cos(v) * (h * 1.045 + 3.2), 0]); s = .75 + .55 * abs(math.cos(v)) ** 2
        b.key = 'bead%d_%d' % (i, k)
        if b.lod < 2 or k % 2 == 0:
            b.ball(p, s * 1.1, 'pearl', 8 if b.lod == 0 else 5, col=CREAM, tile=10)
    for sd in (-1, 1):                                                     # zawijasy przy stopie i przy szczycie
        for (cx, cy, r0, tr, dr) in ((a * .62, -h * 1.02, 6.2, 1.55, 1), (a * .50, h * 1.03, 4.6, 1.45, -1)):
            b.key = 'curl%d_%d_%d' % (i, sd, dr); u = np.linspace(0, 1, (26, 13, 7)[b.lod]); an = u * tr * 2 * math.pi; r = r0 * (1 - .86 * u)
            b.tube(np.stack([sd * (cx + np.sin(an) * r), cy - dr * np.cos(an) * r, 0 * u], -1), .8 - .45 * u, 'rose', 6, up=(0, 0, 1), col=ROSE, tile=10)
    b.pop()
    # stopa: kielich i wrzeciono; szczyt: muszla i iglica z gniazdem swiatla
    y0, y1 = q['y'], q['c'] - h; r = 6 if a > 16 else 4.6; b.key = 'stem%d' % i; c = dict(cx=q['x'], cz=q['z'], tile=16)
    b.lathe([(r * 1.05, y0 - .6), (r * 1.05, y0 + 1), (r * .82, y0 + 1.8), (r * .62, y0 + 3.4), (r * .74, y0 + 5.4), (r * .42, y0 + 8.4), (r * .30, y0 + 10)], 'pearl', 24, hard=False, col=CREAM, **c)
    b.key = 'stemM%d' % i; L = y1 - y0 - 10; z = np.linspace(0, 1, (22, 11, 5)[b.lod])
    b.lathe([(1.5 + .55 * math.sin(v * math.pi) + (.35 * math.sin(v * 30) if b.lod == 0 else 0), y0 + 10 + L * v) for v in z], 'rose', 14, hard=False, col=ROSE, **c)
    y2 = q['c'] + h; b.key = 'spire%d' % i
    b.lathe([(.6, y2 - 1), (3.4, y2 + 3.4), (3.7, y2 + 4.6), (1.6, y2 + 5.2), (.9, y2 + 8), (.55, q['h'] - 7), (1.5, q['h'] - 5), (1.1, q['h'] - 4), (.1, q['h'] - 3.4)], 'rose', 14, hard=False, col=ROSE, **c)


def steps(b):
    f, lip = FL['grand'], FL['grandLip']; n = f['n']; z0, z1 = f['a'][1], f['b'][1]; d = (z0 - z1) / n; h = (f['y1'] - f['y0']) / n
    for i in range(n):                                                      # stopnie z masy perlowej o zaokraglonym nosku
        y = f['y0'] + (i + 1) * h; z = z0 - (i + .5) * d; b.key = 'gr%d' % i; b0 = max(BOT - .5, y - 6)
        b.box((0, (y + b0) / 2, z - .4), (f['w'] + .4, (y - b0) / 2, d / 2 + .4), 0, 'pearl', rnd=.28, faces='YZXx', col=CREAM if i % 2 else BLUSH, tile=26, var=.05)
    b.key = 'grLip'; b.box((0, lip['y'] - 1.4, (lip['a'][1] + lip['b'][1]) / 2), (lip['w'], 1.42, (lip['a'][1] - lip['b'][1]) / 2), 0, 'tile', faces='YZXx', tile=44)
    for s in (-1, 1):                                                       # porecze: fala z rozowego zlota zakonczona slimakiem
        x = s * (f['w'] + 1.4); t = np.linspace(0, 1, (30, 15, 7)[b.lod]); b.key = 'grR%d' % s
        b.tube(np.stack([0 * t + x, f['y0'] + (f['y1'] - f['y0']) * t + 4.2 + .9 * np.sin(t * 25), z0 + 1 - (z0 - z1) * t], -1), .55, 'rose', 7, tile=12)
        for k in range(7):
            v = (k + .5) / 7; b.key = 'grP%d_%d' % (s, k); y = f['y0'] + (f['y1'] - f['y0']) * v; b.lathe([(.9, y - 2), (.5, y + 1.2), (.75, y + 2.2), (.35, y + 4)], 'pearl', 8, hard=False, cx=x, cz=z0 + 1 - (z0 - z1) * v, tile=10)
        b.key = 'grS%d' % s; spiral(b, (x + s * .8, BOT, z0 + 2.6), 3.2, 5.4, 90 * s, 0, 4)
    f, lip = FL['down'], FL['pier']; a, c = np.array(f['a']), np.array(f['b']); L = np.linalg.norm(c - a); u = (c - a) / L; yaw = math.atan2(*u) / RAD; n = f['n']; d = L / n; h = (f['y1'] - f['y0']) / n
    for i in range(n):
        y = f['y0'] + (i + 1) * h; p = a + u * (i + .5) * d; b.key = 'dn%d' % i; b0 = max(BOT - .5, y - 6)
        b.box((p[0], (y + b0) / 2, p[1]), (f['w'] + .4, (y - b0) / 2, d / 2 + .4), yaw, 'pearl', rnd=.28, faces='YZzXx', col=CREAM if i % 2 else BLUSH, tile=26, var=.05)
    a2, c2 = np.array(lip['a']), np.array(lip['b']); q = (a2 + c2) / 2; m = np.linalg.norm(c2 - a2) / 2; ya = math.atan2(*(c2 - a2)) / RAD
    b.key = 'pier'; b.box((q[0], lip['y'] - 1.4, q[1]), (lip['w'], 1.42, m), ya, 'tile', faces='YZzXx', tile=44)
    v = np.array([u[1], -u[0]])
    for s in (-1, 1):
        b.key = 'pierR%d' % s; o = v * s * (lip['w'] - .5); b.tube([(a2[0] + o[0], lip['y'] + .02, a2[1] + o[1]), (q[0] + o[0], lip['y'] + .02, q[1] + o[1]), (c2[0] + o[0], lip['y'] + .02, c2[1] + o[1])], .55, 'rose', 6, tile=12)
    # wspornik pomostu: luk muszlowy
    b.key = 'pierB'; b.push(move(a2[0], 0, a2[1]) @ rot((0, 1, 0), ya)); P = []; W = lip['w']; t_ = np.linspace(0, 1, 11 if b.lod == 0 else 5)
    for t in t_:
        k = 3 + 15 * abs(2 * t - 1) ** 2; P.append([[W * .96, lip['y'] - 2.6, 2 * m * t], [W * .8, lip['y'] - 2.6 - k * .7, 2 * m * t], [0, lip['y'] - 2.6 - k, 2 * m * t], [-W * .8, lip['y'] - 2.6 - k * .7, 2 * m * t], [-W * .96, lip['y'] - 2.6, 2 * m * t]])
    P = np.array(P); b.grid(P, 'pearl', col=BLUSH, tile=26); m_ = b.N[-1][:, 1].mean()
    if m_ > 0:
        b.N[-1] = -b.N[-1]; b.F[-1] = b.F[-1][:, ::-1]
    b.pop()


def build(lod, rects):
    b = Mesh(lod, rects)
    # 1. muszle i posadzki
    for i, (k, ribs, tile, mat) in enumerate((('heart', 26, 46, 'tile'), ('landing', 20, 46, 'tile'), ('west', 12, 30, 'tile'), ('east', 12, 30, 'tile'))):
        f = FL[k]; b.key = k; top_of(b, f, mat, (1, 1, 1), tile, 5 if k == 'heart' else 3); b.key = k + 'Shell'; scallop(b, f, ribs, 2 + i)
        q = outline(f, 2 if lod == 0 else 1); c = np.array([f['x'], f['z']]); b.key = k + 'Edge'; e = c + (q - c) * .985; b.tube(np.stack([e[:, 0], np.full(len(e), f['y'] + .02), e[:, 1]], -1), .55, 'rose', 6, tile=14)
    x, z = SEA['x'], SEA['z']; n = b.seg(80, 22); a = np.linspace(0, 2 * math.pi, n + 1); r = np.linspace(1, .002, (12, 6, 3)[lod] + 1)[:, None] * 119.5; X, Z = x + r * np.sin(a), z + r * np.cos(a)
    h = .15 + .17 * noise3(np.stack([X, 0 * X, Z], -1), .06, 4); h[:, -1] = h[:, 0]; P = np.stack([X, BOT + h, Z], -1); b.key = 'bed'; b.grid(P, 'sand', uvs=(X / 30, Z / 30), N=up(P), col=(1, 1, 1), var=.14)
    b.key = 'bowl'; scallop(b, SEA, 46, 9, n0=3, cols=(CREAM, (1, .74, .78), (.50, .36, .62)))
    for i, q in enumerate(S('rail')):                                       # krawedz muszli: zebra zewnatrz, gladka perla wewnatrz, sznur perel
        m = b.seg(46 * 10 * (q['a1'] - q['a0']) / 360, 12); a = np.linspace(q['a0'], q['a1'], m + 1) * RAD; rib = np.abs(np.cos(a * 23)) ** .7; y1 = q['y1']; b.key = 'rim%d' % i; rr = lambda r_, y_: np.stack([x + np.sin(a) * r_, y_ * np.ones(m + 1), z + np.cos(a) * r_], -1)
        b.grid(np.array([rr(121.6 + 5 * rib - 2.6, BOT - 1), rr(122 + 5.4 * rib - 2.4, (BOT + y1) / 2), rr(123 + 5.8 * rib - 2.2, y1 + 1.1 * rib - .8), rr(121 + 3 * rib - 1.4, y1 + 1.1 * rib - .1), rr(118.4, y1 - .5), rr(118.2, y1 - 3), rr(118.4, BOT)]), 'pearl', uvs=(np.tile(a / 6.2832 * 23, (7, 1)), np.array([0, .25, .5, .56, .62, .7, 1.1])[:, None] * np.ones(m + 1)), col=CREAM, var=.07)
        for j, t in enumerate(np.arange(q['a0'] + 3, q['a1'] - 2, 7.826)):
            if lod < 2:
                b.key = 'rimP%d_%d' % (i, j); b.ball((x + math.sin(t * RAD) * 119.4, y1 + .9, z + math.cos(t * RAD) * 119.4), 1.25, 'pearl', 8, col=(1, .93, .95), tile=9)
        for a_ in (q['a0'], q['a1']):
            b.key = 'rimE%d_%d' % (i, a_); p = (x + math.sin(a_ * RAD) * 121, z + math.cos(a_ * RAD) * 121); b.lathe([(4.2, BOT - 1), (3.9, y1 - 3), (4.6, y1 - 1), (4.6, y1 + .8), (3.2, y1 + 1.8), (.05, y1 + 2.2)], 'pearl', 18, cx=p[0], cz=p[1], col=BLUSH, tile=20); spiral(b, (p[0], y1 + 1.6, p[1]), 3.6, 6.2, a_, 0, 3, CREAM)
    # 2. podium: trzy stopnie, brazowe obrecze, w posadzce W z pieciu gwiazd
    b.key = 'dais'; b.ringfloor(0.05, 38, 0, 'pearl', n=72, parts=4, tile=34, nr=2, col=CREAM)
    for i in range(3):
        r_ = 48 - 10 * (i + 1) / 3; r0 = 48 - 10 * i / 3; y = -3 + i; b.key = 'dst%d' % i; b.lathe([(r0, y - .3), (r0, y + .72), (r0 - .28, y + 1.0), (r_ - .3, y + 1.0)], 'pearl', 72, col=(CREAM, BLUSH, CREAM)[i], tile=30)
    b.key = 'dring'; b.ringfloor(33, 34, .05, 'rose', n=72, tile=18, w=.5); b.ringfloor(52, 53.4, -2.94, 'rose', n=80, tile=18, w=.5)
    if lod < 2:
        g = [(q['x'] * .42, -34 + (q['h'] - 120) * -.26) for q in MIR]; b.key = 'wline'; lines(b, [(g[i][0] + (g[i + 1][0] - g[i][0]) * t, g[i][1] - 34 + (g[i + 1][1] - g[i][1]) * t) for i in range(4) for t in np.linspace(0, 1, 6)[:-1]] + [(g[4][0], g[4][1] - 34)], -2.94, .55)
        for i, (gx, gz) in enumerate(g):
            b.key = 'wst%d' % i; b.ringfloor(.05, 3.0, -2.90, 'rose', cx=gx, cz=gz - 34, n=20, parts=2, tile=10, w=.5)
    # 3. lustra, schody
    for i, q in enumerate(MIR):
        mirror(b, i, q)
    steps(b)
    # 4. dno: korale, slimaki, otwarta malza z perla
    for i, q in enumerate(S('coral')):
        coral(b, q['x'], q['z'], q['y0'], q['r'], q['y1'] - q['y0'], 60 + i, ((1, .36, .34), (1, .62, .50), (.86, .34, .52), (.96, .80, .70))[i % 4])
    for i, q in enumerate(S('shell')[:3]):
        r_, h = q['r'], q['y1'] - q['y0']; b.key = 'sh%d' % i
        if i == 1:
            spiral(b, (q['x'], q['y0'] - .6, q['z']), r_ * 1.05, h, 40, 14, 5, BLUSH)
            continue
        m = b.seg(44, 14); a = np.linspace(0, 2 * math.pi, m + 1); rib = np.abs(np.cos(a * 9)) ** .7
        for up_ in (0, 1):                                                 # dwie polowki malzy
            P = np.array([np.stack([np.sin(a) * r_ * s * (1 + .06 * rib), r_ * .42 * (1 - s ** 2.2) + .25 * rib * s, np.cos(a) * r_ * s * (1 + .06 * rib)], -1) for s in np.linspace(1, .01, 6 if lod == 0 else 3)]); b.key = 'sh%d_%d' % (i, up_)
            b.push(move(q['x'], q['y0'] + 1.2, q['z']) @ rot((0, 1, 0), 70 * i + 20) @ move(0, 0, -r_ * .8) @ rot((1, 0, 0), -52 if up_ else 180 + 6) @ move(0, 0, r_ * .8 * (1 if up_ else -1))); b.grid(P, 'pearl', wrap=True, col=(1, .72, .76), tile=12); b.grid(P - [0, .35, 0], 'pearl', wrap=True, flip=True, col=CREAM, tile=12); b.pop()
        b.key = 'shP%d' % i; b.ball((q['x'], q['y0'] + 2.8, q['z']), 1.9, 'lamp', 12, col=(1, .95, .98), tile=12)
    for i, p in enumerate(np.random.default_rng(12).uniform(-1, 1, (26, 3))):   # muszelki i kamyki przy krawedzi
        t = p[0] * math.pi; r_ = 104 + 10 * p[1]; px, pz = x + math.sin(t) * r_, z + math.cos(t) * r_
        if lod == 0 and math.hypot(px - FL['heart']['x'], pz - FL['heart']['z']) > 100:
            b.key = 'peb%d' % i; b.ball((px, BOT + .1, pz), .7 + .5 * abs(p[2]), 'pearl', 7, sq=.6, disp=.2, seed=i, col=(BLUSH, VIOLET, CREAM)[i % 3], tile=8)
    # 5. perly na postumentach, stojak odlamka
    for i, (px, pz, py) in enumerate(D['pearls']):
        b.key = 'lampS%d' % i; b.lathe([(2.7, py - .3), (2.7, py + .6), (1.5, py + 1.3), (.8, py + 3), (.7, py + 6), (1.5, py + 7.4), (2.3, py + 8.0), (1.7, py + 8.1)], 'rose', 14, hard=False, cx=px, cz=pz, tile=12); b.key = 'lampB%d' % i; b.ball((px, py + 9.6, pz), 2.2, 'lamp', 16, col=(1, .95, .98), tile=14)
    q = S('shard')[0]; b.key = 'stand'; b.lathe([(3.2, BOT - .3), (3.2, BOT + .7), (1.9, BOT + 1.5), (.7, BOT + 2.4), (.6, BOT + 4), (1.1, BOT + 4.6), (.05, BOT + 4.9)], 'rose', 18, hard=False, cx=q['x'], cz=q['z'], tile=12)
    return b


def mech():
    out = {}
    def node(name):
        m = Mesh(0); m.key = name; out[name] = m
        return m
    white = dict(col=(1, 1, 1), var=0)
    m = node('star')                                                       # swiatlo na szczycie lustra: gwiazda o pieciu ramionach w kazda strone
    m.ball((0, 0, 0), 1.9, 'glow', 10, **white)
    for i in range(5):
        a = i * 2 * math.pi / 5; m.tube([(math.sin(a) * .8, math.cos(a) * .8, 0), (math.sin(a) * 2.0, math.cos(a) * 2.0, 0), (math.sin(a) * 5.4, math.cos(a) * 5.4, 0)], [.9, .62, .03], 'glow', 5, up=(0, 0, 1), **white)
    for s in (-1, 1):
        m.tube([(0, 0, s * .8), (0, 0, s * 4.2)], [.8, .03], 'glow', 5, up=(0, 1, 0), **white)
    m = node('fork')                                                        # widelki trzymajace odlamek
    u = np.linspace(-1, 1, 13); m.tube(np.stack([np.sin(u * 1.5) * 3.5, 3.4 - np.cos(u * 1.5) * 3.4, 0 * u], -1), .3, 'rose', 7, up=(0, 0, 1), tile=8, cap=True); m.ball((0, 0, 0), .75, 'rose', 8, tile=8)
    m = node('piece')                                                       # odlamek: ostra bryla szkla
    pts = np.array([(-2.9, .6), (-1.2, -1.6), (1.6, -1.3), (3.1, 1.6), (2.0, 5.2), (.2, 7.6), (-1.9, 5.4), (-2.9, .6)])
    for s in (1, -1):
        P = np.array([[(x, y + 1.6, s * .22) for x, y in pts], [(.1, 4.4, s * .30)] * 8]); flat(m, P, (0, 0, s), 'glass', **white)
    return out


def textures():
    tex_pearl(); tex_tile(); tex_rose(); tex_sand()


run('cassio', D, ('pearl', 'tile', 'rose', 'sand', 'glass', 'lamp', 'glow'), build, mech, textures, ('assets/living/b_cassio.glb', 76, 200), dist=60)
