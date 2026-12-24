# FORGE3: trzy sylwetki mieszkanca z jednego modelu Meshy (npc_nemea, npc_sarga, npc_velin). body0 = oryginal bez zmian geometrii, body1 = krepy tragarz
# z ladunkiem i broda, body2 = starszyzna w dlugiej szacie, narzucie i nakryciu glowy. Wspolny szkielet, klipy i jedna tekstura: atlas oryginalu + pasek 1024x128
# z osmioma materialami (slomka, drewno, skora, dwie tkaniny, wlosy, futro, metal). Proporcje: skalowanie prostopadle do osi kazdej kosci, mieszane wagami skory.
# blender -b --factory-startup --python tools/assets/forge_villager.py -- --in assets/meshy/npc_nemea.glb --kind nemea --blend wy.blend --glb wy.glb
import os, sys, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from mathutils import Vector
import bpy_common as C
from forge_kit import noise, hsh, save_image
A = C.parse(C.args_after_dashes(), {'--in': str, '--kind': str, '--blend': str, '--glb': str}); K = A['--kind']
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(A['--in']), bone_heuristic='BLENDER')
scn = list(bpy.context.scene.objects); arm = next(o for o in scn if o.type == 'ARMATURE'); ob = next(o for o in scn if o.type == 'MESH' and o.find_armature())
bpy.context.view_layer.update(); M = np.array(ob.matrix_world); MI = np.linalg.inv(M); me = ob.data
joint = {b.name: np.array(arm.matrix_world @ b.head_local) for b in arm.data.bones}
gn = [g.name for g in ob.vertex_groups]; N0 = len(me.vertices)
co = np.array([(M @ np.append(v.co, 1))[:3] for v in me.vertices]); W = np.zeros((N0, len(gn)))
for i, v in enumerate(me.vertices):
    for g in v.groups:
        W[i, g.group] = g.weight
W /= W.sum(1, keepdims=True)
# --- tekstura: oryginal 1024x1024 u gory, pasek 1024x128 na dole ---
mat = me.materials[0]; nt = mat.node_tree; tn = next(n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image); im = tn.image
base = np.array(im.pixels[:], np.float32).reshape(im.size[1], im.size[0], im.channels)[..., :3]
S = 128; PAL = {'nemea': ((.10, .42, .40), (.93, .62, .20)), 'sarga': ((.18, .46, .52), (.72, .18, .14)), 'velin': ((.20, .34, .56), (.76, .30, .22))}[K]
yy, xx = np.mgrid[0:S, 0:S] / S; P = np.stack([xx, yy, xx * 0], 2); n1, n2 = noise(P * 9 + 3), noise(P * np.array([4, 60, 1]) + 7)
mk = lambda c, m: np.clip(np.array(c)[None, None] * m[..., None], 0, 1); weave = lambda f: .72 + .34 * np.where((np.floor(xx * f) + np.floor(yy * f)) % 2, np.abs(np.sin(xx * f * math.pi)), np.abs(np.sin(yy * f * math.pi)))
fold = .90 + .11 * np.sin(xx * 6.283 * 6 + 2 * n1); hem = (yy < .12) | ((yy > .16) & (yy < .19)); zig = np.abs((xx * 8) % 1 - .5) * 2 * .10 + .24
def cloth(c, d):
    a = mk(c, fold * (.9 + .2 * n1)); a[hem | (np.abs(yy - zig) < .016)] = np.array(d) * .95; return a
sw = [mk((.86, .66, .34), weave(14)), mk((.46, .28, .16), .7 + .5 * n2), mk((.44, .24, .13), .85 + .3 * n1), cloth(PAL[0], PAL[1]), cloth(PAL[1], (.96, .88, .66)),
      mk({'nemea': (.60, .58, .54), 'sarga': (.30, .22, .18), 'velin': (.90, .92, .96)}[K], .62 + .55 * noise(P * np.array([40, 5, 1]))), mk((.80, .70, .58), .62 + .6 * noise(P * np.array([34, 16, 1]))), mk((.93, .70, .28), .75 + .4 * n1)]
