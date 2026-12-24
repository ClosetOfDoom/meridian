# Sanktuarium Regulusa ("Arena Ostrzy"): grzywa z trzynastu ostrzy, arena z trybunami, piaskowiec, zelazo i braz, posag ojca (Blender 5.2, bez platnych uslug).
#   sh tools/assets/sanct-build.sh leo KATALOG_ROBOCZY [--no-bake] [--tex] [--spp 256]
# Uklad czytany z motion/sanctuaries/leo.js, wiec siatka zgadza sie z fizyka gry. Posag to uproszczona siatka assets/living/b_leo.glb.
import sys, os, math
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_sanct_run import *
import bpy
D = layout_of('leo')
S = lambda k: [q for q in D['solids'] if q['k'] == k]
FL = {f['id']: f for f in D['floors']}
AR = FL['arena']; Y0 = AR['y']; HUB = D['hub']
ROCK = (1, 1, 1); PALE = (1, .97, .92); IRON = (.40, .37, .40); BRONZE = (1, .66, .34); HONED = (.72, .66, .64)


# ————————————————————————— tekstury —————————————————————————
def ramp(t, cs):
    """barwa z listy kolorow rozlozonych rowno na 0..1."""
    cs = np.asarray(cs, float); t = np.clip(t, 0, 1) * (len(cs) - 1); i = np.minimum(t.astype(int), len(cs) - 2); f = (t - i)[..., None]
    return cs[i] * (1 - f) + cs[i + 1] * f


def tex_rock(n=1024):
    """warstwy piaskowca: poziome pasma (os v), wyplukane szczeliny, drobne ziarno."""
    yy = np.arange(n)[:, None] / n + .010 * tnoise(n, 2.0, 1) + .003 * tnoise(n, 1.2, 2)
    r = np.random.default_rng(4); b = np.zeros((n, n)); g = np.zeros((n, n))
    for k, a in ((3, .5), (7, .42), (13, .32), (29, .24), (61, .15)):
        b += a * np.sin(2 * math.pi * (k * yy + r.uniform()))
    for k, w in ((5, .10), (11, .12), (23, .10)):
        p = (k * yy + r.uniform()) % 1; g = np.maximum(g, np.exp(-((p - .5) / w) ** 2) * np.clip(.55 + .5 * tnoise(n, 1.8, 10 + k), 0, 1) * (.5 if k == 23 else 1))
    fine = tnoise(n, .7, 3); mid = tnoise(n, 1.4, 5)
    c = ramp(.5 + .34 * b + .06 * mid, [(.235, .085, .055), (.41, .165, .085), (.56, .27, .13), (.66, .39, .20), (.76, .53, .31)])
    c = c * (1 + .045 * fine)[..., None] * (1 - .55 * g)[..., None]
    png(OUT + '/tex_rock.png', c); png(OUT + '/tex_rock_n.png', normal_map(1.1 * b + .35 * mid + .04 * fine - 2.4 * g, .55))


def tex_block(n=1024):
    """ciosy piaskowca: 4 rzedy, spoiny, wykruszone krawedzie, nawiany pyl."""
    r = np.random.default_rng(7); q = n // 4; h = np.zeros((n, n)); t = np.zeros((n, n)); w = tnoise(n, 1.4, 21)
    xx = np.arange(n)[None] * np.ones((n, 1)); yy = np.arange(n)[:, None] * np.ones((1, n))
    for i in range(4):
        s = slice(i * q, (i + 1) * q); cut = np.sort((np.arange(3) * n / 3 + r.uniform(-50, 50, 3) + i * 170) % n)
        d = np.min([np.abs((xx[s] - c + n / 2) % n - n / 2) for c in cut], 0); v = yy[s] - i * q
        e = np.minimum(d, np.minimum(v, q - v)) + 2.6 * w[s]; tv = r.uniform(-1, 1, 3); tv = np.append(tv, tv[0])
        h[s] = np.clip(e / 7, 0, 1); t[s] = tv[np.searchsorted(cut, xx[s][0])][None]
    fine, mid = tnoise(n, .7, 22), tnoise(n, 1.7, 23); pit = np.clip(tnoise(n, 1.0, 24) - 1.5, 0, 1)
    c = ramp(.55 + .14 * t + .10 * mid, [(.40, .22, .12), (.58, .36, .20), (.70, .48, .29), (.80, .61, .41)])
    c = c * (1 + .035 * fine - .35 * pit)[..., None] * (.52 + .48 * h)[..., None]
    png(OUT + '/tex_block.png', c); png(OUT + '/tex_block_n.png', normal_map(2.2 * h + .30 * mid + .045 * fine - 1.2 * pit + .25 * t, .55))


