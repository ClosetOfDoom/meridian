# NEMEA, dodatkowy pas atlasu (512 px na prawo od starego atlasu 2048): kamien pradawnych, trzcina bagienna, liscie i kwiat lilii, rzezbiony fryz, omszale ciosy.
# Stary atlas zostaje nietkniety; pas dokleja tools/assets/nemea/pas.mjs. blender -b --factory-startup --python tools/assets/las/nemea_pas_atlas.py -- --out KATALOG
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atlas_lib as A
from atlas_lib import *
TILES = {'kora_b': (0, 0, .125, 1), 'trzcina': (.125, .5, .25, 1), 'lilia': (.125, .375, .25, .5), 'kwiat': (.125, .25, .25, .375), 'relief': (.125, .125, .25, .25), 'cegly': (.125, 0, .25, .125)}
argv = sys.argv[sys.argv.index('--') + 1:]; arg = dict(zip(argv[::2], argv[1::2]))
start(arg['--out'], TILES, 2048, 61); rng = A.rng; Z = (0, 0, 1)
TRZ = pal(0x1c3a10, 0x3f6e1e, 0x7a9c34, 0xc8c670); LIL = pal(0x0f3a22, 0x23683a, 0x4f9a4a, 0xa8cc6a); ROZ = pal(0x9c2a62, 0xe07aa4, 0xffc4d6, 0xfff2f0); SUCH = pal(0x4a3a18, 0x7c6428, 0xb09a4c, 0xdccb86)
smooth_ = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))

def trzcina():   # palka wodna: dlugie wstegi, dwie brazowe kolby; 1:4, nasada u dolu
    mb = MB(); BR = hexc(0x5a3216)
    for i in range(24):
        x = -.105 + .21 * (i + .5) / 24; a = 1.5708 - x * 1.5 + rng.uniform(-.10, .10); leaf(mb, (x * .75, -.5, -.02 + .002 * i), (math.cos(a), math.sin(a), .04), Z, rng.uniform(.55, .94), .016, SUCH if rng.random() < .16 else TRZ, rng.uniform(.72, 1.14), .35, .28, p_zdzblo, 10, .6, cols=(-1, 0, 1))
    for x0, h in ((-.038, .80), (.030, .88), (.062, .68)):
        b = Vector((x0 * .6, -.5, .02)); c = Vector((x0, -.5 + h, .02)); twig(mb, b, c, .006, TRZ[1], .0045); q = Vector((x0, -.5 + h - .13, .025))
        for k in range(16): ball(mb, q + Vector((0, .0065 * k, 0)), .0125, mul(BR, rng.uniform(.85, 1.15)), 1.5, 8, 1, .1)
        twig(mb, c, c + Vector((0, .05, 0)), .003, SUCH[2], .001)
    return mb
kafel('trzcina', trzcina(), True)

def lilia():   # liscie lilii widziane z gory: tarcze z wcieciem i promienistym nerwem, brzeg czerwonawy; miedzy nimi rzesa
    mb = MB(); tarcze = []
    for q in spots(9, lambda a: .40, .92): tarcze.append((q, rng.uniform(.105, .165)))
    for q in spots(150, lambda a: .47): ball(mb, (q.x, q.y, -.05), rng.uniform(.007, .014), mul(LIL[2], rng.uniform(.7, 1.15)), 1.3, 7, .35, .5)
    for k, (q, r) in enumerate(tarcze):
        w0 = rng.uniform(0, 6.28); n = 34; v = [(q.x, q.y, .012 * k)]; c = [(*mul(LIL[3], .8), .5)]; f = []; ton = rng.uniform(.82, 1.12)
        for ring, z in ((.5, .004), (.93, .010), (1., .022)):
            for i in range(n):
                a = w0 + .16 + (6.2832 - .32) * i / (n - 1); ner = .5 + .5 * math.cos((i % 4) * 1.5708); rr = r * ring * (1 + .015 * math.sin(a * 5 + k)); v.append((q.x + math.cos(a) * rr, q.y + math.sin(a) * rr, .012 * k + z)); kol = mix(mix(LIL[1], LIL[2], .45 * ring + .35 * ner), pal(0x7c3a2c)[0], .55 if ring == 1. else 0); c.append((*mul(kol, ton), .6))
        for i in range(n - 1):
            f.append((0, 1 + i, 2 + i))
            for m in (0, 1): f.append((1 + m * n + i, 1 + (m + 1) * n + i, 2 + (m + 1) * n + i, 2 + m * n + i))
        mb.add(v, f, c)
    return mb
