"""DRAPIEŻNIK NEMEI – kształt: anatomia jako pole odległości (mięśnie i kości = stożki ze stopniowym łączeniem), siatka klatkowa
z pętlami krawędzi wokół stawów rzutowana na to pole, wagi skóry liczone z budowy pętli. Czyste numpy (bez bpy), żeby dało się to szybko sprawdzać.
Układ budowy: (x lewa, f przód, z góra), j. gry przy sc=1; eksport zamienia f na -Y Blendera (= +Z w grze). Kula trafień 4,5 j. wokół (0, 0, 2,86)."""
import numpy as np
V = lambda *a: np.array(a, float)
SHIFT = -.42   # przesunięcie całości wzdłuż f: środek tułowia w środku kuli trafień

# ————————————————————————————— szkielet (układ budowy, przed SHIFT) —————————————————————————————
JT = {
 'Hips': (V(0, -1.95, 3.52), V(0, -1.05, 3.6)), 'Spine1': (V(0, -1.05, 3.6), V(0, -.15, 3.62)), 'Spine2': (V(0, -.15, 3.62), V(0, .75, 3.66)),
 'Chest': (V(0, .75, 3.66), V(0, 1.75, 3.75)), 'Neck1': (V(0, 1.75, 3.75), V(0, 2.4, 4.05)), 'Neck2': (V(0, 2.4, 4.05), V(0, 3.0, 4.38)),
 'Head': (V(0, 3.0, 4.38), V(0, 4.9, 4.35)), 'Jaw': (V(0, 3.32, 4.2), V(0, 4.75, 3.95)),
 'ManeN': (V(0, 2.55, 4.55), V(0, 2.1, 5.1)), 'ManeS': (V(0, 1.4, 4.45), V(0, .8, 4.95)),
 'EarL': (V(.36, 3.12, 4.95), V(.62, 2.9, 5.42)), 'EarR': (V(-.36, 3.12, 4.95), V(-.62, 2.9, 5.42)),
}
TAIL = [V(0, -2.55, 3.55), V(0, -3.15, 3.42), V(0, -3.8, 3.12), V(0, -4.5, 2.78), V(0, -5.2, 2.55), V(0, -5.9, 2.5), V(0, -6.6, 2.62)]
for i in range(6):
    JT['Tail%d' % (i + 1)] = (TAIL[i], TAIL[i + 1])
PARENT = {'Hips': 'Root', 'Spine1': 'Hips', 'Spine2': 'Spine1', 'Chest': 'Spine2', 'Neck1': 'Chest', 'Neck2': 'Neck1', 'Head': 'Neck2', 'Jaw': 'Head',
          'ManeN': 'Neck2', 'ManeS': 'Chest', 'EarL': 'Head', 'EarR': 'Head', 'Tail1': 'Hips'}
for i in range(2, 7):
    PARENT['Tail%d' % i] = 'Tail%d' % (i - 1)
FL = dict(top=V(.42, .98, 4.3), sh=V(.64, 1.72, 2.98), el=V(.74, 1.06, 2.06), wr=V(.68, 1.34, .82), ball=V(.7, 1.62, .24), tip=V(.7, 2.12, .12))
HL = dict(hip=V(.52, -1.95, 3.2), kn=V(.79, -1.22, 2.02), hk=V(.67, -2.36, 1.14), ball=V(.67, -2.02, .24), tip=V(.67, -1.52, .12))
for s, m in (('L', V(1, 1, 1)), ('R', V(-1, 1, 1))):
    f, h = {k: v * m for k, v in FL.items()}, {k: v * m for k, v in HL.items()}
    out = V(.14 * m[0], 0, 0)
    JT.update({'Scapula_' + s: (f['top'], f['sh']), 'UpperArm_' + s: (f['sh'], f['el']), 'Forearm_' + s: (f['el'], f['wr']), 'Paw_' + s: (f['wr'], f['ball']),
               'ToeIn_' + s: (f['ball'] - out, f['tip'] - out), 'ToeOut_' + s: (f['ball'] + out, f['tip'] + out),
               'Thigh_' + s: (h['hip'], h['kn']), 'Shin_' + s: (h['kn'], h['hk']), 'Hock_' + s: (h['hk'], h['ball']),
               'ToeHIn_' + s: (h['ball'] - out, h['tip'] - out), 'ToeHOut_' + s: (h['ball'] + out, h['tip'] + out)})
    PARENT.update({'Scapula_' + s: 'Chest', 'UpperArm_' + s: 'Scapula_' + s, 'Forearm_' + s: 'UpperArm_' + s, 'Paw_' + s: 'Forearm_' + s, 'ToeIn_' + s: 'Paw_' + s, 'ToeOut_' + s: 'Paw_' + s,
                   'Thigh_' + s: 'Hips', 'Shin_' + s: 'Thigh_' + s, 'Hock_' + s: 'Shin_' + s, 'ToeHIn_' + s: 'Hock_' + s, 'ToeHOut_' + s: 'Hock_' + s})
