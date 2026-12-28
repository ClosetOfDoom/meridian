"""STUDIO STWORZEŃ – rodzina wężowa: strumieniec, wąż wodny strumieni NEMEI i ZIELONEJ. Długa szyja, skrzela jak pióra, żagiel grzbietu przechodzący w płetwę ogona.
blender -b --factory-startup --python tools/blender/serpent_build.py -- --work <katalog> [--glb plik.glb] [--blend plik.blend] [--res 1024]
Całość z optymalizacją: sh tools/assets/serpent-build.sh. Układ jak w creature_shape: x lewa, f przód, z góra; z=0 to lustro wody. Zakręty ciała nakłada gra (motion/serpent.js): kości Body1..10 idą po śladzie głowy."""
import os, sys, math, time
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from types import SimpleNamespace
from collections import defaultdict
import creature_parts as P, creature_moves as Mv, creature_paint as K
from creature_shape import V, X, F_, Z, sm
from creature_parts import unit, blade, tube, curve
from creature_paint import srgb, lin, fbm, mix, cells
A = sys.argv[sys.argv.index('--') + 1:]
def opt(k, d=None): return A[A.index(k) + 1] if k in A else d
WORK = opt('--work'); RES = int(opt('--res', 1024)); T0 = time.time(); os.makedirs(WORK, exist_ok=True); NAME = 'strumieniec'
def log(*a): print('[%s %5.1f s]' % (NAME, time.time() - T0), *a, flush=True)
bl = lambda p: np.asarray(p, float) * [1, -1, 1]
C = {k: lin(srgb(v)) for k, v in dict(grzbiet='#143a3a', bok='#2f7f6b', plama='#d8b04a', brzuch='#efe3bd', blona='#2b8f86', blona2='#e8c662', skraj='#f06a3a', kosc='#0f2c30', skrzele='#e2543a', skrzele2='#ffb27a', znak='#8affd8', oko='#ffc83c', paszcza='#8a3346').items()}; GLOW = V(.25, 1., .72)
# ————————————————————————————— szkielet —————————————————————————————
SEGN, SEGL = 10, 1.3
JT = {'Hips': (V(0, 0, 0), V(0, .2, 0)), 'Head': (V(0, 4.6, .12), V(0, 6.2, 0)), 'Jaw': (V(0, 4.85, -.08), V(0, 6.05, -.1)), 'Crest': (V(0, 4.75, .5), V(0, 4.2, 1.3))}; PAR = {'Hips': 'Root', 'Head': 'Neck4', 'Jaw': 'Head', 'Crest': 'Head'}
for i in range(4): JT['Neck%d' % (i + 1)] = (V(0, .2 + 1.1 * i, .03 * i), V(0, 1.3 + 1.1 * i, .03 * (i + 1))); PAR['Neck%d' % (i + 1)] = 'Neck%d' % i if i else 'Hips'
for i in range(SEGN): JT['Body%d' % (i + 1)] = (V(0, -SEGL * i, 0), V(0, -SEGL * (i + 1), 0)); PAR['Body%d' % (i + 1)] = 'Body%d' % i if i else 'Hips'
for s, m in (('L', 1), ('R', -1)): JT['Fin_' + s] = (V(.55 * m, -.5, -.2), V(1.9 * m, -1.3, -.35)); PAR['Fin_' + s] = 'Hips'; JT['Gill_' + s] = (V(.45 * m, 4.75, .12), V(1.3 * m, 4.1, .5)); PAR['Gill_' + s] = 'Head'
# ————————————————————————————— kształt —————————————————————————————
FK = [-13.7, -12, -9, -6, -3, -1, .6, 2, 3.4, 4.3, 4.9, 5.3, 5.75, 6.1, 6.3]
wid = lambda f: np.interp(f, FK, [.03, .1, .27, .5, .74, .76, .62, .46, .42, .46, .62, .56, .4, .27, .05])
upp = lambda f: np.interp(f, FK, [.05, .2, .42, .62, .82, .82, .66, .5, .45, .46, .5, .44, .3, .19, .03])
low = lambda f: np.interp(f, FK, [.05, .18, .38, .56, .76, .78, .62, .46, .42, .42, .3, .12, .1, .08, .02])
mid = lambda f: np.interp(f, [-13.7, 0, 4.6, 5.2, 6.3], [0, 0, .12, .14, .0])
SM = lambda g: (lambda f: (g(f - .22) + 2 * g(np.asarray(f, float)) + g(f + .22)) / 4 if np.ndim(f) == 0 and f < 5.9 else g(f))
wid, upp, low = SM(wid), SM(upp), SM(low)
def ring(f, th):
    c, s = np.cos(th), np.sin(th); e = .86; x = np.sign(s) * np.abs(s) ** e * wid(f); z = np.where(c > 0, np.abs(c) ** e * upp(f), -np.abs(c) ** e * low(f)); br = np.exp(-((f - 5.05) / .22) ** 2) * np.exp(-((np.abs(th - np.pi) - 2.35) / .35) ** 2) * .13; return np.stack([x * (1 + br), np.full_like(th, f), mid(f) + z * (1 + br)], -1)
