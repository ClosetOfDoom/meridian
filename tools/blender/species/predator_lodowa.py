"""DRAPIEŻNIK LODOWY – gatunek studia stworzeń: ciężki łowca lodowców. Garb barkowy, nisko niesiona szeroka głowa, gruba kark, krótki zad, gęste futro
z kart, kły jak szufle i lodowe odłamki na garbie. Ta sama kula trafień co drapieżnik Nemei. Budowa: sh tools/assets/creature-build.sh predator_lodowa"""
import math
import numpy as np
from creature_shape import V, X, F_, Z, sm, Anatomy, chain_w
import creature_parts as P, creature_moves as Mv
from creature_parts import unit, blade, cone, toe, eye, tube, curve
from creature_paint import srgb, lin, noise, fbm, mix, seg, fur, cells, lock
NAME, RIG = 'predator_lodowa', 'LodowaRig'; FUR = True; MIDZ = (2.9, 3.3)
# głowa opisana w układzie głowy Nemei (początek w stawie) i przeniesiona: szersza, krótsza, niżej
HS, HO, H0 = V(1.2, .95, 1.08), V(0, 3.15, 3.78), V(0, 3.0, 4.38)
def h(x, f, z): return HO + (V(x, f, z) - H0) * HS
def hinv(p): return (p - HO) / HS + H0
AXIAL = {
 'Hips': (V(0, -1.85, 3.05), V(0, -1.0, 3.25)), 'Spine1': (V(0, -1.0, 3.25), V(0, -.1, 3.45)), 'Spine2': (V(0, -.1, 3.45), V(0, .75, 3.65)),
 'Chest': (V(0, .75, 3.65), V(0, 1.75, 3.7)), 'Neck1': (V(0, 1.75, 3.7), V(0, 2.45, 3.74)), 'Neck2': (V(0, 2.45, 3.74), h(0, 3, 4.38)),
 'Head': (h(0, 3.0, 4.38), h(0, 4.9, 4.3)), 'Jaw': (h(0, 3.32, 4.2), h(0, 4.75, 3.95)),
 'ManeN': (V(0, 2.3, 4.7), V(0, 1.8, 5.2)), 'ManeS': (V(0, 1.1, 5.1), V(0, .5, 5.7)),
 'EarL': (h(.42, 3.06, 5.0), h(.68, 2.9, 5.36)), 'EarR': (h(-.42, 3.06, 5.0), h(-.68, 2.9, 5.36)),
}
TAIL = [V(0, -2.35, 3.22), V(0, -2.6, 3.12), V(0, -2.84, 2.96), V(0, -3.05, 2.76), V(0, -3.22, 2.53), V(0, -3.34, 2.29), V(0, -3.42, 2.05)]
FL = dict(top=V(.55, .85, 4.75), sh=V(.88, 1.55, 3.0), el=V(1.0, .95, 2.0), wr=V(.94, 1.25, .84), ball=V(.97, 1.52, .26), tip=V(.97, 2.06, .13))
HL = dict(hip=V(.62, -1.75, 2.85), kn=V(.96, -1.15, 1.76), hk=V(.83, -2.02, .96), ball=V(.85, -1.68, .26), tip=V(.85, -1.14, .13))
TORSO = [
 (V(0, 1.1, 3.35), V(0, -.5, 3.3), 1.42, 1.15, (X, .88), .35, 0), (V(0, 1.35, 4.5), V(0, .1, 4.15), .78, .55, None, .5, 0),
 (V(0, -.4, 3.3), V(0, -1.7, 3.12), 1.0, .84, (X, .92), .35, 0), (V(0, -1.6, 3.1), V(0, -2.2, 3.05), .84, .58, None, .3, 0),
 (V(0, 1.95, 2.9), V(0, .7, 2.4), .75, .48, None, .35, 0),
 (V(.55, .9, 4.5), V(.92, 1.5, 3.1), .5, .7, (X, .72), .34, 1), (V(.92, .6, 3.2), V(1.02, .95, 2.25), .52, .42, (X, .8), .2, 1),
 (V(.96, 1.55, 3.3), V(1.02, 1.3, 2.5), .45, .36, None, .16, 1), (V(.4, 2.05, 2.9), V(.86, 1.5, 2.4), .5, .42, None, .24, 1),
 (V(.5, .1, 3.95), V(.5, -1.5, 3.6), .3, .3, None, .3, 1), (V(.5, -1.4, 3.3), V(.78, -1.95, 2.75), .6, .7, (X, .82), .24, 1),
 (V(.6, -.95, 2.7), V(.86, -1.1, 2.2), .36, .3, None, .3, 1),
]
FORE = [
 (FL['sh'], FL['el'], .62, .48, None, .18, 1), (V(1.02, .8, 2.1), V(1.02, .86, 1.95), .26, .22, None, .12, 1),
 (V(1.02, 1.0, 1.95), V(1.0, 1.1, 1.5), .49, .42, None, .14, 1), (V(1.0, 1.1, 1.5), FL['wr'], .42, .33, None, .16, 1),
 (FL['wr'], V(.97, 1.42, .46), .34, .38, None, .12, 1), (V(.97, 1.36, .31), V(.97, 1.7, .3), .44, .55, (Z, .6), .18, 1),
]
HIND = [
 (V(.66, -1.7, 2.78), V(.96, -1.2, 1.86), .76, .45, (X, .74), .22, 1), (V(.62, -2.1, 2.75), V(.92, -1.58, 1.65), .52, .3, (X, .76), .3, 1),
 (V(.97, -1.05, 1.82), V(.97, -1.08, 1.72), .28, .25, None, .14, 1), (V(.96, -1.2, 1.74), V(.91, -1.6, 1.36), .46, .38, None, .14, 1),
 (V(.91, -1.6, 1.36), HL['hk'], .37, .26, None, .14, 1), (HL['hk'], V(.85, -1.84, .42), .28, .31, None, .12, 1), (V(.85, -1.84, .29), V(.85, -1.5, .28), .41, .5, (Z, .6), .18, 1),
]
NECK = [
 (V(0, 1.6, 3.6), V(0, 3.0, 3.84), 1.2, .84, (X, .92), .35, 0), (V(0, 2.0, 3.05), V(0, 3.05, 3.42), .7, .5, None, .3, 0),
 (V(0, 1.4, 4.55), V(0, 3.1, 4.2), .6, .42, None, .4, 0), (V(.5, 3.0, 3.8), V(.75, 1.9, 3.2), .36, .46, None, .24, 1),
]
HEAD = [
 (h(0, 3.1, 4.58), h(0, 3.6, 4.6), .74, .6, (X, 1.04), .3, 0), (h(0, 3.8, 4.38), h(0, 4.5, 4.24), .5, .43, (X, 1.12), .25, 0),
 (h(0, 3.6, 4.88), h(0, 4.66, 4.56), .19, .15, (X, 1.4), .18, 0), (h(.44, 3.15, 4.28), h(.42, 3.72, 4.16), .5, .36, (X, .85), .18, 1),
 (h(.48, 3.2, 4.62), h(.44, 3.88, 4.42), .22, .14, None, .15, 1), (h(.42, 3.48, 4.95), h(.2, 4.1, 4.78), .19, .15, None, .14, 1),
 (h(.21, 4.3, 4.24), h(.2, 4.56, 4.18), .31, .27, None, .12, 1), (h(0, 4.72, 4.5), h(0, 4.8, 4.4), .17, .12, (X, 1.45), .06, 0),
]
JAW = [(h(.3, 3.36, 4.04), h(.22, 4.4, 3.84), .21, .2, None, .14, 1), (h(0, 3.36, 3.93), h(0, 4.4, 3.74), .31, .27, None, .16, 0), (h(0, 4.4, 3.76), h(0, 4.52, 3.84), .27, .21, None, .1, 0)]
EYE = (h(.375, 3.98, 4.6), .108); LID = (h(.5, 3.8, 4.74), h(.27, 4.2, 4.66), .1, .085)
TAILP = [(TAIL[i], TAIL[i + 1], .36 - .035 * i, .36 - .035 * (i + 1), None, .02, 0) for i in range(6)]
NST = [(3.0, 4.34, 8), (3.18, 4.45, 4), (3.36, 4.52, 0), (3.53, 4.55, 0), (3.69, 4.55, 0), (3.83, 4.54, 0), (3.96, 4.52, -2), (4.09, 4.49, -4), (4.22, 4.45, -7), (4.36, 4.4, -9), (4.5, 4.36, -11), (4.64, 4.33, -12), (4.76, 4.32, -12)]
ST = [(-2.42, 3.15, 8), (-2.2, 3.12, 0), (-1.92, 3.1, 0), (-1.64, 3.1, 0), (-1.34, 3.12, 0), (-1.04, 3.16, 0), (-.74, 3.2, 0), (-.42, 3.26, 0), (-.08, 3.32, 0), (.24, 3.36, 0),
      (.55, 3.4, 0), (.86, 3.42, 0), (1.18, 3.44, 0), (1.5, 3.5, 0), (1.82, 3.58, 0), (2.1, 3.64, 0), (2.37, 3.68, 0), (2.62, 3.71, 0), (2.87, 3.74, 0)] + [(h(0, f, z)[1], h(0, f, z)[2], t) for f, z, t in NST]
