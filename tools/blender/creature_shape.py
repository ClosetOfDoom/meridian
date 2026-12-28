"""STUDIO STWORZEŃ – kształt czworonoga: anatomia jako pole odległości (mięśnie i kości = stożki ze stopniowym łączeniem), siatka klatkowa
z pętlami krawędzi wokół stawów rzutowana na to pole, wagi skóry liczone z budowy pętli. Czyste numpy (bez bpy), żeby dało się to szybko sprawdzać.
Gatunek opisuje obiekt Anatomy (tools/blender/species/<gatunek>.py): stawy, mięśnie, stacje przekrojów, łaty nóg, progi wag.
Układ budowy: (x lewa, f przód, z góra), j. gry przy sc=1; eksport zamienia f na -Y Blendera (= +Z w grze)."""
import numpy as np
V = lambda *a: np.array(a, float)
X, F_, Z = V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)
MIR = V(-1, 1, 1)
def cone(p, a, b, r1, r2, flat=None):
    ba = b - a; v = p - a; t = np.clip(v @ ba / max(ba @ ba, 1e-9), 0, 1); q = v - t[:, None] * ba
    if flat is not None:
        ax, k = flat; q = q + ax * ((q @ ax) * (1 / k - 1))[:, None]
    d = np.sqrt((q * q).sum(1)); return d - (r1 + (r2 - r1) * t)
def smin(a, b, k):
    h = np.clip(k - np.abs(a - b), 0, None) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def grad(f, p, e=1e-3):
    g = np.empty_like(p)
    for i in range(3):
        o = np.zeros(3); o[i] = e; g[:, i] = (f(p + o) - f(p - o)) / (2 * e)
    return g
def project(f, p, n=5, mx=.12):
    p = p.copy()
    for _ in range(n):
        d = f(p); g = grad(f, p); s = d[:, None] * g / np.maximum((g * g).sum(1), .05)[:, None]
        l = np.sqrt((s * s).sum(1)); p -= s * np.minimum(1, mx / np.maximum(l, 1e-9))[:, None]
    return p
def cast(f, c, d, r=3., n=60):
    """z punktów c+d*r do środka; pierwsze przecięcie powierzchni"""
    t = np.full(len(c), float(r)); done = np.zeros(len(c), bool)
    for _ in range(n):
        q = f(c + d * t[:, None]); done |= q < 2e-3; t = np.where(done, t, np.maximum(t - np.maximum(q, 2e-3) * .8, .02))
    return c + d * t[:, None]
def ring_dirs(n, tilt):
    th = np.linspace(0, np.pi, n + 1); s, c = np.sin(np.radians(tilt)), np.cos(np.radians(tilt))
    up, side = V(0, -s, c), X
    return np.sin(th)[:, None] * side + np.cos(th)[:, None] * up
class Mesh:
    def __init__(s): s.v, s.f, s.tag, s.w, s.seam = [], [], [], [], []
    def add(s, p, w): s.v.append(np.asarray(p, float)); s.w.append(w); return len(s.v) - 1
    def face(s, *i, tag='body'): s.f.append(tuple(i)); s.tag.append(tag)
def sm(a, b, x): t = np.clip((x - a) / np.where(np.equal(a, b), 1e-9, np.subtract(b, a)), 0, 1); return t * t * (3 - 2 * t)
def loft_leg(M, loop, stations, mid, wfun, f, fall, tag, rc=.75):
    """noga: pętla startowa (indeksy łaty) -> mid pierścieni przejściowych (interpolacja, potem rzut na całe ciało) -> pierścienie na stacjach.
    Kąty punktów przechodzą od układu pętli do równych, więc pętle nie skręcają się na barku i biodrze."""
    n = len(loop); L0 = np.array([M.v[i] for i in loop]); rows = []
    def frame(ax):
        ax = ax / np.linalg.norm(ax); u = X - ax * (X @ ax); u /= np.linalg.norm(u); return u, np.cross(ax, u)
    c0, a0 = stations[0]; u, w = frame(a0); q = L0 - L0.mean(0); ph = np.unwrap(np.arctan2(q @ w, q @ u)); sg = np.sign(ph[-1] - ph[0])
    uni = sg * np.arange(n) * 2 * np.pi / n; uni += (ph - uni).mean()
    for k, (c, ax) in enumerate(stations):
        t = min(1, .5 + k / 4); a = ph * (1 - t) + uni * t; u, w = frame(ax)
        rows.append(cast(f, np.repeat(c[None], n, 0), np.cos(a)[:, None] * u + np.sin(a)[:, None] * w, rc))
    pre = []
    for m in range(1, mid + 1):
        t = m / (mid + 1); P = L0 * (1 - t) + rows[0] * t; o = P - P.mean(0); P = P + o * .12 * np.sin(np.pi * t); pre.append(project(fall, P, 8, .1))
    prev = loop; js = int(np.argmin(rows[1][:, 0] + .35 * rows[1][:, 1]))   # szew: od wewnątrz, z tyłu nogi
    for k, P in enumerate(pre + rows):
        ids = [M.add(p, wfun(p, k)) for p in P]
        for i in range(n): M.face(prev[i], prev[(i + 1) % n], ids[(i + 1) % n], ids[i], tag=tag)
        M.seam.append((prev[js], ids[js])); prev = ids
    M.seam += [(prev[i], prev[(i + 1) % n]) for i in range(n)]; grid_cap(M, prev, 4, 3, wfun, tag)
