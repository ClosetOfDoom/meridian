# PIASKOWA, pustynia warstwowego piaskowca: drzewa butelkowe i kolczanowe, kaktusy olbrzymie, palmy z suchych koryt, iglice i grzyby skalne,
# agawy, opuncje, ocotillo, szalwia oraz bryly z pol odleglosci: miejsca (luk, swiatynia w skale, oaza ze zrodlem, kamienna dlon na wydmach)
# i masywy bez nazwy (gora stolowa, kanion szczelinowy, pole wydm). Wszystkie skaly tna te same warstwy REC, wiec polki trafiaja na siebie z bryly na bryle.
# blender -b --factory-startup --python tools/assets/las/piaskowa_rosliny.py -- --out KATALOG [--blend plik.blend --atlas kolor.png] [--only butla,luk]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from rosliny_lib import *
from piaskowa_kafle import KAFLE
import bryly_lib as B
ustaw(KAFLE)
szum = B.szum
WIATR = 0.9   # kierunek wiatru w ukladzie modelu: zaspy, pochylenie

# ------------------------------------------------------------------------------------------------- WARSTWY
def _warstwy():
    c = gen(303); y = -16.; Y, R, M = [], [], []
    while y < 130:
        tw = c.uniform(3.2, 8.5); r = c.uniform(0, .75); Y += [y + .25, y + tw - .25]; R += [r + .25, r]; M.append((y, 0 if c.random() < .62 else 5)); y += tw   # twarda lawica: krawedz u gory wystaje
        mi = c.uniform(.7, 2.2); r = c.uniform(1.0, 2.0); Y += [y + .2, y + mi - .2]; R += [r, r * .85]; M.append((y, 5)); y += mi   # miekka: cofnieta wneka
    return np.array(Y), np.array(R), np.array([m[0] for m in M]), np.array([m[1] for m in M])
WY, WR, MY, MK = _warstwy()
def rec(P): y = P[..., 1] + 1.1 * szum(P * [1 / 60., 0, 1 / 60.], 71); return np.interp(y, WY, WR), MK[np.clip(np.searchsorted(MY, y, 'right') - 1, 0, len(MK) - 1)]
def skala(P, d, amp=1., drobne=.25):
    """bryla d wyrzezbiona przez warstwy: twarde polki, wyzarte wneki, pionowe spekania"""
    r, m = rec(P); w1 = szum(P * [1 / 9., 1 / 26., 1 / 9.], 72); w2 = szum(P * [1 / 2.6, 1 / 5., 1 / 2.6], 73); return d + amp * (r + .9 * w1) + drobne * w2, m

# ------------------------------------------------------------------------------------------------- ROSLINY
def palma(s, lod):
    """palma daktylowa: pien z pierscieniami nasad, dwa pietra lisci, suchy kolnierz pod korona, kisci daktyli"""
    g = G(); H = s['H']; sd = s['seed']; n = (15, 8, 4)[lod]; t = np.linspace(0, 1, n); P = np.stack([s['wyg'] * H * t ** 2, -.8 + (H + .8) * t, .03 * H * np.sin(t * 2.7 + sd)], 1); R = s['r'] * (1.5 - .6 * t ** .5 + .07 * np.sin(t * 46)); R[0] *= 1.25; tube(g, P, R, (12, 7, 5)[lod], 'kora_s', col=(.70, .56, .44), ao=lerp(.65, 1, t)); c = gen(sd); top = P[-1]; L = s['L']
    frondset(g, top, (6, 4, 3)[lod], L * .9, (2.3, 2.9, 3.8)[lod] * L / 8, 'palma', 1.10, 1.75, (1, 1, .95), .55, .45, c, (6, 4, 2)[lod], rows=2 if lod == 0 else 1)
    frondset(g, top, (10, 7, 5)[lod], L, (2.3, 2.9, 3.8)[lod] * L / 8, 'palma', .58, 1.7, (1, 1, .95), .5, .3, c, (6, 4, 2)[lod], rows=2 if lod == 0 else 1)
    frondset(g, top - UP * .3, (9, 6, 4)[lod], L * .92, (2.3, 2.9, 3.6)[lod] * L / 8, 'palma', .05, 1.7, (.92, .96, .88), .5, .3, c, (5, 3, 2)[lod], rows=2 if lod == 0 else 1)
    if lod < 2:
        frondset(g, top - UP * .9, (9, 5)[lod], L * .55, 1.5, 'palma', -.75, .9, (1.25, .86, .52), .25, .2, c, (3, 2)[lod], rows=1)
        for k in range((4, 3)[lod]): a = k * 1.7 + sd; q = top + hor(a) * .9 - UP * .7; tube(g, np.array([top - UP * .2, q + UP * .3, q + hor(a) * .5 - UP * .9]), [.09, .07, .05], 4, 'kora_s', col=(1.2, .8, .4)); dodaj_kamien(g, 40 + k, 2, (.42, .75, .42), (1.0, .48, .20), kaf='kora_s', przes=q + hor(a) * .5 - UP * 1.7)
    return g, dict(H=round(H + L * .4, 1), r=round(s['r'] * 1.25, 2), korona=round(H * .75, 1), zasieg=round(L * .95 + s['wyg'] * H, 1), cokol=round(s['r'] * 1.8, 2))

def _czop(g, P, R, sides, col, ao, w=(0, 0)):
    """rura z zebrami kaktusa, zakonczona kopula"""
    P = np.asarray(P, float); R = np.asarray(R, float); d = nrm(P[-1] - P[-2]); r = R[-1]; k = np.array([.35, .65, .87, .97]); P = np.concatenate([P, P[-1] + d * r * k[:, None]]); R = np.concatenate([R, r * np.sqrt(1 - k ** 2)]); tube(g, P, R, sides, 'kaktus', w, col=col, ao=np.concatenate([ao, [1.05, 1.1, 1.15, 1.2]]))
