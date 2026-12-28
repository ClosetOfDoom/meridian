"""ROŚLINOŻERCA NEMEI – gatunek studia stworzeń: trąbiarz podszytu. Wysoki kłąb i opadający zad, krótka chwytna trąba, na czole hełm jak grzyb-parasol,
wzdłuż grzbietu półki hubek, nogi w jasne pręgi. Budowa: sh tools/assets/creature-build.sh herd_nemea"""
import math
import numpy as np
from creature_shape import V, X, F_, Z, sm, Anatomy, chain_w
import creature_parts as P, creature_moves as Mv
from creature_parts import unit, blade, cone, eye, tube, curve, hoof
from creature_paint import srgb, lin, noise, fbm, mix, seg, fur, cells, lock
NAME, RIG = 'herd_nemea', 'NemeaStadoRig'; FUR = True; MIDZ = (3.3, 4.6)
HS, HO, H0 = V(.8, .86, .8), V(0, 2.5, 4.9), V(0, 3.0, 4.38)
def h(x, f, z): return HO + (V(x, f, z) - H0) * HS
def hinv(p): return (p - HO) / HS + H0
AXIAL = {
 'Hips': (V(0, -1.65, 3.2), V(0, -1.0, 3.38)), 'Spine1': (V(0, -1.0, 3.38), V(0, -.2, 3.6)), 'Spine2': (V(0, -.2, 3.6), V(0, .55, 3.82)),
 'Chest': (V(0, .55, 3.82), V(0, 1.3, 3.98)), 'Neck1': (V(0, 1.3, 3.98), V(0, 1.92, 4.42)), 'Neck2': (V(0, 1.92, 4.42), HO),
 'Head': (HO, h(0, 4.9, 4.2)), 'Jaw': (h(0, 3.32, 4.2), h(0, 4.4, 3.95)),
 'ManeN': (V(0, 1.75, 5.1), V(0, 1.3, 5.6)), 'ManeS': (V(0, .8, 5.0), V(0, .3, 5.5)),
 'EarL': (h(.45, 3.05, 4.75), h(1.2, 2.75, 5.1)), 'EarR': (h(-.45, 3.05, 4.75), h(-1.2, 2.75, 5.1)),
}
TAIL = [V(0, -2.14, 3.1), V(0, -2.28, 2.98), V(0, -2.38, 2.82), V(0, -2.45, 2.64), V(0, -2.5, 2.45), V(0, -2.53, 2.26), V(0, -2.55, 2.06)]
FL = dict(top=V(.4, .8, 4.75), sh=V(.6, 1.28, 3.35), el=V(.68, .82, 2.48), wr=V(.62, 1.02, 1.34), ball=V(.62, 1.1, .3), tip=V(.62, 1.44, .1))
HL = dict(hip=V(.46, -1.58, 2.95), kn=V(.68, -.98, 2.1), hk=V(.6, -1.74, 1.3), ball=V(.6, -1.5, .3), tip=V(.6, -1.16, .1))
TORSO = [
 (V(0, .95, 3.55), V(0, -.45, 3.32), 1.04, .98, (X, .84), .35, 0), (V(0, .95, 4.55), V(0, -.35, 4.02), .56, .46, (X, .85), .5, 0),
 (V(0, -.4, 3.3), V(0, -1.45, 3.08), .95, .78, (X, .88), .35, 0), (V(0, -1.35, 3.1), V(0, -1.95, 3.0), .74, .5, None, .3, 0),
 (V(0, 1.5, 3.4), V(0, .5, 2.75), .56, .36, None, .3, 0), (V(.36, .85, 4.45), V(.6, 1.26, 3.42), .38, .5, (X, .7), .3, 1),
 (V(.62, .55, 3.35), V(.7, .86, 2.62), .4, .3, (X, .78), .18, 1), (V(.36, -1.2, 3.2), V(.58, -1.66, 2.85), .48, .54, (X, .8), .22, 1), (V(.46, -.85, 2.65), V(.64, -.96, 2.35), .28, .23, None, .24, 1),
]
FORE = [
 (FL['sh'], FL['el'], .45, .34, None, .16, 1), (V(.69, .86, 2.44), V(.67, .94, 1.95), .33, .25, None, .12, 1), (V(.67, .94, 1.95), FL['wr'], .25, .18, None, .12, 1),
 (V(.62, 1.05, 1.4), V(.62, 1.06, 1.26), .205, .19, None, .08, 1), (FL['wr'], V(.62, 1.07, .56), .165, .155, None, .08, 1), (V(.62, 1.05, .5), V(.62, 1.14, .3), .19, .205, None, .08, 1),
]
HIND = [
 (V(.48, -1.5, 2.9), V(.68, -1.02, 2.16), .57, .33, (X, .74), .2, 1), (V(.46, -1.82, 2.88), V(.65, -1.34, 1.94), .42, .23, (X, .74), .28, 1),
 (V(.68, -1.02, 2.1), V(.64, -1.38, 1.7), .31, .24, None, .12, 1), (V(.64, -1.38, 1.7), HL['hk'], .24, .165, None, .12, 1),
 (HL['hk'], V(.6, -1.58, .56), .178, .155, None, .09, 1), (V(.6, -1.58, .5), V(.6, -1.46, .3), .19, .205, None, .08, 1),
]
NECK = [(V(0, 1.1, 3.95), V(0, 2.42, 4.8), .8, .5, (X, .82), .4, 0), (V(0, 1.4, 3.6), V(0, 2.42, 4.45), .5, .32, None, .3, 0), (V(0, .95, 4.7), V(0, 2.3, 5.1), .42, .3, (X, .8), .35, 0)]
HEAD = [
 (h(0, 3.05, 4.5), h(0, 3.6, 4.52), .48, .42, (X, .94), .25, 0), (h(0, 3.72, 4.42), h(0, 4.38, 4.26), .36, .27, (X, .86), .2, 0),
 (h(0, 3.62, 4.84), h(0, 4.45, 4.52), .15, .12, (X, 1.3), .16, 0), (h(.34, 3.2, 4.2), h(.28, 3.78, 4.08), .3, .2, (X, .75), .15, 1),
 (h(.42, 3.45, 4.8), h(.3, 4.0, 4.68), .13, .1, None, .1, 1),
 (h(0, 4.38, 4.34), h(0, 4.8, 3.98), .255, .2, None, .16, 0), (h(0, 4.8, 3.98), h(0, 4.95, 3.55), .2, .16, None, .12, 0), (h(0, 4.95, 3.55), h(0, 5.0, 3.38), .16, .185, None, .06, 0),
]
JD = .13
JAW = [(h(.23, 3.36, 4.0 + JD * .4), h(.13, 4.22, 3.8 + JD), .125, .1, None, .1, 1), (h(0, 3.36, 3.9 + JD * .4), h(0, 4.22, 3.74 + JD), .19, .13, None, .12, 0), (h(0, 4.24, 3.76 + JD), h(0, 4.36, 3.82 + JD), .13, .1, None, .07, 0)]
EYE = (h(.45, 3.78, 4.56), .102); LID = (h(.54, 3.6, 4.77), h(.42, 4.02, 4.71), .062, .05)
TAILP = [(TAIL[i], TAIL[i + 1], .15 - .014 * i, .15 - .014 * (i + 1), None, .02, 0) for i in range(6)]
hz = lambda f, z: tuple(h(0, f, z)[1:])
ST = [(-2.12, 3.05, 8), (-1.94, 3.04, 0), (-1.72, 3.03, 0), (-1.48, 3.05, 0), (-1.22, 3.09, 0), (-.96, 3.14, 0), (-.68, 3.2, 0), (-.38, 3.27, 0), (-.08, 3.33, 0), (.2, 3.4, 0),
      (.44, 3.46, 0), (.7, 3.53, 2), (.96, 3.62, 6), (1.2, 3.76, 14), (1.42, 3.93, 24), (1.63, 4.1, 31), (1.84, 4.28, 34), (2.04, 4.46, 33), (2.24, 4.64, 28)] + \
     [(*hz(f, z), t) for f, z, t in [(2.98, 4.4, 14), (3.18, 4.44, 6), (3.37, 4.46, 0), (3.55, 4.46, -3), (3.73, 4.44, -6), (3.9, 4.41, -9), (4.07, 4.37, -13), (4.23, 4.31, -18), (4.38, 4.24, -25), (4.52, 4.15, -33), (4.66, 4.04, -43), (4.79, 3.88, -55), (4.87, 3.73, -64), (4.93, 3.57, -72)]]