def tex_sand(n=512):
    yy, xx = np.mgrid[0:n, 0:n] / n * 2 * math.pi
    p = yy * 9 + 1.5 * np.sin(xx * 2) + .9 * tnoise(n, 2.2, 31); s = (np.sin(p) * .5 + .5) ** 1.6
    h = 1.0 * s * np.clip(.8 + .4 * tnoise(n, 2, 32), .2, 1.4) + .3 * tnoise(n, 1.3, 33) + .12 * tnoise(n, .3, 34)
    png(OUT + '/tex_sand_n.png', normal_map(h, .40))


def tex_metal(n=512):
    """kute zelazo i braz: slady mlota, przetarcia, plamy; barwe daje kolor wierzcholkow."""
    r = np.random.default_rng(9); yy, xx = np.mgrid[0:n, 0:n].astype(np.float32); h = np.zeros((n, n), np.float32)
    for px, py, s in np.c_[r.uniform(0, n, (420, 2)), r.uniform(10, 24, 420)]:
        dx = np.abs(xx - px); dy = np.abs(yy - py); d = np.hypot(np.minimum(dx, n - dx), np.minimum(dy, n - dy)) / s
        h = np.minimum(h, -(1 - np.minimum(d, 1) ** 2) * .8)
    a, f, pat = tnoise(n, 1.7, 41), tnoise(n, .7, 42), np.clip(tnoise(n, 1.8, 43) * .5 - .1, 0, 1)
    scr = np.clip(tnoise(n, 1.2, 44, lo=3) - 1.6, 0, 1)
    c = np.array([.66, .64, .62]) * (1 + .10 * a + .05 * f + .25 * h)[..., None]
    c = c * (1 - .42 * pat[..., None]) + np.array([.24, .30, .26]) * .42 * pat[..., None] + .2 * scr[..., None]
    png(OUT + '/tex_metal.png', c); png(OUT + '/tex_metal_n.png', normal_map(1.6 * h + .2 * a + .08 * f, .5))


# ————————————————————————— narzedzia —————————————————————————
def orient(b, n):
    """obieg ostatniej siatki zgodny z normalna n (srednia po czworokatach)."""
    P, F = b.P[-1], b.F[-1] - (b.n - len(b.P[-1])); v = np.cross(P[F[:, 2]] - P[F[:, 0]], P[F[:, 3]] - P[F[:, 1]]).sum(0)
    if v @ (b.T[-1][:3, :3] @ np.asarray(n, float)) < 0:
        b.F[-1] = b.F[-1][:, ::-1]


def flat(b, P, n, mat, **k):
    """plaska siatka o podanej normalnej."""
    P = np.asarray(P, float); n = np.asarray(n, float); b.grid(P, mat, N=np.tile(n / np.linalg.norm(n), P.shape[:2] + (1,)), **k); orient(b, n)


def cap(b, pts, n, mat, **k):
    """plaska scianka z wieloboku (wachlarz od srodka)."""
    p = np.asarray(pts, float); p = np.concatenate([p, p[:1]]); flat(b, [p, np.tile(p[:-1].mean(0), (len(p), 1))], n, mat, **k)


def ring_of(f):
    """disc jako wielokat, zeby skala pod nim liczyla sie jak pod kra."""
    return f if 'R' in f else {**f, 'R': [f['r']] * 36}