def kaktus(s, lod):
    """kaktus olbrzymi: zebrowany slup, ramiona wyrastaja lukiem i ida w gore; na czubkach korony kwiatow"""
    g = G(); H, r, sd = s['H'], s['r'], s['seed']; sides = (18, 10, 6)[lod]; t = np.linspace(0, 1, (9, 5, 3)[lod]); P = np.stack([.25 * np.sin(t * 3 + sd), -1 + (H - r + 1) * t, .25 * np.sin(t * 2.3 + sd * 2)], 1); _czop(g, P, r * (.80 + .28 * np.sin(np.pi * np.clip(t * .8 + .12, 0, 1))), sides, (1, 1, 1), lerp(.55, 1, np.clip(t * 5, 0, 1))); tops = [P[-1] + UP * r]; zas = r; c = gen(sd)
    for i in range(s['ram']):
        a = s.get('a0', 0) + i * 2.4 + c.uniform(-.3, .3); y = H * c.uniform(.28, .56); L = H * c.uniform(.26, .46) * (1 - .3 * i / s['ram']); q = r * c.uniform(.58, .72); od = r + q * 1.9 + c.uniform(0, .8); b = np.array([hor(a) * r * .5 + UP * y, hor(a) * od * .75 + UP * (y - .1), hor(a) * od + UP * (y + q * 1.5), hor(a) * (od + .15) + UP * (y + L * .6), hor(a) * od + UP * (y + L)]); b = np.concatenate([bez(b[0], b[1], b[1] + (b[1] - b[0]) * .25, b[2], (6, 4, 2)[lod]), b[3:] if lod < 2 else b[4:]])
        _czop(g, b, q * np.linspace(.80, 1, len(b)), max(5, sides - 4), (1, 1, 1), np.linspace(.8, 1, len(b))); tops.append(b[-1] + UP * q); zas = max(zas, od + q)
    if lod < 2:
        for i, p in enumerate(tops):
            for k in range((6, 3)[lod]): a = k * 6.2832 / (6, 3)[lod] + i; glowka(g, p + hor(a) * r * .32 - UP * .12, nrm(UP + hor(a) * .8), .62, 'kwiat', (1.15, 1.05, 1.0) if s.get('bialy') else (1, 1, 1), (k * .3) % 1, 0)
    return g, dict(H=round(H, 1), r=round(r * 1.1, 2), korona=round(H * .4, 1), zasieg=round(zas + .3, 1), cokol=round(r * 1.2, 2))

def opuncja(s, lod):
    g = G(); c = gen(s['seed']); S_ = []
    for i in range((9, 7, 5)[lod]): a = i * 2.4; p = hor(a) * s['L'] * .42 * math.sqrt(i / 9); S_.append((p - UP * .15, nrm(UP + hor(a) * c.uniform(.05, .5)), s['z'] * c.uniform(.9, 1.2), a, 0))
    while S_:
        p, Y, z, a, q = S_.pop(); X = nrm(np.cross(Y, hor(a))); n = np.cross(X, Y); mir = c.random() < .5; w = z * .56
        for sg in ((1, -1) if lod == 0 else (1,)): karta(g, p + Y * z * .48 + n * sg * z * .035, X, Y, w * (1, 1.05, 1.3)[lod], z, 'opuncja', lambda V, n=n, sg=sg: nrm(n * sg * .5 + UP * .5), np.array([1, 1, 1]) * c.uniform(.88, 1.1), .03, 0, max(1, lod), -.12 * sg, 0, mir)
        if lod < 2 and q and c.random() < .35: glowka(g, p + Y * z * 1.0, Y, .55, 'kwiat', (1.15, .95, .55), 0, .03)
        if q < (3, 2, 1)[lod]:
            for sg in (-1, 1):
                if c.random() < (.88, .85, .8)[lod] - .18 * q: S_.append((p + Y * z * .88 + X * sg * w * .26, nrm(Y + X * sg * c.uniform(.35, .85) + n * c.uniform(-.4, .4)), z * c.uniform(.74, .92), a + c.uniform(-.9, .9), q + 1))
    P = np.concatenate(g.d['p']); return g, dict(H=round(float(P[:, 1].max()), 1), r=s['rk'], korona=.5, zasieg=round(float(np.hypot(P[:, 0], P[:, 2]).max()), 1), cokol=.5)
def ocotillo(s, lod):
    g = G(); c = gen(s['seed']); n = (13, 8, 5)[lod]
    for i in range(n): a = i * 2.399963; h = s['H'] * c.uniform(.72, 1.05); Y = nrm(UP + hor(a) * (.12 + .42 * math.sqrt(i / n))); X = nrm(np.cross(Y, hor(a + c.uniform(-1, 1)))); karta(g, hor(a) * .25 + Y * h * .485, X, Y, h * .25 * (1, 1.3, 1.9)[lod], h, 'ocotillo', lambda V: nrm(UP * .7 + V * [1, 0, 1]), np.array([1, 1, 1]) * c.uniform(.9, 1.1), .30, (i * .38) % 1, max(1, lod), .10, .25, c.random() < .5)
    return g, dict(H=s['H'], r=.5, korona=.8, zasieg=round(s['H'] * .5, 1), cokol=.6)
