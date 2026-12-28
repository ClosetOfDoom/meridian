# VELIN, swiat mgiel i bazaltu: atlas (okolki skrzypow drzewiastych, cyprysy, rozety smoczych drzew, wrzosy, welnianka, torfowce, bazalt, biale osady goracych zrodel, mur portowy).
# blender -b --factory-startup --python tools/assets/las/velin_atlas.py -- --out KATALOG
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atlas_lib as A
from atlas_lib import *
from velin_kafle import KAFLE as TILES
argv = sys.argv[sys.argv.index('--') + 1:]; arg = dict(zip(argv[::2], argv[1::2]))
start(arg['--out'], TILES, int(arg.get('--size', 2048)), 41); rng = A.rng
MIEDZ = pal(0x23403f, 0x3f6d64, 0x6f9d86, 0xb9d3a8); CYP = pal(0x2a2f1c, 0x4d5430, 0x7d8048, 0xb7ad68); ROZ = pal(0x2f4a4c, 0x55787a, 0x8ba9a2, 0xc9d8c6); DR = hexc(0x57463c); Z = (0, 0, 1)
WR = pal(0x5a2467, 0x8d3f96, 0xc06cc0, 0xeeb2e4); WR2 = pal(0x7a2348, 0xb03f68, 0xdc7f98, 0xffcfd4); LW = pal(0x2c3322, 0x4a5534, 0x77804c, 0xa9a66c)
ciem = lambda p: [mul(p[0], .6), mul(p[0], .85), mul(p[1], .75), mul(p[1], .9)]

def skrzyp():   # okolek skrzypu: czlonowana os i wiotkie, zwieszone pedy z ciemnymi kolnierzami; kafel 1:4, nasada u dolu
    mb = MB(); hw = .115
    for pt in (0, 1):
        for i in range(17):
            y = -.49 + .95 * (i + .3 * pt) / 17; t = y + .49; w = hw * min(1, .5 + 2.4 * t) * (1 - t ** 2.2) ** .7 + .012
            for s in (-1, 1):
                for k in range(3):
                    a_ = rng.uniform(.45, 1.25); L = min(.20, w * rng.uniform(.8, 1.12) / math.sin(a_)); p = Vector((0, y, (-.05, .012)[pt] + .004 * k)); e = Vector((s * math.sin(a_), math.cos(a_), 0)); m = 5
                    for j in range(m):   # czlony
                        q = p + e * L / m; twig(mb, p, q, .0036 * (1 - .12 * j), mix((MIEDZ, ciem(MIEDZ))[pt == 0][1 + (j > 2)], MIEDZ[3], .25 * (j / m)), .0030 * (1 - .12 * j), 4); ball(mb, q, .0046 * (1 - .1 * j), hexc(0x3a2b22), 1.2, 5); p = q; e = (e + Vector((0, -.10 * s * 0 - .07, 0))).normalized()
    for i in range(18): y = -.49 + .95 * i / 18; twig(mb, (0, y, .03), (0, y + .052, .03), .0105 * (1 - .75 * (y + .49)), MIEDZ[2], .0095 * (1 - .75 * (y + .49)), 7); ball(mb, (0, y, .03), .0135 * (1 - .72 * (y + .49)), hexc(0x2e211a), 1.4, 7, .6)
    return mb
kafel('skrzyp', skrzyp(), True)

def cyprys():   # luskowate wachlarze, wierzch zlotawy od soli
    mb = MB(); e = blob(.44, 1)
    for pt, nn in ((0, 26), (1, 30)):
        for q in spots(nn, e, .95):
            az = math.atan2(q.y, q.x) + rng.uniform(-.5, .5); d_ = Vector((math.cos(az), math.sin(az), 0)); z = -.12 if pt == 0 else .05 * (1 - q.length); P = ciem(CYP) if pt == 0 else CYP
            for k in range(9):
                an = az + (k / 8 - .5) * 2.0; dd = Vector((math.cos(an), math.sin(an), rng.uniform(0, .35))); L = .13 * rng.uniform(.7, 1.1) * (1 - .25 * abs(k / 4 - 1)); twig(mb, (q.x, q.y, z), Vector((q.x, q.y, z)) + dd * L, .0045, P[1])
                for j in range(8): t = .15 + .85 * j / 8; sd = Vector((-dd.y, dd.x, .1)); [leaf(mb, Vector((q.x, q.y, z + .004)) + dd * L * t, dd * .9 + sd * s, Z, .030 * (1.2 - .5 * t), .015, P, rng.uniform(.8, 1.15) * (.9 + .25 * t), .3, .2, p_owal, 3, .45, cols=(-1, 0, 1)) for s in (-1, 1)]
    return mb
