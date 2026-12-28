# LASY BIOMOW: wspolna biblioteka roslin (numpy). Szkielet drzewa rosnie do punktow w obrysie korony (kolonizacja przestrzeni), grubosci galezi z sumy przekrojow,
# liscie to karty na koncowkach galezi (bez kul i rdzeni). Atrybuty jak w lesie NEMEI: TEXCOORD_1 = (waga galezi, faza), TEXCOORD_2 = (trzepot, swiecenie), COLOR_0 = AO*odcien/2, a = lisc.
# Biom: <biom>_rosliny.py -> import *, ustaw(kafle), ROD, PLIK, main().
import sys; sys.dont_write_bytecode = True
import os, json, math, struct
import numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'nemea'))
import siatka
from siatka import G, UP, nrm, lerp, smooth, grid, tile, frames, orient, tube, skin, bez, basis, ribbon, frondset, hang
try: import bpy
except ImportError: bpy = None
_lustro = siatka.skin
def skin(g, V, P, bark, w, col, moss, ao, m=None, mossy=None, v0=0):
    """powloka z kora powtarzana dookola (kafle kory sa okresowe w poziomie): bez lustrzanych odbic. Cienkie galezie zostaja przy zygzaku"""
    n, k = V.shape[:2]; seg = np.linalg.norm(np.diff(V, axis=1), axis=2); tot = np.maximum(seg.sum(1), 1e-6); q = np.median(tot) / siatka.PX
    if q < .8 or k < 6: return _lustro(g, V, P, bark, w, col, moss, ao, m, mossy, v0)
    m = min(max(1, int(round(q))), (k - 1) // 3); B = [int(round(j * (k - 1) / m)) for j in range(m + 1)]; du = np.empty_like(V); du[:, 1:-1] = V[:, 2:] - V[:, :-2]; du[:, 0] = V[:, 1] - V[:, -2]; du[:, -1] = du[:, 0]
    N, _ = orient(V, P[:, None], nrm(np.cross(np.gradient(V, axis=0), du)), grid(n, k)); cum = np.concatenate([np.zeros((n, 1)), np.cumsum(seg, 1)], 1); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); a, _, b, _ = siatka.T[bark]
    A0 = np.ones((n, k)) if ao is None else np.asarray(ao, float); A0 = A0 if A0.ndim == 2 else np.repeat(A0[:, None], k, 1)
    for j in range(m):
        c = slice(B[j], B[j + 1] + 1); kk = B[j + 1] - B[j] + 1; U = (cum[:, c] - cum[:, B[j]:B[j] + 1]) / np.maximum(cum[:, B[j + 1]:B[j + 1] + 1] - cum[:, B[j]:B[j] + 1], 1e-6); v = V[:, c].reshape(-1, 3); nn = N[:, c].reshape(-1, 3); I = grid(n, kk)
        fn = np.cross(v[I[:, 1]] - v[I[:, 0]], v[I[:, 2]] - v[I[:, 0]]); I = I if np.sum(fn * nn[I[:, 0]]) > 0 else I[:, ::-1]; C = np.ones((n, kk, 4)); C[..., 3] = 0; C[..., :3] = np.asarray(col) * A0[:, c][..., None]; W = np.zeros((n, kk, 2)); W[..., 0] = np.asarray(w[0], float).reshape(-1, 1) if np.ndim(w[0]) else w[0]; W[..., 1] = w[1]
        g.add(v, nn, np.stack([a + .0015 + (b - a - .003) * U, np.repeat((L / siatka.VX + v0)[:, None], kk, 1)], -1).reshape(-1, 2), W.reshape(-1, 2), (0, 0), C.reshape(-1, 4), I)
siatka.skin = skin
tile = lambda n, u, v, ins=.004: siatka.tile(n, np.asarray(u, float), np.asarray(v, float), ins)
gen = lambda *k: np.random.default_rng([abs(int(x)) for x in k])
hor = lambda a: np.array([math.cos(a), 0, math.sin(a)])
def ustaw(kafle): siatka.T.clear(); siatka.T.update(kafle); siatka.T.setdefault('kora_s', next(iter(kafle.values())))
A = {}

# ------------------------------------------------------------------------------------------------- szkielet
class Szkielet:
    """wezly: polozenie, rodzic, konar (numer glownej galezi)"""
    def __init__(s, p0): s.P = [np.array(p0, float)]; s.par = [-1]; s.kon = [0]
    def add(s, p, par, kon=None): s.P.append(np.array(p, float)); s.par.append(par); s.kon.append(s.kon[par] if kon is None else kon); return len(s.P) - 1
    def tor(s, start, punkty, kon):
        k = start
        for p in punkty: k = s.add(p, k, kon)
        return k