def grid_cap(M, loop, a, b, wfun, tag, k=99):
    """zamknięcie pętli 2(a+b) siatką a x b czworokątów"""
    L = loop; P = lambda i: M.v[L[i % len(L)]]
    g = [[None] * (b + 1) for _ in range(a + 1)]
    for i in range(a + 1): g[i][0] = L[i]; g[i][b] = L[(2 * a + b - i) % len(L)]
    for j in range(b + 1): g[a][j] = L[a + j]; g[0][j] = L[(-j) % len(L)]
    for i in range(1, a):
        for j in range(1, b):
            s, t = i / a, j / b; e = lambda i, j: M.v[g[i][j]]
            p = ((1 - t) * e(i, 0) + t * e(i, b) + (1 - s) * e(0, j) + s * e(a, j) - ((1 - s) * (1 - t) * e(0, 0) + s * (1 - t) * e(a, 0) + (1 - s) * t * e(0, b) + s * t * e(a, b)))
            g[i][j] = M.add(p, wfun(p, k))
    for i in range(a):
        for j in range(b): M.face(g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1], tag=tag)
def chain_w(p, pts, names, wd):
    """wagi łańcucha kości z położenia punktu wzdłuż łamanej stawów"""
    best = None; s0 = 0
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]; ba = b - a; l = np.linalg.norm(ba); t = (p - a) @ ba / (l * l); tc = np.clip(t, 0 if i else -9, 1 if i < len(pts) - 2 else 9)
        d = np.linalg.norm(p - a - np.clip(t, 0, 1) * ba)
        if best is None or d < best[0]: best = (d, s0 + tc * l)
        s0 += l
    s = best[1]; w = {}; rest = 1.; e = 0
    for i, n in enumerate(names):
        e += np.linalg.norm(pts[i + 1] - pts[i]); q = 1. if i == len(names) - 1 else float(1 - sm(e - wd[i], e + wd[i], s)); w[n] = w.get(n, 0) + rest * q; rest *= 1 - q
    return {k: v for k, v in w.items() if v > 1e-3}
def segd(p, a, b): ba = b - a; t = np.clip((p - a) @ ba / (ba @ ba), 0, 1); return np.linalg.norm(p - a - t * ba)
def compact(M):
    """usuwa punkty bez ścian (wnętrza łat pod nogami)"""
    use = sorted({i for f in M.f for i in f}); re = {a: b for b, a in enumerate(use)}
    M.v = M.v[use]; M.w = [M.w[i] for i in use]; M.f = [tuple(re[i] for i in f) for f in M.f]; M.seam = [(re[a], re[b]) for a, b in M.seam]; return M
def adjacency(n, faces):
    E = set()
    for f in faces:
        for i in range(len(f)): a, b = f[i], f[(i + 1) % len(f)]; E.add((min(a, b), max(a, b)))
    return np.array(sorted(E))
def relax(v, E, f, n=6, k=.45, mid=None):
    """wygładzanie styczne z powrotem na powierzchnię: równe czworokąty bez utraty kształtu"""
    c = np.zeros(len(v)); np.add.at(c, E[:, 0], 1); np.add.at(c, E[:, 1], 1)
    for _ in range(n):
        s = np.zeros_like(v); np.add.at(s, E[:, 0], v[E[:, 1]]); np.add.at(s, E[:, 1], v[E[:, 0]]); d = s / c[:, None] - v
        g = grad(f, v); g /= np.linalg.norm(g, axis=1)[:, None] + 1e-9; d -= g * (d * g).sum(1)[:, None]; v = v + d * k
        if mid is not None: v[mid, 0] = 0
        v = project(f, v, 3)
        if mid is not None: v[mid, 0] = 0
    return v