kafel('cyprys', cyprys())

def rozeta():   # smocze drzewo: gesta parasolowa tarcza z rozet mieczowatych lisci
    mb = MB(); e = blob(.40, .8)
    for pt, nn in ((0, 9), (1, 11)):
        for q in spots(nn, e, .92):
            z = -.10 if pt == 0 else .06 * (1 - q.length); P = ciem(ROZ) if pt == 0 else ROZ
            for k in range(30):
                a_ = k * 2.399963; el = .15 + .75 * (k / 30); d_ = (math.cos(a_) * math.cos(el), math.sin(a_) * math.cos(el), math.sin(el)); leaf(mb, (q.x, q.y, z + .002 * k), d_, Z, .165 * rng.uniform(.85, 1.1), .021, P, rng.uniform(.82, 1.12) * (.85 + .2 * k / 30), .35, .25, p_zdzblo, 5, .5, cols=(-1, 0, 1))
            if pt and rng.random() < .5: [ball(mb, (q.x + rng.uniform(-.03, .03), q.y + rng.uniform(-.03, .03), z + .10), .010, hexc(0xb03a1e), 1.6, 6) for _ in range(7)]
    return mb
kafel('rozeta', rozeta())

def wrzos(P, n, gest):   # kepka wrzosu z gory i z ukosa: galazki obsypane dzwonkami
    mb = MB(); e = blob(.42, 1)
    for q in spots(46, e, .86):   # zielony spod: krzewinka jest gesta, przez kwiaty nie widac gruntu
        for k in range(16): a_ = k * 2.4 + rng.uniform(-.3, .3); leaf(mb, (q.x, q.y, -.12), (math.cos(a_), math.sin(a_), rng.uniform(.1, .6)), Z, rng.uniform(.06, .10), .016, LW, rng.uniform(.55, .85), .2, .1, p_zdzblo, 2, .4, cols=(-1, 0, 1))
    for q in spots(n, e, .96):
        az = math.atan2(q.y, q.x) + rng.uniform(-.9, .9); d_ = Vector((math.cos(az) * .7, math.sin(az) * .7, .5)); L = rng.uniform(.15, .24); p = q - d_ * L * .5; twig(mb, p, p + d_ * L, .004, DR); K = P if rng.random() < gest else LW
        for k in range(22):
            t = .10 + .9 * k / 22; an = k * 2.4; o = Vector((math.cos(an), math.sin(an), .3)); pp = p + d_ * L * t
            if t < .38: leaf(mb, pp, o + d_, Z, .030, .009, LW, rng.uniform(.8, 1.1), .2, .1, p_zdzblo, 2, .4, cols=(-1, 0, 1))
            else: ball(mb, pp + o * .019 * (1.25 - .7 * t), .0165 * (1.3 - .6 * t), mix(K[1], K[3], rng.uniform(.1, .85)), 1.5, 5, 1, .5)
    return mb
kafel('wrzos', wrzos(WR, 104, .90)); kafel('wrzosiec', wrzos(WR2, 96, .80))

def paproc():   # plaski lisc paproci drzewiastej, miedziany w mlodej czesci; kafel 1:2, nasada u dolu
    mb = MB(); P = pal(0x23382a, 0x3f6243, 0x77905a, 0xc08a52); twig(mb, (0, -.5, 0), (0, .47, 0), .009, hexc(0x4a2f22), .003)
    for i in range(27):
        t = (i + .5) / 27; y = -.44 + .90 * t; w = .235 * math.sin(math.pi * min(1, .16 + t * .86)) ** .75
        for s in (-1, 1):
            d_ = Vector((s * math.cos(.42), math.sin(.42), 0)); m = max(3, int(w / .017)); twig(mb, (0, y, 0), Vector((0, y, 0)) + d_ * w, .0026, P[1])
            for k in range(m): u = (k + .5) / m; [leaf(mb, Vector((0, y, .004)) + d_ * w * u, (d_.x * .35, .9 * v, .12), Z, .036 * (1.1 - .75 * u), .015, P, rng.uniform(.85, 1.1) * (.85 + .3 * t), .3, .2, p_owal, 3, .75, cols=(-1, 0, 1)) for v in (-1, 1)]
    return mb