def kolonizuj(sk, cele, krok=2.4, zasieg=16, kill=4.2, trop=.10, rng=None, od=1, maks=160):
    """galezie dorastaja do celow; od = pierwszy wezel, z ktorego wolno rosnac"""
    cele = np.array(cele, float); rng = rng or gen(1); zywe = np.ones(len(cele), bool); ile = np.zeros(len(sk.P), int)
    for _ in range(maks):
        if not zywe.any(): break
        P = np.array(sk.P); C = cele[zywe]; d = np.linalg.norm(C[:, None] - P[None, od:], axis=2); k = d.argmin(1) + od; m = d.min(1); ok = m < zasieg
        if not ok.any(): zasieg *= 1.4; continue
        nowe = 0
        for w in np.unique(k[ok]):
            sel = ok & (k == w); v = nrm(C[sel] - P[w]).sum(0); n = np.linalg.norm(v)
            if n < .25: v = v + rng.normal(size=3) * .5
            prev = nrm(P[w] - P[sk.par[w]]) if sk.par[w] >= 0 else UP; v = nrm(nrm(v) + prev * .42 + UP * trop + rng.normal(0, .13, 3)); q = P[w] + v * krok
            if len(ile) <= w: ile = np.append(ile, np.zeros(w + 1 - len(ile), int))
            if ile[w] >= 4 or np.min(np.linalg.norm(np.array(sk.P) - q, axis=1)) < krok * .45: cele[np.flatnonzero(zywe)[sel]] += rng.normal(0, 1.2, (sel.sum(), 3)); ile[w] += 1; continue
            sk.add(q, int(w)); ile[w] += 1; nowe += 1
        P = np.array(sk.P); d = np.linalg.norm(cele[:, None] - P[None], axis=2).min(1); zywe &= d > kill
        if not nowe: kill *= 1.25
    return sk

def grubosci(sk, r0=.10, e=2.35):
    n = len(sk.P); s = np.zeros(n)
    for i in range(n - 1, -1, -1):
        if s[i] == 0: s[i] = r0 ** e
        if sk.par[i] >= 0: s[sk.par[i]] += s[i]
    return s ** (1 / e)

def lancuchy(sk, R):
    """ciagi wezlow: kazdy zaczyna sie w rodzicu i idzie za najgrubszym dzieckiem"""
    ch = [[] for _ in sk.P]; [ch[p].append(i) for i, p in enumerate(sk.par) if p >= 0]; out = []; st = [(None, 0)]
    while st:
        p, k = st.pop(); c = [p, k] if p is not None else [k]
        while ch[k]:
            q = max(ch[k], key=lambda i: R[i]); st += [(k, i) for i in ch[k] if i != q]; c.append(q); k = q
        out.append(c)
    return out, ch

def gladz(P, n):
    """wezly wygladzone i przepisane na n punktow rowno po dlugosci"""
    P = np.asarray(P, float); Q = P.copy()
    for _ in range(2): Q[1:-1] = Q[1:-1] * .5 + (Q[:-2] + Q[2:]) * .25
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]); t = np.linspace(0, L[-1], n); return np.stack([np.interp(t, L, Q[:, j]) for j in range(3)], 1), t / max(L[-1], 1e-6), L / max(L[-1], 1e-6)

# ------------------------------------------------------------------------------------------------- karta lisci z wlasnymi osiami
def karta(g, c, X, Y, sx, sy, name, NF, col, w, ph, lod, bend=.14, lis=.25, mir=False, cie=.20):
    n = nrm(np.cross(X, Y))
    if lod == 0: k = np.array([[x, y] for y in (-1, 0, 1) for x in (-1, 0, 1)], float); I = grid(3, 3)
    elif lod == 1: k = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 0]], float); I = [[0, 1, 4], [1, 2, 4], [2, 3, 4], [3, 0, 4]]
    else: k = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]], float); I = [[0, 1, 2], [0, 2, 3]]
    r2 = (k ** 2).sum(1); P = c + .5 * sx * k[:, :1] * X + .5 * sy * k[:, 1:] * Y - n * (bend * max(sx, sy) * r2 / 2)[:, None]
    C = np.ones((len(k), 4)); C[:, :3] = np.asarray(col)[None] * (.94 + cie * (P - c)[:, 1:2] / max(sx, sy)); g.add(P, .78 * NF(P) + .22 * n * np.sign(np.dot(n, NF(c[None])[0]) + 1e-6), tile(name, k[:, 0] * (-1 if mir else 1) * .5 + .5, k[:, 1] * .5 + .5), (w, ph), np.stack([lis + (1 - lis) * r2 / 2, 0 * r2], 1), C, I)

