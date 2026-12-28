"""STUDIO STWORZEŃ – rodzina latająca (podniebne płaszczki): kadłub z pola odległości, ramię i trzy palce niosące błonę, nogi z pazurami, ogon z ośmiu ogniw.
Jeden szkielet i jeden zestaw klipów, sześć budów, po jednej na świat: las (ZIELONA), nemea, pustynia (PIASKOWA), sarga, lod (LODOWA), velin. Malowanie wprost z położenia na skrzydle i kadłubie, bez wypalania.
blender -b --factory-startup --python tools/blender/flyer_build.py -- --forma las|pustynia|lod|nemea|sarga|velin --work <katalog> [--glb plik.glb] [--blend plik.blend] [--res 1024]
Całość z optymalizacją: sh tools/assets/flyer-build.sh <forma>. Układ jak w creature_shape: x lewa, f przód, z góra; rozpiętość i długość jak u dawnych płaszczek z motion/aerie.js."""
import os, sys, math, time
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, numpy as np
from types import SimpleNamespace
from collections import defaultdict
import creature_shape as CS, creature_parts as P, creature_moves as Mv, creature_paint as K
from creature_shape import V, X, F_, Z, sm, cone, smin
from creature_parts import unit, blade, tube, curve
from creature_paint import srgb, lin, noise, fbm, mix, cells
A = sys.argv[sys.argv.index('--') + 1:]
def opt(k, d=None): return A[A.index(k) + 1] if k in A else d
FORMA = opt('--forma', 'las'); WORK = opt('--work'); RES = int(opt('--res', 1024)); T0 = time.time(); os.makedirs(WORK, exist_ok=True); NAME = 'flyer_' + FORMA
def log(*a): print('[%s %5.1f s]' % (NAME, time.time() - T0), *a, flush=True)
bl = lambda p: np.asarray(p, float) * [1, -1, 1]
C_ = lambda **k: {a: lin(srgb(v)) for a, v in k.items()}
# ————————————————————————————— budowy —————————————————————————————
FORMS = dict(
 las=dict(tip=V(11, -3.3, .1), mid=V(9.1, -.1, .35), t2=V(8.0, -5.0, -.15), t3=V(4.6, -5.6, -.1), hip=V(.55, -3.7, 0), wr=V(6.5, 1.75, .55), el=V(3.5, 2.05, .5), scal=.17, rag=0, tail=8.6, fat=1.0,
  col=C_(grzbiet='#1f3f38', bok='#2f6a52', brzuch='#d9d3a0', blona='#2c7a5e', blona2='#8fbf55', skraj='#f0c456', kosc='#173029', znak='#7dffd0', oko='#ffce4a', rog='#d9b876', pazur='#1c1a1c'), glow=V(.2, 1., .62)),
 pustynia=dict(tip=V(11.4, -4.9, 0), mid=V(9.3, -.7, .35), t2=V(7.0, -4.1, -.1), t3=V(4.0, -3.9, -.1), hip=V(.55, -3.3, 0), wr=V(6.7, 1.9, .55), el=V(3.4, 2.2, .5), scal=.26, rag=.34, tail=6.2, fat=1.06,
  col=C_(grzbiet='#6e3a26', bok='#b5703c', brzuch='#f0dcae', blona='#c08048', blona2='#e9bf7c', skraj='#7a3220', kosc='#5a3024', znak='#ffb347', oko='#ffd23a', rog='#4a3a34', pazur='#231c1a'), glow=V(1., .42, .08)),
 lod=dict(tip=V(11.6, -2.6, .15), mid=V(9.4, .3, .4), t2=V(8.6, -3.7, -.1), t3=V(5.0, -4.7, -.1), hip=V(.55, -3.6, 0), wr=V(6.6, 1.7, .55), el=V(3.5, 1.95, .5), scal=.12, rag=0, tail=9.4, fat=1.12,
  col=C_(grzbiet='#4b6a8c', bok='#8fb2cc', brzuch='#f2f6f4', blona='#6f9fc4', blona2='#d6ecf4', skraj='#f7fbff', kosc='#34506e', znak='#9fe8ff', oko='#aef4ff', rog='#cfeffa', pazur='#25303c'), glow=V(.3, .8, 1.)),
 # drugie światy: ten sam szkielet i klipy, własny obrys skrzydła, grzebień, ogon i malowanie
 nemea=dict(tip=V(10.0, -4.0, .1), mid=V(9.0, .3, .4), t2=V(8.5, -5.2, -.15), t3=V(4.3, -9.8, -.25), hip=V(.55, -3.5, 0), wr=V(6.3, 2.1, .55), el=V(3.4, 2.2, .5), scal=.33, rag=0, tail=9.2, fat=.96,
  col=C_(grzbiet='#2c1a3a', bok='#7a3352', brzuch='#f0d3a8', blona='#43235f', blona2='#b04a78', skraj='#45dcc0', kosc='#221430', znak='#62ffe0', oko='#c8ff5a', rog='#f0b48c', pazur='#1c141c'), glow=V(.12, 1., .8)),
 sarga=dict(tip=V(10.3, -3.4, 0), mid=V(8.7, .7, .35), t2=V(8.6, -5.4, -.1), t3=V(5.0, -6.2, -.1), hip=V(.6, -2.9, 0), wr=V(5.9, 2.6, .55), el=V(3.2, 2.0, .5), scal=.46, rag=.2, tail=4.8, fat=1.22,
  col=C_(grzbiet='#463430', bok='#84543c', brzuch='#e2b984', blona='#523630', blona2='#a4532c', skraj='#261b1a', kosc='#35261f', znak='#ff8a2a', oko='#ffb02a', rog='#8a7466', pazur='#141012'), glow=V(1., .34, .05)),
 velin=dict(tip=V(12.7, -7.2, 0), mid=V(9.6, -.9, .4), t2=V(7.3, -3.0, -.1), t3=V(3.9, -3.1, -.1), hip=V(.55, -3.0, 0), wr=V(6.6, 2.0, .55), el=V(3.4, 1.9, .5), scal=.3, rag=0, tail=8.8, fat=.92,
  col=C_(grzbiet='#22344c', bok='#5f7f8c', brzuch='#efe6d4', blona='#2c4a62', blona2='#8fbcb8', skraj='#f0e4f4', kosc='#1d2c42', znak='#c8a4ff', oko='#ffe08a', rog='#e4dcf0', pazur='#1c2430'), glow=V(.72, .45, 1.)))
O = FORMS[FORMA]; C = O['col']; SHO = V(.95, 1.05, .25); TL = O['tail']
# ————————————————————————————— szkielet —————————————————————————————
JT = {'Hips': (V(0, -1.2, 0), V(0, -3.2, 0)), 'Chest': (V(0, -1.2, 0), V(0, 1.6, .1)), 'Neck': (V(0, 1.6, .1), V(0, 3.0, .45)), 'Head': (V(0, 3.0, .45), V(0, 5.1, .2)), 'Jaw': (V(0, 3.35, .15), V(0, 4.9, -.02))}
PAR = {'Hips': 'Root', 'Chest': 'Hips', 'Neck': 'Chest', 'Head': 'Neck', 'Jaw': 'Head'}
WB = dict(Arm=(SHO, O['el'], 'Chest'), Fore=(O['el'], O['wr'], 'Arm'), FinA=(O['wr'], O['mid'], 'Fore'), FinT=(O['mid'], O['tip'], 'FinA'), FinB=(O['wr'], O['t2'], 'Fore'), FinC=(O['wr'], O['t3'], 'Fore'))
LEG = dict(Thigh=(V(.5, -2.5, -.15), V(.95, -1.75, -1.0), 'Hips'), Shin=(V(.95, -1.75, -1.0), V(.85, -2.55, -1.95), 'Thigh'), Foot=(V(.85, -2.55, -1.95), V(.9, -1.75, -2.55), 'Shin'))
for D_ in (WB, LEG):
    for n, (a, b, p) in D_.items():
        for s, m in (('L', V(1, 1, 1)), ('R', V(-1, 1, 1))): JT[n + '_' + s] = (a * m, b * m); PAR[n + '_' + s] = p if p in ('Chest', 'Hips') else p + '_' + s