kafel('lilia', lilia())

def kwiat():   # lotos z gory: trzy pietra rozowych platkow, zolty srodek
    mb = MB()
    for w, n, z in ((1, 11, 0), (.78, 10, .03), (.52, 8, .06)):
        for k in range(n): a = k * 6.2832 / n + w * 2.1; leaf(mb, (0, 0, z), (math.cos(a), math.sin(a), .25 + .5 * (1 - w)), Z, .46 * w, .19 * w + .03, ROZ, rng.uniform(.92, 1.06), .35, .5, p_dlugi, 9, .9)
    for k in range(34): a = k * 2.4; r = .075 * math.sqrt(k / 34); ball(mb, (r * math.cos(a), r * math.sin(a), .20), .013, hexc(0xf4c23a), 1.5, 6, 1, .5)
    return mb
kafel('kwiat', kwiat())

def kryjacy(name, f):
    u0, v0, u1, v1 = TILES[name]; x0, y0, x1, y1 = (int(round(t * A.S)) for t in (u0, v0, u1, v1)); w, h = x1 - x0, y1 - y0; Y, X = np.mgrid[0:h, 0:w]; hgt, col, tr = f((X + .5) / w, (Y + .5) / h); gx = np.roll(hgt, -1, 1) - np.roll(hgt, 1, 1); gy = np.roll(hgt, -1, 0) - np.roll(hgt, 1, 0)
    A.COL[y0:y1, x0:x1, :3] = np.clip(col * (1 + np.clip((gx - gy) * 1.1, -.45, .55))[..., None], 0, 1); A.COL[y0:y1, x0:x1, 3] = 1; A.NM[y0:y1, x0:x1, 0] = np.clip(.5 - gx * 1.5, 0, 1); A.NM[y0:y1, x0:x1, 1] = np.clip(.5 - gy * 1.5, 0, 1); A.NM[y0:y1, x0:x1, 2] = tr
KAM = [hexc(x) for x in (0x3a4038, 0x606658, 0x868a76, 0xaeb09a)]; MCH = [hexc(x) for x in (0x24360f, 0x456020, 0x7a8c38)]
def f_cegly(x, y):   # wielkie ciosy bez zaprawy, zaokraglone, w szczelinach mech
    r = np.random.default_rng(8); n = 4; row = np.floor(y * n).astype(int); cx = (x * 3 + (r.random(n) * .9)[row]) % 3; col = np.floor(cx).astype(int); v = r.random((n, 3))[row, col]; e = np.minimum(np.minimum(cx % 1, 1 - cx % 1) / 3, np.minimum(y * n % 1, 1 - y * n % 1) / n); q = pnoise(*x.shape, np.random.default_rng(5), 1, 1, 1.4, 3); q2 = pnoise(*x.shape, np.random.default_rng(6), 1, 1, 1., 8)
    m = smooth_(.004, .040, e + .006 * q); c0 = ramp(np.clip(.30 + .40 * v + .14 * q + .07 * q2, 0, 1), *KAM[:3]); mo = np.clip(smooth_(.2, 1.3, q + 1.5 * (1 - m)), 0, 1) * .85; return m * .7 + .05 * q2, lay(c0 * (.45 + .55 * m)[..., None], ramp(np.clip(.4 + .2 * q2, 0, 1), *MCH), mo), 0 * x