STRAW, WOOD, LEATH, CLA, CLB, HAIR, FUR, METAL = range(8)
tex = np.concatenate([np.concatenate(sw, 1), base], 0); H = tex.shape[0]
img = save_image('npc_' + K, tex, 'sRGB', C.tmpdir()); tn.image = img
uvs = me.uv_layers.active.data; a = np.empty(len(uvs) * 2, np.float32); uvs.foreach_get('uv', a); a = a.reshape(-1, 2); a[:, 1] = (a[:, 1] * 1024 + S) / H; uvs.foreach_set('uv', a.ravel())


class Extra:
    """dodatki: bryly z UV w probce paska i wagami do kosci"""
    def __init__(s): s.v, s.f, s.uv, s.w = [], [], [], []
    def grid(s, rows, sw, w, close=True, cap=False, ur=1.0):
        """rows: lista pierscieni punktow (rowna liczba); w: dict albo funkcja(punkt) -> dict"""
        o = len(s.v); n = len(rows[0]); R = len(rows); m = n + (1 if close else 0)
        for i, r in enumerate(rows):
            for j in range(m):
                p = np.asarray(r[j % n], float); s.v.append(p); s.uv.append(((sw + .04 + .92 * (1 - abs(1 - (2 * ur * j / (m - 1)) % 2))) * S / 1024, (.04 + .92 * i / max(1, R - 1)) * S / H)); s.w.append(w(p) if callable(w) else w)
        for i in range(R - 1):
            for j in range(m - 1):
                a, b = o + i * m + j, o + (i + 1) * m + j; s.f.append((a, a + 1, b + 1, b))
        if cap:
            for i in (0, R - 1):
                c = len(s.v); s.v.append(np.mean(rows[i], 0)); s.uv.append(((sw + .5) * S / 1024, .5 * S / H)); s.w.append(w(s.v[-1]) if callable(w) else w)
                for j in range(m - 1):
                    q = o + i * m + j; s.f.append((q, c, q + 1) if i == 0 else (q, q + 1, c))
    def ring(s, c, rx, ry, n=16, tilt=0., wob=0., ph=0.):
        c = np.asarray(c, float); return [c + np.array([rx * (1 + wob * math.sin(5 * t + ph)) * math.sin(t), -ry * (1 + wob * math.sin(5 * t + ph)) * math.cos(t), tilt * math.cos(t)]) for t in np.arange(n) * 2 * math.pi / n]
    def lathe(s, c, prof, sw, w, n=16, ky=1., cap=True, tilt=0., ur=1.0): s.grid([s.ring(np.add(c, (0, 0, z)), r, r * ky, n, tilt * r) for z, r in prof], sw, w, cap=cap, ur=ur)
    def tube(s, pts, r, sw, w, n=6):
        pts = [np.asarray(p, float) for p in pts]; rows = []
        for i, p in enumerate(pts):
            d = Vector(pts[min(i + 1, len(pts) - 1)] - pts[max(0, i - 1)]); q = d.to_track_quat('Z', 'Y'); rr = r[i] if hasattr(r, '__len__') else r
            rows.append([p + np.array(q @ Vector((rr * math.cos(t), rr * math.sin(t), 0))) for t in np.arange(n) * 2 * math.pi / n])
        s.grid(rows, sw, w, cap=True)
    def ball(s, c, r, sw, w, n=8, k=(1, 1, 1)):
        c = np.asarray(c, float); s.grid([[c + r * np.array([math.sin(p) * math.sin(t) * k[0], -math.sin(p) * math.cos(t) * k[1], -math.cos(p) * k[2]]) for t in np.arange(n) * 2 * math.pi / n] for p in np.linspace(.12, math.pi - .12, 6)], sw, w, cap=True)


