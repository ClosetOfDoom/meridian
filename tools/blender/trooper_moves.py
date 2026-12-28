"""STUDIO STWORZEŃ – klipy rodziny dwunożnej (tools/blender/trooper_build.py). Pozy z kluczy: miednica, kręgosłup, głowa, dłonie i stopy jako cele kinematyki odwrotnej; zapis kości co klatkę (30 kl./s).
Znaki: pochylenie + = w tył (pierś w górę), skręt + = w lewo, przechył + = na lewy bok. Dłoń: (na zewnątrz, do przodu, w górę) od barku, w długościach ręki, w układzie klatki piersiowej.
Stopa: przesunięcie (na zewnątrz, do przodu, w górę) kłębu stopy od spoczynku, uniesienie pięty p, skręt y. Chody: faza na CYCLE jednostek drogi, stopa podporowa cofa się dokładnie z prędkością gruntu.
Upadki i powalenie: ciało samo znajduje grunt (najniższy wierzchołek skóry na poziomie 0), więc nie wisi w powietrzu ani nie tonie."""
import os, math, numpy as np
import creature_moves as Mv
from creature_moves import RX, RY, RZ, rot, unit, pchip, FPS
V = lambda *a: np.array(a, float); ss = Mv.ss; TAU = 2 * math.pi
def frame(d, n): return Mv.frame(d, n)
LR = ('Left', 'Right')
def mirror(q): 
    o = {}
    for k, v in q.items(): n = {'L': 'R', 'R': 'L'}.get(k[0], k[0]) + k[1:] if k[0] in 'LR' else k; o[n] = -v if k in ('hx', 'hy', 'hr', 'sy', 'sr', 'ny', 'nr', 'dy', 'dr', 'ty', 'tw') else v
    return o
