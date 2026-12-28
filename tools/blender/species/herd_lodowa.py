"""ROŚLINOŻERCA ZIMNYCH ŚWIATÓW – gatunek studia stworzeń: kopulasty kopytny w płaszczu włosa do kolan. Łeb zawieszony nisko przed piersią,
szerokie rogi jak pług śnieżny, garb nad łopatkami, krótkie nogi. Budowa: sh tools/assets/creature-build.sh herd_lodowa"""
import math
import numpy as np
from creature_shape import V, X, F_, Z, sm, Anatomy, chain_w
import creature_parts as P, creature_moves as Mv
from creature_parts import unit, blade, cone, eye, tube, curve, hoof
from creature_paint import srgb, lin, noise, fbm, mix, seg, fur, cells, lock
NAME, RIG = 'herd_lodowa', 'LodowaStadoRig'; FUR = True; MIDZ = (3.1, 3.4)
HS, HO, H0 = V(1.0, .84, 1.0), V(0, 2.42, 3.82), V(0, 3.0, 4.38)
def h(x, f, z): return HO + (V(x, f, z) - H0) * HS
def hinv(p): return (p - HO) / HS + H0
AXIAL = {
 'Hips': (V(0, -1.7, 3.4), V(0, -.95, 3.55)), 'Spine1': (V(0, -.95, 3.55), V(0, -.15, 3.7)), 'Spine2': (V(0, -.15, 3.7), V(0, .6, 3.8)),
 'Chest': (V(0, .6, 3.8), V(0, 1.4, 3.85)), 'Neck1': (V(0, 1.4, 3.85), V(0, 1.95, 3.86)), 'Neck2': (V(0, 1.95, 3.86), HO),
 'Head': (HO, h(0, 4.9, 4.3)), 'Jaw': (h(0, 3.32, 4.2), h(0, 4.75, 3.95)),
 'ManeN': (V(0, 1.9, 4.8), V(0, 1.5, 5.3)), 'ManeS': (V(0, .8, 5.0), V(0, .3, 5.5)),
 'EarL': (h(.5, 3.1, 4.7), h(1.1, 2.9, 4.6)), 'EarR': (h(-.5, 3.1, 4.7), h(-1.1, 2.9, 4.6)),
}
TAIL = [V(0, -2.2, 3.35), V(0, -2.35, 3.24), V(0, -2.46, 3.1), V(0, -2.54, 2.94), V(0, -2.6, 2.77), V(0, -2.63, 2.6), V(0, -2.65, 2.42)]
FL = dict(top=V(.42, .72, 4.5), sh=V(.66, 1.22, 3.0), el=V(.76, .74, 2.18), wr=V(.7, .95, 1.16), ball=V(.7, 1.04, .3), tip=V(.7, 1.4, .1))
HL = dict(hip=V(.52, -1.6, 3.0), kn=V(.78, -1.0, 2.05), hk=V(.68, -1.76, 1.26), ball=V(.68, -1.5, .3), tip=V(.68, -1.14, .1))
TORSO = [
 (V(0, .85, 3.35), V(0, -.5, 3.4), 1.2, 1.12, (X, .88), .35, 0), (V(0, .95, 4.3), V(0, -.2, 4.15), .78, .62, None, .45, 0),
 (V(0, -.4, 3.45), V(0, -1.45, 3.4), 1.02, .9, (X, .92), .35, 0), (V(0, -1.4, 3.4), V(0, -1.95, 3.3), .86, .62, None, .3, 0),
 (V(0, 1.45, 3.0), V(0, .5, 2.55), .66, .42, None, .3, 0), (V(.4, .75, 4.2), V(.68, 1.2, 3.1), .42, .56, (X, .72), .3, 1),
 (V(.7, .5, 3.1), V(.78, .78, 2.35), .44, .34, (X, .8), .18, 1), (V(.4, -1.2, 3.5), V(.64, -1.7, 2.95), .54, .6, (X, .82), .22, 1), (V(.5, -.85, 2.8), V(.72, -.98, 2.35), .32, .26, None, .26, 1),
]
FORE = [
 (FL['sh'], FL['el'], .5, .38, None, .16, 1), (V(.77, .78, 2.14), V(.75, .86, 1.7), .37, .28, None, .12, 1), (V(.75, .86, 1.7), FL['wr'], .28, .2, None, .12, 1),
 (V(.7, .98, 1.2), V(.7, .99, 1.08), .225, .21, None, .08, 1), (FL['wr'], V(.7, 1.0, .54), .185, .175, None, .08, 1), (V(.7, .98, .48), V(.7, 1.08, .3), .215, .23, None, .08, 1),
]
HIND = [
 (V(.55, -1.52, 2.95), V(.78, -1.04, 2.12), .64, .37, (X, .74), .2, 1), (V(.52, -1.84, 2.92), V(.74, -1.36, 1.9), .46, .25, (X, .74), .28, 1),
 (V(.78, -1.04, 2.05), V(.73, -1.4, 1.65), .35, .27, None, .12, 1), (V(.73, -1.4, 1.65), HL['hk'], .27, .185, None, .12, 1),
 (HL['hk'], V(.68, -1.58, .54), .2, .175, None, .09, 1), (V(.68, -1.58, .48), V(.68, -1.46, .3), .215, .23, None, .08, 1),
]
NECK = [(V(0, 1.15, 3.65), V(0, 2.4, 3.86), 1.02, .66, (X, .9), .35, 0), (V(0, 1.4, 3.1), V(0, 2.4, 3.45), .6, .4, None, .3, 0), (V(0, 1.0, 4.45), V(0, 2.4, 4.2), .55, .34, None, .35, 0)]
HEAD = [
 (h(0, 3.05, 4.5), h(0, 3.6, 4.5), .56, .48, (X, .98), .25, 0), (h(0, 3.75, 4.36), h(0, 4.65, 4.14), .42, .34, (X, .95), .2, 0),
 (h(0, 3.6, 4.82), h(0, 4.7, 4.42), .16, .13, (X, 1.35), .14, 0), (h(.36, 3.15, 4.22), h(.32, 3.75, 4.1), .36, .26, (X, .8), .16, 1),
 (h(.42, 3.42, 4.82), h(.3, 4.0, 4.68), .16, .12, None, .12, 1), (h(.18, 4.45, 4.14), h(.17, 4.68, 4.1), .22, .2, None, .1, 1), (h(0, 4.8, 4.34), h(0, 4.87, 4.22), .16, .13, (X, 1.45), .06, 0),
]
JD = .13        # żuchwa podniesiona do zamknięcia pyska
JAW = [(h(.24, 3.36, 4.0 + JD * .4), h(.17, 4.45, 3.8 + JD), .15, .13, None, .12, 1), (h(0, 3.36, 3.9 + JD * .4), h(0, 4.45, 3.72 + JD), .22, .18, None, .14, 0), (h(0, 4.46, 3.74 + JD), h(0, 4.6, 3.8 + JD), .18, .15, None, .08, 0)]
EYE = (h(.47, 3.74, 4.56), .105); LID = (h(.57, 3.56, 4.76), h(.44, 3.98, 4.7), .07, .055)
TAILP = [(TAIL[i], TAIL[i + 1], .22 - .02 * i, .22 - .02 * (i + 1), None, .02, 0) for i in range(6)]
hz = lambda f, z: tuple(h(0, f, z)[1:])
ST = [(-2.2, 3.3, 8), (-2.0, 3.28, 0), (-1.75, 3.27, 0), (-1.5, 3.28, 0), (-1.22, 3.3, 0), (-.95, 3.33, 0), (-.67, 3.36, 0), (-.38, 3.4, 0), (-.08, 3.42, 0), (.18, 3.43, 0),
      (.42, 3.44, 0), (.68, 3.46, 0), (.94, 3.48, 0), (1.2, 3.54, 0), (1.44, 3.6, 0), (1.66, 3.66, 0), (1.87, 3.7, 0), (2.07, 3.74, 0), (2.26, 3.77, 0)] + \
     [(*hz(f, z), t) for f, z, t in [(3.02, 4.38, 4), (3.2, 4.42, 2), (3.38, 4.44, 0), (3.55, 4.44, 0), (3.71, 4.42, 0), (3.86, 4.4, -2), (4.0, 4.37, -4), (4.14, 4.33, -7), (4.28, 4.29, -9), (4.42, 4.26, -11), (4.56, 4.23, -12), (4.69, 4.21, -13), (4.81, 4.2, -13)]]
