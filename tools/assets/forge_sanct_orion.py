# Sanktuarium Oriona: architektura, mechanizmy, tekstury i mapa swiatla (Blender 5.2, bez platnych uslug).
#   blender -b --factory-startup --python tools/assets/forge_sanct_orion.py -- KATALOG_ROBOCZY [--no-bake] [--tex] [--spp 256]
# Uklad (podlogi, kolizje, slonce) czytany z motion/sanctuaries/orion.js, wiec bryly zgadzaja sie z fizyka gry.
# Wynik w katalogu roboczym: sanct_orion.glb, _lod1, _lod2, _mech.glb (sama geometria), tex_*.png, lm.png (R = okluzja, G = slonce).
# Dalej: tools/assets/sanct-build.sh (meshopt + webp do assets/forge/sanct_orion/).
import bpy, sys, os, math, json, time
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from forge_sanct_kit import *
argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]
SPP = int(argv[argv.index('--spp') + 1]) if '--spp' in argv else 256
os.makedirs(OUT, exist_ok=True)
D = json.loads(open(os.path.join(HERE, '../../motion/sanctuaries/orion.js'), encoding='utf8').read().split('\nexport default', 1)[1].strip().rstrip(';'))
S = lambda k: [q for q in D['solids'] if q['k'] == k]
T0 = time.time()

STONE = (.95, .90, .82); PALE = (1, .97, .92); DARK = (.55, .50, .47); ROCK = (.62, .56, .55)
GOLD = (1, 1, 1); MOSS = (.42, .50, .26); SOOT = (.38, .33, .32)


# ————————————————————————— tekstury —————————————————————————
def tex_ashlar(n=1024):
    r = np.random.default_rng(7)
    H = np.zeros((n, n)); tint = np.zeros((n, n)); joint = np.ones((n, n))
    rows = np.array([0, 150, 330, 470, 660, 820, 1024]) * n // 1024
    wob = tnoise(n, 2.2, 3) * 1.6
    yy, xx = np.mgrid[0:n, 0:n].astype(float)
    yy2, xx2 = yy + wob, xx + np.roll(wob, 300, 0)
    for j in range(len(rows) - 1):
        y0, y1 = rows[j], rows[j + 1]
        k = r.integers(3, 5)
        e = np.sort((np.linspace(0, n, k, endpoint=False) + r.uniform(-45, 45, k) + r.uniform(0, n)) % n)
        for i in range(k):
            a, b = e[i], e[(i + 1) % k]
            w = (b - a) % n
            dx = np.minimum((xx2 - a) % n, (b - xx2) % n)
            ins = ((xx2 - a) % n) < w
            dy = np.minimum((yy2 - y0) % n, (y1 - yy2) % n)
            m = ins & (((yy2 - y0) % n) < (y1 - y0))
            q = np.minimum(dx, dy)
            edge = np.clip((q - 1.5) / 7, 0, 1)
            slope = ((xx - a) % n / max(w, 1) - .5) * r.uniform(-.5, .5) + r.uniform(-.35, .35)
            H[m] = (edge ** .5 * 3.0 + slope)[m]
            joint[m] = np.clip((q - .5) / 4, 0, 1)[m]
            tint[m] = r.uniform(-1, 1)
    big, mid, fine = tnoise(n, 1.9, 11), tnoise(n, 1.3, 12), tnoise(n, .7, 13)
    crack = np.exp(-(np.abs(tnoise(n, 2.1, 21)) / .035) ** 2) * (tnoise(n, 2.4, 22) > .55)
    pits = np.clip(mid - 1.5, 0, 1)
    H = H + .35 * big + .35 * mid + .18 * fine - 2.2 * crack - 1.6 * pits
    base = np.array([.74, .655, .55])[None, None]
    c = base * (1 + .085 * tint + .06 * big + .05 * mid + .035 * fine)[..., None]
    c = c * (1 - .07 * np.clip(tnoise(n, 2.2, 31), 0, 2)[..., None] * np.array([.2, .5, 1.1]))
    c = c * (.42 + .58 * joint)[..., None] * (1 - .45 * crack - .3 * pits)[..., None]
    png(OUT + '/tex_stone.png', c)
    png(OUT + '/tex_stone_n.png', normal_map(H, .42))


def tex_marble(n=512):
    big, mid, fine = tnoise(n, 1.8, 41), tnoise(n, 1.2, 42), tnoise(n, .6, 43)
    vein = np.exp(-(np.abs(tnoise(n, 1.7, 44) + .3 * mid) / .06) ** 2)
    c = np.array([.77, .70, .61])[None, None] * (1 + .07 * big + .05 * mid + .04 * fine)[..., None]
    c = c * (1 - .16 * vein[..., None] * np.array([.6, .8, 1.]))
    pits = np.clip(mid - 1.3, 0, 1)
    c = c * (1 - .35 * pits)[..., None]
    png(OUT + '/tex_marble.png', c)
    png(OUT + '/tex_marble_n.png', normal_map(.6 * big + .7 * mid + .3 * fine - 2 * pits - .5 * vein, .3))


def tex_gold(n=1024):
    q = n // 4
    yy, xx = np.mgrid[0:q, 0:n].astype(float)
    v = 1 - (yy + .5) / q            # 0 dol pasa, 1 gora
    fr = np.clip(np.minimum(v, 1 - v) / .02, 0, 1)
    frame = lambda a, b: np.clip(1 - np.abs(np.minimum(v, 1 - v) - (a + b) / 2) / ((b - a) / 2), 0, 1) ** .5
    H = []
    ham = tnoise(n, 1.6, 51, m=q)
    H.append(ham * .5 + 1.2 * frame(.0, .05))
    # 1: meander
    s = q / 8
    X, Y = (xx / s) % 8, v * 8
    def bar(x0, x1, y0, y1):
        return (np.clip(np.minimum(X - x0, x1 - X) * s / 3, 0, 1) * np.clip(np.minimum(Y - y0, y1 - Y) * s / 3, 0, 1))
    me = np.maximum.reduce([bar(0, 8, 1.2, 1.75), bar(0.4, 1, 1.2, 6.6), bar(.4, 6.6, 6.0, 6.6), bar(6, 6.6, 2.6, 6.6), bar(2.2, 6.6, 2.6, 3.2), bar(2.2, 2.8, 2.6, 5), bar(2.2, 5, 4.4, 5)])
    H.append(me * 4 + 2.5 * frame(.02, .09) + ham * .25)
    # 2: podzialka stopniowa
    t = np.zeros((q, n))
    for k in range(64):
        c = (k + .5) * n / 64
        h = .62 if k % 8 == 0 else (.45 if k % 4 == 0 else .3)
        w = 3.4 if k % 8 == 0 else 2.0
        t = np.maximum(t, np.clip((w - np.abs(xx - c)) / 1.5, 0, 1) * (v > .12) * (v < .12 + h))
    for k in range(8):   # znaki nad glownymi kreskami
        c = (k * 8 + .5) * n / 64
        rr = np.hypot(xx - c, (v - .84) * q)
        t = np.maximum(t, np.clip((3 - np.abs(rr - 12 - 2 * (k % 3))) / 1.5, 0, 1))
        t = np.maximum(t, np.clip((3.5 - rr) / 1.5, 0, 1))
    H.append(-t * 3.5 + 2.5 * frame(.02, .08) + ham * .3)
    # 3: gwiazdy i linie konstelacji, nity
    r = np.random.default_rng(5)
    t = np.zeros((q, n))
    pts = [(n * (i + .5) / 12 + r.uniform(-18, 18), r.uniform(.28, .72)) for i in range(12)]
    for i, (x, y) in enumerate(pts):
        x2, y2 = pts[(i + 1) % 12]
        if i % 4 != 3:
            dx, dy = (x2 - x), (y2 - y) * q
            px, py = xx - x, (v - y) * q
            u = np.clip((px * dx + py * dy) / (dx * dx + dy * dy), 0, 1)
            t = np.maximum(t, .6 * np.clip((2.4 - np.hypot(px - u * dx, py - u * dy)) / 1.5, 0, 1))
        for o in (-n, 0, n):
            px, py = np.abs(xx - x + o), np.abs((v - y) * q)
            R = 26 if i % 3 == 0 else 17
            t = np.maximum(t, np.clip((R - (px ** .55 + py ** .55) ** (1 / .55)) / 4, 0, 1))
    riv = np.clip((7 - np.hypot((xx % 64) - 32, (np.minimum(v, 1 - v) - .1) * q)) / 4, 0, 1)
    H.append(t * 4 + riv * 3 + 2.5 * frame(.0, .035) + ham * .3)
    H = np.concatenate(H)
    big, mid, fine = tnoise(n, 1.9, 61), tnoise(n, 1.1, 62), tnoise(n, .6, 63)
    blur = lambda a, k: sum(np.roll(a, (i, j), (0, 1)) for i in range(-k, k + 1, 2) for j in range(-k, k + 1, 2)) / ((k + 1) ** 2)
    cav = np.clip((blur(H, 6) - H) * .35, 0, 1)          # zaglebienia: brud i patyna
    edge = np.clip((H - blur(H, 6)) * .3, 0, 1)
    pat = np.clip(cav * 1.1 + .55 * np.clip(big * .8 + mid * .45 - .75, 0, 1), 0, 1)
    gold = np.array([.93, .66, .27])[None, None] * (1 + .05 * mid + .05 * fine)[..., None]
    gold = gold + edge[..., None] * np.array([.12, .16, .16])
    old = np.array([.30, .22, .13])[None, None] * (1 + .15 * mid)[..., None]
    ver = np.array([.27, .42, .37])[None, None] * (1 + .12 * mid)[..., None]
    k2 = np.clip(tnoise(n, 1.7, 64) * .7 - .35, 0, 1)[..., None]
    c = gold * (1 - pat[..., None]) + (old * (1 - k2) + ver * k2) * pat[..., None]
    rough = np.clip(.34 + .07 * mid + .05 * fine + .5 * pat - .1 * edge, .16, .95)
    metal = np.clip(1 - .85 * pat, 0, 1)
    png(OUT + '/tex_gold.png', c)
    png(OUT + '/tex_gold_mr.png', np.stack([np.ones_like(rough), rough, metal], -1))
    png(OUT + '/tex_gold_n.png', normal_map(H, .36))


