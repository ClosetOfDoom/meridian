# NEMEA: trzy odkrywalne miejsca. ZATOPIONY IDOL (kamienna glowa w zalanym lesie, w ustach grota), POWALONY PRADZIAD (pusty pien olbrzyma, przez ktory sie przechodzi), WIEZE GNIAZD (wapienne iglice z gniazdem pradawnych na szczycie).
# Bryly z pol odleglosci (bryly_lib.py), zarost z kart atlasu NEMEI, drzewka z generatora bagna.
import math
import numpy as np
from rosliny_lib import G, UP, tube, nrm, lerp, smooth, gen, hor, karta
from siatka import hat, hang, frondset, bez, grid, tile as tile_
import bryly_lib as B
szum = B.szum; mn, mx = np.minimum, np.maximum
MAT = {0: ('kora_b', (1.34, 1.30, 1.16), 13., 40., 0.), 1: ('cegly', (1.30, 1.26, 1.14), 9., 9., 0.), 2: ('relief', (1.42, 1.36, 1.20), 9.5, 9.5, .012), 3: ('swiatlo', (.30, .95, .90), 60., 60., .80),
       4: ('kora_o', (.80, .76, .66), 9., 46., 0.), 5: ('kora_s', (.46, .42, .38), 9., 46., 0.), 6: ('kora_b', (1.98, 1.92, 1.66), 26., 80., 0.), 7: ('kora_b', (1.42, 1.38, 1.24), 17., 46., 0.), 8: ('kora_s', (.92, .84, .72), 5., 30., 0.)}
def miejsce(g, f, lo, hi, h, lod, extra):
    V, N, t = B.siatka_pola(g, f, lo, hi, (h, h * 1.75, h * 3)[lod], MAT); st = dict(H=round(float(V[:, 1].max()), 1), r=1., zasieg=round(float(np.hypot(V[:, 0], V[:, 2]).max()), 1), korona=0, cokol=1., przypory=[])
    if lod == 0: st['miejsce'] = dict(B.mapa(f, lo, hi, pc=60), **extra)
    return st, V, N
def doklej(g, z, p, s, obr):
    d, I = z.out(); I = I.reshape(-1, 3); c, q = math.cos(obr), math.sin(obr); M = np.array([[c, 0, q], [0, 1, 0], [-q, 0, c]]); g.add(d['p'] @ M.T * s + np.asarray(p, float), d['n'] @ M.T, d['t'], d['w'] * min(1, s), d['l'], d['c'], I)
def wybierz(V, N, seed, ile, warunek, odstep):
    c = gen(seed, 5); w = []
    for i in c.permutation(np.flatnonzero(warunek(V, N))):
        if len(w) >= ile: break
        if all(np.linalg.norm(V[i] - V[j]) > odstep for j in w): w.append(i)
    return w, c
def zwisy(g, V, N, lod, seed, ile, warunek, odstep, dl, kafle=('pnacze1', 'pnacze2', 'broda', 'sznur'), szer=1.7):
    """liany i brody mchu spod krawedzi"""
    w, c = wybierz(V, N, seed, ile, warunek, odstep)
    for k, i in enumerate(w):
        L = min(c.uniform(*dl), max(2.5, V[i][1] - .5))
        if not lod or k % (2, 3)[lod - 1] == 0: hang(g, V[i] + N[i] * .25 + UP * .4, L, kafle[k % len(kafle)], szer * (1, 1.6, 2.4)[lod], c, (k * .31) % 1, (6, 4, 2)[lod], .5, (.92, 1, .86), .8, cross=lod == 0)
def porost(g, V, N, lod, seed, ile, warunek, odstep, rozm):
    """rozety paproci i lisci na polkach"""
    w, c = wybierz(V, N, seed, ile, warunek, odstep)
    for k, i in enumerate(w):
        if not lod or k % (2, 4)[lod - 1] == 0: frondset(g, V[i] - UP * .2, (8, 5, 4)[lod], c.uniform(*rozm) * (1, 1.1, 1.5)[lod], 1.1 * (1, 1.4, 2.)[lod], ('paproc', 'banan', 'dlon', 'paproc')[k % 4], .75, 1.4, (.95, 1, .9), .08, k * .2 % 1, c, (4, 2, 1)[lod], rows=(2, 1, 1)[lod])
