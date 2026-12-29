"""Ciało APEPA: segment, ogon i złoty pierścień. Kształt segmentu jest w układzie: x bok, y grzbiet, z = 0..1 wzdłuż ciała (0 od strony głowy).
Gra wygina każdy segment po wspólnej krzywej sąsiadów (motion/boss-forms.js), więc brzeg z=1 jednego segmentu jest brzegiem z=0 następnego i nie ma szczelin.
blender -b --factory-startup --python tools/assets/bossy/apep.py -- <katalog roboczy>        całość: sh tools/assets/bossy/budowa.sh"""
import os, sys, math
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from lib import *
W = sys.argv[sys.argv.index('--') + 1]; os.makedirs(W, exist_ok=True)
TX, TY = 2048, 1024; SKORA, OBR = (0, 0, 2048, 560), (0, 592, 2048, 176); KIKUT, KOLEC, ZLOTO = (0, 800, 224, 224), (256, 800, 512, 224), (800, 800, 512, 224); PAD = 10
WI, KO = 4, 20                                    # rzędy i kolumny łuski na segment (parzyste: wzór schodzi się z sąsiadem)
czarny, zloty, brzuch, gleb = lin('#0b0c10'), lin('#d9a336'), lin('#3a2413'), lin('#120709')
def szum(TH, S, k):   # schodzi się na obu brzegach
    f = lambda s: fbm2(np.cos(TH) * k + s * k * .9 + 40, np.sin(TH) * k + s * k * .5 + 40)
    q = sm(0, 1, S); return f(S) * (1 - q) + f(S - 1) * q
def skora():
    x, y, w, h = SKORA; th = (np.arange(w) + .5) / w * 2 * np.pi; t = (np.arange(h) + .5 - PAD) / (h - 2 * PAD); TH, S = np.meshgrid(th, t)
    a = TH / (2 * np.pi) * KO; b = S * WI; u, v = a + b, a - b; iu, iv = np.floor(u), np.floor(v); fu, fv = u - iu, v - iv
    e = np.minimum(np.minimum(fu, 1 - fu), np.minimum(fv, 1 - fv)); ca, cb = (iu + iv) / 2 + .5, (iu - iv) / 2; los = hash2(np.round(ca * 2) % (2 * KO), np.round(cb * 2) % (2 * WI))
    kop = np.sqrt(np.clip(16 * fu * (1 - fu) * fv * (1 - fv), 0, 1)); e = e + .01 * szum(TH, S, 5); tyl = fu - fv       # kopuła łuski; tyl: -1 przód, +1 tył (zachodzi na następną)
    ht = .1 * kop + .03 * sm(.0, .06, e) + .03 * tyl * kop + .02 * (los - .5) * kop; szew = 1 - sm(.018, .042, e)
    col = mix(np.ones(TH.shape + (3,)) * czarny, lin('#1d2030'), (.25 + .75 * los) * kop); col = mix(col, zloty, szew); met = mix1(.3, 1, szew); ro = mix1(.36 + .12 * los, .44, szew)
    up = np.abs(ang(TH - np.pi / 2)); dn = np.abs(ang(TH + np.pi / 2))
    # brzuch: dwie szerokie tarcze na segment, krawędź złota
    k = (S * 2) % 1; bok = .82 + .05 * np.cos(k * 2 * np.pi); m = 1 - sm(bok - .02, bok + .01, dn); kr = np.minimum(np.minimum(k, 1 - k) * .72, (bok - dn)); sz = 1 - sm(.012, .026, kr); c = mix(np.ones(TH.shape + (3,)) * brzuch, lin('#7a5122'), .5 * sm(.1, 1, k) + .3 * szum(TH, S, 7))
    ht = mix1(ht, .03 * sm(.0, .06, kr) + .07 * k * sm(.0, .05, 1 - k) + .012 * np.cos(dn * 8), m); col = mix(col, mix(c, zloty, sz), m); met = mix1(met, mix1(.35, 1, sz), m); ro = mix1(ro, .42, m); kr2 = (1 - sm(.008, .022, np.abs(dn - bok))); col = mix(col, zloty, kr2); met = mix1(met, 1, kr2); ht = ht + .03 * kr2
    # grzbiet: rząd dużych tarcz pod kolcami
    k = (S * 2 + .15) % 1; sz_ = .26 * (1 - .55 * np.abs(k - .45) * 1.2); m = 1 - sm(sz_ - .02, sz_ + .01, up); kr = np.minimum(np.minimum(k, 1 - k) * .72, sz_ - up); sz = 1 - sm(.01, .024, kr); c = mix(np.ones(TH.shape + (3,)) * czarny, lin('#2b2f44'), sm(.0, .25, kr))
    ht = mix1(ht, .1 * sm(0, .09, kr) + .06 * (1 - up / .3), m); col = mix(col, mix(c, zloty, sz), m); met = mix1(met, mix1(.35, 1, sz), m); ro = mix1(ro, .38, m)
    ry = .012 * szum(TH, S, 30); ht = ht + ry * .35; ro = ro + ry * 3
    return ht, col, met, ro, (2 * np.pi / w, 1.42 / (h - 2 * PAD))
