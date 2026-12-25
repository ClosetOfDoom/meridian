# Sanktuarium Niedzwiedzia ("Moje Sanie, ten Wielki Woz"): olbrzymie rzezbione sanie z plozami, siedem latarni w ksztalcie Wielkiego Wozu, miod z komet (Blender 5.2, bez platnych uslug).
#   sh tools/assets/sanct-build.sh ursa KATALOG_ROBOCZY [--no-bake] [--tex] [--spp 256]
# Uklad czytany z motion/sanctuaries/ursa.js, wiec siatka zgadza sie z fizyka gry. Swietlne tory, miod w rowkach i plomienie latarni powstaja w motion/sanctuaries/ursa-view.js.
import sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_sanct_run import *
D = layout_of('ursa')
S = lambda k: [q for q in D['solids'] if q['k'] == k]
FL = {f['id']: f for f in D['floors']}
DECK = FL['deck']; HW, HL, CZ = DECK['R'][9], DECK['R'][0], DECK['z']; RU = D['runner']
OAK = (1, .94, .86); DARK = (.72, .56, .48); RED = (1, .30, .20); GREEN = (.36, .66, .50); CREAM = (1, .92, .76); SNOW = (.88, .94, 1); BRASS = (1, .58, .22); IRON = (.42, .42, .50)