CH = [('Body%d' % (i + 1), -SEGL * (i + .5)) for i in range(SEGN)][::-1] + [('Neck%d' % (i + 1), .75 + 1.1 * i) for i in range(4)] + [('Head', 5.4)]
def bw(f):
    f = float(np.clip(f, CH[0][1], CH[-1][1]))
    for (a, x0), (b, x1) in zip(CH, CH[1:]):
        if x0 <= f <= x1:
            t = (f - x0) / (x1 - x0); t = t * t * (3 - 2 * t) if b != 'Head' else float(sm(.35, .75, t)); return {k: v for k, v in ((a, 1 - t), (b, t)) if v > .004}
    return {CH[-1][0]: 1.}
RECT = dict(body=(.004, .004, .992, .4), sail=(.004, .414, .992, .2), gill=(.004, .624, .3, .36), jaw=(.314, .624, .2, .2), eye=(.524, .624, .17, .17), fin=(.704, .624, .29, .36), tooth=(.314, .84, .06, .14), horn=(.384, .84, .12, .14))
class Out:
    def __init__(s): s.v, s.f, s.uv, s.w = [], [], [], []
    def grid(s, Pt, uv, W):
        n, m = Pt.shape[:2]; o = len(s.v); s.v += [tuple(q) for q in Pt.reshape(-1, 3)]; s.w += [W(i, j) for i in range(n) for j in range(m)]
        for i in range(n - 1):
            for j in range(m - 1): a = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; s.f.append([o + x * m + y for x, y in a]); s.uv.append([tuple(uv[x, y]) for x, y in a])
    def parts(s, Q, sym):
        ren = lambda a: a[:-1] + 'R' if a.endswith('_L') else a
        for m in (1, -1) if sym else (1,):
            o = len(s.v); s.v += [tuple(p * [m, 1, 1]) for p in Q.v]; s.w += [{ren(a): b for a, b in q.items()} if m < 0 else q for q in Q.w]
            for ids, t in zip(Q.f, Q.uv): ids = [i + o for i in ids]; s.f.append(ids if m > 0 else ids[::-1]); s.uv.append(t if m > 0 else t[::-1])
def rect(k, a, b): x, y, w, h = RECT[k]; return np.stack([x + w * a, y + h * b], -1)
UF = lambda f: (np.asarray(f) + 13.75) / 20.1
def sail_h(f):       # wysokość żagla nad grzbietem i (dla ogona) pod nim
    f = np.asarray(f, float); ray = .82 + .18 * np.abs(np.cos(f * 2.6)); return np.interp(f, [-14.9, -14.2, -12.6, -10.5, -8, -5, -2, 0, 1.6, 2.6], [.0, .7, 1.35, 1.0, .55, .8, 1.05, .8, .4, 0]) * ray, np.interp(f, [-14.9, -14.2, -12.6, -10.6, -9, -7.5], [.0, .55, 1.05, .7, .3, 0]) * ray
