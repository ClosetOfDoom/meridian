# PIASKOWA, pustynia warstwowego piaskowca: atlas (piaskowiec, zmarszczki wydm, skora kaktusa, liscie palm, drzew butelkowych i kolczanowych, szalwia, mur i plaskorzezby).
# blender -b --factory-startup --python tools/assets/las/piaskowa_atlas.py -- --out KATALOG
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atlas_lib as A
from atlas_lib import *
from piaskowa_kafle import KAFLE as TILES
argv = sys.argv[sys.argv.index('--') + 1:]; arg = dict(zip(argv[::2], argv[1::2]))
start(arg['--out'], TILES, int(arg.get('--size', 2048)), 43); rng = A.rng
OLIW = pal(0x3d4426, 0x68703c, 0x99995a, 0xd2c587); SREB = pal(0x5a6455, 0x87917c, 0xb4b9a0, 0xe2e0c8); PAL = pal(0x33401f, 0x5f6e2f, 0x93954a, 0xd8c078); SUCH = pal(0x6b4a28, 0x9c7440, 0xc9a264, 0xecd09a); ROZ = pal(0x4c5f58, 0x77897a, 0xa9b094, 0xdba884); DR = hexc(0x6d5238); Z = (0, 0, 1)
ciem = lambda p: [mul(p[0], .6), mul(p[0], .85), mul(p[1], .75), mul(p[1], .9)]

def palma():   # pierzasty lisc palmy daktylowej: sztywne, zlozone listki, konce zeschniete; kafel 1:4, nasada u dolu
    mb = MB(); twig(mb, (0, -.5, 0), (0, .48, 0), .010, hexc(0xa98a4c), .003, 6)
    for i in range(46):
        t = (i + .5) / 46; y = -.46 + .93 * t; w = .150 * math.sin(math.pi * min(1, .12 + t * .86)) ** .6
        for s in (-1, 1):
            a_ = .62 + .25 * t + rng.uniform(-.09, .09); leaf(mb, (0, y, .004 * (i % 3)), (s * math.sin(a_), math.cos(a_), .22), Z, w * rng.uniform(.88, 1.08) / math.sin(a_), .0165, PAL if rng.random() < .86 else SUCH, rng.uniform(.80, 1.14), .55, .25, p_zdzblo, 5, .55, cols=(-1, 0, 1))
    return mb
kafel('palma', palma(), True)

def listki():   # drzewo butelkowe: dlonie z pieciu waskich listkow na cienkich galazkach, luzno
    mb = MB(); e = blob(.44, 1)
    for pt, nn in ((0, 22), (1, 30)):
        for q in spots(nn, e, .95):
            z = -.10 if pt == 0 else .05; P = ciem(OLIW) if pt == 0 else OLIW; a0 = rng.uniform(0, 6.28); twig(mb, (q.x * .55, q.y * .55, z - .02), (q.x, q.y, z), .004, DR)
            for k in range(5): a_ = a0 + (k - 2) * .62; leaf(mb, (q.x, q.y, z + .003 * k), (math.cos(a_), math.sin(a_), rng.uniform(.05, .35)), Z, .115 * rng.uniform(.8, 1.1), .036, P, rng.uniform(.82, 1.14), .4, .5, p_dlugi, 5, .7)
    return mb
kafel('listki', listki())

def ocotillo():   # kolczasty pret z drobnymi listkami i plomieniem kwiatow na koncu; 1:4
    mb = MB(); P = pal(0x55602e, 0x7f8a42, 0xadb060, 0xd8d08c); F_ = pal(0xa81e12, 0xdc4420, 0xff7a3a, 0xffc07a)
    for x0, b in ((-.045, .02), (.0, -.015), (.05, .01)):
        q = Vector((x0 * .3, -.5, 0)); h = rng.uniform(.72, .84); n = 26
        for i in range(n):
            r = Vector((x0 + b * math.sin(i * .4), -.5 + h * (i + 1) / n, 0)); twig(mb, q, r, .0085 * (1 - .5 * i / n), hexc(0x7d7058)); q = r
            for s in (-1, 1): twig(mb, r, r + Vector((s * .030, .012, .01)), .0018, hexc(0xe0d2ae), .0004, 3); i > 3 and leaf(mb, r, (s, .8, .4), Z, .036, .016, P, rng.uniform(.8, 1.1), .2, .3, p_owal, 3, .7, cols=(-1, 0, 1))
        for k in range(34): t = k / 34; a_ = 1.57 + rng.uniform(-1.1, 1.1); leaf(mb, q + Vector((0, .15 * t - .02, .01)), (math.cos(a_), math.sin(a_), .3), Z, .058 * (1.2 - t), .015, F_, rng.uniform(.85, 1.15), .3, .3, p_owal, 3, .7, cols=(-1, 0, 1))
    return mb
