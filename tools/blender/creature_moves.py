"""STUDIO STWORZEŃ – klipy czworonogów: pozy z kluczy (parametry ciała + cele stóp), analityczna kinematyka odwrotna nóg, zapis kości co klatkę (30 kl./s).
Układ Blendera: X lewa, Y tył, Z góra. Znaki w parametrach: pochylenie + = pysk w górę, skręt + = w lewo, przechył + = na lewy bok.
Chody mają fazę 0..1 na CYCLE[klip] jednostek drogi (przy sc=1); w grze fazę napędza przebyta droga, więc stopa podporowa nie ślizga się przy żadnej prędkości.
Kit(S, GUARD, k) daje gatunkowi wspólny repertuar póz (zapowiedź, odskok, uniki, ciosy, utrata równowagi, śmierć...) zapisany dla postawy REF drapieżnika Nemei
i przeliczany na postawę GUARD, wielkość k i temperament (gain) gatunku. Chody i zachowania, które go wyróżniają, gatunek pisze sam."""
import math
import numpy as np
from types import SimpleNamespace
from creature_shape import V, X, sm
FPS = 30; DEG = math.pi / 180
def RX(a): c, s = math.cos(a * DEG), math.sin(a * DEG); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def RY(a): c, s = math.cos(a * DEG), math.sin(a * DEG); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def RZ(a): c, s = math.cos(a * DEG), math.sin(a * DEG); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
def rot(p=0, y=0, r=0): return RZ(y) @ RX(-p) @ RY(r)
def unit(v): return v / max(np.linalg.norm(v), 1e-9)
def frame(d, n): d = unit(d); n = unit(n - d * (n @ d)); return np.stack([d, n, np.cross(d, n)], 1)
FEET = ('FL', 'FR', 'HL', 'HR')
CHAIN = {'FL': ('Scapula_L', 'UpperArm_L', 'Forearm_L', 'Paw_L', 'ToeIn_L', 'ToeOut_L'), 'HL': (None, 'Thigh_L', 'Shin_L', 'Hock_L', 'ToeHIn_L', 'ToeHOut_L')}
for a in ('F', 'H'): CHAIN[a + 'R'] = tuple(n and n[:-1] + 'R' for n in CHAIN[a + 'L'])
# parametry pozy; stopy: przesunięcie (x, f, z) od spoczynku, uniesienie pięty, zgięcie palców, skręt, przywiązanie do tułowia
BASE = dict(hx=0, hf=0, hz=0, hp=0, hy=0, hr=0, sp=0, sy=0, sr=0, np=0, ny=0, nr=0, dp=0, dy=0, dr=0, jw=0, mn=0, ea=0, tp=0, tc=0, ty=0, tw=0, tph=0, sc=0)
for k in FEET: BASE.update({k + i: 0 for i in ('x', 'f', 'z', 'p', 't', 'y', 'a')})
# ————————————————— interpolacja kluczy —————————————————
def pchip(t, y, x):
    """gładko przez klucze, bez przestrzeleń"""
    t, y = np.array(t, float), np.array(y, float); h = np.diff(t); d = np.diff(y) / h; m = np.zeros(len(t))
    for i in range(1, len(t) - 1):
        if d[i - 1] * d[i] > 0: a, b = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]; m[i] = (a + b) / (a / d[i - 1] + b / d[i])
    i = int(np.clip(np.searchsorted(t, x) - 1, 0, len(h) - 1)); u = np.clip((x - t[i]) / h[i], 0, 1)
    return y[i] * (1 + 2 * u) * (1 - u) ** 2 + h[i] * m[i] * u * (1 - u) ** 2 + y[i + 1] * u * u * (3 - 2 * u) + h[i] * m[i + 1] * u * u * (u - 1)
ss = lambda a, b, x: float(sm(a, b, x)); sin = lambda x: math.sin(2 * math.pi * x); cos = lambda x: math.cos(2 * math.pi * x)
# postawa bojowa repertuaru (drapieżnik Nemei): głowa poniżej kłębu, łapy rozstawione, jedna przednia wysunięta
REF = dict(hz=-.16, hp=-1, np=-15, dp=-5, tp=-4, tc=1.5, FLf=.3, FRf=-.18, HLf=-.38, HRf=.22, FLx=.02, FRx=.04, HLx=.04, HRx=.06, HLp=5, ea=.1, mn=.12)
LIN = {'hx', 'hf', 'hz'} | {k + i for k in FEET for i in 'xfz'}
def mirror(fn):
    """lustrzane odbicie pozy: strony stóp zamienione, skręty i przechyły odwrócone"""
    sw = {'L': 'R', 'R': 'L'}; neg = {'hx', 'hy', 'hr', 'sy', 'sr', 'ny', 'nr', 'dy', 'dr', 'ty', 'tw'}
    return lambda t: {(n[0] + sw[n[1]] + n[2:] if n[:2] in FEET else n): (-v if n in neg else v) for n, v in fn(t).items()}
def foot(ph, duty, A, lift, bias=0, off=40, hi=62, td=-5, th=1.15):
    """stopa w fazie ph: podpór (droga A), oderwanie z obrotem off, przeniesienie z uniesieniem lift; td: ustawienie stopy przy dotknięciu ziemi"""
    ph %= 1
    if ph < duty: u = ph / duty; r = ss(.55, 1.05, u); return dict(f=bias + A * (.5 - u), z=0, p=off * r + td * (1 - ss(0, .18, u)), t=0)
    u = (ph - duty) / (1 - duty); k = -(1 - duty) / duty * A * .55; h = (2 * u ** 3 - 3 * u ** 2 + 1) * -A / 2 + (u ** 3 - 2 * u * u + u) * k + (3 * u * u - 2 * u ** 3) * A / 2 + (u ** 3 - u * u) * k
    pt = pchip([0, .22, .6, 1], [off, hi, hi * .45, td], u); return dict(f=bias + h, z=lift * math.sin(math.pi * u ** .8) ** th, p=pt, t=pchip([0, .2, .6, .88, 1], [0, hi * .85, hi * .6, -10, 0], u))
def gait(ph, off, duty, A, lift, **kw):
    q = {}
    for k in FEET:
        i = 0 if k[0] == 'F' else 1; r = foot(ph - off[k], duty[i], A[i], lift[i], kw.get('bias', (0, 0))[i], *kw.get('pitch', ((40, 62), (34, 50)))[i])
        for a, v in r.items(): q[k + a] = v
    return q