_c, _a, _u = h(0, 5.0, 3.36), V(0, .2, -.98), V(0, .98, .2); NT = [_c + _u * k + _a * (.12 - 2.5 * k * k) for k in (.11, .04, -.04, -.11)]; NM = [_c + _u * k + _a * .1 for k in (.11, .04, -.04, -.11)]
S = Anatomy(AXIAL, TAIL, FL, HL, SHIFT=-.05, horns=True, HORNS=(h(.05, 3.3, 4.9), h(.05, 3.3, 6.0)), TORSO=TORSO, FORE=FORE, HIND=HIND, NECK=NECK, HEAD=HEAD, JAW=JAW, LID=LID, TAILP=TAILP, EYE=EYE, ST=ST, HEAD_FROM=19,
            FP=(10, 14, 6, 9), HP=(1, 5, 6, 9), TOE=.105, CAST=1.9, LEGCAST=.76, HEAD_K=.26, MOUTH=(hz(3.5, 0)[0], .36), SPINE_WD=.4, NECK2=(.18, .2), RINGW=14,
            LEGW=dict(fore=(.26, .18, .12), hind=(.28, .18, .12)), TAILW=(.18, .11, .11, .11, .11, .11), TAIL0=V(0, -1.5, 3.1),
            TRUNKW=dict(f=(-2.4, 2.1), sc=(.8, .3, .88, .1, .45), ua=(.95, .36, .8, .2, .58), th=(.97, .45, 1.0, .14, .54, 2.8, 3.5), sh=(.16, .7, .35)),
            NOSE=[tuple(q[1:]) for q in NT], NOSE_M=(.08, [q[1] for q in NM], [q[2] for q in NM]),
            FEND=V(.62, 1.2, .18), HEND=V(.6, -1.4, .18),
            FSTAT=[(0, .9), (1, .14), (1, .34), (1, .56), (1, .78), (1, .94), (2, .08), (2, .32), (2, .6), (2, .82), (2, .96)],
            HSTAT=[(0, .8), (0, .93), (1, .05), (1, .2), (1, .4), (1, .6), (1, .8), (1, .94), (2, .08), (2, .24), (2, .44), (2, .64), (2, .84), (2, .97)],
            JST=[hz(q[0], q[1] + JD * min(1, .4 + (q[0] - 3.22) * .5)) for q in [(3.22, 4.0), (3.36, 3.98), (3.5, 3.96), (3.64, 3.93), (3.78, 3.9), (3.92, 3.87), (4.05, 3.84), (4.17, 3.82), (4.28, 3.81), (4.38, 3.82)]],
            SPINE=[('Hips', -1.0), ('Spine1', -.2), ('Spine2', .55), ('Chest', 1.3), ('Neck1', 1.92), ('Neck2', 2.42), ('Head', 9)])
