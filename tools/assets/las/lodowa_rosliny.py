# LODOWA, swiat lodowcow: osniezone swierki, limby, oszronione modrzewie, kikuty, kosodrzewina, wierzby polarne, glazy, bryly lodu, seraki, zaspy, runo
# oraz trzy miejsca z pol odleglosci: grota w czole lodowca, zamarzniety wodospad, zebra lewiatana.
# blender -b --factory-startup --python tools/assets/las/lodowa_rosliny.py -- --out KATALOG [--blend plik.blend --atlas kolor.png] [--only swierk,grota]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from iglaste_lib import *
from lodowa_kafle import KAFLE
import bryly_lib as B
ustaw(KAFLE)
kopula = lambda dol, szer: lambda u: (dol + (1 - dol) * min(1, u / szer) ** .6) if u < szer else math.sqrt(max(0, 1 - ((u - szer) / (1 - szer)) ** 2.3))

def krzak(s, lod):
    """kosodrzewina: lezace, podnoszace sie konary z peczkami igiel; wierzba polarna: wachlarz czerwonych witek"""
    g = G(); c = gen(s['seed']); H = s['H']; n = (s['n'], max(3, s['n'] * 2 // 3), max(3, s['n'] // 2))[lod]; cc = np.array([0, H * .45, 0])
    for i in range(n):
        a = i * 2.399963 + c.uniform(-.3, .3); q = math.sqrt((i + .5) / n); L = s['L'] * c.uniform(.8, 1.15)
        if s.get('witki'):
            e = lerp(1.35, .75, q); P = np.array([[0, -.3, 0], hor(a) * L * .5 * math.cos(e) + UP * L * .5 * math.sin(e), hor(a) * L * 1.05 * math.cos(e - .1) + UP * L * math.sin(e - .1)]); ribbon(g, P, L * .85, s['kafel'], hor(a + 1.57 * (i % 2)), np.array([.75, 1, 1.08])[:, None] * np.array(s['odcien']), np.array([0, .3, .7]), c.random(), (0, 1), .4, nup=.6); continue
        m = 4; P = [hor(a) * .3 - UP * .3]
        for j in range(m): e = .25 + .45 * j / m + (1 - q) * .5; P.append(P[-1] + (hor(a + .3 * math.sin(j + i)) * math.cos(e) + UP * math.sin(e)) * L / m)
        if lod < 2: tube(g, np.array(P), np.linspace(.20, .06, m + 1) * s.get('gr', 1), (5, 3)[lod], 'kora_s', (np.linspace(0, .4, m + 1), .3), (.8, .75, .7))
        for j in ((2, 3, 4), (3, 4), (4,))[lod]:
            for k in range((3, 2, 2)[lod]): sz = s['karta'] * (1, 1.35, 1.9)[lod] * c.uniform(.85, 1.15); p = P[j] + c.normal(0, .25, 3) * s['karta'] * [1, .5, 1]; o = nrm(p - cc * [1, .5, 1]); X, Y = basis(nrm(o * .5 + UP * .8 + c.normal(0, .3, 3)), c.uniform(0, 6.28)); karta(g, p, X, Y, sz, sz, s['kafel'], lambda V: nrm(.6 * nrm(V - cc + 1e-6) + .5 * UP), np.array(s['odcien']) * lerp(.72, 1.08, np.clip(p[1] / H, 0, 1)), .3, c.random(), lod, .2, .3, c.random() < .5)
    return g, dict(H=round(H, 1), r=s.get('rk', .35), korona=round(H * .25, 1), zasieg=round(s['L'], 1), cokol=.5)

def kloda(s, lod):
    """powalony pien, w polowie zasypany; oba konce zlamane, kikuty galezi"""
    sd = s['seed']; g = G(); L, r = s['L'], s['r']; n = (18, 8, 4)[lod]; t = np.linspace(0, 1, n); P = np.stack([lerp(-L / 2, L / 2, t), r * .55 + .10 * r * np.sin(t * 5 + sd), .35 * r * np.sin(t * 3.2 + sd)], 1); sides = (14, 8, 5)[lod]; R = lerp(r * 1.12, r * .70, t) * (1 + .05 * np.sin(t * 21 + sd)); tube(g, P, R, sides, 'kora_s', col=np.array(s['kora']), ao=lerp(.72, .95, t))
    for k in (0, n - 1):
        d = nrm(P[k] - P[1 if k == 0 else k - 1]); X, Y = basis(d, 0); a = np.linspace(0, 2 * np.pi, sides + 1)[:-1]; V = np.concatenate([P[k] + (X * np.cos(a)[:, None] + Y * np.sin(a)[:, None]) * R[k] * .99, [P[k] - d * r * .2]]); C = np.ones((sides + 1, 4)); C[:, 3] = 0; C[:, :3] = .9; C[-1, :3] = .4; I = [[j, (j + 1) % sides, sides] for j in range(sides)]; I = I if np.dot(np.cross(V[1] - V[0], V[-1] - V[0]), d) > 0 else [q[::-1] for q in I]; g.add(V, d, tile('sloje', np.append(.5 + .46 * np.cos(a), .5), np.append(.5 + .46 * np.sin(a), .5)), (0, 0), (0, 0), C, I)
    for k in range((11, 6, 0)[lod]):
        c = gen(sd, 13, k); q = c.uniform(.15, .95); j = int(q * (n - 1)); a = c.uniform(-1.3, 1.3); d = nrm(np.array([.45, math.cos(a), math.sin(a)])); l = c.uniform(.8, 2.6) * r; m = np.linspace(0, 1, 3)[:, None]; tube(g, P[j] + d * (r * .6 + l * m), lerp(.18 * r, .05 * r, m[:, 0]), 4, 'kora_s', col=np.array(s['kora']) * .9)
    return g, dict(H=round(r * 1.7, 1), r=round(r, 2), L=L, zasieg=round(L / 2, 1), korona=0, cokol=round(r, 2))

def glaz(s, lod):
    g = G(); w = s['wym']; dodaj_kamien(g, s['seed'], lod, w, s['kol'], kaf=s.get('kaf', 'kora_b'), plaszcz=s.get('pl', 15))
    for k, (x, z, q, h) in enumerate(s.get('obok', ())): dodaj_kamien(g, s['seed'] + 20 + k, min(2, lod + (k > 1)), (w[0] * q, w[1] * h, w[2] * q), s['kol'], kaf=s.get('kaf', 'kora_b'), plaszcz=s.get('pl', 15), przes=(x, 0, z))
    if s.get('gl'): g.d['l'] = [np.c_[0 * v[:, 0], 0 * v[:, 0] + s['gl']] for v in g.d['l']]
    r = max(w[0], w[2]) * .92 if not s.get('obok') else max(math.hypot(x, z) + w[0] * q for x, z, q, h in s['obok']) * .82
    return g, dict(H=round(w[1] * 1.2, 1), r=round(r, 2), zasieg=round(max(max(w), r + 1), 1), korona=0, cokol=round(r, 2))

def zaspa(s, lod):
    """nawiana zaspa: niska kopula z jezykiem po zawietrznej, brzeg pod gruntem"""
    g = G(); n, m = ((16, 7), (9, 4))[lod]; th = np.linspace(0, 2 * np.pi, n + 1); q = np.linspace(0, 1, m); T_, Q = np.meshgrid(th, q); R = s['r'] * (1 + .45 * np.maximum(0, np.cos(T_)) ** 2 + .10 * np.sin(T_ * 3 + s['seed'])); P = np.stack([R * Q * np.cos(T_), s['H'] * (1 - Q ** 1.7) * (1 + .15 * np.sin(T_ * 2 + 1)) - .25 * Q ** 4, R * Q * np.sin(T_) * .75], -1); N = nrm(np.stack([np.cos(T_) * Q * s['H'] * 1.6 / s['r'], np.ones_like(Q), np.sin(T_) * Q * s['H'] * 1.6 / s['r']], -1)); f = P.reshape(-1, 3); I = grid(m, n + 1); fn = np.cross(f[I[:, 1]] - f[I[:, 0]], f[I[:, 2]] - f[I[:, 0]]); I = I if fn[:, 1].sum() > 0 else I[:, ::-1]; C = np.ones((m * (n + 1), 4)); C[:, 3] = 0; C[:, :3] = lerp(1.0, .92, Q.ravel())[:, None]; g.add(P, N.reshape(-1, 3), tile('snieg', (P[..., 0] / s['r'] * .3 + .5).clip(0, 1).ravel(), (P[..., 2] / s['r'] * .3 + .5).clip(0, 1).ravel()), (0, 0), (0, 0), C, I); return g, dict(H=s['H'], r=.2, zasieg=round(s['r'] * 1.45, 1), korona=0)

def karty(s, lod):
    """runo z kart: plasko (galazki, porost), albo ukosnie w kepie (borowka, skalnica) albo pionowo (szron)"""
    g = G(); c = gen(s['seed']); n = (s['n'], max(2, s['n'] // 2))[lod]
    if s.get('zdzbla'): zdzbla(g, (s['zdzbla'], s['zdzbla'] // 3)[lod], s['h'], s.get('w', .07) * (1, 1.9)[lod], c, s['r'], (3, 2)[lod], .7, (1, 1, 1))
    for i in range(n):
        a = i * 2.399963 + c.uniform(-.4, .4); p = hor(a) * s['r'] * math.sqrt((i + .3) / n); z = s['z'] * c.uniform(.8, 1.2) * (1, 1.25)[lod]; col = np.array(s.get('odcien', (1, 1, 1))) * c.uniform(.9, 1.1)
        if s['jak'] == 'pion': X = hor(a + 1.57 + c.uniform(-.5, .5)); Y = nrm(UP + hor(a) * .25); karta(g, p + Y * z * .46, X, Y, z, z, s['kafel'], lambda V: nrm(UP + .3 * (V - p)), col, .15, c.random(), 2, .05, .3, c.random() < .5)
        else: n_ = nrm(UP + (hor(a) * c.uniform(.2, .6) if s['jak'] == 'skos' else 0 * UP)); X, Y = basis(n_, c.uniform(0, 6.28)); h = s.get('h', .5) * c.uniform(.5, 1) if s['jak'] == 'skos' else .05 + .03 * i; karta(g, p + UP * h, X, Y, z, z, s['kafel'], lambda V: UP + 0 * V, col, .1 if s['jak'] == 'skos' else 0, c.random(), 1 if s['jak'] == 'skos' and lod == 0 else 2, .12 if s['jak'] == 'skos' else .02, .2)
    return g, dict(H=round(s.get('h', .3) * 1.1 + (s['z'] if s['jak'] == 'pion' else 0), 1), r=.2, zasieg=round(s['r'] + s['z'] * .5, 1), korona=0)

# ------------------------------------------------------------------------------------------------- MIEJSCA
MAT = {0: ('lod', (1, 1, 1), 15., 60., .10), 1: ('kora_b', (.92, .95, 1), 13., 52., 0.), 2: ('snieg', (1, 1, 1), 40., 40., 0.), 3: ('kora_b', (1.90, 1.70, 1.36), 8., 62., 0.)}
szum = B.szum
def miejsce(g, f, lo, hi, h, lod, extra=None):
    V, N, t = B.siatka_pola(g, f, lo, hi, (h, h * 1.75, h * 3)[lod], MAT); st = dict(H=round(float(V[:, 1].max()), 1), r=1., zasieg=round(float(np.hypot(V[:, 0], V[:, 2]).max()), 1), korona=0, cokol=1.)
    if lod == 0: st['miejsce'] = dict(B.mapa(f, lo, hi), **(extra or {}))
    return g, st

def pole_groty(P):
    """czolo lodowca: wal lodu z warstwami i peknieciami, tunel w glab, komora z oknem w stropie"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; W = szum(P / 19., 3); w2 = szum(P / 6.5, 4)
    r = np.hypot(x / 58, z / 44); a = np.arctan2(z, x); wys = 44 - 9 * np.clip(-x / 40, -1, 1) + 5 * W - 26 * np.clip(r - .35, 0, 1) ** 1.6
    blok = np.floor((a * 58 + 6 * W) / 9.5); osk = 3.2 * (B._h(blok.astype(np.int64), 0 * blok.astype(np.int64), np.floor((y + 3 * W) / 13).astype(np.int64), 7) - .5); sciana = (r - 1) * 48 + 4 * W + osk + 1.1 * w2 + .06 * y + .45 * np.sin(y * 1.1 + 3 * W); lod = np.maximum(smooth(0, 1, 1) * sciana, y - wys)
    # tunel: os biegnie od wejscia (+z) lukiem do komory
    t = np.clip((52 - z) / 52, 0, 1); ox = 9 * np.sin(t * 2.6); tun = np.hypot(x - ox, (y - 5) * np.where(y > 5, .82, 1.0)) - (11.5 - 1.6 * np.sin(z * .21) + 1.2 * w2); tun = np.maximum(tun, -(z + 4)); kom = B.elipsoida(P, (4, 6, -6), (24, 21, 20)) + 1.4 * w2 + 1.2 * W; okno = np.hypot(x - 9, z + 9) - (5.5 + 1.6 * W + .05 * y); okno = np.maximum(okno, 14 - y)
    pust = B.smin(B.smin(tun, kom, 4), okno, 3); d = B.smax(lod, -pust, 1.2)
    slupy = np.minimum(B.kapsula(P, (-9, -3, -12), (-7, 27, -13), 2.6, 3.6), B.kapsula(P, (17, -3, 1), (18, 26, 0), 2.2, 3.4)) + .5 * w2; d = B.smin(d, slupy, 3.5)   # lodowe filary w komorze
    snieg = np.where((y > wys - 1.6) & (d > -3), 2, 0); return d, snieg
def grota(s, lod):
    g = G(); lo, hi = (-68, -12, -56), (68, 54, 60)
    if lod < 2:
        for k in range((9, 4)[lod]):   # sople na okapie wejscia i okna
            a = lerp(.25, 2.89, k / (8, 3)[lod]); rr = 11.6; g0 = 47.5 - 1.5 * abs(math.cos(a)); p = np.array([1.2 + rr * math.cos(a), 5 + rr * 1.2 * math.sin(a), g0]); q = np.array([1.2 + rr * math.cos(a + .32), 5 + rr * 1.2 * math.sin(a + .32), g0]); B.sople(g, [p, q], 5.5 * math.sin(a) + 1, 6, ph=k * .3)
    return miejsce(g, pole_groty, lo, hi, 1.55, lod, dict(jaskinia=[[4, 8, -6, 26], [7, 6, 14, 15], [9, 6, 28, 13], [6, 6, 42, 11]]))

KOL = [(math.sin(a) * 31, -math.cos(a) * 26 + 2, a) for a in list(np.linspace(-.56, .50, 15)) + [-1.02, -.95, .86, 1.10, 1.17]]   # glowny lodospad i dwie boczne struzki, miedzy nimi goly gnejs
def _rumosz():
    """glazy, ktore odpadly ze sciany: najwieksze pod nia, drobne dalej; zaspy nawiane miedzy nimi"""
    c = np.random.default_rng(404); G_, Z_ = [], []
    for i in range(34):
        s = -1 if i % 2 else 1; t = c.random(); x = s * (15 + 44 * c.random()); z = 6 + 24 * t - .20 * abs(x) + c.uniform(-3, 3); k = (6.2 - 3.6 * t) * c.uniform(.55, 1.05); G_.append(((x, .25 * k, z), k * np.array([1.15, .85, 1.0]) * c.uniform(.8, 1.2, 3), c.uniform(0, 3.14), c.uniform(-.5, .5)))
    for i in range(11): s = -1 if i % 2 else 1; Z_.append(((s * (9 + 5.2 * i * .9), -1.2, 10 + 9 * c.random() - .16 * i * 5), (c.uniform(9, 15), c.uniform(3.2, 6.0), c.uniform(6, 10))))
    return G_, Z_
RUM, ZAS = _rumosz()
def pole_lodospadu(P):
    """zbocze z gnejsu urwane kotlem: z nierownej krawedzi, przez nawis, splywa zamarznieta rzeka; z tylu i po bokach stok schodzi do rowniny, pod sciana rumowisko i zaspy"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; W = szum(P / 17., 11); w2 = szum(P / 5., 12); K = np.stack([x, 0 * x, z], -1); g1 = szum(K / 24., 14); g2 = szum(K / 9., 15); g3 = szum(K / 3.7, 16); r = np.hypot(x * .84, z - 2)
    ro = np.hypot(x / (78 + 8 * g1), np.where(z < -20, (z + 20) / 60, (z + 20) / (54 + 9 * g1))); hb = 60 * (1 - smooth(.22, 1.0, ro)) - 9 * ro ** 4 + (7.5 * g1 + 4.2 * g2 + 1.3 * g3) * (1 - .5 * ro) - 5 + 15 * np.exp(-((x + 36) / 15.) ** 2 - ((z + 25) / 17.) ** 2) + 9 * np.exp(-((x - 35) / 12.) ** 2 - ((z + 20) / 14.) ** 2); hb = hb - 6.5 * np.exp(-(x / 13.) ** 2) * (z < 0)   # koryto rzeki w krawedzi
    warstwa = np.floor((y + 2.2 * W + .05 * x) / 6.3); pol = 3.0 * (B._h(warstwa.astype(np.int64), 0 * warstwa.astype(np.int64), np.floor((np.arctan2(z, x) * 30 + 3 * W) / 7).astype(np.int64), 3) - .3); sto = np.floor(hb / 5.5 + .8 * g2) * 5.5; hb = np.where(ro > .30, lerp(hb, sto + 2.2, .35 * (1 - smooth(.75, 1., ro))), hb)
    kociol = 28.5 + pol + .10 * y + 1.2 * w2 - 5.5 * smooth(33, 45, y + 3 * g2) - r; wal = B.smax((y - hb) * .72, kociol, 1.2)
    for c, q, a, n in RUM:
        u = P - np.array(c); X = u[..., 0] * math.cos(a) + u[..., 2] * math.sin(a); Zz = -u[..., 0] * math.sin(a) + u[..., 2] * math.cos(a); Y = u[..., 1] + n * X; e = np.stack([np.abs(X) / q[0], np.abs(Y) / q[1], np.abs(Zz) / q[2]]); wal = np.minimum(wal, (np.maximum(e.max(0), e.sum(0) * .56) - 1) * q.min() + .5 * w2)
    lod = np.full(x.shape, 1e3)
    for i, (cx, cz, a) in enumerate(KOL):
        k = 1.0 if i > 14 else abs(i - 7) / 9; top = hb + .6 + .9 * math.sin(i * 2.1); r0 = (1.25 + 1.9 * abs(math.sin(i * 1.7))) * (1 if i < 15 else .75); dol = 0 if i % 5 != 2 else 17 + 9 * math.sin(i); d = np.hypot(x - cx + .5 * np.sin(y * .23 + i), z - cz + .4 * np.cos(y * .19 + i * 2) - 2.6 * math.cos(a) * smooth(30, 46, y)); rr = r0 * (1 + .55 * np.exp(-np.maximum(y - dol, 0) / 5) * (dol == 0) - (0 if dol == 0 else .9 * np.exp(-np.maximum(y - dol, 0) / 9))) + .30 * np.sin(y * .9 + i) * np.sin(y * .37 + i * 3); lod = B.smin(lod, np.maximum(d - rr, np.maximum(y - top, dol - y)), .7)
    zeb = .42 * np.sin(np.arctan2(x, -(z - 2)) * 46 + 1.2 * w2) + .35 * w2; lod = lod + zeb; prog = np.maximum(np.abs(x) - 11 - 4 * g2, np.maximum(np.abs(z + 38) - 17, np.abs(y - hb - .4) - 2.2)); lod = B.smin(lod, prog, 3); lustro = np.maximum(np.hypot(x, z + 3) - 21 - 2 * W, np.abs(y + 1) - 1.7 - .25 * w2); kopce = np.minimum(B.elipsoida(P, (-9, -2, -15), (9, 7.5, 7)), B.elipsoida(P, (11, -2, -13), (8, 6, 7))) + .6 * w2; lod = B.smin(B.smin(lod, kopce, 3), lustro, 1.5)
    sn = np.full(x.shape, 1e3)
    for c, q in ZAS: sn = B.smin(sn, B.elipsoida(P, c, q), 2.5)
    return B.suma((wal, 1), (lod, 0), (sn + .3 * g2, 2))
def lodospad(s, lod): return miejsce(G(), pole_lodospadu, (-86, -12, -84), (86, 78, 42), 1.65, lod, dict(jaskinia=[]))


def _zebra():
    out = []; kr = [np.array([4 * math.sin(i * .33), 25 + 5 * math.sin(i * .30 + .3) - .10 * (i - 6) ** 2, -46 + i * 7.6]) for i in range(13)]
    for i in range(12):
        c = kr[i]; k = 1 - abs(i - 5) / 9; w = 9 + 15 * k; dl = 1 if (i, 0) not in () else 0
        for sg in (-1, 1):
            if (i, sg) in ((8, 1), (3, -1)): L = .5
            else: L = 1
            P = [c + np.array([sg * w * math.sin(t * 1.9) * 1.02, -t * t * (c[1] + 9) * .98 + 2.4 * math.sin(t * 3), 3.5 * t + 1.5 * math.sin(i)]) for t in np.linspace(0, L, 7)]; out.append((P, 1.7 * (.6 + .5 * k), .75 if L == 1 else .5))
    return kr, out
KR, ZEB = _zebra()
def pole_zeber(P):
    """szkielet lewiatana wtopiony w lod: kregoslup, zebra tworzace nawe, czaszka z oczodolem"""
    w2 = szum(P / 3.2, 21); d = np.full(P.shape[:-1], 1e3)
    for a, b in zip(KR, KR[1:]): d = np.minimum(d, B.kapsula(P, a, b, 1.9))
    for i, c in enumerate(KR): d = B.smin(d, B.elipsoida(P, c, (3.6, 3.1, 2.5)), .8); d = B.smin(d, B.kapsula(P, c, c + np.array([0, 7.5 - .25 * abs(i - 6), -3.2]), 1.3, .5), 1.)
    for Q, r0, r1 in ZEB:
        for j in range(len(Q) - 1): t0, t1 = j / 6, (j + 1) / 6; d = B.smin(d, B.kapsula(P, Q[j], Q[j + 1], lerp(r0, r1, t0), lerp(r0, r1, t1)), .5)
    q = P - np.array([5, 9, 66]); cz = B.smin(B.elipsoida(q, (0, 1, -2), (13, 11.5, 14)), B.elipsoida(q, (0, -3, 18), (8.5, 7, 19)), 6); cz = B.smax(cz, -B.elipsoida(q, (10.5, 3, 4), (6, 4.6, 5.5)), 1.); cz = B.smax(cz, -B.elipsoida(q, (-10.5, 3, 4), (6, 4.6, 5.5)), 1.); cz = B.smax(cz, -B.elipsoida(q, (0, -7, 20), (5.2, 6, 20)), 1.5)
    for k in range(7):
        for sg in (-1, 1): cz = np.minimum(cz, B.kapsula(q, (sg * (7.4 - .35 * k), -6, 6 + 4.2 * k), (sg * (7.9 - .35 * k), -12.5, 7 + 4.2 * k), 1.0, .2))
    d = np.minimum(d, cz) + .16 * w2; W = szum(P / 15., 22); r = np.hypot(P[..., 0] / 34, (P[..., 2] - 8) / 72); lod = np.maximum(P[..., 1] - (.9 + .7 * W - 4 * np.clip(r - .8, 0, 1)), (r - 1) * 34); return B.suma((d, 3), (lod, 0))
KZ = 1.22   # szkielet lezy bokiem do przychodzacego: z daleka widac grzbiet, nawe zeber i czaszke, a nie samo czolo
def zebra_bokiem(P): x, z = P[..., 0], P[..., 2]; return pole_zeber(np.stack([x * math.cos(KZ) - z * math.sin(KZ), P[..., 1], x * math.sin(KZ) + z * math.cos(KZ) + 19], -1))
def zebra(s, lod): return miejsce(G(), zebra_bokiem, (-92, -12, -66), (92, 44, 66), 1.1, lod, dict(jaskinia=[]))

SW = dict(kafel=('gal1', 'gal1', 'gal2'), kora=(.95, .92, .9), nabiegi=7)
ROD = {
 'swierk': (iglaste, 3, [dict(SW, seed=11, H=80, r=2.9, zasieg=17, korona=.085, okolek=2.5, ile=9, stopa=1.1, opad=.62, dol=-.18, szer=.42), dict(SW, seed=23, H=94, r=2.5, zasieg=10.5, korona=.07, okolek=2.3, ile=8, opad=.70, dol=-.30, gora=.6, profil=.62, szer=.46, bok=6), dict(SW, seed=31, H=33, r=.95, zasieg=8.6, korona=.07, okolek=1.7, ile=8, opad=.55, dol=-.10, szer=.44, bok=4.5, nabiegi=5)]),
 'limba': (iglaste, 3, [dict(seed=43, H=60, r=3.1, zasieg=21, korona=.26, okolek=4.4, ile=7, opad=.42, dol=.0, gora=.75, profil=.55, szer=.52, bok=8, braki=.16, zlom=.93, rtop=.30, kafel=('gal1', 'gal1', 'gal2'), kora=(1.0, .92, .86), nabiegi=8, stopa=1.2, guzy=8, lean=.05, la=1.2)]),
 'modrzew': (iglaste, 3, [dict(seed=53, H=46, r=1.25, zasieg=11, korona=.20, okolek=2.7, ile=5, opad=.35, dol=.05, gora=.95, profil=.9, szer=.95, bok=99, zgiecie=.12, gesciej=.3, min=0, kafel=('modrzew',), kora=(1.15, 1.0, .9), nabiegi=5, lean=.05)]),
 'suchar': (iglaste, 3, [dict(seed=61, H=38, r=1.6, zasieg=7.5, korona=.25, okolek=4.2, ile=4, opad=.25, dol=-.1, gora=.5, profil=.5, szer=.80, bok=99, zgiecie=.05, gesciej=.2, min=0, braki=.35, zlom=.74, rtop=.62, kafel=('modrzew',), kora=(1.35, 1.32, 1.30), odcien=(.85, .85, .85), nabiegi=6, stopa=1.2, guzy=4, lean=.08, la=2.2)]),
 'mlode': (lambda s, lod: krzak(s, lod) if 'L' in s else iglaste(s, lod), 3, [dict(seed=71, rk=1.5, H=5.2, L=4.4, n=11, karta=2.5, kafel='limba', odcien=(1, 1, 1)), dict(SW, seed=72, H=11.5, r=.34, zasieg=3.7, korona=.03, okolek=.95, ile=7, opad=.6, dol=-.25, szer=.50, bok=99, nabiegi=3), dict(seed=73, H=5.4, L=5.0, n=9, witki=True, kafel='wierzba', odcien=(1.1, 1, 1))]),
 'kloda': (kloda, 3, [dict(seed=81, L=30, r=1.9, kora=(.95, .9, .86)), dict(seed=82, L=17, r=1.0, kora=(1.1, 1.05, 1))]),
 'glaz': (lambda s, lod: glaz(s, min(2, lod + ('obok' in s))), 3, [dict(seed=5, wym=(4.4, 3.4, 3.7), kol=(.95, .97, 1)), dict(seed=9, wym=(3.0, 2.6, 2.5), kol=(1, 1, 1), kaf='lod', pl=9, gl=.10), dict(seed=14, wym=(2.1, 8.2, 1.8), kol=(1, 1, 1), kaf='lod', pl=11, gl=.12, obok=((3.0, 1.0, .85, .66), (-2.6, 1.9, .95, .48), (.6, -3.0, .8, .8), (-1.8, -2.4, .6, .36)))]),
 'zaspa': (zaspa, 2, [dict(seed=91, r=3.6, H=.95)]),
 'borowka': (karty, 2, [dict(seed=101, jak='skos', n=9, r=1.15, z=1.5, h=.55, kafel='borowka')]),
 'lodek': (lambda s, lod: glaz(s, 2), 2, [dict(seed=111, wym=(.55, 1.5, .5), kol=(1, 1, 1), kaf='lod', pl=8, gl=.12, obok=((.8, .3, .8, .6), (-.6, .7, .9, .45), (.2, -.8, .7, .75)))]),
 'trawa': (karty, 2, [dict(seed=121, jak='pion', n=3, r=.7, z=1.0, h=1.15, zdzbla=20, kafel='klos')]),
 'szron': (karty, 2, [dict(seed=131, jak='pion', n=5, r=.55, z=1.25, h=.2, kafel='szron')]),
 'kwiat': (karty, 2, [dict(seed=141, jak='skos', n=11, r=.8, z=.55, h=.30, zdzbla=10, kafel='skalnica'), dict(seed=142, jak='skos', n=8, r=.9, z=.48, h=.62, zdzbla=12, kafel='arnika')]),
 'porost': (karty, 1, [dict(seed=151, jak='plask', n=4, r=1.1, z=1.9, kafel='porost')]),
 'galazki': (karty, 1, [dict(seed=161, jak='plask', n=4, r=1.5, z=2.6, kafel='galazki')]),
 'grota': (grota, 3, [dict(seed=1)]), 'lodospad': (lodospad, 3, [dict(seed=1)]), 'zebra': (zebra, 3, [dict(seed=1)]),
}
# rekwizyty calej planety (tools/assets/las/ostance_lib.py): gnejsowy glaz, seraki, ostaniec z lodu i skaly, pradawna limba
import ostance_lib as O
_SK = {0: ('kora_b', (1.05, 1.04, 1.02), 14., 56., 0.)}; _LD = {0: ('lod', (1, 1, 1), 15., 60., 0.)}
ROD.update(oboulder=(O.ostaniec(O.pole_glazu, _SK, 1.25), 2, [dict(seed=5)]), ocrystal=(O.ostaniec(O.pole_igiel, _LD, 2.0), 2, [dict(seed=11)]), opillar=(O.ostaniec(O.pole_slupa, _SK, 1.35), 2, [dict(seed=3)]),
 otree=(lambda s, lod: iglaste(s, lod * 2), 2, [dict(ROD['limba'][2][0], seed=47, H=62, r=5.0, zasieg=23, korona=.20, nabiegi=9, guzy=11)]))
OST = ['oboulder', 'ocrystal', 'opillar', 'otree']
PLIK = {'ostance': OST, 'olbrzym': ['swierk', 'limba'], 'srednie': ['modrzew', 'suchar'], 'podszyt': ['mlode', 'kloda', 'glaz', 'zaspa', 'borowka', 'lodek', 'trawa', 'szron', 'kwiat', 'porost', 'galazki'], 'miejsca': ['grota', 'lodospad', 'zebra']}
main('lodowa', ROD, PLIK)