hz = lambda f, z: tuple(h(0, f, z)[1:])
EXTRA = {'VarA': ('ManeS', V(0, .9, 4.3), V(0, .6, 5.0)), 'VarAn': ('ManeN', V(0, 2.0, 4.1), V(0, 1.7, 4.8)),       # LODOWA: odłamki lodu na grzbiecie
         'VarB_L': ('Head', h(.3, 3.3, 4.7), h(.9, 2.8, 5.4)), 'VarBn': ('Neck1', V(0, 2.1, 4.0), V(0, 1.9, 4.8)), 'VarB': ('Chest', V(0, 1.0, 4.2), V(0, .7, 5.0)), 'VarBh': ('Spine1', V(0, -.8, 3.6), V(0, -1.1, 4.4))}   # VELIN: podkowa rogów i żagiel
S = Anatomy(AXIAL, TAIL, FL, HL, EXTRA=EXTRA, SHIFT=-.4, TORSO=TORSO, FORE=FORE, HIND=HIND, NECK=NECK, HEAD=HEAD, JAW=JAW, LID=LID, TAILP=TAILP, EYE=EYE, ST=ST, HEAD_FROM=19,
            FP=(10, 14, 6, 9), HP=(1, 5, 6, 9), TOE=.19, CAST=2.35, LEGCAST=.98, HEAD_K=.4, MOUTH=(hz(3.42, 0)[0], .48), SPINE_WD=.46,
            LEGW=dict(fore=(.32, .26, .13), hind=(.34, .25, .13)), TAILW=(.2, .14, .14, .14, .14, .14), TAIL0=V(0, -1.5, 3.2),
            TRUNKW=dict(f=(-2.8, 2.7), sc=(.8, .4, 1.15, .15, .6), ua=(.95, .5, 1.05, .28, .8), th=(.97, .55, 1.2, .2, .7, 3.0, 3.7), sh=(.2, .9, .35)),
            NOSE=[hz(4.95, 4.46), hz(4.98, 4.37), hz(4.95, 4.28), hz(4.86, 4.18)], NOSE_M=(.15, hz(4.88, 0)[0], [hz(0, z)[1] for z in (4.46, 4.37, 4.28, 4.18)]),
            FEND=V(.97, 1.9, .22), HEND=V(.85, -1.3, .22),
            FSTAT=[(1, .2), (1, .4), (1, .6), (1, .8), (1, .94), (2, .08), (2, .45), (2, .85), (3, .35), (3, .72), (3, 1.05)],
            HSTAT=[(0, .8), (0, .93), (1, .05), (1, .2), (1, .4), (1, .6), (1, .8), (1, .95), (2, .1), (2, .4), (2, .72), (3, .02), (3, .5), (3, .95)],
            JST=[hz(*q) for q in [(3.18, 4.0), (3.34, 3.98), (3.5, 3.96), (3.68, 3.94), (3.87, 3.92), (4.06, 3.89), (4.23, 3.87), (4.38, 3.86), (4.51, 3.86), (4.61, 3.87)]],
            SPINE=[('Hips', -1.0), ('Spine1', -.1), ('Spine2', .75), ('Chest', 1.85), ('Neck1', 2.5), ('Neck2', 3.15), ('Head', 9)])
