# OSTANCE: rekwizyty calej planety (dawne assets/p_*.glb: glaz, krysztal, filar, grzyb), osobne dla kazdego swiata. Bryly z pola odleglosci na atlasie lasu tego swiata.
# Srodek podstawy w (0, 0, 0); promien bryly na wysokosci bohatera = promien kolizji z free.js (szerokosc dawnego modelu * CF): glaz .31, krysztal .154, filar .13, grzyb .21 wysokosci.
# Snieg, mech i piasek na polkach naklada shader (motion/ostance.js), tu jest sama skala.
import numpy as np, math
from rosliny_lib import *
import bryly_lib as B
szum = B.szum
def _plaszczyzny(P, c, r, seed, n, lo=.66, hi=.92):
    """elipsoida scieta plaszczyznami: naturalne sciany odlupanej skaly"""
    g = np.random.default_rng(seed); d = B.elipsoida(P, c, r)
    for k in range(n):
        v = g.normal(0, 1, 3); v[1] *= .55; v /= np.linalg.norm(v); w = float(np.linalg.norm(v * np.asarray(r))) * g.uniform(lo, hi); d = B.smax(d, (P - np.asarray(c, float)) @ v - w, .8)
    return d
def pole_glazu(seed, H=40., r=11.5):
    """wysoki glaz z odlupanymi scianami, pekniecie na skos, dwa mniejsze oparte o nasade"""
    g = np.random.default_rng(seed); a = g.uniform(0, 6.28); k = g.uniform(-.25, .25, 2)
    def f(P):
        Q = P + np.stack([1.1 * szum(P / 9., seed), 0 * P[..., 0], 1.1 * szum(P / 9., seed + 1)], -1); Q[..., 0] -= k[0] * Q[..., 1] * .4; Q[..., 2] -= k[1] * Q[..., 1] * .4
        d = _plaszczyzny(Q, (0, H * .40, 0), (r * 1.18, H * .64, r * 1.02), seed, 13)
        for q, (s, h) in enumerate(((.62, .42), (.48, .26))): b = a + 2.2 * q + .4; d = B.smin(d, _plaszczyzny(Q, (math.cos(b) * r * .80, H * h * .3, math.sin(b) * r * .80), (r * s, H * h * .72, r * s * .9), seed + 7 + q, 9), .7)
        t = (Q[..., 0] * math.cos(a) + Q[..., 2] * math.sin(a)) + .42 * (Q[..., 1] - H * .55) + 1.3 * szum(P / 6., seed + 3); d = np.maximum(d, 1.15 - np.abs(t) - np.clip(H * .30 - Q[..., 1], 0, 9) * .2)   # pekniecie
        w = Q[..., 1] / 3.4 + .5 * szum(P / 13., seed + 4); d = d + .38 * smooth(.32, .5, np.abs(w - np.round(w))) + .40 * szum(P / 3.1, seed + 5); return d, 0 * d.astype(int)
    return f, (-r * 2.1, -4, -r * 2.1), (r * 2.1, H * 1.12, r * 2.1)
