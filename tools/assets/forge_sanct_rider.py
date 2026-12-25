# Sanktuarium Arktura ("Rozstaje"): kupiecki plac na brukowanym rozdrozu, brama z olbrzymiej podkowy, stragany pod pasiastym plotnem, urwany trakt i wyspa owsa (Blender 5.2, bez platnych uslug).
#   sh tools/assets/sanct-build.sh rider KATALOG_ROBOCZY [--no-bake] [--tex] [--spp 256]
# Uklad czytany z motion/sanctuaries/rider.js, wiec siatka zgadza sie z fizyka gry. Girlandy, gwozdzie podkowy i swietliste slady kopyt powstaja w motion/sanctuaries/rider-view.js.
import sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_sanct_run import *
D = layout_of('rider')
S = lambda k: [q for q in D['solids'] if q['k'] == k]
FL = {f['id']: f for f in D['floors']}
W1 = (1, 1, 1); PALE = (1, .95, .84); TEAL = (.20, .62, .60); OCHRE = (1, .72, .30); RED = (.86, .28, .18); INDIGO = (.34, .32, .66); OAK = (.74, .52, .36); DARK = (.44, .32, .26); IRON = (.50, .44, .44); COPPER = (1, .52, .30); BRASS = (1, .70, .32)
AZ = D['road']['az'] * RAD; U = np.array([math.sin(AZ), math.cos(AZ)]); NV = np.array([U[1], -U[0]])


# ————————————————————————— tekstury —————————————————————————
def cells(n, P):
    """najblizszy srodek (Worley) z zawijaniem: zwraca odleglosc do krawedzi komorki i jej numer."""
    d1 = np.full((n, n), 1e9); d2 = np.full((n, n), 1e9); idx = np.zeros((n, n), int); yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    for k, (px, py) in enumerate(P):
        dx = np.abs(xx - px); dy = np.abs(yy - py); d = np.hypot(np.minimum(dx, n - dx), np.minimum(dy, n - dy)); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); idx = np.where(m, k, idx); d1 = np.where(m, d, d1)
    return (d2 - d1) * .5, idx


def dents(n, r, count, lo, hi):
    """slady mlota: wklesle plamki."""
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); h = np.zeros((n, n))
    for px, py, s in np.c_[r.uniform(0, n, (count, 2)), r.uniform(lo, hi, count)]:
        dx = np.abs(xx - px); dy = np.abs(yy - py); h = np.minimum(h, -(1 - np.minimum(np.hypot(np.minimum(dx, n - dx), np.minimum(dy, n - dy)) / s, 1) ** 2))
    return h


def tex_cobble(n=768):
    """bruk: obtoczone kamienie w cieplych szarosciach i terakocie, mech w spoinach."""
    r = np.random.default_rng(4); k = 10; q = n / k; P = [((i + .5 * (j % 2) + r.uniform(-.24, .24)) * q % n, (j + r.uniform(-.22, .22)) * q % n) for j in range(k) for i in range(k)]
    e, i = cells(n, P); e = e + 1.6 * tnoise(n, 1.8, 2); h = np.sqrt(np.clip(1 - np.clip(1 - e / (q * .30), 0, 1) ** 2, 0, 1)); tone = r.uniform(0, 1, len(P))[i]; hue = r.uniform(0, 1, len(P))[i]; m, f = tnoise(n, 1.5, 3), tnoise(n, .8, 5)
    c = ramp(np.clip(.25 + .5 * tone + .10 * m + .03 * f, 0, 1), [(.30, .24, .24), (.46, .37, .33), (.60, .49, .41), (.72, .62, .50)])
    c = np.where((hue > .74)[..., None], c * [1.18, .80, .62], np.where((hue < .16)[..., None], c * [.80, .96, 1.02], c)); g = np.clip(1 - e / 5, 0, 1)[..., None]
    c = c * (.55 + .45 * h)[..., None] * (1 - g) + np.array([.12, .13, .10]) * (1 + .3 * m[..., None]) * g
    png(OUT + '/tex_cobble.png', c); png(OUT + '/tex_cobble_n.png', normal_map(9 * h + .5 * m + .08 * f, .45))


def tex_stone(n=512):
    yy = np.arange(n)[:, None] / n + .02 * tnoise(n, 2.0, 1); b = sum(a * np.sin(2 * math.pi * (k * yy + p)) for k, a, p in ((2, .5, .1), (5, .4, .6), (11, .3, .3), (23, .18, .8)))
    m, f = tnoise(n, 1.4, 2), tnoise(n, .8, 3); cr = np.exp(-(tnoise(n, 1.9, 4) / .05) ** 2) * np.clip(.4 + m, 0, 1)
    png(OUT + '/tex_stone.png', ramp(np.clip(.5 + .30 * b + .09 * m, 0, 1), [(.17, .16, .22), (.30, .27, .35), (.46, .40, .44), (.68, .54, .48)]) * (1 + .04 * f - .4 * cr)[..., None])
    png(OUT + '/tex_stone_n.png', normal_map(1.1 * b + .6 * m + .05 * f - 1.6 * cr, .5))