# ————————————————————————— bryly wspolne —————————————————————————
def under(cx, cz, r, y, depth, seed, b, n=72, sq=1.0):
    """spod wyspy: gzyms, zloty pas, mur i zwisajaca skala."""
    def disp(P, t):
        q = P - np.array([cx, 0, cz])
        f = 1 + np.clip(t * 5, 0, 1) * (.22 * noise3(P, .022, seed) + .13 * noise3(P * np.array([1, .35, 1]), .085, seed + 1) + .05 * noise3(P, .2, seed + 3))
        Q = P.copy()
        Q[..., 0] = cx + q[..., 0] * f; Q[..., 2] = cz + q[..., 2] * f
        Q[..., 1] += np.clip(t * 4, 0, 1) * (1 - t * .5) * depth * .10 * noise3(P, .03, seed + 2)
        return Q
    z = np.linspace(0, 1, 13 if b.lod == 0 else 6)
    prof = [(max(.4, (r - 9) * (1 - q ** 1.55) ** .8 * (1 - .12 * math.sin(q * 9))), y - 26 - depth * q) for q in z][::-1]
    b.w = .22
    b.lathe(prof, 'marble', n, cx=cx, cz=cz, hard=False, col=ROCK, var=.30, tile=38, disp=lambda P, t: disp(P, 1 - t), dirt=(y - 26 - depth, y - 30, (.62, .58, .74)))
    b.w = 1


def rim(cx, cz, r, y, b, gaps=(), n=120, big=True):
    """gzyms i mur pod krawedzia podlogi; gaps: [(az, polowa kata)] przerwy na przejscia (gorne 6 j.)."""
    b.lathe([(r - 9, y - 27), (r - 7, y - 20), (r - 4, y - 19)], 'stone', n, cx=cx, cz=cz, col=DARK, tile=36)
    b.lathe([(r - 4, y - 19), (r - 4, y - 11.5)], 'gold', n, cx=cx, cz=cz, row=3 if big else 2)
    b.lathe([(r - 4, y - 11.5), (r - 2, y - 10.5), (r - 2, y - 7.5)], 'stone', n, cx=cx, cz=cz, col=STONE, tile=36)
    seg = []
    if not gaps:
        seg = [(0, 360)]
    else:
        g = sorted((a - h, a + h) for a, h in gaps)
        for i, (a, e) in enumerate(g):
            nx = g[(i + 1) % len(g)][0] + (360 if i == len(g) - 1 else 0)
            seg.append((e, nx))
    for a0, a1 in seg:
        b.lathe([(r - 2, y - 7.5), (r + 2.6, y - 5), (r + 2.6, y - 1.6), (r + 1.2, y - .3), (r - .2, y)], 'marble', n, a0, a1, cx=cx, cz=cz, col=PALE, tile=40)


def rails(b):
    for i, q in enumerate(S('rail')):
        b.key = 'rail%d' % i
        a0, a1 = q['a0'], q['a1']
        if a1 < a0:
            a1 += 360
        r, cx, cz, top = q['r'], q['x'], q['z'], q['y1']
        yf = top - 4.6
        L = (a1 - a0) * RAD * r
        n = max(4, int(L / 9)) * 360 / (a1 - a0)
        k = dict(cx=cx, cz=cz)
        b.lathe([(r - 1.5, top - 1.1), (r + 1.5, top - 1.1), (r + 1.5, top - .2), (r + 1.0, top), (r - 1.0, top), (r - 1.5, top - .2), (r - 1.5, top - 1.1)], 'marble', n, a0, a1, col=PALE, tile=20, **k)
        b.lathe([(r + 1.3, yf), (r + 1.3, yf + .8), (r - 1.3, yf + .8), (r - 1.3, yf)], 'marble', n, a0, a1, col=STONE, tile=20, **k)
        m = max(1, round(L / 22))
        for j in range(m + 1):
            a = (a0 + (a1 - a0) * j / m) * RAD
            c = (cx + r * math.sin(a), yf + 2.7, cz + r * math.cos(a))
            b.box(c, (1.9, 2.7, 1.9), a / RAD, 'marble', faces='xXYzZ', col=PALE, tile=14)
            if b.lod < 2:
                b.ball((c[0], yf + 6.1, c[2]), .95, 'gold', 8)
            if b.lod == 0 and j < m:
                for t in range(1, 6):
                    a2 = (a0 + (a1 - a0) * (j + t / 6) / m) * RAD
                    b.push(move(cx + r * math.sin(a2), 0, cz + r * math.cos(a2)))
                    b.lathe([(.7, yf + .8), (.74, yf + 1.7), (.42, yf + 3.5)], 'marble', 6, hard=False, col=PALE, tile=10)
                    b.pop()


