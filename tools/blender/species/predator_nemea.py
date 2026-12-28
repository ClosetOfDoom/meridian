"""DRAPIEŻNIK NEMEI – gatunek studia stworzeń: duży kot-łowca z lasu deszczowego. Kula trafień 4,5 j. wokół (0, 0, 2,86).
Anatomia, dodatki, malowanie i klipy; część wspólna w creature_*.py. Budowa: sh tools/assets/creature-build.sh predator_nemea"""
import math
import numpy as np
from creature_shape import V, X, F_, Z, sm, Anatomy, chain_w
import creature_parts as P, creature_moves as Mv
from creature_parts import unit, blade, cone, toe, eye
from creature_paint import srgb, lin, noise, fbm, mix, seg, fur, cells
NAME, RIG, IMG = 'predator_nemea', 'PredatorRig', 'pn_'
AXIAL = {
 'Hips': (V(0, -1.95, 3.52), V(0, -1.05, 3.6)), 'Spine1': (V(0, -1.05, 3.6), V(0, -.15, 3.62)), 'Spine2': (V(0, -.15, 3.62), V(0, .75, 3.66)),
 'Chest': (V(0, .75, 3.66), V(0, 1.75, 3.75)), 'Neck1': (V(0, 1.75, 3.75), V(0, 2.4, 4.05)), 'Neck2': (V(0, 2.4, 4.05), V(0, 3.0, 4.38)),
 'Head': (V(0, 3.0, 4.38), V(0, 4.9, 4.35)), 'Jaw': (V(0, 3.32, 4.2), V(0, 4.75, 3.95)),
 'ManeN': (V(0, 2.55, 4.55), V(0, 2.1, 5.1)), 'ManeS': (V(0, 1.4, 4.45), V(0, .8, 4.95)),
 'EarL': (V(.36, 3.12, 4.95), V(.62, 2.9, 5.42)), 'EarR': (V(-.36, 3.12, 4.95), V(-.62, 2.9, 5.42)),
}
TAIL = [V(0, -2.55, 3.55), V(0, -3.15, 3.42), V(0, -3.8, 3.12), V(0, -4.5, 2.78), V(0, -5.2, 2.55), V(0, -5.9, 2.5), V(0, -6.6, 2.62)]
FL = dict(top=V(.42, .98, 4.3), sh=V(.64, 1.72, 2.98), el=V(.74, 1.06, 2.06), wr=V(.68, 1.34, .82), ball=V(.7, 1.62, .24), tip=V(.7, 2.12, .12))
HL = dict(hip=V(.52, -1.95, 3.2), kn=V(.79, -1.22, 2.02), hk=V(.67, -2.36, 1.14), ball=V(.67, -2.02, .24), tip=V(.67, -1.52, .12))
# (a, b, r1, r2, spłaszczenie, k łączenia, para?)
TORSO = [
 (V(0, 1.2, 3.14), V(0, -.35, 3.3), 1.16, .88, (X, .84), .3, 0), (V(0, 1.55, 4.12), V(0, .1, 4.0), .36, .3, None, .35, 0),
 (V(0, -.3, 3.48), V(0, -1.7, 3.5), .74, .66, (X, .88), .35, 0), (V(0, -1.6, 3.52), V(0, -2.45, 3.42), .66, .46, None, .3, 0),
 (V(0, 1.95, 2.8), V(0, .7, 2.32), .55, .34, None, .35, 0),
 (V(.44, 1.0, 4.08), V(.66, 1.62, 3.05), .36, .55, (X, .7), .34, 1),           # łopatka
 (V(.66, .62, 3.35), V(.76, 1.02, 2.3), .42, .32, (X, .72), .16, 1),          # triceps
 (V(.7, 1.62, 3.35), V(.78, 1.4, 2.55), .34, .27, None, .14, 1),              # naramienny
 (V(.3, 2.02, 2.8), V(.62, 1.55, 2.4), .4, .32, None, .2, 1),                 # piersiowy
 (V(.4, .2, 3.95), V(.42, -1.5, 3.95), .22, .24, None, .3, 1),                # prostownik grzbietu
 (V(.42, -1.5, 3.68), V(.6, -2.12, 3.1), .44, .55, (X, .78), .2, 1),          # pośladek
 (V(.5, -1.0, 3.05), V(.7, -1.2, 2.45), .28, .24, None, .3, 1),               # fałd pachwiny
]
FORE = [
 (FL['sh'], FL['el'], .46, .35, None, .16, 1), (V(.76, .92, 2.16), V(.76, .98, 2.02), .2, .16, None, .1, 1),
 (V(.76, 1.12, 2.0), V(.75, 1.2, 1.55), .365, .3, None, .12, 1), (V(.75, 1.2, 1.55), FL['wr'], .3, .2, None, .14, 1),
 (V(.68, 1.22, .92), V(.69, 1.2, .8), .1, .08, None, .08, 1),
 (FL['wr'], V(.7, 1.52, .42), .235, .26, None, .1, 1), (V(.7, 1.48, .27), V(.7, 1.76, .26), .34, .42, (Z, .62), .16, 1),
]
HIND = [
 (V(.54, -1.85, 3.12), V(.79, -1.26, 2.12), .62, .33, (X, .68), .2, 1), (V(.5, -2.36, 3.1), V(.75, -1.72, 1.85), .44, .2, (X, .7), .3, 1),
 (V(.8, -1.1, 2.08), V(.8, -1.12, 1.98), .2, .18, None, .12, 1), (V(.79, -1.28, 2.0), V(.75, -1.75, 1.6), .35, .28, None, .12, 1),
 (V(.75, -1.75, 1.6), HL['hk'], .27, .17, None, .12, 1), (V(.73, -2.02, 1.85), V(.67, -2.48, 1.2), .17, .145, None, .1, 1),
 (HL['hk'], V(.67, -2.12, .42), .195, .215, None, .1, 1), (V(.67, -2.12, .27), V(.67, -1.88, .26), .31, .385, (Z, .64), .16, 1),
]
NECK = [
 (V(0, 1.65, 3.6), V(0, 2.95, 4.34), .94, .64, (X, .84), .35, 0), (V(0, 1.95, 3.0), V(0, 3.05, 4.0), .5, .36, None, .3, 0),
 (V(.36, 3.05, 4.35), V(.52, 1.95, 3.25), .27, .34, None, .2, 1), (V(0, 1.5, 4.2), V(0, 3.05, 4.72), .36, .3, None, .3, 0),
]
HEAD = [
 (V(0, 3.12, 4.6), V(0, 3.75, 4.62), .6, .48, None, .3, 0), (V(0, 3.85, 4.48), V(0, 4.52, 4.33), .46, .36, (X, 1.08), .25, 0),
 (V(0, 3.65, 4.92), V(0, 4.7, 4.62), .17, .1, (X, 1.3), .16, 0),                # grzbiet nosa
 (V(.48, 3.2, 4.3), V(.44, 3.8, 4.2), .42, .3, (X, .8), .16, 1),          # żwacz
 (V(.5, 3.2, 4.62), V(.45, 3.9, 4.42), .2, .13, None, .14, 1),                # łuk jarzmowy
 (V(.46, 3.55, 4.93), V(.2, 4.2, 4.74), .15, .12, None, .12, 1),           # łuk brwiowy, opadający do nosa
 (V(.21, 4.36, 4.24), V(.2, 4.6, 4.2), .26, .215, None, .1, 1), (V(0, 4.76, 4.54), V(0, 4.8, 4.46), .125, .09, (X, 1.35), .05, 0),
]
JAW = [
 (V(.3, 3.36, 4.04), V(.2, 4.4, 3.84), .17, .17, None, .14, 1), (V(0, 3.36, 3.95), V(0, 4.4, 3.76), .26, .22, None, .16, 0), (V(0, 4.44, 3.78), V(0, 4.54, 3.86), .23, .18, None, .1, 0)]
