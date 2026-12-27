# LAS NEMEI: rodziny drzew i poszycie (Blender bpy + numpy). Kazdy wariant to ziarno + parametry w tabeli ROD na koncu pliku.
# blender -b --factory-startup --python tools/assets/nemea/drzewa.py -- --out KATALOG [--blend plik.blend] [--atlas nemea_kolor.png] [--only olbrzym,runo]
# Jednostki gry, +Y w gore, stopa pnia w (0,0,0). Siatka: <gatunek><wariant>_l<LOD>. Atrybuty (te same we wszystkich siatkach):
#  TEXCOORD_0 atlas; TEXCOORD_1 = (waga galezi 0..1, faza galezi 0..1); TEXCOORD_2 = (trzepot liscia 0..1, swiecenie 0..1);
#  COLOR_0 rgb = okluzja * odcien / 2, a = 1 lisc, 0 drewno i kamien (kamera przepuszcza osobno pien i osobno korone).
# nemea.json: promien pnia, wysokosc, zasieg korony, przypory (kolizje w motion/nemea-forest.js) i liczby trojkatow.
import sys, os, json, math, struct
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from siatka import *
try: import bpy
except ImportError: bpy = None
A = {}
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
for i in range(0, len(argv), 2): A[argv[i]] = argv[i + 1]
OUT = os.path.abspath(A['--out']); os.makedirs(OUT, exist_ok=True); ONLY = A.get('--only', '').split(',') if A.get('--only') else None
gen = lambda *k: np.random.default_rng([abs(int(x)) for x in k])
hor = lambda a: np.array([math.cos(a), 0, math.sin(a)])