kafel('ocotillo', ocotillo(), True)

def rozeta():   # drzewo kolczanowe: kilka gestych rozet grubych, sinych lisci z rozowym brzegiem
    mb = MB(); e = blob(.36, .8)
    for pt, nn in ((0, 7), (1, 8)):
        for q in spots(nn, e, .92):
            z = -.10 if pt == 0 else .06; P = ciem(ROZ) if pt == 0 else ROZ
            for k in range(26): a_ = k * 2.399963; el = .10 + .85 * (k / 26); leaf(mb, (q.x, q.y, z + .003 * k), (math.cos(a_) * math.cos(el), math.sin(a_) * math.cos(el), math.sin(el)), Z, .172 * rng.uniform(.88, 1.1), .036, P, rng.uniform(.84, 1.12) * (.82 + .24 * k / 26), .55, -.2, p_zdzblo, 5, .3)
            if pt and rng.random() < .35: twig(mb, (q.x, q.y, z + .1), (q.x + .02, q.y + .05, z + .2), .004, DR); [ball(mb, (q.x + .02 + rng.uniform(-.02, .02), q.y + .05 + rng.uniform(-.03, .03), z + .21), .012, hexc(0xf2b52e), 1.6, 6) for _ in range(8)]
    return mb
kafel('rozeta', rozeta())

def szalwia():   # srebrna krzewinka z fioletowymi klosami
    mb = MB(); e = blob(.42, 1); K = pal(0x5b4a86, 0x8571b4, 0xae9cd0, 0xdccdec)
    for q in spots(54, e, .88):
        for k in range(12): a_ = k * 2.4 + rng.uniform(-.3, .3); leaf(mb, (q.x, q.y, -.10), (math.cos(a_), math.sin(a_), rng.uniform(.1, .7)), Z, rng.uniform(.06, .10), .022, SREB, rng.uniform(.50, .85), .2, .1, p_owal, 3, .4, cols=(-1, 0, 1))
    for q in spots(84, e, .96):
        az = math.atan2(q.y, q.x) + rng.uniform(-.8, .8); d_ = Vector((math.cos(az) * .7, math.sin(az) * .7, .5)); L = rng.uniform(.13, .22); p = q - d_ * L * .5; kw = rng.random() < .30; twig(mb, p, p + d_ * L, .004, mul(DR, 1.3))
        for k in range(18):
            t = .08 + .92 * k / 18; an = k * 2.4; o = Vector((math.cos(an), math.sin(an), .3)); pp = p + d_ * L * t
            if kw and t > .5: ball(mb, pp + o * .012, .0125 * (1.4 - .6 * t), mix(K[1], K[3], rng.uniform(.1, .8)), 1.5, 5, 1, .5)
            else: leaf(mb, pp, o + d_ * .8, Z, .046 * (1.2 - .5 * t), .019, SREB, rng.uniform(.82, 1.14), .2, .2, p_owal, 3, .5, cols=(-1, 0, 1))
    return mb
kafel('szalwia', szalwia())

def kwiat():   # kwiat pustyni: szerokie, jedwabne platki w goracym rozu, zolte serce
    mb = MB(); P = pal(0xb01858, 0xe0407e, 0xff86aa, 0xffd0d2)
    for w, n in ((1, 9), (.72, 8)):
        for k in range(n): a_ = k * 6.2832 / n + w * 2; leaf(mb, (0, 0, .03 * (1.4 - w)), (math.cos(a_), math.sin(a_), .25 + .5 * (1 - w)), Z, .46 * w, .19 * w, P, rng.uniform(.92, 1.06), .3, .5, p_owal, 7, .8)
    for k in range(30): a_ = k * 2.4; r_ = .10 * math.sqrt(k / 30); ball(mb, (r_ * math.cos(a_), r_ * math.sin(a_), .16), .018, hexc(0xffd25a), 1.6, 6)
    return mb
kafel('kwiat', kwiat())
def agawa():   # pojedynczy lisc agawy z kolcami na brzegu; 1:2, nasada u dolu
    mb = MB(); leaf(mb, (0, -.5, 0), (0, 1, .02), Z, .96, .42, pal(0x4a625a, 0x6f8a78, 0x9db296, 0xe9cf96), 1.0, .35, .02, p_dlugi, 22, .25, zab=.14, cols=(-1, -.86, -.5, 0, .5, .86, 1)); return mb