LID = (V(.52, 3.84, 4.77), V(.25, 4.23, 4.63), .085, .07)       # powieka: nachodzi na gałkę po wycięciu oczodołu
TAILP = [(TAIL[i], TAIL[i + 1], .33 * (1 - i / 6) ** .8 + .085, .33 * (1 - (i + 1) / 6) ** .8 + .085, None, .02, 0) for i in range(6)]
EYE = (V(.35, 4.03, 4.59), .15)       # gałka oczna (pół kuli wystaje z oczodołu)
# stacje tułowia: (f, z, promień startowy, pochylenie płaszczyzny w stopniach), od nasady ogona do końca pyska
ST = [(-2.72, 3.5, 8), (-2.45, 3.48, 0), (-2.15, 3.46, 0), (-1.85, 3.45, 0), (-1.52, 3.45, 0), (-1.2, 3.46, 0), (-.88, 3.46, 0), (-.55, 3.45, 0), (-.2, 3.42, 0), (.15, 3.4, 0),
      (.5, 3.36, 0), (.82, 3.33, 0), (1.14, 3.32, 0), (1.46, 3.35, 4), (1.78, 3.45, 12), (2.04, 3.62, 22), (2.3, 3.82, 28), (2.55, 4.0, 28), (2.78, 4.16, 24),
      (3.0, 4.34, 16), (3.18, 4.45, 8), (3.36, 4.52, 2), (3.53, 4.55, 0), (3.69, 4.56, 0), (3.83, 4.56, 0), (3.96, 4.55, 0), (4.09, 4.52, -4), (4.22, 4.48, -7), (4.36, 4.43, -9), (4.5, 4.39, -11), (4.64, 4.36, -12), (4.76, 4.35, -12)]