def build(lod):
    G, H, M = Out(), P.Parts(RECT), P.Parts(RECT); hd = {'Head': 1.}
    n, m = ((62, 21), (32, 12), (17, 7))[lod]; fs = np.concatenate([np.linspace(-13.7, 4.2, n - n // 4, endpoint=False), np.linspace(4.2, 6.3, n // 4)]); th = np.linspace(0, 2 * np.pi, m)
    B = np.array([ring(f, th) for f in fs]); UV = np.array([rect('body', np.full(m, UF(f)), 1 - np.abs(th / np.pi - 1)) for f in fs]); G.grid(B, UV, lambda i, j: bw(fs[i]))
    # żuchwa
    n, m = ((11, 13), (6, 8), (3, 5))[lod]; fj = np.linspace(4.7, 6.15, n); th = np.linspace(0, 2 * np.pi, m); J = []
    for f in fj: w = np.interp(f, [4.7, 4.95, 5.4, 5.9, 6.15], [.3, .5, .46, .28, .04]); d = np.interp(f, [4.7, 5, 5.6, 6.15], [.2, .27, .17, .03]); J.append(np.stack([np.sin(th) * w, np.full(m, f), -.06 + np.where(np.cos(th) > 0, .06, d) * np.cos(th)], -1))
    G.grid(np.array(J), np.array([rect('jaw', np.full(m, (f - 4.7) / 1.45), 1 - np.abs(th / np.pi - 1)) for f in fj]), lambda i, j: {'Jaw': 1.})
    # żagiel: jedna błona od karku do ogona, dolna połowa płetwy ogonowej osobno
    n = (70, 30, 13)[lod]; r = (4, 3, 2)[lod]
    for up in (1, 0):
        f = np.linspace(2.55, -14.9, n) if up else np.linspace(-7.6, -14.9, max(5, n // 2)); h = sail_h(f)[0 if up else 1]; Pt, UU = [], []
        for i, q in enumerate(f):
            fc = max(q, -13.6); base = mid(fc) + (upp(fc) if up else -low(fc)) * .85; t = np.linspace(0, 1, r); lean = .55 * h[i]; Pt.append(np.stack([t * 0, q - lean * t, base + (1 if up else -1) * h[i] * t], -1)); UU.append(rect('sail', np.full(r, UF(max(q, -13.7))), t))
        Pt = np.array(Pt); G.grid(Pt, np.array(UU), lambda i, j, f=f: bw(f[i]))
    # skrzela: trzy pierzaste gałęzie z każdej strony
    LF = lambda u: np.interp(u, [0, .15, .5, .85, 1], [.35, .9, 1, .6, 0]); gw = {'Gill_L': .85, 'Head': .15}
    for k, (d, L_) in enumerate((((.75, -.85, .75), 2.0), ((.95, -.8, .2), 2.15), ((.8, -.95, -.25), 1.6))):
        if lod == 2 and k != 1: continue
        blade(H, V(.4, 4.72 - .1 * k, .32 - .22 * k), V(*d), V(-.2, .9, .4), L_ * (1.3 if lod == 2 else 1), .95 * (1.5 if lod == 2 else 1), gw, (6, 3, 2)[lod], bend=-.22, thick=.05, kind='gill', wide=LF)
    # grzebień ciemienia (rozkłada się w groźbie), wąsy, płetwy piersiowe
    for k, (a, L_) in enumerate(((0, 1.35), (.55, 1.15), (1.0, .85))[:(3, 2, 1)[lod]]):
        Q = M if a == 0 else H; blade(Q, V(.12 * a, 4.95 - .1 * a, .58 - .06 * a), V(.55 * a, -1, .62 - .2 * a), V(0, .6, 1), L_, .5, {'Crest': 1.}, (4, 2, 2)[lod], bend=.12, thick=.06, kind='fin', wide=LF)
    if lod < 2:
        for x, L_ in ((.2, 1.5), (.3, 1.0)): t = curve([V(x, 6.0 - x, -.02), V(x + .4, 6.3, -.2), V(x + .75, 5.9, -.5), V(x + .95, 5.9 - L_ * .5, -.6)], (7, 4)[lod]); tube(H, t, list(np.linspace(.05, .012, len(t))), hd, 'horn', (5, 3)[lod])
    blade(H, V(.55, -.5, -.2), V(1, -.62, -.1), Z, 2.6, 1.7, {'Fin_L': 1.}, (6, 3, 2)[lod], bend=-.08, thick=.05, kind='fin', wide=lambda u: np.interp(u, [0, .2, .55, .85, 1], [.3, .75, 1, .7, 0]))
    if lod < 2:
        P.eye(H, V(.5, 5.22, .36), .17, V(.9, .42, .25), hd, (12, 7)[lod], (3, 2)[lod])
        for i, f in enumerate(np.linspace(6.12, 5.3, (7, 0)[lod])): x = np.interp(f, [5.3, 6.12], [.46, .16]); P.cone(H, V(x, f, .06), V(.05, .1, -1), F_, .17, .035, hd, 'tooth', 4, 1); P.cone(H, V(x * .84, f - .06, -.06), V(.05, .1, 1), F_, .14, .03, {'Jaw': 1.}, 'tooth', 4, 1)
    G.parts(H, True); G.parts(M, False); return G
# ————————————————————————————— malowanie —————————————————————————————
def paint():
    yy, xx = np.mgrid[0:RES, 0:RES]; U, W = (xx + .5) / RES, (yy + .5) / RES; col = np.zeros((RES, RES, 3)) + C['bok']; em = np.zeros((RES, RES, 3)); ht = np.zeros((RES, RES)); ro = np.full((RES, RES), .4); pad = 5 / RES
    def put(k, fn):
        x, y, w, h = RECT[k]; m = (U >= x - pad) & (U < x + w + pad) & (W >= y - pad) & (W < y + h + pad); c, g, t, r = fn(np.clip((U[m] - x) / w, 0, 1), np.clip((W[m] - y) / h, 0, 1)); col[m], em[m], ht[m], ro[m] = np.clip(c, 0, 1), g[:, None] * GLOW, t, r
    one = lambda u: np.ones((len(u), 3)); N = lambda u, v, s=0, k=6: fbm(np.stack([u * k, v * k, u * 0 + s], -1))
    def body(a, b):
        f = -13.75 + a * 20.1; r = np.interp(f, [-13.7, -6, -1, 2, 5, 6.3], [.12, .55, .78, .48, .52, .2]); p = np.stack([np.sin(b * np.pi) * .8, f, np.cos(b * np.pi) * .8], -1); w = fbm(p * 1.3); w2 = fbm(p * 4 + 3); up = np.cos(b * np.pi); hd = sm(4.3, 4.8, f)
        c = mix(one(a) * C['bok'], C['grzbiet'], sm(.0, .55, up + .32 * w)); s = np.sin(f * 2.25 + 1.1 * w + 1.2 * b); band = sm(.35, .75, s) * sm(-.45, -.1, up) * (1 - sm(.55, .85, up)) * (1 - hd); c = mix(c, C['plama'], band * .9); c = mix(c, C['kosc'], np.exp(-((s - .3) / .13) ** 2) * sm(-.45, -.1, up) * (1 - sm(.6, .9, up)) * (1 - hd) * .7)
        c = mix(c, C['brzuch'], sm(.2, .6, -up + .22 * w)); pl = np.abs(((f * 2.4) % 1) - .5) * 2; bel = sm(.45, .7, -up); 
        q = np.stack([f / np.maximum(r, .2) * 2.6, b * 13], -1); q[:, 0] += .5 * (np.floor(q[:, 1]) % 2); e = np.hypot((q[:, 0] % 1) - .5, ((q[:, 1] % 1) - .5) * .9); sc = sm(.32, .52, e) * (1 - bel); c = c * (1 - .3 * sc - .18 * sm(.75, .95, pl) * bel)[:, None]; c = c * (1 + .22 * (1 - sm(.0, .3, e)) * (1 - bel))[:, None]
        c = mix(c, C['plama'], hd * np.exp(-((b - .47) / .07) ** 2) * .9); c = mix(c, C['kosc'], hd * np.exp(-(((f - 5.22) / .32) ** 2 + ((b - .36) / .12) ** 2)) * .85); mo = sm(5.0, 5.2, f) * sm(.62, .7, b); c = mix(c, C['paszcza'], mo)
        k = (f * 1.15) % 1 - .5; d = np.hypot(k / 1.15, (b - .5) * 2.0); g = (1 - sm(.09, .15, d)) * (1 - hd) * sm(-12.5, -11, f); c = mix(c, C['znak'], g); d2 = cells(p * 2.4); g2 = (1 - sm(.1, .17, d2)) * sm(.3, .7, up); c = mix(c, C['znak'], g2 * .6)
        return c * (1 + .13 * w2)[:, None], g + g2 * .35, -sc * .7 - .5 * sm(.75, .95, pl) * bel + .15 * w2, .36 + .1 * w - .1 * mo
    def sail(a, b):
        f = -13.75 + a * 20.1; n = N(a * 6, b, 2); ray = np.abs(((f * 2.6 / np.pi + .5 + b * .28) % 1) - .5) * 2; rb = sm(.74, .97, ray); c = mix(one(a) * C['blona'], C['blona2'], sm(.35, .95, b + .15 * n)); c = mix(c, C['grzbiet'], (1 - sm(.0, .35, b + .1 * n)) * .9); e = np.exp(-(((b - .62) / .09) ** 2)) * (1 - rb); c = mix(c, C['kosc'], e * .55); c = mix(c, C['skraj'], sm(.8, .95, b + .06 * n) * .95); c = mix(c, C['kosc'], rb * .6)
        return c * (1 + .15 * n)[:, None], sm(.86, .97, b) * .22 + rb * b * .2, rb * .9 + .1 * n, .45 + 0 * a
    def gill(u, v): e = np.abs(u - .5) * 2; rib = 1 - sm(.05, .16, e); fr = sm(.35, .8, np.abs(((v * 15 - e * 2.6) % 1) - .5) * 2); c = mix(one(u) * C['skrzele'], C['skrzele2'], sm(.3, 1, v)); c = mix(c, C['skrzele'] * .35, (1 - fr) * (1 - rib) * .8); c = mix(c, C['kosc'], rib * .5); return c, sm(.75, 1, v) * .3 + fr * .06, fr * .8 + rib, .5 + 0 * u
    def fin(u, v): n = N(u, v, 4); e = np.abs(u - .5) * 2; ray = sm(.5, .9, np.abs((((u - .5) / (.25 + v) * 5) % 1) - .5) * 2); c = mix(one(u) * C['blona'], C['blona2'], sm(.3, .9, v + .2 * n)); c = mix(c, C['skraj'], sm(.78, .96, np.maximum(e, v)) * .9); c = mix(c, C['kosc'], ray * .5); c = mix(c, C['grzbiet'], (1 - sm(.0, .25, v)) * .8); return c, sm(.85, 1, v) * .2, ray * .7, .45 + 0 * u
    def jaw(u, v): n = N(u, v, 6); up = 1 - sm(.36, .46, v); return mix(mix(one(u) * C['brzuch'], C['bok'], .15 + .35 * n), C['paszcza'], up), u * 0, n * .2, .4 - .1 * up
    def eye(u, v): r = np.hypot(u - .5, v - .5) * 2; pup = 1 - sm(.7, 1.05, np.hypot((u - .5) / .36, (v - .5) / .14)); ir = 1 - sm(.62, .74, r); c = mix(one(u) * .01, C['oko'], ir); c = mix(c, C['skraj'], ir * sm(.42, .66, r)); return mix(c, one(u) * .004, pup), ir * (1 - pup) * .16, u * 0, .12 + 0 * u
    def tooth(u, v): return mix(one(u) * C['brzuch'] * .8, one(u), v), u * 0, u * 0, .3 + 0 * u
    def horn(u, v): return mix(one(u) * C['skraj'], C['kosc'], v), u * 0, u * 0, .5 + 0 * u
    for k, f in dict(body=body, sail=sail, gill=gill, fin=fin, jaw=jaw, eye=eye, tooth=tooth, horn=horn).items(): put(k, f)
    gy, gx = np.gradient(ht); k = RES / 1024 * 1.1; tn = np.stack([-gx * k, -gy * k, np.ones_like(ht)], -1); tn /= np.linalg.norm(tn, axis=-1)[..., None]; ims = {}
    for n, a in dict(kolor=K.enc(col), normalne=tn * .5 + .5, szorstkosc=np.stack([ro * 0 + 1, ro, ro * 0], -1), swiecenie=K.enc(em)).items():
        i = bpy.data.images.new(NAME + '_' + n, RES, RES, alpha=False); i.colorspace_settings.name = 'sRGB' if n in ('kolor', 'swiecenie') else 'Non-Color'; i.pixels.foreach_set(np.concatenate([np.clip(a, 0, 1), np.ones((RES, RES, 1))], -1).astype(np.float32).ravel()); i.filepath_raw = os.path.join(WORK, n + '.png'); i.file_format = 'PNG'; i.save(); i.pack(); ims[n] = i
    log('tekstury'); return ims
# ————————————————————————————— pozy i klipy —————————————————————————————
sin, cos, ss, rot = Mv.sin, Mv.cos, Mv.ss, Mv.rot; bell = lambda a, b, x: ss(a, (a + b) / 2, x) * (1 - ss((a + b) / 2, b, x))
BASE = dict(hz=0, hp=0, hy=0, hr=0, n1=0, n2=0, n3=0, n4=0, ny=0, dp=0, dy=0, dr=0, jw=0, cr=0, gl=0, gs=0, fe=0, fs=0, wa=0, va=0, ph=0, lift=0)
def solve(q, who=''):
    q = {**BASE, **q}; D, L, P_ = {'Root': np.eye(3)}, {}, defaultdict(lambda: np.zeros(3))
    def put(n, l): D[n] = D[PAR[n]] @ l; L[n] = l
    w = q['wa']; put('Hips', rot(q['hp'], q['hy'], q['hr']))
    for i in range(4): put('Neck%d' % (i + 1), rot(q['n%d' % (i + 1)], q['ny'] / 4 - w * .28 * sin(q['ph'] + .1 * (i + 1))))
    put('Head', rot(q['dp'], q['dy'] + w * .5 * sin(q['ph'] + .32), q['dr'])); put('Jaw', rot(3 - q['jw'])); put('Crest', rot(-34 + q['cr']))
    for i in range(SEGN): put('Body%d' % (i + 1), rot(q['va'] * sin(q['ph'] * 1 - i * .16 + .1) + (q['lift'][i] if np.ndim(q['lift']) else q['lift']), w * (.45 + .09 * i) * sin(q['ph'] - (i + 1) * .115)))
    for s, m in (('L', 1), ('R', -1)): put('Fin_' + s, Mv.RZ(m * q['fs']) @ Mv.RY(-m * q['fe'])); put('Gill_' + s, Mv.RZ(m * q['gs']) @ Mv.RY(-m * q['gl']))
    return L, np.array([0, 0, q['hz']]), P_, D
LOW = dict(hz=-.12, n1=5, n2=4, n3=-2, n4=-4, dp=-3)
def swim(t): return {**LOW, 'wa': 15, 'va': 4.5, 'ph': t, 'fe': 14 * sin(t), 'fs': 10 + 12 * sin(t - .2), 'gl': 5 * sin(t - .3), 'gs': -8 + 4 * sin(t - .2), 'hz': -.12 + .06 * sin(2 * t), 'jw': 0}
def flee(t): return {**LOW, 'n1': 0, 'n2': 0, 'wa': 24, 'va': 6, 'ph': t, 'fe': -10, 'fs': -38, 'gs': -30, 'gl': -6, 'jw': 6, 'hz': -.2}
def glide(t): return {**LOW, 'wa': 6, 'va': 2.5, 'ph': t, 'fe': 10 + 8 * sin(t), 'fs': 6 * sin(t + .2), 'gl': 7 * sin(t * 2), 'gs': -4, 'ny': 10 * sin(t), 'dy': 8 * sin(t - .1), 'hz': -.14 + .05 * sin(t)}
UP = dict(hz=.02, hp=7, n1=30, n2=26, n3=8, n4=-14, dp=-50, fe=16, fs=14, cr=10, lift=-1.2)
def look(t): b = sin(t * 2); tw = 16 * (ss(.3, .36, t) - ss(.5, .56, t)) - 14 * (ss(.62, .68, t) - ss(.88, .94, t)); return {**UP, 'n1': 30 + b, 'n3': 8 - 1.5 * b, 'dr': tw, 'gl': 9 * sin(t * 4), 'gs': 5 * sin(t * 4 - .1), 'cr': 10 + 16 * bell(.28, .6, t), 'wa': 3, 'va': 1.5, 'ph': t, 'fe': 16 + 8 * sin(t * 2), 'jw': 3 + 9 * bell(.64, .82, t)}
def lerp(a, b, k): a, b = {**BASE, **a}, {**BASE, **b}; return {n: a[n] + (b[n] - a[n]) * k if n != 'lift' else (np.asarray(a[n], float) + (np.asarray(b[n], float) - np.asarray(a[n], float)) * k) for n in BASE}
def rise(t): q = lerp(swim(0), look(0), ss(0, .85, t)); q['n2'] += 12 * bell(.2, .9, t); q['dp'] += 14 * bell(.1, .7, t); q['cr'] += 30 * bell(.3, 1, t); return q
def down(t): return lerp(look(0), swim(0), ss(0, .9, t))
def feed(t): k = bell(.12, .5, t) + .8 * bell(.55, .85, t); q = lerp(glide(t), {**LOW, 'n1': 24, 'n2': 6, 'n3': -34, 'n4': -46, 'dp': -40, 'jw': 24, 'hz': -.1}, k); q['jw'] = 26 * bell(.2, .42, t) + 20 * bell(.6, .78, t) + 5 * max(0, sin(t * 8)) * ss(.42, .5, t) * (1 - ss(.55, .6, t)); return q
def warn(t): k = ss(0, .28, t) * (1 - ss(.82, 1, t)); q = lerp(look(0), {**UP, 'n1': 42, 'n2': 30, 'n3': -6, 'n4': -34, 'dp': -36, 'jw': 44, 'cr': 78, 'gl': 26, 'gs': 34, 'fe': 34, 'hz': .15}, k); q['dy'] = 6 * k * sin(t * 6); q['gl'] += 7 * k * sin(t * 9); return q
def plunge(t, k=1.):       # fala zanurzenia idzie od głowy do ogona
    b = [24 * bell(.1 + .06 * i, .62 + .06 * i, t) - 15 * ss(.35, .9, t) * (1 - i / 14) for i in range(SEGN)]; w = 1 - ss(.0, .4, t)
    return dict(hz=-.12 + .35 * bell(0, .4, t) - 3.6 * ss(.22, 1, t) ** 1.15 - 12 * ss(.5, 1, t), hp=9 * bell(0, .35, t) - 30 * bell(.15, 1.05, t), n1=5 + 24 * bell(0, .4, t) - 34 * bell(.12, .9, t), n2=4 + 8 * bell(0, .3, t) - 26 * bell(.1, .8, t), n3=-2 - 22 * bell(.05, .7, t), n4=-4 - 18 * bell(.0, .6, t), dp=-3 - 14 * bell(0, .5, t), wa=15 * w + 8 * (1 - w), va=4.5 * w, ph=t, fe=-20 * ss(.1, .4, t), fs=-34 * ss(.1, .4, t), gs=-28 * ss(.1, .4, t), lift=np.array(b))
def dive(t): return plunge(t)
def surf(t): q = plunge(1 - ss(0, 1, t) * 1.); q['hz'] = -.12 - 4.6 * (1 - ss(0, .62, t)) + .3 * bell(.4, 1, t); q['hp'] = 16 * bell(.1, .9, t); q['n1'] = 5 + 22 * bell(.2, .95, t); q['n2'] = 4 + 12 * bell(.2, .95, t); q['n3'] = -2; q['n4'] = -4 - 8 * bell(.3, 1, t); q['dp'] = -3 - 12 * bell(.3, 1, t); q['lift'] = np.array([-7 * bell(.1 + .04 * i, .75 + .025 * i, t) for i in range(SEGN)]); return q
CLIPS = {'swim': (1.7, swim, 1), 'glide': (4.0, glide, 1), 'flee': (.8, flee, 1), 'rise': (1.1, rise, 0), 'look': (6.0, look, 1), 'down': (1.0, down, 0), 'feed': (3.2, feed, 1), 'warn': (1.6, warn, 0), 'dive': (1.8, dive, 0), 'surface': (1.4, surf, 0)}
# ————————————————————————————— Blender —————————————————————————————
bpy.ops.wm.read_factory_settings(use_empty=True); COL = bpy.context.scene.collection; IM = paint(); mat = bpy.data.materials.new(NAME); mat.use_backface_culling = False; mat.use_nodes = True; nt = mat.node_tree; bs = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
def tex(n): t = nt.nodes.new('ShaderNodeTexImage'); t.image = IM[n]; return t.outputs[0]
nt.links.new(tex('kolor'), bs.inputs['Base Color']); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex('normalne'), nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal']); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tex('szorstkosc'), sp.inputs[0]); nt.links.new(sp.outputs['Green'], bs.inputs['Roughness']); nt.links.new(sp.outputs['Blue'], bs.inputs['Metallic']); nt.links.new(tex('swiecenie'), bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1
ad = bpy.data.armatures.new('StrumieniecRig'); arm_ = bpy.data.objects.new('StrumieniecRig', ad); COL.objects.link(arm_); bpy.context.view_layer.objects.active = arm_; arm_.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); r = ad.edit_bones.new('Root'); r.head = (0, 0, 0); r.tail = (0, 0, .5)
for n, (a, b) in JT.items(): e = ad.edit_bones.new(n); e.head = tuple(bl(a)); e.tail = tuple(bl(b)); e.roll = 0
for n, p in PAR.items(): ad.edit_bones[n].parent = ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT'); obs = []
for lod in range(3):
    G = build(lod); me = bpy.data.meshes.new('body%d' % lod); me.from_pydata([tuple(q) for q in bl(np.array(G.v))], [], [tuple(f[::-1]) for f in G.f]); me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array([c for t in G.uv for c in t[::-1]], np.float32).ravel()); o = bpy.data.objects.new('body%d' % lod, me); COL.objects.link(o); g = {n: o.vertex_groups.new(name=n) for n in JT}
    for i, w in enumerate(G.w):
        s = sum(w.values())
        for n, a in w.items(): g[n].add([i], a / s, 'REPLACE')
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(mat); o.parent = arm_; o.modifiers.new('Armature', 'ARMATURE').object = arm_; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-4); bpy.ops.object.mode_set(mode='OBJECT'); obs.append(o); log('body%d' % lod, sum(len(q.vertices) - 2 for q in me.polygons), 'trójkątów')
Mv.build(SimpleNamespace(CLIPS=CLIPS, solve=solve, FLOOR=0, CLAMP={}), arm_, lambda *a: None); log('klipy', len(CLIPS), 'kości', len(JT) + 1)
if opt('--blend'): bpy.ops.wm.save_as_mainfile(filepath=opt('--blend'))
if opt('--glb'):
    bpy.ops.object.select_all(action='DESELECT')
    for o in [arm_] + obs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=opt('--glb'), export_format='GLB', use_selection=True, export_animations=True, export_animation_mode='ACTIONS', export_force_sampling=False, export_optimize_animation_size=False, export_rest_position_armature=True, export_image_format='AUTO', export_influence_nb=4, export_yup=True); log('glb', os.path.getsize(opt('--glb')) // 1024, 'KB')
