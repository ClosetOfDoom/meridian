# ZIELONA, pradawny las strefy umiarkowanej: deby, buki, lipy, brzozy, klony, jarzeby, krzewy, powalone pnie, glazy, paprocie, trawy i kwiaty.
# blender -b --factory-startup --python tools/assets/las/zielona_rosliny.py -- --out KATALOG [--blend plik.blend --atlas kolor.png] [--only dab,buk]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rosliny_lib import *
a, b, c, d = .375, .625, .875, .9375
ustaw({'kora_d': (0, 0, .125, 1), 'kora_b': (.125, 0, .25, 1), 'kora_w': (.25, 0, .375, 1), 'kora_s': (.125, 0, .25, 1),
 'dab1': (a, .75, b, 1), 'dabG': (b, .75, c, 1), 'lip1': (a, .5, b, .75), 'lipG': (b, .5, c, .75), 'klon1': (a, .25, b, .5), 'brz1': (b, .25, c, .5), 'jarz': (a, 0, b, .25), 'sciolka': (b, 0, c, .25),
 'paproc': (c, .75, 1, 1), 'orlica': (c, .5, 1, .75), 'dzwonek': (c, .4375, d, .5), 'zawilec': (d, .4375, 1, .5), 'mak': (c, .375, d, .4375), 'rumianek': (d, .375, 1, .4375), 'chaber': (c, .3125, d, .375), 'jaskier': (d, .3125, 1, .375),
 'glog': (c, .25, d, .3125), 'klos': (d, .25, 1, .3125), 'bluszcz': (c, .125, 1, .25), 'zdzblo': (c, 0, d, .125), 'sloje': (d, .0625, 1, .125), 'huba': (d, 0, 1, .0625)})
kopula = lambda dol, szer: lambda u: (dol + (1 - dol) * min(1, u / szer) ** .6) if u < szer else math.sqrt(max(0, 1 - ((u - szer) / (1 - szer)) ** 2.3))

# ------------------------------------------------------------------------------------------------- podszyt i martwe drewno
def krzew(s, lod):
    """wiele pedow z jednej nasady, liscie na koncach; leszczyna, glog (z bialym kwieciem), mlody dab"""
    sd = s['seed']; g = G(); rng = gen(sd); H = s['H']; n = s['pedy']; sk = Szkielet((0, -.4, 0)); kon = []
    for i in range(n):
        a = i * 2.399963 + rng.uniform(-.3, .3); e = lerp(1.45, s.get('rozchyl', .75), (i + .5) / n); L = H * rng.uniform(.72, 1.0); P = []; q = np.array([0, -.4, 0]) + hor(a) * .25
        for j in range(6): t = (j + 1) / 6; ee = e - .35 * t * t; q = q + (hor(a + .3 * math.sin(j + sd)) * math.cos(ee) + UP * math.sin(ee)) * L / 6; P.append(q)
        sk.tor(0, P, i + 1); kon.append(len(sk.P) - 1)
        for j in (2, 3, 4):
            b = a + rng.choice([-1, 1]) * rng.uniform(.6, 1.3); w = len(sk.P) - 6 + j; w = [k for k in range(len(sk.P)) if sk.kon[k] == i + 1][j]; q = sk.P[w]; sk.tor(w, [q + (hor(b) * .8 + UP * .5) * L * .11 * m for m in (1, 2)], i + 1)
    R = np.maximum(grubosci(sk, .035, 2.2), .03); W = wagi(sk, 1, H * 1.2); galezie(g, sk, R, lod, dict(s, prog=(.03, .06, .11)), s['kolumna'], 1, W)
    P = np.array(sk.P); cc = np.array([0, H * .5, 0]); cr = np.array([H * .62, H * .55, H * .62]); idx = [k for k in range(1, len(P)) if P[k][1] > H * s.get('od', .26)]; idx = wybierz(P, sorted(idx, key=lambda k: -P[k][1]), s['odstep'] * (1, 1.35, 1.9)[lod]); K = s['kafel']
    for k in idx:
        c = gen(sd, 5, k); q = (P[k] - cc) / cr; out = nrm(q + 1e-6); ao = lerp(.55, 1.05, np.clip(np.linalg.norm(q), 0, 1)) * lerp(.72, 1.06, np.clip(q[1] * .5 + .5, 0, 1)); ton = np.array(s['odcien']) * c.uniform(.9, 1.1); NF = lambda X: nrm(.7 * nrm((X - cc) / cr + 1e-6) + .4 * UP)
        for m in range((s['kart'], 2, 1)[lod]):
            sz = s['karta'] * (1, 1.25, 1.75)[lod] * c.uniform(.82, 1.15); n_ = nrm(out * .7 + UP * .45 + c.normal(0, .35, 3)); X, Y = basis(n_, c.uniform(0, 6.28)); karta(g, P[k] + c.normal(0, .18, 3) * s['karta'], X, Y, sz, sz, K[m % len(K)] if lod < 2 else K[0], NF, ton * ao, min(1, W[k] + .1), (sk.kon[k] * .381966) % 1, lod, s.get('luk', .14), .3, c.random() < .5)
    return g, dict(H=round(H, 1), r=.35, korona=round(H * .3, 1), zasieg=round(H * .7, 1), cokol=.5)