# ————————————————————————————— dodatki —————————————————————————————
S.STRIP = .3
S.RECT = dict(ice=(.005, .005, .115, .115), toe=(.125, .005, .15, .115), ear=(.285, .005, .11, .115), eye=(.405, .005, .115, .115), claw=(.53, .005, .06, .115), tooth=(.6, .005, .08, .115), brow=(.69, .005, .1, .115), sail=(.795, .005, .13, .115), sole=(.935, .005, .06, .115),
              fur0=(.005, .128, .32, .166), fur1=(.34, .128, .32, .166), fur2=(.675, .128, .32, .166))
BACK = V(0, -1, 0)
def mane_w(f):
    b = S.spine_w(f); k = .55 * float(sm(-.2, .8, f)); m = float(sm(1.5, 2.1, f)); w = {a: v * (1 - k) for a, v in b.items()}; w['ManeN'] = k * m; w['ManeS'] = k * (1 - m); return w
FIELD = lambda p: S.body_sdf(p, carve=False)
def coat_rule(scale=1., thin=1.):
    """gdzie i jak rośnie sierść: płaszcz garbu i karku długi i odstający, boki w dół i do tyłu, fartuch pod brzuchem, buty na łapach; pysk goły"""
    def rule(p, n):
        x, f, z = p.T; hd = sm(3.0, 3.35, f); top = sm(-.1, .75, n[:, 2]); low = 1 - sm(2.1, 2.9, z); belly = sm(.2, .8, -n[:, 2]) * (1 - hd); mantle = sm(-.3, .9, f) * (1 - hd) * sm(2.9, 3.9, z); ruff = np.exp(-((f - 2.75) / .42) ** 2) * (1 - hd * .3)
        leg = (1 - sm(1.7, 2.3, z)) * (x > .3); tail = 1 - sm(-2.6, -2.2, f)
        L = .62 + .5 * mantle + .32 * ruff + .42 * np.exp(-((z - 2.35) / .45) ** 2) * (1 - leg) * (1 - hd); q = hinv(p); snout = sm(3.3, 3.9, q[:, 1]); L = L * (1 - .36 * hd) * (1 - .45 * snout) * (1 - .42 * leg) + .1 * tail
        d = np.stack([.1 + 0 * x, -1 + .75 * low - .35 * hd, -.45 - .8 * (1 - top) - 1.1 * low], 1); d[:, 2] = np.where(top > .6, -.12, d[:, 2]); d[tail > .5] = [0, -.4, -1]
        d = d + hd[:, None] * np.array([.35, -.4, .1]); r = (.23 + .1 * (L - .5)) * thin; r = r * (1 - .1 * leg) * (1 - .3 * tail) * (1 - .12 * hd) * (1 - .3 * snout)
        bare = (q[:, 1] > 4.2) | ((q[:, 1] > 3.7) & (q[:, 2] < 4.55)) | ((q[:, 1] > 3.7) & (x > .3)) | ((q[:, 1] > 3.35) & (np.abs(q[:, 2] - 4.72) < .22) & (x > .3)) | (z < .4) | (belly > .85) | (x < .015); r = np.where(bare, 0, r)
        return dict(r=r, L=L * scale, W=(.36 + .16 * mantle + .06 * ruff) * (1 - .35 * snout) * scale ** .5 * (1 + .25 * (thin - 1)), d=d, lift=.26 + .16 * mantle + .2 * ruff + .06 * leg + .12 * hd - .2 * snout, sag=.22 + .2 * (1 - top), cup=.34)
    return rule
def shard(P_, base, d, n, L, r, w, sides):
    """lodowy odłamek: graniastosłup o skośnym szczycie"""
    d = unit(d); n = unit(n - d * (n @ d)); tube(P_, [base - d * L * .22, base + d * L * .5, base + d * L * .74, base + d * L + n * r * .3], [r * .78, r, r * .74, 0], w, 'ice', sides)
