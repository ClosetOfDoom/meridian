# LODOWA, swiat lodowcow: atlas (galaz swierka pod sniegiem, limba, oszroniony modrzew, wierzba polarna, sople, porosty, skalnica, kora, gnejs, lod lodowcowy).
# blender -b --factory-startup --python tools/assets/las/lodowa_atlas.py -- --out KATALOG
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import atlas_lib as A
from atlas_lib import *
from lodowa_kafle import KAFLE as TILES
argv = sys.argv[sys.argv.index('--') + 1:]; arg = dict(zip(argv[::2], argv[1::2]))
start(arg['--out'], TILES, int(arg.get('--size', 2048)), 29); rng = A.rng
IGL = pal(0x16302c, 0x27504a, 0x4a7a6e, 0x86aa9c); LIM = pal(0x1d3a2a, 0x35603f, 0x5f8a58, 0x9dba86); SN = pal(0x8fa9c6, 0xc3d3e4, 0xe6eef6, 0xffffff); SZR = pal(0x7f93a8, 0xb4c4d4, 0xdfe8f0, 0xffffff)
KORA = hexc(0x4a3a30); Z = (0, 0, 1)

def czapa(mb, q, r, sq=.55, n=8):   # poduszka sniegu: bialy wierzch, blekitny spod
    ball(mb, q, r, hexc(0xdbe6f1), 1.12, n, sq, .35)

def igly(mb, p, d, L, n, dl, pal_, br, z, rozw=1.05, gr=.0036, szron=.0):
    """galazka z iglami po obu stronach i na wierzchu"""
    p = Vector((p[0], p[1], z)); d = Vector(d).normalized(); sd = Vector((-d.y, d.x, 0)); twig(mb, p, p + d * L, .0042, mul(KORA, .9), .002)
    for i in range(n):
        t = (i + .5) / n; q = p + d * L * t
        for s in (-1, 1):
            e = d * rng.uniform(.55, .95) + sd * s * rozw + Vector((0, 0, rng.uniform(-.1, .5))); l = dl * rng.uniform(.8, 1.15) * (1 - .35 * t * t); P = SZR if rng.random() < szron else pal_
            leaf(mb, q, e, Z, l, gr * 2, P, br * rng.uniform(.8, 1.15), .3, .15, p_zdzblo, 2, .5, cols=(-1, 0, 1))

def galaz(snieg, sd):
    """cala galaz swierka z gory: nasada u dolu kafla, boczne pedy, snieg lezy wzdluz osi i na pedach; kafel 1:4"""
    mb = MB(); rng.seed(sd); hw = .115
    for pt in (0, 1):
        m = 21
        for i in range(m):
            t = (i + .3 * pt) / m; y = -.49 + .95 * t; w = hw * min(1, .45 + 2.6 * t) * (1 - t ** 2.4) ** .8 + .012
            for s in (-1, 1):
                a_ = rng.uniform(.62, .95); L = w * rng.uniform(.88, 1.1) / math.sin(a_); d = (s * math.sin(a_), math.cos(a_), 0); L = min(L, .19); br = (.72, 1.05)[pt] * rng.uniform(.85, 1.1)
                igly(mb, (0, y), d, L, int(L / .0085), .026, dark(IGL) if pt == 0 else IGL, br, (-.05, .012)[pt] + rng.uniform(0, .01), szron=.10 + .25 * snieg)
                if pt and rng.random() < snieg:
                    k = int(L / .017); [czapa(mb, (d[0] * L * u / k, y + d[1] * L * u / k, .030), rng.uniform(.011, .019) * (1.15 - .5 * u / k) * (.7 + .4 * snieg)) for u in range(k) if rng.random() < .35 + .6 * snieg]
    igly(mb, (0, -.49), (0, 1, 0), .96, 70, .028, IGL, 1.05, .02, szron=.2)
    y = -.47
    while y < .44: r = rng.uniform(.016, .030) * (.55 + .55 * snieg) * (1 - .45 * abs(y)); czapa(mb, (rng.uniform(-.008, .008), y, .035), r); y += r * rng.uniform(.8, 1.9 - .7 * snieg)
    return mb
def dark(p): return [mul(p[0], .6), mul(p[0], .85), mul(p[1], .75), mul(p[1], .9)]
kafel('gal1', galaz(.92, 3), True); kafel('gal2', galaz(.42, 5), True)