def tex_wood(n=640):
    """jasne deski pod farbe: barwe daje kolor wierzcholkow."""
    k = 5; r = np.random.default_rng(2); xx = np.arange(n)[None] * np.ones((n, 1)); q = n / k; i = np.minimum((xx // q).astype(int), k - 1); u = xx / q - i; st = r.uniform(-1, 1, k)[i]; w = tnoise(n, 2.1, 3)
    s = np.fft.ifft2(np.fft.fft2(np.random.default_rng(5).standard_normal((n, n))) * np.exp(-(np.fft.fftfreq(n)[:, None] * 90) ** 2) * np.exp(-(np.fft.fftfreq(n)[None] * 5) ** 2)).real
    s /= s.std(); g = np.sin((u * 5 + st * 7 + 1.0 * w) * 2 * math.pi); seam = np.clip(1 - np.minimum(u, 1 - u) * q / 4, 0, 1)
    png(OUT + '/tex_wood.png', np.array([.80, .77, .72]) * (1 + .07 * st + .05 * g + .07 * s)[..., None] * (1 - .8 * seam)[..., None]); png(OUT + '/tex_wood_n.png', normal_map(.6 * g + .7 * s - 5 * seam, .45))


def tex_cloth(n=768):
    """cztery pasy po cwierci: plotno czerwono-kremowe, morsko-kremowe, kilim ochra z indygo, dywan."""
    yy, xx = np.mgrid[0:n, 0:n] / n; row = (yy * 4).astype(int); v = yy * 4 - row; cr = np.array([.86, .78, .62]); s = (np.abs((xx * 8) % 1 - .5) < .25)[..., None]; pick = lambda c, a, b: np.where(c[..., None], a, b)
    C = np.where(s, [.62, .13, .09], cr); C = pick(row == 1, np.where(s, [.10, .36, .37], cr), C)
    u = np.abs(((xx * 12) % 1) - .5) * 2; z = np.abs(((v * 6) % 1) - .5) * 2; d = u + z; bands = pick((v * 6).astype(int) % 2 == 0, [.58, .16, .11], [.76, .64, .44]); C = pick(row == 2, pick(d < .55, [.80, .50, .16], pick(d < .85, [.20, .18, .40], bands)), C)
    e = np.minimum(v, 1 - v); u = np.abs(((xx * 4) % 1) - .5) * 2; d = u + np.abs(v - .5) * 2; mid = pick(np.abs(d - .75) < .07, [.80, .62, .34], pick(d < .38, [.16, .20, .36], pick(d < .68, [.55, .12, .10], [.42, .08, .09]))); C = pick(row == 3, pick(e < .06, [.76, .60, .36], pick(e < .13, [.12, .26, .30], mid)), C)
    wv = .5 * np.sin(xx * n * math.pi / 2) + .5 * np.sin(yy * n * math.pi / 2); a = tnoise(n, 1.7, 6); png(OUT + '/tex_cloth.png', (C * (1 + .04 * wv + .07 * a)[..., None])[::-1]); png(OUT + '/tex_cloth_n.png', normal_map(.2 * wv + .8 * tnoise(n, 2.2, 7), .5))


def tex_metal(n=512):
    """kute zelazo: slady mlota, rdza w zaglebieniach."""
    a, f = tnoise(n, 1.5, 11), tnoise(n, .8, 12); h = dents(n, np.random.default_rng(9), 300, 14, 34); ru = np.clip(.55 * a - .8 * h - .55, 0, 1)[..., None]; c = np.array([.66, .63, .62]) * (1 + .09 * a + .03 * f + .2 * h)[..., None]
    png(OUT + '/tex_metal.png', c * (1 - .6 * ru) + np.array([.50, .27, .16]) * .6 * ru); png(OUT + '/tex_metal_n.png', normal_map(2.0 * h + .25 * a, .5))


# ————————————————————————— narzedzia —————————————————————————
def turn(b):
    b.N[-1] = -b.N[-1]; b.F[-1] = b.F[-1][:, ::-1]


def cloth(b, P, row, rep, n, two=True, col=W1):
    """plotno: pas row (0..3) tekstury, U wzdluz drugiego wymiaru; n: strona wierzchnia."""
    P = np.asarray(P, float); key = b.key; nv, nu = P.shape[:2]; uv = np.tile(np.linspace(0, rep, nu), (nv, 1)), (row + .02 + .96 * np.linspace(0, 1, nv)[:, None]) / 4 * np.ones(nu); nn = np.asarray(n, float); nn = nn / np.linalg.norm(nn)
    for s in ((1, -1) if two else (1,)):
        b.key = key + 'ab'[s < 0]; b.grid(P + nn * .06 * s, 'cloth', uvs=uv, col=np.array(col) * (1 if s > 0 else .82), var=.06)
        if ((b.N[-1] @ b.T[-1][:3, :3]) @ nn).mean() * s < 0:
            turn(b)
    b.key = key


def pot(b, key, x, y, z, r, h, col, mat='metal', n=16):
    b.key = key; b.lathe([(r * .55, y), (r * .92, y + h * .22), (r, y + h * .42), (r * .82, y + h * .68), (r * .46, y + h * .84), (r * .50, y + h * .92), (r * .66, y + h), (r * .52, y + h * .97), (.05, y + h * .84)], mat, n, hard=False, cx=x, cz=z, tile=max(6, r * 3), col=col)


def gem(b, key, x, y, z, r, h, seed, col):
    """krysztaly: kilka szesciobocznych slupkow z ostrym czubkiem."""
    g = np.random.default_rng(seed)
    for i in range((5, 3, 1)[b.lod]):
        a = g.uniform(0, 6.28); q = 0 if i == 0 else r * .55; k = 1 if i == 0 else g.uniform(.4, .75); t = 0 if i == 0 else g.uniform(12, 32); v = np.linspace(0, 2 * math.pi, 7); b.key = '%s_%d' % (key, i)
        b.push(move(x + math.sin(a) * q, y - .2, z + math.cos(a) * q) @ rot((math.cos(a), 0, -math.sin(a)), t)); fgrid(b, np.array([np.stack([np.sin(v) * r * .36 * k * s, 0 * v + h * k * y_, np.cos(v) * r * .36 * k * s], -1) for s, y_ in ((.8, 0), (1, .72), (.02, 1))]), 'gem', (0, h * k * .4, 0), col=col, tile=10, var=.2); b.pop()


def beam(b, key, p, q, w, col):
    b.key = key; b.tube([p, (np.array(p, float) + np.array(q, float)) / 2, q], w, 'wood', 6, tile=16, col=col)


def paved(b, P, **k):
    P = np.asarray(P, float); b.grid(P, 'cobble', uvs=(P[..., 0] / 34, P[..., 2] / 34), N=up(P), **k); orient(b, (0, 1, 0))


# ————————————————————————— budowla —————————————————————————
def isle(b, name, seed, tile=60, col=W1, curb=1.5, mat='cobble', nr=3, gaps=()):
    f = FL[name]; b.key = name; top_of(b, f, mat, col, 34, nr); b.key = name + 'Rock'; rock(b, f, seed, cols=((1, .86, .76), (.62, .66, .80)), tile=tile)
    if curb:                                                                                # kraweznik z przerwami na drogi
        c = np.array([f['x'], f['z']]); e = (outline(f, 3 if b.lod == 0 else 1) - c) * .985; a = np.degrees(np.arctan2(e[:, 0], e[:, 1])) % 360; o = np.argsort(a); a, q = a[o], np.hypot(*e[o].T); g = sorted(gaps) or [(0, 0)]
        for i, (m, w) in enumerate(g):
            m1, w1 = g[(i + 1) % len(g)]; lo, hi = m + w, m1 - w1 + (360 if i + 1 == len(g) else 0); t = np.linspace(lo, hi, max(4, int((hi - lo) / (7, 14, 24)[b.lod]))); d = np.interp(t % 360, a, q, period=360); t = t * RAD; b.key = '%sCurb%d' % (name, i); b.tube(np.stack([c[0] + np.sin(t) * d, 0 * t + f['y'] - 1.0, c[1] + np.cos(t) * d], -1), curb, 'stone', 6, tile=20, col=(1, .9, .8))


def ground(b):
    isle(b, 'plaza', 3, nr=5, gaps=((0, 9.6), (D['road']['az'], 8.6))); isle(b, 'landing', 5, col=(.96, .98, .96), gaps=((180, 21),))
    for i, (r0, r1, col) in enumerate(((44, 46, PALE), (49, 50, (1, .62, .46)))):          # obrecze z jasnych plyt wokol kupca
        b.key = 'rg%d' % i; b.ringfloor(r0, r1, .05, 'cobble', n=64, tile=11, col=col)
    b.key = 'rose'; k = np.arange(17); a = k * math.pi / 8; r = np.where(k % 2, 15, np.where(k % 4 == 0, 42, 30)); flat(b, [np.stack([np.sin(a) * r * s, 0 * a + .05, np.cos(a) * r * s], -1) for s in (1, .002)], (0, 1, 0), 'cobble', col=(1, .66, .48), tile=11)
    # droga na dwoch przeslach
    f, lip = FL['road'], FL['roadLip']; z0, z1 = f['a'][1], f['b'][1]; n = f['n']; d = (z0 - z1) / n; h = (f['y1'] - f['y0']) / n; W = f['w']; X = (-W - .4, W + .4)
    for i in range(n):
        y = f['y0'] + (i + 1) * h; z = z0 - (i + .5) * d; b.key = 'rd%d' % i; paved(b, [[(x, y, z_) for x in X] for z_ in (z + d / 2 + .3, z - d / 2)], var=.1, col=(1, .97, .92)); b.key = 'rdf%d' % i; flat(b, [[(x, y_, z + d / 2 + .3) for x in X] for y_ in (y, y - 1.3)], (0, 0, 1), 'stone', col=PALE, tile=24)
        for s in (-1, 1):                                                                   # kamienie graniczne na zewnatrz jezdni
            if b.lod < 2 or i % 3 == 0:
                b.key = 'ms%d_%d' % (s, i); b.ball((s * (W + 1.1), y + .2, z), 1.7, 'stone', 9, sq=1.1, disp=.16, seed=i + 5 * s, col=PALE, tile=14)
    b.key = 'rdl'; paved(b, [[(x, lip['y'] + .05, z_) for x in (-W, W)] for z_ in (lip['a'][1], lip['b'][1])])
    t = np.linspace(0, 1, (41, 21, 9)[b.lod]); z = z0 + 6 - (z0 - z1 + 8) * t; y = f['y0'] + (f['y1'] - f['y0']) * np.clip((z0 - z) / (z0 - z1), 0, 1); u = (t * 2 % 1) * 2 - 1; ar = 5 + 26 * (1 - np.sqrt(np.clip(1 - u ** 2 * .98, 0, 1))); ar[-1] = 31
    for s in (-1, 1):
        b.key = 'span%d' % s; P = np.array([np.stack([0 * z + s * (W + .3), y - .2, z], -1), np.stack([0 * z + s * (W + .3), y - .2 - ar, z], -1)]); flat(b, P, (s, 0, 0), 'stone', uvs=(np.tile(z / 40, (2, 1)), P[..., 1] / 40), col=(1, .88, .78))
    b.key = 'vault'; b.grid([np.stack([0 * z + x, y - .2 - ar, z], -1) for x in (-W - .3, W + .3)], 'stone', col=(.7, .62, .66), tile=40)
    if b.N[-1][:, 1].mean() > 0:
        turn(b)
    # urwany trakt
    f = FL['stub']; a, c = np.array(f['a']), np.array(f['b']); m = (10, 5, 3)[b.lod]; x = np.linspace(-f['w'], f['w'], m); g = np.random.default_rng(5); j = g.uniform(-1.8, .4, 10)[:m]; end = np.stack([c + NV * k + U * q for k, q in zip(x, j)]); beg = np.stack([a + NV * k for k in x])
    top = np.array([np.stack([p[:, 0], 0 * x + .05, p[:, 1]], -1) for p in (beg, (beg + end) / 2, end)]); b.key = 'stub'; paved(b, top, col=(1, .97, .92)); t = np.linspace(0, 1, 6); q = 9 + 10 * (1 - t) ** 2 - 2.5 * t; L = [beg[i] + (end[i] - beg[i]) * t[:, None] for i in (0, -1)]
    b.key = 'stubE'; flat(b, [top[2], np.stack([top[2][:, 0], 0 * x - 6.5, top[2][:, 2]], -1)], (U[0], 0, U[1]), 'stone', col=PALE, tile=24)
    for s, p in zip((-1, 1), L):
        b.key = 'stubS%d' % s; flat(b, [np.stack([p[:, 0], 0 * t, p[:, 1]], -1), np.stack([p[:, 0], -q, p[:, 1]], -1)], (NV[0] * s, 0, NV[1] * s), 'stone', col=(1, .88, .78), tile=40)
    b.key = 'stubU'; b.grid([np.stack([p[:, 0], -q, p[:, 1]], -1) for p in L], 'stone', col=(.62, .56, .62), tile=40)
    if b.N[-1][:, 1].mean() > 0:
        turn(b)
    for i in range((16, 16, 5)[b.lod]):                                                     # kamienie bruku wiszace w przerwie
        p = c + U * g.uniform(3, 60) + NV * g.uniform(-16, 16); y_ = g.uniform(-22, -6); k = g.uniform(1.0, 3.4); b.key = 'deb%d' % i; slab(b, (p[0], y_, p[1]), (k, k * .55, k * .8), g.uniform(0, 180), 40 + i, tilt=((g.uniform(-1, 1), 0, g.uniform(-1, 1) + .01), g.uniform(10, 50)), mat='cobble', col=PALE, tile=14)
    for i in range(len(D['hoofs'])):                                                        # stopnie nad przerwa
        f = {**FL['hoof%d' % i]}; f['R'] = [f['r'] / math.cos(math.pi / 14)] * 14; b.key = 'hf%d' % i; top_of(b, f, 'cobble', PALE, 20, 1); b.key = 'hfR%d' % i; rock(b, {**f, 'deep': 9}, 60 + i, cols=((1, .9, .8), (.6, .64, .78)), tile=22)


def oats(b):
    isle(b, 'oats', 9, 50, (.95, .78, .50), 0, 'stone'); f = FL['oats']; g = np.random.default_rng(6); T = S('trough')[0]; P = []; F = []; C = []; w = (.16, .28, .55)[b.lod]
    for _ in range((900, 420, 150)[b.lod]):
        a = g.uniform(0, 6.28); r = 34 * g.uniform() ** .5; x, z = f['x'] + math.sin(a) * r, f['z'] + math.cos(a) * r; q = np.array([x - T['x'], z - T['z']]); h = g.uniform(6, 10.5); l = g.uniform(.8, 2.6); dx, dz = U * l + g.uniform(-.8, .8, 2); an = g.uniform(0, 3.14)
        if np.hypot(*q) < 13 or (abs(q @ NV) < 7 and q @ U < 0):                              # wolne miejsce przy korycie i sciezka od stopni
            continue
        ox, oz = math.sin(an) * w, math.cos(an) * w; y = f['y']; o = len(P)
        P += [(x - ox, y - .2, z - oz), (x + ox, y - .2, z + oz), (x + dx * .5 - ox * .6, y + h * .62, z + dz * .5 - oz * .6), (x + dx * .5 + ox * .6, y + h * .62, z + dz * .5 + oz * .6), (x + dx * .9, y + h * .74, z + dz * .9), (x + dx * 1.1 - ox * 2.5, y + h * .88, z + dz * 1.1 - oz * 2.5), (x + dx * 1.1 + ox * 2.5, y + h * .88, z + dz * 1.1 + oz * 2.5), (x + dx * 1.7, y + h * 1.02, z + dz * 1.7)]
        C += [(.24, .20, .10)] * 2 + [(.72, .56, .24)] * 2 + [(.95, .72, .30)] * 3 + [(1, .86, .46)]; F += [(o, o + 1, o + 3), (o, o + 3, o + 2), (o + 2, o + 3, o + 4), (o + 4, o + 6, o + 7), (o + 4, o + 7, o + 5)]
    b.key = 'oat'; b.raw(P, [(0, 1, 0)] * len(P), np.zeros((len(P), 2)), np.full((len(P), 2), .5), F, 'leaf', (1.5, 1.5), var=.18); b.C[-1] = np.clip(b.C[-1] * np.array(C), 0, 1)
    b.push(move(T['x'], T['y0'], T['z']) @ rot((0, 1, 0), T['yaw'])); hx, hz, hh = T['hw'], T['hd'], T['y1'] - T['y0']; b.key = 'tr'; b.box((0, hh / 2, 0), (hx, hh / 2, hz), 0, 'stone', rnd=.4, faces='XxZz', tile=16, col=PALE)
    for i, (x0, x1, a, c) in enumerate(((-hx, -hx + 1, -hz, hz), (hx - 1, hx, -hz, hz), (-hx + 1, hx - 1, -hz, -hz + 1), (-hx + 1, hx - 1, hz - 1, hz))):
        b.key = 'trT%d' % i; b.box(((x0 + x1) / 2, hh - .02, (a + c) / 2), ((x1 - x0) / 2, .02, (c - a) / 2), 0, 'stone', faces='Y', tile=16, col=PALE)
    b.key = 'trI'; b.box((0, hh - 1.4, 0), (hx - 1, .1, hz - 1), 0, 'wood', faces='Y', tile=9, col=(1, .74, .30)); b.pop()


def shoe(b):
    """podkowa: przekroj z rowkiem na gwozdzie, kapturek na szczycie, ocynki wbite w kopce kamieni."""
    s = D['shoe']; a = np.linspace(s['open'], 360 - s['open'], (73, 37, 17)[b.lod]) * RAD; w, t = s['w'], s['t']; half = [(-w, t * .7), (-w + 1.4, t), (-.6, t), (0, t - 1.5), (3.4, t - 1.5), (4.0, t), (w - 1.4, t), (w, t * .7)]; sec = [(-w, -t * .7)] + half + [(q, -z) for q, z in half[::-1]]
    if b.lod == 2:
        sec = [sec[i] for i in (0, 1, 8, 9, 16)]
    e = a / RAD; k = 1 + .10 * np.exp(-((e - s['open']) / 9) ** 2) + .10 * np.exp(-((360 - s['open'] - e) / 9) ** 2); C = np.stack([s['a'] * np.sin(a), s['cy'] - s['b'] * np.cos(a), 0 * a + s['z']], -1); Nn = np.stack([np.sin(a), -np.cos(a), 0 * a], -1); P = [C + Nn * (q * k)[:, None] + np.stack([0 * a, 0 * a, z * k], -1) for q, z in sec]; lu = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]) / 34; v = 0
    for i in range(len(sec) - 1):
        dv = math.hypot(sec[i + 1][0] - sec[i][0], sec[i + 1][1] - sec[i][1]) / 34; Q = np.array(P[i:i + 2]); b.key = 'shoe%d' % i; b.grid(Q, 'metal', uvs=(np.tile(lu, (2, 1)), np.array([[v], [v + dv]]) * np.ones(len(a))), col=IRON if b.lod == 2 or i not in (4, 12) else (.24, .20, .22), var=.18); v += dv
        if (b.N[-1].reshape(Q.shape) * (Q - C[None])).sum() < 0:
            turn(b)
    y, z = s['cy'] + s['b'] + w, s['z']; b.key = 'clip'; fgrid(b, [[(-9, y - 3, z + t), (0, y - 3, z + t + 2), (9, y - 3, z + t), (0, y - 3, z - t), (-9, y - 3, z + t)], [(-1.5, y + 9, z + 1), (0, y + 10, z + 1.5), (1.5, y + 9, z + 1), (0, y + 9, z - 1), (-1.5, y + 9, z + 1)]], 'metal', (0, y, z), col=IRON, tile=20)
    g = np.random.default_rng(3)
    for e in (-1, 1):
        n = 'footR' if e > 0 else 'footL'; FL[n]['R'] = [FL[n]['r'] / math.cos(math.pi / 20)] * 20; isle(b, n, 20 + e, 40, PALE, 0, nr=1); f = FL[n]
        for i in range((9, 9, 3)[b.lod]):
            a_ = i / 9 * 6.28 + .3; q = 8.6 + g.uniform(-.6, .8); b.key = 'cairn%d_%d' % (e, i); b.ball((f['x'] + math.sin(a_) * q * .95 + e * .5, f['y'] + .6 + g.uniform(-.2, .5), f['z'] + math.cos(a_) * q * .42), g.uniform(2.0, 3.4), 'stone', 9, sq=.75, disp=.18, seed=i, col=PALE, tile=14)