def mesa(b, f, seed, wall=True):
    """skala pod podloga: pionowe urwisko z polkami warstw i zwezajacy sie spod, obrys jak bryla kolizji (ROCK)."""
    f = ring_of(f); q = outline(f, max(1, (60, 36, 20)[b.lod] // len(f['R']))); c = np.array([f['x'], f['z']]); n = len(q) - 1
    y, W, H = f['y'], f['wall'], f['deep']; a = np.arange(n + 1) / n * 2 * math.pi; rows = [(1, y)] if wall else []
    m = (7, 4, 2)[b.lod]
    if wall:
        for i in range(1, m + 1):
            rows.append((1.0 - .010 * (i % 2) - .004 * i, y - W * i / m))
    K = (22, 11, 6)[b.lod]
    for i, t in enumerate(np.linspace(0, 1, K + 1)):
        if i or not wall:
            rows.append((max(.004, (1 - t ** 1.55) ** .8 if t < 1 else .004), y - W - H * t))
    P = []
    for i, (s, yy) in enumerate(rows):
        k = np.clip((y - W * .5 - yy) / (H * .3), 0, 1) if wall else np.clip((y - W - yy) / (H * .2), 0, 1)
        d = np.stack([np.sin(a), np.cos(a), np.full(n + 1, yy * .012)], -1)
        led = .030 * math.sin(yy * .55 + seed) + .022 * math.sin(yy * 1.31 + seed * 2)                   # polki twardszych warstw
        j = 1 + k * (.15 * noise3(d * 2.6 + seed, 1, seed) + .07 * noise3(d * 8 + seed, 1, seed + 1) + led) + (.012 * noise3(d * 9 + seed, 1, seed + 3) - .012 if i and wall else 0)
        p = c + (q - c) * (s * j * np.ones(n + 1))[:, None]; p[-1] = p[0]
        P.append(np.stack([p[:, 0], np.full(n + 1, yy), p[:, 1]], -1))
    P = np.array(P); L = 2 * math.pi * float(np.mean(f['R'])); rep = max(1, round(L / 110))
    b.w = .32
    b.grid(P, 'rock', uvs=(np.tile(np.arange(n + 1) / n * rep, (len(P), 1)), P[..., 1] / 58), wrap=True, flip=True, col=ROCK, var=.14, dirt=(y - W - H, y - W - H * .15, (.78, .62, .66)))
    b.w = 1


def hoodoo(b, x, z, y, r, h, seed, n=16, tile=52, top=.62):
    """wyplukany slup skalny: szyje i kapelusze w miekkich warstwach."""
    m = b.seg(n, 7); k = (12, 7, 4)[b.lod]; a = np.linspace(0, 2 * math.pi, m + 1); P = []
    for i in range(k + 1):
        t = i / k; s = (1.06 - (1.06 - top) * t ** 1.5) * (1 + .09 * math.sin(t * 13 + seed) * (.3 + t)); d = np.stack([np.sin(a), np.cos(a), np.full(m + 1, t * h * .05)], -1)
        j = 1 + .13 * noise3(d * 1.9 + seed, 1, seed) + .05 * noise3(d * 5 + seed, 1, seed + 1); j[-1] = j[0]
        P.append(np.stack([x + np.sin(a) * r * s * j, np.full(m + 1, y - 3 + (h + 3) * t), z + np.cos(a) * r * s * j], -1))
    c = P[-1]; o = c.mean(0); P += [o + (c - o) * [.72, 1, .72] + [0, h * .045, 0], o + (c - o) * [.01, 1, .01] + [0, h * .06, 0]]
    P = np.array(P); b.grid(P, 'rock', uvs=(np.tile(np.linspace(0, max(1, round(6.3 * r / tile)), m + 1), (len(P), 1)), P[..., 1] / tile + seed * .13), wrap=True, col=ROCK, var=.16, dirt=(y - 2, y + h * .35, (.72, .62, .60)))


def sword(b, s0, s1, full, w, taper, seed, t=3.4, cut0=0, cut1=0, col=IRON, gr=.72):
    """glownia wzdluz +Y (od s0 do s1), szeroka w X: plaska, z zeszlifowanymi krawedziami i zbroczem; cut: skos ciecia."""
    ks = sorted({*np.linspace(s0, s1, (10, 6, 3)[b.lod]), *[v for v in (full * taper,) if s0 < v < s1]}); r = np.random.default_rng(seed); G = []
    for i, s in enumerate(ks):
        f = min(1, max(.004, (full - s) / (full * (1 - taper)))) ** .8; q = w * f * (1 + (r.uniform(-.035, .015) if 0 < i < len(ks) - 1 else 0)); d = t * (.12 + .88 * min(1, f * 1.6))
        k = cut0 if i == 0 else cut1 if i == len(ks) - 1 else 0
        G.append([[e * q, s + k * e * q, v * d] for e, v in ((1, 0), (.63, 1), (.13, 1), (.13, gr), (-.13, gr), (-.13, 1), (-.63, 1), (-1, 0), (-.63, -1), (-.13, -1), (-.13, -gr), (.13, -gr), (.13, -1), (.63, -1), (1, 0))])
    G = np.array(G)                                                       # (wiersze, 15 punktow obwodu)
    out = {0: (.4, 0, 1), 6: (-.4, 0, 1), 7: (-.4, 0, -1), 13: (.4, 0, -1), 2: (-1, 0, 0), 11: (-1, 0, 0), 4: (1, 0, 0), 9: (1, 0, 0)}
    for j in range(14):
        if b.lod and j in (2, 4, 9, 11):
            continue
        n = out.get(j, (0, 0, 1 if j < 7 else -1))
        flat(b, G[:, j:j + 2], n, 'metal', uvs=(G[:, j:j + 2, 0] / 26 + .3 * (j > 6), G[:, j:j + 2, 1] / 26), col=HONED if j in (0, 6, 7, 13) else np.array(col) * (.5 if j in (3, 10) else 1), var=.14)


def blade_frame(q):
    return move(HUB['x'], HUB['y'], HUB['z']) @ rot((1, 0, 0), -HUB['tilt']) @ move(0, 0, q['z']) @ rot((0, 0, 1), -q['th'])


def fallen_frame():
    """zwalone ostrze: os +Y wzdluz mostu, plaskim bokiem do gory; punkt s = r1 lezy na poczatku mostu."""
    f = FL['blade']; a, c = np.array(f['a']), np.array(f['b']); u = (c - a) / np.linalg.norm(c - a); q = next(x for x in D['blades'] if x['cut'])
    M = np.eye(4); M[:3, 0] = (-u[1], 0, u[0]); M[:3, 1] = (u[0], 0, u[1]); M[:3, 2] = np.cross(M[:3, 0], M[:3, 1])
    return move(a[0], f['y'] - 3.4, a[1]) @ M @ move(0, -q['r1'], 0), q


STAT = {}


def statue_data():
    """uproszczona siatka lwa z gry na poziom szczegolow: (wierzcholki, normalne, uv, trojkaty); stopy na 0, pysk ku +Z, wysokosc 1."""
    if STAT:
        return STAT
    old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '../../assets/living/b_leo.glb')); new = [o for o in bpy.data.objects if o not in old]
    ob = max((o for o in new if o.type == 'MESH'), key=lambda o: len(o.data.vertices)); M = np.array(ob.matrix_world); me = ob.data
    for lod, target in enumerate((5200, 1700, 520)):
        o = bpy.data.objects.new('stat', me.copy()); bpy.context.scene.collection.objects.link(o)
        bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
        w = o.modifiers.new('w', 'WELD'); w.merge_threshold = .002; bpy.ops.object.modifier_apply(modifier='w')
        d = o.modifiers.new('d', 'DECIMATE'); d.ratio = target / len(o.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=.004); bpy.ops.object.mode_set(mode='OBJECT')
        m = o.data; m.calc_loop_triangles(); T = np.array([t.loops[:] for t in m.loop_triangles]); lv = np.array([l.vertex_index for l in m.loops]); V = np.array([v.co[:] for v in m.vertices]); V = V @ M[:3, :3].T + M[:3, 3]
        V = np.stack([V[:, 0], V[:, 2], -V[:, 1]], -1); V[:, [0, 2]] -= (V[:, [0, 2]].min(0) + V[:, [0, 2]].max(0)) / 2; V[:, 1] -= V[:, 1].min(); V /= V[:, 1].max()
        N = np.zeros_like(V); F = lv[T]; fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
        for i in range(3):
            np.add.at(N, F[:, i], fn)
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        uv = np.array([q.uv[:] for q in m.uv_layers.active.data]); U, inv = np.unique(np.round(np.concatenate([V[lv], N[lv], uv], 1), 5), axis=0, return_inverse=True)
        STAT[lod] = (U[:, :3], U[:, 3:6], U[:, 6:8], inv.reshape(-1)[T]); bpy.data.objects.remove(o); print('posag', lod, len(T), 'dl', np.ptp(V[:, 2]).round(2), 'szer', np.ptp(V[:, 0]).round(2))
    for o in new:
        bpy.data.objects.remove(o)
    return STAT


