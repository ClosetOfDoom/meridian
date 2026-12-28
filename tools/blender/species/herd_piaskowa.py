"""ROŚLINOŻERCA PUSTYŃ – gatunek studia stworzeń: wysoki garbus wydm. Nogi jak szczudła, długa szyja wygięta w S, garb i tłusty ogon.
Dwie odmiany na jednym szkielecie: PIASKOWA ma długie proste rogi (HornL/R), SARGA podkute rogi i bazaltowe płyty z żarem (kości VarB*). Budowa: sh tools/assets/creature-build.sh herd_piaskowa"""
import math
import numpy as np
from creature_shape import V, X, F_, Z, sm, Anatomy, chain_w, cast, grad
import creature_parts as P, creature_moves as Mv
from creature_parts import unit, blade, cone, eye, tube, curve, hoof
from creature_paint import srgb, lin, noise, fbm, mix, seg, fur, cells, lock
NAME, RIG = 'herd_piaskowa', 'PustyniaStadoRig'; FUR = True; MIDZ = (3.8, 6.5)
HS, HO, H0 = V(.62, .84, .66), V(0, 2.62, 6.72), V(0, 3.0, 4.38)
def h(x, f, z): return HO + (V(x, f, z) - H0) * HS
def hinv(p): return (p - HO) / HS + H0
AXIAL = {
 'Hips': (V(0, -1.4, 4.12), V(0, -.78, 4.2)), 'Spine1': (V(0, -.78, 4.2), V(0, -.12, 4.24)), 'Spine2': (V(0, -.12, 4.24), V(0, .52, 4.24)),
 'Chest': (V(0, .52, 4.24), V(0, 1.18, 4.2)), 'Neck1': (V(0, 1.18, 4.2), V(0, 2.1, 5.2)), 'Neck2': (V(0, 2.1, 5.2), HO),
 'Head': (HO, h(0, 4.9, 4.2)), 'Jaw': (h(0, 3.36, 4.2), h(0, 4.75, 3.95)),
 'ManeN': (V(0, 1.9, 5.5), V(0, 1.4, 6.0)), 'ManeS': (V(0, .9, 4.8), V(0, .5, 5.3)),
 'EarL': (h(.42, 3.1, 4.85), h(1.3, 2.8, 4.9)), 'EarR': (h(-.42, 3.1, 4.85), h(-1.3, 2.8, 4.9)),
}
TAIL = [V(0, -1.76, 4.05), V(0, -1.92, 3.92), V(0, -2.02, 3.74), V(0, -2.08, 3.54), V(0, -2.12, 3.33), V(0, -2.14, 3.12), V(0, -2.15, 2.9)]
FL = dict(top=V(.3, .72, 4.6), sh=V(.46, 1.12, 3.72), el=V(.54, .7, 2.92), wr=V(.48, .88, 1.6), ball=V(.48, .96, .3), tip=V(.48, 1.32, .1))
HL = dict(hip=V(.38, -1.4, 3.78), kn=V(.56, -.8, 2.86), hk=V(.47, -1.56, 1.78), ball=V(.47, -1.32, .3), tip=V(.47, -.98, .1))
TORSO = [
 (V(0, .7, 3.86), V(0, -.35, 3.92), .84, .74, (X, .8), .3, 0), (V(0, .12, 4.72), V(0, -.42, 4.62), .44, .4, (X, .7), .4, 0),
 (V(0, -.3, 3.98), V(0, -1.12, 4.02), .66, .6, (X, .84), .3, 0), (V(0, -1.05, 4.02), V(0, -1.6, 3.94), .6, .42, None, .25, 0),
 (V(0, 1.15, 3.85), V(0, .4, 3.36), .48, .3, None, .3, 0), (V(.28, .72, 4.4), V(.46, 1.08, 3.8), .29, .39, (X, .7), .25, 1),
 (V(.46, .46, 3.95), V(.54, .72, 3.08), .33, .24, (X, .75), .14, 1), (V(.31, -1.04, 4.15), V(.46, -1.46, 3.64), .41, .49, (X, .76), .2, 1), (V(.38, -.74, 3.55), V(.54, -.82, 3.18), .25, .2, None, .22, 1),
]
FORE = [
 (FL['sh'], FL['el'], .35, .26, None, .14, 1), (V(.54, .72, 2.9), V(.53, .78, 2.38), .25, .18, None, .1, 1), (V(.53, .78, 2.38), FL['wr'], .18, .13, None, .1, 1),
 (V(.48, .92, 1.68), V(.48, .93, 1.5), .185, .17, None, .06, 1), (FL['wr'], V(.48, .94, .56), .125, .115, None, .06, 1), (V(.48, .92, .5), V(.48, 1.02, .3), .155, .175, None, .06, 1),
]
HIND = [
 (V(.4, -1.32, 3.74), V(.56, -.84, 2.94), .52, .28, (X, .7), .18, 1), (V(.38, -1.62, 3.7), V(.53, -1.14, 2.64), .37, .19, (X, .72), .25, 1),
 (V(.56, -.84, 2.86), V(.51, -1.2, 2.32), .26, .185, None, .1, 1), (V(.51, -1.2, 2.32), HL['hk'], .185, .13, None, .1, 1), (V(.5, -1.4, 2.32), V(.47, -1.66, 1.84), .1, .095, None, .08, 1),
 (HL['hk'], V(.47, -1.4, .56), .145, .118, None, .07, 1), (V(.47, -1.4, .5), V(.47, -1.28, .3), .155, .175, None, .06, 1),
]
NECK = [(V(0, .95, 4.05), V(0, 1.75, 4.6), .56, .37, (X, .8), .35, 0), (V(0, 1.75, 4.6), V(0, 2.22, 5.4), .37, .29, (X, .86), .22, 0), (V(0, 2.22, 5.4), V(0, 2.56, 6.62), .29, .27, (X, .88), .2, 0)]
HEAD = [
 (h(0, 3.05, 4.5), h(0, 3.6, 4.52), .36, .31, (X, .95), .2, 0), (h(0, 3.75, 4.36), h(0, 4.72, 4.1), .27, .2, (X, .92), .16, 0),
 (h(0, 3.6, 4.8), h(0, 4.6, 4.42), .12, .1, (X, 1.3), .12, 0), (h(.34, 3.2, 4.22), h(.3, 3.75, 4.1), .23, .16, (X, .7), .12, 1),
 (h(.46, 3.5, 4.82), h(.33, 4.0, 4.68), .12, .09, None, .08, 1), (h(.17, 4.62, 4.12), h(.16, 4.82, 4.02), .14, .13, None, .06, 1), (h(0, 4.86, 4.2), h(0, 4.94, 4.04), .1, .09, (X, 1.4), .04, 0),
]
JD = .13
JAW = [(h(.24, 3.4, 4.0 + JD * .4), h(.15, 4.55, 3.76 + JD), .09, .08, None, .08, 1), (h(0, 3.4, 3.92 + JD * .4), h(0, 4.55, 3.72 + JD), .14, .1, None, .1, 0), (h(0, 4.6, 3.72 + JD), h(0, 4.74, 3.74 + JD), .11, .1, None, .06, 0)]
EYE = (h(.49, 3.8, 4.58), .105); LID = (h(.6, 3.62, 4.8), h(.46, 4.04, 4.73), .062, .05)
TAILP = [(TAIL[i], TAIL[i + 1], (.17, .22, .24, .21, .16, .11)[i], (.22, .24, .21, .16, .11, .07)[i], None, .04, 0) for i in range(6)]
hz = lambda f, z: tuple(h(0, f, z)[1:])
ST = [(-1.74, 4.0, 8), (-1.6, 3.98, 0), (-1.41, 3.95, 0), (-1.21, 3.94, 0), (-1.0, 3.94, 0), (-.78, 3.95, 0), (-.55, 3.97, 0), (-.32, 3.99, 0), (-.08, 4.0, 0), (.12, 4.0, 0),
      (.32, 3.98, 0), (.52, 3.96, 0), (.73, 3.96, 3), (.94, 4.0, 10), (1.14, 4.09, 20), (1.36, 4.24, 32), (1.58, 4.44, 44), (1.78, 4.68, 54), (1.95, 4.95, 62)] + \
     [(2.1, 5.26, 67), (2.24, 5.62, 70), (2.37, 5.98, 71), (2.49, 6.32, 66), (2.6, 6.62, 50), (2.72, 6.82, 28)] + [(*hz(f, z), t) for f, z, t in [(3.38, 4.5, 10), (3.56, 4.5, 2), (3.74, 4.46, -4), (3.92, 4.41, -8), (4.1, 4.34, -12), (4.27, 4.28, -14), (4.43, 4.22, -16), (4.58, 4.16, -17), (4.71, 4.12, -17), (4.83, 4.09, -17)]]