BONES = ['Root'] + list(JT)          # Root: na ziemi pod środkiem

# ————————————————————————————— pole odległości —————————————————————————————
def cone(p, a, b, r1, r2, flat=None):
    ba = b - a; v = p - a; t = np.clip(v @ ba / max(ba @ ba, 1e-9), 0, 1); q = v - t[:, None] * ba
    if flat is not None:
        ax, k = flat; q = q + ax * ((q @ ax) * (1 / k - 1))[:, None]
    d = np.sqrt((q * q).sum(1)); return d - (r1 + (r2 - r1) * t)
def smin(a, b, k):
    h = np.clip(k - np.abs(a - b), 0, None) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
X, F_, Z = V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)
# (a, b, r1, r2, spłaszczenie, k łączenia, para?)
TORSO = [
 (V(0, 1.2, 3.14), V(0, -.35, 3.3), 1.16, .88, (X, .84), .3, 0), (V(0, 1.55, 4.12), V(0, .1, 4.0), .36, .3, None, .35, 0),
 (V(0, -.3, 3.48), V(0, -1.7, 3.5), .74, .66, (X, .88), .35, 0), (V(0, -1.6, 3.52), V(0, -2.45, 3.42), .66, .46, None, .3, 0),
 (V(0, 1.95, 2.8), V(0, .7, 2.32), .55, .34, None, .35, 0),
 (V(.44, 1.0, 4.08), V(.66, 1.62, 3.05), .36, .55, (X, .7), .34, 1),           # łopatka
 (V(.66, .62, 3.35), V(.76, 1.02, 2.3), .42, .32, (X, .72), .16, 1),          # triceps
 (V(.7, 1.62, 3.35), V(.78, 1.4, 2.55), .34, .27, None, .14, 1),              # naramienny
 (V(.3, 2.02, 2.8), V(.62, 1.55, 2.4), .4, .32, None, .2, 1),                 # piersiowy
 (V(.4, .2, 3.95), V(.42, -1.5, 3.95), .22, .24, None, .3, 1),                # prostownik grzbietu
 (V(.42, -1.5, 3.68), V(.6, -2.12, 3.1), .44, .55, (X, .78), .2, 1),          # pośladek
 (V(.5, -1.0, 3.05), V(.7, -1.2, 2.45), .28, .24, None, .3, 1),               # fałd pachwiny
]
FORE = [
 (FL['sh'], FL['el'], .46, .35, None, .16, 1), (V(.76, .92, 2.16), V(.76, .98, 2.02), .2, .16, None, .1, 1),
 (V(.76, 1.12, 2.0), V(.75, 1.2, 1.55), .365, .3, None, .12, 1), (V(.75, 1.2, 1.55), FL['wr'], .3, .2, None, .14, 1),
 (V(.68, 1.22, .92), V(.69, 1.2, .8), .1, .08, None, .08, 1),
 (FL['wr'], V(.7, 1.52, .42), .235, .26, None, .1, 1), (V(.7, 1.48, .27), V(.7, 1.76, .26), .34, .42, (Z, .62), .16, 1),
]
HIND = [
 (V(.54, -1.85, 3.12), V(.79, -1.26, 2.12), .62, .33, (X, .68), .2, 1), (V(.5, -2.36, 3.1), V(.75, -1.72, 1.85), .44, .2, (X, .7), .3, 1),
 (V(.8, -1.1, 2.08), V(.8, -1.12, 1.98), .2, .18, None, .12, 1), (V(.79, -1.28, 2.0), V(.75, -1.75, 1.6), .35, .28, None, .12, 1),
 (V(.75, -1.75, 1.6), HL['hk'], .27, .17, None, .12, 1), (V(.73, -2.02, 1.85), V(.67, -2.48, 1.2), .17, .145, None, .1, 1),
 (HL['hk'], V(.67, -2.12, .42), .195, .215, None, .1, 1), (V(.67, -2.12, .27), V(.67, -1.88, .26), .31, .385, (Z, .64), .16, 1),
]
NECK = [
 (V(0, 1.65, 3.6), V(0, 2.95, 4.34), .94, .64, (X, .84), .35, 0), (V(0, 1.95, 3.0), V(0, 3.05, 4.0), .5, .36, None, .3, 0),
 (V(.36, 3.05, 4.35), V(.52, 1.95, 3.25), .27, .34, None, .2, 1), (V(0, 1.5, 4.2), V(0, 3.05, 4.72), .36, .3, None, .3, 0),
]
HEAD = [
 (V(0, 3.12, 4.6), V(0, 3.75, 4.62), .6, .48, None, .3, 0), (V(0, 3.85, 4.48), V(0, 4.52, 4.33), .46, .36, (X, 1.08), .25, 0),
 (V(0, 3.65, 4.92), V(0, 4.7, 4.62), .17, .1, (X, 1.3), .16, 0),                # grzbiet nosa
 (V(.48, 3.2, 4.3), V(.44, 3.8, 4.2), .42, .3, (X, .8), .16, 1),          # żwacz
 (V(.5, 3.2, 4.62), V(.45, 3.9, 4.42), .2, .13, None, .14, 1),                # łuk jarzmowy
 (V(.46, 3.55, 4.93), V(.2, 4.2, 4.74), .15, .12, None, .12, 1),           # łuk brwiowy, opadający do nosa
 (V(.21, 4.36, 4.24), V(.2, 4.6, 4.2), .26, .215, None, .1, 1), (V(0, 4.76, 4.54), V(0, 4.8, 4.46), .125, .09, (X, 1.35), .05, 0),
]
JAW = [
 (V(.3, 3.36, 4.04), V(.2, 4.4, 3.84), .17, .17, None, .14, 1), (V(0, 3.36, 3.95), V(0, 4.4, 3.76), .26, .22, None, .16, 0), (V(0, 4.44, 3.78), V(0, 4.54, 3.86), .23, .18, None, .1, 0)]
