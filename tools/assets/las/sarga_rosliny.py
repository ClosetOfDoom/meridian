# SARGA, swiat popiolu, obsydianu i miedzi: zarniki o zweglonych pniach, miedziaki, kandelabry i czary zbierajace rose, iglice z czarnego szkla, kominy fumarol,
# krzewinki popielnika, wstegi, purchawki z zarem oraz bryly z pol odleglosci: miejsca (Pierwsza Studnia, stozek z jeziorem lawy, katedra z obsydianu)
# i masywy bez nazwy (stozek zuzlowy, gran szkla, jezor lawy). Obsydian ma swiecenie .02: to znacznik polysku dla motion/biome-sarga.js, nie swiatlo.
# blender -b --factory-startup --python tools/assets/las/sarga_rosliny.py -- --out KATALOG [--blend plik.blend --atlas kolor.png] [--only zarnik,studnia]
import sys, os
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rosliny_lib import *
from sarga_kafle import KAFLE
import bryly_lib as B
ustaw(KAFLE)
szum = B.szum
WIATR = 2.2; SZK = .02
def zar(g, od, f):
    """swiecenie wierzcholkow dodanych po indeksie od: f(polozenia) -> 0..1"""
    for k in range(od, len(g.d['p'])): g.d['l'][k] = np.array(np.broadcast_to(g.d['l'][k], (len(g.d['p'][k]), 2)), float); g.d['l'][k][:, 1] = np.maximum(g.d['l'][k][:, 1], f(np.asarray(g.d['p'][k], float)))

def odcien(g, od, f):
    """barwa wierzcholkow razy f(polozenia) -> (n, 3): nalot siarki i popiolu bez ostrej granicy materialow"""
    for k in range(od, len(g.d['p'])): P = np.asarray(g.d['p'][k], float); g.d['c'][k] = np.array(g.d['c'][k], float); g.d['c'][k][:, :3] = np.minimum(g.d['c'][k][:, :3] * f(P), G_MAX)
G_MAX = 2.0
def naloty(P, wys, ile=.30):
    """zuzel: popiol u gory i na platach, smugi siarki przy krawedzi krateru"""
    p = np.clip(.5 * smooth(wys - 14, wys, P[:, 1] + 5 * szum(P / 9., 121)) + smooth(ile, ile + .45, szum(P / 17., 122)) * .8, 0, 1)[:, None]; q = (smooth(.30, .62, szum(P / 8.5, 123)) * smooth(wys * .35, wys * .8, P[:, 1]))[:, None]; return lerp(lerp(np.array([1., 1, 1]), np.array([1.55, 2.0, 2.05]), p), np.array([1.9, 2.2, 1.0]), q * .8)

# ------------------------------------------------------------------------------------------------- ROSLINY
def rozeta(g, c0, Y, n, L, sz, lod, c, e0=.05, e1=1.35, w=.1, ph=0.):
    """rozeta grubych lisci wokol osi Y: dolne zwisaja, gorne stercza"""
    X, Z = basis(Y, 0); m = (4, 2, 1)[min(lod, 2)]
    for i in range(n):
        a = i * 2.399963; e = lerp(e0, e1, (i / n) ** .85); l = L * lerp(1.05, .55, i / n) * c.uniform(.9, 1.1); d = X * math.cos(a) + Z * math.sin(a); t = np.linspace(0, 1, m + 1); P = c0 + (d * math.cos(e) + Y * math.sin(e))[None] * (l * t)[:, None] - UP * (.22 * l * t ** 2 * max(0, 1 - e))[:, None] + d * .08
        ribbon(g, P, sz * (1, 1.25, 1.7)[min(lod, 2)], 'lisc', Y - d * .3, lerp(.60, 1.10, t)[:, None] * np.array([1, 1, 1]) * c.uniform(.88, 1.1) * lerp(.78, 1.08, i / n), w * (1 + .5 * t), (ph + i * .3) % 1, (0, 1), .1 * t, nup=.6, rows=2 if lod == 0 else 1, curl=.24)
def kandelabr(s, lod):
    """kandelabr: czarny, luskowaty pien, ramiona wygiete jak w swieczniku, na koncach rozety; suche liscie wisza pod rozeta"""
    g = G(); c = gen(s['seed']); H, r = s['H'], s['r']; t = np.linspace(0, 1, (8, 5, 3)[lod]); P = np.stack([.3 * np.sin(t * 3 + s['seed']), -.8 + (H * .82 + .8) * t, .3 * np.sin(t * 2.2)], 1); tube(g, P, r * (1.35 - .6 * t ** .6), (11, 7, 4)[lod], 'kora_s', col=(1.05, .95, .92), ao=lerp(.6, 1, np.clip(t * 4, 0, 1))); K = [(P[-1], UP, 1.0)]; zas = 0
    for i in range(s['ram']):
        a = i * 2.4 + c.uniform(-.3, .3); y = H * c.uniform(.36, .62); od = c.uniform(.20, .32) * H; h = H * c.uniform(.18, .34); A = np.array([0, y, 0]); E = hor(a) * od + UP * (y + h); b = bez(A, A + hor(a) * od * .8 - UP * h * .1, E - UP * h * .7, E, (7, 4, 3)[lod]); tube(g, b, r * np.linspace(.62, .44, len(b)), (8, 5, 3)[lod], 'kora_s', col=(1.05, .95, .92), ao=np.linspace(.8, 1, len(b))); K.append((E, nrm(UP + hor(a) * .25), .82)); zas = max(zas, od)
    for k, (p, Y, q) in enumerate(K):
        rozeta(g, p, Y, (24, 13, 8)[lod], s['L'] * q, s['sz'] * q, lod, c, w=.12, ph=k * .37)
        if lod < 2:
            for i in range((9, 5)[lod]): a = i * 2.4 + k; d = hor(a); L = s['L'] * q * .7; u = np.linspace(0, 1, 3); ribbon(g, p - UP * .15 + d[None] * (r * .5 + .35 * L * u * (1 - .4 * u))[:, None] - UP * (L * u ** 1.4)[:, None], s['sz'] * .7, 'lisc', d, np.array([.55, .46, .44]), .06, .1, (0, 1), .1 * u, nup=.2, rows=1)
        if s.get('kwiat') and lod < 2 and k % 2 == 0:
            h = s['L'] * .95; tube(g, np.array([p, p + Y * h * .6, p + Y * h]), [.11, .08, .05], 4, 'kora_s', col=(1.1, .6, .5))
            for i in range((9, 4)[lod]): glowka(g, p + Y * h * lerp(.45, 1.02, i / 9) + hor(i * 2.4) * .22, nrm(Y * .5 + hor(i * 2.4)), .62, 'kwiat', (1, 1, 1), .2, .1)
    V = np.concatenate(g.d['p']); return g, dict(H=round(float(V[:, 1].max()), 1), r=round(r * 1.1, 2), korona=round(H * .35, 1), zasieg=round(float(np.hypot(V[:, 0], V[:, 2]).max()), 1), cokol=round(r * 1.5, 2))