def kloda(s, lod):
    """powalony olbrzym z wykrotem: talerz korzeni i ziemi, zlamany czubek z drzazgami, huby, mloda zielen na grzbiecie; os wzdluz x"""
    sd = s['seed']; g = G(); rng = gen(sd); L, r = s['L'], s['r']; n = (22, 9, 4)[lod]; t = np.linspace(0, 1, n); x = lerp(-L / 2, L / 2, t); y = r * .62 + .10 * r * np.sin(t * 5 + sd); P = np.stack([x, y, .35 * r * np.sin(t * 3.2 + sd)], 1); sides = (18, 9, 5)[lod]; th = np.linspace(0, 2 * np.pi, sides + 1)
    R = (lerp(r * 1.12, r * .74, t) * (1 + .05 * np.sin(t * 21 + sd)))[:, None] * (1 + .05 * np.sin(3 * th + sd) + .03 * np.sin(5 * th))[None]; bark = s['kolumna']; tube(g, P, R, sides, bark, col=np.array(s['kora']), ao=lerp(.72, .95, t) * 1.0)
    for e, k in ((0, 0), (1, n - 1)):   # oba konce: sloje i ciemna prochnica w srodku
        c0 = P[k]; d = nrm(P[k] - P[1 if k == 0 else k - 1]); X, Y = basis(d, 0); rr = float(R[k].mean()) * .99; m = sides; a = np.linspace(0, 2 * np.pi, m + 1)[:-1]; rim = c0 + (X * np.cos(a)[:, None] + Y * np.sin(a)[:, None]) * rr; V = np.concatenate([rim, [c0 - d * r * .25]]); C = np.ones((m + 1, 4)); C[:, 3] = 0; C[:, :3] = .82; C[-1, :3] = .30; I = [[j, (j + 1) % m, m] for j in range(m)]; I = I if np.dot(np.cross(V[I[0][1]] - V[I[0][0]], V[m] - V[I[0][0]]), d) > 0 else [q[::-1] for q in I]; g.add(V, d, tile('sloje', np.append(.5 + .46 * np.cos(a), .5), np.append(.5 + .46 * np.sin(a), .5)), (0, 0), (0, 0), C, I)
    if lod < 2:
        for k in range((9, 5)[lod]):   # drzazgi zlomu
            c = gen(sd, 3, k); a = c.uniform(0, 6.28); X, Y = basis(np.array([1., 0, 0]), a); b = P[-1] + X * r * .62; tube(g, np.stack([b - [.5, 0, 0], b + X * .06 * r + [c.uniform(.5, 1.6) * r * .5, 0, 0], b + X * .1 * r + [c.uniform(.8, 1.6) * r, 0, 0]]), [r * .17, r * .10, .02], 4, bark, col=np.array(s['kora']) * 1.25)
    if s.get('wykrot') and lod < 2:   # talerz korzeni
        for k in range((17, 9)[lod]):
            c = gen(sd, 7, k); a = k * 2.399963; q = c.uniform(1.0, 2.5) * r; d = np.array([0, math.sin(a), math.cos(a)]); m = (7, 4)[lod]; tt = np.linspace(0, 1, m)[:, None]; b = P[0] + d * r * .55; Q = b + d * q * tt + np.array([-1, 0, 0]) * (r * .25 + c.uniform(-.2, .7) * q * tt ** 1.6 * .5) + UP * -.35 * r * tt ** 2 + np.stack([0 * tt[:, 0], np.sin(tt[:, 0] * 7 + k), np.cos(tt[:, 0] * 6 + k)], 1) * .12 * r * tt; Q[:, 1] = np.maximum(Q[:, 1], -.5); tube(g, Q, lerp(r * .30, .05, tt[:, 0] ** .7), (6, 4)[lod], bark, col=np.array(s['kora']) * .72, ao=lerp(.9, .7, tt[:, 0]))
        dodaj_kamien(g, sd, 1, (r * .55, r * 1.55, r * 1.55), (.50, .40, .30), przes=(-L / 2 - r * .25, r * .55, 0), y=0)
    if lod < 2:
        for k in range((s.get('huby', 9), 3)[lod]):
            c = gen(sd, 9, k); q = c.uniform(.15, .85); sg = 1 if k % 3 else -1; d = np.array([0, 0, sg]); j = min(n - 1, int(q * (n - 1))); base = P[j] + np.array([q * L - L / 2 - P[j][0], 0, 0]) + UP * r * c.uniform(-.1, .55); huba(g, base + d * math.sqrt(max(.05, (R[j].mean()) ** 2 - (base[1] - P[j][1]) ** 2)) * .96, d, c.uniform(.4, .95) * (1, 1.2)[lod], c, (9, 5)[lod])
        for k in range((s.get('konary', 3), 2)[lod]):
            c = gen(sd, 13, k); q = c.uniform(.45, .9); j = int(q * (n - 1)); a = c.uniform(-1.1, 1.1); d = nrm(np.array([.5, math.cos(a), math.sin(a)])); m = np.linspace(0, 1, 4)[:, None]; Lk = c.uniform(1.2, 2.8) * r; tube(g, P[j] + d * (r * .6 + Lk * m) + UP * -.1 * Lk * m ** 2, lerp(.26 * r, .10 * r, m[:, 0]), (6, 4)[lod], bark, col=np.array(s['kora']) * .9, close=True)
        for k in range((s.get('zielen', 7), 3)[lod]): c = gen(sd, 21, k); j = int(c.uniform(.1, .95) * (n - 1)); frondset(g, P[j] + UP * R[j].mean() * .9 + [0, 0, c.uniform(-.4, .4) * r], (6, 4)[lod], c.uniform(1.1, 2.0), .8, 'paproc', .6, 1.4, (.95, 1, .9), .2, c.random(), c, (3, 2)[lod], rows=1)
    return g, dict(H=round(r * 1.8, 1), r=round(r, 2), L=L, zasieg=round(L / 2, 1), korona=0, cokol=round(r, 2))

