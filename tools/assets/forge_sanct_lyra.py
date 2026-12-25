# Sanktuarium Wegi ("Lutnia"): wyspa w ksztalcie wielkiej lutni; plyta pudla z rozeta-scena, gryf z progami, glowka z kolkami, za bardem lira ze skorupy zolwia (Blender 5.2, bez platnych uslug).
#   sh tools/assets/sanct-build.sh lyra KATALOG_ROBOCZY [--no-bake] [--tex] [--spp 256]
# Uklad czytany z motion/sanctuaries/lyra.js, wiec siatka zgadza sie z fizyka gry. Struny, nuty i pieciolinia powstaja w motion/sanctuaries/lyra-view.js.
import sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_sanct_run import *
D = layout_of('lyra')
S = lambda k: [q for q in D['solids'] if q['k'] == k]
FL = {f['id']: f for f in D['floors']}
W1 = (1, 1, 1); SPRUCE = (.80, .42, .17); EBONY = (.050, .032, .042); PLUM = (.24, .05, .16); HONEY = (.72, .27, .08); ROSEW = (.23, .06, .045); GOLD = (1, .60, .20); IVORY = (.92, .82, .62); VELVET = (.26, .035, .28)


# ————————————————————————— tekstury —————————————————————————
def tex_wood(n=640):
    """swierk: drobny prosty sloj wzdluz V, szerokie laczenia desek; barwe daje kolor wierzcholkow."""
    k = 3; r = np.random.default_rng(3); xx = np.arange(n)[None] * np.ones((n, 1)); q = n / k; i = np.minimum((xx // q).astype(int), k - 1); u = xx / q - i; st = r.uniform(-1, 1, k)[i]; w = tnoise(n, 2.3, 3)
    s = np.fft.ifft2(np.fft.fft2(np.random.default_rng(5).standard_normal((n, n))) * np.exp(-(np.fft.fftfreq(n)[:, None] * 160) ** 2) * np.exp(-(np.fft.fftfreq(n)[None] * 3) ** 2)).real; s /= s.std()
    g = np.sin((u * 13 + st * 5 + .5 * w) * 2 * math.pi); seam = np.clip(1 - np.minimum(u, 1 - u) * q / 2.5, 0, 1)
    png(OUT + '/tex_wood.png', np.array([.80, .77, .72]) * (1 + .05 * st + .07 * g + .06 * s + .03 * w)[..., None] * (1 - .55 * seam)[..., None]); png(OUT + '/tex_wood_n.png', normal_map(.35 * g + .5 * s - 3 * seam, .4))


def tex_lacquer(n=512):
    """klon plomienisty: poprzeczne prazki polyskujace w poprzek zeber."""
    a, w = tnoise(n, 1.9, 6), tnoise(n, 2.4, 7); yy, xx = np.mgrid[0:n, 0:n] / n; f = np.sin((yy * 14 + .28 * w + .10 * a) * 2 * math.pi); g = np.sin((xx * 40 + .7 * a) * 2 * math.pi)
    png(OUT + '/tex_lacquer.png', np.array([.80, .76, .72]) * (1 + .20 * f + .05 * a + .04 * g)[..., None]); png(OUT + '/tex_lacquer_n.png', normal_map(.8 * f + .2 * g, .3))


def tex_rose(n=1024):
    """rozeta: ajurowy splot szesciu wiencow; jasne drewno na ciemnym tle."""
    yy, xx = (np.mgrid[0:n, 0:n] + .5) / n * 2 - 1; r = np.hypot(xx, yy); t = np.arctan2(xx, -yy); d = np.full((n, n), 9.0); lay = np.zeros((n, n))
    def line(v, w, k):
        nonlocal d, lay
        m = v - w; lay = np.where(m < np.minimum(d, 0) + (0 if k else 9), np.where(m < 0, k, lay), lay); d = np.minimum(d, m)
    for i in range(12):
        a = i * math.pi / 6
        for q, R in ((.46, .40), (.62, .26)):
            line(np.abs(np.hypot(xx - q * math.sin(a), yy - q * math.cos(a)) - R), .013, 1)
    for i in range(6):
        a = i * math.pi / 3; line(np.abs(np.hypot(xx - .22 * math.sin(a), yy - .22 * math.cos(a)) - .22), .012, 2)
    for q, w in ((.90, .014), (.955, .012), (.43, .010)):
        line(np.abs(r - q), w, 3)
    s = np.abs(((t / (2 * math.pi) * 48) % 1) - .5) * 2; line(np.where((r > .905) & (r < .945), np.abs((r - .925) / .02 - (s * 2 - 1)) * .012, 9), .008, 3)
    star = np.abs(((t / (2 * math.pi) * 8) % 1) - .5) * 2; line(r - (.10 + .10 * star ** 3), 0, 3)
    m = np.clip(.5 - d * n / 2 / 1.5, 0, 1); f = tnoise(n, 1.6, 4); bg = np.array([.075, .05, .10]) * (1 + .2 * f)[..., None]; fg = ramp(np.clip(.5 + .2 * f, 0, 1), [(.70, .46, .24), (.90, .66, .36)]) * (.72 + .28 * np.clip(-d / .012, 0, 1))[..., None]; fg = np.where((lay == 3)[..., None], fg * [1.1, 1.05, .9], fg)
    png(OUT + '/tex_rose.png', bg * (1 - m[..., None]) + fg * m[..., None]); png(OUT + '/tex_rose_n.png', normal_map(5 * np.clip(.5 - d * n / 2 / 5, 0, 1), .5))


def tex_ivory(n=384):
    a, f = tnoise(n, 1.9, 8), tnoise(n, .9, 9); png(OUT + '/tex_ivory.png', ramp(np.clip(.6 + .16 * a + .05 * f, 0, 1), [(.52, .44, .38), (.78, .72, .64), (.90, .87, .80)]))


def tex_metal(n=384):
    a, f = tnoise(n, 1.6, 11), tnoise(n, .8, 12); png(OUT + '/tex_metal.png', np.array([.78, .74, .68]) * (1 + .10 * a + .04 * f)[..., None]); png(OUT + '/tex_metal_n.png', normal_map(.5 * a + .15 * f, .4))


# ————————————————————————— narzedzia —————————————————————————
def turn(b):
    b.N[-1] = -b.N[-1]; b.F[-1] = b.F[-1][:, ::-1]


def rad(f, a):
    """promien obrysu kry w kierunku a (rad): prosta krawedz miedzy wierzcholkami, jak rim() w grze."""
    n = len(f['R']); A = 2 * math.pi / n; a = np.asarray(a) % (2 * math.pi); i = np.minimum((a / A).astype(int), n - 1); R = np.array(f['R'] + f['R'][:1]); r0, r1 = R[i], R[i + 1]; x0, z0, x1, z1 = r0 * np.sin(i * A), r0 * np.cos(i * A), r1 * np.sin((i + 1) * A), r1 * np.cos((i + 1) * A); ex, ez = x1 - x0, z1 - z0
    return (x0 * ez - z0 * ex) / (np.sin(a) * ez - np.cos(a) * ex)


def bowl(b, f, n, cols):
    """dno pudla z klepek (zeber); zarys jak bryla ROCK w grze."""
    y, W, H = f['y'], f['wall'], f['deep']; K = (12, 6, 3)[b.lod]; rows = [(1, y), (1, y - W)] + [((1 - t ** 1.55) ** .8 if t < 1 else .01, y - W - H * t) for t in np.linspace(0, 1, K + 1)[1:]]; m = (4, 3, 2)[b.lod]; s = np.array([q[0] for q in rows])[:, None]; yy = np.array([q[1] for q in rows])[:, None]; L = np.concatenate([[0], np.cumsum(np.hypot(np.diff(s[:, 0]) * 70, np.diff(yy[:, 0])))])[:, None] / 40
    for i in range(n):
        u = np.linspace(0, 1, m); a = (i + u) * 2 * math.pi / n; r = rad(f, a) * s * (1 + .022 * np.sin(u * math.pi) - .012); b.key = '%sB%d' % (f['id'], i); b.w = .5
        b.grid(np.stack([f['x'] + r * np.sin(a), yy * np.ones(m), f['z'] + r * np.cos(a)], -1), 'lacquer', uvs=(np.tile(u * .5 + i * .37, (len(rows), 1)), L * np.ones(m)), col=cols[i % len(cols)], var=.10); outward(b, (f['x'], y - W - H * .3, f['z'])); b.w = 1


def band(b, key, f, k0, k1, y, mat, col, a0=0, a1=360, tile=20):
    """pasek intarsji wzdluz obrysu miedzy k0 i k1 jego promienia (odsuniecie w jednostkach)."""
    a = np.linspace(a0, a1, max(5, int((96, 48, 24)[b.lod] * (a1 - a0) / 360) + 1)) * RAD; r = rad(f, a); b.key = key; flat(b, [np.stack([f['x'] + (r - k) * np.sin(a), 0 * a + f['y'] + y, f['z'] + (r - k) * np.cos(a)], -1) for k in (k0, k1)], (0, 1, 0), mat, col=col, tile=tile)


def arcbox(b, key, r, hw, a0, a1, y0, y1, mat, col, tile=20):
    a = np.linspace(a0, a1, b.seg((a1 - a0) / 3.4, 4) + 1) * RAD; at = lambda q, y: np.stack([np.sin(a) * q, 0 * a + y, np.cos(a) * q], -1); mid = (a0 + a1) / 2 * RAD
    b.key = key; flat(b, [at(r + hw, y1), at(r - hw, y1)], (0, 1, 0), mat, col=col, tile=tile)
    for s in (-1, 1):
        b.key = key + 'ws'[s < 0]; b.grid([at(r + s * hw, y1), at(r + s * hw, y0)], mat, col=col, tile=tile); outward(b, (math.sin(mid) * r, (y0 + y1) / 2, math.cos(mid) * r)) if s > 0 else None
        if s < 0 and (b.N[-1] * -b.P[-1])[:, [0, 2]].sum() < 0:
            turn(b)
    for e, t in ((0, -1), (-1, 1)):
        b.key = '%se%d' % (key, t); flat(b, [[at(q, y)[e] for q in (r - hw, r + hw)] for y in (y1, y0)], (math.cos(a[e]) * t, 0, -math.sin(a[e]) * t), mat, col=col, tile=tile)


# ————————————————————————— budowla —————————————————————————
def body(b):
    f = FL['plaza']; b.key = 'plaza'; top_of(b, f, 'wood', SPRUCE, 46, 5); bowl(b, f, 26, (HONEY, ROSEW)); g = 9
    band(b, 'pf0', f, 0, 2.2, .05, 'wood', EBONY); band(b, 'pf1', f, 2.2, 3.4, .06, 'ivory', IVORY); band(b, 'pf2', f, 3.4, 4.6, .05, 'wood', EBONY)
    R = D['rose']; q = np.linspace(0, 2 * math.pi, b.seg(72, 24) + 1); b.key = 'rose'; P = np.array([np.stack([np.sin(q) * R * s, 0 * q + .06, np.cos(q) * R * s], -1) for s in (1, .66, .33, .002)]); flat(b, P, (0, 1, 0), 'rose', uvs=(.5 + P[..., 0] / R / 2, .5 - P[..., 2] / R / 2), var=.05)
    for i, (r0, r1, m, c) in enumerate(((46, 47.4, 'metal', GOLD), (47.4, 49.6, 'wood', EBONY), (49.6, 50.6, 'ivory', IVORY), (50.6, 51.4, 'wood', EBONY))):
        b.key = 'rr%d' % i; b.ringfloor(r0, r1, .07, m, n=72, tile=18, col=c)
    a = np.linspace(8.5, 351.5, (90, 44, 22)[b.lod]) * RAD; r = rad(f, a) - .3; b.key = 'bind'; b.tube(np.stack([np.sin(a) * r, 0 * a - .75, np.cos(a) * r], -1), 1.1, 'ivory', 6, tile=16, col=IVORY)
    for e in (-1, 1):                                                                       # listek przy gryfie i serce z hebanu
        t = np.linspace(0, 1, 9); w = 9 * np.sin(t * math.pi) ** 1.3; z = 116 - 34 * t; b.key = 'leaf%d' % e; flat(b, [np.stack([e * (17 + w * k + 5 * t), 0 * t + .05, z], -1) for k in (0, 1)], (0, 1, 0), 'wood', col=EBONY, tile=20)
    # glowka
    f = FL['landing']; b.key = 'landing'; top_of(b, f, 'wood', (.20, .075, .07), 46, 3); bowl(b, f, 18, (ROSEW, PLUM)); band(b, 'lf0', f, .8, 2.4, .05, 'metal', GOLD); band(b, 'lf1', f, 4.4, 5.2, .05, 'ivory', IVORY); a = np.linspace(200, 520, (60, 30, 16)[b.lod]) * RAD; r = rad(f, a) - .3; b.key = 'bindL'; b.tube(np.stack([np.sin(a) * r + f['x'], 0 * a + f['y'] - .75, np.cos(a) * r + f['z']], -1), 1.1, 'metal', 6, tile=16, col=GOLD)
    k = np.arange(17); q = k * math.pi / 8; r = np.where(k % 2, 7, np.where(k % 4 == 0, 23, 16)); b.key = 'lstar'; flat(b, [np.stack([np.sin(q) * r * s, 0 * q + f['y'] + .05, f['z'] - 4 + np.cos(q) * r * s], -1) for s in (1, .002)], (0, 1, 0), 'ivory', col=IVORY, tile=20)
    for i, (x, z) in enumerate(D['pegs']):
        s = np.sign(x); y = f['y'] - 5.5; b.key = 'peg%d' % i; t = np.array([x - s * 12, x + s * 5, x + s * 6]); b.tube(np.stack([t, 0 * t + y, 0 * t + z], -1), [1.7, 1.25, 1.9], 'wood', 8, tile=16, col=EBONY); b.key = 'pegK%d' % i; b.push(move(x + s * 9, y, z) @ rot((1, 0, 0), 25 * (i % 3) - 25)); b.ball((0, 0, 0), 4.4, 'lacquer', 12, sq=.42, tile=14, col=PLUM); b.pop(); b.key = 'pegB%d' % i; b.ball((x + s * 13.6, y, z), 1.1, 'metal', 8, tile=8, col=GOLD)


def neck(b):
    """podstrunnica z progami; spod gryfu polokragly."""
    f, lip = FL['neck'], FL['neckLip']; z0, z1 = f['a'][1], f['b'][1]; n = f['n']; d = (z0 - z1) / n; h = (f['y1'] - f['y0']) / n; W = f['w']; E = []
    for i in range(n):
        y = f['y0'] + (i + 1) * h; z = z0 - (i + .5) * d; zf, zb = z + d / 2, z - d / 2; b.key = 'fb%d' % i; P = np.array([[(x, y, q) for x in (-W, W)] for q in (zf, zb)]); b.grid(P, 'wood', uvs=(P[..., 0] / 40, P[..., 2] / 40), N=up(P), col=EBONY, var=.1); orient(b, (0, 1, 0))
        b.key = 'fr%d' % i; flat(b, [[(x, q, zf + .12) for x in (-W, W)] for q in (y + .12, y - h)], (0, 0, 1), 'metal', col=GOLD, tile=16); b.key = 'frt%d' % i; flat(b, [[(x, y + .12, q) for x in (-W, W)] for q in (zf + .12, zf - 1.0)], (0, 1, 0), 'metal', col=GOLD, tile=16); E += [(zf + .12, y), (zb, y)]
        for x in {3: (0,), 5: (0,), 7: (-5, 5), 9: (0,), 12: (-5, 5)}.get(n - i, ()):          # kropki z masy perlowej
            q = np.linspace(0, 2 * math.pi, 11); b.key = 'dot%d_%d' % (i, x); flat(b, [np.stack([x + np.sin(q) * 1.9 * s, 0 * q + y + .06, z - .3 + np.cos(q) * 1.9 * s], -1) for s in (1, .002)], (0, 1, 0), 'ivory', col=IVORY, tile=10)
    b.key = 'lip'; P = np.array([[(x, lip['y'] + .08, q) for x in (-W, W)] for q in (lip['a'][1], lip['b'][1])]); flat(b, P, (0, 1, 0), 'wood', col=EBONY, tile=40)
    E = [(z0 + 7, f['y0'])] + E + [(z1 - 5, f['y1'])]; E = np.array(E); a = np.linspace(0, math.pi, (13, 8, 5)[b.lod]); dp = 11 + 7 * np.clip((z1 + 22 - E[:, 0]) / 22, 0, 1) ** 1.5
    b.key = 'nk'; b.grid(np.stack([np.stack([np.cos(q) * (W + .25) + 0 * dp, E[:, 1] - np.sin(q) ** .9 * dp - .02, E[:, 0]], -1) for q in a]), 'lacquer', tile=40, col=HONEY); outward(b, (0, -8, (z0 + z1) / 2))
    b.key = 'nut'; b.box((0, f['y0'] + .2, z0 + 5), (W - 1, .2, 1.0), 0, 'ivory', faces='XxZzY', tile=16, col=IVORY)


def lyre(b):
    L = D['lyre']; z = L['z']; sx = L['shell'][0]; a = np.linspace(-math.pi / 2, math.pi / 2, b.seg(26, 8) + 1); v = np.linspace(0, math.pi / 2 * .995, b.seg(12, 4) + 1)
    for s in (1, -1):                                                                       # skorupa zolwia: przod i tyl
        P = np.array([np.stack([np.sin(a) * sx * math.cos(q), 0 * a + 19.8 * math.sin(q), z + s * np.cos(a) * 7.5 * math.cos(q)], -1) for q in v])
        b.key = 'shell%d' % s; b.grid(P, 'lacquer', tile=16, col=(.55, .20, .07), var=.45); outward(b, (0, 4, z))
        for j in range(7 if b.lod < 2 else 3):                                                # tarczki
            x = (-15 + 5 * j) if b.lod < 2 else (-10 + 10 * j); y = 9.5 + 3.2 * (j % 2); q = math.sqrt(max(.05, 1 - (x / sx) ** 2 - (y / 19.8) ** 2)); b.key = 'scu%d_%d' % (s, j); t = np.linspace(0, 2 * math.pi, 7); flat(b, [np.stack([x + np.sin(t) * 2.6 * m, y + np.cos(t) * 2.6 * m, 0 * t + z + s * (7.5 * q + e)], -1) for m, e in ((1, .25), (.002, .9))], (0, 0, s), 'metal', col=GOLD, tile=12)
    H = np.array(L['horn'], float); t = np.linspace(0, len(H) - 1, (41, 21, 10)[b.lod]); i = np.clip(t.astype(int), 0, len(H) - 2); u = (t - i)[:, None]; p = lambda k: H[np.clip(k, 0, len(H) - 1)]; C = .5 * (2 * p(i) + (p(i + 1) - p(i - 1)) * u + (2 * p(i - 1) - 5 * p(i) + 4 * p(i + 1) - p(i + 2)) * u ** 2 + (3 * p(i) - p(i - 1) - 3 * p(i + 1) + p(i + 2)) * u ** 3)
    e = np.linspace(0, 1, (18, 9, 5)[b.lod])[1:]; c0 = C[-1] + np.array([-1.5, 6.5]); an = math.atan2(*(C[-1] - c0)) - e * 1.5 * math.pi; rr = 6.7 * (1 - .72 * e); C2 = np.concatenate([C, c0 + np.stack([np.sin(an) * rr, np.cos(an) * rr], -1)]); w = 4.0 - 2.9 * np.linspace(0, 1, len(C2)) ** 1.3
    for s in (-1, 1):
        P = np.stack([C2[:, 0] * s, C2[:, 1], 0 * C2[:, 0] + z], -1); b.key = 'horn%d' % s; b.tube(P, w, 'ivory', 12, up=(0, 0, 1), tile=26, col=IVORY); b.key = 'hornE%d' % s; b.ball(P[-1], 2.4, 'metal', 10, tile=10, col=GOLD)
        for j, q in enumerate((.10, .30, .52, .70)):
            m = int(q * len(C2)); d = P[m + 1] - P[m - 1]; d /= np.linalg.norm(d); b.key = 'hb%d_%d' % (s, j); b.tube([P[m] - d * 1.5, P[m], P[m] + d * 1.5], [w[m] + .3, w[m] + .9, w[m] + .3], 'metal', 12, up=(0, 0, 1), tile=14, col=GOLD)
    y = L['bar']; x = np.linspace(-36, 36, 7); b.key = 'bar'; b.tube(np.stack([x, 0 * x + y, 0 * x + z], -1), 2.1, 'wood', 9, up=(0, 0, 1), tile=26, col=ROSEW)
    for s in (-1, 1):
        b.key = 'barE%d' % s; b.ball((s * 37, y, z), 3.0, 'metal', 10, tile=10, col=GOLD)
    for i, x in enumerate(L['strings']):
        b.key = 'tk%d' % i; b.tube([(x, y - 3, z), (x, y, z), (x, y + 4.5, z), (x, y + 5.5, z)], [2.5, 2.7, 1.0, 1.7], 'metal', 8, up=(0, 0, 1), tile=10, col=GOLD)
    b.key = 'tail'; b.box((0, 15.5, z + 6.4), (21, 1.1, 1.3), 0, 'metal', rnd=.3, tile=14, col=GOLD)


def props(b):
    for i, (r, a0, a1) in enumerate(D['seats']):
        q = S('seat')[i]; arcbox(b, 'seat%d' % i, r, q['hw'] - .3, a0, a1, 0, 3.4, 'wood', ROSEW); m = max(2, int((a1 - a0) / 9)); g = (a1 - a0) / m
        for j in range(m if b.lod < 2 else 1):                                                # poduszki
            c0, c1 = (a0 + g * j + .5, a0 + g * (j + 1) - .5) if b.lod < 2 else (a0 + .5, a1 - .5); arcbox(b, 'cush%d_%d' % (i, j), r, q['hw'] - .1, c0, c1, 3.3, 4.6, 'cloth', (VELVET, (.05, .05, .30))[(i + j) % 2] if b.lod < 2 else (.16, .04, .29), 12)
    for i, (x, z, y, h) in enumerate(D['notes']):                                            # latarnie w ksztalcie nut
        b.push(move(x, y, z) @ rot((0, 1, 0), 35 * (i % 2) * 2 - 35)); b.key = 'nb%d' % i; b.lathe([(3.4, 0), (3.4, .7), (2.2, 1.3)], 'metal', 14, hard=False, tile=12, col=GOLD); b.push(move(0, 4.4, 0) @ rot((0, 0, 1), 24)); b.key = 'nl%d' % i; b.ball((0, 0, 0), 3.1, 'lamp', 14, sq=.74, col=(1, .84, .58), tile=10); b.key = 'ng%d' % i; a = np.linspace(0, 2 * math.pi, b.seg(20, 8) + 1); b.tube(np.stack([np.cos(a) * 3.25, 0 * a, np.sin(a) * 3.25], -1), .38, 'metal', 5, tile=8, col=GOLD); b.key = 'nh%d' % i; b.tube(np.stack([np.cos(a) * 3.2, np.sin(a) * 2.4, 0 * a], -1), .32, 'metal', 5, up=(0, 0, 1), tile=8, col=GOLD); b.pop()
        b.key = 'ns%d' % i; b.tube([(2.8, 5.2, 0), (2.8, h * .6, 0), (2.8, h, 0)], .55, 'metal', 6, up=(0, 0, 1), tile=12, col=GOLD); t = np.linspace(0, 1, (9, 5, 3)[b.lod]); b.key = 'nf%d' % i
        for s in (1, -1):
            b.key = 'nf%d%d' % (i, s); P = np.array([np.stack([2.8 + 6.4 * np.sin(t * 1.9) * (1 - .15 * k), h - 1 - 9.5 * t - k * 3.6 * (1 - t) ** .7, 0 * t + .16 * s], -1) for k in (0, 1)]); flat(b, P, (0, 0, s), 'metal', col=GOLD, tile=12)
        b.pop()
    for i, q in enumerate(S('drum')):
        r, h = q['r'], q['y1']; b.key = 'drum%d' % i; b.lathe([(r * .92, 0), (r * .97, h * .5), (r * .92, h - .4)], 'lacquer', 22, hard=False, cx=q['x'], cz=q['z'], tile=18, col=(PLUM, HONEY)[i]); b.key = 'drumS%d' % i; b.lathe([(r * .98, h - .8), (r * .98, h - .1), (r * .9, h), (.05, h)], 'ivory', 22, hard=False, cx=q['x'], cz=q['z'], tile=16, col=IVORY)
        for y in (.6, h - 1.1):
            b.key = 'drumR%d_%d' % (i, y); a = np.linspace(0, 2 * math.pi, b.seg(22, 8) + 1); b.tube(np.stack([q['x'] + np.sin(a) * r * .97, 0 * a + y, q['z'] + np.cos(a) * r * .97], -1), .45, 'metal', 5, tile=10, col=GOLD)
        if b.lod < 2:
            a = np.linspace(0, 2 * math.pi, 25); b.key = 'drumZ%d' % i; b.tube(np.stack([q['x'] + np.sin(a) * r * 1.0, np.where(np.arange(25) % 2, 1.2, h - 1.6), q['z'] + np.cos(a) * r * 1.0], -1), .18, 'cloth', 4, tile=8, col=(.9, .8, .6))
    for i, q in enumerate(S('case')):                                                       # futeraly
        h = q['y1'] - q['y0']; hw, hd = q['hw'], q['hd']; b.push(move(q['x'], q['y0'], q['z']) @ rot((0, 1, 0), q['yaw'])); t = np.linspace(-1, 1, b.seg(20, 8) + 1); w = hw * np.where(t < .1, np.sqrt(np.clip(1 - ((t - .1) / 1.1) ** 2, 0, 1)), 1 - .58 * np.clip((t - .1) / .5, 0, 1) ** 1.4); w[0] = .05
        x = np.concatenate([w, -w[::-1]]); zz = np.concatenate([t, t[::-1]]) * hd; x = np.append(x, x[0]); zz = np.append(zz, zz[0]); ring = lambda k, y: np.stack([x * k, 0 * x + y, zz * (1 - (1 - k) * .4)], -1); b.key = 'case%d' % i; b.grid([ring(1, 0), ring(1, h * .55), ring(.96, h * .8), ring(.82, h)], 'cloth', tile=16, col=((.12, .035, .05), (.035, .045, .14))[i], wrap=True); outward(b, (0, h * .4, 0)); b.key = 'caseT%d' % i; flat(b, [ring(.82, h), ring(.01, h)], (0, 1, 0), 'cloth', tile=16, col=((.12, .035, .05), (.035, .045, .14))[i]); b.key = 'caseM%d' % i; b.tube(ring(1.01, h * .55), .3, 'metal', 5, tile=10, col=GOLD); b.pop()
    q = S('desk')[0]; b.push(move(q['x'], 0, q['z'])); b.key = 'dk'; b.lathe([(3.2, 0), (3.0, .5), (.7, 1.4), (.55, 6.5), (.9, 7)], 'metal', 12, hard=False, tile=12, col=GOLD); b.push(move(0, 8.4, 0) @ rot((1, 0, 0), -32)); b.key = 'dkP'; b.box((0, 0, 0), (4.4, .3, 3.2), 0, 'wood', faces='XxZzYy', tile=16, col=ROSEW); b.key = 'dkL'; b.box((0, .6, -3.0), (4.4, .5, .3), 0, 'metal', faces='XxZzY', tile=12, col=GOLD); b.pop(); b.pop()


def build(lod, rects):
    b = Mesh(lod, rects); body(b); neck(b); lyre(b); props(b)
    return b


def mech():
    out = {}; white = dict(col=W1, var=0)
    def node(n):
        m = Mesh(0); m.key = n; out[n] = m
        return m
    m = node('note'); m.push(rot((0, 0, 1), 24)); m.ball((0, 0, 0), 1.25, 'glow', 8, sq=.7, **white); m.pop(); m.key = 'ns'; m.box((1.05, 3.4, 0), (.17, 3.2, .17), 0, 'glow', faces='XxZzY', **white); t = np.linspace(0, 1, 5)
    for s in (1, -1):
        m.key = 'nf%d' % s; flat(m, [np.stack([1.1 + 2.5 * np.sin(t * 1.9), 6.5 - 3.8 * t - k * 1.5 * (1 - t), 0 * t], -1) for k in (0, 1)], (0, 0, s), 'glow', **white)
    m = node('sheet'); x = np.linspace(-3.4, 3.4, 7)                                        # kartka z nutami
    flat(m, [np.stack([x, .12 * np.sin(x * .9) + .1, 0 * x + z], -1) for z in (-2.6, 2.6)], (0, 1, 0), 'ivory', col=IVORY, var=0)
    for j in range(5):
        m.key = 'l%d' % j; flat(m, [[(-3, .30, -1.6 + .8 * j + e), (3, .30, -1.6 + .8 * j + e)] for e in (-.05, .05)], (0, 1, 0), 'glow', **white)
    return out


def textures():
    tex_wood(); tex_lacquer(); tex_rose(); tex_ivory(); tex_metal()


run('lyra', D, ('wood', 'lacquer', 'rose', 'ivory', 'metal', 'cloth', 'lamp', 'glow'), build, mech, textures, ('assets/living/b_lyra.glb', 74, 200), dist=60)