def pole_igiel(seed, H=90., r=13., n=8):
    """seraki: grupa ostro scietych slupow lodu, najwyzszy w srodku, boczne odchylone"""
    g = np.random.default_rng(seed); I = []
    for k in range(n):
        a = k * 2.399963 + g.uniform(-.3, .3); q = 0 if k == 0 else (.62 if k < 5 else 1.) * r; h = H if k == 0 else H * g.uniform(.34, .74) * (1. if k < 5 else .55); I.append((q * math.cos(a), q * math.sin(a), a, h, (.52 if k == 0 else g.uniform(.27, .40)) * r, g.uniform(0, 6.28), g.uniform(.10, .20) if k else .03, g.uniform(.5, 1.1), g.uniform(0, 6.28)))
    def f(P):
        d = None
        for x, z, a, h, w, o, l, s, b in I:
            X = P[..., 0] - x - math.cos(a) * l * P[..., 1]; Z = P[..., 2] - z - math.sin(a) * l * P[..., 1]; y = P[..., 1]; m = -1e9
            for j in range(6): t = o + j * 1.0472; m = np.maximum(m, X * math.cos(t) + Z * math.sin(t) - w * (1 + .12 * math.sin(j * 2.4 + o)) * (1.12 - .66 * np.clip(y / h, 0, 1.2)))
            m = np.maximum(m, (y - h * .84) * .5 + s * .95 * (X * math.cos(b) + Z * math.sin(b))); d = m if d is None else np.minimum(d, m)   # sciety skosem czubek
        d = B.smin(d, B.elipsoida(P, (0, -1, 0), (r * 1.25, 6.5, r * 1.25)) + 1.2 * szum(P / 5., seed), 2.5)   # zaspa lodowego gruzu u stop
        w = P[..., 1] / 6.2 + .7 * szum(P / 17., seed + 1); return d + .22 * smooth(.40, .5, np.abs(w - np.round(w))) + .25 * szum(P / 7., seed + 2), 0 * d.astype(int)
    return f, (-r * 2.6, -4, -r * 2.6), (r * 2.6, H * 1.1, r * 2.6)
def pole_slupa(seed, H=70., r=8.6):
    """skalna iglica: kilka zrosnietych lusek roznej wysokosci, scietych skosem, waska szczelina miedzy nimi, osypisko u stop"""
    g = np.random.default_rng(seed); I = [(0, 0, 1., .92, .02, 0.)] + [(math.cos(a) * r * .62, math.sin(a) * r * .62, h, w, l, a) for a, h, w, l in ((.7, .74, .62, .05), (2.5, .55, .66, .07), (4.0, .86, .50, .03), (5.3, .36, .58, .10))]
    def f(P):
        y = P[..., 1]; d = None; W = szum(P / 11., seed)
        for k, (x, z, h, w, l, a) in enumerate(I):
            X = P[..., 0] - x - math.cos(a) * l * y; Z = P[..., 2] - z - math.sin(a) * l * y; u = np.clip(y / (H * h), 0, 1.1); R = r * w * (1.05 - .62 * u ** 1.4); m = -1e9
            for q in range(5): t = k * 1.1 + q * 1.2566 + .3 * math.sin(q * 3 + k); m = np.maximum(m, X * math.cos(t) + Z * math.sin(t) - R * (1 + .14 * math.sin(q * 2.7 + k)))
            b = a + 2.4 + k; m = np.maximum(m, (y - H * h * .93) * .6 + .8 * (X * math.cos(b) + Z * math.sin(b)) + 1.2 * W); d = m if d is None else np.minimum(d, m + .25)
        for q in range(4): b = q * 1.6 + seed; d = B.smin(d, _plaszczyzny(P, (math.cos(b) * r * 1.35, .6, math.sin(b) * r * 1.35), (r * (.55 - .08 * q), r * (.50 - .07 * q), r * .46), seed + 20 + q, 8), .5)
        w = (y + .25 * P[..., 0]) / 4.6 + .6 * W; return d + .42 * smooth(.34, .5, np.abs(w - np.round(w))) + .7 * szum(P / 6., seed + 1) + .35 * szum(P / 2.5, seed + 2), 0 * d.astype(int)
    return f, (-r * 2.6, -4, -r * 2.6), (r * 2.6, H * 1.06, r * 2.6)