EXTRA = {'VarB_L': ('Head', h(.2, 3.35, 4.75), h(.6, 3.0, 5.6)), 'VarB': ('Chest', V(0, .7, 4.0), V(0, .5, 4.9)), 'VarBh': ('Spine1', V(0, -.6, 3.8), V(0, -.8, 4.6))}     # VELIN: poroże z kryształu i niski żagiel
S = Anatomy(AXIAL, TAIL, FL, HL, EXTRA=EXTRA, SHIFT=-.05, horns=True, HORNS=(h(.3, 3.3, 4.95), h(1.7, 3.6, 4.6)), TORSO=TORSO, FORE=FORE, HIND=HIND, NECK=NECK, HEAD=HEAD, JAW=JAW, LID=LID, TAILP=TAILP, EYE=EYE, ST=ST, HEAD_FROM=19,
            FP=(10, 14, 6, 9), HP=(1, 5, 6, 9), TOE=.12, CAST=2.0, LEGCAST=.8, HEAD_K=.3, MOUTH=(hz(3.5, 0)[0], .4), SPINE_WD=.4, NECK2=(.18, .2),
            LEGW=dict(fore=(.28, .2, .12), hind=(.3, .2, .12)), TAILW=(.18, .11, .11, .11, .11, .11), TAIL0=V(0, -1.5, 3.3),
            TRUNKW=dict(f=(-2.5, 2.1), sc=(.8, .34, .98, .12, .5), ua=(.95, .42, .9, .24, .66), th=(.97, .5, 1.08, .16, .6, 3.0, 3.7), sh=(.18, .78, .35)),
            NOSE=[hz(4.97, 4.36), hz(5.0, 4.26), hz(4.98, 4.16), hz(4.9, 4.06)], NOSE_M=(.12, hz(4.92, 0)[0], [hz(0, z)[1] for z in (4.36, 4.26, 4.16, 4.06)]),
            FEND=V(.7, 1.14, .18), HEND=V(.68, -1.4, .18),
            FSTAT=[(0, .9), (1, .14), (1, .34), (1, .56), (1, .78), (1, .94), (2, .08), (2, .32), (2, .6), (2, .82), (2, .96)],
            HSTAT=[(0, .8), (0, .93), (1, .05), (1, .2), (1, .4), (1, .6), (1, .8), (1, .94), (2, .08), (2, .24), (2, .44), (2, .64), (2, .84), (2, .97)],
            JST=[hz(q[0], q[1] + JD * min(1, .4 + (q[0] - 3.22) * .5)) for q in [(3.22, 4.0), (3.38, 3.98), (3.54, 3.95), (3.72, 3.92), (3.9, 3.89), (4.08, 3.86), (4.25, 3.83), (4.4, 3.81), (4.53, 3.8), (4.64, 3.81)]],
            SPINE=[('Hips', -.95), ('Spine1', -.15), ('Spine2', .6), ('Chest', 1.42), ('Neck1', 1.96), ('Neck2', 2.44), ('Head', 9)])