def statue_frame():
    q = S('statue')[0]; h = q['y1'] - q['y0']
    return move(q['x'], q['y0'], q['z']) @ rot((0, 1, 0), -90) @ np.diag([h, h, h, 1.])


SCAR = (np.array([.0, .60, .16]), np.array([.35, .82, -.45]))                # punkt i normalna plaszczyzny ciecia na posagu


# ————————————————————————— budowla —————————————————————————
def arena(b):
    y = Y0; b.push(move(AR['x'], 0, AR['z']))
    n = b.seg(72, 20); a = np.linspace(0, 2 * math.pi, n + 1); r = np.linspace(1, .002, (12, 6, 3)[b.lod] + 1)[:, None] * 85.6
    X, Z = r * np.sin(a), r * np.cos(a); h = .16 + .16 * noise3(np.stack([X, 0 * X, Z], -1), .06, 4); h[:, -1] = h[:, 0]
    P = np.stack([X, y + h, Z], -1)
    b.key = 'sand'; b.grid(P, 'sand', uvs=(X / 34, Z / 34), N=up(P), col=(1, 1, 1), var=.10, w=1.1)
    b.key = 'arenaRim'; b.ringfloor(85, 112, y, 'block', n=96, parts=6, tile=34)
    b.key = 'duel'                                                          # krag wyzwania: braz w piasku
    for r0, r1 in ((40, 41.4), (44, 44.6)):
        b.ringfloor(r0, r1, y + .52, 'metal', n=84, col=BRONZE, tile=20, w=.5)
    for i in range(24):
        if b.lod < 2 and i % 3:
            b.key = 'dt%d' % i; b.push(rot((0, 1, 0), i * 15)); flat(b, [[[-.5, y + .5, 44], [.5, y + .5, 44]], [[-.5, y + .5, 41.4], [.5, y + .5, 41.4]]], (0, 1, 0), 'metal', col=BRONZE, tile=20, w=.5); b.pop()
    for i, q in enumerate(S('seat')):                                       # trybuny
        t = (q['y1'] - y) / 2.8; r0, r1, y1 = q['r'] - q['hw'], q['r'] + q['hw'], q['y1']; b.key = 'seat%d' % i
        b.lathe([(r1 + .05, y1), (r0 + .35, y1), (r0, y1 - .35), (r0, y1 - 2.8 - (.4 if t < 1.5 else 0))], 'block', 110, q['a0'], q['a1'], col=PALE, tile=24, disp=lambda P, s: P + np.stack([0 * P[..., 0], .13 * noise3(P, .25, i), 0 * P[..., 0]], -1))
        b.key = 'seatE%d' % i
        for a_, s in ((q['a0'], -1), (q['a1'], 1)):
            sn, cs = math.sin(a_ * RAD), math.cos(a_ * RAD); cap(b, [(sn * R_, Y_, cs * R_) for R_, Y_ in ((r0, y), (r1, y), (r1, y1), (r0, y1))], (s * cs, 0, -s * sn), 'block', col=PALE, tile=24)
    for i, q in enumerate(S('rail')):
        r0, r1, y1 = q['r'] - q['hw'], q['r'] + q['hw'], q['y1']; b.key = 'rail%d' % i
        b.lathe([(r1 + .6, y - .5), (r1 + .6, y1 - 2.6), (r1 + 1.6, y1 - 2), (r1 + 1.6, y1), (r0 - .8, y1), (r0 - .8, y1 - 1.6), (r0, y1 - 2), (r0, y + 10)], 'block', 120, q['a0'], q['a1'], col=PALE, tile=24)
        b.key = 'railE%d' % i
        for a_ in (q['a0'], q['a1']):
            px, pz = math.sin(a_ * RAD) * 110.8, math.cos(a_ * RAD) * 110.8
            b.box((px, (y + y1 + 5) / 2, pz), (3.4, (y1 + 5 - y) / 2, 3.4), a_, 'block', rnd=.4, col=PALE, tile=24); b.lathe([(4.6, y1 + 5), (4.6, y1 + 6), (.05, y1 + 11)], 'metal', 4, cx=px, cz=pz, col=BRONZE, tile=12)
        for k, a_ in enumerate(np.arange(q['a0'] + 8, q['a1'] - 5, 11.5)):   # tarcze pokonanych na murze
            b.key = 'shield%d_%d' % (i, k); b.push(rot((0, 1, 0), a_) @ move(0, y1 - 6.2, r0 - .3) @ rot((1, 0, 0), -90))
            b.lathe([(3.9, 0), (4.1, .5), (3.5, .75), (3.2, .6), (1.3, 1.25), (1.1, 1.7), (.05, 2.0)], 'metal', 18, hard=False, col=(BRONZE, (.85, .50, .30), (.62, .52, .44))[k % 3], tile=9); b.pop()
    # mur zewnetrzny: arkady
    bot = Y0 - AR['wall']; N = 44; R0 = 112.6
    b.key = 'ledge'; b.lathe([(R0, y - 2.4), (114.6, y - 1.4), (114.6, y + .9), (112, y + 1.2)], 'block', 88, col=PALE, tile=24)
    b.key = 'low'; b.lathe([(107, bot - 2.5), (115, bot - 1.5), (115, bot + 2), (R0, bot + 3)], 'block', 88, col=PALE, tile=24)
    ya, yb = bot + 3, y - 2.2; hw = math.pi * R0 / N; aw = hw * .56; spring = yb - 3.0 - aw; dep = 3.6; bow = lambda x: math.sqrt(R0 * R0 - x * x)
    K = (12, 8, 4)[b.lod]; v = np.linspace(0, math.pi, K + 1); q4 = math.pi / 4
    def outer(v):
        if v <= q4 + 1e-6:
            return hw, spring + (yb - spring) * v / q4
        if v >= 3 * q4 - 1e-6:
            return -hw, yb - (yb - spring) * (v - 3 * q4) / q4
        return hw * math.cos(v) / math.cos(q4), yb
    e = [(aw, ya)] + [(aw * math.cos(t), spring + aw * math.sin(t)) for t in v] + [(-aw, ya)]; o = [(hw, ya)] + [outer(t) for t in v] + [(-hw, ya)]
    for i in range(N):
        b.push(rot((0, 1, 0), i * 360 / N)); P = np.array([[(px, py, bow(px)) for px, py in o], [(px, py, bow(px)) for px, py in e]])
        b.key = 'bay%d' % i; flat(b, P, (0, 0, 1), 'block', uvs=(P[..., 0] / 24 + i * .37, P[..., 1] / 24), col=PALE, var=.12, w=.6)
        if b.lod < 2:
            Q = np.array([[(px, py, bow(px)) for px, py in e], [(px, py, bow(px) - dep) for px, py in e]]); b.key = 'rev%d' % i; b.grid(Q, 'block', col=(.72, .62, .56), tile=24, w=.35)
            m = Q.reshape(-1, 3).mean(0) - [0, 3, 0]
            if ((b.N[-1] @ b.T[-1][:3, :3]) * (m - Q.reshape(-1, 3))).sum() < 0:
                b.N[-1] = -b.N[-1]; b.F[-1] = b.F[-1][:, ::-1]
        b.key = 'back%d' % i; cap(b, [(px, py, bow(px) - (dep if b.lod < 2 else -.05)) for px, py in e], (0, 0, 1), 'block', col=(.26, .17, .15), tile=24, w=.3)
        if b.lod < 2:
            b.key = 'pil%d' % i; b.push(rot((0, 1, 0), 180 / N)); b.box((0, (ya + yb) / 2, R0 + .5), (1.5, (yb - ya) / 2, .9), 0, 'block', faces='XxZ', col=PALE, tile=24, w=.6); b.pop()
        b.pop()
    b.pop()