def kielich(g, A, E, a, R, lod, tw, col=(1, 1, 1), ph=0., w=.1):
    """czara: luskowata lodyga przechodzi w zebrowany dzban z wywinietym rabkiem; w srodku woda"""
    n, m = (17, 9, 6)[lod], (20, 11, 7)[lod]; H = np.linalg.norm(E - A); t = np.linspace(0, 1, n); os_ = bez(A, A + UP * H * .35 + hor(a) * H * .05, E - UP * H * .4, E, n); pr = np.interp(t, [0, .10, .22, .34, .50, .66, .80, .90, .96, 1], [.30, .17, .17, .34, .82, 1.0, .82, .78, 1.02, 1.28]) * R; th = np.linspace(0, 2 * np.pi, m + 1); rib = 1 + .045 * np.cos(th * 9)[None] * smooth(.3, .5, t)[:, None] * (lod == 0); rr = pr[:, None] * rib; V = os_[:, None] + np.stack([np.cos(th)[None] * rr, 0 * rr, np.sin(th)[None] * rr], -1); V[-1, :, 1] -= .10 * R; V[-1, :, 1] += .16 * R * np.cos(th * 3 + tw); dr = np.gradient(pr, np.maximum(1e-3, t * H)); N = nrm(np.stack([np.cos(th)[None] + 0 * rr, -dr[:, None] + 0 * rr, np.sin(th)[None] + 0 * rr], -1)); U = np.abs((th / (2 * np.pi) * 4) % 2 - 1); C = np.ones((n, m + 1, 4)); C[..., 3] = 0; C[..., :3] = np.array(col)[None, None] * (lerp(.55, 1.12, t))[:, None, None]
    W = np.zeros((n, m + 1, 2)); W[..., 0] = w * t[:, None] ** 2; W[..., 1] = ph; L = np.zeros((n, m + 1, 2)); I = grid(n, m + 1); f = V.reshape(-1, 3); fn = np.cross(f[I[:, 1]] - f[I[:, 0]], f[I[:, 2]] - f[I[:, 0]]); I = I if np.sum(fn * N.reshape(-1, 3)[I[:, 0]]) > 0 else I[:, ::-1]; g.add(V, N.reshape(-1, 3), tile('czara', np.tile(U, n), np.repeat(t, m + 1)), W.reshape(-1, 2), L.reshape(-1, 2), C.reshape(-1, 4), I)
    if lod < 2:   # lustro wody i lisc-pokrywa
        k = int(n * .74); q = os_[k]; ring = V[k, :-1] * .98 + q * .02; g.add(np.concatenate([ring, [q]]), UP, tile('czara', np.full(m + 1, .5), np.full(m + 1, .03)), (w * .5, ph), (0, 0), np.tile([1.5, 1.7, 1.7, 0.], (m + 1, 1)), [[(j + 1) % m, j, m] for j in range(m)])
        d = hor(a + 2.6); u = np.linspace(0, 1, (5, 3)[lod]); p0 = os_[-1] + d * pr[-1] * .95; ribbon(g, p0 + UP * (R * 1.5 * np.sin(u * 1.5))[:, None] - d[None] * (R * 1.9 * u ** 1.8)[:, None], R * 1.15, 'lisc', -d + UP * .6, np.array(col) * 1.05, w, ph, (0, 1), .15 * u, nup=.5, rows=2, curl=.35)
def czara(s, lod):
    g = G(); c = gen(s['seed']); zas = 0
    for k in range(s['n']):
        a = k * 2.4 + s['seed']; q = 0 if k == 0 else c.uniform(.10, .17) * s['H']; h = s['H'] * (1 if k == 0 else c.uniform(.46, .78)); A = hor(a) * q * .35 - UP * .5; E = hor(a) * q + UP * h; R = s['R'] * (h / s['H']) ** .8; kielich(g, A, E, a, R, lod, k * 1.7, np.array([1, 1, 1]) * c.uniform(.92, 1.08), k * .29); zas = max(zas, q + R * 1.4)
    rozeta(g, np.array([0, .1, 0.]), UP, (13, 8, 5)[lod], s['H'] * .30, s['H'] * .085, lod, c, -.02, .7, w=.05); V = np.concatenate(g.d['p']); return g, dict(H=round(float(V[:, 1].max()), 1), r=s['rk'], korona=round(s['H'] * .3, 1), zasieg=round(float(np.hypot(V[:, 0], V[:, 2]).max()), 1), cokol=round(s['rk'] * 1.25, 2))