def Kit(S, GUARD=None, k=1., gain=None, CYCLE=None, WALK=None, FLOOR=.235, LIE=(0, 0), SHUT=0):
    """zestaw ruchów gatunku: solve(poza) -> kości; fit(klucz) -> klucz repertuaru przeliczony na postawę, wielkość i temperament gatunku; SHUT: o ile stopni domknąć żuchwę wymodelowaną z uchylonym pyskiem"""
    GUARD = {**{f + a: 0 for f in FEET for a in 'xf'}, **GUARD} if GUARD else REF; gain = gain or {}; same = GUARD is REF and k == 1 and not gain; CYCLE = CYCLE or dict(walk=4.6, stalk=4.6, trot=6.0, prowl=6.0, run=10.4); WALK = WALK or dict(HL=0, FL=.24, HR=.5, FR=.74); CLAMP = {}
    B = lambda p: (np.asarray(p, float) + [0, S.SHIFT, 0]) * [1, -1, 1]
    REST = {n: B(h) for n, (h, t) in S.JT.items()}; END = {n: B(t) for n, (h, t) in S.JT.items()}; REST['Root'] = np.zeros(3)
    BALL = {k: (REST[CHAIN[k][4]] + REST[CHAIN[k][5]]) / 2 for k in FEET}; EXTRA = [n for n in S.JT if n.startswith('Horn')]
    def fit(q): return q if same else {n: GUARD.get(n, 0) + (v - REF.get(n, 0)) * (k if n in LIN else 1) * gain.get(n, 1) for n, v in q.items()}
    def solve(q, who=''):
        """parametry -> (delta obrotu każdej kości w osiach szkieletu, przesunięcie Hips)"""
        q = {**BASE, **q}; D, P, L = {'Root': np.eye(3)}, {'Root': np.zeros(3)}, {}
        def put(n, l=None, world=None):
            p = S.PARENT[n]; D[n] = D[p] @ l if world is None else world; L[n] = D[p].T @ D[n]; P[n] = P[p] + D[p] @ (REST[n] - REST[p])
            if n == 'Hips': P[n] = P[n] + np.array([q['hx'], -q['hf'], q['hz']])
        put('Hips', rot(q['hp'], q['hy'], q['hr']))
        for n, k in (('Spine1', .3), ('Spine2', .36), ('Chest', .34)): put(n, rot(q['sp'] * k, q['sy'] * k, q['sr'] * k))
        for n, k in (('Neck1', .52), ('Neck2', .48)): put(n, rot(q['np'] * k, q['ny'] * k, q['nr'] * k))
        put('Head', world=rot(q['dp'], q['dy'], q['dr'])); put('Jaw', rot(SHUT - q['jw'] if SHUT else -q['jw'])); put('ManeN', rot(-28 * q['mn'])); put('ManeS', rot(-24 * q['mn']))
        for s, m in (('L', 1), ('R', -1)): put('Ear' + s, rot(-34 * q['ea'], 0, 12 * m * q['ea']))
        for i in range(6): put('Tail%d' % (i + 1), rot(-q['tc'] * (.6 + .25 * i) - (q['tp'] if i == 0 else 0), (q['ty'] if i < 2 else q['ty'] * .7) + q['tw'] * (.5 + .22 * i) * math.sin(2 * math.pi * q['tph'] - i * .75)))
        for k in FEET:
            sc, up, lo, ft, t1, t2 = CHAIN[k]; m = 1 if k[1] == 'L' else -1; off = np.array([q[k + 'x'] * m, -q[k + 'f'], q[k + 'z']]); a = q[k + 'a']
            g = BALL[k] + off; Rb = rot(q['hp'], q['hy'], q['hr']); at = P['Hips'] + Rb @ (g - REST['Hips']); ball = g * (1 - a) + at * a
            yaw = RZ(q[k + 'y'] * m); Df = yaw @ RX(q[k + 'p']); Dt = yaw @ RX(q[k + 't'])
            if a: Df, Dt = Rb @ Df if a > .5 else Df, Rb @ Dt if a > .5 else Dt
            body = S.PARENT[up] if not sc else 'Chest'
            if sc:     # łopatka idzie za stopą
                sh = P['Chest'] + D['Chest'] @ (REST[up] - REST['Chest']); dv = D['Chest'].T @ (ball - sh) - (BALL[k] - REST[up]); put(sc, rot(np.clip(-dv[1] * 13, -20, 24) + q['sc'], 0, 0)); body = sc
            root = P[body] + D[body] @ (REST[up] - REST[body]); tgt = ball + Df @ (REST[ft] - BALL[k]); la, lb = np.linalg.norm(REST[lo] - REST[up]), np.linalg.norm(REST[ft] - REST[lo])
            d = tgt - root; l = np.linalg.norm(d); mx = (la + lb) * .992
            if l > mx:
                if l - mx > CLAMP.get(who, (0, ''))[0]: CLAMP[who] = (l - mx, k)
                d *= mx / l; l = mx
            l = max(l, abs(la - lb) + .25); u = unit(d); r0 = unit(REST[ft] - REST[up]); pole = REST[lo] - REST[up]; pole = unit(pole - r0 * (pole @ r0)); tb = 'Chest' if sc else 'Hips'
            # biegun łokcia/kolana w układzie tułowia, przeniesiony na bieżący kierunek nogi
            c = np.cross(r0, u_ := D[tb].T @ u); w = np.eye(3); s_, c_ = np.linalg.norm(c), r0 @ u_
            if s_ > 1e-6: x = c / s_; Kx = np.array([[0, -x[2], x[1]], [x[2], 0, -x[0]], [-x[1], x[0], 0]]); w = np.eye(3) + s_ * Kx + (1 - c_) * Kx @ Kx
            pole = D[tb] @ w @ pole; x = (la * la - lb * lb + l * l) / (2 * l); e = root + u * x + pole * math.sqrt(max(la * la - x * x, 0)); n0 = np.cross(REST[ft] - REST[up], REST[lo] - REST[up]); n1 = np.cross(u, pole); n0 = n0 if n0 @ n0 > 1e-9 else S.X
            put(up, world=frame(e - root, n1) @ frame(REST[lo] - REST[up], n0).T); put(lo, world=frame(root + u * l - e, n1) @ frame(REST[ft] - REST[lo], n0).T); put(ft, world=Df); put(t1, world=Dt); put(t2, world=Dt)
        return L, np.array([q['hx'], -q['hf'], q['hz']]), P, D
    def keyed(keys, own=False):
        """[(t 0..1, {parametry})] -> funkcja pozy; parametr nieobecny w kluczu nie jest tam kluczowany (interpoluje między sąsiednimi)"""
        tr = {}
        for t, k_ in keys:
            for n, v in (k_ if own else fit(k_)).items(): tr.setdefault(n, []).append((t, v))
        for n, v in tr.items():
            if v[0][0] > 0: v.insert(0, (0, GUARD.get(n, 0)))
            if v[-1][0] < 1: v.append((1, v[-1][1]))
        return lambda x: {**GUARD, **{n: pchip([a for a, _ in v], [b for _, b in v], x) for n, v in tr.items()}}
    def walk(ph, low=0, L=CYCLE['walk']):
        du = .62; q = gait(ph, WALK, (du, du), (L * du, L * du), (.42, .36), bias=(.1, -.06)); a = 1 + .5 * low; b = ph - .24
        q.update(hz=-.24 - .055 * cos(2 * (ph - .3)) - .62 * low, hp=-1.2 + 1.1 * sin(2 * ph) - 1 * low, hy=4.2 * cos(ph - .02) * a, hr=-3.2 * sin(ph - .05), hx=.07 * sin(ph - .05), sp=1.2 * cos(2 * ph) - 1 * low, sy=-6.5 * cos(ph - .1) * a, sr=5.5 * sin(ph - .12), np=-19 - 2.2 * cos(2 * b) - 12 * low, ny=2.4 * cos(ph - .1), dp=-5 + 1.5 * cos(2 * b) - 1 * low, dy=.6 * cos(ph), dr=0,
                 tp=-6 - 4 * low, tc=2.2, tw=5.5, tph=ph, ea=.1 + .5 * low, mn=.1 + .35 * low, jw=2 + 4 * low, sc=0); return q
    def trot(ph):
        du = .42; L = CYCLE['trot']; q = gait(ph, dict(HL=0, FR=.02, HR=.5, FL=.52), (du, du), (L * du, L * du), (.62, .55), bias=(.12, -.05))
        q.update(hz=-.2 + .13 * cos(2 * (ph - .46)), hp=-.6 + 1.6 * sin(2 * (ph - .1)), hy=3.4 * cos(ph), hr=-2.2 * sin(ph), sp=1 + 2 * cos(2 * (ph - .4)), sy=-6 * cos(ph - .06), sr=3.6 * sin(ph), np=-12 - 3 * cos(2 * (ph - .4)), ny=2.4 * cos(ph), dp=-4 + 1.6 * cos(2 * (ph - .3)), tp=1, tc=3, tw=4.5, tph=ph, ea=.25, mn=.2, jw=5); return q
    def run(ph):
        """cwał: tylne -> wyciągnięty lot -> przednie -> zebrany lot; grzbiet zgina się i prostuje, łopatki sięgają daleko"""
        L = CYCLE['run']; du = (.215, .235); q = gait(ph, dict(HR=0, HL=.09, FR=.44, FL=.55), du, (L * du[0], L * du[1]), (.95, .85), bias=(.08, .12), pitch=((52, 88), (46, 70)))
        x = cos(ph - .36)          # +1 wyciągnięty, -1 zebrany
        q.update(hz=-.36 + .18 * cos(2 * (ph - .4)) - .05 * x, hf=-.12 * x, hp=-1 + 7 * cos(ph - .16), sp=-2 + 15 * x, np=-7 - 9 * cos(ph - .2), dp=-4 + 3.5 * cos(ph - .3), hr=1.6 * sin(ph), hy=1.5, sy=-2, sr=-1.6 * sin(ph), tp=12 - 9 * cos(ph - .3), tc=2 + 3 * cos(ph - .55), tw=2.5, tph=ph, ea=.8, mn=.3, jw=11 + 4 * cos(ph - .45), sc=5 * x); return q
    def turn(ph, s):
        """obrót w miejscu: 80 stopni na cykl, stopy przestawiane po łuku wokół środka"""
        TH, du, q = 80, .64, {}
        for k, o in WALK.items():
            u = (ph - o) % 1; c = .5 - u / du if u < du else -.5 + ss(0, 1, (u - du) / (1 - du)); z = 0 if u < du else math.sin(math.pi * (u - du) / (1 - du)); m = 1 if k[1] == 'L' else -1; g = BALL[k] + [GUARD[k + 'x'] * m, -GUARD[k + 'f'] * .5, 0]; r = RZ(s * TH * du * c) @ g - BALL[k]
            q.update({k + 'x': r[0] * m, k + 'f': -r[1], k + 'z': .42 * z, k + 'p': 45 * z, k + 't': 30 * z, k + 'y': m * s * TH * du * c * .8})
        q.update(hz=-.34 + .04 * cos(2 * ph), hp=-1, hy=s * 3 * sin(ph), hr=s * 2.5, sy=s * (15 + 3 * sin(ph)), sr=s * 2, np=-16, ny=s * 20, dp=-5, dy=s * 34, dr=s * 4, tp=-4, tc=2, ty=-s * 5, tw=4, tph=ph, ea=.2, mn=.2); return q
    # ————————————————— spoczynek i zachowania —————————————————
    def idle(t):
        b = sin(2 * t - .1); return {**GUARD, **fit({'hz': REF['hz'] + .022 * b - .02 * sin(t), 'hx': .06 * sin(t), 'hr': 1.3 * sin(t), 'sr': -1.1 * sin(t), 'sp': .9 * b, 'np': -15 - 1.4 * sin(2 * t - .22), 'ny': 3 * sin(t + .2), 'dp': -5 + 1.2 * sin(2 * t - .3), 'dy': 4 * sin(t + .15), 'tw': 6.5, 'tph': t, 'ea': .1 + .45 * math.exp(-((t - .62) / .03) ** 2), 'jw': 2.5 + 1.8 * b})}
    def look(t):
        """węszenie przy ziemi, potem głowa w górę i rozejrzenie się"""
        k = keyed([(0, dict(jw=2, ny=0, dy=0, nr=0, dr=0, sp=0, hp=-1, np=-15, dp=-5, hz=-.16)), (.12, dict(np=-52, dp=-38, sp=-5, hz=-.3)), (.2, dict(np=-56, dp=-42, ny=9, dy=12)), (.3, dict(np=-54, dp=-40, ny=-10, dy=-14, hz=-.32, sp=-6)), (.38, dict(np=-50, dp=-34, ny=-6, dy=-8, hz=-.28)), (.48, dict(np=8, dp=6, ny=0, dy=4, sp=3, hz=-.06, ea=0)),
                   (.57, dict(np=9, dp=4, ny=26, dy=48, sy=5, nr=3, dr=5)), (.68, dict(np=8, dp=3, ny=26, dy=50, sy=5, dr=6)), (.79, dict(np=6, dp=4, ny=-24, dy=-46, sy=-5, dr=-5)), (.9, dict(np=4, dp=2, ny=-23, dy=-44, sy=-4, dr=-4)), (1, dict(np=-15, dp=-5, ny=0, dy=0, sy=0, nr=0, dr=0, sp=0, hz=-.16, ea=.1))])(t)
        n = math.exp(-((t - .25) / .11) ** 4); k['dp'] += 2.4 * n * sin(t * 16); k['jw'] += 2.5 * n * (.5 + .5 * sin(t * 16)); k.update(tw=6.5, tph=t); return k
    wind_ = keyed([(0, dict(hz=-.16, hf=0, hp=-1, sp=0, np=-15, dp=-5, jw=3, mn=.15, ea=.1, tp=-4, tc=1.5, sc=0)), (.28, dict(hz=-.72, hf=-.28, hp=2, sp=-5, np=-22, dp=-4, jw=10, mn=.8, ea=.8, tp=8, tc=5)), (.62, dict(hz=-1.2, hf=-.52, hp=3, sp=-5, np=-20, dp=-3, jw=17, mn=1.1, ea=1, tp=14, tc=6, FLf=.55, FRf=.22, HLf=.05, HRf=.42)), (.86, dict(hz=-1.32, hf=-.66, hp=4, sp=-7, np=-17, dp=-2, jw=20, mn=1.2, HLp=16, HRp=16)), (1, dict(hz=-1.32, hf=-.72, hp=5, sp=-8, np=-14, dp=0, jw=24, mn=1.2, ea=1, tp=12, tc=4, HLp=22, HRp=22, FLf=.55, FRf=.22, HLf=.05, HRf=.42))])
    def wind(t):      # przysiad z napięciem; zad drży tuż przed skokiem, ogon bije na boki
        q = wind_(t); w = ss(.45, .7, t) * (1 - ss(.9, 1, t)); q['hr'] = 3.2 * w * sin(t * 6); q['hx'] = .07 * w * sin(t * 6); q['hy'] = -2 * w * sin(t * 6); q['tw'] = 5 + 9 * t; q['tph'] = t * 2.2; return q
    LEAP0 = dict(hz=-1.32, hf=-.72, hp=5, sp=-8, np=-14, dp=0, jw=24, mn=1.2, ea=1, tp=12, tc=4, HLp=22, HRp=22, FLf=.55, FRf=.22, HLf=.05, HRf=.42)
    LEAPM = dict(hz=-.1, hf=.35, hp=11, sp=14, np=4, dp=2, jw=40, FLf=1.45, FRf=1.2, FLz=1.55, FRz=1.3, FLp=30, FRp=34, FLt=-15, FRt=-15, HLf=-1.75, HRf=-1.6, HLz=.35, HRz=.3, HLp=72, HRp=68, HLt=60, HRt=60, tp=2, tc=-3, FLx=.1, FRx=.1)
    leap = keyed([(0, {**LEAP0, 'FLz': 0, 'FRz': 0, 'FLp': 0, 'FRp': 0, 'HLz': 0, 'HRz': 0, 'HLt': 0, 'HRt': 0, 'FLt': 0, 'FRt': 0, 'FLx': .02, 'FRx': .04}), (.22, dict(hz=-.74, hf=-.12, hp=13, sp=0, FLz=.7, FRz=.5, FLf=.8, FRf=.6, HLp=50, HRp=50, HLf=-.45, HRf=-.2)), (.46, LEAPM), (.78, dict(hz=-.06, hf=.3, hp=-3, sp=2, np=-6, dp=-12, jw=44, FLf=1.62, FRf=1.4, FLz=1.0, FRz=.95, HLf=-.5, HRf=-.3, HLz=.9, HRz=.85, HLp=60, HRp=60)),
                  (1, dict(hz=-.34, hf=.35, hp=-8, sp=-8, np=-22, dp=-24, jw=6, mn=1, ea=1, FLf=1.25, FRf=1.05, FLz=.05, FRz=.05, FLp=6, FRp=6, FLt=0, FRt=0, HLf=.5, HRf=.75, HLz=.42, HRz=.34, HLp=30, HRp=30, HLt=20, HRt=20, tp=14, tc=5))])
    leapclaw = keyed([(0, {**LEAP0, 'FLz': 0, 'FRz': 0, 'FLp': 0, 'FRp': 0, 'HLz': 0, 'HRz': 0, 'HLt': 0, 'HRt': 0, 'FLt': 0, 'FRt': 0, 'FLx': .02, 'FRx': .04, 'sr': 0, 'hr': 0, 'sy': 0, 'dy': 0, 'dr': 0}), (.22, dict(hz=-.74, hf=-.12, hp=13, sp=0, FLz=.6, FRz=.7, FLf=.7, FRf=.5, HLp=50, HRp=50, HLf=-.45, HRf=-.2)),
                      (.5, {**LEAPM, 'hp': 16, 'FRz': 2.5, 'FRf': .75, 'FRx': .75, 'FRp': 70, 'FRt': 20, 'sr': -13, 'sy': -12, 'hr': -5, 'dy': 6, 'dr': -5, 'jw': 30}), (.78, dict(hz=-.05, hf=.35, hp=3, sp=4, np=-8, dp=-8, jw=36, FLf=1.3, FLz=.7, FRz=2.1, FRf=1.75, FRx=.3, FRp=30, FRt=-30, sr=2, sy=6, HLf=-.5, HRf=-.3, HLz=.8, HRz=.8, HLp=60, HRp=60)),
                      (1, dict(hz=-.36, hf=.35, hp=-6, sp=-6, np=-16, dp=-14, dy=4, jw=22, mn=1, ea=1, FLf=1.1, FLz=0, FLp=0, FLt=0, FRf=1.35, FRz=.55, FRx=-.62, FRp=20, FRt=0, sr=13, sy=15, hr=5, dr=5, HLf=.4, HRf=.7, HLz=.35, HRz=.4, HLp=30, HRp=30, HLt=20, HRt=20, tp=14, tc=5, ty=-6))])
    LAND = dict(FLf=1.05, FRf=.8, FLz=0, FRz=0, FLp=0, FRp=0, HLf=.45, HRf=.7, HLz=0, HRz=0, HLp=6, HRp=6, HLt=0, HRt=0, FLt=0, FRt=0)
    land = keyed([(0, dict(hz=-.34, hf=.35, hp=-8, sp=-8, np=-22, dp=-24, jw=6, mn=1, ea=1, FLf=1.25, FRf=1.05, FLz=.05, FRz=.05, HLf=.5, HRf=.75, HLz=.42, HRz=.34, HLp=30, HRp=30, HLt=20, HRt=20, tp=14, tc=5)), (.2, {**LAND, 'hz': -.78, 'hf': .42, 'hp': -6, 'sp': -9, 'np': -16, 'dp': -14, 'jw': 10, 'tp': 20, 'tc': 6}), (.5, {**LAND, 'hz': -.52, 'hf': .22, 'hp': 1, 'sp': -3, 'np': -14, 'dp': -5, 'tp': 4, 'tc': 2, 'mn': .8}),
                  (.75, dict(FLz=.25, FLf=.6, FRf=.3, HRf=.4, HLf=.1, hz=-.32, hf=.06)), (1, {**REF, 'FLz': 0, 'hz': -.24, 'hf': 0, 'sp': 0, 'jw': 6, 'mn': .6, 'ea': .5})])
    bite = keyed([(0, dict(hz=-.16, hf=0, jw=3, sp=0, np=-15, dp=-5)), (.22, dict(hz=-.42, hf=-.4, sp=-6, np=6, dp=6, jw=32, mn=.9, ea=1, hp=3)), (.42, dict(hz=-.34, hf=.42, sp=7, np=-24, dp=-14, jw=44, hp=-5, dr=8)), (.5, dict(hz=-.36, hf=.5, sp=6, np=-28, dp=-20, jw=4, hp=-6, dr=10, dy=0)), (.62, dict(jw=5, dy=14, dr=-10, np=-26, hf=.42, ny=6)), (.74, dict(dy=-10, dr=8, ny=-5, jw=7, hf=.25)), (1, dict(hz=-.2, hf=0, sp=0, np=-15, dp=-5, jw=5, dy=0, ny=0, dr=0, hp=-1, mn=.5, ea=.4))])
    claw = keyed([(0, dict(hz=-.16, hf=0, jw=3, sp=0, np=-15, dp=-5, sr=0, sy=0, FRx=.04, FRz=0, FRf=-.18, FRp=0, FRt=0)), (.26, dict(hz=-.5, hf=-.2, hp=6, sp=5, np=-4, dp=-2, jw=24, sr=-11, sy=-12, FRx=.8, FRz=2.0, FRf=.5, FRp=70, FRt=30, mn=.9, ea=1, dy=4)), (.44, dict(hz=-.26, hf=.3, hp=4, sp=4, sr=4, sy=8, FRx=.15, FRz=1.9, FRf=1.6, FRp=25, FRt=-30, jw=36, np=-14, dp=-10)), (.56, dict(hz=-.36, hf=.34, hp=-3, sr=11, sy=16, FRx=-.62, FRz=.6, FRf=1.35, FRp=25, FRt=0, jw=24, dp=-13)), (.74, dict(FRx=-.3, FRz=0, FRf=.75, FRp=0, hz=-.42, hf=.2, sr=5, sy=7, jw=12)), (1, dict(hz=-.2, hf=0, hp=-1, sp=0, np=-15, dp=-5, sr=0, sy=0, FRx=.04, FRz=0, FRf=-.18, FRp=0, FRt=0, jw=5, mn=.5, ea=.4, dy=0))])
    back = keyed([(0, dict(hz=-.55, hf=.1, hp=-3, sp=-6, np=-10, dp=-6, jw=14, mn=.9, ea=.9, FLf=.9, FRf=.75, HLf=.4, HRf=.6, FLz=0, FRz=0, HLz=0, HRz=0, HLp=0, HRp=0, FLp=0, FRp=0)), (.2, dict(hz=-.35, hf=-.35, hp=9, sp=0, FLf=.9, FRf=.75, FLp=35, FRp=35, FLz=.2, FRz=.26, HLf=.65, HRf=.85)), (.42, dict(hz=.18, hf=-.1, hp=7, sp=-9, np=-16, dp=-4, jw=20, FLf=.7, FRf=.55, FLz=.95, FRz=.85, FLp=55, FRp=50, FLt=35, FRt=35, HLf=-.15, HRf=.1, HLz=.75, HRz=.7, HLp=25, HRp=25, HLt=15, HRt=15)),
                  (.68, dict(hz=-.42, hf=-.16, hp=6, sp=-8, HLf=-.45, HRf=.05, HLz=0, HRz=0, HLp=8, HRp=6, HLt=0, HRt=0, FLf=.35, FRf=.0, FLz=.5, FRz=.35, FLp=20, FRp=20, FLt=0, FRt=0)), (.84, dict(hz=-.6, hf=-.1, hp=0, sp=-3, FLz=0, FRz=0, FLp=0, FRp=0)), (1, {**REF, 'hz': -.34, 'hf': 0, 'sp': 0, 'jw': 10, 'mn': .8, 'ea': .7, 'FLz': 0, 'FRz': 0, 'HLz': 0, 'HRz': 0, 'HRp': 0, 'FLp': 0, 'FRp': 0})])
    def evade(s):
        a, b = ('L', 'R') if s > 0 else ('R', 'L')     # a: strona, w którą skacze
        return keyed([(0, dict(hz=-.3, hx=0, hr=0, sr=0, FLz=0, FRz=0, HLz=0, HRz=0, sy=0)), (.22, {'hz': -.62, 'hx': -s * .12, 'hr': s * 9, 'sr': s * 4, 'F' + a + 'z': .35, 'H' + a + 'z': .1, 'F' + a + 'x': .5, 'mn': .8, 'ea': .9, 'jw': 12}), (.52, {'hz': .05, 'hx': s * .1, 'hr': s * 7, 'sr': s * 5, 'F' + a + 'z': .8, 'H' + a + 'z': .65, 'F' + a + 'x': .55, 'H' + a + 'x': .4, 'F' + b + 'x': -.25, 'H' + b + 'x': -.3, 'F' + b + 'z': .5, 'H' + b + 'z': .35, 'HLp': 30, 'HRp': 30, 'FLp': 40, 'FRp': 40, 'dy': -s * 10, 'dr': -s * 6}),
                      (.82, {'hz': -.62, 'hx': s * .05, 'hr': -s * 5, 'sr': -s * 3, 'FLz': 0, 'FRz': 0, 'HLz': 0, 'HRz': 0, 'HLp': 0, 'HRp': 0, 'FLp': 0, 'FRp': 0, 'F' + a + 'x': .3, 'H' + a + 'x': .25, 'F' + b + 'x': 0, 'H' + b + 'x': 0}), (1, {**REF, 'hz': -.34, 'hx': 0, 'hr': 0, 'sr': 0, 'dy': 0, 'dr': 0, 'mn': .6, 'ea': .5, 'FLx': .1, 'FRx': .1, 'HLx': .1, 'HRx': .1})])
    feint = keyed([(0, dict(hz=-.3, hf=0, jw=6, np=-15, dp=-5, sp=0, FLz=0)), (.3, dict(hz=-.5, hf=.55, hp=-4, sp=-4, np=-14, dp=-8, jw=36, mn=1, ea=1, FLf=1.0, FLz=.12, HLp=24)), (.5, dict(hz=-.6, hf=.6, hp=-5, sp=-5, np=-18, dp=-10, jw=30, FLz=0, FLf=1.0)), (1, {**REF, 'hz': -.3, 'hf': 0, 'hp': -1, 'sp': 0, 'jw': 8, 'mn': .6, 'ea': .5, 'FLz': 0})])
    def hit(s):     # s: +1 cios z lewej, -1 z prawej
        return keyed([(0, dict(hx=0, hr=0, sr=0, sy=0, ny=0, dy=0, dr=0, jw=6)), (.14, dict(hx=-s * .24, hz=-.42, hr=-s * 9, sr=-s * 7, sy=-s * 16, ny=s * 22, dy=s * 20, dr=s * 20, dp=8, np=-6, jw=30, mn=.9, ea=1, ty=s * 9, tp=10)), (.36, dict(hx=-s * .32, hz=-.52, hr=-s * 6, sr=-s * 6, sy=-s * 10, ny=s * 10, dy=s * 4, dr=s * 8, dp=-4, np=-20, jw=20)), (.66, dict(hx=-s * .1, hz=-.34, hr=s * 2, sr=s * 1, sy=s * 2, ny=-s * 3, dy=-s * 2, dr=-s * 2)), (1, dict(hx=0, hz=-.2, hr=0, sr=0, sy=0, ny=0, dy=0, dr=0, dp=-5, np=-15, jw=8, mn=.6, ea=.5, ty=0, tp=-4))])
    hitF = keyed([(0, dict(hf=0, hz=-.16, sp=0, np=-15, dp=-5, jw=6)), (.14, dict(hf=-.38, hz=-.36, hp=5, sp=-9, np=20, dp=24, jw=34, mn=1, ea=1, FLp=8, FRp=8, tp=16)), (.36, dict(hf=-.46, hz=-.62, hp=3, sp=-8, np=-4, dp=2, jw=22, FLp=0, FRp=0)), (.68, dict(hf=-.12, hz=-.4, hp=-2, sp=2, np=-24, dp=-14, jw=14)), (1, dict(hf=0, hz=-.2, hp=-1, sp=0, np=-15, dp=-5, jw=8, mn=.6, ea=.5, tp=-4))])
    stagger = keyed([(0, dict(hx=0, hr=0, hz=-.16, sr=0, sy=0, dr=0, dy=0, FLz=0, FRz=0, HLz=0, HRz=0, FRx=.04, FLx=.02, HRx=.06)), (.12, dict(hx=-.4, hz=-.5, hr=-13, sr=-9, sy=-10, np=-2, dp=10, dr=16, dy=12, jw=30, ea=1, FLz=.4, FLx=-.1, FLf=.5)), (.26, dict(hx=-.62, hz=-.95, hr=-15, sr=-11, sy=6, np=-34, dp=-22, dr=-16, dy=-10, jw=18, FRz=.35, FRx=.5, FRf=.1, FLz=.1, FLx=-.3)), (.4, dict(hx=-.3, hz=-1.25, hr=-6, hp=-9, sr=-4, sy=4, np=-30, dp=-30, dr=-8, dy=-8, jw=14, FRz=0, FRx=.72, FRf=.3, FLz=0, FLx=.15, HRz=.3, HRx=.3)), (.56, dict(hx=.18, hz=-.95, hr=7, hp=-6, sr=6, sy=-3, np=-24, dp=-16, dr=10, dy=8, HRz=0, HRx=.46, HLz=.3, HLx=.2)), (.74, dict(hx=.1, hz=-.58, hr=3, hp=-2, sr=1, sy=0, np=-20, dp=-9, dr=-6, dy=-4, HLz=0, HLx=.2, FRz=.3, FRx=.35)),
                     (1, {**REF, 'hx': 0, 'hz': -.3, 'hr': 0, 'sr': 0, 'sy': 0, 'dr': 0, 'dy': 0, 'jw': 8, 'ea': .5, 'FLz': 0, 'FRz': 0, 'HLz': 0, 'HRz': 0, 'FRx': .1, 'HRx': .1, 'HLx': .06})])
    # śmierć: przednie nogi ustępują, ciało osuwa się na lewy bok, ogon i głowa opadają z opóźnieniem (bez krwi, bez zastygłej grymasem pozy)
    DEAD = {k + 'a': 1 for k in FEET}
    death = keyed([(0, {**REF, 'hr': 0, 'hx': 0, 'sr': 0, 'dr': 0, 'dy': 0, 'nr': 0, 'jw': 6, 'sp': 0, 'hf': 0, **{k + 'a': 0 for k in FEET}, **{k + 'z': 0 for k in FEET}, **{k + 'p': 0 for k in FEET}, **{k + 't': 0 for k in FEET}}), (.12, dict(hz=-.5, hf=-.2, hr=-4, hp=4, sp=-8, np=12, dp=16, jw=32, ea=1, mn=.9)), (.3, dict(hz=-1.2, hr=9, hx=.15, hp=-8, sp=-6, np=-20, dp=-16, dr=8, jw=20, FLp=40, FRp=35, HLp=10, HRp=8, **{k + 'a': 0 for k in FEET})),
                   (.48, dict(hz=-1.72, hx=.5, hr=48, hp=-5, sr=6, dr=42, np=-12, dp=-10, jw=16, FLf=.1, FRf=.3, HLf=.0, HRf=.35, FLz=.7, FRz=.9, HLz=.6, HRz=.8, **DEAD)), (.62, dict(hz=-2.34, hx=.75, hr=86, hp=0, sr=2, sp=-6, dr=70, np=6, dp=-3, jw=12, FLf=.25, FRf=.7, FLz=.35, FRz=.55, HLf=-.05, HRf=.5, HLz=.35, HRz=.5, FLp=35, FRp=45, HLp=35, HRp=30, FLt=35, FRt=40, HLt=30, HRt=30)), (.7, dict(hz=-2.28, hr=82, dr=78, np=-2, FRz=.75, HRz=.65, FRx=-.35, HRx=-.35)), (.8, dict(hz=-2.36, hr=87, dr=84, np=-8, dp=-6, jw=9, FRf=.75, HRf=.7, FRz=.5, HRz=.45, FRx=-1.15, HRx=-1.2, tp=-6, tc=0, ty=-3)), (1, dict(hz=-2.38, hx=.75, hr=88, sr=1, dr=88, dy=0, np=-10, dp=-8, jw=7, ea=.4, mn=0, FLf=.2, FRf=.72, FLz=.3, FRz=.42, FRx=-1.3, HRx=-1.35, HLf=-.1, HRf=.66, HLz=.3, HRz=.4, FLt=38, FRt=42, tp=-8, tc=0, ty=-4, tw=0))])
    if LIE[0]:     # grubszy tułów leży wyżej: LIE = (poprawka wysokości w śmierci, w odpoczynku)
        dead_ = death
        def death(t): q = dead_(t); q['hz'] += LIE[0] * ss(.3, .62, t); return q
    roar_ = keyed([(0, dict(hz=-.16, hf=0, sp=0, np=-15, dp=-5, jw=3, mn=.2, ea=.1, tp=-4)), (.2, dict(hz=-.5, hf=-.42, hp=2, sp=-9, np=-34, dp=-26, jw=8, mn=.6, ea=.7)), (.34, dict(hz=-.1, hf=.1, hp=3, sp=8, np=20, dp=16, jw=46, mn=1.35, ea=1, tp=18, tc=5)), (.72, dict(hz=-.12, hf=.14, hp=2, sp=8, np=14, dp=12, jw=50, mn=1.4, ea=1)), (.85, dict(hz=-.22, hf=.05, sp=2, np=-6, dp=-2, jw=20, mn=1)), (1, dict(hz=-.2, hf=0, hp=-1, sp=0, np=-15, dp=-5, jw=6, mn=.6, ea=.4, tp=-4, tc=1.5))])
    def roar(t): q = roar_(t); w = ss(.3, .4, t) * (1 - ss(.68, .8, t)); q['dy'] = 7 * w * sin(t * 3.2); q['dr'] = 5 * w * sin(t * 3.2 + .2); q['jw'] += 2 * w * sin(t * 22); q['sr'] = .8 * w * sin(t * 24); q['tw'] = 6; q['tph'] = t * 1.5; return q
    def eat(t):
        r = math.exp(-((t - .4) / .05) ** 2) - .8 * math.exp(-((t - .52) / .05) ** 2) + math.exp(-((t - .82) / .05) ** 2); u = max(0, r)
        return fit(dict(hz=-.62, hf=-.1, hp=-13, sp=-10, np=-44 + 12 * u, dp=-50 + 16 * u, dy=10 * r, dr=14 * r, ny=5 * r, jw=8 + 9 * (.5 + .5 * sin(t * 6)) * (1 - u), mn=.15, ea=.2, tp=8, tc=2, tw=7, tph=t, FLf=.75, FRf=.45, HLf=-.3, HRf=.1, FLx=.12, FRx=.16))
    def rest(t):
        b = sin(t); return fit(dict(hz=-2.3 + LIE[1] + .02 * b, hf=-.1, hp=5, hr=0, sp=-3 + 1.1 * b, np=8 + 1.6 * b, dp=-3 + sin(t - .1), ny=5 * sin(t), dy=8 * sin(t), ea=.05, jw=2, FLf=1.75, FRf=1.45, HLf=1.35, HRf=1.5, HLx=.42, HRx=.38, FLz=-.02, FRz=-.02, HLp=-52, HRp=-52, FLp=-22, FRp=-18, tp=4, tc=2, ty=9, tw=2.5, tph=t, sc=6))
    def prowl(ph):
        """szybkie krążenie nisko przy ziemi: kłus na ugiętych nogach"""
        q = trot(ph); q['hz'] = q['hz'] * .7 - .62; q.update(np=-20, dp=-5, ea=.7, mn=.55, jw=8, tp=2); return q
    CLIPS = {'idle': (3.2, idle, 1), 'look': (4.4, look, 1), 'walk': (.92, walk, 1), 'trot': (.64, trot, 1), 'run': (.52, run, 1), 'stalk': (.8, lambda p: walk(p, 1), 1), 'prowl': (.6, prowl, 1), 'turnL': (.8, lambda p: turn(p, 1), 1), 'turnR': (.8, lambda p: turn(p, -1), 1),
             'wind': (.68, wind, 0), 'leap': (.27, leap, 0), 'leapclaw': (.27, leapclaw, 0), 'land': (.5, land, 0), 'bite': (.6, bite, 0), 'claw': (.62, claw, 0), 'back': (.5, back, 0), 'evadeL': (.36, evade(1), 0), 'evadeR': (.36, evade(-1), 0), 'feint': (.5, feint, 0),
             'hitL': (.5, hit(1), 0), 'hitR': (.5, hit(-1), 0), 'hitF': (.5, hitF, 0), 'stagger': (1.2, stagger, 0), 'death': (1.7, death, 0), 'roar': (1.9, roar, 0), 'staggerR': (1.2, mirror(stagger), 0), 'deathR': (1.7, mirror(death), 0), 'leapclawL': (.27, mirror(leapclaw), 0), 'eat': (2.4, eat, 1), 'rest': (3.6, rest, 1)}
    return SimpleNamespace(**{n: v for n, v in locals().items() if n not in ('gain',)})
