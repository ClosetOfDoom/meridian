"""DRAPIEŻNIK ZIELONEJ – gatunek studia stworzeń: brzozowy wilczur. Smukły biegacz na długich nogach: głęboka pierś, podkasany brzuch, długi wąski pysk,
wysokie uszy z pędzelkami, kryza i kita z futra, maska z brzozowej kory i rząd cierni na kłębie. Ta sama kula trafień co drapieżnik Nemei. Budowa: sh tools/assets/creature-build.sh predator_zielona"""
import math
import numpy as np
from creature_shape import V, X, F_, Z, sm, Anatomy, chain_w
import creature_parts as P, creature_moves as Mv
from creature_parts import unit, blade, cone, toe, eye, tube, curve
from creature_paint import srgb, lin, noise, fbm, mix, seg, fur, cells, lock
NAME, RIG = 'predator_zielona', 'WilczurRig'; FUR = True; MIDZ = (3.6, 4.6)
HS, HO, H0 = V(.8, 1.08, .84), V(0, 2.72, 4.92), V(0, 3.0, 4.38)
def h(x, f, z): return HO + (V(x, f, z) - H0) * HS
def hinv(p): return (p - HO) / HS + H0
AXIAL = {
 'Hips': (V(0, -1.6, 3.95), V(0, -.85, 3.98)), 'Spine1': (V(0, -.85, 3.98), V(0, -.08, 4.0)), 'Spine2': (V(0, -.08, 4.0), V(0, .68, 4.02)),
 'Chest': (V(0, .68, 4.02), V(0, 1.5, 4.08)), 'Neck1': (V(0, 1.5, 4.08), V(0, 2.12, 4.48)), 'Neck2': (V(0, 2.12, 4.48), HO),
 'Head': (HO, h(0, 4.9, 4.3)), 'Jaw': (h(0, 3.32, 4.2), h(0, 4.75, 3.95)),
 'ManeN': (V(0, 2.1, 5.1), V(0, 1.6, 5.6)), 'ManeS': (V(0, 1.1, 4.9), V(0, .6, 5.4)),
 'EarL': (h(.36, 3.12, 5.0), h(.62, 2.95, 5.9)), 'EarR': (h(-.36, 3.12, 5.0), h(-.62, 2.95, 5.9)),
}
TAIL = [V(0, -2.1, 3.9), V(0, -2.55, 3.72), V(0, -3.0, 3.42), V(0, -3.45, 3.08), V(0, -3.92, 2.8), V(0, -4.4, 2.62), V(0, -4.88, 2.56)]
FL = dict(top=V(.36, .88, 4.75), sh=V(.52, 1.46, 3.42), el=V(.6, .88, 2.5), wr=V(.55, 1.12, 1.04), ball=V(.57, 1.36, .24), tip=V(.57, 1.82, .12))
HL = dict(hip=V(.44, -1.6, 3.6), kn=V(.65, -.92, 2.42), hk=V(.55, -1.96, 1.42), ball=V(.55, -1.62, .24), tip=V(.55, -1.16, .12))
TORSO = [
 (V(0, 1.0, 3.58), V(0, -.3, 3.78), 1.0, .72, (X, .74), .3, 0), (V(0, 1.2, 4.5), V(0, 0, 4.36), .34, .27, None, .35, 0),
 (V(0, -.25, 3.92), V(0, -1.4, 3.92), .56, .52, (X, .88), .35, 0), (V(0, -1.3, 3.92), V(0, -2.0, 3.82), .54, .36, None, .3, 0),
 (V(0, 1.6, 3.4), V(0, .55, 2.86), .46, .3, None, .35, 0),
 (V(.34, .9, 4.52), V(.54, 1.36, 3.5), .29, .44, (X, .7), .3, 1), (V(.54, .56, 3.75), V(.61, .86, 2.75), .35, .26, (X, .72), .16, 1),
 (V(.56, 1.4, 3.75), V(.62, 1.18, 3.0), .27, .21, None, .14, 1), (V(.24, 1.68, 3.3), V(.5, 1.32, 2.9), .33, .26, None, .2, 1),
 (V(.34, .15, 4.3), V(.34, -1.2, 4.24), .17, .18, None, .28, 1), (V(.34, -1.2, 4.05), V(.5, -1.72, 3.5), .37, .47, (X, .78), .2, 1),
 (V(.42, -.75, 3.5), V(.58, -.92, 2.9), .23, .19, None, .28, 1),
]
FORE = [
 (FL['sh'], FL['el'], .37, .28, None, .15, 1), (V(.62, .76, 2.6), V(.62, .82, 2.44), .17, .14, None, .1, 1),
 (V(.61, .94, 2.44), V(.59, 1.0, 1.9), .285, .225, None, .12, 1), (V(.59, 1.0, 1.9), FL['wr'], .225, .155, None, .12, 1),
 (FL['wr'], V(.57, 1.26, .42), .185, .205, None, .1, 1), (V(.57, 1.22, .27), V(.57, 1.5, .26), .28, .34, (Z, .64), .15, 1),
]
HIND = [
 (V(.46, -1.52, 3.52), V(.65, -.96, 2.54), .53, .28, (X, .68), .2, 1), (V(.42, -1.94, 3.5), V(.62, -1.36, 2.2), .37, .17, (X, .7), .28, 1),
 (V(.66, -.82, 2.48), V(.66, -.84, 2.38), .17, .15, None, .1, 1), (V(.65, -.98, 2.4), V(.61, -1.42, 1.94), .29, .23, None, .12, 1),
 (V(.61, -1.42, 1.94), HL['hk'], .22, .135, None, .1, 1), (V(.6, -1.66, 2.2), V(.55, -2.07, 1.5), .13, .115, None, .1, 1),
 (HL['hk'], V(.55, -1.72, .42), .155, .175, None, .1, 1), (V(.55, -1.72, .27), V(.55, -1.48, .26), .255, .315, (Z, .66), .15, 1),
]
NECK = [
 (V(0, 1.35, 3.95), V(0, 2.65, 4.86), .76, .46, (X, .82), .35, 0), (V(0, 1.6, 3.5), V(0, 2.7, 4.56), .42, .3, None, .3, 0),
 (V(0, 1.25, 4.5), V(0, 2.7, 5.14), .32, .27, None, .3, 0),
]
HEAD = [
 (h(0, 3.12, 4.58), h(0, 3.65, 4.6), .47, .38, None, .28, 0), (h(0, 3.8, 4.42), h(0, 4.62, 4.26), .3, .2, (X, 1.02), .2, 0),
 (h(0, 3.65, 4.84), h(0, 4.78, 4.48), .14, .09, (X, 1.3), .14, 0), (h(.44, 3.2, 4.3), h(.36, 3.78, 4.18), .33, .2, (X, .8), .15, 1),
 (h(.44, 3.3, 4.62), h(.34, 3.95, 4.44), .16, .1, None, .13, 1), (h(.4, 3.52, 4.9), h(.18, 4.1, 4.72), .125, .1, None, .11, 1),
 (h(.17, 4.4, 4.2), h(.15, 4.74, 4.16), .165, .14, None, .09, 1), (h(0, 4.86, 4.44), h(0, 4.92, 4.36), .115, .09, (X, 1.3), .05, 0),
]
JAW = [(h(.27, 3.36, 4.04), h(.13, 4.48, 3.88), .135, .1, None, .12, 1), (h(0, 3.36, 3.95), h(0, 4.5, 3.8), .2, .13, None, .14, 0), (h(0, 4.5, 3.82), h(0, 4.62, 3.88), .14, .11, None, .08, 0)]
EYE = (h(.325, 3.95, 4.57), .108); LID = (h(.47, 3.76, 4.71), h(.24, 4.14, 4.6), .085, .07)
TAILP = [(TAIL[i], TAIL[i + 1], (.2, .27, .33, .34, .29, .19)[i], (.27, .33, .34, .29, .19, .09)[i], None, .05, 0) for i in range(6)]
NST = [(3.0, 4.36, 14), (3.18, 4.46, 6), (3.36, 4.52, 0), (3.53, 4.54, 0), (3.69, 4.54, 0), (3.83, 4.52, -2), (3.97, 4.49, -5), (4.11, 4.45, -8), (4.26, 4.4, -10), (4.42, 4.35, -11), (4.58, 4.32, -12), (4.73, 4.29, -12), (4.86, 4.28, -12)]
hz = lambda f, z: tuple(h(0, f, z)[1:])
ST = [(-2.2, 3.88, 8), (-1.98, 3.87, 0), (-1.74, 3.86, 0), (-1.48, 3.87, 0), (-1.22, 3.88, 0), (-.96, 3.9, 0), (-.7, 3.9, 0), (-.42, 3.89, 0), (-.14, 3.86, 0), (.14, 3.83, 0),
      (.42, 3.78, 0), (.7, 3.75, 0), (.98, 3.76, 2), (1.25, 3.82, 8), (1.52, 3.95, 18), (1.78, 4.14, 28), (2.02, 4.34, 34), (2.24, 4.53, 34), (2.46, 4.72, 28)] + [(*hz(f, z), t) for f, z, t in NST]