LID = (V(.52, 3.84, 4.77), V(.25, 4.23, 4.63), .085, .07)       # powieka: nachodzi na gałkę po wycięciu oczodołu
TAILP = [(TAIL[i], TAIL[i + 1], .33 * (1 - i / 6) ** .8 + .085, .33 * (1 - (i + 1) / 6) ** .8 + .085, None, .02, 0) for i in range(6)]
EYE = (V(.35, 4.03, 4.59), .15)       # gałka oczna (pół kuli wystaje z oczodołu)
MIR = V(-1, 1, 1)
KS = 1.   # ostrość łączeń; siatka wzorcowa do wypalania map używa mniejszej (wyraźniejsze mięśnie)
def union(p, prims, d=None):
    for a, b, r1, r2, fl, k, pair in prims:
        k = k * KS
        q = cone(p, a, b, r1, r2, fl); d = q if d is None else smin(d, q, k)
        if pair:
            fl2 = fl; d = smin(d, cone(p, a * MIR, b * MIR, r1, r2, fl2), k)
    return d
def jaw_sdf(p): return union(p, JAW)
def body_sdf(p, parts=('torso', 'fore', 'hind', 'neck', 'head', 'tail'), carve=True):
    L = dict(torso=TORSO, fore=FORE, hind=HIND, neck=NECK, tail=TAILP); d = None
    for k in parts:
        if k != 'head': d = union(p, L[k], d)
    if 'head' in parts:
        h = union(p, HEAD)
        d = h if d is None else smin(d, h, .3)
        if carve:
            j = jaw_sdf(p); m = np.clip((p[:, 1] - 3.42) / .5, 0, 1); m = m * m * (3 - 2 * m)   # podniebienie: ślad żuchwy tylko przed stawem
            d = np.where(m > 0, smax(d, -(j - .03) - (1 - m) * .5, .13), d)
            for s in (1, -1):
                e = np.sqrt(((p - EYE[0] * V(s, 1, 1)) ** 2).sum(1)) - EYE[1] * 1.02; d = smax(d, -e, .12)
                d = smin(d, cone(p, LID[0] * V(s, 1, 1), LID[1] * V(s, 1, 1), LID[2], LID[3]), .07)
    return d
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

