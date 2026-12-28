"""ROŚLINOŻERCA ZIELONEJ – gatunek studia stworzeń: smukły kopytny lasu. Długie cienkie nogi, łukowata szyja z grzywą paproci, uszy jak liście
i poroże z gałęzi, na którym rosną listki. Budowa: sh tools/assets/creature-build.sh herd_zielona"""
import math
import numpy as np
from creature_shape import V, X, F_, Z, sm, Anatomy, chain_w, cast, grad, ring_dirs
import creature_parts as P, creature_moves as Mv
from creature_parts import unit, blade, cone, eye, tube, curve, hoof
from creature_paint import srgb, lin, noise, fbm, mix, seg, fur, cells, lock
NAME, RIG = 'herd_zielona', 'ZielonaRig'; FUR = True; MIDZ = (3.3, 5.7)
HS, HO, H0 = V(.56, .78, .62), V(0, 2.42, 5.86), V(0, 3.0, 4.38)
def h(x, f, z): return HO + (V(x, f, z) - H0) * HS
def hinv(p): return (p - HO) / HS + H0
AXIAL = {
 'Hips': (V(0, -1.5, 3.72), V(0, -.85, 3.78)), 'Spine1': (V(0, -.85, 3.78), V(0, -.15, 3.78)), 'Spine2': (V(0, -.15, 3.78), V(0, .55, 3.8)),
 'Chest': (V(0, .55, 3.8), V(0, 1.25, 3.85)), 'Neck1': (V(0, 1.25, 3.85), V(0, 1.95, 4.9)), 'Neck2': (V(0, 1.95, 4.9), HO),
 'Head': (HO, h(0, 4.9, 4.2)), 'Jaw': (h(0, 3.36, 4.2), h(0, 4.75, 3.95)),
 'ManeN': (V(0, 1.75, 5.1), V(0, 1.3, 5.6)), 'ManeS': (V(0, .9, 4.4), V(0, .5, 4.8)),
 'EarL': (h(.42, 3.1, 4.95), h(1.25, 2.85, 5.45)), 'EarR': (h(-.42, 3.1, 4.95), h(-1.25, 2.85, 5.45)),
}
TAIL = [V(0, -1.86, 3.72), V(0, -1.98, 3.64), V(0, -2.08, 3.53), V(0, -2.16, 3.4), V(0, -2.22, 3.26), V(0, -2.26, 3.12), V(0, -2.29, 2.98)]
FL = dict(top=V(.26, .72, 4.18), sh=V(.4, 1.16, 3.26), el=V(.48, .72, 2.52), wr=V(.44, .9, 1.4), ball=V(.44, .98, .27), tip=V(.44, 1.24, .1))
HL = dict(hip=V(.34, -1.48, 3.35), kn=V(.5, -.86, 2.5), hk=V(.42, -1.66, 1.56), ball=V(.42, -1.42, .27), tip=V(.42, -1.16, .1))
TORSO = [
 (V(0, .72, 3.32), V(0, -.45, 3.38), .76, .68, (X, .8), .3, 0), (V(0, .85, 4.06), V(0, -.3, 3.95), .3, .24, None, .35, 0),
 (V(0, -.35, 3.46), V(0, -1.25, 3.55), .6, .56, (X, .84), .3, 0), (V(0, -1.15, 3.55), V(0, -1.72, 3.52), .56, .38, None, .25, 0),
 (V(0, 1.15, 3.25), V(0, .4, 2.86), .44, .28, None, .3, 0), (V(.24, .72, 3.95), V(.4, 1.12, 3.32), .26, .35, (X, .7), .25, 1),
 (V(.4, .48, 3.5), V(.48, .74, 2.68), .3, .21, (X, .75), .14, 1), (V(.28, -1.1, 3.7), V(.4, -1.55, 3.2), .38, .46, (X, .76), .2, 1), (V(.34, -.8, 3.15), V(.48, -.88, 2.8), .22, .18, None, .22, 1),
]
FORE = [
 (FL['sh'], FL['el'], .32, .24, None, .14, 1), (V(.48, .74, 2.5), V(.47, .8, 2.05), .23, .165, None, .1, 1), (V(.47, .8, 2.05), FL['wr'], .165, .115, None, .1, 1),
 (V(.44, .93, 1.45), V(.44, .94, 1.33), .135, .125, None, .06, 1), (FL['wr'], V(.44, .96, .52), .105, .095, None, .06, 1), (V(.44, .94, .46), V(.44, 1.02, .27), .125, .135, None, .06, 1),
]
HIND = [
 (V(.36, -1.4, 3.3), V(.5, -.9, 2.58), .5, .26, (X, .7), .18, 1), (V(.34, -1.72, 3.28), V(.47, -1.22, 2.3), .35, .17, (X, .72), .25, 1),
 (V(.5, -.9, 2.5), V(.46, -1.28, 2.05), .24, .165, None, .1, 1), (V(.46, -1.28, 2.05), HL['hk'], .165, .11, None, .1, 1), (V(.45, -1.48, 2.05), V(.42, -1.76, 1.62), .09, .085, None, .08, 1),
 (HL['hk'], V(.42, -1.5, .52), .12, .098, None, .07, 1), (V(.42, -1.5, .46), V(.42, -1.38, .27), .125, .135, None, .06, 1),
]
NECK = [(V(0, .95, 3.72), V(0, 1.75, 4.65), .58, .34, (X, .78), .35, 0), (V(0, 1.75, 4.65), V(0, 2.42, 5.78), .34, .26, (X, .85), .22, 0), (V(0, .8, 4.05), V(0, 1.7, 4.95), .28, .2, None, .25, 0)]
HEAD = [
 (h(0, 3.05, 4.55), h(0, 3.55, 4.55), .34, .3, (X, .95), .2, 0), (h(0, 3.75, 4.38), h(0, 4.72, 4.06), .25, .165, (X, .92), .16, 0),
 (h(0, 3.6, 4.8), h(0, 4.75, 4.32), .1, .075, (X, 1.3), .1, 0), (h(.34, 3.2, 4.25), h(.3, 3.75, 4.12), .22, .15, (X, .7), .12, 1),
 (h(.44, 3.5, 4.8), h(.32, 4.0, 4.66), .1, .075, None, .08, 1), (h(.16, 4.62, 4.12), h(.15, 4.8, 4.06), .115, .1, None, .06, 1), (h(0, 4.86, 4.22), h(0, 4.92, 4.12), .085, .07, (X, 1.4), .04, 0),
]
JD = .13        # żuchwa podniesiona do zamknięcia pyska
JAW = [(h(.24, 3.4, 4.0 + JD * .4), h(.15, 4.55, 3.78 + JD), .085, .07, None, .08, 1), (h(0, 3.4, 3.92 + JD * .4), h(0, 4.55, 3.74 + JD), .13, .09, None, .1, 0), (h(0, 4.6, 3.76 + JD), h(0, 4.74, 3.8 + JD), .09, .075, None, .06, 0)]
EYE = (h(.47, 3.82, 4.58), .098); LID = (h(.56, 3.66, 4.78), h(.44, 4.04, 4.72), .05, .04)
TAILP = [(TAIL[i], TAIL[i + 1], .13 - .012 * i, .13 - .012 * (i + 1), None, .02, 0) for i in range(6)]
hz = lambda f, z: tuple(h(0, f, z)[1:])
ST = [(-1.84, 3.62, 8), (-1.7, 3.58, 0), (-1.5, 3.53, 0), (-1.3, 3.5, 0), (-1.08, 3.48, 0), (-.86, 3.46, 0), (-.62, 3.44, 0), (-.38, 3.43, 0), (-.12, 3.42, 0), (.1, 3.42, 0),
      (.31, 3.42, 0), (.52, 3.43, 0), (.73, 3.47, 5), (.94, 3.57, 16), (1.14, 3.76, 30), (1.34, 4.02, 42), (1.54, 4.32, 50), (1.76, 4.66, 55), (1.99, 5.04, 57)] + \
     [(2.2, 5.42, 55), (2.36, 5.72, 44), (2.5, 5.92, 28)] + [(*hz(f, z), t) for f, z, t in [(3.3, 4.5, 12), (3.5, 4.52, 2), (3.68, 4.5, -4), (3.86, 4.44, -8), (4.03, 4.38, -12), (4.2, 4.3, -15), (4.37, 4.24, -17), (4.53, 4.18, -18), (4.69, 4.13, -18), (4.82, 4.1, -18)]]
