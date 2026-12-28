"""PANCERNIK WYDM – gatunek studia stworzeń: niski, szeroki stwór pustyni w zachodzących na siebie płytach. Nogi rozstawione na boki, chód jaszczura:
stopy po przekątnej prawie razem, cały tułów wije się na boki, ogon w przeciwną stronę. Atakuje zwinięty w kulę albo podrzutem rogu; ogon kończy buława.
Budowa: sh tools/assets/creature-build.sh predator_piaskowa"""
import math
import numpy as np
from creature_shape import V, X, F_, Z, sm, Anatomy
import creature_parts as P, creature_moves as Mv
from creature_parts import unit, blade, cone, toe, eye, tube, curve
from creature_paint import srgb, lin, noise, fbm, mix, seg, cells
NAME, RIG = 'predator_piaskowa', 'PiaskowaRig'; MIDZ = (1.9, 1.5)
# głowa opisana w układzie głowy Nemei i przeniesiona: szeroki, płaski klin tuż nad ziemią
HS, HO, H0 = V(1.42, .92, .92), V(0, 2.72, 1.92), V(0, 3.0, 4.38)
def h(x, f, z): return HO + (V(x, f, z) - H0) * HS
def hinv(p): return (p - HO) / HS + H0
AXIAL = {
 'Hips': (V(0, -1.7, 1.95), V(0, -.95, 2.02)), 'Spine1': (V(0, -.95, 2.02), V(0, -.1, 2.06)), 'Spine2': (V(0, -.1, 2.06), V(0, .7, 2.06)),
 'Chest': (V(0, .7, 2.06), V(0, 1.6, 2.02)), 'Neck1': (V(0, 1.6, 2.02), V(0, 2.18, 1.98)), 'Neck2': (V(0, 2.18, 1.98), HO),
 'Head': (HO, h(0, 4.9, 4.3)), 'Jaw': (h(0, 3.32, 4.2), h(0, 4.75, 3.95)),
 'ManeN': (V(0, 2.0, 2.6), V(0, 1.5, 3.0)), 'ManeS': (V(0, .8, 2.8), V(0, .2, 3.2)),
 'EarL': (h(.42, 3.1, 4.9), h(.8, 2.8, 5.2)), 'EarR': (h(-.42, 3.1, 4.9), h(-.8, 2.8, 5.2)),
}
TAIL = [V(0, -2.2, 1.9), V(0, -2.68, 1.8), V(0, -3.16, 1.69), V(0, -3.64, 1.58), V(0, -4.12, 1.49), V(0, -4.6, 1.42), V(0, -5.08, 1.38)]
FL = dict(top=V(.62, .95, 2.55), sh=V(1.0, 1.28, 1.86), el=V(1.68, .86, 1.46), wr=V(1.62, 1.2, .62), ball=V(1.66, 1.46, .2), tip=V(1.68, 1.96, .1))
HL = dict(hip=V(.86, -1.5, 1.9), kn=V(1.68, -.98, 1.5), hk=V(1.5, -1.66, .7), ball=V(1.54, -1.4, .2), tip=V(1.56, -.9, .1))
TORSO = [
 (V(0, 1.0, 1.98), V(0, -.9, 2.0), 1.38, 1.42, (Z, .66), .35, 0), (V(0, 1.55, 1.98), V(0, 1.0, 2.0), 1.12, 1.3, (Z, .66), .35, 0), (V(0, -.9, 2.0), V(0, -1.85, 1.94), 1.36, .96, (Z, .66), .35, 0),
 (V(0, 1.1, 2.55), V(0, -1.2, 2.5), .5, .46, None, .5, 0), (V(.62, .95, 2.35), V(1.08, 1.25, 1.95), .42, .5, (Z, .85), .3, 1), (V(.6, -1.3, 2.25), V(1.0, -1.45, 1.9), .5, .52, (Z, .85), .3, 1),
]
FORE = [
 (FL['sh'], FL['el'], .5, .42, None, .16, 1), (V(1.72, .84, 1.44), V(1.74, .82, 1.3), .3, .26, None, .12, 1), (V(1.68, .92, 1.42), FL['wr'], .42, .32, None, .15, 1),
 (FL['wr'], V(1.65, 1.36, .36), .33, .36, None, .12, 1), (V(1.65, 1.3, .27), V(1.66, 1.62, .26), .4, .5, (Z, .55), .16, 1),
]
HIND = [
 (HL['hip'], HL['kn'], .62, .42, None, .2, 1), (V(.8, -1.75, 1.8), V(1.5, -1.2, 1.45), .4, .3, None, .3, 1), (V(1.7, -.96, 1.5), V(1.66, -1.04, 1.36), .3, .27, None, .14, 1),
 (V(1.66, -1.08, 1.42), HL['hk'], .4, .29, None, .15, 1), (HL['hk'], V(1.52, -1.54, .34), .3, .33, None, .12, 1), (V(1.52, -1.56, .26), V(1.54, -1.24, .25), .38, .47, (Z, .55), .16, 1),
]
NECK = [(V(0, 1.4, 2.0), V(0, 2.75, 1.93), 1.08, .74, (Z, .74), .35, 0), (V(0, 1.5, 2.45), V(0, 2.8, 2.2), .4, .32, None, .35, 0)]
HEAD = [
 (h(0, 3.05, 4.46), h(0, 3.6, 4.5), .66, .6, (Z, .84), .3, 0), (h(0, 3.8, 4.34), h(0, 4.55, 4.12), .5, .34, (Z, .84), .25, 0), (h(0, 3.5, 4.86), h(0, 4.6, 4.5), .22, .14, (X, 1.5), .2, 0),
 (h(.42, 3.1, 4.28), h(.42, 3.7, 4.16), .44, .34, None, .18, 1), (h(.44, 3.3, 4.72), h(.38, 3.95, 4.58), .2, .14, None, .14, 1), (h(0, 4.72, 4.34), h(0, 4.84, 4.12), .17, .13, (X, 1.5), .08, 0),
]
JAW = [(h(.24, 3.36, 4.05), h(.13, 4.45, 3.9), .19, .14, None, .14, 1), (h(0, 3.36, 3.97), h(0, 4.45, 3.82), .27, .19, None, .16, 0), (h(0, 4.45, 3.83), h(0, 4.56, 3.9), .2, .16, None, .1, 0)]
EYE = (h(.44, 3.9, 4.5), .098); LID = (h(.52, 3.7, 4.68), h(.38, 4.14, 4.62), .125, .1)
TAILP = [(TAIL[i], TAIL[i + 1], .62 - .068 * i, .62 - .068 * (i + 1), None, .02, 0) for i in range(6)]
hz = lambda f, z: tuple(h(0, f, z)[1:])
NST = [(3.18, 4.44, 0), (3.36, 4.48, 0), (3.53, 4.48, 0), (3.69, 4.46, 0), (3.83, 4.44, 0), (3.96, 4.42, -2), (4.09, 4.38, -4), (4.22, 4.34, -6), (4.36, 4.3, -8), (4.5, 4.25, -10), (4.64, 4.22, -11), (4.76, 4.2, -11)]
ST = [(-2.12, 1.9, 6), (-1.98, 1.92, 0), (-1.78, 1.93, 0), (-1.52, 1.95, 0), (-1.24, 1.97, 0), (-.96, 1.99, 0), (-.68, 2.0, 0), (-.4, 2.0, 0), (-.12, 2.0, 0), (.16, 2.0, 0),
      (.44, 2.0, 0), (.72, 2.0, 0), (1.0, 2.0, 0), (1.28, 2.0, 0), (1.54, 2.0, 0), (1.8, 1.99, 0), (2.06, 1.98, 0), (2.32, 1.97, 0), (2.58, 1.96, 0), (2.76, 1.95, 0)] + [(h(0, f, z)[1], h(0, f, z)[2], t) for f, z, t in NST]
