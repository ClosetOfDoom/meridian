# FORGE3: Duch Slonca. Ptak z cialem, szyja, glowa i dziobem, skrzydla ze szkieletem (ramie, przedramie, dlon) i warstwami lotek i pokryw, ogon z trzech lancuchow kosci.
# Uklad jak w grze (motion/corona.js phoenix): +Z przod, +Y gora, rozpietosc ok. 13.5 j., ogon do z = -9. Animacja kosci i material w motion/sun-spirit.js.
# Kolory wierzcholkow = barwa piora (liniowo), uv = (w poprzek 0..1, wzdluz 0..1; czesci bez piora maja u = .5), 1 siatka = 1 draw call.
# blender -b --factory-startup --python tools/assets/forge_phoenix.py -- --blend wy.blend --glb wy.glb
import sys, os, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
import bpy_common as C
A = C.parse(C.args_after_dashes(), {'--blend': str, '--glb': str})
bpy.ops.wm.read_factory_settings(use_empty=True)
v3 = lambda *a: np.array(a, float); lerp = lambda a, b, t: a + (b - a) * t; nz = lambda v: v / (np.linalg.norm(v) + 1e-9)
rnd = np.random.default_rng(5)
CRIM, EMBER, ORAN, GOLD, PALE, TEAL = v3(.10, .003, .004), v3(.30, .010, .003), v3(.66, .070, .003), v3(.88, .27, .010), v3(1.0, .56, .11), v3(.008, .27, .30)

# --- kosci: nazwa -> (glowa, rodzic) ---
S, E, W, H = v3(.34, .32, .38), v3(1.55, .62, -.02), v3(2.95, .92, .52), v3(3.95, .98, .34)
bones = {'root': (v3(0, .1, -.2), None), 'chest': (v3(0, .14, .25), 'root'), 'neck1': (v3(0, .34, .92), 'chest'), 'neck2': (v3(0, .72, 1.34), 'neck1'), 'head': (v3(0, 1.08, 1.68), 'neck2'), 'jaw': (v3(0, 1.08, 1.98), 'head'), 'leg': (v3(0, -.25, -.35), 'root')}
for s, n in ((1, 'R'), (-1, 'L')):
    f = v3(s, 1, 1); bones['arm' + n] = (S * f, 'chest'); bones['fore' + n] = (E * f, 'arm' + n); bones['hand' + n] = (W * f, 'fore' + n)
NT = 6
for c, x in (('C', 0), ('A', -.16), ('B', .16)):
    for i in range(NT):
        t = i / NT; bones[f'tail{c}{i}'] = (v3(x * (1 + 5 * t), .05 - 1.5 * t * t, -1.35 - 7.2 * t), 'root' if i == 0 else f'tail{c}{i-1}')
V, F, COL, UV, WG = [], [], [], [], []


def add(vs, fs, cs, uv, wg):
    o = len(V); V.extend(vs); F.extend([tuple(i + o for i in f) for f in fs]); COL.extend(cs); UV.extend(uv); WG.extend(wg)


def feather(a, tip, width, up, c0, c1, c2, wg, n=7, curl=0., camber=.2, shape=.75, edge=EMBER, sag=0., notch=.0, eye=False):
    """pioro: stosina podniesiona, choragiewki opadaja na boki; c0 nasada, c1 srodek, c2 koniec; wg(t) -> {kosc: waga}"""
    d = tip - a; L = np.linalg.norm(d); d = d / L; side = nz(np.cross(d, up)); u2 = nz(np.cross(side, d)); vs, fs, cs, uv, w = [], [], [], [], []
    for i in range(n + 1):
        t = i / n; prof = math.sin(math.pi * min(1, t * .93 + .07) ** shape) ** .62 if not eye else .52 + .95 * math.exp(-((t - .87) / .075) ** 2) * (1 if t < 1 else .0) - (.30 if t < .04 else 0)
        if t == 1:
            prof = .03
        p = a + d * L * t + u2 * (curl * L * t * t - sag * L * math.sin(math.pi * t)); hw = width * prof
        c = lerp(c0, c1, min(1, t * 2)) if t < .5 else lerp(c1, c2, (t - .5) * 2)
        for j, k in enumerate((-1, 0, 1)):
            jag = -notch * L / n * (i % 2) * abs(k)
            vs.append(p + side * k * hw - u2 * abs(k) * hw * camber + u2 * (0 if k else .10 * width) + d * jag)
            q = lerp(c, PALE, .28) if k == 0 else lerp(c, edge, .50)
            if eye: q = lerp(q, TEAL * (1.15 if k else .55), math.exp(-((t - .87) / .045) ** 2))      # oko: czysty turkus, ciemniejsza zrenica na stosinie
            cs.append(q); uv.append((.5 + .5 * k, t)); w.append(wg(t))
        if i:
            o = 3 * i
            for j in (0, 1):
                fs.append((o - 3 + j, o - 2 + j, o + j + 1, o + j))
    add(vs, fs, cs, uv, w)