HEAD_FROM = 19
S = Anatomy(AXIAL, TAIL, FL, HL, SHIFT=-.42, TORSO=TORSO, FORE=FORE, HIND=HIND, NECK=NECK, HEAD=HEAD, JAW=JAW, LID=LID, TAILP=TAILP, EYE=EYE, ST=ST, HEAD_FROM=HEAD_FROM,      # SHIFT: środek tułowia w środku kuli trafień
            FP=(10, 14, 6, 9), HP=(1, 5, 6, 9),                 # łata nogi przedniej i tylnej: wiersze od–do, kolumny od–do
            NOSE=[(4.96, 4.48), (4.97, 4.39), (4.95, 4.3), (4.87, 4.2)], NOSE_M=(.12, 4.9, (4.48, 4.39, 4.3, 4.2)), FEND=V(.7, 1.98, .2), HEND=V(.67, -1.66, .2),
            FSTAT=[(1, .2), (1, .4), (1, .6), (1, .8), (1, .94), (2, .08), (2, .45), (2, .85), (3, .35), (3, .72), (3, 1.05)],
            HSTAT=[(0, .78), (0, .92), (1, .05), (1, .2), (1, .4), (1, .6), (1, .8), (1, .95), (2, .1), (2, .4), (2, .72), (3, .02), (3, .5), (3, .95)],
            JST=[(3.18, 4.0), (3.34, 3.98), (3.5, 3.96), (3.68, 3.94), (3.87, 3.92), (4.06, 3.89), (4.23, 3.87), (4.38, 3.86), (4.51, 3.86), (4.61, 3.87)],
            SPINE=[('Hips', -1.05), ('Spine1', -.15), ('Spine2', .75), ('Chest', 1.8), ('Neck1', 2.42), ('Neck2', 3.02), ('Head', 9)])
# ————————————————————————————— dodatki —————————————————————————————
S.STRIP = .125
S.RECT = dict(blade=(.005, .005, .115, .115), frill=(.125, .005, .115, .115), toe=(.25, .005, .15, .115), ear=(.41, .005, .11, .115), eye=(.53, .005, .115, .115), claw=(.655, .005, .06, .115), tooth=(.725, .005, .05, .115), brow=(.785, .005, .1, .115), sole=(.895, .005, .1, .115))
BACK = V(0, -1, 0)
def mane_w(f):
    b = S.spine_w(f); k = .62 * float(S.sm(.5, 1.5, f)); m = float(S.sm(1.5, 2.1, f)); w = {a: v * (1 - k) for a, v in b.items()}
    w['ManeN'] = k * m; w['ManeS'] = k * (1 - m); return w