def column(b, x, z, y0, y1, broken=False, seed=0):
    b.push(move(x, 0, z))
    az = math.atan2(x, z) / RAD
    b.box((0, y0 + 1.6, 0), (8.2, 1.6, 8.2), az, 'marble', rnd=.5, faces='xXYzZ', col=STONE, tile=26)
    b.lathe([(7.6, y0 + 3.2), (8.0, y0 + 4.2), (7.4, y0 + 5.3), (6.5, y0 + 5.8)], 'gold', 32, hard=False, row=0)
    H = y1 - y0
    top = y1 if broken else y1 - 8
    if broken:
        def jag(P, t):
            Q = P.copy()
            Q[..., 1] -= (t > .99) * (4 + 5 * noise3(P * np.array([1, 0, 1]), .22, seed))
            return Q
        prof = [(6.5, y0 + 5.8), (6.4, y0 + 5.8 + (H - 5.8) * .5), (6.2, top)]
        b.lathe(prof, 'marble', 64 if b.lod == 0 else 32, hard=False, flute=(16, .10), col=STONE, var=.14, tile=26, disp=jag, dirt=(y0, y0 + 16, (.72, .70, .55)))
        b.lathe([(5.9, top - 7.5), (.1, top - 5)], 'marble', 16, col=DARK, tile=20)
    else:
        prof = [(6.5, y0 + 5.8), (6.6, y0 + 5.8 + (H - 14) * .33), (6.2, y0 + 5.8 + (H - 14) * .7), (5.6, top)]
        b.lathe(prof, 'marble', 64 if b.lod == 0 else 32, hard=False, flute=(16, .10), col=STONE, tile=26, dirt=(y0, y0 + 18, (.74, .71, .56)))
        b.lathe([(5.9, top), (6.3, top + .6), (6.3, top + 1.6), (5.8, top + 2.1)], 'gold', 32, hard=False, row=0)
        b.lathe([(5.8, top + 2.1), (6.6, top + 4.2), (8.2, top + 5.6)], 'gold', 32, hard=False, row=3)
        b.box((0, y1 - 1.2, 0), (8.6, 1.2, 8.6), az, 'marble', rnd=.35, col=PALE, tile=26)
    b.pop()


def beam_arc(b, a0, a1, r, y, h, hw, n=160, jag=0):
    """architraw luku kolumnady z zlotym fryzem i gzymsem."""
    k = dict(n=n, a0=a0, a1=a1)
    b.lathe([(r - hw, y), (r + hw, y)], 'marble', col=DARK, tile=26, **k)
    b.lathe([(r + hw, y), (r + hw, y + h * .3)], 'marble', col=STONE, tile=26, **k)
    b.lathe([(r + hw - .3, y + h * .3), (r + hw - .3, y + h * .78)], 'gold', row=1, **k)
    b.lathe([(r + hw, y + h * .78), (r + hw + 1.8, y + h * .92), (r + hw + 1.8, y + h), (r - hw - 1.8, y + h), (r - hw - 1.8, y + h * .92), (r - hw, y + h * .78)], 'marble', col=PALE, tile=26, **k)
    b.lathe([(r - hw + .3, y + h * .78), (r - hw + .3, y + h * .3)], 'gold', row=1, **k)
    b.lathe([(r - hw, y + h * .3), (r - hw, y)], 'marble', col=STONE, tile=26, **k)
    for a, fl in ((a0, True), (a1, False)):
        P = []
        for yy in (y, y + h):
            P.append([[q * math.sin(a * RAD), yy, q * math.cos(a * RAD)] for q in (r - hw - (1.5 if yy > y else 0), r + hw + (1.5 if yy > y else 0))])
        P = np.array(P)
        b.grid(P, 'marble', flip=not fl, col=DARK, tile=26)


def stairs(b, f, wmat='stone'):
    a, c = np.array(f['a'], float), np.array(f['b'], float)
    d = c - a
    L = np.linalg.norm(d)
    u = d / L
    yaw = math.atan2(u[0], u[1]) / RAD
    n, h = f['n'], (f['y1'] - f['y0']) / f['n']
    b.push(move(a[0], 0, a[1]) @ rot((0, 1, 0), yaw))   # os Z = kierunek pod gore
    W = f['w']
    for i in range(n):
        z0, z1, y = i * L / n, (i + 1) * L / n, f['y0'] + (i + 1) * h
        if i == n - 1:
            y -= .12
        # stopien: podstopnica (ku -Z) + nosek + stopnica
        e = .22
        nos = [(z0, y - h - .1), (z0, y - .45), (z0 - .28, y - .4), (z0 - .28, y - .08), (z0 - .1, y)] if b.lod == 0 else [(z0, y - h - .1), (z0, y)]
        for j in range(len(nos) - 1):
            P = np.array([[[W, nos[j][1], nos[j][0]], [-W, nos[j][1], nos[j][0]]], [[W, nos[j + 1][1], nos[j + 1][0]], [-W, nos[j + 1][1], nos[j + 1][0]]]])
            b.grid(P, 'marble', col=STONE if j else (.8, .74, .66), tile=26, uoff=i * .37)
        P = np.array([[[W, y, nos[-1][0]], [0, y, nos[-1][0]], [-W, y, nos[-1][0]]], [[W, y, z1], [0, y, z1], [-W, y, z1]]])
        b.grid(P, 'stone', col=STONE, tile=26, uoff=i * .29)
    b.pop()


def tree(b, x, z, y, h, seed):
    r = np.random.default_rng(seed)
    b.push(move(x, y, z) @ rot((0, 1, 0), seed * 71))
    p, q = [np.array([0., -1, 0])], np.array([0., 0, 0])
    dr = np.array([r.uniform(-.25, .25), 1, r.uniform(-.25, .25)])
    for i in range(6):
        q = q + dr / np.linalg.norm(dr) * h * .13
        p.append(q)
        dr = dr + np.array([r.uniform(-.5, .5), 0, r.uniform(-.5, .5)])
    b.tube(p, np.linspace(2.4, 1.1, 7), 'marble', 9, col=(.36, .27, .20), var=.3, tile=12)
    C = []
    for i in range(6):
        a = i * 2.4 + r.uniform(0, .6)
        s = p[3 + i % 4]
        e = s + np.array([math.cos(a) * h * .30, h * r.uniform(.12, .32), math.sin(a) * h * .30])
        m = (s + e) / 2 + np.array([0, h * .05, 0])
        b.tube([s, m, e], [.9, .6, .3], 'marble', 5, col=(.36, .27, .20), var=.3, tile=12)
        k = 130
        g = r.standard_normal((k, 3))
        g = g / np.linalg.norm(g, axis=1, keepdims=True) * (r.uniform(.35, 1, (k, 1)) ** .5)
        C.append(e + g * np.array([h * .19, h * .11, h * .19]))
    for c in C:
        b.leaves(c, .048 * h, r, (.50, .47, .17) if seed % 2 else (.42, .46, .20))
    b.pop()


def grass(b, x, z, y, rad, n, seed, col=(.44, .47, .19)):
    if b.lod == 2:
        return
    r = np.random.default_rng(seed)
    a, q = r.uniform(0, 6.28, n), rad * r.uniform(0, 1, n) ** .6
    b.push(move(x, y, z))
    C = np.stack([np.cos(a) * q, r.uniform(.2, 1.3, n), np.sin(a) * q], -1)
    b.leaves(C, 1.0, r, col, flat=.22)
    b.pop()