kafel('paproc', paproc(), True)

def welnianka():   # lan welnianki: jasne kity puchu na cienkich lodygach
    mb = MB(); S1 = pal(0x5c5a34, 0x8b8450, 0xb7a86c, 0xd9c892); B_ = pal(0xb9b6ae, 0xdcd9d0, 0xf4f1ea, 0xffffff)
    for i in range(15): x = rng.uniform(-.09, .09); a_ = 1.5708 + rng.uniform(-.30, .30); L = rng.uniform(.45, .85); leaf(mb, (x, -.49, 0), (math.cos(a_), math.sin(a_), .1), Z, L, .012, S1, rng.uniform(.8, 1.1), .2, .35, p_zdzblo, 6, .5, cols=(-1, 0, 1))
    for i in range(7):
        x = -.10 + .20 * i / 6; h = rng.uniform(.62, .90); q = Vector((x * 1.05, -.49 + h, .03)); twig(mb, (x * .4, -.49, 0), q, .0035, S1[1])
        for k in range(46): a_ = rng.uniform(0, 6.28); leaf(mb, q, (math.cos(a_) + .35, math.sin(a_) * .8 - .25, rng.uniform(-.2, .6)), Z, rng.uniform(.035, .062), .010, B_, rng.uniform(.88, 1.08), .1, .3, p_zdzblo, 2, .8, cols=(-1, 0, 1))
    return mb
kafel('welnianka', welnianka(), True)

def torf():   # torfowce: poduszki gwiazdek od wina po bursztyn, rosiczki
    mb = MB(); K = [pal(0x5b1420, 0x8f2a2c, 0xc25540, 0xe99a6a), pal(0x6a5a1c, 0x9c8a30, 0xc9b850, 0xeee08e), pal(0x3c5a34, 0x64854a, 0x95ad66, 0xd2d99c)]; e = blob(.44, 1)
    for q in spots(150, e, .98):
        P = K[int((math.sin(q.x * 9 + 1) + math.sin(q.y * 11 + q.x * 5)) * .75 + 1.5) % 3]; h = .05 * (1 - (q.length / .46) ** 2)
        for k in range(11): a_ = k * 2.4 + q.x * 30; leaf(mb, (q.x, q.y, h + .002 * k), (math.cos(a_), math.sin(a_), .15 + .06 * k), Z, .046, .017, P, rng.uniform(.8, 1.12), .2, .6, p_zdzblo, 3, .5, cols=(-1, 0, 1))
    for q in spots(5, lambda a_: .30):
        for k in range(7):
            a_ = k * .9 + q.x; p = Vector((q.x, q.y, .08)); v = Vector((math.cos(a_), math.sin(a_), .3)); twig(mb, p, p + v * .06, .004, hexc(0xa03a30)); ball(mb, p + v * .068, .016, hexc(0xc8402e), 1.3, 7, .5, .6); [ball(mb, p + v * .068 + Vector((.018 * math.cos(j), .018 * math.sin(j), .012)), .0035, hexc(0xffd9b0), 1.8, 4) for j in range(6)]
    return mb
kafel('torf', torf())

def zwir():   # rozrzucone czarne otoczaki i igliwie skrzypow
    mb = MB()
    for q in spots(70, lambda a_: .46): g_ = rng.uniform(.6, 1.5); ball(mb, (q.x, q.y, 0), rng.uniform(.012, .040), mul(hexc(0x3b3f47), g_), 1.25, 9, .6, 0)
    for i in range(46): a_ = rng.uniform(0, 6.28); q = Vector((rng.uniform(-.38, .38), rng.uniform(-.38, .38), .04)); twig(mb, q, q + Vector((math.cos(a_), math.sin(a_), 0)) * rng.uniform(.05, .13), .0035, mix(hexc(0x8a7550), hexc(0x4f6a55), rng.random()))
    return mb