S = Anatomy(AXIAL, TAIL, FL, HL, SHIFT=.25, TORSO=TORSO, FORE=FORE, HIND=HIND, NECK=NECK, HEAD=HEAD, JAW=JAW, LID=LID, TAILP=TAILP, EYE=EYE, ST=ST, HEAD_FROM=20,
            FP=(11, 15, 5, 8), HP=(1, 5, 5, 8), TOE=.18, CAST=2.3, LEGCAST=.95, HEAD_K=.35, MOUTH=(hz(3.42, 0)[0], .45), SPINE_WD=.4, PLANTI=[0, 0, 0, 0, .1, .1, 0],
            LEGW=dict(fore=(.24, .22, .1), hind=(.26, .22, .1)), TAILW=(.2, .16, .16, .16, .16, .16), TAIL0=V(0, -1.6, 1.95),
            TRUNKW=dict(f=(-2.3, 2.0), sc=(.7, .3, .9, .3, .8), ua=(.95, .3, .75, .75, 1.2), th=(.97, .35, .85, .7, 1.15, 2.3, 2.7), sh=(.12, .55, .35)),
            NOSE=[hz(4.93, 4.36), hz(4.96, 4.26), hz(4.94, 4.14), hz(4.87, 4.04)], NOSE_M=(.14, hz(4.86, 0)[0], [hz(0, z)[1] for z in (4.36, 4.26, 4.14, 4.04)]),
            FEND=V(1.66, 1.78, .17), HEND=V(1.54, -1.08, .17),
            FSTAT=[(0, .62), (0, .84), (1, .06), (1, .24), (1, .44), (1, .64), (1, .84), (2, .1), (2, .55), (3, .1), (3, .6)],
            HSTAT=[(0, .6), (0, .8), (0, .95), (1, .12), (1, .3), (1, .5), (1, .7), (1, .88), (2, .12), (2, .55), (3, .05), (3, .6)],
            JST=[hz(*q) for q in [(3.18, 4.04), (3.34, 4.02), (3.5, 4.0), (3.68, 3.98), (3.87, 3.96), (4.06, 3.94), (4.23, 3.92), (4.38, 3.91), (4.5, 3.91), (4.6, 3.92)]],
            SPINE=[('Hips', -.95), ('Spine1', -.1), ('Spine2', .7), ('Chest', 1.62), ('Neck1', 2.2), ('Neck2', 2.8), ('Head', 9)])