def accessories(lod=0):
    """zwraca (części parzyste po lewej, części na osi); lod 0/1/2"""
    H, C = P.Parts(S.RECT), P.Parts(S.RECT); seg = (3, 2, 2)[lod]; rng = np.random.RandomState(11)
    # grzywa: rzędy liściastych ostrzy od czubka głowy przez kark i łopatki, malejące do lędźwi
    rows = [(3.42, .62, .26, .5), (3.12, .85, .3, .62), (2.8, 1.05, .34, .72), (2.45, 1.18, .37, .78), (2.08, 1.22, .38, .78), (1.7, 1.14, .37, .72), (1.3, 1.0, .35, .62), (.9, .84, .31, .52), (.5, .68, .28, .42), (.1, .54, .24, .34),
            (-.35, .42, .2, .26), (-.8, .36, .18, .22), (-1.25, .32, .17, .2), (-1.7, .3, .16, .18), (-2.15, .28, .15, .16)]
    if lod == 2: rows = rows[1:9:2]
    for i, (f, L, W, up) in enumerate(rows):
        p, n = S.surface(f, 0); p[0] = 0; n = unit(V(0, n[1], n[2])); blade(C, p - n * .1, BACK + n * (up + .42), V((-1) ** i, 0, 0), L * 1.05, W * 1.25, mane_w(f), seg, bend=.1 * (f > 0), thick=.13, curl=BACK * .75 - n * .2)
    side = [(17, .9, 0), (36, .84, .5), (56, .76, 0), (77, .66, .5), (99, .55, 0)]
    for th, k, off in side if lod < 2 else side[1:4:2]:
        fs = [3.2, 2.86, 2.52, 2.16, 1.8, 1.42, 1.04, .66] if th < 40 else [3.05, 2.7, 2.34, 1.98, 1.6] if th < 80 else [2.95, 2.62, 2.28]
        if lod == 1: fs = fs[::2] if th > 40 else fs
        if lod == 2: fs = fs[1::3]
        for f0 in fs:
            f = f0 - off * .18; p, n = S.surface(f, th); L = np.interp(f, [.4, 1.2, 2.2, 3.2], [.42, .72, 1.0, .7]) * k * (.92 + .16 * rng.rand()); w = mane_w(f); n2 = unit(n + V(0, .1, 0))
            blade(H, p - n * .06, BACK + n * (.34 + .1 * rng.rand()) + V(0, 0, -.16 * th / 90), n2, L, .3 * (.9 + .2 * rng.rand()) * (1.25 if lod else 1), w, seg, bend=-.12 if th > 50 else .02)
    # policzki
    for f, z, L in ([(3.2, 4.5, .66), (3.22, 4.24, .72), (3.3, 4.0, .6)] if lod < 2 else [(3.2, 4.3, .7)]):
        p = S.cast(lambda q: S.body_sdf(q, ('neck', 'head'), False), V(0, f, z)[None], V(1, 0, 0)[None], 1.6)[0]; blade(H, p - V(.05, 0, 0), V(.42, -1, -.12 - (4.5 - z) * .5), V(1, .3, 0), L, .27, {'Head': 1.}, seg, bend=.1)
    # brwi: rogowe płytki opadające do nosa, dalej wystające za głowę
    blade(H, V(.17, 4.27, 4.7), V(.36, -1, .33), V(-.15, .1, 1), 1.25, .3, {'Head': 1.}, max(seg, 2) + (lod == 0), bend=.34, thick=.3, kind='brow', wide=lambda u: np.interp(u, [0, .2, .5, .8, 1], [.6, .95, .9, .5, .05]))
    if lod < 2: blade(H, V(.3, 3.5, 4.98), V(.4, -1, .42), V(-.2, .2, 1), .62, .2, {'Head': 1.}, 2, bend=.3, thick=.3, kind='brow')
    # uszy
    blade(H, V(.4, 3.16, 4.94), V(.5, -.42, .9), V(.45, .75, -.1), .62, .4, {'EarL': .85, 'Head': .15}, seg, bend=.12, thick=.05, kind='ear', cup=.55, wide=lambda u: np.interp(u, [0, .25, .5, .8, 1], [.62, 1, .92, .5, 0]))
    if lod < 2:
        eye(H, S.EYE[0] + V(.012, .02, 0), S.EYE[1] * 1.03, V(.72, .69, .1), {'Head': 1.}, (10, 7)[lod], (3, 2)[lod])
        # zęby: kły i drobne zęby wzdłuż warg
        hd, jw = {'Head': 1.}, {'Jaw': 1.}; ns = (5, 4)[lod]
        cone(H, V(.22, 4.62, 4.08), V(.06, .1, -1), V(0, -1, 0), .52, .09, hd, 'tooth', ns + (lod == 0), 3 if not lod else 2, .35); cone(H, V(.145, 4.5, 3.92), V(.1, .12, 1), V(0, -1, 0), .32, .065, jw, 'tooth', ns, 2, .3)
        if lod == 0:
            for x, f, L in ((.06, 4.76, .13), (.13, 4.72, .15)): cone(H, V(x, f, 4.1), V(0, .1, -1), V(0, -1, 0), L, .035, hd, 'tooth', 4, 1); cone(H, V(x * .8, f - .13, 3.93), V(0, .1, 1), V(0, -1, 0), L, .032, jw, 'tooth', 4, 1)
            for i, f in enumerate((4.38, 4.2, 4.02, 3.84)):
                x = .27 + .035 * i; cone(H, V(x, f, 4.07), V(.05, 0, -1), V(0, -1, 0), .2 - .02 * i, .06, hd, 'tooth', 4, 1); cone(H, V(x * .82, f - .1, 3.96 + .02 * i), V(.05, 0, 1), V(0, -1, 0), .18 - .02 * i, .055, jw, 'tooth', 4, 1)
    # palce i pazury
    if lod < 2:
        for b, t, wi, wo, r in ((S.FL['ball'], S.FL['tip'], 'ToeIn_L', 'ToeOut_L', .19), (S.HL['ball'], S.HL['tip'], 'ToeHIn_L', 'ToeHOut_L', .172)):
            for k, (x, l) in enumerate(((-.27, .8), (-.093, 1), (.093, 1), (.27, .8))):
                a = V(b[0] + x * .85, b[1] + .02, .235); e = V(b[0] + x * 1.25, b[1] + .1 + (t[1] - b[1]) * 1.16 * l, .15); w = {wi if x < 0 else wo: 1.}
                toe(H, a, e, r, w, (8, 5)[lod], (4, 3)[lod]); cone(H, e + V(0, -.05, .05), V(x * .2, 1, -.1), Z, .36, .078, w, 'claw', (5, 4)[lod], (2, 1)[lod], .75)
    # ostrogi z liści na łokciach i piętach
    for p, d, L, w in ((V(.8, .74, 2.16), V(.2, -1, .34), .7, {'Forearm_L': .8, 'UpperArm_L': .2}), (V(.72, -2.5, 1.26), V(.12, -1, .35), .44, {'Hock_L': .8, 'Shin_L': .2})):
        if lod < 2: blade(H, p, d, V(0, .3, 1), L, .2, w, 2, bend=.25); 
        if lod == 0: blade(H, p + V(.02, .02, .2), d + V(.1, 0, .15), V(0, .3, 1), L * .7, .16, w, 2, bend=.25)
    # koniec ogona: wachlarz ostrzy
    t = S.TAIL[6]; w = {'Tail6': 1.}
    blade(C, t - V(0, -.12, 0), V(0, -1, .22), Z, 1.15, .4, w, seg, bend=.15, kind='frill')
    for k, (sx, sz, L) in enumerate(((.42, .3, .92), (.3, -.18, .8), (.16, .72, .8))):
        if lod == 2 and k: continue
        blade(H, t - V(0, -.3 - .1 * k, 0), V(sx, -1, sz), unit(V(-.2, .2, 1)), L, .32, w, seg, bend=.12, kind='frill')
    if lod < 2:
        for f, L in ((-4.9, .4), (-5.5, .5), (-6.05, .62)): blade(C, V(0, f, np.interp(-f, [4.5, 5.2, 5.9, 6.6], [2.78, 2.55, 2.5, 2.62]) + .13), V(0, -1, .5), Z, L, .2, S.tail_w(V(0, f, 2.6)), 2, kind='frill')
    return H, C