kafel('zwir', zwir())
def krzak():   # woskownica: miedziane, polyskliwe listki na gietkich pedach; nasada u dolu
    mb = MB(); P = pal(0x46311e, 0x7d5a2c, 0xb98a40, 0xe6c47a)
    for i in range(11):
        a_ = 1.5708 + (i / 10 - .5) * 1.7; q = Vector((rng.uniform(-.05, .05), -.48, rng.uniform(-.04, .04))); L = rng.uniform(.62, .92)
        for j in range(9):
            a_ += rng.uniform(-.12, .12); r = q + Vector((math.cos(a_), math.sin(a_), 0)) * L / 9; twig(mb, q, r, .0065 * (1 - .09 * j), DR)
            if j > 1: [leaf(mb, q.lerp(r, .5), (math.cos(a_ + s * .9), math.sin(a_ + s * .9), .3), Z, .085, .032, P if rng.random() < .75 else MIEDZ, rng.uniform(.82, 1.12), .3, .3, p_owal, 5, .7) for s in (-1, 1)]
            q = r
    return mb
kafel('krzak', krzak(), True)
def dzwonek():   # latarnica: blada, od srodka swiecaca czasza (nocny kwiat torfowisk)
    mb = MB(); P = pal(0x2f86a0, 0x6cc6d2, 0xb7eef0, 0xf4ffff)
    for k in range(7): a_ = k * .8976; leaf(mb, (0, 0, .004 * k), (math.cos(a_), math.sin(a_), .3), Z, .46, .27, P, rng.uniform(.95, 1.05), .3, .5, p_serce, 7, .9)
    for k in range(14): a_ = k * 2.4; ball(mb, (.05 * math.cos(a_), .05 * math.sin(a_), .14), .022, hexc(0xf6d27a), 1.6, 6)
    return mb
kafel('dzwonek', dzwonek())

def kryjacy(name, f):
    if A.TYLKO and name not in A.TYLKO: return
    u0, v0, u1, v1 = TILES[name]; x0, y0, x1, y1 = (int(round(t * A.S)) for t in (u0, v0, u1, v1)); w, h = x1 - x0, y1 - y0; Y, X = np.mgrid[0:h, 0:w]; col, tr = f((X + .5) / w, (Y + .5) / h); A.COL[y0:y1, x0:x1, :3] = np.clip(col, 0, 1); A.COL[y0:y1, x0:x1, 3] = 1; A.NM[y0:y1, x0:x1, 2] = tr
kryjacy('zdzblo', lambda x, y: (ramp(y, hexc(0x4a4a2c), hexc(0x8a8450), hexc(0xb8a868), hexc(0xdccb94)) * (1 + np.sin(x * 26) * .06)[..., None], .3 + .4 * y))
kryjacy('zloto', lambda x, y: (ramp(y, hexc(0xb8802c), hexc(0xffd070), hexc(0xfff2c4)), .4 + 0 * x))
kryjacy('blady', lambda x, y: (ramp(.5 + .25 * np.sin(x * 6.28) * np.sin(y * 6.28) + .2 * y, hexc(0x9fb8b6), hexc(0xc9dcd8), hexc(0xeef6f2)), .2 + 0 * x))
def f_sloje(x, y):
    q = np.hypot(x - .47, y - .52) * 2; g = .5 + .5 * np.sin(q * 60 + 2 * np.sin(q * 9)); return lay(ramp(g, hexc(0x6a5a4c), hexc(0x9a8a78), hexc(0xc4b6a2)), hexc(0x3a3029), np.clip((q - .84) * 9, 0, 1)), 0 * x
kryjacy('sloje', f_sloje)
def f_cegly(x, y):   # mur portowy: nierowne ciosy bazaltu na jasnej zaprawie, sol i zloty porost
    r = np.random.default_rng(8); n = 9; row = np.floor(y * n).astype(int); sh = r.random(n)[row] * .33; cx = (x * 3.0 + sh * 3) % 3; col = np.floor(cx).astype(int); v = r.random((n, 3))[row, col]; e = np.minimum(np.minimum(cx % 1, 1 - cx % 1) / 3, np.minimum(y * n % 1, 1 - y * n % 1) / n); m = np.clip(e * 95 - .5, 0, 1); h, w = x.shape; q = pnoise(h, w, np.random.default_rng(5), 1, 1, 1.3, 3); c0 = ramp(np.clip(.2 + .6 * v + .12 * q, 0, 1), hexc(0x2b2f37), hexc(0x4a505b), hexc(0x747a83)); c0 = lay(c0, ramp(np.clip(.5 + .22 * q, 0, 1), hexc(0x2c2d2e), hexc(0x55554f), hexc(0x7d7a6e)), (1 - m) * .8); c0 = lay(c0, hexc(0xc98f2e), np.clip(q - 1.25, 0, 1) * .8); return c0, 0 * x