S = Anatomy(AXIAL, TAIL, FL, HL, SHIFT=-.2, TORSO=TORSO, FORE=FORE, HIND=HIND, NECK=NECK, HEAD=HEAD, JAW=JAW, LID=LID, TAILP=TAILP, EYE=EYE, ST=ST, HEAD_FROM=19,
            FP=(10, 14, 6, 9), HP=(1, 5, 6, 9), TOE=.115, CAST=1.8, LEGCAST=.72, HEAD_K=.26, MOUTH=(hz(3.42, 0)[0], .45), SPINE_WD=.4, NECK2=(.18, .2),
            LEGW=dict(fore=(.24, .18, .1), hind=(.26, .18, .1)), TAILW=(.26, .22, .22, .22, .22, .22), TAIL0=V(0, -1.4, 3.9),
            TRUNKW=dict(f=(-2.6, 2.2), sc=(.8, .26, .74, .09, .4), ua=(.95, .3, .7, .16, .5), th=(.97, .38, .9, .12, .46, 3.6, 4.2), sh=(.12, .66, .35)),
            NOSE=[hz(5.04, 4.42), hz(5.06, 4.34), hz(5.04, 4.26), hz(4.97, 4.17)], NOSE_M=(.085, hz(4.98, 0)[0], [hz(0, z)[1] for z in (4.42, 4.34, 4.26, 4.17)]), FEND=V(.57, 1.7, .2), HEND=V(.55, -1.3, .2),
            FSTAT=[(1, .16), (1, .36), (1, .56), (1, .78), (1, .94), (2, .08), (2, .45), (2, .85), (3, .35), (3, .72), (3, 1.05)],
            HSTAT=[(0, .78), (0, .92), (1, .05), (1, .2), (1, .4), (1, .6), (1, .8), (1, .95), (2, .1), (2, .4), (2, .72), (3, .02), (3, .5), (3, .95)],
            JST=[hz(*q) for q in [(3.18, 4.0), (3.35, 3.98), (3.52, 3.97), (3.71, 3.95), (3.91, 3.93), (4.11, 3.91), (4.29, 3.89), (4.45, 3.88), (4.58, 3.88), (4.68, 3.89)]],
            SPINE=[('Hips', -.85), ('Spine1', -.08), ('Spine2', .68), ('Chest', 1.52), ('Neck1', 2.14), ('Neck2', 2.74), ('Head', 9)])
