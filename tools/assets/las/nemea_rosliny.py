# NEMEA, zalany las i odkrywalne miejsca. Drzewa bagienne na korzeniach podporowych, uschle pnie z hubami, trzcina, lilie.
# Stare gatunki NEMEI buduje tools/assets/nemea/drzewa.py; te trafiaja do assets/forge/las_nemea.
# blender -b --factory-startup --python tools/assets/las/nemea_rosliny.py -- --out KATALOG [--blend plik.blend] [--atlas plik.png] [--only a,b]
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rosliny_lib import *
from siatka import clump, hat
from nemea_kafle import KAFLE
import siatka
ustaw(KAFLE)
KORA = np.array([1.02, .96, .84])

def podpory(g, s, lod, ax, r0, bark):
    """korzenie podporowe: wychodza z pnia nad woda, lukiem spadaja w mul; srodek jest cienszy od korony korzeni"""
    sd = s['seed']; n = s['korzenie']; R = s['stopa']; kol = np.array(s['kora'])
    for k in range(n):
        c = gen(sd, 21, k); a = k * 2 * np.pi / n + c.uniform(-.16, .16); y0 = s['odejscie'] * c.uniform(.55, 1.0) * (1 if k % 2 else .74); rr = R * c.uniform(.80, 1.0); skr = c.uniform(-.28, .28); m = (9, 6, 4)[lod]
        A_ = ax(y0) + hor(a) * r0(y0) * .55; E = np.array([0, -6.0, 0]) + hor(a + skr) * rr * 1.06; P = bez(A_, A_ + hor(a) * rr * .42 + UP * .5, hor(a + skr * .7) * rr * .92 + UP * y0 * .62, E, m); t = np.linspace(0, 1, m); r = s['r'] * lerp(.36, .20, t) * c.uniform(.85, 1.15)
        tube(g, P, r, (8, 5, 3)[lod], bark, (0, 0), kol * lerp(.70, .92, c.random()), moss=.75, ao=lerp(.95, .60, smooth(4, -1, P[:, 1])))
        if lod < 2:   # rozwidlenie nad sama woda
            j = int(m * .58); q = P[j]; b = a + skr + (.42 if k % 2 else -.42); e = hor(b) * rr * .98 - UP * 5; tube(g, bez(q, q + hor(b) * 1.2 - UP * .4, e + UP * 6.2, e, (6, 4)[lod]), lerp(r[j] * .75, r[j] * .42, np.linspace(0, 1, (6, 4)[lod])), (6, 4)[lod], bark, (0, 0), kol * .72, moss=.6)