# ————————————————————————— tekstury —————————————————————————
def tex_plank(n=1024):
    """debowe dyle wzdluz V: sloje, seki, szpary, gwozdzie, slady sniegu w szczelinach."""
    k = 6; r = np.random.default_rng(2); xx = np.arange(n)[None] * np.ones((n, 1)); yy = np.arange(n)[:, None] * np.ones((1, n)); q = n / k; i = np.minimum((xx // q).astype(int), k - 1); u = xx / q - i
    st = r.uniform(-1, 1, k); jo = r.uniform(0, 1, k); w = tnoise(n, 2.1, 3); g = np.sin(((u * 5 + st[i] * 7) + 1.1 * w + .35 * np.sin(2 * math.pi * (yy / n * 2 + jo[i]))) * 2 * math.pi) * .5 + .5; fine = tnoise(n, 1.0, 4)
    streak = np.fft.ifft2(np.fft.fft2(np.random.default_rng(5).standard_normal((n, n))) * np.exp(-(np.fft.fftfreq(n)[:, None] * 90) ** 2) * np.exp(-(np.fft.fftfreq(n)[None] * 5) ** 2)).real; streak /= streak.std()
    e = np.minimum(u, 1 - u) * q; ju = np.abs((yy / n - jo[i] + .5) % 1 - .5) * n; seam = np.clip(1 - np.minimum(e / 5, ju / 4), 0, 1); nail = np.zeros((n, n))
    for a in (.22, .78):
        for s in (-14, 14):
            dy = (yy - jo[i] * n - s + n / 2) % n - n / 2; nail = np.maximum(nail, np.clip(1 - (np.hypot((u - a) * q, dy) / 5) ** 4, 0, 1))
    t = np.clip(.46 + .16 * st[i] + .12 * g + .09 * streak + .03 * fine, 0, 1); c = ramp(t, [(.17, .095, .06), (.36, .21, .125), (.54, .345, .21), (.70, .50, .32)]) * (1 - .82 * seam)[..., None]
    fr = np.clip(1.2 * np.clip(1 - e / 22, 0, 1) * np.clip(.4 + .8 * tnoise(n, 1.7, 6), 0, 1) - .35, 0, 1)[..., None] * (1 - seam[..., None]); c = c * (1 - .5 * fr) + np.array([.66, .74, .86]) * .5 * fr; c = c * (1 - .7 * nail[..., None]) + .09 * nail[..., None]
    png(OUT + '/tex_plank.png', c); png(OUT + '/tex_plank_n.png', normal_map(1.0 * g + .7 * streak - 5 * seam + 2.5 * nail + .06 * fine, .45))


def tex_carve(n=1024):
    """snycerka: rozeta szescioplatkowa w kole, narozne wachlarze, zabki przy krawedziach; barwy ludowej polichromii."""
    y, x = np.mgrid[0:n, 0:n] / n * 2 - 1; r = np.hypot(x, y); a = np.arctan2(x, y); h = np.zeros((n, n)); m = np.zeros((n, n), int); R0 = .62                # 0 tlo, 1 platek, 2 obrecz, 3 wachlarz, 4 zabki
    pet = np.full((n, n), -1.)
    for i in range(6):                                                                    # platek: czesc wspolna dwoch kol (cyrkiel goralski)
        t = i * math.pi / 3; d = np.maximum(np.hypot(x - R0 * math.sin(t + math.pi / 3), y - R0 * math.cos(t + math.pi / 3)), np.hypot(x - R0 * math.sin(t - math.pi / 3), y - R0 * math.cos(t - math.pi / 3))); pet = np.maximum(pet, 1 - d / R0)
    k = pet > 0; m[k] = 1; h = np.where(k, -np.minimum(pet * 7, 1.0), h); tri = (np.abs(((a / (math.pi / 3)) % 1) - .5) < .30) & (r > .40) & (r < .56) & ~k; h = np.where(tri, -.4, h); m[tri] = 3
    for q, w in ((.70, .035), (.80, .02)):
        z = np.abs(r - q) < w; m[z] = 2; h = np.where(z, .8 * np.sqrt(np.clip(1 - ((r - q) / w) ** 2, 0, 1)), h)
    cx, cy = 1 - np.abs(x), 1 - np.abs(y); rc = np.hypot(cx, cy); ac = np.arctan2(cx, cy) / (math.pi / 2) * 5; f = (rc < .46) & (rc > .12) & (r > .84); v = np.abs((ac % 1) - .5) * 2; f1 = f & (v < .78); m[f1] = 3; h = np.where(f1, -.8 * (1 - v), h)
    e = np.minimum(cx, cy); s = np.where(cx < cy, y, x); z = (e < .07) & (np.abs(((s * 12) % 1) - .5) * 2 < 1 - e / .07); m[z] = 4; h = np.where(z, -.7, h)
    wn, f0 = tnoise(n, 1.6, 7), tnoise(n, .8, 8); wear = np.clip(tnoise(n, 1.5, 9) * .8 - .75, 0, 1)[..., None]; gr = np.sin((x * 14 + .9 * wn) * math.pi)
    pal = np.array([(.46, .10, .07), (.86, .68, .36), (.80, .60, .28), (.15, .38, .31), (.88, .80, .62)]); c = pal[m] * (1 + .10 * wn + .04 * f0 + .05 * gr)[..., None] * (1 + .22 * np.clip(h, -1, 1) * (m != 2))[..., None]; c = c * (1 - .6 * wear) + np.array([.33, .20, .13]) * .6 * wear
    png(OUT + '/tex_carve.png', c); png(OUT + '/tex_carve_n.png', normal_map(7 * h + .25 * gr + .12 * f0, .5))


def tex_metal(n=384):
    a, f = tnoise(n, 1.5, 11), tnoise(n, .8, 12); r = np.random.default_rng(9); yy, xx = np.mgrid[0:n, 0:n].astype(float); h = np.zeros((n, n))
    for px, py, s in np.c_[r.uniform(0, n, (260, 2)), r.uniform(12, 26, 260)]:
        dx = np.abs(xx - px); dy = np.abs(yy - py); h = np.minimum(h, -(1 - np.minimum(np.hypot(np.minimum(dx, n - dx), np.minimum(dy, n - dy)) / s, 1) ** 2))
    png(OUT + '/tex_metal.png', np.array([.66, .64, .62]) * (1 + .10 * a + .03 * f + .22 * h)[..., None]); png(OUT + '/tex_metal_n.png', normal_map(1.8 * h + .2 * a, .5))


def tex_snow(n=512):
    h = tnoise(n, 2.0, 21) + .35 * tnoise(n, 1.4, 22); png(OUT + '/tex_snow_n.png', normal_map(h, .8))


# ————————————————————————— narzedzia —————————————————————————
def panel(b, p0, p1, y0, y1, n, rep=None, mat='carve', col=(1, 1, 1), rows=1):
    """pionowa plyta miedzy p0 a p1 (x, z) z cala rozeta na kafel (V = 0..1 na wysokosc)."""
    p0, p1 = np.array(p0, float), np.array(p1, float); L = np.linalg.norm(p1 - p0); rep = rep or max(1, round(L / ((y1 - y0) / rows))); m = max(1, min(rep, 4) if b.lod == 0 else 1); t = np.linspace(0, 1, m + 1)
    P = np.array([[[*(p0 + (p1 - p0) * u)[[0]], y, (p0 + (p1 - p0) * u)[1]] for u in t] for y in (y1, y0)]); flat(b, P, (n[0], 0, n[1]), mat, uvs=(np.tile(t * rep, (2, 1)), np.array([[0.], [rows]]) * np.ones(m + 1)), col=col, var=.06)


def snowcap(b, path, w, h=.8, seed=0):
    """walek sniegu na poziomej krawedzi (sciezka 3D, w = polowa szerokosci)."""
    p = np.asarray(path, float); k = len(p); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); s = np.cross(t, (0, 1, 0)); s /= np.linalg.norm(s, axis=1, keepdims=True); a = np.linspace(-1, 1, (6, 4, 3)[b.lod]); j = 1 + .28 * np.sin(np.arange(k) * 2.1 + seed) + .15 * np.sin(np.arange(k) * 4.7)
    P = p[:, None] + s[:, None] * (a * w)[None, :, None] * (1 + .10 * (j[:, None, None] - 1)) + np.array([0, 1., 0]) * (h * j[:, None] * np.sqrt(np.clip(1 - a * a, 0, 1))[None])[..., None]; b.grid(P, 'snow', tile=20, col=SNOW, var=.05); orient(b, (0, 1, 0))
    if (b.N[-1] @ b.T[-1][:3, :3])[:, 1].mean() < 0:
        b.N[-1] = -b.N[-1]


def seg_pts(a, c, k):
    return np.asarray(a, float) + (np.asarray(c, float) - np.asarray(a, float)) * np.linspace(0, 1, k)[:, None]


def lantern(b, i, q):
    """slup toczony i latarnia: podstawa, prety, daszek z czapa sniegu; plomien robi widok."""
    x, z, yl, _ = q; po = S('post')[i]; big = po['r'] > 4; r, y = po['r'], po['y0']; h = po['y1'] - y; k = r / 5; c = dict(cx=x, cz=z, hard=False); b.key = 'post%d' % i
    b.lathe([(r * 1.0, y - .3), (r * 1.0, y + 3 * k), (r * .72, y + 4.5 * k), (r * .62, y + 8 * k), (r * .84, y + h * .30), (r * .60, y + h * .42), (r * .80, y + h * .46), (r * .56, y + h * .52), (r * .50, y + h * .82), (r * .82, y + h * .9), (r * .55, y + h)], 'wood', 14, tile=24, col=DARK, **c)
    b.key = 'pband%d' % i
    for t in ((.07, .45, .93) if b.lod < 2 else (.45,)):
        b.lathe([(r * .92, y + h * t - .9 * k), (r * .98, y + h * t), (r * .92, y + h * t + .9 * k)], 'metal', 12, tile=14, col=BRASS, **c)
    s = 1.0 if big else .72; y0, y1 = yl - 8.6 * s if big else yl - 9, yl + 5.2 * s; b.key = 'lbase%d' % i; b.lathe([(1.5 * s, y0 - .2), (5.2 * s, y0 + 1.0), (5.4 * s, y0 + 2.0), (4.4 * s, y0 + 2.6), (.05, y0 + 2.7)], 'metal', 12, tile=14, col=IRON, **c)
    b.key = 'lroof%d' % i; b.lathe([(4.0 * s, y1 - .5), (6.0 * s, y1 - .4), (5.8 * s, y1 + .3), (3.2 * s, y1 + 2.0), (1.1 * s, y1 + 4.0), (.9 * s, y1 + 5.0), (.05, y1 + 6.4)], 'metal', 12, tile=14, col=IRON, **c); b.key = 'lsnow%d' % i; b.lod < 2 and b.lathe([(5.9 * s, y1 + .35), (5.4 * s, y1 + 1.3), (2.6 * s, y1 + 2.9), (.9 * s, y1 + 4.2)], 'snow', 12, tile=14, col=SNOW, **c)
    for j in range(6 if b.lod < 2 else 3):
        a = j * math.pi / 3 * (1 if b.lod < 2 else 2); b.key = 'lbar%d_%d' % (i, j); u, v = math.sin(a), math.cos(a); b.tube([(x + u * 4.6 * s, y0 + 2, z + v * 4.6 * s), (x + u * 5.0 * s, (y0 + y1) / 2 + 1, z + v * 5.0 * s), (x + u * 4.4 * s, y1, z + v * 4.4 * s)], .34 * s, 'metal', 4, tile=10, col=IRON)


def cask(b, key, x, z, y, r, h, n=22, col=OAK, lid=True):
    b.key = key; c = dict(cx=x, cz=z); t = np.linspace(0, 1, (9, 5, 3)[b.lod]); b.lathe([(r * (.84 + .16 * math.sin(v * math.pi)), y + h * v) for v in t], 'wood', n, hard=False, tile=max(8, r * 1.2), col=col, **c)
    b.key = key + 'L'; b.ringfloor(.05, r * .80, y + h - h * .045, 'wood', cx=x, cz=z, n=n, parts=2, tile=r * 1.2, col=OAK); b.key = key + 'R'; b.lathe([(r * .845, y + h - .02), (r * .79, y + h), (r * .78, y + h - h * .05)], 'wood', n, tile=10, col=DARK, **c)
    for i, v in enumerate((.10, .30, .70, .90) if b.lod < 2 else (.2, .8)):
        q = r * (.84 + .16 * math.sin(v * math.pi)); b.key = key + 'H%d' % i; b.lathe([(q + .02, y + h * v - h * .032), (q + .30, y + h * v), (q + .02, y + h * v + h * .032)], 'metal', n, tile=12, col=BRASS if col is OAK and r > 9 else IRON, **c)


# ————————————————————————— budowla —————————————————————————
def deck(b):
    f = DECK; b.key = 'deck'; m = (12, 6, 3)[b.lod]; X, Z = np.meshgrid(np.linspace(-HW, HW, m + 1), np.linspace(CZ + HL, CZ - HL, m + 1)); P = np.stack([X, 0 * X, Z], -1); b.grid(P, 'wood', uvs=(X / 46, Z / 46), N=up(P), col=OAK, var=.16)
    b.key = 'hull'; b.w = 1; rock(b, {**f, 'y': f['y'] - f['wall'], 'wall': .5}, 4, 'wood', cols=(OAK, (.50, .40, .46)), tile=46)
    for s, (p0, p1, n) in enumerate((((-HW, CZ + HL), (HW, CZ + HL), (0, 1)), ((HW, CZ + HL), (HW, CZ - HL), (1, 0)), ((HW, CZ - HL), (-HW, CZ - HL), (0, -1)), ((-HW, CZ - HL), (-HW, CZ + HL), (-1, 0)))):
        b.key = 'skirt%d' % s; panel(b, p0, p1, -f['wall'], 0, n); q = np.array([p0, p1], float); k = (13, 6, 3)[b.lod]
        for y, r in ((.0, 1.1), (-f['wall'], 1.5)):                                       # listwy
            e = seg_pts([q[0][0], y - r * .9, q[0][1]], [q[1][0], y - r * .9, q[1][1]], 3); b.key = 'mold%d_%d' % (s, y); b.tube(e, r, 'wood', 6, tile=22, col=DARK)
        r = np.random.default_rng(30 + s)
        for j in range(24):                                                               # sople pod burta
            if b.lod == 2 or (b.lod == 1 and j % 2):
                continue
            t = r.uniform(.03, .97); L = 3 + 13 * r.uniform() ** 2.2; p = q[0] + (q[1] - q[0]) * t; b.key = 'ice%d_%d' % (s, j); b.w = .5; b.lathe([(.05, -f['wall'] - 2 - L), (.42, -f['wall'] - 2 - L * .5), (.95, -f['wall'] - 1.6)], 'ice', 6, hard=False, cx=p[0], cz=p[1], tile=10, col=(.70, .86, 1)); b.w = 1
    for i, (x, z) in enumerate(((-HW, CZ + HL), (HW, CZ + HL), (HW, CZ - HL), (-HW, CZ - HL))):  # okucia naroznikow
        sx, sz = np.sign(x), np.sign(z - CZ); b.key = 'corner%d' % i; w = 13
        for y in (-3.2, -9.0):
            b.tube([(x - sx * w, y, z + sz * .5), (x + sx * .4, y, z + sz * .5), (x + sx * .5, y, z - sz * w)], 1.0, 'metal', 5, tile=12, col=BRASS, flat=1.0)
    # zaspa wokol lodowego kregu
    n = b.seg(96, 24); a = np.linspace(0, 2 * math.pi, n + 1); w = 1 + .5 * np.sin(a * 5 + 1) * np.sin(a * 3) + .2 * np.sin(a * 13); P = np.stack([np.stack([np.sin(a) * (r_ + e * w), y_ * (.6 + .4 * w), np.cos(a) * (r_ + e * w)], -1) for r_, e, y_ in ((97, 5, .01), (94, 3, .20), (91.5, 0, .30), (89.8, 0, 1.7), (87, 0, 2.6))]); P[:, -1] = P[:, 0]
    b.key = 'drift'; b.grid(P, 'snow', tile=26, wrap=True, col=SNOW, var=.05); outward(b, (0, -300, 0)); orient(b, (0, 1, 0))


def rails(b):
    for i, q in enumerate(S('rail')):
        side = q['hd'] > q['hw']; c = np.array([q['x'], q['z']]); L = q['hd'] if side else q['hw']; u = np.array([0, 1.]) if side else np.array([1., 0]); n = np.array([1., 0]) if side else np.array([0, 1.]); h = q['y1']; w = 1.5
        for s in (-1, 1):
            b.key = 'rl%d_%d' % (i, s); panel(b, c - u * L + n * s * w, c + u * L + n * s * w, .0, h - 1.0, n * s)
        b.key = 'rlc%d' % i; b.box((c[0], h - .75, c[1]), (2.2 if side else L + .6, .75, L + .6 if side else 2.2), 0, 'wood', rnd=.3, faces='YyXxZz', tile=24, col=DARK); k = max(4, int(L / (3, 6, 14)[b.lod])); e = seg_pts([*(c - u * L * .98)], [*(c + u * L * .98)], k); b.key = 'rls%d' % i; snowcap(b, np.stack([e[:, 0], np.full(k, h - .05), e[:, 1]], -1), 1.7, .75, i)
        for s in (-1, 1):                                                                 # slupki miedzy polami
            p = c + u * s * L; b.key = 'rlp%d_%d' % (i, s); b.box((p[0], h / 2, p[1]), (2.0, h / 2 + .05, 2.0), 0, 'wood', faces='XxZz', tile=24, col=DARK)
    # plecy: wygiety zaplecek z rama i trzema wielkimi rozetami
    q = S('back'); z = q[0]['z']; t = np.linspace(-1, 1, (33, 17, 9)[b.lod]); x = t * 109; top = 26 + 46 * np.clip(np.cos(np.clip(x / 100, -1, 1) * math.pi / 2), 0, 1) ** .8 - 1.5
    for s in (1, -1):
        b.key = 'back%d' % s; P = np.array([np.stack([x, top * v, 0 * x + z + 1.9 * s], -1) for v in (1, .5, 0)]); flat(b, P, (0, 0, s), 'wood', uvs=(P[..., 0] / 40, P[..., 1] / 40), col=(.92, .74, .62), var=.12)
    e = np.stack([x, top, 0 * x + z], -1); b.key = 'backF'; b.tube(e, 2.9, 'wood', 8, tile=26, col=RED); b.key = 'backS'; snowcap(b, e + [0, 2.2, 0], 2.6, 1.3, 3); b.key = 'backI'; b.tube(e * [.95, .88, 1] + [0, 0, 2.2], .8, 'metal', 6, tile=16, col=BRASS); b.key = 'backJ'; b.tube(e * [.95, .88, 1] + [0, 0, -2.2], .8, 'metal', 6, tile=16, col=BRASS)
    for j, (cx, cy, r) in enumerate(((-76, 22, 16), (76, 22, 16), (0, 46, 17), (-44, 16, 10), (44, 16, 10))):
        for s in (1, -1):
            n = b.seg(40, 12); a = np.linspace(0, 2 * math.pi, n + 1); b.key = 'ros%d_%d' % (j, s); P = np.array([np.stack([cx + np.sin(a) * r * g, cy + np.cos(a) * r * g, 0 * a + z + s * (2.4 + .5 * g)], -1) for g in (1, .5, .002)]); flat(b, P, (0, 0, s), 'carve', uvs=(.5 + .40 * (P[..., 0] - cx) / r, .5 - .40 * (P[..., 1] - cy) / r)); b.key = 'rosR%d_%d' % (j, s); b.tube(np.stack([cx + np.sin(a) * r, cy + np.cos(a) * r, 0 * a + z + s * 2.6], -1), 1.1, 'wood', 6, up=(0, 0, 1), tile=16, col=GREEN if j > 2 else CREAM)


def runners(b):
    x0, y0, R0 = RU['x'], RU['y'], RU['r']
    for s in (-1, 1):
        x = s * x0; b.key = 'run%d' % s; b.box((x, y0, 31), (4.4, 4.6, 159), 0, 'wood', faces='XxYy', tile=46, col=RED); b.key = 'runE%d' % s; b.ball((x, y0, -129), 5.6, 'metal', 14, tile=16, col=BRASS); b.key = 'shoe%d' % s
        an = np.linspace(-90, 235, (46, 23, 12)[b.lod]); q = R0 * (1 - .62 * np.clip((an - 20) / 200, 0, None) ** 1.1); a = an * RAD; cy = y0 + R0; yy = cy + q * np.sin(a); zz = 190 + q * np.cos(a); sh = np.clip((an - 100) / 135, 0, 1)
        P = np.stack([0 * a + x, yy, zz], -1); b.key = 'curl%d' % s; b.tube(P, 4.9 - 2.2 * np.clip((an + 90) / 308, 0, 1), 'wood', 10, up=(1, 0, 0), tile=34, col=RED)
        g = np.stack([0 * a + x, cy + (q + 4.4 - 2 * sh) * np.sin(a), 190 + (q + 4.4 - 2 * sh) * np.cos(a)], -1); g = np.concatenate([[[x, y0 - 5.0, -128], [x, y0 - 5.0, 30]], g]); b.key = 'shoe%d' % s; b.tube(g, 1.5, 'metal', 6, up=(1, 0, 0), tile=20, col=IRON); b.key = 'eye%d' % s; b.ball(P[-1], 5.2, 'metal', 14, tile=14, col=BRASS)
        for j in range(5 if b.lod < 2 else 0):                                            # kolka i okucia na zawinieciu
            i = int((j + .7) / 5.6 * len(P)); b.key = 'ring%d_%d' % (s, j); d = P[min(i + 1, len(P) - 1)] - P[i - 1]; d /= np.linalg.norm(d); v = np.linspace(0, 2 * math.pi, 13 if b.lod == 0 else 8); nrm = np.cross((1, 0, 0), d); b.tube(P[i] + np.stack([np.cos(v)] * 3, -1) * [5.0, 0, 0] + np.sin(v)[:, None] * nrm * 5.0, .8, 'metal', 5, up=d, tile=10, col=BRASS)
        for j, z in enumerate((-86, -10, 66, 142)):                                       # wsporniki i esownice
            b.key = 'strut%d_%d' % (s, j); u = np.linspace(0, 1, (9, 5, 3)[b.lod]); b.tube(np.stack([s * (124 - 9 * np.sin(u * math.pi) * .6 - 7 * u), y0 + 3 + (-6 - y0 - 3) * u, 0 * u + z], -1), 2.6 + 1.2 * np.cos(u * 2 * math.pi) ** 2, 'wood', 8, up=(0, 0, 1), tile=26, col=DARK)
            for e in (-1, 1):
                if b.lod == 2:
                    continue
                v = np.linspace(0, 1, 18 if b.lod == 0 else 8); an2 = v * 1.35 * 2 * math.pi; rr = 13 * (1 - .82 * v); b.key = 'scr%d_%d_%d' % (s, j, e); b.tube(np.stack([0 * v + s * 122, y0 + 20 - np.cos(an2) * rr, z + e * (17 - np.sin(an2) * rr * 1.0 - 2)], -1), 1.5 - .8 * v, 'wood', 6, up=(1, 0, 0), tile=20, col=GREEN)


def shaft(b):
    """dyszel: trzy platformy, schody miedzy zerdziami, luk z dzwonem."""
    for i, k in enumerate(('alioth', 'mizar', 'alkaid')):
        f = FL[k]; b.key = k; top_of(b, f, 'wood', OAK, 46, 3); b.key = k + 'U'; rock(b, {**f, 'y': f['y'] - f['wall'], 'wall': .5}, 7 + i, 'wood', cols=(OAK, (.5, .42, .5)), tile=40); c = corners(f); ctr = np.array([f['x'], f['z']])
        for j in range(len(c) - 1):
            n = (c[j] + c[j + 1]) / 2 - ctr; n /= np.linalg.norm(n); b.key = '%sP%d' % (k, j); panel(b, c[j], c[j + 1], f['y'] - f['wall'], f['y'], n)
        for y, r, col in ((-.9, 1.0, DARK), (-f['wall'], 1.3, RED)):
            e = ctr + (outline(f, 2 if b.lod == 0 else 1) - ctr) * 1.004; b.key = '%sM%d' % (k, y); b.tube(np.stack([e[:, 0], np.full(len(e), f['y'] + y), e[:, 1]], -1), r, 'wood', 6, tile=22, col=col)
        r_ = np.mean(f['R']) * .62; b.key = k + 'S'; an = np.arange(17) * math.pi / 8; rr = np.where(np.arange(17) % 2, r_ * .38, r_); P = np.array([np.stack([f['x'] + np.sin(an) * rr * g, 0 * an + f['y'] + .06, f['z'] + np.cos(an) * rr * g], -1) for g in (1, .002)]); flat(b, P, (0, 1, 0), 'metal', col=BRASS, tile=16)
    for i, k in enumerate(('st1', 'st2', 'st3')):
        f, lip = FL[k], FL[k + 'Lip']; a, c = np.array(f['a']), np.array(f['b']); L = np.linalg.norm(c - a); u = (c - a) / L; v = np.array([u[1], -u[0]]); yaw = math.atan2(*u) / RAD; n = f['n']; d = L / n; h = (f['y1'] - f['y0']) / n; W = f['w']
        for j in range(n):
            y = f['y0'] + (j + 1) * h; p = a + u * (j + .5) * d; b.key = '%s_%d' % (k, j); b.box((p[0], y - .9, p[1]), (W + .4, .9, d / 2 + .3), yaw, 'wood', rnd=.2, faces='YZzy', tile=30, col=OAK if j % 2 else (.90, .80, .72))
        q = (np.array(lip['a']) + np.array(lip['b'])) / 2; b.key = k + 'L'; b.box((q[0], lip['y'] - .55, q[1]), (W + .4, .56, np.linalg.norm(np.array(lip['b']) - np.array(lip['a'])) / 2), yaw, 'wood', faces='YZzXx', tile=30, col=OAK)
        for s in (-1, 1):                                                                 # zerdzie dyszla
            o = v * s * (W + 1.6); p0, p1 = a - u * 7 + o, c + u * 2 + o; b.key = '%sB%d' % (k, s); m = (7, 4, 3)[b.lod]; t = np.linspace(0, 1, m); sl = (f['y1'] - f['y0']) / L; e = p0 + (p1 - p0) * t[:, None]; yy = f['y0'] + sl * (t * (L + 9) - 7) - .9; b.tube(np.stack([e[:, 0], yy, e[:, 1]], -1), 1.9, 'wood', 8, tile=30, col=RED)
            for g in (0, -1):
                b.key = '%sK%d_%d' % (k, s, g); b.ball((e[g][0], yy[g], e[g][1]), 2.5, 'metal', 10, tile=12, col=BRASS)
    A = D['duga']; b.push(move(A['x'], A['y'], A['z']) @ rot((0, 1, 0), A['yaw'])); t = np.linspace(0, math.pi, (25, 13, 7)[b.lod]); w = A['w']
    P = np.concatenate([[[w, -.2, 0], [w, 10, 0]], np.stack([np.cos(t) * w, 20 + np.sin(t) * 16, 0 * t], -1), [[-w, 10, 0], [-w, -.2, 0]]]); b.key = 'duga'; b.tube(P, 1.75, 'wood', 9, up=(0, 0, 1), tile=26, col=RED)
    for i, (r, col) in enumerate(((1.25, CREAM), (1.25, GREEN))):
        b.key = 'dugaS%d' % i; b.tube(np.stack([np.cos(t) * (w + (.9, -.9)[i]), 20 + np.sin(t) * (16 + (.9, -.9)[i]), 0 * t], -1), r, 'wood', 7, up=(0, 0, 1), tile=20, col=col)
    for i in range(9 if b.lod < 2 else 0):
        a = (i + .5) / 9 * math.pi; b.key = 'dugaB%d' % i; b.ball((math.cos(a) * w, 20 + math.sin(a) * 16, 1.9), .7, 'metal', 7, tile=8, col=BRASS); b.key = 'dugaC%d' % i; b.ball((math.cos(a) * w, 20 + math.sin(a) * 16, -1.9), .7, 'metal', 7, tile=8, col=BRASS)
    b.key = 'dugaN'; snowcap(b, np.stack([np.cos(t[len(t) // 4:-(len(t) // 4)]) * w, 21.8 + np.sin(t[len(t) // 4:-(len(t) // 4)]) * 16, 0 * t[len(t) // 4:-(len(t) // 4)]], -1), 1.7, .9, 5); b.pop()


def cargo(b):
    q = S('barrel')[0]; x, z, r, h = q['x'], q['z'], q['r'], q['y1']; cask(b, 'honey', x, z, 0, r, h, 30); a = math.atan2(-60 - x, 150 - z)                    # kran ku schodom
    u = np.array([math.sin(a), math.cos(a)]); P = lambda d, y: (x + u[0] * d, y, z + u[1] * d); b.key = 'tap'; b.tube([P(r * .9, 6.4), P(r + 1.6, 6.4), P(r + 3.0, 6.0)], [1.1, 1.0, .8], 'metal', 8, tile=10, col=BRASS, cap=True); b.key = 'tapH'; b.tube([P(r + 1.7, 7), P(r + 1.7, 8.4), P(r + 1.7, 9.8)], [.5, .4, .9], 'wood', 6, tile=8, col=RED)
    n = b.seg(40, 12); t = np.linspace(0, 2 * math.pi, n + 1); b.key = 'lidR'; g = np.array([np.stack([x + np.sin(t) * 6.2 * k, 0 * t + h - h * .045 + .12, z + np.cos(t) * 6.2 * k], -1) for k in (1, .002)]); flat(b, g, (0, 1, 0), 'carve', uvs=(.5 + .4 * (g[..., 0] - x) / 6.2, .5 + .4 * (g[..., 2] - z) / 6.2))
    for i, o in enumerate(S('cask')):
        if i < 2:
            cask(b, 'cask%d' % i, o['x'], o['z'], o['y0'], o['r'], o['y1'] - o['y0'], 18, col=(.86, .74, .62)); b.key = 'caskS%d' % i; b.lathe([(o['r'] * .80, o['y1'] - .4), (o['r'] * .6, o['y1'] + .3), (.05, o['y1'] + .7)], 'snow', 14, hard=False, cx=o['x'], cz=o['z'], tile=14, col=SNOW)
        else:                                                                             # worki z owsem na zime
            for j, (dx, dz, y, w) in enumerate(((-2.6, 2, 0, 4.6), (2.8, 1.4, 0, 4.4), (.2, -3, 0, 4.4), (.2, .6, 5.2, 4.0))):
                b.key = 'sack%d' % j; b.ball((o['x'] + dx, y + 2.7, o['z'] + dz), w, 'wood', 14, sq=.68, disp=.10, seed=j, tile=60, col=(1, .90, .70)); b.key = 'sackN%d' % j; b.tube([(o['x'] + dx, y + 5.0, o['z'] + dz), (o['x'] + dx + .4, y + 6.0, o['z'] + dz), (o['x'] + dx + 1.1, y + 6.9, o['z'] + dz + .4)], [1.1, .6, 1.3], 'wood', 7, tile=30, col=(1, .90, .70))
    for i, o in enumerate(S('crate')):
        y0, y1 = o['y0'], o['y1']; c = (o['x'], (y0 + y1) / 2, o['z']); b.key = 'crate%d' % i; b.box(c, (o['hw'] - .5, (y1 - y0) / 2 - .1, o['hd'] - .5), o['yaw'], 'wood', faces='XxZzY', tile=18, col=(.86, .72, .58)); b.push(move(o['x'], y0, o['z']) @ rot((0, 1, 0), o['yaw']))
        for j, (sx, sz) in enumerate(((1, 1), (1, -1), (-1, 1), (-1, -1))):
            b.key = 'crateP%d_%d' % (i, j); b.box((sx * (o['hw'] - .6), (y1 - y0) / 2, sz * (o['hd'] - .6)), (.9, (y1 - y0) / 2, .9), 0, 'wood', faces='XxZzY', tile=18, col=RED)
        for j, y in enumerate((1.0, y1 - y0 - 1.0)):
            b.key = 'crateB%d_%d' % (i, j); b.box((0, y, 0), (o['hw'], .8, o['hd']), 0, 'wood', faces='XxZzYy', tile=18, col=DARK)
        b.pop()
        if i < 2:                                                                         # zlozony welniak w pasy
            b.key = 'rug%d' % i; b.box((o['x'], y1 + .9, o['z']), (o['hw'] * .8, .9, o['hd'] * .7), o['yaw'] + 7, 'carve', rnd=.4, tile=9, col=(1, .95, .9))
    r = np.random.default_rng(8)                                                          # laty sniegu na deskach i platformach
    for i, (x, z, y, w) in enumerate(((-88, 150, 0, 13), (20, 160, 0, 12), (104, 66, 0, 9), (-104, 40, 0, 8), (100, -76, 0, 11), (-96, -72, 0, 13), (-22, 352, -21, 9), (-18, 392, -21, 13), (-112, 290, -14, 8), (-46, 224, -7, 8))):
        n = b.seg(26, 9); a = np.linspace(0, 2 * math.pi, n + 1); k = 1 + .22 * np.sin(a * 2 + i) + .16 * np.sin(a * 5 + i * 2) + .07 * np.sin(a * 11); k[-1] = k[0]; g = np.array([np.stack([x + np.sin(a) * w * s * k, 0 * a + y + hh, z + np.cos(a) * w * .8 * s * k], -1) for s, hh in ((1, .02), (.86, .22), (.5, .38), (.002, .42))]); b.key = 'patch%d' % i; b.grid(g, 'snow', wrap=True, tile=22, col=SNOW, var=.05); outward(b, (x, y - 300, z)); orient(b, (0, 1, 0))


def build(lod, rects):
    b = Mesh(lod, rects); deck(b); rails(b); runners(b); shaft(b); cargo(b)
    for i, q in enumerate(D['lanterns']):
        lantern(b, i, q)
    return b


def mech():
    out = {}; m = Mesh(0); m.key = 'bell'; out['bell'] = m                                  # dzwon pod dugą, zawias w y = 0
    m.lathe([(3.4, -7.0), (3.5, -6.6), (2.6, -5.0), (2.1, -3.0), (1.6, -1.8), (.4, -1.3), (.05, -1.2)], 'metal', 24, hard=False, tile=14, col=BRASS); m.lathe([(.05, -2.0), (1.9, -3.2), (2.3, -5.0), (3.2, -6.7), (3.4, -7.0)], 'metal', 24, hard=False, tile=14, col=(.5, .36, .2)); m.tube([(0, .2, 0), (0, -.6, 0), (0, -1.4, 0)], .4, 'metal', 6, tile=8, col=IRON); m.tube([(0, -1.6, 0), (0, -5, 0), (0, -6.6, 0)], .25, 'metal', 5, tile=8, col=IRON); m.ball((0, -7.2, 0), .9, 'metal', 10, tile=8, col=IRON)
    m = Mesh(0); m.key = 'flame'; out['flame'] = m                                          # szklana kula latarni
    m.ball((0, 0, 0), 3.4, 'glow', 14, sq=1.15, col=(1, 1, 1), var=0)
    return out


def textures():
    tex_plank(); tex_carve(); tex_metal(); tex_snow()


run('ursa', D, ('wood', 'carve', 'metal', 'snow', 'ice', 'lamp', 'glow'), build, mech, textures, ('assets/living/b_ursa.glb', 104, 200), dist=60)