# ————————————————————————————— dodatki —————————————————————————————
S.STRIP = .3
S.RECT = dict(horn=(.005, .005, .25, .115), ear=(.27, .005, .11, .115), eye=(.395, .005, .115, .115), hoof=(.525, .005, .15, .115), crys=(.685, .005, .11, .115), sail=(.8, .005, .13, .115), sole=(.935, .005, .06, .115),
              fur0=(.005, .128, .32, .166), fur1=(.34, .128, .32, .166), fur2=(.675, .128, .32, .166))
FIELD = lambda p: S.body_sdf(p, carve=False)
def coat_rule(k=1., thin=1.):
    """płaszcz: na grzbiecie krótszy i gęsty, od połowy boku długie pasma opadające prosto w dół prawie do ziemi; grzywka na czole, broda pod żuchwą"""
    def rule(p, n):
        x, f, z = p.T; q = hinv(p); hd = sm(2.3, 2.6, f); top = sm(.1, .75, n[:, 2]); side = (1 - top) * (1 - hd); skirt = np.exp(-((z - 2.75) / .55) ** 2) * (1 - hd); leg = (1 - sm(1.6, 2.1, z)); tail = 1 - sm(-2.42, -2.2, f); fringe = hd * sm(4.55, 4.85, q[:, 2]) * (1 - sm(3.75, 4.0, q[:, 1])); beard = hd * (1 - sm(4.0, 4.25, q[:, 2])) * (1 - sm(3.9, 4.2, q[:, 1]))
        L = .55 + .35 * side + .8 * skirt - .1 * hd + .3 * fringe + .4 * beard; L = np.where(leg > .5, .34, L)
        d = np.stack([.12 + .1 * side, -.55 + .5 * side + .5 * skirt, -.25 - 1.3 * side], 1); d[tail > .5] = [0, -.2, -1]; d = np.where((fringe > .3)[:, None], np.array([.25, .9, -.35]), d); d = np.where((beard > .3)[:, None], np.array([0, -.1, -1.]), d)
        r = (.24 + .05 * skirt) * thin; under = (n[:, 2] < -.72) & (np.abs(x) < .55) & (hd < .4); bare = (q[:, 1] > 4.0) | ((q[:, 1] > 3.55) & (np.abs(q[:, 2] - 4.5) < .3)) | (z < .75) | under | (x < .015)
        return dict(r=np.where(bare, 0, r), L=L * k, W=(.36 + .12 * skirt + .06 * side) * (1 + .25 * (thin - 1)), d=d, lift=.24 + .1 * top + .1 * skirt, sag=.18 + .16 * side, cup=.34)
    return rule
