# OSADA NA PALACH (NEMEA): bramy, pomosty, stragany, totemy, lodzie, zgliszcza i rusztowania plemienia z Przystani Korzeni.
# Bryly laduja w assets/forge/osady/nemea.glb obok chat (domy.py); rozstawia je motion/osada-nemea.js. Uklad: y w gore, przod +z, y = 0 to grunt.
import math
import numpy as np
from domy_lib import *
pi, tau = math.pi, 2 * math.pi
lerp = lambda a, b, t: a + (b - a) * t
TURKUS, OCHRA, CZERWIEN, KOSC, WEGIEL = hexc(0x1fa89c) * 1.9, hexc(0xe9b455) * 1.7, hexc(0xc04a2e) * 1.8, hexc(0xe8dcc0) * 1.6, A(.13, .115, .11)
def podnies(B, i0, d):   # wszystko, co dodano od i0, jedzie w gore
    for i in range(i0, len(B.V)): B.V[i] = B.V[i] + A(0, d, 0)
def kula(B, c, r, tint, n=9, listwa=GLADKA, sy=1., m=5):
    t = np.linspace(.02, pi - .02, m + 1); B.obrot([(r * math.sin(q), c[1] + r * sy * math.cos(q)) for q in t], n, listwa, tint, (c[0], c[2]), 1, na=c)
def pal(B, x, z, y0, y1, r=.5, tint=.86, lina=True):
    j = B.r.random(4) - .5; B.kloda([A(x + j[0] * .7, y0, z + j[1] * .7), A(x + j[2] * .25, (y0 + y1) / 2, z + j[3] * .25), A(x, y1, z)], [r * 1.2, r, r * .88], 8, tint=tint)
    if lina: B.kloda([A(x, y1 - 1.5, z), A(x, y1 - .75, z)], r * 1.12, 9, GLADKA, .9, False)
def sznur(B, a, b, zwis, n=8, r=.09, tint=.9):
    a, b = np.asarray(a, float), np.asarray(b, float); t = np.linspace(0, 1, n); P = a + (b - a) * t[:, None]; P[:, 1] -= zwis * 4 * t * (1 - t); B.kloda(P, r, 5, GLADKA, tint, False); return P
def poklad(B, x0, x1, z0, z1, y, deska=1.05, os='x', tint=1., gr=.16):
    """pomost z desek (y = wierzch) na dwoch legarach; deski biegna wzdluz os"""
    a, b = (z0, z1) if os == 'x' else (x0, x1); n = max(1, round((b - a) / deska)); w = (b - a) / n
    for i in range(n):
        c = a + (i + .5) * w; q = B.r.random(4) - .5; t = tint * (.86 + .28 * B.r.random()); h = y - gr + q[2] * .06
        if os == 'x': B.belka(A(x0 + q[0] * .4, h, c), A(x1 + q[1] * .4, h, c), w * .47, gr, DREWNO, t, obrot=UP)
        else: B.belka(A(c, h, z0 + q[0] * .4), A(c, h, z1 + q[1] * .4), w * .47, gr, DREWNO, t, obrot=UP)
def stozkowy(p, sr=(0, 0)):   # polac strzechy: profil (r, y) od okapu do szczytu
    p = np.asarray(p, float); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); L /= L[-1]
    def S(u, t): m = min(t, 0) / L[1]; r = float(np.interp(t, L, p[:, 0])) + m * (p[1, 0] - p[0, 0]); y = float(np.interp(t, L, p[:, 1])) + m * (p[1, 1] - p[0, 1]); return A(sr[0] + math.sin(u * tau) * r, y, sr[1] + math.cos(u * tau) * r)
    return S
def strzecha(B, sr, r, y, h, rzedy=5, n=40):
    B.pokrycie(stozkowy([(r, y), (r * .72, y + h * .30), (r * .36, y + h * .68), (.18, y + h)], sr), n, rzedy, .42, postrz=.42, powt=max(1, round(r / 2.4)), na=A(sr[0], y - 8, sr[1])); B.obrot([(r * .97, y + .15), (r * .1, y + h * .8)], 20, DESKI, .42, sr, T=[0, 1], na=A(sr[0], y + 40, sr[1]))
    for i in range(4): a = tau * i / 4 + .4; B.kloda([A(sr[0], y + h - .6, sr[1]) + hor(a, .15), A(sr[0], y + h + .5, sr[1]) + hor(a + .4, .2), A(sr[0], y + h + 2.0, sr[1]) + hor(a + .7, .8)], [.14, .12, .04], 5)
    B.obrot([(.42, y + h + .3), (.62, y + h), (.46, y + h - .35)], 9, GLADKA, 1., sr, 1)
def twarz(B, c, kat, s, oczy, barwa=TURKUS, szer=1.):
    """rzezbiona maska: luk brwiowy, zapadniete oczy, dlugi nos, zeby i malowane policzki; c = srodek na powierzchni slupa"""
    k = hor(kat); b = np.cross(UP, k); P = lambda x, y, z: np.asarray(c, float) + b * x * s * szer + UP * y * s + k * z * s
    B.belka(P(-1.15, .82, .02), P(1.15, .82, .02), .24 * s, .30 * s, DREWNO, barwa * .62, obrot=UP)
    for q in (-1, 1):
        B.belka(P(q * 1.25, .62, .0), P(q * .22, .98, .30), .16 * s, .17 * s, DREWNO, OCHRA * .8, obrot=UP); m = P(q * .56, .28, .10)
        kula(B, m, .36 * s, WEGIEL, 9); oczy.append((P(q * .56, .28, .30), .24 * s))
        B.belka(P(q * .95, -.10, -.02), P(q * .75, -.62, .10), .20 * s, .16 * s, DREWNO, CZERWIEN * .66, obrot=k)
    B.belka(P(0, .86, .22), P(0, -.34, .62), .20 * s, .24 * s, DREWNO, 1.15, obrot=k); B.belka(P(-.30, -.36, .34), P(.30, -.36, .34), .16 * s, .20 * s, DREWNO, 1.05, obrot=UP)
    B.belka(P(-.78, -.86, .06), P(.78, -.86, .06), .34 * s, .24 * s, GLADKA, WEGIEL, obrot=UP)
    for i in range(6): x = lerp(-.62, .62, i / 5.); [B.belka(P(x, -.86 + q * .32, .30), P(x, -.86 + q * .06, .34), .085 * s, .07 * s, GLADKA, KOSC, obrot=k, zweza=.4) for q in (-1, 1)]