# ————————————————————————————— dodatki —————————————————————————————
S.STRIP = .3
S.RECT = dict(bark=(.005, .005, .15, .115), toe=(.165, .005, .14, .115), ear=(.315, .005, .115, .115), eye=(.44, .005, .115, .115), claw=(.565, .005, .06, .115), tooth=(.635, .005, .07, .115), thorn=(.715, .005, .1, .115), sole=(.825, .005, .17, .115),
              fur0=(.005, .128, .32, .166), fur1=(.34, .128, .32, .166), fur2=(.675, .128, .32, .166))
FIELD = lambda p: S.body_sdf(p, carve=False)
def mane_w(f):
    b = S.spine_w(f); k = .6 * float(sm(.2, 1.1, f)); m = float(sm(1.4, 2.0, f)); w = {a: v * (1 - k) for a, v in b.items()}; w['ManeN'] = k * m; w['ManeS'] = k * (1 - m); return w
def coat_rule(k=1., thin=1.):
    """kryza wokół szyi, pas grzbietu, portki i puszysta kita; boki i nogi krótkowłose, żeby zostały widoczne mięśnie"""
    def rule(p, n):
        x, f, z = p.T; hd = sm(2.62, 2.86, f); tail = 1 - sm(-2.3, -2.05, f); ruff = sm(1.15, 1.7, f) * (1 - sm(2.7, 2.95, f)) * sm(2.3, 2.8, z); back = sm(.6, .88, n[:, 2]) * (1 - hd) * sm(-2.1, -1.7, f); chest = np.exp(-(((f - 1.5) / .45) ** 2 + ((z - 3.2) / .55) ** 2)) * sm(-.2, .3, n[:, 1]); rump = np.exp(-(((f + 1.95) / .34) ** 2 + ((z - 3.35) / .55) ** 2)); elb = np.exp(-(((f - .7) / .25) ** 2 + ((z - 2.7) / .35) ** 2))
        g = np.maximum.reduce([tail, ruff, back * .9, chest, rump, elb]); L = .32 + .42 * tail + .5 * ruff + .14 * back + .26 * chest + .16 * rump
        d = np.stack([.12 + .25 * ruff, -1 + .3 * ruff, -.3 - .5 * ruff * (n[:, 2] < .4) - .9 * chest], 1); d[tail > .5] = [0, -1, -.35]
        return dict(r=np.where((g > .42) & (x > .012), (.18 + .05 * ruff + .02 * tail) * thin, 0), L=L * k, W=(.27 + .13 * ruff + .07 * tail) * (1 + .3 * (thin - 1)), d=d, lift=.26 + .3 * ruff + .24 * tail, sag=.16 + .1 * chest, cup=.32)
    return rule