def obrecz():
    x, y, w, h = OBR; U, V_ = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); n = 24; c = U * n; i = np.floor(c); f = c - i; q = np.abs(V_ - .5) * 2
    rama = sm(.6, .64, q) * (1 - sm(.86, .9, q)); fx, fy = (f - .5) * 1.25, (V_ - .5) * 1.0; kind = i % 4
    dysk = 1 - sm(.0, .03, np.abs(np.hypot(fx, fy) - .17) - .035); kropka = 1 - sm(.07, .1, np.hypot(fx, fy)); zyg = 1 - sm(.03, .06, np.abs(fy * 1.1 - .13 * (np.abs(((f * 3) % 1) - .5) * 4 - 1))); zyg = np.maximum(zyg, 1 - sm(.03, .06, np.abs(fy * 1.1 - .16 - .06 * (np.abs(((f * 3) % 1) - .5) * 4 - 1))))
    ankh = np.maximum(1 - sm(.03, .05, np.abs(np.hypot(fx * 1.2, fy + .11) - .085) - .012), np.maximum((np.abs(fx) < .028) * (fy > -.02) * (fy < .25), (np.abs(fy - .02) < .028) * (np.abs(fx) < .15))); trzc = ((np.abs(((f * 5) % 1) - .5) < .2) & (np.abs(fy) < .2) & (np.abs(fx) < .4)) * 1.
    zn = np.select([kind == 0, kind == 1, kind == 2], [np.maximum(dysk, kropka), zyg, ankh], trzc); ram = 1 - sm(.0, .03, np.minimum(f, 1 - f) - .01); ryt = np.maximum(zn, ram) * (q < .56)
    ht = .05 * rama - .07 * ryt + .02 * fbm2(U * 60, V_ * 6, (0, 0)) * .4 - .05 * sm(.94, 1, q); col = mix(np.ones(U.shape + (3,)) * zloty, lin('#1b0e06'), .92 * ryt); col = mix(col, lin('#f3cc6a'), .5 * rama); zuz = sm(.1, .6, fbm2(U * 30 + 7, V_ * 5, (0, 0))); col = mix(col, lin('#8a5a18'), .45 * zuz)
    return ht, col, mix1(1, .5, ryt), .38 + .2 * zuz + .25 * ryt, (2 * np.pi / w, .34 / h)