kafel('agawa', agawa(), True)
def opuncja():   # czlon opuncji z areolami; 1:2
    mb = MB(); P = pal(0x465a32, 0x6b8246, 0x93a35e, 0xc9b878); leaf(mb, (0, -.47, 0), (0, 1, 0), Z, .90, .46, P, 1.0, .12, 0, lambda t: math.sin(math.pi * min(1, .06 + t * .93)) ** .5, 16, .2)
    for i in range(9):
        for j in range(-2, 3):
            y = -.36 + .085 * i; x = (j + .5 * (i % 2)) * .085
            if abs(x) < .20 * math.sin(math.pi * (i + 1) / 10.5) ** .5: ball(mb, (x, y, .05), .009, hexc(0xe8d2a0), 1.4, 5); [twig(mb, (x, y, .05), (x + .028 * math.cos(k * 1.6 + i), y + .028 * math.sin(k * 1.6 + i), .09), .0016, hexc(0xf4e8c8), .0004, 3) for k in range(4)]
    return mb
kafel('opuncja', opuncja(), True)
def drin():   # wysoka trawa wydmowa: sztywne zdzbla, pierzaste klosy
    mb = MB(); S1 = pal(0x7c5f30, 0xac8a48, 0xd2b46c, 0xf0dca0); B_ = pal(0xb89a64, 0xd8c08c, 0xf0deb4, 0xfff4d8)
    for i in range(22): x = rng.uniform(-.09, .09); a_ = 1.5708 + rng.uniform(-.34, .34); leaf(mb, (x, -.49, 0), (math.cos(a_), math.sin(a_), .1), Z, rng.uniform(.5, .92), .011, S1, rng.uniform(.8, 1.1), .2, .35, p_zdzblo, 6, .5, cols=(-1, 0, 1))
    for i in range(7):
        x = -.12 + .24 * i / 6; h = rng.uniform(.62, .82); q = Vector((x * 1.3, -.49 + h, .03)); twig(mb, (x * .4, -.49, 0), q, .003, S1[1])
        for k in range(30): t = k / 30; a_ = 1.57 - x * 2 + rng.uniform(-.55, .55); leaf(mb, q + Vector((x * .3 * t, .20 * t - .08, 0)), (math.cos(a_), math.sin(a_), .2), Z, .058 * (1.2 - .7 * t), .006, B_, rng.uniform(.88, 1.1), .1, .3, p_zdzblo, 2, .8, cols=(-1, 0, 1))
    return mb
kafel('drin', drin(), True)
def zwir():   # bruk pustynny: plaskie odlamki piaskowca, krzemienie, suche patyki
    mb = MB()
    for q in spots(95, lambda a_: .46): ball(mb, (q.x, q.y, 0), rng.uniform(.010, .036), mul(mix(hexc(0x8a4a2c), hexc(0xd9a870), rng.random()), rng.uniform(.6, 1.15)), 1.3, 7, .5, 0)
    for i in range(34): a_ = rng.uniform(0, 6.28); q = Vector((rng.uniform(-.36, .36), rng.uniform(-.36, .36), .04)); twig(mb, q, q + Vector((math.cos(a_), math.sin(a_), 0)) * rng.uniform(.05, .15), .0035, mix(hexc(0xb09a72), hexc(0x6a5238), rng.random()))
    return mb
kafel('zwir', zwir())

def kryjacy(name, f):
    if A.TYLKO and name not in A.TYLKO: return
    u0, v0, u1, v1 = TILES[name]; x0, y0, x1, y1 = (int(round(t * A.S)) for t in (u0, v0, u1, v1)); w, h = x1 - x0, y1 - y0; Y, X = np.mgrid[0:h, 0:w]; col, tr = f((X + .5) / w, (Y + .5) / h); A.COL[y0:y1, x0:x1, :3] = np.clip(col, 0, 1); A.COL[y0:y1, x0:x1, 3] = 1; A.NM[y0:y1, x0:x1, 2] = tr
