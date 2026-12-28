# ZIELONA: cztery odkrywalne miejsca. WISZACY GROD (domy w koronach debow), PRAMATKA (olbrzymie drzewo z pustym pniem), MILCZACY AKWEDUKT (omszale, zawalone arkady), LUSTRO NIEBA (skalna podkowa z wodospadami i jeziorem).
# Bryly z pol odleglosci (bryly_lib.py), korona i drzewa na murach z generatora lasu (rosliny_lib.lisciaste), bluszcz i zwisy z kart atlasu ZIELONEJ.
import math
import numpy as np
from rosliny_lib import G, UP, tube, nrm, lerp, smooth, gen, hor, karta, basis, lisciaste
import bryly_lib as B
szum = B.szum
MAT = {0: ('kora_b', (.98, 1, .95), 13., 40., 0.), 1: ('kora_d', (.86, .84, .80), 5.6, 30., 0.), 2: ('kora_b', (1.12, 1.08, .96), 8., 30., 0.), 3: ('kora_d', (.52, .47, .42), 5.6, 30., 0.),
       4: ('kora_w', (.62, .43, .21), 5., 11., 0.), 5: ('kora_w', (.50, .36, .24), 3.4, 14., 0.), 6: ('kora_b', (2.3, 1.35, .50), 4., 9., .85)}   # strzecha, drewno ciosane, swiatlo
def miejsce(g, f, lo, hi, h, lod, extra):
    V, N, t = B.siatka_pola(g, f, lo, hi, (h, h * 1.75, h * 3)[lod], MAT); st = dict(H=round(float(V[:, 1].max()), 1), r=1., zasieg=round(float(np.hypot(V[:, 0], V[:, 2]).max()), 1), korona=0, cokol=1.)
    if lod == 0: st['miejsce'] = dict(B.mapa(f, lo, hi), **extra)
    return st, V, N
def doklej(g, z, p=(0, 0, 0), s=1., obr=0., zostaw=None):
    """siatka z innego generatora: skala, obrot wokol pionu, przesuniecie; zostaw(P) = maska wierzcholkow"""
    d, I = z.out(); I = I.reshape(-1, 3)
    if zostaw is not None: I = I[zostaw(d['p'])[I].all(1)]
    u, inv = np.unique(I, return_inverse=True); c, q = math.cos(obr), math.sin(obr); M = np.array([[c, 0, q], [0, 1, 0], [-q, 0, c]]); g.add(d['p'][u] @ M.T * s + np.asarray(p, float), d['n'][u] @ M.T, d['t'][u], d['w'][u] * min(1, s), d['l'][u], d['c'][u], inv.reshape(-1, 3))
def zarost(g, V, N, lod, seed, ile, warunek, kafel, rozm, odstep, opad=0., kol=(1, 1, .95)):
    """karty przylegajace do sciany (bluszcz) albo zwisajace z krawedzi (opad > 0)"""
    c = gen(seed, 5); k = np.flatnonzero(warunek(V, N)); wyb = []
    if not len(k): return
    for i in c.permutation(k):
        if len(wyb) >= ile: break
        if all(np.linalg.norm(V[i] - V[j]) > odstep for j in wyb): wyb.append(i)
    for q, i in enumerate(wyb[::(1, 1, 2)[lod]]):
        n = nrm(N[i] * [1, .15, 1] + 1e-6); Y = nrm(UP - n * n[1]); X = np.cross(Y, n); s = rozm * c.uniform(.8, 1.25) * (1, 1.05, 1.4)[lod]; ton = np.array(kol) * c.uniform(.80, 1.08); karta(g, V[i] + n * .35 - UP * s * opad, X, Y, s, s * (1.5 if opad else 1), kafel, lambda P, n=n: nrm(n + .35 * UP + 0 * P), ton, .12 if opad else 0, c.random(), max(1, lod), .10, .3, c.random() < .5)