# ————————————————————————————— dodatki —————————————————————————————
S.STRIP = .3
S.RECT = dict(cap=(.005, .005, .2, .115), shelf=(.215, .005, .15, .115), ear=(.375, .005, .12, .115), eye=(.505, .005, .115, .115), hoof=(.63, .005, .15, .115), sole=(.79, .005, .06, .115), moss=(.86, .005, .135, .115),
              fur0=(.005, .128, .32, .166), fur1=(.34, .128, .32, .166), fur2=(.675, .128, .32, .166))
FIELD = lambda p: S.body_sdf(p, carve=False)
def coat_rule(k=1., thin=1.):
    """grzywa od potylicy po kłąb, podgardle i kita ogona; reszta skóry ma krótki włos z tekstury"""
    def rule(p, n):
        x, f, z = p.T; tail = 1 - sm(-2.3, -2.14, f); crest = sm(.55, .85, n[:, 2]) * sm(.5, .9, f) * (1 - sm(2.45, 2.75, f)) * (1 - sm(.16, .3, np.abs(x))); throat = sm(1.45, 1.75, f) * (1 - sm(2.6, 2.9, f)) * sm(.45, .75, -n[:, 2]); rump = np.exp(-(((f + 1.95) / .3) ** 2 + ((z - 2.7) / .5) ** 2))
        g = np.maximum.reduce([tail, crest, throat, rump]); r = np.where((g > .45) & (x > .01), .135 * thin, 0); L = .28 + .4 * tail + .34 * crest + .36 * throat + .1 * rump
        d = np.stack([.12 + 0 * x, -.35 + 0 * x, -1 + 0 * x], 1); d[tail > .5] = [0, -.25, -1]; d[crest > .45] = [.25, -1, .1]
        return dict(r=r, L=L * k, W=(.24 + .06 * tail) * (1 + .3 * (thin - 1)), d=d, lift=.22 + .55 * crest, sag=.22 + .1 * crest, cup=.3)
    return rule