TP = [V(0, -3.9 - TL * i / 8, -.02 * i) for i in range(9)]
for i in range(8): JT['Tail%d' % (i + 1)] = (TP[i], TP[i + 1]); PAR['Tail%d' % (i + 1)] = 'Tail%d' % i if i else 'Hips'
# ————————————————————————————— kształt —————————————————————————————
fat = O['fat']
BODY = [(V(0, 1.1, 0), V(0, -1.9, -.02), 1.12 * fat, .86 * fat, (Z, .8), .4), (V(0, -1.8, 0), V(0, -4.1, 0), .82 * fat, .4, (Z, .85), .4), (V(0, 1.3, .1), V(0, 3.1, .45), .74, .5, None, .35),
        (V(0, 3.05, .5), V(0, 3.75, .5), .62, .54, (Z, .92), .25), (V(0, 3.8, .42), V(0, 5.0, .2), .4, .2, (Z, .8), .25), (V(0, .9, .75), V(0, -2.2, .55), .34, .2, None, .35)]
PAIR = [(V(.45, 1.25, -.3), V(.85, -.7, -.12), .62, .4, None, .4), (V(.55, 1.2, .3), SHO + V(.25, 0, .05), .5, .42, None, .35), (V(.28, 3.35, .72), V(.24, 3.95, .62), .17, .12, None, .12), (V(.3, -2.2, -.05), V(.55, -2.5, -.2), .45, .34, None, .3)]
MIR = CS.MIR
def field(p):
    d = None
    for a, b, r1, r2, fl, k in BODY: q = cone(p, a, b, r1, r2, fl); d = q if d is None else smin(d, q, k)
    for a, b, r1, r2, fl, k in PAIR: d = smin(smin(d, cone(p, a, b, r1, r2, fl), k), cone(p, a * MIR, b * MIR, r1, r2, fl), k)
    m = sm(3.3, 3.6, p[:, 1]); j = cone(p, V(0, 3.4, .12), V(0, 4.95, .0), .3, .16, (Z, .7)); return np.where(m > 0, np.maximum(d, -(j - .02) - (1 - m) * .4), d)      # rozcięcie paszczy
jaw_f = lambda p: cone(p, V(0, 3.4, .06), V(0, 4.85, -.04), .33, .17, (Z, .6))
AX = lambda f: np.interp(f, [-4, 1.2, 3.1, 3.8, 5.2], [0, .05, .47, .42, .2])      # oś kadłuba
def body_w(f):
    k = [('Hips', -1.1, .9), ('Chest', 1.7, .55), ('Neck', 3.05, .3), ('Head', 99, 1)]; w = {}; r = 1.
    for n, e, s in k: q = 1 - float(sm(e - s, e + s, f)); w[n] = r * q; r *= 1 - q
    return {a: b for a, b in w.items() if b > .004}
def tail_w(f):
    s = np.clip((-3.9 - f) / TL * 8, 0, 7.99); i = int(s); t = s - i; w = {'Tail%d' % (i + 1): 1.}
    if t < .5: a = .5 - t; w['Tail%d' % (i + 1)] = 1 - a; w['Tail%d' % i if i else 'Hips'] = a
    else: a = t - .5; w['Tail%d' % (i + 1)] = 1 - a * (i < 7); w.update({'Tail%d' % (i + 2): a} if i < 7 else {})
    return w
# krawędź natarcia i spływu skrzydła, u: 0 bark .. 1 czubek
LE = np.array(curve([SHO + V(-.35, .1, 0), O['el'], O['wr'], O['mid'], O['tip']], 201)); _l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(LE, axis=0), axis=1))]; _l /= _l[-1]
def lead(u): return np.stack([np.interp(u, _l, LE[:, i]) for i in range(3)], -1)
U3, U2 = .4, .72                      # gdzie palce dochodzą do krawędzi spływu
def trail(u):
    kn = [0, U3, U2, 1]; pt = np.stack([O['hip'], O['t3'], O['t2'], O['tip']]); q = np.stack([np.interp(u, kn, pt[:, i]) for i in range(3)], -1); i = np.clip(np.searchsorted(kn, u, 'right') - 1, 0, 2); a, b = np.array(kn)[i], np.array(kn)[i + 1]; t = (u - a) / (b - a)
    s = O['scal'] * np.sin(np.pi * np.clip(t, 0, 1)) * (1 - .35 * (i == 2)); L = lead(u); s = s + O['rag'] * .3 * np.maximum(0, np.sin(u * 61 + 2 * np.sin(u * 17))) ** 3 * (u > .08) * (u < .97); return q + (L - q) * s[..., None]
def membrane(u, v):
    L, R = lead(u), trail(u); p = L + (R - L) * v[..., None]; p = p.copy(); p[..., 2] += (.62 * np.sin(np.pi * np.clip(v, 0, 1) ** .8) * (1 - u) ** .8 + .1 * np.sin(np.pi * v)); return p
SEG = {'Arm_L': WB['Arm'][:2], 'Fore_L': WB['Fore'][:2], 'FinA_L': WB['FinA'][:2], 'FinT_L': WB['FinT'][:2], 'FinB_L': WB['FinB'][:2], 'FinC_L': WB['FinC'][:2], 'Chest': (V(.5, 1.2, 0), V(.5, -1.0, 0)), 'Hips': (V(.5, -1.4, 0), O['hip'])}
def wing_w(p):
    w = {n: 1 / (CS.segd(p * [1, 1, .4], a * [1, 1, .4], b * [1, 1, .4]) ** 2 + .03) ** 1.7 for n, (a, b) in SEG.items()}; w = dict(sorted(w.items(), key=lambda a: -a[1])[:4]); s = sum(w.values()); return {n: a / s for n, a in w.items() if a / s > .01}
RECT = dict(wing=(.004, .004, .992, .5), body=(.004, .512, .6, .484), arm=(.612, .93, .384, .066), leaf=(.612, .7, .16, .22), horn=(.78, .7, .1, .22), claw=(.888, .7, .05, .22), eye=(.612, .512, .17, .17), jaw=(.79, .512, .2, .17), leg=(.945, .7, .05, .22))
class Out:
    def __init__(s): s.v, s.f, s.uv, s.w = [], [], [], []
    def grid(s, Pt, uv, W, close=False):
        """siatka n x m punktów; W(i, j) -> wagi"""
        n, m = Pt.shape[:2]; o = len(s.v); s.v += [tuple(q) for q in Pt.reshape(-1, 3)]; s.w += [W(i, j) for i in range(n) for j in range(m)]
        for i in range(n - 1):
            for j in range(m - 1):
                a = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; s.f.append([o + x * m + y for x, y in a]); s.uv.append([tuple(uv[x, y]) for x, y in a])
    def parts(s, Q, sym):
        ren = lambda a: a[:-1] + 'R' if a.endswith('_L') else a
        for m in (1, -1) if sym else (1,):
            o = len(s.v); s.v += [tuple(p * [m, 1, 1]) for p in Q.v]; s.w += [{ren(a): b for a, b in q.items()} if m < 0 else q for q in Q.w]
            for ids, t in zip(Q.f, Q.uv): ids = [i + o for i in ids]; s.f.append(ids if m > 0 else ids[::-1]); s.uv.append(t if m > 0 else t[::-1])