# ————————————————————————————— siatka klatkowa (połowa x >= 0) —————————————————————————————
NH = 10   # segmentów na połowie pierścienia tułowia
# stacje tułowia: (f, z, promień startowy, pochylenie płaszczyzny w stopniach), od nasady ogona do końca pyska
ST = [(-2.72, 3.5, 8), (-2.45, 3.48, 0), (-2.15, 3.46, 0), (-1.85, 3.45, 0), (-1.52, 3.45, 0), (-1.2, 3.46, 0), (-.88, 3.46, 0), (-.55, 3.45, 0), (-.2, 3.42, 0), (.15, 3.4, 0),
      (.5, 3.36, 0), (.82, 3.33, 0), (1.14, 3.32, 0), (1.46, 3.35, 4), (1.78, 3.45, 12), (2.04, 3.62, 22), (2.3, 3.82, 28), (2.55, 4.0, 28), (2.78, 4.16, 24),
      (3.0, 4.34, 16), (3.18, 4.45, 8), (3.36, 4.52, 2), (3.53, 4.55, 0), (3.69, 4.56, 0), (3.83, 4.56, 0), (3.96, 4.55, 0), (4.09, 4.52, -4), (4.22, 4.48, -7), (4.36, 4.43, -9), (4.5, 4.39, -11), (4.64, 4.36, -12), (4.76, 4.35, -12)]
HEAD_FROM = 19
FP, HP = (10, 14, 6, 9), (1, 5, 6, 9)   # łata nogi przedniej i tylnej: wiersze od–do, kolumny od–do
def ring_dirs(n, tilt):
    th = np.linspace(0, np.pi, n + 1); s, c = np.sin(np.radians(tilt)), np.cos(np.radians(tilt))
    up, side = V(0, -s, c), X
    return np.sin(th)[:, None] * side + np.cos(th)[:, None] * up
class Mesh:
    def __init__(s): s.v, s.f, s.tag, s.w, s.seam = [], [], [], [], []
    def add(s, p, w): s.v.append(np.asarray(p, float)); s.w.append(w); return len(s.v) - 1
    def face(s, *i, tag='body'): s.f.append(tuple(i)); s.tag.append(tag)
def sm(a, b, x): t = np.clip((x - a) / np.where(np.equal(a, b), 1e-9, np.subtract(b, a)), 0, 1); return t * t * (3 - 2 * t)
SPINE = [('Hips', -1.05), ('Spine1', -.15), ('Spine2', .75), ('Chest', 1.8), ('Neck1', 2.42), ('Neck2', 3.02), ('Head', 9)]
def spine_w(f, wd=.42):
    """wagi wzdłuż kręgosłupa: gładkie przejścia wokół stawów"""
    w = {}; rest = 1.
    for i, (n, e) in enumerate(SPINE):
        q = 1 - sm(e - wd, e + wd, f) if i < len(SPINE) - 1 else 1.
        if n == 'Neck2': q = 1 - sm(e - .2, e + .22, f)
        w[n] = rest * q; rest *= 1 - q
    return {k: float(v) for k, v in w.items() if v > 1e-3}