S = Anatomy(AXIAL, TAIL, FL, HL, SHIFT=0., horns=True, HORNS=(h(.22, 3.3, 4.95), h(.4, 1.6, 7.6)), TORSO=TORSO, FORE=FORE, HIND=HIND, NECK=NECK, HEAD=HEAD, JAW=JAW, LID=LID, TAILP=TAILP, EYE=EYE, ST=ST, HEAD_FROM=24,
            EXTRA={'VarB_L': ('Head', h(.2, 3.3, 4.75), h(.9, 3.0, 5.2)), 'VarBn': ('Neck2', V(0, 2.3, 5.5), V(0, 1.9, 5.7)), 'VarB': ('Chest', V(0, .4, 4.3), V(0, .2, 5.0))},
            FP=(10, 14, 6, 9), HP=(1, 5, 6, 9), TOE=.1, CAST=1.35, LEGCAST=.66, HEAD_K=.18, MOUTH=(hz(3.7, 0)[0], .3), SPINE_WD=.3, NECK2=(.12, .14), RINGW=14, NH=10,
            LEGW=dict(fore=(.22, .16, .12), hind=(.24, .16, .12)), TAILW=(.14, .1, .1, .1, .1, .1), TAIL0=V(0, -1.3, 4.0),
            TRUNKW=dict(f=(-2.1, 1.7), sc=(.8, .22, .66, .07, .32), ua=(.95, .27, .62, .14, .4), th=(.97, .33, .78, .09, .38, 3.6, 4.2), sh=(.1, .55, .35)),
            NOSE=[hz(5.0, 4.18), hz(5.03, 4.1), hz(5.02, 4.0), hz(4.96, 3.9)], NOSE_M=(.075, hz(4.95, 0)[0], [hz(0, z)[1] for z in (4.18, 4.1, 4.0, 3.9)]),
            FEND=V(.48, 1.08, .18), HEND=V(.47, -1.2, .18),
            FSTAT=[(0, .86), (1, .12), (1, .34), (1, .58), (1, .8), (1, .93), (2, .06), (2, .2), (2, .5), (2, .8), (2, .96)],
            HSTAT=[(0, .76), (0, .92), (1, .06), (1, .22), (1, .42), (1, .62), (1, .8), (1, .94), (2, .06), (2, .2), (2, .42), (2, .64), (2, .84), (2, .97)],
            JST=[hz(q[0], q[1] + JD * min(1, .4 + (q[0] - 3.36) * .5)) for q in [(3.36, 3.98), (3.54, 3.95), (3.72, 3.92), (3.9, 3.88), (4.08, 3.85), (4.26, 3.82), (4.42, 3.78), (4.56, 3.76), (4.68, 3.74), (4.79, 3.74)]],
            SPINE=[('Hips', -.78), ('Spine1', -.12), ('Spine2', .52), ('Chest', 1.2), ('Neck1', 2.12), ('Neck2', 2.64), ('Head', 9)])