def Grazer(K, heavy=0., L=dict(walk=4.0, trot=5.6, run=11.0), lift=(.5, .42), EAT=None, DRINK=None, HEADUP=None, REST=None, bound=0.):
    """klipy roślinożercy (kopytny): chód, kłus, cwał, wypas, picie, nasłuchiwanie, leżenie z podwiniętymi nogami. heavy 0 smukły .. 1 ciężki; bound: jak wysoko odbija się w cwale.
    EAT/DRINK/HEADUP/REST: klucze parametrów zależne od budowy (długość szyi i nóg)."""
    G = K.GUARD; h = heavy; g = lambda **kw: {**G, **kw}; A = {k: 1 for k in ('jw',)}
    def walk(ph):
        du = .64; q = gait(ph, dict(HL=0, FL=.23, HR=.5, FR=.73), (du, du), (L['walk'] * du, L['walk'] * du), lift, bias=(.06, -.04), pitch=((26, 78), (24, 52)), ); b = ph - .23
        q.update(hz=G['hz'] - .03 - (.045 + .03 * h) * cos(2 * (ph - .3)), hx=(.05 + .08 * h) * sin(ph - .04), hp=G['hp'] + 1.2 * sin(2 * ph), hy=3 * cos(ph), hr=-(2.4 + 2.4 * h) * sin(ph - .05), sp=1.1 * cos(2 * ph), sy=-4.5 * cos(ph - .1), sr=(3 + 4 * h) * sin(ph - .12), np=G['np'] - 4 - (5 - 1.5 * h) * cos(2 * b), ny=2 * cos(ph - .1), dp=G['dp'] + 3 * cos(2 * b - .1), tw=8, tph=ph, ea=.1 + .08 * cos(2 * b), jw=1); return q
    def trot(ph):
        du = .44; q = gait(ph, dict(HL=0, FR=.02, HR=.5, FL=.52), (du, du), (L['trot'] * du, L['trot'] * du), (lift[0] * 1.5, lift[1] * 1.4), bias=(.06, -.03), pitch=((32, 92), (30, 66)))
        q.update(hz=G['hz'] - .02 + (.13 - .03 * h) * cos(2 * (ph - .46)), hp=G['hp'] + 1.2 * sin(2 * (ph - .1)), hy=2.4 * cos(ph), hr=-(1.6 + 2 * h) * sin(ph), hx=.05 * h * sin(ph), sp=1.6 * cos(2 * (ph - .4)), sy=-4 * cos(ph - .06), sr=2.4 * sin(ph), np=G['np'] - 2 - 3.5 * cos(2 * (ph - .36)), dp=G['dp'] + 2 * cos(2 * (ph - .3)), tp=10, tw=5, tph=ph, ea=.2, mn=.15 + .1 * cos(2 * (ph - .45)), jw=2); return q
    def run(ph):
        """cwał ucieczki: smukły odbija się wysoko i składa nogi w locie, ciężki toczy się nisko"""
        du = (.2 + .05 * h, .22 + .05 * h); q = gait(ph, dict(HR=0, HL=.08, FR=.45, FL=.56), du, (L['run'] * du[0], L['run'] * du[1]), (lift[0] * 2.1, lift[1] * 2), bias=(.05, .1), pitch=((44, 112), (40, 82))); x = cos(ph - .36); air = max(0, cos(ph - .3)) ** 2
        q.update(hz=G['hz'] - .22 + (.16 + bound * .3) * cos(2 * (ph - .4)) + bound * .5 * air, hf=-.1 * x, hp=G['hp'] + (8 + 2 * h) * cos(ph - .16), sp=-2 + (12 - 3 * h) * x, np=G['np'] - 14 - (12 + 3 * h) * cos(ph - .2), dp=G['dp'] + 3 + 5 * cos(ph - .3), hr=1.4 * sin(ph), tp=26 - 8 * cos(ph - .3), tw=3, tph=ph, ea=.85, mn=.4 + .3 * cos(ph - .5), jw=3, sc=4 * x); return q
    def idle(t):
        b = sin(2 * t - .1); return g(hz=G['hz'] + .016 * b - .015 * sin(t), hx=.05 * sin(t), hr=1.1 * sin(t), sr=-.9 * sin(t), sp=.8 * b, np=G['np'] - 1.4 * sin(2 * t - .2), ny=4 * sin(t + .2), dp=G['dp'] + 1.2 * sin(2 * t - .3), dy=6 * sin(t + .15), tw=9 * math.exp(-((t - .4) / .12) ** 2), tph=t * 6, ea=.1 + .6 * math.exp(-((t - .62) / .03) ** 2) + .4 * math.exp(-((t - .7) / .03) ** 2), jw=1.5 + 2.2 * max(0, sin(t * 5)) * ss(.1, .2, t) * (1 - ss(.55, .65, t)))
    HU = HEADUP or dict(np=14, dp=6)
    alert = K.keyed([(0, g(ny=0, dy=0, dr=0, ea=.1, mn=G.get('mn', 0), jw=1)), (.12, {'hz': G['hz'] + .05, 'np': HU['np'] + 4, 'dp': HU['dp'] + 3, 'ea': -.5, 'mn': .5, 'tp': 18, 'jw': 0}), (.3, {'np': HU['np'], 'dp': HU['dp'], 'ny': 8, 'dy': 16, 'ea': -.35}), (.52, {'np': HU['np'], 'dp': HU['dp'], 'ny': 9, 'dy': 18, 'dr': 3, 'ea': -.5}), (.64, {'ny': -9, 'dy': -20, 'dr': -3, 'ea': -.3}), (.86, {'np': HU['np'], 'dp': HU['dp'], 'ny': -8, 'dy': -18, 'dr': -2, 'ea': -.5}), (1, {'hz': G['hz'] + .03, 'np': HU['np'], 'dp': HU['dp'], 'ny': 0, 'dy': 0, 'dr': 0, 'mn': .4, 'ea': -.4, 'tp': 12})], own=True)
    def eat(t):
        """skubanie: szarpnięcie w bok, żucie, krok głowy do następnej kępy"""
        r = math.exp(-((t - .22) / .035) ** 2) + math.exp(-((t - .5) / .035) ** 2) + .8 * math.exp(-((t - .78) / .035) ** 2); s = sin(t)
        return {**g(tw=9, tph=t * 2, ea=.15 + .3 * r), **EAT, 'np': EAT['np'] + 6 * r + 1.5 * s, 'dp': EAT['dp'] + 7 * r, 'ny': 7 * s, 'dy': 10 * s + 6 * r, 'dr': 9 * r, 'jw': 3 + 6 * (.5 + .5 * sin(t * 9)) * (1 - min(1, r))}
    DR = DRINK or EAT
    def drink(t):
        b = sin(t * 4); return {**g(tw=5, tph=t, ea=-.1), **DR, 'np': DR['np'] + .8 * b, 'dp': DR['dp'] + 1.2 * b, 'jw': 3 + 2.5 * max(0, b), 'sp': DR.get('sp', 0) + .7 * sin(t * 2)}
    def rest(t):
        b = sin(t); return {**g(tw=3, tph=t, ea=.05 + .5 * math.exp(-((t - .4) / .03) ** 2)), **REST, 'hz': REST['hz'] + .015 * b, 'sp': REST.get('sp', 0) + 1.2 * b, 'np': REST['np'] + 1.5 * b, 'dy': REST.get('dy', 0) + 5 * sin(t - .1), 'jw': 2 + 3 * (.5 + .5 * sin(t * 7))}
    C = K.CLIPS; return {'idle': (3.6, idle, 1), 'alert': (2.6, alert, 0), 'walk': (1.0, walk, 1), 'trot': (.66, trot, 1), 'run': (.52, run, 1), 'turnL': C['turnL'], 'turnR': C['turnR'], 'eat': (3.4, eat, 1), 'drink': (3.0, drink, 1), 'rest': (4.8, rest, 1),
                         **{n: C[n] for n in ('hitL', 'hitR', 'hitF', 'stagger', 'staggerR', 'death', 'deathR')}}
