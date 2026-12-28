# ZIELONA, pradawny las strefy umiarkowanej: atlas (dab, lipa i buk, klon, brzoza, jarzab, paprocie, kwiaty, bluszcz, trzy kory).
# blender -b --factory-startup --python tools/assets/las/zielona_atlas.py -- --out KATALOG
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atlas_lib as A
from atlas_lib import *
argv = sys.argv[sys.argv.index('--') + 1:]; arg = dict(zip(argv[::2], argv[1::2]))
a, b, c, d = .375, .625, .875, .9375
TILES = {'kora_d': (0, 0, .125, 1), 'kora_b': (.125, 0, .25, 1), 'kora_w': (.25, 0, .375, 1),
 'dab1': (a, .75, b, 1), 'dabG': (b, .75, c, 1), 'lip1': (a, .5, b, .75), 'lipG': (b, .5, c, .75), 'klon1': (a, .25, b, .5), 'brz1': (b, .25, c, .5), 'jarz': (a, 0, b, .25), 'sciolka': (b, 0, c, .25),
 'paproc': (c, .75, 1, 1), 'orlica': (c, .5, 1, .75), 'dzwonek': (c, .4375, d, .5), 'zawilec': (d, .4375, 1, .5), 'mak': (c, .375, d, .4375), 'rumianek': (d, .375, 1, .4375), 'chaber': (c, .3125, d, .375), 'jaskier': (d, .3125, 1, .375),
 'glog': (c, .25, d, .3125), 'klos': (d, .25, 1, .3125), 'bluszcz': (c, .125, 1, .25), 'zdzblo': (c, 0, d, .125), 'sloje': (d, .0625, 1, .125), 'huba': (d, 0, 1, .0625)}
start(arg['--out'], TILES, int(arg.get('--size', 2048)), 11); rng = A.rng
DAB = pal(0x33521c, 0x5d8427, 0x96ae3a, 0xccd267); LIP = pal(0x2f5a22, 0x57923a, 0x93c350, 0xd0e07e); KLON = pal(0x566a1c, 0x8f9a2b, 0xcab33a, 0xecd36a); BRZ = pal(0x436a24, 0x74993a, 0xb3c95a, 0xe0e48a); JAR = pal(0x23482c, 0x3f7540, 0x74a552, 0xb4cb74)
PAP = pal(0x265522, 0x4a8a30, 0x8bbb45, 0xc3da70); ORL = pal(0x3c5f1f, 0x6f9130, 0xaab948, 0xd8d478); BLU = pal(0x16351f, 0x2a5a30, 0x4d8043, 0xa9bf86); SUCHE = [pal(0x5b3416, 0x8f5a26, 0xc08a3c, 0xd9b468), pal(0x6a2f14, 0xa04d1f, 0xc97a35, 0xe0a860), pal(0x4a3820, 0x7b6238, 0xa98f58, 0xc9b684)]
KORA = hexc(0x5f4a38); ZOL = hexc(0xe9b52c)

def tone(p, t=.5): return p if t > .15 else [p[1], p[2], p[3], p[3]]
def dark(p): return [mul(p[0], .62), mul(p[0], .85), mul(p[1], .72), mul(p[1], .88)]

def spray(mb, at, az, L, n, lw, p, prof, br, z, nseg=8, spread=1.05, **kw):
    """galazka z liscmi na przemian i jednym na koncu"""
    at = Vector((at[0], at[1], z)); d = Vector((math.cos(az), math.sin(az), .10)); sd = Vector((-d.y, d.x, 0)); tip = at + d * L; twig(mb, at - d * L * .15, tip, .0045, mul(KORA, .7))
    for i in range(n):
        t = (i + .6) / n; s = 1 if i % 2 else -1; q = at.lerp(tip, t); e = d * (.55 + .5 * t) + sd * s * spread * (1 - .45 * t) + Vector((0, 0, rng.uniform(.0, .35))); l = lw[0] * rng.uniform(.80, 1.12) * (1 - .18 * abs(t - .45))
        leaf(mb, q + Vector((0, 0, .012 * (i % 3))), e, (0, 0, 1), l, l * lw[1], tone(p, rng.random()), br * rng.uniform(.86, 1.10) * (.90 + .16 * t), .30, rng.uniform(.3, .8), prof, nseg, **kw)
    leaf(mb, tip, d + Vector((0, 0, .15)), (0, 0, 1), lw[0] * .95, lw[0] * lw[1] * .95, tone(p, rng.random()), br * 1.08, .3, .5, prof, nseg, **kw)