def pole_grzyba(seed, H=40., r=8.4):
    """grzyb skalny: wiatr z piaskiem podcial nasade, na szyjce lezy szeroka plyta twardszej warstwy"""
    U = np.array([0, .07, .22, .40, .56, .64, .70, .82, .93, 1.0]); Rr = np.array([1.55, 1.25, .98, .74, .70, 1.05, 1.75, 1.95, 1.62, .85])
    def f(P):
        y = P[..., 1]; X = P[..., 0] - 1.4 * np.sin(y / H * 2.2 + seed); Z = P[..., 2] - 1.1 * np.sin(y / H * 1.9 + 2); a = np.arctan2(Z, X); W = szum(P / 13., seed); w = y / 4.4 + .5 * W; u = np.clip((y + 1.6 * W) / H, 0, 1)
        d = np.hypot(X, Z) - r * np.interp(u, U, Rr) * (1 + .11 * np.sin(a * 2 + seed) + .07 * np.sin(a * 5 + 1)) + .7 * smooth(.32, .5, np.abs(w - np.round(w))) + .8 * szum(P / 6., seed + 1) + .3 * szum(P / 2.6, seed + 2); d = np.maximum(d * .8, y - H * .985)
        for q in range(2): b = q * 2.6 + seed; d = B.smin(d, _plaszczyzny(P, (math.cos(b) * r * 1.7, .8, math.sin(b) * r * 1.7), (r * (.60 - .16 * q), r * (.46 - .1 * q), r * .5), seed + 30 + q, 8), .5)
        return d, 0 * d.astype(int)
    return f, (-r * 2.7, -4, -r * 2.7), (r * 2.7, H * 1.06, r * 2.7)
def pole_menhirow(seed, H=40., r=6.2):
    """trzy ciosane kamienie stojace, najwyzszy pochylony, u stop przewrocony czwarty"""
    def f(P):
        d = None
        for k, (x, z, h, w, t, lx, lz, o) in enumerate(((0, 0, H, r * .74, r * .46, .05, .03, .3), (r * 1.15, -r * .55, H * .66, r * .52, r * .36, -.09, .05, 1.2), (-r * .95, -r * .85, H * .50, r * .48, r * .34, .08, .10, -.6))):
            X, y, Z = P[..., 0] - x - lx * P[..., 1], P[..., 1], P[..., 2] - z - lz * P[..., 1]; c, s = math.cos(o), math.sin(o); X, Z = X * c + Z * s, Z * c - X * s; u = np.clip(y / h, 0, 1); q = np.stack([X / (1 - .30 * u ** 2), y, Z / (1 - .22 * u)], -1); m = B.pudlo(q, (0, h * .5 - 3, 0), (w, h * .5 + 3, t), 1.1) + .16 * np.abs(X) * (y > h * .8); d = m if d is None else np.minimum(d, m)
        q = P - np.array([r * .5, .9, r * 1.5]); c, s = math.cos(.5), math.sin(.5); d = np.minimum(d, B.pudlo(np.stack([q[..., 0] * c + q[..., 2] * s, q[..., 1] - .06 * q[..., 0], q[..., 2] * c - q[..., 0] * s], -1), (0, 0, 0), (r * 1.25, 1.5, r * .42), .7)); d = B.smin(d, B.elipsoida(P, (0, -1.8, 0), (r * 2.1, 3.2, r * 1.9)) + .6 * szum(P / 3., seed), 1.2)
        rowki = .35 * smooth(.25, .0, np.abs(np.hypot(P[..., 0], P[..., 1] - H * .62) - 2.1) - .1) * (P[..., 2] > 0); return d + rowki + .55 * szum(P / 4.6, seed + 1) + .22 * szum(P / 1.9, seed + 2), 0 * d.astype(int)
    return f, (-r * 2.6, -4, -r * 2.6), (r * 2.6, H * 1.08, r * 2.6)