def stall(b, i, x, z, yaw, w, kind):
    b.push(move(x, 0, z) @ rot((0, 1, 0), yaw)); K = 's%d' % i; pc = (TEAL, RED, OCHRE, INDIGO, TEAL)[i]; g = np.random.default_rng(30 + i); few = b.lod == 2; y = 5.65
    b.key = K + 'c'; b.box((0, 2.6, 3), (w - .3, 2.6, 3.3), 0, 'wood', faces='XxZz', tile=16, col=pc); b.key = K + 'top'; b.box((0, 5.35, 3), (w, .3, 3.6), 0, 'wood', rnd=.12, faces='XxZzYy', tile=16, col=OAK)
    X = np.linspace(-w + 1, w - 1, (13, 7, 4)[b.lod]); b.key = K + 'run'; cloth(b, [np.stack([X, 0 * X + 5.55, 0 * X + 6.75], -1), np.stack([X, 1.6 + .9 * np.abs(np.sin(X * .55)), 0 * X + 6.95], -1)], 3 if i % 2 else 2, 2, (0, 0, 1), two=False)
    for s in (-1, 1):
        for q, h in ((6.6, 17.2), (-8, 19.4)):
            b.key = K + 'p%d_%d' % (s, q); b.lathe([(.85, 0), (.6, 1.6), (.55, h)], 'wood', 8, hard=False, cx=s * (w - .6), cz=q, tile=14, col=pc)
    rep = 2 if w > 15 else 1.75; X = np.linspace(-w - 1.5, w + 1.5, (19, 10, 5)[b.lod]); t = np.linspace(0, 1, (7, 5, 3)[b.lod]); sag = np.abs(np.sin((X / (w + 1.5) + 1) * math.pi)) ** 1.4; P = [np.stack([X, 17.4 + 3.0 * math.sin(u * 1.75) - .8 * sag * math.sin(u * math.pi), 0 * X + 9.0 - 18.8 * u], -1) for u in t]; b.key = K + 'aw'; cloth(b, P, i % 2, rep, (0, 1, .15))
    X2 = np.linspace(-w - 1.5, w + 1.5, (33, 10, 5)[b.lod]); sc = 1.6 + 1.2 * np.abs(np.sin(np.linspace(0, math.pi * 8, len(X2)))); b.key = K + 'val'; cloth(b, [np.stack([X2, 0 * X2 + 17.4, 0 * X2 + 9.02], -1), np.stack([X2, 17.4 - sc, 0 * X2 + 9.15], -1)], i % 2, rep, (0, 0, 1)); beam(b, K + 'b0', (-w - 1, 17.2, 8.6), (w + 1, 17.2, 8.6), .4, DARK); beam(b, K + 'b1', (-w - 1, 19.7, -9.0), (w + 1, 19.7, -9.0), .4, DARK)
    if kind == 0:                                                                          # mapy i zwoje
        X = np.linspace(-5, 5, 5); b.key = K + 'map'; flat(b, [np.stack([X, y + .10 + .02 * X ** 2, 0 * X + q], -1) for q in (5.4, 1.0)], (0, 1, 0), 'cloth', uvs=(np.tile(np.linspace(.27, .30, 5), (2, 1)), np.array([[.06], [.10]]) * np.ones(5)), col=(1, .92, .74))
        for j in range(3 if few else 11):
            a, L = g.uniform(-w + 4, w - 4), g.uniform(2.4, 4); ly = y + .55 + (.9 if j > 7 else 0); b.key = K + 'sc%d' % j; b.tube([(a - L, ly, g.uniform(.6, 2.2)), (a, ly, 1.6), (a + L, ly, g.uniform(.6, 2.2))], .55, 'cloth', 7, tile=60, col=(1, .90, .68), cap=b.lod == 0)
    elif kind == 1:                                                                        # krysztaly
        for j in range(3 if few else 7):
            gem(b, K + 'g%d' % j, -w + 3 + j * (2 * w - 6) / 6, y, 2.6 + 1.6 * (j % 2), 2.0 + .7 * (j % 3), 3.4 + 2.2 * ((j * 5) % 3) / 2, 7 + j, ((.35, .95, 1), (1, .45, .85), (.60, .55, 1), (1, .78, .32))[j % 4])
    elif kind == 2:                                                                        # miedziane naczynia
        for j in range(3 if few else 8):
            pot(b, K + 'k%d' % j, -w + 2.4 + j * (2 * w - 5) / 7, y, 2.4 + 1.9 * (j % 2), 1.35 + .35 * (j % 3), 2.6 + 1.1 * ((j * 3) % 4) / 2, COPPER if j % 3 else BRASS)
        for j in range(0 if few else 5):
            c = dict(hard=False, cx=-w + 4 + j * 5.5, cz=7.6, tile=8, col=COPPER); b.key = K + 'pan%d' % j; b.lathe([(.05, 13.4), (1.6, 13.5), (1.9, 14.4), (1.7, 14.4), (1.45, 13.7), (.05, 13.6)], 'metal', 12, **c); beam(b, K + 'ph%d' % j, (c['cx'], 14.2, 7.6), (c['cx'], 17.2, 8.4), .12, DARK)
    elif kind == 3:                                                                        # dywany: rulony i jeden rozwieszony
        for j in range(3 if few else 7):
            y_ = y + 1.05 + (1.8 if j > 3 else 0); zc = (.6, 2.7, 4.8, 6.0)[j % 4] + (1 if j > 3 else 0); a = np.linspace(0, 2 * math.pi, 11); b.key = K + 'r%d' % j; b.grid([[(x_, y_ + math.cos(v) * 1.05, zc + math.sin(v) * 1.05) for x_ in (-8 + j % 3, 8 - j % 2)] for v in a], 'cloth', uvs=(np.tile([0, 1.5], (11, 1)), (2 + j % 2 + .04 + .92 * np.linspace(0, 1, 11)[:, None]) / 4 * np.ones(2)), col=(1, .95, .9)); outward(b, (0, y_, zc))
        X = np.linspace(-9, 9, 9); b.key = K + 'hang'; cloth(b, [np.stack([X, 0 * X + 17.6 - 11 * u, -8.6 + .5 * np.sin(X * .6 + u * 3)], -1) for u in np.linspace(0, 1, 5)], 3, 1, (0, 0, 1))
    else:                                                                                  # sloje ze swiatlem gwiazd
        for j in range(3 if few else 8):
            r = .95 + .25 * (j % 3); h = 2.4 + .8 * (j % 2); c = dict(hard=False, cx=-w + 2.6 + j * (2 * w - 5.2) / 7, cz=2.6 + 1.7 * (j % 2), tile=8, col=BRASS); b.key = K + 'l%d' % j; b.ball((c['cx'], y + h * .5, c['cz']), r * .78, 'lamp', 9, sq=1.25, col=((1, .86, .55), (.6, .95, 1), (1, .62, .72))[j % 3], tile=8)
            b.key = K + 'lt%d' % j; b.lathe([(r * .9, y), (r, y + .35), (r * .5, y + .5)], 'metal', 9, **c); b.key = K + 'lu%d' % j; b.lathe([(r * .9, y + h - .4), (r * .55, y + h + .3), (.1, y + h + .8)], 'metal', 9, **c)
    b.pop()