def tube(pts, rad, cols, wgs, n=10, sy=1., vtop=None):
    """tulow i konczyny: przekroje kolowe wzdluz lamanej"""
    pts = [np.asarray(p, float) for p in pts]; vs, fs, cs, uv, w = [], [], [], [], []
    for i, p in enumerate(pts):
        d = nz(pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]); r = nz(np.cross(d, v3(0, 1, .001))) if abs(d[1]) < .95 else v3(1, 0, 0); u = nz(np.cross(r, d))
        for j in range(n):
            a = 2 * math.pi * j / n; q = math.cos(a)
            vs.append(p + rad[i] * (r * math.sin(a) + u * q * sy)); cs.append(cols[i] * (.75 + .35 * q)); uv.append((.5, .5)); w.append(wgs[i])
        if i:
            for j in range(n):
                k = (j + 1) % n; fs.append((n * (i - 1) + j, n * i + j, n * i + k, n * (i - 1) + k))
    fs.append(tuple(range(n))); fs.append(tuple(range(n * (len(pts) - 1), n * len(pts)))[::-1]); add(vs, fs, cs, uv, w)


# --- tulow ---
SP = [(v3(0, .02, -1.75), .08, 'root'), (v3(0, .04, -1.25), .27, 'root'), (v3(0, .05, -.65), .43, 'root'), (v3(0, .08, -.05), .52, 'root'), (v3(0, .15, .45), .50, 'chest'), (v3(0, .30, .88), .37, 'chest'),
      (v3(0, .52, 1.17), .26, 'neck1'), (v3(0, .78, 1.38), .205, 'neck2'), (v3(0, 1.0, 1.56), .19, 'neck2'), (v3(0, 1.15, 1.76), .225, 'head'), (v3(0, 1.17, 1.98), .19, 'head'), (v3(0, 1.13, 2.14), .11, 'head')]
bodyc = [CRIM, EMBER, EMBER, EMBER, ORAN * .8, ORAN, lerp(ORAN, GOLD, .4), GOLD, GOLD, lerp(GOLD, PALE, .3), GOLD, GOLD]
order = ['root', 'chest', 'neck1', 'neck2', 'head']


def bw(z):                 # miekkie wagi wzdluz tulowia i szyi
    k = [(-.2, 0), (.35, 1), (.98, 2), (1.38, 3), (1.72, 4)]
    if z <= k[0][0]: return {'root': 1}
    for (a, i), (b, j) in zip(k, k[1:]):
        if z < b:
            t = (z - a) / (b - a); t = t * t * (3 - 2 * t); return {order[i]: 1 - t, order[j]: t}
    return {'head': 1}