def loft_leg(M, loop, stations, mid, wfun, f, fall, tag):
    """noga: pętla startowa (indeksy łaty) -> mid pierścieni przejściowych (interpolacja, potem rzut na całe ciało) -> pierścienie na stacjach.
    Kąty punktów przechodzą od układu pętli do równych, więc pętle nie skręcają się na barku i biodrze."""
    n = len(loop); L0 = np.array([M.v[i] for i in loop]); rows = []
    def frame(ax):
        ax = ax / np.linalg.norm(ax); u = X - ax * (X @ ax); u /= np.linalg.norm(u); return u, np.cross(ax, u)
    c0, a0 = stations[0]; u, w = frame(a0); q = L0 - L0.mean(0); ph = np.unwrap(np.arctan2(q @ w, q @ u)); sg = np.sign(ph[-1] - ph[0])
    uni = sg * np.arange(n) * 2 * np.pi / n; uni += (ph - uni).mean()
    for k, (c, ax) in enumerate(stations):
        t = min(1, .5 + k / 4); a = ph * (1 - t) + uni * t; u, w = frame(ax)
        rows.append(cast(f, np.repeat(c[None], n, 0), np.cos(a)[:, None] * u + np.sin(a)[:, None] * w, .75))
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
def build_half():
    M = Mesh(); R = []
    ftrunk = lambda p: body_sdf(p, ('torso', 'neck'), False); fhead = lambda p: body_sdf(p, ('torso', 'neck', 'head'))
    for i, (f, z, tilt) in enumerate(ST):
        D = ring_dirs(NH, tilt); c = np.repeat(V(0, f, z)[None], NH + 1, 0); P = cast(fhead if i >= HEAD_FROM - 1 else ftrunk, c, D, 1.9)
        P[0, 0] = P[-1, 0] = 0; R.append([M.add(p, spine_w(p[1])) for p in P])
    def inside(i, j): return any(a <= i < b and c <= j < d for a, b, c, d in (FP, HP))
    for i in range(len(ST) - 1):
        for j in range(NH):
            if not inside(i, j): M.face(R[i][j], R[i][j + 1], R[i + 1][j + 1], R[i + 1][j], tag='head' if i >= HEAD_FROM else 'torso')
    # nos: zamknięcie połowy pierścienia wachlarzem czworokątów (środek na płaszczyźnie symetrii)
    e = R[-1]; tip = lambda f, z: M.add(V(0, f, z), {'Head': 1.}); c1 = [tip(4.96, 4.48), tip(4.97, 4.39), tip(4.95, 4.3), tip(4.87, 4.2)]
    col = [e[0], *c1, e[10]]; m = [M.add(V(.12, 4.9, z), {'Head': 1.}) for z in (4.48, 4.39, 4.3, 4.2)]
    M.face(e[0], e[1], m[0], c1[0], tag='head'); M.face(e[1], e[2], e[3], m[0], tag='head'); M.face(m[0], e[3], e[4], m[1], tag='head'); M.face(m[1], e[4], e[5], m[2], tag='head')
    M.face(m[2], e[5], e[6], m[3], tag='head'); M.face(m[3], e[6], e[7], e[8], tag='head'); M.face(m[3], e[8], e[9], c1[3], tag='head'); M.face(c1[3], e[9], e[10], tag='head')
    for k in range(3): M.face(c1[k], m[k], m[k + 1], c1[k + 1], tag='head')
    # ogon: pierścień 10 -> 5 segmentów na połowie, potem równe pętle
    prev = R[0]; TH = 5; th = np.linspace(0, np.pi, TH + 1); st = []
    for i in range(6):
        for u in ((0, .5) if i else (.12, .55)): st.append((TAIL[i] + (TAIL[i + 1] - TAIL[i]) * u, TAIL[i + 1] - TAIL[i]))
    st.append((TAIL[6] - V(0, -.06, 0), TAIL[6] - TAIL[5])); ft = lambda p: body_sdf(p, ('tail', 'torso'), False)
    tw = lambda p: chain_w(p, [V(0, -1.6, 3.55)] + TAIL, ['Hips'] + ['Tail%d' % k for k in range(1, 7)], [.3, .3, .32, .32, .32, .32])
    for k, (c, ax) in enumerate(st):
        ax = ax / np.linalg.norm(ax); up = Z - ax * ax[2]; up /= np.linalg.norm(up); d = np.sin(th)[:, None] * X + np.cos(th)[:, None] * up
        P = cast(ft, np.repeat(c[None], TH + 1, 0), d, .9); P[0, 0] = P[-1, 0] = 0; ids = [M.add(p, tw(p)) for p in P]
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
    fp = [FL['sh'], FL['el'], FL['wr'], FL['ball'], V(.7, 1.98, .2)]; hp = [HL['hip'], HL['kn'], HL['hk'], HL['ball'], V(.67, -1.66, .2)]
    fw = lambda p, k: chain_w(p, fp, ['UpperArm_L', 'Forearm_L', 'Paw_L', 'Paw_L'], [.26, .2, .1])
    hw = lambda p, k: chain_w(p, hp, ['Thigh_L', 'Shin_L', 'Hock_L', 'Hock_L'], [.3, .2, .1])
    ff = lambda p: body_sdf(p, ('fore', ), False); fh = lambda p: body_sdf(p, ('hind', ), False)
    # tylko lewa noga: prawa daleko, nie przeszkadza (pole pary liczy obie)
    fall = lambda p: body_sdf(p)
    def knee(st):   # pierścienie wokół zgiętego kolana prawie poziome: płaszczyzny nie przecinają się w dole podkolanowym
        k = [1, 1, .95, .85, .6, .35, .12]; return [(c, (lambda v: v / np.linalg.norm(v))(ax * (1 - (k[i] if i < 7 else 0)) - Z * (k[i] if i < 7 else 0))) for i, (c, ax) in enumerate(st)]
    loft_leg(M, loop(FP), stations(fp, [(1, .2), (1, .4), (1, .6), (1, .8), (1, .94), (2, .08), (2, .45), (2, .85), (3, .35), (3, .72), (3, 1.05)]), 3, fw, ff, fall, 'legF')
    loft_leg(M, loop(HP), knee(stations(hp, [(0, .78), (0, .92), (1, .05), (1, .2), (1, .4), (1, .6), (1, .8), (1, .95), (2, .1), (2, .4), (2, .72), (3, .02), (3, .5), (3, .95)])), 3, hw, fh, fall, 'legH')
    M.v = np.array(M.v)
    # wagi barku i biodra: noga przejmuje skórę stopniowo według odległości od osi łopatki, ramienia i uda
    def seg(p, a, b): ba = b - a; t = np.clip((p - a) @ ba / (ba @ ba), 0, 1); return np.linalg.norm(p - a - t * ba)
    for i, p in enumerate(M.v):
        w = dict(M.w[i]); t = 'leg' if any(k.endswith('_L') for k in w) else 'trunk'
        if t == 'trunk' and -3 < p[1] < 2.6 and p[0] > .02 and not any(k.startswith('Tail') for k in w):
            ds, du, dt = seg(p, FL['top'], FL['sh']), seg(p, FL['sh'], FL['el']), seg(p, HL['hip'], HL['kn'])
            ks = .8 * float(1 - sm(.3, .85, ds)) * float(sm(.12, .5, p[0])); ku = .95 * float(1 - sm(.36, .8, du)) * float(sm(.2, .6, p[0]))
            kt = .97 * float(1 - sm(.45, 1.0, dt)) * float(sm(.14, .55, p[0])) * float(1 - sm(3.35, 4.0, p[2]))
            ks *= 1 - ku; q = max(0, 1 - ks - ku - kt); w = {k: v * q for k, v in w.items()}
            for k, v in (('Scapula_L', ks), ('UpperArm_L', ku), ('Thigh_L', kt)):
                if v > 1e-3: w[k] = w.get(k, 0) + v
        elif 'UpperArm_L' in w:
            c = float(1 - sm(.15, .75, np.linalg.norm(p - FL['sh']))) * .35; w = {k: v * (1 - c) for k, v in w.items()}; w['Scapula_L'] = c
        M.w[i] = w
    return compact(M)