# ————————————————————————— budowla —————————————————————————
def build(lod, rects):
    b = Mesh(lod, rects)
    # 1. glowny taras: pierscienie posadzki, wstawki, gzyms, skala
    b.key = 'main'
    b.ringfloor(140, 146, -8, 'gold', 1, n=144)
    b.ringfloor(146, 193, -8, 'stone', n=144, col=STONE, nr=2, tile=44)
    b.ringfloor(193, 200, -8, 'marble', n=144, col=PALE, tile=30)
    b.ringfloor(84, 140, -8, 'stone', n=144, col=PALE, nr=2, tile=44)
    b.ringfloor(78, 84, -8, 'gold', 2, n=144)
    b.ringfloor(59.5, 78, -8, 'marble', n=144, col=(.70, .66, .64), tile=40)
    rim(0, 0, 200, -8, b, gaps=((0, 9.4), (104, 4.4), (283, 3.9)), n=144)
    under(0, 0, 200, -8, 235, 1, b, 88)
    # promienie zlota w posadzce (8) + pas Oriona w kamieniu
    b.key = 'inlay'
    for i in range(16):
        a = i * 22.5 + 11.25
        b.push(rot((0, 1, 0), a))
        w = 1.0 if i % 2 else 1.7
        P = np.array([[[-w, -7.93, 139], [w, -7.93, 139]], [[-w, -7.93, 85], [w, -7.93, 85]]])
        b.grid(P, 'gold', uvs=(P[..., 2] / 60 + i * .23, .86 + P[..., 0] / 60), w=.5)
        b.pop()
    # 2. podium opiekuna
    b.key = 'dais'
    f = [q for q in D['floors'] if q['id'] == 'daisSteps'][0]
    n, dr, h = f['n'], (f['r0'] - f['r1']) / f['n'], (f['y1'] - f['y0']) / f['n']
    for i in range(n):
        r, y = f['r0'] - i * dr, f['y0'] + (i + 1) * h
        b.lathe([(r, y - h), (r, y - .5), (r + .3, y - .45), (r + .3, y - .1), (r + .1, y), (r - dr, y)] if lod == 0 else [(r, y - h), (r, y), (r - dr, y)], 'marble', 96, col=PALE if i % 2 else STONE, tile=30)
    b.ringfloor(40, 46, 0, 'gold', 3, n=96)
    b.ringfloor(17, 40, 0, 'stone', n=96, col=(.80, .76, .74), nr=1, tile=30)
    b.ringfloor(13, 17, 0, 'gold', 1, n=96)
    b.ringfloor(0, 13, 0, 'marble', n=96, col=(.62, .60, .64), tile=20)
    # 3. schody i taras ladowania
    b.key = 'grand'
    stairs(b, [q for q in D['floors'] if q['id'] == 'grand'][0])
    for q in S('cheek'):
        b.box((q['x'], (q['y0'] + q['y1']) / 2, q['z']), (q['hw'], (q['y1'] - q['y0']) / 2, q['hd']), 0, 'stone', rnd=.5, col=STONE, tile=30, dirt=(-46, -20, DARK))
        b.box((q['x'], q['y1'] + .35, q['z']), (q['hw'] + .25, .35, q['hd'] + .15), 0, 'gold', row=0)
    # zebro pod schodami
    P = [[[32, -8 - 1.2, 197], [-32, -8 - 1.2, 197]], [[32, -46, 197], [-32, -46, 197]], [[32, -60, 222], [-32, -60, 222]], [[32, -46, 247], [-32, -46, 247]]]
    b.grid(np.array(P)[::-1], 'stone', col=DARK, flip=False, tile=36, w=.4)
    b.key = 'landing'
    lx, lz, ly = 0, 322, -28
    b.ringfloor(73, 80, ly, 'marble', cx=lx, cz=lz, n=96, col=PALE, tile=30)
    b.ringfloor(50, 73, ly, 'stone', cx=lx, cz=lz, n=96, col=STONE, tile=40)
    b.ringfloor(44, 50, ly, 'gold', 2, cx=lx, cz=lz, n=96)
    b.ringfloor(16, 44, ly, 'stone', cx=lx, cz=lz, n=96, col=(.86, .81, .78), tile=36)
    b.ringfloor(12, 16, ly, 'gold', 1, cx=lx, cz=lz, n=96)
    b.ringfloor(0, 12, ly, 'marble', cx=lx, cz=lz, n=96, col=(.62, .60, .64), tile=20)
    for i in range(8):   # gwiazda kompasu
        a = i * 45
        R, w = (43, 5) if i % 2 == 0 else (30, 3.6)
        b.push(move(lx, 0, lz) @ rot((0, 1, 0), a))
        for sx, c in ((-1, (1, .95, .85)), (1, (.55, .5, .45))):
            P = np.array([[[0, ly + .06, R], [0, ly + .06, R]], [[sx * w, ly + .06, 16 + w * .4], [0, ly + .06, 16]]])
            uv = (P[..., 2] / 60 + i * .23, .84 + P[..., 0] / 60)   # rysunek zlota wzdluz ramienia, bez rozciagania
            b.grid(P, 'gold', uvs=uv, col=c, flip=(sx > 0), N=np.tile([0., 1., 0.], (2, 2, 1)) * (-1 if sx > 0 else 1), w=.6)
        b.pop()
    rim(lx, lz, 80, ly, b, gaps=((180, 27),), n=96)
    under(lx, lz, 80, ly, 105, 5, b, 56)
    # 4. tarasy boczne i mosty
    for key, fid, col in (('maps', 'maps', 2), ('garden', 'garden', 3)):
        q = [g for g in D['floors'] if g['id'] == fid][0]
        b.key = key
        x, z, y, r = q['x'], q['z'], q['y'], q['r']
        k = dict(cx=x, cz=z)
        b.ringfloor(r - 7, r, y, 'marble', n=80, col=PALE, tile=30, **k)
        b.ringfloor(r - 11, r - 7, y, 'gold', col, n=80, **k)
        if key == 'maps':
            b.ringfloor(0, r - 11, y, 'stone', n=80, col=(.82, .78, .76), tile=36, **k)
        else:
            b.ringfloor(29, r - 11, y, 'stone', n=80, col=(.62, .66, .44), tile=36, var=.3, **k)
            b.ringfloor(0, 29, y, 'marble', n=80, col=(.55, .56, .42), tile=26, var=.3, **k)
        az = math.atan2(-x, -z) / RAD % 360
        rim(x, z, r, y, b, gaps=((az, 16),), n=80, big=False)
        under(x, z, r, y, 80, 11 + col, b, 48)
    b.key = 'bridge'
    q = [g for g in D['floors'] if g['id'] == 'mapsBridge'][0]
    A, B = np.array(q['a']), np.array(q['b'])
    # bryla mostu siega pod oba gzymsy
    u = (B - A) / np.linalg.norm(B - A)
    A2, B2 = A - u * 1.0, B + u * 1.0
    c = (A2 + B2) / 2
    yaw = math.atan2(u[0], u[1]) / RAD
    L = np.linalg.norm(B2 - A2) / 2
    b.box((c[0], -8.06 - 4, c[1]), (q['w'] + 2.6, 4, L), yaw, 'stone', col=STONE, tile=30)
    for sx in (-1, 1):
        b.push(move(c[0], 0, c[1]) @ rot((0, 1, 0), yaw))
        P = [[[sx * (q['w'] + 2.7), -14.5, -L], [sx * (q['w'] + 2.7), -14.5, L]], [[sx * (q['w'] + 2.7), -10, -L], [sx * (q['w'] + 2.7), -10, L]]]
        b.grid(np.array(P), 'gold', row=1, flip=sx > 0)
        b.pop()
    q = [g for g in D['floors'] if g['id'] == 'gardenStair'][0]
    stairs(b, q)
    A, B = np.array(q['a']), np.array(q['b'])
    u = (B - A) / np.linalg.norm(B - A); yaw = math.atan2(u[0], u[1]) / RAD; L = np.linalg.norm(B - A)
    b.push(move(A[0], 0, A[1]) @ rot((0, 1, 0), yaw))
    P = [[[14, -9.4, L], [-14, -9.4, L]], [[14, -36, L * .8], [-14, -36, L * .8]], [[14, -40, L * .4], [-14, -40, L * .4]], [[14, -34, 0], [-14, -34, 0]]]
    b.grid(np.array(P)[::-1], 'stone', col=DARK, tile=30, w=.4)
    b.pop()
    for q in S('side'):
        yaw = q['yaw']; y0 = -34 if q['y0'] < -20 else -16
        b.box((q['x'], (y0 + q['y1'] - 1) / 2, q['z']), (q['hw'], (q['y1'] - 1 - y0) / 2, q['hd']), yaw, 'stone', col=STONE, tile=30)
        b.box((q['x'], q['y1'] - .5, q['z']), (q['hw'] + .5, .5, q['hd'] + .3), yaw, 'marble', rnd=.2, col=PALE, tile=20)
    rails(b)
    # 5. kolumnady
    for i, q in enumerate(S('pillar')):
        b.key = 'pillar%d' % i
        column(b, q['x'], q['z'], q['y0'], q['y1'], seed=i)
    for i, q in enumerate(S('broken')):
        b.key = 'broken%d' % i
        column(b, q['x'], q['z'], q['y0'], q['y1'], True, seed=i + 9)
    b.key = 'arch'
    beam_arc(b, 52.5, 87.5, 180, 58, 11, 7)
    beam_arc(b, 304 - 3.5, 304 + 6, 180, 58, 11, 7)
    beam_arc(b, 360 - 109.5, 360 - 88, 180, 58, 11, 7)
    # iglice na architrawach
    for a in (56, 70, 84, -56, -92, -106):
        x, z = 180 * math.sin(a * RAD), 180 * math.cos(a * RAD)
        b.push(move(x, 69, z))
        b.lathe([(4.2, 0), (3.4, 2.2), (1.7, 3.4), (2.6, 6.5), (1.0, 9), (.5, 17), (.05, 23)], 'gold', 16, hard=False, row=0)
        b.pop()
    # 6. armilaria: cokol, kolyska, nieruchomy pierscien
    b.key = 'arm'
    ax, ay, az_, AR = D['armillary']['x'], D['armillary']['y'], D['armillary']['z'], D['armillary']['R']
    b.push(move(ax, 0, az_))
    b.lathe([(34, -8), (34, -2), (32.5, -1)], 'marble', 64, col=STONE, tile=30)
    b.lathe([(31, -1), (31, 9)], 'stone', 64, col=STONE, tile=30)
    b.lathe([(31, 9), (33.5, 10.5), (33.5, 13)], 'marble', 64, col=PALE, tile=30)
    b.lathe([(33.5, 13), (33.5, 16)], 'gold', 64, row=1)
    b.lathe([(33.5, 16), (12, 16)], 'marble', 48, col=PALE, tile=30)
    b.lathe([(12, 16), (9, 17), (7, 20)], 'gold', 32, hard=False, row=0)
    for sx in (-1, 1):
        b.box((sx * 62, -8 + 21, 0), (17, 21, 13), 0, 'stone', rnd=1.2, faces='xXYzZ', col=STONE, tile=30)
        b.box((sx * 62, 35, 0), (18.5, 2, 14.5), 0, 'marble', rnd=.6, col=PALE, tile=30)
        b.box((sx * 62, -5, 0), (19, 3, 15), 0, 'marble', rnd=.6, faces='xXYzZ', col=PALE, tile=30)
        for sz in (-1, 1):
            P = np.array([[[sx * 62 - 14 * sz, 4, sz * 13.15], [sx * 62 + 14 * sz, 4, sz * 13.15]], [[sx * 62 - 14 * sz, 11, sz * 13.15], [sx * 62 + 14 * sz, 11, sz * 13.15]]])
            b.grid(P, 'gold', row=3)
        # zebra-rogi obejmujace pierscien
        for sz in (-7, 7):
            t = np.linspace(0, 1, 15 if lod == 0 else 8)
            an = np.radians(118 - 74 * t ** 1.05)      # od dolu (przy cokole) po bokach do gory
            rr = AR + 9 + 7 * t ** 2
            p = np.stack([sx * rr * np.sin(an), ay - rr * -np.cos(an) if False else ay + rr * np.cos(an), np.full_like(t, sz) * (1 - .55 * t)], -1)
            # poczatek wpuszczony w cokol
            s0 = np.array([[sx * 62, 34, sz]])
            q0 = np.array([[sx * 80, 50, sz]])
            q1 = np.array([[sx * 104, 72, sz * .98]])
            p = np.concatenate([s0, q0, q1, p[1:]])
            b.tube(p, np.concatenate([[5, 4.8, 4.5], np.linspace(4.2, .35, len(p) - 3)]), 'gold', 10, row=0, up=(0, 0, 1), flat=1.25)
    b.push(move(0, ay, 0) @ rot((1, 0, 0), 90))
    sec = [(AR - 3, -6), (AR + 2, -6), (AR + 3.4, -4.6), (AR + 3.4, 4.6), (AR + 2, 6), (AR - 3, 6), (AR - 3, -6)]
    b.lathe(sec, 'gold', 160, row=[0, 0, 2, 0, 0, 1])
    b.pop()
    for a in range(0, 360, 30):       # kamienie-gwiazdy na pierscieniu
        b.ball(((AR + 4) * math.sin(a * RAD), ay + (AR + 4) * math.cos(a * RAD), 0), 3.1 if a % 90 else 5, 'gold', 12, row=0)
    b.pop()
    # 7. wieza z kopula i ruina
    b.key = 'tower'
    q = S('tower')[0]
    x, z = q['x'], q['z']
    face = math.atan2(-x, -z) / RAD
    b.push(move(x, 0, z) @ rot((0, 1, 0), face))    # +Z wiezy patrzy na srodek placu
    b.lathe([(28, -8), (28, -3), (26.4, -2)], 'marble', 56, col=PALE, tile=30)
    b.lathe([(26.4, -2), (25.4, 24)], 'stone', 56, hard=False, col=STONE, tile=30, dirt=(-8, 12, (.75, .72, .58)))
    b.lathe([(25.4, 24), (26.4, 25), (26.4, 29.5), (25.2, 30.5)], ['marble', 'gold', 'marble'], 56, row=[None, 3, None], tile=30)
    b.lathe([(25.2, 30.5), (24.4, 56)], 'stone', 56, hard=False, col=STONE, tile=30)
    b.lathe([(24.4, 56), (27.6, 59), (27.6, 61)], 'marble', 56, col=PALE, tile=30)
    b.lathe([(27.6, 61), (27.6, 65)], 'gold', 56, row=1)
    b.lathe([(27.6, 65), (24.6, 66)], 'marble', 56, col=PALE, tile=30)
    # kopula ze szczelina
    dome = [(24.6 * math.cos(t), 66 + 27 * math.sin(t)) for t in np.linspace(0, math.pi / 2 - .02, 12)]
    sl = 17
    b.lathe(dome, 'gold', 64, sl, 360 - sl, hard=False, row=0)
    b.lathe([(r * .965, y) for r, y in dome][::-1], 'marble', 40, sl, 360 - sl, hard=False, col=(.34, .28, .30), tile=30)
    for a in [sl, 360 - sl] + list(range(45, 330, 30)):
        P = [((r + .35) * math.sin(a * RAD), y + .2, (r + .35) * math.cos(a * RAD)) for r, y in dome[:-1]]
        b.tube(P, .75 if a not in (sl, 360 - sl) else 1.5, 'gold', 6, row=0, up=(math.cos(a * RAD), 0, -math.sin(a * RAD)))
    b.push(move(0, 93, 0)); b.lathe([(3.4, -1), (3, 1), (1.2, 2.2), (2, 5), (.7, 7), (.1, 15)], 'gold', 16, hard=False, row=0); b.pop()
    # luneta
    dv = np.array([0, math.sin(38 * RAD), math.cos(38 * RAD)])
    o = np.array([0, 70., 0])
    tub = lambda s0, s1, r0, r1, row=0, n=20: b.tube([o + dv * s0, o + dv * (s0 + s1) / 2, o + dv * s1], [r0, (r0 + r1) / 2, r1], 'gold', n, row=row, cap=True)
    tub(-10, 22, 3.6, 3.6); tub(20, 24, 4.6, 4.6); tub(24, 44, 4.2, 5.0, 0); tub(43, 47, 6.2, 6.2)
    if lod < 2:
        tub(-13, -10, 2.2, 2.2); tub(8, 10, 4.5, 4.5)
    b.ball(o + dv * 46.6, 5.0, 'glass', 16, sq=.55)
    # drzwi i okna
    for (w, h, y0, a, mat) in ((7.5, 19, -8, 0, 'dark'), (2.6, 9, 34, 0, 'glow'), (2.6, 9, 34, 60, 'glow'), (2.6, 9, 34, -60, 'glow'), (2.6, 9, 34, 125, 'glow'), (2.6, 9, 34, -125, 'glow'), (2.2, 7, 8, 55, 'glow'), (2.2, 7, 8, -55, 'glow')):
        b.push(rot((0, 1, 0), a))
        rr = (28.2 if y0 < 0 else 25.0 if y0 > 30 else 26.15)
        arch = [(-w, y0), (-w, y0 + h - w)] + [(-w * math.cos(t), y0 + h - w + w * math.sin(t)) for t in np.linspace(0, math.pi, 9)[1:-1]] + [(w, y0 + h - w), (w, y0)]
        P = np.array([[(p[0], p[1], rr) for p in arch], [(0, max(y0 + .01, min(p[1], y0 + h - w)), rr) for p in arch]])
        b.grid(P, mat, N=np.tile([0., 0, 1.], (2, len(arch), 1)), flip=False, w=.5)
        if lod < 2:
            b.tube([(p[0] * 1.09, p[1], rr + .1) for p in arch], .9 if h > 10 else .6, 'gold', 6, row=0, up=(0, 0, 1))
        b.pop()
    b.pop()
    b.key = 'ruin'
    q = S('ruin')[0]
    b.push(move(q['x'], 0, q['z']) @ rot((0, 1, 0), math.atan2(-q['x'], -q['z']) / RAD))
    def jag(P, t):
        Q = P.copy()
        k = noise3(P * np.array([1, 0, 1]), .13, 4) + .5 * noise3(P * np.array([1, 0, 1]), .4, 6)
        Q[..., 1] -= np.clip((t - .3) / .7, 0, 1) * np.clip(14 + 13 * k, 0, 32)
        return Q
    b.lathe([(24, -8), (24, -4), (22.6, -3)], 'marble', 56, col=PALE, tile=30)
    ns = 72 if lod == 0 else 48
    b.lathe([(22.6, -3), (22.3, 10), (22, 34)], 'stone', ns, hard=False, col=STONE, tile=30, disp=jag, dirt=(-8, 14, (.72, .70, .52)))
    b.lathe([(19, 34), (19, 10), (19, -7)], 'stone', ns, hard=False, col=DARK, tile=30, disp=lambda P, t: jag(P, 1 - t), dirt=(-8, 14, (.7, .7, .5)))
    b.lathe([(22, 34), (19, 34)], 'marble', ns, col=PALE, tile=20, disp=lambda P, t: jag(P, np.ones_like(t)))
    b.ringfloor(0, 19.2, 1, 'stone', n=36, col=(.6, .62, .42), tile=30)
    b.pop()
    # 8. stele z konstelacjami
    for i, q in enumerate(S('stela')):
        b.key = 'stela%d' % i
        x, z, sx = q['x'], q['z'], 1 if q['x'] > 0 else -1
        b.box((x, -6, z), (8.6, 2, 7.6), 0, 'marble', rnd=.5, faces='xXYzZ', col=STONE, tile=26)
        P = lambda w0, w1, d0, d1, y0, y1: [np.array([[(x + c[0] * w0, y0, z + c[1] * d0) for c in e], [(x + c[0] * w1, y1, z + c[1] * d1) for c in e]]) for e in (((-1, 1), (1, 1)), ((1, 1), (1, -1)), ((1, -1), (-1, -1)), ((-1, -1), (-1, 1)))]
        for g in P(6.8, 5.6, 4.8, 4.0, -4, 38):
            b.grid(g, 'marble', col=PALE, tile=30)
        for g in P(6.6, 6.6, 5.0, 5.0, 38, 40.5):
            b.grid(g, 'gold', row=1)
        for g in P(6.6, .1, 5.0, .1, 40.5, 50):
            b.grid(g, 'gold', row=0)
        # Orion na licach: gwiazdy i linie
        st = [(-2.9, 29, .8), (2.3, 30, .55), (-1.2, 19.2, .6), (0, 20, .6), (1.2, 20.8, .6), (-2.4, 9, .55), (2.9, 10, .8), (0, 34, .45)]
        ln = [(0, 1), (0, 7), (1, 7), (0, 2), (1, 4), (2, 3), (3, 4), (2, 5), (4, 6), (5, 6)]
        for sg in (1, -1):
            dz = lambda y: sg * (4.8 - .8 * (y + 4) / 42 + .12)
            for (u, v) in ln if lod < 2 else []:
                p0, p1 = st[u], st[v]
                b.tube([(x + p0[0] * 1.25 * sg, p0[1], z + dz(p0[1])), (x + p1[0] * 1.25 * sg, p1[1], z + dz(p1[1]))], .17, 'gold', 4, row=0)
            for p in st:
                b.ball((x + p[0] * 1.25 * sg, p[1], z + dz(p[1])), p[2] * 1.15, 'inlay', 8, col=(1, 1, 1), var=0)
    # 9. misy ognia, cokol astrolabium, podstawa map, maszty
    b.key = 'props'
    for q in S('brazier'):
        b.push(move(q['x'], -28, q['z']))
        b.lathe([(4.8, 0), (4.8, 1.4), (3.6, 2), (3.6, 8), (4.4, 8.8)], 'marble', 24, col=STONE, tile=20)
        b.lathe([(2.4, 8.8), (4.4, 10), (6.2, 13), (6.6, 14.6), (5.6, 14.6), (4.6, 12.4)], 'gold', 24, hard=False, row=3)
        b.lathe([(5.2, 13.4), (.1, 13.8)], 'glow', 16)
        b.pop()
    A = D['astrolabe']
    b.push(move(A['x'], A['y'], A['z']))
    b.ringfloor(20, 24, .05, 'gold', 2, n=64)
    b.lathe([(9, 0), (9, 1.6), (8, 2)], 'marble', 32, col=PALE, tile=20)
    b.lathe([(6.6, 2), (6.2, 8)], 'gold', 32, row=3)
    b.lathe([(7.4, 8), (8.6, 9.6), (8.6, 11), (.1, 11)], 'marble', 32, col=PALE, tile=20)
    for k in range(3):   # trzy zgaszone gwiazdy pasa przy cokole
        a = (k - 1) * 28 + math.atan2(-A['x'], -A['z']) / RAD
        b.ball((13.5 * math.sin(a * RAD), 0, 13.5 * math.cos(a * RAD)), 1.9, 'marble', 12, sq=.28, col=(.5, .55, .7))
    b.pop()
    q = S('mapbase')[0]
    b.push(move(q['x'], -8, q['z']))
    b.lathe([(7, 0), (7, 1.5), (5, 2.5), (4, 7), (6.5, 9), (6.5, 10), (.1, 10)], 'marble', 32, col=PALE, tile=20)
    b.pop()
    for q in S('mast'):
        b.push(move(q['x'], -8, q['z']))
        b.lathe([(2.6, 0), (2.6, 1.6), (1.6, 2.2), (1.2, 4)], 'marble', 16, hard=False, col=PALE, tile=20)
        b.lathe([(.8, 3), (.7, 26)], 'gold', 12, hard=False, row=0)
        b.pop()
    # 10. roslinnosc
    b.key = 'flora'
    for i, (x, z) in enumerate(D['trees']):
        tree(b, x, z, -24, (30, 36, 27, 33)[i], i + 1)
        grass(b, x, z, -24, 8, 70, 40 + i)
    r = np.random.default_rng(8)
    for i in range(26):
        a = r.uniform(0, 6.28); q = 57 - r.uniform(0, 3.5)
        x, z = D['garden'][0] + q * math.sin(a), D['garden'][1] + q * math.cos(a)
        grass(b, x, z, -24, 3.2, 26, 60 + i)
    for i in range(26):          # kepy przy balustradzie i murach glownego tarasu
        a = r.choice([r.uniform(20, 52), r.uniform(112, 178), r.uniform(182, 248), r.uniform(310, 340)])
        q = 193 - r.uniform(0, 3)
        grass(b, q * math.sin(a * RAD), q * math.cos(a * RAD), -8, 3.6, 26, 90 + i)
    for k, (cx, cz, rr, y, a0, a1, n) in enumerate(((0, 0, 201.5, -8, 118, 142, 420), (0, 0, 201.5, -8, 222, 246, 360), (0, 0, 201.5, -8, 24, 40, 240), (287.21, -71.61, 63, -24, 20, 70, 380), (287.21, -71.61, 63, -24, 150, 210, 380), (0, 322, 81.5, -28, 60, 95, 260))):
        # pnacza zwisajace z gzymsow
        a = r.uniform(a0, a1, n)
        st = .5 + .5 * np.sin(a * 1.9) * np.sin(a * .7 + 1)
        dd = r.uniform(0, 1, n) ** 1.4 * (6 + 30 * st)
        qq = rr + 1.6 - np.clip((dd - 3) * .4, 0, 5) + r.uniform(0, 1, n)
        for part in np.array_split(np.argsort(a), 5):
            C = np.stack([cx + qq[part] * np.sin(a[part] * RAD), y + .6 - dd[part], cz + qq[part] * np.cos(a[part] * RAD)], -1)
            b.leaves(C, 1.7, r, (.34, .42, .17))
    # 11. gruz i dryfujace odlamki poza tarasem
    b.key = 'rubble'
    for i in range(22 if lod < 2 else 0):
        a = r.choice([148, -148, 131, 137]) + r.uniform(-9, 9); q = r.uniform(140, 188)
        s = r.uniform(.5, 1.0)
        b.box((q * math.sin(a * RAD), -8 + s * .45, q * math.cos(a * RAD)), (s * r.uniform(1, 2), s * .6, s), r.uniform(0, 180), 'marble', tilt=((1, 0, .4), r.uniform(-14, 14)), col=STONE, tile=14, w=.5)
    for i, (a, q, y, s) in enumerate(((158, 262, -44, 15), (171, 300, 6, 8), (-163, 285, -20, 12), (-140, 262, -70, 10), (138, 300, -90, 14), (-128, 300, 24, 6), (34, 318, -96, 13), (-38, 330, -120, 16), (184, 340, -100, 20))):
        c = (q * math.sin(a * RAD), y, q * math.cos(a * RAD))
        b.ball(c, s, 'marble', 14, sq=.72, disp=.42, seed=i, col=ROCK, tile=40, w=.4)
        if i in (0, 2, 6):     # beben kolumny na odlamku
            b.push(move(c[0], y + s * .55, c[2]) @ rot((1, 0, .5), 18 + 20 * (i % 3)))
            b.lathe([(6.2, 0), (6, s * 1.2)], 'marble', 32, hard=False, flute=(16, .1), col=STONE, tile=26)
            b.lathe([(6, s * 1.2), (.1, s * 1.2)], 'marble', 16, col=PALE, tile=26)
            b.pop()
    return b