tube([p for p, _, _ in SP], [r for _, r, _ in SP], bodyc, [bw(p[2]) for p, _, _ in SP], 14, 1.05)
P = np.array([p for p, _, _ in SP]); R = np.array([r for _, r, _ in SP]); LEN = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
at = lambda s: np.array([np.interp(s, LEN, P[:, i]) for i in range(3)])
rows = 17
for i in range(rows):      # rzedy piorek od ogona do szyi (dachowka): koniec w strone ogona
    s = lerp(.35, LEN[9] - .02, i / (rows - 1)); p = at(s); d = nz(at(s + .05) - at(s - .05)); r = np.interp(s, LEN, R); x = v3(1, 0, 0); u = nz(np.cross(d, x)) * -1
    if u[1] < 0: u = -u
    n = max(7, int(r * 27)); size = .20 + .55 * r
    for j in range(n):
        a = 2 * math.pi * (j + .5 * (i % 2)) / n; o = x * math.sin(a) + u * math.cos(a); root = p + o * r * 1.0; tip = root - d * size + o * size * .17
        c = np.array([np.interp(s, LEN, np.array(bodyc)[:, k]) for k in range(3)]) * (.85 + .3 * rnd.random()); belly = max(0, -math.cos(a)); c = lerp(c, CRIM, .45 * belly)
        w = bw(p[2]); feather(root, tip, size * .33, o, c * .55, c, lerp(c, GOLD, .65), lambda t, w=w: w, n=3, camber=.35, shape=.55)
# --- glowa: dziob, oczy, brwi, czub ---
hd = lambda t: {'head': 1}
beak = [(v3(0, 1.17, 2.08), .125), (v3(0, 1.18, 2.24), .10), (v3(0, 1.14, 2.40), .066), (v3(0, 1.05, 2.51), .034), (v3(0, .94, 2.545), .006)]
tube([p for p, _ in beak], [r for _, r in beak], [GOLD, GOLD * .8, ORAN * .6, EMBER * .6, CRIM * .5], [{'head': 1}] * 5, 8, .9)
tube([v3(0, 1.055, 2.05), v3(0, 1.03, 2.22), v3(0, 1.0, 2.36)], [.085, .06, .01], [GOLD * .7, ORAN * .5, EMBER * .5], [{'jaw': 1}] * 3, 8, .6)
for s in (-1, 1):
    tube([v3(s * .165, 1.20, 2.02), v3(s * .205, 1.205, 2.025)], [.062, .040], [CRIM * .15] * 2, [{'head': 1}] * 2, 10); tube([v3(s * .195, 1.205, 2.03), v3(s * .222, 1.208, 2.035)], [.036, .016], [v3(1.4, 2.6, 2.6)] * 2, [{'head': 1}] * 2, 8)
    feather(v3(s * .10, 1.27, 2.13), v3(s * .30, 1.34, 1.70), .055, v3(s, .9, 0), ORAN, GOLD, PALE, hd, n=4)
    for i in range(3):
        feather(v3(s * .15, 1.10 - .06 * i, 1.9), v3(s * (.36 + .05 * i), 1.02 - .16 * i, 1.38 - .05 * i), .075, v3(s, .3, 0), ORAN, GOLD, PALE, hd, n=4)
for i in range(7):
    k = i - 3; q = abs(k) / 3; feather(v3(.025 * k, 1.36 - .02 * q, 1.90 - .03 * q), v3(.19 * k, 2.12 - .30 * q, 1.02 + .06 * q), .072, v3(0, .7, 1), ORAN, GOLD, TEAL * 1.1 if i % 2 else PALE, hd, n=7, curl=-.16, edge=ORAN)
# --- nogi podkulone ---
for s in (-1, 1):
    lg = {'leg': 1}
    tube([v3(s * .24, -.22, -.30), v3(s * .27, -.44, -.52), v3(s * .26, -.52, -.85)], [.20, .15, .06], [EMBER, EMBER, GOLD * .6], [lg] * 3, 8); tube([v3(s * .26, -.52, -.85), v3(s * .25, -.50, -1.25)], [.05, .042], [GOLD * .5] * 2, [lg] * 2, 6)
    for j in range(5):
        a = -1 + j * .5; feather(v3(s * .26 + .12 * a, -.36, -.35), v3(s * .27 + .16 * a, -.60, -.95), .085, v3(a, -1, 0), CRIM, EMBER, ORAN, lambda t: lg, n=3)
    for a in (-.5, 0, .5):
        tube([v3(s * .25, -.50, -1.23), v3(s * .25 + .13 * a, -.55, -1.42), v3(s * .25 + .17 * a, -.66, -1.50)], [.034, .028, .005], [GOLD * .5, GOLD * .4, CRIM * .3], [lg] * 3, 5)