kryjacy('zdzblo', lambda x, y: (ramp(y, hexc(0x6e5228), hexc(0xb08c4a), hexc(0xd8b872), hexc(0xf2dca4)) * (1 + np.sin(x * 26) * .06)[..., None], .3 + .4 * y))
kryjacy('zloto', lambda x, y: (ramp(y, hexc(0xa8701c), hexc(0xf0b848), hexc(0xffe8a4)), .3 + 0 * x))
kryjacy('blady', lambda x, y: (ramp(.5 + .25 * np.sin(x * 6.28) * np.sin(y * 6.28) + .2 * y, hexc(0xc9b48e), hexc(0xe6d6b4), hexc(0xfaf0d8)), .1 + 0 * x))
def f_sloje(x, y): q = np.hypot(x - .47, y - .52) * 2; g = .5 + .5 * np.sin(q * 55 + 2 * np.sin(q * 9)); return lay(ramp(g, hexc(0x7a4a30), hexc(0xb4805a), hexc(0xdcb48c)), hexc(0x4a3022), np.clip((q - .84) * 9, 0, 1)), 0 * x
kryjacy('sloje', f_sloje)
def f_cegly(x, y):   # ciosy piaskowca gladzone wiatrem, waskie spoiny, zatarte znaki
    r = np.random.default_rng(8); n = 9; row = np.floor(y * n).astype(int); sh = r.random(n)[row] * .4; cx = (x * 2.4 + sh * 3) % 2.4; col = np.floor(cx).astype(int); v = r.random((n, 3))[row, col]; e = np.minimum(np.minimum(cx % 1, 1 - cx % 1) / 2.4, np.minimum(y * n % 1, 1 - y * n % 1) / n); m = np.clip(e * 110 - .35, 0, 1); h, w = x.shape; q = pnoise(h, w, np.random.default_rng(5), 1, 1, 1.4, 3)
    c0 = ramp(np.clip(.25 + .5 * v + .14 * q, 0, 1), hexc(0xa8683e), hexc(0xcf9560), hexc(0xecc08a)); return lay(c0, hexc(0x6a3c26), (1 - m) * .8), 0 * x
kryjacy('cegly', f_cegly)
def f_relief(x, y):   # fryz: rzad sloncnych tarcz miedzy lamanymi falami, w dole pas trojkatow
    h, w = x.shape; q = pnoise(h, w, np.random.default_rng(12), 1, 1, 1.4, 3); cx = (x * 3) % 1 - .5; r_ = np.hypot(cx, (y - .56) * 1.0 * 3) ; a_ = np.arctan2((y - .56) * 3, cx); g = ((r_ < .16) | ((r_ > .22) & (r_ < .40) & (np.cos(a_ * 12) > .1))).astype(float); g = np.maximum(g, (np.abs((y - .90) * 14 - np.abs((x * 9) % 1 - .5) * 1.6 + .4) < .28)); g = np.maximum(g, ((y < .22) & (y > .06) & (np.abs((x * 6) % 1 - .5) < (.22 - y) * 3))); g = np.clip(g - .35 * np.clip(q, 0, 1), 0, 1)
    c0 = ramp(np.clip(.45 + .18 * q, 0, 1), hexc(0xb0703f), hexc(0xd8a06a), hexc(0xefc791)); return lay(c0, hexc(0x74402a), g * .78), 0 * x
kryjacy('relief', f_relief)

# ------------------------------------------------------------------------------------------------- kolumny
def kora():   # papierowa, luszczaca sie kora drzew pustynnych: blade platy na miedzianym spodzie
    h, w = size('kora_s'); r = np.random.default_rng(14); p = pnoise(h, w, r, 1, .6, 1.9, 2); n_ = pnoise(h, w, r, 1, .8, 1.2, 7); e, f, v = worley(h, w, r, 4, 13, p * .5, n_ * .35); pl = np.clip(e * 4, 0, 1); hgt = np.clip(.35 + .4 * pl * (v > .35) + .10 * n_, 0, 1)
    c0 = ramp(np.clip(.5 + .2 * n_ + .1 * p, 0, 1), hexc(0x8a6a4a), hexc(0xbca07a), hexc(0xdcc8a2)); c0 = lay(c0, ramp(np.clip(.5 + .2 * n_, 0, 1), hexc(0x7d4426), hexc(0xb06a3c), hexc(0xcf9260)), (v <= .35) * .75); c0 = lay(c0, hexc(0x4c3222), (1 - pl) * .55); kolumna('kora_s', hgt, c0)