def huby(g, P, d, r, lod, sw=.9):
    """polki hub jedna nad druga, wrosniete w sciane"""
    d = nrm(np.asarray(d) * [1, 0, 1] + 1e-6); P = np.asarray(P, float); t = np.array([-d[2], 0, d[0]])
    for k in range((4, 2, 1)[lod]): q = r * (1, .72, .55, .40)[k] * (1, 1.1, 1.5)[lod]; hat(g, P + UP * r * (0, .95, 1.75, 2.4)[k] + t * r * (0, .35, -.3, .2)[k] - d * q * .25, nrm(UP + d * .22), q, (9, 6, 4)[lod], sw, .36)
def lekko(g):
    """material miejsc nie zna wysokosci pojedynczej rosliny (H = 10000), wiec galezie i liany maja tu wage wiatru 0.07 zwyklej"""
    d, I = g.out(); q = G(); q.add(d['p'], d['n'], d['t'], d['w'] * [.07, 1], d['l'], d['c'], I.reshape(-1, 3)); return q

# ------------------------------------------------------------------------------------------------- ZATOPIONY IDOL
KOL = [(-37, 17, 19., 2.7, .10), (36, 22, 11., 2.9, -.16), (-30, -30, 14., 2.6, .2), (34, -24, 23., 2.8, -.06), (-19, 41, 7., 2.6, .3), (21, 43, 15., 2.6, .05)]   # kolumny kregu: x, z, wysokosc, promien, pochylenie
def pole_idola(P):
    """glowa boga dzungli wbita w bagno po brode, lekko pochylona: pioropusz, brwi, oczy, nos, dyski w uszach; otwarte usta to wejscie do groty z oltarzem"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; W = szum(P / 9., 71); w2 = szum(P / 2.3, 72); t = .10; X = x * math.cos(t) - (y - 2) * math.sin(t); Y = x * math.sin(t) + (y - 2) * math.cos(t) + 2; Z = z + .09 * (y - 2); Q = np.stack([X, Y, Z], -1); ax = np.abs(X); E = np.stack([ax, Y, Z], -1)
    gl = B.smin(B.pudlo(Q, (0, 15, -4), (17.5 - 0, 24, 15), 7.5), B.elipsoida(Q, (0, 4, 1), (15.5, 13, 15)), 4)
    gl = B.smin(gl, B.elipsoida(E, (10.2, 14.5, 9.2), (5.6, 6.4, 4.6)), 2.2)                                         # policzki
    gl = B.smax(gl, -B.elipsoida(E, (7.6, 23.2, 13.2), (5.3, 3.9, 4.6)), 1.2)                                        # oczodoly
    gl = B.smin(gl, B.kapsula(E, (1.5, 28.6, 11.6), (13.5, 26.0, 9.2), 2.4, 1.9), 1.4)                               # luk brwiowy
    nos = B.smin(B.kapsula(Q, (0, 27.5, 11.2), (0, 16.5, 15.2), 2.2, 3.6), B.elipsoida(E, (3.4, 15.4, 13.2), (2.7, 2.2, 3.0)), 1.2); gl = B.smin(gl, nos, 1.2)
    usta = B.pudlo(Q, (0, 3.0, 12), (8.4, 6.2, 13), 3.6); warga = B.pudlo(Q, (0, 3.6, 11.4), (11.4, 8.8, 2.7), 3.4); gl = B.smin(gl, warga, 1.0); zeb = 1e3 + 0 * x
    for k in (-2, -1, 1, 2): zeb = mn(zeb, B.pudlo(Q, (k * 3.4 - .4 * np.sign(k), 9.4, 11.4), (1.15, 2.4 - .3 * abs(k), 1.1), .5))
    grota = B.elipsoida(Q, (0, 5, -4), (11.6, 14.5, 10.4)) + .5 * W; gl = mx(gl, -mn(mx(usta, -(Z + 2)), grota)); gl = mn(gl, zeb)
    ucho = mx(np.hypot(Y - 15.5, Z + 3) - 6.2, np.abs(ax - 18.6) - 1.9); dz = mx(np.hypot(Y - 15.5, Z + 3) - 2.2, 17.6 - ax); ucho = mx(ucho, -dz) + .35 * np.exp(-((np.hypot(Y - 15.5, Z + 3) - 4.2) / .35) ** 2)
    pas = B.pudlo(Q, (0, 34.4, -4), (18.9, 3.3, 16.4), 1.0); pio = 1e3 + 0 * x
    for k, (u, H, r) in enumerate(((0, 60.5, 4.0), (8.2, 57, 3.7), (15.6, 51, 3.4))):   # piora z kamienia, wachlarzem
        c = u * (1 + .018 * mx(Y - 36, 0)); q = mx(np.abs(ax - c) - r, np.abs(Z + 2) - 2.5); q = mx(q, np.hypot(ax - c, mx(Y - (H - r), 0)) - r); q = q + .45 * np.exp(-((ax - c) / .4) ** 2) + .25 * (np.abs(np.sin((Y - .5 * np.abs(ax - c)) * 1.05)) < .22); pio = mn(pio, mx(q, 34 - Y))
    ulam = B.elipsoida(Q, (17, 56, -2), (7.5, 9.5, 9)) + 1.4 * W; pio = mx(pio, -ulam)
    opr = mx(np.hypot(X, Y - 34.4) - 3.4, np.abs(Z - 12.6) - .9)                                                                          # oprawa klejnotu na czole
    olt = B.slup(P, 0, -8.5, 3.6, 3.2, 8, .39); olt = mn(olt, B.slup(P, 0, -8.5, 2.6, 4.3, 8, .39))
    st = 1e3 + 0 * x
    for i, (R, h) in enumerate(((27, 1.0), (23.5, 2.6))): st = mn(st, mx(B.slup(P, 0, -4, R, h, 8, .39), -mx(np.abs(x) - 8.0, -z)))
    st = mx(st, -(grota - 1.0)); st = mx(st, -(B.elipsoida(P, (20, 2, -18), (9, 8, 9)) + 1.6 * W))
    kol = 1e3 + 0 * x; rel = 1e3 + 0 * x
    for i, (cx, cz, H, r, q) in enumerate(KOL):
        a = i * 1.1; xx = x - cx - q * math.cos(a) * mx(y, 0) * .5; zz = z - cz - q * math.sin(a) * mx(y, 0) * .5; o = mx(np.abs(xx), np.abs(zz)); d = mx(o - r, y - H - 1.3 * szum(np.stack([x, z, z], -1) / 1.9, 80 + i)); d = mn(d, mx(o - r - 1.1, mn(np.abs(y - H * .62) - .8, y - 1.2))); kol = mn(kol, d + .10 * w2)
    gr = 1e3 + 0 * x
    for i in range(12): k = i * 2.399 + 1.; rr = 25 + 21 * ((i * 7) % 12) / 12; s_ = 1.1 + 1.5 * ((i * 5) % 7) / 7; bx, bz = rr * math.sin(k), rr * math.cos(k); gr = mn(gr, B.pudlo(P, (bx, .4, bz), (s_ * 1.2, s_ * .8, s_), .4) + .25 * w2) if not (bz > 0 and abs(bx) < 12) else gr
    ero = .16 * w2 + .35 * mx(W, 0); return B.suma((gl + ero, 0), (ucho + ero * .5, 0), (pas + .10 * w2, 2), (pio + ero * .5, 0), (opr, 2), (olt, 2), (st + ero * .6, 1), (kol, 2), (gr, 0))
def zrenica(g, c, r, lod, os_, sila, oko=True):
    """swiecaca kula: teczowka w pierscieniach, ciemna zrenica; os_ = kierunek patrzenia"""
    n, m = ((15, 28), (9, 16), (6, 9))[lod]; F = nrm(np.asarray(os_, float)); X = nrm(np.cross(UP, F)); Y = np.cross(F, X); t = np.linspace(0, math.pi, n)[:, None]; k = np.linspace(0, 2 * math.pi, m)[None]
    D = np.cos(t)[..., None] * F + (np.sin(t) * np.cos(k))[..., None] * X + (np.sin(t) * np.sin(k))[..., None] * Y; P = np.asarray(c, float) + D * np.asarray(r, float); a = np.degrees(t) * np.ones_like(k)
    j = np.where(a < 15, .10, .62 + .38 * np.cos(a * .32) ** 2) * (1 - .55 * smooth(38, 80, a)) * (1 + .16 * np.cos(k * 14) * (a > 15)) if oko else .75 + .25 * np.cos(a * .1); C = np.zeros(P.shape[:2] + (4,)); C[..., :3] = np.array([.30, .95, .90]) * (.25 + .75 * j[..., None]); W = np.stack([0 * j, sila * j], -1)
    g.add(P.reshape(-1, 3), D.reshape(-1, 3), tile_('swiatlo', np.full(P.shape[:2], .5).ravel(), np.full(P.shape[:2], .5).ravel()), (0, 0), W.reshape(-1, 2), C.reshape(-1, 4), grid(n, m)[:, ::-1])
def z_glowy(X, Y, Z): t = .10; y = -X * math.sin(t) + (Y - 2) * math.cos(t) + 2; return np.array([X * math.cos(t) + (Y - 2) * math.sin(t), y, Z - .09 * (y - 2)])
def idol(s, lod):
    from nemea_rosliny import ROD
    g = G(); st, V, N = miejsce(g, pole_idola, (-48, -8, -46), (48, 64, 54), .80, lod, dict(jaskinia=[[0, 5, -4, 12], [0, 3, 7, 7]])); c = gen(73)
    for q in (-7.6, 7.6): zrenica(g, z_glowy(q, 23.0, 10.6), (3.6, 2.6, 2.4), lod, (.05, -.16, 1), .40)
    zrenica(g, z_glowy(0, 34.4, 13.2), (2.2, 2.2, 1.3), lod, (0, 0, 1), .30, False); zrenica(g, (0, 6.5, -8.5), (2.2, 2.4, 2.2), lod, (0, 1, 0), .42, False)
    fn, _, od = ROD['bagienne']; z, k = fn(dict(od[1], korzenie=7, stopa=5.2, odejscie=6.4), lod); doklej(g, z, (-7, 38.6, -13), .92, .7)   # figowiec na ciemieniu
    for k, (x0, z0, a) in enumerate(((-14, -14, 2.6), (-17.6, -6, 3.1), (-4, -20.5, 4.5), (6, -20.2, 4.9), (-16.5, 4, 2.4), (15.8, -12, .1), (-11.5, 11.8, 1.9))):   # korzenie figowca oplataja glowe az do wody
        n = (18, 9, 5)[lod]; t = np.linspace(0, 1, n); y = lerp(38.4, -3, t); P = []
        for q, yy in zip(t, y):
            p = np.array([x0 + 2.2 * math.sin(q * 6 + k), yy, z0 + 1.8 * math.cos(q * 5 + k * 2)]); d = np.array([-math.sin(a) * 0 + math.cos(a), 0, math.sin(a)]); o = np.arange(-9, 12, .25); L = p + o[:, None] * d; j = np.flatnonzero(pole_idola(L)[0] < 0); P.append(L[j[-1]] + d * .35 if len(j) else p)
        P = np.array(P); P[1:-1] = (P[:-2] + 2 * P[1:-1] + P[2:]) / 4; tube(g, P, lerp(1.05, .55, t) * (1, .8, .9)[k % 3], (8, 5, 3)[lod], 'kora_o', (0, 0), (.78, .72, .60), moss=.6)
    zwisy(g, V, N, lod, 74, 56, lambda v, n: (n[:, 1] < -.15) & (v[:, 1] > 9) & (np.abs(v[:, 0]) > 7.5), 3.0, (4, 13)); zwisy(g, V, N, lod, 75, 26, lambda v, n: (np.abs(v[:, 1] - 38.) < 1.2) & (n[:, 1] > .5) & (v[:, 2] < 6), 3.4, (5, 16))
    porost(g, V, N, lod, 76, 46, lambda v, n: (n[:, 1] > .75) & (v[:, 1] > 2.4) & (np.hypot(v[:, 0], v[:, 2] + 6) > 11) & ~((v[:, 2] > 5) & (np.abs(v[:, 0]) < 16) & (v[:, 1] > 4) & (v[:, 1] < 34)), 4.2, (2.2, 4.2))
    w, c = wybierz(V, N, 77, 34, lambda v, n: (np.abs(n[:, 1]) < .5) & (v[:, 1] > 1.4) & (v[:, 1] < 13) & (np.hypot(v[:, 0], v[:, 2] + 4) < 27), 2.0)
    for i in w: huby(g, V[i], N[i], c.uniform(.35, .80), lod, .8)
    return lekko(g), st

# ------------------------------------------------------------------------------------------------- POWALONY PRADZIAD
def _os(z): return 1.6 * np.sin(z * .045 + .6), 6.2 + .8 * np.sin(z * .06)   # przebieg osi pnia: x, y
def pole_pradziada(P):
    """pien lezy wzdluz osi z: z = -62 tarcza korzeniowa, z = +74 odlamany koniec; w srodku tunel, ktorego dno jest pod gruntem"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; ox, oy = _os(z); dx, dy = x - ox, y - oy; ro = np.hypot(dx, dy); a = np.arctan2(dy, dx); W = szum(P / 10., 81); w2 = szum(P / [2.2, 2.2, 8.], 82); R = lerp(16.6, 11.6, np.clip((z + 62) / 136, 0, 1)) + 6.5 * np.exp(-mx(z + 60, 0) / 8.)
    pien = ro - R - 1.05 * np.cos(a * 11 + .03 * z + 1.3 * W) - .45 * np.cos(a * 23 - .05 * z); kon = z - 74 - 5 * np.sin(a * 3 + 1) - 3.5 * szum(np.stack([a * 5, 0 * a, 0 * a], -1), 83); d = mx(pien * .85, mx(kon * .7, -62 - z))
    kr = 1e3 + 0 * x                                                                                    # tarcza korzeniowa: promienie wygiete do tylu
    for i in range(15):
        k = i * 2 * math.pi / 15 + .16 * math.sin(i * 2.3); L = 31 + 9 * ((i * 7) % 5) / 5; c0, c1 = math.cos(k), math.sin(k); o = np.array([_os(-62.)[0], _os(-62.)[1], 0]); q0 = o + [c0 * 12, c1 * 12, -58]; q1 = o + [c0 * L * .66, c1 * L * .66, -66 - 2 * (i % 3)]; k2 = k + .22 * (-1) ** i; q2 = o + [math.cos(k2) * L, math.sin(k2) * L, -61 - 5 * (i % 2)]
        kr = B.smin(kr, mn(B.kapsula(P, q0, q1, 4.6, 2.5), B.kapsula(P, q1, q2, 2.5, .8)), 2.2)
        if i % 2: b = k - .3; kr = B.smin(kr, B.kapsula(P, q1, o + [math.cos(b) * L * .93, math.sin(b) * L * .93, -71], 1.7, .6), 1.2)
    zie = B.elipsoida(P, (o[0], o[1], -63), (20, 20, 5.0)) + 1.8 * W + .5 * w2; d = B.smin(B.smin(d, kr, 2.6), zie, 2.)
    for z0, k, L, r in ((22, .5, 24, 3.6), (44, 2.35, 21, 3.0), (60, 1.2, 15, 2.4)):                   # kikuty konarow
        o1 = np.array([_os(z0)[0], _os(z0)[1], z0]); v = np.array([math.cos(k), math.sin(k), .55]); d = B.smin(d, mx(B.kapsula(P, o1 + v * 8, o1 + v * (8 + L), r, r * .62), (P - o1) @ v - 8 - L + 3 + 2 * w2), 2.0)
    d = d - .35 * w2 - .4 * mx(W, 0); tun = np.hypot(dx * 1.0, dy * .96) - (R - 4.2 - 6.0 * np.exp(-mx(z + 60, 0) / 8.) + .7 * np.cos(a * 7 + .05 * z) + .8 * W); tun = mx(tun, -80 - z)
    okna = mn(mn(B.elipsoida(P, (9, 17, -22), (7.5, 9, 9)), B.elipsoida(P, (-12, 12, 14), (9, 6.5, 8))), B.elipsoida(P, (3, 20, 46), (7, 9, 10))) + 1.1 * W; pus = mn(tun, okna)
    return mx(d, -pus), np.where(tun < 1.7, 5, np.where((z < -57) & (zie < 1.0) & (kr > .8), 0, 4))
