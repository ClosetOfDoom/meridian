# BUDOWNICTWO OSAD: domy, ozdoby dachow, okna i wieza trzech kultur (NEMEA, SARGA, VELIN) w obrysach dawnych modeli z motion/grove.js.
# blender -b --factory-startup --python tools/assets/domy/domy.py -- KATALOG_WYJ [nemea,sarga,velin]    (calosc: tools/assets/domy/budowa.sh)
# Siatki w pliku: house villa1 villa2 (korpus z dachem), roof0 roof1 roof2 (ozdoba przypisana do odmiany), lights (szyby, wspolne dla odmian), tower, k_* (obrysy dla kamery).
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from domy_lib import *
import numpy as np
from nemea_osada import osada as osada_nemei, podnies
pi, tau = math.pi, 2 * math.pi
lerp = lambda a, b, t: a + (b - a) * t
def odcinki(prof, t):   # krzywa przez punkty (r, y), t 0..1
    p = np.asarray(prof, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); L /= L[-1]; o = min(t, 0) / L[1]; return float(np.interp(t, L, p[:, 0])) + o * (p[1, 0] - p[0, 0]), float(np.interp(t, L, p[:, 1])) + o * (p[1, 1] - p[0, 1])   # t < 0 = strzepy ponizej okapu
def krzywa(p, n=12):    # gladka lamana (Catmull-Rom)
    p = np.asarray(p, float); q = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]]); o = []
    for i in range(1, len(q) - 2):
        for t in np.linspace(0, 1, n, endpoint=False): o.append(.5 * (2 * q[i] + (q[i + 1] - q[i - 1]) * t + (2 * q[i - 1] - 5 * q[i] + 4 * q[i + 1] - q[i + 2]) * t * t + (3 * q[i] - q[i - 1] - 3 * q[i + 1] + q[i + 2]) * t ** 3))
    return np.array(o + [p[-1]])
def obly(prof, rf=None, sr=(0, 0)):
    def S(u, t): r, y = odcinki(prof, t); a = u * tau; r *= 1 if rf is None else rf(a); return A(sr[0] + math.sin(a) * r, y, sr[1] + math.cos(a) * r)
    return S
def szyba(L, c, kier, w, h, tint=1.):
    kier = nrm(np.asarray(kier, float)); b = nrm(np.cross(UP, kier)); c = np.asarray(c, float); L.plat(c - b * w + UP * h, c + b * w + UP * h, c + b * w - UP * h, c - b * w - UP * h, GLADKA, kier, tint)
def krata(B, c, kier, w, h, nx, ny, g=.09, tint=.8):
    kier = nrm(np.asarray(kier, float)); b = nrm(np.cross(UP, kier)); c = np.asarray(c, float)
    for i in range(1, nx): x = lerp(-w, w, i / nx); B.belka(c + b * x - UP * h, c + b * x + UP * h, g, tint=tint, obrot=kier)
    for i in range(1, ny): y = lerp(-h, h, i / ny); B.belka(c - b * w + UP * y, c + b * w + UP * y, g, tint=tint, obrot=UP)
def rama(B, c, kier, w, h, g=.22, wys=.18, tint=1., parapet=True):
    kier = nrm(np.asarray(kier, float)); b = nrm(np.cross(UP, kier)); c = np.asarray(c, float) + kier * wys * .5
    for s in (-1, 1): B.belka(c + b * s * (w + g) - UP * (h + g * 2), c + b * s * (w + g) + UP * (h + g * 2), g, wys, tint=tint, obrot=kier)
    B.belka(c - b * (w + g * 3) + UP * (h + g), c + b * (w + g * 3) + UP * (h + g), wys * 1.15, g, tint=tint, obrot=UP)
    if parapet: B.belka(c - b * (w + g * 3) - UP * (h + g) + kier * .1, c + b * (w + g * 3) - UP * (h + g) + kier * .1, wys * 1.7, g * .8, tint=tint, obrot=UP)
def drzwi(B, z, y0, w, h, tint=1., luk=False, listwa=DESKI):
    """skrzydla drzwi w otworze: lewe domkniete, prawe uchylone do srodka"""
    m = 7 if luk else 2; x = np.linspace(-w, 0, m); top = lambda v: h - (0 if not luk else (1 - math.sqrt(max(0, 1 - (v / w) ** 2))) * w * .9)
    for s, d in ((1, 0.), (-1, .9)):
        q = [[A(s * v, y0 + top(v), z - d * (1 + v / w)) for v in x], [A(s * v, y0, z - d * (1 + v / w)) for v in x]]; B.siatka(q, listwa, (np.abs(x) * 1.0 + 2 * (s > 0))[None], [[0.] * m, [1.] * m], tint, ('kier', (0, 0, 1)))
        for f in (.18, .80): a = -w * .95; B.belka(A(s * a, y0 + h * f, z + .1 - d * .05), A(s * -.08, y0 + h * f, z + .1 - d * .95), .16, .07, tint=tint * .8, obrot=UP)
        B.obrot([(.01, .12), (.2, .08), (.24, -.05)], 8, GLADKA, hexc(0xc99a3c) * 1.5, na=A(0, -1, 0)) if False else None
def sznur(B, a, b, zwis, n=10, r=.07, tint=.9):
    a, b = np.asarray(a, float), np.asarray(b, float); t = np.linspace(0, 1, n); P = a + (b - a) * t[:, None]; P[:, 1] -= zwis * 4 * t * (1 - t); B.kloda(P, r, 5, GLADKA, tint, False); return P
def choragiew(B, x, y, z, L, h, n=9, faza=0.):
    P = [[A(x + L * u, y - v * h - .25 * math.sin(u * 5 + faza) * u, z + .55 * math.sin(u * 6 + faza) * u) for u in np.linspace(0, 1, n)] for v in np.linspace(0, 1, 4)]; B.plotno(P, 1.05)
def stozek(prof, n=12, rf=None, sr=(0, 0)):   # gladki obrys dla kamery
    b = Bryla(); b.obrot(prof, n, GLADKA, 1., sr, 1, rf=rf); return b.wynik()

def bruk(seed, tint, listwa=GLADKA):   # piec plaskich glazow drogi: obla krawedz, wierzch z faktury kamienia, obrys jak dawna plyta (3,3 x 2,7)
    B = Bryla(seed); r = B.r
    for x, z, q in ((-1.7, -1.1, 1.25), (1.0, -1.45, 1.35), (2.35, .55, 1.0), (.15, .95, 1.3), (-2.2, 1.1, 1.05)):
        n = 9; a = np.arange(n + 1) * tau / n; R = q * (1 + .16 * (r.random(n + 1) - .5) * 2); R[-1] = R[0]; h = .20 + .10 * r.random(); u, v, t = r.random() * LU, .32 + .36 * r.random(), np.asarray(tint, float) * (.86 + .28 * r.random())
        P = np.array([[A(x + math.sin(w) * p * k, y, z + math.cos(w) * p * k) for w, p in zip(a, R)] for k, y in ((0, h + .02), (.62, h + .01), (.88, h - .03), (1., h - .13), (1.04, -.5))])
        [B.siatka(P[i:i + 2], listwa, u + P[i:i + 2, :, 0], np.clip(v + (P[i:i + 2, :, 2] - z) / LV / 1.3, 0, 1), t * c, ('kier', UP) if i < 3 else A(x, -.2, z)) for i, c in ((0, 1.), (1, 1.), (2, .92), (3, .6))]
    return B