def skrzydla(B, y, sp, s, barwa=TURKUS):
    for q in (-1, 1):
        B.plat(A(q * .7, y + .9 * s, .12), A(q * sp, y + 1.5 * s, .12), A(q * sp * .86, y - .2 * s, .12), A(q * .7, y - .7 * s, .12), PAS, (0, 0, 1), 1.05, dl=sp * 1.6); B.plat(A(q * .7, y + .9 * s, -.12), A(q * sp, y + 1.5 * s, -.12), A(q * sp * .86, y - .2 * s, -.12), A(q * .7, y - .7 * s, -.12), DESKI, (0, 0, -1), .7)
        B.kloda([A(q * .6, y + .95 * s, 0), A(q * sp, y + 1.6 * s, 0)], [.22, .13], 6, tint=1.1); B.kloda([A(q * .6, y - .75 * s, 0), A(q * sp * .88, y - .25 * s, 0)], [.2, .12], 6, tint=1.1)
        for i in range(4): a = lerp(.35, .95, i / 3.); B.kloda([A(q * sp * a, y + (1.0 + .55 * a) * s, 0), A(q * sp * (a + .10), y + (2.1 + .5 * a) * s, .1)], [.11, .03], 5, GLADKA, (barwa, CZERWIEN, OCHRA)[i % 3], False)
def slup(B, x, z, y0, y1, r, tint=1.):   # rzezbiony slup z opaskami
    i0 = len(B.V); B.pien([(r * 1.12, y0), (r, lerp(y0, y1, .3)), (r * .94, lerp(y0, y1, .7)), (r * .86, y1)], 8, lambda a: 1 + .05 * math.sin(4 * a), tint=tint)
    B.obrot([(.01, y1 + .1), (r * .86, y1)], 12, DESKI, .9, T=[0, 1], na=A(0, y0, 0))
    for i in range(i0, len(B.V)): B.V[i] = B.V[i] + A(x, 0, z)
def kosz(B, x, y, z, r, h, tint=1., pelny=None):
    B.obrot([(r, y + h), (r * 1.08, y + h * .6), (r * .78, y)], 12, SCIANA, tint, (x, z), 1, T=[0, .4, .8]); B.kloda([A(x, y + h, z) + hor(tau * i / 12, r) for i in range(13)], .09, 5, GLADKA, 1., False); B.obrot([(.01, y + h * .86), (r * .96, y + h * .8)], 12, GLADKA, .16, (x, z), 1, na=A(x, y - 9, z))
    if pelny is not None: [kula(B, A(x, y + h * .92, z) + hor(i * 2.4, r * .5 * math.sqrt(i / 5.)), r * .36, pelny[i % len(pelny)], 7, m=4) for i in range(6)]
OWOCE = (hexc(0xe0682c) * 1.9, hexc(0xeebc3c) * 1.8, hexc(0x86b83c) * 1.8)