def rect(k, a, b): x, y, w, h = RECT[k]; return np.stack([x + w * a, y + h * b], -1)
def build(lod):
    G, H, M = Out(), P.Parts(RECT), P.Parts(RECT); hd = {'Head': 1.}
    # kadłub: pierścienie w płaszczyznach prostopadłych do osi; u map: wzdłuż ciała, v: od grzbietu (0) do brzucha (1), obie strony wspólne
    n, m = ((26, 25), (15, 13), (9, 9))[lod]; fs = np.concatenate([np.linspace(-4.02, 2.6, n - n // 3, endpoint=False), np.linspace(2.6, 5.16, n // 3)]); th = np.linspace(0, 2 * np.pi, m); B, UV = [], []
    for f in fs:
        c = np.repeat(V(0, min(f, 5.05), AX(f))[None], m, 0); d = np.stack([np.sin(th), th * 0, np.cos(th)], 1)
        q = CS.cast(field, c, d, 2.4, 70) if -4.0 < f < 5.12 else c + d * .03 + V(0, f - min(f, 5.05), 0); q[-1] = q[0]; B.append(q); UV.append(rect('body', np.full(m, (f + 4.05) / 9.25), 1 - np.abs(th / np.pi - 1)))
    B, UV = np.array(B), np.array(UV); G.grid(B, UV, lambda i, j: body_w(fs[i]))
    n, m = ((10, 13), (6, 9), (3, 6))[lod]; fj = np.linspace(3.32, 5.0, n); th = np.linspace(0, 2 * np.pi, m); J, UJ = [], []
    for f in fj:
        c = np.repeat(V(0, f, np.interp(f, [3.4, 4.85], [.06, -.04]))[None], m, 0); d = np.stack([np.sin(th), th * 0, np.cos(th)], 1); q = CS.cast(jaw_f, c, d, .8, 40) if 3.33 < f < 4.99 else c + d * .02; q[-1] = q[0]; J.append(q); UJ.append(rect('jaw', np.full(m, (f - 3.3) / 1.72), 1 - np.abs(th / np.pi - 1)))
    G.grid(np.array(J), np.array(UJ), lambda i, j: {'Jaw': 1.})
    # błona
    n, m = ((44, 11), (22, 6), (11, 4))[lod]; u, v = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, m), indexing='ij')
    if lod == 0: u = u + 0
    W = membrane(u, v); ww = [[wing_w(W[i, j]) for j in range(m)] for i in range(n)]; ren = lambda w: {a[:-1] + 'R' if a.endswith('_L') else a: b for a, b in w.items()}
    G.grid(W, rect('wing', u, v), lambda i, j: ww[i][j]); G.grid(W[:, ::-1] * [-1, 1, 1], rect('wing', u, v)[:, ::-1], lambda i, j: ren(ww[i][m - 1 - j]))
    # ramię i palce: mięsień barku, przedramię, stawy; palce pod błoną jak żebra
    k = (16, 9, 5)[lod]; sd = (8, 5, 3)[lod]; us = np.linspace(0, 1, k); L = lead(us) + V(0, .03, .02); r = np.interp(us, [0, .12, .27, .31, .45, .56, .6, .8, 1], [.62, .5, .32, .35, .24, .2, .22, .1, .02]) * (1 if FORMA != 'lod' else 1.1)
    tube(H, L, list(r), lambda i: wing_w(L[i]), 'arm', sd, (Z, .8))
    if lod < 2:
        for t, un in ((O['t2'], U2), (O['t3'], U3)):
            k = (9, 5)[lod]; q = [O['wr'] + (t - O['wr']) * a for a in np.linspace(0, 1, k)]; uw = np.interp(np.linalg.norm(O['wr'] - LE, axis=1).argmin() / 200, np.linspace(0, 1, 201), _l)
            q = [membrane(np.array(uw + (un - uw) * a), np.array(a)) + V(0, 0, .02) for a in np.linspace(0, 1, k)]; tube(H, q, list(np.interp(np.linspace(0, 1, k), [0, .1, 1], [.2, .13, .025])), lambda i: wing_w(q[i]), 'arm', (5, 3)[lod], (Z, .9))
        # pazur nadgarstka: podpora, gdy zwierzę siedzi
        P.cone(H, O['wr'] + V(0, .1, 0), V(.1, 1, -.25), Z, .75, .15, {'Fore_L': 1.}, 'claw', (6, 4)[lod], (3, 2)[lod], .6)
    # nogi: udo, goleń, stopa z trzema palcami
    hp, kn, an, to = LEG['Thigh'][0], LEG['Shin'][0], LEG['Foot'][0], LEG['Foot'][1]; k = (12, 7, 4)[lod]; pts = curve([hp, kn, an, to], k); rr = list(np.interp(np.linspace(0, 3, k), [0, .5, 1, 1.4, 2, 2.6, 3], [.42, .4, .27, .24, .14, .15, .1]))
    tube(H, pts, rr, lambda i: (lambda s: {'Thigh_L': 1.} if s < .8 else {'Thigh_L': .5, 'Shin_L': .5} if s < 1.2 else {'Shin_L': 1.} if s < 1.85 else {'Shin_L': .5, 'Foot_L': .5} if s < 2.15 else {'Foot_L': 1.})(i / (k - 1) * 3), 'leg', (8, 5, 3)[lod])
    if lod < 2:
        for sx, ln in ((-.5, .8), (0, 1), (.5, .8)): P.cone(H, to + V(sx * .12, -.05, .04), V(sx, 1, -.35), Z, .8 * ln, .12, {'Foot_L': 1.}, 'claw', (5, 4)[lod], (3, 2)[lod], .7)
        P.cone(H, an + V(0, -.05, 0), V(0, -1, -.5), Z, .5, .1, {'Foot_L': 1.}, 'claw', 4, 2, .6)
    # ogon
    k = (21, 11, 6)[lod]; ts = np.linspace(0, 1, k); t0 = .3 if FORMA in ('nemea', 'sarga', 'velin') else 0; q = [V(0, -3.75 + t0 * (1 - t) - (TL + .15) * t, -.16 * t) for t in ts]; tube(M, q, list(np.interp(ts, [0, .08, .4, 1], [.56, .5, .36, .3] if FORMA == 'sarga' else [.48 if t0 else .44, .36, .22, .035])), lambda i: tail_w(q[i][1]), 'arm', (9, 6, 4)[lod])
    sg = (5, 3, 2)[lod]; te = {'Tail8': 1.}; at = lambda t: V(0, -3.9 - TL * t, -.16 * t)
    LF = lambda u: np.interp(u, [0, .2, .5, .8, 1], [.3, .8, 1, .6, 0])
    if FORMA == 'las':      # liść na końcu ogona i dwie pary listków
        blade(M, at(.9), V(0, -1, .05), Z, 3.0, 1.9, te, sg + 1, bend=-.05, thick=.05, kind='leaf', wide=LF)
        for t, L_ in ((.8, 1.3), (.62, 1.0)): blade(H, at(t), V(.75, -1, .1), Z, L_, .62, tail_w(at(t)[1]), sg, bend=.1, thick=.06, kind='leaf', wide=LF)
    elif FORMA == 'pustynia':       # rozwidlony ster
        for d in (V(.62, -1, .05),): blade(H, at(.9), d, Z, 2.5, .85, te, sg, bend=.05, thick=.07, kind='leaf', wide=lambda u: np.interp(u, [0, .2, .55, 1], [.7, 1, .62, 0]))
        blade(M, at(.52), V(0, -1, .9), X, 1.1, .7, tail_w(at(.52)[1]), sg, bend=.1, thick=.08, kind='leaf')
    elif FORMA == 'nemea':       # dwa pióra jak u rajskiego ptaka i świecące listki wzdłuż ogona
        blade(H, at(.9), V(.34, -1, .05), Z, 4.4, 1.25, te, sg + 3, bend=-.08, thick=.05, kind='leaf', wide=lambda u: np.interp(u, [0, .12, .58, .76, .9, 1], [.22, .16, .2, 1, .9, 0]))
        for t in ((.34, .5, .66) if lod < 2 else (.5,)): blade(H, at(t), V(1, -.75, .1), Z, 1.0, .6, tail_w(at(t)[1]), 3, bend=.1, thick=.09, kind='leaf', wide=LF)
    elif FORMA == 'sarga':       # krótki maczugowaty ogon z kolcami
        for t, L_ in ((1., 1.3), (.86, 1.15), (.72, .85)): blade(H, at(t), V(1, -.55, .12), Z, L_, .62, tail_w(at(t)[1]), 2, bend=.16, thick=.42, kind='horn')
        blade(M, at(.98), V(0, -1, .1), Z, 1.5, .8, te, 2, bend=.05, thick=.45, kind='horn')
        for t in (.5, .75)[:2 if lod < 2 else 0]: blade(M, at(t) + V(0, 0, .2), V(0, -1, 1.1), X, .9, .5, tail_w(at(t)[1]), 2, bend=.1, thick=.3, kind='horn')
    elif FORMA == 'velin':       # lira: dwa sierpy rozchodzące się i schodzące ku sobie
        k_ = (8, 5, 3)[lod]; tq = curve([at(.93), at(1) + V(.95, -.8, .05), at(1) + V(1.5, -2.2, .1), at(1) + V(1.05, -3.9, .2)], k_); tube(H, tq, list(np.interp(np.linspace(0, 1, k_), [0, .3, .6, 1], [.1, .3, .36, .02])), te, 'leaf', (6, 4, 3)[lod], (Z, .22))
        blade(M, at(.9), V(0, -1, .05), Z, 1.7, .55, te, sg, bend=.05, thick=.07, kind='leaf', wide=LF)
    else:       # dwie długie wstęgi i lodowe łuski
        blade(H, at(.86), V(.2, -1, .02), Z, 3.6, .5, te, sg + 1, bend=.06, thick=.05, kind='leaf', wide=lambda u: np.interp(u, [0, .15, .6, 1], [.5, .8, 1, 0]))
        for t in ((.2, .38, .56, .74) if lod < 2 else (.4,)): blade(M, at(t) + V(0, 0, .12), V(0, -1, .8), X, .95 - .4 * t, .42, tail_w(at(t)[1]), 2, bend=.1, thick=.2, kind='horn')
    # głowa
    if FORMA == 'las':
        tq = curve([V(.3, 3.4, .95), V(.62, 3.5, 1.55), V(1.05, 2.9, 2.05), V(1.35, 2.0, 2.2)], (7, 4, 3)[lod]); tube(H, tq, list(np.linspace(.09, .02, len(tq))), hd, 'horn', (5, 4, 3)[lod])
        for i, (t, L_) in enumerate(((1., .95), (.72, .8), (.45, .6))[:(3, 2, 1)[lod]]): c = tq[int(t * (len(tq) - 1))]; blade(H, c, V(.5, -.9, .1 + .2 * i), unit(V(.2, .2, 1)), L_, .42, hd, (3, 2, 2)[lod], bend=-.15, thick=.07, kind='leaf', wide=LF)
        blade(H, V(.42, 4.0, .35), V(.75, .75, -.1), Z, 1.25, .5, hd, (4, 2, 2)[lod], bend=.25, thick=.12, kind='leaf', wide=LF)      # płetwy przy paszczy
    elif FORMA == 'pustynia':
        tq = curve([V(0, 4.1, .72), V(0, 3.5, 1.25), V(0, 2.4, 1.75), V(0, 1.1, 1.95)], (8, 5, 3)[lod]); tube(M, tq, list(np.interp(np.linspace(0, 1, len(tq)), [0, .2, .55, 1], [.14, .36, .3, 0])), hd, 'horn', (8, 6, 4)[lod], (X, .34))
        blade(H, V(.42, 3.5, .72), V(.5, -1, .35), V(0, .3, 1), 1.5, .34, hd, (4, 2, 2)[lod], bend=.1, thick=.35, kind='horn')
    elif FORMA == 'nemea':       # kołnierz z płatków storczyka wokół karku i niska grzywka
        for i, (dx, dz, L_, wd) in enumerate(((.55, 1., 1.75, 1.0), (1., .42, 2.0, 1.15), (.95, -.3, 1.45, .9))[:(3, 3, 2)[lod]]): blade(H, V(.3 + .1 * (i > 0), 3.3, .75 - .3 * i), V(dx, -.75, dz), unit(V(.35 * dz, .9, .55)), L_, wd, hd, (5, 3, 2)[lod], bend=.22, thick=.05, kind='leaf', wide=LF)
        blade(M, V(0, 3.55, .92), V(0, -.75, 1), X, 1.0, .6, hd, (3, 2, 2)[lod], bend=.15, thick=.12, kind='leaf', wide=LF)
    elif FORMA == 'sarga':       # dwa grube rogi wygięte do przodu, kolce policzków, hak na dziobie
        k_ = (8, 5, 3)[lod]; tq = curve([V(.34, 3.35, .8), V(.95, 2.75, 1.35), V(1.35, 3.1, 2.0), V(1.15, 4.0, 2.2)], k_); tube(H, tq, list(np.interp(np.linspace(0, 1, k_), [0, .5, 1], [.3, .22, .02])), hd, 'horn', (7, 5, 3)[lod])
        blade(H, V(.5, 3.45, .25), V(1, -.75, -.1), V(0, .3, 1), 1.1, .5, hd, 2, bend=.1, thick=.4, kind='horn')
        if lod < 2: blade(M, V(0, 4.8, .3), V(0, .9, -.55), X, .8, .36, hd, 3, bend=-.3, thick=.42, kind='claw')
    elif FORMA == 'velin':       # wysoki żagiel na ciemieniu i dwie kosy do tyłu, jak u drapieżnika VELINA
        blade(M, V(0, 3.45, .75), V(0, -.62, 1), X, 2.5, 2.1, hd, (6, 4, 2)[lod], bend=.2, thick=.05, kind='leaf', wide=lambda u: np.interp(u, [0, .15, .45, .8, 1], [.75, 1, .92, .45, 0]))
        k_ = (7, 4, 3)[lod]; tq = curve([V(.36, 3.4, .72), V(.8, 2.7, 1.0), V(1.1, 1.6, .95), V(1.0, .5, .55)], k_); tube(H, tq, list(np.interp(np.linspace(0, 1, k_), [0, .4, 1], [.15, .13, .01])), hd, 'horn', (5, 4, 3)[lod])
    else:
        for i, (x, L_, sx) in enumerate(((0, 1.5, 0), (.2, 1.25, .28), (.34, .9, .6))[:(3, 3, 1)[lod]]):
            Q = H if x else M; tq = curve([V(x, 3.45, .95 - x * .4), V(x + sx * .4, 3.1, .95 + L_ * .5), V(x + sx, 2.5, .9 + L_)], (5, 3, 2)[lod]); tube(Q, tq, list(np.linspace(.15, .0, len(tq))), hd, 'horn', (5, 4, 3)[lod])
        blade(H, V(.45, 3.3, .3), V(.9, -.8, -.1), V(0, .3, 1), 1.15, .62, hd, (4, 2, 2)[lod], bend=.1, thick=.07, kind='leaf', wide=LF)
        for i in range((9, 5, 0)[lod]):      # frędzle na krawędzi spływu
            u0 = .1 + .82 * i / (8, 4, 1)[lod]; p = membrane(np.array(u0), np.array(.97)); d = trail(np.array(u0)) - lead(np.array(u0)); blade(H, p, unit(d + V(.25, 0, 0)), Z, 1.05 - .5 * u0, .34, wing_w(p), 2, bend=0, thick=.05, kind='leaf', wide=LF)
    if lod < 2:
        P.eye(H, V(.36, 3.86, .62), .16, V(.82, .5, .22), hd, (10, 7)[lod], (3, 2)[lod])
        for i, f in enumerate(np.linspace(4.9, 3.9, (6, 0)[lod])): x = .1 + .045 * i; P.cone(H, V(x, f, .13 + .02 * i), V(.1, .1, -1), F_, .2, .045, hd, 'claw', 4, 1); P.cone(H, V(x * .85, f - .09, .03), V(.1, .1, 1), F_, .17, .04, {'Jaw': 1.}, 'claw', 4, 1)
    # grzebień grzbietu
    fs_ = np.linspace(2.3, -3.2, (9, 5, 0)[lod]) if lod < 2 else []
    for f in fs_:
        c = V(0, f, AX(f)); p = CS.cast(field, c[None], Z[None], 2.4)[0]; L_ = np.interp(f, [-3.2, 0, 1.4, 2.3], [.3, .62, .8, .4]); blade(M, p - V(0, 0, .06), V(0, -1, .75), X, L_, .34, body_w(f), 2, bend=.15, thick=.16, kind='leaf' if FORMA in ('las', 'nemea') else 'horn')
    G.parts(H, True); G.parts(M, False); return G
# ————————————————————————————— malowanie —————————————————————————————
def paint():
    yy, xx = np.mgrid[0:RES, 0:RES]; U, W = (xx + .5) / RES, (yy + .5) / RES; col = np.zeros((RES, RES, 3)) + C['bok']; em = np.zeros((RES, RES, 3)); ht = np.zeros((RES, RES)); ro = np.full((RES, RES), .7); pad = 5 / RES
    def put(k, fn):
        x, y, w, h = RECT[k]; m = (U >= x - pad) & (U < x + w + pad) & (W >= y - pad) & (W < y + h + pad); c, g, t, r = fn(np.clip((U[m] - x) / w, 0, 1), np.clip((W[m] - y) / h, 0, 1)); col[m], em[m], ht[m], ro[m] = np.clip(c, 0, 1), g[:, None] * O['glow'], t, r
    def wing(u, v):
        p = membrane(u, v); w = fbm(p * 1.1); w2 = fbm(p * 3.3 + 7); L, R = lead(u), trail(u); one = np.ones((len(u), 3)); edge = np.linalg.norm((R - p)[:, :2], axis=1); arm = np.linalg.norm((L - p)[:, :2], axis=1); root = 1 - sm(.6, 2.4, p[:, 0] + .4 * w)
        c = mix(one * C['blona'], C['blona2'], sm(.35, 1.0, v + .22 * w) * .85); c = mix(c, C['grzbiet'], np.maximum(root * .9, (1 - sm(.15, .95, arm + .25 * w))) * .9)
        ribs = np.min([K.seg(p[:, :2], O['wr'][:2], O['t2'][:2]), K.seg(p[:, :2], O['wr'][:2], O['t3'][:2]), K.seg(p[:, :2], O['el'][:2], (O['hip'] * .5 + O['t3'] * .5)[:2]) + .06], 0); rb = 1 - sm(.04, .2, ribs); c = mix(c, C['kosc'], rb * .75)
        # żyłki: wachlarz od nadgarstka, coraz gęstszy ku krawędzi
        q = p[:, :2] - O['wr'][:2]; an = np.arctan2(q[:, 1], q[:, 0]); rr = np.hypot(*q.T); vn = np.abs(((an * 9 + .35 * w + .2 * np.sin(rr * 2.2)) % 1) - .5) * 2; vein = sm(.86, .98, vn) * sm(.6, 1.6, rr) * (1 - root); cross = sm(.9, .985, np.abs(((rr * 1.15 + .7 * w + .4 * np.floor(an * 9)) % 1) - .5) * 2) * (1 - root) * .6; c = mix(c, C['kosc'], np.maximum(vein, cross) * .42)
        g = np.zeros(len(u)); h = rb * .9 + vein * .35 + cross * .2 + w2 * .12
        if FORMA == 'las':       # oczka jak na skrzydłach motyla, złoty skraj
            c = mix(c, C['skraj'], (1 - sm(.18, .5, edge + .15 * w2)) * .9); c = mix(c, C['grzbiet'], np.exp(-((edge - .72) / .16) ** 2) * .6)
            for e_, r_ in ((V(7.1, -1.7, 0), .85), (V(4.6, -2.7, 0), .62), (V(9.2, -2.1, 0), .5)): d = np.hypot(p[:, 0] - e_[0], p[:, 1] - e_[1]) / r_; c = mix(c, C['grzbiet'], 1 - sm(.92, 1.05, d)); c = mix(c, C['skraj'], np.exp(-((d - .78) / .1) ** 2)); s = 1 - sm(.32, .48, d); c = mix(c, C['znak'], s); g = np.maximum(g, s * .7 + np.exp(-((d - .78) / .1) ** 2) * .25)
        elif FORMA == 'pustynia':       # pasy jak warstwy skały, ciemny postrzępiony skraj, żar w pęknięciach
            b = sm(.2, .6, np.sin((v + .06 * w) * 21 + u * 3)); c = mix(c, C['skraj'], b * sm(.25, .5, v) * .5); c = mix(c, C['skraj'], (1 - sm(.12, .75, edge + .3 * w2)) * .9); cr = (1 - sm(0, .045, np.abs(noise(p * [1.4, 1.4, 0] + 4)))) * sm(.8, 2.4, p[:, 0]) * sm(.25, .55, w + .35); c = mix(c, C['znak'], cr * .5); g = cr * .4; h = h - cr * .5
        elif FORMA == 'nemea':       # płatek storczyka: różowe serce, turkusowe żyłki i rząd świecących kropel przy krawędzi
            c = mix(c, C['grzbiet'], np.exp(-((edge - .95) / .4) ** 2) * .75); c = mix(c, C['skraj'], (1 - sm(.1, .32, edge + .12 * w2)) * .95); vg = vein * sm(.35, .7, v); c = mix(c, C['skraj'], vg * .55)
            dr = np.abs(((u * 26) % 1) - .5) * 2; d = np.hypot(dr * .42, (edge - .95)) ; s = 1 - sm(.15, .26, d); s = s * (u > .1) * (u < .96); c = mix(c, C['znak'], s); g = np.maximum(s * .85, vg * .3)
        elif FORMA == 'sarga':       # osmalone skrzydło: ciemne lotki, żar bijący od nadgarstka, popielaty nalot
            ft = np.abs(((an * 7 + .15 * w) % 1) - .5) * 2; c = mix(c, C['grzbiet'], sm(.45, .95, ft) * sm(.8, 2.2, rr) * .65); c = mix(c, C['skraj'], (1 - sm(.3, 1.5, edge + .5 * w2 + .3 * ft)) * .95); c = mix(c, C['rog'], sm(.15, .55, w2) * .3)
            cr = (1 - sm(0, .05, np.abs(noise(p * [1.1, 1.1, 0] + 9)))) * (1 - sm(1.2, 4.2, rr)) * sm(.35, .7, arm); c = mix(c, C['znak'], cr * .8); g = cr * .6; h = h - cr * .5
        elif FORMA == 'velin':       # smugi mgły w poprzek skrzydła, jasny brzeg i księżyce
            b = sm(-.1, .8, np.sin(edge * 3.4 + .9 * w + u * 2)); c = mix(c, C['blona2'], b * .45); c = mix(c, C['skraj'], (1 - sm(.12, .5, edge + .12 * w2)) * .95)
            for e_, r_ in ((V(5.0, -.6, 0), .62), (V(7.6, -.9, 0), .5), (V(9.7, -2.9, 0), .38)): d = np.hypot(p[:, 0] - e_[0], p[:, 1] - e_[1]) / r_; d2 = np.hypot(p[:, 0] - e_[0] - .35 * r_, p[:, 1] - e_[1] - .3 * r_) / r_; c = mix(c, C['kosc'], (1 - sm(1.0, 1.35, d)) * .7); s = (1 - sm(.82, .95, d)) * sm(.72, .86, d2); c = mix(c, C['znak'], s); g = np.maximum(g, s * .75)
        else:       # szron: mleczne plamy, granatowe palce, jasny brzeg z gwiazdami
            c = mix(c, C['blona2'], sm(.0, .4, w2 + .2) * .5); c = mix(c, C['skraj'], (1 - sm(.25, 1.1, edge + .35 * w2)) * .95); b = np.exp(-((edge - 1.45 - .2 * w) / .22) ** 2); c = mix(c, C['grzbiet'], b * .75); st = (1 - sm(.12, .2, cells(p * [1.5, 1.5, 0] + 2))) * sm(.9, 1.4, edge) * (1 - root) * sm(.3, .6, arm); c = mix(c, C['znak'], st); g = st * .8
        tr = (1 - sm(.15, .5, ribs)) * .0; return c * (1 + .16 * w2)[:, None], g + tr, h, .62 + .1 * w
    def body(a, b):
        f = -4.05 + a * 9.25; th = b * np.pi; p = np.stack([np.sin(th) * 1.0, f, np.cos(th)], -1); w = fbm(p * 1.6); w2 = fbm(p * 4.2 + 3); one = np.ones((len(a), 3)); up = np.cos(th)
        c = mix(one * C['bok'], C['grzbiet'], sm(.1, .6, up + .3 * w)); c = mix(c, C['brzuch'], sm(-.05, .45, -up + .25 * w)); hd = sm(2.9, 3.3, f); c = mix(c, C['grzbiet'], hd * sm(.2, .5, up) * .8); c = mix(c, C['kosc'], hd * np.exp(-(((f - 3.86) / .34) ** 2 + ((b - .4) / .13) ** 2)) * .9)
        sc_ = np.stack([a * 60, b * 17 + .5 * (np.floor(a * 60) % 2)], -1); q = np.hypot((sc_[:, 0] % 1) - .5, (sc_[:, 1] % 1) - .5); sca = sm(.3, .55, q); c = c * (1 - .22 * sca * (up > -.4))[:, None]; mo = hd * sm(.52, .6, b) * sm(3.45, 3.7, f); c = mix(c, lin(srgb('#6a2836')), mo)
        d = cells(np.stack([f * 1.35, b * 7, b * 0], -1) + 2.); ln = np.exp(-((b - .36) / .07) ** 2) * sm(-3.6, -2.8, f) * (1 - sm(1.9, 2.4, f)); g = (1 - sm(.15, .24, d)) * sm(.35, .6, ln); c = mix(c, C['znak'], g); return c * (1 + .14 * w2)[:, None], g * .8, -sca * .6 + w2 * .2, .66 + .06 * w - .3 * mo
    N = lambda u, v, s=0: fbm(np.stack([u * 6, v * 6, u * 0 + s], -1)); one = lambda u: np.ones((len(u), 3))
    def arm(u, v): n = N(u * 4, v * 10, 1); st = sm(.6, .95, np.sin(v * 90 + 4 * n)); return mix(one(u) * C['kosc'], C['grzbiet'], sm(-.2, .5, n)) * (1 - .25 * st)[:, None], u * 0, -st * .5 + n * .3, .7 + 0 * u
    def leaf(u, v):
        n = N(u, v, 2); e = np.abs(u - .5) * 2; rib = 1 - sm(.03, .1, np.abs(u - .5)); br = sm(.84, .96, np.abs(((v * 8 - e * 2) % 1) - .5) * 2) * (1 - sm(.6, .95, e)) * .6; c = mix(one(u) * C['blona'], C['blona2'], sm(.2, .9, v + .2 * n)); c = mix(c, C['skraj'], sm(.7, .95, np.maximum(e, v * 1.02)) * .9); vn = np.maximum(rib, br); c = mix(c, C['kosc'], vn * .5); return c, sm(.86, .98, v) * .25 + vn * .14, vn * .7, .65 + 0 * u
    def horn(u, v): n = N(u, v, 3); r = np.sin(v * 46 + 3 * n); c = mix(one(u) * C['kosc'], C['rog'], sm(.1, .7, v + .2 * n)) * (1 + .16 * r)[:, None]; g = (1 - sm(.1, .6, v)) * .18 if FORMA == 'lod' else sm(.1, .5, 1 - v) * sm(.75, .95, r) * .5 if FORMA == 'sarga' else u * 0; return c, g, r * .5, .45 + 0 * u
    def claw(u, v): n = N(u, v, 4); return mix(one(u) * C['pazur'], C['rog'], sm(.45, 1, v + .1 * n)), u * 0, n * .3, .35 + 0 * u
    def leg(u, v): n = N(u * 2, v * 4, 5); s = sm(.4, .9, np.sin(v * 60) * np.cos(u * 25)); return mix(one(u) * C['bok'], C['kosc'], sm(.25, .8, v)) * (1 - .22 * s)[:, None], u * 0, -s * .5, .7 + 0 * u
    def jaw(u, v): n = N(u, v, 6); up = 1 - sm(.3, .42, v); c = mix(one(u) * C['brzuch'], C['bok'], .3 + .5 * n); return mix(c, lin(srgb('#8a3346')), up), u * 0, n * .2, .7 - .3 * up
    def eye(u, v):
        r = np.hypot(u - .5, v - .5) * 2; pup = 1 - sm(.7, 1.05, np.hypot((u - .5) / .09, (v - .5) / .27)); iris = 1 - sm(.6, .72, r); c = mix(one(u) * .01, C['oko'], iris); c = mix(c, C['oko'] * .4, iris * sm(.4, .62, r)); c = mix(c, one(u) * .004, pup); return c, iris * (1 - pup) * .16, u * 0, .15 + 0 * u
    for k, f in dict(wing=wing, body=body, arm=arm, leaf=leaf, horn=horn, claw=claw, leg=leg, jaw=jaw, eye=eye).items(): put(k, f)
    gy, gx = np.gradient(ht); k = RES / 1024 * 1.1; tn = np.stack([-gx * k, -gy * k, np.ones_like(ht)], -1); tn /= np.linalg.norm(tn, axis=-1)[..., None]; ims = {}
    for n, a in dict(kolor=K.enc(col), normalne=tn * .5 + .5, szorstkosc=np.stack([ro * 0 + 1, ro, ro * 0], -1), swiecenie=K.enc(em)).items():
        i = bpy.data.images.new(NAME + '_' + n, RES, RES, alpha=False); i.colorspace_settings.name = 'sRGB' if n in ('kolor', 'swiecenie') else 'Non-Color'; i.pixels.foreach_set(np.concatenate([np.clip(a, 0, 1), np.ones((RES, RES, 1))], -1).astype(np.float32).ravel()); i.filepath_raw = os.path.join(WORK, n + '.png'); i.file_format = 'PNG'; i.save(); i.pack(); ims[n] = i
    log('tekstury'); return ims
# ————————————————————————————— pozy i klipy —————————————————————————————
WN = list(WB); BASE = {'hx': 0, 'hz': 0, 'hp': 0, 'hr': 0, 'hy': 0, 'cp': 0, 'np': 0, 'ny': 0, 'nr': 0, 'dp': 0, 'dy': 0, 'dr': 0, 'jw': 0, 'tp': 0, 'ty': 0, 'tw': 0, 'tv': 0, 'tph': 0, 'th': 0, 'sh': 0, 'ft': 0, 'lx': 0}
for n in WN:
    for a in 'est': BASE[n + a] = 0; BASE[n + a + 'R'] = None        # e unoszenie, s skos do tyłu, t skręt cięciwy (stopnie, względem tułowia); klucz z R tylko dla prawego skrzydła
REST = {n: bl(a) for n, (a, b) in JT.items()}; REST['Root'] = np.zeros(3); sin, cos, ss, rot = Mv.sin, Mv.cos, Mv.ss, Mv.rot
def solve(q, who=''):
    q = {**BASE, **q}; D, L, P_ = {'Root': np.eye(3)}, {}, defaultdict(lambda: np.zeros(3))
    def put(n, l=None, world=None): p = PAR[n]; D[n] = D[p] @ l if world is None else world; L[n] = D[p].T @ D[n]
    put('Hips', rot(q['hp'], q['hy'], q['hr'])); put('Chest', rot(q['cp'])); put('Neck', rot(q['np'], q['ny'], q['nr'])); put('Head', rot(q['dp'], q['dy'], q['dr'])); put('Jaw', rot(5 - q['jw']))
    for i in range(8): put('Tail%d' % (i + 1), rot(q['tp'] * (.4 + .1 * i) + q['tv'] * math.sin(2 * math.pi * q['tph'] - i * .8), q['ty'] + q['tw'] * math.sin(2 * math.pi * q['tph'] - i * .7)))
    for s, m in (('L', 1), ('R', -1)):
        for n in WN: g = lambda a: q[n + a] if m > 0 or q[n + a + 'R'] is None else q[n + a + 'R']; put(n + '_' + s, world=D['Chest'] @ Mv.RZ(m * g('s')) @ Mv.RY(-m * g('e')) @ Mv.RX(g('t')))
        put('Thigh_' + s, Mv.RY(-m * q['lx']) @ Mv.RX(q['th'])); put('Shin_' + s, Mv.RX(q['sh'])); put('Foot_' + s, Mv.RX(q['ft']))
    return L, np.array([q['hx'], 0, q['hz']]), P_, D
def W_(e, s, t=(0,) * 6): return {n + a: v for a, l in (('e', e), ('s', s), ('t', t)) for n, v in zip(WN, l)}
TUCK = dict(th=78, sh=34, ft=48)              # nogi wyciągnięte do tyłu, w linii z ogonem (dodatnie RX unosi tył)
def flap(ph, a=1., up=6, fold=1., pitch=0):
    """machnięcie: bark prowadzi, nadgarstek i palce podążają z opóźnieniem; w ruchu w górę skrzydło częściowo się składa i skręca"""
    c = lambda d: cos(ph - d); rise = max(0, -sin(ph - .06)) ** 1.0; f = fold * rise
    return dict(TUCK, **W_((up + 27 * a * c(0), up + 31 * a * c(.05), up - 2 + 37 * a * c(.12), up - 5 + 46 * a * c(.18), up - 2 + 33 * a * c(.14), up + 27 * a * c(.1)), (10 * f, -14 * f, 20 * f, 32 * f, 10 * f, 3 * f), (6 * sin(ph) * a, 8 * sin(ph) * a, 10 * sin(ph - .06) * a, 12 * sin(ph - .1) * a, 9 * sin(ph - .08) * a, 7 * sin(ph - .04) * a)),
                hz=-.42 * a * c(.06), hp=pitch + 2.5 * a * sin(ph), cp=-2 * a * c(.1), np=-1 - 3 * a * sin(ph - .1), dp=2.2 * a * sin(ph - .15), tv=4 * a, tw=2, tph=ph, tp=-.5)
def fly(ph): return flap(ph)
def flee(ph): q = flap(ph, 1.3, 8, 1.4, 2); q.update(np=-6, dp=2, jw=8, tv=6); q['Arms'] += 9; q['Fores'] -= 12; q['FinAs'] += 18; q['FinTs'] += 20; q['FinBs'] += 8; return q
def glide(t): b = sin(t); return dict(TUCK, **W_((9 + b, 10 + 1.2 * b, 7 + 1.6 * b, 3 + 2.6 * sin(t - .1), 7 + 1.6 * b, 8 + b), (2, -2, 2, 3, 0, 0), (1.5 * b,) * 6), hz=.05 * b, np=2 * sin(t * 2), ny=5 * sin(t + .2), dy=7 * sin(t + .1), tw=3.5, tv=1.5, tph=t, hr=2 * b)
def hover(ph): q = flap(ph, 1.18, 14, 1.35, 0); q.update(hp=34 + 3 * sin(ph), np=-14, dp=-14, th=18 + 5 * sin(ph), sh=-6, ft=10, tp=-5, tv=5); return q
def keyed(keys):
    def f(x):
        out = {}
        for n in {k for _, q in keys for k in q}:
            v = [(t, q[n]) for t, q in keys if n in q]; v = ([(0, BASE.get(n) or 0)] if v[0][0] > 0 else []) + v + ([(1, v[-1][1])] if v[-1][0] < 1 else []); out[n] = Mv.pchip([a for a, _ in v], [b for _, b in v], x)
        return out
    return f
LEVEL = glide(0)
REAR = dict(W_((52, 60, 66, 58, 58, 50), (-6, -16, -14, -8, -6, -2), (-10, -14, -18, -20, -16, -12)), hp=40, cp=6, np=-20, dp=-26, jw=34, th=10, sh=-16, ft=-10, tp=-6, hz=.5, tv=2, tw=0)
warn_ = keyed([(0, LEVEL), (.18, dict(W_((-16, -20, -24, -30, -20, -14), (6, -4, 8, 14, 4, 2)), hp=8, np=-4, jw=6, th=60, hz=-.5)), (.55, REAR), (1, {**REAR, 'hp': 46, 'jw': 42})])
def warn(t): q = warn_(t); w = ss(.4, .6, t); q['hr'] = 3 * w * sin(t * 5); q['dr'] = 5 * w * sin(t * 5 + .2); q['FinTe'] += 5 * w * sin(t * 9); q['tph'] = t * 2; return q
def dive(t): b = sin(t); return dict(W_((-4 + b, 2 + b, -4 + 1.5 * b, -10 + 3 * b, -2 + b, b), (28, 4, 40, 50, 24, 10), (4, 5, 6, 8, 5, 4)), th=40, sh=-30, ft=-18, hp=-3, np=-2, dp=4, jw=20 + 3 * b, tv=2, tw=1, tph=t)
SIT = dict(W_((-42, -58, 24, 28, 12, 0), (20, -58, 66, 58, 26, 4), (0, 0, 0, 0, 15, 22)), hp=17, cp=3, np=7, dp=-20, th=0, sh=0, ft=-14, hz=0, tp=-1.7, jw=0, tw=0, tv=0)
def perch(t): b = sin(2 * t); look = 26 * (ss(.1, .16, t) - ss(.36, .42, t)) - 30 * (ss(.52, .58, t) - ss(.84, .9, t)); return {**SIT, 'hz': .03 * b, 'cp': 3 + .8 * b, 'np': 7 - .8 * b, 'ny': look * .6, 'dy': look, 'dr': look * .15, 'jw': 2 + 2 * max(0, b), 'tw': 3, 'tph': t, 'FinAe': 24 + 1.5 * b, 'FinTe': 28 + 2 * b}
FLARE = dict(W_((34, 38, 40, 34, 36, 32), (-4, -8, -8, -4, -4, 0), (-14, -18, -22, -24, -20, -16)), hp=46, cp=4, np=-22, dp=-22, th=-6, sh=-8, ft=-16, hz=.6, tp=-7, jw=6)
land = keyed([(0, LEVEL), (.3, FLARE), (.52, {**FLARE, **W_((4, 2, 0, -4, 2, 4), (0, -6, 4, 8, 0, 0)), 'hz': .3}), (.7, dict(W_((-20, -30, 20, 26, 14, 8), (10, -30, 34, 32, 14, 2)), hp=28, np=-6, dp=-14, hz=-.35, th=8, sh=-14, ft=-10, tp=0)), (1, SIT)])
rise_ = keyed([(0, SIT), (.22, {**SIT, 'hz': -.5, 'hp': 10, 'np': -4}), (.45, dict(W_((56, 62, 60, 52, 56, 50), (-4, -14, -10, -6, -4, 0)), hp=36, np=-18, dp=-10, hz=.7, th=0, sh=-4, ft=20, jw=10, tp=-4)), (.72, dict(W_((-24, -28, -30, -36, -26, -20), (2, -4, 8, 14, 4, 0)), hp=24, np=-10, dp=-6, hz=.4, th=40, sh=20, ft=40)), (1, fly(0))])
def hit(s):      # s: +1 cios z lewej
    a, b = ('', 'R') if s > 0 else ('R', ''); w = lambda k, e, sw: {n + 'e' + k: x for n, x in zip(WN, e)} | {n + 's' + k: x for n, x in zip(WN, sw)}; L0 = {**LEVEL, **w('R', [LEVEL[n + 'e'] for n in WN], [LEVEL[n + 's'] for n in WN]), 'hr': 0, 'ny': 0, 'dy': 0}
    return keyed([(0, L0), (.18, {**w(a, (-24, -30, -34, -40, -28, -20), (18, -20, 40, 48, 20, 8)), **w(b, (40, 46, 50, 46, 44, 38), (-2, -8, -4, 0, -2, 0)), 'hr': -s * 26, 'hz': -.5, 'ny': s * 18, 'dy': s * 16, 'np': 8, 'jw': 34, 'th': 40, 'hp': 8}), (.5, {**w(a, (26, 32, 34, 30, 30, 24), (4, -8, 10, 14, 4, 0)), **w(b, (-10, -12, -14, -20, -10, -6), (4, -4, 8, 12, 2, 0)), 'hr': s * 9, 'hz': -.25, 'ny': -s * 4, 'dy': -s * 4, 'jw': 16}), (1, L0)])
LIMP = dict(W_((44, 52, 60, 66, 54, 44), (12, -30, 34, 44, 16, 4), (8, 14, 18, 22, 16, 10)), hp=4, np=26, dp=22, jw=20, th=30, sh=20, ft=30, tp=5, hz=0)
death_ = keyed([(0, LEVEL), (.12, {**REAR, 'jw': 46, 'hp': 16}), (.4, {**LIMP, 'np': -10, 'dp': 10}), (1, LIMP)])
def death(t): q = death_(t); w = ss(.3, .5, t); q['FinTe'] += 9 * w * sin(t * 6); q['FinAe'] += 5 * w * sin(t * 6 - .1); q['tv'] = 8 * w; q['tph'] = t * 3; return q
FLAT = dict(W_((-7, -13, -5, -3, -7, -8), (14, -26, 30, 42, 14, 2), (0, 0, 0, 0, 3, 6)), WAR=0, hp=0, np=-12, dp=-2, dr=24, ny=14, jw=16, th=60, sh=26, ft=40, tp=-1.2, ty=4, hz=0); FLAT.pop('WAR')
def lie(t): return dict(FLAT)
MIR_ = lambda q: q
CLIPS = {'fly': (1.57, fly, 1), 'glide': (4.0, glide, 1), 'hover': (1.1, hover, 1), 'flee': (.84, flee, 1), 'warn': (.92, warn, 0), 'dive': (.7, dive, 1), 'land': (1.2, land, 0), 'perch': (6.0, perch, 1), 'rise': (.9, rise_, 0), 'hitL': (.5, hit(1), 0), 'hitR': (.5, hit(-1), 0), 'death': (1.4, death, 0), 'lie': (1.0, lie, 0)}
# ————————————————————————————— Blender —————————————————————————————
bpy.ops.wm.read_factory_settings(use_empty=True); COL = bpy.context.scene.collection; IM = paint(); mat = bpy.data.materials.new(NAME); mat.use_backface_culling = False; mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']
def tex(n): t = nt.nodes.new('ShaderNodeTexImage'); t.image = IM[n]; return t.outputs[0]
nt.links.new(tex('kolor'), bs.inputs['Base Color']); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex('normalne'), nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal']); sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tex('szorstkosc'), sp.inputs[0]); nt.links.new(sp.outputs['Green'], bs.inputs['Roughness']); nt.links.new(sp.outputs['Blue'], bs.inputs['Metallic']); nt.links.new(tex('swiecenie'), bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1
ad = bpy.data.armatures.new('PlaszczkaRig'); arm_ = bpy.data.objects.new('PlaszczkaRig', ad); COL.objects.link(arm_); bpy.context.view_layer.objects.active = arm_; arm_.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); r = ad.edit_bones.new('Root'); r.head = (0, 0, 0); r.tail = (0, 0, .5)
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