def pniak(s, lod):
    sd = s['seed']; g = G(); rng = gen(sd); r = s['r']; top = s['H']; axis = lambda y: UP * y; rad = pien(g, dict(s, guzy=0, nabiegi=7), lod, axis, top, s['kolumna'], r * .93)
    m = (18, 10, 6)[lod]; a = np.linspace(0, 2 * np.pi, m + 1)[:-1]; zz = top + (.22 * np.sin(a * 3 + sd) + .16 * np.sin(a * 7)) * r * .5; rr = r * .955; V = np.concatenate([np.stack([np.cos(a) * rr, zz - .05, np.sin(a) * rr], 1), [[0, top - .3 * r, 0]]]); C = np.ones((m + 1, 4)); C[:, 3] = 0; C[:, :3] = 1.05; C[-1, :3] = .55; g.add(V, UP, tile('sloje', np.append(.5 + .46 * np.cos(a), .5), np.append(.5 + .46 * np.sin(a), .5)), (0, 0), (0, 0), C, [[j, m, (j + 1) % m] for j in range(m)])
    if lod < 2:
        for k in range((6, 3)[lod]): c = gen(sd, 4, k); b = c.uniform(0, 6.28); huba(g, UP * c.uniform(.4, .8) * top + hor(b) * rad(top * .5, b) * .95, hor(b), c.uniform(.35, .7), c, (9, 5)[lod])
        for k in range((4, 2)[lod]): c = gen(sd, 8, k); b = c.uniform(0, 6.28); frondset(g, hor(b) * r * .6 + UP * (top - .1), 5, c.uniform(1, 1.7), .8, 'paproc', .6, 1.4, (.95, 1, .9), .2, c.random(), c, (3, 2)[lod], rows=1)
    return g, dict(H=round(top, 1), r=round(r, 2), zasieg=round(r * 2, 1), korona=0, cokol=round(r * 1.25, 2))

def glaz(s, lod):
    g = G(); dodaj_kamien(g, s['seed'], lod, s['wym'], (.92, .95, .90)); return g, dict(H=round(s['wym'][1] * 1.2, 1), r=round(max(s['wym'][0], s['wym'][2]) * .92, 2), zasieg=round(max(s['wym']), 1), korona=0, cokol=round(max(s['wym'][0], s['wym'][2]) * .92, 2))