def pioropusz(s, lod):
    """mlode miedziane pioro: krotki czarny pien, korona pierzastych lisci"""
    g = G(); c = gen(s['seed']); H = s['H']; t = np.linspace(0, 1, (6, 4, 2)[lod]); P = np.stack([.12 * H * t ** 2, -.5 + (H + .5) * t, 0 * t], 1); tube(g, P, s['r'] * (1.4 - .6 * t), (8, 5, 3)[lod], 'kora_s', col=(1, .92, .9), ao=lerp(.6, 1, t)); q = P[-1]; L = s['L']
    for el, n, k in ((1.05, 5, .8), (.55, 8, 1.0), (.10, 7, .92)): frondset(g, q, max(3, n * (3, 2, 1)[lod] // 3 + (lod == 2)), L * k, (1.1, 1.5, 2.3)[lod] * L / 4, 'pioro', el, 1.7, np.array([1, 1, 1]) * lerp(.85, 1.08, el), .4, .3, c, (5, 3, 2)[lod], rows=2 if lod == 0 else 1)
    return g, dict(H=round(H + L * .45, 1), r=round(s['r'] * 1.2, 2), korona=round(H * .7, 1), zasieg=round(L * .95, 1), cokol=round(s['r'] * 1.6, 2))
def kepa(s, lod):
    g = G(); c = gen(s['seed']); H = s['H']; n = (s['n'], max(4, s['n'] * 2 // 3), max(3, s['n'] // 2))[lod]
    for i in range(n): a = i * 2.399963 + c.uniform(-.3, .3); q = math.sqrt((i + .4) / n); p = hor(a) * s['L'] * q; h = H * (1 - .5 * q * q); n_ = nrm(UP * .9 + hor(a) * q * 1.1); X, Y = basis(n_, c.uniform(0, 6.28)); z = s['karta'] * c.uniform(.85, 1.15) * (1, 1.22, 1.6)[lod]; karta(g, p + UP * h * .78, X, Y, z, z, s['kafel'], lambda V: nrm(UP + .5 * n_), np.array([1, 1, 1]) * c.uniform(.88, 1.1) * lerp(1.08, .72, q), .12, c.random(), 2 if lod else 1, .30, .25, c.random() < .5)
    return g, dict(H=round(H * 1.1, 1), r=.4, korona=.2, zasieg=round(s['L'] + s['karta'] * .4, 1), cokol=.5)
def wstega(s, lod):
    """wstegowiec: niski, zdrewnialy talerz, z niego dlugie skorzaste wstegi pelzna po popiele i zawijaja konce"""
    g = G(); c = gen(s['seed']); n = (12, 7)[lod]; u = np.linspace(0, 1, (8, 4)[lod]); tube(g, np.array([[0, -.3, 0], [0, .25, 0], [0, .5, 0]]), [.75, .7, .35], (9, 6)[lod], 'kora_s', col=(1.1, .95, .85))
    for i in range(n): a = i * 2.4 + c.uniform(-.2, .2); L = s['L'] * c.uniform(.7, 1.1); b = a + c.uniform(-.7, .7) * u; rr = .4 + L * u; h = .45 * np.exp(-u * 3) + .10 + .55 * np.exp(-((u - .30) / .20) ** 2) * c.uniform(.4, 1) + .45 * smooth(.82, 1, u) * c.uniform(.2, 1) + .03 * (i % 3); ribbon(g, np.stack([np.cos(b) * rr, h, np.sin(b) * rr], 1), s['sz'] * c.uniform(.8, 1.15), 'lisc', UP, lerp(.8, 1.1, u)[:, None] * np.array([1, 1, 1]) * c.uniform(.85, 1.1), .02, .2, (0, 1), .04, nup=.7, rows=1, curl=.12)
    return g, dict(H=1.2, r=.7, korona=0, zasieg=round(s['L'] * 1.1, 1), cokol=.8)
def purchawki(s, lod):
    """purchawki: pekate kule, przez pory przebija zar"""
    g = G()
    for k, (x, z, r) in enumerate(s['b']):
        n, m = (8, 5)[lod], (12, 7)[lod]; v = np.linspace(0, 1, n); th = np.linspace(0, 2 * np.pi, m + 1); R = r * np.interp(v, [0, .12, .35, .6, .85, .96, 1], [.30, .42, .88, 1.0, .66, .26, .20]); Y = r * 1.7 * v; V = np.stack([x + np.cos(th)[None] * R[:, None], -.1 + Y[:, None] + 0 * th[None], z + np.sin(th)[None] * R[:, None]], -1); N = nrm(V - np.array([x, r * .75, z])); C = np.ones((n, m + 1, 4)); C[..., 3] = 0; C[..., :3] = np.array([.92, .62, .50])[None, None] * lerp(.55, 1.15, v)[:, None, None]; L = np.zeros((n, m + 1, 2)); L[..., 1] = (.05 + .38 * smooth(.62, 1, v))[:, None]; I = grid(n, m + 1); f = V.reshape(-1, 3); fn = np.cross(f[I[:, 1]] - f[I[:, 0]], f[I[:, 2]] - f[I[:, 0]]); I = I if np.sum(fn * N.reshape(-1, 3)[I[:, 0]]) > 0 else I[:, ::-1]
        g.add(f, N.reshape(-1, 3), tile('blady', np.tile(np.abs(th / np.pi - 1), n), np.repeat(v, m + 1)), (0, 0), L.reshape(-1, 2), C.reshape(-1, 4), I)
    return g, dict(H=round(max(b[2] for b in s['b']) * 1.7, 1), r=.6, zasieg=round(max(math.hypot(b[0], b[1]) + b[2] for b in s['b']), 1), korona=0)
def runo(s, lod):
    g = G(); c = gen(s['seed']); n = (s['n'], max(2, s['n'] // 2))[lod]
    if s.get('zdzbla'): zdzbla(g, (s['zdzbla'], s['zdzbla'] // 3)[lod], s['h'], s.get('w', .07) * (1, 1.9)[lod], c, s['r'], (3, 2)[lod], .7, (1, 1, 1))
    for i in range(n):
        a = i * 2.399963 + c.uniform(-.4, .4); p = hor(a) * s['r'] * math.sqrt((i + .3) / n); z = s['z'] * c.uniform(.8, 1.2) * (1, 1.25)[lod]; col = np.array([1, 1, 1]) * c.uniform(.9, 1.1)
        if s['jak'] == 'pion': X = hor(a + 1.57 + c.uniform(-.5, .5)); Y = nrm(UP + hor(a) * s.get('wach', .22)); karta(g, p + Y * z * .46, X, Y, z * s.get('sz', 1), z, s['kafel'], lambda V: nrm(UP + .3 * (V - p)), col, .28, c.random(), 2, .05, .4, c.random() < .5)
        elif s['jak'] == 'glowki': h = s['h'] * c.uniform(.6, 1.15); e = p + hor(a) * h * .3 + UP * h; lodyga(g, p - UP * .1, e, .018, (.7, .3, .28), c.random()); k0 = len(g.d['p']); glowka(g, e, nrm(UP + hor(a) * .6), z, s['kafel'], col, c.random()); zar(g, k0, lambda V: .10 + 0 * V[:, 0])
        else: X, Y = basis(UP, c.uniform(0, 6.28)); karta(g, p + UP * (.05 + .03 * i), X, Y, z, z, s['kafel'], lambda V: UP + 0 * V, col, 0, 0, 2, .03, 0, c.random() < .5)
    return g, dict(H=round(s.get('h', .3) * 1.1 + (s['z'] if s['jak'] == 'pion' else 0), 1), r=.2, zasieg=round(s['r'] + s['z'] * .5, 1), korona=0)
def kloda(s, lod):
    """zweglony pien: spekany na bloki, w przelomach i szczelinach tli sie zar"""
    sd = s['seed']; g = G(); L, r = s['L'], s['r']; sides = (14, 9, 5)[lod]; c = gen(sd); x = -L / 2
    while x < L / 2 - .5:
        l = min(L / 2 - x, c.uniform(.22, .44) * L); t = np.linspace(0, 1, (4, 2, 2)[lod]); u = (x + l * t) / L + .5; off = np.array([0, r * .60 + c.uniform(-.10, .10) * r, c.uniform(-.16, .16) * r]); P = np.stack([x + (l - .16) * t, 0 * t, 0 * t], 1) + off; R = lerp(r * 1.12, r * .66, u) * (1 + .06 * np.sin(u * 21 + sd)); tube(g, P, R, sides, 'kora_s', col=np.array([1, .94, .9]) * c.uniform(.85, 1.1), ao=.9 + 0 * t)
        for q in (0, -1):
            d = np.array([-1. if q == 0 else 1., 0, 0]); a = np.linspace(0, 2 * np.pi, sides + 1)[:-1]; X, Y = basis(d, 0); V = np.concatenate([P[q] + (X * np.cos(a)[:, None] + Y * np.sin(a)[:, None]) * R[q] * .99, [P[q] + d * r * .05]]); C = np.zeros((sides + 1, 4)); C[:, :3] = 1; I = [[j, (j + 1) % sides, sides] for j in range(sides)]; I = I if np.dot(np.cross(V[1] - V[0], V[-1] - V[0]), d) > 0 else [w[::-1] for w in I]; g.add(V, d, tile('sloje', np.append(.5 + .46 * np.cos(a), .5), np.append(.5 + .46 * np.sin(a), .5)), (0, 0), (0, .16), C, I)
        x += l
    if lod < 2:
        for k in range(s.get('sek', 3)): a = c.uniform(-.5, 1.2); x = c.uniform(-.35, .3) * L; d = np.array([c.uniform(.2, .8), math.cos(a), math.sin(a)]); p = np.array([x, r * .6, 0]); l = c.uniform(1.4, 3.2); tube(g, np.array([p, p + d * l * .55, p + d * l + UP * .2]), [r * .28, r * .17, .04], 5, 'kora_s', col=(1, .92, .9))
    return g, dict(H=round(r * 1.8, 1), r=round(r, 2), L=L, zasieg=round(L / 2, 1), korona=0, cokol=round(r, 2))
def ostrza(s, lod):
    """kepka szklanych ostrzy: plaskie sciany, bez zaokraglen"""
    g = G(); c = gen(s['seed']); n = (s['n'], s['n'] // 2 + 1)[lod]
    for i in range(n):
        a = i * 2.4; q = s['L'] * math.sqrt(i / n); h = s['H'] * (1 - .55 * i / n) * c.uniform(.8, 1.1); r = h * c.uniform(.10, .16) + .05; Y = nrm(UP + hor(a) * c.uniform(.1, .55) * (i > 0)); X, Z = basis(Y, c.uniform(0, 6)); k = 5; an = np.arange(k) * 2 * np.pi / k; p = hor(a) * q - UP * .25; A = p + (X * np.cos(an)[:, None] + Z * np.sin(an)[:, None]) * r * 1.2; Bb = A + Y * h * .72 - (A - p) * .30; T0 = p + Y * h + X * r * .35
        for j in range(k):
            m = (j + 1) % k; V = np.array([A[j], A[m], Bb[m], Bb[j], T0]); N = nrm(np.cross(V[1] - V[0], V[2] - V[0])); sg = 1 if N @ (V[:4].mean(0) - p - Y * h * .36) > 0 else -1; F = np.array([[0, 1, 2], [0, 2, 3], [3, 2, 4]]); F = F if sg > 0 else F[:, ::-1]; C = np.zeros((5, 4)); C[:, :3] = np.array([.6, .6, 1, 1, 1.25])[:, None] * c.uniform(.8, 1.2); u0, _, u1, _ = KAFLE['kora_b']; uv = np.stack([u0 + .01 + (u1 - u0 - .02) * np.array([0, .5, .5, 0, .25]), np.array([0, 0, .72, .72, 1]) * h / 40 + i * .17], -1); g.add(V, N * sg, uv, (0, 0), (0, SZK), C, F)
    return g, dict(H=round(s['H'], 1), r=round(s['L'] * .7, 2), zasieg=round(s['L'] + .5, 1), korona=0)

# ------------------------------------------------------------------------------------------------- BRYLY
POP = (1., .95, .92)
# 0 obsydian, 1 ciosy bazaltu, 2 popiol, 3 fryz z karbami, 4 ochra, 5 zuzel, 6 lawa, 7 zuzel z popiolem na polkach, 8 skorupa lawy bez zaru
MAT = {0: ('kora_b', (1.15, 1.12, 1.18), 9., 52., SZK), 1: ('cegly', (1.1, 1.05, 1.0), 13., 13., 0.), 2: ('popiol', POP, 12., 48., 0.), 3: ('relief', (1.15, 1.08, 1.0), 14., 7., 0.), 4: ('ochra', (1.1, 1.05, .95), 6., 6., 0.), 5: ('zuzel', (1.05, 1, 1), 12., 60., 0.), 6: ('lawa', (1, 1, 1), 11., 11., .85), 7: ('zuzel', (1.05, 1, 1), 12., 60., 0., 1, 2), 8: ('lawa', (1.1, 1, 1), 11., 11., .10)}
def bryla(f, lo, hi, h, lod, extra=None, dno=-9., kk=(1, 1.75, 3)):
    g = G(); V, N, t = B.siatka_pola(g, f, lo, hi, h * kk[lod], MAT, dno); st = dict(H=round(float(V[:, 1].max()), 1), r=1., zasieg=round(float(np.hypot(V[:, 0], V[:, 2]).max()), 1), korona=0, cokol=1.)
    if lod == 0 and extra is not None: st['miejsce'] = dict(B.mapa(f, lo, hi), **extra)
    return g, st
def drobna(f, r, H, h, lod, st, kk=(1, 1.8, 3.2)): g, _ = bryla(f, (-r, -7, -r), (r, H, r), h, lod, dno=-4.5, kk=kk); return g, dict(dict(H=round(_['H'], 1), zasieg=_['zasieg'], korona=0), **st)
CZUB = ((0, .30), (2.2, .16), (4.1, .20))   # skosne plaszczyzny wierzcholka: pierwsza najlagodniejsza
def odlamek(P, a, b, r, seed, n=6, zw=.42):
    """odlamek szkla od a do b: same plaskie sciany, zwezenie ku gorze, skosny wierzcholek"""
    a, b = np.asarray(a, float), np.asarray(b, float); c = gen(seed, 5); L = np.linalg.norm(b - a); Y = (b - a) / L; X, Z = basis(Y, 0); q = P - a; u = q @ Y; x, z = q @ X, q @ Z; w = 1 - zw * np.clip(u / L, 0, 1); d = -u - 6
    for k in range(n): t = 2 * math.pi * (k + c.uniform(-.28, .28)) / n; d = np.maximum(d, x * math.cos(t) + z * math.sin(t) - r * c.uniform(.78, 1.08) * w)
    f = c.uniform(0, 6.28); e = P - b
    for k, m in CZUB: d = np.maximum(d, e @ nrm(Y * m + X * math.cos(f + k) + Z * math.sin(f + k)))
    return d
def _wielo(g, plasz, sr, rozm, col=1., faza=0., podzial=True, nad=-4.):
    """wielokat wypukly z polprzestrzeni (n, o): n.p <= o; kazda sciana plaska, z wlasna normalna: ostre krawedzie szkla"""
    u0, _, u1, _ = KAFLE['kora_b']
    def tnij(V, n, o):
        W = []; s = [float(v @ n - o) for v in V]
        for i in range(len(V)):
            j = (i + 1) % len(V)
            if s[i] <= 1e-6: W.append(V[i])
            if (s[i] < -1e-6) != (s[j] < -1e-6) and abs(s[i] - s[j]) > 1e-9: W.append(V[i] + (V[j] - V[i]) * (s[i] / (s[i] - s[j])))
        return W
    for k, (n, o) in enumerate(plasz):
        X, Y = basis(n, 0); X = nrm(np.cross(UP + 1e-3 * X, n)); Y = np.cross(n, X); q = sr + n * (o - sr @ n); V = [q + (X * a + Y * b) * rozm for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        for i, (m, p) in enumerate(plasz):
            if i != k and len(V) > 2: V = tnij(V, m, p)
        V = tnij(V, -UP, -nad) if len(V) > 2 else V
        czesci = [tnij(V, UP, 5.), tnij(V, -UP, -5.)] if podzial and len(V) > 2 and min(v[1] for v in V) < 4 and max(v[1] for v in V) > 8 else [V]
        for V in czesci:
            if len(V) < 3: continue
            A_ = np.array(V); C = np.zeros((len(V), 4)); C[:, :3] = (np.array([1.15, 1.12, 1.18]) * col * lerp(.45, 1.0, smooth(-1, 5, A_[:, 1])[:, None])) * (.90 + .2 * ((k * 37) % 11) / 11); g.add(A_, n, np.stack([u0 + .004 + (u1 - u0 - .008) * (np.abs((A_ @ X / 9. + k * .31) % 2 - 1)), A_ @ Y / 52. + faza + k * .13], -1), (0, 0), (0, SZK), C, [[0, j, j + 1] for j in range(1, len(V) - 1)])
def plaszcz(a, b, r, seed, n=6, zw=.42):
    """te same plaszczyzny co odlamek()"""
    a, b = np.asarray(a, float), np.asarray(b, float); c = gen(seed, 5); L = np.linalg.norm(b - a); Y = (b - a) / L; X, Z = basis(Y, 0); W = [(-Y, float(-Y @ a) + 6)]
    for k in range(n): t = 2 * math.pi * (k + c.uniform(-.28, .28)) / n; e = r * c.uniform(.78, 1.08); m = X * math.cos(t) + Z * math.sin(t) + Y * e * zw / L; l = np.linalg.norm(m); W.append((m / l, float(m @ a + e) / l))
    f = c.uniform(0, 6.28)
    for k, m in CZUB: v = nrm(Y * m + X * math.cos(f + k) + Z * math.sin(f + k)); W.append((v, float(v @ b)))
    return W
def szkla(g, L, lod, nad=-4.):
    """lista odlamkow (a, b, r, seed, n) jako wieloboki; na najdalszym poziomie bez drobnych"""
    for k, (a, b, r, sd, n) in enumerate(L):
        if lod == 2 and r < 2.0 and k % 2: continue
        _wielo(g, plaszcz(a, b, r, sd, n), (np.asarray(a, float) + np.asarray(b, float)) / 2, 200., .9 + .25 * ((k * 7) % 5) / 5, k * .17, lod < 2, nad)
def szklo(P, d): return d + .10 * np.abs(szum(P / 2.3, 21)) + .22 * np.abs(szum(P / 6.5, 22)), 0
def usyp(P, R, H, seed): r = np.hypot(P[..., 0], P[..., 2]); return np.maximum((P[..., 1] - H * (1 - r / R) - .5 * szum(P / 2.6, seed) - .7 * szum(P / 6., seed + 1)) * .8, r - R - 1)
IGL = [((0, -2, 0), (1.5, 47, -1), 4.3, 1, 6)]
for _k in range(8): _c = gen(33, _k); _a = _k * .79 + _c.uniform(-.2, .2); _L = _c.uniform(11, 32); _s = _c.uniform(.10, .30); _q = _c.uniform(2.6, 4.4); IGL.append((hor(_a) * _q - UP * 2, hor(_a) * (_q + _s * _L) + UP * _L, _c.uniform(1.3, 2.6), 40 + _k, 5))
def iglica(s, lod):
    g, st = drobna(lambda P: (usyp(P, 9.5, 2.0, 23), 5), 12, 6, 1.0, lod, dict(r=5.2, cokol=7.4)); szkla(g, IGL, lod); return g, dict(st, H=46., zasieg=13.)
def pole_komina(P):   # komin fumaroli: placki lawy lepily sie jeden na drugim; w gardzieli zar, na wargach siarka
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; X = x - .9 * np.sin(y * .16); a = np.arctan2(z, X); pl = np.abs(((y + 1.1 * np.sin(a * 2 + y * .3)) / 2.3) % 1 - .5) * 2; R = np.interp(y, [-8, 0, 3, 8, 15, 20, 22.5], [9.5, 7.2, 5.2, 4.1, 3.2, 3.0, 2.6]) + .55 * pl + .6 * szum(np.stack([np.cos(a) * 2.2, y / 3.2, np.sin(a) * 2.2], -1), 31); d = np.maximum(np.hypot(X, z) - R, y - 21.5 - 1.2 * szum(P / 2.5, 32)); wn = np.maximum(np.hypot(X, z) - 1.7 - .2 * szum(P / 1.7, 33), 7 - y); d = np.maximum(d, -wn); sk = 5; return d + .22 * szum(P / 1.3, 35), np.where((np.hypot(X, z) < 2.4) & (y < 17.5) & (y > 5), 6, sk)
def komin(s, lod): g, st = drobna(pole_komina, 12, 25, .72, lod, dict(r=4.6, cokol=6.6)); odcien(g, 0, lambda V: lerp(np.array([1., 1, 1]), np.array([1.9, 2.3, .95]), (smooth(14, 21, V[:, 1] + 2.5 * szum(V / 2.6, 34)) * .9)[:, None])); return g, st
def pole_glazu(w, seed, szk):
    pn = nrm(gen(seed).normal(size=(12, 3)) * [1, .6, 1]); pd = gen(seed, 1).uniform(.66, 1.0, 12)
    def f(P):
        q = (P - [0, w[1] * .5, 0]) / np.array(w); d = np.max(np.stack([q @ n - e for n, e in zip(pn, pd)]), 0) * min(w)
        if szk: return szklo(P, d)
        d = B.smax(d, (np.linalg.norm(q, axis=-1) - .95) * min(w), .6); por = np.maximum(0, szum(P / .9, seed) - .25); return d + .42 * szum(P / 2.1, seed + 1) + .55 * por, 5
    return f
def glaz(s, lod):
    w = s['wym']
    if s['szk']:
        g = G()
        for j, (x, z, q) in enumerate(((0, 0, 1), (.95, .35, .5), (-.75, .7, .36))[:3 - lod]): c = gen(s['seed'], j); N = nrm(c.normal(size=(14, 3)) * [1, .7, 1]); W = np.array(w) * q; m = np.array([x * w[0], W[1] * .5, z * w[2]]); _wielo(g, [(v, float(v @ m + c.uniform(.62, .95) * np.linalg.norm(v * W))) for v in np.concatenate([N, [UP, -UP, [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]]])], m, 30., 1., j * .2, False, -2.)
        return g, dict(H=round(w[1] * 1.3, 1), zasieg=round(max(w[0], w[2]) * 1.4, 1), korona=0, r=round(max(w[0], w[2]) * .86, 2), cokol=1.)
    R = max(w[0], w[2]) * 1.15 + .8; g, st = drobna(pole_glazu(w, s['seed'], s['szk']), R, w[1] * 1.6 + 1, s['h'], lod, {}, (1, 1.7, 2.8)); return g, dict(st, r=round(max(w[0], w[2]) * .86, 2), cokol=1.)

# PIERWSZA STUDNIA: osmioboczny lej tarasow wsrod watu, w dole lustro wody i wodowskaz z karbami; brama od +z
ST = dict(R=43., y=18., s=11, r0=16.5, dno=.7)
def _okt(x, z): return np.max(np.stack([np.abs(x * math.cos(k * math.pi / 4) + z * math.sin(k * math.pi / 4)) for k in range(4)]), 0)
def studnia_h(x, z):
    ro = _okt(x, z); a = np.arctan2(x, z); zz = math.pi / 4; b = (a + zz / 2) % zz - zz / 2; lat = np.abs(np.hypot(x, z) * np.sin(b)); sz = (ST['R'] - ST['r0']) / ST['s']; hs = (ST['y'] - ST['dno']) / ST['s']; t = np.clip((ro - ST['r0']) / sz, 0, ST['s']); duze = np.ceil(t); male = np.ceil(t * 3 + .0) / 3; h = ST['dno'] + hs * np.where(lat < 3.4, male, duze); h = np.where(ro < ST['r0'], -1.2, h)
    W = szum(np.stack([x / 13., 0 * x, z / 13.], -1), 61); rr = np.hypot(x, z); zew = ST['y'] - .3 - (ro - 49) * .92 + 1.3 * W * smooth(50, 58, ro); h = np.where(ro > 49, zew, np.where(ro > ST['R'], ST['y'], h)); kor = (np.abs(x) < 5.2) & (z > 0) & (ro > ST['r0']); return np.where(kor, np.minimum(h, ST['dno'] + .25), h)
def pole_watu(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; ro = _okt(x, z); d = (y - studnia_h(x, z)) * .75 + .3 * szum(P / 2.4, 62); d = np.maximum(d, 48.4 - ro); return np.where(z > 0, np.maximum(d, 5.6 - np.abs(x)), d), 5
def mur(g, q, mat, ao=(1, 1, 1, 1), n=None, v0=0., col=1.):
    """czworokat q = (dol lewy, dol prawy, gora prawa, gora lewa) z kafla materialu, dzielony na pola nie wieksze od kafla; ao w rogach"""
    q = np.asarray(q, float); kaf, kol, sx, sy, gl = MAT[mat][:5]; N = nrm(np.cross(q[1] - q[0], q[3] - q[0]) + np.cross(q[2] - q[1], q[0] - q[1]) * 0 + 1e-12); lu = max(np.linalg.norm(q[1] - q[0]), np.linalg.norm(q[2] - q[3])); lv = max(np.linalg.norm(q[3] - q[0]), np.linalg.norm(q[2] - q[1])); nu, nv = max(1, math.ceil(lu / sx - .02)), max(1, math.ceil(lv / sy - .02)); u0, w0, u1, w1 = KAFLE[kaf]; f = lambda A, u, v: (A[0] * (1 - u) + A[1] * u) * (1 - v) + (A[3] * (1 - u) + A[2] * u) * v
    if n is not None and N @ np.asarray(n, float) < 0: N = -N; od = True
    else: od = False
    for i in range(nu):
        for j in range(nv):
            r = [(i / nu, j / nv), ((i + 1) / nu, j / nv), ((i + 1) / nu, (j + 1) / nv), (i / nu, (j + 1) / nv)]; V = np.array([f(q, u, v) for u, v in r]); a = np.array([f(ao, u, v) for u, v in r]); C = np.zeros((4, 4)); C[:, :3] = np.array(kol)[None] * a[:, None] * col; eu, ev = min(1, lu / nu / sx), min(1, lv / nv / sy); U = np.array([0, eu, eu, 0]); W = (np.array([0, 0, ev, ev]) + v0); W = W - math.floor(W.min() + 1e-6); W = np.clip(W, 0, 1); I = [[0, 1, 2], [0, 2, 3]]; g.add(V, N, np.stack([u0 + .003 + (u1 - u0 - .006) * U, w0 + .003 + (w1 - w0 - .006) * W], -1), (0, 0), (0, gl), C, I if not od else [w[::-1] for w in I])
def blok(g, c, r, y0, y1, zw=0., obr=0., mat=1, dach=0., ao=(.55, 1.)):
    """ostroslup sciety o podstawie r=(x, z): slupy, obeliski, nadproza; dach = wysokosc piramidki"""
    X, Z = np.array([math.cos(obr), 0, -math.sin(obr)]), np.array([math.sin(obr), 0, math.cos(obr)]); c = np.asarray(c, float); R = [[c + X * sx * r[0] * k + Z * sz * r[1] * k + UP * y for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1))] for y, k in ((y0, 1), (y1, 1 - zw))]
    for i in range(4): j = (i + 1) % 4; mur(g, (R[0][i], R[0][j], R[1][j], R[1][i]), mat, (ao[0], ao[0], ao[1], ao[1]), (R[0][i] + R[0][j]) / 2 - c - UP * y0)
    if dach: T = c + UP * (y1 + dach); [mur(g, (R[1][i], R[1][(i + 1) % 4], T, T), 4, (1, 1, 1.15, 1.15), (R[1][i] + R[1][(i + 1) % 4]) / 2 - c - UP * (y1 - 2)) for i in range(4)]
    else: mur(g, R[1], mat, (1.05,) * 4, UP)
def studnia(s, lod):
    g = G(); st = dict(H=36., r=1., zasieg=72., korona=0, cokol=1.); od = g; B.siatka_pola(g, pole_watu, (-72, -6, -72), (72, 22, 72), (1.9, 3.0, 5.0)[lod], MAT, -3.5); odcien(g, 0, lambda V: naloty(V, 26, -.3)); n = ST['s']; sz = (ST['R'] - ST['r0']) / n; hs = (ST['y'] - ST['dno']) / n; tg = math.tan(math.pi / 8); BR = 5.2; SCH = 3.4
    for k in range(8):
        a = k * math.pi / 4; N = np.array([math.sin(a), 0, math.cos(a)]); E = np.array([math.cos(a), 0, -math.sin(a)]); p = lambda r, l, y: N * r + E * l + UP * y; dziura = BR if k == 0 else SCH
        for i in range(n + 1):   # taras i: podstopnica na r_i, stopien do r_(i+1); ostatni to korona walu
            r0, r1 = ST['r0'] + sz * i, (ST['r0'] + sz * (i + 1) if i < n else 49.4); y0, y1 = ST['dno'] + hs * (i - 1), ST['dno'] + hs * i; y0 = -1.6 if i == 0 else y0; to = .92 + .16 * ((i * 5 + k * 3) % 7) / 7
            for sg in (-1, 1):
                L = lambda r: (sg * dziura, sg * r * tg) if sg > 0 else (sg * r * tg, sg * dziura); a0, b0 = L(r0); a1, b1 = L(r1); mur(g, (p(r0, a0, y0), p(r0, b0, y0), p(r0, b0, y1), p(r0, a0, y1)), 1, (.42, .42, 1.06, 1.06), -N, i * hs / 13, to); mur(g, (p(r0, a0, y1), p(r0, b0, y1), p(r1, b1, y1), p(r1, a1, y1)), 4 if i == n and lod < 2 and 0 else 1, (1.18, 1.18, .60 if i < n else 1.05, .60 if i < n else 1.05), UP, i * .31, to * 1.08)
            if k and i:   # bieg schodow miedzy tarasami
                for j in range(3 if lod < 2 else 1):
                    q = 3 if lod < 2 else 1; ra, ha = r0 - sz + sz * j / q, y0 + hs * j / q
                    if i > 0: mur(g, (p(ra, -SCH, ha), p(ra, SCH, ha), p(ra, SCH, ha + hs / q), p(ra, -SCH, ha + hs / q)), 1, (.6, .6, 1.2, 1.2), -N, .02, 1.22); mur(g, (p(ra, -SCH, ha + hs / q), p(ra, SCH, ha + hs / q), p(ra + sz / q, SCH, ha + hs / q), p(ra + sz / q, -SCH, ha + hs / q)), 1, (1.2, 1.2, .8, .8), UP, .02, 1.25)
                if lod == 0:   # policzki biegu
                    for sg in (-1, 1): mur(g, (p(r0 - sz, sg * SCH, y0 - .02), p(r0, sg * SCH, y0 - .02), p(r0, sg * SCH, y1 + .28), p(r0 - sz, sg * SCH, y1 - hs + .55)), 1, (.6, .6, 1.1, 1.1), E * -sg, .02, 1.3)
            elif k and i == 0: mur(g, (p(r0, -SCH, y0), p(r0, SCH, y0), p(r0, SCH, y1), p(r0, -SCH, y1)), 1, (.4, .4, 1, 1), -N); 
            if k and i == n: mur(g, (p(r0, -SCH, y1), p(r0, SCH, y1), p(r1, SCH, y1), p(r1, -SCH, y1)), 1, (1.1,) * 4, UP, .3)
            if k == 0:   # sciany bramy przeciete przez taras i
                for sg in (-1, 1): z0, z1 = r0, r1; mur(g, (p(z0, sg * BR, .9), p(z1, sg * BR, .9), p(z1, sg * BR, y1), p(z0, sg * BR, y1)), 1, (.55, .55, 1, 1), E * -sg, 0, 1.05)
        if lod < 2:   # krawedz korony: ochrowy krawezniki
            for r, w, y in ((43.2, .55, 18.5), (48.9, .7, 18.75)):
                for sg in ((-1, 1) if k == 0 else (0,)):
                    la, lb = (-r * tg, r * tg) if sg == 0 else ((BR, r * tg) if sg > 0 else (-r * tg, -BR)); mur(g, (p(r, la, 18), p(r, lb, 18), p(r, lb, y), p(r, la, y)), 4, (.7, .7, 1, 1), -N); mur(g, (p(r, la, y), p(r, lb, y), p(r + w, lb, y), p(r + w, la, y)), 4, (1.1,) * 4, UP); mur(g, (p(r + w, la, 17.4), p(r + w, lb, 17.4), p(r + w, lb, y), p(r + w, la, y)), 4, (.6, .6, 1, 1), N)
        t = a + math.pi / 8; c = np.array([math.sin(t) * 46.4, 0, math.cos(t) * 46.4]); H = 34 if k in (0, 7) else 27 + 3 * (k % 2); blok(g, c, (1.95, 1.95), 17.5, H, .34, t, 1, 2.4); blok(g, c, (2.35, 2.35), 17.5, 19.2, .06, t, 1); blok(g, c, (1.92, 1.92), 21.2, 24.6, .05, t, 3, 0, (.9, 1.05))
    for sg in (-1, 1):   # sciany wykopu przed brama i pylony
        for i in range(6): z0, z1 = 49.4 + 3 * i, 52.4 + 3 * i; h = lambda z: max(1.0, 17.9 - (z - 49) * .92 + .5); mur(g, ([sg * BR, .5, z0], [sg * BR, .5, z1], [sg * BR, h(z1), z1], [sg * BR, h(z0), z0]), 1, (.5, .5, 1, 1), (-sg, 0, 0), 0, 1.05); mur(g, ([sg * BR, h(z0), z0], [sg * BR, h(z1), z1], [sg * (BR + 1.1), h(z1), z1], [sg * (BR + 1.1), h(z0), z0]), 1, (1.1,) * 4, UP); mur(g, ([sg * (BR + 1.1), h(z0) - 3, z0], [sg * (BR + 1.1), h(z1) - 3, z1], [sg * (BR + 1.1), h(z1), z1], [sg * (BR + 1.1), h(z0), z0]), 1, (.6, .6, 1, 1), (sg, 0, 0))
        blok(g, (sg * 8.3, 0, 50.6), (3.05, 3.6), .4, 24, .10, 0, 1); blok(g, (sg * 8.3, 0, 50.6), (2.95, 3.5), 17.5, 21.4, .02, 0, 3, 0, (.95, 1.05)); blok(g, (sg * 8.0, 0, 50.6), (3.3, 4.0), 24, 25.4, -.06, 0, 4)
    blok(g, (0, 0, 50.6), (5.6, 2.9), 15.2, 19.4, 0, 0, 3, 0, (.9, 1.05)); blok(g, (0, 0, 50.6), (5.8, 3.3), 19.4, 20.8, -.03, 0, 1); mur(g, ([-5.2, 15.2, 47.7], [5.2, 15.2, 47.7], [5.2, 15.2, 53.5], [-5.2, 15.2, 53.5]), 1, (.4,) * 4, -UP)
    mur(g, ([-BR, .95, ST['r0'] - .6], [BR, .95, ST['r0'] - .6], [BR, .95, 50], [-BR, .95, 50]), 1, (.8, .8, .9, .9), UP); mur(g, ([-BR, .95, 50], [BR, .95, 50], [BR, .25, 70], [-BR, .25, 70]), 1, (.9, .9, 1, 1), UP); mur(g, ([-BR, -1.6, ST['r0'] - .6], [BR, -1.6, ST['r0'] - .6], [BR, .95, ST['r0'] - .6], [-BR, .95, ST['r0'] - .6]), 1, (.4, .4, 1, 1), (0, 0, -1))
    for i in range(6): blok(g, (0, 0, 0), (1.55, 1.55), -1.5 + 3.8 * i, 2.0 + 3.8 * i, 0, .39, 3, 0, (.85, 1.05)); blok(g, (0, 0, 0), (1.8, 1.8), 2.0 + 3.8 * i, 2.3 + 3.8 * i, 0, .39, 4)   # wodowskaz: piec dawnych poziomow wody
    m = (16, 10, 6)[lod]; th = np.linspace(0, 2 * np.pi, m + 1); pr = [(1.0, 21.4), (1.3, 22.2), (3.2, 23.4), (3.7, 24.6), (3.35, 24.6), (2.6, 23.7), (.1, 23.4)]
    for (r0, y0), (r1, y1) in zip(pr, pr[1:]):
        for j in range(m): A_ = [np.array([math.sin(t) * r, y, math.cos(t) * r]) for t, r, y in ((th[j], r0, y0), (th[j + 1], r0, y0), (th[j + 1], r1, y1), (th[j], r1, y1))]; mur(g, A_, 4, (.9, .9, 1.1, 1.1), np.array([math.sin(th[j]), -.5, math.cos(th[j])]) if y1 > y0 else UP + 0 * th[0])
    if lod == 0:
        X = np.arange(-72, 72.1, 1.5); x, z = np.meshgrid(X, X, indexing='ij'); top = np.maximum(0, studnia_h(x, z)); t = [(k + .5) * math.pi / 4 for k in range(8)]; kola = [[round(math.sin(a) * 46.4, 1), round(math.cos(a) * 46.4, 1), 2.4, 30] for a in t] + [[0, 0, 2.2, 24]] + [[sx * 8.3, zz, 3.0, 26] for sx in (-1, 1) for zz in (49, 52.4)]
        st['miejsce'] = dict(kola=kola, siatka=dict(x0=-72., z0=-72., krok=1.5, nx=len(X), nz=len(X), top=[round(float(v), 1) for v in top.ravel()], strop=[0] * top.size), grunt=1, jaskinia=[[0, 2, 0, 17], [0, 6, 50, 7]], tafla=[0, 1.45, 0, 17.2])
    return g, st

# SERCE POPIOLU: stozek zuzlowy, w kraterze jezioro lawy; lawowy tunel od +z wychodzi na polke przy jeziorze, na zachod wycieka strumien miedzy watami
def pole_stozka(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(z, x); r = np.hypot(x, z); W = szum(P / 24., 71); w2 = szum(np.stack([np.cos(a) * 9, 0 * a, np.sin(a) * 9], -1), 72); wys = 60 + 7 * np.sin(a * 1 + 2.2) + 3 * W; zb = 96 + 5 * W + 2.4 * w2 * smooth(50, 80, r); st = (y - (zb - r) * (1.02 - .0032 * (zb - r))) * .70; st = np.maximum(st, (y - wys) * .8); krat = r - (27.5 + 2.2 * W + .20 * np.maximum(0, y - 6) + 2.0 * szum(np.stack([np.cos(a) * 4, y / 7., np.sin(a) * 4], -1), 73)); krat = np.maximum(krat, .4 - y); d = B.smax(st, -krat, 1.8)
    war = .55 * np.sin(y * .9 + 2 * W) * smooth(40, 30, r); d = d + war + .55 * szum(P / 4.2, 74) + .22 * szum(P / 1.6, 75)
    tun = np.minimum(B.kapsula(P, (0, 5, 22), (7, 4.5, 58), 7.6, 7.0), B.kapsula(P, (7, 4.5, 58), (0, 5.5, 104), 7.0, 9.0)) + .7 * W + .3 * szum(P / 2.6, 76); d = B.smax(d, -tun, 1.2)
    kan = np.maximum(np.maximum(np.abs(z + .32 * (x + 20) + 3 * np.sin(x * .06)) - 7.5 - .02 * np.maximum(0, -x - 60), x + 14), (y - 13 - 2 * W)); d = B.smax(d, -kan, 1.5); m = 5
    osz = z + .32 * (x + 20) + 3 * np.sin(x * .06); rz = np.maximum(np.maximum(np.abs(osz) - 4.6 - 1.1 * szum(P / 6., 78), y - 2.3 - .25 * szum(P / 3., 79)), np.maximum(x + 16, -112 - x)); wal = np.maximum((np.maximum(np.abs(np.abs(osz) - 7.0) - 1.0, 0) + y - 4.0 - .8 * szum(P / 3.1, 80)) * .7, np.maximum(x + 22, -110 - x)); jez = np.maximum(r - 21.5 - 1.2 * W, y - 1.0); brz = np.maximum(np.abs(r - 22.6 - 1.2 * W) - 1.0 - .3 * szum(P / 1.7, 81), y - 2.6 - .5 * szum(P / 2.4, 82))
    return B.suma((d, m), (rz, 6), (wal, 5), (jez, 6), (brz, 5))
def stozek(s, lod):
    g, st = bryla(pole_stozka, (-114, -10, -104), (104, 76, 104), 1.75, lod, dict(jaskinia=[[0, 5, 26, 9], [0, 6, 0, 26], [4, 5, 44, 11], [6, 5, 60, 11], [3, 5, 78, 10]], lawa=[0, 1.9, 0, 22.3], para=[[8, 58, 26], [-20, 60, 18], [0, 50, -4]]), -6., (1, 1.6, 2.8)); odcien(g, 0, lambda V: naloty(V, 52)); zar(g, 0, lambda V: .85 * np.exp(-np.maximum(0, np.linalg.norm(V * [1, .8, 1], axis=1) - 20) / 9.) * (np.hypot(V[:, 0], V[:, 2]) < 44))
    if lod == 0: st['miejsce']['kola'].append([0, 0, 22.5, 8])
    return g, st

# KATEDRA Z CZARNEGO SZKLA: dwa rzedy pochylonych iglic krzyzuja sie nad nawa, w glebi najwyzsza
KAT = []
for _k, _z in enumerate(np.arange(-34, 41, 10.5)):
    for _s in (-1, 1): _c = gen(501, _k, _s + 1); _L = _c.uniform(46, 60) - 8 * abs(_z) / 40; KAT.append(((_s * _c.uniform(14.5, 17.0), -3, _z + _c.uniform(-1.4, 1.4)), (-_s * _c.uniform(1.5, 6.5), _L, _z + _c.uniform(-5, 5)), _c.uniform(3.9, 5.2), 6))
KAT += [((0, -3, -50), (2, 86, -54), 8.6, 7), ((-13, -3, -52), (-19, 55, -60), 5.2, 6), ((13, -3, -51), (20, 62, -58), 5.4, 6)]
for _k in range(26):
    _c = gen(503, _k); _a = _k * 2.4; _q = _c.uniform(27, 60); _x, _z = math.cos(_a) * _q, math.sin(_a) * _q * 1.08
    if abs(_x) < 23: continue
    _L = _c.uniform(14, 48) * (1.15 - _q / 90); _u = _c.uniform(.02, .40); KAT.append(((_x, -3, _z), (_x + math.cos(_a) * _u * _L, _L, _z + math.sin(_a) * _u * _L), _c.uniform(1.8, 4.6), 5 + _k % 2))
def pole_katedry(P):
    d = 1e3 + 0 * P[..., 0]
    for k, (a, b, r, n) in enumerate(KAT):
        a_, b_ = np.array(a), np.array(b); blisko = B.kapsula(P, a_, b_, r * 1.25) < 9
        if blisko.any(): d[blisko] = np.minimum(d[blisko], odlamek(P[blisko], a_, b_, r, 600 + k, n))
        d = np.where(blisko, d, np.minimum(d, 8))
    return B.suma((d, 0), _usyp_kat(P))
def _usyp_kat(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; r = np.hypot(x, z); W = szum(P / 9., 91); us = (y - (3.4 + 1.5 * W) * smooth(10.5, 16, np.abs(x) + 30 * (z < -44)) * smooth(68, 44, r) + .5 + 3 * smooth(58, 72, r) - .5 * szum(P / 2.5, 92)) * .8; return us, 5
def katedra(s, lod):
    g, st = bryla(lambda P: _usyp_kat(P), (-74, -8, -76), (74, 10, 74), 1.5, lod, None, -4., (1, 1.7, 3)); odcien(g, 0, lambda V: naloty(V, 26, -.2)); szkla(g, [(a, b, r, 600 + k, n) for k, (a, b, r, n) in enumerate(KAT)], lod); st['H'] = 86.
    if lod == 0: st['miejsce'] = dict(B.mapa(pole_katedry, (-74, -8, -76), (74, 92, 74), pc=100), jaskinia=[[0, 8, z, 13] for z in (-36, -20, -4, 12, 28)])
    return g, st

# MASYWY
def _stoz_h(x, z):
    a = np.arctan2(z, x); r = np.hypot(x, z); W = szum(np.stack([x / 26., 0 * x, z / 26.], -1), 101); q = 104 + 7 * W - r; h = q * (.98 - .0036 * q); w = szum(np.stack([np.cos(a) * 7, 0 * a, np.sin(a) * 7], -1), 102); h = h + 1.6 * w * smooth(100, 60, r) * smooth(20, 40, r); br = 26 * np.exp(-((a - .6) / .55) ** 2); kr = 34 - br * .75 + .95 * np.maximum(0, r - 9); return np.minimum(np.minimum(h, 57 + 4 * np.sin(a * 1 + .5) - br * .55 + 1.5 * W), kr)
def pole_stoz(P): x, y, z = P[..., 0], P[..., 1], P[..., 2]; r = np.hypot(x, z); d = (y - _stoz_h(x, z)) * .70 + .28 * szum(P / 2.6, 103) + .45 * szum(P / 6., 104); return d, np.where((r < 12) & (y < 40), 6, 5)
def stoz(s, lod):
    g, st = bryla(pole_stoz, (-114, -5, -114), (114, 66, 114), 2.6, lod, None, -3., (1, 1.8, 3.4)); odcien(g, 0, lambda V: np.where((np.hypot(V[:, 0], V[:, 2]) < 13)[:, None], 1, naloty(V, 50, .0)))
    if lod == 0: X = np.arange(-112, 112.1, 4.); x, z = np.meshgrid(X, X, indexing='ij'); st['miejsce'] = dict(kola=[], siatka=dict(x0=-112., z0=-112., krok=4., nx=len(X), nz=len(X), top=[round(float(v), 1) for v in np.maximum(0, _stoz_h(x, z)).ravel()], strop=[0] * x.size), grunt=1, jaskinia=[])
    return g, st
GRAN = []
for _k in range(30): _c = gen(701, _k); _t = (_k + .5) / 30 * 2 - 1; _x = _t * 58 + _c.uniform(-5, 5); _z = 13 * math.sin(_t * 2.6) + _c.uniform(-13, 13); _L = (58 - 34 * abs(_t) ** 1.4) * _c.uniform(.45, 1.05); _u = _c.uniform(-.1, .42); GRAN.append(((_x, -8, _z), (_x + _u * _L * .8, _L, _z + _c.uniform(-.25, .25) * _L), _c.uniform(3.6, 8.2) * (1.1 - .4 * abs(_t)), 5 + _k % 3))
def pole_grani(P):
    d = 1e3 + 0 * P[..., 0]
    for k, (a, b, r, n) in enumerate(GRAN): d = np.minimum(d, odlamek(P, a, b, r, 720 + k, n))
    return B.suma((d, 0), _usyp_grani(P))
def _usyp_grani(P):
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; r = np.hypot(x / 74., (z - 13 * np.sin(x / 58 * 2.6)) / 38.); us = (y - 13 * (1 - r) - 2 * szum(P / 8., 731) - .6 * szum(P / 2.8, 732)) * .75; return us, 5
def gran(s, lod):
    g, st = bryla(_usyp_grani, (-88, -24, -48), (92, 18, 48), 2.0, lod, None, -20., (1, 1.8, 3.2)); odcien(g, 0, lambda V: naloty(V, 30, -.2)); szkla(g, [(a, b, r, 720 + k, n) for k, (a, b, r, n) in enumerate(GRAN)], lod, -20.); st['H'] = 58.
    if lod == 0: st['miejsce'] = dict(B.mapa(pole_grani, (-88, -24, -48), (92, 66, 48)), jaskinia=[])
    return g, st
def pole_jezora(P):
    """jezor zastyglej lawy: walkowate platy, w szczelinach jeszcze swieci"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; zs = 16 * np.sin(x * .026 + .5); sz = np.interp(x, [-104, -92, -40, 20, 70, 92, 104], [2, 12, 17, 26, 36, 30, 6]) + 5 * szum(np.stack([x / 14., 0 * x, z / 14.], -1), 111); q = np.clip(1 - (np.abs(z - zs) / np.maximum(sz, 1)) ** 2, 0, 1); lin = .55 * np.sin(x * .55 + .022 * (z - zs) ** 2 + 1.5 * szum(P / 15., 112)); h = (9.5 + 2.5 * szum(P * [1 / 18., 0, 1 / 18.], 113)) * q ** .42 + lin * q; sr = np.abs(z - zs) < sz * .34 + 2 * szum(P / 7., 114); h = h - 1.6 * sr * smooth(-90, -60, x); d = (y - h + 1.2 * (q <= 0)) * .62 + .25 * szum(P / 1.9, 115); return np.maximum(d, np.abs(x) - 106), np.where(sr & (x < 74), 6, np.where(szum(P / 12., 116) > .15, 8, 5))
def jezor(s, lod): return bryla(pole_jezora, (-110, -22, -62), (110, 20, 62), 1.9, lod, dict(jaskinia=[]), -16., (1, 1.8, 3.3))

plaska = lambda u: .96 * min(1, .35 + u * 2.4) if u < .55 else math.sqrt(max(0, 1 - ((u - .55) / .45) ** 2.0))
kula = lambda u: math.sqrt(max(0, 1 - (2 * u - .95) ** 2)) if 0 < u < .97 else .1
lodk = dict(lodi=(2, 1, 1), lodk=(1, 1.35, 1.95), lodn=(1, 1.2, 1.7))
ROD = {
 'zarnik': (lisciaste, 3, [dict(kolumna='kora_s', seed=27, H=35, r=2.7, zasieg=21, korona=.58, rozwidlenie=.40, przewodnik=.66, konary=9, konar_od=.80, wznos=(.62, 1.10), uklon=.45, krety=.30, gie=1.1, lean=.05, la=WIATR, obrys=plaska, cele=480, masa=4.8, mas=30, krok=2.3, kill=3.3, trop=.02, nabiegi=8, stopa=1.15, guzy=5, kora=(1.05, .98, .96), kafel=('listki',), odstep=2.7, kart=2, karta=5.3, plaskie=.72, odcien=(1.30, 1.2, 1.2), zweza=.66, **lodk)]),
 'iglica': (iglica, 3, [dict(seed=1)]), 'komin': (komin, 3, [dict(seed=1)]),
 'miedziak': (lisciaste, 3, [dict(kolumna='kora_s', seed=36, H=16, r=.95, zasieg=8.0, korona=.40, rozwidlenie=.34, przewodnik=.72, konary=8, konar_od=.80, wznos=(.55, 1.15), uklon=.75, krety=.18, gie=.7, lean=.06, la=WIATR, obrys=kula, cele=210, krok=1.6, kill=2.5, trop=-.04, nabiegi=5, stopa=1.0, guzy=3, kora=(1.35, 1.15, 1.05), kafel=('miedz',), odstep=1.9, kart=2, karta=3.1, plaskie=.45, odcien=(1.08, 1.05, 1.02), prog=(.10, .22, .4), zweza=.80, **lodk)]),
 'czara': (czara, 3, [dict(seed=43, H=13, R=1.75, n=5, rk=1.5)]),
 'kandelabr': (kandelabr, 3, [dict(seed=52, H=14, r=.78, ram=5, L=3.7, sz=.95, kwiat=1)]),
 'mlode': (lambda s, lod: {'k': kandelabr, 'p': pioropusz, 'c': czara}[s['f']](s, lod), 3, [dict(f='k', seed=71, H=3.6, r=.42, ram=1, L=2.5, sz=.70), dict(f='p', seed=72, H=2.8, r=.30, L=4.2), dict(f='c', seed=73, H=5.2, R=.78, n=3, rk=.7)]),
 'kloda': (kloda, 3, [dict(seed=81, L=17, r=1.2, sek=4), dict(seed=82, L=10, r=.8, sek=3)]),
 'glaz': (glaz, 3, [dict(seed=5, wym=(3.6, 3.9, 3.2), szk=1, h=.5), dict(seed=9, wym=(3.4, 2.4, 2.9), szk=0, h=.38), dict(seed=14, wym=(5.6, 2.6, 3.4), szk=0, h=.52)]),
 'krzew': (kepa, 2, [dict(seed=91, H=1.25, L=1.15, n=8, karta=1.75, kafel='krzew')]),
 'wstega': (wstega, 2, [dict(seed=101, L=3.4, sz=.75)]),
 'ostrza': (ostrza, 2, [dict(seed=111, H=2.7, L=1.0, n=7)]),
 'purchawa': (purchawki, 2, [dict(seed=1, b=((0, 0, .62), (.95, .35, .42), (-.55, .85, .34), (.35, -.8, .25)))]),
 'trawa': (runo, 2, [dict(seed=121, jak='plask', n=0, r=.85, z=.3, h=1.25, zdzbla=24, w=.055, kafel='zwir')]),
 'ostnica': (runo, 2, [dict(seed=131, jak='pion', n=5, r=.7, z=1.9, h=.1, sz=.62, wach=.35, kafel='trawa')]),
 'trzcina': (runo, 2, [dict(seed=136, jak='pion', n=6, r=.8, z=4.2, h=.1, sz=.28, wach=.14, kafel='trzcina')]),
 'kwiat': (runo, 2, [dict(seed=141, jak='glowki', n=8, r=.8, z=.52, h=.55, zdzbla=9, kafel='kwiat')]),
 'zwir': (runo, 1, [dict(seed=151, jak='plask', n=4, r=1.5, z=2.7, kafel='zwir')]),
 'studnia': (studnia, 3, [dict(seed=1)]), 'serce': (stozek, 3, [dict(seed=1)]), 'katedra': (katedra, 3, [dict(seed=1)]), 'stoz': (stoz, 3, [dict(seed=1)]), 'gran': (gran, 3, [dict(seed=1)]), 'jezor': (jezor, 3, [dict(seed=1)]),
}
PLIK = {'olbrzym': ['zarnik', 'iglica', 'komin'], 'srednie': ['miedziak', 'czara', 'kandelabr'], 'podszyt': ['mlode', 'kloda', 'glaz', 'krzew', 'wstega', 'ostrza', 'purchawa', 'trawa', 'ostnica', 'trzcina', 'kwiat', 'zwir'], 'miejsca': ['studnia', 'serce', 'katedra', 'stoz', 'gran', 'jezor']}
main('sarga', ROD, PLIK)