# ————————————————————————————— dodatki —————————————————————————————
S.STRIP = .2
S.RECT = dict(plate=(.005, .005, .26, .185), spike=(.275, .005, .09, .185), toe=(.375, .005, .13, .185), eye=(.515, .005, .13, .09), sole=(.515, .105, .13, .085), claw=(.655, .005, .06, .185), tooth=(.725, .005, .07, .185), plate2=(.805, .005, .19, .185))
SHIELD = lambda u: np.interp(u, [0, .3, .62, .85, 1], [.82, 1, .96, .62, 0])
SPIKE = lambda u: 1 - u ** 1.4
def plate_w(f):
    """płyty karku i kłębu jeżą się w gniewie (ManeN, ManeS), reszta idzie z kręgosłupem"""
    b = S.spine_w(f); k = .6 * float(sm(-.7, .2, f)) * float(1 - sm(2.1, 2.5, f)); m = float(sm(1.1, 1.7, f)); w = {a: v * (1 - k) for a, v in b.items()}; w['ManeN'] = k * m; w['ManeS'] = k * (1 - m); return w
def tail_at(u):
    j = min(int(u * 6), 5); t = u * 6 - j; return TAIL[j] + (TAIL[j + 1] - TAIL[j]) * t, .62 - .068 * u * 6, j + 1
def accessories(lod):
    H, C = P.Parts(S.RECT), P.Parts(S.RECT); hd, jw = {'Head': 1.}, {'Jaw': 1.}; sg = (3, 2, 2)[lod]
    # pancerz: poprzeczne pasy zachodzących płyt, środkowa z kilem; pasy ku tyłowi leżą pod poprzednimi jak dachówki
    rows = np.linspace(2.62, -2.25, (10, 8, 6)[lod]); st = rows[0] - rows[1]
    for i, f in enumerate(rows):
        sh = float(np.interp(f, [-2.25, -1.2, .4, 1.3, 1.9, 2.62], [.62, .92, .95, 1.22, 1.0, .62])); w = plate_w(f); L = st * 1.75 * (.7 + .3 * sh)
        p, n = S.surface(f, 0); p = p.copy(); p[0] = 0; n = unit(V(0, n[1], n[2])); blade(C, p + V(0, .16, -.05), V(0, -1, .42 * sh), n, L * 1.1, .8 * sh * (1, 1.1, 1.5)[lod], w, sg, bend=.02, thick=.42, kind='plate', wide=SHIELD)
        for k, th in enumerate(((27, 50, 73), (30, 60), (44, ))[lod]):
            p, n = S.surface(f + (.5 * st if k % 2 == 0 else 0), th); blade(H, p - n * .05 + V(0, .1, 0), unit(V(.12 + .1 * k, -1, 0) + n * (.3 - .06 * k)), n, L * (1.06 - .1 * k), (.86 - .1 * k if lod == 0 else (1.05, 1.4)[lod - 1]) * sh, w, sg, bend=-.06, thick=.3, kind='plate2' if (i + k) % 3 == 0 else 'plate', wide=SHIELD)
        # kolce boczne: największe nad barkiem i biodrem
        big = float(np.exp(-((f - 1.35) / .5) ** 2) + .8 * np.exp(-((f + 1.2) / .55) ** 2)); L = .3 + .95 * big
        if f < 2.0 and (lod < 2 or big > .4): p, n = S.surface(f, 92); blade(H, p - n * .08, unit(n + V(.25, -.8, .16)), Z, L, .22 + .24 * big, w, (3, 2, 2)[lod], bend=.12, thick=.42, kind='spike', wide=SPIKE)
    # ogon: obręcze płyt, boczne kolce, buława
    m = (8, 5, 3)[lod]
    for i in range(m):
        u = (i + .05) / m; c, r, j = tail_at(u * .92); w = {'Tail%d' % j: 1.}; L = 2.6 / m * 1.35
        blade(C, c + V(0, .1, r * .92), V(0, -1, .1), Z, L, r * 1.3 * (1, 1.2, 1.5)[lod], w, 2, bend=-.05, thick=.24, kind='plate', wide=SHIELD)
        if lod < 2:
            a = np.radians(58); n = V(np.sin(a), 0, np.cos(a)); blade(H, c + n * r * .92 + V(0, .1, 0), V(.06, -1, .02), n, L, r * 1.25 * (1, 1.25)[lod], w, 2, bend=-.05, thick=.2, kind='plate2' if i % 2 else 'plate', wide=SHIELD)
            blade(H, c + V(r * .86, 0, .04), unit(V(1, -.75, .12)), Z, .5 - .03 * i, .2, w, 2, bend=.1, thick=.42, kind='spike', wide=SPIKE)
    e = TAIL[6]; w = {'Tail6': 1.}; n = (6, 4, 4)[lod]; t = curve([e + V(0, .34, 0), e + V(0, .05, .02), e + V(0, -.32, .05), e + V(0, -.62, .06)], n); tube(C, t, list(np.interp(np.linspace(0, 1, n), [0, .3, .62, .9, 1], [.22, .5, .52, .3, 0])), w, 'plate2', (9, 7, 5)[lod], (Z, .8))
    for a, ff, L in ((90, -.12, .62), (52, -.3, .5), (118, -.4, .5), (72, -.55, .44))[:(4, 3, 1)[lod]]:
        a = np.radians(a); n = V(np.sin(a), -.35, np.cos(a)); cone(H, e + V(0, ff, .04) + n * V(.42, .2, .34), n, F_, L, .15, w, 'spike', (6, 4, 3)[lod], 2, .12)
    # głowa: róg na nosie, kolce potylicy jak kryza, brwi z płyt
    t = curve([h(0, 4.46, 4.5), h(0, 4.66, 4.85), h(0, 4.72, 5.3), h(0, 4.58, 5.78)], (6, 4, 3)[lod]); tube(C, t, list(np.interp(np.linspace(0, 1, len(t)), [0, .3, 1], [.24, .17, 0])), hd, 'spike', (8, 6, 4)[lod], (X, .8))
    for x, z, d, L, W in ((.2, 4.92, V(.18, -1, .55), .62, .36), (.46, 4.76, V(.6, -1, .4), .74, .38), (.6, 4.42, V(1, -.75, .12), .7, .34))[(0, 0, 1)[lod]:]:
        blade(H, h(x, 3.28, z), unit(d), Z, L, W, {'EarL': .5, 'Head': .5}, sg, bend=.18, thick=.36, kind='spike', wide=SPIKE)
    blade(H, h(.24, 4.26, 4.68), V(.42, -1, .12), V(.2, .1, 1), .92, .42, hd, sg, bend=.05, thick=.3, kind='plate2', wide=SHIELD); blade(C, h(0, 4.5, 4.6), V(0, -1, .34), Z, .72, .56, hd, sg, bend=-.1, thick=.3, kind='plate', wide=SHIELD); blade(C, h(0, 3.95, 4.95), V(0, -1, .2), Z, .95, .8, hd, sg, bend=-.1, thick=.3, kind='plate', wide=SHIELD); blade(H, h(.3, 3.75, 4.92), V(.3, -1, .1), V(.4, 0, 1), .8, .6, hd, sg, bend=-.1, thick=.28, kind='plate2', wide=SHIELD)
    if lod < 2:
        eye(H, S.EYE[0] + V(-.005, .01, 0), S.EYE[1] * 1.05, V(.82, .52, .14), hd, (10, 7)[lod], (3, 2)[lod])
        for i, f in enumerate((4.62, 4.4, 4.18, 3.98, 3.8)[:(5, 3)[lod]]): x = .16 + .05 * i; cone(H, h(x, f, 4.02), V(.1, 0, -1), V(0, -1, 0), .2 - .015 * i, .07, hd, 'tooth', 4, 1); cone(H, h(x * .85, f - .1, 3.95), V(.1, 0, 1), V(0, -1, 0), .16, .06, jw, 'tooth', 4, 1)
        for b, e_, wi, wo, r in ((FL['ball'], FL['tip'], 'ToeIn_L', 'ToeOut_L', .19), (HL['ball'], HL['tip'], 'ToeHIn_L', 'ToeHOut_L', .175)):
            for x, l in ((-.3, .86), (0, 1), (.3, .86)):
                a = V(b[0] + x * .85, b[1] + .02, .21); e = V(b[0] + x * 1.2, b[1] + .05 + (e_[1] - b[1]) * l, .13); w = {wi: .5, wo: .5} if x == 0 else {wi if x < 0 else wo: 1.}
                toe(H, a, e, r, w, (7, 5)[lod], (4, 3)[lod]); cone(H, e + V(0, -.04, .05), V(x * .3, 1, -.1), Z, .52, .1, w, 'claw', (5, 4)[lod], (3, 1)[lod], .45)
    return H, C