# ============================================================================================ NEMEA: chata na palach
def nemea():
    M, NF, Y0, RW, YT, WG = {}, 12, 3., 9.7, 12.6, 4.; rk = RW / math.cos(pi / NF); OK = [2, 3, 5, 7, 9, 10]; roz = [(tau * i / NF, tau * (i + .5) / NF) for i in range(NF)]
    L = Bryla(5)
    for i in OK: a = roz[i][0]; szyba(L, hor(a, RW - .30, 7.6), hor(a), 1.25, 1.35, hexc(0xffb64a) * 2)
    def korpus(B):
        # pale 7 j. nad ziemia, stezenia krzyzowe, dobytek pod podloga; dalsza czesc chaty liczona od Y0 i podniesiona o WG
        for i in range(10):
            a = tau * (i + .5) / 10; p, q = hor(a, 10.7), hor(a + tau / 10, 10.7); j = B.r.random(3) - .5; B.kloda([p + A(j[0], -4, j[1]), p + A(j[0] * .5, 2.4, j[1] * .5), p + UP * (Y0 + WG - .3)], [.78, .62, .54], 8, tint=.86); B.kloda([p + UP * (5.0 + .2 * j[2]), p + UP * (5.8 + .2 * j[2])], .70, 9, GLADKA, .85, False)
            if i != 9: B.kloda([p + UP * (.6 if i % 2 else 5.6), q + UP * (5.6 if i % 2 else .6)], .20, 6, tint=.8)
        for i in range(6): a = 1.2 + i * .78; c = hor(a, 7.4); B.garnek(c[0], 0, c[2], .8 + .3 * (i % 3), ((.75, .42, .28), (.8, .6, .4))[i % 2]) if i % 2 else (B.obrot([(1.15, 4.6), (1.3, 3.8), (.7, 2.9), (.01, 2.7)], 11, SCIANA, 1., (c[0], c[2]), 1, T=[0, .3, .7, .9]), B.kloda([c + UP * 4.5, c + UP * (Y0 + WG - .6)], .07, 4, GLADKA, .9, False))
        # drabina-schody: dziewiec stopni od progu tarasu do ziemi
        for i in range(9): f = i / 8.; B.kloda([A(-2.7, lerp(Y0 + WG - .2, .25, f), lerp(12.7, 17.3, f)), A(2.7, lerp(Y0 + WG - .2, .25, f) + .04, lerp(12.7, 17.3, f))], .33, 8, tint=.9 + .15 * (i % 2))
        for s in (-1, 1):
            B.kloda([A(s * 2.5, Y0 + WG - .4, 12.2), A(s * 2.5, -.9, 17.9)], .27, 7, tint=.85); B.kloda([A(s * 3.0, -.5, 17.3), A(s * 3.05, 4.0, 17.4)], [.26, .20], 7); B.kloda([A(s * 3.0, Y0 + WG - .4, 12.2), A(s * 3.0, Y0 + WG + 3.8, 12.2)], [.26, .2], 7); sznur(B, (s * 3.05, 3.8, 17.4), (s * 3.0, Y0 + WG + 3.6, 12.2), .5)
        i0 = len(B.V)
        B.obrot([(12.5, Y0), (12.5, Y0 - .55), (11.6, Y0 - .75)], 24, DREWNO, .95, T=[0, .2, .3]); B.obrot([(12.45, Y0 - .5), (.3, Y0 - .5)], 24, DESKI, .55, T=[0, 1], na=A(0, 90, 0)); P = 13
        for i in range(P): x = lerp(-11.6, 11.6, (i + .5) / P); z = math.sqrt(12.4 ** 2 - x * x); B.belka(A(x, Y0 + .02, -z), A(x, Y0 + .02, z), .84, .12, tint=.95 + .1 * (i % 2), obrot=UP)
        # porecz tarasu
        for i in range(3, 22): a = tau * i / 24; p = hor(a, 12.0); B.kloda([p + UP * Y0, p + UP * (Y0 + 2.5)], [.2, .16], 6)
        for h in (1.3, 2.4): B.kloda([hor(tau * i / 24, 12.0, Y0 + h + .06 * math.sin(i * 2.1)) for i in range(3, 22)], .13, 6)
        # sciany: cokol z desek, plecionka, pas malowany; slupy lekko odgiete
        for i in range(NF):
            a0, a1 = tau * (i - .5) / NF, tau * (i + .5) / NF; p, q, k = hor(a0, rk), hor(a1, rk), hor(tau * i / NF); W = 2 * RW * math.tan(pi / NF)
            if i == 0: B.sciana(p[[0, 2]], q[[0, 2]], Y0, YT, k, otw=(.5 - 2.05 / W, .5 + 2.05 / W, Y0, Y0 + 6.7), gl=.6); continue
            o = (.5 - 1.25 / W, .5 + 1.25 / W, 6.25, 8.95) if i in OK else None; B.sciana(p[[0, 2]], q[[0, 2]], Y0, YT, k, otw=o)
            e = k * .1; B.plat(p + e + UP * (Y0 + 2.1), q + e + UP * (Y0 + 2.1), q + e + UP * Y0, p + e + UP * Y0, DESKI, k, .92, (.02, .72)); B.belka(p + e + UP * (Y0 + 2.15), q + e + UP * (Y0 + 2.15), .16, .13, obrot=UP)
            e = k * .13; B.plat(p + e + UP * 11.0, q + e + UP * 11.0, q + e + UP * 9.75, p + e + UP * 9.75, PAS, k, 1.05, (0, 1), u0=i * 5.0, dl=5.)
            if i in OK: c = k * RW + UP * 7.6; rama(B, c, k, 1.25, 1.35, .17, .16); krata(B, c - k * .12, k, 1.25, 1.35, 3, 3, .07, .7)
        B.sciana((-2.4, RW - .62), (2.4, RW - .62), Y0, Y0 + 7, (0, 0, 1), GLADKA, .05); drzwi(B, RW - .5, Y0, 2.0, 6.6); rama(B, A(0, Y0 + 3.3, RW), (0, 0, 1), 2.05, 3.35, .30, .26, parapet=False)
        B.plat(A(-2.9, Y0 + 8.5, RW + .35), A(2.9, Y0 + 8.5, RW + .35), A(2.9, Y0 + 7.15, RW + .35), A(-2.9, Y0 + 7.15, RW + .35), PAS, (0, 0, 1), 1.1, dl=6.)
        for i in range(NF): a = tau * (i + .5) / NF; p = hor(a, rk); B.kloda([p + UP * (Y0 - .4), p * A(1.012, 1, 1.012) + UP * 7, p * A(1.05, 1, 1.05) + UP * (YT + .3)], [.50, .42, .38], 8); [B.kloda([p * A(1.02, 1, 1.02) + UP * h, p * A(1.02, 1, 1.02) + UP * (h + .55)], .55, 8, GLADKA, .9, False) for h in (4.9, 11.2)]
        for i in range(NF * 2): a = tau * (i + .25) / NF / 2 * 1.; B.kloda([hor(a, 9.4, YT + 1.0), hor(a, 15.1, 10.75)], [.17, .12], 5, tint=.75, konce=False)
        B.obrot([(15.0, 10.95), (9.0, 14.2)], 24, DESKI, .50, T=[0, 1], na=A(0, 90, 0)); return i0
    def czub(B, y, h=3.4):
        for i in range(5): a = tau * i / 5; B.kloda([hor(a, .35, y - 1.6), hor(a + .4, .22, y + .4), hor(a + .7, .95, y + h)], [.17, .14, .05], 5)
        for k in range(3): B.obrot([(.50, y + .55 - k * .42), (.72, y + .32 - k * .42), (.55, y + .08 - k * .42)], 10, GLADKA, 1., powt=1)
    pr0 = krzywa([(15.7, 10.5), (12.3, 13.4), (8.0, 18.2), (3.6, 24.0), (.5, 27.8)]); B = Bryla(11); i0 = korpus(B); B.pokrycie(obly(pr0), 72, 9, .55, postrz=.42); czub(B, 28.0); podnies(B, i0, WG); M['house'] = B
    # villa1: dwie strzechy, miedzy nimi przewiewna latarnia z malowanym pasem
    p1, p2 = krzywa([(15.7, 10.5), (12.4, 13.2), (8.9, 16.6), (5.7, 19.4)]), krzywa([(8.8, 20.4), (6.6, 22.6), (3.4, 27.0), (.4, 31.2)]); B = Bryla(12); i0 = korpus(B); B.pokrycie(obly(p1), 72, 6, .55, postrz=.42); B.pokrycie(obly(p2), 48, 6, .48, postrz=.42)
    B.obrot([(5.6, 23.2), (5.6, 20.9)], 20, SCIANA, .55, T=[.1, .9]); B.obrot([(5.75, 21.0), (5.75, 19.6)], 20, PAS, 1.05, T=[0, 1]); B.obrot([(8.4, 20.6), (5.0, 23.0)], 20, DESKI, .45, T=[0, 1], na=A(0, 90, 0))
    for i in range(10): a = tau * i / 10; B.kloda([hor(a, 5.95, 19.0), hor(a, 6.05, 23.0)], .24, 7)
    czub(B, 31.4, 3.); podnies(B, i0, WG); M['villa1'] = B
    # villa2: dom zgromadzen, siodlo z wygietą kalenica i malowanym szczytem nad wejsciem
    B = Bryla(13); i0 = korpus(B); zk = 14.2; kal = lambda z: 27.5 + 7.5 * (abs(z) / zk) ** 2.1
    def pol(s):
        def S(u, t): z = lerp(-1, 1, u); z0 = z * lerp(12.4, zk + 1.2, t); m = min(t, 0); t = max(t, 0); q = t ** .80; return A(s * (13.9 * (1 - q) * (1 - .10 * abs(z) ** 3) + .22 - m * 13), lerp(10.7 + .5 * z * z, kal(z0), t ** 1.22) + m * 13, z0)
        return S
    for s in (-1, 1): B.pokrycie(pol(s), 34, 10, .55, postrz=.42, zamk=False, na=A(-s * 4, 6, 0))
    for e in (-1, 1):
        ts = np.linspace(.0, .97, 12); q = lambda s, t, o: pol(s)(.5 + e * .5 * o, t); P = [[lerp(q(-1, t, .84), q(1, t, .84), u) for u in np.linspace(0, 1, 5)] for t in ts[::-1]]; P = np.array(P); Y = P[..., 1]
        for j in range(11): B.siatka(P[j:j + 2], PAS if j % 3 == 1 else SCIANA, (P[j:j + 2, :, 0] + 20), [[.02] * 5, [.98] * 5], 1.0 if j % 3 == 1 else .9, ('kier', (0, 0, e)))
        for s in (-1, 1): B.kloda([q(s, t, 1.02) + A(0, .15, 0) for t in np.linspace(0, 1.0, 10)], .30, 7, tint=1.1)
        t = kal(zk) ; B.kloda([A(0, t - 1.6, e * (zk - .6)), A(0, t + .9, e * (zk + 1.4)), A(0, t + 3.8, e * (zk + 2.0))], [.42, .34, .08], 7, tint=1.1)
    B.kloda([A(0, kal(z) + .35, z) for z in np.linspace(-zk - .6, zk + .6, 15)], .42, 8, tint=1.05)
    for z in np.linspace(-11, 11, 8): [B.kloda([A(-s * .9, kal(z) + 1.5, z), A(s * 1.5, kal(z) - 1.3, z)], .16, 5) for s in (-1, 1)]
    B.plat(A(-10, 11.0, 11), A(10, 11.0, 11), A(10, 11.0, -11), A(-10, 11.0, -11), DESKI, (0, -1, 0), .4); podnies(B, i0, WG); M['villa2'] = B
    # ozdoby
    R = Bryla(21)
    for s in (-1, 1): R.kloda([A(s * 4.7, -.8, 17.4), A(s * 4.6, 5, 17.5), A(s * 4.75, 10.4, 17.3)], [.34, .28, .24], 7)
    R.kloda([A(-5.4, 9.9, 17.4), A(5.4, 9.9, 17.4)], .2, 6); R.plotno([[A(x, lerp(11.4, 9.9, v) - .9 * math.sin(pi * v) * (1 - .3 * math.cos(x)), lerp(13.6, 18.2, v)) for x in np.linspace(-5.0, 5.0, 11)] for v in np.linspace(0, 1, 6)], 1.05, dl=18.); R.plotno([[A(x, 9.7 - v * (1.1 + .35 * math.sin(x * 2.2)), 18.25) for x in np.linspace(-5, 5, 21)] for v in (0, .5, 1)], 1., PAS, dl=12.)
    for i in range(5): x = -4 + i * 2; R.obrot([(.05, 8.3), (.32, 8.0), (.38, 7.6), (.2, 7.2)], 8, GLADKA, hexc(0xe9b455) * 1.6, (x, 17.4), 1); R.kloda([A(x, 9.8, 17.4), A(x, 8.2, 17.4)], .05, 4, konce=False)
    podnies(R, 0, WG); [R.kloda([A(s * 4.7, -.9, 17.5), A(s * 4.7, WG, 17.4)], [.40, .34], 7) for s in (-1, 1)]; M['roof0'] = R; R = Bryla(22)
    for s in (-1, 1): R.obrot([(1.05, 27.2), (1.35, 26.9), (1.2, 26.2), (1.0, 25.9), (1.15, 22), (1.5, 18), (1.75, 13.5)], 14, GLADKA, hexc(0xc07a4a) * 1.7, (s * 6, 0), 1); R.obrot([(.01, 26.6), (1.0, 27.1)], 14, GLADKA, .06, (s * 6, 0), 1, na=A(s * 6, -9, 0)); R.obrot([(1.28, 24.8), (1.28, 23.9)], 14, PAS, 1.1, (s * 6, 0), 1, T=[0, 1])
    podnies(R, 0, WG); M['roof1'] = R; R = Bryla(23); R.kloda([A(0, 26, 0), A(.1, 34, 0), A(0, 43, 0)], [.34, .28, .16], 8); choragiew(R, .2, 42, 0, 6.2, 3.6)
    for i in range(3): R.obrot([(.05, 44.6 - i * .2), (.55 - i * .1, 43.6 - i * 1.0), (.1, 42.9 - i * 1.0)], 10, GLADKA, hexc((0xe9b455, 0x148b83, 0xb8452c)[i]) * 1.7, powt=1)
    podnies(R, 0, WG); M['roof2'] = R; podnies(L, 0, WG); M['lights'] = L; Mo, Ko = osada_nemei(); M.update(Mo)
    # wieza: pien olbrzyma opleciony schodami, trzy tarasy pod strzecha
    B = Bryla(31); f = lambda a: 1 + .10 * math.sin(3 * a + .4) + .06 * math.sin(7 * a)
    B.pien([(lerp(8.2, 4.6, (i / 16.) ** .7), i * 3.6 - 3) for i in range(17)], 14, f, tint=.95)
    for i in range(9): a = tau * i / 9 + .2; B.kloda([hor(a, 5.5, 13), hor(a + .05, 7.6, 5), hor(a + .12, 10.4, .6), hor(a + .16, 13.2, -2.5)], [.6, 1.25, 1.1, .5], 8, DREWNO, .8)
    for i in range(46): a = .3 + i * .33; y = 1.2 + i * .98; r = lerp(8.4, 5.6, min(1, y / 40)); B.belka(hor(a, r - 1.4, y), hor(a, r + 2.0, y), .62, .14, obrot=UP)
    B.kloda([hor(.3 + i * .33, lerp(8.4, 5.6, min(1, (1.2 + i * .98) / 40)) + 1.9, 1.2 + i * .98 + 2.3) for i in range(46)], .12, 5)
    for y, r, h in ((24, 13.0, 8), (38, 11.0, 7.4), (52, 9.0, 0)):
        B.obrot([(r, y), (r, y - .5), (3, y - .6)], 20, DESKI, .7, T=[0, .15, 1]); B.obrot([(3., y + .01), (r, y + .01)], 20, DESKI, .95, T=[0, 1], na=A(0, -90, 0))
        for i in range(10): a = tau * i / 10; B.kloda([hor(a, 4.5, y - 5.5), hor(a, r - .6, y - .5)], .26, 6, tint=.85); B.kloda([hor(a, r - .4, y), hor(a, r - .4, y + 2.6)], .16, 6)
        B.kloda([hor(tau * i / 20, r - .4, y + 2.5) for i in range(21)], .14, 6); B.obrot([(r - .3, y + 1.7), (r - .3, y + .5)], 20, PAS, 1.05, T=[0, 1])
        if h: B.pokrycie(obly(krzywa([(r + 1.6, y + h - 1), (r - 1.4, y + h + 1.6), (4.6, y + h + 4.6)])), 48, 4, .45, postrz=.42)
    for i in range(8): a = tau * i / 8; B.kloda([hor(a, 7.4, 52), hor(a, 7.2, 59.4)], .3, 7)
    B.obrot([(9.6, 58.4), (3, 62.2)], 20, DESKI, .5, T=[0, 1], na=A(0, 90, 0)); B.pokrycie(obly(krzywa([(10.6, 57.4), (8, 60), (4.2, 65), (.4, 70.4)])), 54, 7, .5, postrz=.42); czub(B, 70.6, 4); M['tower'] = B
    K = {}; w = [(9.9, 12.5), (12.6, 3.2), (12.6, 2.0), (11.0, 2.0), (11.0, -5)]; K['house'] = stozek([(.1, 30), (3.9, 24.2), (8.4, 18.4), (12.8, 13.6), (16.1, 10.3)] + w); K['villa1'] = stozek([(.1, 32), (3.8, 27.2), (9.2, 20.2), (9.3, 16.8), (16.1, 10.3)] + w)
    b = Bryla(); g = np.array([[-16.1, 10.3], [-6, 19], [-.8, 27], [0, 28.4], [.8, 27], [6, 19], [16.1, 10.3]]); P = [[A(x * (1 if y < 26 else 1), y + (7.5 if y > 26 else (1.5 if y > 15 else 0)) * (abs(z) / 15.4) ** 2, z) for x, y in g] for z in (-15.4, -7, 0, 7, 15.4)]; b.siatka(P, 7, 0., 0., 1., A(0, 0, 0)); b.siatka([P[0], [A(x, 10.3, -15.4) for x, y in g]], 7, 0., 0., 1., ('kier', (0, 0, -1))); b.siatka([P[-1], [A(x, 10.3, 15.4) for x, y in g]], 7, 0., 0., 1., ('kier', (0, 0, 1))); b.obrot(w, 12, 7, 1.); K['villa2'] = b.wynik()
    for k in K: K[k][0][:, 1] += WG
    K.update(Ko)
    K['tower'] = stozek([(.1, 72), (11, 57), (9.2, 52), (6, 46), (13, 44), (11, 38), (6, 33), (15, 31), (13, 24), (7, 18), (11, 0)]); return M, K