def accessories(lod, skin):
    H, C = P.Parts(S.RECT), P.Parts(S.RECT); hd, jw = {'Head': 1.}, {'Jaw': 1.}
    pal = lambda p, n: body(p, n, np.ones(len(p)), 0)[0] * 1.3
    if lod < 2: P.coat(H, S, skin, coat_rule((1, 1.25)[lod], (1, 1.8)[lod]), pal, 5, (26000, 9000)[lod], (2, 1)[lod], field=FIELD)
    else: P.coat(H, S, skin, coat_rule(1.4, 3.2), pal, 5, 4000, 1, field=FIELD)
    # ciernie: rząd zakrzywionych kolców od karku po krzyż, najwyższe nad łopatkami
    for i, (f, L) in enumerate([(2.2, .5), (1.75, .78), (1.28, 1.02), (.8, .92), (.34, .7), (-.1, .5), (-.55, .36)]):
        if lod == 2 and i % 2 == 0: continue
        p, n = S.surface(f, 0); p = p.copy(); p[0] = 0; sx = .1 * (-1) ** i; m = (6, 4, 3)[lod]; T = curve([p - V(0, 0, .1), p + V(sx * .5, -.12, .45) * L, p + V(sx, -.62, .92) * L], m); tube(C, T, list(np.interp(np.linspace(0, 1, m), [0, .3, 1], [.14, .1, 0]) * (.7 + .5 * L)), mane_w(f), 'thorn', (6, 5, 4)[lod], (X, .7))
    # maska z kory: płat czołowy, brwi i policzek, odstają na brzegach
    blade(C, h(0, 4.42, 4.6), V(0, -1, .27), V(0, .25, 1), 1.6, .66, hd, (6, 3, 2)[lod], bend=.1, thick=.12, kind='bark', wide=lambda u: np.interp(u, [0, .3, .62, .85, 1], [.35, .62, 1, .8, .25]))
    blade(H, h(.2, 4.12, 4.74), V(.36, -1, .12), V(.25, .2, 1), 1.0, .44, hd, (4, 2, 2)[lod], bend=.1, thick=.16, kind='bark', wide=lambda u: np.interp(u, [0, .25, .6, 1], [.5, 1, .8, 0]))
    if lod < 2: blade(H, h(.44, 3.72, 4.36), V(.35, -1, -.22), V(1, .2, .2), .66, .3, hd, (3, 2)[lod], bend=-.05, thick=.18, kind='bark', wide=lambda u: np.interp(u, [0, .3, .65, 1], [.4, 1, .75, 0]))
    # uszy: wysokie, spiczaste, z pędzelkiem
    blade(H, h(.36, 3.14, 4.92), V(.3, -.16, 1), V(.4, .85, .05), .92, .46, {'EarL': .85, 'Head': .15}, (5, 3, 2)[lod], bend=.06, thick=.06, kind='ear', cup=.5, wide=lambda u: np.interp(u, [0, .2, .45, .8, 1], [.75, 1, .88, .4, 0]))
    if lod < 2:
        eye(H, S.EYE[0] + V(.008, .016, 0), S.EYE[1] * 1.03, V(.76, .64, .1), hd, (10, 7)[lod], (3, 2)[lod]); ns = (5, 4)[lod]
        cone(H, h(.165, 4.72, 4.08), V(.05, .06, -1), V(0, -1, 0), .4, .062, hd, 'tooth', ns, 3 - lod, .3); cone(H, h(.12, 4.6, 3.94), V(.08, .1, 1), V(0, -1, 0), .27, .05, jw, 'tooth', ns, 2, .3)
        if lod == 0:
            for x, f, L in ((.05, 4.86, .1), (.1, 4.82, .11)): cone(H, h(x, f, 4.1), V(0, .1, -1), V(0, -1, 0), L, .03, hd, 'tooth', 4, 1); cone(H, h(x * .8, f - .13, 3.95), V(0, .1, 1), V(0, -1, 0), L, .028, jw, 'tooth', 4, 1)
            for i, f in enumerate((4.52, 4.34, 4.16, 3.98, 3.82)):
                x = .18 + .035 * i; cone(H, h(x, f, 4.08), V(.05, 0, -1), V(0, -1, 0), .17 - .015 * i, .05, hd, 'tooth', 4, 1); cone(H, h(x * .82, f - .08, 3.98), V(.05, 0, 1), V(0, -1, 0), .15 - .015 * i, .046, jw, 'tooth', 4, 1)
        for b_, t_, wi, wo, r in ((FL['ball'], FL['tip'], 'ToeIn_L', 'ToeOut_L', .155), (HL['ball'], HL['tip'], 'ToeHIn_L', 'ToeHOut_L', .142)):
            for x, l in ((-.215, .76), (-.076, 1), (.076, 1), (.215, .76)):
                a = V(b_[0] + x * .85, b_[1] + .02, .22); e = V(b_[0] + x * 1.2, b_[1] + .08 + (t_[1] - b_[1]) * 1.14 * l, .135); w = {wi if x < 0 else wo: 1.}
                toe(H, a, e, r, w, (8, 5)[lod], (4, 3)[lod]); cone(H, e + V(0, -.04, .04), V(x * .2, 1, -.12), Z, .27, .06, w, 'claw', (5, 4)[lod], (2, 1)[lod], .6)
    return H, C