def shape(torso, arms, legs, head=1., belly=0., chest=0.):
    """D_b(v): skala prostopadla do osi kosci, wynik = suma wag * D_b(v)"""
    out = np.zeros_like(co)
    for g, n in enumerate(gn):
        w = W[:, g:g + 1]; h = joint[n]; v = co.copy()
        if n in ('Hips', 'Spine', 'Spine01', 'Spine02'):
            v[:, 0] = h[0] + (co[:, 0] - h[0]) * torso[0]; v[:, 1] = h[1] + (co[:, 1] - h[1]) * torso[1]
        elif n in ('neck', 'Head', 'head_end', 'headfront'): v = joint['neck'] + (co - joint['neck']) * head
        else:
            ch = [b.name for b in arm.data.bones[n].children]; e = joint[ch[0]] if ch else h + (h - joint[arm.data.bones[n].parent.name]); d = e - h; d = d / np.linalg.norm(d); k = arms if ('Arm' in n or 'Hand' in n or 'Shoulder' in n) else legs
            q = co - h; al = (q @ d)[:, None] * d; v = h + al + (q - al) * k
        out += w * v
    tw = W[:, [gn.index(n) for n in ('Hips', 'Spine', 'Spine01', 'Spine02')]].sum(1); fr = np.clip(-(co[:, 1] - .041) * 9, 0, 1)
    out[:, 1] -= tw * fr * (belly * np.exp(-((co[:, 2] - 1.06) / .13) ** 2) + chest * np.exp(-((co[:, 2] - 1.32) / .1) ** 2)); return out


def surf(z, ang, body, r0=.05):     # promien ciala (torsu) na wysokosci z w kierunku ang: percentyl odleglosci wierzcholkow
    t = W[:, [i for i, n in enumerate(gn) if 'Arm' not in n and 'Hand' not in n and 'Shoulder' not in n]].sum(1) > .6
    s = t & (abs(body[:, 2] - z) < .045); q = body[s] - np.array([0, .041, 0]); a = np.arctan2(q[:, 0], -q[:, 1]); d = np.abs((a - ang + math.pi) % (2 * math.pi) - math.pi) < .45
    r = np.hypot(q[:, 0], q[:, 1])[d]; return max(r0, np.percentile(r, 92)) if len(r) else r0


def side(x, z, body, front=True):      # polozenie przodu / plecow tulowia w punkcie (x, z)
    t = W[:, [i for i, n in enumerate(gn) if 'Arm' not in n and 'Hand' not in n and n not in ('Head', 'neck')]].sum(1) > .6
    for d in (.03, .06, .1):
        q = body[t & (abs(body[:, 0] - x) < d) & (abs(body[:, 2] - z) < d), 1]
        if len(q) > 3: return q.min() if front else q.max()
    return -.12 if front else .16


back = {'Spine01': .5, 'Spine': .5}; HEAD = {'Head': 1}
def legs_w(p):      # szata: biodra u gory, nizej uda i lydki z miekkim podzialem lewa/prawa
    t = np.clip((1.0 - p[2]) / .32, 0, 1); k = np.clip((.62 - p[2]) / .3, 0, 1) * .75; L = np.clip(.5 + p[0] / .22, 0, 1); L = L * L * (3 - 2 * L); r = 1 - .8 * t
    return {'Hips': r, 'LeftUpLeg': (1 - r) * L * (1 - k), 'RightUpLeg': (1 - r) * (1 - L) * (1 - k), 'LeftLeg': (1 - r) * L * k, 'RightLeg': (1 - r) * (1 - L) * k}


def robe(x, body, z0, z1, r1, sw, n=26, waves=9, amp=.05):
    rows = []; Z = np.linspace(z0, z1, 9); T = np.arange(n) * 2 * math.pi / n
    for z in Z:
        t = (z0 - z) / (z0 - z1); lim = [max(surf(z + d, a + e, body) for d in (-.05, 0, .05) for e in (-.15, 0, .15)) + (.045 if K == 'velin' else .03) if z > .36 else 0 for a in T]; rows.append([np.array([0, .041, z]) + np.array([math.sin(a), -math.cos(a) * .92, 0]) * max(l, (max(surf(z0, a, body) + .012, .10) * (1 - t) + r1 * t ** .8 * (1 if t else 0)) * (1 + amp * t * math.sin(a * waves))) for a, l in zip(T, lim)])
    rows = rows[::-1]                  # wiersz 0 (v = 0) to dolny brzeg z haftem
    x.grid(rows, sw, legs_w, ur=2.0)