def velin(H, C, lod):
    """odmiana VELIN: żagiel z kolcami od karku po krzyż i para długich rogów zagiętych jak kosa; na LODOWEJ gra chowa te kości, a na VELIN chowa odłamki lodu"""
    def fin(a, b, hs, w, n):
        fs = np.linspace(a, b, n); P0 = [S.surface(f, 0)[0] * V(0, 1, 1) for f in fs]; u = np.linspace(0, 1, n); R = np.interp(u, np.linspace(0, 1, len(hs)), hs)
        R = R * np.where(np.arange(n) % 2, 1., .8); R[0] = R[-1] = .05; tube(C, [p - V(0, 0, .12) for p in P0], list(R), {w: 1.}, 'sail', (8, 6, 4)[lod], (X, .075))
    fin(2.75, 1.7, [.25, .8, 1.0, .5], 'VarBn', (7, 5, 4)[lod]); fin(1.75, -.25, [.5, 1.35, 1.75, 1.6, .8], 'VarB', (11, 7, 5)[lod]); fin(-.2, -2.0, [.6, 1.05, .8, .35, .1], 'VarBh', (7, 5, 4)[lod])
    b = h(.36, 3.28, 4.9); n = (12, 7, 4)[lod]; M = curve([b, b + V(.42, -.3, .42), b + V(.95, -.75, .62), b + V(1.38, -1.0, .95), b + V(1.42, -.85, 1.55), b + V(1.12, -.45, 2.0)], n)
    tube(H, M, list(np.interp(np.linspace(0, 1, n), [0, .15, .5, .85, 1], [.23, .25, .19, .09, 0])), {'VarB_L': 1.}, 'ice', (7, 5, 4)[lod])
    if lod < 2: cone(H, M[(4, 2)[lod]], V(.8, .5, .7), V(0, 1, 0), .6, .1, {'VarB_L': 1.}, 'ice', (6, 4)[lod], 2, .5)
def accessories(lod, skin):
    H, C = P.Parts(S.RECT), P.Parts(S.RECT); rng = np.random.RandomState(7); hd, jw = {'Head': 1.}, {'Jaw': 1.}
    # sierść
    pal = lambda p, n: np.where((hinv(p)[:, 1] > 3.12)[:, None], body(p, n, np.ones(len(p)), 1)[0], body(p, n, np.ones(len(p)), 0)[0]) * 1.3
    if lod < 2: P.coat(H, S, skin, coat_rule((1, 1.25)[lod], (1, 1.75)[lod]), pal, 5, (26000, 9000)[lod], (2, 1)[lod], field=FIELD)
    else: P.coat(H, S, skin, coat_rule(1.5, 3.1), pal, 5, 4000, 1, field=FIELD)
    # odłamki lodu na garbie i karku
    for i, (f, L, r, sx) in enumerate([(2.15, .55, .14, .16), (1.72, .85, .19, -.12), (1.25, 1.15, .24, .1), (.78, .95, .21, -.14), (.32, .7, .17, .12), (-.12, .48, .13, -.08)]):
        if lod == 2 and i in (0, 5): continue
        p, n = S.surface(f, 0); p = p.copy(); p[0] = 0; shard(C, p, V(sx, -.62, 1), V(0, 1, 0), L, r, {'VarAn' if f > 1.6 else 'VarA': 1.}, (6, 5, 4)[lod])
    for i, (f, th, L, r) in enumerate([(1.95, 17, .5, .12), (1.45, 20, .72, .16), (1.0, 21, .62, .15), (.52, 19, .5, .12)]):
        if lod == 2 or (lod and i % 2): continue
        p, n = S.surface(f, th); shard(H, p, unit(n + V(.2, -.75, .2)), V(0, 1, 0), L, r, {'VarAn' if f > 1.6 else 'VarA': 1.}, (6, 5)[lod])
    velin(H, C, lod)
    # brwi: rogowe płyty opadające do nosa
    blade(H, h(.2, 4.34, 4.74), V(.36, -1, .24), V(-.12, .12, 1), 1.12, .46, hd, (3, 2, 2)[lod], bend=.12, thick=.3, kind='brow', wide=lambda u: np.interp(u, [0, .25, .6, 1], [.55, 1, .8, 0]))
    # uszy: krótkie, okrągłe, w futrze
    blade(H, h(.42, 3.04, 4.95), V(.55, -.35, .8), V(.35, .85, -.1), .5, .5, {'EarL': .85, 'Head': .15}, (5, 3, 2)[lod], bend=.05, thick=.1, kind='ear', cup=.4, wide=lambda u: np.interp(u, [0, .3, .6, .8, 1], [.85, 1, .92, .68, 0]))
    # kły jak szufle: z żuchwy na boki i w górę, ścierają lód
    t = curve([h(.24, 4.36, 3.96), h(.36, 4.62, 4.02), h(.45, 4.84, 4.3), h(.42, 4.92, 4.68)], (6, 4, 3)[lod]); tube(H, t, list(np.interp(np.linspace(0, 1, len(t)), [0, .35, .8, 1], [.115, .125, .075, 0])), jw, 'tooth', (7, 5, 4)[lod], (X, .8))
    if lod < 2:
        eye(H, S.EYE[0] + V(.015, .025, 0), S.EYE[1] * 1.05, V(.7, .7, .1), hd, (10, 7)[lod], (3, 2)[lod]); ns = (5, 4)[lod]
        cone(H, h(.2, 4.64, 4.06), V(.02, .1, -1), V(0, -1, 0), .3, .075, hd, 'tooth', ns, 2, .3)
        if lod == 0:
            for x, f, L in ((.06, 4.76, .11), (.13, 4.72, .13)): cone(H, h(x, f, 4.08), V(0, .1, -1), V(0, -1, 0), L, .04, hd, 'tooth', 4, 1); cone(H, h(x * .8, f - .13, 3.93), V(0, .1, 1), V(0, -1, 0), L, .036, jw, 'tooth', 4, 1)
            for i, f in enumerate((4.36, 4.16, 3.96, 3.8)):
                x = .27 + .035 * i; cone(H, h(x, f, 4.06), V(.05, 0, -1), V(0, -1, 0), .19 - .02 * i, .07, hd, 'tooth', 4, 1); cone(H, h(x * .82, f - .1, 3.96 + .02 * i), V(.05, 0, 1), V(0, -1, 0), .17 - .02 * i, .062, jw, 'tooth', 4, 1)
        for b, e_, wi, wo, r in ((FL['ball'], FL['tip'], 'ToeIn_L', 'ToeOut_L', .235), (HL['ball'], HL['tip'], 'ToeHIn_L', 'ToeHOut_L', .21)):
            for k, (x, l) in enumerate(((-.36, .82), (-.125, 1), (.125, 1), (.36, .82))):
                a = V(b[0] + x * .85, b[1] + .02, .27); e = V(b[0] + x * 1.2, b[1] + .08 + (e_[1] - b[1]) * 1.08 * l, .17); w = {wi if x < 0 else wo: 1.}
                toe(H, a, e, r, w, (8, 5)[lod], (4, 3)[lod]); cone(H, e + V(0, -.02, .07), V(x * .25, 1, -.12), Z, .5, .095, w, 'claw', (5, 4)[lod], (3, 1)[lod], .7)
    return H, C