FAN = lambda u: np.interp(u, [0, .2, .5, .8, 1], [.45, .8, 1., .85, .35])
def shelf(Q, p, n, d, L, W, w, lod):
    """hubka: wachlarz wyrastający ze skóry, gruba nasada, brzeg wywinięty"""
    blade(Q, p - n * .08, d, unit(Z - d * d[2]), L, W, w, (3, 2, 2)[lod], bend=.18, thick=.2, kind='shelf', wide=FAN, cup=-.18)
def accessories(lod, skin):
    H, C = P.Parts(S.RECT), P.Parts(S.RECT); hd = {'Head': 1.}; hn = {'HornL': .5, 'HornR': .5}
    pal = lambda p, n: body(p, n, np.ones(len(p)), 0)[0] * 1.25
    if lod < 2: P.coat(H, S, skin, coat_rule((1, 1.2)[lod], (1, 2.)[lod]), pal, 5, (30000, 9000)[lod], (2, 1)[lod], field=FIELD)
    # hełm: spłaszczony z boków kapelusz grzyba, wysoki nad czołem, zachodzi na kark
    n = (9, 6, 4)[lod]; M = curve([h(0, 4.16, 4.56), h(0, 3.95, 4.9), h(0, 3.6, 5.28), h(0, 3.1, 5.52), h(0, 2.55, 5.5), h(0, 2.1, 5.22)], n); tube(C, M, list(np.interp(np.linspace(0, 1, n), [0, .15, .4, .65, .88, 1], [.1, .28, .42, .43, .23, .0])), hn, 'cap', (12, 7, 5)[lod], (X, .34))
    # hubki parami na barkach i grzbiecie, największe na kłębie
    rows = [(1.25, 30, .56, .72), (.72, 36, .78, .98), (.2, 40, .7, .88), (-.32, 38, .6, .76), (-.82, 40, .48, .64), (-1.3, 38, .36, .5)]
    for i, (f, th, L, W) in enumerate(rows):
        if lod == 2 and i % 2 == 0: continue
        p, nn = S.surface(f, th); shelf(H, p, nn, unit(V(.95, -.32, .22)), L, W * (1, 1, 1.4)[lod], S.spine_w(f), lod)
        if lod == 0 and i < 5: p, nn = S.surface(f - .24, th + 17); shelf(H, p, nn, unit(V(1, -.2, .05)), L * .62, W * .66, S.spine_w(f), 1)
    # uszy: duże, okrągłe, odstające jak liście
    blade(H, h(.42, 3.08, 4.7), V(.92, -.38, .3), V(.25, .9, .25), .82, .62, {'EarL': .85, 'Head': .15}, (5, 3, 2)[lod], bend=-.1, thick=.05, kind='ear', cup=.35, wide=lambda u: np.interp(u, [0, .15, .45, .75, 1], [.4, .82, 1, .78, 0]))
    if lod < 2: eye(H, S.EYE[0] + V(-.012, .0, 0), S.EYE[1] * 1.04, V(.92, .36, .1), hd, (10, 7)[lod], (3, 2)[lod])
    for b_, t, wi, wo in ((FL['ball'], FL['tip'], 'ToeIn_L', 'ToeOut_L'), (HL['ball'], HL['tip'], 'ToeHIn_L', 'ToeHOut_L')):
        if lod == 2: hoof(H, V(b_[0], b_[1], .28), V(t[0], t[1] - .1, 0), .27, {wi: .5, wo: .5}, 0, 4); continue
        for sd, w in ((-1, wi), (1, wo)): hoof(H, V(b_[0] + sd * .098, b_[1] + .01, .29), V(b_[0] + sd * .12, t[1] - .12, 0), .178, {w: 1.}, sd * .035, (8, 5)[lod])
    return H, C