def claw(b, i, a):
    s, c = math.sin(a * RAD), math.cos(a * RAD); q = np.array([(88, -92), (108, -76), (119, -56), (122.5, -36), (121, -14), (115.5, 5), (108, 19), (99, 29)]); u = np.linspace(0, 1, len(q))
    cr, cy = np.polyfit(u, q[:, 0], 5), np.polyfit(u, q[:, 1], 5); at = lambda t: np.stack([s * np.polyval(cr, t), np.polyval(cy, t), AR['z'] + c * np.polyval(cr, t)], -1)
    rad = lambda t: np.interp(t, [0, .3, .55, .8, .93, 1], [8, 9.5, 8.4, 5.2, 2.2, .1]); t = np.linspace(0, 1, (22, 11, 6)[b.lod])
    b.key = 'claw%d' % i; b.tube(at(t), rad(t), 'block', 14, flat=.72, up=(-c, 0, s), tile=46, col=(1, .93, .80), dirt=(-80, -24, (.50, .33, .26)))
    b.key = 'clawR%d' % i; b.tube(at(np.array([.59, .65])), rad(.62) + .9, 'metal', 16, flat=.76, up=(-c, 0, s), cap=True, col=BRONZE, tile=16)


def stairs(b):
    f = FL['grand']; n = f['n']; z0, z1 = f['a'][1], f['b'][1]; d = (z0 - z1) / n; h = (f['y1'] - f['y0']) / n; g = np.random.default_rng(3)
    for i in range(n):
        y = f['y0'] + (i + 1) * h; z = z0 - (i + .5) * d; b.key = 'gr%d' % i; w = f['w'] + .5 + g.uniform(0, .5); b0 = max(f['y0'] - .4, y - 7)
        b.box((0, (y + b0) / 2, z - .3), (w, (y - b0) / 2, d / 2 + .3), 0, 'block', rnd=.16, faces='YZXx', col=PALE, tile=24, var=.14)
    L_ = [(z0 + 3, f['y0'] + 2.6), (z1 - 2, f['y1'] + 2.6)]
    for s in (-1, 1):                                                        # policzki schodow: skos z brazowa listwa
        b.key = 'grc%d' % s; x = s * (f['w'] + 2.2)
        for e in (-1, 1):
            Q = np.array([[(x + e * 1.9, -30, z_) for z_, _ in L_], [(x + e * 1.9, y_, z_) for z_, y_ in L_]]); flat(b, Q, (e, 0, 0), 'block', uvs=(Q[..., 2] / 24, Q[..., 1] / 24), col=PALE)
        flat(b, [[(x - 1.9, y_, z_) for z_, y_ in L_], [(x + 1.9, y_, z_) for z_, y_ in L_]], (0, .92, .38), 'metal', col=BRONZE, tile=16)
        b.box((x, f['y0'] + 1.2, z0 + 3), (1.9, 1.5, .12), 0, 'block', faces='Z', col=PALE, tile=24)
    lip = FL['grandLip']; b.key = 'grLip'; b.box((0, lip['y'] - 1.5, (lip['a'][1] + lip['b'][1]) / 2), (lip['w'], 1.52, (lip['a'][1] - lip['b'][1]) / 2), 0, 'block', faces='YZXx', col=PALE, tile=24)
    f, lip = FL['lower'], FL['lowerLip']; a, c = np.array(f['a']), np.array(f['b']); L = np.linalg.norm(c - a); u = (c - a) / L; yaw = math.atan2(*u) / RAD; n = f['n']; d = L / n; h = (f['y1'] - f['y0']) / n
    for i in range(n):
        y = f['y0'] + (i + 1) * h; p = a + u * (i + .5) * d; b.key = 'lo%d' % i; slab(b, (p[0], y - 1.3, p[1]), (f['w'] + g.uniform(.2, .9), 1.3, d / 2 + .1), yaw, 30 + i, jag=.03, mat='block', col=PALE, tile=24)
    a2, c2 = np.array(lip['a']), np.array(lip['b']); p = (a2 + c2) / 2; b.key = 'loLip'; b.box((p[0], lip['y'] - 1.45, p[1]), (f['w'] + 1, 1.5, np.linalg.norm(c2 - a2) / 2), yaw, 'block', faces='YZzXx', col=PALE, tile=24)
    b.key = 'loArch'; b.push(move(a[0], 0, a[1]) @ rot((0, 1, 0), yaw)); P = []; W = f['w']
    for t in np.linspace(0, 1, 9 if b.lod == 0 else 5):
        z = -4 + (L + 8) * t; y = f['y0'] + (f['y1'] - f['y0']) * np.clip(z / L, 0, 1) - 2.2; k = 4 + 17 * abs(2 * t - 1) ** 2.2; P.append([[W, y, z], [W * .92, y - k, z], [-W * .92, y - k, z], [-W, y, z]])
    P = np.array(P); fgrid(b, P, 'block', (0, P[..., 1].mean() + 4, L / 2), col=(.86, .76, .70), tile=24); b.pop()