# ————————————————————————————— dodatki —————————————————————————————
S.STRIP = .3
S.RECT = dict(horn=(.005, .005, .2, .115), plate=(.215, .005, .17, .115), ear=(.395, .005, .11, .115), eye=(.515, .005, .115, .115), hoof=(.64, .005, .15, .115), ram=(.8, .005, .195, .115),
              fur0=(.005, .128, .32, .166), fur1=(.34, .128, .32, .166), fur2=(.675, .128, .32, .166))
FIELD = lambda p: S.body_sdf(p, carve=False)
def ring(i, t, th):
    a, b = np.array(ST[i]), np.array(ST[i + 1]); f, z, tl = a + (b - a) * t; s, c = np.sin(np.radians(tl)), np.cos(np.radians(tl)); r = np.radians(th); d = np.sin(r) * X + np.cos(r) * V(0, -s, c)
    p = cast(FIELD, V(0, f, z)[None], d[None], 1.2); n = grad(FIELD, p)[0]; return p[0], n / np.linalg.norm(n), V(0, -c, -s), f
def coat_rule(k=1., thin=1.):
    """wełna na garbie i potylicy, frędzle podgardla i łokci, kita na końcu ogona"""
    def rule(p, n):
        x, f, z = p.T; tail = (1 - sm(-2.02, -1.92, f)) * (1 - sm(3.3, 3.6, z)); hump = np.exp(-(((f + .15) / .62) ** 2)) * sm(4.62, 4.9, z); throat = sm(1.35, 1.65, f) * sm(.3, .7, n[:, 1] - .4 * n[:, 2]) * (1 - sm(5.0, 5.7, z)) * (z > 3.9); nape = sm(1.2, 1.5, f) * sm(.35, .7, -n[:, 1] + .5 * n[:, 2]) * (1 - sm(6.7, 6.9, z)); elb = np.exp(-(((f - .62) / .28) ** 2 + ((z - 3.15) / .3) ** 2))
        g = np.maximum.reduce([tail, hump, throat, nape, elb]); r = np.where((g > .42) & (x > .01), .135 * thin, 0); L = .26 + .26 * tail + .22 * hump + .3 * throat + .12 * elb
        d = np.stack([.2 + 0 * x, -.5 + 0 * x, -1 + 0 * x], 1); d[tail > .5] = [0, -.25, -1]; d[throat > .42] = [.1, -.1, -1]; return dict(r=r, L=L * k, W=(.25 + .05 * tail) * (1 + .3 * (thin - 1)), d=d, lift=.24 + .16 * hump, sag=.22, cup=.3)
    return rule