# ————————————————————————————— malowanie —————————————————————————————
C = {k: lin(srgb(v)) for k, v in dict(grunt='#33323e', bok='#4a4650', cieply='#5d4c48', szron='#c3d2dc', szron2='#e9f3f6', lapa='#22212b', pysk='#2a2631', warga='#17141c', paszcza='#5a2338', jezyk='#a84a5c', kosc='#eadfca', kosc2='#9c8a70',
     pazur='#26262e', lod='#5fb4d8', lod2='#d8f6ff', oko='#9ff0ff', ucho='#6a5552', kraw='#7f97ab').items()}
ICE = np.array([.22, .78, 1.])
BASE = C['grunt']
def body(p, n, ao, tag):
    """jak w opisie Nemei: p, n, ao, tag 0 tułów / 1 głowa / 2 żuchwa -> kolor lin, szorstkość, świecenie, wysokość"""
    x, f, z = p[..., 0], p[..., 1], p[..., 2]; w = fbm(p * 1.2); w2 = fbm(p * 3.1 + 5); up = n[..., 2]; q = hinv(p); hd = sm(3.0, 3.35, f)
    lo = np.interp(f, [-3.4, -2.2, -1, 0, 1.2, 2, 3], [2.0, 2.4, 2.3, 2.1, 1.9, 2.3, 2.9]); hi = np.interp(f, [-3.4, -2.2, -1, 0, 1.2, 2, 3], [3.0, 3.8, 4.15, 4.55, 5.25, 5.0, 4.6]); a = np.clip((z - lo) / (hi - lo), -1.5, 1.2)
    c = mix(np.broadcast_to(C['bok'], p.shape), C['cieply'], sm(-.2, .5, w) * (1 - sm(.5, .8, a))); c = mix(c, C['grunt'], 1 - sm(.0, .42, a + .15 * w)); c = mix(c, C['lapa'], 1 - sm(.7, 1.9, z + .2 * w))
    # szron: czaprak od karku przez garb, postrzępiony jak śnieg zsuwający się po bokach
    tongue = .5 + .5 * np.sin(f * 4.6 + 1.7 * w) * np.cos(f * 1.9 + 1); edge = np.interp(f, [-2.6, -1.4, .2, 1.4, 2.6, 3.2], [1.15, .88, .66, .54, .62, .9]) + .2 * tongue + .1 * w2 - .04
    fr_ = sm(edge - .05, edge + .16, a + .05 * w) * (1 - hd); c = mix(c, C['kraw'], sm(edge - .22, edge, a) * (1 - fr_) * (1 - hd) * .55); c = mix(c, C['szron'], fr_ * .9); c = mix(c, C['szron2'], sm(edge + .1, edge + .42, a) * (1 - hd) * .8)
    rough = .82 + .06 * w; glow = 0 * x; mouth = 0 * x; lip = 0 * x; nose = 0 * x
    if tag == 1:
        c = mix(c, C['bok'] * .85, hd); blaze = (1 - sm(.1, .27, x + .05 * w2)) * sm(4.5, 4.75, q[..., 2]) * (1 - sm(4.25, 4.55, q[..., 1])); c = mix(c, C['szron'], hd * blaze * .85)
        ch = (1 - sm(.14, .4, seg(q + .06 * w2[..., None], V(.55, 3.6, 4.25), V(.6, 3.1, 4.2)))); c = mix(c, C['kraw'], hd * ch * .22); c = mix(c, C['pysk'], hd * sm(3.95, 4.3, q[..., 1] + .1 * w2) * .9); e = np.linalg.norm(p - S.EYE[0], axis=-1); c = mix(c, C['warga'], hd * (1 - sm(.14, .32, e + .05 * w2)) * .9)
        nose = (1 - sm(.2, .3, x)) * sm(4.7, 4.8, q[..., 1]) * sm(4.3, 4.4, q[..., 2]); c = mix(c, C['warga'] * .5, nose); mouth = sm(3.3, 3.5, q[..., 1]) * (1 - sm(-.72, -.45, up)) * (1 - sm(4.05, 4.16, q[..., 2])) * (1 - sm(.3, .4, q[..., 0])); lip = sm(3.45, 3.6, q[..., 1]) * (1 - sm(3.98, 4.12, q[..., 2])) * (1 - mouth)
    if tag == 2: c = mix(np.broadcast_to(C['pysk'], p.shape), C['bok'], 1 - sm(3.5, 4.1, q[..., 1])); mouth = sm(.35, .62, up); lip = sm(.02, .25, up) * (1 - mouth)
    c = mix(c, C['warga'], lip * .9); c = mix(c, C['paszcza'], mouth)
    if tag == 2: c = mix(c, C['jezyk'], mouth * (1 - sm(.12, .2, x)))
    frr = fur(p, n); k = (1 - mouth) * (1 - nose) * (1 - .4 * hd); c = c * (1 + .26 * frr * k + .16 * w2)[..., None] * (.45 + .55 * ao ** 1.1)[..., None]; rough = rough - .42 * mouth - .3 * lip - .45 * nose
    return c, np.clip(rough, .2, .95), glow[..., None] * ICE + (mouth * .12)[..., None] * ICE, frr * k * .6 + w2 * .2