# ————————————————————————————— malowanie —————————————————————————————
C = {k: lin(srgb(v)) for k, v in dict(piach='#7a4a35', piach2='#a8714a', rdza='#5e2c22', skora='#33201f', brzuch='#a87a58', szczel='#160d0d', plyta='#b9824e', plyta2='#dcb27a', plyta3='#84482f', wapien='#f2e2bd', kosc='#ecdcb8', kosc2='#8a6844',
     pazur='#2c1f1c', warga='#1d1311', paszcza='#6c2a2e', jezyk='#b0565a', oko='#ffcf5a').items()}
HEAT = np.array([1., .62, .16]); BASE = C['piach']
def strata(t):
    """warstwy jak w piaskowcu: pasy różnej grubości i barwy"""
    a = .5 + .5 * np.sin(t * 9.0 + 1.7 * np.sin(t * 3.1)); b = .5 + .5 * np.sin(t * 23 + 2 * np.sin(t * 5.3)); return .65 * a + .35 * b
def detail(p, n):
    """relief siatki wzorcowej: guzkowata skóra gada"""
    return .02 * (1 - sm(.1, .5, cells(p * 5.2))) + .01 * fbm(p * 6.)
def body(p, n, ao, tag):
    x, f, z = p[..., 0], p[..., 1], p[..., 2]; w = fbm(p * 1.4); w2 = fbm(p * 3.7 + 5); up = n[..., 2]; q = hinv(p); d = cells(p * 5.2); peb = 1 - sm(.12, .5, d); crack = sm(.42, .62, d)
    a = np.clip((z + .25 * w) / 2.6, 0, 1); c = mix(np.broadcast_to(C['skora'], p.shape), C['piach'], sm(.12, .6, a) * .9); c = mix(c, C['rdza'], sm(.0, .5, w2) * .5); c = mix(c, C['brzuch'], sm(.25, .8, -up) * sm(.9, 1.2, z) * .75); c = mix(c, C['piach2'], peb * .4 * sm(-.3, .5, up)); c = mix(c, C['szczel'], crack * .6)
    rough = .74 + .06 * w; mouth = 0 * x; lip = 0 * x
    if tag == 1:
        c = mix(c, C['piach'], .3 + 0 * x); c = mix(c, C['skora'], sm(4.0, 4.3, q[..., 1] + .1 * w2) * .6); c = mix(c, C['kosc2'], sm(4.45, 4.7, q[..., 1] + .12 * w2) * .85); e = np.linalg.norm(p - S.EYE[0], axis=-1); c = mix(c, C['szczel'], (1 - sm(.14, .28, e + .04 * w2)) * .9)
        mouth = sm(3.3, 3.5, q[..., 1]) * (1 - sm(-.72, -.45, up)) * (1 - sm(4.08, 4.18, q[..., 2])) * (1 - sm(.3, .4, q[..., 0])); lip = sm(3.45, 3.6, q[..., 1]) * (1 - sm(4.0, 4.12, q[..., 2])) * (1 - mouth)
    if tag == 2: c = mix(np.broadcast_to(C['brzuch'], p.shape), C['plyta3'], sm(3.9, 4.4, q[..., 1]) * .7) * (1 - .3 * crack)[..., None]; mouth = sm(.4, .65, up); lip = sm(.05, .3, up) * (1 - mouth)
    c = mix(c, C['warga'], lip * .8); c = mix(c, C['paszcza'], mouth)
    if tag == 2: c = mix(c, C['jezyk'], mouth * (1 - sm(.1, .2, x)))
    k = 1 - mouth; glow = sm(.35, .75, up) * sm(1.9, 2.3, z) * (1 - sm(2.2, 2.7, f)) * k * crack * .55 if tag == 0 else 0 * x      # żar w szczelinach pod płytami
    c = c * (1 + .2 * w2)[..., None] * (.42 + .58 * ao ** 1.1)[..., None]; rough = rough - .35 * mouth - .25 * lip
    return c, np.clip(rough, .2, .95), glow[..., None] * HEAT, (peb - .7 * crack) * k * .9 + w2 * .2
