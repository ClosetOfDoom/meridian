# LAS NEMEI: wspolny atlas lisci, kory i poszycia. Liscie sa modelowane (siatki) i renderowane z gory kamera ortograficzna
# (Cycles, CPU, sama emisja), wiec kolor, normalne i maska przeswiecania pasuja do siebie co do piksela.
# blender -b --factory-startup --python tools/assets/nemea/atlas.py -- --out KATALOG [--size 2048] [--seed 7] [--blend plik.blend]
# Wynik: nemea_kolor.png (RGBA, sRGB) i nemea_nm.png (R,G normalna karty, B przeswiecanie 0..1, A okluzja kepki).
# Uklad (u w prawo, v w gore, kafel 0.25): patrz TILES. Kora to kolumny pelnej wysokosci, zawijane w pionie (REPEAT).
import bpy, sys, os, math, random
import numpy as np
from mathutils import Vector, Matrix, noise
A = {}
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for i in range(0, len(argv), 2):
    A[argv[i]] = argv[i + 1]
OUT = os.path.abspath(A['--out']); S = int(A.get('--size', '2048')); SEED = int(A.get('--seed', '7'))
os.makedirs(OUT, exist_ok=True)
rng = random.Random(SEED)
# nazwa: (u0, v0, u1, v1)
q = 0.25
TILES = {
    'kora_o': (0, 0, .125, 1), 'kora_s': (.125, 0, .25, 1),
    'o1': (q, .75, 2 * q, 1), 'o2': (2 * q, .75, 3 * q, 1), 'oG': (3 * q, .75, 1, 1),
    's1': (q, .5, 2 * q, .75), 's2': (2 * q, .5, 3 * q, .75), 'sG': (3 * q, .5, 1, .75),
    'paproc': (q, .25, .375, .5), 'palma': (.375, .25, .5, .5), 'banan': (.5, .25, .625, .5), 'szeroki': (.625, .25, .75, .5), 'monstera': (.75, .25, 1, .5),
    'pnacze1': (q, 0, .3125, .25), 'pnacze2': (.3125, 0, .375, .25), 'broda': (.375, 0, .4375, .25), 'sznur': (.4375, 0, .5, .25),
    'sciolka': (.5, 0, .75, .25), 'runo': (.75, 0, 1, .25),
}
srgb = lambda c: tuple(((x / 12.92) if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c)
hexc = lambda h: srgb(((h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255))
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# --------------------------------------------------------------- siatka zbiorcza: wierzcholek ma kolor (rgb) i przeswiecanie (a)
class MB:
    def __init__(s): s.v, s.f, s.c = [], [], []
    def add(s, verts, faces, cols):
        n = len(s.v); s.v += [tuple(v) for v in verts]; s.f += [tuple(i + n for i in f) for f in faces]; s.c += cols

def mix(a, b, t): return tuple(x + (y - x) * t for x, y in zip(a, b))
def mul(a, k): return tuple(x * k for x in a)

PAL = {  # ciemny, sredni, jasny, akcent (malarski toon: nasycone, ciepla koncowka lisci)
    'o': [hexc(0x2f6b2b), hexc(0x4f9a35), hexc(0x84c247), hexc(0xb9d95a)],
    's': [hexc(0x1f6238), hexc(0x35904a), hexc(0x63b854), hexc(0x9fd260)],
    'p': [hexc(0x1f6a34), hexc(0x3f9c3f), hexc(0x7cc94c), hexc(0xb4e065)],
    'b': [hexc(0x1d6b46), hexc(0x36985a), hexc(0x6fc065), hexc(0xa9dc74)],
    'x': [hexc(0x7a4a22), hexc(0xb0702c), hexc(0xd29a3e), hexc(0x8a8a3a)],
}

def leaf(mb, base, d, up, L, W, pal, bright=1.0, fold=.35, curl=.5, prof='owal', nseg=7, trans=.8, lobes=0, cut=0.0):
    """Lisc: listwa wzdluz nerwu, dwie polowki zlozone w V, wygieta w dol; jasniejszy ku koncowi, nerw jasny."""
    d = Vector(d).normalized(); up = Vector(up); side = d.cross(up).normalized(); up = side.cross(d).normalized()
    v, f, c = [], [], []
    p = Vector(base); dd = d.copy(); acc = 0
    dk, md, lt, ac = pal
    h = rng.uniform(-.25, .25)
    for k in range(nseg + 1):
        t = k / nseg
        if prof == 'owal': w = math.sin(math.pi * min(1, t ** .85 * .97 + .03)) ** .75
        elif prof == 'dlugi': w = math.sin(math.pi * min(1, t ** .7 * .98 + .02)) ** .9
        elif prof == 'serce': w = (math.sin(math.pi * min(1, (t * .93 + .07) ** .55)) ** .8)
        else: w = math.sin(math.pi * t) ** .5
        w *= W * .5 * min(1, .06 + t * 9)
        if t >= .999: w = 0.0001
        n2 = dd.cross(side).normalized() * -1
        u2 = side.cross(dd).normalized()
        for j, s_ in enumerate((-1, -.5, 0, .5, 1)):
            ww = w * abs(s_)
            if lobes and abs(s_) == 1: ww *= 1 - cut * (.5 + .5 * math.cos(t * lobes * 2 * math.pi))
            q_ = p + side * (ww * (1 if s_ > 0 else -1)) + u2 * (fold * ww - .25 * fold * ww * ww / max(W, 1e-3))
            v.append(q_)
            b = bright * (1 + .16 * h) * (.86 if s_ > 0 else 1.0)
            col = mix(mix(dk, md, min(1, t * 1.6 + .25)), lt, max(0, t - .35) * 1.0)
            if abs(s_) == 1: col = mix(col, ac, .35 * t + .1)
            if s_ == 0: col = mix(col, ac, .55)
            c.append((*mul(col, b), trans * (1 if s_ else .45)))
        if k < nseg:
            for j in range(4):
                a = k * 5 + j; f.append((a, a + 1, a + 6, a + 5))
        p = p + dd * (L / nseg)
        dd.rotate(Matrix.Rotation(-curl / nseg, 3, side))
    mb.add(v, f, c)

def twig(mb, a, b, r, col):
    a, b = Vector(a), Vector(b); d = (b - a).normalized(); s1 = d.cross(Vector((0, 0, 1))).normalized(); s2 = d.cross(s1)
    vs = []
    for p, rr in ((a, r), (b, r * .55)):
        for k in range(5):
            t = k * 2 * math.pi / 5; vs.append(p + (s1 * math.cos(t) + s2 * math.sin(t)) * rr)
    mb.add(vs, [(k, (k + 1) % 5, 5 + (k + 1) % 5, 5 + k) for k in range(5)], [(*col, 0)] * 10)

BARK = hexc(0x6b4a35)
def rosette(mb, at, tilt, L, W, n, pal, prof, bright, z, fold=.35, curl=.7):
    """okolek lisci na koncu galazki: rozchodzi sie gwiazdziscie, kolejne pietro mniejsze i jasniejsze"""
    a0 = rng.uniform(0, 6.28)
    for ring in range(2):
        m = max(3, int(n * (1 if ring == 0 else .55)))
        for i in range(m):
            a = a0 + i * 2 * math.pi / m + rng.uniform(-.18, .18) + ring * .5
            lift = .28 + .55 * ring + rng.uniform(-.1, .1)
            d = Vector((math.cos(a), math.sin(a), lift)) + tilt * .6
            l = L * (1 if ring == 0 else .66) * rng.uniform(.82, 1.12)
            leaf(mb, Vector(at) + Vector((0, 0, z + .05 * ring)), d, (0, 0, 1), l, W * l / L, pal, bright * (.82 + .22 * ring) * rng.uniform(.88, 1.1), fold, curl, prof)

def cluster(kind, n, L, W, per, prof, spread=.36):
    """kepka: ciemne pietro z tylu, jasne okolki z przodu, nierowny obrys; kafel 1x1, srodek (0,0)"""
    mb = MB(); pal = PAL[kind]; dark = [mul(pal[0], .72), mul(pal[0], .95), mul(pal[1], .8), mul(pal[1], .95)]
    ph = [rng.uniform(0, 6.28) for _ in range(3)]
    edge = lambda a: spread * (1 + .10 * math.sin(2 * a + ph[0]) + .09 * math.sin(3 * a + ph[1]) + .07 * math.sin(5 * a + ph[2])) / 1.12
    def scatter(m, k):
        pts, tries = [], 0; dmin = spread * (1.62 / math.sqrt(m))
        while len(pts) < m and tries < 9000:
            tries += 1; a = rng.uniform(0, 6.2832); r = math.sqrt(rng.random()) * edge(a) * k; p = Vector((r * math.cos(a), r * math.sin(a), 0))
            if all((p - o).length > dmin * (1 - tries / 10000) for o in pts): pts.append(p)
        return sorted(pts, key=lambda p: -p.length)
    for p in scatter(int(n * .9), .97):
        rosette(mb, p, Vector((p.x, p.y, 0)) * 2.2, L * 1.08, W * 1.12, per - 1, dark, prof, rng.uniform(.85, 1.1), -.16, .3, .5)
    for p in scatter(n, 1):
        e = p.length / spread; z = (1 - e * e) * .16
        twig(mb, (p.x * .35, p.y * .35 - .02, -.14), (p.x, p.y, z), .005, mul(BARK, .5))
        bright = .84 + .20 * (p.y / spread * .5 + .5) + .10 * (1 - e)
        pl = pal if rng.random() > .14 else [pal[1], pal[2], pal[3], pal[3]]
        k = rng.uniform(.82, 1.12); t = Vector((rng.uniform(-.5, .5), rng.uniform(-.5, .5), 0)) + Vector((p.x, p.y, 0)) * 2.4
        rosette(mb, p, t, L * k, W * k, per, pl, prof, bright, z)
    return mb

def frond(kind, pairs=17, palm=False):
    """lisc zlozony wzdluz pionu kafla 0.5x1: os od (0,-.5) do (0,.5)"""
    mb = MB(); pal = PAL['p' if not palm else 'b']
    twig(mb, (0, -.5, 0), (0, .47, .0), .008, mul(pal[1], .8))
    for i in range(pairs):
        t = (i + .5) / pairs
        y = -.47 + (.93 if not palm else .84) * t
        w = (.225 * math.sin(math.pi * min(1, (t * .93 + .07) ** .62)) ** .8) if not palm else .235 * (math.sin(math.pi * min(1, t * .86 + .12)) ** .6)
        for s in (-1, 1):
            d = Vector((s, .42 + .5 * t if not palm else .75 + .55 * t, .1))
            leaf(mb, (0, y, .004), d, (0, 0, 1), w * 1.06 * d.length / 1.05, .052 if not palm else .034, pal, .86 + .22 * t, .3, .5, 'dlugi' if palm else 'owal', 5)
    leaf(mb, (0, .43 if not palm else .34, 0), (0, 1, 0), (0, 0, 1), .07 if not palm else .15, .04, pal, 1.1)
    return mb

def single(kind):
    mb = MB()
    if kind == 'banan':
        leaf(mb, (0, -.49, 0), (0, 1, .12), (0, 0, 1), .985, .42, PAL['b'], 1.0, .28, .25, 'dlugi', 30, .9, 9, .05)
    elif kind == 'szeroki':
        leaf(mb, (0, -.485, 0), (0, 1, .1), (0, 0, 1), .97, .46, PAL['s'], 1.0, .24, .25, 'serce', 18, .85)
    return mb

def monstera():
    """lisc dloniasty (parasolowaty): 11 klap z jednego punktu, ogonek w dol"""
    mb = MB(); pal = PAL['s']; c = Vector((0, -.10, 0)); twig(mb, (0, -.5, -.02), c, .011, mul(pal[2], .9))
    for i in sorted(range(11), key=lambda i: -abs(i - 5)):
        a = math.pi / 2 + (i - 5) * .47; up = 1 - abs(i - 5) / 5
        leaf(mb, c + Vector((0, 0, .004 * i)), (math.cos(a), math.sin(a), .10), (0, 0, 1), .36 + .20 * up, .165 + .02 * up, pal, .86 + .22 * up, .3, .45, 'dlugi', 9, .85)
    return mb

def vine(kind):
    """pnacze: kafel 0.25x1 (skala wys. 1), zwisa ku dolowi: v=1 u nasady, v=0 koniec"""
    mb = MB(); r = rng
    if kind == 'sznur':
        for k in range(2):
            x = 0
            for i in range(24):
                y0, y1 = .5 - i / 24, .5 - (i + 1) / 24; ph = k * 3.14
                twig(mb, (.02 * math.sin(i * .9 + ph), y0, .02 * math.cos(i * .9 + ph)), (.02 * math.sin((i + 1) * .9 + ph), y1, .02 * math.cos((i + 1) * .9 + ph)), .016, mul(BARK, .75 + .25 * k))
        for i in range(12): leaf(mb, (0, .5 - (i + .5) / 12, .03), (r.choice((-1, 1)), -.5, .3), (0, 0, 1), .07, .035, PAL['o'], .85, .3, .6)
    elif kind == 'broda':
        for i in range(150):
            x = r.uniform(-.105, .105); y = .5 - .75 * r.random() ** 1.6; L = r.uniform(.16, .34)
            leaf(mb, (x, y, r.uniform(0, .04)), (r.uniform(-.12, .12), -1, 0), (0, 0, 1), min(L, y + .495), .020, [hexc(0x4c6b2c), hexc(0x7c9440), hexc(0xa9b75a), hexc(0xc7cf7a)], r.uniform(.75, 1.1), .2, .1, 'dlugi', 4, .7)
    else:
        pal = PAL['s' if kind == 'pnacze1' else 'o']
        pts = [Vector((.028 * math.sin(i * .8 + (kind == 'pnacze2') * 2), .5 - i / 26, 0)) for i in range(27)]
        for a, b in zip(pts, pts[1:]): twig(mb, a, b, .007, mul(BARK, .7))
        for i, p in enumerate(pts[:-1]):
            for k in range(3 if kind == 'pnacze1' else 4):
                s = r.choice((-1, 1)); L = r.uniform(.075, .105) if kind == 'pnacze1' else r.uniform(.05, .08)
                leaf(mb, p + Vector((0, r.uniform(-.02, .02), .01 * k)), (s * r.uniform(.5, 1), -r.uniform(.3, 1), .25), (0, 0, 1), L, L * (.72 if kind == 'pnacze1' else .5), pal, r.uniform(.78, 1.12), .3, .8, 'serce' if kind == 'pnacze1' else 'owal', 5)
    return mb

def litter():
    mb = MB()
    for i in range(190):
        r = math.sqrt(rng.random()) * .40; a = rng.uniform(0, 6.283); an = rng.uniform(0, 6.283); L = rng.uniform(.075, .15) * (1.1 - .5 * r)
        pal = PAL['x'] if rng.random() < .8 else PAL['o']
        leaf(mb, (r * math.cos(a) - .5 * L * math.cos(an), r * math.sin(a) - .5 * L * math.sin(an), i * .0011), (math.cos(an), math.sin(an), .03), (0, 0, 1), L, L * rng.uniform(.38, .6), pal, rng.uniform(.6, 1.0), .22, rng.uniform(-.3, .5), 'owal', 5, .3)
    return mb

def sprouts():
    """runo z boku: kepa niskich roslin, dol kafla = grunt"""
    mb = MB(); up = Vector((0, 0, 1))
    for i in range(46):
        x = rng.uniform(-.33, .33); e = abs(x) / .4; L = rng.uniform(.35, .80) * (1 - .45 * e); a = x * 1.7 + rng.uniform(-.35, .35)
        k = rng.random(); z = rng.uniform(0, .12)
        d = Vector((math.sin(a), math.cos(a), .15))
        if k < .45:  # szeroki lisc na lodyzce
            p = Vector((x * .5, -.5, z)); e2 = p + d.normalized() * L * .62; twig(mb, p, e2, .005, mul(PAL['b'][1], .8))
            leaf(mb, e2, d + Vector((math.copysign(.5, a), -.1, .2)), (0, 0, 1), L * .42, L * .25, PAL['b'], .72 + .4 * L + rng.uniform(-.08, .08), .25, .9, 'serce')
        elif k < .8:  # zdzblo
            leaf(mb, (x * .6, -.5, z), d, (0, 0, 1), L, .042, PAL['p'], .75 + .35 * L, .4, .55, 'dlugi', 8)
        else:  # mala paprotka
            p = Vector((x * .55, -.5, z)); e2 = p + d.normalized() * L * .9; twig(mb, p, e2, .004, PAL['p'][1])
            for j in range(9):
                t = .25 + .72 * j / 9; c = p.lerp(e2, t); w = .11 * (1 - t) + .03
                for s in (-1, 1):
                    n = Vector((d.y, -d.x, 0)) * s; leaf(mb, c, n + d * .5, (0, 0, 1), w, .03, PAL['p'], .85 + .25 * t, .3, .5, 'owal', 4)
    return mb

# --------------------------------------------------------------- render kafla
def obj(mb, name):
    me = bpy.data.meshes.new(name); me.from_pydata(mb.v, [], mb.f); me.update()
    ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT'); ca.data.foreach_set('color', np.array(mb.c, np.float32).ravel())
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    ob = bpy.data.objects.new(name, me); sc.collection.objects.link(ob); return ob

def emit(kind):
    m = bpy.data.materials.new(kind); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(em.outputs[0], out.inputs[0])
    at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Col'
    if kind == 'kolor':
        ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .10; ao.samples = 8; ao.only_local = False
        g = nt.nodes.new('ShaderNodeMath'); g.operation = 'POWER'; g.inputs[1].default_value = 1.15; nt.links.new(ao.outputs['AO'], g.inputs[0])
        r = nt.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = 0; r.inputs[2].default_value = 1; r.inputs[3].default_value = .34; r.inputs[4].default_value = 1.06; nt.links.new(g.outputs[0], r.inputs[0])
        mx = nt.nodes.new('ShaderNodeVectorMath'); mx.operation = 'SCALE'; nt.links.new(at.outputs['Color'], mx.inputs[0]); nt.links.new(r.outputs[0], mx.inputs['Scale'])
        nt.links.new(mx.outputs[0], em.inputs[0])
    elif kind == 'normalna':
        ge = nt.nodes.new('ShaderNodeNewGeometry'); s = nt.nodes.new('ShaderNodeVectorMath'); s.operation = 'MULTIPLY_ADD'; s.inputs[1].default_value = (.5, .5, .5); s.inputs[2].default_value = (.5, .5, .5)
        nt.links.new(ge.outputs['Normal'], s.inputs[0]); nt.links.new(s.outputs[0], em.inputs[0])
    else:
        ao = nt.nodes.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = .16; ao.samples = 8
        c = nt.nodes.new('ShaderNodeCombineColor'); nt.links.new(at.outputs['Alpha'], c.inputs[0]); nt.links.new(ao.outputs['AO'], c.inputs[1]); nt.links.new(c.outputs[0], em.inputs[0])
    return m

sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.pixel_filter_type = 'BLACKMAN_HARRIS'; sc.cycles.filter_width = 1.2
sc.render.film_transparent = True; sc.view_settings.view_transform = 'Raw'; sc.sequencer_colorspace_settings.name = sc.sequencer_colorspace_settings.name
sc.render.image_settings.file_format = 'OPEN_EXR'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.image_settings.color_depth = '16'
sc.world = bpy.data.worlds.new('w')
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.location = (0, 0, 5); cam.data.clip_end = 20
MAT = {k: emit(k) for k in ('kolor', 'normalna', 'maska')}

def render(ob, w, h, mat):
    """w,h w pikselach kafla; dluzszy bok kafla = 1 jednostka"""
    sc.render.resolution_x, sc.render.resolution_y = w, h; cam.data.ortho_scale = 1.0
    ob.data.materials.clear(); ob.data.materials.append(MAT[mat])
    f = os.path.join(OUT, '_t.exr'); sc.render.filepath = f; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(f, check_existing=False); im.colorspace_settings.name = 'Non-Color'; a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a); bpy.data.images.remove(im); os.remove(f)
    return a.reshape(h, w, 4)  # wiersz 0 = dol

COL = np.zeros((S, S, 4), np.float32); NM = np.zeros((S, S, 4), np.float32); NM[..., :2] = .5; NM[..., 3] = 1

def dilate(rgb, a, n=24):
    """kolor lisci rozlany na przezroczyste tlo (mipmapy bez ciemnych obwodek)"""
    c = np.where(a[..., None] > .02, rgb / np.maximum(a[..., None], .02), 0); m = (a > .02).astype(np.float32)
    mean = (rgb.sum((0, 1)) / max(a.sum(), 1e-3))
    for k in range(n):
        s = np.zeros_like(c); w = np.zeros_like(m)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            s += np.roll(c * m[..., None], (dy, dx), (0, 1)); w += np.roll(m, (dy, dx), (0, 1))
        new = (m == 0) & (w > 0); c[new] = s[new] / w[new][..., None]; m[new] = 1
    c[m == 0] = mean
    return c

def bake(name, mb):
    u0, v0, u1, v1 = TILES[name]; x0, y0, x1, y1 = (int(round(t * S)) for t in (u0, v0, u1, v1)); w, h = x1 - x0, y1 - y0
    ob = obj(mb, name)
    c = render(ob, w, h, 'kolor'); n = render(ob, w, h, 'normalna'); k = render(ob, w, h, 'maska')
    # sasiednie kafle nie przeciekaja w mipmapach: 6 px pustego brzegu
    a = c[..., 3].copy(); b = 6; a[:b if v0 > 0 and name not in ('runo',) else 0] = 0; a[-b:] = 0; a[:, :b] = 0; a[:, -b:] = 0
    COL[y0:y1, x0:x1, :3] = dilate(c[..., :3] * (a / np.maximum(c[..., 3], 1e-3))[..., None], a); COL[y0:y1, x0:x1, 3] = a
    nn = dilate(n[..., :3], n[..., 3]); kk = dilate(k[..., :3], k[..., 3])
    # lisc widziany od spodu: normalna zwrocona do kamery
    nn = np.where(nn[..., 2:3] < .5, 1 - nn, nn); NM[y0:y1, x0:x1, :2] = nn[..., :2]; NM[y0:y1, x0:x1, 2] = kk[..., 0]; NM[y0:y1, x0:x1, 3] = kk[..., 1]
    sc.collection.objects.unlink(ob); print('KROK', name, 'tri', len(mb.f) * 2, 'pokrycie', round(float((a > .5).mean()), 3), flush=True)

# --------------------------------------------------------------- kora: szum okresowy w pionie i poziomie
def pnoise(h, w, r, sx, sy, power, low):
    f = np.fft.fft2(r.standard_normal((h, w))); cy = np.fft.fftfreq(h)[:, None] * h; cx = np.fft.fftfreq(w)[None, :] * w
    k = np.sqrt((cx * sx) ** 2 + (cy * sy * w / h) ** 2); f *= 1 / np.maximum(k, low) ** power; f[0, 0] = 0; n = np.real(np.fft.ifft2(f)); return (n - n.mean()) / (n.std() + 1e-9)

def bark(name, dark, mid, light, moss, sy, seed, plates):
    r = np.random.default_rng(seed); u0, v0, u1, v1 = TILES[name]; x0, x1 = int(u0 * S), int(u1 * S); w, h = x1 - x0, S
    band = lambda sx, sy_, p, lo: pnoise(h, w, r, sx, sy_, p, lo)
    wp = band(1, 2, 2.4, 1); n2 = band(1, 2.2, 1.9, 2); big = band(1, sy * .7, 2.6, 2)
    fib = band(1, sy * 1.9, 1.45, 5); idx = (np.arange(w)[None] + (wp * w * .03).astype(int)) % w
    fib = np.take_along_axis(fib, idx, 1)
    hgt = np.tanh((fib * .95 + big * .38) * 1.15 + .25) * .5 + .5     # 0 bruzda, 1 grzbiet
    hgt = np.clip(np.round(hgt * plates) / plates * .6 + hgt * .4, 0, 1)   # schodki: malarskie plaszczyzny zamiast szumu
    gx = np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1); gy = np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)
    c = np.array(dark)[None, None] * (1 - np.clip(hgt * 1.7, 0, 1))[..., None] + np.array(mid)[None, None] * np.clip(hgt * 1.7, 0, 1)[..., None]
    t = np.clip(hgt * 1.9 - .95, 0, 1)[..., None] * (.55 + .45 * np.clip(n2 * .5 + .5, 0, 1))[..., None]; c = c * (1 - t) + np.array(light)[None, None] * t
    c *= (1 + np.clip(gx * 1.6, -.28, .28))[..., None]
    m = np.clip((n2 * .7 + wp * .5 + (hgt - .5) * .9 - .8) * 1.7, 0, 1)[..., None] * .75; c = c * (1 - m) + np.array(moss)[None, None] * (.7 + .5 * hgt)[..., None] * m
    COL[:, x0:x1, :3] = np.clip(c, 0, 1); COL[:, x0:x1, 3] = 1; NM[:, x0:x1, 0] = np.clip(.5 - gx * 1.5, 0, 1); NM[:, x0:x1, 1] = np.clip(.5 - gy * 1.5, 0, 1); NM[:, x0:x1, 2] = 0; NM[:, x0:x1, 3] = .45 + .55 * np.clip(hgt * 1.6, 0, 1)