def peczki(n, dl, r, ile, snieg):
    """limba: peczki dlugich igiel z sniegiem posrodku"""
    mb = MB(); e = blob(r, 1.0)
    for pt, nn in ((0, int(n * 1.1)), (1, n)):
        for q in spots(nn, e, .95):
            u = q.length / r; z = -.15 if pt == 0 else (1 - u * u) * .14; P = dark(LIM) if pt == 0 else LIM; o = Vector((q.x, q.y, 0)) * .55
            twig(mb, (q.x * .4, q.y * .4, z - .05), (q.x, q.y, z), .006, KORA)
            for i in range(ile):
                a_ = i * 2.4 + rng.uniform(-.3, .3); v = Vector((math.cos(a_), math.sin(a_), rng.uniform(.0, .8))) + o; l = dl * rng.uniform(.75, 1.1); leaf(mb, (q.x, q.y, z), v, Z, l, .0085, SZR if rng.random() < .22 else P, rng.uniform(.82, 1.12) * (.9 + .15 * q.y / r), .3, .25, p_zdzblo, 3, .6, cols=(-1, 0, 1))
            if pt and rng.random() < snieg: [czapa(mb, (q.x + rng.uniform(-.02, .02), q.y + .01 + rng.uniform(-.015, .02), z + .05), rng.uniform(.020, .036)) for _ in range(3)]
    return mb
kafel('limba', peczki(17, .115, .39, 44, .75)); kafel('limbaG', peczki(44, .075, .43, 26, .62))

def pedy(P, n, kol, szron, zwis):
    """bezlistne witki w szronie: nasada u dolu"""
    mb = MB()
    def rozgalez(q, a_, L, r, g, z):
        m = 5; P_ = [Vector((q[0], q[1], z))]
        for k in range(m): a_ += rng.uniform(-.16, .16) - zwis * math.cos(a_) * .0; P_.append(P_[-1] + Vector((math.cos(a_), math.sin(a_), 0)) * L / m)
        for u, v in zip(P_, P_[1:]):
            twig(mb, u, v, r, mul(kol, rng.uniform(.8, 1.15)), r * .85)
            if rng.random() < szron: o_ = Vector((-.35 * r, .55 * r, r * .8)); twig(mb, u + o_, v + o_, r * 1.05 + .0022, SZR[1] if isinstance(SZR, (list, tuple)) and not isinstance(SZR[0], (int, float)) else SZR, r * .9 + .002)   # ciagla otulina szronu: z daleka jasna linia, nie kropki
            for _ in range(int(L * 26)):   # krysztalki szronu
                t = rng.random(); w = u.lerp(v, t); b = a_ + rng.choice((-1, 1)) * rng.uniform(.25, .75)
                if rng.random() < szron: leaf(mb, w + Vector((0, 0, .008)), (math.cos(b), math.sin(b), .3), Z, rng.uniform(.020, .038), .012, SZR, rng.uniform(.9, 1.1), .2, .1, p_zdzblo, 2, .4, cols=(-1, 0, 1))
        if g: [rozgalez(P_[k], a_ + s * rng.uniform(.45, .85), L * rng.uniform(.5, .72), r * .6, g - 1, z + rng.uniform(-.02, .03)) for k in (1, 2, 3, 4) for s in ((-1, 1) if rng.random() < .55 else (rng.choice((-1, 1)),))]
    for i in range(n): rozgalez((rng.uniform(-.04, .04), -.47), 1.5708 + (i / max(1, n - 1) - .5) * P, rng.uniform(.52, .72), .0115, 2, rng.uniform(-.05, .05))
    return mb
kafel('modrzew', pedy(1.5, 5, hexc(0x6b5340), .85, 0), True); kafel('wierzba', pedy(1.3, 9, hexc(0xa8432c), .28, 0), True)

def zaspa():   # platek nawianego sniegu o miekkim brzegu
    mb = MB(); e = blob(.44, .9)
    for q in spots(150, e, .98): u = q.length / .44; czapa(mb, (q.x, q.y, (1 - u * u) * .12), rng.uniform(.045, .075) * (1.25 - .75 * u), .5, 10)
    return mb