# --- skrzydla ---
for s, nm in ((1, 'R'), (-1, 'L')):
    f = v3(s, 1, 1); sh, fo, ha = 'arm' + nm, 'fore' + nm, 'hand' + nm
    line = [S, E, W, H]; seg = np.array([0, *np.cumsum([np.linalg.norm(b - a) for a, b in zip(line, line[1:])])])
    def along(q):          # q 0 (bark) .. 1 (koniec dloni)
        t = q * seg[-1]; return np.array([np.interp(t, seg, [p[i] for p in line]) for i in range(3)])
    qE, qW = seg[1] / seg[-1], seg[2] / seg[-1]
    def ww(q):
        for c, a, b in ((qE, sh, fo), (qW, fo, ha)):
            if abs(q - c) < .09:
                t = (q - c + .09) / .18; return {a: 1 - t, b: t}
        return {sh: 1} if q < qE else {fo: 1} if q < qW else {ha: 1}
    ang = lambda q: math.radians(np.interp(q, [0, qE, qW, qW + .06, 1], [104, 96, 80, 64, 9]))      # kierunek piora: 0 = na zewnatrz, 90 = do tylu
    leng = lambda q: np.interp(q, [0, qE, qW, .9, 1], [1.45, 2.15, 2.65, 3.15, 2.85])
    rise = lambda q: np.interp(q, [0, qW, 1], [-.10, -.06, .10])
    def quill(q, k, dy, w_, cols, n, curl, g=0., notch=0.):
        a = ang(q) + g; L = leng(q) * k; r = along(q) + v3(0, dy, 0); d = v3(math.cos(a), rise(q), -math.sin(a)); feather(r * f, (r + d * L) * f, w_, v3(0, 1, 0), *cols, lambda t, w=ww(q): w, n=n, curl=curl, camber=.14 if dy >= 0 else -.1, notch=notch, shape=.62)
    NF = 24
    for i in range(NF):    # lotki: 11 w dloni, 13 na przedramieniu i ramieniu
        q = lerp(.10, 1, (i / (NF - 1)) ** .86); alt = i % 3 == 0
        quill(q, 1, -.004 * (i % 2), .205 + .03 * (q < qW), (CRIM, EMBER if alt else lerp(EMBER, ORAN, .6), GOLD if not alt else lerp(ORAN, GOLD, .5)), 9, .05, notch=.10)
    for row, (N, k, dy, w_, cols) in enumerate(((22, .56, .05, .17, (EMBER, ORAN, GOLD)), (20, .36, .095, .135, (ORAN * .8, lerp(ORAN, GOLD, .5), PALE)), (18, .22, .13, .105, (ORAN, GOLD, TEAL if False else PALE)), (22, .50, -.05, .17, (CRIM, EMBER, ORAN)), (18, .27, -.085, .13, (EMBER, ORAN, GOLD)))):
        for i in range(N):
            c = [x * (.85 + .3 * rnd.random()) for x in cols]
            if row == 1 and i % 4 == 2: c[2] = TEAL * 1.15                                        # turkusowe akcenty jak w starej wersji
            quill(lerp(.03, .985, i / (N - 1)), k, dy, w_, c, 4, .03, .05 * ((i % 2) - .5))
    qs = [0, .12, .25, qE, .5, .62, qW, .88, 1]; tube([(along(q) + v3(0, .03, .03)) * f for q in qs], [.24, .19, .15, .135, .115, .11, .115, .08, .02], [ORAN * .8, ORAN, ORAN, lerp(ORAN, GOLD, .5), GOLD, GOLD, GOLD, PALE, PALE], [ww(q) for q in qs], 8, .8)
    for i in range(13):    # drobne piorka krawedzi natarcia
        q = lerp(.02, .97, i / 12); r = along(q) + v3(0, .10, .10); feather(r * f, (r + v3(.10 + .1 * q, .05, -.42)) * f, .085, v3(0, 1, .4), GOLD, PALE, PALE, lambda t, w=ww(q): w, n=3, camber=.3)