def mantle(x, body, zt, zb, sw, out=.03, n=22, front=0.):
    """narzuta na ramiona: pierscienie od szyi, opada poza barki"""
    prof = [(1, .085, .085), (.72, .20, .125), (.40, .285, .175), (0, .315, .215)]; rows = []
    for t, rx, ry in prof[::-1]: rows.append([p + np.array([0, .035, 0]) for p in x.ring((0, 0, zb + (zt - zb) * t), rx + out, ry + out, n, wob=.035 * (1 - t), tilt=.03 * (1 - t))])
    def w(p):
        k = np.clip((abs(p[0]) - .16) / .20, 0, 1) * .55; return {'Spine': 1 - k, 'LeftArm' if p[0] > 0 else 'RightArm': k}
    x.grid(rows, sw, w, ur=2.0)


def beard(x, y, z, L, w_):
    rows = []
    for t in np.linspace(0, 1, 5): rows.append([np.array([w_ * (1 - t ** 1.6) * math.sin(a), y - .035 * math.cos(a) * (1 - .5 * t) - .012 * t, z - L * t]) for a in np.arange(9) * 2 * math.pi / 9])
    x.grid(rows[::-1], HEAD and HAIR, {'Head': .8, 'neck': .2}, cap=True)


face = co[(W[:, gn.index('Head')] > .5) & (abs(co[:, 0]) < .04) & (co[:, 2] < 1.62) & (co[:, 2] > 1.52)][:, 1].min(); top = co[:, 2].max(); hx = np.abs(co[(co[:, 2] > 1.66)][:, 0]).max()
b1 = shape((1.40, 1.32), 1.34, 1.32, 1.05, belly=.10); b2 = shape((.95, .96), .90, .92, .98); e1, e2 = Extra(), Extra(); yb = lambda b, z: side(0, z, b, False)
if K == 'velin':                         # plaszcz schowany pod szata zwezony, zeby nie wychodzil przez nia w biegu
    noarm = W[:, [i for i, n in enumerate(gn) if 'Arm' in n or 'Hand' in n]].sum(1) < .3; k = np.where(noarm, np.clip((.96 - b2[:, 2]) / .08, 0, 1) * np.clip((b2[:, 2] - .42) / .06, 0, 1), 0)[:, None]; b2[:, :2] = b2[:, :2] * (1 - .26 * k) + np.array([0, .03]) * .26 * k
    for q in (-1, 1):                    # mankiet buta tez pod szate
        m = noarm & (b2[:, 0] * q > .01) & (b2[:, 2] > .16) & (b2[:, 2] < .46); c = b2[m, :2].mean(0); h = np.clip((b2[m, 2] - .16) / .05, 0, 1)[:, None]; b2[m, :2] = c + (b2[m, :2] - c) * (1 - .34 * h)
# --- body1: tragarz ---
if K == 'nemea':
    e1.lathe((0, .035, top - .10), [(0, .40), (.012, .405), (.05, .29), (.10, .17), (.155, .10), (.205, .03)], STRAW, HEAD, 20, ur=3); e1.lathe((0, .035, top - .075), [(0, .165), (.03, .16)], CLB, HEAD, 16, cap=False)
    y = yb(b1, 1.25) + .13; e1.lathe((0, y, .98), [(0, .115), (.02, .13), (.2, .165), (.40, .195), (.43, .205), (.45, .20), (.45, .165)], STRAW, back, 16, .86, ur=3)
    for i in range(9): t = i * 2.4; r = .105 * (i % 3 != 0); e1.ball((r * math.sin(t), y + r * math.cos(t), 1.45 + .022 * (i % 2)), .058, [CLB, METAL, CLB][i % 3], back, 7)
elif K == 'sarga':
    e1.tube([(-.74, .10, 1.49), (-.4, .085, 1.535), (0, .10, 1.55), (.4, .085, 1.535), (.74, .10, 1.49)], [.018, .024, .028, .024, .018], WOOD, {'Spine': 1}, 7)
    for s in (-1, 1):
        for d in (-.07, .07): e1.tube([(s * .71, .10, 1.49), (s * .71 + d, .10, 1.04)], .006, LEATH, {'Spine': 1}, 4)
        e1.lathe((s * .71, .10, .62), [(0, .07), (.03, .10), (.16, .15), (.26, .155), (.34, .11), (.38, .075), (.42, .095), (.43, .08)], CLB if s > 0 else METAL, {'Spine': 1}, 14, ur=2)