S = Anatomy(AXIAL, TAIL, FL, HL, SHIFT=0., horns=True, HORNS=(h(.26, 3.18, 4.98), h(.9, 2.5, 7.6)), TORSO=TORSO, FORE=FORE, HIND=HIND, NECK=NECK, HEAD=HEAD, JAW=JAW, LID=LID, TAILP=TAILP, EYE=EYE, ST=ST, HEAD_FROM=20,
            FP=(10, 14, 6, 9), HP=(1, 5, 6, 9), TOE=.075, CAST=1.35, LEGCAST=.62, HEAD_K=.18, MOUTH=(hz(3.7, 0)[0], .3), SPINE_WD=.3, NECK2=(.14, .16), RINGW=13, NH=10,
            LEGW=dict(fore=(.2, .14, .1), hind=(.22, .14, .1)), TAILW=(.12, .08, .08, .08, .08, .08), TAIL0=V(0, -1.35, 3.6),
            TRUNKW=dict(f=(-2.1, 1.7), sc=(.8, .2, .6, .06, .28), ua=(.95, .24, .56, .12, .36), th=(.97, .3, .72, .08, .34, 3.2, 3.8), sh=(.1, .5, .35)),
            NOSE=[hz(4.98, 4.2), hz(5.0, 4.12), hz(4.98, 4.02), hz(4.92, 3.94)], NOSE_M=(.06, hz(4.92, 0)[0], [hz(0, z)[1] for z in (4.2, 4.12, 4.02, 3.94)]),
            FEND=V(.44, 1.05, .16), HEND=V(.42, -1.34, .16),
            FSTAT=[(0, .86), (1, .12), (1, .34), (1, .58), (1, .8), (1, .94), (2, .07), (2, .3), (2, .58), (2, .82), (2, .96)],
            HSTAT=[(0, .76), (0, .92), (1, .06), (1, .22), (1, .42), (1, .62), (1, .8), (1, .94), (2, .06), (2, .2), (2, .42), (2, .64), (2, .84), (2, .97)],
            JST=[hz(q[0], q[1] + JD * min(1, .4 + (q[0] - 3.36) * .5)) for q in [(3.36, 3.98), (3.54, 3.95), (3.72, 3.92), (3.9, 3.88), (4.08, 3.85), (4.26, 3.82), (4.42, 3.79), (4.56, 3.78), (4.68, 3.78), (4.78, 3.79)]],
            SPINE=[('Hips', -.85), ('Spine1', -.15), ('Spine2', .55), ('Chest', 1.22), ('Neck1', 1.92), ('Neck2', 2.42), ('Head', 9)])