# ————————————————————————————— malowanie —————————————————————————————
C = {k: lin(srgb(v)) for k, v in dict(grzbiet='#2b1b33', bok='#6d2f2a', bok2='#9a4a2c', brzuch='#b98a66', lapa='#1f1829', pysk='#3a2130', warga='#1a1018', paszcza='#6d1f3a',
     jezyk='#b04358', kosc='#efe2c4', kosc2='#a98c66', pazur='#1f1a26', grzywa='#1b1630', grzywa2='#47244a', kraw='#c4602f', turkus='#2ff0cc', bursztyn='#ffae2a', ucho='#7a3440').items()}
TEAL, AMBER = np.array([.05, .95, .78]), np.array([1., .34, .06])      # świecenie: znaki liściowe / paszcza i oczy
BASE = C['grzbiet']   # barwa tła atlasu
def body(p, n, ao, tag):
    """p: położenie spoczynkowe (x>=0), n normalna, ao 0..1, tag 0 tułów/nogi/ogon, 1 głowa, 2 żuchwa -> kolor lin, szorstkość, świecenie rgb, wysokość reliefu"""
    x, f, z = p[..., 0], p[..., 1], p[..., 2]; w = fbm(p * 1.3); w2 = fbm(p * 3.1 + 5); up = n[..., 2]
    # wysokość względem tułowia: 0 brzuch, 1 grzbiet
    lo = np.interp(f, [-6.6, -2.6, -1, 0, 1.2, 2, 3], [2.3, 2.8, 2.75, 2.5, 2.0, 2.4, 3.6]); hi = np.interp(f, [-6.6, -2.6, -1, 0, 1.2, 2, 3], [2.8, 3.95, 4.15, 4.1, 4.4, 4.6, 5.1])
    h = np.clip((z - lo) / (hi - lo), -1.5, 1.2)
    c = mix(np.broadcast_to(C['bok'], p.shape), C['bok2'], sm(-.6, .7, w + .5 - h))
    c = mix(c, C['brzuch'], (1 - sm(.02, .34, h + .12 * w)) * sm(1.5, 2.2, z + .2 * w) * (1 - .55 * sm(.35, .75, x)))
    leg = 1 - sm(1.2, 2.1, z + .15 * w); c = mix(c, C['lapa'], leg * .95); c = mix(c, C['grzbiet'], sm(.62, .92, h + .16 * w))
    tail = 1 - sm(-4.4, -2.9, f); c = mix(c, C['grzbiet'], tail * .85)
    # pręgi liściowe: łuki od grzbietu w dół boku; w środku każdej świeci żyła z odgałęzieniami jak nerwy liścia
    ph = f * 1.55 + .55 * (1 - np.clip(h, 0, 1)) ** 1.5 + .32 * w; k = np.abs((ph % 1) - .5) * 2; odd = np.floor(ph) % 2
    reach = sm(.18 + .3 * odd, .55 + .2 * odd, h + .1 * w2); trunk = sm(-2.7, -2.0, f) * (1 - sm(2.2, 2.9, f)); wid = .1 + .34 * reach * np.clip(h, 0, 1)
    c = mix(c, C['grzbiet'] * .8, sm(1 - wid - .12, 1 - wid * .55, k) * reach * trunk * .92)
    vein = sm(1 - .16 * reach, 1 - .05 * reach, k) * reach * trunk * sm(.2, .4, h) * (1 - sm(.93, 1.05, h))
    br = np.abs(((h * 6.5 + (k - 1) * 2.2) % 1) - .5) * 2; twig = sm(.8, .95, br) * sm(.5, .72, k) * reach * trunk * sm(.25, .45, h) * (1 - sm(.8, .95, h)) * .7
    # plamki świetlne na udzie, łopatce i ogonie
    best = cells(p * 2.6); zone = 1 - sm(.4, .72, seg(p, V(.75, -1.95, 3.25), V(.85, -1.5, 2.3))); zone = np.maximum(zone, 1 - sm(.3, .6, seg(p, V(.75, 1.5, 3.4), V(.9, 1.35, 2.5)))); zone = np.maximum(zone, tail * sm(.05, .2, up + .3) * .9)
    c = mix(c, C['grzbiet'] * .8, (1 - sm(.24, .4, best)) * zone * .75); glow = np.clip(vein + twig * .55 + (1 - sm(.13, .24, best)) * zone, 0, 1)
    hd = sm(2.9, 3.3, f); mask, lip, mouth, nose = (np.zeros_like(x) for _ in range(4))
    if tag == 1:     # głowa: ciemna maska wokół oczu i na nosie, jasne policzki, świecące łzy
        c = mix(c, C['bok'], hd * .8); e = np.linalg.norm((p - S.EYE[0]) * [1, .8, 1], axis=-1); q = p + .08 * w2[..., None]
        cheek = (1 - sm(.12, .34, seg(q, V(.62, 3.75, 4.42), V(.7, 3.2, 4.3)))) * .9; c = mix(c, C['bok2'], hd * cheek); chin = 1 - sm(4.06, 4.22, z + .08 * w); c = mix(c, C['brzuch'], hd * chin * .8)
        mask = np.clip(np.maximum.reduce([1 - sm(.16, .4, e + .06 * w2), sm(4.62, 4.86, z + .06 * w), sm(3.95, 4.25, f + .1 * w2)]) - .75 * cheek, 0, 1) * (1 - .8 * chin); c = mix(c, C['pysk'] * .8, hd * mask * .9)
        nose = (1 - sm(.13, .2, x)) * sm(4.74, 4.82, f) * sm(4.34, 4.42, z); c = mix(c, C['warga'] * .6, nose)
        tear = np.maximum(1 - sm(.02, .055, seg(p, V(.4, 4.12, 4.46), V(.34, 4.52, 4.4))), 1 - sm(.018, .05, seg(p, V(.55, 3.86, 4.62), V(.66, 3.3, 4.62)))); glow = np.maximum(glow * (1 - hd), tear * hd * .9)
        mouth = sm(3.3, 3.5, f) * (1 - sm(-.72, -.45, up)) * (1 - sm(4.05, 4.16, z)) * (1 - sm(.27, .36, x)); lip = sm(3.45, 3.6, f) * (1 - sm(3.98, 4.12, z - .02 * w)) * (1 - mouth)
    if tag == 2:
        c = mix(np.broadcast_to(C['brzuch'], p.shape) * .8, C['bok2'], sm(3.8, 3.95, z)); mouth = sm(.35, .62, up); lip = sm(.02, .25, up) * (1 - mouth); glow = glow * 0
    c = mix(c, C['warga'], lip * .9); c = mix(c, C['paszcza'], mouth)
    if tag == 2: c = mix(c, C['jezyk'], mouth * (1 - sm(.1, .17, x)))
    hot = mouth * (1 - sm(3.5, 4.35, f)) * .8 + mouth * .1
    fr = fur(p, n); wr = fbm(p * np.array([2, 5, 5])); furk = (1 - mouth) * (1 - .8 * mask) * (1 - .5 * leg) * (1 - nose)
    c = c * (1 + .2 * fr * furk + .14 * w2)[..., None] * (.42 + .58 * ao ** 1.15)[..., None]; c = mix(c, c * .6, glow * .4); c = mix(c, C['turkus'] * .55, glow * .75)
    rough = .74 + .1 * fr - .12 * leg - .42 * mouth - .32 * lip - .42 * nose + .06 * w
    return c, np.clip(rough, .2, .95), glow[..., None] * TEAL + hot[..., None] * AMBER * .8, fr * furk * .5 + wr * .25