def quad_parent(horns=False):
    """drzewo kości rodziny czworonogów (wspólne dla wszystkich gatunków; motion/creature.js czyta te nazwy)"""
    P = {'Hips': 'Root', 'Spine1': 'Hips', 'Spine2': 'Spine1', 'Chest': 'Spine2', 'Neck1': 'Chest', 'Neck2': 'Neck1', 'Head': 'Neck2', 'Jaw': 'Head',
         'ManeN': 'Neck2', 'ManeS': 'Chest', 'EarL': 'Head', 'EarR': 'Head', 'Tail1': 'Hips'}
    if horns: P.update({'HornL': 'Head', 'HornR': 'Head'})
    for i in range(2, 7): P['Tail%d' % i] = 'Tail%d' % (i - 1)
    for s in 'LR':
        P.update({'Scapula_' + s: 'Chest', 'UpperArm_' + s: 'Scapula_' + s, 'Forearm_' + s: 'UpperArm_' + s, 'Paw_' + s: 'Forearm_' + s, 'ToeIn_' + s: 'Paw_' + s, 'ToeOut_' + s: 'Paw_' + s,
                  'Thigh_' + s: 'Hips', 'Shin_' + s: 'Thigh_' + s, 'Hock_' + s: 'Shin_' + s, 'ToeHIn_' + s: 'Hock_' + s, 'ToeHOut_' + s: 'Hock_' + s})
    return P