# ————————————————————————————— dodatki —————————————————————————————
S.STRIP = .3
S.RECT = dict(bark=(.005, .005, .2, .115), leaf=(.215, .005, .13, .115), ear=(.355, .005, .13, .115), eye=(.495, .005, .115, .115), hoof=(.62, .005, .15, .115), sole=(.78, .005, .1, .115),
              fur0=(.005, .128, .32, .166), fur1=(.34, .128, .32, .166), fur2=(.675, .128, .32, .166))
FIELD = lambda p: S.body_sdf(p, carve=False)
def ring(i, t, th):
    """punkt skóry i normalna na przekroju między stacjami i, i+1, prostopadłym do osi (szyja jest stroma)"""
    a, b = np.array(ST[i]), np.array(ST[i + 1]); f, z, tl = a + (b - a) * t; s, c = np.sin(np.radians(tl)), np.cos(np.radians(tl)); r = np.radians(th); d = np.sin(r) * X + np.cos(r) * V(0, -s, c)
    p = cast(FIELD, V(0, f, z)[None], d[None], 1.2); n = grad(FIELD, p)[0]; return p[0], n / np.linalg.norm(n), V(0, -c, -s), f
def neck_w(f):
    b = S.spine_w(f); k = .5 * float(sm(.6, 1.2, f)) * float(1 - sm(2.2, 2.6, f)); m = float(sm(1.2, 1.7, f)); w = {a: v * (1 - k) for a, v in b.items()}; w['ManeN'] = k * m; w['ManeS'] = k * (1 - m); return w
