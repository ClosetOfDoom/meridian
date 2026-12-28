# VELIN, swiat mgiel i bazaltu: skrzypy drzewiaste, smocze drzewa, cyprysy zgiete wiatrem, paprocie drzewiaste, wrzosy, torfowce, slupy bazaltu, nacieki goracych zrodel
# oraz trzy miejsca z pol odleglosci: organy bazaltowe z grota morska, stara latarnia portu, tarasy goracych zrodel.
# blender -b --factory-startup --python tools/assets/las/velin_rosliny.py -- --out KATALOG [--blend plik.blend --atlas kolor.png] [--only skrzyp,organy]
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from iglaste_lib import *
from velin_kafle import KAFLE
import bryly_lib as B
ustaw(KAFLE)
szum = B.szum
WIATR = 0.6   # kierunek, w ktory wiatr od morza polozyl drzewa (radiany w ukladzie modelu)

def paprotnik(s, lod):
    """paproc drzewiasta: wloknisty pien i pioropusz lisci, pod nim suche, zwisajace"""
    g = G(); H = s['H']; sd = s['seed']; n = (9, 6, 4)[lod]; t = np.linspace(0, 1, n); P = np.stack([.05 * H * np.sin(t * 2.2 + sd) * t, -.6 + (H + .6) * t, .04 * H * np.sin(t * 1.7 + sd * 2) * t], 1); tube(g, P, s['r'] * (1.35 - .45 * t + .08 * np.sin(t * 40)), (10, 7, 5)[lod], 'kora_s', col=(.62, .50, .42), ao=lerp(.7, 1, t)); c = gen(sd)
    frondset(g, P[-1], (s['n'], s['n'] * 2 // 3, s['n'] // 2)[lod], s['L'], .85, 'paproc', s['szer'] * (1, 1.25, 1.6)[lod], 1.9, (1, 1.02, .92), .5, .45, c, (5, 3, 2)[lod], rows=2 if lod == 0 else 1)
    if lod < 2: frondset(g, P[-1] - UP * .5, (6, 4)[lod], s['L'] * .8, -.35, 'paproc', s['szer'] * .8, 1.5, (1.25, .80, .50), .4, .3, c, (4, 2)[lod], rows=1)
    return g, dict(H=round(H + s['L'] * .45, 1), r=round(s['r'] * 1.2, 2), korona=round(H * .7, 1), zasieg=round(s['L'], 1), cokol=round(s['r'] * 1.5, 2))

def kepa(s, lod):
    """krzew z kart stojacych (woskownica) albo z kart ukosnych (wrzos): brzeg nizszy od srodka"""
    g = G(); c = gen(s['seed']); H = s['H']; n = (s['n'], max(4, s['n'] * 2 // 3), max(3, s['n'] // 2))[lod]
    for i in range(n):
        a = i * 2.399963 + c.uniform(-.3, .3); q = math.sqrt((i + .4) / n); p = hor(a) * s['L'] * q; h = H * (1 - .55 * q * q); ton = np.array(s.get('odcien', (1, 1, 1))) * c.uniform(.88, 1.1); ph = c.random()
        if s.get('stoj'): z = h * c.uniform(.9, 1.15); X = hor(a + 1.57 + c.uniform(-.6, .6)); Y = nrm(UP + hor(a) * .45 * q); karta(g, p * .55 + Y * z * .46, X, Y, z * (1, 1.2, 1.5)[lod], z, s['kafel'], lambda V: nrm(UP * .8 + V - p * .3), ton * lerp(.75, 1.05, 1 - q), .35, ph, 2, .05, .35, c.random() < .5)
        else: n_ = nrm(UP * .9 + hor(a) * q * 1.1); X, Y = basis(n_, c.uniform(0, 6.28)); z = s['karta'] * c.uniform(.85, 1.15) * (1, 1.22, 1.6)[lod]; karta(g, p + UP * h * .78, X, Y, z, z, s['kafel'], lambda V: nrm(UP + .5 * n_), ton * lerp(1.08, .72, q), .12, ph, 2 if lod else 1, .30, .25, c.random() < .5)
    if lod < 2 and s.get('stoj') is None and H > .8:
        for i in range((7, 3)[lod]): a = i * 2.4; tube(g, np.array([hor(a) * .1 - UP * .2, hor(a) * s['L'] * .35 + UP * H * .4, hor(a) * s['L'] * .6 + UP * H * .65]), [.10, .07, .03], 4, 'kora_s', col=(.6, .52, .46))
    return g, dict(H=round(H * 1.1, 1), r=s.get('rk', .4), korona=round(H * .25, 1), zasieg=round(s['L'] + s.get('karta', 0) * .4, 1), cokol=.5)

def kloda(s, lod):
    """pien wyrzucony przez sztorm: bielony sola, wyszlifowany, z kikutami korzeni"""
    sd = s['seed']; g = G(); L, r = s['L'], s['r']; n = (18, 8, 4)[lod]; t = np.linspace(0, 1, n); P = np.stack([lerp(-L / 2, L / 2, t), r * .55 + .10 * r * np.sin(t * 5 + sd), .35 * r * np.sin(t * 3.2 + sd)], 1); sides = (12, 8, 5)[lod]; R = lerp(r * 1.15, r * .55, t) * (1 + .05 * np.sin(t * 21 + sd)); K = np.array(s['kora']); tube(g, P, R, sides, 'kora_s', col=K, ao=lerp(.8, 1, t))
    for k in (0, n - 1):
        d = nrm(P[k] - P[1 if k == 0 else k - 1]); X, Y = basis(d, 0); a = np.linspace(0, 2 * np.pi, sides + 1)[:-1]; V = np.concatenate([P[k] + (X * np.cos(a)[:, None] + Y * np.sin(a)[:, None]) * R[k] * .99, [P[k] - d * r * .2]]); C = np.ones((sides + 1, 4)); C[:, 3] = 0; C[-1, :3] = .5; I = [[j, (j + 1) % sides, sides] for j in range(sides)]; I = I if np.dot(np.cross(V[1] - V[0], V[-1] - V[0]), d) > 0 else [q[::-1] for q in I]; g.add(V, d, tile('sloje', np.append(.5 + .46 * np.cos(a), .5), np.append(.5 + .46 * np.sin(a), .5)), (0, 0), (0, 0), C, I)
    for k in range((13, 7, 0)[lod]):   # korzenie po jednej stronie, kikuty galezi po drugiej
        c = gen(sd, 13, k); korz = k % 3 < 2; j = 0 if korz else int(c.uniform(.4, .9) * (n - 1)); a = k * 2.4; d = nrm(np.array([-.55 if korz else .5, abs(math.cos(a)) * 1.1 - .1, math.sin(a)])); l = c.uniform(1.0, 2.6) * r * (1.2 if korz else .8); m = np.linspace(0, 1, 4)[:, None]; tube(g, P[j] + d * (r * .4 + l * m) + UP * (.4 * l * m ** 2 * c.uniform(-.5, .8)), lerp(.26 * r, .04 * r, m[:, 0]), 5, 'kora_s', col=K * .95)
    return g, dict(H=round(r * 1.7, 1), r=round(r, 2), L=L, zasieg=round(L / 2, 1), korona=0, cokol=round(r, 2))

def slupki(s, lod):
    """grupa szesciobocznych slupow bazaltu o roznej wysokosci, wierzcholki plaskie, lekko pochylone"""
    g = G(); c = gen(s['seed']); r = s['rs']; k0 = (.97, .93, .88)[lod]; W = []
    for i in range(-4, 5):
        for j in range(-4, 5):
            x = r * 1.74 * (i + j * .5); z = r * 1.508 * j; q = math.hypot(x, z) / s['L']
            if q > 1 or c.random() < s.get('braki', .12): continue
            W.append((x, z, s['H'] * (1 - .72 * q ** 1.5) * c.uniform(.62, 1.05)))
    for x, z, h in W:
        a = np.arange(7) * math.pi / 3 + math.pi / 6; ring = np.stack([np.cos(a), 0 * a, np.sin(a)], 1); pr = r * 1.0 * k0; th = c.uniform(-.06, .06); tz = c.uniform(-.06, .06); top = lambda R: np.stack([x + ring[:, 0] * R, h + ring[:, 0] * R * th + ring[:, 2] * R * tz, z + ring[:, 2] * R], 1); u0 = c.uniform(0, .8); v0 = c.random(); kol = np.array([1, 1, 1.03]) * c.uniform(.82, 1.12)
        for e in range(6):   # sciany plaskie, wlasne normalne
            nn = ring[e] + ring[e + 1]; T1 = top(pr); dol = np.array([[x + ring[f, 0] * pr, -1.6, z + ring[f, 2] * pr] for f in (e, e + 1)]); V = np.stack([dol[0], dol[1], T1[e] - UP * .10 * r, T1[e + 1] - UP * .10 * r]); C = np.zeros((4, 4)); C[:, :3] = kol * np.array([[.45], [.45], [1], [1]]); g.add(V, nn, tile('kora_b', np.array([u0, u0 + .16, u0, u0 + .16]), np.array([v0, v0, v0 + (h + 1.6) / 42, v0 + (h + 1.6) / 42])), (0, 0), (0, 0), C, [[0, 2, 3], [0, 3, 1]])
            if lod < 2: T2 = top(pr * .90); C = np.zeros((4, 4)); C[:, :3] = kol * 1.18; g.add(np.stack([T1[e] - UP * .10 * r, T1[e + 1] - UP * .10 * r, T2[e], T2[e + 1]]), nrm(nn) + UP, tile('kora_b', np.array([u0, u0 + .16, u0, u0 + .16]), np.array([v0, v0, v0 + .01, v0 + .01])), (0, 0), (0, 0), C, [[0, 2, 3], [0, 3, 1]])
        T2 = top(pr * (.90 if lod < 2 else 1)); C = np.zeros((7, 4)); C[:, :3] = kol * 1.08; V = np.concatenate([T2[:6], T2[:6].mean(0, keepdims=True)]); g.add(V, UP, tile('kora_b', .5 + .25 * np.append(ring[:6, 0], 0), v0 + .02 * np.append(ring[:6, 2], 0)), (0, 0), (0, 0), C, [[6, (f + 1) % 6, f] for f in range(6)])
    R = max(math.hypot(x, z) for x, z, h in W) + r * .7; return g, dict(H=round(max(h for *_, h in W), 1), r=round(R, 2), zasieg=round(R + .5, 1), korona=0, cokol=round(R, 2))

def otoczak(s, lod):
    g = G(); w = s['wym']; dodaj_kamien(g, s['seed'], lod, w, s['kol'], kaf=s.get('kaf', 'kora_b'), plaszcz=s.get('pl', 60))
    for k, (x, z, q, h) in enumerate(s.get('obok', ())): dodaj_kamien(g, s['seed'] + 20 + k, min(2, lod + 1), (w[0] * q, w[1] * h, w[2] * q), s['kol'], kaf=s.get('kaf', 'kora_b'), plaszcz=s.get('pl', 60), przes=(x, 0, z))
    r = max([max(w[0], w[2]) * .92] + [math.hypot(x, z) + w[0] * q * .8 for x, z, q, h in s.get('obok', ())]); return g, dict(H=round(w[1] * 1.2, 1), r=round(r, 2), zasieg=round(r + .6, 1), korona=0, cokol=round(r, 2))

def runo(s, lod):
    """runo z kart: plasko, ukosnie albo pionowo; `sw` = swiecenie w nocy"""
    g = G(); c = gen(s['seed']); n = (s['n'], max(2, s['n'] // 2))[lod]
    if s.get('zdzbla'): zdzbla(g, (s['zdzbla'], s['zdzbla'] // 3)[lod], s['h'], s.get('w', .07) * (1, 1.9)[lod], c, s['r'], (3, 2)[lod], .7, (1, 1, 1))
    for i in range(n):
        a = i * 2.399963 + c.uniform(-.4, .4); p = hor(a) * s['r'] * math.sqrt((i + .3) / n); z = s['z'] * c.uniform(.8, 1.2) * (1, 1.25)[lod]; col = np.array(s.get('odcien', (1, 1, 1))) * c.uniform(.9, 1.1)
        if s['jak'] == 'pion': X = hor(a + 1.57 + c.uniform(-.5, .5)); Y = nrm(UP + hor(a) * .22); karta(g, p + Y * z * .46, X, Y, z * s.get('sz', 1), z, s['kafel'], lambda V: nrm(UP + .3 * (V - p)), col, .25, c.random(), 2, .05, .4, c.random() < .5)
        elif s['jak'] == 'glowki': h = s['h'] * c.uniform(.7, 1.15); e = p + hor(c.uniform(0, 6.28)) * h * .15 + UP * h; lodyga(g, p - UP * .1, e, .018, (.7, .8, .6), c.random()); k = len(g.d['l']); glowka(g, e, nrm(UP + hor(a) * .5), z, s['kafel'], col, c.random()); g.d['l'][k] = g.d['l'][k] * [1, 0] + [0, s.get('sw', 0)]
        else: n_ = nrm(UP + (hor(a) * c.uniform(.2, .6) if s['jak'] == 'skos' else 0 * UP)); X, Y = basis(n_, c.uniform(0, 6.28)); h = s.get('h', .5) * c.uniform(.5, 1) if s['jak'] == 'skos' else .05 + .03 * i; karta(g, p + UP * h, X, Y, z, z, s['kafel'], lambda V: UP + 0 * V, col, .1 if s['jak'] == 'skos' else 0, c.random(), 1 if lod == 0 and s['jak'] == 'skos' else 2, .18 if s['jak'] == 'skos' else .03, .15 if s['jak'] == 'skos' else 0, c.random() < .5)
    return g, dict(H=round(s.get('h', .3) * 1.1 + (s['z'] if s['jak'] == 'pion' else 0), 1), r=.2, zasieg=round(s['r'] + s['z'] * .5, 1), korona=0)

# ------------------------------------------------------------------------------------------------- MIEJSCA
# 0 bazalt, 1 mur portowy, 2 osad zrodel, 3 woda/tafla (blady), 4 zloto lampy, 5 mlody osad ochrowy
MAT = {0: ('kora_b', (1, 1, 1.04), 9., 40., 0.), 1: ('cegly', (1.05, 1.03, 1), 9., 7., 0.), 2: ('osad', (.95, .95, .95), 14., 30., 0.), 3: ('blady', (.42, .95, 1.05), 9., 9., .22), 4: ('zloto', (1.2, 1.1, .9), 6., 6., .9), 5: ('osad', (1.0, .80, .58), 12., 22., 0.)}
def miejsce(f, lo, hi, h, lod, extra=None):
    g = G(); V, N, t = B.siatka_pola(g, f, lo, hi, (h, h * 1.75, h * 3)[lod], MAT); st = dict(H=round(float(V[:, 1].max()), 1), r=1., zasieg=round(float(np.hypot(V[:, 0], V[:, 2]).max()), 1), korona=0, cokol=1.)
    if lod == 0: st['miejsce'] = dict(B.mapa(f, lo, hi), **(extra or {}))
    return g, st

def heks(x, z, r):
    """komorka plastra szesciokatow o promieniu wpisanym r: (dx, dz do srodka, i, j)"""
    a = np.array([2 * r, 0]); q = z / (r * math.sqrt(3)); j0 = np.round(q); best = None
    for dj in (-1, 0, 1):
        j = j0 + dj; i = np.round(x / (2 * r) - .5 * (j % 2)); cx = 2 * r * (i + .5 * (j % 2)); cz = j * r * math.sqrt(3); d = (x - cx) ** 2 + (z - cz) ** 2
        if best is None: best = [d, cx, cz, i, j]
        else: m = d < best[0]; best = [np.where(m, u, v) for u, v in zip((d, cx, cz, i, j), best)]
    return x - best[1], z - best[2], best[3], best[4], best[1], best[2]
def heksd(dx, dz, r):   # odleglosc do scianek szesciokata (ujemna w srodku)
    k = np.stack([np.abs(dx), np.abs(dx * .5 + dz * .8660254), np.abs(dx * .5 - dz * .8660254)]); return k.max(0) - r

def pole_organow(P):
    """wzgorze ze slupow bazaltu: schody z plastrow z przodu, sciana organow z tylu, sklepiona grota na wylot"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; R = 2.9; ug = 5 * np.sin(z * .035) ; dx, dz, i, j, cx, cz = heks(x + .9 * np.sin(y * .07), z + .6 * np.cos(y * .06), R); I, J = i.astype(np.int64), j.astype(np.int64); h1 = B._h(I, J, 0 * I, 5); h2 = B._h(I, J, 0 * I, 9)
    r = np.hypot(cx / 54, (cz + 6) / 46); W = szum(np.stack([cx / 22, 0 * cx, cz / 22], -1), 6); front = smooth(4, 44, cz)   # przod schodzi stopniami do gruntu
    wys = (50 + 7 * W + 5 * (h1 - .5)) * (1 - front) + (3 + 13 * h1 * h1 + 4 * W) * front; wys = np.where(r > 1 + .10 * W, np.where(h2 > .72, 2 + 9 * h1 * np.maximum(0, 1.35 - r) * 2.4, -9), wys * np.clip(1.25 - .45 * r * r, .4, 1))
    luz = heksd(dx, dz, R - .13); d = np.minimum(np.maximum(luz, (y - wys) * .8), (y - wys + 2.4) * .8)   # szczeliny miedzy slupami plytkie, bez niewidocznych scian w glebi
    osx = 6 * np.sin((z + 40) * .045) - 2; t = np.hypot((x - osx) / 1.0, (y - 4) * np.where(y > 4, .56, 1)) - (11.0 + 1.5 * np.sin(z * .09)); t = np.maximum(t, -(z + 58)); str_ = 2.4 * (h1 - .5)   # sklepienie urwane slupami na roznych wysokosciach
    t = np.maximum(t, y - 22 - str_ * 1.6); d = np.maximum(d, -t); return d, 0 * d
def pole_latarni(P):
    """stara latarnia: ośmioboczna wieza na bazaltowym cokole, schody dookola, pekniety plaszcz, laterna ze zlota soczewka, resztki mola i luk bramy"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; W = szum(P / 13., 31); w2 = szum(P / 2.6, 32); dx, dz, i, j, cx, cz = heks(x, z, 2.7); I, J = i.astype(np.int64), j.astype(np.int64); h1 = B._h(I, J, 0 * I, 15); r = np.hypot(cx, cz); wys = np.where(r < 19, 8.5, np.where(r < 34, (11 - r * .29) + 3 * (h1 - .5), np.where((h1 > .7) & (r < 46), 3 * h1, -9))); baz = np.maximum(heksd(dx, dz, 2.6), (y - wys) * .85)
    def osmio(R, y0, y1, px=0, pz=0): return B.slup(P, px, pz, R, y1, 8, .39, y0)
    tz = np.clip((y - 8) / 62, 0, 1); a = np.arctan2(z, x); X = np.abs((a + .39 + math.pi / 8) % (math.pi / 4) - math.pi / 8); ro = np.hypot(x, z) * np.cos(X); Rw = 10.6 - 4.6 * tz ** .8; wieza = np.maximum(np.maximum(ro - Rw, y - 72), 4 - y); gz = .35 * smooth(.8, .97, np.cos(y * 2 * math.pi / 15.5)); wieza = wieza - gz
    wnetrze = np.maximum(ro - (Rw - 2.6), np.maximum(y - 70, -9 - y)); drzwi = np.maximum(np.abs(x) - 4.2, np.maximum(y - 12.5 + .24 * x * x, -z)); baz = np.maximum(baz, -np.minimum(wnetrze, drzwi));   # wejscie sklepionym korytarzem na poziomie gruntu
    okna = 1e3 + 0 * x
    for k in range(7): aa = k * 1.25 + .4; oy = 22 + k * 7; ux = x * math.cos(aa) + z * math.sin(aa); vx = -x * math.sin(aa) + z * math.cos(aa); okna = np.minimum(okna, np.maximum(np.abs(vx) - 1.1, np.maximum(np.abs(y - oy) - 2.2, -ux)))
    wylom = B.elipsoida(P, (9, 50, -6), (8, 12, 8)) + 1.6 * W + .7 * w2; wieza = np.maximum(wieza, -np.minimum(np.minimum(wnetrze, drzwi), np.minimum(okna, wylom)))   # wieza peknieta u gory, otwarta drzwiami
    gal = np.maximum(np.maximum(ro - 9.4, y - 73.6), 71 - y); bal = np.maximum(np.abs(ro - 9.0) - .35, np.maximum(y - 76.6, 73 - y)); bal = np.maximum(bal, -(np.maximum(np.abs((a * 16 / math.pi) % 1 - .5) * 1.7 - .55, np.maximum(74.2 - y, y - 75.9)))); lat = np.maximum(np.abs(ro - 4.6) - .4, np.maximum(y - 85, 73 - y)); lat = np.maximum(lat, -np.maximum(X * 4.6 - 1.35, np.maximum(75 - y, y - 83))); dach = np.maximum(ro - (6.4 - .62 * np.maximum(0, y - 85)), np.maximum(84.6 - y, y - 95)); dach = np.minimum(dach, B.kapsula(P, (0, 94, 0), (0, 99, 0), .5, .25)); lampa = B.elipsoida(P, (0, 79, 0), (2.5, 3.4, 2.5))
    sch = 1e3 + 0 * x   # schody po obu stronach wejscia, na wierzch cokolu
    for sx in (-1, 1):
        for k in range(8): sch = np.minimum(sch, B.pudlo(P, (sx * 8.6, (k + 1) * 1.06 - 8, 38 - 2.3 * k), (3.2, 8, 2.0)))
    ang = (a - 1.9) % (2 * math.pi); mur = np.maximum(np.abs(np.hypot(x, z) - 40) - 1.5, y - (7.5 + 3.5 * W + 2.5 * np.sin(ang * 3))); mur = np.maximum(mur, -(np.abs(x) - 6.5 + np.where(z < 0, 99, 0))); mur = np.maximum(mur, 2.6 - ang * 1.0 + 0 * mur - 99 * (ang > 0))
    brama = np.minimum(B.pudlo(P, (-8.2, 6, 41), (2.0, 13, 2.2)), B.pudlo(P, (8.2, 5, 41), (2.0, 12, 2.2))); luk = np.maximum(np.maximum(np.abs(np.hypot(x, (y - 14.5)) - 8.3) - 1.5, np.abs(z - 41) - 1.9), np.maximum(14 - y, x - 3.5)); brama = np.minimum(brama, luk)
    kr = .10 * w2 + .20 * np.maximum(0, W); m1 = np.minimum(np.minimum(np.minimum(wieza, gal), np.minimum(bal, lat)), np.minimum(np.minimum(sch, mur), brama)) + kr
    return B.suma((baz, 0), (m1, 1), (dach + .05 * w2, 0), (lampa, 4))
MISY = []
def _misy():
    c = gen(77)
    for p in range(7):   # siedem poziomow: im nizej, tym szerszy luk mis ku przodowi (+z)
        y = 34 - p * 5.0; R = 7 + p * 6.6; n = 2 + p * 2
        for k in range(n): a = math.pi / 2 + ((k + .5) / n - .5) * (2.2 + .12 * p) + c.uniform(-.06, .06); MISY.append((math.cos(a) * R, y + c.uniform(-.7, .7), math.sin(a) * R - 22, c.uniform(4.6, 6.6) + .35 * p))
_misy()
def pole_tarasow(P):
    """tarasy goracych zrodel: stos polokraglych mis z krzemionki, turkusowa woda, na szczycie stozek gejzeru, z tylu komin pary"""
    x, y, z = P[..., 0], P[..., 1], P[..., 2]; W = szum(P / 15., 41); w2 = szum(P / 3.1, 42); r = np.hypot(x * .92, z + 22); al = np.where(z < -22, 1.7, 1.0); zb = 36 - .72 * r * al + 3.0 * W; cialo = np.maximum((y - zb) * .8, r * al - 52); d = np.minimum(cialo, 1e3); woda = 1e3 + 0 * x
    for mx, my, mz, mr in MISY:
        q = np.hypot(x - mx, z - mz); ring = q - mr * (1 + .06 * np.sin(np.arctan2(z - mz, x - mx) * 5 + mx)); misa = np.maximum(ring - .16 * (y - my) + .25 * np.sin(y * 3.1) * .4, np.maximum(y - my, my - 9 - y)); d = B.smin(d, misa, 1.0); d = np.maximum(d, -np.maximum(ring + .75, np.maximum(my - 1.5 - y, y - my - 6))); woda = np.minimum(woda, np.maximum(ring + .55, np.abs(y - my + 1.0) - .35))
    st = B.smax(B.kapsula(P, (0, 30, -26), (0, 47, -27), 9, 3.4), -B.kapsula(P, (0, 38, -27), (0, 60, -27), 1.6, 2.4), .8) + .35 * np.sin(y * 2.2 + 2 * W); d = B.smin(d, st, 3); d = d + .10 * w2 + .12 * np.sin(y * 5 + 3 * W); return B.suma((d, np.where(szum(P / 9., 44) + .5 * W > .28, 5, 2)), (woda, 3))
def organy(s, lod): return miejsce(pole_organow, (-66, -12, -62), (66, 66, 62), 1.6, lod, dict(jaskinia=[[-3, 8, -10, 24], [4, 7, 14, 17], [3, 7, -36, 17]]))
def latarnia(s, lod): return miejsce(pole_latarni, (-49, -12, -49), (49, 101, 49), 1.15, lod, dict(jaskinia=[[0, 4, 0, 10], [0, 4, 27, 5]], lampa=[0, 79, 0]))
def tarasy(s, lod): return miejsce(pole_tarasow, (-60, -12, -64), (60, 58, 42), 1.35, lod, dict(jaskinia=[], gejzer=[0, 47, -27], para=[[round(a, 1), round(b, 1), round(c, 1)] for a, b, c, _ in MISY[::3]]))

plaska = lambda u: .96 * min(1, .35 + u * 2.4) if u < .55 else math.sqrt(max(0, 1 - ((u - .55) / .45) ** 2.0))
SK = dict(kafel=('skrzyp',), kora=(.62, .80, .70), nabiegi=6, stopa=.7, guzy=0, gesciej=.55, dol=.10, gora=.95, opad=.50, profil=.70, zgiecie=.16, bok=99, braki=.02)
CY = dict(kolumna='kora_s', kafel=('cyprys',), krety=.24, uklon=.35, nabiegi=7, stopa=1.2, guzy=7, lodi=(3, 2, 1), lodk=(1, 1.35, 1.95), lodn=(1, 1.22, 1.75), kart=3, trop=.02)
ROD = {
 'skrzyp': (iglaste, 3, [dict(SK, seed=11, H=66, r=1.9, zasieg=11.5, korona=.16, okolek=3.3, ile=11, szer=.36, lean=.03), dict(SK, seed=12, H=30, r=.85, zasieg=7.0, korona=.10, okolek=2.2, ile=9, szer=.40, lean=.05)]),
 'smok': (lisciaste, 3, [dict(kolumna='kora_s', seed=23, H=44, r=3.3, zasieg=27, korona=.60, rozwidlenie=.40, przewodnik=.74, konary=9, konar_od=.86, wznos=(.80, 1.25), uklon=.45, krety=.14, gie=.9, lean=.05, la=WIATR, obrys=plaska, cele=560, masa=6.6, mas=40, krok=2.5, kill=3.3, trop=.10, nabiegi=8, stopa=.8, guzy=5, kora=(1.12, 1.05, .98), kafel=('rozeta',), odstep=2.7, kart=2, lodi=(2, 2, 1), lodk=(1, 1.3, 1.8), lodn=(1, 1.2, 1.7), karta=5.2, plaskie=.75, odcien=(1, 1, 1), zweza=.85)]),
 'cyprys': (lisciaste, 3, [dict(CY, seed=37, H=38, r=2.7, zasieg=21, korona=.42, rozwidlenie=.34, przewodnik=.80, konary=8, konar_od=.70, wznos=(.35, .95), gie=2.2, lean=.42, la=WIATR, obrys=plaska, cele=520, masa=6.4, mas=30, krok=2.5, kill=3.3, kora=(1, .95, .90), odstep=2.7, karta=5.2, plaskie=.62, odcien=(1, 1, .95), zweza=.8),
   dict(CY, seed=38, H=21, r=1.1, zasieg=10.5, korona=.38, rozwidlenie=.30, przewodnik=.82, konary=6, konar_od=.70, wznos=(.35, .95), gie=1.4, lean=.46, la=WIATR, obrys=plaska, cele=170, masa=3.8, mas=15, krok=1.8, kill=2.4, kora=(1.05, 1, .95), odstep=1.7, karta=3.3, plaskie=.60, odcien=(1.08, 1.06, .92), prog=(.10, .24, .45), zweza=.74)]),
 'paproc': (paprotnik, 3, [dict(seed=51, H=13, r=.62, n=17, L=8.2, szer=2.9)]),
 'mlode': (lambda s, lod: iglaste(s, lod) if 'okolek' in s else kepa(s, lod), 3, [dict(seed=71, H=1.9, L=3.0, n=15, karta=2.5, kafel='wrzos', rk=1.0), dict(SK, seed=72, H=9.5, r=.26, zasieg=2.9, korona=.05, okolek=1.05, ile=7, szer=.46, lean=.05), dict(seed=73, H=4.2, L=2.6, n=8, stoj=1, kafel='krzak', rk=.8)]),
 'kloda': (kloda, 3, [dict(seed=81, L=26, r=1.5, kora=(1.35, 1.32, 1.28)), dict(seed=82, L=15, r=.85, kora=(1.42, 1.38, 1.32))]),
 'glaz': (lambda s, lod: slupki(s, lod) if 'rs' in s else otoczak(s, lod), 3, [dict(seed=5, rs=.95, L=3.9, H=8.6), dict(seed=9, wym=(2.6, 1.9, 2.3), kol=(1.05, 1.05, 1.08), obok=((3.0, 1.0, .55, .6), (-2.2, 2.0, .42, .5))), dict(seed=14, wym=(3.4, 3.0, 3.2), kol=(.95, .95, .95), kaf='osad', pl=40, obok=((3.4, .8, .6, .55), (-2.8, 2.2, .7, .4), (.6, -3.4, .5, .7)))]),
 'wrzos': (kepa, 2, [dict(seed=91, H=.95, L=1.25, n=7, karta=1.7, kafel='wrzos'), dict(seed=92, H=.80, L=1.15, n=7, karta=1.6, kafel='wrzosiec')]),
 'slupek': (slupki, 2, [dict(seed=101, rs=.50, L=1.5, H=1.7, braki=.2)]),
 'torf': (runo, 2, [dict(seed=111, jak='skos', n=6, r=1.0, z=1.5, h=.30, kafel='torf')]),
 'trawa': (runo, 2, [dict(seed=121, jak='skos', n=0, r=.95, z=.3, h=1.45, zdzbla=22, w=.06, kafel='torf')]),
 'welnianka': (runo, 2, [dict(seed=131, jak='pion', n=5, r=.8, z=1.75, h=.1, sz=.5, zdzbla=0, kafel='welnianka')]),
 'kwiat': (runo, 2, [dict(seed=141, jak='glowki', n=7, r=.8, z=.42, h=.85, sw=.55, zdzbla=9, kafel='dzwonek')]),
 'zwir': (runo, 1, [dict(seed=151, jak='plask', n=4, r=1.4, z=2.5, kafel='zwir')]),
 'organy': (organy, 3, [dict(seed=1)]), 'latarnia': (latarnia, 3, [dict(seed=1)]), 'tarasy': (tarasy, 3, [dict(seed=1)]),
}
PLIK = {'olbrzym': ['skrzyp', 'smok', 'cyprys'], 'srednie': ['paproc'], 'podszyt': ['mlode', 'kloda', 'glaz', 'wrzos', 'slupek', 'torf', 'trawa', 'welnianka', 'kwiat', 'zwir'], 'miejsca': ['organy', 'latarnia', 'tarasy']}
main('velin', ROD, PLIK)