kafel('zaspa', zaspa())
def galazki():
    mb = MB()
    for i in range(15): an = rng.uniform(0, 6.28); q = Vector((rng.uniform(-.32, .32), rng.uniform(-.32, .32), 0)); igly(mb, q, (math.cos(an), math.sin(an), 0), rng.uniform(.10, .24), 18, .030, [hexc(0x5a3d26), hexc(0x7d5a38), hexc(0x9d7a50), hexc(0xb99a70)] if i % 3 else IGL, .95, i * .004)
    for i in range(7): szyszka(mb, (rng.uniform(-.3, .3), rng.uniform(-.3, .3), .08), rng.uniform(0, 6.28), .085)
    for q in spots(26, lambda a_: .42): czapa(mb, (q.x, q.y, .03), rng.uniform(.014, .034))
    return mb
def szyszka(mb, q, an, L):
    d = Vector((math.cos(an), math.sin(an), 0)); sd = Vector((-d.y, d.x, 0))
    for i in range(11):
        t = i / 11; w = L * .30 * math.sin(math.pi * (t * .85 + .12))
        for s in (-1, 0, 1): leaf(mb, Vector(q) + d * L * (1 - t) + sd * s * w * .6 + Vector((0, 0, .02 + .002 * i)), -d * .4 - sd * s * .8 * -1 + d * .9, Z, L * .24, L * .22, pal(0x3a2416, 0x6a452a, 0x93683f, 0xb98c5c), .9 + .1 * s, .2, .3, p_owal, 3, 0)
kafel('galazki', galazki())
def sople():   # gora kafla = okap
    mb = MB(); ICE = [hexc(0x7fb4d6), hexc(0xb7dcee), hexc(0xeaf7fc)]
    for i in range(17):
        x = -.46 + .92 * (i + .5) / 17 + rng.uniform(-.015, .015); L = rng.uniform(.25, .95) * (.6 + .4 * math.sin(i * 1.9) ** 2); w = .012 + .030 * L; m = 9; vs, cs, fs = [], [], []
        for k in range(m + 1):
            t = k / m; ww = w * (1 - t) ** .75 * (1 + .10 * math.sin(t * 34 + i)) + .0012
            for j, s in enumerate((-1, -.4, .3, 1)): vs.append(Vector((x + s * ww, .49 - L * t, .05 * (1 - s * s)))); cs.append((*mul(mix(ICE[0], ICE[2], (.15, .95, .55, .25)[j]), .9 + .15 * t), .8))
        for k in range(m):
            for j in range(3): u = k * 4 + j; fs.append((u, u + 1, u + 5, u + 4))
        mb.add(vs, fs, cs)
    for i in range(26): czapa(mb, (-.46 + .92 * i / 25, .475, .05), rng.uniform(.022, .038))
    return mb
def _sople():
    if A.TYLKO and 'sople' not in A.TYLKO: return
    kafel('sople', sople(), True)
_sople()
def borowka():
    mb = MB(); L = pal(0x5a1f1c, 0x8c3322, 0xb9553a, 0xe0906a); G2 = pal(0x203a26, 0x3b6038, 0x6a8a50, 0xa8bc84); e = blob(.42, 1)
    for q in spots(30, e, .95):
        az = math.atan2(q.y, q.x) + rng.uniform(-.7, .7); d = Vector((math.cos(az), math.sin(az), 0)); p = q - d * .06; twig(mb, p, q + d * .06, .004, mul(KORA, .9))
        for k in range(8): t = k / 8; s = 1 if k % 2 else -1; leaf(mb, p + d * .13 * t + Vector((0, 0, .01 + .004 * k)), d * .5 + Vector((-d.y, d.x, .2)) * s, Z, .066, .040, L if rng.random() < .38 else G2, rng.uniform(.85, 1.1), .25, .4, p_owal, 5, .8)
    for q in spots(24, e, .8): ball(mb, (q.x, q.y, .09), .017, hexc(0xc4202a), 1.8)
    for q in spots(13, e, .95): czapa(mb, (q.x, q.y, .10), rng.uniform(.016, .032))
    return mb