def bagienne(s, lod):
    """drzewo zalanego lasu: korzenie podporowe, zebrowany pien, plaskie parasole lisci, brody mchu i korzenie powietrzne az do wody"""
    sd = s['seed']; rng = gen(sd); g = G(); H = s['H']; kora = np.array(s['kora']); top = H * s['rozwidlenie']; y0 = s['korona'] * H; la = s['la']; bark = 'kora_o'; sig = np.array(s['odcien'])
    ax = lambda y: hor(la) * s['lean'] * H * (max(0, y) / H) ** 1.7 + np.array([math.sin(y * .09 + sd) - math.sin(sd), 0, math.cos(y * .075 + sd) - math.cos(sd)]) * s['gie'] * min(1, max(0, y) / 14) + UP * y
    prof = lambda y: s['r'] * lerp(1.0, .50, np.clip(y / top, 0, 1) ** .9) * (1 - .42 * float(smooth(s['odejscie'] * .6, -1, y))) * (1 + .16 * math.exp(-((y - s['odejscie'] * .75) / 3.4) ** 2))
    ys = np.array(([-6, -1, .8, 2.6, 4.4, 6.4, 8.6, 11, 14, 18, 23, 29, 36, 43], [-6, 0, 3, 6.5, 10, 16, 26, 38], [-6, 2, 8, 20])[lod], float); ys = np.append(ys[ys < top - 3], top); sides = (22, 12, 6)[lod]; th = np.linspace(0, 2 * np.pi, sides + 1); P = np.array([ax(y) for y in ys])
    R = np.array([[prof(y) * (1 + .13 * math.exp(-max(0, y - 2) / 16) * math.cos(s['zebra'] * t + .05 * y) + .03 * math.sin(3 * t + y * .2)) for t in th] for y in ys]); V = P[:, None] + np.stack([np.cos(th), 0 * th, np.sin(th)], -1)[None] * R[..., None]; V[:, -1] = V[:, 0]; yy = np.repeat(ys[:, None], sides + 1, 1)
    skin(g, V, P, bark, (0, 0), kora, 0, (.50 + .50 * smooth(-1, 5, yy)) * (1 - .28 * smooth(top * .7, top, yy)), mossy=lambda N: np.clip((1 - yy / 16) * .85 + .25 * np.sin(th * 2)[None] * (yy < 24), 0, 1) * .62); podpory(g, s, lod, ax, prof, bark)
    cc = ax(lerp(y0, H, .45)); cr = np.array([s['zasieg'], (H - y0) * .62, s['zasieg']]); K = []; pr = 0
    while len(K) < s['kepy'] and pr < 6000:   # parasole: szeroko i plasko, w dwoch, trzech pietrach
        pr += 1; a = rng.uniform(0, 6.283); u = math.sqrt(rng.random()); y = lerp(y0, H - 3.5, float(np.clip(1 - .70 * u ** 1.9 - .24 * rng.random(), 0, 1))); p = ax(H * .92) * [1, 0, 1] + hor(a) * s['zasieg'] * .84 * u * (1 + .16 * math.sin(2 * a + la)) + UP * y; sz = rng.uniform(*s['kepa']) * (1 - .15 * u)
        if all(np.linalg.norm((p - o[0]) * [1, 1.5, 1]) > (sz + o[1]) * .56 * (1 - pr / 8000) for o in K): K.append((p, sz, u))
    for k, (p, sz, u) in enumerate(K):
        ph = (k * .381966) % 1; c = gen(sd, 3, k); yb = lerp(top * .72, top, 1 - u * .85); A0 = ax(yb); e = p - UP * sz * .28; hl = (e - A0) * [1, 0, 1]; n = (8, 5, 3)[lod]
        if not (lod == 2 and k % 2): tube(g, bez(A0, A0 + hl * .30 + UP * max(1.5, (e - A0)[1] * .7), e - hl * .28 - UP * sz * .1, e, n), np.linspace(prof(yb) * lerp(.55, .40, (k * .37) % 1), .16, n), (7, 5, 3)[lod], bark, (np.linspace(0, 1, n) ** 1.6 * .8, ph), kora * .80, moss=.5)
        clump(g, p, (sz, sz * s['splaszcz'], sz), 's' if s['lisc'] == 's' else 'o', (cc, cr), sig * (1 + c.normal(0, .05, 3) * [1, .6, .8]) * c.uniform(.90, 1.07), lerp(.45, 1, u), ph, lod, c, s['karty'], sz * .72, down=-.15, corek=.68)
    if lod < 2:
        for k in range((s['brody'], s['brody'] // 2)[lod]): c = gen(sd, 11, k); p, sz, u = K[k % len(K)]; q = c.normal(0, .42, 2); hang(g, p + np.array([q[0], -.34, q[1]]) * sz, c.uniform(5, min(11, max(6, p[1] - 6))), 'broda', 1.75 * (1, 1.6)[lod], c, (k * .31) % 1, (5, 3)[lod], .7, (.66, .80, .62), .7, cross=lod == 0)
        for k in range((s['liany'], s['liany'] // 2)[lod]):   # korzenie powietrzne i liany: siegaja prawie wody
            c = gen(sd, 7, k); p, sz, u = K[(k * 3 + 1) % len(K)]; q = c.normal(0, .30, 2); a_ = p + np.array([q[0], -.3, q[1]]) * sz
            if np.hypot(a_[0], a_[2]) < s['stopa'] * .8: continue
            hang(g, a_, a_[1] - c.uniform(6.8, 11), ('sznur', 'pnacze2', 'sznur')[k % 3], 1.25 * (1, 1.3)[lod], c, (k * .27) % 1, (8, 5)[lod], .35, (.78, .84, .72), 1.0, cross=lod == 0)
        for k in range((s['epifity'], s['epifity'] // 2)[lod]): c = gen(sd, 17, k); a = c.uniform(0, 6.28); y = c.uniform(s['odejscie'], top * .9); frondset(g, ax(y) + hor(a) * prof(y) * .95, (8, 5)[lod], c.uniform(2.2, 3.6), 1.0, ('paproc', 'banan')[k % 2], .55, 1.5, (.95, 1, .9), .05, k * .2 % 1, c, (4, 2)[lod], az=a, rows=(2, 1)[lod])
        for k in range((s['huby'], 0)[lod]): c = gen(sd, 23, k); a = c.uniform(0, 6.28); y = c.uniform(7.5, s['odejscie'] + 9); hat(g, ax(y) + hor(a) * prof(y) * .98, nrm(UP + hor(a) * .55), c.uniform(.55, 1.15), 9, 1.0, .5)
    return g, {'H': H, 'r': round(s['r'], 2), 'korona': round(y0, 1), 'zasieg': s['zasieg'], 'cokol': round(s['stopa'] * .86, 2), 'przypory': []}

def kikut(s, lod):
    """uschly, odlamany pien w wodzie: bielona kora, kikuty galezi, pietra swiecacych hub"""
    sd = s['seed']; g = G(); H = s['H']; la = s['la']; ax = lambda y: hor(la) * s['lean'] * H * (max(0, y) / H) ** 1.5 + UP * y; sides = (14, 9, 5)[lod]; th = np.linspace(0, 2 * np.pi, sides + 1); ys = np.linspace(-5, H, (13, 7, 3)[lod]); kol = np.array(s['kora']); pr = lambda y: s['r'] * (lerp(1, .52, np.clip(y / H, 0, 1)) + .55 * math.exp(-max(0, y + .5) / 1.8))
    P = np.array([ax(y) for y in ys]); R = np.array([[pr(y) * (1 + .10 * math.cos(5 * t + sd + y * .1) + .05 * math.sin(9 * t)) for t in th] for y in ys]); V = P[:, None] + np.stack([np.cos(th), 0 * th, np.sin(th)], -1)[None] * R[..., None]; V[-1, :, 1] += 1.6 * np.abs(np.sin(th * 2.5 + sd)) + .8 * np.sin(th); V[:, -1] = V[:, 0]; yy = np.repeat(ys[:, None], sides + 1, 1)
    skin(g, V, P, 'kora_s', (0, 0), kol, 0, .5 + .5 * smooth(-1, 5, yy), mossy=lambda N: np.clip(1 - yy / 6, 0, 1) * .7); C = np.zeros((sides + 2, 4)); C[:, :3] = .16; k_ = sides + 1; g.add(np.concatenate([V[-1] - UP * .9, [P[-1] - UP * 2.4]]), UP, tile('kora_s', np.append(.5 + .4 * np.cos(th), .5), np.append(.02 + .02 * np.sin(th), .02)), (0, 0), (0, 0), C, np.array([[j, j + 1, k_] for j in range(sides)])[:, ::-1])
    for k in range(s['galezie']):
        c = gen(sd, 5, k); a = la + 2.2 * k + c.uniform(-.4, .4); y = H * c.uniform(.45, .88); L = c.uniform(2.5, 6.5); n = (5, 3, 2)[lod]; t = np.linspace(0, 1, n); Q = ax(y) + np.stack([np.cos(a + .3 * t) * L * t, L * (.55 * t - .20 * t ** 2 + .1 * np.sin(t * 7)), np.sin(a + .3 * t) * L * t], 1); tube(g, Q, pr(y) * lerp(.42, .12, t), (6, 4, 3)[lod], 'kora_s', (0, 0), kol * .92, close=lod == 0)
        if lod < 2: hang(g, Q[-1] + UP * .1, c.uniform(3, 5.5), 'broda', 1.7, c, k * .3 % 1, 3, .6, (.86, .96, .80), .5, cross=lod == 0)
    for k in range((s['huby'], s['huby'] * 2 // 3, 3)[lod]): c = gen(sd, 9, k); a = s['strona'] + c.normal(0, .55); y = lerp(1.8, H * .82, (k + .5) / s['huby']); hat(g, ax(y) + hor(a) * pr(y) * .92, nrm(UP + hor(a) * .35), lerp(1.35, .55, k / s['huby']) * c.uniform(.8, 1.15) * (1, 1.1, 1.8)[lod], (10, 7, 4)[lod], 1.0, .40)
    return g, {'H': H, 'r': round(s['r'] * 1.1, 2), 'korona': 0, 'zasieg': 6, 'przypory': []}

def trzcina(s, lod):
    """kepa trzciny: karty w dwoch pierscieniach, stoi w wodzie do pol zdzbla"""
    g = G(); c = gen(s['seed']); n = (s['n'], max(3, s['n'] // 2))[lod]
    for i in range(n):
        a = i * 2.399963; q = s['prom'] * math.sqrt((i + .3) / n); h = s['H'] * c.uniform(.74, 1.08); w = h * .27 * (1, 1.5)[lod]; b = c.uniform(0, 3.14); d = hor(b); nn = np.array([-d[2], 0, d[0]]); o = hor(a) * q; kk = np.array([[x, y] for y in (0, .5, 1) for x in (-1, 1)], float); pochyl = hor(a) * .16 * h * q / s['prom'] + nn * c.uniform(-.12, .12) * h
        P = o + d * (kk[:, :1] * w * .5) + UP * (kk[:, 1:] * (h + 2.4) - 2.4) + pochyl * kk[:, 1:] ** 1.8; C = np.ones((6, 4)); C[:, :3] = np.array(s['odcien']) * c.uniform(.86, 1.12) * lerp(.50, 1.08, kk[:, 1:]); g.add(P, nrm(UP * .9 + nn * .3), tile('trzcina', kk[:, 0] * (.5 if i % 2 else -.5) + .5, kk[:, 1]), (.35, i * .27 % 1), np.stack([kk[:, 1] ** 1.4, 0 * kk[:, 1]], 1), C, grid(3, 2))
    return g, {'H': s['H'], 'r': 0, 'zasieg': s['prom'] + 1, 'przypory': []}

def lilia(s, lod):
    """plat lilii na wodzie: dwie, trzy tarcze lisci, nad nimi rozowe kwiaty, noca swieca od srodka"""
    g = G(); c = gen(s['seed'])
    for i in range((3, 2)[lod]):
        a = i * 2.1 + .4; q = 0 if i == 0 else 2.3; z = 3.1 * c.uniform(.8, 1.1) * (1, 1.2)[lod]; X = hor(c.uniform(0, 6.28)); Y = np.array([-X[2], 0, X[0]]); k = np.array([[x, y] for y in (-1, 0, 1) for x in (-1, 0, 1)], float) if lod == 0 else np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]], float); I = grid(3, 3) if lod == 0 else [[0, 1, 2], [0, 2, 3]]
        P = hor(a) * q + UP * (.05 + .035 * i) + .5 * z * (k[:, :1] * X + k[:, 1:] * Y); C = np.ones((len(k), 4)); C[:, :3] = np.array([.95, 1, .92]) * c.uniform(.85, 1.1); g.add(P, UP, tile('lilia', k[:, 0] * .5 + .5, k[:, 1] * .5 + .5), (0, 0), (0, .02), C, I)
    for i in range((s['kwiaty'], max(1, s['kwiaty'] - 1))[lod]):
        a = i * 2.5 + 1.1; p = hor(a) * c.uniform(.5, 2.3) + UP * c.uniform(.30, .62); z = c.uniform(.85, 1.25)
        for j in range((3, 1)[lod]):   # trzy tarcze platkow, kazda wyzej i ciasniej: kwiat ma bryle
            zz = z * (1, .74, .46)[j]; X = hor(a + j * .5); Y = np.array([-X[2], 0, X[0]]); k = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]], float); P = p + UP * (.10 * j) + .5 * zz * (k[:, :1] * X + k[:, 1:] * Y) + UP * (np.abs(k).sum(1) > 0)[:, None] * zz * (.10, .30, .46)[j]; C = np.ones((5, 4)); C[:, :3] = (1.02, 1.0, 1.02); g.add(P, UP, tile('kwiat', k[:, 0] * .5 + .5, k[:, 1] * .5 + .5), (0, 0), np.array([[0, .16]] * 4 + [[0, .42]]), C, [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])
    return g, {'H': .9, 'r': 0, 'zasieg': 3.6, 'przypory': []}

def zrodlo_kwiatu(g, p, up, z, ton, sw, lod, c):
    """kwiat z kafla: trzy (z daleka jedna) miski platkow, kazda wyzej i ciasniej"""
    X, Z = basis(up, c.uniform(0, 6.28)); k = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]], float)
    for j in range((2, 1)[lod]):
        zz = z * (1, .58)[j]; a = .7 * j; x, y = X * math.cos(a) + Z * math.sin(a), Z * math.cos(a) - X * math.sin(a); P = p + up * (.12 * z * j) + .5 * zz * (k[:, :1] * x + k[:, 1:] * y) + up * (np.abs(k).sum(1) > 0)[:, None] * zz * (.16, .42)[j]; C = np.ones((5, 4)); C[:, :3] = ton
        g.add(P, up, tile('kwiat', k[:, 0] * .5 + .5, k[:, 1] * .5 + .5), (.5, c.random()), np.array([[.2, sw]] * 4 + [[.2, sw * 2.2]]), C, [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]])