# ------------------------------------------------------------------------------------------------- OLBRZYM (nadkoronowy)
def olbrzym(s, lod):
    sd = s['seed']; rng = gen(sd); g = G(); H = s['H']; nf = s['fins']; ybase = s['korona'] * H; top = H * s['rozwidlenie']; kora = np.array(s['kora'])
    axis = lambda y: hor(s['la']) * s['lean'] * (max(0, y) / H) ** 1.8 * H + np.array([math.sin(y * .055 + sd) * .5, 0, math.cos(y * .047 + sd) * .5]) * min(1, max(0, y) / 25) + UP * y
    fa = np.arange(nf) * 2 * np.pi / nf + rng.uniform(-.22, .22, nf); fA = rng.uniform(*s['przypora'], nf); fh = rng.uniform(15, 25, nf)
    # wierzcholki pierscienia zageszczone na grzbietach przypor
    th = []
    for k in range(nf):
        gap = (fa[(k + 1) % nf] - fa[k]) % (2 * np.pi); th += [fa[k] + o * gap for o in ([0, .05, .12, .25, .5, .75, .88, .95], [0, .15, .5, .85], [0, .5])[lod]]
    th = np.array(th + [th[0] + 2 * np.pi]); sides = len(th) - 1
    ys = ([-5, 0, .8, 2, 3.6, 5.6, 8, 11, 15, 20, 26, 34, 43, 52, 62], [-5, 0, 2.2, 5.5, 10, 17, 28, 44, 58], [-5, 0, 5, 14, 34])[lod]; ys = np.array([y for y in ys if y < top - 4] + [top], float); P = np.array([axis(y) for y in ys])
    prof = lambda y: s['r'] * lerp(1.0, .60, np.clip(y / top, 0, 1) ** .8) * (1 + .20 * math.exp(-max(y, 0) / 5))
    def rad(y, t):
        r = prof(y) * (1 + .035 * math.sin(3 * t + y * .12) + .03 * math.sin(7 * t + sd)); w = lerp(.42, .27, math.exp(-max(y, 0) / 8))
        for k in range(nf): r += fA[k] * max(0, 1 - max(0, y) / fh[k]) ** 2.3 * max(0, 1 - abs((t - fa[k] + np.pi) % (2 * np.pi) - np.pi) / w) ** 1.6
        return r * (1.08 if y < 0 else 1)
    R = np.array([[rad(y, t) for t in th] for y in ys]); inner = R.min(1, keepdims=True); yy = ys[:, None]
    ao = np.where(yy > 22, 1, lerp(.60, 1.0, np.clip((R - inner) / 2.4, 0, 1))) * (.66 + .34 * smooth(-1, 6, yy)) * (1 - .30 * smooth(top * .72, top, yy)); y2 = np.repeat(yy, sides + 1, 1)
    V = P[:, None] + np.stack([np.cos(th), 0 * th, np.sin(th)], -1)[None] * R[..., None]; V[:, -1] = V[:, 0]
    moss_ = lambda y3: lambda N: np.clip((1 - y3 / 15) * .85 + .30 * np.sin(th * 2 + 1)[None] * (y3 < 30), 0, 1) * (.62 if lod < 2 else .4) * np.clip(N[..., 1] * .8 + .75, 0, 1)
    # dwa odcinki kory: u podstawy obwod z przyporami jest 4x wiekszy, wspolna liczba odbic dawalaby na gorze wzor lustrzany
    ci = int(np.argmin(np.abs(ys - 20))); skin(g, V[:ci + 1], P[:ci + 1], 'kora_o', (0, 0), kora, 0, ao[:ci + 1], m=2 * nf if lod < 2 else nf + nf % 2, mossy=moss_(y2[:ci + 1])); skin(g, V[ci:], P[ci:], 'kora_o', (0, 0), kora, 0, ao[ci:], mossy=moss_(y2[ci:]), v0=.53)
    cc = axis(lerp(ybase, H, .42)); cr = np.array([s['zasieg'], (H - ybase) * .62, s['zasieg']]); col = np.array(s['odcien'])
    # kepy: parasol z kilku pieter, minimalny odstep
    K = []; tries = 0; ctop = axis(H) * [1, 0, 1]
    while len(K) < s['kepy'] and tries < 6000:
        tries += 1; a = rng.uniform(0, 6.283); u = math.sqrt(rng.random()); y = np.clip(1 - .74 * u ** 2.2 - .22 * rng.random(), 0, 1); rr = s['zasieg'] * u * .80 * (1 + .16 * math.sin(2 * a + s['la']) + .10 * math.sin(3 * a)); p = ctop * .9 + hor(a) * rr + UP * lerp(ybase, H - 5.5, y); sz = rng.uniform(*s['kepa']) * (1 - .20 * u)
        if all(np.linalg.norm((p - o[0]) * [1, 1.25, 1]) > (sz + o[1]) * .53 * (1 - tries / 8000) for o in K): K.append((p, sz, u, a))
    nl = len(K); fork = P[-1]
    for k, (p, sz, u, a) in enumerate(K):
        ph = (k * .381966) % 1; y0 = lerp(top * .84, top, 1 - u * .8); A0 = axis(y0); e = p - UP * sz * .35; D = e - A0; hl = D * [1, 0, 1]; n = (8, 5, 3)[lod]; c = gen(sd, 3, k)
        if not (lod == 2 and k % 2):
            B = bez(A0, A0 + hl * .22 + UP * max(3, D[1] * .55), e - UP * sz * .5 - hl * .22, e, n); tube(g, B, np.linspace(prof(y0) * lerp(.52, .38, (k * .37) % 1), .22, n), (8, 5, 3)[lod], 'kora_o', (np.linspace(0, 1, n) ** 1.6 * .8, ph), kora * .82, moss=.55)
            if lod == 0:
                for j in range(3): d = nrm(np.array([c.normal(), .25, c.normal()])); tube(g, np.array([B[-2], (B[-2] + p + d * sz * .7) / 2 + UP * .6, p + d * sz * .82]), [.24, .15, .07], 4, 'kora_o', (.85, ph), kora * .7)
        c = gen(sd, 4, k); clump(g, p, (sz, sz * s['splaszcz'], sz), 'o', (cc, cr), col * (1 + c.normal(0, .05, 3) * [1, .6, .8]) * c.uniform(.92, 1.07), lerp(.45, 1, u), ph, lod, c, s.get('karty', 21), sz * .66)
    if lod == 2: K2 = K[::3]
    # liany, brody mchu, pnacza na pniu, epifity, korzenie
    for k in range((s['liany'], int(s['liany'] * .7), 0)[lod]):
        c = gen(sd, 7, k); p, sz, u, a = K[int(c.integers(nl))]; f = c.uniform(.35, .95); t_ = lerp(fork, p - UP * sz * .3, f) + UP * (f * 2 - 1); hang(g, t_, min(c.uniform(16, 40), t_[1] - 9), ('pnacze1', 'pnacze2', 'sznur')[k % 3], (1.7, 1.4, 1.2)[k % 3] * (1, 1.25)[lod], c, (k * .27) % 1, (10, 5)[lod], .35, (.86, .92, .82), 1.6, cross=lod == 0)
    if lod < 2:
        for k in range((14, 8)[lod]): c = gen(sd, 11, k); p, sz, u, a = K[k % nl]; hang(g, p + np.array([c.normal() * .4, -.42, c.normal() * .4]) * sz, c.uniform(5, 9), 'broda', 2.6, c, (k * .31) % 1, 3, .8, (.95, 1, .85), .4)
        for k in range(s['pnacza']):   # pnacza wspinajace sie po pniu od ziemi, przylegaja do kory
            c = gen(sd, 13, k); a = fa[k % nf] + np.pi / nf + c.uniform(-.12, .12); L = c.uniform(16, 34); n = (12, 6)[lod]; tw = c.uniform(-.018, .018); yv = np.linspace(-.5, L, n)
            for j in range((3, 1)[lod]):
                m = n - (0, 4, 2)[j]; ab = a + (j - 1) * (.26 if lod == 0 else 0); Q = np.array([axis(y) + hor(ab + tw * y) * (rad(y, ab + tw * y) + .16) for y in yv[:m]]); F_ = np.array([hor(ab + tw * y) for y in yv[:m]]); w = (2.1, 3.0)[lod]; rep = 4 if lod == 0 else 3
                for i in range(m - 1): ribbon(g, Q[i:i + 2], w, ('pnacze1', 'pnacze2', 'pnacze1')[(j + k) % 3], F_[i:i + 2], lerp(.62, 1, yv[i:i + 2] / L)[:, None] * np.array([.92, 1, .9]), 0, .2 * k % 1, ((i % rep) / rep, (i % rep + 1) / rep), .35)
        for k in range(s['epifity']):  # paprocie i rozety na pniu
            c = gen(sd, 17, k); a = c.uniform(0, 6.28); y = c.uniform(9, top * .95); at = axis(y) + hor(a) * rad(y, a) * .96; frondset(g, at, (8, 5)[lod], c.uniform(2.6, 4.2), 1.1, ('paproc', 'banan', 'palma')[k % 3], .55, 1.5, (.95, 1, .9), .05, k * .2 % 1, c, (4, 2)[lod], az=a, rows=(2, 1)[lod])
        for k in range(nf):            # korzenie powierzchniowe na przedluzeniu przypor
            c = gen(sd, 19, k); r0 = prof(0) + fA[k] * .86; L = c.uniform(5, 11); t = np.linspace(0, 1, (7, 4)[lod]); b = fa[k] + c.uniform(-.5, .5) * t ** 1.5; rr = r0 + L * t; tube(g, np.stack([np.cos(b) * rr, .45 - 1.6 * t ** 1.6 + .25 * np.sin(t * 9 + k), np.sin(b) * rr], 1), lerp(.95, .22, t), (7, 5)[lod], 'kora_o', (0, 0), kora * .86, moss=.8)
    return g, {'H': H, 'r': round(float(min(5.9, prof(0))), 2), 'korona': round(ybase, 1), 'zasieg': s['zasieg'], 'przypory': [[round(float(a) % 6.2832, 3), round(float(prof(0) + q_ * .5), 2), round(float(h * .34), 1)] for a, q_, h in zip(fa, fA, fh)]}