def slab(Q, p, d, n, L, W, w, lod):
    """płyta bazaltu: łamany pięciokąt, gruby u nasady"""
    blade(Q, p - unit(d) * .08, d, n, L, W, w, (3, 2, 2)[lod], bend=.02, thick=.26, kind='plate', wide=lambda u: np.interp(u, [0, .3, .62, .85, 1], [.8, 1, .9, .5, .12]))
def accessories(lod, skin):
    H, C = P.Parts(S.RECT), P.Parts(S.RECT); hd = {'Head': 1.}; vb = {'VarB': 1.}
    pal = lambda p, n: body(p, n, np.ones(len(p)), 0)[0] * 1.28
    if lod < 2: P.coat(H, S, skin, coat_rule((1, 1.2)[lod], (1, 1.9)[lod]), pal, 5, (30000, 9000)[lod], (2, 1)[lod], field=FIELD)
    # PIASKOWA: rogi jak włócznie, długie i lekko odgięte do tyłu
    n = (12, 6, 4)[lod]; b = h(.2, 3.36, 4.86); M = curve([b, b + V(.06, -.2, .5), b + V(.16, -.62, 1.15), b + V(.26, -1.18, 1.72), b + V(.32, -1.8, 2.12)], n); tube(H, M, list(np.interp(np.linspace(0, 1, n), [0, .06, .5, .9, 1], [.115, .11, .08, .034, .0])), {'HornL': 1.}, 'horn', (7, 5, 3)[lod])
    # SARGA: podkute rogi zwinięte ku policzkom i grzebień bazaltu na szyi, garbie i krzyżu
    n = (12, 7, 4)[lod]; b = h(.24, 3.3, 4.86); M = curve([b, b + V(.26, -.16, .22), b + V(.52, -.38, .02), b + V(.62, -.28, -.4), b + V(.62, .1, -.56), b + V(.68, .4, -.36)], n); tube(H, M, list(np.interp(np.linspace(0, 1, n), [0, .1, .5, .85, 1], [.15, .17, .15, .07, .0])), {'VarB_L': 1.}, 'ram', (8, 5, 4)[lod])
    ks = [(16.6, .36, .3), (18.2, .44, .34), (19.8, .5, .36), (21.2, .46, .34), (22.6, .36, .3)]
    for k, (j, L, W) in enumerate(ks):
        if lod == 2 and k % 2: continue
        i = int(j); p, nn, bk, f = ring(i, j - i, 0); p = p.copy(); p[0] = 0; up = V(0, nn[1], nn[2]); slab(C, p, unit(up + bk * .3), X, L * (1, 1, 1.2)[lod], W * (1, 1.1, 1.6)[lod], {'VarBn' if j > 18 else 'VarB': 1.}, lod)
    for k, (f, L, W, sx) in enumerate([(.92, .5, .46, .0), (.55, .72, .6, .1), (.14, .98, .72, -.08), (-.3, 1.05, .74, .08), (-.72, .78, .62, -.08), (-1.1, .52, .48, .05)]):
        if lod == 2 and k in (0, 5): continue
        p, nn = S.surface(f, 0); p = p.copy(); p[0] = 0; slab(C, p, V(sx, -.3 - .1 * k, 1), X, L, W, vb, lod)
        if lod < 2 and 0 < k < 5: p, nn = S.surface(f - .18, 33); slab(H, p, unit(nn + V(.1, -.55, .35)), unit(np.cross(nn, F_)), L * .55, W * .72, vb, max(lod, 1))
    blade(H, h(.42, 3.12, 4.74), V(1, -.3, .02), V(.05, .7, .7), .72, .3, {'EarL': .85, 'Head': .15}, (4, 2, 2)[lod], bend=-.16, thick=.06, kind='ear', cup=.42, wide=lambda u: np.interp(u, [0, .15, .45, .8, 1], [.4, .8, 1, .55, 0]))
    if lod < 2: eye(H, S.EYE[0] + V(-.03, .0, 0), S.EYE[1] * 1.04, V(.93, .34, .12), hd, (10, 7)[lod], (3, 2)[lod])
    # szerokie racice na piach
    for b_, t, wi, wo in ((FL['ball'], FL['tip'], 'ToeIn_L', 'ToeOut_L'), (HL['ball'], HL['tip'], 'ToeHIn_L', 'ToeHOut_L')):
        if lod == 2: hoof(H, V(b_[0], b_[1], .26), V(t[0], t[1] - .08, 0), .26, {wi: .5, wo: .5}, 0, 4); continue
        for sd, w in ((-1, wi), (1, wo)): hoof(H, V(b_[0] + sd * .09, b_[1] + .01, .27), V(b_[0] + sd * .12, t[1] - .1, 0), .17, {w: 1.}, sd * .045, (8, 5)[lod])
    return H, C