def urwisko(s, lod):
    """prog wodospadu: jedna sciana skalna z warstwami, blokami i szczelinami, obrys = kola kolizji z motion/verdure.js glen.cols (r 24 w srodku, r 12 po bokach);
    wneka |x| < 7.2 z przodu (+z) na wode, na wierzchu koryto strumienia"""
    g = G(); sd = s['seed']; kola = ((0, 0, 23.6), (19, -4, 11.7), (-19, -4, 11.7)); W0 = 7.4
    def brzeg(a):   # promien sumy kol widzianej ze srodka
        d = np.array([math.sin(a), math.cos(a)]); m = 0
        for x, z, r in kola: t = d[0] * x + d[1] * z; q = t * t - (x * x + z * z - r * r); m = max(m, t + math.sqrt(q)) if q > 0 else m
        return d * m
    a0 = math.asin(W0 / 23.6); O = [brzeg(a) for a in np.linspace(a0 + .02, 2 * math.pi - a0 - .02, 150)]; O += [np.array([-W0, z]) for z in np.linspace(20.5, 6, 14)] + [np.array([x, 4.6 + .8 * (x / W0) ** 2]) for x in np.linspace(-W0 + .8, W0 - .8, 12)] + [np.array([W0, z]) for z in np.linspace(6, 20.5, 14)]; O = np.array(O)
    for _ in range(3): O = .5 * O + .25 * np.roll(O, 1, 0) + .25 * np.roll(O, -1, 0)
    dl = np.linalg.norm(np.roll(O, -1, 0) - O, axis=1); S = np.concatenate([[0], np.cumsum(dl)]); OO = np.vstack([O, O[:1]]); per = S[-1]; m = int(per / .72); u = np.linspace(0, per, m + 1); C2 = np.stack([np.interp(u, S, OO[:, k]) for k in (0, 1)], 1); T2 = np.roll(C2[:-1], -1, 0) - np.roll(C2[:-1], 1, 0); T2 = np.vstack([T2, T2[:1]]); T2 /= np.linalg.norm(T2, axis=1)[:, None]; N2 = np.stack([-T2[:, 1], T2[:, 0]], 1)
    if np.sum(N2[5] * C2[5]) < 0: N2 = -N2
    x, z = C2[:, 0], C2[:, 1]; wn = smooth(8.6, 7.2, np.abs(x)) * smooth(-2, 3, z); bok = smooth(20.5, 24.5, np.abs(x)); top = lerp(lerp(37.6, 30.6, bok), 34.3, wn) + (1 - wn) * (.8 * np.sin(u * .47) + .6 * np.sin(u * 1.31 + 2)); los = lambda *k: gen(sd, *[int(v) & 1023 for v in k]).uniform(-1, 1, 5)
    nv = 58; v = np.linspace(0, 1, nv); Y = -4 + (top[None] + 4) * v[:, None]; U = np.repeat(u[None], nv, 0); yw = Y + .9 * np.sin(U * .21 + sd) + .35 * np.sin(U * .63) + .06 * x[None]
    gr = np.cumsum([0] + [2.6 + 3.2 * abs(los(1, k)[0]) for k in range(16)]) - 7; wa = np.searchsorted(gr, yw) - 1; fy = (yw - gr[wa]) / (gr[wa + 1] - gr[wa]); hy = gr[wa + 1] - gr[wa]
    D = np.zeros_like(Y); A = np.ones_like(Y); UV = np.zeros(Y.shape + (2,)); memo = {}
    for i in range(nv):
        for j in range(m + 1):
            w = wa[i, j]; ju = U[i, j] % per; sz = memo.setdefault(('w', w), 4.2 + 3.4 * abs(los(2, w)[0])); nk = max(4, round(per / sz)); q = (ju / per * nk + los(3, w)[1] + .10 * math.sin(yw[i, j] * 1.7 + w)) % nk; k = int(q); fx = q - k; r = memo.setdefault((w, k), los(4, w, k)); e = min(fx, 1 - fx) * per / nk; ey = min(fy[i, j], 1 - fy[i, j]) * hy[i, j]
            D[i, j] = 1.05 * r[0] + .55 * r[1] * (fx - .5) * 2 + .5 * r[2] * (fy[i, j] - .5) - 1.0 * math.exp(-(e / .42) ** 2) - .8 * math.exp(-(ey / .38) ** 2) + .35 * smooth(.6, 1, fy[i, j]) + .10 * math.sin(ju * 2.9 + yw[i, j] * 1.3) + .08 * math.sin(yw[i, j] * 4.1 - ju * 1.7); A[i, j] = (.42 + .58 * smooth(.05, .75, min(e, ey * 1.15))) * (.86 + .14 * r[3])
            uu = ju / per * 2 * round(per / 17.6) % 2; UV[i, j] = (uu if uu < 1 else 2 - uu, Y[i, j] / 44)
    odch = lerp(-.075 * np.maximum(Y, 0) ** 1.0, .10 * np.maximum(Y, 0), wn[None]) - lerp(0, 0, wn)[None]; D = D * lerp(1, .55, wn[None]) + odch + .9 - lerp(0, 1.4, wn[None])
    P = np.stack([x[None] + N2[None, :, 0] * D, Y, z[None] + N2[None, :, 1] * D], -1)
    def dodaj(P, UV, A, odwr):
        gu = np.gradient(P, axis=1); gv = np.gradient(P, axis=0); N = nrm(np.cross(gu, gv)); N = N if odwr(N) else -N; C = np.zeros(P.shape[:2] + (4,)); C[..., :3] = np.array([.96, .98, .94]) * (A * lerp(.72, 1.05, np.clip(N[..., 1] * .5 + .5, 0, 1)))[..., None]; u0, _, u1, _ = siatka.T['kora_b']; I = grid(P.shape[0], P.shape[1]); p = P.reshape(-1, 3); fn = np.cross(p[I[:, 1]] - p[I[:, 0]], p[I[:, 2]] - p[I[:, 0]]); I = I if np.sum(fn * N.reshape(-1, 3)[I[:, 0]]) > 0 else I[:, ::-1]
        g.add(p, N.reshape(-1, 3), np.stack([u0 + .004 + (u1 - u0 - .008) * UV[..., 0], UV[..., 1]], -1).reshape(-1, 2), (0, 0), (0, 0), C.reshape(-1, 4), I)
    dodaj(P, UV, A, lambda N: np.sum(N[20, :, [0, 2]].T * N2) > 0)
    # wierzch: od krawedzi do grzbietu; srodkiem koryto, ktore zasila wodospad
    tx = np.where((np.abs(P[-1, :, 0]) < 12) & (z > 3.2) & (np.abs(x) > W0 - .9), np.sign(x) * 12, np.clip(P[-1, :, 0], -17, 17)); K = 9; f = np.linspace(0, 1, K)[:, None]; X = lerp(P[-1][None, :, 0], tx[None], f); Zz = lerp(P[-1][None, :, 2], -8, f); kor = smooth(8.8, 6.0, np.abs(X)); gl = 1 - smooth(18, 25, np.abs(X)); Yt = lerp(31.2, 38.2, gl) + .7 * np.sin(X * .55 + 1) * np.cos(Zz * .47) + .35 * np.sin(X * 1.3 + Zz * 1.1); Yt = lerp(Yt, 33.75 + .2 * np.sin(Zz * .9), kor); Yt = lerp(P[-1][None, :, 1], Yt, smooth(0, .35, f)); Q = np.stack([X, Yt, Zz], -1)
    uu = (X / 8.8 + .3) % 2; dodaj(Q, np.stack([np.where(uu < 1, uu, 2 - uu), Zz / 44], -1), lerp(.9, 1.0, f) * np.ones_like(X), lambda N: N[..., 1].mean() > 0)
    rng = gen(sd, 9)
    for i in range(16):   # rumosz u stop i glazy na krawedzi
        th = (.42 + 1.25 * i / 15) * (1 if i % 2 else -1); e = brzeg(th); a = rng.uniform(1.3, 3.4); q = e * (1.0 + rng.uniform(-.02, .07)); dodaj_kamien(g, 260 + i, 1 if a > 2.3 else 2, (a, a * .8, a * .9), (.88, .92, .86), przes=(q[0], a * .15, q[1]), y=.1)
    for x_, z_, a in ((-10.5, 9, 3.2), (11, 11, 2.7), (-14, -2, 3.8), (13, -6, 4.2), (-7.5, -11, 2.8), (9.5, 2, 2.1), (-23, -6, 3.0), (24, -3, 2.6)): dodaj_kamien(g, 290 + int(x_), 1, (a, a * .75, a * .9), (.92, .95, .9), przes=(x_, (31 if abs(x_) > 19 else 37.6), z_), y=.1)
    return g, dict(H=38, r=24, zasieg=31, korona=0, cokol=24)