def jaw_half():
    M = Mesh(); f = jaw_sdf; prev = None; N = 7; st = [(3.18, 4.0), (3.34, 3.98), (3.5, 3.96), (3.68, 3.94), (3.87, 3.92), (4.06, 3.89), (4.23, 3.87), (4.38, 3.86), (4.51, 3.86), (4.61, 3.87)]
    for i, (y, z) in enumerate(st):
        P = cast(f, np.repeat(V(0, y, z)[None], N + 1, 0), ring_dirs(N, -6), .8); P[0, 0] = P[-1, 0] = 0; w = {'Jaw': 1.}
        ids = [M.add(p, w) for p in P]
        if prev:
            for j in range(N): M.face(prev[j], prev[j + 1], ids[j + 1], ids[j], tag='jaw')
        else: M.face(ids[0], ids[7], ids[6], ids[1], tag='jaw'); M.face(ids[1], ids[6], ids[5], ids[2], tag='jaw'); M.face(ids[2], ids[5], ids[4], ids[3], tag='jaw')
        prev = ids
    M.face(prev[0], prev[1], prev[6], prev[7], tag='jaw'); M.face(prev[1], prev[2], prev[5], prev[6], tag='jaw'); M.face(prev[2], prev[3], prev[4], prev[5], tag='jaw')
    M.v = np.array(M.v); return M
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