def van(b):
    """woz kupca: malowane pudlo, plocienny dach lukowy, cztery kola ze szprychami."""
    v = D['van']; b.push(move(v['x'], 0, v['z']) @ rot((0, 1, 0), v['yaw'])); hx, hz = 9.0, 16.5; t = np.linspace(-1, 1, (13, 7, 5)[b.lod]); m = (9, 5, 3)[b.lod]; b.key = 'vb'; b.box((0, 12.5, 0), (hx, 7.5, hz), 0, 'wood', faces='XxZzy', tile=14, col=TEAL)
    P = np.array([np.stack([t * (hx + 1.3), 20.2 + 8.8 * (np.cos(t * 1.35) - math.cos(1.35)), 0 * t + z], -1) for z in np.linspace(hz + 1.8, -hz - 1.8, m)]); b.key = 'vroof'; b.grid(P.transpose(1, 0, 2), 'cloth', uvs=(np.tile(np.linspace(0, 2, m), (len(t), 1)), (.02 + .96 * np.linspace(0, 1, len(t))[:, None]) / 4 * np.ones(m))); outward(b, (0, 0, 0)); b.key = 'vroofI'; b.grid(P - [0, .25, 0], 'wood', tile=16, col=DARK); outward(b, (0, 0, 0)); turn(b)
    for s in (-1, 1):
        q = t * hx; b.key = 'vg%d' % s; flat(b, [np.stack([q, 20 + 8.6 * (np.cos(t * 1.3) - math.cos(1.3)), 0 * t + s * hz], -1), np.stack([q, 0 * t + 19.9, 0 * t + s * hz], -1)], (0, 0, s), 'wood', col=OCHRE, tile=14)
        for e in (-1, 1):
            b.key = 'vtr%d_%d' % (s, e); b.box((e * hx, 12.6, s * hz), (.7, 7.8, .7), 0, 'wood', faces='XxZz', tile=14, col=OCHRE)
        for nm, y, h in (('vsill', 5.6, .7), ('vtop', 19.8, .6)):
            b.key = nm + str(s); b.box((s * hx, y, 0), (.8, h, hz + .8), 0, 'wood', faces='XxZzYy', tile=14, col=OCHRE)
        for j, z in enumerate((-8, 8)):                                                    # okna i kola
            b.key = 'vw%d_%d' % (s, j); b.box((s * (hx + .05), 13.6, z), (.12, 2.6, 2.4), 0, 'lamp', faces='X' if s > 0 else 'x', col=(1, .82, .5)); b.key = 'vf%d_%d' % (s, j)
            for y in (-2.9, 2.9):
                b.box((s * (hx + .3), 13.6 + y, z), (.4, .4, 3.0), 0, 'wood', faces='XxYyZz', tile=12, col=RED)
            for e in (-1, 0, 1):
                b.box((s * (hx + .3), 13.6, z + e * 2.7), (.35, 2.7, .35 if e else .16), 0, 'wood', faces='XxZz', tile=12, col=RED)
            r = 5.4 if j else 4.6; a = np.linspace(0, 2 * math.pi, b.seg(28, 10) + 1); x = s * (hx + 1.2); zz = z * 1.35; b.key = 'whl%d_%d' % (s, j); b.tube(np.stack([0 * a + x, r + np.cos(a) * (r - .6), zz + np.sin(a) * (r - .6)], -1), .62, 'wood', 6, up=(1, 0, 0), tile=14, col=RED); b.key = 'hub%d_%d' % (s, j); b.ball((x, r, zz), 1.15, 'metal', 9, tile=8, col=BRASS); ns = 8 if b.lod == 0 else 4
            for k in range(ns):
                v_ = k * math.pi * 2 / ns; beam(b, 'spk%d_%d_%d' % (s, j, k), (x, r, zz), (x, r + math.cos(v_) * (r - .8), zz + math.sin(v_) * (r - .8)), .26, OCHRE)
    b.key = 'vdoor'; b.box((0, 11.6, hz + .15), (2.9, 5.6, .2), 0, 'wood', faces='ZXxY', tile=10, col=RED); b.key = 'vknob'; b.ball((1.9, 11, hz + .6), .4, 'metal', 7, tile=6, col=BRASS); b.pop()