kryjacy('cegly', f_cegly)

# ------------------------------------------------------------------------------------------------- kora, bazalt, osad zrodel
def kora():   # wloknista, skrecona kora splowiala od soli
    h, w = size('kora_s'); r = np.random.default_rng(14); p = pnoise(h, w, r, 1, .5, 1.9, 2); n_ = pnoise(h, w, r, 1, .35, 1.3, 7); X = np.arange(w)[None, :] / w; f1 = .5 + .5 * np.sin(2 * np.pi * (X * 11 + p * .55 + n_ * .18)); e, f, v = worley(h, w, r, 5, 15, p * .5, n_ * .3); hgt = np.clip(.70 * f1 ** .7 + .22 * np.clip(e * 3, 0, 1) + .06 * n_, 0, 1)
    c0 = ramp(hgt, hexc(0x241c1a), hexc(0x5b4c44), hexc(0x8f8074), hexc(0xbcb0a2)) * (.86 + .24 * v)[..., None]; c0 = lay(c0, hexc(0xc79a3a), np.clip(p * .5 + n_ * .5 - 1.2, 0, 1) * .7); kolumna('kora_s', hgt, c0)
def bazalt():   # gladkie lica slupow z poprzecznymi spekaniami, rdzawe zacieki, siwy porost
    h, w = size('kora_b'); r = np.random.default_rng(22); big = pnoise(h, w, r, 1, 1.2, 2.2, 2); n_ = pnoise(h, w, r, 1, 1, 1.0, 9); Y = np.arange(h)[:, None] / h; q = (Y * 17 + .16 * big + .03 * n_) % 1; pe = np.clip(1 - np.minimum(q, 1 - q) * 22, 0, 1) * np.clip(.7 + .5 * big, 0, 1); hgt = np.clip(.62 + .10 * n_ + .10 * big - .5 * pe, 0, 1)
    c0 = ramp(np.clip(.42 + .16 * big + .13 * n_, 0, 1), hexc(0x1b1e25), hexc(0x33383f), hexc(0x4e555d), hexc(0x70777c)); c0 = lay(c0, hexc(0x7d4a2a), np.clip(pnoise(h, w, r, 1, .25, 1.8, 3) - .95, 0, 1) * .55); c0 = lay(c0, hexc(0xa9b3a4), np.clip(big * .5 + n_ * .7 - 1.15, 0, 1) * .8); c0 = lay(c0, hexc(0x0f1115), pe * .8); kolumna('kora_b', hgt, c0)
def osad():   # krzemionka i trawertyn: cienkie poziome polewy, od kosci sloniowej po blekit i ochre
    h, w = size('osad'); r = np.random.default_rng(33); big = pnoise(h, w, r, 1, 1.0, 2.4, 1); n_ = pnoise(h, w, r, 1, 2.2, 1.2, 6); Y = np.arange(h)[:, None] / h; b_ = .5 + .5 * np.sin(2 * np.pi * (Y * 46 + big * .7 + n_ * .16)); b2 = .5 + .5 * np.sin(2 * np.pi * (Y * 7 + big * .35)); hgt = np.clip(.5 + .28 * b_ + .08 * n_, 0, 1)
    c0 = ramp(np.clip(.30 + .35 * b_ + .15 * n_, 0, 1), hexc(0xa89c86), hexc(0xd8d0bd), hexc(0xf1ede2), hexc(0xffffff)); c0 = lay(c0, hexc(0xd9964a), np.clip(b2 * 1.4 - .95 + .15 * n_, 0, 1) * .75); c0 = lay(c0, hexc(0x5fb7b6), np.clip(.9 - b2 * 1.6 + .2 * big, 0, 1) * .55); kolumna('osad', hgt, c0)
kora(); bazalt(); osad(); zapisz('velin')