bark('kora_o', hexc(0x5a4f42), hexc(0x948670), hexc(0xbfb196), hexc(0x71893f), 4.5, 3, 5)
bark('kora_s', hexc(0x4a3024), hexc(0x845940), hexc(0xb38560), hexc(0x5d7c38), 2.6, 5, 5)
bake('o1', cluster('o', 17, .15, .060, 8, 'dlugi', .37)); bake('o2', cluster('o', 21, .135, .058, 7, 'dlugi', .385)); bake('oG', cluster('o', 70, .078, .033, 6, 'dlugi', .425))
bake('s1', cluster('s', 22, .118, .070, 6, 'owal', .39)); bake('s2', cluster('s', 26, .108, .062, 6, 'owal', .40)); bake('sG', cluster('s', 86, .060, .036, 5, 'owal', .44))
bake('paproc', frond('p')); bake('palma', frond('p', 30, True)); bake('banan', single('banan')); bake('szeroki', single('szeroki')); bake('monstera', monstera())
for k in ('pnacze1', 'pnacze2', 'broda', 'sznur'): bake(k, vine(k))
bake('sciolka', litter()); bake('runo', sprouts())

enc = lambda x: np.where(x <= .0031308, x * 12.92, 1.055 * np.maximum(x, 1e-6) ** (1 / 2.4) - .055)
def save(a, f):
    im = bpy.data.images.new('o', S, S, alpha=True); im.colorspace_settings.name = 'Non-Color'; im.alpha_mode = 'STRAIGHT'; im.pixels.foreach_set(np.clip(a, 0, 1).astype(np.float32).ravel()); im.filepath_raw = f; im.file_format = 'PNG'; im.save(); print('ZAPIS', f, flush=True)
C2 = COL.copy(); C2[..., :3] = enc(np.clip(COL[..., :3], 0, 1)); save(C2, os.path.join(OUT, 'nemea_kolor.png')); save(NM, os.path.join(OUT, 'nemea_nm.png'))
