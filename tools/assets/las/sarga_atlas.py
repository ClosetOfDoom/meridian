# SARGA, swiat popiolu, obsydianu i miedzi: atlas (zweglona kora, obsydian, popiol, zuzel, lawa, liscie szkarlatne i miedziane z zielonym nalotem, ciosy bazaltu, fryz z karbami).
# blender -b --factory-startup --python tools/assets/las/sarga_atlas.py -- --out KATALOG
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atlas_lib as A
from atlas_lib import *
from sarga_kafle import KAFLE as TILES
argv = sys.argv[sys.argv.index('--') + 1:]; arg = dict(zip(argv[::2], argv[1::2]))
start(arg['--out'], TILES, int(arg.get('--size', 2048)), 47); rng = A.rng
KARM = pal(0x22040a, 0x5c0a14, 0x9c1a20, 0xd0503c); MIEDZ = pal(0x32100c, 0x6e2a18, 0xa8502a, 0xdc9458); BORDO = pal(0x1c0610, 0x400c1e, 0x702030, 0xb4584c); PATYNA = pal(0x143632, 0x2f6e64, 0x68a894, 0xc4dcc0); DR = hexc(0x2a1c1a); ZAR = pal(0xc03808, 0xff7a18, 0xffb840, 0xffe8a0); Z = (0, 0, 1)
ciem = lambda p: [mul(p[0], .6), mul(p[0], .85), mul(p[1], .72), mul(p[1], .88)]

def pioro():   # pierzasty lisc "miedzianego piora": listki szkarlatne, przy nerwie zielony nalot; 1:4, nasada u dolu
    mb = MB(); twig(mb, (0, -.5, 0), (0, .48, 0), .009, hexc(0x3a1a18), .003, 6)
    for i in range(38):
        t = (i + .5) / 38; y = -.47 + .94 * t; w = .118 * math.sin(math.pi * min(1, .10 + t * .88)) ** .7
        for s in (-1, 1):
            a_ = .95 + .15 * t + rng.uniform(-.10, .10); P = PATYNA if t < .16 or rng.random() < .05 else KARM if rng.random() < .78 else MIEDZ
            leaf(mb, (0, y, .004 * (i % 3)), (s * math.sin(a_), math.cos(a_), .15), Z, w * rng.uniform(.86, 1.08), .026, P, rng.uniform(.80, 1.14), .35, .5, p_dlugi, 5, .7, cols=(-1, 0, 1))
    return mb
kafel('pioro', pioro(), True)

def listki():   # korona zarnika: platy drobnych, szkarlatnych listkow, od spodu ciemne, na skraju miedziane
    mb = MB(); e = blob(.45, 1)
    for pt, nn in ((0, 40), (1, 56)):
        for q in spots(nn, e, .95):
            z = -.10 if pt == 0 else .05; r_ = q.length / .45; P0 = KARM if rng.random() < .72 - .3 * r_ else MIEDZ; P = ciem(BORDO) if pt == 0 else P0; a0 = rng.uniform(0, 6.28); twig(mb, (q.x * .6, q.y * .6, z - .02), (q.x, q.y, z), .004, DR)
            for k in range(8): a_ = a0 + k * .785 + rng.uniform(-.2, .2); leaf(mb, (q.x, q.y, z + .003 * k), (math.cos(a_), math.sin(a_), rng.uniform(.05, .45)), Z, .070 * rng.uniform(.8, 1.15), .040, P, rng.uniform(.80, 1.16), .4, .4, p_owal, 5, .75)
    return mb
kafel('listki', listki())

def miedz():   # miedziak: wiszace peki waskich blaszek jak wiory miedzi, miedzy nimi zielony nalot
    mb = MB(); e = blob(.42, .8)
    for pt, nn in ((0, 26), (1, 40)):
        for q in spots(nn, e, .95):
            z = -.10 if pt == 0 else .06; n_ = 9; a0 = rng.uniform(0, 6.28)
            for k in range(n_):
                P = ciem(MIEDZ) if pt == 0 else PATYNA if rng.random() < .16 else MIEDZ; a_ = a0 + k * 6.2832 / n_ + rng.uniform(-.25, .25); leaf(mb, (q.x, q.y, z + .003 * k), (math.cos(a_), math.sin(a_), rng.uniform(.0, .5)), Z, .115 * rng.uniform(.75, 1.15), .017, P, rng.uniform(.82, 1.18), .5, .9, p_zdzblo, 5, .7)
    return mb