def piaskowiec():   # poziome warstwy roznej grubosci: krem, morela, terakota, sliwkowa czerwien; ukosne uwarstwienie w srodku lawic, plastry wietrzenia
    h, w = size('kora_b'); r = np.random.default_rng(22); big = pnoise(h, w, r, 1, .5, 2.2, 1); n_ = pnoise(h, w, r, 1, 1, 1.1, 8); fala = pnoise(h, w, r, 1, .35, 2.0, 2); Y = np.arange(h)[:, None] / h; X = np.arange(w)[None, :] / w; q = (Y + .0016 * fala + .0003 * n_) % 1
    gr = np.sort(np.concatenate([[0], r.uniform(0, 1, 46)])); gr = gr[np.concatenate([[True], np.diff(gr) > .008])]; k = np.searchsorted(gr, q, 'right') - 1; kon = np.append(gr[1:], 1.); t = (q - gr[k]) / (kon[k] - gr[k]); odl = np.minimum(q - gr[k], kon[k] - q)
    K = np.array([hexc(c) for c in (0xc98756, 0xbb7246, 0xd3a070, 0xa9603f, 0xcb9160, 0xb26a43, 0xd9ae80, 0x9c563d)]); kol = r.integers(0, 8, len(gr)); jas = r.uniform(.86, 1.10, len(gr)); sk = r.uniform(-1, 1, len(gr)); mie = r.random(len(gr)) < .3
    lam = .5 + .5 * np.sin(2 * np.pi * (q * 120 + sk[k] * 3.0 * np.round(X * 2) * 0 + np.sin(2 * np.pi * X) * sk[k] * 1.6 + .3 * n_)); c0 = K[kol[k]] * jas[k][..., None] * (.84 + .22 * lam)[..., None]; c0 = c0 * (1 + .10 * np.clip(n_, -2, 2))[..., None]
    szcz = np.clip(1 - odl * h / 4., 0, 1) * np.clip(.6 + .5 * n_, 0, 1); hgt = np.clip(np.where(mie[k], .34, .62) + .12 * lam + .09 * n_ - .4 * szcz, 0, 1); c0 = lay(c0, hexc(0x5a2a1c), szcz * .7); pat = np.clip(pnoise(h, w, r, 1, .18, 1.8, 3) - 1.0, 0, 1); c0 = lay(c0, hexc(0x3c241c), pat * .7); kolumna('kora_b', hgt, c0)
def piasek():   # zmarszczki wiatru na piasku, w poprzek kafla, rozwidlone
    h, w = size('piasek'); r = np.random.default_rng(33); big = pnoise(h, w, r, 1, 1, 2.2, 1); m_ = pnoise(h, w, r, 1, 2, 1.7, 3); n_ = pnoise(h, w, r, 1, 1, .6, 14); Y = np.arange(h)[:, None] / h; f_ = (Y * 72 + .80 * big + .16 * m_ + .5 * np.sin(2 * np.pi * np.arange(w)[None, :] / w)) % 1; g = np.where(f_ < .68, f_ / .68, (1 - f_) / .32); hgt = np.clip(.22 + .5 * g + .04 * n_, 0, 1)
    c0 = ramp(np.clip(.36 + .22 * g + .10 * big + .07 * n_, 0, 1), hexc(0xb87440), hexc(0xd99a5c), hexc(0xefbe80), hexc(0xf8d8a4)); kolumna('piasek', hgt, c0)
def kaktus():   # zebra z rzedami areol i jasnych kolcow, matowy woskowy nalot
    h, w = size('kaktus'); r = np.random.default_rng(44); n_ = pnoise(h, w, r, 1, 1, 1.4, 4); big = pnoise(h, w, r, 1, .5, 2., 1); X = np.arange(w)[None, :] / w; Y = np.arange(h)[:, None] / h; f_ = (X * 6) % 1; z = np.cos((f_ - .5) * np.pi) ** .8 + 0 * Y; hgt = np.clip(.12 + .75 * z + .03 * n_, 0, 1)
    c0 = ramp(np.clip(.12 + .72 * z + .10 * n_ + .08 * big, 0, 1), hexc(0x2c3a24), hexc(0x566b3e), hexc(0x83945a), hexc(0xb4b480)); yy = (Y * 64 + .5 * (np.floor(X * 6) % 2)) % 1 - .5; dx = (f_ - .5); a_ = np.arctan2(yy * .75, dx); ro = np.hypot(dx * 1.35, yy); kol_ = ((ro < .46) & (np.cos(a_ * 7) > .86)).astype(float); c0 = lay(c0, hexc(0xf0e2bc), np.maximum(kol_ * .75, np.clip(1 - ro * 9, 0, 1))); kolumna('kaktus', np.clip(hgt + .1 * kol_, 0, 1), c0)
kora(); piaskowiec(); piasek(); kaktus(); zapisz('piaskowa')