def accessories(lod, skin):
    H, C = P.Parts(S.RECT), P.Parts(S.RECT); hd = {'Head': 1.}; hn = {'HornL': 1.}
    pal = lambda p, n: body(p, n, np.ones(len(p)), 0)[0] * 1.3
    P.coat(H, S, skin, coat_rule((1, 1.2, 1.4)[lod], (1, 1.8, 3.)[lod]), pal, 5, (26000, 9000, 4000)[lod], (2, 1, 1)[lod], field=FIELD)
    # rogi: gruba nasada na czole, łuk w dół przy policzku, końce na boki i w górę
    n = (12, 6, 4)[lod]; b = h(.13, 3.42, 5.02); M = curve([b, b + V(.42, -.02, .08), b + V(.82, .06, -.3), b + V(1.12, .3, -.62), b + V(1.5, .62, -.46), b + V(1.72, .78, .06)], n)
    tube(H, M, list(np.interp(np.linspace(0, 1, n), [0, .12, .35, .7, .92, 1], [.27, .28, .225, .15, .06, .0])), hn, 'horn', (9, 6, 4)[lod], (unit(V(.1, 1, .5)), .78))
    # VELIN: wysokie poroże w kształcie liry z odnogami i żagiel na kłębie
    b = h(.17, 3.36, 4.9); M = curve([b, b + V(.38, -.18, .5), b + V(.78, -.42, 1.05), b + V(.92, -.5, 1.75), b + V(.66, -.3, 2.45), b + V(.5, .05, 2.95)], n); vb = {'VarB_L': 1.}
    tube(H, M, list(np.interp(np.linspace(0, 1, n), [0, .12, .5, .85, 1], [.17, .18, .13, .07, 0])), vb, 'crys', (8, 5, 4)[lod])
    for t, d, L in ((.3, V(.75, .55, .45), .85), (.52, V(.9, -.2, .55), .95), (.72, V(.8, .3, .8), .7))[:(3, 3, 1)[lod]]: P.cone(H, M[int(t * (n - 1))], d, V(0, 1, 0), L, .1, vb, 'crys', (6, 4, 3)[lod], (3, 2, 1)[lod], .5)
    for a, e, hs, w, m in ((1.75, -.05, [.3, .95, 1.2, .9, .4], 'VarB', (13, 7, 4)[lod]), (0., -1.75, [.45, .8, .6, .3, .1], 'VarBh', (9, 5, 4)[lod])):
        pp = [S.surface(f, 0)[0] * V(0, 1, 1) - V(0, 0, .1) for f in np.linspace(a, e, m)]; R = np.interp(np.linspace(0, 1, m), np.linspace(0, 1, len(hs)), hs) * np.where(np.arange(m) % 2, 1., .82); R[0] = R[-1] = .05; tube(C, pp, list(R), {w: 1.}, 'sail', (10, 6, 4)[lod], (X, .08))
    blade(H, h(.5, 3.08, 4.66), V(.95, -.3, -.12), V(.1, .8, .5), .6, .3, {'EarL': .85, 'Head': .15}, (3, 2, 2)[lod], bend=-.1, thick=.08, kind='ear', cup=.4)
    if lod < 2: eye(H, S.EYE[0] + V(.012, .01, 0), S.EYE[1] * 1.04, V(.92, .36, .1), hd, (10, 7)[lod], (3, 2)[lod])
    for b_, t, wi, wo in ((FL['ball'], FL['tip'], 'ToeIn_L', 'ToeOut_L'), (HL['ball'], HL['tip'], 'ToeHIn_L', 'ToeHOut_L')):
        if lod == 2: hoof(H, V(b_[0], b_[1], .28), V(t[0], t[1] - .1, 0), .3, {wi: .5, wo: .5}, 0, 4); continue
        for sd, w in ((-1, wi), (1, wo)): hoof(H, V(b_[0] + sd * .11, b_[1] + .01, .3), V(b_[0] + sd * .14, t[1] - .12, 0), .2, {w: 1.}, sd * .04, (8, 5)[lod])
    return H, C