def coat_rule(k=1., thin=1.):
    """krótka sierść nie potrzebuje kart: włos rośnie tylko na podgardlu, piersi, portkach zadu i ogonie"""
    def rule(p, n):
        x, f, z = p.T; tail = 1 - sm(-1.95, -1.82, f); br = np.exp(-(((f - 1.35) / .42) ** 2 + ((z - 3.55) / .6) ** 2)) * sm(-.1, .4, n[:, 1]); throat = sm(1.5, 1.8, f) * sm(.35, .75, n[:, 1]) * (1 - sm(5.0, 5.4, z)); rump = np.exp(-(((f + 1.75) / .3) ** 2 + ((z - 3.25) / .55) ** 2))
        g = np.maximum.reduce([tail, br, throat, rump]); r = np.where((g > .42) & (x > .01), .115 * thin, 0); L = .24 + .32 * tail + .24 * br + .12 * rump
        d = np.stack([.15 + 0 * x, -.35 - 0 * x, -1 + 0 * x], 1); d[tail > .5] = [0, -.35, -1]
        return dict(r=r, L=L * k, W=(.2 + .06 * tail) * (1 + .3 * (thin - 1)), d=d, lift=.2 + .1 * tail + .1 * br, sag=.2, cup=.3)
    return rule
def antler(Q, lod):
    """gałąź: łodyga w tył i na zewnątrz, trzy odnogi, na końcach listki"""
    w = {'HornL': 1.}; b = h(.24, 3.2, 4.9); n = (9, 5, 4)[lod]; s = (6, 4, 3)[lod]
    M = curve([b, b + V(.1, -.12, .34), b + V(.38, -.34, .78), b + V(.62, -.3, 1.28), b + V(.62, .02, 1.72)], n); tube(Q, M, list(np.interp(np.linspace(0, 1, n), [0, .06, .5, 1], [.105, .085, .06, .022])), w, 'bark', s)
    tips = [(M[-1], M[-1] - M[-2])]; at = lambda u: M[min(int(u * (n - 1) + .5), n - 1)]
    for u, d, L in ((.24, V(.12, .75, .6), .74), (.46, V(.75, -.35, .5), .68), (.62, V(.1, .7, .75), .6), (.78, V(-.4, -.6, .6), .5)) if lod < 2 else ((.24, V(.12, .75, .6), .62),):
        a = at(u); d = unit(d); m = (4, 3, 2)[lod]; T = curve([a, a + d * L * .55 + V(0, 0, .04), a + d * L + V(0, 0, .16)], m); tube(Q, T, list(np.linspace(.05, .016, m)), w, 'bark', (5, 3, 3)[lod]); tips.append((T[-1], T[-1] - T[-2]))
    rng = np.random.RandomState(4)
    for t, d in tips:
        for i in range((4, 2, 1)[lod]):
            a = i * 1.7 + rng.rand(); q = unit(unit(d) + .8 * V(np.cos(a), np.sin(a), .1)); blade(Q, t - unit(d) * .03, q, unit(np.cross(q, V(.3, .8, .2))), .34 + .12 * rng.rand(), (.2, .3, .42)[lod], w, (2, 1, 1)[lod] if lod else 2, bend=.3, thick=.06, kind='leaf')