# ————————————————————————— mechanizmy (osobne wezly, poczatek w osi obrotu) —————————————————————————
def mech():
    out = {}
    def node(name):
        m = Mesh(0); m.key = name; out[name] = m
        return m
    def hoop(m, R, w, t, rows=(2, 1), n=128, **k):
        """obrecz w plaszczyznie XZ; w: szerokosc wzdluz osi, t: grubosc."""
        c = min(w, t) * .22
        m.lathe([(R - t / 2, -w / 2), (R + t / 2 - c, -w / 2), (R + t / 2, -w / 2 + c), (R + t / 2, w / 2 - c), (R + t / 2 - c, w / 2), (R - t / 2, w / 2), (R - t / 2, -w / 2)], 'gold', n, row=[0, 0, rows[0], 0, 0, rows[1]], **k)
    m = node('ring1'); hoop(m, 114, 9, 5, (2, 1))
    for a in (90, 270):
        m.push(rot((0, 1, 0), a)); m.tube([(0, 0, 110), (0, 0, 125)], 3.2, 'gold', 14, cap=True); m.ball((0, 0, 118), 5, 'gold', 14); m.pop()
    m = node('ring2'); hoop(m, 101, 7, 4.5, (3, 2), 112)
    for a in (0, 180):
        m.push(rot((0, 1, 0), a)); m.tube([(0, 0, 98), (0, 0, 112)], 2.6, 'gold', 12, cap=True); m.ball((0, 0, 106), 4, 'gold', 12); m.pop()
    for i in range(12):
        a = i * 30; m.ball((101 * math.sin(a * RAD), 4.6, 101 * math.cos(a * RAD)), 1.7, 'inlay', 8, col=(1, 1, 1), var=0)
    m = node('ring3'); hoop(m, 88, 15, 2.6, (3, 3), 112)     # ekliptyka: szeroki pas ze znakami
    m = node('ring4'); hoop(m, 70, 5, 4, (1, 2), 96)
    m.tube([(0, 0, -70), (0, 0, -40), (0, 0, 40), (0, 0, 70)], [2, 1.5, 1.5, 2], 'gold', 10)
    m = node('ring5'); hoop(m, 50, 4, 3, (2, 1), 80)
    m = node('core'); m.ball((0, 0, 0), 15, 'glow', 32)
    for k in range(3):
        m.push(rot((1, .3, 0), 60 * k)); hoop(m, 20, 2.4, 1.6, (1, 0), 56); m.pop()
    for i in range(10):
        m.push(rot((math.sin(i * 2.4), math.cos(i * 1.3), math.cos(i * 2.4)), i * 47)); m.lathe([(2.4, 16.5), (1.2, 20), (.05, 30)], 'gold', 8, hard=False, row=0); m.pop()
    for i, (r, c, rg) in enumerate(((5, (.55, .75, 1), 0), (7.5, (1, .62, .42), 0), (6, (.6, .9, .7), 1), (9, (.95, .85, .65), 1), (4, (.85, .8, 1), 0))):
        m = node('planet%d' % (i + 1)); m.ball((0, 0, 0), r, 'marble', 24, col=c, tile=18)
        m.tube([(0, -r * 1.35, 0), (0, r * 1.35, 0)], .35, 'gold', 6)
        if rg:
            hoop(m, r * 1.65, .5, r * .5, (0, 0), 40)
    m = node('gear')            # kolo zebate pod glownym tarasem
    n = 48
    m.lathe([(196, -5), (214, -5), (214, 5), (196, 5), (196, -5)], 'gold', 144, row=[0, 1, 0, 3])
    for i in range(n):
        a = i * 360 / n; m.box((218 * math.sin(a * RAD), 0, 218 * math.cos(a * RAD)), (4.6, 4, 5), a, 'gold', faces='xXyYZ', row=0)
    m = node('mapframe'); m.push(rot((1, 0, 0), 90)); hoop(m, 15, 1.6, 1.8, (2, 0), 64)
    for i in range(3):
        a = i * 120 + 30; m.ball((16.6 * math.sin(a * RAD), 0, 16.6 * math.cos(a * RAD)), 1.3, 'gold', 10)
    m.pop()
    m = node('lantern'); m.ball((0, 0, 0), 4.6, 'star', 20, col=(1, 1, 1), var=0)
    for k in range(4):
        m.push(rot((0, 1, 0), 45 * k) @ rot((1, 0, 0), 90)); hoop(m, 8.5, 1.0, .9, (0, 0), 40); m.pop()
    hoop(m, 8.9, 2.2, 1.0, (1, 0), 48)
    for sy in (-1, 1):
        m.push(rot((1, 0, 0), 0 if sy > 0 else 180)); m.lathe([(2.2, 8), (1.2, 10), (2, 12), (.05, 21)], 'gold', 12, hard=False, row=0); m.pop()
    m = node('astro1'); hoop(m, 15, 2.6, 1.8, (2, 1), 72)
    m = node('astro2'); hoop(m, 12.2, 2, 1.4, (1, 0), 64); m.tube([(0, 0, -12), (0, 0, 12)], .5, 'gold', 6)
    m = node('astro3'); hoop(m, 9.6, 3.4, .8, (3, 3), 56)
    m = node('astrocore'); m.ball((0, 0, 0), 2.6, 'star', 16, col=(1, 1, 1), var=0); m.push(rot((1, 0, 0), 90)); hoop(m, 4.4, .6, .6, (0, 0), 28); m.pop()
    return out