class kit:
    def __init__(K, ZB, J, PAR, BN, VB, WB):
        K.ZB, K.J, K.PAR, K.BN, K.VB, K.WB = ZB, J, PAR, BN, VB, WB; K.low = {}
        # grunt czuje ciało, nie ostrze, skrzydła, ogon, kolce nagolenników ani czubki rogów
        K.CIALO = (sum(WB[:, i] for i, n in enumerate(BN) if n.startswith(('Ostrze', 'Ogon', 'Skrzydlo', 'Plaszcz', 'Fartuch', 'Nagolennik'))) < .4) & ~((WB[:, BN.index('Head')] > .9) & (np.abs(VB[:, 0]) > 1.1))
        K.LEN = {s: (np.linalg.norm(J[s + 'ForeArm'] - J[s + 'Arm']), np.linalg.norm(J[s + 'Hand'] - J[s + 'ForeArm']), np.linalg.norm(J[s + 'Leg'] - J[s + 'UpLeg']), np.linalg.norm(J[s + 'Foot'] - J[s + 'Leg'])) for s in LR}
        K.over = {}; K.now = ''
        # spoczynek stóp: symetryczny rozstaw pod biodrami
        K.stance = .62 if ZB else 1.25
        K.BASE = dict(hx=0, hf=0, hz=0, hp=0, hy=0, hr=0, sp=0, sy=0, sr=0, cp=0, cy=0, cr=0, np=0, ny=0, nr=0, dp=0, dy=0, dr=0, bl=0, wu=0, ws=0, wt=0, tp=0, ty=0, tw=0, tph=0, tie=0, gr=0, cl=0)
        for s in 'LR': K.BASE.update({s + 'o': .3, s + 'f': .1, s + 'u': -.9, s + 'po': .5, s + 'pf': -.8, s + 'pu': -.3, s + 'h': 0, s + 't': 0, s + 'su': 0, s + 'x': 0, s + 'g': 0, s + 'z': 0, s + 'p': 0, s + 'y': 0, s + 'k': 0})
        K.CLIPS = clips(K)
    def solve(K, q, who=''):
        J = K.J; q = {**K.BASE, **q}; D = {'Root': np.eye(3)}; P = {'Root': np.zeros(3)}; K.now = who
        def put(n, l=None, w=None): p = K.PAR[n]; D[n] = D[p] @ l if w is None else w; P[n] = P[p] + D[p] @ (J[n] - J[p])
        put('Hips', rot(q['hp'], q['hy'], q['hr'])); P['Hips'] = J['Hips'] + V(q['hx'], -q['hf'], q['hz'])
        for n, a in (('Spine02', .3), ('Spine01', .35), ('Spine', .35)): put(n, rot(q['sp'] * a + (q['cp'] if n == 'Spine' else 0), q['sy'] * a + (q['cy'] if n == 'Spine' else 0), q['sr'] * a + (q['cr'] if n == 'Spine' else 0)))
        put('neck', rot(q['np'], q['ny'], q['nr'])); put('Head', rot(q['dp'], q['dy'], q['dr'])); C = D['Spine']
        for s in LR:
            m = 1 if s == 'Left' else -1; k = s[0]; put(s + 'Shoulder', RY(-m * q[k + 'su'])); put(s + 'Arm', np.eye(3)); a = P[s + 'Arm']; l1, l2 = K.LEN[s][:2]; ln = l1 + l2; g = lambda n: q[k + n]
            t = a + C @ (V(m * g('o'), -g('f'), g('u')) * ln); t[2] = max(t[2], .35 if K.ZB else .95) if q['tie'] < .3 else t[2]; pole = C @ V(m * g('po'), -g('pf'), g('pu')); d = t - a; r = np.linalg.norm(d); r2 = np.clip(r, abs(l1 - l2) + .15, ln * .985); d = d / max(r, 1e-6); pn = unit(pole - d * (pole @ d)); x = (l1 * l1 - l2 * l2 + r2 * r2) / (2 * r2); e = d * x + pn * math.sqrt(max(0, l1 * l1 - x * x)); f = d * r2 - e
            hinge = np.cross(d, pn); u0, f0 = J[s + 'ForeArm'] - J[s + 'Arm'], J[s + 'Hand'] - J[s + 'ForeArm']; h0 = np.cross(unit(J[s + 'Hand'] - J[s + 'Arm']), V(0, 1, 0))      # w spoczynku łokieć patrzy w tył
            U = frame(e, hinge) @ frame(u0, h0).T; tw = lambda v, a_: np.array(rodr(unit(v), a_ * m)); w = tw(f, g('t')) @ frame(f, hinge) @ frame(f0, h0).T
            put(s + 'Arm', w=U); put(s + 'ForeArm', w=w); put(s + 'Hand', RY(-m * g('h')))
            # noga: kłąb stopy -> kostka -> kolano
            b0, an0 = J[s + 'ToeBase'], J[s + 'Foot']; sx = m * K.stance - b0[0]; fw = RZ(m * -g('y')); foot = fw @ RX(g('p')); ball = b0 + V(sx + m * g('x'), -g('g'), g('z')); ank = ball + foot @ (an0 - b0); put(s + 'UpLeg', np.eye(3)); hp = P[s + 'UpLeg']
            if q['tie'] > 0: H = D['Hips']; k_ = q['tie']; an2 = P['Hips'] + H @ (an0 + V(m * g('x'), -g('g'), g('z')) - J['Hips']); ank = ank * (1 - k_) + an2 * k_; foot = blend(foot, H @ RX(g('p')), k_); fw = blend(fw, H, k_)
            l1, l2 = K.LEN[s][2:]; d = ank - hp; r = np.linalg.norm(d); r2 = min(r, (l1 + l2) * .995); K.over[who] = max(K.over.get(who, 0), r - r2); d = d / r; pole = fw @ V(m * (.12 + g('k')), -1, 0); pn = unit(pole - d * (pole @ d)); x = (l1 * l1 - l2 * l2 + r2 * r2) / (2 * r2); e = d * x + pn * math.sqrt(max(0, l1 * l1 - x * x)); f = d * r2 - e; hinge = np.cross(d, pn)
            u0, f0 = J[s + 'Leg'] - J[s + 'UpLeg'], an0 - J[s + 'Leg']; d0 = unit(an0 - J[s + 'UpLeg']); h0 = np.cross(d0, unit(V(0, -1, 0) - d0 * (V(0, -1, 0) @ d0))); put(s + 'UpLeg', w=frame(e, hinge) @ frame(u0, h0).T); put(s + 'Leg', w=frame(f, hinge) @ frame(f0, h0).T); put(s + 'Foot', w=foot); put(s + 'ToeBase', RX(-max(0, g('p')) * .85))
        for n in K.BN:
            if n in D: continue
            m = 1 if n.rstrip('12').endswith('L') else -1; l = np.eye(3)
            if n == 'Ostrze': l = RZ(-168 * (1 - q['bl']))       # zawias: złożone leży wzdłuż przedramienia ku łokciowi
            elif n.startswith('Naram'): a = D[('Left' if n[-1] == 'L' else 'Right') + 'Arm']; l = blend(np.eye(3), D[K.PAR[n]].T @ a, .34)
            elif n.startswith('Plaszcz'):
                if n[-1] == '1': th = [pitch(D['Hips'].T @ D[s + 'UpLeg']) for s in LR]; a = {'L': th[0], 'R': th[1], 'T': max(0, max(th))}[n[-2]]; l = RX(a * (.75 if a > 0 else .3) + q['cl'])
                else: l = RX(q['cl'] * .8)
            elif n.startswith('Fartuch'): th = [pitch(D['Hips'].T @ D[s + 'UpLeg']) for s in LR]; l = RX(min(0, min(th)) * (.55 if n[-1] == '1' else -.2))
            elif n.startswith('Skrzydlo'): l = RZ(m * q['ws'] * (1 if n[-1] == '1' else .75)) @ RY(-m * q['wu'] * (1 if n[-1] == '1' else .5)) @ RX(q['wt'])
            elif n.startswith('Ogon'):
                i = int(n[-1]); nx = 'Ogon%d' % (i + 1); d0 = (J[nx] - J[n]) if nx in J else J[n] - J['Ogon%d' % (i - 1)]; tie = q['tie']; h = D['Hips'] @ V(0, 1 - tie, -tie); az = math.atan2(h[0], h[1])      # leżąc ogon kładzie się w przedłużeniu ciała
                a = math.radians(((-52, -34, -14, 2, 16, 26)[i - 1] + q['tp'] * (.4 + .2 * i)) * (1 - tie) + (-14, -8, -2, 0, 2, 4)[i - 1] * tie); b = az + math.radians(q['ty'] * (.3 + .2 * i) + q['tw'] * math.sin(TAU * q['tph'] - i * .8)); L_ = np.linalg.norm(d0); at = P[K.PAR[n]] + D[K.PAR[n]] @ (J[n] - J[K.PAR[n]])
                e = math.sin(a); e = max(e, min(.9, ((.62, .5, .38, .3, .2, .12)[i - 1] - at[2]) / L_)) if q['gr'] <= 0 else e; e += (max(-.55, min(e, (.25 - at[2]) / L_)) - e) * tie; c = math.sqrt(1 - e * e); w = frame(V(math.sin(b) * c, math.cos(b) * c, e), V(0, 0, 1)) @ frame(d0, V(0, 0, 1)).T; put(n, w=w); continue
            put(n, l)
        lo = lowest(K, D, P, q['tie']); K.low[who] = min(K.low.get(who, 9), lo); dz = 0
        if q['gr'] > 0: dz = -lo * q['gr'] if lo > 0 else -lo
        return {n: D[K.PAR[n]].T @ D[n] for n in K.BN} | {'Root': np.eye(3)}, V(q['hx'], -q['hf'], q['hz'] + dz), P, D
    def report(K, PG, W, F, log):
        """rozciągnięcie krawędzi w najgorszej klatce klipów ruchu i ciosu (j. gry)"""
        ED = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0); l0 = np.linalg.norm(PG[ED[:, 0]] - PG[ED[:, 1]], axis=1); out = {}
        for n in ('walk', 'run', 'wind', 'strike', 'fallB'):
            T, fn, lp = K.CLIPS[n]; hi = 0
            for i in range(9):
                L, h, P, D = K.solve(fn(i / 8), n); p = lbs(K, D, P, PG, W); e = np.linalg.norm(p[ED[:, 0]] - p[ED[:, 1]], axis=1) - l0; hi = max(hi, e.max())
                if n == 'run' and os.environ.get('SKORA'): w_ = lambda v: {K.BN[b]: round(float(W[v, b]), 2) for b in np.nonzero(W[v])[0]}; log('klatka', i, [(round(float(e[k]), 2), PG[ED[k, 0]].round(2).tolist(), w_(ED[k, 0]), w_(ED[k, 1])) for k in np.argsort(-e)[:4]])
            out[n] = round(float(hi), 2)
        log('najdłuższe rozciągnięcie krawędzi', out, 'brak zasięgu nóg', {k: round(float(v), 2) for k, v in K.over.items() if v > .02}, 'najniższy punkt', {k: round(float(v), 2) for k, v in K.low.items() if v < -.12})