def strip(kind, u, v):
    z0 = u * 0; one = np.ones(u.shape + (3,)); nz = fbm(np.stack([u * 7, v * 5, z0 + len(kind) * 1.7], -1)); st = noise(np.stack([u * 34, v * 3, z0], -1)); e = np.abs(u - .5) * 2; em = one * 0; ro = z0 + .6; ht = st * .4
    if kind[:5] == 'plate':     # płyta: warstwy przyrostu równoległe do krawędzi, jasny starty brzeg, ciemna nasada, rysy
        r = np.sqrt((e * .95) ** 2 + (np.abs(v - .3) / .7 * np.where(v > .3, 1, .6)) ** 2); s = strata(r * .8 + .16 * nz + (3 if kind == 'plate2' else 0)); c = mix(one * C['plyta'], C['plyta2'], s * .8 + .3 * nz); c = mix(c, C['plyta3'], (1 - sm(.0, .5, s)) * .55)
        if kind == 'plate2': c = mix(c, C['rdza'], .35 + z0)
        c = mix(c, C['wapien'], sm(.72, 1., r + .08 * nz) * .85); c = c * (1 - .72 * (1 - sm(.02, .24, v)))[..., None]; scr = 1 - sm(.0, .06, np.abs(noise(np.stack([u * 5 + v * 3, v * 14, z0 + 3], -1)))); c = c * (1 - .28 * scr)[..., None] * (1 + .16 * st)[..., None]; ht = s * .7 - scr * .6 + sm(.75, .95, r) * .5; ro = z0 + .56 + .1 * nz
        em = ((1 - sm(.01, .09, v)) * .5)[..., None] * HEAT
    elif kind == 'spike': c = mix(one * C['plyta3'], C['kosc'], sm(.1, .85, v + .15 * nz)) * (1 + .22 * noise(np.stack([v * 22, u * 3, z0], -1)))[..., None]; c = mix(c, C['pazur'], sm(.86, 1, v) * .7); ro = z0 + .42
    elif kind == 'toe': d = cells(np.stack([u * 8, v * 6, z0], -1)); c = mix(one * C['skora'], C['piach'], (1 - sm(.15, .5, d)) * .7) * (1 + .15 * st)[..., None]; ht = 1 - d
    elif kind == 'eye':
        r = np.hypot(u - .5, v - .5) * 2; a = np.arctan2(v - .5, u - .5); pup = 1 - sm(.6, 1.1, np.hypot((u - .5) / .06, (v - .5) / .24)); iris = 1 - sm(.62, .8, r); ray = .75 + .45 * noise(np.stack([a * 9, r * 4, z0], -1)); c = mix(one * C['warga'] * .5, C['oko'] * ray[..., None], iris); c = mix(c, one * .004, pup); em = (iris * (1 - pup) * ray)[..., None] * np.array([1., .55, .08]) * .55; ro = z0 + .15; ht = z0
    elif kind == 'claw': c = mix(one * C['pazur'], C['kosc2'], sm(.55, 1, v)) * (1 + .15 * st)[..., None]; ro = z0 + .34
    elif kind == 'tooth': c = mix(one * C['kosc2'] * .8, C['kosc'], sm(.05, .5, v + .15 * nz)); ro = z0 + .3; ht = ht * .4
    else: c = one * C['warga'] * (1 + .3 * nz)[..., None]
    return c, ro, em, ht