def pradziad(s, lod):
    from nemea_rosliny import ROD
    g = G(); st, V, N = miejsce(g, pole_pradziada, (-46, -8, -80), (46, 50, 86), 1.15, lod, dict(jaskinia=[[0, 5, z, 11] for z in (-50, -36, -22, -8, 6, 20, 34, 48, 62)]))
    top = lambda x, z: float((lambda Y: Y[np.argmax(pole_pradziada(np.stack([0 * Y + x, Y, 0 * Y + z], -1))[0] < 0)])(np.arange(48, 0, -.25)))
    fn, _, od = ROD['bagienne']
    for k, (x, z, sk, o) in enumerate(((-3, -40, .95, .4), (4.5, -3, .74, 2.), (-4, 31, .86, 3.4))):   # nowy las wyrasta na starym pniu
        q, _k = fn(dict(od[1], seed=140 + k, korzenie=8, stopa=6.6, odejscie=5.4, lean=.05 * k, brody=8), lod); doklej(g, q, (x, top(x, z) - .4, z), sk, o)
    ze = lambda v: np.hypot(v[:, 0] - _os(v[:, 2])[0], v[:, 1] - _os(v[:, 2])[1]); wn = lambda v, n: (n[:, 0] * (v[:, 0] - _os(v[:, 2])[0]) + n[:, 1] * (v[:, 1] - _os(v[:, 2])[1])) < 0
    w, c = wybierz(V, N, 84, 90, lambda v, n: wn(v, n) & (ze(v) < 13.5) & (v[:, 2] > -58) & (v[:, 2] < 72) & (v[:, 1] > .8) & (np.abs(n[:, 1]) < .75), 2.1)
    for k, i in enumerate(w[::(1, 1, 2)[lod]]): huby(g, V[i], N[i], c.uniform(.35, .95), lod, .85)     # korytarz swiecacych hub
    w, c = wybierz(V, N, 85, 30, lambda v, n: ~wn(v, n) & (np.abs(n[:, 1]) < .45) & (v[:, 1] > 1) & (v[:, 1] < 16) & (np.abs(v[:, 2]) < 58), 3.4)
    for i in w[::(1, 1, 3)[lod]]: huby(g, V[i], N[i], c.uniform(.6, 1.3), lod, .55)
    zwisy(g, V, N, lod, 86, 80, lambda v, n: (n[:, 1] < -.3) & (v[:, 1] > 9.5), 3.0, (3, 8)); zwisy(g, V, N, lod, 87, 70, lambda v, n: ~wn(v, n) & (np.abs(n[:, 1]) < .35) & (v[:, 1] > 10), 3.2, (5, 12), ('pnacze1', 'pnacze2'), 2.0)
    porost(g, V, N, lod, 88, 80, lambda v, n: (n[:, 1] > .7) & (v[:, 1] > 8), 4.0, (2.4, 5.0)); return lekko(g), st

