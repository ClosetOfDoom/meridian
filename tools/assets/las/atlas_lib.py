# LASY BIOMOW: wspolna biblioteka atlasu (liscie jako siatki, render z gory kamera ortograficzna, Cycles CPU, sama emisja).
# Atlas biomu = plik <biom>_atlas.py: import *, start(...), kora(...), kafel(...), zapisz(...). Barwa, normalna i maska przeswiecania zgadzaja sie co do piksela.
# Kafle w jednostkach u,v 0..1 (v w gore); kora to kolumny pelnej wysokosci, powtarzane w pionie.
import bpy, os, sys, math, random
import numpy as np
from mathutils import Vector, Matrix
rng = random.Random(7)
srgb = lambda c: tuple(((x / 12.92) if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c)
hexc = lambda h: srgb(((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255))
mix = lambda a, b, t: tuple(x + (y - x) * t for x, y in zip(a, b))
mul = lambda a, k: tuple(x * k for x in a)
pal = lambda *h: [hexc(x) for x in h]
V3 = lambda *a: Vector(a)

class MB:
    """siatka zbiorcza: wierzcholek ma kolor (rgb) i przeswiecanie (a)"""
    def __init__(s): s.v, s.f, s.c = [], [], []
    def add(s, verts, faces, cols):
        n = len(s.v); s.v += [tuple(v) for v in verts]; s.f += [tuple(i + n for i in f) for f in faces]; s.c += cols

# profile blaszki: polowa szerokosci w funkcji t (0 nasada, 1 czubek), wartosc 0..1
def p_owal(t): return math.sin(math.pi * min(1, t ** .85 * .97 + .03)) ** .75
def p_dlugi(t): return math.sin(math.pi * min(1, t ** .7 * .98 + .02)) ** .9
def p_serce(t): return min(1, .55 + t * 6) * math.sin(math.pi * min(1, (t * .90 + .10) ** .50)) ** .85
def p_dab(t):   # klapy zaokraglone, najszerszy w 2/3
    e = math.sin(math.pi * min(1, (t * .97 + .02) ** 1.35)) ** .62; return e * (.60 + .40 * abs(math.sin(math.pi * (t * 4.35 + .10))) ** .55)
def p_zdzblo(t): return (1 - t) ** .55 * min(1, .55 + t * 3)

def leaf(mb, base, d, up, L, W, p, bright=1.0, fold=.35, curl=.5, prof=p_owal, n=7, trans=.8, zab=0, nerwy=0, cols=(-1, -.5, 0, .5, 1)):
    """lisc: listwa wzdluz nerwu zlozona w V, wygieta w dol; jasniejszy ku koncowi, nerw jasny. zab = zabkowany brzeg, nerwy = liczba nerwow bocznych"""
    d = Vector(d).normalized(); side = d.cross(Vector(up)).normalized(); v, f, c = [], [], []; q = Vector(base); dd = d.copy(); dk, md, lt, ac = p; h = rng.uniform(-.25, .25); m = len(cols)
    for k in range(n + 1):
        t = k / n; w = max(1e-4, prof(t)) * W * .5 * (1 if t < .999 else .02); u2 = side.cross(dd).normalized()
        for s in cols:
            ww = w * abs(s) * ((1 - zab * (k % 2)) if abs(s) == 1 else 1); v.append(q + side * (ww * (1 if s > 0 else -1)) + u2 * (fold * ww - .25 * fold * ww * ww / max(W, 1e-3)))
            b = bright * (1 + .16 * h) * (.86 if s > 0 else 1.0); col = mix(mix(dk, md, min(1, t * 1.6 + .25)), lt, max(0, t - .35))
            if abs(s) == 1: col = mix(col, ac, .35 * t + .1)
            if s == 0: col = mix(col, ac, .55)
            elif nerwy and (k % max(1, n // nerwy)) == 0: col = mix(col, ac, .25)
            c.append((*mul(col, b), trans * (1 if s else .45)))
        if k < n:
            for j in range(m - 1): a = k * m + j; f.append((a, a + 1, a + m + 1, a + m))
        q = q + dd * (L / n); dd.rotate(Matrix.Rotation(-curl / n, 3, side))
    mb.add(v, f, c)

def twig(mb, a, b, r, col, r1=None, sides=5):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); s1 = d.cross(Vector((0, 0, 1)));  s1 = (s1 if s1.length > 1e-4 else Vector((1, 0, 0))).normalized(); s2 = d.cross(s1); vs = []; cs = []
    for q, rr in ((a, r), (b, r * .55 if r1 is None else r1)):
        for k in range(sides): t = k * 2 * math.pi / sides; vs.append(q + (s1 * math.cos(t) + s2 * math.sin(t)) * rr); cs.append((*mul(col, .75 + .35 * math.cos(t)), 0))
    mb.add(vs, [(k, (k + 1) % sides, sides + (k + 1) % sides, sides + k) for k in range(sides)], cs)

def ball(mb, c, r, col, lit=1.5, n=8, sq=1.0, trans=.15):
    vs, fs, cs = [], [], []; m = n // 2 + 1
    for i in range(m):
        fi = math.pi * i / (m - 1)
        for j in range(n): a = 2 * math.pi * j / n; q = Vector((math.sin(fi) * math.cos(a), math.sin(fi) * math.sin(a), math.cos(fi) * sq)); vs.append(Vector(c) + q * r); k = .62 + (lit - .62) * max(0, q.dot(Vector((-.45, .55, .70)))) ** 2; cs.append((*mul(col, k), trans))
    for i in range(m - 1):
        for j in range(n): fs.append((i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j))
    mb.add(vs, fs, cs)

def spots(n, edge, k=1.0, tries=9000):
    """punkty w plamie o obrysie edge(a), rowny odstep; od brzegu do srodka"""
    pts, t = [], 0; r0 = sum(edge(i * .628) for i in range(10)) / 10; dm = r0 * 1.62 / math.sqrt(max(1, n))
    while len(pts) < n and t < tries:
        t += 1; a = rng.uniform(0, 6.2832); r = math.sqrt(rng.random()) * edge(a) * k; p = Vector((r * math.cos(a), r * math.sin(a), 0))
        if all((p - o).length > dm * (1 - t / (tries * 1.1)) for o in pts): pts.append(p)
    return sorted(pts, key=lambda p: -p.length)

def blob(spread, rough=1.0):
    ph = [rng.uniform(0, 6.28) for _ in range(4)]
    return lambda a: spread * (1 + rough * (.11 * math.sin(2 * a + ph[0]) + .10 * math.sin(3 * a + ph[1]) + .08 * math.sin(5 * a + ph[2]) + .05 * math.sin(9 * a + ph[3]))) / (1 + .14 * rough)

# --------------------------------------------------------------- scena i render
S = 2048; OUT = '.'; TILES = {}; COL = NM = None; MAT = {}; sc = cam = None
def emit(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes.new; L = nt.links.new
    out = N('ShaderNodeOutputMaterial'); em = N('ShaderNodeEmission'); L(em.outputs[0], out.inputs[0]); at = N('ShaderNodeVertexColor'); at.layer_name = 'Col'
    if kind == 'kolor':
        ao = N('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .10; ao.samples = 8; ao.only_local = False
        g = N('ShaderNodeMath'); g.operation = 'POWER'; g.inputs[1].default_value = 1.15; L(ao.outputs['AO'], g.inputs[0])
        r = N('ShaderNodeMapRange'); [setattr(r.inputs[i], 'default_value', x) for i, x in ((1, 0), (2, 1), (3, .34), (4, 1.06))]; L(g.outputs[0], r.inputs[0])
        mx = N('ShaderNodeVectorMath'); mx.operation = 'SCALE'; L(at.outputs['Color'], mx.inputs[0]); L(r.outputs[0], mx.inputs['Scale']); L(mx.outputs[0], em.inputs[0])
    elif kind == 'normalna':
        ge = N('ShaderNodeNewGeometry'); s = N('ShaderNodeVectorMath'); s.operation = 'MULTIPLY_ADD'; s.inputs[1].default_value = s.inputs[2].default_value = (.5, .5, .5); L(ge.outputs['Normal'], s.inputs[0]); L(s.outputs[0], em.inputs[0])
    else:
        ao = N('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .16; ao.samples = 8; c = N('ShaderNodeCombineColor'); L(at.outputs['Alpha'], c.inputs[0]); L(ao.outputs['AO'], c.inputs[1]); L(c.outputs[0], em.inputs[0])
    return m

def start(out, tiles, size=2048, seed=7):
    global S, OUT, TILES, COL, NM, sc, cam
    S = size; OUT = os.path.abspath(out); os.makedirs(OUT, exist_ok=True); TILES.clear(); TILES.update(tiles); rng.seed(seed)
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'; sc.cycles.filter_width = 1.2
    sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '16'
    sc.world = bpy.data.worlds.new('w'); cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.location = (0, 0, 5); cam.data.clip_end = 20
    MAT.clear(); MAT.update({k: emit(k) for k in ('kolor', 'normalna', 'maska')})
    COL = np.zeros((S, S, 4), np.float32); NM = np.zeros((S, S, 4), np.float32); NM[..., :2] = .5; NM[..., 3] = 1
    global TYLKO; TYLKO = set(filter(None, (sys.argv[sys.argv.index('--tylko') + 1] if '--tylko' in sys.argv else '').split(',')))
    if TYLKO:   # reszta kafli z poprzedniego przebiegu
        for a, f in ((COL, '_kolor.png'), (NM, '_nm.png')):
            im = bpy.data.images.load(os.path.join(OUT, os.path.basename(sys.argv[sys.argv.index('--python') + 1]).split('_')[0] + f)); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'CHANNEL_PACKED'; b = np.empty(S * S * 4, np.float32); im.pixels.foreach_get(b); a[:] = b.reshape(S, S, 4)
        c = COL[..., :3]; COL[..., :3] = np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)

def _obj(mb, name):
    me = bpy.data.meshes.new(name); me.from_pydata(mb.v, [], mb.f); me.update(); ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT'); ca.data.foreach_set('color', np.array(mb.c, np.float32).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob

def _render(ob, w, h, mat):
    """w,h w pikselach kafla; dluzszy bok kafla = 1 jednostka"""
    sc.render.resolution_x, sc.render.resolution_y = w, h; cam.data.ortho_scale = 1.0; ob.data.materials.clear(); ob.data.materials.append(MAT[mat]); f = os.path.join(OUT, '_t.exr'); sc.render.filepath = f; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f, check_existing=False); im.colorspace_settings.name = 'Non-Color'; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); os.remove(f); return a.reshape(h, w, 4)

def dilate(rgb, a, n=24):
    """kolor lisci rozlany na przezroczyste tlo (mipmapy bez ciemnych obwodek)"""
    c = np.where(a[..., None] > .02, rgb / np.maximum(a[..., None], .02), 0); m = (a > .02).astype(np.float32); mean = rgb.sum((0, 1)) / max(a.sum(), 1e-3)
    for k in range(n):
        s = np.zeros_like(c); w = np.zeros_like(m)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)): s += np.roll(c * m[..., None], (dy, dx), (0, 1)); w += np.roll(m, (dy, dx), (0, 1))
        new = (m == 0) & (w > 0); c[new] = s[new] / w[new][..., None]; m[new] = 1
    c[m == 0] = mean; return c

def kafel(name, mb, dol=False):
    if TYLKO and name not in TYLKO: return
    """dol: roslina wyrasta z dolnej krawedzi (bez pustego brzegu na dole)"""
    u0, v0, u1, v1 = TILES[name]; x0, y0, x1, y1 = (int(round(t * S)) for t in (u0, v0, u1, v1)); w, h = x1 - x0, y1 - y0; b = 6 if min(w, h) > 200 else 3
    if not dol:   # cala kepa miesci sie w kaflu: zaden lisc nie jest uciety prosta krawedzia
        P = np.array(mb.v, float); lo, hi = P[:, :2].min(0), P[:, :2].max(0); m = np.array([w, h]) / max(w, h) - 2 * (b + 1) / max(w, h); q = min(1, float((m / (hi - lo)).min())); P[:, :2] = np.clip((P[:, :2] - (lo + hi) / 2) * q, -.5, .5) if (hi - lo > m).any() or (np.maximum(-lo, hi) > m / 2).any() else P[:, :2]; mb.v = P.tolist()
    ob = _obj(mb, name)
    c = _render(ob, w, h, 'kolor'); n = _render(ob, w, h, 'normalna'); k = _render(ob, w, h, 'maska'); a = c[..., 3].copy()
    if not dol: a[:b] = 0
    a[-b:] = 0; a[:, :b] = 0; a[:, -b:] = 0
    COL[y0:y1, x0:x1, :3] = dilate(c[..., :3] * (a / np.maximum(c[..., 3], 1e-3))[..., None], a); COL[y0:y1, x0:x1, 3] = a; nn = dilate(n[..., :3], n[..., 3]); kk = dilate(k[..., :3], k[..., 3])
    nn = np.where(nn[..., 2:3] < .5, 1 - nn, nn); NM[y0:y1, x0:x1, :2] = nn[..., :2]; NM[y0:y1, x0:x1, 2] = kk[..., 0]; NM[y0:y1, x0:x1, 3] = kk[..., 1]
    sc.collection.objects.unlink(ob); print('KROK', name, 'tri', len(mb.f) * 2, 'pokrycie', round(float((a > .5).mean()), 3), flush=True)

# --------------------------------------------------------------- kora: pola okresowe w pionie i poziomie
def pnoise(h, w, r, sx, sy, power, low):
    f = np.fft.fft2(r.standard_normal((h, w))); cy = np.fft.fftfreq(h)[:, None] * h; cx = np.fft.fftfreq(w)[None, :] * w; k = np.sqrt((cx * sx) ** 2 + (cy * sy * w / h) ** 2); f *= 1 / np.maximum(k, low) ** power; f[0, 0] = 0; n = np.real(np.fft.ifft2(f)); return (n - n.mean()) / (n.std() + 1e-9)

def worley(h, w, r, nx, ny, wx=0, wy=0):
    """okresowe komorki: (F2-F1, F1, losowa wartosc komorki); nx, ny = liczba komorek; wx, wy = przesuniecie dziedziny (w komorkach)"""
    Y, X = np.mgrid[0:h, 0:w]; X = X / w * nx + wx; Y = Y / h * ny + wy; ix = np.floor(X).astype(int); iy = np.floor(Y).astype(int); jx = r.random((ny, nx)); jy = r.random((ny, nx)); val = r.random((ny, nx)); d1 = np.full((h, w), 9.); d2 = d1.copy(); v = np.zeros((h, w))
    for a in (-1, 0, 1):
        for b in (-1, 0, 1):
            cx, cy = ix + a, iy + b; mx, my = cx % nx, cy % ny; d = np.hypot(cx + .15 + .7 * jx[my, mx] - X, cy + .15 + .7 * jy[my, mx] - Y); n1 = d < d1; d2 = np.where(n1, d1, np.minimum(d2, d)); v = np.where(n1, val[my, mx], v); d1 = np.where(n1, d, d1)
    return d2 - d1, d1, v

def kolumna(name, hgt, col, nk=1.5):
    """zapis kolumny kory: hgt 0..1 (bruzda..grzbiet), col rgb liniowe"""
    if TYLKO and name not in TYLKO: return
    u0, v0, u1, v1 = TILES[name]; x0, x1 = int(u0 * S), int(u1 * S); gx = np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1); gy = np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)
    COL[:, x0:x1, :3] = np.clip(col * (1 + np.clip(gx * 1.6, -.28, .28))[..., None], 0, 1); COL[:, x0:x1, 3] = 1; NM[:, x0:x1, 0] = np.clip(.5 - gx * nk, 0, 1); NM[:, x0:x1, 1] = np.clip(.5 - gy * nk, 0, 1); NM[:, x0:x1, 2] = 0; NM[:, x0:x1, 3] = .45 + .55 * np.clip(hgt * 1.6, 0, 1)
ramp = lambda t, *c: np.stack([np.interp(t, np.linspace(0, 1, len(c)), [q[i] for q in c]) for i in range(3)], -1)
lay = lambda a, b, m: a * (1 - m[..., None]) + np.asarray(b) * m[..., None]
size = lambda name: (S, int(round((TILES[name][2] - TILES[name][0]) * S)))

enc = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)
def zapisz(nazwa):
    def save(a, f): im = bpy.data.images.new('o', S, S, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'STRAIGHT'; im.pixels.foreach_set(np.clip(a, 0, 1).astype(np.float32).ravel()); im.filepath_raw = f; im.file_format = 'PNG'; im.save(); print('ZAPIS', f, flush=True)
    c = COL.copy(); c[..., :3] = enc(np.clip(COL[..., :3], 0, 1)); save(c, os.path.join(OUT, nazwa + '_kolor.png')); save(NM, os.path.join(OUT, nazwa + '_nm.png'))