# ————————————————————————————— malowanie —————————————————————————————
C = {k: lin(srgb(v)) for k, v in dict(zloto='#a9783f', braz='#6b442a', ciemny='#3c2a24', siodlo='#ead7ab', szron='#e8eef0', noga='#d9cdb6', pysk='#4a3832', chrapy='#cbb79c', warga='#241a1a', paszcza='#7a3a44', jezyk='#a85a66', rog='#d8c49a', rog2='#5a4a3c', rogk='#1f1b1c', kopyto='#262122', oko='#1c1210', lod='#a7e6f7').items()}
ICE = np.array([.22, .78, 1.])
BASE = C['zloto']
def body(p, n, ao, tag):
    x, f, z = p[..., 0], p[..., 1], p[..., 2]; w = fbm(p * 1.2); w2 = fbm(p * 3.1 + 5); up = n[..., 2]; q = hinv(p); hd = sm(2.3, 2.6, f)
    a = np.clip((z - np.interp(f, [-2.4, -1.5, .5, 1.6], [2.5, 2.3, 2.1, 2.5])) / np.interp(f, [-2.4, -1.5, .5, 1.6], [1.2, 1.95, 2.9, 2.3]), -1.5, 1.2)
    c = mix(np.broadcast_to(C['zloto'], p.shape), C['braz'], 1 - sm(.2, .62, a + .18 * w)); c = mix(c, C['ciemny'], 1 - sm(-.05, .3, a + .15 * w)); leg = 1 - sm(1.5, 2.0, z + .1 * w); c = mix(c, C['noga'], leg * .9)
    sad = np.exp(-((f + .75) / .62) ** 2) * sm(.6, .85, a + .1 * w2); c = mix(c, C['siodlo'], sad * .92); c = mix(c, C['szron'], sm(.86, 1.05, a + .1 * w2) * np.exp(-((f - .7) / .8) ** 2) * .75); rough = .84 + .05 * w; mouth = 0 * x; lip = 0 * x; nose = 0 * x
    if tag == 1:
        c = mix(c, C['braz'], hd); c = mix(c, C['pysk'], hd * sm(3.3, 3.8, q[..., 1])); c = mix(c, C['chrapy'], sm(4.35, 4.6, q[..., 1] + .06 * w2) * .9); e = np.linalg.norm(p - S.EYE[0], axis=-1); c = mix(c, C['chrapy'] * .8, (1 - sm(.17, .27, e + .03 * w2)) * .7); c = mix(c, C['warga'], 1 - sm(.11, .16, e))
        nose = (1 - sm(.55, 1., np.hypot(x / .27, (q[..., 2] - 4.33) / .3) ** 2)) * sm(4.72, 4.82, q[..., 1]); c = mix(c, C['warga'], nose); mouth = sm(3.45, 3.65, q[..., 1]) * (1 - sm(-.76, -.5, up)) * (1 - sm(4.0, 4.1, q[..., 2])) * (1 - sm(.24, .34, q[..., 0])); lip = sm(4.2, 4.4, q[..., 1]) * (1 - sm(3.95, 4.05, q[..., 2])) * (1 - mouth)
    if tag == 2: c = mix(np.broadcast_to(C['pysk'], p.shape), C['chrapy'], sm(4.1, 4.4, q[..., 1])); mouth = sm(.4, .66, up); lip = sm(.08, .32, up) * (1 - mouth)
    c = mix(c, C['warga'], lip * .75); c = mix(c, C['paszcza'], mouth)
    if tag == 2: c = mix(c, C['jezyk'], mouth * (1 - sm(.08, .14, x)))
    frr = fur(p, n); k = (1 - mouth) * (1 - nose); c = c * (1 + .24 * frr * k + .14 * w2)[..., None] * (.45 + .55 * ao ** 1.1)[..., None]
    return c, np.clip(rough - .38 * mouth - .28 * lip - .42 * nose, .2, .95), (0 * x)[..., None] * ICE, frr * k * .6 + w2 * .2