def pole_kikuta(seed, H=46., r=9.6):
    """zlamany pradawny pien: rozlozyste nabiegi, wypruchniale wnetrze z wejsciem, postrzepiona korona zlomu"""
    def f(P):
        y = P[..., 1]; X = P[..., 0] - 1.5 * np.sin(y * .07); Z = P[..., 2] - 1.2 * np.sin(y * .06 + 1); a = np.arctan2(Z, X); q = np.hypot(X, Z); st = 1 + 1.05 * np.exp(-np.clip(y, -2, 99) / 5.5) * (.42 + .58 * np.abs(np.sin(a * 3.5 + .6))) ; R = r * st * (1 - .20 * np.clip(y / H, 0, 1)) * (1 + .055 * np.sin(a * 7 + 1.2 * np.sin(y * .09)) + .035 * np.sin(a * 13 + y * .05))
        d = q - R + .7 * szum(P / np.array([2.4, 9., 2.4]), seed) + .9 * szum(P / 8., seed + 1); zlom = H * (.74 + .13 * np.sin(a * 1. + 1.1) + .07 * np.sin(a * 4 + 2) + .055 * np.abs(np.sin(a * 9.5))); d = B.smax(d, (y - zlom) * .7, .6)
        pust = np.maximum(q - R * .66 - .8 * szum(P / 5., seed + 2), 1.5 - y); we = np.hypot((X * math.cos(1.1) - Z * math.sin(1.1)) / 1.0, (y - 5.5) / 2.1) - 2.9; we = np.maximum(we, -(X * math.sin(1.1) + Z * math.cos(1.1))); d = B.smax(d, -np.minimum(pust, np.maximum(we, q - R * 1.6)), .7); m = np.where((pust < .9) & (y > 1.2) | (y > zlom - 1.2), 1, 0); return d * .8, m
    return f, (-r * 2.6, -4, -r * 2.6), (r * 2.6, H * 1.02, r * 2.6)
def nieszczelne(g, H):
    """krawedzie, ktore po sklejeniu wierzcholkow nie maja dokladnie dwoch scian: pekanie (motion/fracture.js) wymaga bryly zamknietej"""
    d, I = g.out(); q = np.round(d['p'] / H * 4096).astype(np.int64); _, w = np.unique(q, axis=0, return_inverse=True); T_ = w.ravel()[np.asarray(I).reshape(-1, 3)]; T_ = T_[(T_[:, 0] != T_[:, 1]) & (T_[:, 1] != T_[:, 2]) & (T_[:, 0] != T_[:, 2])]
    e = np.sort(np.concatenate([T_[:, [0, 1]], T_[:, [1, 2]], T_[:, [2, 0]]]), 1); _, n = np.unique(e, axis=0, return_counts=True); return int((n % 2 == 1).sum()), int((n > 2).sum())
def ostaniec(pole, mat, h, dodaj=None):
    """(parametry, lod) -> siatka i opis, jak w ROD; LOD 1 = daleko (motion/prop-lod.js, dalej niz 430 j.)"""
    def buduj(s, lod):
        g = G(); f, lo, hi = pole(**{k: v for k, v in s.items() if k not in ('kra',)}); lo = np.array(lo, float) - [0, 6, 0]; f0 = f; e = .42 * h
        def f(P):   # plaskie dno 3 j. pod gruntem (bryla zamknieta); srednia z szesciu sasiednich probek usuwa cienkie styki, na ktorych pekniecie nie ma strony
            d0, m = f0(P); d = d0 * .28 + .12 * sum(f0(P + v)[0] for v in np.concatenate([np.eye(3), -np.eye(3)]) * e); return B.smax(d, -3. - P[..., 1], .5), m
        naj = None
        for proba in range(1 if lod else 7):
            g = G(); k = h * (1, 2.7)[lod] * (1 + .013 * proba); V, N, t = B.siatka_pola(g, f, lo + .11 * proba, hi, k, mat, dno=-99., szczelna=True); zle = nieszczelne(g, float(V[:, 1].max()))
            if naj is None or zle < naj[0]: naj = (zle, proba, g, V, N, t)
            if zle[0] == 0 and zle[1] < 12: break
        zle, proba, g, V, N, t = naj
        if lod == 0: print('KROK szczelnosc', s, 'proba', proba, 'otwarte', zle, flush=True)
        if dodaj: dodaj(g, V, N, lod, s)
        return g, dict(H=round(float(V[:, 1].max()), 1), r=round(float(np.hypot(V[:, 0], V[:, 2])[(V[:, 1] > 2) & (V[:, 1] < 7)].max()), 2), zasieg=round(float(np.hypot(V[:, 0], V[:, 2]).max()), 1), korona=0)
    return buduj