kafel('borowka', borowka())
def kwiat(typ):
    mb = MB()
    if typ == 'skalnica':
        L = pal(0x7a2a86, 0xb04fc0, 0xdd8ae2, 0xffd0fa)
        for q in spots(9, lambda a_: .36):
            for k in range(5): a_ = k * 1.2566 + q.x * 7; leaf(mb, (q.x, q.y, .02), (math.cos(a_), math.sin(a_), .25), Z, .135, .10, L, rng.uniform(.9, 1.08), .25, .6, p_owal, 5, .7)
            [ball(mb, (q.x + .02 * math.cos(k * 1.25), q.y + .02 * math.sin(k * 1.25), .06), .012, hexc(0xf0a030), 1.5, 5) for k in range(5)]
    elif typ == 'arnika':
        L = pal(0xc9a030, 0xf0cc50, 0xfbe68a, 0xfff6cc)
        for k in range(8): a_ = k * .7854; leaf(mb, (0, 0, .002 * k), (math.cos(a_), math.sin(a_), .22), Z, .45, .28, L, rng.uniform(.92, 1.05), .25, .7, p_owal, 7, .75)
        for k in range(30): a_ = k * 2.4; r = .12 * math.sqrt(k / 30); ball(mb, (r * math.cos(a_), r * math.sin(a_), .10), .020, hexc(0xb86a18), 1.5, 6)
    elif typ == 'szyszka': szyszka(mb, (-.4, 0, 0), 0, .8)
    elif typ == 'klos':
        P = pal(0x8d8168, 0xb8ab8c, 0xdcd2b8, 0xffffff); twig(mb, (0, -.5, 0), (.02, .30, 0), .010, hexc(0x8d8168), .006)
        for i in range(26): t = i / 26; s = 1 if i % 2 else -1; leaf(mb, (.02 * t, -.10 + .50 * t, 0), (s * .5, 1, .1), Z, .15, .040, SZR if i % 3 == 0 else P, rng.uniform(.85, 1.1), .3, .3, p_owal, 4, .6)
    return mb
for k in ('skalnica', 'arnika', 'szyszka', 'klos'): kafel(k, kwiat(k), k == 'klos')
def porost():   # plat chrobotka i porostow: rozgalezione krzaczki
    mb = MB(); C = pal(0x6d7f78, 0x9fb1a4, 0xcdd8c6, 0xf2f6e6); O = pal(0x9a5a18, 0xcf8a2a, 0xe8b455, 0xf6d890)
    for q in spots(80, lambda a_: .44):
        for k in range(8): a_ = rng.uniform(0, 6.28); leaf(mb, (q.x, q.y, rng.uniform(0, .05)), (math.cos(a_), math.sin(a_), .6), Z, .055, .022, O if q.x * 3.1 % 1 > .80 else C, rng.uniform(.75, 1.1), .2, .5, p_dab, 6, .5)
    return mb
kafel('porost', porost())
def szron():   # kwiaty szronu: pierzaste krysztaly z jednej nasady
    mb = MB()
    for i in range(11):
        an = 1.5708 + (i / 10 - .5) * 2.3; L = rng.uniform(.55, .92) * (1 - .22 * abs(i / 5 - 1)); d = Vector((math.cos(an), math.sin(an), 0)); sd = Vector((-d.y, d.x, 0)); p = Vector((0, -.48, .004 * i)); leaf(mb, p, d, Z, L, .030, SZR, 1.0, .3, .1, p_zdzblo, 6, .5)
        for k in range(13):
            t = .2 + .75 * k / 13; [leaf(mb, p + d * L * t, d * .8 + sd * s, Z, .10 * (1.1 - t), .017, SZR, rng.uniform(.9, 1.1), .3, .1, p_zdzblo, 3, .5, cols=(-1, 0, 1)) for s in (-1, 1)]
    return mb
kafel('szron', szron(), True)

def kryjacy(name, f):
    if A.TYLKO and name not in A.TYLKO: return
    u0, v0, u1, v1 = TILES[name]; x0, y0, x1, y1 = (int(round(t * A.S)) for t in (u0, v0, u1, v1)); w, h = x1 - x0, y1 - y0; Y, X = np.mgrid[0:h, 0:w]; col, tr = f((X + .5) / w, (Y + .5) / h); A.COL[y0:y1, x0:x1, :3] = np.clip(col, 0, 1); A.COL[y0:y1, x0:x1, 3] = 1; A.NM[y0:y1, x0:x1, 2] = tr
kryjacy('zdzblo', lambda x, y: (ramp(y, hexc(0x6a5f48), hexc(0xa09070), hexc(0xcfc6ae), hexc(0xf4f6f8)) * (1 + np.sin(x * 26) * .06)[..., None], .3 + .4 * y))
def f_sloje(x, y):
    q = np.hypot(x - .47, y - .52) * 2; a_ = np.arctan2(y - .52, x - .47); q = q + .03 * np.sin(3 * a_ + 1); g = .5 + .5 * np.sin(q * 74 + 2 * np.sin(q * 11)); return lay(ramp(g, hexc(0x7a5a38), hexc(0xb0895a), hexc(0xd6b98c)), hexc(0x43342a), np.clip((q - .84) * 9, 0, 1)), 0 * x