def trawa(s, lod):
    """kepa waskich, lukowatych zdzbel; s.kwiaty = drobne kwiaty na lodyzkach"""
    g = G(); c = gen(s['seed']); n = (s['n'], s['n'] // 2)[lod]
    for i in range(n):
        a = i * 2.399963 + c.uniform(-.3, .3); q = 1.45 * math.sqrt((i + .4) / n); p = hor(a) * q; h = s['H'] * c.uniform(.55, 1.05); d = hor(a + c.uniform(-.8, .8)); t = np.linspace(0, 1, (5, 3)[lod])[:, None]; P = p - UP * .22 + UP * h * t * (1 - .18 * t) + d * h * .42 * t ** 2.1
        ton = np.array(s['odcien']) * c.uniform(.82, 1.14); ribbon(g, P, h * .115 * (1, 1.7)[lod], 'banan' if i % 3 else 'szeroki', UP * .8 + d * .4, (.42 + .72 * t) * ton, .75, c.random(), (0, 1), t[:, 0] ** 1.5)
    for i in range((s['kwiaty'], s['kwiaty'] // 2)[lod]):
        a = i * 2.4 + .7; p = hor(a) * c.uniform(.3, 1.3); h = s['H'] * c.uniform(.62, .86); tube(g, np.array([p, p + UP * h]), np.array([.05, .035]), 3, 'kora_s', (.5, .1), (.35, .75, .25)); zrodlo_kwiatu(g, p + UP * h, nrm(UP + hor(a) * .5), .62, s['ton'], .10, lod, c)
    return g, {'H': s['H'], 'r': 0, 'zasieg': 1.8, 'przypory': []}

def kwietnik(s, lod):
    """krzew kwiatowy osady: rozeta szerokich lisci, nad nia trzy barwy kwiatow, noca lekko swieca"""
    g = G(); c = gen(s['seed']); frondset(g, np.array([0, -.1, 0]), (9, 6)[lod], 1.9, .95, 'szeroki', .95, 1.5, (.92, 1, .86), .25, .2, c, (4, 2)[lod], rows=(2, 1)[lod]); frondset(g, np.array([.2, 0, -.2]), (7, 4)[lod], 2.3, .8, 'paproc', .75, 1.3, (.86, 1, .8), .3, .6, c, (4, 2)[lod], rows=(2, 1)[lod])
    for i in range((13, 8)[lod]):
        a = i * 2.399963; q = 1.75 * math.sqrt((i + .3) / 13); h = c.uniform(1.0, 1.75) * (1.15 - .25 * q); p = hor(a) * q; e = p * 1.12 + UP * h; tube(g, np.array([p * .7, (p + e) / 2 + UP * .15, e]), np.array([.07, .055, .045]), (4, 3)[lod], 'kora_s', (.3, .1), (.35, .75, .25)); zrodlo_kwiatu(g, e, nrm(UP + hor(a) * .55 * q), c.uniform(.62, .95), ((.74, .68, .70), (.92, .84, .26), (.50, .55, 1.20), (.95, .42, .22))[i % 4], .045, lod, c)
    return g, {'H': 1.8, 'r': 0, 'zasieg': 2.4, 'przypory': []}

ROD = {
 'kwietnik': (kwietnik, 2, [dict(seed=121)]),
 'trawa': (trawa, 2, [dict(seed=131, H=2.5, n=17, odcien=(.66, .80, .54), kwiaty=0), dict(seed=132, H=2.2, n=15, odcien=(.76, .84, .50), kwiaty=0), dict(seed=133, H=2.0, n=13, odcien=(.70, .80, .56), kwiaty=3, ton=(.98, .46, .20))]),
 'bagienne': (bagienne, 3, [
  dict(seed=71, H=62, r=2.5, korzenie=11, stopa=8.4, odejscie=12.5, zebra=7, korona=.52, rozwidlenie=.56, zasieg=25, kepy=24, kepa=(6.6, 9.4), splaszcz=.46, lean=.03, la=.9, gie=.8, lisc='o', karty=17, brody=26, liany=14, epifity=7, huby=5, kora=KORA, odcien=(.80, .92, .74)),
  dict(seed=83, H=31, r=1.05, korzenie=9, stopa=3.9, odejscie=7.2, zebra=5, korona=.46, rozwidlenie=.52, zasieg=13.5, kepy=13, kepa=(4.3, 6.0), splaszcz=.50, lean=.15, la=2.6, gie=1.4, lisc='s', karty=13, brody=12, liany=6, epifity=3, huby=4, kora=KORA * [.92, .94, .96], odcien=(.90, 1.0, .74))]),
 'kikut': (kikut, 3, [dict(seed=91, H=17, r=1.05, la=1.2, lean=.10, galezie=4, huby=12, strona=.6, kora=(1.45, 1.42, 1.34))]),
 'trzcina': (trzcina, 2, [dict(seed=101, H=5.6, n=11, prom=1.7, odcien=(1, 1, .94))]),
 'lilia': (lilia, 2, [dict(seed=111, kwiaty=3)]),
}
PLIK = {'bagno': ['bagienne', 'kikut', 'trzcina', 'lilia', 'kwietnik', 'trawa'], 'miejsca': ['idol', 'pradziad', 'gniazdo']}
if __name__ == '__main__':
    from nemea_miejsca import MIEJSCA
    main('nemea', dict(ROD, **MIEJSCA), PLIK)