def agawa(s, lod):
    """rozeta grubych lisci (wstega zlozona w rynne); stara ma wysoki pedy kwiatowy"""
    g = G(); c = gen(s['seed']); n = (s['n'], s['n'] * 2 // 3, s['n'] // 2)[min(lod, 2)]
    for i in range(n): a = i * 2.399963; e = lerp(.22, 1.30, (i / n) ** .9); L = s['L'] * lerp(1.05, .72, i / n) * c.uniform(.92, 1.08); d = hor(a); m = (4, 2, 1)[min(lod, 2)]; t = np.linspace(0, 1, m + 1); P = (d * math.cos(e) + UP * math.sin(e))[None] * (L * t)[:, None] + UP * (.16 * L * (t ** 2) * (1 if e < .8 else 0))[:, None] + d * .1; ribbon(g, P, s['sz'] * (1, 1.2, 1.5)[min(lod, 2)], 'agawa', UP - d * .3, lerp(.62, 1.08, t)[:, None] * np.array([1, 1, 1]) * c.uniform(.9, 1.08), .04 * t, (i * .3) % 1, (0, 1), .1 * t, nup=.6, rows=2 if lod == 0 else 1, curl=.22)
    H = s['L'] * .95
    if s.get('ped'):
        h = s['ped']; t = np.linspace(0, 1, 5); tube(g, np.stack([.2 * np.sin(t * 2), h * t, 0 * t], 1), lerp(.20, .06, t), 5, 'kora_s', col=(.75, .72, .48)); H = h + .4
        for i in range((9, 5, 3)[min(lod, 2)]): a = i * 2.4; y = h * lerp(.62, 1.0, i / 9); q = np.array([0, y, 0]) + hor(a) * lerp(1.3, .3, i / 9); lodyga(g, np.array([0, y - .3, 0]), q, .05, (.75, .7, .45), .2, .1); X, Y = basis(nrm(UP + hor(a) * .3), a); karta(g, q, X, Y, 1.1 * (1, 1.25, 1.6)[min(lod, 2)], .9, 'szalwia', lambda V: nrm(UP + 0 * V), (1.5, 1.25, .55), .12, .2, 2, .1, .2)
    return g, dict(H=round(H, 1), r=s.get('rk', .5), korona=.3, zasieg=round(s['L'] * 1.05, 1), cokol=.6)
def beczki(s, lod):
    g = G()
    for k, (x, z, r) in enumerate(s['b']):
        t = np.linspace(0, 1, (6, 3)[lod]); p = np.array([[x, -.2, z]]) + UP * (r * 1.25 * t)[:, None]; _czop(g, p, r * (.72 + .30 * np.sin(np.pi * np.clip(.15 + t * .6, 0, 1))), (14, 8)[lod], (1, 1.02, .92), lerp(.55, 1, t))
        for i in range((6, 3)[lod]): a = i * 1.05 + k; glowka(g, np.array([x, r * 1.78, z]) + hor(a) * r * .35, nrm(UP + hor(a)), .34, 'kwiat', (1.2, .85, .45) if k % 2 else (1, 1, 1), 0, 0)
    return g, dict(H=round(max(b[2] for b in s['b']) * 2, 1), r=.8, zasieg=round(max(math.hypot(b[0], b[1]) + b[2] for b in s['b']), 1), korona=0)
def kepa(s, lod):
    g = G(); c = gen(s['seed']); H = s['H']; n = (s['n'], max(4, s['n'] * 2 // 3), max(3, s['n'] // 2))[lod]
    for i in range(n): a = i * 2.399963 + c.uniform(-.3, .3); q = math.sqrt((i + .4) / n); p = hor(a) * s['L'] * q; h = H * (1 - .5 * q * q); n_ = nrm(UP * .9 + hor(a) * q * 1.1); X, Y = basis(n_, c.uniform(0, 6.28)); z = s['karta'] * c.uniform(.85, 1.15) * (1, 1.22, 1.6)[lod]; karta(g, p + UP * h * .78, X, Y, z, z, s['kafel'], lambda V: nrm(UP + .5 * n_), np.array([1, 1, 1]) * c.uniform(.88, 1.1) * lerp(1.08, .72, q), .12, c.random(), 2 if lod else 1, .30, .25, c.random() < .5)
    return g, dict(H=round(H * 1.1, 1), r=.4, korona=.2, zasieg=round(s['L'] + s['karta'] * .4, 1), cokol=.5)
def runo(s, lod):
    g = G(); c = gen(s['seed']); n = (s['n'], max(2, s['n'] // 2))[lod]
    if s.get('zdzbla'): zdzbla(g, (s['zdzbla'], s['zdzbla'] // 3)[lod], s['h'], s.get('w', .07) * (1, 1.9)[lod], c, s['r'], (3, 2)[lod], .7, (1, 1, 1))
    for i in range(n):
        a = i * 2.399963 + c.uniform(-.4, .4); p = hor(a) * s['r'] * math.sqrt((i + .3) / n); z = s['z'] * c.uniform(.8, 1.2) * (1, 1.25)[lod]; col = np.array([1, 1, 1]) * c.uniform(.9, 1.1)
        if s['jak'] == 'pion': X = hor(a + 1.57 + c.uniform(-.5, .5)); Y = nrm(UP + hor(a) * .22); karta(g, p + Y * z * .46, X, Y, z * s.get('sz', 1), z, s['kafel'], lambda V: nrm(UP + .3 * (V - p)), col, .28, c.random(), 2, .05, .4, c.random() < .5)
        elif s['jak'] == 'glowki': h = s['h'] * c.uniform(.6, 1.15); e = p + hor(a) * h * .3 + UP * h; lodyga(g, p - UP * .1, e, .018, (.7, .75, .5), c.random()); glowka(g, e, nrm(UP + hor(a) * .6), z, s['kafel'], col, c.random())
        else: X, Y = basis(UP, c.uniform(0, 6.28)); karta(g, p + UP * (.05 + .03 * i), X, Y, z, z, s['kafel'], lambda V: UP + 0 * V, col, 0, 0, 2, .03, 0, c.random() < .5)
    return g, dict(H=round(s.get('h', .3) * 1.1 + (s['z'] if s['jak'] == 'pion' else 0), 1), r=.2, zasieg=round(s['r'] + s['z'] * .5, 1), korona=0)
def wydmuch(s, lod):
    """niska wydma-sierp: lagodny stok nawietrzny, ostra grzbietnica, rogi z wiatrem"""
    g = G(); n = (17, 8)[lod]; u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n), indexing='ij'); r = s['r']; ro = np.hypot(u, v); sk = np.maximum(np.abs(u), np.abs(v)) / np.maximum(ro, 1e-6); u, v = u * sk, v * sk; x, z = u * r, v * r * 1.25; f = lambda x, z: _wydma(x, z, s['H'], r * .95, r * .42, r * 1.15) - .14 * smooth(.6, 1, np.hypot(x / r, z / (r * 1.25))); y = f(x, z); e = .05; N = nrm(np.stack([-(f(x + e, z) - f(x - e, z)) / (2 * e), 1 + 0 * x, -(f(x, z + e) - f(x, z - e)) / (2 * e)], -1)); V = np.stack([x, y, z], -1); C = np.zeros((n, n, 4)); C[..., :3] = np.array(PIACH)[None, None]; I = grid(n, n); p = V.reshape(-1, 3); fn = np.cross(p[I[:, 1]] - p[I[:, 0]], p[I[:, 2]] - p[I[:, 0]]); I = I if fn[:, 1].sum() > 0 else I[:, ::-1]; u0, _, u1, _ = KAFLE['piasek']
    g.add(p, N.reshape(-1, 3), np.stack([u0 + .004 + (u1 - u0 - .008) * np.clip(z / (r * 2.6) + .5, 0, 1), x / 26 + .3 * s['seed']], -1).reshape(-1, 2), (0, 0), (0, 0), C.reshape(-1, 4), I); return g, dict(H=round(s['H'], 1), r=.5, zasieg=round(r * 1.2, 1), korona=0)
def kloda(s, lod):
    """skamienialy pien: sloje na przelomach, spekany na bloki"""
    sd = s['seed']; g = G(); L, r = s['L'], s['r']; sides = (14, 9, 5)[lod]; K = np.array(s['kora']); c = gen(sd); x = -L / 2; k = 0
    while x < L / 2 - .5:
        l = min(L / 2 - x, c.uniform(.16, .34) * L); t = np.linspace(0, 1, (4, 2, 2)[lod]); u = (x + l * t) / L + .5; off = np.array([0, r * .60 + c.uniform(-.10, .10) * r, c.uniform(-.16, .16) * r]); P = np.stack([x + (l - .18) * t, 0 * t, 0 * t], 1) + off; R = lerp(r * 1.12, r * .72, u) * (1 + .05 * np.sin(u * 21 + sd)); tube(g, P, R, sides, 'kora_s', col=K * c.uniform(.88, 1.1), ao=.9 + 0 * t)
        for q in (0, -1):
            d = np.array([-1. if q == 0 else 1., 0, 0]); a = np.linspace(0, 2 * np.pi, sides + 1)[:-1]; X, Y = basis(d, 0); V = np.concatenate([P[q] + (X * np.cos(a)[:, None] + Y * np.sin(a)[:, None]) * R[q] * .99, [P[q] + d * r * .05]]); C = np.zeros((sides + 1, 4)); C[:, :3] = (1.05, .92, .85); I = [[j, (j + 1) % sides, sides] for j in range(sides)]; I = I if np.dot(np.cross(V[1] - V[0], V[-1] - V[0]), d) > 0 else [w[::-1] for w in I]; g.add(V, d, tile('sloje', np.append(.5 + .46 * np.cos(a), .5), np.append(.5 + .46 * np.sin(a), .5)), (0, 0), (0, 0), C, I)
        x += l; k += 1
    return g, dict(H=round(r * 1.8, 1), r=round(r, 2), L=L, zasieg=round(L / 2, 1), korona=0, cokol=round(r, 2))

# ------------------------------------------------------------------------------------------------- BRYLY
PIACH = (.86, .72, .58)
# 0 piaskowiec, 1 ciosy muru, 2 piasek, 3 fryz, 4 zloto, 5 ciemniejsze lawice, 6 jasny kamien dloni
MAT = {0: ('kora_b', (1, 1, 1), 13., 62., 0., 1, 2), 1: ('cegly', (1.0, .97, .93), 10., 16., 0.), 2: ('piasek', PIACH, 11., 44., 0.), 3: ('relief', (1.05, 1.0, .95), 14., 7., 0.), 4: ('zloto', (1.1, 1.0, .85), 6., 6., .08), 5: ('kora_b', (.84, .80, .80), 13., 62., 0., 1, 2), 6: ('kora_s', (1.22, 1.10, .98), 15., 46., 0.),
       7: ('kora_b', (1, 1, 1), 13., 62., 0., 1), 8: ('kora_b', (.84, .80, .80), 13., 62., 0., 1)}   # 7, 8: glazy, bez piasku na wierzchu
def bryla(f, lo, hi, h, lod, extra=None, dno=-9., kk=(1, 1.75, 3)):
    g = G(); V, N, t = B.siatka_pola(g, f, lo, hi, h * kk[lod], MAT, dno); st = dict(H=round(float(V[:, 1].max()), 1), r=1., zasieg=round(float(np.hypot(V[:, 0], V[:, 2]).max()), 1), korona=0, cokol=1.)
    if lod == 0 and extra is not None: st['miejsce'] = dict(B.mapa(f, lo, hi), **extra)
    return g, st
def drobna(f, r, H, h, lod, st, kk=(1, 1.8, 3.2)): g, _ = bryla(f, (-r, -7, -r), (r, H, r), h, lod, dno=-4.5, kk=kk); return g, dict(dict(H=round(_['H'], 1), zasieg=_['zasieg'], korona=0), **st)

def pole_iglicy(P):   # iglica z twarda czapa: warstwy wystaja jak talerze
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; X = x - 1.4 * np.sin(y * .055 + .6); Zz = z - 1.1 * np.sin(y * .047 + 2); a = np.arctan2(Zz, X); R = np.interp(y, [-8, 0, 6, 20, 34, 44, 47, 53, 57], [9.5, 8.0, 6.4, 5.4, 4.3, 3.3, 5.6, 5.2, 2.0]) * (1 + .10 * np.sin(2 * a + 1 + y * .03) + .07 * np.sin(3 * a - y * .05)); d = np.maximum((np.hypot(X, Zz) - R) * .85, y - 56.5); return skala(P, d, .62, .22)
def iglica(s, lod): return drobna(pole_iglicy, 13, 60, 1.05, lod, dict(r=5.6, cokol=8.4))
def pole_grzyba(P):   # grzyb skalny: piasek niesiony wiatrem podcina noge
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(z, x); R = np.interp(y, [-8, 0, 3, 7, 11, 13.5, 17, 20.5, 23], [7.5, 5.6, 4.2, 3.2, 3.7, 8.6, 10.6, 9.0, 3.5]) * (1 + .12 * np.sin(2 * a + .5) + .08 * np.sin(3 * a + 2)); d = np.maximum((np.hypot(x - 1.2 * smooth(6, 16, y), z) - R) * .75, y - 22.4 - .8 * szum(P / 7., 3)); return skala(P, d, .55, .22)
def grzyb(s, lod): return drobna(pole_grzyba, 15, 26, .92, lod, dict(r=4.0, cokol=5.4))
def pole_glazu(w, pl, seed):
    pn = nrm(gen(seed).normal(size=(11, 3)) * [1, .22, 1]); pd = gen(seed, 1).uniform(.72, 1.0, 11)
    def f(P): q = (P - [0, w[1] * .55, 0]) / np.array(w); d = np.max(np.stack([q @ n - e for n, e in zip(pn, pd)] + [np.abs(q[..., 1] + .10 * q[..., 0]) - .74]), 0) * min(w); r, m = rec(P * [1, pl, 1]); return d + .30 * r * min(1, w[1] / 3) + .16 * szum(P / 1.3, seed) + .3 * szum(P / 3.7, seed + 1), np.where(np.asarray(m) == 5, 8, 7)
    return f
def glaz(s, lod):
    w = s['wym']; f = pole_glazu(w, s['pl'], s['seed']); R = max(w[0], w[2]) * 1.15 + .8; g, st = drobna(f, R, w[1] * 1.5 + 1, s['h'], lod, {}, (1, 1.7, 2.8)); return g, dict(st, r=round(max(w[0], w[2]) * .88, 2), cokol=1.)

def pole_luku(P):
    """pletwa piaskowca z wielkim lukiem na wylot, obok mniejszy, na koncu samotna iglica"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; W = szum(P / 21., 81); zs = 5 * np.sin(x * .035 + .5); gora = np.interp(x, [-62, -48, -30, -6, 14, 30, 42, 50], [10, 34, 60, 68, 62, 47, 30, 6]) + 3.5 * W; gr = np.interp(y, [-10, 0, 10, 40, 70], [15, 12, 9.0, 7.2, 5.5]) * (1 + .15 * W); d = np.maximum(np.maximum((np.abs(z - zs) - gr) * .9, (y - gora) * .75), np.maximum(-60 - x, x - 49))
    l1 = (np.sqrt(((x + 2) / 22.) ** 2 + (np.maximum(y - 14, 0) / 34.) ** 2) - 1) * 19; l1 = np.where(y < 14, np.abs(x + 2) - 22 + .0 * y, l1) + 1.4 * W; l2 = (np.sqrt(((x - 33.5) / 6.) ** 2 + (np.maximum(y - 8, 0) / 13.) ** 2) - 1) * 6; d = B.smax(d, -l1, 2.); d = B.smax(d, -l2, 1.2)
    ig = np.hypot(x - 60, z - 6 - 1.2 * np.sin(y * .06)) - np.interp(y, [-10, 0, 14, 25, 28, 33, 36], [8, 6, 4.2, 2.8, 4.6, 4.2, 1]); ig = np.maximum(ig * .85, y - 35); d = np.minimum(d, ig); rum = 1e3 + 0 * x
    for k in range(9): c = gen(812, k); q = np.array([c.uniform(-52, 44), c.uniform(-1, 1.5), c.choice([-1, 1]) * c.uniform(15, 27)]); e = c.uniform(2.0, 5.0, 3) * [1.2, .7, 1.]; rum = np.minimum(rum, B.pudlo(P, q, e, .8))
    return skala(P, np.minimum(d, rum), 1.0, .28)
def luk(s, lod): return bryla(pole_luku, (-68, -12, -34), (70, 76, 34), 1.35, lod, dict(jaskinia=[]))

def pole_swiatyni(P):
    """fasada wykuta w scianie kanionu: szesc kolumn, fryz z tarcza slonca, brama; za nia hala filarowa z zapadnietym stropem i nawianym piaskiem"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; W = szum(P / 24., 91); r = np.sqrt((x / 60.) ** 2 + (np.minimum(z - 6, 0) / 54.) ** 2); wys = 58 + 6 * W - 24 * np.clip(r - .45, 0, 1) ** 1.5; blok = 2.6 * szum(np.stack([x / 9., 0 * x, z / 9.], -1), 92); czolo = z - 10 - 3.0 * W * smooth(24, 34, np.abs(x)) - blok * smooth(26, 32, np.abs(x)) + 7 * smooth(28, 60, np.abs(x)); d = np.maximum(np.maximum((r - 1) * 50 + blok, czolo), (y - wys) * .8); sk, m = skala(P, d, 1.05, .28)
    nisza = np.maximum(np.abs(x) - 25, np.maximum(y - 41, 2.0 - z)); sk = np.maximum(sk, -nisza)   # gladko scieta wneka fasady: tyl na z = 2
    mur = 1e3 + 0 * x
    for cx in (-21, -13.2, -6.6, 6.6, 13.2, 21): mur = np.minimum(mur, np.maximum(np.maximum(np.hypot(x - cx, z - 6.2) - 1.75 + .10 * np.cos(np.arctan2(z - 6.2, x - cx) * 10), y - 26.5), -8 - y)); mur = np.minimum(mur, B.pudlo(P, (cx, 0, 6.2), (2.5, 2.2, 2.5), .2)); mur = np.minimum(mur, np.maximum(np.maximum(np.abs(x - cx), np.abs(z - 6.2)) - np.interp(y, [22.5, 26, 27.5], [1.6, 2.8, 2.8]), np.maximum(y - 27.6, 22.5 - y)))
    zl = np.maximum(np.maximum(np.hypot(x - 13.2, z - 6.2) - 3.2, 9 + .4 * x * 0 + 1.2 * szum(P / 2., 95) - y), y - 21 - 1.2 * szum(P / 2.3, 96)); mur = np.maximum(mur, -zl)   # jedna kolumna przelamana
    bel = B.pudlo(P, (0, 31, 5.4), (24.4, 3.2, 4.6), .2); gz = np.minimum(B.pudlo(P, (0, 27.9, 5.6), (24.9, .55, 5.2)), B.pudlo(P, (0, 34.6, 5.6), (24.9, .7, 5.3))); fr = bel; tym = np.maximum(np.maximum((y - 39.8 + .30 * np.abs(x)) * .95, 34.8 - y), np.maximum(np.abs(z - 4.6) - 4.2, np.abs(x) - 23)); sl = np.maximum(np.hypot(x, y - 38.6) - 4.0, np.abs(z - 8.6) - 1.3)
    hala = B.pudlo(P, (0, 6, -24), (21, 14.5 + 6, 19), 1.); wej = np.maximum(np.maximum(np.abs(x) - 4.3, y - 15.5), np.maximum(z - 12, -8 - z)); osc = np.maximum(np.maximum(np.abs(x) - 5.9, y - 17.4), np.maximum(z - 3.4, 1.4 - z)); osc = np.maximum(osc, -np.maximum(np.abs(x) - 4.3, y - 15.5)); pusto = np.minimum(hala, wej); swie = B.kapsula(P, (7, 18, -30), (12, 70, -34), 7.0, 11.0) + 1.6 * W + .8 * blok * .4; pusto = np.minimum(pusto, swie); sk = np.maximum(sk, -pusto); mur = np.maximum(mur, -wej)
    fil = 1e3 + 0 * x
    for cx in (-11.5, 11.5):
        for cz in (-14, -24, -34): h_ = 7.5 if (cx > 0 and cz == -34) else 30; fil = np.minimum(fil, np.maximum(np.maximum(np.maximum(np.abs(x - cx), np.abs(z - cz)) - 1.9, y - h_ - .8 * szum(P / 2.2, 97)), -6 - y))
    glo = np.minimum(np.maximum(np.maximum(np.abs(x) - 4.2, np.abs(z + 40.5) - 2.6), y - 3.4), np.maximum(np.hypot(x, y - 10.6) - 5.2, np.abs(z + 41.6) - .8))   # oltarz i zlota tarcza w glebi
    zas = y - (8.5 * np.exp(-((x - 13) / 9.) ** 2 - ((z + 37) / 9.) ** 2) + 3.2 * np.exp(-((x + 19) / 5.) ** 2 - ((z + 12) / 9.) ** 2) - 1.2); zas = np.maximum(zas * .8, np.maximum(np.abs(x) - 23, np.abs(z + 24) - 20)); nap = y - (7.0 * np.exp(-((x + 30) / 10.) ** 2 - ((z - 12) / 9.) ** 2) + 5.0 * np.exp(-((x - 27) / 9.) ** 2 - ((z - 13) / 7.) ** 2) - 1.4); nap = np.maximum(nap * .8, np.hypot(x, z - 12) - 48)
    ob = B.pudlo(P, (-17, 9, 34), (2.1, 17, 2.1)); ob = np.maximum(np.maximum(np.abs(x + 17) - 2.2 + .035 * y, np.abs(z - 34) - 2.2 + .035 * y), y - 27 + 1.4 * np.maximum(np.abs(x + 17), np.abs(z - 34))); q = P - np.array([19, 1.4, 36]); ob2 = np.maximum(np.maximum(np.abs(q[..., 0] * .8 - q[..., 2] * .6) - 2.0, np.abs(q[..., 1] - .4) - 1.9), np.abs(q[..., 0] * .6 + q[..., 2] * .8) - 9); beb = 1e3 + 0 * x
    for bx, bz, br in ((12, 17, 1.9), (17.5, 20.5, 1.8), (9, 22, 1.7)): q = P - np.array([bx, 1.1, bz]); beb = np.minimum(beb, np.maximum(np.hypot(q[..., 1], q[..., 0] * .5 + q[..., 2] * .87) - br, np.abs(q[..., 0] * .87 - q[..., 2] * .5) - 2.1))
    kr = .10 * szum(P / 2.4, 98) + .12 * np.maximum(0, W); m1 = np.minimum(np.minimum(np.minimum(mur, osc), np.minimum(gz, tym)), np.minimum(np.minimum(fil, beb), np.minimum(ob, ob2))) + kr; wn = (np.abs(x) < 24.8) & (y < 40.8) & (z > -44) & (z < 4.5) & (d < 0)
    return B.suma((sk, np.where(wn, 1, m)), (m1, 1), (fr + kr, 3), (np.minimum(sl, np.where(z < -30, glo, 1e3)), np.where((y > 5) & (z < -30) | (z > 0), 4, 1)), (np.minimum(zas, nap), 2))
def swiatynia(s, lod): return bryla(pole_swiatyni, (-66, -12, -52), (66, 72, 48), 1.3, lod, dict(jaskinia=[[0, 6, -24, 21], [0, 5, 0, 8], [0, 5, 24, 5]]))

def pole_oazy(P):
    """podkowa skal otwarta ku +z; w glebi wielka nisza i jaskinia, z ktorej bije zrodlo: woda wyplywa do stawu"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; W = szum(P / 22., 61); a = np.arctan2(x, -z); r = np.hypot(x / 1.08, z); ot = smooth(1.75, 2.35, np.abs(a)); blok = 2.2 * szum(np.stack([a * 5.5, 0 * a, 0 * a], -1), 62); rw = 31 + blok + 1.5 * W; rz = 57 + 2 * blok + 4 * W; wys = (46 + 6 * W + 8 * np.cos(a * 1.3)) * (1 - ot) - 16 * ot; d = np.maximum(np.maximum(rw - r + .10 * (y - 8), r - rz + .16 * y), (y - wys) * .75); gr = np.clip(a, -2.3, 2.3); d = np.maximum(d, (np.abs(a) - 2.25) * r * .8)
    nis = B.elipsoida(P, (0, 5, -32), (24, 21, 15)) + 1.2 * W; jas = np.minimum(B.kapsula(P, (0, 3, -30), (4, 4, -44), 9.5, 7.5), B.kapsula(P, (4, 4, -44), (17, 5, -44), 7.0, 6.0)) + .8 * W; lej = B.kapsula(P, (17, 8, -44), (20, 60, -45), 4.0, 5.5) + .8 * W; pusto = np.minimum(np.minimum(nis, jas), lej); d = B.smax(d, -pusto, 1.6); sk, m = skala(P, d, .95, .26)
    st = 1e3 + 0 * x   # nacieki w niszy i glazy nad brzegiem
    for k in range(9): c = gen(611, k); q = c.uniform(-17, 17); zz = -33 - 5 * c.random(); l = c.uniform(3, 9); g_ = 23 - .022 * q * q; st = np.minimum(st, B.kapsula(P, (q, g_ + 3, zz), (q, g_ - l, zz), 1.3, .25))
    for k in range(10): c = gen(613, k); b = c.uniform(-2.0, 2.0); q = c.uniform(24, 29); st = np.minimum(st, B.pudlo(P, (math.sin(b) * q * 1.08, .3, -math.cos(b) * q), c.uniform(1.0, 2.8, 3) * [1.2, .8, 1.1], .6))
    return B.suma((sk, m), (st + .2 * szum(P / 1.7, 64), 5))
def oaza(s, lod): return bryla(pole_oazy, (-66, -12, -66), (66, 66, 44), 1.4, lod, dict(jaskinia=[[4, 5, -42, 11], [0, 5, -28, 11], [0, 5, -8, 5]], tafla=[0, 1.75, -12, 17.5]))

def _wydma(u, v, H, Lw, Ls, W):
    """wydma-sierp: wiatr od -u; grzbiet cofa sie ku rogom, stok zawietrzny stromy"""
    q = np.clip(np.abs(v) / W, 0, 1.4); k0 = Ls * 1.1 * q ** 2; h = H * np.clip(1 - q ** 2.2, 0, 1); a = np.clip((u - k0 + Lw) / Lw, 0, 1); b = np.clip(1 - (u - k0) / Ls, 0, 1); return h * np.where(u < k0, a * a * (2.2 - 1.2 * a), b ** 1.08)
WYDMY = {1: [(-10, -8, 31, 95, 50, 92, 0.), (62, 56, 19, 60, 33, 58, .3), (52, -66, 23, 66, 38, 62, -.25), (-70, 62, 15, 56, 27, 52, .2), (-64, -78, 12, 50, 22, 45, -.1)],
 2: [(0, 0, 25, 84, 42, 80, .1), (64, -48, 17, 58, 30, 52, -.2), (58, 52, 20, 62, 34, 56, .3), (-62, 58, 13, 52, 24, 48, .0), (-66, -56, 15, 54, 27, 50, .2)]}
def wydmy_h(k, x, z):
    h = 0 * x - 3.
    for cx, cz, H, Lw, Ls, W, o in WYDMY[k]:
        u = (x - cx) * math.cos(WIATR + o) + (z - cz) * math.sin(WIATR + o); v = -(x - cx) * math.sin(WIATR + o) + (z - cz) * math.cos(WIATR + o); w = _wydma(u, v, H, Lw, Ls, W); h = -B.smin(-h, -(w - 3 * (1 - smooth(0, 3, w))), 1.4)
    P = np.stack([x, 0 * x, z], -1); return h + (.9 * szum(P / 27., 51) + .35 * szum(P / 9., 52)) * smooth(-1, 5, h) - 3.4 * smooth(118, 140, np.hypot(x, z)) * 1.6
def pole_wydm(k): return lambda P: ((P[..., 1] - wydmy_h(k, P[..., 0], P[..., 2])) * .82, 2)
def _dlon():
    """kamienna dlon: nadgarstek z bransoleta, srodreka, piec palcow (jeden odlamany lezy na piasku)"""
    K = []; S = lambda *p: [np.array(q, float) for q in p]
    for x0, y0, dl, r, zg in ((-8.0, 41, (8.5, 7, 5.5), 2.7, .30), (-2.7, 43.5, (10, 8, 6.2), 2.9, .38), (2.7, 43, (9.3, 0, 0), 2.8, .34), (7.8, 40.5, (7.5, 6, 4.6), 2.4, .46)):
        p = np.array([x0, y0, 0.]); e = .02 * zg; sx = x0 * .022
        for j, l in enumerate(dl):
            if not l: break
            e += zg * (.35 + .55 * j); q = p + nrm(np.array([sx, math.cos(e), math.sin(e)])) * l; K.append((p, q, r * (1 - .09 * j), r * (1 - .09 * (j + 1)))); p = q
    a, b, c, d = S((-9, 24, 1), (-16.5, 31, 4), (-19.5, 38, 7.5), (-19.8, 43.5, 10.5)); K += [(a, b, 3.8, 3.2), (b, c, 3.1, 2.7), (c, d, 2.7, 2.2)]; return K
DLON = _dlon()
def pole_dloni(P):
    c, s = math.cos(-.16), math.sin(-.16); q = P - np.array([-14., 13., -2.]); q = np.stack([q[..., 0] * c - q[..., 1] * s, q[..., 0] * s + q[..., 1] * c, q[..., 2]], -1); d = B.pudlo(q, (0, 32, 0), (10.6, 11.5, 4.4), 4.2); d = B.smin(d, B.kapsula(q, (0, 24, -.5), (0, -14, -2), 7.2, 8.2), 5.); d = B.smin(d, B.elipsoida(q, (-7, 27, 3), (5, 7, 4)), 2.)
    for a, b, r0, r1 in DLON: d = B.smin(d, B.kapsula(q, a, b, r0, r1), .9); d = B.smin(d, np.linalg.norm(q - b, axis=-1) - r1 * 1.06, .5)
    y = q[..., 1]; br = np.maximum(np.abs(np.hypot(q[..., 0], q[..., 2] + 1) - 8.6) - 1.3, np.abs(y - 18.5) - 2.6); f = P - np.array([34., 2.2, 24.]); pal = np.minimum(B.kapsula(f, (-5, 0, 3), (4, .8, -1), 2.7, 2.5), B.kapsula(f, (6.5, .4, -2.5), (13, -.8, -1), 2.4, 1.9)); d = np.minimum(d, pal); w = szum(P / 6., 55); pek = np.abs(szum(P / 13., 56)) * 7; d = d + .28 * w + .10 * szum(P / 1.6, 57) + .55 * np.clip(1 - pek, 0, 1); return B.suma((d, 6), (br + .15 * w, 4))
def pole_wydm_dlon(P): h = pole_wydm(1)(P); return B.suma((h[0], 2), pole_dloni(P))
def _mapa_wydm(k, krok=4., R=140.):
    X = np.arange(-R, R + .1, krok); x, z = np.meshgrid(X, X, indexing='ij'); h = np.maximum(0, wydmy_h(k, x, z)); return dict(x0=-R, z0=-R, krok=krok, nx=len(X), nz=len(X), top=[round(float(v), 1) for v in h.ravel()], strop=[0] * h.size)
def wydmy(s, lod):
    f = pole_wydm(1) if s['k'] == 1 else pole_wydm(2); g, st = bryla(f, (-140, -5, -140), (140, 36, 140), 3.1, lod, None, -3., (1, 1.9, 3.6))
    if s['k'] == 1: g2, s2 = bryla(pole_dloni, (-42, -8, -22), (56, 76, 34), 1.15, lod, None, -4., (1, 1.75, 3)); d, I = g2.out(); g.add(d['p'], d['n'], d['t'], d['w'], d['l'], d['c'], I); st['H'] = s2['H']
    if lod == 0: kola = B.mapa(lambda P: pole_dloni(np.where(np.array([0, 1, 0]) > 0, P + UP * np.maximum(0, wydmy_h(1, P[..., 0], P[..., 2]))[..., None], P)), (-42, -8, -22), (56, 62, 34))['kola'] if s['k'] == 1 else []; st['miejsce'] = dict(kola=kola, siatka=_mapa_wydm(s['k']), grunt=1, jaskinia=[])
    return g, st

def pole_mesy(P):
    """gora stolowa: pionowe sciany w dwoch pietrach, wciecia, u podnoza stozki piargu"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; a = np.arctan2(z / .72, x); r = np.hypot(x, z / .72); n1 = szum(np.stack([np.cos(a) * 2.2, 0 * a, np.sin(a) * 2.2], -1), 31); n2 = szum(np.stack([np.cos(a) * 7, 0 * a, np.sin(a) * 7], -1), 32); n3 = szum(np.stack([np.cos(a) * 19, y / 40., np.sin(a) * 19], -1), 33); W = szum(P / 30., 34)
    R1 = 62 + 11 * n1 + 6 * n2 + 2.2 * n3; R2 = 47 + 11 * n1 + 5 * n2 + 2.6 * n3; d1 = np.maximum(r - R1 + .05 * y, y - 45 - 2.5 * W); d2 = np.maximum(r - R2 + .04 * y, y - 84 - 3 * W - 4 * n1); pi = (y - 21 - 7 * n2 + .62 * (r - R1 + 2)) * .8; pi = np.maximum(pi, r - 104); sk, m = skala(P, np.minimum(d1, d2) * .85, 1.25, .3); return B.suma((sk, m), (pi + .8 * szum(P / 6., 35) + .3 * szum(P / 2.2, 36), 5))
def mesa(s, lod): return bryla(pole_mesy, (-96, -34, -76), (96, 95, 76), 2.3, lod, dict(jaskinia=[]), -30., (1, 1.8, 3.2))
def pole_szczeliny(P):
    """kanion szczelinowy: trzy pletwy rozciete kretymi, waskimi przejsciami, ktorymi mozna przejsc na wylot"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; W = szum(P / 26., 41); r = np.hypot(x / 60., z / 66.); wys = 50 + 7 * W + 9 * np.cos(x * .06) - 30 * np.clip(r - .55, 0, 1) ** 1.4; d = np.maximum((r - 1) * 58 + 4 * szum(P * [1 / 12., 1 / 60., 1 / 12.], 42), (y - wys) * .8)
    fal = 2.2 * np.sin(y * .16 + z * .05) + 1.2 * np.sin(y * .31 + 1); s1 = np.abs(x + 17 - 10 * np.sin(z * .052 + .6) - fal) - np.interp(y, [0, 6, 16, 50, 60], [5.6, 6.4, 4.6, 6.5, 8]); s2 = np.abs(x - 22 - 9 * np.sin(z * .047 + 2.4) + fal) - np.interp(y, [0, 6, 16, 50, 60], [5.2, 6.0, 4.2, 7, 9]); po = np.abs(z - 8 - 5 * np.sin(x * .1) - .6 * fal) - np.interp(y, [0, 8, 24, 26], [5.0, 5.4, 2, -4]); po = np.maximum(po, np.maximum(-19 - x, x - 24)); return skala(P, B.smax(d, -np.minimum(np.minimum(s1, s2), po), 1.5), .75, .22)
def szczelina(s, lod): zs = lambda z: -17 + 10 * math.sin(z * .052 + .6); return bryla(pole_szczeliny, (-70, -30, -74), (70, 74, 74), 2.1, lod, dict(jaskinia=[[round(zs(z), 1), 6, z, 13] for z in (-45, -27, -9, 9, 27, 45)]), -26., (1, 1.8, 3.1))

plaska = lambda u: .96 * min(1, .35 + u * 2.4) if u < .55 else math.sqrt(max(0, 1 - ((u - .55) / .45) ** 2.0))
kula = lambda u: math.sqrt(max(0, 1 - (2 * u - .95) ** 2)) if 0 < u < .97 else .1
ROD = {
 'butla': (lisciaste, 3, [dict(kolumna='kora_s', seed=23, H=37, r=4.1, butla=.42, zasieg=19, korona=.52, rozwidlenie=.56, przewodnik=.70, konary=8, konar_od=.90, wznos=(.45, 1.15), uklon=.25, krety=.34, gie=.7, lean=.03, la=WIATR, obrys=plaska, cele=330, masa=5.0, mas=19, krok=2.3, kill=3.3, trop=.05, nabiegi=6, stopa=.45, guzy=5, kora=(1.0, .90, .80), kafel=('listki',), odstep=2.9, kart=2, lodi=(2, 1, 1), lodk=(1, 1.35, 1.95), lodn=(1, 1.2, 1.7), karta=4.6, plaskie=.55, odcien=(1.2, 1.2, 1.0), zweza=.36)]),
 'iglica': (iglica, 3, [dict(seed=1)]), 'grzyb': (grzyb, 3, [dict(seed=1)]),
 'kolczan': (lisciaste, 3, [dict(kolumna='kora_s', seed=31, H=17, r=1.15, zasieg=8.4, korona=.50, rozwidlenie=.36, przewodnik=.62, konary=7, konar_od=.86, wznos=(.75, 1.2), uklon=.30, krety=.12, gie=.4, lean=.04, la=WIATR, obrys=kula, cele=190, krok=1.6, kill=2.5, trop=.12, nabiegi=5, stopa=.7, guzy=2, kora=(1.25, 1.12, .92), kafel=('rozeta',), odstep=1.9, kart=2, lodi=(2, 1, 1), lodk=(1, 1.35, 1.9), lodn=(1, 1.2, 1.7), karta=3.0, plaskie=.70, odcien=(1.40, 1.36, 1.15), prog=(.10, .22, .4), zweza=.86)]),
 'kaktus': (kaktus, 3, [dict(seed=41, H=21, r=1.45, ram=5)]),
 'palma': (palma, 3, [dict(seed=51, H=20, r=.72, L=8.6, wyg=.14)]),
 'mlode': (lambda s, lod: {'o': opuncja, 'k': ocotillo, 'a': agawa}[s['f']](s, lod), 3, [dict(f='o', seed=71, L=2.6, z=1.25, rk=1.2), dict(f='k', seed=72, H=6.6), dict(f='a', seed=73, n=26, L=2.5, sz=.95, ped=8.5, rk=.7)]),
 'kloda': (kloda, 3, [dict(seed=81, L=19, r=1.35, kora=(1.05, .72, .56)), dict(seed=82, L=11, r=.85, kora=(1.15, .92, .74))]),
 'glaz': (glaz, 3, [dict(seed=5, wym=(4.6, 3.6, 3.7), pl=2.4, h=.55), dict(seed=9, wym=(3.1, 1.5, 2.6), pl=3.2, h=.38), dict(seed=14, wym=(6.6, 2.9, 2.9), pl=2.6, h=.55)]),
 'szalwia': (kepa, 2, [dict(seed=91, H=1.15, L=1.15, n=7, karta=1.65, kafel='szalwia')]),
 'agawa': (agawa, 2, [dict(seed=101, n=20, L=1.35, sz=.52)]),
 'beczka': (beczki, 2, [dict(seed=111, b=((0, 0, .62), (.95, .35, .42), (-.55, .85, .36)))]),
 'wydmuch': (wydmuch, 2, [dict(seed=1, r=5.0, H=1.05)]),
 'trawa': (runo, 2, [dict(seed=121, jak='plask', n=0, r=.85, z=.3, h=1.35, zdzbla=22, w=.055, kafel='zwir')]),
 'drin': (runo, 2, [dict(seed=131, jak='pion', n=5, r=.7, z=2.0, h=.1, sz=.5, kafel='drin')]),
 'kwiat': (runo, 2, [dict(seed=141, jak='glowki', n=8, r=.8, z=.50, h=.55, zdzbla=9, kafel='kwiat')]),
 'zwir': (runo, 1, [dict(seed=151, jak='plask', n=4, r=1.5, z=2.7, kafel='zwir')]),
 'luk': (luk, 3, [dict(seed=1)]), 'swiatynia': (swiatynia, 3, [dict(seed=1)]), 'oaza': (oaza, 3, [dict(seed=1)]), 'wydmy': (wydmy, 3, [dict(k=1), dict(k=2)]), 'mesa': (mesa, 3, [dict(seed=1)]), 'szczelina': (szczelina, 3, [dict(seed=1)]),
}
# rekwizyty calej planety (tools/assets/las/ostance_lib.py): glaz i iglica z warstw piaskowca, ostrza selenitu, grzyb skalny
import ostance_lib as O
_SK = {0: ('kora_b', (1, 1, 1), 13., 62., 0.)}; _SE = {0: ('blady', (1.0, .93, .82), 16., 34., 0.)}
ROD.update(oboulder=(O.ostaniec(O.pole_glazu, _SK, 1.25), 2, [dict(seed=6)]), ocrystal=(O.ostaniec(O.pole_igiel, _SE, 1.45), 2, [dict(seed=23, H=60., r=9.2, n=11)]), opillar=(O.ostaniec(O.pole_slupa, _SK, 1.9), 2, [dict(seed=9, H=95., r=12.)]), omushroom=(O.ostaniec(O.pole_grzyba, _SK, 1.35), 2, [dict(seed=2)]))
PLIK = {'ostance': ['oboulder', 'ocrystal', 'opillar', 'omushroom'], 'olbrzym': ['butla', 'iglica', 'grzyb'], 'srednie': ['kolczan', 'kaktus', 'palma'], 'podszyt': ['mlode', 'kloda', 'glaz', 'szalwia', 'agawa', 'beczka', 'wydmuch', 'trawa', 'drin', 'kwiat', 'zwir'], 'miejsca': ['luk', 'swiatynia', 'oaza', 'wydmy', 'mesa', 'szczelina']}
main('piaskowa', ROD, PLIK)