kryjacy('sloje', f_sloje)
kryjacy('snieg', lambda x, y: (ramp(.5 + .25 * np.sin(x * 6.28) * np.sin(y * 6.28) + .2 * y, hexc(0xc6d6e6), hexc(0xe2ebf4), hexc(0xf6fafd)), .2 + 0 * x))

# ------------------------------------------------------------------------------------------------- kora, gnejs, lod
def kora():
    h, w = size('kora_s'); r = np.random.default_rng(4); p = pnoise(h, w, r, 1, 2, 2.0, 2); n_ = pnoise(h, w, r, 1, 1, 1.2, 6); e1, f1, v1 = worley(h, w, r, 7, 40, p * .3, n_ * .3); e2, f2, v2 = worley(h, w, r, 13, 78, n_ * .3, p * .3)
    pl = np.clip(e1 * 2.4, 0, 1) ** .8; hgt = np.clip(pl * (.5 + .35 * v1) + .16 * np.clip(e2 * 3, 0, 1) * pl + .05 * n_, 0, 1); c0 = ramp(np.clip(hgt, 0, 1), hexc(0x1d1614), hexc(0x4c3b32), hexc(0x7a655a), hexc(0xa29389)) * (.82 + .32 * v1)[..., None]
    c0 = lay(c0, hexc(0xa9b79a), np.clip(p * .6 + n_ * .4 - .95, 0, 1) * .7 * pl); kolumna('kora_s', hgt, c0)
def gnejs():
    h, w = size('kora_b'); r = np.random.default_rng(12); big = pnoise(h, w, r, 1, 1.2, 2.2, 2); n_ = pnoise(h, w, r, 1, 1, 1.2, 8); Y = np.arange(h)[:, None] / h; war = .5 + .5 * np.sin(2 * np.pi * (Y * 26 + big * .9 + n_ * .12)); e, f, v = worley(h, w, r, 4, 22, big * .5, n_ * .25)
    cr = np.clip(1 - e * 7, 0, 1); hgt = np.clip(.62 + .14 * war + .10 * n_ - .5 * cr, 0, 1); c0 = ramp(np.clip(.25 + .45 * war + .15 * n_ + .12 * big, 0, 1), hexc(0x2f3846), hexc(0x56616f), hexc(0x838d99), hexc(0xb3b7ba)); c0 = lay(c0, hexc(0xb87a3c), np.clip(big * .8 + n_ * .6 - 1.35, 0, 1) * .75); c0 = lay(c0, hexc(0x1c222c), cr * .75); kolumna('kora_b', hgt, c0)
def lod():
    h, w = size('lod'); r = np.random.default_rng(31); big = pnoise(h, w, r, 1, 1.0, 2.6, 1); mid = pnoise(h, w, r, 1, .8, 2.0, 3); n_ = pnoise(h, w, r, 1, 1, 1.3, 9); pion = pnoise(h, w, r, 1, .22, 1.7, 4); e, f, v = worley(h, w, r, 2, 9, big * .5, mid * .35); e2, f2, v2 = worley(h, w, r, 5, 27, mid * .5, big * .5)
    cr = np.clip(1 - e * 16, 0, 1); dr = np.clip(1 - e2 * 22, 0, 1) * (v2 > .55); hgt = np.clip(.6 + .16 * v + .07 * mid + .02 * n_ - .25 * cr, 0, 1); t = np.clip(.50 + .16 * big + .10 * mid + .10 * pion + .16 * (v - .5) + .025 * n_, 0, 1)
    c0 = ramp(t, hexc(0x3f86b2), hexc(0x6fb1d2), hexc(0x9dcde2), hexc(0xc9e4ee), hexc(0xe8f4f9)); c0 = lay(c0, hexc(0x1f5f90), cr * .55); c0 = lay(c0, hexc(0xf4fafd), dr * .7); ch = pnoise(h, w, r, .8, 1, 1.2, 12); c0 = lay(c0, hexc(0xf2f9fc), np.clip(ch * .8 + mid * .5 - 1.7, 0, 1) * .8); kolumna('lod', hgt, c0, 1.3)
kora(); gnejs(); lod(); zapisz('lodowa')