# ————————————————————————————— malowanie —————————————————————————————
C = {k: lin(srgb(v)) for k, v in dict(grzbiet='#2f2b2e', bok='#7d7468', bok2='#8f4a28', brzuch='#d8ccb4', lapa='#2a2426', pysk='#3a3230', warga='#18120f', paszcza='#7a2c38', jezyk='#b9586a', kosc='#efe6cf', kosc2='#a89274', pazur='#221d1c', kora='#e6e0d2', kora2='#4a3f38', ciern='#5a3a2a', ciern2='#c98a4a', mech='#5f7a34', oko='#e8a526', ucho='#b9765a').items()}
GOLD = np.array([1., .72, .1])
BASE = C['bok']
def body(p, n, ao, tag):
    x, f, z = p[..., 0], p[..., 1], p[..., 2]; w = fbm(p * 1.3); w2 = fbm(p * 3.4 + 5); up = n[..., 2]; q = hinv(p); hd = sm(2.6, 2.95, f)
    lo = np.interp(f, [-4.9, -2.2, -1, 0, 1.2, 2, 2.7], [2.2, 3.3, 3.35, 3.1, 2.6, 3.4, 4.4]); hi = np.interp(f, [-4.9, -2.2, -1, 0, 1.2, 2, 2.7], [2.9, 4.2, 4.5, 4.6, 4.8, 5.1, 5.4]); a = np.clip((z - lo) / (hi - lo), -1.5, 1.2)
    c = mix(np.broadcast_to(C['bok'], p.shape), C['bok2'], np.exp(-((a - .42 - .14 * w) / .2) ** 2) * .85); c = mix(c, C['brzuch'], (1 - sm(.0, .24, a + .12 * w)) * sm(2.2, 2.7, z) * (1 - sm(.36, .52, x + .06 * w) * sm(-.2, .1, n[..., 0]))); leg = 1 - sm(1.7, 2.6, z + .2 * w); c = mix(c, C['bok2'], leg * .7); c = mix(c, C['lapa'], (1 - sm(.7, 1.5, z + .2 * w)) * .95)
    sad = sm(.66 + .12 * np.sin(f * 3.2 + 2 * w), .92 + .1 * np.sin(f * 3.2 + 2 * w), a + .14 * w); c = mix(c, C['grzbiet'], sad * .95)
    # poprzeczne kreski jak na korze brzozy na boku i udzie
    ln = np.abs(((f * 1.9 + .5 * w + .25 * np.floor(z * 3.1)) % 1) - .5) * 2; ds = sm(.55, .75, noise(np.stack([f * 2.3, z * 5.6 + .4 * w, x * 0 + 2.2], -1)) + .35) * sm(.86, .95, ln); c = mix(c, C['grzbiet'], ds * sm(.12, .3, a) * (1 - leg) * .7)
    tl = 1 - sm(-2.9, -2.4, f); c = mix(c, C['bok2'], tl * .6 * (1 - sm(.3, .6, up))); c = mix(c, C['grzbiet'], tl * sm(.1, .6, up) * .7); c = mix(c, C['brzuch'], (1 - sm(-4.55, -4.2, f)) * .95); ch = sm(1.2, 1.7, f) * sm(.1, .6, n[..., 1] - .5 * up) * (1 - hd) * sm(2.1, 2.7, z); c = mix(c, C['brzuch'], ch * .85)
    rough = .82 + .05 * w; mouth = 0 * x; lip = 0 * x; nose = 0 * x
    if tag == 1:
        c = mix(c, C['bok2'], hd * .75); c = mix(c, C['grzbiet'], hd * sm(4.62, 4.86, q[..., 2]) * .8); c = mix(c, C['brzuch'], hd * (1 - sm(4.14, 4.34, q[..., 2] + .08 * w)) * .95); br = sm(3.95, 4.3, q[..., 1]) * (1 - sm(.1, .24, x + .04 * w2)) * sm(4.3, 4.45, q[..., 2]); c = mix(c, C['pysk'], br * .85)
        e = np.linalg.norm(p - S.EYE[0], axis=-1); c = mix(c, C['warga'], hd * (1 - sm(.12, .24, e + .05 * w2)) * .95); nose = (1 - sm(.14, .22, x)) * sm(4.86, 4.94, q[..., 1]) * sm(4.24, 4.34, q[..., 2]); c = mix(c, C['warga'] * .6, nose)
        mouth = sm(3.3, 3.5, q[..., 1]) * (1 - sm(-.72, -.45, up)) * (1 - sm(4.06, 4.16, q[..., 2])) * (1 - sm(.2, .3, x)); lip = sm(3.45, 3.6, q[..., 1]) * (1 - sm(4.0, 4.12, q[..., 2])) * (1 - mouth)
    if tag == 2: c = mix(np.broadcast_to(C['brzuch'], p.shape), C['bok'], .3 + .3 * w); mouth = sm(.35, .62, up); lip = sm(.02, .25, up) * (1 - mouth)
    c = mix(c, C['warga'], lip * .9); c = mix(c, C['paszcza'], mouth)
    if tag == 2: c = mix(c, C['jezyk'], mouth * (1 - sm(.07, .12, x)))
    frr = fur(p, n); k = (1 - mouth) * (1 - nose); c = c * (1 + .24 * frr * k + .14 * w2)[..., None] * (.45 + .55 * ao ** 1.1)[..., None]
    return c, np.clip(rough - .4 * mouth - .3 * lip - .45 * nose, .2, .95), (mouth * .04)[..., None] * GOLD, frr * k * .6 + w2 * .2