# ————————————————————————————— malowanie —————————————————————————————
C = {k: lin(srgb(v)) for k, v in dict(kaszt='#6d3a30', ciemny='#2c1c22', bok='#8a4a34', prega='#ecd9b4', brzuch='#b98a5e', pysk='#3a2a30', trab='#6b5256', warga='#1e1418', paszcza='#7c3644', jezyk='#b05a68', kapel='#96402c', kapel2='#cf8a42', spod='#f0dcb0', hubka='#c9743a', hubka2='#f3d79a', mech='#4c6b34',
     ucho='#b8705a', kopyto='#262024', oko='#1a1012').items()}
BIO = np.array([.1, 1., .72])
BASE = C['kaszt']
def body(p, n, ao, tag):
    x, f, z = p[..., 0], p[..., 1], p[..., 2]; w = fbm(p * 1.3); w2 = fbm(p * 3.6 + 5); up = n[..., 2]; q = hinv(p); hd = sm(2.35, 2.7, f)
    lo = np.interp(f, [-2.3, -1.5, .3, 1.3, 2.3], [2.2, 2.1, 2.3, 2.8, 4.2]); hi = np.interp(f, [-2.3, -1.5, .3, 1.3, 2.3], [3.5, 3.85, 4.4, 5.05, 5.4]); a = np.clip((z - lo) / (hi - lo), -1.5, 1.2)
    c = mix(np.broadcast_to(C['bok'], p.shape), C['kaszt'], sm(.3, .7, a + .2 * w)); c = mix(c, C['ciemny'], sm(.72, 1.0, a + .16 * w) * .85); c = mix(c, C['brzuch'], (1 - sm(.05, .32, a + .1 * w)) * sm(2.1, 2.5, z) * .8)
    # pręgi: zad i nogi jak u okapi, ku środkowi boku rozpływają się w cętki
    leg = 1 - sm(1.95, 2.5, z + .1 * w); c = mix(c, C['ciemny'], leg * .92); rump = 1 - sm(-1.45, -.85, f + .15 * w); fore = np.exp(-((f - .95) / .5) ** 2) * (1 - sm(2.6, 3.1, z)); zone = np.clip(np.maximum(rump * (1 - sm(3.0, 3.5, z)), np.maximum(leg, fore)), 0, 1) * sm(.62, .8, z)
    s1 = np.sin((z * 1.0 + .22 * f + .13 * w2 + .1 * np.abs(x)) * 17.); st = sm(.12, .42, s1 + .3 * w2) * zone; c = mix(c, C['prega'], st * .92); c = mix(c, C['prega'], (1 - sm(.62, .78, z)) * sm(.42, .5, z) * .8)
    # plamki światła wzdłuż boku i karku
    d = cells(p * np.array([1.2, 2.2, 2.2]) + 1.7); line = np.exp(-((a - .62 - .06 * np.sin(f * 3)) / .12) ** 2) * sm(-1.6, -1.2, f) * (1 - sm(2.0, 2.4, f)); dot = (1 - sm(.17, .24, d)) * sm(.3, .5, line); glow = dot * .55
    rough = .74 + .06 * w; mouth = 0 * x; lip = 0 * x; nose = 0 * x
    if tag == 1:
        c = mix(c, C['kaszt'], hd); c = mix(c, C['ciemny'], hd * sm(4.55, 4.8, q[..., 2]) * .7); tr = sm(4.0, 4.5, q[..., 1] + .1 * w2 + .25 * (4.3 - q[..., 2])); c = mix(c, C['pysk'], hd * sm(3.6, 4.0, q[..., 1]) * .8); c = mix(c, C['trab'], tr * .9)
        ring = np.sin((q[..., 1] * .35 - q[..., 2]) * 46); c = c * (1 - .28 * tr * sm(.3, .9, ring))[..., None]; e = np.linalg.norm(p - S.EYE[0], axis=-1); c = mix(c, C['prega'], (1 - sm(.17, .3, e + .04 * w2)) * .8); c = mix(c, C['warga'], 1 - sm(.11, .16, e))
        ck = 1 - sm(.1, .3, seg(q + .05 * w2[..., None], V(.5, 3.75, 4.3), V(.55, 3.2, 4.15))); c = mix(c, C['prega'], hd * ck * .75); nose = 1 - sm(3.33, 3.45, q[..., 2]); c = mix(c, C['paszcza'], nose * .7)
        mouth = sm(3.45, 3.65, q[..., 1]) * (1 - sm(-.76, -.5, up)) * (1 - sm(3.98, 4.08, q[..., 2])) * (1 - sm(4.3, 4.42, q[..., 1])) * (1 - sm(.2, .3, q[..., 0])); lip = sm(3.6, 3.8, q[..., 1]) * (1 - sm(3.95, 4.05, q[..., 2])) * (1 - mouth) * (1 - tr)
    if tag == 2: c = mix(np.broadcast_to(C['kaszt'], p.shape), C['prega'], sm(3.9, 4.15, q[..., 1]) * .8); mouth = sm(.4, .66, up); lip = sm(.08, .32, up) * (1 - mouth)
    c = mix(c, C['warga'], lip * .75); c = mix(c, C['paszcza'], mouth)
    if tag == 2: c = mix(c, C['jezyk'], mouth * (1 - sm(.06, .11, x)))
    c = mix(c, BIO * .8, dot * .8); frr = fur(p * 1.3, n); k = (1 - mouth) * (1 - nose); c = c * (1 + .18 * frr * k + .14 * w2)[..., None] * (.45 + .55 * ao ** 1.1)[..., None]
    return c, np.clip(rough - .38 * mouth - .28 * lip - .2 * nose, .2, .95), glow[..., None] * BIO, frr * k * .5 + w2 * .2