def build(K, arm, log):
    import bpy
    from mathutils import Matrix
    R = {b.name: np.array(b.matrix_local.to_3x3()) for b in arm.data.bones}; arm.animation_data_create(); bpy.context.scene.render.fps = FPS
    for pb in arm.pose.bones: pb.rotation_mode = 'QUATERNION'
    for name, (T, fn, loop) in K.CLIPS.items():
        step = 2 if T > 2 and loop else 1; n = max(2, round(T * FPS / step)) * step if T >= .3 else round(T * 2 * FPS); fr = np.arange(0, n + 1, step); Q = {b: [] for b in R}; H = []; low = 9
        for f in fr:
            L, h, P, D = K.solve(fn(f / n), name); H.append(R['Hips'].T @ h)
            for b in R: q = Matrix(R[b].T @ L.get(b, np.eye(3)) @ R[b]).to_quaternion(); Q[b].append(q if not Q[b] or q.dot(Q[b][-1]) >= 0 else -q)
            for k in FEET: low = min(low, P[CHAIN[k][4]][2] - K.FLOOR)
        act = bpy.data.actions.new(name); act.use_fake_user = True; arm.animation_data.action = act; fr = fr * (T * FPS / n)
        def curve(path, i, v):
            c = act.fcurve_ensure_for_datablock(arm, path, index=i) if hasattr(act, 'fcurve_ensure_for_datablock') else act.fcurves.new(path, index=i); c.keyframe_points.add(len(fr)); c.keyframe_points.foreach_set('co', np.stack([fr, v], 1).ravel()); c.keyframe_points.foreach_set('interpolation', [1] * len(fr)); c.update()
        for b in R:
            if b == 'Root': continue
            a = np.array([tuple(q) for q in Q[b]])
            for i in range(4): curve('pose.bones["%s"].rotation_quaternion' % b, i, a[:, i])
        for i in range(3): curve('pose.bones["Hips"].location', i, np.array(H)[:, i])
        act.use_frame_range = True; act.frame_start = 0; act.frame_end = T * FPS; act.use_cyclic = bool(loop)
        t = arm.animation_data.nla_tracks.new(); t.name = name; s = t.strips.new(name, 0, act); s.name = name; t.mute = True; log('klip %-9s %.2f s, %d kluczy, brak zasięgu nóg %.2f %s, najniższa stopa %.2f' % (name, T, len(fr), *K.CLAMP.get(name, (0, '')), low))
    arm.animation_data.action = None