def rodr(k, a): a = math.radians(a); K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
def blend(a, b, k): u, _, v = np.linalg.svd(a * (1 - k) + b * k); return u @ v
def pitch(m): return math.degrees(math.atan2(m[2, 1], m[2, 2]))      # + = udo w tył
def lbs(K, D, P, VB, W):
    o = np.zeros_like(VB)
    for i, n in enumerate(K.BN):
        w = W[:, i]; q = w > 0
        if q.any(): o[q] += w[q, None] * ((VB[q] - K.J[n]) @ D[n].T + P[n])
    return o
def lowest(K, D, P, tie=0): z = lbs(K, D, P, K.VB[K.CIALO], K.WB[K.CIALO])[:, 2]; return z.min() * (1 - tie) + np.quantile(z, .04) * tie      # leżące ciało opiera się bryłą: same czubki palców i kolców wchodzą w grunt
def build(K, arm, log): Mv.build(SimpleK(K), arm, log)
class SimpleK:
    def __init__(s, K): s.CLIPS = K.CLIPS; s.FLOOR = 0; s.CLAMP = {}; s.K = K
    def solve(s, q, who): L, h, P, D = s.K.solve(q, who); return L, h, Feet(), D
class Feet(dict):
    def __missing__(s, k): return (0, 0, 0)
def keyed(K, keys):
    def f(x):
        o = {}
        for n in {k for _, q in keys for k in q}:
            v = [(t, q.get(n, K.BASE[n])) for t, q in keys]; o[n] = pchip([a for a, _ in v], [b for _, b in v], x)
        return o
    return f