def strip(kind, u, v):
    """dodatki: wzór z współrzędnych u,v prostokąta w pasku atlasu"""
    z0 = u * 0; one = np.ones(u.shape + (3,)); nz = fbm(np.stack([u * 7, v * 5, z0 + len(kind) * 1.7], -1)); st = noise(np.stack([u * 34, v * 3, z0], -1)); e = np.abs(u - .5) * 2; em = one * 0; ht = st * .4; ro = z0 + .62
    if kind in ('blade', 'frill', 'brow'):
        base = mix(one * C['grzywa'], C['grzywa2'], sm(.1, .7, v + .15 * nz)); c = mix(base, C['kraw'], sm(.55, 1, e + .1 * nz) * sm(.12, .4, v) * .85 * (kind != 'frill'))
        rib = 1 - sm(.03, .1, np.abs(u - .5) * (1.2 - .5 * v)); br = np.abs(((v * 6 - e * 1.5) % 1) - .5) * 2
        gl = rib * sm(.08, .3, v) * (1 - sm(.8, .98, v)) * .85 + sm(.86, .96, br) * (1 - sm(.35, .75, e)) * sm(.2, .4, v) * .5; tip = sm(.8, .97, v + .04 * nz)
        if kind == 'frill': c = mix(base, C['turkus'] * .5, sm(.35, .95, v) * .7); gl = np.clip(gl + sm(.45, 1, v) * (.35 + .4 * sm(.4, .9, e)), 0, 1); tip = tip * 0
        if kind == 'brow': c = mix(one * C['kosc2'] * .32, C['kosc2'], sm(.3, 1, v + .2 * nz)) * (1 + .3 * noise(np.stack([v * 16, u * 2, z0], -1)))[..., None]; gl = gl * 0; tip = tip * 0; ro = ro * .7
        c = mix(c, C['kosc'] * .8, tip * .75) * (.55 + .45 * sm(0, .28, v))[..., None] * (1 + .18 * st)[..., None]; c = mix(c, C['turkus'] * .55, gl * .7); em = gl[..., None] * TEAL; ht = ht + (1 - e) * .5
    elif kind == 'toe':      # u obiega palec od spodu: opuszki u 0 i 1
        c = mix(one * C['lapa'], C['grzbiet'], .5 + nz) * (1 + .22 * st)[..., None]; pad = np.exp(-u ** 2 / .004) + np.exp(-(1 - u) ** 2 / .004); c = mix(c, C['warga'], pad * .8) * (.6 + .4 * sm(0, .4, v))[..., None]
    elif kind == 'ear':
        c = mix(one * C['grzbiet'], C['ucho'], (1 - sm(.3, .75, e)) * sm(.05, .3, v)) * (1 + .2 * st)[..., None]; c = mix(c, C['kraw'], sm(.75, .95, e) * .5); em = ((1 - sm(.02, .07, np.abs(e - .3))) * sm(.15, .4, v) * (1 - sm(.6, .85, v)) * .6)[..., None] * TEAL
    elif kind == 'eye':
        r = np.hypot(u - .5, v - .5) * 2; a = np.arctan2(v - .5, u - .5); dv = np.abs(v - .5) * 2; slit = np.abs(u - .5) * 2 / (.2 * np.sqrt(np.clip(1 - (dv / .74) ** 2, .003, 1))); pup = (1 - sm(.7, 1.05, slit)) * (dv < .74); iris = 1 - sm(.74, .82, r)
        c = mix(one * C['warga'] * .5, C['bursztyn'] * (.7 + .5 * noise(np.stack([a * 9, r * 3, z0], -1)))[..., None], iris); c = mix(c, C['kraw'], iris * sm(.45, .75, r) * .7); c = mix(c, one * .004, pup)
        em = (iris * (1 - pup) * (1 - .4 * sm(.4, .8, r)))[..., None] * np.array([1., .5, .06]); ro = z0 + .15; ht = z0
    elif kind == 'claw': c = mix(one * C['pazur'], C['kosc2'] * .7, sm(.55, 1, v)) * (1 + .15 * st)[..., None]; ro = z0 + .32
    elif kind == 'tooth': c = mix(one * C['kosc2'], C['kosc'], sm(.05, .5, v)); ro = z0 + .28; ht = ht * .3
    else: c = one * C['warga'] * (1 + .3 * nz)[..., None]
    return c, ro, em, ht
# ————————————————————————————— klipy: repertuar rodziny bez zmian —————————————————————————————
KIT = Mv.Kit(S)