# ------------------------------------------------------------------------------------------------- DRZEWO SRODKOWEJ WARSTWY
def srodkowe(s, lod):
    sd = s['seed']; rng = gen(sd); g = G(); H = s['H']; col = np.array(s['odcien']); la = s['la']; kora = np.array(s['kora']); top = H * .93
    ax = lambda y: hor(la) * (s['lean'] * H * (max(0, y) / H) ** 1.6 + s['gie'] * math.sin(max(0, y) / H * 5.2)) + hor(la + 1.57) * s['gie'] * .7 * math.sin(max(0, y) / H * 3.7) * (max(0, y) / H) + UP * y
    ys = np.array(([-3, 0, 1.2, 3, 6, 11, 17, 24, 31, 38, 45, 52], [-3, 0, 2.5, 8, 18, 30, 42], [-3, 0, 12, 30])[lod], float); ys = np.append(ys[ys < top - 3], top); P = np.array([ax(y) for y in ys]); sides = (12, 8, 5)[lod]; th = np.linspace(0, 2 * np.pi, sides + 1)
    r = lambda y: s['r'] * (lerp(1, .16, np.clip(y / top, 0, 1) ** 1.1) + .75 * math.exp(-max(0, y) / 1.7)); R = np.array([[r(y) * (1 + (.26 * math.exp(-max(0, y) / 2.4)) * math.cos(5 * t + sd)) for t in th] for y in ys]); yy = np.repeat(ys[:, None], sides + 1, 1)
    V = P[:, None] + np.stack([np.cos(th), 0 * th, np.sin(th)], -1)[None] * R[..., None]; V[:, -1] = V[:, 0]; skin(g, V, P, 'kora_s', (0, 0), kora, 0, (.62 + .38 * smooth(-1, 7, yy)) * (1 - .25 * smooth(H * .4, H * .8, yy)), m=2, mossy=lambda N: np.clip((1 - yy / 9) * .8 + .2 * np.sin(th)[None] * (yy < 20), 0, 1) * .5)
    cc = ax(H * lerp(s['korona'], 1, .5)); cr = np.array([s['zasieg'], H * (1 - s['korona']) * .6, s['zasieg']]); K = []
    for i in range(s['kepy']):
        t = (i + .35) / s['kepy']; y = H * lerp(s['korona'], .955, t ** .9); u = 0 if i == s['kepy'] - 1 else s['obrys'](t) * rng.uniform(.75, 1.08); a = la + i * 2.399963 + rng.uniform(-.3, .3); K.append((ax(y) + hor(a) * s['zasieg'] * u, rng.uniform(*s['kepa']) * lerp(1.06, .86, t), u))
    for k, (p, sz, u) in enumerate(K):
        ph = (k * .381966 + .1) % 1; c = gen(sd, 31, k)
        if u > .05 and not (lod == 2 and k % 2):
            y0 = max(4, p[1] - s['zasieg'] * u * s['wznios'] - 1.5); n = (6, 4, 2)[lod]; A0 = ax(y0); e = p - UP * sz * .2; hl = (e - A0) * [1, 0, 1]; tube(g, bez(A0, A0 + hl * .35 + UP * .6, e - hl * .25 - UP * sz * .25, e, n), np.linspace(r(y0) * .55, .11, n), (6, 4, 3)[lod], 'kora_s', (np.linspace(0, .85, n), ph), kora * .8, moss=.4)
        clump(g, p, (sz, sz * s['splaszcz'], sz), 's', (cc, cr), col * (1 + c.normal(0, .05, 3) * [1, .6, .8]) * c.uniform(.92, 1.07), lerp(.5, 1, u), ph, lod, c, s.get('karty', 15), sz * .74, down=-.25, corek=.70)
    if lod < 2:
        for k in range((s['liany'], s['liany'] // 2)[lod]): c = gen(sd, 5, k); p, sz, u = K[k % len(K)]; hang(g, p + np.array([c.normal() * .3, -.3, c.normal() * .3]) * sz, c.uniform(6, max(7, min(17, p[1] - 7))), ('pnacze2', 'sznur', 'pnacze1')[k % 3], 1.25, c, k * .3 % 1, (6, 4)[lod], .5, (.9, .95, .85), 1, cross=lod == 0)
        for k in range(2):
            c = gen(sd, 9, k); n = (9, 5)[lod]; yv = np.linspace(-.3, c.uniform(9, 17), n); b0 = c.uniform(0, 6.28); d = np.array([hor(b0 + y * .16) for y in yv]); Q = np.array([ax(y) + d[i] * (r(y) + .12) for i, y in enumerate(yv)])
            for i in range(n - 1): ribbon(g, Q[i:i + 2], 1.45, ('pnacze1', 'pnacze2')[k], d[i:i + 2], lerp(.6, 1, yv[i:i + 2] / yv[-1])[:, None] * np.ones(3), 0, 0, ((i % 4) / 4, (i % 4 + 1) / 4), .3)
    return g, {'H': H, 'r': round(s['r'] * 1.25, 2), 'korona': round(H * s['korona'], 1), 'zasieg': s['zasieg'], 'przypory': []}

# ------------------------------------------------------------------------------------------------- MLODE DRZEWA
def mlode(s, lod):
    sd = s['seed']; rng = gen(sd); g = G(); H = s['H']; k = s['typ']; r = .5
    if k == 'sadzonka':
        n = (7, 4, 3)[lod]; t = np.linspace(0, 1, n); tube(g, np.stack([np.sin(t * 2.4) * .7, -1 + (H * .92 + 1) * t, np.sin(t * 3.1 + 1) * .5 - .42], 1), lerp(.34, .07, t), (7, 5, 3)[lod], 'kora_s', (0, 0), (.95, .95, .95), ao=lerp(.7, 1, t)); cc = UP * H * .72; cr = np.array([3.6, H * .34, 3.6])
        for i in range(8):
            f = (i + .5) / 8; u = (1 - f) ** .7 * (i < 7); y = H * lerp(.40, .94, f); p = hor(i * 2.4 + sd) * 2.9 * u + UP * y; sz = lerp(2.2, 1.5, f); c = gen(sd, 3, i)
            if u and lod < 2: tube(g, np.array([[.3, y - 1.4, 0], p * [.6, 1, .6] - UP * .4, p]), [.13, .08, .04], 4, 'kora_s', (.5, i * .3 % 1), (.8, .8, .8))
            clump(g, p, (sz, sz * .62, sz), 's' if sd % 2 else 'o', (cc, cr), np.array(s['odcien']) * c.uniform(.95, 1.08), .7, i * .3 % 1, lod, c, 9, sz * 1.3, down=-.1, corek=.6)
    elif k == 'paprotnik':   # paproc drzewiasta
        n = (8, 5, 3)[lod]; t = np.linspace(0, 1, n); P = np.stack([np.sin(t * 1.9) * 1.1, -1 + (H + 1) * t, .5 * np.sin(t * 2.6)], 1); tube(g, P, lerp(.62, .40, t) * (1 + .05 * np.cos(np.arange(n) * 2.6)), (9, 6, 4)[lod], 'kora_s', (0, 0), (.62, .56, .5), ao=lerp(.65, 1, t), m=2); top = P[-1]; r = .75
        frondset(g, top, (17, 13, 8)[lod], 7.0, (2.6, 3.0, 4.0)[lod], 'paproc', .72, 1.75, (1.02, 1.05, .95), .6, 0, rng, (7, 4, 2)[lod], rows=(2, 2, 1)[lod], curl=.12)
        frondset(g, top - UP * .3, (8, 5, 0)[lod], 4.6, 1.9, 'paproc', -.35, .8, (.62, .60, .42), .5, .4, rng, (4, 2, 2)[lod], rows=1)
    else:                    # bananowiec: wielkie wzniesione liscie
        r = .6
        for j in range(3):
            a = j * 2.1 + sd; h = H * (1, .72, .5)[j]; t = np.linspace(0, 1, (5, 3, 2)[lod]); P = hor(a) * (0 if j == 0 else 1.5) + np.stack([np.cos(a) * t * .5, -1 + (h * .52 + 1) * t, np.sin(a) * t * .5], 1); tube(g, P, lerp(.52, .26, t) * (1, .8, .6)[j], (8, 6, 4)[lod], 'kora_s', (0, 0), (.72, 1.05, .60), ao=lerp(.6, 1, t))
            frondset(g, P[-1], ((9, 7, 5), (7, 5, 4), (5, 4, 3))[lod][j], h * .62, h * .19, 'banan', 1.02, 1.55, (1, 1.03, .95), .5, j * .3, rng, (7, 4, 2)[lod], vary=.12, rows=(2, 2, 1)[lod], curl=.20)
    return g, {'H': H, 'r': r, 'korona': H * .45, 'zasieg': 5, 'przypory': []}

# ------------------------------------------------------------------------------------------------- PRZEWROCONY PIEN
def kloda(s, lod):
    sd = s['seed']; g = G(); L = s['L']; n = (18, 10, 5)[lod]; sides = (16, 12, 8)[lod]; t = np.linspace(0, 1, n); R = s['r'] * lerp(1.12, .74, t); P = np.stack([(t - .5) * L, R * .62 + .35 * np.sin(t * 4 + 1), 1.1 * np.sin(t * 2.6 + sd)], 1); th = np.linspace(0, 2 * np.pi, sides + 1)
    RR = R[:, None] * (1 + .07 * np.sin(3 * th[None] + t[:, None] * 5) + .05 * np.sin(5 * th[None] - t[:, None] * 9)); RR[-1] *= .62 + .3 * np.abs(np.sin(th * 2)); tube(g, P, RR, sides, 'kora_o', (0, 0), (.80, .76, .68), moss=.92, m=4, ao=np.full(n, .92), close=True)
    at = lambda f: (np.array([np.interp(f, t, P[:, j]) for j in range(3)]), float(np.interp(f, t, R)))
    for k in range((9, 7, 5)[lod]):   # karpa z korzeniami na grubszym koncu
        c = gen(sd, k); a = k * 2 * np.pi / (9, 7, 5)[lod] + c.uniform(-.2, .2); d = np.array([-.35, math.sin(a), math.cos(a)]); tt = np.linspace(0, 1, (6, 4, 2)[lod])[:, None]; Q = P[0] + d * s['r'] * .3 + d * c.uniform(3, 5.6) * s['r'] / 2.3 * tt + np.array([-1.2, 0, 0]) * tt ** 2 + UP * np.sin(tt * 5 + k) * .3; Q[:, 1] = np.maximum(Q[:, 1], -.8); tube(g, Q, lerp(.85, .10, tt[:, 0]) * s['r'] / 2.3, (6, 5, 3)[lod], 'kora_o', (0, 0), (.62, .55, .47), moss=.5)
    e = P[0] + [-.6, 0, 0]; tube(g, np.array([P[0] + [.7, 0, 0], e]), [s['r'] * 1.2, s['r'] * 1.5], sides, 'kora_o', (0, 0), (.5, .43, .36), moss=.3, close=True)
    for k in range((22, 12, 5)[lod]):   # paprocie i siewki na grzbiecie
        c = gen(sd, 3, k); p, rr = at(c.uniform(.04, .93)); a = c.uniform(-.8, .8); frondset(g, p + np.array([0, math.cos(a), math.sin(a)]) * rr * .97, (7, 5, 4)[lod], c.uniform(1.4, 2.8), .85, ('paproc', 'paproc', 'szeroki')[k % 3], .8, 1.4, (.95, 1.02, .9), .05, k * .17 % 1, c, (4, 2, 2)[lod], rows=(2, 1, 1)[lod])
    if lod < 2:
        for k in range(16): c = gen(sd, 5, k); p, rr = at(c.uniform(.08, .9)); sg = 1 if k % 2 else -1; a = c.uniform(.95, 1.5) * sg; hat(g, p + np.array([0, math.cos(a), math.sin(a)]) * rr * .98, nrm(np.array([0, .75, sg * .8])), c.uniform(.35, .75), (8, 6)[lod], .55)
        for k in range(5): c = gen(sd, 9, k); p, rr = at(c.uniform(.2, .85)); sg = 1 if k % 2 else -1; hang(g, p + np.array([0, .4, sg * 1.02]) * rr, rr * 1.5, 'pnacze1', 1.6, c, 0, 3, 0, (.9, .95, .85), .1, cross=False)
    return g, {'H': s['r'] * 2, 'r': s['r'], 'L': L, 'zasieg': L / 2, 'przypory': []}

# ------------------------------------------------------------------------------------------------- PODSZYT
def poszycie(s, lod):
    sd = s['seed']; rng = gen(sd); g = G(); k = s['typ']; H = s['H']; lo = min(lod, 1)
    if k == 'paproc':
        frondset(g, (0, -.15, 0), (12, 7)[lo], 3.9, (1.45, 2.1)[lo], 'paproc', s.get('wznos', .98), 1.55, (1, 1.03, .95), .3, 0, rng, (5, 3)[lo], rows=(2, 1)[lo], curl=.12, vary=.24)
        if lo == 0: frondset(g, (0, 0, 0), 4, 2.0, .7, 'paproc', 1.35, .7, (1.1, 1.12, 1), .2, .5, rng, 3, rows=1)
    elif k == 'taro':
        for i in range((9, 7)[lo]):
            a = i * 2.399963; l = rng.uniform(1.6, 3.4) * lerp(1.1, .7, i / 9); tl = rng.uniform(.18, .62); d = hor(a); e = d * l * math.sin(tl) * 1.5 + UP * l * math.cos(tl); sz = rng.uniform(1.9, 2.8); br = rng.uniform(.9, 1.08)
            tube(g, np.array([[0, -.2, 0], e * .55 - d * .1, e]), [.10, .08, .05], (4, 3)[lo], 'kora_s', (.2, i * .2 % 1), (.62, 1.85, .60)); m = (4, 2)[lo]; el = .1; P = [e - d * .25]
            for j in range(m): el -= 1.15 / m; P.append(P[-1] + (d * math.cos(el) + UP * math.sin(el)) * sz / m)
            ribbon(g, P, sz * .62, 'szeroki', UP, lerp(.72, 1.05, np.linspace(0, 1, m + 1))[:, None] * np.array([1, 1.02, .96]) * br, .35, i * .2 % 1, (0, 1), np.linspace(.2, 1, m + 1), nup=.6, rows=2, curl=.15)
    elif k == 'dlon':
        for i in range((8, 6)[lo]):
            l = rng.uniform(2.2, 4.6); tl = rng.uniform(.1, .5); d = hor(i * 2.399963); e = d * l * math.sin(tl) * 1.3 + UP * l * math.cos(tl); tube(g, np.array([[0, -.2, 0], e * .55, e]), [.09, .07, .05], (4, 3)[lo], 'kora_s', (.25, i * .2 % 1), (.60, 1.75, .58)); nn = nrm(UP + d * .55); sz = rng.uniform(2.4, 3.4); Y = nrm(d - nn * np.dot(d, nn)); X = np.cross(Y, nn)
            kk = np.array([[x, y] for y in (-1, 0, 1) for x in (-1, 0, 1)], float); r2 = (kk ** 2).sum(1); P = e + .5 * sz * (kk[:, :1] * X + (kk[:, 1:] + .2) * Y) - nn * (.13 * sz * r2 / 2)[:, None]; g.add(P, nn, tile('dlon', kk[:, 0] * .5 + .5, kk[:, 1] * .5 + .5), (.4, i * .2 % 1), np.stack([r2 / 2, 0 * r2], 1), np.append(np.full(3, rng.uniform(.88, 1.08)), 1), grid(3, 3))
    elif k == 'runo':
        m = (4, 2)[lo]
        for i in range(m):
            d = hor(i * np.pi / m + .3); n = np.array([-d[2], 0, d[0]]); h = 2.7 * rng.uniform(.85, 1.1); o = n * rng.uniform(-.35, .35); kk = np.array([[x, y] for y in (0, .5, 1) for x in (-1, 0, 1)], float); P = o + d * (kk[:, :1] * 3.3 / 2) + UP * (kk[:, 1:] * h - .12) + n * ((kk[:, 1:] ** 2) * rng.uniform(-.8, .8)); C = np.ones((9, 4)); C[:, :3] = lerp(.52, 1.06, kk[:, 1])[:, None]
            g.add(P, UP * .8 + n * .25, tile('runo', (kk[:, 0] * (1 if i % 2 else -1)) * .5 + .5, kk[:, 1]), (.3, i * .25), np.stack([kk[:, 1], 0 * kk[:, 1]], 1), C, grid(3, 3))
    elif k == 'sciolka':
        kk = np.array([[x, y] for y in np.linspace(-1, 1, 4) for x in np.linspace(-1, 1, 4)]); P = np.stack([kk[:, 0] * 2.3, .13 + .05 * rng.standard_normal(16) - .10 * (kk ** 2).sum(1) / 2, kk[:, 1] * 2.3], 1); g.add(P, UP, tile('sciolka', kk[:, 0] * .5 + .5, kk[:, 1] * .5 + .5), (0, 0), (0, 0), (1, 1, 1, 0), grid(4, 4)[:, ::-1])
    elif k == 'grzyby':
        for i in range((7, 5)[lo]):
            a = i * 2.4; rr = 1.19 * math.sqrt(i / 7); h = rng.uniform(.5, 1.9) * lerp(1.15, .6, i / 7); p = hor(a) * rr; up = nrm(hor(a) * .22 * rr + UP); r = h * rng.uniform(.34, .5); tube(g, np.array([p - UP * .2, p + up * h * .5 + [0, 0, .03], p + up * h]), [.14 * h, .09 * h, .08 * h], (6, 4)[lo], 'kora_s', (0, 0), (1.5, 1.95, 1.9)); hat(g, p + up * h * .95, up, r, (10, 6)[lo], 1.0, .62)
    elif k == 'glaz':
        nu, nv = ((16, 10), (8, 6))[lo]; th = np.linspace(0, 2 * np.pi, nu + 1); fi = np.linspace(-.5 * np.pi, .5 * np.pi, nv + 1); D = np.stack([np.cos(fi)[:, None] * np.cos(th)[None], np.repeat(np.sin(fi)[:, None], nu + 1, 1), np.cos(fi)[:, None] * np.sin(th)[None]], -1); pl = nrm(gen(sd).normal(size=(13, 3))); pd = gen(sd, 1).uniform(.72, 1, 13); dt = D @ pl.T
        r = np.minimum(np.min(np.where(dt > .05, pd / np.maximum(dt, .05), 9), -1), 1.12) * (1 + .03 * np.sin(D @ np.array([5, 7, 3]))); P = D * r[..., None] * [H * .72, H * .55, H * .62] + UP * H * .22; P[:, -1] = P[:, 0]; du = np.empty_like(P); du[:, 1:-1] = P[:, 2:] - P[:, :-2]; du[:, 0] = P[:, 1] - P[:, -2]; du[:, -1] = du[:, 0]; N, I = orient(P, np.broadcast_to(UP * H * .22, P.shape), nrm(np.cross(np.gradient(P, axis=0), du)), grid(nv + 1, nu + 1)); N[0] = -UP; N[-1] = UP
        a, _, b, _ = T['kora_o']; uu = 1 - np.abs((np.arange(nu + 1) / nu * 4) % 2 - 1); mk = np.clip(N[..., 1:2] * 1.5 - .25 + .25 * np.sin(D @ np.array([9, 4, 6]))[..., None], 0, 1) * .92; C = np.zeros((nv + 1, nu + 1, 4)); C[..., :3] = (np.array([.72, .77, .82]) * (1 - mk) + np.array([.60, .98, .40]) * mk) * lerp(.55, 1.05, D[..., 1:2] * .5 + .5)
        g.add(P, N.reshape(-1, 3), np.stack([a + .004 + (b - a - .008) * np.repeat(uu[None], nv + 1, 0), np.repeat((np.arange(nv + 1) / nv * .22 + sd * .1)[:, None], nu + 1, 1)], -1).reshape(-1, 2), (0, 0), (0, 0), C.reshape(-1, 4), I)
        if lo == 0:
            for i in range(3): c = gen(sd, 3, i); a_ = c.uniform(0, 6.28); frondset(g, hor(a_) * H * .38 + UP * H * .55, 6, H * .38, H * .13, 'paproc', .7, 1.4, (.95, 1, .9), .05, 0, c, 3, rows=1)
    elif k == 'korzen':
        for i in range(4):
            c = gen(sd, i); n = (9, 5)[lo]; t = np.linspace(0, 1, n); L = c.uniform(4.5, 7.5); b = c.uniform(-.5, .5) + (0 if i < 2 else np.pi) + np.sin(t * 3 + i) * .35; tube(g, np.stack([np.cumsum(np.cos(b)) * L / n, .12 + .55 * np.abs(np.sin(t * np.pi * 1.7 + i)) * (1 - t) - .5 * t ** 3, np.cumsum(np.sin(b)) * L / n], 1), lerp(.42, .09, t), (6, 4)[lo], 'kora_o', (0, 0), (.72, .66, .58), moss=.8)
    return g, {'H': H, 'r': s.get('r', 0), 'zasieg': s.get('zasieg', 2.5), 'przypory': []}

# ------------------------------------------------------------------------------------------------- tabela wariantow
par = lambda t: .30 + .70 * math.sin(math.pi * (t * .80 + .16)) ** .8
ROD = {
 'olbrzym': (olbrzym, 3, [
  dict(seed=11, H=104, r=3.7, fins=6, przypora=(4.2, 6.6), korona=.63, rozwidlenie=.64, zasieg=31, kepy=30, kepa=(8.0, 11.5), splaszcz=.66, lean=.015, la=.6, liany=11, pnacza=3, epifity=9, kora=(1, .98, .94), odcien=(1.0, 1.0, .92)),
  dict(seed=23, H=92, r=3.3, fins=7, przypora=(3.4, 5.6), korona=.52, rozwidlenie=.55, zasieg=27, kepy=32, kepa=(7.0, 10.6), splaszcz=.72, lean=.045, la=2.7, liany=9, pnacza=3, epifity=8, kora=(.92, .90, .86), odcien=(.90, .97, .84)),
  dict(seed=37, H=118, r=4.1, fins=5, przypora=(4.8, 7.4), korona=.70, rozwidlenie=.70, zasieg=35, kepy=30, kepa=(8.8, 12.6), splaszcz=.60, lean=.02, la=4.4, liany=13, pnacza=4, epifity=10, kora=(1.04, 1.0, .95), odcien=(1.06, 1.03, .86))]),
 'srodkowe': (srodkowe, 3, [
  dict(seed=5, H=50, r=1.10, lean=.05, la=.3, gie=1.1, korona=.44, zasieg=11.5, kepy=15, kepa=(4.8, 6.8), splaszcz=.54, wznios=.35, obrys=par, liany=5, kora=(1, 1, 1), odcien=(1, 1, 1)),
  dict(seed=8, H=41, r=.95, lean=.12, la=2.2, gie=1.9, korona=.52, zasieg=10.5, kepy=14, kepa=(4.8, 6.8), splaszcz=.66, wznios=.7, obrys=lambda t: .95 - .55 * t, liany=4, kora=(.92, .95, .95), odcien=(1.05, 1.02, .90)),
  dict(seed=14, H=60, r=1.30, lean=.03, la=4.1, gie=1.3, korona=.36, zasieg=9.5, kepy=18, kepa=(4.6, 6.6), splaszcz=.76, wznios=.8, obrys=lambda t: .85 - .45 * t, liany=6, kora=(1.05, 1, .95), odcien=(.90, .97, .98))]),
 'mlode': (mlode, 3, [dict(seed=3, typ='sadzonka', H=13, odcien=(1.04, 1.04, .95)), dict(seed=4, typ='paprotnik', H=9.5), dict(seed=6, typ='bananowiec', H=11), dict(seed=10, typ='sadzonka', H=16, odcien=(.95, 1, .9))]),
 'kloda': (kloda, 3, [dict(seed=2, L=46, r=2.3), dict(seed=9, L=27, r=1.5)]),
 'paproc': (poszycie, 2, [dict(seed=1, typ='paproc', H=3), dict(seed=21, typ='paproc', H=2.4, wznos=.62)]), 'taro': (poszycie, 2, [dict(seed=2, typ='taro', H=3.4), dict(seed=12, typ='dlon', H=4.4)]),
 'runo': (poszycie, 2, [dict(seed=3, typ='runo', H=2.6)]), 'sciolka': (poszycie, 1, [dict(seed=4, typ='sciolka', H=.2)]), 'grzyby': (poszycie, 2, [dict(seed=5, typ='grzyby', H=1.9)]),
 'glaz': (poszycie, 2, [dict(seed=6, typ='glaz', H=5.2, r=2.9), dict(seed=7, typ='glaz', H=3.2, r=1.8)]), 'korzen': (poszycie, 2, [dict(seed=8, typ='korzen', H=.8)]),
}
PLIK = {'nemea_olbrzym': ['olbrzym'], 'nemea_srodkowe': ['srodkowe'], 'nemea_podszyt': ['mlode', 'kloda', 'paproc', 'taro', 'runo', 'sciolka', 'grzyby', 'glaz', 'korzen']}

# ------------------------------------------------------------------------------------------------- GLB (numpy -> glTF 2.0) i .blend
def glb(meshes, path):
    J = dict(asset=dict(version='2.0', generator='MERIDIAN drzewa.py'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], accessors=[], bufferViews=[], buffers=[], materials=[dict(name='nemea', doubleSided=True, alphaMode='MASK', alphaCutoff=.5, pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=1))]); B = bytearray()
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

info = {}; allm = {}
for f, fams in PLIK.items():
    if ONLY and not set(fams) & set(ONLY): continue
    M = {}
    for fam in fams:
        fn, L, V = ROD[fam]
        for k, s in enumerate(V):
            for lod in range(L):
                g, st = fn(s, lod); d, I = g.out(); a, b, c = (d['p'][I[j::3]] for j in range(3)); ok = np.linalg.norm(np.cross(b - a, c - a), axis=1) > 1e-8; I = I.reshape(-1, 3)[ok].ravel(); M[f'{fam}{k}_l{lod}'] = (d, I); e = info.setdefault(f'{fam}{k}', dict(st, plik=f, trojkaty=[])); e['trojkaty'].append(len(I) // 3)
            print('KROK', fam, k, info[f'{fam}{k}']['trojkaty'], 'r', info[f'{fam}{k}']['r'], flush=True)
    glb(M, os.path.join(OUT, f + '_raw.glb')); allm.update(M); print('ZAPIS', f, flush=True)
json.dump(info, open(os.path.join(OUT, 'nemea.json'), 'w'), separators=(',', ':'))

if bpy and A.get('--blend'):
    bpy.ops.wm.read_factory_settings(use_empty=True); m = bpy.data.materials.new('nemea'); m.use_nodes = True
    if A.get('--atlas'):
        im = m.node_tree.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(A['--atlas'])); bs = m.node_tree.nodes.get('Principled BSDF'); m.node_tree.links.new(im.outputs['Color'], bs.inputs['Base Color']); m.node_tree.links.new(im.outputs['Alpha'], bs.inputs['Alpha'])
    x = 0
    for n, (d, I) in allm.items():
        me = bpy.data.meshes.new(n); p = d['p']; me.from_pydata(np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1).tolist(), [], I.reshape(-1, 3).tolist())
        for nm, k in (('UVMap', 't'), ('Wiatr', 'w'), ('Lisc', 'l')): u = me.uv_layers.new(name=nm); u.data.foreach_set('uv', d[k][I].astype(np.float32).ravel())
        ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='POINT'); ca.data.foreach_set('color', d['c'].astype(np.float32).ravel()); me.materials.append(m); me.update(); ob = bpy.data.objects.new(n, me); w = float(np.abs(p[:, 0]).max()); x += w; ob.location = (x, 0, 0); x += w + 2; bpy.context.scene.collection.objects.link(ob)
    bpy.context.preferences.filepaths.save_version = 0; bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend']), compress=True); print('ZAPIS', A['--blend'], flush=True)