def bits(b):
    for i, (x, z, h, az) in enumerate(D['masts']):                                         # maszty girland z proporczykami
        b.key = 'mast%d' % i; b.lathe([(1.5, 0), (1.5, 1.4), (.8, 2.4), (.7, h * .5), (.85, h * .52), (.6, h * .55), (.5, h - 1), (.9, h - .6), (.05, h + .6)], 'wood', 9, hard=False, cx=x, cz=z, tile=14, col=(TEAL, RED, OCHRE, INDIGO)[i % 4]); t = np.linspace(0, 1, 5); a = az * RAD + 1.2; d = (math.sin(a), math.cos(a)); b.key = 'pen%d' % i
        cloth(b, [np.stack([x + d[0] * 7 * t, h - 1.6 + 1.7 * k * (1 - t) - 1.0 * t, z + d[1] * 7 * t + .4 * np.sin(t * 6)], -1) for k in (.5, -.9)], i % 2, .5, (d[1], 0, -d[0]))
    q = S('sign')[0]; b.key = 'sgn'; b.lathe([(1.6, 0), (1.1, 1.5), (.9, 24), (1.4, 24.6), (.05, 26.4)], 'wood', 9, hard=False, cx=q['x'], cz=q['z'], tile=14, col=OAK)
    for i, (az, y, L, col) in enumerate(((236, 21.6, 9, OCHRE), (12, 18.2, 8, TEAL), (140, 15.0, 9.5, RED), (300, 11.8, 7.5, INDIGO), (70, 9.0, 7, OAK))):
        b.push(move(q['x'], y, q['z']) @ rot((0, 1, 0), az - 90)); X = np.array([-2.4, L - 2.2, L]); hh = np.array([1.25, 1.25, .05])
        for s in (-1, 1):
            b.key = 'arr%d_%d' % (i, s); flat(b, [np.stack([X, hh, 0 * X + s * 1.2], -1), np.stack([X, -hh, 0 * X + s * 1.2], -1)], (0, 0, s), 'wood', col=col, tile=12); b.key = 'arE%d_%d' % (i, s); flat(b, [np.stack([X, s * hh, 0 * X - 1.2], -1), np.stack([X, s * hh, 0 * X + 1.2], -1)], (0, s, 0), 'wood', col=np.array(col) * .8, tile=12)
        b.key = 'arK%d' % i; flat(b, [[(-2.4, -1.25, -1.2), (-2.4, -1.25, 1.2)], [(-2.4, 1.25, -1.2), (-2.4, 1.25, 1.2)]], (-1, 0, 0), 'wood', col=col, tile=12); b.pop()
    for i, o in enumerate(S('crate')):
        h = o['y1'] - o['y0']; hw, hd = o['hw'], o['hd']; b.push(move(o['x'], o['y0'], o['z']) @ rot((0, 1, 0), o['yaw'])); b.key = 'cr%d' % i; b.box((0, h / 2, 0), (hw - .4, h / 2 - .1, hd - .4), 0, 'wood', faces='XxZz', tile=12, col=OAK)
        for j, (sx, sz) in enumerate(((1, 1), (1, -1), (-1, 1), (-1, -1))):
            b.key = 'crP%d_%d' % (i, j); b.box((sx * (hw - .55), h / 2 - .1, sz * (hd - .55)), (.8, h / 2 - .1, .8), 0, 'wood', faces='XxZz', tile=12, col=(RED, TEAL, OCHRE)[i])
        b.key = 'crL%d' % i; b.box((0, h - .6, 0), (hw, .62, hd), 0, 'wood', faces='XxZzYy', tile=12, col=DARK); X = np.linspace(-hw * .7, hw * .7, 7); b.key = 'crC%d' % i; cloth(b, [np.stack([X, 0 * X + h + .15, 0 * X - hd * .6], -1), np.stack([X, 0 * X + h + .15, 0 * X + hd + .1], -1), np.stack([X, h - 3 - .4 * np.sin(X), 0 * X + hd + .35], -1)], 2 + i % 2, .7, (0, 1, .4), two=False); b.pop()
    for i, o in enumerate(S('jar')):
        r, h = o['r'], o['y1']; pot(b, 'jar%d' % i, o['x'], 0, o['z'], r, h, ((1, .56, .36), (.42, .80, .78), (1, .78, .44))[i], 'stone', 22); b.key = 'jarB%d' % i; b.lathe([(r * .985, h * .36), (r * 1.015, h * .42), (r * .985, h * .48)], 'stone', 22, hard=False, cx=o['x'], cz=o['z'], tile=14, col=PALE)
    o = S('hay')[0]; b.key = 'hay'; b.lathe([(7.4, -14.2), (7.9, -12), (7.0, -8), (4.6, -4.8), (1.4, -3.2), (.05, -3.0)], 'wood', 20, hard=False, cx=o['x'], cz=o['z'], tile=18, col=(1, .78, .36)); g = np.random.default_rng(2); P = []; F = []
    for j in range((170, 70, 20)[b.lod]):
        a = g.uniform(0, 6.28); u = g.uniform(0, 1); r = 7.9 * (1 - u ** 2.2) + .2; p = np.array([o['x'] + math.sin(a) * r, -13.5 + 10 * u, o['z'] + math.cos(a) * r]); d = np.array([math.sin(a) * .8, g.uniform(-.8, .5), math.cos(a) * .8]) * g.uniform(1, 2.4); s = np.array([math.cos(a), 0, -math.sin(a)]) * .14; k = len(P); P += [p - s, p + s, p + d]; F.append((k, k + 1, k + 2))
    b.key = 'straw'; b.raw(P, [(0, 1, 0)] * len(P), np.zeros((len(P), 2)), np.full((len(P), 2), .5), F, 'leaf', (1.5, 1.5), col=(1, .80, .40), var=.25)