# ————————————————————————— eksport i wypiek —————————————————————————
def mats(name):
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name)
        m.use_backface_culling = name != 'leaf'
        # rozne kolory bazowe: inaczej dedup w asset-optimize scala materialy (gra podstawia wlasne po nazwie)
        k = ('stone', 'marble', 'gold', 'leaf', 'dark', 'glow', 'inlay', 'star', 'glass').index(name)
        m.use_nodes = True
        m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.1 + .08 * k, .5, .5, 1)
    return m


def export(obs, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_yup=True, export_normals=True, export_texcoords=True,
                              export_materials='EXPORT', export_vertex_color='ACTIVE', export_animations=False, export_skins=False, export_morph=False)


def bake(ob, size):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    try:
        pf = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA'):
            try:
                pf.compute_device_type = t
                pf.get_devices()
                for d in pf.devices:
                    d.use = d.type == t
                if any(d.use for d in pf.devices):
                    sc.cycles.device = 'GPU'
                    break
            except Exception as e:
                print('GPU', t, e)
    except Exception as e:
        print('CPU', e)
    print('wypiek na', sc.cycles.device)
    # Orion rzuca cien (poza spoczynkowa)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '../../assets/forge/b_orion/b_orion.glb'))
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ __import__('mathutils').Vector(c) for o in new if o.type == 'MESH' and len(o.data.vertices) > 200 for c in o.bound_box]
    z0, z1 = min(p.z for p in pts), max(p.z for p in pts)
    k = 136 / (z1 - z0)
    for o in new:
        if o.parent is None:
            o.scale = o.scale * k
            o.location = o.location * k
            o.location.z -= z0 * k
        if o.type == 'MESH' and len(o.data.vertices) <= 200:
            o.hide_render = True
    im = bpy.data.images.new('LM', size, size, float_buffer=True)
    for sl in ob.material_slots:
        nt = sl.material
        nt.use_nodes = True
        n = nt.node_tree
        n.nodes.clear()
        o = n.nodes.new('ShaderNodeOutputMaterial'); d = n.nodes.new('ShaderNodeBsdfDiffuse')
        n.links.new(d.outputs[0], o.inputs[0])
        t = n.nodes.new('ShaderNodeTexImage'); t.image = im
        n.nodes.active = t
    ob.data.uv_layers.active = ob.data.uv_layers['LM']
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
    w = bpy.data.worlds.new('W'); sc.world = w
    w.light_settings.distance = 70
    az, el = D['sun']['az'] * RAD, D['sun']['elev'] * RAD
    sd = np.array([math.sin(az) * math.cos(el), math.sin(el), math.cos(az) * math.cos(el)])
    sb = np.array([sd[0], -sd[2], sd[1]])
    L = bpy.data.lights.new('S', 'SUN'); L.energy = math.pi; L.angle = 1.1 * RAD
    lo = bpy.data.objects.new('S', L); sc.collection.objects.link(lo)
    import mathutils
    lo.rotation_euler = mathutils.Vector(sb.tolist()).to_track_quat('Z', 'Y').to_euler()
    def get():
        a = np.empty(size * size * 4, np.float32)
        im.pixels.foreach_get(a)
        return a.reshape(size, size, 4)[::-1, :, :3].copy()      # wiersz 0 = gora
    kw = dict(margin=4, margin_type='EXTEND', use_clear=True)
    sc.cycles.samples = SPP
    bpy.ops.object.bake(type='AO', **kw); ao = get()[..., 0]
    print('AO', round(time.time() - T0)); sc.cycles.samples = max(48, SPP // 4)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT'}, **kw); di = get()[..., 0]
    sc.cycles.samples = 1
    bpy.ops.object.bake(type='NORMAL', normal_space='OBJECT', **kw); no = get() * 2 - 1
    ndl = np.clip(no @ sb, 0, 1)
    print('zakres: ao', ao.min(), ao.max(), 'slonce', np.percentile(di, 99.5), 'ndl', ndl.max())
    vis = np.where(ndl > .06, np.clip(di / np.maximum(ndl, .06), 0, 1), 1.0)
    # plynne przejscie przy kacie bliskim zera: tam i tak decyduje N.L
    t = np.clip((ndl - .06) / .1, 0, 1)
    vis = vis * t + (1 - t) * np.where(ndl > .06, vis, .6)
    png(OUT + '/lm.png', np.stack([np.clip(ao, 0, 1), vis, np.zeros_like(ao)], -1))
    print('wypiek gotowy', round(time.time() - T0), 's')


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if '--tex' in argv or not os.path.exists(OUT + '/tex_gold.png'):
        tex_ashlar(); tex_marble(); tex_gold(); print('tekstury', round(time.time() - T0), 's')
    rects = {}
    m0 = build(0, rects)
    SZ = 2048
    dens, layout = pack({k: v for k, v in rects.items()}, SZ)
    print('mapa swiatla: gestosc %.2f px/j., siatek %d' % (dens, len(rects)))
    o0, t0 = to_blender(bpy, 'sanct_orion', m0, layout, SZ, mats)
    export([o0], OUT + '/sanct_orion.glb')
    print('LOD0', t0)
    import re, collections
    st = collections.Counter()
    for (k, _), f in zip(m0.L, m0.F):
        st[re.sub(r'\d*:.*', '', k)] += 2 * len(f)
    print('udzial', dict(st.most_common()))
    for l in (1, 2):
        n0 = len(rects)
        m = build(l, rects)
        # nowe siatki w LOD (inny podzial) dostaja prostokat jasny: nie powinno ich byc
        miss = [k for k in m.used if k not in layout]
        if miss:
            print('UWAGA brak prostokata', len(miss), miss[:4])
            for k in miss:
                layout[k] = layout[m.used[0]]
        o, t = to_blender(bpy, 'sanct_orion_lod%d' % l, m, layout, SZ, mats)
        export([o], OUT + '/sanct_orion_lod%d.glb' % l)
        print('LOD%d' % l, t)
        o.hide_render = True
        bpy.data.objects.remove(o)
    tot = 0; obs = []
    for name, m in mech().items():
        o, t = to_blender(bpy, name, m, None, SZ, mats); obs.append(o); tot += t
    export(obs, OUT + '/sanct_orion_mech.glb')
    print('mechanizmy', tot)
    for o in obs:
        bpy.data.objects.remove(o)
    if '--no-bake' not in argv:
        bake(o0, SZ)
    print('KONIEC', round(time.time() - T0), 's')


main()