def strip(kind, u, v):
    z0 = u * 0; one = np.ones(u.shape + (3,)); nz = fbm(np.stack([u * 7, v * 5, z0 + len(kind) * 1.7], -1)); st = noise(np.stack([u * 34, v * 3, z0], -1)); e = np.abs(u - .5) * 2; em = one * 0; ht = st * .4; ro = z0 + .7
    if kind[:3] == 'fur': return lock(kind, u, v)
    if kind == 'horn': rg = np.sin(v * 70 + 3 * nz) * (1 - sm(.35, .75, v)); c = mix(one * C['rog2'], C['rog'], sm(.0, .3, v + .15 * nz)); c = mix(c, C['rogk'], sm(.72, .96, v)) * (1 + .12 * rg + .14 * st)[..., None]; c = mix(c, C['szron'], sm(.1, .4, nz) * (1 - sm(.25, .5, v)) * .5); ro = z0 + .5; ht = rg * .5 + .3 * st
    elif kind == 'crys':       # poroże: ciemna nasada, mleczne końce, światło w pęknięciach
        fac = np.abs(((u * 6) % 1) - .5) * 2; cr = 1 - sm(.0, .08, np.abs(noise(np.stack([u * 7, v * 9, z0 + 3], -1)))); c = mix(one * lin(srgb('#2c3a58')), C['lod'], np.clip(sm(.15, .95, v) * .8 + sm(.86, 1, fac) * .35 + .12 * nz, 0, 1)); em = (cr * .3 + sm(.75, 1, v) * .3)[..., None] * ICE; ro = z0 + .22; ht = cr * .5 + st * .1
    elif kind == 'sail':
        t = np.abs(np.sin(u * 2 * np.pi)); ry = np.abs(((v * 9) % 1) - .5) * 2; c = mix(one * lin(srgb('#2a3350')), lin(srgb('#5b8fb8')), sm(.2, .8, t + .2 * nz)); c = mix(c, C['lod'], sm(.8, 1, t + .12 * nz) * .8); c = mix(c, C['ciemny'], sm(.72, .95, ry) * .7); sp = 1 - sm(.12, .2, cells(np.stack([t * 4, v * 22, z0], -1))); em = (sp * .45 + sm(.82, 1, t) * .2)[..., None] * ICE; ro = z0 + .5; ht = sm(.72, .95, ry) * .7
    elif kind == 'ear': c = mix(one * C['braz'], C['chrapy'], (1 - sm(.3, .7, e)) * sm(.05, .3, v)) * (1 + .2 * st)[..., None]
    elif kind == 'eye':
        r = np.hypot(u - .5, v - .5) * 2; pup = 1 - sm(.0, 1.0, np.hypot((u - .5) / .3, (v - .5) / .13) ** 4); c = mix(one * C['oko'], C['zloto'] * .7, (1 - sm(.4, .85, r)) * .7); c = mix(c, one * .004, pup); em = ((1 - sm(.05, .09, np.hypot(u - .42, v - .62))))[..., None] * np.array([.5, .5, .5]); ro = z0 + .12; ht = z0
    elif kind == 'hoof': c = mix(one * C['ciemny'], C['kopyto'], sm(.2, .45, v)) * (1 + .2 * noise(np.stack([v * 24, u * 3, z0], -1)))[..., None]; c = mix(c, C['rog2'], sm(.7, .95, v) * .5); ro = z0 + .42
    else: c = one * C['warga']
    return c, ro, em, ht