# ------------------------------------------------------------------------------------------------- WIEZE GNIAZD
WIEZE = [(0, -10, 15.5, 72.), (31, 13, 10., 47.), (-30, 9, 11.5, 55.), (12, -44, 8.5, 38.), (-22, -38, 7.5, 27.), (-47, -12, 6.5, 20.), (46, -16, 6.5, 24.)]   # x, z, promien, wysokosc
SZ = 72.6; GN = (0, -10)
def pole_wiez(P):
    """wapienne iglice wyplukane deszczem: pionowe zlobki, podcieta stopa, plaski porosniety wierzch; miedzy dwiema najwyzszymi luk, na najwyzszej gniazdo"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; W = szum(P / 13., 91); w1 = szum(P / [5., 9., 5.], 92); w2 = szum(P / 2.2, 93); d = 1e3 + 0 * x
    for i, (cx, cz, R, H) in enumerate(WIEZE):
        xx = x - cx - 2.2 * np.sin(y * .07 + i * 1.7); zz = z - cz - 2.0 * np.cos(y * .06 + i * 2.1); q = np.hypot(xx, zz); a = np.arctan2(zz, xx); u = np.clip(y / H, 0, 1); r = R * (1.12 - .30 * u + .10 * np.sin(y * .21 + i)) + 4.5 * np.exp(-mx(y, 0) / 3.) - 2.4 * np.exp(-((y - 7) / 3.4) ** 2)
        zl = .85 * np.abs(np.sin(a * (4 + i % 3) + .8 * W)) ** .5 * (1 - .5 * u) + 1.5 * w1; b = mx((q - r + 1.6 - zl) * .82, (y - H - 1.6 * W + .10 * q) * .8); d = mn(d, b)
    A_, C_ = np.array([-26., 40, 6]), np.array([-9., 48, -5]); luk = B.kapsula(P, A_, C_, 4.6, 5.0) - .8 * w1 + .10 * (y < 44); d = B.smin(d, luk, 3.5)
    gr = B.elipsoida(P, (0, 4, 1.5), (7.6, 11, 9.5)) + 1.2 * W + .5 * w2; d = mx(d, -mn(gr, mx(np.hypot(x, y - 2.5) - 5.2, mx(-z, z - 14)) + .5 * W)); d = d + .22 * w2; m = 7 + 0 * x
    X, Z = x - GN[0], z - GN[1]; q = np.hypot(X, Z); a = np.arctan2(Z, X); pl = .55 * np.abs(np.sin(a * 13 + (y - SZ) * 1.3)) + .45 * np.abs(np.sin(a * 9 - (y - SZ) * 1.7)); gn = np.hypot(q - 12.2, (y - SZ - 1.2) * .86) - 3.7 - pl; dno = mx(q - 12, np.abs(y - SZ + .6) - 1.0)
    ja = 1e3 + 0 * x
    for k in range(3): b = k * 2.1 + .5; ja = mn(ja, B.elipsoida(P, (GN[0] + 4.1 * math.cos(b), SZ + 3.0, GN[1] + 4.1 * math.sin(b)), (2.7, 3.7, 2.7)))
    return B.suma((d, 7), (mn(gn, dno), 8), (ja, 6))
def szkielet(g, lod):
    """szczatki pradawnego lotnika u stop wiez: kregoslup, zebra, kosci skrzydel i czaszka z dziobem"""
    kol = (1.98, 1.90, 1.62); b_ = (8, 5, 3)[lod]; T_ = lambda P, r, n=9: tube(g, bez(*[np.array(p, float) for p in P], (n, 5, 3)[lod]), np.linspace(r[0], r[1], (n, 5, 3)[lod]), b_, 'kora_b', (0, 0), kol)
    T_(((-14, 1.2, 30), (-4, 3.6, 33), (8, 3.8, 36), (20, 1.4, 41)), (1.1, .6), 14)
    for k in range(9):
        t = .12 + k * .085; x = lerp(-14, 20, t); z = 30 + 11 * t; h = 7.5 * math.sin(math.pi * (.2 + .75 * k / 9)) + 2
        for sg in (-1, 1): T_(((x, 3.2, z), (x + 1, h + 2.5, z + sg * h * .8), (x + 2, h * .6, z + sg * h * 1.25), (x + 2.4, -1.2, z + sg * h * .95)), (.55, .24), 9)
    T_(((-4, 3, 32), (-12, 13, 40), (-20, 11, 50), (-30, 8, 54)), (1.0, .7), 12); T_(((-30, 8, 54), (-40, 5, 50), (-46, 1, 40), (-50, -1, 32)), (.7, .3), 12); T_(((-30, 8, 54), (-34, 3, 58), (-40, 0, 60), (-46, -1, 60)), (.5, .2), 9)
    T_(((4, 3, 38), (14, 12, 46), (26, 9, 52), (38, -1, 54)), (1.0, .6), 12)
    H0 = lambda P: B.smin(B.elipsoida(P, (-21, 3.4, 28), (5.4, 3.6, 3.4)), B.kapsula(P, (-24, 3, 27.6), (-38, .6, 25), 2.1, .5), 1.4)
    def czaszka(P): ocz = mn(B.elipsoida(P, (-22, 4.6, 31), (1.5, 1.3, 2.0)), B.elipsoida(P, (-22, 4.6, 25), (1.5, 1.3, 2.0))); pas = mx(np.abs(P[..., 1] - 1.7 + .03 * (P[..., 0] + 21)) - .28, P[..., 0] + 23); return mx(mx(H0(P), -ocz), -pas), 6
    B.siatka_pola(g, czaszka, (-41, -3, 22), (-14, 9, 34), (.55, 1.0, 1.8)[lod], MAT)
def gniazdo(s, lod):
    from nemea_rosliny import ROD
    g = G(); st, V, N = miejsce(g, pole_wiez, (-60, -8, -58), (58, 84, 32), 1.15, lod, dict(jaskinia=[[0, 4, 1, 11]])); szkielet(g, lod); c = gen(94)
    if lod == 0: st['miejsce']['kola'] += [[-21, 28, 3.4, 6.5], [-14, 30, 1.6, 4.], [-29, 26.6, 2.0, 4.], [-9, 31.4, 1.4, 4.6], [-3, 33, 1.4, 4.8], [3, 35, 1.4, 5.], [9, 36.4, 1.4, 4.6], [15, 38.6, 1.2, 3.6]]   # kregoslup i czaszka zatrzymuja
    for k in range((64, 30, 12)[lod]):   # galezie sterczace z gniazda
        a = c.uniform(0, 6.28); r = c.uniform(9.5, 14.5); p = np.array([GN[0], SZ + c.uniform(-.5, 5.2), GN[1]]) + hor(a) * r; t = hor(a + math.pi / 2 + c.normal(0, .35)); L = c.uniform(4, 9); tube(g, np.array([p - t * L, p + hor(a) * .8, p + t * L + UP * c.uniform(-1, 1.6)]), np.array([.22, .42, .16]) * c.uniform(.8, 1.5) * (1, 1.2, 1.8)[lod], (6, 4, 3)[lod], 'kora_s', (0, 0), np.array([.95, .84, .70]) * c.uniform(.7, 1.2))
    fn, _, od = ROD['bagienne']; top = lambda x, z: float((lambda Y: Y[np.argmax(pole_wiez(np.stack([0 * Y + x, Y, 0 * Y + z], -1))[0] < 0)])(np.arange(70, 0, -.25)))
    for k, (x, z, sk, o) in enumerate(((31, 13, .92, .4), (-31, 9, 1.0, 2.), (12, -44, .80, 3.4), (-22, -38, .72, 1.), (46, -16, .62, 5.), (-47, -12, .60, 4.))):
        q, _k = fn(dict(od[1], seed=160 + k, korzenie=8, stopa=5.0, odejscie=4.2, brody=8), min(2, lod + (k > 2))); doklej(g, q, (x, top(x, z) - .8, z), sk, o)
    zwisy(g, V, N, lod, 95, 110, lambda v, n: (n[:, 1] < .15) & (v[:, 1] > 14) & (v[:, 1] < SZ - 6) & (szum(v / 11., 96) > -.05), 4.2, (6, 17), ('pnacze1', 'pnacze2', 'pnacze1', 'broda'), 2.4); porost(g, V, N, lod, 97, 120, lambda v, n: (n[:, 1] > .62) & (v[:, 1] > 6) & (np.hypot(v[:, 0] - GN[0], v[:, 2] - GN[1]) > (11 if 0 else 0) + 17 * (v[:, 1] > SZ - 8)), 4.0, (2.6, 5.4))
    w, c = wybierz(V, N, 98, 34, lambda v, n: (np.abs(n[:, 1]) < .6) & (v[:, 1] > 1) & (v[:, 1] < 11), 3.0)
    for i in w[::(1, 1, 3)[lod]]: huby(g, V[i], N[i], c.uniform(.5, 1.1), lod, .7)
    return lekko(g), st
MIEJSCA = {'idol': (idol, 3, [{}]), 'pradziad': (pradziad, 3, [{}]), 'gniazdo': (gniazdo, 3, [{}])}