# --- ogon: 9 sterowek i 7 wsteg z okiem ---
def tw(c, t):
    k = min(NT - 1.001, max(0, t * NT)); i = int(k); u = k - i; o = {f'tail{c}{i}': 1 - u}; o[f'tail{c}{min(NT-1, i+1)}'] = o.get(f'tail{c}{min(NT-1, i+1)}', 0) + u; return o
for i in range(9):
    k = i - 4; q = abs(k) / 4; c = 'C' if abs(k) < 2 else 'B' if k > 0 else 'A'
    feather(v3(.05 * k, .10 - .03 * q, -1.35), v3(.42 * k, -.42 - .1 * q, -3.9 + 1.0 * q), .21, v3(0, 1, 0), CRIM, ORAN * .9, GOLD, lambda t, c=c: tw(c, t * .34), n=8, camber=.16, notch=.12)
for i in range(7):
    k = i - 3; q = abs(k) / 3; c = 'C' if k == 0 else 'B' if k > 0 else 'A'; mix = 1 if abs(k) > 1 else .5 if k else 1
    def wf(t, c=c, mix=mix):
        a = tw(c, t * (1 - .0 * q)); return a if mix == 1 else {**{b: v * .5 for b, v in a.items()}, **{b: v * .5 for b, v in tw('C', t).items()}}
    feather(v3(.045 * k, .06, -1.45), v3(.80 * k, -1.65 + .25 * q, -8.95 + 1.9 * q), .20, v3(0, 1, 0), EMBER, ORAN, GOLD, wf, n=26, camber=.18, eye=True, edge=CRIM)

# --- siatka, szkielet, eksport (gra -> Blender: x, -z, y) ---
G = lambda p: (p[0], -p[2], p[1])
me = bpy.data.meshes.new('sun_spirit'); me.from_pydata([G(v) for v in V], [], F); ob = bpy.data.objects.new('sun_spirit', me); bpy.context.collection.objects.link(ob)
ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.concatenate([np.array(COL), np.ones((len(COL), 1))], 1).astype(np.float32).ravel()); me.color_attributes.active_color_index = me.color_attributes.render_color_index = 0
ul = me.uv_layers.new(name='UV'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); ul.data.foreach_set('uv', np.array(UV)[vi].astype(np.float32).ravel())
for p in me.polygons: p.use_smooth = True
# Background = eksport KHR_materials_unlit, tak jak rysuje gra (MeshBasicMaterial)
m = bpy.data.materials.new('sun_spirit'); m.use_nodes = True; m.use_backface_culling = False; nt = m.node_tree; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; b = nt.nodes.new('ShaderNodeBackground'); nt.nodes.remove(nt.nodes['Principled BSDF']); nt.links.new(a.outputs[0], b.inputs['Color']); nt.links.new(b.outputs[0], next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL').inputs['Surface']); me.materials.append(m)
arm = bpy.data.objects.new('SunRig', bpy.data.armatures.new('SunRig')); bpy.context.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, (h, par) in bones.items():
    b = arm.data.edit_bones.new(n); b.head = G(h); b.tail = G(h + v3(0, 0, .3))
    if par: b.parent = arm.data.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')
vg = {n: ob.vertex_groups.new(name=n) for n in bones}
for i, w in enumerate(WG):
    for n, x in w.items():
        if x > .004: vg[n].add([i], x, 'REPLACE')
ob.parent = arm; ob.modifiers.new('a', 'ARMATURE').object = arm
me.calc_loop_triangles(); print('ZAPIS sun_spirit', len(me.loop_triangles), 'tri', len(V), 'wierzch.', len(bones), 'kosci')
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend']), compress=True); bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.abspath(A['--glb']), export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_vertex_color='ACTIVE')