# ————————————————————————————— klipy —————————————————————————————
GUARD = dict(hz=-.24, hp=0, np=2, dp=-3, tp=4, tc=-1, FLf=.14, FRf=-.12, HLf=-.16, HRf=.12, FLx=.04, FRx=.04, HLx=.04, HRx=.04, ea=.05, mn=.05)
CYCLE = dict(walk=2.7, stalk=2.7, trot=3.9, prowl=3.9, run=6.2)
KIT = Mv.Kit(S, GUARD, k=.42, gain=dict(hp=.6, np=.55, dp=.6, hr=.6, sr=.6), CYCLE=CYCLE, WALK=dict(HL=0, FR=.07, HR=.5, FL=.57), FLOOR=.2, SHUT=6)
sin, cos, ss = Mv.sin, Mv.cos, Mv.ss
def waddle(ph, L, du, lift, sway, low=0., bob=.03):
    """chód jaszczura: stopy po przekątnej, tułów wygina się w literę S, głowa trzyma kierunek, ogon zamiata w przeciwną stronę"""
    q = Mv.gait(ph, dict(HL=0, FR=.07, HR=.5, FL=.57), (du, du), (L * du, L * du), (lift, lift * .85), bias=(.04, -.04), pitch=((26, 40), (24, 36)))
    q.update(hz=GUARD['hz'] - bob * cos(2 * (ph - .2)) - .16 * low, hx=.05 * sway * sin(ph - .1), hp=.6 * sin(2 * ph), hy=11 * sway * cos(ph - .02), hr=-3.4 * sway * sin(ph - .05), sp=0, sy=-21 * sway * cos(ph - .05), sr=5 * sway * sin(ph - .1), np=2 - 3 * low, ny=9 * sway * cos(ph - .04), dp=-3 - 2 * low + 1.2 * cos(2 * ph), dy=1.5 * cos(ph - .1), dr=-2 * sway * sin(ph),
             tp=4 + 5 * low, tc=-1, tw=15 * sway, tph=ph + .25, ea=.1 + .4 * low, mn=.05 + .45 * low, jw=2 + 6 * low, sc=0); return q
def run(ph):
    """szarża: szybkie drobne kroki, tułów prawie sztywny, głowa opuszczona rogiem naprzód"""
    q = waddle(ph, CYCLE['run'], .36, .34, .8, .5, .06); q.update(np=-6, dp=-11, mn=.75, ea=.8, jw=6, tp=14, tw=9); return q
B0 = {k + a: 0 for k in Mv.FEET for a in 'zpta'}
DIG = dict(hz=-.5, hf=-.2, hp=-3, sp=-6, np=-10, dp=-16, jw=5, mn=1.2, ea=1, tp=30, tc=4, FLf=.5, FRf=.34, HLf=.2, HRf=.34)
CURL = dict(hz=-.3, hf=-.34, hp=-13, sp=-42, np=-62, dp=-96, jw=2, mn=.5, ea=0, tp=-34, tc=9, FLf=.02, FRf=.02, HLf=.1, HRf=.14, HLp=18, HRp=18)
wind_ = KIT.keyed([(0, {**GUARD, **B0, 'sp': 0, 'jw': 3, 'hf': 0}), (.22, DIG), (.58, {**DIG, 'hz': -.56, 'hf': -.3, 'mn': 1.35, 'tp': 36}), (1, CURL)], own=True)
def wind(t):
    """zakopuje się pazurami i grzechocze płytami, potem zwija się w kulę"""
    q = wind_(t); w = ss(.12, .24, t) * (1 - ss(.55, .7, t)); q['hr'] = 3.4 * w * sin(t * 13); q['sr'] = -3 * w * sin(t * 13 + .1); q['mn'] += .18 * w * sin(t * 13); q['tw'] = 22 * w; q['tph'] = t * 5; r = max(0, sin(t * 4.2)) * w; q['FLf'] -= .34 * r; q['FLz'] = .2 * max(0, -sin(t * 4.2)) * w; return q