def strip(kind, u, v):
    z0 = u * 0; one = np.ones(u.shape + (3,)); nz = fbm(np.stack([u * 7, v * 5, z0 + len(kind) * 1.7], -1)); st = noise(np.stack([u * 34, v * 3, z0], -1)); e = np.abs(u - .5) * 2; em = one * 0; ht = st * .4; ro = z0 + .62
    if kind[:3] == 'fur': return lock(kind, u, v)
    if kind == 'bark':     # brzoza: biała kora, poziome przetchlinki, odłupane ciemne brzegi, złota żywica w pęknięciach
        ln = sm(.38, .55, noise(np.stack([u * 3.2 + 4, v * 21, z0], -1))) ; c = mix(one * C['kora'], C['brzuch'] * .9, sm(-.2, .5, nz)); c = mix(c, C['kora2'], ln * .9); c = mix(c, C['kora2'] * .7, sm(.82, .97, np.maximum(e, 1.05 * v) + .12 * nz)); cr = (1 - sm(.0, .06, np.abs(noise(np.stack([u * 4 + 9, v * 5, z0 + 3], -1))))) * (1 - sm(.6, .9, e)); c = mix(c, GOLD * .6, cr * .7); em = (cr * .55)[..., None] * GOLD; ro = z0 + .7; ht = -ln * .6 - cr + st * .1
    elif kind == 'thorn': c = mix(one * C['ciern'], C['ciern2'], sm(.35, 1, v + .15 * nz)) * (1 + .2 * st)[..., None]; c = mix(c, C['mech'], sm(.05, .35, nz) * (1 - sm(.15, .45, v)) * .8); ro = z0 + .55
    elif kind == 'toe': c = mix(one * C['lapa'], C['grzbiet'], .5 + nz) * (1 + .22 * st)[..., None]; pad = np.exp(-u ** 2 / .004) + np.exp(-(1 - u) ** 2 / .004); c = mix(c, C['warga'], pad * .8) * (.6 + .4 * sm(0, .4, v))[..., None]
    elif kind == 'ear': c = mix(one * C['bok2'], C['ucho'], (1 - sm(.3, .7, e)) * sm(.05, .3, v)) * (1 + .22 * st)[..., None]; c = mix(c, C['grzbiet'] * .7, sm(.72, .95, np.maximum(e, v)))
    elif kind == 'eye':
        r = np.hypot(u - .5, v - .5) * 2; a = np.arctan2(v - .5, u - .5); pup = 1 - sm(.3, .4, r); iris = 1 - sm(.62, .74, r); ray = .75 + .5 * noise(np.stack([a * 9, r * 3, z0], -1)); c = mix(one * C['warga'] * .5, C['oko'] * ray[..., None], iris); c = mix(c, C['bok2'] * .6, iris * sm(.42, .66, r) * .8); c = mix(c, one * .004, pup); em = (iris * (1 - pup) * (1 - .5 * sm(.35, .7, r)))[..., None] * np.array([1., .62, .08]) * .8 + ((1 - sm(.05, .09, np.hypot(u - .42, v - .62))))[..., None] * .4; ro = z0 + .15; ht = z0
    elif kind == 'claw': c = mix(one * C['pazur'], C['kosc2'] * .7, sm(.55, 1, v)) * (1 + .15 * st)[..., None]; ro = z0 + .32
    elif kind == 'tooth': c = mix(one * C['kosc2'], C['kosc'], sm(.05, .5, v)); ro = z0 + .28; ht = ht * .3
    else: c = one * C['warga'] * (1 + .3 * nz)[..., None]
    return c, ro, em, ht