kafel('miedz', miedz())

def trzcina():   # trzcina ochrowych brzegow: czarne zdzbla, szkarlatne liscie, wachlarz pierza; 1:4
    mb = MB(); P = pal(0x360810, 0x7a141a, 0xb42c26, 0xe07850); PI = pal(0x5c1c2c, 0x9c4448, 0xd08a74, 0xf4ccb0)
    for x0, h in ((-.055, .70), (-.012, .82), (.035, .76), (.075, .62)):
        q = Vector((x0 * .4, -.5, 0)); n = 12
        for i in range(n):
            r = Vector((x0 * (.4 + .9 * i / n), -.5 + h * (i + 1) / n, 0)); twig(mb, q, r, .0055 * (1 - .4 * i / n), hexc(0x2c1416)); q = r
            if i > 1 and i % 2 == 0: s = 1 if (i // 2) % 2 else -1; leaf(mb, r, (s * .42, 1, .2), Z, .20, .013, P, rng.uniform(.85, 1.1), .3, .8, p_zdzblo, 7, .65, cols=(-1, 0, 1))
        for k in range(46): t = k / 46; a_ = 1.57 + rng.uniform(-.75, .75) * (1 - .3 * t); leaf(mb, q + Vector((0, .17 * t - .03, .01)), (math.cos(a_), math.sin(a_), .2), Z, .050 * (1.25 - .8 * t), .0065, PI, rng.uniform(.85, 1.12), .1, .5, p_zdzblo, 3, .8, cols=(-1, 0, 1))
    return mb
kafel('trzcina', trzcina(), True)

def krzew():   # popielnik: sztywna krzewinka, czarne galazki, bordowe luski, zarzace sie jagody
    mb = MB(); e = blob(.42, 1)
    for q in spots(46, e, .88):
        for k in range(10): a_ = k * 2.4 + rng.uniform(-.3, .3); leaf(mb, (q.x, q.y, -.10), (math.cos(a_), math.sin(a_), rng.uniform(.1, .7)), Z, rng.uniform(.06, .10), .024, BORDO, rng.uniform(.45, .8), .2, .1, p_owal, 3, .4, cols=(-1, 0, 1))
    for q in spots(74, e, .96):
        az = math.atan2(q.y, q.x) + rng.uniform(-.8, .8); d_ = Vector((math.cos(az) * .7, math.sin(az) * .7, .5)); L = rng.uniform(.13, .22); p = q - d_ * L * .5; twig(mb, p, p + d_ * L, .0042, DR); ja = rng.random() < .22; P0 = PATYNA if rng.random() < .10 else BORDO if rng.random() < .6 else KARM
        for k in range(16):
            t = .08 + .92 * k / 16; an = k * 2.4; o = Vector((math.cos(an), math.sin(an), .3)); pp = p + d_ * L * t
            if ja and t > .6: ball(mb, pp + o * .013, .013 * (1.3 - .5 * t), mix(ZAR[1], ZAR[2], rng.random()), 1.5, 6, 1, .9)
            else: leaf(mb, pp, o + d_ * .8, Z, .044 * (1.2 - .5 * t), .021, P0, rng.uniform(.84, 1.16), .2, .2, p_owal, 3, .55, cols=(-1, 0, 1))
    return mb
kafel('krzew', krzew())

def kwiat():   # zarnica: czarny srodek, platki jak plomien
    mb = MB(); P = pal(0x8c1408, 0xe8420e, 0xff9a28, 0xffe08a)
    for w, n in ((1, 11), (.70, 9), (.42, 7)):
        for k in range(n): a_ = k * 6.2832 / n + w * 3; leaf(mb, (0, 0, .03 * (1.4 - w)), (math.cos(a_), math.sin(a_), .2 + .6 * (1 - w)), Z, .47 * w, .13 * w + .02, P, rng.uniform(.90, 1.08), .4, .7, p_dlugi, 8, .9)
    for k in range(24): a_ = k * 2.4; r_ = .07 * math.sqrt(k / 24); ball(mb, (r_ * math.cos(a_), r_ * math.sin(a_), .16), .015, hexc(0x2a1210), 1.6, 6)
    return mb
kafel('kwiat', kwiat())
def lisc():   # gruby lisc kandelabra: bordo, miedziany brzeg, zielony nalot u nasady; 1:2
    mb = MB(); leaf(mb, (0, -.5, 0), (0, 1, .02), Z, .96, .40, pal(0x1c3a34, 0x4a1420, 0x861f26, 0xd87848), 1.0, .35, .02, p_dlugi, 22, .35, cols=(-1, -.86, -.5, 0, .5, .86, 1)); return mb
kafel('lisc', lisc(), True)
def czara():   # sciana czary rosnej: zylkowana blona, w dole zielony nalot, u gory szkarlat z jasnym rabkiem; kryjacy 1:2
    h, w = 256, 128; Y, X = np.mgrid[0:h, 0:w]; x, y = (X + .5) / w, (Y + .5) / h; r = np.random.default_rng(61); n_ = pnoise(h, w, r, 1, 1, 1.4, 3); zyl = np.zeros((h, w))
    for k in range(9): c = (k + .5) / 9; zyl = np.maximum(zyl, np.exp(-((x - c - .025 * np.sin(y * 9 + k * 2)) / .010) ** 2)); s = np.sin(y * 34 + k * 1.7); zyl = np.maximum(zyl, .7 * np.exp(-((((x - c) * 9 % 1) - (y * 7 + .3 * k) % 1) / .07) ** 2) * (np.abs(x - c) < .056))
    c0 = ramp(np.clip(y + .10 * n_, 0, 1), hexc(0x142c2a), hexc(0x2c5c52), hexc(0x4e8272), hexc(0x5e4a42), hexc(0x7a1a22), hexc(0x4a0c18)); c0 = lay(c0, hexc(0xc88a5c), .34 * zyl); c0 = lay(c0, hexc(0xffd08a), smooth_(.955, .985, y)); return c0, .35 + .4 * y
smooth_ = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def trawa():   # szkarlatna trawa popielisk: sztywne zdzbla, czarne nasady
    mb = MB(); S1 = pal(0x20080a, 0x5e1016, 0x9c2422, 0xd86a44); S2 = pal(0x34140e, 0x7c3a1e, 0xb87038, 0xe8b87c)
    for i in range(46): x = rng.uniform(-.13, .13); a_ = 1.5708 - x * 2.2 + rng.uniform(-.26, .26); leaf(mb, (x * .6, -.49, 0), (math.cos(a_), math.sin(a_), .1), Z, rng.uniform(.42, .90), .0125, S1 if rng.random() < .75 else S2, rng.uniform(.8, 1.12), .2, .45, p_zdzblo, 7, .55, cols=(-1, 0, 1))
    return mb
kafel('trawa', trawa(), True)
def zwir():   # lapille: zuzel, odlamki szkliwa, ochra, opadle szkarlatne listki
    mb = MB()
    for q in spots(120, lambda a_: .46): u = rng.random(); ball(mb, (q.x, q.y, 0), rng.uniform(.008, .032), mul(hexc(0x9a5c2a) if u < .10 else hexc(0x5a2a22) if u < .35 else hexc(0x322c2e), rng.uniform(.6, 1.2)), 1.5, 9, .55, 0)
    for i in range(40): a_ = rng.uniform(0, 6.28); q = (rng.uniform(-.36, .36), rng.uniform(-.36, .36), .05); leaf(mb, q, (math.cos(a_), math.sin(a_), 0), Z, rng.uniform(.04, .07), .026, KARM if rng.random() < .6 else MIEDZ, rng.uniform(.7, 1.05), .2, .5, p_owal, 4, .4, cols=(-1, 0, 1))
    return mb
kafel('zwir', zwir())

def kryjacy(name, f):
    if A.TYLKO and name not in A.TYLKO: return
    u0, v0, u1, v1 = TILES[name]; x0, y0, x1, y1 = (int(round(t * A.S)) for t in (u0, v0, u1, v1)); w, h = x1 - x0, y1 - y0; Y, X = np.mgrid[0:h, 0:w]; col, tr = f((X + .5) / w, (Y + .5) / h); A.COL[y0:y1, x0:x1, :3] = np.clip(col, 0, 1); A.COL[y0:y1, x0:x1, 3] = 1; A.NM[y0:y1, x0:x1, 2] = tr
kryjacy('czara', lambda x, y: czara())
kryjacy('zdzblo', lambda x, y: (ramp(y, hexc(0x2a0e0e), hexc(0x861e1a), hexc(0xcc5630), hexc(0xf2b06c)) * (1 + np.sin(x * 26) * .06)[..., None], .3 + .4 * y))
def f_ochra(x, y): q = pnoise(*x.shape, np.random.default_rng(3), 1, 1, 1.3, 2); return ramp(np.clip(.5 + .22 * q, 0, 1), hexc(0x5a3218), hexc(0x966428), hexc(0xc89a4c)), .1 + 0 * x
kryjacy('ochra', f_ochra)
def f_blady(x, y):   # skorka purchawki: luski, miedzy nimi u gory widac zar
    e, f, v = worley(*x.shape, np.random.default_rng(6), 6, 7); s = np.clip(1 - e * 5, 0, 1); c0 = ramp(np.clip(.25 + .5 * y + .4 * (v - .5), 0, 1), hexc(0x4a3034), hexc(0x92685c), hexc(0xd0a88c)); return lay(c0, np.stack([lerp_(.03, 1., smooth_(.5, .8, y)), lerp_(.012, .22, smooth_(.5, .8, y)), lerp_(.012, .02, y)], -1), s), .2 + 0 * x
lerp_ = lambda a, b, t: a + (b - a) * t
kryjacy('blady', f_blady)
def f_sloje(x, y):   # przelom zweglonego pnia: w srodku zar
    q = np.hypot(x - .5, y - .5) * 2; g = .5 + .5 * np.sin(q * 46 + 2 * np.sin(q * 9)); a = np.arctan2(y - .5, x - .5); pek = np.clip(1 - np.abs(np.sin(a * 3.5 + 2 * q)) * 9, 0, 1) * (q > .15); c0 = lay(ramp(g, hexc(0x1c1414), hexc(0x35241f)), hexc(0xff6a14), np.clip((.42 - q) * 4, 0, 1) * .85); return lay(c0, hexc(0xff8a28), pek * .9), 0 * x
kryjacy('sloje', f_sloje)
def f_lawa(x, y):   # skorupa z peknieciami; okresowa
    h, w = x.shape; r = np.random.default_rng(71); p = pnoise(h, w, r, 1, 1, 1.8, 2); n_ = pnoise(h, w, r, 1, 1, 1.0, 5); e, f, v = worley(h, w, r, 4, 4, p * .22, n_ * .18); e2, _, v2 = worley(h, w, r, 11, 11, n_ * .2, p * .2); s = np.clip(1 - e * 5.5, 0, 1) ** 1.3; s = np.maximum(s, .55 * np.clip(1 - e2 * 6, 0, 1) * (v > .6)); c0 = ramp(np.clip(.45 + .22 * n_ + .3 * (v - .5), 0, 1), hexc(0x120e10), hexc(0x2c2426), hexc(0x4a3a38)); return lay(lay(c0, hexc(0xd63c08), np.clip(s * 1.6, 0, 1)), hexc(0xffc050), np.clip(s * 2.2 - 1.2, 0, 1)), 0 * x
kryjacy('lawa', f_lawa)
def f_cegly(x, y):   # ciosy bazaltu na ochrowej zaprawie, wygladzone stopami
    r = np.random.default_rng(8); n = 8; row = np.floor(y * n).astype(int); sh = r.random(n)[row] * .4; cx = (x * 4 + sh * 3 + .5 * (row % 2)) % 4; col = np.floor(cx).astype(int); v = r.random((n, 4))[row, col]; e = np.minimum(np.minimum(cx % 1, 1 - cx % 1) / 4, np.minimum(y * n % 1, 1 - y * n % 1) / n); m = np.clip(e * 110 - .35, 0, 1); q = pnoise(*x.shape, np.random.default_rng(5), 1, 1, 1.3, 3)
    c0 = ramp(np.clip(.25 + .5 * v + .16 * q, 0, 1), hexc(0x352c2e), hexc(0x584a48), hexc(0x80685e)); return lay(c0, hexc(0x9c5a24), (1 - m) * .75), 0 * x
kryjacy('cegly', f_cegly)
def f_relief(x, y):   # fryz studni: fala wody, pod nia karby po piec (liczenie wody), kropla w tarczy
    q = pnoise(*x.shape, np.random.default_rng(12), 1, 1, 1.3, 3); g = (np.abs((y - .86) * 11 - .9 * np.sin(x * 6.2832 * 4)) < .32).astype(float); g = np.maximum(g, np.abs((y - .74) * 11 - .9 * np.sin(x * 6.2832 * 4)) < .22); cx = (x * 2) % 1 - .5; cy = (y - .48) * 2; rr = np.hypot(cx, cy); kr = np.hypot(cx, cy + .05) < .10; kr |= (np.abs(cx) < (.17 - cy) * .42) & (cy > -.02) & (cy < .17); g = np.maximum(g, kr | ((rr > .24) & (rr < .30)))
    k = (x * 24) % 1; gr = np.floor(x * 24) % 6; pas = (y > .07) & (y < .24); g = np.maximum(g, pas & (np.abs(k - .5) < .17) & (gr < 4)); xx = (x * 4) % 1; g = np.maximum(g, pas & (np.abs((y - .155) * 5 - (xx - .33) * 1.1) < .10) & (xx < .70)); g = np.clip(g - .35 * np.clip(q, 0, 1), 0, 1)
    c0 = ramp(np.clip(.45 + .2 * q, 0, 1), hexc(0x3c3234), hexc(0x64544f), hexc(0x8a7266)); return lay(c0, hexc(0xe0952e), g * .92), 0 * x
kryjacy('relief', f_relief)

# ------------------------------------------------------------------------------------------------- kolumny
def kora():   # zweglona kora: czarne kostki jak wegiel drzewny, popielaty nalot na grzbietach, rdza w glebi szczelin
    h, w = size('kora_s'); r = np.random.default_rng(14); p = pnoise(h, w, r, 1, .6, 1.9, 2); n_ = pnoise(h, w, r, 1, .8, 1.2, 7); e, f, v = worley(h, w, r, 5, 26, p * .4, n_ * .30); pl = np.clip(e * 4.2, 0, 1); hgt = np.clip(.15 + .62 * pl + .10 * n_ + .10 * (v - .5), 0, 1)
    c0 = ramp(np.clip(.42 + .20 * n_ + .25 * (v - .5), 0, 1), hexc(0x1e181a), hexc(0x3a3032), hexc(0x62544f)); c0 = lay(c0, hexc(0x9a8a80), np.clip(p - .6, 0, 1) * pl * .55); c0 = lay(c0, hexc(0x6e2a16), (1 - pl) * .60); kolumna('kora_s', hgt, c0)
def obsydian():   # szklo wulkaniczne: czern z warstwami plyniecia (dym, mahon), muszlowe odlupki o ostrych, jasnych krawedziach
    h, w = size('kora_b'); r = np.random.default_rng(22); n_ = pnoise(h, w, r, 1, 1, 1.4, 5); big = pnoise(h, w, r, 1, .5, 2.2, 1); e, f, v = worley(h, w, r, 3, 20, big * .3, n_ * .12); luk = .5 + .5 * np.sin(f * 46 + v * 9); Y = np.arange(h)[:, None] / h; X = np.arange(w)[None, :] / w; q = Y * 34 + .8 * big + 1.1 * np.sin(2 * np.pi * X) + .10 * n_; pas = .5 + .5 * np.sin(2 * np.pi * q); pas2 = .5 + .5 * np.sin(2 * np.pi * np.round(3.) * Y * 34 / 3 * 2 + big * 3)
    hgt = np.clip(.45 + .30 * (v - .5) + .10 * luk * np.clip(1 - f * 1.2, 0, 1) - .25 * np.clip(1 - e * 9, 0, 1), 0, 1); c0 = ramp(np.clip(.30 + .30 * pas * pas2 + .35 * (v - .5) + .06 * n_, 0, 1), hexc(0x0b0a0f), hexc(0x17151d), hexc(0x302c38)); c0 = lay(c0, hexc(0x5e2418), np.clip(np.sin(2 * np.pi * (Y * 9) + big * 1.6) * 1.6 - 1.1, 0, 1) * .35); c0 = lay(c0, hexc(0x5c5868), (np.clip(1 - e * 22, 0, 1) * .30 + .10 * (luk > .93) * np.clip(1 - f * 1.5, 0, 1))); kolumna('kora_b', hgt, c0)
def popiol():   # popiol przewiany wiatrem: plytkie zmarszczki, smugi ochry i siarki, rozrzucone lapille
    h, w = size('popiol'); r = np.random.default_rng(33); big = pnoise(h, w, r, 1, 1, 2.2, 1); m_ = pnoise(h, w, r, 1, 2, 1.7, 3); n_ = pnoise(h, w, r, 1, 1, .6, 14); Y = np.arange(h)[:, None] / h; f_ = (Y * 60 + 1.0 * big + .20 * m_ + .5 * np.sin(2 * np.pi * np.arange(w)[None, :] / w)) % 1; g = np.where(f_ < .68, f_ / .68, (1 - f_) / .32); e, f, v = worley(h, w, r, 22, 176); lap = np.clip(1 - f * 3.2, 0, 1) * (v > .72); hgt = np.clip(.25 + .28 * g + .06 * n_ + .4 * lap, 0, 1)
    c0 = ramp(np.clip(.36 + .16 * g + .14 * big + .07 * n_, 0, 1), hexc(0x4a4042), hexc(0x6e605e), hexc(0x94837c), hexc(0xb8a698)); c0 = lay(c0, hexc(0xa86a30), np.clip(m_ * .5 - .25, 0, .5)); c0 = lay(c0, hexc(0x2c2426), np.clip(lap * 2, 0, 1) * .8); kolumna('popiol', hgt, c0)
def zuzel():   # spieczony zuzel: babelkowate bryly, czern przechodzi w ceglasta czerwien utlenionego zelaza
    h, w = size('zuzel'); r = np.random.default_rng(44); p = pnoise(h, w, r, 1, 1, 2.0, 1); n_ = pnoise(h, w, r, 1, 1, 1.0, 6); e, f, v = worley(h, w, r, 5, 40, p * .3, n_ * .25); e2, f2, v2 = worley(h, w, r, 17, 136, n_ * .2, p * .2); dol = np.clip(1 - f2 * 2.3, 0, 1) * (v2 > .45); b_ = np.clip(e * 2.6, 0, 1); hgt = np.clip(.12 + .66 * b_ + .08 * n_ - .38 * dol, 0, 1)
    c0 = ramp(np.clip(.34 + .22 * p + .30 * (v - .5) + .08 * n_, 0, 1), hexc(0x241c1e), hexc(0x44302e), hexc(0x74382a), hexc(0x9c4c30)); c0 = c0 * (.42 + .62 * b_)[..., None]; c0 = lay(c0, hexc(0x140e10), dol * .75); kolumna('zuzel', hgt, c0)
kora(); obsydian(); popiol(); zuzel(); zapisz('sarga')