TUCK = {**{k + 'a': 1 for k in Mv.FEET}, 'FLf': -.25, 'FRf': -.25, 'HLf': .3, 'HRf': .3, 'FLz': .55, 'FRz': .55, 'HLz': .55, 'HRz': .55, 'FLx': -.45, 'FRx': -.45, 'HLx': -.4, 'HRx': -.4, 'FLp': 50, 'FRp': 50, 'HLp': 40, 'HRp': 40, 'FLt': 50, 'FRt': 50, 'HLt': 40, 'HRt': 40}
BALL = dict(sp=-84, np=-88, dp=-190, tp=-62, tc=30, mn=0)
def roll(t):
    """toczy się w locie jeden pełny obrót i rozwija tuż przed uderzeniem: ląduje barkami i rogiem na celu"""
    o = ss(.74, 1, t); c = ss(0, .12, t); q = {**{k + a: 0 for k in Mv.FEET for a in 'xfzpta'}, **GUARD, **CURL}; a = -13 - 347 * (.5 * t + .5 * ss(0, 1, t)); r = math.radians(-a); R = 1.0                 # środek kuli leży przed biodrami
    for k, v in TUCK.items(): q[k] = q[k] * (1 - c) + v * c
    b = ss(0, .3, t)                                       # w powietrzu zwija się ciaśniej, niż pozwala grunt
    for k, v in BALL.items(): q[k] = q[k] * (1 - b) + v * b
    q.update(hp=a, hf=-.34 + R * (1 - math.cos(r)) * (1 - o) + .5 * o, hz=-.3 + R * math.sin(r) * .85 * (1 - o) + .1 * c * (1 - o) - .12 * o)
    for k, v in dict(sp=-7, np=-9, dp=-14, jw=30, mn=1.2, ea=1, tp=16, tc=2).items(): q[k] = q[k] * (1 - o) + v * o
    q['dp'] = q['dp'] + (a + 13) * (1 - o)                # głowa ustawiana w świecie, więc obraca się razem z kulą
    for k, f, z, p in (('FL', .85, .0, 0), ('FR', .7, .0, 0), ('HL', .1, .22, 26), ('HR', .3, .18, 24)):
        for s, v in dict(f=f, z=z, x=.08, p=p, t=p).items(): q[k + s] = q[k + s] * (1 - o) + v * o
        q[k + 'a'] = 1. if .04 < t and o < .5 else 0.
    return q
SLAM = {**roll(1.), 'hp': 0}
UNCURL = dict(hz=-.2, hf=.1, hp=6, sp=6, np=6, dp=-6, jw=14, mn=1.1, ea=1, tp=10, tc=0)
gore = KIT.keyed([(0, {**GUARD, **CURL, **B0, 'ny': 0, 'dy': 0, 'sy': 0, 'dr': 0}), (.3, {**UNCURL, 'FLf': .7, 'FRf': .5, 'FLz': .4, 'FRz': .3, 'FLp': 30, 'FRp': 30, 'HLf': -.4, 'HRf': -.3, 'HLp': 40, 'HRp': 40, 'np': -18, 'dp': -28, 'ny': -14, 'dy': -30, 'sy': -12, 'dr': -10}),
                  (.68, {**UNCURL, 'hf': .4, 'np': -16, 'dp': -22, 'ny': -8, 'dy': -24, 'sy': -14, 'dr': -22, 'FLf': .85, 'FRf': .75, 'FLz': .12, 'FRz': .1}), (1, {**SLAM, 'np': 12, 'dp': 20, 'dy': 20, 'ny': 12, 'sy': 14, 'dr': 16, 'jw': 22, 'hp': 5})], own=True)