def dune(b, i, k, x, z, rx, rz, yaw):
    b.key = 'dune%d' % i; m = b.seg(22, 9); a = np.linspace(0, 2 * math.pi, m + 1); t = np.linspace(1, .001, 5 if b.lod == 0 else 3)[:, None]; e = 1 + .16 * noise3(np.stack([np.sin(a), np.cos(a), 0 * a + i], -1) * 1.8, 1, i); e[-1] = e[0]
    u, v = np.sin(a) * rx * e * t, np.cos(a) * rz * e * t; cy, sy = math.cos(yaw * RAD), math.sin(yaw * RAD); X, Z = x + u * cy + v * sy, z - u * sy + v * cy; P = np.stack([X, FL[k]['y'] - .05 + .55 * (1 - t ** 2) * np.ones_like(X), Z], -1)
    b.grid(P, 'sand', uvs=(X / 34, Z / 34), col=(1, 1, 1), var=.06, wrap=True)


def build(lod, rects):
    b = Mesh(lod, rects)
    # 1. skaly
    for i, k in enumerate(('heart', 'landing', 'crag')):
        f = FL[k]; b.key = k; q = outline(f, 3 if lod == 0 else 1); c = np.array([f['x'], f['z']]); p = c + (q[None] - c) * np.linspace(1, .002, (6, 4, 2)[lod] + 1)[:, None, None]; P = np.stack([p[..., 0], np.full(p.shape[:2], float(f['y'])), p[..., 1]], -1)
        b.grid(P, 'block', uvs=(P[..., 0] / 74 + .1, P[..., 2] / 74), N=up(P), col=(.88, .66, .54), var=.22, w=.9); b.key = k + 'Mesa'; mesa(b, f, 3 + i * 5)
    b.key = 'arenaMesa'; mesa(b, AR, 21, False)
    # 2. plyty lwa
    for k in ('p2', 'p1', 'top'):
        f = FL[k]; b.key = k; q = outline(f, 1); P = np.array([[[x, f['y'] - 2.05, z] for x, z in q], [[x, f['y'] - .3, z] for x, z in q], [[f['x'] + (x - f['x']) * .993, f['y'], f['z'] + (z - f['z']) * .993] for x, z in q]])
        fgrid(b, P, 'block', (f['x'], f['y'] - 1, f['z']), col=PALE, tile=30); b.key = k + 'T'; top_of(b, f, 'block', PALE, 46, 3)
    b.key = 'sunring'; b.ringfloor(46, 47.2, .06, 'metal', cz=-4, n=80, col=BRONZE, tile=18, w=.5); b.ringfloor(69, 70.2, FL['heart']['y'] + .06, 'metal', cz=-2, n=80, col=BRONZE, tile=18, w=.5)
    for i, q in enumerate((('heart', -58, 62, 26, 12, 30), ('heart', 62, 66, 22, 10, -35), ('heart', 82, -30, 10, 20, 5), ('heart', -84, -12, 9, 26, 0), ('landing', -146, 402, 18, 9, 25), ('landing', -160, 372, 7, 18, 0), ('crag', 190, -8, 13, 6, 35), ('crag', 220, 30, 10, 6, 40))):
        dune(b, i, *q)
    # 3. arena, pazury, schody
    arena(b)
    for i, a in enumerate(D['claws']):
        claw(b, i, a)
    stairs(b)
    # 4. grzywa z ostrzy, skalny grzbiet, zwalone ostrze
    for i, q in enumerate(D['blades']):
        b.push(blade_frame(q)); b.key = 'bl%d' % i; sword(b, 14, q['r1'], q['full'], q['w'], q['taper'], i, cut1=.42 if q['cut'] else 0)
        b.key = 'guard%d' % i; b.box((0, 37, 0), (q['w'] * 1.12, 2.0, 5.0), 0, 'metal', rnd=.5, col=BRONZE, tile=14); b.box((0, 41.4, 0), (q['w'] * .5, 2.4, 4.4), 0, 'metal', rnd=.4, col=BRONZE, tile=14)
        b.pop()
    M, q = fallen_frame(); b.push(M); b.key = 'fallen'; sword(b, q['r1'], q['full'], q['full'], q['w'], q['taper'], 77, cut0=.42, gr=.9); b.pop()
    for i, q in enumerate(S('ridge')):
        b.key = 'ridge%d' % i; hoodoo(b, q['x'], q['z'], q['y0'], q['r'], q['y1'] - q['y0'], 31 + i, 20)
    for i, q in enumerate(S('boulder')):
        b.key = 'boulder%d' % i; hoodoo(b, q['x'], q['z'], q['y0'], q['r'] * .95, q['y1'] - q['y0'], 51 + i, 12, top=.7)
    # 5. wlocznie i maszty
    for i, (x, z) in enumerate(D['spears']):
        b.key = 'spear%d' % i; b.push(move(x, Y0, z) @ rot((math.sin(i * 2.4), 0, math.cos(i * 2.4)), 3)); b.tube([(0, -1.5, 0), (0, 17, 0)], .34, 'metal', 6, col=(.42, .28, .20), tile=8)
        b.tube([(0, 16, 0), (0, 17.4, 0), (0, 19, 0), (0, 23.5, 0)], [.45, .8, 1.15, .02], 'metal', 4, col=HONED, tile=8, flat=.4); b.pop()
    for i, (x, z, y, h, a) in enumerate(D['poles']):
        b.key = 'pole%d' % i; b.lathe([(1.5, y - .3), (1.5, y + 1.2), (.75, y + 2), (.62, y + h - 1), (1.1, y + h - .6), (.05, y + h + 4)], 'metal', 8, cx=x, cz=z, col=(.55, .38, .26), tile=10)
        b.push(move(x, y + h - 3, z) @ rot((0, 1, 0), a)); b.tube([(-5.6, 0, 0), (5.6, 0, 0)], .4, 'metal', 6, col=BRONZE, tile=8, cap=True); b.pop()
    # 6. posag ojca i jego tarcza
    V, N, uv, T = statue_data()[lod]; b.key = 'statue'; b.push(statue_frame()); b.raw(V, N, uv * 2.2, uv, T, 'block', (62, 62), col=(.92, .84, .76), var=.12); b.pop()
    m = S('mask')[0]; b.key = 'altar'; slab(b, (m['x'], m['y0'] + 1.6, m['z']), (3.4, 1.7, 2.8), 25, 91, mat='block', col=PALE, tile=20)
    b.key = 'fshield'; b.push(move(m['x'], m['y0'] + 3.6, m['z']) @ rot((1, 0, .3), 16)); b.lathe([(3.4, -.3), (3.7, .2), (3.1, .5), (2.8, .3), (1.2, 1.0), (1.0, 1.5), (.05, 1.8)], 'metal', 24, hard=False, col=BRONZE, tile=9); b.pop()
    return b