else:
    y = yb(b1, 1.2) + .10; e1.grid([[np.array([sx * .19, y + sy * .115, z]) for sx, sy in ((-1, -1), (-1.1, 0), (-1, 1), (0, 1.15), (1, 1), (1.1, 0), (1, -1), (0, -1))] for z in (.92, .95, 1.2, 1.42, 1.45)], LEATH, back, cap=True, ur=2)
    e1.tube([(-.33, y + .01, 1.53), (-.30, y + .01, 1.53), (.30, y + .01, 1.53), (.33, y + .01, 1.53)], [.05, .088, .088, .05], FUR, back, 10); e1.tube([(-.27, y, .87), (.27, y, .87)], .06, CLB, back, 9)
    for s in (-1, 1):                    # rakiety sniezne po bokach plecaka
        R = [np.array([s * .235, y + .10 * math.sin(t), 1.20 + .23 * math.cos(t)]) for t in np.linspace(0, 2 * math.pi, 13)]; e1.tube(R, .012, WOOD, back, 5)
        for d in (-.12, -.04, .04, .12): c = .10 * math.sqrt(max(0, 1 - (d / .23) ** 2)); e1.tube([(s * .235, y - c, 1.2 + d), (s * .235, y + c, 1.2 + d)], .006, LEATH, back, 4)
if K != 'sarga':                         # szelki przylegajace do klatki
    X = [.13, .13, .135, .145, .165]
    for q in (-1, 1): e1.tube([(q * .11, y - .11, 1.40), (q * .13, side(q * .13, 1.44, b1, False) + .004, 1.46), (q * .13, .03, 1.50 + .02 * (K == 'velin'))] + [(q * X[i], side(q * X[i], z, b1) - .006, z) for i, z in enumerate((1.44, 1.38, 1.30, 1.20, 1.10))] + [(q * .235, .04, 1.03)], .016, LEATH, {'Spine': .5, 'Spine01': .5}, 5)
# --- body2: starszyzna ---
if K != 'sarga':                         # sarga ma juz dluga szate i peleryne
    robe(e2, b2, 1.03, .07, .345, CLA); w0 = surf(1.03, 1.2, b2); e2.lathe((0, .035, .995), [(0, w0 + .03), (.03, w0 + .045), (.065, w0 + .03)], LEATH, {'Hips': .6, 'Spine02': .4}, 18, .9, cap=False)
mantle(e2, b2, 1.515 if K != 'sarga' else 1.50, 1.17 if K != 'sarga' else 1.05, CLB if K != 'sarga' else CLA, out=.03 if K != 'sarga' else .075)
cap = b2[b2[:, 2] > b2[:, 2].max() - .16]; cx, cy = (cap[:, :2].max(0) + cap[:, :2].min(0)) / 2; hr = hx + .012; hq = max(np.ptp(cap[:, 0]), np.ptp(cap[:, 1])) / 2 + .012; top = b2[:, 2].max()
if K == 'nemea':                         # wieniec z dlugich lisci
    e2.lathe((0, .035, 1.70), [(0, hr), (.02, hr + .018), (.045, hr)], METAL, HEAD, 18, cap=False)
    for i in range(11):
        t = math.pi * (.32 + 1.36 * i / 10); d = np.array([math.sin(t), -math.cos(t), 0]); L = .30 - .10 * abs(i - 5) / 5; c = np.array([0, .035, 1.72]) + d * hr; u = np.array([-d[1], d[0], 0])
        e2.grid([[c + u * s * wd + d * (.10 * h * h + .010 * (1 - abs(s))) + np.array([0, 0, L * h]) for s in (-1, 0, 1)] + [c + d * (.10 * h * h - .008) + np.array([0, 0, L * h])] for h, wd in ((0, .018), (.3, .042), (.65, .036), (1, .003))], CLA if i % 2 else CLB, HEAD)