def strip(kind, u, v):
    z0 = u * 0; one = np.ones(u.shape + (3,)); nz = fbm(np.stack([u * 7, v * 5, z0 + len(kind) * 1.7], -1)); st = noise(np.stack([u * 34, v * 3, z0], -1)); e = np.abs(u - .5) * 2; em = one * 0; ht = st * .4; ro = z0 + .62
    if kind[:3] == 'fur': return lock(kind, u, v)
    if kind == 'ice':     # odłamek: ciemniejszy i świecący u nasady, mleczne krawędzie, pęknięcia w środku
        fac = np.abs(((u * 6) % 1) - .5) * 2; cr = 1 - sm(.0, .09, np.abs(noise(np.stack([u * 9, v * 7, z0 + 3], -1)))); c = mix(one * C['lod'] * .55, C['lod2'], np.clip(sm(.35, 1, v) * .75 + sm(.86, 1, fac) * .6 + .3 * cr * sm(.2, .5, v) + .12 * nz, 0, 1)); g = (1 - sm(.1, .75, v)) * .42 + cr * .18; em = g[..., None] * ICE; ro = z0 + .22; ht = cr * .5 + st * .1
    elif kind == 'sail':       # żagiel: promienie od grzbietu, między nimi błona, która świeci przy krawędzi; u biegnie wokół przekroju, v wzdłuż grzbietu
        t = np.abs(np.sin(u * 2 * np.pi)); ry = np.abs(((v * 11) % 1) - .5) * 2; c = mix(one * C['grunt'] * .7, C['lod'] * .7, sm(.2, .8, t + .2 * nz)); c = mix(c, C['lod2'], sm(.8, 1, t + .12 * nz) * .8); c = mix(c, C['warga'], sm(.72, .95, ry) * .75); sp = 1 - sm(.12, .2, cells(np.stack([t * 4, v * 26, z0], -1))); c = mix(c, C['lod2'], sp * .6); em = (sp * .5 + sm(.82, 1, t) * .22)[..., None] * ICE; ro = z0 + .5; ht = sm(.72, .95, ry) * .7
    elif kind == 'brow': c = mix(one * C['warga'], C['bok'] * .8, sm(.15, .8, v + .25 * nz)) * (1 + .4 * st)[..., None]; c = mix(c, C['szron'], sm(.35, .75, nz + v * .55) * sm(.3, .6, v) * .8); ro = z0 + .8
    elif kind == 'toe': c = mix(one * C['lapa'], C['grunt'], .5 + nz) * (1 + .22 * st)[..., None]; pad = np.exp(-u ** 2 / .004) + np.exp(-(1 - u) ** 2 / .004); c = mix(c, C['warga'], pad * .8) * (.6 + .4 * sm(0, .4, v))[..., None]
    elif kind == 'ear': c = mix(one * C['bok'], C['ucho'], (1 - sm(.3, .7, e)) * sm(.05, .3, v)) * (1 + .25 * st)[..., None]; c = mix(c, C['grunt'] * .8, sm(.6, .95, np.maximum(e, v)))
    elif kind == 'eye':
        r = np.hypot(u - .5, v - .5) * 2; a = np.arctan2(v - .5, u - .5); pup = 1 - sm(.13, .2, r); iris = 1 - sm(.4, .62, r); ray = .75 + .5 * noise(np.stack([a * 9, r * 3, z0], -1)); c = mix(one * C['warga'] * .3, C['lod'] * ray[..., None] * .8, iris); c = mix(c, one * .004, pup); em = (iris * (1 - pup) * ray * np.interp(r, [0, .2, .42, .6], [1, 1, .55, .1]))[..., None] * np.array([.12, .62, 1.]) * .8 + ((1 - sm(.05, .09, np.hypot(u - .42, v - .62))))[..., None] * .5; ro = z0 + .15; ht = z0
    elif kind == 'claw': c = mix(one * C['pazur'], C['kosc2'] * .7, sm(.55, 1, v)) * (1 + .15 * st)[..., None]; ro = z0 + .32
    elif kind == 'tooth': c = mix(one * C['kosc2'] * .8, C['kosc'], sm(.05, .5, v + .15 * nz)) * (1 + .12 * noise(np.stack([v * 20, u * 3, z0], -1)))[..., None]; ro = z0 + .3; ht = ht * .4
    else: c = one * C['warga'] * (1 + .3 * nz)[..., None]
    return c, ro, em, ht