# ————————————————————————————— klipy —————————————————————————————
GUARD = dict(hz=-.2, hp=-1, np=-22, dp=-8, tp=6, tc=1.5, FLf=.3, FRf=-.16, HLf=-.26, HRf=.2, FLx=.03, FRx=.03, HLx=.04, HRx=.04, ea=.05, mn=.1)
CYCLE = dict(walk=4.7, stalk=4.7, trot=6.6, prowl=6.6, run=11.6)
KIT = Mv.Kit(S, GUARD, k=1.0, CYCLE=CYCLE, FLOOR=.235, LIE=(-1.12, -.62))
sin, cos, ss = Mv.sin, Mv.cos, Mv.ss
def run(ph):
    """wilczy cwał: niższa głowa niż grzbiet, wyraźna faza zebrania pod brzuchem, kita wyciągnięta za ciałem"""
    q = KIT.run(ph); x = cos(ph - .36); q.update(np=-20 - 8 * cos(ph - .2), dp=-8 + 4 * cos(ph - .3), sp=-3 + 17 * x, tp=26 - 8 * cos(ph - .3), tc=-1, tw=3); return q
def stalk(p):
    q = KIT.walk(p, 1); q.update(np=-40 - 2 * cos(2 * (p - .24)), dp=-10, tp=8, tw=3, ea=.75); return q
ROAR = KIT.CLIPS['roar'][1]
def howl(t):
    """zamiast ryku: siada zadem niżej i wyje z pyskiem ku niebu"""
    q = ROAR(t); w = ss(.24, .4, t) * (1 - ss(.74, .9, t)); q['np'] += 14 * w; q['dp'] += 28 * w; q['hz'] -= .3 * w; q['hp'] += 7 * w; q['jw'] = q['jw'] * (1 - .5 * w); q['ea'] = 1.; q['dy'] *= .3; return q
KIT.CLIPS.update(run=(.52, run, 1), stalk=(.82, stalk, 1), roar=(1.9, howl, 0))