# ============================================================================================ SARGA: obla glina, belki, wieze wiatrowe, glazura
def sarga():
    M = {}; G1 = 1.; naroz = lambda hx, hz, r, k=5: [(sx * (hx - r) + r * math.cos(q), sz * (hz - r) + r * math.sin(q)) for sx, sz, q0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for q in np.linspace(q0, q0 + pi / 2, k)]
    def skrzynia(B, hx, hz, pas, r=1.4, sr=(0, 0), listwa=SCIANA, tint=1., okna=(), fal=.10, skok=2.4):
        """obla bryla z gliny: pas [(y, poszerzenie)] od gory; okna = [(strona, x, y, w, h)] zostaja jako wnęki naklejone na sciane"""
        o = np.array(naroz(hx, hz, r)); o = np.concatenate([o, o[:1]]); g = [o[0]]
        for a, b in zip(o[:-1], o[1:]): d = np.linalg.norm(b - a); m = max(1, int(round(d / skok))); g += [a + (b - a) * (i + 1) / m for i in range(m)]
        g = np.array(g); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(g, axis=0), axis=1))]); L *= max(1, round(L[-1] / LU)) * LU / L[-1]; n = nrm(np.stack([g[:, 0] / hx ** 4 * np.abs(g[:, 0]) ** 2, g[:, 1] / hz ** 4 * np.abs(g[:, 1]) ** 2], -1)); f = B.r.random(3) * 6; u0 = B.r.random() * LU
        R = lambda y, p: np.stack([sr[0] + g[:, 0] + n[:, 0] * (p + fal * np.sin(L * .55 + y * .8 + f[0])), np.full(len(g), y) + 0 * L, sr[1] + g[:, 1] + n[:, 1] * (p + fal * np.sin(L * .47 - y * .6 + f[1]))], -1); y = pas[0][0]; ys = [q[0] for q in pas][::-1]; ps = [q[1] for q in pas][::-1]
        while y > pas[-1][0] + 1e-6:
            b0 = math.floor((y - 1e-6) / 3.) * 3.; q = max(b0, pas[-1][0]); w = sorted({y, q, *[v for v in ys if q < v < y]}, reverse=True); B.siatka([R(v, float(np.interp(v, ys, ps))) for v in w], listwa, (u0 + L)[None], np.array([[1 - (v - b0) / 3.] for v in w]), tint, A(sr[0], (y + q) / 2, sr[1])); y = q
        return R, g
    def wieczko(B, R, y, p, listwa=SCIANA, tint=.95): P = R(y, p); c = P[:-1].mean(0); B.siatka([P, P * .5 + c * .5, P * 0 + c], listwa, P[:, 0][None] * np.array([[1.], [.5], [0]]) + 20, [[.02], [.5], [.98]], tint, ('kier', UP))
    def toron(B, x, y, z, k, dl=1.5, r=.26): k = nrm(np.asarray(k, float)); p = A(x, y, z); B.kloda([p - k * .4, p + k * dl], [r, r * .9], 7, tint=1. + .15 * B.r.random())
    HX, HZ, YT, NR = 10., 9., 13.4, 3.4;   # NR: obly naroznik; ostry wystawal 3 j. poza kolo zderzen (11,86) i wchodzil w uliczke
    OK = [(0, -5.3, 7.2), (0, 5.3, 7.2), (1, -4.4, 7.6), (1, 4.0, 7.6), (3, -4.0, 7.6), (3, 4.4, 7.6), (2, -5, 7.6), (2, 5, 7.6)]; ob = {0: ((0, 0, 1), HZ), 1: ((1, 0, 0), HX), 2: ((0, 0, -1), HZ), 3: ((-1, 0, 0), HX)}
    def pkt(s, x, y, d=0.): k = A(*ob[s][0]); b = np.cross(UP, k); return k * (ob[s][1] + d) + b * x + UP * y, k
    L = Bryla(5)
    for s, x, y in OK: c, k = pkt(s, x, y, .34); szyba(L, c, k, .82, 1.45, hexc(0xffaf3c) * 2)
    def korpus(B, taras=True):
        skrzynia(B, 11.1, 10.1, [(1.9, -.35), (1.4, 0), (-3, .35)], 4.2, listwa=KAMIEN); R, _ = skrzynia(B, HX, HZ, [(YT + 1.6, -.25), (YT + 1.25, .12), (YT + .5, .1), (YT, -.05), (8, .08), (4, .28), (1.6, .75), (1.0, .95)], NR, fal=.13); W, _ = skrzynia(B, HX - .8, HZ - .8, [(YT + 1.6, .32), (YT + .55, .1)], NR - .7, fal=0., tint=.8); wieczko(B, R, YT + .55, -.6)
        for i in range(9): x = lerp(-6.4, 6.4, i / 8); toron(B, x, 11.7, HZ, (0, 0, 1)); toron(B, x, 11.7, -HZ, (0, 0, -1))
        for i in range(7): z = lerp(-5.4, 5.4, i / 6); toron(B, HX, 11.7, z, (1, 0, 0)); toron(B, -HX, 11.7, z, (-1, 0, 0))
        for sx in (-1, 1):
            for sz in (-1, 1): B.rzedami([(.05, YT + 4.0), (.45, YT + 3.2), (.75, YT + 2.2), (1.0, YT + 1.2), (1.1, 8), (1.5, 3), (2.0, 1)], 12, SCIANA, 1.03, (sx * (HX - 1.7), sz * (HZ - 1.7)), 1)
        for s, x, y in OK:
            c, k = pkt(s, x, y); b = np.cross(UP, k)
            for t in (-1, 1): B.belka(c + b * t * 1.05 - UP * 1.6 + k * .32, c + b * t * 1.05 + UP * 1.6 + k * .32, .2, .34, SCIANA, 1.06, obrot=k)
            B.belka(c - b * 1.5 + UP * 1.75 + k * .4, c + b * 1.5 + UP * 1.75 + k * .4, .42, .2, obrot=UP); B.belka(c - b * 1.4 - UP * 1.7 + k * .45, c + b * 1.4 - UP * 1.7 + k * .45, .5, .16, KAMIEN, obrot=UP); krata(B, c + k * .42, k, .84, 1.45, 4, 5, .055, .9)
        z = HZ + 1.15; w, h = 2.0, 6.4; t = np.linspace(0, pi, 11); l = np.array([[-w, 1.4]] + [[-w * math.cos(q), 1.4 + h - w + w * math.sin(q)] for q in t] + [[w, 1.4]]); l2 = np.array([[-w - .95, 1.4]] + [[-(w + .95) * math.cos(q), 1.4 + h - w + (w + .95) * math.sin(q)] for q in t] + [[w + .95, 1.4]]); D = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(l2, axis=0), axis=1))]); D *= 16. / D[-1]
        f = lambda q, zz: [A(x, y, zz) for x, y in q]; B.siatka([f(l2, z + .3), f(l, z + .3)], PAS, D[None], [[0], [1]], 1.1, ('kier', (0, 0, 1))); B.siatka([f(l2, z - 1.4), f(l2, z + .3)], SCIANA, D[None], [[0], [.35]], 1.05, A(0, 4, z - .3)); B.siatka([f(l, z + .3), f(l, z - .25)], SCIANA, D[None], [[0], [.2]], .6, None); B.siatka([f(l, z + .3)[::-1], f(l, z - .25)[::-1]], SCIANA, D[None], [[0], [.2]], .6, None)
        B.plat(A(-w - .3, 8.2, z - .22), A(w + .3, 8.2, z - .22), A(w + .3, 1.3, z - .22), A(-w - .3, 1.3, z - .22), GLADKA, (0, 0, 1), .05); drzwi(B, z - .1, 1.4, w, h, 1., True)
        for i in range(3): B.belka(A(-3.3 + i * .15, 1.15 - i * .5, 11.2 + i * 1.3), A(3.3 - i * .15, 1.15 - i * .5, 11.2 + i * 1.3), 1.0, .32, KAMIEN, 1.05, obrot=UP)
        for x, zz, r in ((-5.6, 11.3, .9), (-7.3, 11.0, .65), (5.4, 11.5, .75)): B.garnek(x, 0.05, zz, r, hexc((0xb4623a, 0x2c8f8f, 0xc98a4a)[int(r * 10) % 3]) * 1.8)
    def markiza(B, z1=13.3, w=4.6, y0=12.5, y1=11.1):   # plotno nad schodami, w obrebie kola zderzen: nizsze i dluzsze zamykalo kamere w waskiej uliczce
        for s in (-1, 1): B.kloda([A(s * w, -1, z1), A(s * w, y1, z1)], [.27, .22], 7)
        B.kloda([A(-w - .6, y1, z1), A(w + .6, y1, z1)], .18, 6); B.plotno([[A(x, lerp(y0, y1 + .2, v) - .6 * math.sin(pi * v) + .10 * math.sin(x * 2), lerp(HZ + .6, z1 + .3, v)) for x in np.linspace(-w - .4, w + .4, 13)] for v in np.linspace(0, 1, 6)], 1.05, dl=12.); B.plotno([[A(x, y1 + .1 - v * (.8 + .3 * abs(math.sin(x * 1.9))), z1 + .35) for x in np.linspace(-w - .4, w + .4, 25)] for v in (0, 1)], 1., dl=12., T=(.55, 1))
    def izba(B, hx, hz, y1, sr): R, _ = skrzynia(B, hx, hz, [(y1 + .9, -.2), (y1 + .6, .12), (y1, 0), (YT + .3, .2)], 1.2, sr); wieczko(B, R, y1 + .35, -.5); [toron(B, sr[0] + lerp(-hx + 1, hx - 1, i / 4), y1 - .9, sr[1] + hz, (0, 0, 1), 1.1, .2) for i in range(5)]; k = A(0, 0, 1); c = A(sr[0], (YT + y1) / 2 + .4, sr[1] + hz + .05); B.plat(c + A(-.9, 1.5, 0), c + A(.9, 1.5, 0), c + A(.9, -1.5, 0), c + A(-.9, -1.5, 0), GLADKA, k, .06); rama(B, c, k, .9, 1.5, .2, .2); krata(B, c + k * .1, k, .9, 1.5, 3, 4, .06)
    def kopula(B, x, z, y, r, wys, n=48, rz=8, zebra=0): S0 = krzywa([(r, y), (r * 1.03, y + wys * .22), (r * .84, y + wys * .58), (r * .44, y + wys * .88), (.12, y + wys * 1.06)]); B.pokrycie(obly(S0, None if not zebra else (lambda a: 1 + .035 * math.cos(zebra * a)), (x, z)), n, rz, .16, zaklad=.25, na=A(x, y - 6, z)); B.obrot([(r + .1, y + .55), (r + .35, y + .35), (r + .35, y - .5), (r + .05, y - .8)], n // 2, PAS, 1.08, (x, z), T=[0, .1, .9, 1]); B.obrot([(.04, y + wys * 1.06 + 2.6), (.12, y + wys * 1.06 + 1.6), (.5, y + wys * 1.06 + 1.1), (.14, y + wys * 1.06 + .6), (.62, y + wys * 1.06 - .1)], 10, GLADKA, hexc(0xe0a83c) * 1.9, (x, z), 1)
    B = Bryla(41); korpus(B); markiza(B); izba(B, 5.6, 5.4, 19.0, (-3.2, -2.4)); kopula(B, -3.2, -2.4, 19.6, 4.7, 4.6); M['house'] = B
    def badgir(B, x, z, y1, h=2.3):
        R, _ = skrzynia(B, h, h, [(y1, .3), (y1 - .8, .3), (y1 - 1.2, 0), (y1 - 7.4, 0), (y1 - 7.9, .28), (y1 - 8.6, 0), (YT, .25)], .7, (x, z), fal=.04); wieczko(B, R, y1, .3)
        for k in ((0, 0, 1), (0, 0, -1), (1, 0, 0), (-1, 0, 0)):
            k = A(*k); b = np.cross(UP, k)
            for i in range(3): c = A(x, y1 - 4.3, z) + b * (i - 1) * 1.25 + k * (h + .03); B.plat(c - b * .42 + UP * 2.6, c + b * .42 + UP * 2.6, c + b * .42 - UP * 2.6, c - b * .42 - UP * 2.6, GLADKA, k, .06)
            for i in range(4): c = A(x, y1 - 4.3, z) + b * (i - 1.5) * 1.25 + k * (h + .08); B.belka(c - UP * 2.8, c + UP * 2.8, .15, .15, SCIANA, 1.08, obrot=k)
            for i in range(2): toron(B, *(A(x, y1 - 8.25, z) + b * (i * 2 - 1) * 1.2 + k * h), k, 1.2, .18)
            c = A(x, y1 + .02, z) + k * (h + .2)
    B = Bryla(42); korpus(B); markiza(B, 13.0, 3.6); izba(B, 4.2, 4.6, 18.2, (0, -3)); badgir(B, -6.4, -3, 27.6); badgir(B, 6.4, -3.4, 25.2); M['villa1'] = B
    B = Bryla(43); korpus(B); markiza(B); B.obrot([(8.2, 18.6), (8.2, 16.4), (8.4, YT + .3)], 32, SCIANA, 1., (0, -.6), T=[0, .5, .97])
    for i in range(12): a = tau * i / 12; c = hor(a, 8.24, 16.6) + A(0, 0, -.6); k = hor(a); b = np.cross(UP, k); B.plat(c - b * .55 + UP * 1.2, c + b * .55 + UP * 1.2, c + b * .55 - UP * 1.2, c - b * .55 - UP * 1.2, GLADKA, k, .07); rama(B, c, k, .55, 1.2, .15, .14, parapet=False)
    kopula(B, 0, -.6, 18.9, 7.7, 8.2, 64, 11, 16); M['villa2'] = B
    R = Bryla(51)   # plocienna oslona tarasu, dywan na attyce
    for x, z in ((3.2, -6.5), (8.4, -6.5), (3.2, 6.2), (8.4, 6.2)): R.kloda([A(x, YT, z), A(x, 19.4, z)], [.2, .16], 6)
    R.plotno([[A(x, 19.4 - 1.1 * math.sin(pi * (x - 3.2) / 5.2) - .8 * math.sin(pi * v), lerp(-6.8, 6.5, v)) for x in np.linspace(3.0, 8.6, 8)] for v in np.linspace(0, 1, 9)], 1.05, dl=6.)
    for x, w in ((6.8, 1.5), (-7.4, 1.2)): R.plotno([[A(x + u, y, zz) for u in np.linspace(-w, w, 5)] for y, zz in ((15.2, 8.2), (15.25, 9.4), (13.0, 9.75), (10.4, 9.75))], 1., PAS, dl=6.)
    R.garnek(5.8, YT + .55, 2, .8, hexc(0x2c8f8f) * 1.8); R.garnek(4.3, YT + .55, 3.2, .55, hexc(0xc98a4a) * 1.8); M['roof0'] = R
    R = Bryla(52); P = sznur(R, (-6.4, 24.6, -.6), (6.4, 22.6, -1.0), 3.2, 16)
    for i in range(1, 15): p = P[i]; R.plotno([[p + A(-.36, 0, 0), p + A(.36, 0, 0)], [p + A(-.02, -1.5, .15 * (-1) ** i), p + A(.02, -1.5, .15 * (-1) ** i)]], (hexc(0xc23a26), hexc(0xf0c060), hexc(0x1b8f92))[i % 3] * 1.9, GLADKA, dl=1.)
    for x in (-3, 3): R.plotno([[A(x + u, y, zz) for u in np.linspace(-1.2, 1.2, 5)] for y, zz in ((15.2, 8.2), (15.25, 9.4), (13.0, 9.75), (11.2, 9.75))], 1., PAS, dl=6.)
    M['roof1'] = R; R = Bryla(53); R.kloda([A(0, 27, -.6), A(0, 37.5, -.6)], [.26, .14], 7); choragiew(R, .15, 36.8, -.6, 6, 3.2, faza=1); R.obrot([(.05, 39.2), (.5, 38.2), (.1, 37.4)], 10, GLADKA, hexc(0xe0a83c) * 1.9, (0, -.6), 1); M['roof2'] = R; M['lights'] = L
    M['paver'] = bruk(54, hexc(0xd29a68) * 1.5)
    # wieza: wiatrak i latarnia pod kopula (skrzydla sa osobno: os w y=36, z=+11)
    B = Bryla(61); y = 46.; skr = lambda v: lerp(10.4, 6.6, (max(v, 0) / 46) ** .8); ys = [46 - 3 * i for i in range(17)]
    B.rzedami([(skr(a), a) for a in ys], 32, SCIANA, 1., powt=4); B.rzedami([(10.7, 5), (11.0, 2), (11.2, -3)], 32, KAMIEN, 1., powt=5)
    for v in (15., 30.): B.obrot([(skr(v) + .06, v + 1.1), (skr(v) + .08, v - 1.1)], 32, PAS, 1.05, T=[0, 1], powt=4); [toron(B, *hor(tau * i / 16, skr(v) - .1, v + 2.2), hor(tau * i / 16), 1.6, .27) for i in range(16)]
    for i, v in enumerate((9, 22, 27, 41)):
        a = 1.3 * i + .8; k = hor(a); c = hor(a, skr(v) + .05, v); b = np.cross(UP, k); B.plat(c - b * .8 + UP * 1.6, c + b * .8 + UP * 1.6, c + b * .8 - UP * 1.6, c - b * .8 - UP * 1.6, GLADKA, k, .07); rama(B, c, k, .8, 1.6, .24, .25)
    B.kloda([A(0, 36, 5.5), A(0, 36, 11.4)], [.95, .8], 10); B.belka(A(0, 32.8, 6.6), A(0, 34.9, 9.8), .4); B.obrot([(9.4, 46.4), (9.5, 45.7), (6.7, 43.4)], 32, SCIANA, 1.03, T=[0, .3, 1]); B.obrot([(.1, 46.4), (9.4, 46.4)], 32, SCIANA, .95, T=[0, 1], na=A(0, -90, 0)); B.obrot([(8.9, 48.4), (9.0, 46.4)], 32, PAS, 1.05, T=[0, 1]); B.obrot([(9.0, 46.4), (8.7, 48.4), (8.9, 48.4)], 32, SCIANA, .8, T=[0, .6, .7], na=None)
    for i in range(8): a = tau * (i + .5) / 8; B.obrot([(.75, 54.6), (.5, 53.8), (.5, 48), (.75, 46.4)], 10, SCIANA, 1.05, tuple(hor(a, 7.2)[[0, 2]]), 1, T=[0, .1, .9, 1])
    B.obrot([(8.3, 54.4), (5, 55.4), (.1, 55.6)], 32, SCIANA, .5, T=[0, .5, 1], na=A(0, 90, 0)); kopula(B, 0, 0, 55.4, 8.0, 8.6, 64, 11, 16); M['tower'] = B
    # latarnia: gliniany slup z pasem wzoru, na nim azurowa glowica pod kopulka; plomien wisi w srodku
    B = Bryla(84); B.obrot([(.30, 7.1), (.40, 5.2), (.56, 2.0), (.80, .5), (.95, -1.2)], 16, SCIANA, 1.02, powt=1); B.obrot([(.50, 3.9), (.56, 3.0)], 16, PAS, 1.05, T=[0, 1], powt=1); B.obrot([(1.05, 7.75), (1.18, 7.45), (.75, 7.05), (.30, 6.9)], 16, SCIANA, 1.05, powt=1); B.obrot([(.1, 7.75), (1.05, 7.75)], 16, SCIANA, .8, na=A(0, -90, 0))
    for i in range(8): a = tau * i / 8; B.kloda([hor(a, 1.0, 7.7), hor(a, 1.30, 8.7), hor(a, 1.24, 9.6), hor(a, .98, 10.35)], [.13, .11, .11, .13], 6, SCIANA, 1.0); B.kloda([hor(a, 1.31, 8.75), hor(a + tau / 16, 1.22, 9.25), hor(a + tau / 8, 1.27, 9.7)], .07, 5, SCIANA, .95, False); B.kloda([hor(a + tau / 8, 1.31, 8.75), hor(a + tau / 16, 1.22, 9.25), hor(a, 1.27, 9.7)], .07, 5, SCIANA, .95, False)
    B.obrot([(.75, 10.1), (1.32, 10.3), (1.36, 10.55)], 16, SCIANA, .62, na=A(0, 90, 0)); kopula(B, 0, 0, 10.5, 1.3, 1.5, 24, 5, 8); M['lamp'] = B
    B = Bryla(85); B.obrot([(.05, 10.1), (.42, 9.7), (.70, 8.9), (.62, 8.2), (.05, 7.85)], 12, GLADKA, hexc(0xffb347) * 1.45, powt=1); M['flame'] = B
    K = {}
    def kub(c): b = Bryla(); [b.siatka([[A(x - hx, y1, z - hz), A(x + hx, y1, z - hz), A(x + hx, y1, z + hz), A(x - hx, y1, z + hz), A(x - hx, y1, z - hz)], [A(x - hx, y0, z - hz), A(x + hx, y0, z - hz), A(x + hx, y0, z + hz), A(x - hx, y0, z + hz), A(x - hx, y0, z - hz)]], 7, 0., 0., 1., A(x, (y0 + y1) / 2, z)) or b.plat(A(x - hx, y1, z - hz), A(x + hx, y1, z - hz), A(x + hx, y1, z + hz), A(x - hx, y1, z + hz), 7, UP) for x, z, hx, hz, y0, y1 in c]; return b
    def dol(b=None): b = b or Bryla(); o = naroz(10.7, 9.7, 3.7, 4); o.append(o[0]); b.siatka([[A(x, y, z) for x, z in o] for y in (15.2, -1)], 7, 0., 0., 1., A(0, 7, 0)); b.siatka([[A(x, 15.2, z) for x, z in o], [A(0, 15.2, 0)] * len(o)], 7, 0., 0., 1., UP); return b
    mark = lambda b, w, z1: b.plat(A(-w, 12.7, 9.4), A(w, 12.7, 9.4), A(w, 11.0, z1), A(-w, 11.0, z1), 7, UP) or b.plat(A(-w, 12.6, 9.4), A(w, 12.6, 9.4), A(w, 10.9, z1), A(-w, 10.9, z1), 7, -UP)
    b = kub([(-3.2, -2.4, 6, 5.8, 14, 20)]); mark(b, 5, 13.7); dol(b); b.obrot([(.1, 27), (3.4, 23.5), (5.1, 19.6)], 12, 7, 1., (-3.2, -2.4)); K['house'] = b.wynik(); b = kub([(0, -3, 4.6, 5, 14, 19.2), (-6.4, -3, 2.7, 2.7, 14, 27.7), (6.4, -3.4, 2.7, 2.7, 14, 25.3)]); dol(b); mark(b, 4, 13.4); K['villa1'] = b.wynik(); b = dol(); mark(b, 5, 13.7); b.obrot([(.1, 29), (5, 26), (8.2, 21), (8.6, 14)], 14, 7, 1., (0, -.6)); K['villa2'] = b.wynik()
    K['tower'] = stozek([(.1, 66), (7, 61), (8.6, 55), (9.6, 48), (9.6, 45.6), (6.9, 43), (9, 20), (11, 0)]); return M, K

# ============================================================================================ VELIN: kamien, ciemne deski, strome dachy z gontu
def velin():
    M, YP, YT, RW = {}, 3.2, 12.8, 9.9; rk = RW / math.cos(pi / 8); L = Bryla(5); OK = range(1, 8)
    for i in OK: a = tau * i / 8; szyba(L, hor(a, RW - .30, 8.2), hor(a), 1.15, 1.55, hexc(0xffb64a) * 2)
    def korpus(B):
        q = krzywa([(11.2, YP), (11.45, 1.4), (11.7, -3)], 3)
        B.rzedami(q, 48, KAMIEN, 1., rf=sciany8, powt=6, rz=3.2)
        B.obrot([(9, YP + .02), (11.3, YP)], 48, KAMIEN, .95, T=[0, .8], rf=sciany8, na=A(0, -90, 0))
        for i in range(8):
            a = tau * i / 8; p, r, k = hor(a - pi / 8, rk), hor(a + pi / 8, rk), hor(a); W = 2 * RW * math.tan(pi / 8); b = np.cross(UP, k)
            o = (.5 - 1.15 / W, .5 + 1.15 / W, 6.65, 9.75) if i else (.5 - 2. / W, .5 + 2. / W, YP, YP + 6.4); B.sciana(p[[0, 2]], r[[0, 2]], YP, YT, k, otw=o, gl=.55 if i == 0 else .45, rzad=4.8)
            for y, w, h in ((YP + .3, .30, .34), (6.0 if i else None, .16, .18), (10.5 if i else None, .16, .18), (YT - .35, .28, .34)):
                if y: B.belka(p + k * .12 + UP * y, r + k * .12 + UP * y, w, h, obrot=UP)
            e = k * .16; B.plat(p + e + UP * 12.15, r + e + UP * 12.15, r + e + UP * 10.75, p + e + UP * 10.75, PAS, k, 1.05, u0=i * 8.4, dl=8.4)
            if i:
                c = k * RW + UP * 8.2; rama(B, c, k, 1.15, 1.55, .19, .2); krata(B, c - k * .1, k, 1.15, 1.55, 3, 4, .07, .7)
                for s in (-1, 1): m = c + b * s * 2.28 + k * .16; B.plat(m - b * .74 + UP * 1.6, m + b * .74 + UP * 1.6, m + b * .74 - UP * 1.6, m - b * .74 - UP * 1.6, DESKI, k, hexc(0x9fd0d2) * 1.5); [B.belka(m - b * .74 + UP * y + k * .06, m + b * .74 + UP * y + k * .06, .07, .13, obrot=UP) for y in (-1.1, 1.1)]
                for s in (-1, 1): B.belka(k * (RW + .05) + b * s * 3.6 + UP * 3.6, k * (RW + .05) + b * s * .2 + UP * 5.9, .15, .13, obrot=k)
        for i in range(8): p = hor(tau * (i + .5) / 8, rk + .1); B.kloda([p + UP * YP, p + UP * (YT + .3)], [.62, .54], 10); [B.obrot([(.66, y + .5), (.86, y + .25), (.66, y)], 10, GLADKA, hexc(0x8fc4c4) * 1.5, tuple(p[[0, 2]]), 1) for y in (4.3, 11.1)]
        # wejscie: kamienne schody, ganek z daszkiem i skrzyzowanymi smokami
        for i in range(4): B.belka(A(-3.7 - i * .18, YP - .42 - i * .82, 11.3 + i * 1.15), A(3.7 + i * .18, YP - .42 - i * .82, 11.3 + i * 1.15), .85, .42, KAMIEN, 1.05, obrot=UP)
        B.sciana((-2.4, RW - .6), (2.4, RW - .6), YP, YP + 7, (0, 0, 1), GLADKA, .05); drzwi(B, RW - .45, YP, 1.95, 6.3); rama(B, A(0, YP + 3.2, RW), (0, 0, 1), 2., 3.2, .32, .3, parapet=False); zf = 13.6
        for s in (-1, 1): p = A(s * 3.3, 0, zf); B.kloda([p + UP * 1.2, p + UP * 10.0], [.42, .36], 9); B.obrot([(.5, 9.0), (.72, 8.7), (.5, 8.4)], 10, GLADKA, hexc(0x8fc4c4) * 1.5, (s * 3.3, zf), 1); B.belka(A(s * 3.3, 10, 9.6), A(s * 3.3, 10, zf + 1), .3, obrot=UP)
        B.belka(A(-3.9, 10, zf), A(3.9, 10, zf), .28, .3, obrot=UP); sp = lambda s: (lambda u, t: A(s * lerp(4.9, .1, t), 9.5 + 5.6 * max(t, 0) ** 1.15 + 3 * min(t, 0), lerp(8.6, zf + 1.5, u)))
        for s in (-1, 1): B.pokrycie(sp(s), 8, 5, .22, postrz=.12, zamk=False, na=A(-s * 3, 6, 11), powt=1); B.belka(A(s * 5.1, 9.45, zf + 1.55), A(-s * .9, 16.4, zf + 1.55), .16, .42, tint=1.15, obrot=(0, 0, 1)); B.kloda([A(-s * .85, 16.2, zf + 1.6), A(-s * 1.7, 17.6, zf + 1.7), A(-s * 1.3, 18.7, zf + 1.9), A(-s * .3, 18.5, zf + 2.2)], [.30, .32, .26, .10], 7, tint=1.2)
        B.siatka([[A(0, 14.9, zf + 1.1)] * 5, [A(x, 10.1, zf + 1.1) for x in np.linspace(-4.3, 4.3, 5)]], DESKI, [[6.] * 5, np.linspace(1.7, 10.3, 5)], [[0], [1]], .9, ('kier', (0, 0, 1))); B.plat(A(-3.6, 10.95, zf + 1.18), A(3.6, 10.95, zf + 1.18), A(3.6, 9.9, zf + 1.18), A(-3.6, 9.9, zf + 1.18), PAS, (0, 0, 1), 1.1, dl=7.2)
        B.obrot([(14.6, 11.9), (9.6, 14.6)], 48, DESKI, .42, T=[0, 1], rf=sciany8, na=A(0, 90, 0))
        for i in range(24): a = tau * (i + .5) / 24; k = RW * sciany8(a); B.belka(hor(a, k, 13.4), hor(a, 14.4 * sciany8(a), 11.75), .16, .2, tint=.8)
    def polac(B, prof, rz, kr=.34, grub=.30, n=64): B.pokrycie(obly(prof, sciany8), n, rz, grub, postrz=.16); [B.kloda([hor(tau * (i + .5) / 8, r * 1.0 + .16, y + .22) for r, y in prof[::3]] + [hor(tau * (i + .5) / 8, prof[-1][0] + .1, prof[-1][1])], np.linspace(kr, kr * .6, len(prof[::3]) + 1), 6, tint=1.1) for i in range(8)]
    def iglica(B, y, h): B.obrot([(.03, y + h), (.14, y + h * .6), (.22, y + h * .3), (.55, y + h * .24), (.22, y + h * .16), (.62, y)], 10, GLADKA, hexc(0x9fd8d8) * 1.6, powt=1); [B.kloda([A(0, y + h * .55, 0), A(s * .9, y + h * .62, 0), A(s * 1.5, y + h * .80, 0)], [.12, .11, .04], 5, GLADKA, hexc(0x9fd8d8) * 1.5) for s in (-1, 1)]
    def lukarna(B, a, r, y, s=1.):
        k = hor(a); b = np.cross(UP, k); c = k * r + UP * y; P = lambda x, h, d: c + b * x * s + UP * h * s + k * d * s
        B.plat(P(-1.3, 2.2, 0), P(1.3, 2.2, 0), P(1.3, 0, 0), P(-1.3, 0, 0), DESKI, k, .9); B.siatka([[P(0, 3.9, 0)] * 2, [P(-1.3, 2.2, 0), P(1.3, 2.2, 0)]], DESKI, [[1, 2.], [0, 2.6]], [[0], [.6]], .9, ('kier', k)); B.plat(P(-.55, 2.1, .06), P(.55, 2.1, .06), P(.55, .5, .06), P(-.55, .5, .06), GLADKA, k, .07); rama(B, P(0, 1.3, .06), k, .55 * s, .8 * s, .12, .12)
        for q in (-1, 1): B.plat(P(q * 1.3, 2.2, 0), P(q * 1.3, 2.2, -4), P(q * 1.3, 0, -4), P(q * 1.3, 0, 0), DESKI, b * q, .75); B.pokrycie(lambda u, t, q=q: P(q * lerp(1.95, .02, t), 1.75 + 2.4 * t, lerp(-4.5, .8, u)), 4, 3, .16, zamk=False, na=c - UP * 2 - k * 2 - b * q, powt=.5); B.belka(P(q * 2.0, 1.7, .85), P(-q * .3, 4.5, .85), .09, .2, tint=1.15, obrot=k)
    p0 = krzywa([(15.2, 11.3), (12.0, 13.9), (8.4, 18.6), (4.2, 25.4), (.35, 31.4)]); B = Bryla(71); korpus(B); polac(B, p0, 13); [lukarna(B, a, 9.6, 15.6) for a in (pi / 2, pi, -pi / 2)]; iglica(B, 31.0, 5.2); M['house'] = B
    def latarnia(B, r, y0, y1):   # sciana miedzy dachami: deski, slupki, ciemne okienka
        rr = r / math.cos(pi / 8)
        for i in range(8): a = tau * i / 8; p, q, k = hor(a - pi / 8, rr), hor(a + pi / 8, rr), hor(a); B.sciana(p[[0, 2]], q[[0, 2]], y0, y1, k, tint=.9, rzad=4.8); B.kloda([hor(a + pi / 8, rr, y0), hor(a + pi / 8, rr, y1)], .28, 7); c = hor(a, r + .05, (y0 + y1) / 2); b = np.cross(UP, k); w = r * .20; h = (y1 - y0) * .24; B.plat(c - b * w + UP * h, c + b * w + UP * h, c + b * w - UP * h, c - b * w - UP * h, GLADKA, k, .07); rama(B, c, k, w, h, .13, .12)
        B.obrot([(r + 2.3, y1 - .9), (r - .4, y1 + .6)], 48, DESKI, .42, T=[0, 1], rf=sciany8, na=A(0, 90, 0))
    B = Bryla(72); korpus(B); polac(B, krzywa([(15.2, 11.3), (12.0, 13.7), (8.8, 17.0), (6.3, 20.0)]), 8); latarnia(B, 6.1, 18.8, 23.6); polac(B, krzywa([(9.0, 22.2), (6.9, 24.4), (4.0, 29.4), (.35, 36.0)]), 9, .28); lukarna(B, pi, 10.6, 14.4); iglica(B, 35.6, 5.); M['villa1'] = B
    B = Bryla(73); korpus(B); polac(B, krzywa([(15.2, 11.3), (12.0, 13.6), (9.2, 16.4), (7.0, 18.8)]), 7); latarnia(B, 6.8, 17.8, 22.0); polac(B, krzywa([(9.7, 20.8), (7.6, 22.8), (5.6, 25.6), (4.1, 28.2)]), 6, .28); latarnia(B, 3.9, 27.2, 30.8); polac(B, krzywa([(6.2, 29.6), (4.6, 31.6), (2.4, 36.6), (.3, 43.0)]), 9, .22, .24, 48); iglica(B, 42.6, 4.8); M['villa2'] = B
    R = Bryla(81)   # drwa pod daszkiem przy bocznej scianie i lampy na ganku
    k = hor(3 * pi / 4); b = np.cross(UP, k)
    for y in range(6):
        for i in range(9 - y % 2): c = k * 12.4 + b * ((i - 4 + .5 * (y % 2)) * .78) + UP * (.45 + y * .68); R.kloda([c - k * 1.1, c + k * (1.05 + .2 * R.r.random())], .37, 7)
    for s in (-1, 1): R.kloda([k * 13.4 + b * s * 3.9 - UP, k * 13.4 + b * s * 3.9 + UP * 6.0], .22, 7); R.obrot([(.05, 9.3), (.5, 8.9), (.42, 7.9), (.2, 7.6)], 8, GLADKA, hexc(0xffc870) * 1.8, (s * 2.1, 14.0), 1)
    R.pokrycie(lambda u, t: k * lerp(14.3, 10.9, t) + b * lerp(-4.7, 4.7, u) + UP * lerp(5.4, 7.7, t), 10, 4, .2, postrz=.15, zamk=False, na=k * 10, powt=1); M['roof0'] = R
    R = Bryla(82)
    for s in (-1, 1):
        for y in range(5): h = 1.55 - y * .07; R.sciana((s * 6 - h, h), (s * 6 + h, h), 13 + y * 2.8, 13 + (y + 1) * 2.8, (0, 0, 1), KAMIEN); R.sciana((s * 6 - h, -h), (s * 6 + h, -h), 13 + y * 2.8, 13 + (y + 1) * 2.8, (0, 0, -1), KAMIEN); [R.sciana((s * 6 + q * h, -h), (s * 6 + q * h, h), 13 + y * 2.8, 13 + (y + 1) * 2.8, (q, 0, 0), KAMIEN) for q in (-1, 1)]
        R.belka(A(s * 6, 27.0, -1.7), A(s * 6, 27.0, 1.7), 1.7, .35, KAMIEN, 1.05, obrot=UP); [R.belka(A(s * 6 + x, 27.3, z), A(s * 6 + x, 28.4, z), .22, listwa=KAMIEN) for x in (-1.1, 1.1) for z in (-1.1, 1.1)]; R.belka(A(s * 6, 28.6, -1.6), A(s * 6, 28.6, 1.6), 1.6, .22, KAMIEN, .95, obrot=UP)
    M['roof1'] = R; R = Bryla(83); R.kloda([A(0, 44, 0), A(0, 53, 0)], [.24, .12], 7); choragiew(R, .15, 52.4, 0, 6, 3., faza=2); R.obrot([(.05, 54.6), (.42, 53.7), (.1, 52.9)], 10, GLADKA, hexc(0x9fd8d8) * 1.7, powt=1); M['roof2'] = R; M['lights'] = L
    M['paver'] = bruk(84, hexc(0x8b93a2) * 1.5)
    # latarnia portowa: kamienna stopa, kuty slup, osmioboczna latarnia ze szprosami pod gontowym daszkiem
    B = Bryla(85); B.obrot([(.34, 1.7), (.62, 1.35), (.66, .55), (.95, .3), (1.0, -1.2)], 16, KAMIEN, 1., powt=1, rf=sciany8); B.kloda([A(0, 1.2, 0), A(0, 4.2, 0), A(0, 7.4, 0)], [.24, .17, .15], 10, tint=.62)
    for y, r in ((1.9, .34), (4.3, .28), (7.0, .30)): B.kloda([A(0, y - .14, 0), A(0, y + .14, 0)], r, 10, tint=.55)
    for s in (-1, 1): B.kloda([A(s * .12, 5.4, 0), A(s * .85, 5.9, 0), A(s * 1.05, 6.8, 0), A(s * .72, 7.35, 0)], [.08, .07, .07, .09], 6, tint=.55)
    B.obrot([(.98, 7.85), (1.05, 7.65), (.35, 7.3)], 16, DREWNO, .6, powt=1, rf=sciany8); B.obrot([(.05, 7.85), (.98, 7.85)], 16, DREWNO, .5, rf=sciany8, na=A(0, -90, 0))
    for i in range(8): a = tau * (i + .5) / 8; B.kloda([hor(a, .92, 7.8), hor(a, 1.12, 10.1)], .075, 5, tint=.55); B.kloda([hor(a, 1.02, 8.95), hor(a + tau / 8, 1.02, 8.95)], .05, 4, tint=.55, konce=False)
    B.obrot([(.1, 10.1), (1.3, 10.1)], 16, DREWNO, .5, rf=sciany8, na=A(0, 90, 0)); B.pokrycie(obly(krzywa([(1.62, 9.95), (1.15, 10.5), (.62, 11.3), (.12, 12.5)]), sciany8), 16, 4, .09, postrz=.16); B.kloda([A(0, 12.3, 0), A(0, 13.5, 0)], [.09, .03], 6, tint=.6); M['lamp'] = B
    B = Bryla(86); B.obrot([(.05, 10.0), (.78, 9.95), (.74, 8.9), (.62, 7.95), (.05, 7.9)], 16, GLADKA, hexc(0xffc46a) * 1.35, powt=1); M['flame'] = B
    # wieza: kamienny trzon, drewniana galeria, latarnia pod iglica
    B = Bryla(91); sk = lambda v: lerp(9.6, 6.9, max(v, 0) / 33.)
    B.rzedami([(sk(33 - 3 * i), 33 - 3 * i) for i in range(12)] + [(10.6, -3)], 48, KAMIEN, 1., rf=sciany8, powt=5)
    for y in (12., 24.): B.obrot([(sk(y) + .25, y + 1), (sk(y) + .25, y - 1)], 48, PAS, 1., T=[0, 1], rf=sciany8, powt=4)
    for i, y in enumerate((8, 17.5, 28)): a = tau / 8 * (3 * i); k = hor(a); c = hor(a, sk(y) + .05, y); b = np.cross(UP, k); B.plat(c - b * .7 + UP * 1.6, c + b * .7 + UP * 1.6, c + b * .7 - UP * 1.6, c - b * .7 - UP * 1.6, GLADKA, k, .07); rama(B, c, k, .7, 1.6, .24, .25)
    latarnia(B, 7.6, 33, 42.5); B.obrot([(9.9, 45.6), (9.9, 45.0), (7.4, 42.2)], 48, DESKI, .8, T=[0, .15, 1], rf=sciany8); B.obrot([(.1, 45.6), (9.9, 45.6)], 48, DESKI, .95, T=[0, 1], rf=sciany8, na=A(0, -90, 0)); polac(B, krzywa([(11.6, 40.6), (9.8, 42.0), (8.0, 44.6)]), 4, .26)
    for i in range(24): a = tau * (i + .5) / 24; r = 9.5 * sciany8(a); B.belka(hor(a, r, 45.6), hor(a, r, 48.2), .15)
    B.kloda([hor(tau * (i + .5) / 24, 9.5 * sciany8(tau * (i + .5) / 24), 48.3) for i in range(25)], .2, 6)
    for i in range(8): B.kloda([hor(tau * (i + .5) / 8, 7.6, 45.6), hor(tau * (i + .5) / 8, 7.6, 55.4)], [.42, .36], 8)
    B.obrot([(10.2, 54.2), (6, 56.6)], 48, DESKI, .42, T=[0, 1], rf=sciany8, na=A(0, 90, 0)); polac(B, krzywa([(11.0, 53.6), (8.4, 56.0), (4.6, 62.0), (.35, 70.6)]), 12, .3); iglica(B, 70.2, 6); M['tower'] = B
    K = {}; w = [(10.2, 12.6), (11.6, 3.2), (11.9, -1)]; o = lambda p: stozek(p, 16, sciany8)
    def gan(p): b = Bryla(); b.obrot(p, 16, 7, 1., powt=1, rf=sciany8); [b.plat(A(0, 15.8, 8), A(0, 15.8, 15.4), A(s * 5.4, 9.3, 15.4), A(s * 5.4, 9.3, 8), 7, A(s, 1, 0)) or b.plat(A(0, 15.6, 8), A(0, 15.6, 15.4), A(s * 5.4, 9.1, 15.4), A(s * 5.4, 9.1, 8), 7, A(-s, -1, 0)) for s in (-1, 1)]; return b.wynik()
    K['house'] = gan([(.1, 33), (4.6, 25.8), (8.8, 18.9), (12.4, 14.2), (15.7, 11.1)] + w); K['villa1'] = gan([(.1, 37), (4.4, 29.8), (9.4, 22.0), (6.4, 20.2), (12.4, 14.1), (15.7, 11.1)] + w); K['villa2'] = gan([(.1, 44), (2.8, 37), (6.6, 29.4), (4.4, 28.4), (10.1, 20.6), (7.2, 19), (12.4, 14), (15.7, 11.1)] + w)
    K['tower'] = o([(.1, 72), (5, 62), (11.4, 53.4), (9.9, 48.4), (9.9, 45.4), (11.9, 40.4), (7.8, 33), (10, 0)]); return M, K

if __name__ == '__main__':
    arg = sys.argv[sys.argv.index('--') + 1:]; out = arg[0]; kto = arg[1].split(',') if len(arg) > 1 and arg[1] else ['nemea', 'sarga', 'velin']; os.makedirs(out, exist_ok=True)
    for n in kto:
        M, K = globals()[n](); W = {k: b.wynik() for k, b in M.items()}; Z = {}
        for k, m in W.items():
            if k in ('lights', 'flame', 'lantern') or k.startswith('blask'): Z[k] = m; continue
            tw = {'house': ['roof0'], 'villa1': ['roof1'], 'villa2': ['roof2'], 'roof0': ['house'], 'roof1': ['villa1'], 'roof2': ['villa2']}.get(k, []); a = ao(m, [m] + [W[q] for q in tw], 26 if k != 'tower' else 18); Z[k] = (m[0], m[1], m[2], m[3] * a[:, None], m[4]); print('KROK', n, k, 'trojkaty', len(m[4]), 'wierzcholki', len(m[0]), 'gora %.1f' % m[0][:, 1].max(), 'promien %.1f' % np.hypot(m[0][:, 0], m[0][:, 2]).max(), flush=True)
        for k, m in K.items(): Z['k_' + k] = m
        glb(os.path.join(out, n + '_raw.glb'), Z); print('ZAPIS', n)