def accessories(lod, skin):
    H, C = P.Parts(S.RECT), P.Parts(S.RECT); hd = {'Head': 1.}
    pal = lambda p, n: body(p, n, np.ones(len(p)), 0)[0] * 1.3
    if lod < 2: P.coat(H, S, skin, coat_rule((1, 1.2)[lod], (1, 2.)[lod]), pal, 5, (30000, 9000)[lod], (2, 1)[lod], field=FIELD)
    # grzywa paproci: liście parami od potylicy po kłąb, najdłuższe w połowie szyi
    n = (11, 6, 3)[lod]
    for k in range(n):
        u = (k + .5) / n; j = 20.4 - u * 9.2; i = int(j); p, nn, bk, f = ring(i, j - i, 0); p = p.copy(); p[0] = 0; L = np.interp(u, [0, .35, .7, 1], [.34, .62, .56, .26]); up = V(0, nn[1], nn[2])
        blade(C, p - up * .04, unit(up * .8 + bk * .75), V((-1) ** k, 0, 0), L, .22 * (1, 1.4, 2.2)[lod], neck_w(f), (3, 2, 1)[lod] if lod < 2 else 2, bend=.2, thick=.08, kind='leaf')
        if lod < 2:
            p, nn, bk, f = ring(i, j - i, 26); blade(H, p - nn * .03, unit(nn * .55 + bk * .85 + V(.15, 0, -.1)), nn, L * .8, .2 * (1, 1.4)[lod], neck_w(f), (2, 2)[lod], bend=-.05, thick=.07, kind='leaf')
    # ogród na grzbiecie: niskie paprocie od kłębu po krzyż, coraz drobniejsze
    fs = np.linspace(1.0, -1.45, (11, 6, 3)[lod])
    for k, f in enumerate(fs):
        p, nn = S.surface(f, 0); p = p.copy(); p[0] = 0; L = np.interp(f, [-1.45, -.6, .5, 1.0], [.2, .34, .44, .36]); w = S.spine_w(f)
        for sx, el, m in ((0, .75, 1), (1, .5, 1.05), (-1, .5, 1.05))[:(3, 3, 1)[lod]]: blade(C, p + V(sx * .03, 0, -.03), V(sx * .8, -.75, el), unit(V(-sx * .4, .4, 1)), L * m, .17 * (1, 1.5, 2.6)[lod], w, 2, bend=-.25, thick=.07, kind='leaf')
    antler(H, lod)
    # uszy jak liście
    blade(H, h(.4, 3.12, 4.86), V(.92, -.34, .4), V(.1, .9, .5), .74, .36, {'EarL': .85, 'Head': .15}, (4, 2, 2)[lod], bend=-.12, thick=.05, kind='ear', cup=.42, wide=lambda u: np.interp(u, [0, .15, .45, .8, 1], [.34, .75, 1, .55, 0]))
    if lod < 2: eye(H, S.EYE[0] + V(-.034, -.004, 0), S.EYE[1] * 1.04, V(.93, .34, .12), hd, (10, 7)[lod], (3, 2)[lod])
    # racice: dwie na nogę, każda na swoim palcu
    for b, t, wi, wo in ((FL['ball'], FL['tip'], 'ToeIn_L', 'ToeOut_L'), (HL['ball'], HL['tip'], 'ToeHIn_L', 'ToeHOut_L')):
        if lod == 2: hoof(H, V(b[0], b[1], .24), V(t[0], t[1] - .08, 0), .19, {wi: .5, wo: .5}, 0, 4); continue
        for sd, w in ((-1, wi), (1, wo)): hoof(H, V(b[0] + sd * .066, b[1] + .01, .25), V(b[0] + sd * .08, t[1] - .1, 0), .118, {w: 1.}, sd * .02, (7, 5)[lod])
    return H, C
# ————————————————————————————— malowanie —————————————————————————————
C = {k: lin(srgb(v)) for k, v in dict(rudy='#a8632f', grzbiet='#5e3a26', brzuch='#e6cfa0', noga='#3a2a26', pysk='#4a3129', warga='#2a1c1c', paszcza='#8a3f48', jezyk='#b9606a', plama='#f3dfae', mech='#5f7a34', lisc='#4f8a2f', lisc2='#a8c94a', lisc3='#d8a13a',
     kora='#5a4632', kora2='#8f7650', kopyto='#2a2422', ucho='#d99a6c', oko='#241510', swit='#bff09a').items()}