# ————————————————————————————— malowanie —————————————————————————————
C = {k: lin(srgb(v)) for k, v in dict(piach='#d6a263', ochra='#a8643a', krem='#ead2a2', braz='#5c3626', noga='#d9b680', pysk='#4a2e28', warga='#2a1a1c', paszcza='#8a4048', jezyk='#b8606a', rog='#3a2c2a', rog2='#c9ab7c', plyta='#5a5458', plyta2='#8f8684', kopyto='#33282a', ucho='#e0a078', oko='#20120c').items()}
HOT = np.array([1., .34, .05])
BASE = C['piach']
def body(p, n, ao, tag):
    x, f, z = p[..., 0], p[..., 1], p[..., 2]; w = fbm(p * 1.4); w2 = fbm(p * 3.8 + 5); up = n[..., 2]; q = hinv(p); hd = sm(6.35, 6.65, z) * sm(2.2, 2.5, f)
    lo = np.interp(f, [-2.1, -1.5, -.6, .3, 1.0, 1.6, 2.4], [3.2, 3.35, 3.4, 3.1, 3.3, 4.0, 5.6]); hi = np.interp(f, [-2.1, -1.5, -.6, .3, 1.0, 1.6, 2.4], [4.2, 4.45, 4.85, 5.05, 4.75, 5.0, 6.6]); a = np.clip((z - lo) / (hi - lo), -1.5, 1.2)
    # warstwy jak w piaskowcu: faliste pasy barwy od brzucha po garb
    wv = a * 5.2 + .5 * w + .22 * np.sin(f * 2.6 + 2 * w) ; band = sm(.35, .65, .5 + .5 * np.sin(wv * 3.3)); c = mix(np.broadcast_to(C['piach'], p.shape), C['ochra'], band * sm(.3, .5, a) * .85); c = mix(c, C['braz'], sm(.8, 1.08, a + .16 * w) * .8); c = mix(c, C['krem'], 1 - sm(.08, .32, a + .1 * w))
    fl = np.exp(-((a - .3 - .05 * w) / .07) ** 2) * sm(-1.3, -.9, f) * (1 - sm(.9, 1.2, f)); c = mix(c, C['braz'], fl * .75)      # ciemny pas boku
    leg = 1 - sm(2.5, 3.1, z + .2 * w); c = mix(c, C['noga'], leg * .9); c = mix(c, C['braz'], leg * np.exp(-((z - 1.62) / .2) ** 2) * .85); c = mix(c, C['braz'], leg * sm(.42, .5, z) * (1 - sm(.62, .82, z)) * .7)
    thr = sm(1.2, 1.6, f) * sm(.3, .8, n[..., 1]) * (1 - hd); c = mix(c, C['krem'], thr * .85); nk = sm(1.7, 2.0, f) * (1 - hd); rg = sm(.35, .7, np.sin(z * 9 + w * 1.4)); c = mix(c, C['ochra'], nk * rg * (1 - thr) * .55)
    rough = .82 + .05 * w; mouth = 0 * x; lip = 0 * x; nose = 0 * x
    if tag == 1:
        c = mix(np.broadcast_to(C['piach'], p.shape), C['braz'], (1 - sm(.1, .26, q[..., 0] + .1 * w2)) * sm(4.3, 4.6, q[..., 2]) * .9); c = mix(c, C['krem'], (1 - sm(4.02, 4.25, q[..., 2] + .1 * w)) * .9); st = 1 - sm(.07, .17, seg(q + .04 * w2[..., None], V(.45, 3.8, 4.5), V(.3, 4.7, 4.1))); c = mix(c, C['braz'], st * .85); c = mix(c, C['pysk'], sm(4.62, 4.85, q[..., 1] + .1 * w2) * .75)
        e = np.linalg.norm(p - S.EYE[0], axis=-1); c = mix(c, C['krem'], (1 - sm(.14, .25, e + .02 * w2)) * .8 * (1 - st)); c = mix(c, C['warga'], 1 - sm(.105, .155, e)); nose = sm(4.86, 4.95, q[..., 1]) * sm(4.05, 4.14, q[..., 2]); c = mix(c, C['warga'], nose * .8)
        mouth = sm(3.6, 3.8, q[..., 1]) * (1 - sm(-.8, -.55, up)) * (1 - sm(3.98, 4.06, q[..., 2])) * (1 - sm(.2, .3, q[..., 0])); lip = sm(4.2, 4.4, q[..., 1]) * (1 - sm(3.9, 4.0, q[..., 2])) * (1 - mouth)
    if tag == 2: c = mix(np.broadcast_to(C['krem'], p.shape), C['pysk'], sm(4.35, 4.65, q[..., 1]) * .7); mouth = sm(.45, .7, up); lip = sm(.1, .4, up) * (1 - mouth)
    c = mix(c, C['warga'], lip * .7); c = mix(c, C['paszcza'], mouth)
    if tag == 2: c = mix(c, C['jezyk'], mouth * (1 - sm(.05, .09, x)))
    frr = fur(p * 1.4, n); k = (1 - mouth) * (1 - nose); c = c * (1 + .16 * frr * k + .12 * w2)[..., None] * (.5 + .5 * ao ** 1.1)[..., None]
    return c, np.clip(rough - .35 * mouth - .25 * lip - .4 * nose, .2, .95), (0 * x)[..., None] * HOT, frr * k * .45 + w2 * .15