# ------------------------------------------------------------------------------------------------- pien ze starego drzewa: nabiegi korzeniowe, guzy, dziuple
def pien(g, s, lod, axis, top, bark, rtop):
    sd = s['seed']; rng = gen(sd, 41); nf = s.get('nabiegi', 7); r0 = s['r']; fa = np.arange(nf) * 2 * np.pi / nf + rng.uniform(-.28, .28, nf); fA = rng.uniform(.30, .75, nf) * r0 * s.get('stopa', 1); fh = rng.uniform(4, 9, nf) * r0 / 4; sides = (32 + 6 * len(s.get('dziuple', [])), 14, 8)[lod]
    guz = [(rng.uniform(5, top * .95), rng.uniform(0, 6.28), rng.uniform(.10, .26) * r0, rng.uniform(1.2, 2.4)) for _ in range(s.get('guzy', 0))]; dz = s.get('dziuple', [])
    ys = np.concatenate([[-3.2, -.6, .5, 1.5, 2.8, 4.4, 6.4], np.arange(8.6, top - 1, 2.6)]) if lod == 0 else np.concatenate([[-3.2, 0, 1.6, 4.4], np.arange(9, top - 2, 7)]) if lod == 1 else np.array([-3.2, 0, 4.4, max(8, top * .55)])
    if lod == 0:
        for (y0, _, h, _) in dz: ys = np.concatenate([ys[np.abs(ys - y0) > h * 1.5], y0 + h * np.array([-1.45, -1.12, -.92, -.55, 0, .55, .92, 1.12, 1.45])])
    ys = np.append(np.sort(ys[ys < top - .8]), top); th = np.linspace(0, 2 * np.pi, sides + 1); 
    if lod == 0 and dz:   # gestosc wierzcholkow rosnie przy dziuplach
        q = np.linspace(0, 2 * np.pi, 721); den = 1 + sum(2.6 * np.exp(-(((q - a0 + np.pi) % (2 * np.pi) - np.pi) / (.8 * wd / r0 + .12)) ** 2) for _, a0, _, wd in dz); cu = np.concatenate([[0], np.cumsum((den[1:] + den[:-1]) / 2)]); th = np.interp(np.linspace(0, cu[-1], sides + 1), cu, q)
    prof = lambda y: lerp(r0, rtop, np.clip(y / top, 0, 1) ** .85) * (1 + .12 * np.exp(-np.maximum(y, 0) / 4)) * (1 + s.get('butla', 0) * np.exp(-((np.clip(y / top, 0, 1) - .36) / .27) ** 2)); dif = lambda t, a: (t - a + np.pi) % (2 * np.pi) - np.pi
    yy, tt = np.meshgrid(ys, th, indexing='ij'); R = prof(yy) * (1 + .035 * np.sin(3 * tt + yy * .16 + sd) + .025 * np.sin(5 * tt - yy * .1)); H0 = 0 * R
    for a, q, h in zip(fa, fA, fh): w = lerp(.40, .26, np.exp(-np.maximum(yy, 0) / 4)); R += q * np.maximum(0, 1 - np.maximum(0, yy) / h) ** 2.0 * np.maximum(0, 1 - np.abs(dif(tt, a)) / w) ** 1.4 * (1.25 if s.get('stopa', 1) > 1 else 1)
    for y, a, q, w in guz: R += q * np.exp(-((yy - y) / w) ** 2 - (dif(tt, a) * r0 / w) ** 2)
    for y0, a0, h, wd in dz: e = np.sqrt(((yy - y0) / h) ** 2 + (dif(tt, a0) * r0 / wd) ** 2); R += .22 * r0 * np.exp(-((e - 1.10) / .30) ** 2); inn = 1 - smooth(.62, 1.0, e) if lod < 2 else 0 * e; R -= inn * r0 * .60; H0 = np.maximum(H0, inn)
    R[yy < -1] *= 1.06; P = np.array([axis(y) for y in ys]); V = P[:, None] + np.stack([np.cos(tt), 0 * tt, np.sin(tt)], -1) * R[..., None]; V[:, -1] = V[:, 0]; inner = R.min(1, keepdims=True)
    ao = np.where(yy > 9, 1, lerp(.62, 1, np.clip((R - inner) / (r0 * .45), 0, 1))) * (.62 + .38 * smooth(-1.2, 4.5, yy)) * (1 - .22 * smooth(top * .7, top, yy)) * (1 - .93 * H0); skin(g, V, P, bark, (0, 0), np.array(s['kora']), 0, ao, m=None)
    rad = lambda y, a: float(prof(y) + sum(q * max(0, 1 - max(0, y) / h) ** 2 * max(0, 1 - abs(dif(a, b)) / .34) ** 1.4 for b, q, h in zip(fa, fA, fh)))
    if lod < 2:   # korzenie powierzchniowe na przedluzeniu nabiegow
        for k in range(nf):
            c = gen(sd, 19, k); L = c.uniform(1.3, 2.7) * r0 * s.get('stopa', 1); t = np.linspace(0, 1, (8, 4)[lod]); b = fa[k] + c.uniform(-.55, .55) * t ** 1.4; rr = rad(0, fa[k]) * .80 + L * t; h = .34 * r0 * .5; tube(g, np.stack([np.cos(b) * rr, h * (1 - t) ** .8 + .10 * np.sin(t * 9 + k) - 1.3 * t ** 2.2 - .1, np.sin(b) * rr], 1), lerp(.25 * r0, .10, t ** .8), (8, 5)[lod], bark, (0, 0), np.array(s['kora']) * .9, ao=lerp(.72, .92, t))
    return rad

def galezie(g, sk, R, lod, s, bark, od, W, pomin=0):
    """rury galezi: liczba bokow z grubosci, najciensze tylko na LOD0"""
    ch, _ = lancuchy(sk, R); prog = s.get('prog', (.13, .34, .75))[lod]
    for c in ch:
        if c[-1] < od: continue
        glowny = c[0] < od and sk.par[c[0]] < 0 and od > 1; c = ([od - 1] if glowny else [c[0]]) + [i for i in c[1:] if i >= od]
        if len(c) < 2: continue
        r = R[c].copy()
        if glowny:   # przewodnik wychodzi z pnia bez progu: grubosc schodzi stopniowo
            for q in range(1, len(r)): r[q] = max(r[q], r[0] * .80 ** q)
        else: r[0] = min(r[0], r[1] * 1.12)
        m = int((r > prog).sum())
        if m < 2: continue
        c = c[:max(2, m + 1)]; r = r[:len(c)]; P = np.array([sk.P[i] for i in c]); n = max(2, int(round(len(c) * ((1, .5, .30) if r[0] > .5 else (.72, .4, .3))[lod]))); Q, t, L = gladz(P, n); rr = np.interp(t, L, r); q = r[0]; sides = ((12, 7, 4) if q > 1.4 else (8, 5, 3) if q > .6 else (5, 4, 3) if q > .28 else (4, 3, 3))[lod]
        w = np.interp(t, L, W[c]); shade = np.interp(np.clip(rr / .8, 0, 1), [0, 1], [.66, .94]); tube(g, Q, rr, sides, bark, (w, (sk.kon[c[-1]] * .381966) % 1), np.array(s['kora']) * .92, ao=shade)