# ————————————————————————————— klipy —————————————————————————————
GUARD = dict(hz=-.14, hp=-1, np=-19, dp=-9, tp=2, tc=1, FLf=.26, FRf=-.1, HLf=-.2, HRf=.16, FLx=.05, FRx=.05, HLx=.05, HRx=.05, HLp=3, ea=.1, mn=.1)
CYCLE = dict(walk=4.2, stalk=4.2, trot=5.6, prowl=5.6, run=9.0)
KIT = Mv.Kit(S, GUARD, gain={a + 'z': .72 for a in Mv.FEET}, CYCLE=CYCLE, FLOOR=.255, LIE=(.5, .42))
sin, cos, ss = Mv.sin, Mv.cos, Mv.ss
def walk(ph, low=0):
    """ciężki chód: długi podpór, barki toczą się nad stopą podporową, głowa kiwa się nisko w rytm przednich łap"""
    du, L = .66, CYCLE['walk']; q = Mv.gait(ph, dict(HL=0, FL=.22, HR=.5, FR=.72), (du, du), (L * du, L * du), (.36, .28), bias=(.12, -.06), pitch=((30, 46), (26, 38))); b = ph - .22
    q.update(hz=-.2 - .075 * cos(2 * (ph - .3)) - .42 * low, hx=.14 * sin(ph - .04), hp=-1 + 1.5 * sin(2 * ph), hy=3.6 * cos(ph - .02), hr=-5.2 * sin(ph - .05), sp=1.4 * cos(2 * ph) - 2 * low, sy=-6 * cos(ph - .1), sr=9 * sin(ph - .13), np=-21 - 4.6 * cos(2 * b) - 9 * low, ny=3 * cos(ph - .1), dp=-9 + 2.6 * cos(2 * b), dy=-1.5 * cos(ph), dr=-2.4 * sin(ph - .1),
             tp=2, tc=1.5, tw=8, tph=ph, ea=.1 + .5 * low, mn=.08 + .3 * low + .07 * cos(2 * b - .1), jw=3 + 4 * low, sc=0); return q
def pace(ph, low=0):
    """inochód: obie łapy jednej strony naraz, ciężar przewala się z boku na bok"""
    du, L = .5, CYCLE['trot']; q = Mv.gait(ph, dict(HL=0, FL=.1, HR=.5, FR=.6), (du, du), (L * du, L * du), (.52, .44), bias=(.12, -.04), pitch=((36, 56), (30, 46)))
    q.update(hz=-.2 + .1 * cos(2 * (ph - .5)) - .4 * low, hx=.2 * sin(ph - .02), hp=-1.5 + 2 * sin(2 * (ph - .1)), hy=4 * cos(ph), hr=-7 * sin(ph - .02), sp=1 + 2.4 * cos(2 * (ph - .4)), sy=-6 * cos(ph - .08), sr=8.5 * sin(ph - .1), np=-17 - 4 * cos(2 * (ph - .35)) - 6 * low, ny=2.5 * cos(ph), dp=-8 + 2.4 * cos(2 * (ph - .3)), dr=-3 * sin(ph - .05),
             tp=6, tc=2, tw=7, tph=ph, ea=.3 + .4 * low, mn=.2 + .3 * low + .1 * cos(2 * (ph - .45)), jw=6 + 3 * low, sc=0); return q
def run(ph):
    """szarża: przednie łapy biją prawie razem, tułów kołysze się jak łódź, głowa taran nisko"""
    L = CYCLE['run']; du = (.235, .255); q = Mv.gait(ph, dict(HR=0, HL=.07, FR=.47, FL=.54), du, (L * du[0], L * du[1]), (.74, .62), bias=(.1, .1), pitch=((44, 74), (40, 60))); x = cos(ph - .37)
    q.update(hz=-.3 + .2 * cos(2 * (ph - .4)), hf=-.1 * x, hp=-1 + 10 * cos(ph - .16), sp=-2 + 11 * x, np=-15 - 13 * cos(ph - .2), dp=-13 + 4 * cos(ph - .32), hr=2 * sin(ph), sr=-2 * sin(ph), hy=1, sy=-1.5, tp=14 - 10 * cos(ph - .3), tc=2, tw=3, tph=ph, ea=.9, mn=.35 + .3 * cos(ph - .5), jw=14 + 5 * cos(ph - .45), sc=5 * x); return q