def build(lod, rects):
    b = Mesh(lod, rects); ground(b); oats(b); shoe(b); van(b); bits(b)
    for i, (x, z, yaw, w, k) in enumerate(D['stalls']):
        stall(b, i, x, z, yaw, w, k)
    return b


def mech():
    out = {}; white = dict(col=W1, var=0)
    def node(n):
        m = Mesh(0); m.key = n; out[n] = m
        return m
    node('bulb').ball((0, -.9, 0), .95, 'glow', 8, sq=1.25, **white)
    node('nail').box((0, 0, 0), (1.5, 1.5, .5), 0, 'glow', faces='XxYyZz', **white)
    a = np.linspace(38, 322, 23) * RAD; flat(node('print'), [np.stack([np.sin(a) * r * .86, 0 * a, -np.cos(a) * r], -1) for r in (2.9, 1.9)], (0, 1, 0), 'glow', **white)   # slad kopyta
    m = node('ears'); g = np.random.default_rng(5)                                          # garsc owsa w korycie
    for i in range(26):
        x, z = g.uniform(-2.4, 2.4), g.uniform(-6, 6); dx, dz = g.uniform(-.9, .9, 2); m.key = 'e%d' % i; m.tube([(x, -.6, z), (x + dx * .5, 1.4, z + dz * .5), (x + dx, 2.4, z + dz)], [.10, .10, .06], 'glow', 4, col=(.8, .56, .22), var=0); m.ball((x + dx * 1.15, 2.9, z + dz * 1.15), .32, 'glow', 6, sq=2.2, **white)
    return out


def textures():
    tex_cobble(); tex_stone(); tex_wood(); tex_cloth(); tex_metal()


run('rider', D, ('cobble', 'stone', 'wood', 'cloth', 'metal', 'gem', 'leaf', 'lamp', 'glow'), build, mech, textures, ('assets/living/b_rider.glb', 88, 200), dist=60)