def kepa(n, L, k, lw, p, prof, r, rough=1.0, back=1.0, nseg=8, **kw):
    """plamka korony: ciemne pietro z tylu, jasne galazki rozchodzace sie od srodka, obrys poszarpany"""
    mb = MB(); e = blob(r, rough); s0 = sum(e(i * .628) for i in range(10)) / 10
    for q in spots(int(n * back), e, .92): spray(mb, q * .92, math.atan2(q.y, q.x) + rng.uniform(-.9, .9), L * 1.1, k, (lw[0] * 1.12, lw[1]), dark(p), prof, rng.uniform(.8, 1.05), -.17, max(4, nseg // 2), **kw)
    for q in spots(n, e, .90):
        u = q.length / s0; az = math.atan2(q.y, q.x) + rng.uniform(-.75, .75) if u > .18 else rng.uniform(0, 6.28); light = .84 + .16 * (q.y / s0) + .10 * (1 - u); spray(mb, q - Vector((math.cos(az), math.sin(az), 0)) * L * .45, az, L * rng.uniform(.85, 1.12), k, lw, p, prof, light, (1 - u * u) * .15, nseg, **kw)
    return mb

# ------------------------------------------------------------------------------------------------- liscie drzew
K = dict(cols=(-1, -.5, 0, .5, 1))
kafel('dab1', kepa(15, .150, 5, (.150, .60), DAB, p_dab, .395, 1.2, 1.0, 22, nerwy=5)); kafel('dabG', kepa(52, .085, 4, (.083, .60), DAB, p_dab, .435, .9, .7, 16))
kafel('lip1', kepa(17, .150, 5, (.128, .86), LIP, p_serce, .395, 1.2, 1.0, 12, zab=.10, nerwy=4)); kafel('lipG', kepa(58, .082, 4, (.072, .84), LIP, p_serce, .435, .9, .7, 6))

def klon(mb, c0, az, sz, p, br, z):
    """lisc klonu: 5 klap z ostrymi zabkami"""
    c0 = Vector((c0[0], c0[1], z))
    for i, (o, l) in enumerate(((-1.95, .50), (1.95, .50), (-1.0, .82), (1.0, .82), (0, 1.0))):
        a_ = az + o; leaf(mb, c0 + Vector((0, 0, .003 * i)), (math.cos(a_), math.sin(a_), .10), (0, 0, 1), sz * .62 * l, sz * .36 * (.75 + .25 * l), p, br * (.92 + .04 * i), .22, .35, lambda t: max(0, (1 - t) ** .75 * min(1, .55 + 2.2 * t)) * (1 + .22 * math.sin(t * 15)), 9, trans=.85)
    twig(mb, c0 - Vector((math.cos(az), math.sin(az), 0)) * sz * .42, c0, .004, mul(p[2], .8))
def klony(n, sz, r):
    mb = MB(); e = blob(r, 1.1)
    for q in spots(int(n * 1.1), e, .95): klon(mb, q, math.atan2(q.y, q.x) + rng.uniform(-.8, .8), sz * 1.1, dark(KLON), rng.uniform(.8, 1.05), -.17)
    for q in spots(n, e, 1.0): u = q.length / r; klon(mb, q, math.atan2(q.y, q.x) + rng.uniform(-.7, .7), sz * rng.uniform(.82, 1.1), tone(KLON, rng.random()), .84 + .16 * q.y / r + rng.uniform(-.06, .10), (1 - u * u) * .15 + rng.uniform(0, .02))
    return mb
kafel('klon1', klony(46, .165, .395))

def brzoza():   # zwisajace, cienkie witki; gora kafla = nasada
    mb = MB()
    for pt in range(2):
        for i in range((15, 21)[pt]):
            x0 = rng.uniform(-.15, .15); x1 = rng.uniform(-.40, .40); y0 = .46 - rng.random() * .22 - abs(x0) * .3; y1 = max(-.47, y0 - rng.uniform(.38, .82) * (1 - abs(x1) * .75)); P = []; m = 12; z = -.12 if pt == 0 else rng.uniform(.0, .12)
            for k in range(m + 1): t = k / m; P.append(Vector((x0 + (x1 - x0) * (1 - (1 - t) ** 2.2) * .95, y0 + .05 * math.sin(t * 3.1) + (y1 - y0) * t ** 1.25, z)))
            for k in range(m): twig(mb, P[k], P[k + 1], .0034 * (1 - .6 * k / m), mul(KORA, .55))
            for k in range(1, m + 1):
                for s in (-1, 1):
                    if rng.random() < .12: continue
                    l = rng.uniform(.040, .058); leaf(mb, P[k] + Vector((0, 0, .008)), (s * rng.uniform(.5, 1), -rng.uniform(.35, .95), .2), (0, 0, 1), l, l * .74, dark(BRZ) if pt == 0 else tone(BRZ, rng.random()), rng.uniform(.82, 1.12) + .10 * P[k].y, .3, .5, lambda t: min(1, .35 + 3.4 * t) * (1 - t) ** .75, 6, .85)
    return mb
kafel('brz1', brzoza())

def pierzasty(mb, at, az, L, p, br, z, pary=6):
    at = Vector((at[0], at[1], z)); d = Vector((math.cos(az), math.sin(az), .06)); sd = Vector((-d.y, d.x, 0)); twig(mb, at, at + d * L, .0038, mul(p[2], .75))
    for i in range(pary):
        t = .22 + .72 * i / pary; l = L * .42 * math.sin(math.pi * (.22 + .66 * t)) ** .7
        for s in (-1, 1): leaf(mb, at + d * L * t, d * .55 + sd * s + Vector((0, 0, .12)), (0, 0, 1), l, l * .36, p, br * rng.uniform(.9, 1.08) * (.9 + .2 * t), .3, .35, p_dlugi, 10, zab=.12)
    leaf(mb, at + d * L, d, (0, 0, 1), L * .36, L * .13, p, br * 1.1, .3, .4, p_dlugi, 8)
def jarzab():
    mb = MB(); e = blob(.40, 1.1)
    for q in spots(20, e, .9): pierzasty(mb, q * .85, math.atan2(q.y, q.x) + rng.uniform(-.9, .9), .22, dark(JAR), rng.uniform(.8, 1.05), -.17)
    for q in spots(21, e, .82): u = q.length / .4; pierzasty(mb, q * .72, math.atan2(q.y, q.x) + rng.uniform(-.7, .7), rng.uniform(.18, .235), tone(JAR, rng.random()), .86 + .16 * q.y / .4, (1 - u * u) * .13)
    for q in ((-.17, .10), (.15, -.05), (-.02, -.22), (.05, .24)):   # baldachy czerwonych owocow
        for i in range(26): a_ = i * 2.4; r = .066 * math.sqrt(i / 26); s = rng.uniform(.92, 1.08); ball(mb, (q[0] + r * math.cos(a_), q[1] + r * math.sin(a_), .20 + .02 * (1 - i / 26)), .0135 * s, hexc((0xd2401a, 0xc62a16, 0xe8652a)[i % 3]), 1.7)
    return mb
kafel('jarz', jarzab())

# ------------------------------------------------------------------------------------------------- podszyt
def lisc_paproci(p, pary, dwa, trojkat):
    """lisc zlozony wzdluz pionu kafla: nasada u dolu; dwa = odcinki znow pierzaste"""
    mb = MB(); twig(mb, (0, -.5, 0), (0, .47, 0), .0065, mul(p[1], .7), .002)
    for i in range(pary):
        t = (i + .5) / pary; y = -.47 + .95 * t ** .96; w = .232 * ((1 - t) ** .75 * min(1, .35 + 3.4 * t) if trojkat else math.sin(math.pi * min(1, (t * .93 + .07) ** .66)) ** .85)
        for s in (-1, 1):
            d = Vector((s, .30 + .55 * t, .08)).normalized(); q = Vector((0, y, .004)); br = .84 + .24 * t
            if not dwa or w < .05: leaf(mb, q, d, (0, 0, 1), w * 1.05, .042, p, br, .3, .5, p_dlugi, 6); continue
            m = 9; twig(mb, q, q + d * w, .003, mul(p[2], .8)); sd = Vector((-d.y, d.x, 0))
            for k in range(m):
                u = (k + .4) / m; l = (.034 if trojkat else .026) * (1 - u) ** .6 + .006
                for z in (-1, 1): leaf(mb, q + d * w * u, d * .45 + sd * z, (0, 0, 1), l, l * .52, p, br * rng.uniform(.9, 1.08) * (.88 + .22 * u), .25, .3, p_owal, 4)
            leaf(mb, q + d * w * .93, d, (0, 0, 1), .022, .010, p, br, .2, .2, p_owal, 4)
    return mb
kafel('paproc', lisc_paproci(PAP, 24, True, False), True); kafel('orlica', lisc_paproci(ORL, 13, True, True), True)

def kwiat(typ):
    mb = MB(); Z = (0, 0, 1)
    if typ == 'dzwonek':     # gron dzwonkow pochylony w jedna strone, widok z boku
        L = pal(0x3a3fa0, 0x5a63d0, 0x8a92f0, 0xc3c4ff); P = [Vector((.20 * math.sin(t * 1.5) * t - .10, -.5 + .92 * t, 0)) for t in [i / 10 for i in range(11)]]
        for q, r in zip(P, P[1:]): twig(mb, q, r, .013, hexc(0x5c8a44), .010)
        for i in range(11):
            t = .30 + .68 * i / 11; j = min(9, int(t * 10)); q = P[j].lerp(P[j + 1], t * 10 - j); s = (1, -1, .7)[i % 3]; e = q + Vector((s * .13 * (1.25 - t), -.05, .06)); twig(mb, q, e, .007, hexc(0x54588f)); l = .20 * (1.18 - .5 * t)
            for k in range(-2, 3): leaf(mb, e, (s * .14 + k * .20, -1, .10 * (2 - abs(k))), Z, l, l * .42, L, .84 + .06 * (k + 2), .25, -.9, lambda t: min(1, .55 + t) * (1 - max(0, t - .82) * 3.4), 6, .7)
    elif typ in ('zawilec', 'jaskier'):
        L = pal(0xc9cfe0, 0xeef0f4, 0xffffff, 0xfff6e2) if typ == 'zawilec' else pal(0xd59a10, 0xf5c71c, 0xffe24a, 0xfff08a); n = 7 if typ == 'zawilec' else 5
        for k in range(n): a_ = k * 6.2832 / n + .2; leaf(mb, (0, 0, .002 * k), (math.cos(a_), math.sin(a_), .22), Z, .44, .25 if n == 7 else .40, L, rng.uniform(.93, 1.05), .25, .75, p_owal, 7, .75)
        for k in range(26): a_ = k * 2.4; r = .11 * math.sqrt(k / 26); ball(mb, (r * math.cos(a_), r * math.sin(a_), .10), .020, ZOL if typ == 'zawilec' else hexc(0xe08a10), 1.5, 6)
    elif typ == 'mak':
        L = pal(0x8f1410, 0xd62c18, 0xf4542c, 0xff8a56)
        for k in range(4): a_ = k * 1.5708 + .4; leaf(mb, (0, 0, .012 * (k % 2)), (math.cos(a_), math.sin(a_), .30), Z, .46, .62, L, rng.uniform(.92, 1.05), .28, .75, p_owal, 9, .85, zab=.05)
        ball(mb, (0, 0, .12), .075, hexc(0x3c4a24), 1.5); [ball(mb, (.115 * math.cos(k * .45), .115 * math.sin(k * .45), .11), .016, hexc(0x1c1418), 1.4, 6) for k in range(14)]
    elif typ == 'rumianek':
        L = pal(0xc8ccd8, 0xf3f3ee, 0xffffff, 0xffffff)
        for k in range(17): a_ = k * 6.2832 / 17; leaf(mb, (.05 * math.cos(a_), .05 * math.sin(a_), .002 * (k % 3)), (math.cos(a_), math.sin(a_), .06), Z, .39 * rng.uniform(.92, 1.05), .105, L, rng.uniform(.90, 1.04), .2, .45, lambda t: min(1, .5 + 1.4 * t) * (1 if t < .85 else .7), 6, .7)
        for k in range(48): a_ = k * 2.4; r = .125 * math.sqrt(k / 48); ball(mb, (r * math.cos(a_), r * math.sin(a_), .10 - r * .3), .019, ZOL, 1.6, 6)
    elif typ == 'chaber':
        L = pal(0x263a9a, 0x3f63d8, 0x6f95f4, 0xb0c6ff)
        for k in range(11):
            a_ = k * 6.2832 / 11
            for o in (-.22, 0, .22): leaf(mb, (.07 * math.cos(a_), .07 * math.sin(a_), .002 * k), (math.cos(a_ + o), math.sin(a_ + o), .12), Z, .38 * rng.uniform(.88, 1.05), .095, L, rng.uniform(.88, 1.08), .3, .5, lambda t: .25 + .75 * t if t < .8 else 1 - (t - .8) * 4, 6, .7)
        for k in range(20): a_ = k * 2.4; r = .085 * math.sqrt(k / 20); ball(mb, (r * math.cos(a_), r * math.sin(a_), .10), .020, hexc(0x5a2f8a), 1.6, 6)
    elif typ == 'glog':       # baldach bialo-rozowych kwiatow z listkami
        for k in range(9): a_ = k * .7; leaf(mb, (.22 * math.cos(a_), .22 * math.sin(a_), -.06), (math.cos(a_), math.sin(a_), 0), Z, .24, .17, JAR, .95, .3, .4, p_dab, 14)
        for q in spots(15, lambda a_: .37):
            n0 = Vector((q.x * .7, q.y * .7, .9)).normalized(); o = Vector((q.x, q.y, .10 - q.length * .3)); x_ = n0.cross(Vector((0, 1, 0))).normalized(); y_ = n0.cross(x_)
            for k in range(5): a_ = k * 1.2566 + q.x * 9; leaf(mb, o, x_ * math.cos(a_) + y_ * math.sin(a_) + n0 * .25, n0, .088, .082, pal(0xe8a8b8, 0xfbe2e6, 0xffffff, 0xffffff), rng.uniform(.92, 1.05), .2, .6, p_owal, 5, .7)
            [ball(mb, o + n0 * .03 + (x_ * math.cos(k * 1.05) + y_ * math.sin(k * 1.05)) * .022, .009, hexc(0xc85a4a), 1.4, 5) for k in range(6)]
    elif typ == 'klos':       # wiecha trawy
        P = pal(0x8a7a3c, 0xbfa85a, 0xe0cd84, 0xf4e6ac); twig(mb, (0, -.5, 0), (.03, .30, 0), .010, hexc(0x9a9a50), .006)
        for i in range(30): t = i / 30; s = 1 if i % 2 else -1; w = .26 * (1 - t) + .05; e = Vector((s * w * .8, .22 + t * .1, .06)); q = Vector((.03 * t, -.22 + .60 * t, 0)); twig(mb, q, q + e * .7, .004, hexc(0xa89a58)); [leaf(mb, q + e * u, e.normalized() + Vector((0, .5, .1)), Z, .085, .034, P, rng.uniform(.85, 1.1), .3, .3, p_owal, 4, .6) for u in (.35, .55, .75)]
        for i in range(5): leaf(mb, (.03, .32, 0), (rng.uniform(-.3, .3), 1, .1), Z, .15, .034, P, 1, .3, .3, p_owal, 4, .6)
    return mb
for k in ('dzwonek', 'zawilec', 'mak', 'rumianek', 'chaber', 'jaskier', 'glog', 'klos'): kafel(k, kwiat(k), k in ('dzwonek', 'klos'))

def bluszcz():
    mb = MB(); e = blob(.47, .8); prof = lambda t: (min(1, .75 + t * 2) * (1 - t) ** .62) * (1 - .34 * math.sin(math.pi * min(1, max(0, (t - .22) / .30))))
    for i in range(4): x = rng.uniform(-.2, .2); twig(mb, (x * .4, -.48, -.05), (x * 1.6, .46, -.02), .010, mul(KORA, .7))
    for q in spots(24, e, 1): leaf(mb, (q.x, q.y + .06, -.10), (rng.uniform(-.8, .8), -1, .1), (0, 0, 1), .17, .15, dark(BLU), rng.uniform(.8, 1), .2, .3, prof, 14)
    for q in spots(36, e, 1): l = rng.uniform(.13, .19); leaf(mb, (q.x, q.y + .08, .02 + .06 * rng.random()), (rng.uniform(-.9, .9), -rng.uniform(.5, 1), .25), (0, 0, 1), l, l * .95, tone(BLU, rng.random() * 1.6), rng.uniform(.85, 1.12), .22, .5, prof, 16, .55, nerwy=5)
    return mb
kafel('bluszcz', bluszcz())

def sciolka():
    mb = MB(); i = 0
    for q in [Vector((math.sqrt(rng.random()) * .43 * math.cos(a_), 0, 0)) + Vector((0, math.sqrt(rng.random()) * .43 * math.sin(a_), 0)) for a_ in [rng.uniform(0, 6.283) for _ in range(150)]]:
        i += 1; an = rng.uniform(0, 6.283); l = rng.uniform(.085, .14); k = rng.random(); p = SUCHE[int(rng.random() * 3)] if k < .86 else DAB
        leaf(mb, (q.x - .5 * l * math.cos(an), q.y - .5 * l * math.sin(an), i * .0012), (math.cos(an), math.sin(an), .03), (0, 0, 1), l, l * (.58 if k < .5 else .8), p, rng.uniform(.6, 1.0), .22, rng.uniform(-.4, .5), p_dab if k < .5 else p_serce, 18 if k < .5 else 8, .3)
    for i in range(9): an = rng.uniform(0, 6.28); q = Vector((rng.uniform(-.28, .28), rng.uniform(-.28, .28), .19)); v = Vector((math.cos(an), math.sin(an), 0)) * rng.uniform(.06, .13); twig(mb, q - v, q + v, .006, mul(KORA, rng.uniform(.6, 1)))
    for i in range(6): q = (rng.uniform(-.3, .3), rng.uniform(-.3, .3), .2); ball(mb, q, .017, hexc(0x8a6a2c), 1.6, 8, 1.3)
    return mb
kafel('sciolka', sciolka())

# ------------------------------------------------------------------------------------------------- kafle kryjace: zdzblo, sloje, huba
def kryjacy(name, f):
    u0, v0, u1, v1 = TILES[name]; x0, y0, x1, y1 = (int(round(t * A.S)) for t in (u0, v0, u1, v1)); w, h = x1 - x0, y1 - y0; Y, X = np.mgrid[0:h, 0:w]; col, tr = f((X + .5) / w, (Y + .5) / h, np.random.default_rng(5)); A.COL[y0:y1, x0:x1, :3] = np.clip(col, 0, 1); A.COL[y0:y1, x0:x1, 3] = 1; A.NM[y0:y1, x0:x1, 2] = tr
def f_zdz(x, y, r): c0 = ramp(y, hexc(0x223d16), hexc(0x4d7a26), hexc(0x86a93a), hexc(0xc7cf6c)); n = np.sin(x * 26) * .05 + np.exp(-((x - .5) / .06) ** 2) * .22; return c0 * (1 + n)[..., None] * (.92 + .16 * (x < .5))[..., None], .35 + .55 * y
def f_sloje(x, y, r):
    d = np.hypot(x - .47, y - .52) * 2; a_ = np.arctan2(y - .52, x - .47); q = d + .025 * np.sin(3 * a_ + 1) + .02 * np.sin(7 * a_); g = .5 + .5 * np.sin(q * 60 + 3 * np.sin(q * 9)); cr = np.clip(1 - np.abs(np.sin(a_ * 2.5 + .6)) * 14 * (d + .05), 0, 1); c0 = lay(ramp(g, hexc(0x7d5226), hexc(0xb98a4c), hexc(0xd8b479)), hexc(0x2c1c10), cr * .8); return lay(c0, hexc(0x4a3220), np.clip((d - .84) * 9, 0, 1)), 0 * x
def f_huba(x, y, r): g = .5 + .5 * np.sin(y * 34 + 1.4 * np.sin(x * 9)); c0 = ramp(y, hexc(0x3c2a1c), hexc(0x8a5a30), hexc(0xb98446), hexc(0xefdcb0)); return c0 * (.78 + .36 * g)[..., None], 0 * x
kryjacy('zdzblo', f_zdz); kryjacy('sloje', f_sloje); kryjacy('huba', f_huba)

# ------------------------------------------------------------------------------------------------- kory
def kora_debu():
    h, w = size('kora_d'); r = np.random.default_rng(3); wp = pnoise(h, w, r, 1, 2, 2.2, 1); wq = pnoise(h, w, r, 1, 1.5, 2.0, 2); n = pnoise(h, w, r, 1, 1.4, 1.2, 5); big = pnoise(h, w, r, 1, 2, 2.6, 2)
    e1, f1, v1 = worley(h, w, r, 6, 11, wp * .22, wq * .20); e2, f2, v2 = worley(h, w, r, 11, 46, wq * .3, wp * .5)   # podluzne plyty, na nich drobne spekania
    plate = np.clip(e1 * 1.75, 0, 1) ** .85; crack = np.clip(e2 * 3.4, 0, 1); hgt = np.clip(plate * (.62 + .22 * v1) + .14 * crack * plate + .06 * n * plate, 0, 1)
    c0 = ramp(np.clip(hgt * 1.05, 0, 1), hexc(0x18130e), hexc(0x43372a), hexc(0x6f6250), hexc(0x968a74)); c0 = c0 * (.84 + .30 * v1 + .10 * np.clip(big, -1, 1))[..., None]; c0 = lay(c0, hexc(0x8d9a78), np.clip(n * .5 + big * .6 - .75, 0, 1) * .5 * plate); kolumna('kora_d', hgt, c0)
def kora_buka():
    h, w = size('kora_b'); r = np.random.default_rng(8); big = pnoise(h, w, r, 1, 1.4, 2.0, 2); n = pnoise(h, w, r, 1, .55, 1.3, 6); por = pnoise(h, w, r, .45, 3.2, 1.0, 9); e, f, v = worley(h, w, r, 6, 44, big * .4, n * .3)
    hgt = np.clip(.62 + .10 * n + .06 * big - .22 * np.clip(por - 1.35, 0, 1), 0, 1); c0 = ramp(np.clip(.5 + .22 * big + .13 * n, 0, 1), hexc(0x5e6058), hexc(0x8d8f82), hexc(0xb4b3a2)); lich = np.clip((.36 - f) * 7, 0, 1) * (v > .74); c0 = lay(c0, hexc(0xc9cfb4), lich * .62); c0 = lay(c0, hexc(0x6e8648), np.clip(big * .7 + n * .35 - .9, 0, 1) * .6); c0 = lay(c0, hexc(0x4a463c), np.clip(por - 1.35, 0, 1) * .75)
    kolumna('kora_b', hgt, c0, 1.2)
def kora_brzozy():
    h, w = size('kora_w'); r = np.random.default_rng(21); big = pnoise(h, w, r, 1, 1.6, 2.0, 2); n = pnoise(h, w, r, .3, 2.2, 1.1, 8); len_ = pnoise(h, w, r, .26, 5.2, .9, 10); e, f, v = worley(h, w, r, 3, 15, big * .25, n * .10)
    X = (np.arange(w) / w * 3)[None] + 0 * f; romb = np.clip((.34 - f * (1 + .9 * v)) * 9, 0, 1) * (v > .60); hgt = np.clip(.74 + .05 * n - .5 * romb - .3 * np.clip(len_ - 1.2, 0, 1), 0, 1)
    c0 = ramp(np.clip(.55 + .25 * big + .12 * n, 0, 1), hexc(0xb7a98f), hexc(0xe2dccd), hexc(0xf6f3ea)); c0 = lay(c0, hexc(0x3a322c), np.clip((len_ - 1.15) * 2.2, 0, 1) * .85); c0 = lay(c0, hexc(0x17130f), np.clip(romb * 1.5 + romb * n * .4, 0, 1)); kolumna('kora_w', hgt, c0, 1.2)
kora_debu(); kora_buka(); kora_brzozy(); zapisz('zielona')