# ------------------------------------------------------------------------------------------------- PRAMATKA
KORZ = [(.20, 52, 25), (.98, 60, 22), (1.95, 50, 27), (2.75, 61, 20), (3.42, 54, 25), (4.30, 58, 22), (5.02, 50, 26), (5.72, 61, 21)]   # kat, zasieg, wysokosc odejscia; przerwy przy pi/2 (+z) i -pi/2
def pole_pramatki(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; ro = np.hypot(x, z); a = np.arctan2(z, x); W = szum(P / 9., 3); w2 = szum(P / [2.2, 7., 2.2], 4)
    Rp = 9.4 + 7.2 * np.exp(-np.maximum(y, 0) / 15.) - 2.3 * smooth(24, 72, y); zebra = 1.25 * np.cos(a * 9 + .05 * y + 1.6 * W) + .55 * np.cos(a * 17 - .04 * y); pien = np.maximum((ro - Rp - zebra * (1 - .5 * smooth(30, 72, y))) * .8, y - 78)
    d = pien
    for i, (k, L, y0) in enumerate(KORZ):   # korzen wychodzi z pnia lukiem nad glowa, potem wije sie po gruncie i w niego zapada
        q = [np.array([0, y0 + 5., 0]) + hor(k) * 8, np.array([0, y0 * .86, 0]) + hor(k + .04) * 20, np.array([0, y0 * .42, 0]) + hor(k + .16 * (-1) ** i) * 31, np.array([0, 2.2, 0]) + hor(k + .10 * (-1) ** i) * 42, np.array([0, -4.5, 0]) + hor(k - .12 * (-1) ** i) * L]; r = [5.4, 4.3, 3.6, 2.9, 1.5]
        for j in range(4): d = B.smin(d, B.kapsula(P, q[j], q[j + 1], r[j], r[j + 1]) - .35 * w2, 2.6)
        m = q[2] * .5 + q[3] * .5; b = np.array([0, -3., 0]) + hor(k + .42 * (-1) ** i) * 46; d = B.smin(d, B.kapsula(P, m, b, 2.1, .9), 1.8)   # boczna odnoga
    d = d - .42 * w2 - .5 * np.maximum(W, 0)
    komora = B.elipsoida(P, (0, 6, 0), (10.6, 33, 10.6)) + .9 * W; wej = np.minimum(np.maximum(np.hypot(x * 1.0, (y - 3) * .62) - 5.6, -z), np.maximum(np.hypot(x + 1.5, (y - 2) * .75) - 4.7, z)); okno = np.minimum(B.elipsoida(P, (10, 31, 5), (9, 5.5, 3.4)), B.elipsoida(P, (-9, 24, -6), (8, 4.6, 3.0))); wej = np.maximum(wej, ro - 34)
    pusto = np.minimum(np.minimum(komora, wej), okno); m = np.where(komora < 1.4, 3, 1); return np.maximum(d, -pusto), m
def pramatka(s, lod):
    g = G(); st, V, N = miejsce(g, pole_pramatki, (-64, -10, -64), (64, 84, 64), 1.25, lod, dict(jaskinia=[[0, 6, 0, 13], [0, 4, 13, 7], [0, 4, 24, 5]]))
    kop = lambda u: (.80 + .20 * min(1, u / .3) ** .6) if u < .3 else math.sqrt(max(0, 1 - ((u - .3) / .7) ** 2.2)); z, k = lisciaste(dict(seed=211, H=138, r=8.6, zasieg=62, korona=.40, rozwidlenie=.50, przewodnik=.72, konary=11, konar_od=.80, wznos=(.32, .98), uklon=.66, krety=.20, gie=0, lean=0, la=.6, obrys=kop, cele=760, masa=15.5, mas=36, krok=4.2, kill=5.6, trop=.05, nabiegi=8, stopa=.6, guzy=0, kora=(.86, .84, .80), kafel=('dabG',), odstep=5.6, kart=3, lodi=(3, 2, 1), lodk=(1, 1.35, 1.95), lodn=(1, 1.22, 1.75), karta=9.8, plaskie=.34, odcien=(.90, 1.02, .80), cienkie=.5, prog=(.22, .5, 1.1), zweza=.86, epifity=0), lod)
    doklej(g, z, zostaw=lambda p: (p[:, 1] > 66) | (np.hypot(p[:, 0], p[:, 2]) > 17)); st['H'] = k['H']
    zarost(g, V, N, lod, 31, 64, lambda v, n: (np.abs(n[:, 1]) < .5) & (v[:, 1] > 2) & (v[:, 1] < 44) & (np.hypot(v[:, 0], v[:, 2]) > 11.5), 'bluszcz', 5.2, 4.2); zarost(g, V, N, lod, 32, 46, lambda v, n: (n[:, 1] < -.35) & (v[:, 1] > 7) & (np.hypot(v[:, 0], v[:, 2]) > 13), 'brz1', 4.6, 4.4, .55, (.86, .96, .72)); return g, st

# ------------------------------------------------------------------------------------------------- MILCZACY AKWEDUKT
RUM = []
def _rumowisko():
    c = gen(91)
    for i in range(26): RUM.append((c.uniform(6, 30), c.uniform(-1.2, 1.6), c.normal(0, 8.5), c.uniform(1.5, 3.4), c.uniform(1.1, 2.3), c.uniform(1.2, 2.6), c.uniform(0, 3.1), c.uniform(-.5, .5)))
_rumowisko()
def pole_akweduktu(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; W = szum(P / 12., 11); w2 = szum(P / 2.7, 12); az = np.abs(z)
    luk = lambda u, pol, podst: np.where(y < podst, np.abs(u) - pol, np.hypot(u, y - podst) - pol)
    u1 = (x + 10) % 20 - 10; u2 = (x + 5) % 10 - 5; dol = np.maximum(np.maximum(az - (5.6 - .045 * y), y - 27), -luk(u1, 6.6, 15.5)); gora = np.maximum(np.maximum(az - 3.7, np.maximum(y - 44, 26 - y)), -np.maximum(luk(u2, 3.0, 35.0), 28.2 - y))
    gz = np.minimum(np.maximum(np.abs(y - 26.6) - .9, az - 5.4), np.maximum(np.abs(y - 42.0) - .8, az - 4.6)); kap = np.maximum(np.maximum(np.abs(np.abs(u1) - 8.3) - 2.1, np.abs(y - 15.2) - .7), az - 5.9); d = np.minimum(np.minimum(dol, gora), np.minimum(gz, kap)); d = np.maximum(d, -np.maximum(az - 2.4, 42.5 - y))   # koryto na wierzchu
    rz = np.floor(y / 3.4); d = d + .55 * np.exp(-((np.minimum(1.7 - np.abs((y / 3.4) % 1 - .5) * 3.4, 2.6 - np.abs(((x + 2.3 * (rz % 2)) / 5.2) % 1 - .5) * 5.2)) / .34) ** 2)
    # wyrwa: schodkami po warstwach kamienia, od x=9 do x=33, dolny luk przetrwal tylko z lewej
    st = 1.7 * (((rz * 7) % 5) / 2 - 1) + 1.4 * W; lew = 8.6 + st + .10 * (44 - y); pra = np.where(y < 24, 25.6 - .4 * st, 31.5 - st - .25 * (y - 24)); wyr = np.maximum(np.maximum(lew - x, x - pra), -9 - y); d = np.maximum(d, -wyr)
    kon = np.maximum(d, np.maximum(x - (57 + st - .32 * (y - 24) * (y > 24)), -58 - st * .8 - x + .25 * np.maximum(0, y - 30))); d = kon + .10 * w2 + .22 * np.maximum(0, W); r = 1e3 + 0 * x
    for bx, by, bz, rx, ry, rz_, o, t in RUM:
        c, s_ = math.cos(o), math.sin(o); X = (x - bx) * c + (z - bz) * s_; Z = -(x - bx) * s_ + (z - bz) * c; Y = (y - by) * math.cos(t) - X * math.sin(t); X = X * math.cos(t) + (y - by) * math.sin(t); r = np.minimum(r, B.pudlo(np.stack([X, Y, Z], -1), (0, 0, 0), (rx, ry, rz_), .35))
    kop = B.elipsoida(P, (17.5, -4, 0), (13, 6.4, 12)) + 1.2 * W + .4 * w2; r = np.minimum(r + .12 * w2, kop); return B.suma((d, 2), (r, 0))
def akwedukt(s, lod):
    from zielona_rosliny import ROD
    g = G(); st, V, N = miejsce(g, pole_akweduktu, (-64, -10, -20), (62, 49, 22), .95, lod, dict(jaskinia=[], woda=[[7.2, 42.9, 0, 1.5708, 3.4, 1.8, 7.0]]))
    for fam, i, x, y, z, sk, o in (('jarzab', 0, -31, 41.4, .6, .55, 1.), ('jarzab', 0, 45, 27.4, 1.2, .62, 2.5), ('mlode', 1, -8, 43, -2, .8, .4), ('mlode', 0, -50, 41.4, 0, .7, 2.), ('mlode', 2, 52, 27, -2, .7, .7), ('brzoza', 0, 19, 1.0, -4, .5, 2.)):
        fn, _, od = ROD[fam]; z_, k = fn(od[i], min(2, lod + 1)); doklej(g, z_, (x, y, z), sk, o)
    zarost(g, V, N, lod, 41, 120, lambda v, n: (np.abs(n[:, 1]) < .35) & (v[:, 1] > 1) & (szum(v / 13., 13) > .08), 'bluszcz', 4.6, 3.2); zarost(g, V, N, lod, 42, 60, lambda v, n: (np.abs(n[:, 1]) < .5) & ((np.abs(v[:, 1] - 42.5) < 1.2) | (np.abs(v[:, 1] - 27) < 1.0)) & (np.abs(v[:, 2]) > 3), 'brz1', 4.0, 3.0, .62, (.84, .94, .72)); return g, st

# ------------------------------------------------------------------------------------------------- WISZACY GROD
DRZEWA = [(-31, -20, 17., 1.02, .4), (24, -33, 21., 1.10, 1.9), (37, 15, 16., .98, 3.1), (-27, 31, 19.5, 1.05, 4.4)]   # x, z, wysokosc platformy, skala debu, obrot
CHATY = [(-3, -43, 7.6), (47, -13, 6.8), (8, 41, 7.4), (-47, 6, 7.0)]                                              # x, z, promien; drzwi ku ognisku
def pole_grodu(P):
    """cztery platformy dookola zywych debow, na kazdej domek, miedzy nimi mosty linowe; na ziemi chaty pod strzecha i ognisko z lawami"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; w2 = szum(P / 2.4, 62); W = szum(P / 9., 61); duzo = 1e3 + 0 * x; drew, kam, strz, swi = duzo, duzo, duzo, duzo; mn = np.minimum; mx = np.maximum
    def chata(px, pz, R, y0, H, kier, prog):   # okragla: sciana z bali, strzecha z okapem, drzwi, dwa okna, swiatlo w srodku
        nonlocal drew, strz, swi, kam
        X, Z = x - px, z - pz; q = np.hypot(X, Z); a = np.arctan2(X, Z); da = (a - kier + math.pi) % (2 * math.pi) - math.pi; Y = y - y0; bale = .28 * np.abs(np.cos(a * round(R * 3)))
        dach = mx(np.abs(q * .72 + (Y - H - R * .86 - .8) * .69) - .92, mx(q - (R + 2.3), H - 2.4 - Y)); wn = mx(q - (R - .9), mx(Y - H, -Y)); dz = mx(mx(np.abs(da) * q - 1.9, Y - 5.6), mx(-Y, -np.cos(da) * q)); ok = duzo
        for k in (1.75, -1.75): db = (da - k + math.pi) % (2 * math.pi) - math.pi; ok = mn(ok, mx(mx(np.abs(db) * q - 1.15, np.abs(Y - 3.9) - 1.1), -np.cos(db) * q))
        sc = mx(mx(q - R + bale, -(q - R + .95)), mx(Y - H - .5, -prog - Y)); sc = mx(sc, -mn(dz, ok)); drew = mn(drew, sc); strz = mn(strz, dach + .16 * w2); ram = mx(mx(np.abs(np.abs(da) * q - 2.25) - .45, np.abs(q - R) - .75), mx(Y - 6.2, -Y - prog)); drew = mn(drew, ram); swi = mn(swi, B.elipsoida(P, (px, y0 + H - .9, pz), (1.0, 1.1, 1.0)))
        drew = mn(drew, B.kapsula(P, (px, y0 + H + R * .8, pz), (px, y0 + H + R * .86 + 2.6, pz), .5, .25))
    for i, (px, pz, h, s, o) in enumerate(DRZEWA):
        X, Z = x - px, z - pz; q = np.hypot(X, Z); a = np.arctan2(Z, X); R = 11.2; desk = .10 * np.abs(np.cos(X * 1.9)); drew = mn(drew, mx(q - R - .3 * np.sin(a * 5 + i), np.abs(y - h + .45) - .5 + desk)); pniak = 5.0 * s; zew = math.atan2(px, pz)
        for k in range(8): b = k * math.pi / 4 + .2; c = np.array([px, 0, pz]); drew = mn(drew, B.kapsula(P, c + hor(b) * pniak + UP * (h - 8.5), c + hor(b) * (R - 1.2) + UP * (h - .7), .62, .5))
        cx, cz = px + math.sin(zew) * 7.6, pz + math.cos(zew) * 7.6; chata(cx, cz, 4.3, h - .1, 6.0, zew + math.pi * .72, .3); lp = np.array([px, h + 3.6, pz]) - np.array([math.sin(zew), 0, math.cos(zew)]) * (R - .5); swi = mn(swi, B.elipsoida(P, lp + UP * .7, (.95, 1.15, .95)))
        j = (i + 1) % 4; A_ = np.array([px, h, pz]); D_ = np.array([DRZEWA[j][0], DRZEWA[j][2], DRZEWA[j][1]]); k = D_ - A_; L = math.hypot(k[0], k[2]); e = np.array([k[0], 0, k[2]]) / L; t = (X * e[0] + Z * e[2]); bok = X * -e[2] + Z * e[0]; u = np.clip((t - R + 1) / (L - 2 * R + 2), 0, 1); yy = A_[1] + k[1] * u - 4.6 * 4 * u * (1 - u) * .8; zak = mx(R - 1.2 - t, t - (L - R + 1.2)); most = mx(mx(np.abs(bok) - 1.9, np.abs(y - yy + .35) - .5 + .16 * (np.cos(t * 2.6) > .6)), zak); drew = mn(drew, most)
    for px, pz, R in CHATY:
        chata(px, pz, R, .2, 6.6, math.atan2(-px, -pz), 9.); q = np.hypot(x - px, z - pz); kam = mn(kam, mx(np.abs(q - R - .2) - .9, y - 1.3 - .5 * W) + .3 * w2 + 99 * (((np.arctan2(x - px, z - pz) - math.atan2(-px, -pz) + math.pi) % (2 * math.pi) - math.pi).__abs__() * q < 2.6))
    q = np.hypot(x, z); a = np.arctan2(z, x); kam = mn(kam, mx(np.hypot(q - 3.2, y - .1) - .95 + .5 * np.abs(np.cos(a * 5)), -9 - y)); swi = mn(swi, B.elipsoida(P, (0, .1, 0), (2.0, 1.0, 2.0)) + .3 * w2)
    for k in range(4): b = k * 1.5708 + .78; c = hor(b) * 1.7; drew = mn(drew, B.kapsula(P, c + UP * .3, hor(b) * .2 + UP * 2.3, .42)); c = hor(b) * 9.5; s_ = np.array([-math.sin(b), 0, math.cos(b)]) * 2.9; drew = mn(drew, B.kapsula(P, c - s_ + UP * .5, c + s_ + UP * .5, .85))
    return B.suma((drew, 5), (kam, 0), (strz, 4), (swi, 6))
def liny(g, lod):
    """porecze platform, slupki, liny i wieszaki mostow, slupy lamp: rurki, bo siatka pola gubi tak cienkie rzeczy"""
    R = 10.7; b_ = (7, 5, 3)[lod]; rura = lambda P, r, kol: tube(g, np.asarray(P, float), np.full(len(P), r), b_, 'kora_w', (0, 0), kol); dr, li = (.50, .37, .25), (.66, .52, .32)
    for i, (px, pz, h, s, o) in enumerate(DRZEWA):
        O = np.array([px, h, pz]); prz = [math.atan2(DRZEWA[j][1] - pz, DRZEWA[j][0] - px) for j in ((i + 1) % 4, (i + 3) % 4)]; wolne = lambda b: all(abs((b - p + math.pi) % (2 * math.pi) - math.pi) > .21 for p in prz); kat = np.linspace(0, 2 * math.pi, 97); seg = []
        for y, r in ((2.8, .20), (1.5, .13)):
            for b in list(kat) + [None]:
                if b is not None and wolne(b): seg.append(O + hor(b) * R + UP * y); continue
                if len(seg) > 2: rura(seg[::(1, 2, 4)[lod]] if len(seg) > 8 else seg, r, li)
                seg = []
        for k in range(18):
            b = k * 2 * math.pi / 18
            if wolne(b): c = O + hor(b) * R; rura([c - UP * .4, c + UP * 1.4, c + UP * 3.1], .24, dr)
        for p in prz:
            for m in (-.22, .22): c = O + hor(p + m) * R; rura([c - UP * .4, c + UP * 2, c + UP * 3.9], .32, dr)
        zew = math.atan2(px, pz); c = O - np.array([math.sin(zew), 0, math.cos(zew)]) * R; rura([c, c + UP * 1.8, c + UP * 3.7], .26, dr)
        j = (i + 1) % 4; k = np.array([DRZEWA[j][0], DRZEWA[j][2], DRZEWA[j][1]]) - O; L = math.hypot(k[0], k[2]); e = np.array([k[0], 0, k[2]]) / L; n = np.array([-e[2], 0, e[0]]); u = np.linspace(0, 1, (19, 11, 7)[lod]); f = lambda u, m, y: O + e * (10.2 + u * (L - 20.4)) + UP * (k[1] * u - 14.72 * u * (1 - u) + y) + n * m
        for m in (-2.0, 2.0):
            rura([f(v, m, 2.7 + .9 * (2 * v - 1) ** 2) for v in u], .19, li)
            if lod < 2:
                for v in u[1:-1]: rura([f(v, m, .0), f(v, m, 1.4), f(v, m, 2.7 + .9 * (2 * v - 1) ** 2)], .10, li)
def grod(s, lod):
    from zielona_rosliny import ROD
    g = G(); st, V, N = miejsce(g, pole_grodu, (-60, -8, -60), (60, 40, 60), .95, lod, dict(jaskinia=[], para=[[0, 1.6, 0]], ogien=[0, 1.2, 0], ludzie=[[-6, 9], [7, 8], [9, -7], [-10, -6], [-20, 8], [16, 24], [30, -8], [-6, -26], [21, -11], [-16, -9], [2, 27], [-31, 6]])); fn, _, od = ROD['dab']; liny(g, lod)
    for x, z, h, sk, o in DRZEWA: z_, k = fn(dict(od[0], bluszcz=1, prog=(.13, .17, .42)), max(1, lod)); doklej(g, z_, (x, 0, z), sk, o)
    if lod == 0:   # pnie debow zatrzymuja jak bryla
        for x, z, h, sk, o in DRZEWA: st['miejsce']['kola'].append([x, z, round(4.9 * sk, 1), 42.])
    st['H'] = 74.; zarost(g, V, N, lod, 61, 70, lambda v, n: (np.abs(v[:, 1] - 16) < 6) & (n[:, 1] < -.2) & (szum(v / 9., 63) > 0), 'brz1', 3.2, 3.4, .5, (.86, .96, .72)); return g, st

# ------------------------------------------------------------------------------------------------- LUSTRO NIEBA
TAFLA = (0, 1.1, 4, 31.)   # x, y, z, promien jeziora
def pole_lustra(P):
    """podkowa otwarta ku +z: pietra skaly jak urwisko strumienia, prog glownego wodospadu z tylu, drugi z boku, za woda grota"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; W = szum(P / 14., 21); w1 = szum(P / 5.5, 22); w2 = szum(P / 2.1, 23); q = np.hypot(x, z - 4); a = np.arctan2(x, -(z - 4)); A = np.abs(a)   # a = 0 z tylu
    wst = 4.6 + 1.3 * W; pol = y + .9 * np.sin(x * .09) + .06 * z; pietro = np.floor(pol / wst); fr = pol / wst - pietro; pol_ = (1.9 * fr ** 3 + 1.5 * (((pietro * 13) % 7) / 3.5 - 1)); wys = 41 - 25 * smooth(1.25, 2.55, A) + 4 * W - 5.5 * np.exp(-(a / .23) ** 2) - 4 * np.exp(-((a + .98) / .12) ** 2)
    rin = 32.5 + 2.6 * W + 1.3 * w1 + .13 * np.maximum(y, 0) + pol_ + 5 * smooth(1.6, 2.6, A); rout = 61.5 + 3 * W - .32 * np.maximum(y, 0) - 8 * smooth(1.3, 2.5, A); d = np.maximum(np.maximum(rin - q, q - rout) * .85, (y - wys) * .8); d = np.maximum(d, (A - 2.38 - .10 * W) * q * .8)
    prog = B.elipsoida(P, (0, 34.2, -32.5), (9.5, 2.6, 7.0)) + 1.3 * w1 + .5 * w2; d = B.smin(d, prog, 2.0)   # wysuniety prog: woda spada przed grota
    grota = np.minimum(B.elipsoida(P, (0, 3, -40), (12.0, 13, 7.6)), np.maximum(np.hypot(x, (y - 2) * .8) - 8.2, np.maximum(-z - 41, z + 20))) + .8 * W + .4 * w1; d = np.maximum(d, -grota); kan = np.maximum(np.hypot(x + 1.2 * np.sin(z * .2), (y - wys - .6)) - 3.0, z + 30); d = np.maximum(d, -kan)
    brz = B.kapsula(P * [1, 1, 1], (0, -40, 0), (0, -30, 0), 1) * 0 + np.hypot(q - 32.2, (y + 1.9) * .8) - (2.6 + .5 * w1); gl = 1e3 + 0 * x
    for i in range(17):
        k = i * 2.399 + .3; rr = (34 if i % 3 else 27 - i * .6); bx, bz = rr * math.sin(k), 4 + rr * math.cos(k); s_ = 1.6 + 1.9 * ((i * 37) % 11) / 11
        if bz < -14 and abs(bx) < 13: continue
        gl = np.minimum(gl, B.elipsoida(P, (bx, .2, bz), (s_ * 1.3, s_, s_ * 1.1)) + .45 * w1)
    d = B.smin(np.minimum(d, 1e3), np.minimum(brz, gl), 1.0); return d + .22 * w2 + .10 * np.sin(y * 3.2 + 2 * W), 0 * x
def lustro(s, lod):
    from zielona_rosliny import ROD
    g = G(); st, V, N = miejsce(g, pole_lustra, (-64, -10, -60), (64, 52, 42), 1.35, lod, dict(jaskinia=[[0, 4, -39, 12], [0, 4, -30, 7]], woda=[[0, 36.0, -25.2, 0., 13., 1.2, 6.0], [-26.6, 33.6, -13.6, 1.03, 4.6, 1.2, 4.2]], tafla=list(TAFLA)))
    f = lambda x, z: float((lambda Y: Y[np.argmax(pole_lustra(np.stack([0 * Y + x, Y, 0 * Y + z], -1))[0] < 0)])(np.arange(50, 0, -.25)))
    for fam, i, x, z, sk, o in (('brzoza', 0, 14, -43, .52, 1.), ('jarzab', 0, 22, -36, .72, 2.), ('brzoza', 0, -15, -46, .46, 3.), ('klon', 0, -37, -24, .50, .5), ('jarzab', 0, 41, -14, .74, 4.), ('mlode', 0, 9, -39, .9, 1.), ('mlode', 1, -10, -38, .9, 2.), ('mlode', 2, 33, -27, .9, 3.), ('brzoza', 0, 46, 8, .44, 2.2), ('mlode', 0, -46, 4, 1., 5.)):
        fn, _, od = ROD[fam]; z_, k = fn(od[i], min(2, lod + 1)); doklej(g, z_, (x, f(x, z) - .5, z), sk, o)
    zarost(g, V, N, lod, 51, 90, lambda v, n: (np.abs(n[:, 1]) < .4) & (v[:, 1] > 5) & (szum(v / 11., 24) > .05), 'bluszcz', 5.4, 4.0); zarost(g, V, N, lod, 52, 70, lambda v, n: (n[:, 1] > .1) & (n[:, 1] < .75) & (v[:, 1] > 16) & (np.hypot(v[:, 0], v[:, 2] - 4) < 42) & (np.abs(v[:, 0]) > 8.5), 'brz1', 4.8, 3.6, .6, (.84, .96, .72)); return g, st