Z0 = {k + a: 0 for k in Mv.FEET for a in 'zpta'}
UP = dict(hz=-.62, hf=-.62, hp=37, hr=0, sp=13, sr=0, sy=0, np=-6, dp=4, dy=0, dr=0, jw=50, mn=1.35, ea=1, tp=-16, tc=-2, FLa=1, FRa=1, FLf=.75, FRf=.95, FLz=.85, FRz=1.05, FLx=.28, FRx=.28, FLp=30, FRp=30, FLt=-12, FRt=-12, HLf=.42, HRf=.72, HLx=.14, HRx=.14, HLp=0, HRp=0, HLz=0, HRz=0, HLt=0, HRt=0)
wind_ = KIT.keyed([(0, {**GUARD, **Z0, 'sp': 0, 'jw': 4, 'hr': 0, 'hf': 0}), (.2, dict(hz=-.62, hf=-.22, hp=-6, sp=-7, np=-24, dp=-20, jw=9, mn=.6, ea=.8, HLf=.0, HRf=.3)), (.34, dict(hz=-.66, hf=-.4, hp=4, sp=0, np=-10, dp=-6, jw=16, FLa=.0, FRa=.0, FLz=.05, FRz=.05, FLp=24, FRp=24, HLf=.42, HRf=.72)), (.66, {**UP, 'hp': 38, 'dp': 16, 'np': 4, 'jw': 38}), (.86, {**UP, 'hp': 40}), (1, UP)], own=True)
def wind(t): q = wind_(t); w = ss(.5, .7, t); q['sr'] = 2.6 * w * sin(t * 4.5); q['dr'] = 4 * w * sin(t * 4.5 + .1); q['dy'] = 5 * w * sin(t * 3); q['tw'] = 8; q['tph'] = t * 2; return q
SLAM = dict(hz=-.6, hf=.46, hp=-11, sp=-9, np=-15, dp=-24, jw=26, mn=1.2, ea=1, tp=16, tc=3, FLa=0, FRa=0, FLf=1.2, FRf=1.0, FLz=0, FRz=0, FLx=.12, FRx=.12, FLp=0, FRp=0, FLt=0, FRt=0, HLf=.0, HRf=.3, HLz=.3, HRz=.22, HLp=34, HRp=30, HLt=24, HRt=22)
FALL = dict(hz=-.16, hf=.42, hp=9, sp=5, np=-12, dp=-10, jw=54, FLa=0, FRa=0, FLf=1.62, FRf=1.45, FLz=1.35, FRz=1.25, FLp=6, FRp=6, FLt=-24, FRt=-24, HLf=-.75, HRf=-.45, HLz=.16, HRz=.12, HLp=62, HRp=56, HLt=50, HRt=46, tp=4)
leap = KIT.keyed([(0, UP), (.34, {**UP, 'hz': -.28, 'hf': -.06, 'hp': 31, 'sp': 15, 'np': 2, 'dp': 6, 'jw': 56, 'FLf': 1.1, 'FRf': 1.25, 'FLz': 1.2, 'FRz': 1.4, 'HLp': 30, 'HRp': 30, 'HLf': .1, 'HRf': .4}), (.7, FALL), (1, SLAM)], own=True)
SWIPE = {**SLAM, 'FRf': 1.3, 'FRz': .4, 'FRx': -.66, 'FRp': 16, 'sr': 12, 'sy': 15, 'hr': 5, 'dy': 6, 'dr': 6, 'hp': -7}
leapclaw = KIT.keyed([(0, UP), (.34, {**UP, 'hz': -.3, 'hf': -.06, 'hp': 30, 'sr': -13, 'sy': -14, 'hr': -5, 'dy': 6, 'jw': 44, 'FRx': 1.0, 'FRz': 1.9, 'FRf': .8, 'FRp': 60, 'FLf': 1.0, 'HLp': 30, 'HRp': 30, 'HLf': .1, 'HRf': .4}), (.7, {**FALL, 'FRx': .5, 'FRz': 2.0, 'FRf': 1.7, 'FRp': 25, 'FRt': -28, 'sr': 0, 'sy': 2, 'FLz': .7, 'hr': 0, 'dy': 0}), (1, SWIPE)], own=True)
land = KIT.keyed([(0, SLAM), (.16, {**SLAM, 'hz': -.92, 'hp': -9, 'sp': -10, 'np': -9, 'dp': -18, 'jw': 14, 'HLz': 0, 'HRz': 0, 'HLp': 6, 'HRp': 6, 'HLt': 0, 'HRt': 0}), (.45, {**SLAM, 'hz': -.72, 'hf': .3, 'hp': -4, 'sp': -5, 'np': -18, 'dp': -12, 'jw': 10, 'HLz': 0, 'HRz': 0, 'HLp': 4, 'HRp': 4, 'HLt': 0, 'HRt': 0, 'tp': 4, 'mn': .8}), (.72, dict(FLz=.22, FLf=.65, FRf=.35, HRf=.3, HLf=-.05, hz=-.36, hf=.08)), (1, {**GUARD, 'FLz': 0, 'hz': -.22, 'hf': 0, 'sp': 0, 'jw': 6, 'mn': .5, 'ea': .5})], own=True)
def rest(t):
    """leży na brzuchu z łbem na przednich łapach; bok unosi się w powolnym oddechu"""
    b = sin(t); q = KIT.rest(t); q.update(hp=2, np=-20 + 1.2 * b, dp=-8 + .6 * b, ny=8, dy=14 + 3 * sin(t - .1), dr=5, sp=-4 + 1.6 * b, sr=1 * b, ty=14, mn=.05 + .05 * b); return q
KIT.CLIPS.update(walk=(1.1, walk, 1), stalk=(.95, lambda p: walk(p, 1), 1), trot=(.74, pace, 1), prowl=(.7, lambda p: pace(p, 1), 1), run=(.56, run, 1), wind=(.68, wind, 0), leap=(.27, leap, 0), leapclaw=(.27, leapclaw, 0), leapclawL=(.27, Mv.mirror(leapclaw), 0), land=(.5, land, 0), rest=(4.6, rest, 1))