# ————————————————————————————— repertuar —————————————————————————————
def clips(K):
    ZB = K.ZB; s1 = lambda x: math.sin(TAU * x)
    if ZB:
        CY = dict(walk=(5.4, .6), run=(11., .36)); WT = 1.
        # postawa: lewa noga z przodu, tułów skręcony, lewa ręka osłania, prawa z ostrzem cofnięta przy biodrze
        GUARD = dict(hz=-.42, hy=-20, hp=-6, sp=-14, sy=-8, cp=-2, np=10, dp=8, ny=12, dy=14, Lg=.85, Lx=.1, Ly=4, Rg=-.75, Rx=.22, Ry=34, Rp=8, Lo=.12, Lf=.58, Lu=-.12, Lpo=.7, Lpf=-.1, Lpu=-1, Lh=10, Ro=.42, Rf=-.08, Ru=-.62, Rpo=.5, Rpf=-1, Rpu=.1, bl=.0)
        WIND1 = {**GUARD, 'hz': -.8, 'hy': -44, 'hf': -.35, 'sy': -26, 'sp': -4, 'cy': -10, 'ny': 30, 'dy': 34, 'Lf': .72, 'Lu': .1, 'Lo': .0, 'Ro': .55, 'Rf': -.45, 'Ru': .35, 'Rpo': .9, 'Rpf': -.6, 'Rpu': -.2, 'Rp': 0, 'bl': .7}
        WIND = {**WIND1, 'hz': -.62, 'hf': -.5, 'hy': -52, 'sy': -34, 'sr': -8, 'sp': 4, 'Ro': .42, 'Rf': -.32, 'Ru': .86, 'Rpo': 1, 'Rpf': -.3, 'Rpu': -.1, 'Rsu': 16, 'bl': 1, 'Lf': .8, 'Lu': .16, 'cl': 6}
        HITK = {**GUARD, 'hz': -1.15, 'hf': 1.5, 'hy': 24, 'sy': 30, 'cy': 12, 'sp': -26, 'np': 14, 'dp': 12, 'ny': -20, 'dy': -20, 'Lg': 2.5, 'Rg': -1.3, 'Rp': 38, 'Lo': .55, 'Lf': -.35, 'Lu': -.35, 'Lpf': -1, 'Ro': -.06, 'Rf': .92, 'Ru': -.12, 'Rpo': .8, 'Rpf': 0, 'Rpu': -.6, 'bl': 1, 'cl': 14}
        FOLLOW = {**HITK, 'hy': 40, 'sy': 44, 'hz': -1.2, 'Ro': -.62, 'Rf': .42, 'Ru': -.6, 'sr': 8, 'cl': 4}
        FEINT = {**WIND1, 'Rf': -.2, 'Ru': .15, 'hf': .35, 'bl': .8}
        BLOCK = {**GUARD, 'hz': -.7, 'hy': -8, 'sp': -10, 'sy': -4, 'Lo': -.18, 'Lf': .5, 'Lu': .26, 'Lpo': 1, 'Lpu': -.8, 'Ro': -.12, 'Rf': .58, 'Ru': .08, 'Rpo': 1, 'Rpf': 0, 'Rpu': -.8, 'bl': .95, 'np': 2, 'dp': 0}
        ALERT = {**GUARD, 'hz': -.12, 'hp': 2, 'sp': 12, 'cp': 6, 'np': 12, 'dp': 16, 'Lo': .7, 'Lf': .1, 'Lu': -.35, 'Ro': .75, 'Rf': .05, 'Ru': -.3, 'bl': 1, 'ny': 4, 'dy': 4}
    else:
        CY = dict(walk=(4.6, .62), run=(8.4, .4)); WT = 1.6
        FOLD = dict(ws=58, wu=8, wt=0)
        GUARD = dict(hz=-.25, hp=-2, sp=-6, np=4, dp=4, Lg=.55, Lx=.12, Ly=16, Rg=-.45, Rx=.15, Ry=26, hy=-10, dy=8, Lo=.52, Lf=.42, Lu=-.55, Lpo=1, Lpf=-.5, Lpu=.1, Ro=.55, Rf=.3, Ru=-.6, Rpo=1, Rpf=-.6, Rpu=.1, Lt=0, Rt=0, **FOLD)
        WIND1 = {**GUARD, 'hz': -.62, 'hp': -10, 'sp': -14, 'Lo': .42, 'Lf': .5, 'Lu': -.15, 'Ro': .42, 'Rf': .45, 'Ru': -.15, 'ws': 30, 'wu': 20}
        WIND = {**GUARD, 'hz': .02, 'hf': -.3, 'hp': 8, 'hy': 0, 'sp': 22, 'cp': 8, 'np': -12, 'dp': -12, 'dy': 0, 'Lo': .12, 'Lf': .1, 'Lu': .93, 'Lpo': 1, 'Lpf': .3, 'Lpu': 0, 'Ro': .12, 'Rf': .1, 'Ru': .93, 'Rpo': 1, 'Rpf': .3, 'Rpu': 0, 'Lsu': 22, 'Rsu': 22, 'ws': -14, 'wu': 34, 'wt': 0, 'tp': 10, 'Rp': 10}
        HITK = {**GUARD, 'hz': -1.15, 'hf': .9, 'hp': -26, 'hy': 0, 'sp': -46, 'cp': -8, 'np': 30, 'dp': 26, 'dy': 0, 'Lg': 1.0, 'Rg': -.9, 'Rp': 22, 'Lo': -.02, 'Lf': .86, 'Lu': -.42, 'Lpo': 1, 'Lpf': 0, 'Lpu': 0, 'Ro': -.02, 'Rf': .86, 'Ru': -.42, 'Rpo': 1, 'Rpf': 0, 'Rpu': 0, 'ws': 10, 'wu': 44, 'tp': 16}
        FOLLOW = {**HITK, 'hz': -1.45, 'hp': -32, 'Lf': .8, 'Lu': -.55, 'Rf': .8, 'Ru': -.55, 'Lo': .1, 'Ro': .1, 'ws': 24, 'wu': 26, 'tp': 4}
        FEINT = {**WIND1, 'hf': .4, 'sp': 4, 'Lu': .3, 'Ru': .3, 'ws': 5, 'wu': 26}
        BLOCK = {**GUARD, 'hz': -.7, 'hp': -8, 'sp': -10, 'Lo': -.02, 'Lf': .5, 'Lu': .12, 'Lpo': 1, 'Lpu': -.6, 'Ro': -.02, 'Rf': .56, 'Ru': .0, 'Rpo': 1, 'Rpu': -.6, 'Lt': 0, 'np': -4, 'dp': -8, 'ws': 66}
        ALERT = {**GUARD, 'hz': -.1, 'hp': 4, 'sp': 16, 'cp': 6, 'np': 10, 'dp': 18, 'Lo': .82, 'Lf': .15, 'Lu': -.2, 'Ro': .82, 'Rf': .15, 'Ru': -.2, 'ws': -20, 'wu': 26, 'tp': 12}
    K.GUARD, K.CYCLE = GUARD, CY
    def idle(t): b = s1(t); c = s1(t + .18); w = s1(t * 1 + .4); return {**GUARD, 'hz': GUARD['hz'] - .05 * WT * b, 'hx': .1 * w, 'hr': 1.2 * w, 'sp': GUARD['sp'] + 1.8 * b, 'cp': GUARD.get('cp', 0) + 1.5 * c, 'np': GUARD['np'] - 1.2 * b, 'Lu': GUARD['Lu'] + .03 * c, 'Ru': GUARD['Ru'] + .03 * c, 'Lf': GUARD['Lf'] + .02 * w, 'wu': GUARD.get('wu', 0) + 2.5 * c, 'tw': 7, 'tph': t, 'cl': 2 + 2 * b}
    def gait(name):
        L, st = CY[name]; run = name == 'run'
        def foot(p, amp):       # p 0 = postawienie
            p %= 1; r = L * st
            if p < st: u = p / st; heel = ss(.62, 1, u) * (34 if run else 28); return r * (.5 - u), 0, heel - (0 if run else 10 * (1 - ss(0, .16, u)))
            u = (p - st) / (1 - st); v0 = -L * (1 - st); a = -r / 2; b = r / 2; f = a * (1 + 2 * u) * (1 - u) ** 2 + b * u * u * (3 - 2 * u) + v0 * (u * (1 - u) ** 2 + u * u * (u - 1)); return f, amp * math.sin(math.pi * u ** .85), (34 if run else 28) * (1 - ss(0, .5, u)) + (18 if run else 6) * math.sin(math.pi * u) - (0 if run else 10 * ss(.6, 1, u))
        def fn(t):
            q = dict(GUARD); fr = .12 if run else 0
            for s, o in (('L', 0), ('R', .5)): f, z, p = foot(t + o, (1.25 if run else .55) * (1 if ZB else .8)); q.update({s + 'g': f + fr, s + 'z': z, s + 'p': p, s + 'x': (-.18 if run else -.06) if ZB else (-.35 if run else -.12), s + 'y': 4 if ZB else 14})
            a = s1(t + .25 - st / 2); b = math.cos(TAU * 2 * (t - st / 2))     # a: + lewa noga z przodu; b: środek podporu
            q.update(hy=(-9 if run else -6) * a, sy=(15 if run else 9) * a, hx=(.1 if ZB else .24) * s1(t + .25 - st / 2 + .25), hr=(3 if ZB else 5) * s1(t + .5 - st / 2 + 0), sr=(-3 if ZB else -5) * s1(t + .5 - st / 2), ny=0, dy=0, tph=t, tw=9)
            if run: q.update(hz=(-.5 if ZB else -.42) - .2 * b, hp=-14 if ZB else -12, sp=-22 if ZB else -16, np=16 if ZB else 14, dp=16 if ZB else 12, cl=34)
            else: q.update(hz=(-.36 if ZB else -.28) - .07 * b, hp=-5, sp=-12 if ZB else -8, np=8, dp=7, cl=10)
            if ZB:
                if run: q.update(Lo=.3, Lf=.12 - .42 * a, Lu=-.62 + .1 * a, Lpf=-1, Lpo=.6, Lpu=.2, Ro=.5, Rf=-.35 + .14 * a, Ru=-.42, Rpf=-.6, Rpu=.5, bl=.55)
                else: q.update(Lo=.2, Lf=.36 - .16 * a, Lu=-.42, Ro=.42, Rf=-.05 + .2 * a, Ru=-.66)
            else: k = .42 if run else .24; q.update(Lo=.5, Lf=.22 - k * a, Lu=-.62 + .12 * abs(a), Ro=.5, Rf=.22 + k * a, Ru=-.62 + .12 * abs(a), wu=10 + 4 * b, ws=52)
            return q
        return fn
    wind = keyed(K, [(0, GUARD), (.32, WIND1), (.66, WIND), (1, {**WIND, 'hf': WIND['hf'] - .12, 'sp': WIND['sp'] + 4})])
    def windT(t): q = wind(t); q['cr'] = 1.1 * ss(.55, .8, t) * math.sin(t * 60); return q       # napięcie przed ciosem
    # cios: 0..0,4 zamach do trafienia (chwila obrażeń w 0,4), potem wyhamowanie i powrót do postawy
    strike = keyed(K, [(0, {**WIND, 'hf': WIND['hf'] - .12, 'sp': WIND['sp'] + 4}), (.22, {**HITK, **{k: (WIND[k] * .45 + HITK[k] * .55) for k in ('hf', 'hz', 'hy', 'sp', 'sy') if k in WIND and k in HITK}, 'Lz': .55, 'Lg': HITK['Lg'] * .5, 'Lf': HITK['Lf'], 'Ro': (.32 if ZB else HITK['Ro']), 'Rf': .55, 'Ru': .62, 'Lu': .62 if not ZB else -.2}), (.4, HITK), (.56, FOLLOW), (.72, {**FOLLOW, 'hz': FOLLOW['hz'] + .15}), (1, {**GUARD, 'bl': .4 if ZB else 0})])
    feint = keyed(K, [(0, GUARD), (.35, FEINT), (.6, {**FEINT, 'hf': .6}), (1, GUARD)]); block = lambda t: {**BLOCK, 'hz': BLOCK['hz'] - .04 * s1(t), 'sp': BLOCK['sp'] + 1.2 * s1(t), 'tw': 5, 'tph': t}
    al = keyed(K, [(0, GUARD), (.18, {**GUARD, 'hz': GUARD['hz'] - .35, 'sp': GUARD['sp'] - 12, 'bl': .3}), (.42, ALERT), (.75, {**ALERT, 'sp': ALERT['sp'] + 3}), (1, GUARD)])
    def alert(t): q = al(t); w = ss(.35, .45, t) * (1 - ss(.75, .9, t)); q['dr'] = 6 * w * math.sin(t * 34); q['dy'] = q.get('dy', 0) + 5 * w * math.sin(t * 27); return q
    # uderzenia: pchnięcie w tył (cios z przodu), w przód, w bok; ciało idzie za ciosem, głowa zostaje, broń opada
    k = 1. if ZB else .62
    def hitk(**d): return keyed(K, [(0, GUARD), (.16, {**GUARD, **{n: GUARD.get(n, K.BASE[n]) + v * k for n, v in d.items()}}), (.42, {**GUARD, **{n: GUARD.get(n, K.BASE[n]) + v * k * .45 for n, v in d.items()}}), (1, GUARD)])
    hitB = hitk(hf=-.35, hz=-.15, hp=10, sp=26, cp=8, np=-26, dp=-22, Lu=.35, Lo=.4, Ru=.3, Ro=.25, Rf=.35, wu=22, ws=-20, cl=-14); hitF = hitk(hf=.55, hz=-.3, hp=-14, sp=-24, np=26, dp=24, Lf=-.3, Lu=.2, Lo=.4, Rf=-.35, Ru=.35, wu=26, ws=-25, cl=22)
    hitL = hitk(hx=.35, hr=8, sr=24, cr=8, sy=20, nr=-24, dr=-18, dy=-14, Lu=-.2, Lo=.25, Ro=.4, Ru=.55, wu=14, ws=-14); hitR = hitk(hx=-.35, hr=-8, sr=-24, cr=-8, sy=-20, nr=24, dr=18, dy=14, Ru=-.1, Ro=.25, Lo=.45, Lu=.55, wu=14, ws=-14)
    # utrata równowagi: krok podparcia w kierunku pchnięcia, ramiona łapią balans
    OPEN = dict(Lo=.8, Lf=.25, Lu=.05, Ro=.85, Rf=.1, Ru=.1, Lpu=-.8, Rpu=-.8, wu=30, ws=-10)
    def stag(side):
        F_ = {'B': ({'hf': -.9, 'hz': -.75, 'hp': 14, 'sp': 22, 'np': -20, 'dp': -14, 'Rg': -2.1, 'Rp': 24, 'Lg': .3, 'cl': -10}, {'Rz': .7, 'Rg': -1.2}), 'F': ({'hf': .9, 'hz': -.95, 'hp': -20, 'sp': -26, 'np': 22, 'dp': 18, 'Lg': 2.0, 'Rg': -.9, 'Rp': 40, 'cl': 24}, {'Lz': .7, 'Lg': 1.2}), 'L': ({'hx': .95, 'hz': -.75, 'hr': 14, 'sr': 14, 'nr': -18, 'Lx': 1.5, 'Rx': .1}, {'Lz': .65, 'Lx': .8}), 'R': ({'hx': -.95, 'hz': -.75, 'hr': -14, 'sr': -14, 'nr': 18, 'Rx': 1.5, 'Lx': .1}, {'Rz': .65, 'Rx': .8})}[side]
        a = {**GUARD, **OPEN, **F_[0]}; m_ = {**GUARD, **OPEN, **{n: v * .55 for n, v in F_[0].items()}, **F_[1]}
        if not ZB:
            for n, v in list(a.items()): a[n] = v if n[0] in 'LR' and n[1] in 'gxzpyk' else GUARD.get(n, K.BASE[n]) + (v - GUARD.get(n, K.BASE[n])) * .72
        return keyed(K, [(0, GUARD), (.2, m_), (.42, a), (.62, {**a, 'hz': a['hz'] + .1}), (1, GUARD)])
    # upadki: strona = kierunek padania. Najpierw trafienie, potem uginają się kolana, ciało opada całym ciężarem i nieruchomieje
    LIE = dict(tie=1, gr=1, hz=0, tw=3, cl=0, bl=0)
    OP = dict(Lpo=.4, Lpf=-.4, Lpu=0, Rpo=.4, Rpf=-.4, Rpu=0)
    LB = {**LIE, **OP, 'hp': 86, 'sp': 6, 'np': -6, 'dp': 14, 'dy': 24, 'hf': -1.6, 'Lo': .85, 'Lf': .12, 'Lu': -.1, 'Ro': .7, 'Rf': -.05, 'Ru': .5, 'Lg': .9, 'Lz': 1.1, 'Lk': .5, 'Rg': .15, 'Rz': .1, 'Rx': .5, 'ws': 4, 'wu': 0, 'tp': 0}
    LF = {**LIE, **OP, 'hp': -86, 'sp': 4, 'np': 12, 'dp': 8, 'dy': 40, 'hf': 1.6, 'Lo': .5, 'Lf': .02, 'Lu': .62, 'Ro': .6, 'Rf': -.04, 'Ru': -.55, 'Lg': .1, 'Rg': .5, 'Rz': .9, 'Rx': .5, 'Rk': .5, 'ws': 30, 'wu': 10, 'Lp': 40, 'Rp': 40, 'tp': 0}
    LL = {**LIE, **OP, 'hp': 8, 'hr': 84, 'hx': 1.4, 'sp': -12, 'sr': 6, 'nr': 10, 'dr': 10, 'Lo': .1, 'Lf': .75, 'Lu': .5, 'Ro': -.42, 'Rf': .72, 'Ru': -.25, 'Lg': .6, 'Lz': .7, 'Rg': 1.0, 'Rz': 1.1, 'ws': 36, 'wu': 20, 'Lp': 20, 'Rp': 20}
    if not ZB: LB.update(hp=84, np=-4, dp=0, dy=30, ws=0, wu=0, ty=30); LF.update(hp=-84, np=34, dp=22, dy=18, ws=-30, wu=-14, tp=-14); LL.update(hr=80, nr=-16, dr=-8, dy=34, ws=40, wu=10, ty=20)
    KNEE = {**GUARD, 'hz': -2.05 if ZB else -1.7, 'gr': .001, 'Lg': -.5, 'Rg': -1.2, 'Lz': .1, 'Rz': .1, 'Lp': 62, 'Rp': 66, 'Lx': .25, 'Rx': .25, 'Lk': .25, 'Rk': .25, 'Lo': .4, 'Lf': .1, 'Lu': -.85, 'Ro': .4, 'Rf': .05, 'Ru': -.85, 'ws': 30, 'wu': -6}
    def fall(side):
        E, J1 = {'B': (LB, dict(hp=16, sp=24, np=-24, dp=-18, hf=-.6, hz=-.35, Lo=.6, Lf=.5, Lu=.35, Ro=.65, Rf=.4, Ru=.3)), 'F': (LF, dict(hp=-14, sp=-22, np=26, dp=20, hf=.6, hz=-.5, Lf=-.4, Lu=-.1, Rf=-.4, Ru=0)), 'L': (LL, dict(hr=16, sr=22, nr=-22, hx=.6, hz=-.5, Ro=.8, Ru=.5, Lo=.6, Lu=-.2))}[side]
        a = {**GUARD, **J1, 'wu': 30, 'ws': -6, 'gr': .001}
        if side == 'F' or not ZB:     # ciężki zawsze najpierw pada na kolana
            b = {**KNEE, 'hf': .1 if side != 'B' else -.5, 'hp': {'F': -8, 'B': 10, 'L': 0}[side], 'hr': 10 if side == 'L' else 0, 'sp': {'F': -14, 'B': 14, 'L': -4}[side], 'np': -18 if side == 'F' else 0, 'dp': -14}
            ks = [(0, GUARD), (.12, a), (.36, b), (.46, {**b, 'sp': b['sp'] - 4}), (.72, E), (1, E)]
        else: c = {n: (a.get(n, K.BASE[n]) * .5 + E.get(n, K.BASE[n]) * .5) for n in {**a, **E}}; c.update(gr=.001, hz=-1.5, tie=.35); ks = [(0, GUARD), (.13, a), (.38, c), (.62, E), (1, E)]
        f = keyed(K, ks); t1 = ks[-2][0]
        def g(t): q = f(t); u = max(0, t - t1) / (1 - t1); w = math.exp(-5 * u) * math.sin(u * 13) * (t > t1); q['sp'] = q.get('sp', 0) + 3 * w; q['Lu'] += .1 * w; q['Ru'] += .12 * w; q['dy'] = q.get('dy', 0) * ss(.3, 1, t); return q
        return g
    fL = fall('L')
    # wstawanie po powaleniu: z leżenia przez klęk do postawy
    def rise(E): return keyed(K, [(0, E), (.4, {**KNEE, 'hf': E['hf'] * .4, 'tie': .15, 'gr': .3, 'sp': -20, 'hp': E['hp'] * .12, 'Lu': -.8, 'Lf': .4}), (.7, {**GUARD, 'hz': -1.2, 'sp': -22, 'Lg': .8, 'Rg': -.9, 'Rp': 45}), (1, GUARD)])
    ev = keyed(K, [(0, GUARD), (.35, {**GUARD, 'hx': .5, 'hz': -.5, 'hr': 14, 'sr': 8, 'Lx': .9, 'Lz': .5, 'Rx': -.2, 'Rz': .25, 'Rp': 30, 'cl': 16}), (.75, {**GUARD, 'hx': .2, 'hz': -.95, 'hr': 4, 'Lx': .5, 'sp': -20}), (1, GUARD)])
    # stopa w obrocie w miejscu: dwa drobne kroki
    def turn(t):
        q = dict(GUARD)
        for s, o in (('L', 0), ('R', .5)): u = ((t + o) % 1) / .5; q[s + 'z'] = .42 * math.sin(math.pi * u) if u < 1 else 0; q[s + 'p'] = q.get(s + 'p', 0) + (16 * math.sin(math.pi * u) if u < 1 else 0)
        q['hx'] = .12 * s1(t); return q
    C = {'idle': (3.2 if ZB else 3.8, idle, 1), 'walk': (1.1 if ZB else 1.2, gait('walk'), 1), 'run': (.74 if ZB else .8, gait('run'), 1), 'turn': (.9, turn, 1), 'wind': (1., windT, 0), 'strike': (1., strike, 0), 'feint': (.6, feint, 0), 'block': (1.6, block, 1), 'alert': (1.15, alert, 0), 'evade': (.4, ev, 0), 'evadeR': (.4, lambda t: {**mirror(ev(t)), 'bl': ev(t).get('bl', 0)}, 0),
         'hitB': (.5, hitB, 0), 'hitF': (.5, hitF, 0), 'hitL': (.5, hitL, 0), 'hitR': (.5, hitR, 0), 'stagB': (.7, stag('B'), 0), 'stagF': (.7, stag('F'), 0), 'stagL': (.7, stag('L'), 0), 'stagR': (.7, stag('R'), 0),
         'fallB': (1.25 if ZB else 1.5, fall('B'), 0), 'fallF': (1.35 if ZB else 1.55, fall('F'), 0), 'fallL': (1.25 if ZB else 1.5, fL, 0), 'fallR': (1.25 if ZB else 1.5, lambda t: {**mirror(fL(t)), 'bl': fL(t).get('bl', 0)}, 0)}
    if ZB: C.update(riseB=(.8, rise(LB), 0), riseF=(.8, rise(LF), 0))
    return C