def wagi(sk, od, Lm):
    """waga kolysania: rosnie z droga od pnia"""
    n = len(sk.P); D = np.zeros(n)
    for i in range(n):
        p = sk.par[i]; D[i] = 0 if i < od or p < 0 else D[p] + np.linalg.norm(sk.P[i] - sk.P[p])
    return np.clip(D / Lm, 0, 1) ** 1.5 * .8

def wybierz(P, kol, odstep):
    out = []
    for i in kol:
        if all(np.linalg.norm(P[i] - P[j]) > odstep for j in out): out.append(i)
    return out

def listowie(g, sk, R, W, s, lod, cc, cr, masy=()):
    """karty na koncowkach: uklad pietrowy (plaskie plamy) i skierowany na zewnatrz; kolor plamy wspolny, jasniejszy u gory i na skraju"""
    P = np.array(sk.P); ch = np.bincount([p for p in sk.par if p >= 0], minlength=len(P)); thin = np.flatnonzero((R < s.get('cienkie', .34)) & (P[:, 1] > s['korona'] * s['H'] * .82) & (np.array(sk.kon) > 0)); order = sorted(thin, key=lambda i: (ch[i] > 0, -np.linalg.norm((P[i] - cc) / cr))); puff = wybierz(P, order, s['odstep']); rozm = s['karta']; pa = s.get('lodn', (1, 1, 1.75)); pl = s.get('plaskie', .55); zwis = s.get('zwis'); K = s['kafel']
    if pa[lod] > 1: puff = wybierz(P, puff, s['odstep'] * pa[lod])
    for j, i in enumerate(puff):
        c0 = P[i]; c = gen(s['seed'], 57, i); q = (c0 - cc) / cr; e = np.linalg.norm(q); out = nrm(q + 1e-6) ; ton = np.array(s['odcien']) * (1 + c.normal(0, .055, 3) * [1.3, .7, .9]) * c.uniform(.90, 1.10); ph = (sk.kon[i] * .381966) % 1; w = min(1, W[i] * 1.12 + .05)
        ao = lerp(.50, 1.07, np.clip((e - .25) / .75, 0, 1)) * lerp(.74, 1.08, np.clip(q[1] * .5 + .5, 0, 1)); NF = lambda X, c0=c0, out=out: nrm(.52 * nrm((X - cc) / cr) + .30 * nrm(X - c0 + out * rozm * .35) + .24 * UP)
        if len(masy):   # cieniowanie masy: jasny wierzch, ciemny spod i szczeliny miedzy masami
            jm = min(range(len(masy)), key=lambda z: np.linalg.norm((c0 - masy[z][0]) / masy[z][1])); mc, mr = masy[jm]; o1 = (c0 - mc) / (mr * np.array([1, .66, 1])); out = nrm(.70 * nrm(o1 + 1e-6) + .45 * out); ao *= lerp(.62, 1.10, smooth(-.9, .75, o1[1])); ton = np.array(s['odcien']) * (1 + gen(s['seed'], 58, jm).normal(0, .06, 3) * [.8, .7, .8]) * c.uniform(.93, 1.07)
            NF = lambda X, c0=c0, mc=mc: nrm(.62 * nrm((X - mc) / [1, .7, 1] + 1e-6) + .34 * nrm((X - cc) / cr) + .18 * UP)
        for k in range(s.get('lodi', (s['kart'], max(1, s['kart'] // 2), 1))[lod]):
            sz = rozm * s.get('lodk', (1, 1.42, 2.15))[lod] * c.uniform(.84, 1.16); o = c.normal(0, 1, 3) * rozm * (.24, .16, .06)[lod] * [1, .5, 1]; pos = c0 + o + out * rozm * .10
            if zwis:   # witki: karta pionowa, nasada u gory
                a = c.uniform(0, 6.28) if k else math.atan2(out[2], out[0]) + c.uniform(-.5, .5); n = nrm(hor(a) + UP * c.uniform(-.1, .25)); Y = nrm(UP - n * n[1]); X = np.cross(Y, n); karta(g, pos - UP * sz * .36, X, Y, sz * .86, sz * 1.12, K[0] if lod == 0 else K[-1], NF, ton * ao, w, ph, lod, .10, .3, c.random() < .5, .34); continue
            m = pl if k % 3 != 2 else .1; n = nrm(UP * m * (1 if c.random() < .86 else -.6) + out * (1 - m) + c.normal(0, .30, 3)); X, Y = basis(n, c.uniform(0, 6.28)); karta(g, pos, X, Y, sz, sz, K[0] if lod == 0 and k == 0 else K[-1], NF, ton * ao * c.uniform(.93, 1.07), w, ph, lod, s.get('luk', .15), .25, c.random() < .5)
    return puff

# ------------------------------------------------------------------------------------------------- drzewo lisciaste
def lisciaste(s, lod):
    """pien -> konary (recznie prowadzone) -> kolonizacja obrysu korony -> liscie. obrys(u) = promien korony (ulamek) na wysokosci u 0..1"""
    sd = s['seed']; g = G(); H = s['H']; hf = s['rozwidlenie'] * H; y0 = s['korona'] * H; Z = s['zasieg']; rng = gen(sd); bark = s.get('kolumna', 'kora_d'); la = s.get('la', 0); lean = s.get('lean', .03); gie = s.get('gie', .8)
    axis = lambda y: hor(la) * (lean * H * (max(0, y) / H) ** 1.7) + np.array([math.sin(y * .10 + sd) - math.sin(sd), 0, math.cos(y * .085 + sd) - math.cos(sd)]) * gie * min(1, max(0, y) / 12) + UP * y
    f1, f2 = rng.uniform(0, 6.28, 2); brzeg = lambda a: 1 + .13 * math.sin(2 * a + f1) + .10 * math.sin(3 * a + f2); D = s.get('krok', 2.6); sk = Szkielet(axis(0)); k = 0
    for y in np.arange(D, hf + .01, D): k = sk.add(axis(y), k)
    od = len(sk.P); fork = k
    # przewodnik do czubka korony
    top = H * s.get('przewodnik', .80); n = int((top - hf) / D); lead = sk.tor(fork, [axis(hf + (i + 1) * D) + np.array([math.sin(i * .9 + sd), 0, math.cos(i * .8 + sd)]) * s.get('zygzak', .5) * min(1, i / 2) for i in range(n)], 1) if n > 0 else fork
    for i in range(s['konary']):
        c = gen(sd, 3, i); u = (i + .5) / s['konary']; a = la + i * 2.399963 + c.uniform(-.25, .25); ys = lerp(s.get('konar_od', .72) * hf, s.get('konar_do', 1.0) * hf, u); st = max(0, min(od - 1, int(round(ys / D)))); L = Z * lerp(1.0, .72, u) * c.uniform(.62, .80) * brzeg(a); el = lerp(*s.get('wznos', (.55, .95)), u) + c.uniform(-.08, .08); m = max(3, int(L / D)); q = np.array(sk.P[st]); P = []
        for j in range(m):
            t = j / m; e = el * (1 - 1.0 * s.get('uklon', .8) * math.sin(math.pi * min(1, t * 1.15)) ** 1.2) + .30 * max(0, t - .6); a += c.normal(0, s.get('krety', .20)); e += c.normal(0, s.get('krety', .20) * .7); q = q + (hor(a) * math.cos(e) + UP * math.sin(e)) * D; P.append(q)
        sk.tor(st, P, i + 2)
    cele = []; ob = s['obrys']; M = s['cele']; t = 0; masy = []; rm = s.get('masa', 0)
    if rm:   # masy lisci: elipsoidy rozrzucone po obrysie, cele galezi tylko w nich
        c = gen(sd, 77); pr = 0
        while len(masy) < s['mas'] and pr < 9000:
            pr += 1; u = c.uniform(.06, .90); a = c.uniform(0, 6.283); ro = 1 - .62 * c.random() ** 2.2; q = axis(lerp(y0, H, u)) + hor(a) * max(0, Z * ob(u) * brzeg(a + u) - rm * .55) * ro; r = rm * c.uniform(.78, 1.22)
            if all(np.linalg.norm((q - m) / [1, .72, 1]) > (r + x) * lerp(.74, .52, pr / 9000) for m, x in masy): masy.append((q, r))
        for m, r in masy:
            for _ in range(max(3, int(M * r ** 2 / sum(x ** 2 for _, x in masy)))): v = nrm(c.normal(size=3)); v[1] = abs(v[1]) if c.random() < .72 else v[1]; cele.append(m + v * r * np.array([1, .62, 1]) * c.uniform(.55, 1) ** .5)
        t = 1e9
    while len(cele) < M and t < 60000:
        t += 1; u = rng.random(); a = rng.uniform(0, 6.283); rr = Z * ob(u) * brzeg(a + u); ro = math.sqrt(rng.uniform(.05, 1)); 
        if rng.random() > .25 + .75 * ro ** 2 or rng.random() > ob(u) ** 1.3 + .1: continue
        cele.append(axis(lerp(y0, H, u)) + hor(a) * rr * ro)
    kolonizuj(sk, cele, D, 18, s.get('kill', 4.4), s.get('trop', .08), rng, od=max(1, int(s.get('konar_od', .72) * hf / D) + 1)); R = grubosci(sk, s.get('koncowka', .10)); 
    skal = s['r'] * s.get('zweza', .72) / R[fork]; R = np.where(R > .3, .3 + (R - .3) * (skal * R[fork] - .3) / max(.05, R[fork] - .3), R) if R[fork] > .35 else R; W = wagi(sk, od, Z * 1.05); W[:od] = 0
    rad = pien(g, s, lod, axis, hf, bark, float(R[fork]) * .98); galezie(g, sk, R, lod, s, bark, od, W)
    cc = axis(lerp(y0, H, .40)); cr = np.array([Z, (H - y0) * .62, Z]); puff = listowie(g, sk, R, W, s, lod, cc, cr, masy)
    dodatki(g, s, lod, sk, R, W, axis, rad, hf)
    P = np.array(sk.P); return g, {'H': round(float(P[:, 1].max() + 2), 1), 'r': round(float(rad(4, 0.) * 1.02), 2), 'korona': round(y0, 1), 'zasieg': round(float(np.linalg.norm(P[:, [0, 2]], axis=1).max() + s['karta'] * .4), 1), 'cokol': round(float(np.mean([rad(1.2, a) for a in np.linspace(0, 6.28, 24)]) + s['r'] * .30), 2)}

def dodatki(g, s, lod, sk, R, W, axis, rad, hf):
    sd = s['seed']; kora = np.array(s['kora'])
    if lod < 2:
        for k in range(s.get('bluszcz', 0)):   # bluszcz: platy przylegajace do pnia, gesciej na dole
            c = gen(sd, 13, k); a = c.uniform(0, 6.28); L = c.uniform(.45, .95) * hf; tw = c.uniform(-.03, .03); m = (int(L / 1.6), int(L / 3.4))[lod]
            for i in range(m):
                t = i / m; y = L * t + .4; sz = lerp(4.0, 2.0, t) * c.uniform(.8, 1.15) * (1, 1.6)[lod]; b = a + tw * y + c.normal(0, .30) * (1 - .5 * t); d = hor(b); n = nrm(d + UP * c.uniform(-.05, .3)); Y = nrm(UP - n * n[1]); X = np.cross(Y, n); ro = c.uniform(-.5, .5); X, Y = X * math.cos(ro) + Y * math.sin(ro), Y * math.cos(ro) - X * math.sin(ro)
                karta(g, axis(y) + d * (rad(y, b) + .18), X, Y, sz, sz, 'bluszcz', lambda P, d=d: nrm(d + .3 * UP + 0 * P), np.array([1, 1, .95]) * lerp(.70, 1.0, t) * c.uniform(.85, 1.1), 0, .2, lod, .16, .15)
        thick = [i for i in range(len(sk.P)) if R[i] > .55 and sk.kon[i] > 1]
        for k in range(min((s.get('epifity', 0), s.get('epifity', 0) // 2)[lod], len(thick))):   # paprotki na konarach
            c = gen(sd, 17, k); i = thick[int(c.integers(len(thick)))]; frondset(g, np.array(sk.P[i]) + UP * R[i] * .85, (6, 4)[lod], c.uniform(1.5, 2.6), .8, 'paproc', .7, 1.5, (.95, 1, .9), W[i], (sk.kon[i] * .381966) % 1, c, (3, 2)[lod], rows=1)
        for k in range((s.get('huby', 0), 0)[lod]): c = gen(sd, 23, k); a = c.uniform(0, 6.28); y = c.uniform(3, 12); huba(g, axis(y) + hor(a) * rad(y, a) * .97, hor(a), c.uniform(.6, 1.3), c)

def huba(g, p, d, r, c, n=9):
    """polka huby: pol dysku, wierzch prazkowany, spod jasny"""
    sd = nrm(np.cross(UP, d)); a = np.linspace(-1.45, 1.45, n); ring = np.cos(a)[:, None] * d * 1.05 + np.sin(a)[:, None] * sd; h = r * .30
    rows = [p + UP * h * .9 + ring * r * .02, p + UP * h * .62 + ring * r * .55, p + UP * h * .12 + ring * r * .96, p - UP * h * .12 + ring * r, p - UP * h * .28 + ring * r * .55, p - UP * h * .45 + 0 * ring]; V = np.array(rows); v = [.02, .45, .80, .97, .90, .86]; N = np.array([UP + .1 * ring, UP + .35 * ring, UP * .6 + ring, ring - UP * .3, -UP + .1 * ring, -UP + 0 * ring])
    C = np.ones((6, n, 4)); C[..., 3] = 0; C[..., :3] = np.array([1, 1.04, 1.1, 1.25, .85, .5])[:, None, None] * c.uniform(.85, 1.1); I = grid(6, n); f = V.reshape(-1, 3); q = I[0]
    fn = np.cross(f[I[:, 1]] - f[I[:, 0]], f[I[:, 2]] - f[I[:, 0]]); I = I if np.sum(fn * N.reshape(-1, 3)[I[:, 0]]) > 0 else I[:, ::-1]; g.add(V, N.reshape(-1, 3), tile('huba', np.tile(np.linspace(0, 1, n), 6), np.repeat(v, n)), (0, 0), (0, 0), C.reshape(-1, 4), I)

# ------------------------------------------------------------------------------------------------- drobne klocki podszytu
def zdzbla(g, n, h, w, rng, r=.8, seg=3, wyg=.5, col=(1, 1, 1), kafel='zdzblo', wt=.2, c0=(0, 0, 0)):
    """kepa trawy: listwy z zagieciem, ciemna nasada, jasny czubek"""
    for i in range(n):
        a = i * 2.399963 + rng.uniform(-.4, .4); q = r * math.sqrt((i + .5) / n); d = hor(a); L = h * rng.uniform(.62, 1.12) * (1 - .22 * q / max(r, .01)); t = np.linspace(0, 1, seg + 1); b = wyg * rng.uniform(.5, 1.5); P = np.array(c0) + d * q * .8 + d * (L * b * t ** 1.9)[:, None] + UP * (L * (t - .30 * b * t ** 2.6) - .10)[:, None]; az = a + rng.uniform(-1.2, 1.2); sd = hor(az + 1.5708); wd = w * rng.uniform(.75, 1.25) * np.maximum(.04, (1 - t) ** .7 * np.minimum(1, .7 + t * 2))
        V = np.stack([P - sd * wd[:, None] * .5, P + sd * wd[:, None] * .5], 1); C = np.ones((2 * seg + 2, 4)); C[:, :3] = np.array(col) * rng.uniform(.82, 1.14) * np.repeat(lerp(.58, 1.12, t), 2)[:, None]; g.add(V, nrm(UP * 1.1 + d * .5), tile(kafel, np.tile([.05, .95], seg + 1), np.repeat(lerp(.03, .97, t), 2)), (wt, (i * .27) % 1), np.stack([np.repeat(t ** 1.4, 2), 0 * np.repeat(t, 2)], 1), C, grid(seg + 1, 2))

def glowka(g, p, n, s, kafel, col, ph, wt=.25, krzyz=False):
    X, Y = basis(n, ph * 6.28); k = np.array([[-1, -1], [1, -1], [1, 1], [-1, 1]], float); P = p + .5 * s * (k[:, :1] * X + k[:, 1:] * Y); C = np.ones((4, 4)); C[:, :3] = col; g.add(P, nrm(UP + .4 * n), tile(kafel, k[:, 0] * .5 + .5, k[:, 1] * .5 + .5, .001), (wt, ph), (1, 0), C, [[0, 1, 2], [0, 2, 3]])

def lodyga(g, a, b, w, col, ph, wt=.25, lf=1):
    sd = nrm(np.cross(b - a, hor(ph * 6.28)) + 1e-6); V = np.array([a - sd * w, a + sd * w, b - sd * w * .6, b + sd * w * .6]); C = np.ones((4, 4)); C[:, :3] = np.array(col) * np.array([[.6], [.6], [1], [1]]); g.add(V, UP + 0 * V, tile('zdzblo', [.2, .8, .2, .8], [.1, .1, .6, .6]), (wt, ph), np.array([[0, 0], [0, 0], [lf, 0], [lf, 0]]), C, [[0, 1, 3], [0, 3, 2]])

def kamien(seed, lo, wym, kol, czaplaszcz=.05, y=.22, kaf='kora_b', plaszcz=15):
    """glaz: kula przycieta plaszczyznami, kora_b rzutowana z dominujacej osi"""
    n = (12, 6, 3)[lo]; F = []; 
    for ax in range(3):
        for sg in (1, -1):
            u, v = np.meshgrid(np.linspace(-1, 1, n + 1), np.linspace(-1, 1, n + 1), indexing='ij'); u = np.tan(u * .7854); v = np.tan(v * .7854); D = np.zeros((n + 1, n + 1, 3)); D[..., ax] = sg; D[..., (ax + 1) % 3] = u; D[..., (ax + 2) % 3] = v * sg; F.append(nrm(D))
    r = gen(seed); pl = nrm(r.normal(size=(plaszcz, 3))); pd = gen(seed, 1).uniform(.70, 1, plaszcz); wym = np.array(wym)
    def ksz(D): dt = D @ pl.T; q = np.where(dt > .05, pd / np.maximum(dt, .05), 9); q = np.sort(q, -1); k = np.minimum(q[..., 0], 1.1); return D * (k * (1 + .025 * np.sin(D @ np.array([7, 11, 5])) + .02 * np.sin(D @ np.array([13, -9, 17]))))[..., None] * wym + UP * wym[1] * y
    out = []
    for D in F:
        P = ksz(D); e = 1e-2; t1 = nrm(np.cross(D, [.3, .9, .2])); t2 = np.cross(D, t1); N = nrm(np.cross(ksz(nrm(D + t1 * e)) - P, ksz(nrm(D + t2 * e)) - P)); N *= np.sign(np.sum(N * D, -1, keepdims=True)); a = int(np.abs(D[n // 2, n // 2]).argmax()); i, j = (0, 2) if a == 1 else ((2, 1) if a == 0 else (0, 1)); m = wym.max() * 1.15; U = np.clip(P[..., i] / m * .5 + .5, 0, 1); Vv = P[..., j] / 38 + .13 * seed + a * .3; u0, _, u1, _ = siatka.T[kaf]; uv = np.stack([u0 + .004 + (u1 - u0 - .008) * U, Vv], -1)
        C = np.zeros((n + 1, n + 1, 4)); C[..., :3] = np.array(kol) * (lerp(.55, 1.0, np.clip(N[..., 1:2] * .5 + .5, 0, 1)) * lerp(.62, 1, np.clip(P[..., 1:2] / wym[1] * 1.6 + .3, 0, 1))); out.append((P, N, uv, C, grid(n + 1, n + 1)))
    return out
def dodaj_kamien(g, *a, przes=(0, 0, 0), **k):
    for P, N, uv, C, I in kamien(*a, **k):
        P = P + np.array(przes); p = P.reshape(-1, 3); fn = np.cross(p[I[:, 1]] - p[I[:, 0]], p[I[:, 2]] - p[I[:, 0]]); I = I if np.sum(fn * N.reshape(-1, 3)[I[:, 0]]) > 0 else I[:, ::-1]; g.add(P, N.reshape(-1, 3), uv.reshape(-1, 2), (0, 0), (0, 0), C.reshape(-1, 4), I)

# ------------------------------------------------------------------------------------------------- GLB i .blend
def glb(meshes, path, nazwa):
    J = dict(asset=dict(version='2.0', generator='MERIDIAN rosliny_lib.py'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], buffers=[], materials=[dict(name=nazwa, doubleSided=True, alphaMode='MASK', alphaCutoff=.5, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=1))]); B = bytearray()
    def acc(a, ct, ty, tgt, norm=False, mm=False):
        while len(B) % 4: B.append(0)
        o = len(B); b = a.tobytes(); B.extend(b); J['bufferViews'].append(dict(buffer=0, byteOffset=o, byteLength=len(b), target=tgt)); d = dict(bufferView=len(J['bufferViews']) - 1, componentType=ct, count=len(a) if ty != 'SCALAR' else a.size, type=ty)
        if norm: d['normalized'] = True
        if mm: d['min'] = [float(x) for x in a.min(0)]; d['max'] = [float(x) for x in a.max(0)]
        J['accessors'].append(d); return len(J['accessors']) - 1
    for name, (d, I) in meshes.items():
        f = lambda k: np.ascontiguousarray(d[k], dtype=np.float32)
        at = dict(POSITION=acc(f('p'), 5126, 'VEC3', 34962, mm=True), NORMAL=acc(f('n'), 5126, 'VEC3', 34962), TEXCOORD_0=acc(np.stack([d['t'][:, 0], 1 - d['t'][:, 1]], 1).astype(np.float32), 5126, 'VEC2', 34962), TEXCOORD_1=acc(np.clip(f('w'), 0, 1), 5126, 'VEC2', 34962), TEXCOORD_2=acc(np.clip(f('l'), 0, 1), 5126, 'VEC2', 34962), COLOR_0=acc(np.clip(np.round(np.c_[d['c'][:, :3] * .5, d['c'][:, 3]] * 255), 0, 255).astype(np.uint8), 5121, 'VEC4', 34962, norm=True))
        J['meshes'].append(dict(name=name, primitives=[dict(attributes=at, indices=acc(I.astype(np.uint32), 5125, 'SCALAR', 34963), material=0)])); J['nodes'].append(dict(name=name, mesh=len(J['meshes']) - 1)); J['scenes'][0]['nodes'].append(len(J['nodes']) - 1)
    while len(B) % 4: B.append(0)
    J['buffers'] = [dict(byteLength=len(B))]; j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
    with open(path, 'wb') as fh: fh.write(struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(j) + 8 + len(B)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(B), 0x004E4942) + bytes(B))

def main(biom, ROD, PLIK):
    """ROD: rodzina -> (funkcja, liczba LOD, [parametry odmian]); PLIK: nazwa pliku -> rodziny. Opcje: --out --blend --atlas --only a,b (reszta z poprzedniego przebiegu)"""
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]; A.update(zip(a[::2], a[1::2])); OUT = os.path.abspath(A['--out']); os.makedirs(OUT, exist_ok=True); only = set(filter(None, A.get('--only', '').split(','))); J = os.path.join(OUT, biom + '.json'); info = json.load(open(J)) if only and os.path.exists(J) else {}; allm = {}
    for f, fams in PLIK.items():
        if only and not set(fams) & only: continue
        M = {}
        for fam in fams:
            fn, L, V = ROD[fam]
            for k, s in enumerate(V):
                tr = []
                for lod in range(L):
                    g, st = fn(s, lod); d, I = g.out(); q = [d['p'][I[j::3]] for j in range(3)]; ok = np.linalg.norm(np.cross(q[1] - q[0], q[2] - q[0]), axis=1) > 1e-8; I = I.reshape(-1, 3)[ok].ravel(); M[f'{fam}{k}_l{lod}'] = (d, I); tr.append(len(I) // 3)
                    if lod == 0: e = dict(st, plik=f)
                info[f'{fam}{k}'] = dict(e, trojkaty=tr); print('KROK', fam, k, tr, {x: y for x, y in e.items() if x not in ('plik', 'miejsce')}, flush=True)
        glb(M, os.path.join(OUT, f + '_raw.glb'), biom); allm.update(M); print('ZAPIS', f, flush=True)
    json.dump(info, open(J, 'w'), separators=(',', ':'))
    if not (bpy and A.get('--blend') and not only): return
    bpy.ops.wm.read_factory_settings(use_empty=True); m = bpy.data.materials.new(biom); m.use_nodes = True
    if A.get('--atlas'): im = m.node_tree.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(A['--atlas'])); bs = m.node_tree.nodes.get('Principled BSDF'); m.node_tree.links.new(im.outputs['Color'], bs.inputs['Base Color']); m.node_tree.links.new(im.outputs['Alpha'], bs.inputs['Alpha'])
    x = 0
    for n, (d, I) in allm.items():
        me = bpy.data.meshes.new(n); p = d['p']; me.from_pydata(np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1).tolist(), [], I.reshape(-1, 3).tolist())
        for nm, k in (('UVMap', 't'), ('Wiatr', 'w'), ('Lisc', 'l')): u = me.uv_layers.new(name=nm); u.data.foreach_set('uv', d[k][I].astype(np.float32).ravel())
        ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT'); ca.data.foreach_set('color', d['c'].astype(np.float32).ravel()); me.materials.append(m); me.update(); ob = bpy.data.objects.new(n, me); w = float(np.abs(p[:, 0]).max()); x += w; ob.location = (x, 0, 0); x += w + 2; bpy.context.scene.collection.objects.link(ob)
    bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend']), compress=True); print('ZAPIS', A['--blend'], flush=True)