def reszta(r, kto):
    x, y, w, h = r; U, V_ = np.meshgrid((np.arange(w) + .5) / w, (np.arange(h) + .5) / h); o = np.ones(U.shape + (3,))
    if kto == 'kikut':   # przekrój ciała: łuska, ciemne mięso, żarzący się rdzeń
        r_ = np.hypot(U - .5, V_ - .5) * 2; a = np.arctan2(V_ - .5, U - .5); n = fbm2(np.cos(a) * 3 + r_ * 4, np.sin(a) * 3 + 5, None); wl = np.abs(np.sin(a * 9 + 3 * n)); c = mix(o * gleb, lin('#4a1410'), .7 * wl * sm(.2, .5, r_)); c = mix(c, lin('#ff7a2a'), 1 - sm(.1, .42 + .1 * n, r_)); c = mix(c, zloty, sm(.86, .9, r_) * (1 - sm(.95, .97, r_)))
        return .1 * wl * sm(.2, .5, r_) - .2 * (1 - sm(.1, .5, r_)) + .1 * sm(.84, .9, r_), c, sm(.86, .9, r_), .6 - .2 * sm(.86, .9, r_), (2 / w, 2 / h)
    p = np.abs(U - .5) * 2; pr = np.abs(((V_ * 7 + .25 * p) % 1) - .5) * 2; ht = .05 * (1 - p) + .03 * sm(.0, .25, pr); k = sm(.4, .62, V_ + .12 * p) if kto == 'kolec' else o[..., 0]; c = mix(mix(o * czarny, lin('#262a3c'), 1 - p), zloty, k); c = c * (.55 + .45 * sm(.0, .22, pr))[..., None]
    return ht, c, .35 + .65 * k, .38 + .1 * (1 - sm(0, .2, pr)), (.6 / w, 1. / h)
def tekstury():
    col = np.zeros((TY, TX, 3)); nor = np.zeros((TY, TX, 3)) + [.5, .5, 1]; orm = np.ones((TY, TX, 3)) * [1, .5, .5]
    for r, q in ((SKORA, skora()), (OBR, obrecz()), (KIKUT, reszta(KIKUT, 'kikut')), (KOLEC, reszta(KOLEC, 'kolec')), (ZLOTO, reszta(ZLOTO, 'zloto'))):
        x, y, w, h = r; ht, c, m, ro, (du, dv) = q; wrap = r in (SKORA, OBR); cav = zaglebienia(ht, wrap); s = (slice(y, y + h), slice(x, x + w)); col[s] = enc(c * (.45 + .55 * cav)[..., None]); nor[s] = normalne(ht, du, dv, wrap); orm[s] = np.stack([cav, np.clip(ro, .08, 1), np.clip(m, 0, 1)], -1)
    return {n: obraz('apep_' + n, a, W, n == 'kolor') for n, a in dict(kolor=col, normalne=nor, orm=orm).items()}
def uv(r, u, v, pad=0): x, y, w, h = r; return ((x + u * w) / TX, 1 - (y + pad + v * (h - 2 * pad)) / TY)
# przekrój: spłaszczony brzuch, lekko uniesiony grzbiet
def prz(th): c, s = math.cos(th), math.sin(th); r = 1 + .05 * max(0, s) ** 6 - .1 * max(0, -s) ** 3; return c * r * (1 + .03 * abs(c)), s * r
def tuba(M, n, rz, prof=None, kap=(1, 1)):
    pr = prof or (lambda t: 1.); siat = []
    for j in range(rz + 1):
        t = j / rz; siat.append([M.v((*[q * pr(t) for q in prz(2 * math.pi * i / n)], t)) for i in range(n)])
    for j in range(rz):
        for i in range(n):
            k = (i + 1) % n; q = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]; M.f([siat[j][i], siat[j + 1][i], siat[j + 1][k], siat[j][k]], [uv(SKORA, a / n, b / rz, PAD) for a, b in q])
    for t, on in ((0, kap[0]), (1, kap[1])):
        if not on: continue
        kr = [M.v((*[q * .985 * pr(t) for q in prz(2 * math.pi * i / n)], t)) for i in range(n)]; sr = M.v((0, 0, t + (.12 if t < .5 else -.12)))
        for i in range(n):
            k = (i + 1) % n; g = lambda a: uv(KIKUT, .5 + .49 * math.cos(2 * math.pi * a / n), .5 + .49 * math.sin(2 * math.pi * a / n)); tri = ([kr[k], kr[i], sr], [g(i + 1), g(i), uv(KIKUT, .5, .5)]) if t > .5 else ([kr[i], kr[k], sr], [g(i), g(i + 1), uv(KIKUT, .5, .5)]); M.f(tri[0][::-1], tri[1][::-1])