elif K == 'sarga':                       # wysoki czepiec z mosieznym dyskiem slonca
    e2.lathe((cx, cy, top - .17), [(0, hq * .98), (.03, hq + .015), (.12, hq * .98), (.17, hq * 1.06), (.245, hq * .98), (.26, hq * .5)], CLB, HEAD, 18, 1.0, ur=2); e2.lathe((cx, cy, top - .155), [(0, hq + .014), (.02, hq + .032), (.04, hq + .014)], METAL, HEAD, 18, 1.0, cap=False)
    T = np.arange(20) * math.pi / 10; q = lambda r, y: [np.array([cx + r * math.sin(t), cy + y, top - .025 + r * math.cos(t)]) for t in T]; e2.grid([q(.025, -hq - .055), q(.058, -hq - .045), q(.072, -hq - .03), q(.06, -hq)], METAL, HEAD, cap=True)
else:                                    # szeroka futrzana czapa i kolnierz
    e2.lathe((0, .035, top - .13), [(0, hr + .01), (.02, hr + .055), (.09, hr + .075), (.15, hr + .05), (.16, hr)], FUR, HEAD, 18, 1.02, cap=False, ur=3); e2.lathe((0, .035, top - .02), [(0, hr + .02), (.10, hr * .92), (.17, hr * .55), (.20, .02)], CLB, HEAD, 16, ur=2); e2.ball((0, .035, top + .20), .042, FUR, HEAD, 8)
    e2.lathe((0, .04, 1.45), [(0, .20), (.03, .235), (.08, .20), (.10, .14)], FUR, {'Spine': 1}, 18, .78, cap=False, ur=3)
if K == 'nemea': beard(e2, face + .047, 1.592, .24, .058)

# --- siatki ---
def build(name, body, ex, tint=None):
    o = ob.copy(); o.data = me.copy(); o.name = o.data.name = name; bpy.context.collection.objects.link(o); d = o.data
    d.vertices.foreach_set('co', ((np.c_[body, np.ones(N0)] @ MI.T)[:, :3]).astype(np.float32).ravel()); tri = 0
    if ex:
        x = bpy.data.meshes.new('x'); x.from_pydata([tuple((MI @ np.append(v, 1))[:3]) for v in ex.v], [], ex.f); ul = x.uv_layers.new(name=me.uv_layers.active.name); vi = np.empty(len(x.loops), int); x.loops.foreach_get('vertex_index', vi); ul.data.foreach_set('uv', np.array(ex.uv)[vi].astype(np.float32).ravel())
        x.materials.append(mat); xo = bpy.data.objects.new('x', x); bpy.context.collection.objects.link(xo); xo.matrix_world = ob.matrix_world.copy()
        for n in gn: xo.vertex_groups.new(name=n)
        for i, w in enumerate(ex.w):
            for n, k in w.items():
                if k > .004: xo.vertex_groups[n].add([i], float(k), 'REPLACE')
        for p in x.polygons: p.use_smooth = True
        bpy.ops.object.select_all(action='DESELECT'); xo.select_set(True); bpy.context.view_layer.objects.active = xo; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.mesh.quads_convert_to_tris(); bpy.ops.object.mode_set(mode='OBJECT')
        bpy.ops.object.shade_auto_smooth(angle=math.radians(50))
        for m in list(xo.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
        o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
    d.calc_loop_triangles(); print('SYLWETKA', name, len(d.loop_triangles), 'tri', 'dodatki', len(ex.f) if ex else 0); return o


mat.use_backface_culling = False
V = [build('body0', co, None), build('body1', b1, e1), build('body2', b2, e2)]
bpy.data.objects.remove(ob)
os.makedirs(os.path.dirname(os.path.abspath(A['--blend'])), exist_ok=True); bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend']), compress=True)
bpy.ops.object.select_all(action='DESELECT')
for o in V + [arm]: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(A['--glb']), use_selection=True, export_format='GLB', export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=False, export_yup=True, export_def_bones=False, export_image_format='WEBP', export_image_quality=90)
print('ZAPIS', A['--glb'])