land = KIT.keyed([(0, SLAM), (.18, {**SLAM, 'hz': -.62, 'hp': -4, 'np': -4, 'dp': -8, 'jw': 10, 'HLz': 0, 'HRz': 0, 'HLp': 4, 'HRp': 4, 'HLt': 0, 'HRt': 0, 'tp': 26}), (.5, {**SLAM, 'hz': -.4, 'hf': .3, 'hp': -1, 'np': 0, 'dp': -4, 'jw': 8, 'HLz': 0, 'HRz': 0, 'HLp': 0, 'HRp': 0, 'HLt': 0, 'HRt': 0, 'mn': .9, 'tp': 8}), (.76, dict(FLz=.16, FLf=.4, FRf=.2, HRf=.2, HLf=0, hz=-.2, hf=.05)), (1, {**GUARD, 'FLz': 0, 'hz': -.1, 'hf': 0, 'sp': 0, 'jw': 4, 'mn': .5, 'ea': .5})], own=True)
# z bliska: podrzut rogiem od ziemi; zamach przednimi pazurami kopacza
bite = KIT.keyed([(0, {**GUARD, 'hf': 0, 'jw': 3, 'sp': 0}), (.22, dict(hz=-.34, hf=-.26, hp=-4, sp=-7, np=-22, dp=-32, jw=4, mn=1, ea=1, tp=20)), (.4, dict(hz=-.3, hf=.3, hp=-3, sp=-2, np=-20, dp=-26, jw=8)), (.5, dict(hz=-.12, hf=.42, hp=7, sp=9, np=22, dp=34, jw=18, dr=8)), (.66, dict(hz=-.14, hf=.3, hp=5, sp=5, np=16, dp=22, dr=-6, dy=8, jw=12)), (1, {**GUARD, 'hz': -.1, 'hf': 0, 'sp': 0, 'jw': 4, 'dr': 0, 'dy': 0, 'mn': .5, 'ea': .4})], own=True)
claw = KIT.keyed([(0, {**GUARD, 'hf': 0, 'jw': 3, 'sp': 0, 'sr': 0, 'sy': 0, 'FRz': 0, 'FRp': 0, 'FRt': 0}), (.26, dict(hz=-.2, hf=-.14, hp=5, sp=6, np=2, dp=2, jw=16, sr=-9, sy=-14, FRx=.3, FRz=.95, FRf=.3, FRp=50, FRt=20, mn=1, ea=1)), (.44, dict(hz=-.14, hf=.22, hp=3, sr=3, sy=8, FRx=.0, FRz=.95, FRf=.85, FRp=20, FRt=-20, jw=24, np=-3)), (.56, dict(hz=-.26, hf=.28, hp=-2, sr=8, sy=17, FRx=-.5, FRz=.28, FRf=.75, FRp=20, FRt=0, jw=16)), (.76, dict(FRx=-.2, FRz=0, FRf=.4, FRp=0, hf=.12, sr=3, sy=6, jw=8)), (1, {**GUARD, 'hz': -.1, 'hf': 0, 'sp': 0, 'sr': 0, 'sy': 0, 'FRz': 0, 'FRp': 0, 'FRt': 0, 'jw': 4, 'mn': .5, 'ea': .4})], own=True)
back = KIT.keyed([(0, {**GUARD, **B0, 'hz': -.4, 'hf': .1, 'jw': 10, 'mn': 1, 'ea': .9, 'FLf': .6, 'FRf': .5, 'HLf': .2, 'HRf': .3, 'sy': 0}), (.25, dict(hz=-.3, hf=-.2, hp=3, sy=10, FLz=.22, FLf=.2, HRz=.2, HRf=-.1)), (.5, dict(hz=-.26, hf=-.1, hp=1, sy=-10, FLz=0, FRz=.22, FRf=0, HRz=0, HLz=.2, HLf=-.2)), (.75, dict(sy=6, FRz=0, HLz=0, FLz=.14, HRz=.12, FLf=.2, HRf=.1)), (1, {**GUARD, 'hz': -.14, 'hf': 0, 'sy': 0, 'FLz': 0, 'HRz': 0, 'jw': 6, 'mn': .8, 'ea': .7})], own=True)
FLAT = dict(FLx=.5, FRx=.55, HLx=.5, HRx=.45, FLf=.2, FRf=.35, HLf=-.35, HRf=-.1)
death = KIT.keyed([(0, {**GUARD, **B0, 'hr': 0, 'sr': 0, 'dr': 0, 'dy': 0, 'ny': 0, 'ty': 0, 'hf': 0, 'sp': 0, 'jw': 4}), (.14, dict(hz=-.1, hf=-.14, hp=7, sp=5, np=16, dp=22, jw=26, mn=1.2, ea=1, tp=24)), (.34, dict(hz=-.7, hp=-5, hr=6, sp=-3, np=-6, dp=-6, jw=16, FLx=.3, FRx=.3, tp=10)), (.5, {**FLAT, 'hz': -1.0, 'hf': .1, 'hp': 1, 'hr': 9, 'sr': 3, 'np': -14, 'dp': -8, 'dr': 14, 'dy': 12, 'ny': 8, 'jw': 14, 'mn': .5}), (.62, dict(hz=-.94, hr=7, dr=18, tp=-2)),
                   (.8, {**FLAT, 'hz': -1.04, 'hr': 10, 'np': -20, 'dp': -9, 'dr': 24, 'dy': 18, 'ny': 12, 'jw': 10, 'mn': .1, 'ea': .2, 'tp': -12, 'tc': 3, 'ty': 8}), (1, {**FLAT, 'hz': -1.05, 'hf': .1, 'hp': 1, 'hr': 10, 'sr': 3, 'np': -21, 'dp': -9, 'dr': 25, 'dy': 18, 'ny': 12, 'jw': 8, 'mn': 0, 'ea': .1, 'tp': -13, 'tc': 3, 'ty': 10})], own=True)
def eat(t):
    """rozgrzebuje piach pyskiem i łapą"""
    r = math.exp(-((t - .3) / .06) ** 2) + math.exp(-((t - .7) / .06) ** 2); return {**GUARD, 'hz': -.42, 'hf': .04, 'hp': -7, 'sp': -9, 'np': -27 + 8 * r, 'dp': -30 + 12 * r, 'dy': 10 * sin(t), 'ny': 6 * sin(t), 'dr': 7 * r, 'jw': 6 + 8 * (.5 + .5 * sin(t * 6)), 'mn': .15, 'tw': 6, 'tph': t, 'FLf': .4, 'FRf': .1}
def rest(t):
    """leży płasko, nogi rozrzucone, płyty unoszą się z oddechem"""
    b = sin(t); return {**GUARD, **FLAT, 'hz': -.98 + .015 * b, 'sp': 1 * b, 'np': -16 + b, 'dp': -5, 'dy': 6 * sin(t - .1), 'mn': .06 + .1 * b, 'jw': 2, 'tp': -8, 'tc': 2, 'ty': 14, 'tw': 2, 'tph': t}
KIT.CLIPS.update(walk=(.9, lambda p: waddle(p, CYCLE['walk'], .68, .24, 1), 1), stalk=(.85, lambda p: waddle(p, CYCLE['stalk'], .7, .2, .8, 1), 1), trot=(.6, lambda p: waddle(p, CYCLE['trot'], .54, .3, 1.15, 0, .045), 1), prowl=(.56, lambda p: waddle(p, CYCLE['prowl'], .56, .26, 1, 1, .035), 1), run=(.4, run, 1),
                 wind=(.68, wind, 0), leap=(.27, roll, 0), leapclaw=(.27, gore, 0), leapclawL=(.27, Mv.mirror(gore), 0), land=(.5, land, 0), bite=(.6, bite, 0), claw=(.62, claw, 0), back=(.5, back, 0), death=(1.7, death, 0), deathR=(1.7, Mv.mirror(death), 0), eat=(2.6, eat, 1), rest=(4.2, rest, 1))