SAP = np.array([.42, 1., .3])
BASE = C['rudy']
def body(p, n, ao, tag):
    x, f, z = p[..., 0], p[..., 1], p[..., 2]; w = fbm(p * 1.6); w2 = fbm(p * 4.1 + 5); up = n[..., 2]; q = hinv(p); hd = sm(5.35, 5.65, z) * sm(2.1, 2.4, f)
    lo = np.interp(f, [-2.2, -1.7, -.8, .2, .9, 1.4, 2.2], [2.7, 2.8, 2.9, 2.6, 2.75, 3.4, 4.9]); hi = np.interp(f, [-2.2, -1.7, -.8, .2, .9, 1.4, 2.2], [3.8, 3.95, 4.1, 4.15, 4.35, 4.7, 5.9]); a = np.clip((z - lo) / (hi - lo), -1.5, 1.2)
    leg = 1 - sm(1.2, 2.5, z + .2 * w); c = mix(np.broadcast_to(C['rudy'], p.shape), C['grzbiet'], sm(.62, .98, a + .14 * w)); c = mix(c, C['brzuch'], (1 - sm(.12, .4, a + .1 * w)) * (1 - leg) * (1 - .5 * sm(.2, .5, np.abs(x)) * sm(2.4, 3, z)))
    thr = sm(1.0, 1.4, f) * sm(.35, .8, n[..., 1]) * (1 - hd); c = mix(c, C['brzuch'], thr * .85); c = mix(c, C['noga'], leg * .92); c = mix(c, C['brzuch'], (1 - sm(-1.95, -1.65, f)) * sm(2.6, 3.0, z) * .85)       # lustro
    # cętki w rzędach jak światło przez liście; na kłębie i zadzie świecą słabo o zmroku
    s1 = cells(p * np.array([1.6, 2.5, 2.5]) + 3.1); zone = sm(.3, .5, a) * (1 - sm(.9, 1.05, a)) * (1 - leg) * sm(-1.9, -1.5, f) * (1 - sm(1.0, 1.5, f)); d = (1 - sm(.22, .32, s1 + .05 * w2)) * zone; c = mix(c, C['plama'], d * .85); glow = d * sm(.5, .7, a) * .22
    st = sm(.8, .98, a + .16 * w + .06 * w2) * (1 - sm(.26, .5, np.abs(x) + .1 * w2)) * sm(-1.75, -1.4, f); c = mix(c, C['mech'] * (.75 + .5 * sm(-.2, .4, w2))[..., None], st * .92 * (1 - hd)); rough = .8 + .05 * w; mouth = 0 * x; lip = 0 * x; nose = 0 * x
    if tag == 1:
        c = mix(np.broadcast_to(C['rudy'], p.shape) * .95, C['grzbiet'], (1 - sm(.12, .3, q[..., 0] + .1 * w2)) * sm(4.4, 4.7, q[..., 2]) * .9); ch = 1 - sm(4.05, 4.25, q[..., 2] + .1 * w); c = mix(c, C['brzuch'], ch * .85); c = mix(c, C['pysk'], sm(4.35, 4.7, q[..., 1] + .1 * w2) * .9)
        e = np.linalg.norm(p - S.EYE[0], axis=-1); c = mix(c, C['brzuch'], (1 - sm(.13, .26, e + .02 * w2)) * .5); c = mix(c, C['warga'], 1 - sm(.1, .14, e)); nose = sm(4.8, 4.88, q[..., 1]) * sm(4.05, 4.14, q[..., 2]); c = mix(c, C['warga'], nose)
        mouth = sm(3.6, 3.8, q[..., 1]) * (1 - sm(-.8, -.55, up)) * (1 - sm(4.0, 4.08, q[..., 2])) * (1 - sm(.2, .3, q[..., 0])); lip = sm(4.2, 4.4, q[..., 1]) * (1 - sm(3.93, 4.02, q[..., 2])) * (1 - mouth)
    if tag == 2: c = mix(np.broadcast_to(C['brzuch'], p.shape), C['pysk'], sm(4.3, 4.6, q[..., 1])); mouth = sm(.45, .7, up); lip = sm(.1, .4, up) * (1 - mouth)
    c = mix(c, C['warga'], lip * .7); c = mix(c, C['paszcza'], mouth)
    if tag == 2: c = mix(c, C['jezyk'], mouth * (1 - sm(.04, .08, x)))
    frr = fur(p * 1.5, n); k = (1 - mouth) * (1 - nose); c = c * (1 + .16 * frr * k + .12 * w2)[..., None] * (.5 + .5 * ao ** 1.1)[..., None]; rough = rough - .35 * mouth - .25 * lip - .45 * nose
    return c, np.clip(rough, .2, .95), glow[..., None] * SAP, frr * k * .45 + w2 * .15