# ————————————————————————————— klipy —————————————————————————————
GUARD = dict(hz=-.1, hp=-1, np=-12, dp=-32, tp=0, tc=0, FLf=.1, FRf=-.1, HLf=-.14, HRf=.1, FLx=.02, FRx=.02, HLx=.02, HRx=.02, ea=.1, mn=.05)
KIT = Mv.Kit(S, GUARD, k=.85, gain={**{a + 'z': .7 for a in Mv.FEET}}, FLOOR=.295, LIE=(-.12, 0), SHUT=6)
low = dict(hz=-.72, hf=-.05, hp=-15, sp=-10, FLf=.4, FRf=-.1, HLf=-.1, HRf=.16, FLx=.12, FRx=.14)
KIT.CLIPS = Mv.Grazer(KIT, 1., dict(walk=3.3, trot=4.6, run=7.6), lift=(.36, .3), EAT={**low, 'np': -38, 'dp': -64}, DRINK={**low, 'hz': -.8, 'np': -42, 'dp': -52}, HEADUP=dict(np=4, dp=-10),
                      REST=dict(hz=-1.62, hf=0, hp=1, sp=-3, np=-14, dp=-30, dy=8, FLf=-.4, FRf=-.25, FLz=-.08, FRz=-.08, FLp=80, FRp=80, FLt=74, FRt=74, HLf=.6, HRf=.7, HLz=-.06, HRz=-.06, HLp=-55, HRp=-55, HLx=.22, HRx=.28, FLx=.08, FRx=.08))