class Anatomy:
    """opis czworonoga. Konstruktor dostaje stawy (JT osi ciała, TAIL, FL, HL) i mięśnie; reszta pól ma wartości domyślne, które gatunek nadpisuje."""
    KS = 1.        # ostrość łączeń; siatka wzorcowa do wypalania map używa mniejszej (wyraźniejsze mięśnie)
    NH = 10        # segmentów na połowie pierścienia tułowia
    TOE = .14      # pół odstępu między dwoma promieniami palców
    CAST = 1.9     # skąd lecą promienie szukające skóry tułowia
    LEGCAST = .75
    HEAD_K = .3    # łączenie głowy z szyją
    MOUTH = (3.42, .5)     # od którego f żuchwa odciska się w podniebieniu, szerokość przejścia
    LEGW = dict(fore=(.26, .2, .1), hind=(.3, .2, .1)); TAILW = (.3, .3, .32, .32, .32, .32); TAIL0 = V(0, -1.6, 3.55)
    TRUNKW = dict(f=(-3, 2.6), sc=(.8, .3, .85, .12, .5), ua=(.95, .36, .8, .2, .6), th=(.97, .45, 1.0, .14, .55, 3.35, 4.0), sh=(.15, .75, .35))
    NECK2 = (.2, .22); SPINE_WD = .42
    RINGW = 99      # od której stacji wagi kręgosłupa idą całym pierścieniem (stroma szyja), a nie z położenia punktu
    EXTRA = {}      # dodatkowe kości odmian: nazwa -> (rodzic, nasada, koniec)
    HORNS = None    # staw rogu lewego (nasada, koniec); prawy lustrzany
    PLANTI = [1, 1, .95, .85, .6, .35, .12]       # pierścienie wokół zgiętego kolana prawie poziome: płaszczyzny nie przecinają się w dole podkolanowym
    def __init__(s, axial, TAIL, FL, HL, SHIFT=0., horns=False, **kw):
        s.SHIFT, s.TAIL, s.FL, s.HL = SHIFT, TAIL, FL, HL; s.JT = dict(axial); s.PARENT = quad_parent(horns); s.V, s.X, s.F_, s.Z, s.sm, s.chain_w, s.cast, s.grad, s.project = V, X, F_, Z, sm, chain_w, cast, grad, project
        for k, v in kw.items(): setattr(s, k, v)
        if horns: a, b = s.HORNS; s.JT.update(HornL=(a, b), HornR=(a * MIR, b * MIR))
        for n, (p, a, b) in s.EXTRA.items():     # kości odmian: dodatki jednego świata (Var*), których skalę na innym świecie gra zeruje; nazwa z _L dostaje lustro
            for q, m in ((n, 1), (n[:-1] + 'R', -1))[:2 if n.endswith('_L') else 1]: s.JT[q] = (a * V(m, 1, 1), b * V(m, 1, 1)); s.PARENT[q] = p
        for i in range(6): s.JT['Tail%d' % (i + 1)] = (TAIL[i], TAIL[i + 1])
        for side, m in (('L', V(1, 1, 1)), ('R', V(-1, 1, 1))):
            f, h = {k: v * m for k, v in FL.items()}, {k: v * m for k, v in HL.items()}; out = V(s.TOE * m[0], 0, 0)
            s.JT.update({'Scapula_' + side: (f['top'], f['sh']), 'UpperArm_' + side: (f['sh'], f['el']), 'Forearm_' + side: (f['el'], f['wr']), 'Paw_' + side: (f['wr'], f['ball']),
                         'ToeIn_' + side: (f['ball'] - out, f['tip'] - out), 'ToeOut_' + side: (f['ball'] + out, f['tip'] + out),
                         'Thigh_' + side: (h['hip'], h['kn']), 'Shin_' + side: (h['kn'], h['hk']), 'Hock_' + side: (h['hk'], h['ball']),
                         'ToeHIn_' + side: (h['ball'] - out, h['tip'] - out), 'ToeHOut_' + side: (h['ball'] + out, h['tip'] + out)})
        s.BONES = ['Root'] + list(s.JT); s.MIR = MIR          # Root: na ziemi pod środkiem
    # ————————————————— pole —————————————————
    def union(s, p, prims, d=None):
        for a, b, r1, r2, fl, k, pair in prims:
            k = k * s.KS; q = cone(p, a, b, r1, r2, fl); d = q if d is None else smin(d, q, k)
            if pair: d = smin(d, cone(p, a * MIR, b * MIR, r1, r2, fl), k)
        return d
    def jaw_sdf(s, p): return s.union(p, s.JAW)
    def body_sdf(s, p, parts=('torso', 'fore', 'hind', 'neck', 'head', 'tail'), carve=True):
        L = dict(torso=s.TORSO, fore=s.FORE, hind=s.HIND, neck=s.NECK, tail=s.TAILP); d = None
        for k in parts:
            if k != 'head': d = s.union(p, L[k], d)
        if 'head' in parts:
            h = s.union(p, s.HEAD)
            d = h if d is None else smin(d, h, s.HEAD_K)
            if carve:
                j = s.jaw_sdf(p); m = np.clip((p[:, 1] - s.MOUTH[0]) / s.MOUTH[1], 0, 1); m = m * m * (3 - 2 * m)   # podniebienie: ślad żuchwy tylko przed stawem
                d = np.where(m > 0, smax(d, -(j - .03) - (1 - m) * .5, .13), d)
                for q in (1, -1):
                    e = np.sqrt(((p - s.EYE[0] * V(q, 1, 1)) ** 2).sum(1)) - s.EYE[1] * 1.02; d = smax(d, -e, .12)
                    d = smin(d, cone(p, s.LID[0] * V(q, 1, 1), s.LID[1] * V(q, 1, 1), s.LID[2], s.LID[3]), .07)
        return d
    # ————————————————— siatka klatkowa (połowa x >= 0) —————————————————
    def spine_w(s, f):
        """wagi wzdłuż kręgosłupa: gładkie przejścia wokół stawów"""
        w = {}; rest = 1.; wd = s.SPINE_WD
        for i, (n, e) in enumerate(s.SPINE):
            q = 1 - sm(e - wd, e + wd, f) if i < len(s.SPINE) - 1 else 1.
            if n == 'Neck2': q = 1 - sm(e - s.NECK2[0], e + s.NECK2[1], f)
            w[n] = rest * q; rest *= 1 - q
        return {k: float(v) for k, v in w.items() if v > 1e-3}
    def tail_w(s, p): return chain_w(p, [s.TAIL0] + s.TAIL, ['Hips'] + ['Tail%d' % k for k in range(1, 7)], s.TAILW)
    def build_half(s):
        M = Mesh(); R = []; NH, ST, FL, HL, TAIL = s.NH, s.ST, s.FL, s.HL, s.TAIL
        ftrunk = lambda p: s.body_sdf(p, ('torso', 'neck'), False); fhead = lambda p: s.body_sdf(p, ('torso', 'neck', 'head'))
        for i, (f, z, tilt) in enumerate(ST):
            D = ring_dirs(NH, tilt); c = np.repeat(V(0, f, z)[None], NH + 1, 0); P = cast(fhead if i >= s.HEAD_FROM - 1 else ftrunk, c, D, s.CAST)
            P[0, 0] = P[-1, 0] = 0; R.append([M.add(p, s.spine_w(p[1] if i < s.RINGW else f)) for p in P])
        def inside(i, j): return any(a <= i < b and c <= j < d for a, b, c, d in (s.FP, s.HP))
        for i in range(len(ST) - 1):
            for j in range(NH):
                if not inside(i, j): M.face(R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j], tag='head' if i >= s.HEAD_FROM else 'torso')
        # nos: zamknięcie połowy pierścienia wachlarzem czworokątów (środek na płaszczyźnie symetrii)
        e = R[-1]; tip = lambda f, z: M.add(V(0, f, z), {'Head': 1.}); c1 = [tip(*q) for q in s.NOSE]
        m = [M.add(V(s.NOSE_M[0], q, z), {'Head': 1.}) for q, z in zip(np.broadcast_to(s.NOSE_M[1], len(s.NOSE_M[2])), s.NOSE_M[2])]      # f: liczba albo lista (trąba opada, więc czoło kapki jest skośne)
        M.face(e[0], e[1], m[0], c1[0], tag='head'); M.face(e[1], e[2], e[3], m[0], tag='head'); M.face(m[0], e[3], e[4], m[1], tag='head'); M.face(m[1], e[4], e[5], m[2], tag='head')
        M.face(m[2], e[5], e[6], m[3], tag='head'); M.face(m[3], e[6], e[7], e[8], tag='head'); M.face(m[3], e[8], e[9], c1[3], tag='head'); M.face(c1[3], e[9], e[10], tag='head')
        for k in range(3): M.face(c1[k], m[k], m[k + 1], c1[k + 1], tag='head')
        # ogon: pierścień 10 -> 5 segmentów na połowie, potem równe pętle
        prev = R[0]; TH = 5; th = np.linspace(0, np.pi, TH + 1); st = []
        for i in range(6):
            for u in ((0, .5) if i else (.12, .55)): st.append((TAIL[i] + (TAIL[i + 1] - TAIL[i]) * u, TAIL[i + 1] - TAIL[i]))
        st.append((TAIL[6] - V(0, -.06, 0), TAIL[6] - TAIL[5])); ft = lambda p: s.body_sdf(p, ('tail', 'torso'), False)
        for k, (c, ax) in enumerate(st):
            ax = ax / np.linalg.norm(ax); up = Z - ax * ax[2]; up /= np.linalg.norm(up); d = np.sin(th)[:, None] * X + np.cos(th)[:, None] * up
            P = cast(ft, np.repeat(c[None], TH + 1, 0), d, .9); P[0, 0] = P[-1, 0] = 0; ids = [M.add(p, s.tail_w(p)) for p in P]
            for j in range(TH):
                if k == 0:
                    a = prev[2 * j:2 * j + 3]; M.face(a[0], ids[j], a[1], tag='tail'); M.face(a[1], ids[j], ids[j + 1], tag='tail'); M.face(a[1], ids[j + 1], a[2], tag='tail')
                else: M.face(prev[j], ids[j], ids[j + 1], prev[j + 1], tag='tail')
            prev = ids
        M.face(prev[0], prev[5], prev[4], prev[1], tag='tail'); M.face(prev[1], prev[4], prev[3], prev[2], tag='tail')
        # nogi
        def loop(P):
            a, b, c, d = P; return [R[i][c] for i in range(a, b)] + [R[b][j] for j in range(c, d)] + [R[i][d] for i in range(b, a, -1)] + [R[a][j] for j in range(d, c, -1)]
        def stations(pts, us):
            out = []
            for i, u in us:
                a, b = pts[i], pts[i + 1]; ax = (b - a) / np.linalg.norm(b - a)
                if u < .16 and i: q = pts[i] - pts[i - 1]; ax = ax + q / np.linalg.norm(q) * (1 - u / .16)
                if u > .84 and i < len(pts) - 2: q = pts[i + 2] - b; ax = ax + q / np.linalg.norm(q) * (1 - (1 - u) / .16)
                out.append((a + (b - a) * u, ax / np.linalg.norm(ax)))
            return out
        fp = [FL['sh'], FL['el'], FL['wr'], FL['ball'], s.FEND]; hp = [HL['hip'], HL['kn'], HL['hk'], HL['ball'], s.HEND]
        fw = lambda p, k: chain_w(p, fp, ['UpperArm_L', 'Forearm_L', 'Paw_L', 'Paw_L'], s.LEGW['fore'])
        hw = lambda p, k: chain_w(p, hp, ['Thigh_L', 'Shin_L', 'Hock_L', 'Hock_L'], s.LEGW['hind'])
        ff = lambda p: s.body_sdf(p, ('fore', ), False); fh = lambda p: s.body_sdf(p, ('hind', ), False)
        fall = lambda p: s.body_sdf(p)       # tylko lewa noga: prawa daleko, nie przeszkadza (pole pary liczy obie)
        def knee(st):
            k = s.PLANTI; n = len(k); return [(c, (lambda v: v / np.linalg.norm(v))(ax * (1 - (k[i] if i < n else 0)) - Z * (k[i] if i < n else 0))) for i, (c, ax) in enumerate(st)]
        loft_leg(M, loop(s.FP), stations(fp, s.FSTAT), 3, fw, ff, fall, 'legF', s.LEGCAST)
        loft_leg(M, loop(s.HP), knee(stations(hp, s.HSTAT)), 3, hw, fh, fall, 'legH', s.LEGCAST)
        M.v = np.array(M.v)
        # wagi barku i biodra: noga przejmuje skórę stopniowo według odległości od osi łopatki, ramienia i uda
        T = s.TRUNKW; sc, ua, tw, sw = T['sc'], T['ua'], T['th'], T['sh']
        for i, p in enumerate(M.v):
            w = dict(M.w[i]); t = 'leg' if any(k.endswith('_L') for k in w) else 'trunk'
            if t == 'trunk' and T['f'][0] < p[1] < T['f'][1] and p[0] > .02 and not any(k.startswith('Tail') for k in w):
                ds, du, dt = segd(p, FL['top'], FL['sh']), segd(p, FL['sh'], FL['el']), segd(p, HL['hip'], HL['kn'])
                ks = sc[0] * float(1 - sm(sc[1], sc[2], ds)) * float(sm(sc[3], sc[4], p[0])); ku = ua[0] * float(1 - sm(ua[1], ua[2], du)) * float(sm(ua[3], ua[4], p[0]))
                kt = tw[0] * float(1 - sm(tw[1], tw[2], dt)) * float(sm(tw[3], tw[4], p[0])) * float(1 - sm(tw[5], tw[6], p[2]))
                ks *= 1 - ku; q = max(0, 1 - ks - ku - kt); w = {k: v * q for k, v in w.items()}
                for k, v in (('Scapula_L', ks), ('UpperArm_L', ku), ('Thigh_L', kt)):
                    if v > 1e-3: w[k] = w.get(k, 0) + v
            elif 'UpperArm_L' in w:
                c = float(1 - sm(sw[0], sw[1], np.linalg.norm(p - FL['sh']))) * sw[2]; w = {k: v * (1 - c) for k, v in w.items()}; w['Scapula_L'] = c
            M.w[i] = w
        return compact(M)
    def jaw_half(s):
        M = Mesh(); f = s.jaw_sdf; prev = None; N = 7
        for i, (y, z) in enumerate(s.JST):
            P = cast(f, np.repeat(V(0, y, z)[None], N + 1, 0), ring_dirs(N, -6), .8); P[0, 0] = P[-1, 0] = 0; w = {'Jaw': 1.}
            ids = [M.add(p, w) for p in P]
            if prev:
                for j in range(N): M.face(prev[j], prev[j + 1], ids[j + 1], ids[j], tag='jaw')
            else: M.face(ids[0], ids[7], ids[6], ids[1], tag='jaw'); M.face(ids[1], ids[6], ids[5], ids[2], tag='jaw'); M.face(ids[2], ids[5], ids[4], ids[3], tag='jaw')
            prev = ids
        M.face(prev[0], prev[1], prev[6], prev[7], tag='jaw'); M.face(prev[1], prev[2], prev[5], prev[6], tag='jaw'); M.face(prev[2], prev[3], prev[4], prev[5], tag='jaw')
        M.v = np.array(M.v); return M
    def surface(s, f, th, z=None):
        """punkt i normalna skóry na przekroju f; th w stopniach od grzbietu"""
        st = s.ST; z = np.interp(f, [a[0] for a in st], [a[1] for a in st]) if z is None else z; a = np.radians(th); F = lambda p: s.body_sdf(p, ('torso', 'neck', 'head', 'hind'), False)
        p = cast(F, V(0, f, z)[None], V(np.sin(a), 0, np.cos(a))[None], s.CAST); n = grad(F, p)[0]; return p[0], n / max(np.linalg.norm(n), 1e-9)