def strip(kind, u, v):
    z0 = u * 0; one = np.ones(u.shape + (3,)); nz = fbm(np.stack([u * 7, v * 5, z0 + len(kind) * 1.7], -1)); st = noise(np.stack([u * 34, v * 3, z0], -1)); e = np.abs(u - .5) * 2; em = one * 0; ht = st * .4; ro = z0 + .7
    if kind[:3] == 'fur': return lock(kind, u, v)
    if kind == 'horn': rg = np.sin(v * 130 + 2 * nz) * (1 - sm(.5, .8, v)); c = mix(one * C['rog2'], C['rog'], sm(.04, .3, v + .1 * nz)) * (1 + .3 * rg + .12 * st)[..., None]; ro = z0 + .4; ht = rg * .7
    elif kind == 'ram': rg = np.sin(v * 80 + 3 * nz) * (1 - sm(.6, .9, v)); c = mix(one * C['plyta'], C['rog'], sm(.3, .9, v)) * (1 + .28 * rg + .15 * st)[..., None]; g = (1 - sm(.0, .3, rg + 1)) * (1 - sm(.1, .6, v)); em = (g * .8)[..., None] * HOT; ro = z0 + .5; ht = rg * .7
    elif kind == 'plate':   # bazalt: warstwy, okruchy, żar w szczelinach u nasady
        ly = np.sin(v * 38 + 5 * nz); cr = 1 - sm(.0, .1, np.abs(noise(np.stack([u * 8, v * 6, z0 + 3], -1)))); c = mix(one * C['plyta'], C['plyta2'], sm(.35, 1, v + .3 * nz) * .8 + .2 * sm(.75, 1, e)) * (1 + .1 * ly + .14 * st)[..., None]; g = np.clip(cr * (1 - sm(.35, .8, v)) + (1 - sm(.0, .16, v)), 0, 1); c = mix(c, C['rog'] * .5, cr * .7); em = (g * .75)[..., None] * HOT; ro = z0 + .8; ht = ly * .25 - cr
    elif kind == 'ear': c = mix(one * C['piach'], C['ucho'], (1 - sm(.35, .75, e)) * sm(.05, .3, v)); c = mix(c, C['braz'], sm(.78, .98, np.maximum(e * .9, v)) * .8) * (1 + .16 * st)[..., None]
    elif kind == 'eye':
        r = np.hypot(u - .5, v - .5) * 2; pup = 1 - sm(.0, 1.0, np.hypot((u - .5) / .3, (v - .5) / .11) ** 4); c = mix(one * C['oko'], C['ochra'] * .7, (1 - sm(.4, .85, r)) * .7); c = mix(c, one * .004, pup); em = ((1 - sm(.05, .09, np.hypot(u - .42, v - .62))))[..., None] * np.array([.5, .5, .5]); ro = z0 + .12; ht = z0
    else: c = mix(one * C['braz'], C['kopyto'], sm(.2, .45, v)) * (1 + .2 * noise(np.stack([v * 24, u * 3, z0], -1)))[..., None]; c = mix(c, C['rog2'] * .6, sm(.7, .95, v) * .5); ro = z0 + .42
    return c, ro, em, ht