def strip(kind, u, v):
    z0 = u * 0; one = np.ones(u.shape + (3,)); nz = fbm(np.stack([u * 7, v * 5, z0 + len(kind) * 1.7], -1)); st = noise(np.stack([u * 34, v * 3, z0], -1)); e = np.abs(u - .5) * 2; em = one * 0; ht = st * .4; ro = z0 + .6
    if kind[:3] == 'fur': return lock(kind, u, v)
    if kind == 'cap':      # kapelusz: czerwień ku złotu, jasne łatki, świecąca krawędź z tyłu
        d = cells(np.stack([u * 9, v * 5, z0], -1)); w_ = 1 - sm(.24, .34, d + .06 * nz); c = mix(one * C['kapel'] * .7, C['kapel'], sm(0, .35, v)); c = mix(c, C['kapel2'], sm(.55, 1, v + .2 * nz) * .8); c = mix(c, C['spod'], w_ * sm(.12, .3, v) * .9) * (1 + .12 * st)[..., None]; em = (w_ * sm(.3, .7, v) * .16)[..., None] * BIO; ht = w_ * .8 + st * .1; ro = z0 + .42
    elif kind == 'shelf':  # hubka: pierścienie przyrostu, jasny świecący brzeg
        r = sm(.3, .9, np.sin(v * 24 + 2 * nz)); c = mix(one * C['ciemny'], C['hubka'], sm(.0, .35, v + .15 * nz)); c = mix(c, C['hubka2'], sm(.62, .95, np.maximum(v, e * .85)) * .9) * (1 - .22 * r)[..., None]; c = mix(c, C['mech'], sm(.1, .4, nz) * (1 - sm(.2, .5, v)) * .7); em = (sm(.72, .97, np.maximum(v, e * .8)) * .3)[..., None] * BIO; ht = r * .6 + st * .2; ro = z0 + .7
    elif kind == 'ear': c = mix(one * C['kaszt'], C['ucho'], (1 - sm(.35, .75, e)) * sm(.05, .3, v)); vn = 1 - sm(.0, .12, np.abs(np.sin(u * 9 + v * 3))); c = mix(c, C['prega'], sm(.8, .95, np.maximum(e, v)) * .8) * (1 - .25 * vn + .14 * st)[..., None]
    elif kind == 'eye':
        r = np.hypot(u - .5, v - .5) * 2; pup = 1 - sm(.0, 1.0, np.hypot((u - .5) / .3, (v - .5) / .13) ** 4); c = mix(one * C['oko'], C['kapel2'] * .5, (1 - sm(.4, .85, r)) * .7); c = mix(c, one * .004, pup); em = ((1 - sm(.05, .09, np.hypot(u - .42, v - .62))))[..., None] * np.array([.5, .5, .5]); ro = z0 + .12; ht = z0
    elif kind == 'hoof': c = mix(one * C['ciemny'], C['kopyto'], sm(.2, .45, v)) * (1 + .2 * noise(np.stack([v * 24, u * 3, z0], -1)))[..., None]; c = mix(c, C['brzuch'] * .6, sm(.7, .95, v) * .5); ro = z0 + .42
    else: c = one * C['mech'] * (1 + .3 * nz)[..., None]
    return c, ro, em, ht