def mech():
    out = {}
    def node(name):
        m = Mesh(0); m.key = name; out[name] = m
        return m
    white = dict(col=(1, 1, 1), var=0)
    # blizna: przeciecie posagu plaszczyzna ciosu, cienka wstega na powierzchni; tylko grzywa i barki
    V, N, _, T = statue_data()[0]; p, n = SCAR; n = n / np.linalg.norm(n); d = (V - p) @ n; m = node('scar'); w = .011; k0 = 0; m.push(statue_frame())
    for t in T:
        s = d[t] > 0
        if s.any() and not s.all() and V[t][:, 2].mean() > -.12:
            q = []
            for i, j in ((0, 1), (1, 2), (2, 0)):
                if s[i] != s[j]:
                    k = d[t[i]] / (d[t[i]] - d[t[j]]); q.append((V[t[i]] * (1 - k) + V[t[j]] * k, N[t[i]] * (1 - k) + N[t[j]] * k))
            (a, na), (c, nc) = q; k0 += 1
            m.grid([[a + na * .006 - n * w, c + nc * .006 - n * w], [a + na * .010, c + nc * .010], [a + na * .006 + n * w, c + nc * .006 + n * w]], 'glow', **white); orient(m, na)
    m.pop(); print('blizna', k0, 'odcinkow')
    # dwie plaszczyzny ciecia ostrza
    q = next(x for x in D['blades'] if x['cut']); w, t = q['w'], 3.4
    for name, M, s in (('cutA', blade_frame(q), 1), ('cutB', fallen_frame()[0], -1)):
        m = node(name); m.push(M); cap(m, [(e * w, q['r1'] + .42 * e * w + s * .06, v * t) for e, v in ((1, 0), (.63, 1), (-.63, 1), (-1, 0), (-.63, -1), (.63, -1))], np.array([-.42, 1, 0]) * s, 'glow', **white); m.pop()
    return out


def textures():
    tex_rock(); tex_block(); tex_sand(); tex_metal()


run('leo', D, ('rock', 'block', 'sand', 'metal', 'glow'), build, mech, textures, ('assets/living/b_leo.glb', 92, 200), dist=60)