def strip(kind, u, v):
    z0 = u * 0; one = np.ones(u.shape + (3,)); nz = fbm(np.stack([u * 7, v * 5, z0 + len(kind) * 1.7], -1)); st = noise(np.stack([u * 34, v * 3, z0], -1)); e = np.abs(u - .5) * 2; em = one * 0; ht = st * .4; ro = z0 + .7
    if kind[:3] == 'fur': return lock(kind, u, v)
    if kind == 'leaf':
        c = mix(one * C['lisc'] * .7, C['lisc'], sm(0, .4, v)); c = mix(c, C['lisc2'], sm(.45, 1, v + .2 * nz) * .75); c = mix(c, C['lisc3'], sm(.8, 1.0, e + .15 * nz) * sm(.3, .7, v) * .55); rib = 1 - sm(.03, .1, np.abs(u - .5)); br = np.abs(((v * 7 - e * 2) % 1) - .5) * 2; vn = np.clip(rib + sm(.84, .96, br) * (1 - sm(.5, .9, e)) * .6, 0, 1)
        c = mix(c, C['swit'] * .8, vn * .5) * (1 + .15 * st)[..., None]; em = (vn * sm(.1, .4, v) * .16)[..., None] * SAP; ht = (1 - vn) * .5
    elif kind == 'bark':
        cr = sm(.45, .8, np.abs(noise(np.stack([u * 11, v * 9, z0 + 2], -1)))); c = mix(one * C['kora'], C['kora2'], sm(-.3, .5, nz + v * .5)) * (1 - .35 * cr)[..., None] * (1 + .2 * st)[..., None]; c = mix(c, C['mech'], sm(.15, .45, nz) * (1 - sm(.2, .6, v)) * .8); ht = -cr + st * .3; ro = z0 + .85
    elif kind == 'ear': c = mix(one * C['rudy'], C['ucho'], (1 - sm(.35, .75, e)) * sm(.05, .3, v)); c = mix(c, C['grzbiet'], sm(.8, .98, np.maximum(e, v)) * .8) * (1 + .16 * st)[..., None]
    elif kind == 'eye':
        r = np.hypot(u - .5, v - .5) * 2; pup = 1 - sm(.0, 1.0, np.hypot((u - .5) / .3, (v - .5) / .12) ** 4); c = mix(one * C['oko'], C['kora2'] * .6, (1 - sm(.4, .85, r)) * .7); c = mix(c, one * .004, pup); em = ((1 - sm(.05, .09, np.hypot(u - .42, v - .62))))[..., None] * np.array([.5, .5, .5]); ro = z0 + .12; ht = z0
    elif kind == 'hoof': c = mix(one * C['noga'], C['kopyto'], sm(.2, .45, v)) * (1 + .2 * noise(np.stack([v * 24, u * 3, z0], -1)))[..., None]; c = mix(c, C['kora2'] * .6, sm(.7, .95, v) * .5); ro = z0 + .42
    else: c = one * C['warga']
    return c, ro, em, ht
# ————————————————————————————— klipy —————————————————————————————
GUARD = dict(hz=-.06, hp=0, np=0, dp=-14, tp=0, tc=0, FLf=.06, FRf=-.1, HLf=-.16, HRf=.08, ea=.05, mn=.05)
KIT = Mv.Kit(S, GUARD, k=.8, gain={**{a + 'z': .8 for a in Mv.FEET}}, FLOOR=.265, LIE=(-1.15, 0), SHUT=9)
low = dict(hz=-.62, hf=-.12, hp=-13, sp=-13, FLf=.62, FRf=-.05, HLf=-.2, HRf=.16, FLx=.1, FRx=.12, FLp=0, FRp=0)
KIT.CLIPS = Mv.Grazer(KIT, 0., dict(walk=3.7, trot=5.4, run=9.4), lift=(.5, .4), bound=.55, EAT={**low, "np": -87, "dp": -54}, DRINK={**low, "hz": -.72, "np": -91, "dp": -44, 'FLx': .26, 'FRx': .28, 'FRf': .5}, HEADUP=dict(np=9, dp=2),
                      REST=dict(hz=-2.42, hf=0, hp=2, sp=-3, np=-6, dp=-12, dy=10, FLf=-.55, FRf=-.35, FLz=-.12, FRz=-.12, FLp=88, FRp=88, FLt=80, FRt=80, HLf=.85, HRf=1.0, HLz=-.08, HRz=-.08, HLp=-72, HRp=-72, HLt=0, HRt=0, HLx=.22, HRx=.3, FLx=.06, FRx=.06))