# ————————————————————————————— klipy —————————————————————————————
GUARD = dict(hz=-.08, hp=0, np=-6, dp=-14, tp=0, tc=0, FLf=.08, FRf=-.1, HLf=-.14, HRf=.1, ea=.1, mn=.05)
KIT = Mv.Kit(S, GUARD, k=.85, gain={**{a + 'z': .75 for a in Mv.FEET}}, FLOOR=.295, LIE=(-.5, 0), SHUT=6)
low = dict(hz=-.6, hf=-.05, hp=-13, sp=-12, FLf=.5, FRf=-.1, HLf=-.1, HRf=.16, FLx=.14, FRx=.16)
KIT.CLIPS = Mv.Grazer(KIT, .55, dict(walk=3.6, trot=5.0, run=8.4), lift=(.42, .34), bound=.12, EAT={**low, 'np': -58, 'dp': -48}, DRINK={**low, 'hz': -.72, 'np': -62, 'dp': -40}, HEADUP=dict(np=9, dp=2),
                      REST=dict(hz=-1.72, hf=0, hp=-3, sp=-3, np=-8, dp=-12, dy=8, FLf=-.4, FRf=-.25, FLz=-.08, FRz=-.08, FLp=80, FRp=80, FLt=74, FRt=74, HLf=.6, HRf=.7, HLz=-.06, HRz=-.06, HLp=-55, HRp=-55, HLx=.22, HRx=.28, FLx=.08, FRx=.08))