def kolec(M, t, h, dl, sz, y0=.98, x0=0, kat=0, rect=KOLEC, n=4):
    """płetwa-kolec odchylony ku ogonowi: przekrój rombu, 4 stacje; z w jednostkach długości segmentu"""
    prev = None; ca, sa = math.cos(kat), math.sin(kat)
    for j in range(n):
        q = j / (n - 1); y = h * (q ** .85); z = t + dl * (.15 * q + .85 * q * q); s = sz * (1 - q) ** .8; g = dl * .55 * (1 - q) ** .9
        pk = [(s, 0, z), (0, 0, z + g), (-s, 0, z), (0, 0, z - g * .8)] if q < 1 else [(0, 0, z)]; ids = [M.v((x0 + a * ca - (y0 + y) * sa, a * sa + (y0 + y) * ca, c)) for a, _, c in pk]
        if prev:
            for i in range(4):
                k = (i + 1) % 4; U = [0, .5, 1, .5]; a, b = (j - 1) / (n - 1), q
                if len(ids) == 4: M.f([prev[i], prev[k], ids[k], ids[i]], [uv(rect, U[i], a), uv(rect, U[k], a), uv(rect, U[k], b), uv(rect, U[i], b)])
                else: M.f([prev[i], prev[k], ids[0]], [uv(rect, U[i], a), uv(rect, U[k], a), uv(rect, .5, 1)])
        prev = ids
def main():
    czysto(); IM = tekstury(); mat = material('apep_cialo', IM); obs = []
    M = Siatka(); tuba(M, 30, 6); kolec(M, .22, .5, .62, .13); kolec(M, .74, .3, .4, .09); [kolec(M, .5, .16, .34, .06, .97, 0, s * .42) for s in (1, -1)]; obs.append(M.obiekt('segment', mat))
    M = Siatka(); n = 36; pro = [(.335, .97), (.35, 1.1), (.385, 1.135), (.5, 1.115), (.615, 1.135), (.65, 1.1), (.665, .97)]; siat = [[M.v((*[q * r for q in prz(2 * math.pi * i / n)], z)) for i in range(n)] for z, r in pro]
    for j in range(len(pro) - 1):
        for i in range(n): k = (i + 1) % n; g = lambda a, b: uv(OBR, a / n, min(1, max(0, (pro[b][0] - .335) / .33)), 2); M.f([siat[j][i], siat[j + 1][i], siat[j + 1][k], siat[j][k]], [g(i, j), g(i, j + 1), g(i + 1, j + 1), g(i + 1, j)])
    [kolec(M, .5, .34, .3, .15, 1.08, 0, k * math.pi / 2 + math.pi / 4, ZLOTO) for k in (0, 3)]; kolec(M, .46, .62, .55, .17, 1.05, rect=ZLOTO); obs.append(M.obiekt('pierscien', mat))
    M = Siatka(); tuba(M, 20, 14, lambda t: max(.0, (1 - t) ** .75 * (1 + .25 * math.sin(t * 3.1))) + .012, (1, 0))
    for k in range(5): t = .1 + k * .15; kolec(M, t, .55 * (1 - t), .1, .1 * (1 - t), .95 * (1 - t) ** .75)
    for s in (0, 1, -1): kolec(M, .8, .95 if s == 0 else .7, .2, .16, .1, 0, s * 1.9, ZLOTO)
    obs.append(M.obiekt('ogon', mat)); zapisz(obs, W, 'apep_cialo')
main()