def osada():
    M, blask = {}, {}
    # --- kladka: segment drogi 4,8 x 4,74 z desek w poprzek, na dwoch legarach i niskich palach
    B = Bryla(101); poklad(B, -2.4, 2.4, -2.37, 2.37, .34, .95, tint=1.28)
    for x in (-1.75, 1.75): B.kloda([A(x, -.12, -2.5), A(x, -.12, 2.5)], .24, 6, tint=.7); B.kloda([A(x, .37, -.12), A(x, .37, .12)], .10, 5, GLADKA, .9, False)
    M['paver'] = B
    # --- paliki obrzeza: trzy pale roznej wysokosci, lina i mech
    B = Bryla(102)
    for x, z, h, r in ((0, 0, 1.75, .40), (.72, .25, 1.10, .32), (-.62, .34, .80, .30)): B.kloda([A(x, -1.2, z), A(x + .05, h, z)], [r * 1.05, r * .92], 8, tint=.95); B.kloda([A(x + .03, h - .55, z), A(x + .03, h - .25, z)], r * 1.12, 8, GLADKA, .9, False)
    M['palik'] = B
    # --- latarnia: krzywy slup z korzenia, szpony trzymaja plecionke; plomien = swiecace wnetrze
    B = Bryla(103); B.kloda([A(0, -1.2, 0), A(.10, 2.2, .05), A(-.08, 5.0, .02), A(0, 7.3, 0)], [.46, .36, .30, .34], 8)
    for y in (1.6, 4.1, 6.6): B.kloda([A(0, y, 0), A(0, y + .5, 0)], .42, 8, GLADKA, .95, False)
    for i in range(3): a = tau * i / 3; B.kloda([hor(a, .2, 6.6), hor(a, 1.25, 7.5), hor(a, 1.42, 9.0), hor(a, .95, 10.6)], [.20, .17, .13, .09], 6)
    for y, r in ((7.9, 1.05), (9.0, 1.30), (10.1, 1.02)): B.kloda([hor(tau * i / 12, r, y) for i in range(13)], .085, 5, GLADKA, 1., False)
    for i in range(9): a = tau * (i + .5) / 9; B.kloda([hor(a, .92, 7.8), hor(a + .12, 1.26, 9.0), hor(a, .9, 10.3)], .055, 4, GLADKA, .9, False)
    strzecha(B, (0, 0), 1.95, 10.35, 1.9, 2, 18); M['lamp'] = B
    B = Bryla(104); B.obrot([(.05, 10.25), (.72, 9.95), (1.02, 9.1), (.80, 8.1), (.05, 7.8)], 12, GLADKA, hexc(0xffc054) * 1.55, powt=1); M['flame'] = B
    # --- wiszaca tykwa ze swiatlem (srodek w 0)
    B = Bryla(105)   # zar na dnie, ciemniejsza skorupa i zebra: z bliska noca nie moze byc biala plama
    for (r0, y0, k0), (r1, y1, k1) in zip(*(lambda q: (q[:-1], q[1:]))([(.05, 1.0, .25), (.20, .78, .32), (.25, .5, .45), (.42, .27, .62), (.56, .05, .80), (.62, -.35, 1.05), (.55, -.62, 1.0), (.36, -.86, .8), (.05, -.98, .55)])): B.obrot([(r0, y0), (r1, y1)], 16, GLADKA, hexc(0xffa53a) * .92 * (k0 + k1) / 2, powt=1, na=A(0, 0, 0), rf=lambda a: 1 + .035 * math.cos(8 * a))
    B.kloda([A(0, .9, 0), A(0, 1.7, 0)], .05, 4, GLADKA, hexc(0x5c3a2a), False); M['lantern'] = B
    # --- brama straznicza nad traktem: dwie wieze na palach, most linowy 11 j. nad droga, maski patrza na dzungle i na osade
    B = Bryla(106); o = []; YP = 11.
    for q in (-1, 1):
        X = q * 19.
        for i in range(6): a = tau * (i + .5) / 6; p = hor(a, 5.4); pal(B, X + p[0], p[2], -5, YP - .5, .62); w = hor(a + tau / 6, 5.4); B.kloda([A(X + p[0], 1.0 + 3 * (i % 2), p[2]), A(X + w[0], 7.6 - 3 * (i % 2), w[2])], .2, 6, tint=.8)
        B.obrot([(6.6, YP - .3), (6.6, YP - .9), (5.6, YP - 1.1)], 12, DREWNO, .95, (X, 0), T=[0, .2, .3]); B.obrot([(6.5, YP - .8), (.2, YP - .8)], 12, DESKI, .5, (X, 0), T=[0, 1], na=A(X, 90, 0))
        for i in range(12): x = lerp(-6.0, 6.0, (i + .5) / 12); z = math.sqrt(6.6 ** 2 - x * x); B.belka(A(X + x, YP - .17, -z), A(X + x, YP - .17, z), .48, .16, tint=.9 + .16 * (i % 2), obrot=UP)
        for i in range(14):   # porecz, przerwa na most i na zejscie
            a = tau * i / 14; p = hor(a, 6.2)
            if (abs(p[2]) < 2.2 and p[0] * q < 0) or (abs(p[0]) < 2.2 and p[2] < 0): continue
            B.kloda([A(X + p[0], YP, p[2]), A(X + p[0], YP + 2.7, p[2])], .17, 6); w = hor(a + tau / 14, 6.2)
            if not ((abs(w[2]) < 2.2 and w[0] * q < 0) or (abs(w[0]) < 2.2 and w[2] < 0)): [sznur(B, A(X + p[0], YP + h, p[2]), A(X + w[0], YP + h, w[2]), .18, 4) for h in (1.4, 2.5)]
        for i in range(4): a = tau * (i + .5) / 4; p = hor(a, 5.0); B.kloda([A(X + p[0], YP, p[2]), A(X + p[0] * .92, YP + 8.6, p[2] * .92)], .27, 7)
        strzecha(B, (X, 0), 7.6, YP + 7.6, 6.6, 6, 44)
        for z, kat in ((6.35, 0.), (-6.35, pi)):   # wielka maska na czole pomostu
            i0 = len(B.V); B.belka(A(0, YP - 6.4, 0), A(0, YP + .4, 0), 2.1, .38, DREWNO, 1.05, obrot=(0, 0, 1)); twarz(B, A(0, YP - 2.9, .36), 0., 2.0, o, (TURKUS, CZERWIEN)[q > 0]); skrzydla(B, YP - 1.2, 4.6, 1.2); c, s = math.cos(kat), math.sin(kat)
            obr = lambda V: np.stack([V[:, 0] * c + V[:, 2] * s + X, V[:, 1], -V[:, 0] * s + V[:, 2] * c + z], -1)
            for i in range(i0, len(B.V)): B.V[i] = obr(B.V[i])
            o[-2:] = [(obr(np.asarray(p)[None])[0], r) for p, r in o[-2:]]
        # zejscie w strone osady: legary i szczeble, 18 j. dlugosci
        for s in (-1, 1): B.kloda([A(X + s * 1.75, YP - .35, -5.8), A(X + s * 1.75, -.6, -25.4)], .3, 7, tint=.9); B.kloda([A(X + s * 1.9, YP + 2.4, -6.2), A(X + s * 1.9, YP / 2 + 2.5, -15.4), A(X + s * 1.9, 2.4, -24.0)], .12, 5, GLADKA); [B.kloda([A(X + s * 1.9, lerp(YP, .4, f) - .8, lerp(-6.2, -24, f)), A(X + s * 1.9, lerp(YP, .2, f) + 2.6, lerp(-6.2, -24, f))], .17, 6) for f in (0, .33, .66, 1)]
        for i in range(24): f = (i + .5) / 24; B.kloda([A(X - 2.0, lerp(YP - .22, -.05, f), lerp(-6.2, -24.6, f)), A(X + 2.0, lerp(YP - .22, -.05, f) + .05 * math.sin(i * 7.), lerp(-6.2, -24.6, f))], .30, 6, tint=.88 + .2 * (i % 2))
        for z in (-12.4, -18.6): [pal(B, X + s * 1.8, z, -4, lerp(YP, 0, (-z - 6.2) / 18.4) - .5, .34) for s in (-1, 1)]
    zw = lambda x: YP - .12 - 1.15 * (1 - (x / 12.6) ** 2)
    for i in range(25): x = lerp(-12.6, 12.6, i / 24.); B.belka(A(x, zw(x) - .1, -1.75 + .12 * math.sin(i * 5.)), A(x, zw(x) - .1, 1.75), .44, .10, tint=.85 + .25 * B.r.random(), obrot=UP)
    for z in (-1.7, 1.7):
        P = [A(x, zw(x), z) for x in np.linspace(-13.2, 13.2, 13)]; B.kloda([p - UP * .2 for p in P], .14, 6, GLADKA, .95, False); B.kloda([p + UP * 2.5 for p in P], .13, 6, GLADKA, .95, False)
        for p in P: B.kloda([p, p + UP * 2.5], .05, 4, GLADKA, .85, False)
        for i in range(12):   # proporce pod porecza
            c = lerp(-11.6, 11.6, i / 11.); y = zw(c) - .35; B.siatka([[A(c - .8, y, z * 1.06), A(c + .8, y, z * 1.06)], [A(c - .06, y - 1.9, z * 1.10), A(c + .06, y - 1.9, z * 1.10)]], TKANINA if i % 2 else PAS, [[i * 1.5, i * 1.5 + 1.6], [i * 1.5 + .7, i * 1.5 + .9]], [[.1, .1], [.9, .9]], 1.05, ('kier', (0, 0, z))); B.siatka([[A(c - .8, y, z * 1.05), A(c + .8, y, z * 1.05)], [A(c - .06, y - 1.9, z * 1.09), A(c + .06, y - 1.9, z * 1.09)]], TKANINA, [[0, 1.6], [.7, .9]], [[.1, .1], [.9, .9]], .7, ('kier', (0, 0, -z)))
    M['brama'] = B; blask['brama'] = o
    # --- Studnia Korzeni: cembrowina, piec korzeni skreconych w koszyk, w nim swiecace nasienie
    B = Bryla(107); o = []; B.rzedami([(4.0, 1.9), (4.35, .9), (4.7, -1.2)], 28, KAMIEN, 1.); B.obrot([(3.35, 1.75), (3.45, 2.12), (4.15, 2.1), (4.2, 1.7)], 28, KAMIEN, 1.08, T=[0, .2, .5, .7]); B.obrot([(3.4, 2.0), (3.4, .9)], 24, KAMIEN, .5, na=A(0, 1.4, 60)); B.obrot([(.01, 1.52), (3.42, 1.52)], 24, GLADKA, hexc(0x1f8f8c) * 1.2, T=[.4, .5], na=A(0, -9, 0))
    for i in range(5):
        a = tau * i / 5 + .31; B.kloda([hor(a, 7.0, -1.6), hor(a + .05, 5.6, .5), hor(a + .30, 4.4, 3.0), hor(a + .75, 2.7, 5.9), hor(a + 1.25, 1.5, 8.0), hor(a + 1.9, 1.75, 9.8), hor(a + 2.5, 1.25, 11.6), hor(a + 2.9, .25, 13.0)], [.30, .78, .66, .52, .42, .36, .28, .10], 8); B.kloda([hor(a + .02, 5.7, .6), hor(a + .35, 6.6, .3), hor(a + .5, 8.1, -.9)], [.5, .36, .12], 7)
        B.kloda([hor(a + .28, 4.45, 2.7), hor(a + .36, 4.15, 3.5)], .78, 9, GLADKA, .95, False)
    B.kloda([hor(a, 1.75, 8.1) for a in np.linspace(0, tau, 17)], .16, 6, GLADKA, 1., False); o.append((A(0, 9.9, 0), 1.05))
    for i in range(5): a = tau * i / 5 + 1.2; sznur(B, hor(a, 2.6, 6.2), hor(a + tau / 5, 2.6, 6.2), .7, 6, .06); kosz(B, *hor(a + .3, 6.4), .55, .8) if i % 2 else B.garnek(*hor(a + .3, 6.3, 0), .62)
    M['well'] = B; blask['well'] = o
    # --- stragan: podest, cztery slupy, strzecha, lada z koszami; front +z
    B = Bryla(108); poklad(B, -4.3, 4.3, -2.7, 3.0, .75, 1.0)
    for x in (-3.8, 3.8):
        for z in (-2.2, 2.4): pal(B, x, z, -1.5, 6.4, .26, .95); B.kloda([A(x, .1, z), A(x, .7, z)], .42, 8, tint=.8)
        B.kloda([A(x * 1.12, 6.35, -3.4), A(x * 1.12, 5.7, 3.9)], .19, 6)
    for z, y in ((-2.2, 6.5), (2.4, 6.1)): B.kloda([A(-4.6, y, z), A(4.6, y, z)], .2, 7)
    for s in (-1, 1): B.pokrycie(lambda u, t, s=s: A(lerp(-5.3, 5.3, u), lerp(5.35 if s > 0 else 5.6, 9.0, t), .1 + s * lerp(4.3, 0, t)), 22, 5, .36, postrz=.42, zamk=False, na=A(0, 1, 0))
    B.kloda([A(-5.5, 9.1, .1), A(5.5, 9.1, .1)], .26, 7, tint=1.1); B.belka(A(-3.9, 2.9, 1.7), A(3.9, 2.9, 1.7), .75, .13, tint=1.05, obrot=UP); B.sciana((-3.7, 2.2), (3.7, 2.2), .75, 2.8, (0, 0, 1), SCIANA); B.sciana((-3.7, 2.1), (3.7, 2.1), .75, 2.8, (0, 0, -1), SCIANA, .7); B.belka(A(-3.8, 2.3, -1.9), A(3.8, 2.3, -1.9), .55, .1, tint=.9, obrot=UP)
    B.plotno([[A(x, 5.3 - v * (1.2 + .25 * math.sin(x * 2.1)), 4.15) for x in np.linspace(-4.7, 4.7, 17)] for v in (0, .5, 1)], 1., PAS, dl=12.)
    for i in range(4): kosz(B, -2.9 + i * 1.95, 3.03, 1.65, .72, .72, 1.05, OWOCE[i % 3:] + OWOCE[:i % 3])
    for i in range(5): x = -3 + i * 1.5; B.garnek(x, 2.4, -1.9, .5 + .12 * (i % 2), ((.75, .42, .28), (.35, .62, .58))[i % 2]); B.kloda([A(x + .3, 6.0, 2.4), A(x + .3, 4.9 - .3 * (i % 3), 2.4)], .04, 4, GLADKA, 1., False); kula(B, A(x + .3, 4.7 - .3 * (i % 3), 2.4), .3, OWOCE[i % 3], 7, sy=1.4, m=4)
    M['stall'] = B
    # --- plot z plecionki i zagon w klodach (po stronie +z)
    B = Bryla(109)
    for x in (-3, 0, 3): B.kloda([A(x, -1, 0), A(x + .06, 2.7, .03)], [.24, .17], 7)
    B.sciana((-3, .08), (3, .08), .25, 2.15, (0, 0, 1), SCIANA, .95); B.sciana((-3, -.08), (3, -.08), .25, 2.15, (0, 0, -1), SCIANA, .95); B.kloda([A(-3.3, 2.2, 0), A(0, 2.28, .04), A(3.3, 2.18, 0)], .13, 6, GLADKA)
    for z in (1.4, 3.2): B.kloda([A(-2.9, .12, z), A(2.9, .16, z)], .24, 7, tint=.8)
    for x in (-2.9, 2.9): B.kloda([A(x, .12, 1.3), A(x, .12, 3.3)], .22, 7, tint=.8)
    B.siatka([[A(x, .24 + .10 * math.sin(x * 3), z) for x in np.linspace(-2.8, 2.8, 9)] for z in (1.4, 2.3, 3.2)], DREWNO, np.linspace(0, 5.6, 9)[None], [[.1], [.5], [.9]], A(.42, .30, .22), ('kier', UP)); M['fence'] = B
    # --- dobytek: kosze, garnki, sag drewna, worki; druga odmiana z lodowka i zerdziami
    B = Bryla(110); kosz(B, 0, 0, 0, 1.0, 1.7, 1., OWOCE); kosz(B, 1.9, 0, .5, .75, 1.25); B.garnek(-1.6, 0, .7, .85); B.garnek(2.6, 0, -.8, .6, (.35, .62, .58)); B.garnek(-2.6, 0, -.4, .5, (.8, .6, .4))
    for r in range(3): [B.kloda([A((i - (3 - r) / 2) * .72, .36 + r * .62, -3.2), A((i - (3 - r) / 2) * .72 + .1 * (B.r.random() - .5), .36 + r * .62, -.95 + .3 * B.r.random())], .35, 7, tint=.85 + .3 * B.r.random()) for i in range(4 - r)]
    M['clutter'] = B
    B = Bryla(111); [B.kloda([A(-2.6 + .1 * i, .2, -1.2 + i * .5), A(2.8, .45 + .1 * (i % 2), -1.0 + i * .46)], .19, 6, tint=1.05) for i in range(5)]; kosz(B, -2.0, 0, 2.0, .9, 1.5, .95); kosz(B, .2, 0, 2.2, .8, 1.0, 1.1, OWOCE[::-1]); B.garnek(2.2, 0, 2.0, .9, (.8, .5, .3)); B.plotno([[A(x, 1.0 - .9 * v ** 2 + .1 * math.sin(x * 3), .6 + 1.0 * v) for x in np.linspace(-1.4, 1.6, 9)] for v in np.linspace(0, 1, 4)], 1.); M['clutter1'] = B
    # --- totem: trzy maski jedna na drugiej, skrzydla, pioropusz
    B = Bryla(112); o = []; slup(B, 0, 0, -2, 13.2, 1.35, 1.0)
    for y, s, kol in ((2.6, 1.12, CZERWIEN), (6.4, 1.05, TURKUS), (10.2, 1.0, OCHRA)): twarz(B, A(0, y, 1.10), 0., s, o, kol); B.obrot([(1.46, y + 1.95), (1.52, y + 1.62), (1.46, y + 1.3)], 14, PAS, 1.05, T=[.05, .5, .95], powt=1)
    skrzydla(B, 10.6, 4.8, 1.3)
    for i in range(7): a = (i - 3) * .30; B.kloda([A(math.sin(a) * .7, 13.0, 0), A(math.sin(a) * 2.0, 14.4 + math.cos(a), -.1), A(math.sin(a) * 2.9, 15.0 + 1.7 * math.cos(a), -.35)], [.16, .20, .03], 5, GLADKA, (TURKUS, CZERWIEN, OCHRA)[i % 3], False)
    for i in range(6): a = tau * i / 6; B.kloda([hor(a, 1.1, 1.0), hor(a + .2, 1.9, .1), hor(a + .3, 3.0, -.8)], [.34, .36, .12], 6, tint=.85)
    M['totem'] = B; blask['totem'] = o
    # --- dlubanka z wioslami
    B = Bryla(113); t = np.linspace(-1, 1, 15); W = lambda q: 1.45 * (1 - abs(q) ** 2.6) + .10; Yk = lambda q: 1.35 + 1.0 * abs(q) ** 3; a = np.linspace(-pi / 2, pi / 2, 9)
    for f, n, tin in ((1., 1, .9), (.82, -1, .55)): B.siatka([[A(W(q) * f * math.sin(x), Yk(q) - (1.5 if n > 0 else 1.22) * math.cos(x) ** .8 * (1 - .35 * abs(q) ** 3), q * 6.2 * (1 if n > 0 else .95)) for q in t] for x in a], DREWNO, ((t + 1) * 6)[None], np.linspace(0, 1, 9)[:, None], tin, ('kier', -UP * n))
    for s in (-1, 1): B.kloda([A(s * W(q) * .92, Yk(q) + .02, q * 6.15) for q in t], .13, 6, tint=1.15)
    for z in (-2.6, .4, 2.9): B.belka(A(-1.2, 1.15, z), A(1.2, 1.15, z), .32, .07, tint=1.1, obrot=UP)
    B.kloda([A(.5, 1.5, -3.6), A(-.3, 1.75, 2.6)], .09, 5); B.belka(A(-.3, 1.75, 2.6), A(-.5, 1.82, 4.2), .30, .05, tint=1.2, obrot=UP); kosz(B, 0, .35, 1.6, .6, .8); M['lodz'] = B
    # --- suszarnia: stelaz z liscmi i rybami
    B = Bryla(114)
    for x in (-3.4, 3.4): [B.kloda([A(x, -.8, z * 1.6), A(x, 5.6, -z * .25)], .2, 6) for z in (-1, 1)]
    for y, z in ((5.1, 0), (3.6, .5), (3.6, -.5)):
        B.kloda([A(-3.9, y, z), A(3.9, y, z)], .13, 6)
        for i in range(8): x = -3 + i * .86; q = B.r.random(); B.siatka([[A(x - .05, y, z), A(x + .05, y, z)], [A(x - .30, y - .7, z + .05), A(x + .30, y - .7, z + .05)], [A(x - .02, y - 1.5 - .4 * q, z), A(x + .02, y - 1.5 - .4 * q, z)]], GLADKA, [[i, i + .1], [i - .2, i + .3], [i, i + .1]], [[.1, .1], [.5, .5], [.9, .9]], (hexc(0x7a8a3a) * 1.5, hexc(0xb07a4a) * 1.6, hexc(0x9aa0a0) * 1.4)[(i + (y > 5)) % 3], ('kier', (0, 0, 1))); v = B.V[-1]; B.add(v + A(0, 0, -.04), B.U[-1], B.C[-1] * .8, [[0, 1, 3], [0, 3, 2], [2, 3, 5], [2, 5, 4]], ('kier', (0, 0, -1)))
    M['suszarnia'] = B
    # --- most przez rzeke: 26 j., lekki luk na palach, niskie najazdy
    B = Bryla(115); L = 13.; ym = lambda x: 2.35 * (1 - (abs(x) / L) ** 2.2) + .12
    for i in range(29): x = lerp(-L, L, i / 28.); q = B.r.random(2) - .5; B.belka(A(x, ym(x) - .14, -2.5 + q[0] * .4), A(x, ym(x) - .14, 2.5 + q[1] * .4), .45, .15, tint=.86 + .28 * B.r.random(), obrot=UP)
    for z in (-2.0, 2.0): B.kloda([A(x, ym(x) - .5, z) for x in np.linspace(-L, L, 13)], .28, 7, tint=.8)
    for x in (-9.5, -3.4, 3.4, 9.5):
        for s in (-1, 1): pal(B, x, s * 2.65, -6, ym(x) + 2.6, .33, .95); kula(B, A(x, ym(x) + 2.75, s * 2.65), .42, OCHRA * .8, 8, m=4)
        B.kloda([A(x, ym(x) - .9, -2.9), A(x, ym(x) - .9, 2.9)], .24, 6, tint=.8)
    for s in (-1, 1):
        for a, b in ((-9.5, -3.4), (-3.4, 3.4), (3.4, 9.5)): [sznur(B, A(a, ym(a) + h, s * 2.65), A(b, ym(b) + h, s * 2.65), .35, 7, .11) for h in (1.2, 2.25)]
    M['most'] = B
    # --- modul mostu linowego: 2,4 j. wzdluz z, srodek w 0
    B = Bryla(116)
    for i in range(3): q = B.r.random(2) - .5; B.belka(A(-1.45 + q[0] * .2, -.1, (i - 1) * .8), A(1.45 + q[1] * .2, -.1, (i - 1) * .8), .33, .09, tint=.85 + .3 * B.r.random(), obrot=UP)
    for s in (-1, 1): B.kloda([A(s * 1.4, -.24, -1.25), A(s * 1.4, -.24, 1.25)], .12, 5, GLADKA, .95, False); B.kloda([A(s * 1.5, 2.3, -1.25), A(s * 1.5, 2.3, 1.25)], .10, 5, GLADKA, .95, False); B.kloda([A(s * 1.4, -.2, 0), A(s * 1.5, 2.3, 0)], .05, 4, GLADKA, .85, False)
    M['lina'] = B
    B = Bryla(127); B.kloda([A(0, 0, 0), A(0, 0, 1.02)], .10, 5, GLADKA, .95, False); M['sznurek'] = B   # lina girlandy: 1 j. wzdluz z
    # --- strazowka przy wiezy: pomost 20 j. nad ziemia na szesciu palach
    B = Bryla(117); o = []; YS = 20.
    for i in range(6):
        a = tau * (i + .5) / 6; p, w = hor(a, 5.6), hor(a, 7.4); B.kloda([w - UP * 5, lerp(w, p, .5) + UP * 9, p + UP * (YS - .5)], [.85, .66, .55], 8, tint=.88); B.kloda([p * 1.02 + UP * (YS - 2.6), p + UP * (YS - 1.5)], .66, 9, GLADKA, .9, False); q, v = hor(a + tau / 6, 6.9), hor(a, 6.9)
        [B.kloda([v * lerp(1.04, .86, y / 20.) + UP * y, q * lerp(1.04, .86, (y + 4.6) / 20.) + UP * (y + 4.6)], .2, 6, tint=.8) for y in (2.5 + 2 * (i % 2), 10.5 + 2 * (i % 2))]
    B.obrot([(6.8, YS - .3), (6.8, YS - .95), (5.6, YS - 1.2)], 16, DREWNO, .95, T=[0, .2, .3]); B.obrot([(6.7, YS - .9), (.2, YS - .9)], 16, DESKI, .5, T=[0, 1], na=A(0, 90, 0))
    for i in range(12): x = lerp(-6.2, 6.2, (i + .5) / 12); z = math.sqrt(6.8 ** 2 - x * x); B.belka(A(x, YS - .17, -z), A(x, YS - .17, z), .5, .16, tint=.9 + .16 * (i % 2), obrot=UP)
    for i in range(16):
        a, e = tau * i / 16, tau * (i + 1) / 16; p, w = hor(a, 6.4), hor(e, 6.4); otw = lambda v: v[0] > 5.6 and abs(v[2]) < 2.6   # otwor na most po stronie +x
        if not otw(p): B.kloda([p + UP * YS, p + UP * (YS + 2.7)], .17, 6)
        if not otw(p) and not otw(w): [sznur(B, p + UP * (YS + h), w + UP * (YS + h), .15, 4) for h in (1.4, 2.5)]
    for i in range(5): a = tau * (i + .5) / 5; B.kloda([hor(a, 5.0, YS), hor(a, 4.7, YS + 7.6)], .26, 7)
    strzecha(B, (0, 0), 7.8, YS + 6.6, 7.4, 6, 46)
    for i in range(18): y = 1 + i * 1.05; B.kloda([hor(tau * .5, 7.2 - y * .045, y) + A(-1.1, 0, 0), hor(tau * .5, 7.2 - y * .045, y) + A(1.1, 0, 0)], .16, 5)
    for s in (-1, 1): B.kloda([A(s * 1.1, -.5, -7.3), A(s * 1.1, YS, -6.4)], .16, 6)
    M['straz'] = B
    # --- komin z gliny opleciony lina: podstawa w 0, wylot na 5,1
    B = Bryla(118); GL = hexc(0xb8794a) * 1.6; B.obrot([(1.02, 5.1), (1.22, 4.75), (.92, 4.35), (.98, 3.0), (1.25, .8), (1.35, -.6)], 14, GLADKA, GL, powt=1); B.obrot([(.01, 4.55), (.98, 5.05)], 14, GLADKA, .07, powt=1, na=A(0, -9, 0)); B.obrot([(1.06, 3.9), (1.06, 3.1)], 14, PAS, 1.05, T=[0, 1], powt=1)
    for y in (4.2, 2.8, 1.0): B.kloda([hor(tau * i / 14, 1.02 + .10 * (y < 2) * 2, y) for i in range(15)], .11, 5, GLADKA, 1., False)
    M['chimney'] = B
    # --- ognisko, pienki do siedzenia, ladunki tragarzy, pochodnia
    B = Bryla(119)
    for i in range(10): a = tau * i / 10; r = .42 + .16 * B.r.random(); kula(B, hor(a, 1.95, .16), r, .8 + .3 * B.r.random(), 7, KAMIEN, .75, 4)
    for i in range(6): a = tau * i / 6 + .2; B.kloda([hor(a, 1.35, .15), hor(a + .25, .12, 1.7)], [.24, .17], 7, DREWNO, A(.38, .33, .30))
    B.obrot([(.01, .12), (1.6, .05)], 10, GLADKA, WEGIEL, na=A(0, -9, 0)); [B.kloda([A(s * 2.3, -.4, 0), A(s * 2.2, 3.7, 0)], .15, 6) for s in (-1, 1)]; B.kloda([A(-2.5, 3.6, 0), A(2.5, 3.6, 0)], .10, 6); B.kloda([A(0, 3.6, 0), A(0, 2.9, 0)], .05, 4, GLADKA, .8, False); B.obrot([(.50, 2.9), (.62, 2.75), (.66, 2.3), (.42, 1.9), (.01, 1.82)], 11, GLADKA, .22, powt=1); M['campfire'] = B
    B = Bryla(120); B.kloda([A(-1.75, .7, 0), A(1.75, .74, 0)], [.74, .70], 10); [B.obrot([(.01, .0), (.68, .0)], 10, DESKI, 1.2, na=A(0, -1, 0)) for _ in ()]; [B.kloda([A(s * 1.0, .1, -.55), A(s * 1.0, .1, .55)], .22, 6, tint=.7) for s in (-1, 1)]; M['stool'] = B
    B = Bryla(121); kosz(B, 0, 0, 0, .78, 1.3, 1.05, OWOCE); [B.kloda([A(-.8, .5 + .5 * k, 0) + hor(tau * i / 8, 0) for i in range(2)], .05, 4) for k in ()]; M['crate'] = B
    B = Bryla(122); B.obrot([(.16, 1.95), (.30, 1.75), (.20, 1.5), (.62, 1.1), (.74, .55), (.5, .02)], 11, TKANINA, A(1.1, .98, .78), powt=1); B.kloda([hor(tau * i / 9, .24, 1.5) for i in range(10)], .08, 5, GLADKA, 1., False); M['sack'] = B
    B = Bryla(123); [B.belka(A(-2.7 + .1 * i, .16 + i * .24, (i - 1) * .12), A(2.7, .16 + i * .24, (i - 1) * .1), .34, .1, tint=.9 + .15 * i, obrot=UP) for i in range(3)]; [B.kloda([A(x, .35, .0) + A(0, .42 * math.cos(q), .44 * math.sin(q)) for q in np.linspace(0, tau, 9)], .06, 4, GLADKA, 1., False) for x in (-1.6, 1.6)]; M['plank'] = B
    B = Bryla(124); B.kloda([A(0, -1.25, 0), A(.03, .2, 0), A(0, 1.2, 0)], [.08, .10, .13], 6); B.kloda([A(0, .8, 0), A(0, 1.25, 0)], .17, 7, GLADKA, .55, True); M['torch'] = B
    # --- zgliszcza chaty na palach: zweglone pale, zapadniety podest, resztki plecionki i krokwie
    B = Bryla(125); W = WEGIEL * 2.2; r = B.r
    for i in range(10): a = tau * (i + .5) / 10; h = (6.6, 3.1, 7.0, 5.2, 1.6, 6.8, 2.4, 6.1, 4.3, 7.0)[i]; p = hor(a, 10.7); B.kloda([p - UP * 4, p + UP * h * .6 + hor(a + 1, .2), p + UP * h + hor(a + 2, .35)], [.72, .60, .34], 8, tint=W * (1.2 - .5 * (h < 4)))
    for i in range(13):   # polowa podlogi trzyma sie na palach i zwisa ku srodkowi
        x = lerp(-10.4, 10.4, i / 12.); z = math.sqrt(11.6 ** 2 - x * x); L = z * (.5 + .5 * r.random()); q = -1 if i < 8 else 1; B.belka(A(x, 6.6 - .5 * r.random(), q * z), A(x + r.random() - .5, lerp(5.2, .5, r.random() ** .6), q * (z - L)), .80, .13, DREWNO, W * (.9 + .8 * r.random()), obrot=UP)
    for i in (1, 2, 5, 8, 9):   # osmalone sciany
        a0, a1 = tau * (i - .5) / 12, tau * (i + .5) / 12; p, q = hor(a0, 10.0), hor(a1, 10.0); n = 7; g = [2.2 + 4.2 * r.random() for _ in range(n)]
        for z, k in ((0, 1), (.12, -1)): f = 1 - z / 10; P = [[lerp(p, q, u) * f + UP * (6.6 + (g[j] if v else 0)) for j, u in enumerate(np.linspace(0, 1, n))] for v in (1, 0)]; B.siatka(P, SCIANA, np.linspace(0, 5, n)[None], [[.0], [.9]], np.array([[W * .7] * n, [A(.62, .52, .42)] * n]).reshape(2 * n, 3)[:, None].repeat(1, 1).reshape(2, n, 3), ('kier', hor((a0 + a1) / 2, k))) if False else B.siatka(P, SCIANA, np.linspace(0, 5, n)[None], [[.0], [.9]], np.array([[.16] * n, [.5] * n]), ('kier', hor((a0 + a1) / 2, k)))
        B.kloda([p + UP * 6, p * 1.02 + UP * (9 + 3 * r.random())], [.45, .2], 7, tint=W)
    for i in range(11): a = tau * i / 11 + .2; L = .45 + .55 * r.random(); B.kloda([hor(a, 11.5, 9.0 - 6 * r.random()), hor(a + .1, 11.5 - 8.5 * L, 12.5 - 5.5 * r.random())], [.24, .12], 6, tint=W * (.8 + r.random()))
    B.kloda([A(.6, -1, .3), A(.2, 8, .1), A(-.7, 15.2, -.3)], [.62, .5, .26], 8, tint=W)
    for i in range(16): a = i * 2.4; d = 2 + 2.2 * math.sqrt(i); y = .25 + .5 * r.random(); v = r.random(2) - .5; B.kloda([hor(a, d, y) + A(v[0] * 5, .3, v[1] * 5), hor(a, d, y) - A(v[0] * 5, .1, v[1] * 5)], .2 + .2 * r.random(), 6, tint=W * (.7 + 1.2 * r.random()))
    for i in range(5): a = i * 1.35 + .5; B.pokrycie(lambda u, t, a=a, i=i: hor(a, 5 + 1.6 * i % 5, .35) + hor(a, lerp(2.4, -1.6, t), .5 + 1.2 * t) + hor(a + pi / 2, lerp(-2.6, 2.6, u)), 8, 2, .3, postrz=.9, zamk=False, tint=A(.42, .35, .28), na=hor(a, 5, -6))
    M['wreck'] = B
    # --- rusztowanie odbudowy z zerdzi wiazanych lina (przod wolny)
    B = Bryla(126); R = 13.0
    for i in range(1, 8):
        a = tau * i / 8; p = hor(a, R); B.kloda([p - UP * 1.5, p + UP * 8, p * .99 + UP * 16.4], [.26, .22, .16], 6)
        for y in (6.0, 11.2): B.kloda([p + UP * (y - .55), p + UP * (y + .3)], .33, 7, GLADKA, 1., False)
        if i < 7:
            q = hor(a + tau / 8, R)
            for y in (6.0, 11.2):
                B.kloda([p * 1.0 + UP * y, q + UP * y], .15, 6); B.kloda([p + UP * (y + 2.4), q + UP * (y + 2.4)], .10, 5)
                for k in range(3): f = .93 - k * .05; B.belka(p * f + UP * (y + .25), q * f + UP * (y + .25), .30, .09, tint=.95 + .1 * k, obrot=UP)
            if i % 2: B.kloda([p + UP * .5, q + UP * 6.0], .13, 5); B.kloda([q + UP * 6.2, p + UP * 11.2], .13, 5)
    for y0, y1, a in ((0, 6.2, 2.36), (6.2, 11.4, 3.9)):
        c = hor(a, R + .8); b = np.cross(UP, hor(a)); [B.kloda([c + b * s * .7 + hor(a, 1.0) + UP * (y0 - .4), c + b * s * .7 - hor(a, .5) + UP * (y1 + 1.6)], .12, 5) for s in (-1, 1)]
        for i in range(8): f = i / 7.; B.kloda([c + hor(a, lerp(1.0, -.4, f)) - b * .8 + UP * lerp(y0 + .5, y1 + .8, f), c + hor(a, lerp(1.0, -.4, f)) + b * .8 + UP * lerp(y0 + .5, y1 + .8, f)], .08, 5)
    kosz(B, *hor(1.9, R * .9, 6.4), .6, .9); M['scaffold'] = B
    # --- swiecace oczy masek i nasienie studni (partia bez cienia, jasnosc rosnie noca)
    for k, o in blask.items():
        B = Bryla(130)
        for c, r in o: kula(B, np.asarray(c, float), r, hexc(0x38f0d0) * 1.7, 8, sy=1.45 if k == 'well' else .8, m=5 if k == 'well' else 4)
        M['blask_' + k] = B
    # --- proste obrysy dla kamery
    K = {}; b = Bryla()
    for q in (-1, 1): b.obrot([(.1, 25.4), (3, 21.4), (7.8, 18.4), (6.6, 17.6), (6.6, 10), (.1, 10)], 9, 7, 1., (q * 19., 0), 1)
    b.siatka([[A(x, 10.6 if abs(x) > 10 else 9.9, z) for x in (-13, -6, 6, 13)] for z in (-1.8, 1.8)], 7, 0., 0., 1., ('kier', UP)); K['brama'] = b.wynik()
    b = Bryla(); b.obrot([(.1, 13), (2, 9), (4.7, 2.2), (4.9, -1)], 9, 7, 1., powt=1); K['well'] = b.wynik()
    b = Bryla(); b.obrot([(.1, 9.2), (6.0, 5.3), (4.6, 5.2), (4.6, -1)], 4, 7, 1., powt=1, kat=pi / 4); K['stall'] = b.wynik()
    b = Bryla(); b.obrot([(.1, 34.5), (3, 29.6), (7.9, 26.6), (6.8, 26), (6.8, 18.8), (.1, 18.8)], 9, 7, 1., powt=1); K['straz'] = b.wynik()
    return M, K