# ————————————————————————————— klipy —————————————————————————————
GUARD = dict(hz=-.06, hp=0, np=0, dp=-10, tp=0, tc=0, FLf=.06, FRf=-.1, HLf=-.16, HRf=.08, ea=.05, mn=.05)
KIT = Mv.Kit(S, GUARD, k=.85, gain={**{a + 'z': .8 for a in Mv.FEET}}, FLOOR=.295, LIE=(-1.5, 0), SHUT=9)
low = dict(hz=-.86, hf=-.14, hp=-15, sp=-14, FLf=.66, FRf=-.05, HLf=-.2, HRf=.16, FLx=.22, FRx=.24, FLp=0, FRp=0)
KIT.CLIPS = Mv.Grazer(KIT, .25, dict(walk=4.2, trot=6.0, run=9.8), lift=(.52, .42), bound=.3, EAT={**low, "np": -97, "dp": -50}, DRINK={**low, "hz": -1.0, "np": -101, "dp": -40, 'FLx': .34, 'FRx': .36, 'FRf': .5}, HEADUP=dict(np=8, dp=2),
                      REST=dict(hz=-2.72, hf=0, hp=1, sp=-2, np=-4, dp=-10, dy=10, FLf=-.6, FRf=-.4, FLz=-.1, FRz=-.1, FLp=88, FRp=88, FLt=80, FRt=80, HLf=.95, HRf=1.1, HLz=-.08, HRz=-.08, HLp=-74, HRp=-74, HLt=0, HRt=0, HLx=.24, HRx=.32, FLx=.08, FRx=.08))