def paproc(s, lod):
    g = G(); c = gen(s['seed']); frondset(g, np.zeros(3), (s['n'], max(4, s['n'] // 2))[lod], s['L'], s.get('wznos', .95), s['kafel'], s['szer'], 1.7, s['odcien'], .30, .3, c, (4, 2)[lod], rows=s.get('rows', 2) if lod == 0 else 1); return g, dict(H=round(s['L'] * .8, 1), r=.4, zasieg=round(s['L'], 1), korona=0)

def trawa(s, lod):
    g = G(); c = gen(s['seed']); n = (s['n'], max(4, s['n'] // 3))[lod]; zdzbla(g, n, s['h'], s['w'] * (1, 1.9)[lod], c, s['r'], (3, 2)[lod], s.get('wyg', .5), s['odcien'])
    for k in range((s.get('klosy', 0), 0)[lod]): a = c.uniform(0, 6.28); q = c.uniform(0, s['r']); b = hor(a) * q; h = s['h'] * c.uniform(1.0, 1.35); e = b + hor(a) * h * .16 + UP * h; lodyga(g, b, e, .02, (1.05, 1, .7), .3); X = hor(c.uniform(0, 6.28)); w = .30; V = np.array([e - X * w * .5 - UP * .25, e + X * w * .5 - UP * .25, e + X * w * .5 + UP * .55, e - X * w * .5 + UP * .55]); g.add(V, UP + 0 * V, tile('klos', [0, 1, 1, 0], [0, 0, 1, 1]), (.25, .3), (1, 0), (1, 1, 1, 1), [[0, 1, 2], [0, 2, 3]])
    return g, dict(H=round(s['h'], 1), r=.3, zasieg=round(s['r'] + s['h'] * .4, 1), korona=0)

def lan(s, lod):
    """kepa kwiatow: lodygi, glowki z atlasu zwrocone do slonca i troche na boki, liscie u nasady"""
    g = G(); c = gen(s['seed']); n = (s['n'], max(3, s['n'] // 2))[lod]; zdzbla(g, (s.get('lisci', 9), s.get('lisci', 9) // 3)[lod], s['h'] * .62, s.get('lw', .13), c, s['r'], 2, .7, s.get('lodc', (.85, 1, .8)))
    for i in range(n):
        a = i * 2.399963 + c.uniform(-.5, .5); q = s['r'] * math.sqrt((i + .5) / n); b = hor(a) * q; h = s['h'] * c.uniform(.72, 1.15); e = b + hor(c.uniform(0, 6.28)) * h * .13 + UP * h; ph = c.random(); K = s['kafel'][i % len(s['kafel'])]; z = s['gl'] * c.uniform(.85, 1.2) * (1, 1.25)[lod]
        if lod == 0: lodyga(g, b - UP * .1, e, .016, (.8, 1, .7), ph)
        if s.get('pion'):   # dzwonki: cala kisc na lodydze, dwie karty na krzyz
            for m in range((2, 1)[lod]): X = hor(ph * 6.28 + m * 1.57); V = np.array([e - X * z * .5 - UP * h * .62, e + X * z * .5 - UP * h * .62, e + X * z * .5 + UP * .1, e - X * z * .5 + UP * .1]); g.add(V, nrm(UP + .3 * X), tile(K, [0, 1, 1, 0], [0, 0, 1, 1]), (.25, ph), (1, 0), np.array([[.95, .95, 1, 1]] * 4) * 1.0, [[0, 1, 2], [0, 2, 3]])
        else: glowka(g, e, nrm(UP + hor(c.uniform(0, 6.28)) * c.uniform(.15, .6)), z, K, np.array([1, 1, 1]) * c.uniform(1.0, 1.15), ph)
    return g, dict(H=round(s['h'] * 1.1, 1), r=.3, zasieg=round(s['r'] + .3, 1), korona=0)

def sciolka(s, lod):
    g = G(); c = gen(s['seed'])
    for i in range(s['n']): a = c.uniform(0, 6.28); X = hor(a); Y = hor(a + 1.5708); z = c.uniform(2.0, 3.2); karta(g, hor(i * 2.4) * s['r'] * math.sqrt(i / s['n']) + UP * (.05 + .03 * i), X, Y, z, z, 'sciolka', lambda P: UP + 0 * P, np.array([1, .97, .92]) * c.uniform(.8, 1.05), 0, 0, 2, .03, 0)
    return g, dict(H=.3, r=.1, zasieg=round(s['r'] + 1.5, 1), korona=0)

def grzyby(s, lod):
    """kepa grzybow: trzon i kapelusz z obrotu, kolory z kafla huby"""
    g = G(); c = gen(s['seed']); sides = (9, 5)[lod]; th = np.linspace(0, 2 * np.pi, sides + 1)
    for i in range((s['n'], max(2, s['n'] // 2))[lod]):
        p = hor(i * 2.399963) * s['r'] * math.sqrt((i + .3) / s['n']); h = s['h'] * c.uniform(.55, 1.15); q = h * c.uniform(.42, .62); y = np.array([-.1, h * .75, h * .74, h * .86, h * 1.02, h * 1.08]); rr = np.array([h * .11, h * .08, q, q * .93, q * .55, .01]); v = [.92, .97, .90, .55, .25, .04]; V = p + np.stack([np.cos(th)[None] * rr[:, None], np.repeat(y[:, None], sides + 1, 1), np.sin(th)[None] * rr[:, None]], -1); N = np.stack([np.cos(th)[None] * np.array([1, 1, .6, .9, .4, .02])[:, None], np.repeat(np.array([0, -.1, -.7, .5, .9, 1])[:, None], sides + 1, 1), np.sin(th)[None] * np.array([1, 1, .6, .9, .4, .02])[:, None]], -1); C = np.ones((6, sides + 1, 4)); C[..., 3] = 0; C[..., :3] = np.array(s['odcien']) * np.array([.7, .8, .55, 1, 1.1, 1.15])[:, None, None]; C[:2, :, :3] = np.array([1.15, 1.1, 1.0]) * np.array([.7, .95])[:, None, None]; f = V.reshape(-1, 3); I = grid(6, sides + 1); fn = np.cross(f[I[:, 1]] - f[I[:, 0]], f[I[:, 2]] - f[I[:, 0]]); I = I if np.sum(fn * N.reshape(-1, 3)[I[:, 0]]) > 0 else I[:, ::-1]; g.add(V, N.reshape(-1, 3), tile('huba', np.tile(np.linspace(0, 1, sides + 1), 6), np.repeat(v, sides + 1)), (0, 0), (0, 0), C.reshape(-1, 4), I)
    return g, dict(H=round(s['h'], 1), r=.2, zasieg=s['r'], korona=0)

def bluszcze(s, lod):
    """plat bluszczu na mur i skale: karty przylegajace do plaszczyzny z=0, zwrocone w +z; wysokosc H, szerokosc B"""
    g = G(); c = gen(s['seed']); n = (s['n'], s['n'] // 3)[lod]
    for i in range(n): t = (i + .5) / n; x = c.normal(0, .30) * s['B'] * (1 - .55 * t); y = s['H'] * t ** 1.15; z = s['karta'] * (1, 1.6)[lod] * c.uniform(.8, 1.15) * (1 - .35 * t); ro = c.uniform(-.7, .7); X = np.array([math.cos(ro), math.sin(ro), 0]); Y = np.array([-math.sin(ro), math.cos(ro), 0]); karta(g, np.array([x, y, .12 + .05 * (i % 3)]), X, Y, z, z, 'bluszcz', lambda P: nrm(np.array([0, .4, 1.]) + 0 * P), np.array([1, 1, .95]) * lerp(.72, 1.05, t) * c.uniform(.88, 1.1), .05, c.random(), max(lod, 1), .12, .2, c.random() < .5)
    return g, dict(H=s['H'], r=.2, zasieg=s['B'] / 2, korona=0)

ROD = {
 # olbrzymy: dab (nisko rozwidlony, krete konary), buk (gladki szary pien, wysoka kopula), lipa (gesta, sercowata korona)
 'dab': (lisciaste, 3, [dict(seed=11, H=72, r=4.4, zasieg=40, korona=.30, rozwidlenie=.27, przewodnik=.72, konary=7, konar_od=.70, wznos=(.42, 1.05), uklon=.72, krety=.22, gie=1.3, lean=.03, la=.6, obrys=kopula(.72, .36), cele=640, masa=10.5, mas=30, krok=2.7, kill=3.6, trop=.05, nabiegi=8, stopa=1.15, guzy=6, dziuple=[(9.2, 1.2, 2.3, 1.55)], bluszcz=2, epifity=9, huby=2, kora=(.80, .79, .76), kafel=('dabG',), odstep=3.3, kart=3, lodi=(3, 2, 1), lodk=(1, 1.35, 1.95), lodn=(1, 1.22, 1.75), karta=6.0, plaskie=.34, odcien=(.92, 1, .86), zweza=.80)]),
 'buk': (lisciaste, 3, [dict(seed=23, H=88, r=3.0, zasieg=27, korona=.38, rozwidlenie=.46, przewodnik=.86, konary=8, konar_od=.74, wznos=(.70, 1.2), uklon=.55, krety=.13, gie=.9, lean=.02, la=2.1, kolumna='kora_b', obrys=kopula(.66, .34), cele=560, masa=8.6, mas=30, krok=2.7, kill=3.6, trop=.12, nabiegi=8, stopa=1.35, guzy=2, bluszcz=0, epifity=4, huby=1, kora=(1, 1, .97), kafel=('lipG',), odstep=3.2, kart=3, lodi=(3, 2, 1), lodk=(1, 1.35, 1.95), lodn=(1, 1.22, 1.75), karta=5.8, plaskie=.42, odcien=(.86, 1, .80), zweza=.78)]),
 'lipa': (lisciaste, 3, [dict(seed=37, H=76, r=3.7, zasieg=31, korona=.26, rozwidlenie=.30, przewodnik=.84, konary=8, konar_od=.66, wznos=(.55, 1.15), uklon=.62, krety=.17, gie=1.1, lean=.035, la=4.0, obrys=kopula(.80, .28), cele=640, masa=9.4, mas=32, krok=2.7, kill=3.6, trop=.09, nabiegi=7, stopa=1.05, guzy=9, dziuple=[(13.5, 2.6, 1.7, 1.2)], bluszcz=3, epifity=6, huby=1, kora=(.74, .77, .74), kafel=('lipG',), odstep=3.3, kart=3, lodi=(3, 2, 1), lodk=(1, 1.35, 1.95), lodn=(1, 1.22, 1.75), karta=6.0, plaskie=.34, odcien=(1.08, 1.06, .74), zweza=.80)]),
 # drzewa srednie
 'brzoza': (lisciaste, 3, [dict(seed=41, H=47, r=1.0, zasieg=10.5, korona=.42, rozwidlenie=.40, przewodnik=.93, konary=9, konar_od=.80, wznos=(.75, 1.15), uklon=.9, krety=.12, gie=.9, lean=.05, la=1.0, kolumna='kora_w', obrys=lambda u: math.sin(math.pi * min(1, .10 + u * .86)) ** .7, cele=230, krok=2.1, kill=2.5, trop=.10, nabiegi=5, stopa=1, kora=(1, 1, 1), kafel=('brz1',), zwis=True, odstep=2.15, kart=2, lodi=(2, 1, 1), lodk=(1, 1.4, 1.9), lodn=(1, 1.3, 1.9), karta=4.5, odcien=(1.02, 1.05, .92), cienkie=.3, prog=(.10, .22, .4), zweza=.7)]),
 'klon': (lisciaste, 3, [dict(seed=53, H=42, r=1.35, zasieg=14, korona=.28, rozwidlenie=.32, przewodnik=.84, konary=7, konar_od=.72, wznos=(.55, 1.1), uklon=.6, krety=.17, gie=.9, lean=.04, la=3.0, obrys=kopula(.78, .32), cele=230, masa=5.6, mas=17, krok=2.1, kill=2.8, trop=.10, nabiegi=6, stopa=1, bluszcz=1, kora=(.86, .84, .80), kafel=('klon1',), odstep=1.8, kart=3, lodi=(3, 1, 1), lodk=(1, 1.6, 2.35), lodn=(1, 1.3, 1.9), karta=3.5, plaskie=.45, luk=.30, odcien=(.94, 1.16, .92), prog=(.10, .24, .45), zweza=.74)]),
 'jarzab': (lisciaste, 3, [dict(seed=61, H=25, r=.62, zasieg=8.6, korona=.30, rozwidlenie=.30, przewodnik=.86, konary=6, konar_od=.70, wznos=(.7, 1.2), uklon=.7, krety=.17, gie=.7, lean=.06, la=5.0, kolumna='kora_b', obrys=kopula(.72, .40), cele=110, masa=3.8, mas=11, krok=1.7, kill=2.2, trop=.10, nabiegi=4, stopa=1, kora=(.92, .90, .86), kafel=('jarz',), odstep=1.35, kart=3, lodi=(3, 1, 1), lodk=(1, 1.6, 2.3), lodn=(1, 1.35, 1.9), karta=2.5, plaskie=.45, luk=.28, odcien=(1.28, 1.24, 1.05), koncowka=.07, prog=(.07, .15, .28), zweza=.74)]),
 'mlode': (krzew, 3, [dict(seed=71, H=8.5, pedy=7, kolumna='kora_b', kora=(.8, .74, .64), kafel=('lip1', 'lipG'), odstep=1.35, kart=3, karta=2.5, luk=.28, odcien=(.95, 1, .85)), dict(seed=72, H=6.2, pedy=6, rozchyl=.6, kolumna='kora_d', kora=(.8, .78, .75), kafel=('glog', 'dabG', 'glog'), odstep=1.0, kart=4, karta=1.9, odcien=(1, 1, .95)), dict(seed=73, H=11, pedy=3, rozchyl=1.1, kolumna='kora_d', kora=(.8, .78, .75), kafel=('dab1', 'dabG'), odstep=1.35, kart=3, karta=2.7, luk=.28, odcien=(.92, 1, .86), od=.35)]),
 'kloda': (kloda, 3, [dict(seed=81, L=34, r=2.5, wykrot=True, huby=11, konary=4, zielen=8, kolumna='kora_d', kora=(.74, .74, .70)), dict(seed=82, L=19, r=1.25, wykrot=True, huby=7, konary=3, zielen=4, kolumna='kora_b', kora=(.86, .86, .80))]),
 'pniak': (pniak, 3, [dict(seed=91, r=2.3, H=3.2, kolumna='kora_d', kora=(.78, .77, .73), stopa=1.1)]),
 'glaz': (glaz, 3, [dict(seed=5, wym=(4.2, 3.1, 3.5)), dict(seed=9, wym=(2.4, 1.5, 2.0))]),
 'urwisko': (urwisko, 1, [dict(seed=13)]),
 'paproc': (paproc, 2, [dict(seed=101, n=9, L=3.1, szer=1.0, kafel='paproc', odcien=(.98, 1.02, .9)), dict(seed=102, n=6, L=3.8, szer=1.9, kafel='orlica', odcien=(1, 1, .85), wznos=1.12, rows=1)]),
 'trawa': (trawa, 2, [dict(seed=111, n=20, h=1.25, w=.075, r=.95, wyg=.75, odcien=(.80, .92, .74)), dict(seed=112, n=24, h=1.7, w=.065, r=1.05, wyg=.42, odcien=(1.02, 1.06, .72), klosy=2)]),
 'kwiat': (lan, 2, [dict(seed=121, n=12, h=1.15, r=1.05, gl=.62, kafel=('dzwonek',), pion=True, lodc=(.7, .95, .72)), dict(seed=122, n=15, h=.52, r=1.0, gl=.40, kafel=('zawilec',), lisci=22, lw=.17, lodc=(.7, .95, .72)), dict(seed=123, n=13, h=1.35, r=1.15, gl=.50, kafel=('rumianek', 'mak', 'jaskier', 'rumianek', 'chaber'), lisci=11), dict(seed=124, n=13, h=1.05, r=1.1, gl=.42, kafel=('jaskier', 'rumianek', 'jaskier'), lisci=11)]),
 'sciolka': (sciolka, 1, [dict(seed=131, n=4, r=1.7)]),
 'grzyby': (grzyby, 2, [dict(seed=141, n=7, h=.75, r=.7, odcien=(1, .95, .9))]),
 'bluszcz': (bluszcze, 2, [dict(seed=151, H=8, B=6, n=42, karta=2.1)]),
}
sys.modules['zielona_rosliny'] = sys.modules[__name__]   # zielona_miejsca bierze stad gatunki, bez drugiego przebiegu
import zielona_miejsca as Z
ROD.update(pramatka=(Z.pramatka, 3, [dict(seed=1)]), akwedukt=(Z.akwedukt, 3, [dict(seed=1)]), lustro=(Z.lustro, 3, [dict(seed=1)]), grod=(Z.grod, 3, [dict(seed=1)]))
# rekwizyty calej planety (tools/assets/las/ostance_lib.py): omszaly glaz, kamienie stojace, zlamany pradawny pien, pradawny dab
import ostance_lib as O
_SK = {0: ('kora_b', (1.02, 1.02, .98), 14., 56., 0.)}; _PN = {0: ('kora_d', (.86, .84, .80), 9., 40., 0.), 1: ('kora_d', (.62, .50, .38), 5., 60., 0.)}
ROD.update(oboulder=(O.ostaniec(O.pole_glazu, _SK, 1.25), 2, [dict(seed=14)]), ocrystal=(O.ostaniec(O.pole_menhirow, _SK, .95), 2, [dict(seed=4)]), omushroom=(O.ostaniec(O.pole_kikuta, _PN, 1.3), 2, [dict(seed=6)]),
 otree=(lambda s, lod: lisciaste(s, lod + 1), 2, [dict(ROD['dab'][2][0], seed=19, r=6.2, zasieg=42)]))
_PL = os.environ.get('MIEJSCE')
PLIK = {'ostance': ['oboulder', 'ocrystal', 'omushroom', 'otree'], 'olbrzym': ['dab', 'buk', 'lipa'], 'srednie': ['brzoza', 'klon', 'jarzab'], 'podszyt': ['mlode', 'kloda', 'pniak', 'glaz', 'urwisko', 'paproc', 'trawa', 'kwiat', 'sciolka', 'grzyby', 'bluszcz'], 'miejsca': ['pramatka', 'akwedukt', 'lustro', 'grod']}
if _PL: PLIK['miejsca'] = _PL.split(',')   # sam podglad wybranych miejsc
main('zielona', ROD, PLIK)