kryjacy('cegly', f_cegly)
def f_relief(x, y):   # fryz pradawnych: maski o trojkatnych oczach, miedzy nimi spirale, u gory i dolu zeby; w oczach turkus
    q = pnoise(*x.shape, np.random.default_rng(12), 1, 1, 1.4, 3); q2 = pnoise(*x.shape, np.random.default_rng(13), 1, 1, 1., 8); lin = lambda d, w: 1 - smooth_(w * .6, w, np.abs(d)); g = 0 * x
    g = np.maximum(g, np.maximum(lin(y - .86, .018), lin(y - .14, .018))); zab = np.abs(((x * 8) % 1) - .5) * 2; g = np.maximum(g, (y > .88) * smooth_(.0, .12, (y - .88) / .11 - zab)); g = np.maximum(g, (y < .12) * smooth_(.0, .12, (.12 - y) / .11 - zab))
    X = (x * 2) % 1; cx = X - .27; cy = y - .5; t = np.maximum(np.abs(cx) / .19, np.abs(cy) / .30); tw = 1 - smooth_(.92, 1.0, t ** 1 + .10 * (np.abs(cx) / .19) * (cy < -.1)); ob = lin(np.maximum(np.abs(cx) / .19, np.abs(cy) / .30) - .97, .07); g = np.maximum(g, ob)
    oko = np.zeros_like(x)
    for s in (-1, 1): ex, ey = (cx - s * .085) / .062, (cy - .09) / .055; oko = np.maximum(oko, 1 - smooth_(.75, 1.05, np.maximum(np.abs(ex) + .0 * ey, np.abs(ey + .35 * ex * s))))
    nos = 1 - smooth_(.8, 1.1, np.maximum(np.abs(cx) / (.028 + .06 * np.clip(.06 - cy, 0, .2)), np.abs(cy + .02) / .13)); ust = np.maximum(lin(cy + .205, .045) * (np.abs(cx) < .13), 0); zeb = (np.abs(((cx * 26) % 1) - .5) < .16) * ust
    sx, sy = X - .74, y - .5; rr = np.hypot(sx * .5, sy) * 1.0; aa = np.arctan2(sy, sx * .5); sp = lin(((rr * 17 - aa / 6.2832) % 1) - .5, .30) * (rr < .23) ; g = np.maximum(g, sp)
    h = .55 * tw * .5 + g * .55 + nos * .4 + ust * .3 - oko * .55 - zeb * .3; h = h - .10 * np.clip(q, 0, 2); c0 = ramp(np.clip(.34 + .13 * q + .06 * q2 + .30 * np.clip(h, -1, 1), 0, 1), *KAM); mo = smooth_(.5, 1.6, q + .8 * (1 - np.clip(h * 2, 0, 1))) * .8; c0 = lay(c0, ramp(np.clip(.4 + .2 * q2, 0, 1), *MCH), mo); c0 = lay(c0, hexc(0x2ad0b4), oko * .92); return h * .8 + .04 * q2, c0, 0 * x
kryjacy('relief', f_relief)
def kamien():   # zwietrzaly kamien dzungli: warstwy i pekniecia, zacieki, porosty jasne, mech w zaglebieniach
    h, w = size('kora_b'); r = np.random.default_rng(22); big = pnoise(h, w, r, 1, .6, 2.0, 1); n1 = pnoise(h, w, r, 1, 1, 1.4, 5); n2 = pnoise(h, w, r, 1, 1, 1., 14); e, f, v = worley(h, w, r, 3, 22, big * .3, n1 * .15); e2, f2, v2 = worley(h, w, r, 10, 80, n1 * .2, big * .2); szcz = np.clip(1 - e * 11, 0, 1); por = np.clip(1 - f2 * 2.2, 0, 1) * (v2 > .80)
    hgt = np.clip(.5 + .14 * n1 + .08 * n2 + .22 * (v - .5) - .45 * szcz, 0, 1); c0 = ramp(np.clip(.42 + .16 * big + .10 * n1 + .07 * n2 + .22 * (v - .5), 0, 1), *KAM); zac = pnoise(h, w, r, 9, 1, 1.5, 3); c0 = lay(c0, hexc(0x2e332c), np.clip(zac * .5 - .15, 0, .55)); c0 = lay(c0, hexc(0xb8c2a0), np.clip(por * 1.6, 0, 1) * .6)
    c0 = lay(c0, ramp(np.clip(.45 + .2 * n2, 0, 1), *MCH), np.clip(smooth_(.5, 1.7, big + .7 * n1 + .8 * szcz), 0, 1) * .80); c0 = lay(c0, hexc(0x171a14), szcz * .75); kolumna('kora_b', hgt, c0)
kamien(); zapisz('nemeapas')
