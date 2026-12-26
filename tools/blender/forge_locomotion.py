# RUCH: klipy ruchu bohatera po ziemi z kluczy (chód, trucht, bieg, sprint, 8 kierunków, postoje, skok, lądowania, hamowanie).
#   blender -b --factory-startup --python tools/blender/forge_locomotion.py -- [--out motion/hero-locomotion.glb] [--blend plik.blend]
#           [--only Walk,Run] [--sheet katalog] [--klatki 8] [--widoki bok,przod] [--px 230]
# Klucze pętli: faza 0..1, 0 = postawienie LEWEJ stopy. Stopa w podporze jedzie do tyłu dokładnie z prędkością biegu (V metrów na cykl),
# przetacza się przez piętę i staw palców; zamach to tor kostki w układzie biodra (kąt nogi, długość nogi), kolano liczy IK.
# Kąty w stopniach: pochylenie/zgięcie + w przód, skręt + w lewo, przechył + w lewo. Długości w cm modelu (wzrost 190).
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hero_fk import *
argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
opt = lambda k, d=None: argv[argv.index(k)+1] if k in argv else d
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
R = Rig(os.path.join(ROOT, 'assets', 'meridian_hero.glb')); SIDES = ('Left', 'Right'); SG = {'Left': 1, 'Right': -1}
TIP = 34 # kąt, przy którym palce zaczynają odrywać się od ziemi
TOE = 15.5 # rozwarcie stóp w pozie wiązania
smooth = lambda x: (lambda t: t*t*(3-2*t))(max(0, min(1, x)))
def footq(s, yaw, pitch, roll=0): return ry(SG[s]*(yaw-TOE)) @ Quaternion(ry(SG[s]*TOE) @ X, RAD(-pitch)) @ rz(roll) # pitch + = palce w górę
def fingers(P, s, curl, thumb=18, spread=0): # curl 0 = prosta dłoń, 1 = pięść; zgięcie w osi dłoni (paliczki wokół osi wiązania X)
    m = R.rot
    for k, d in (('Middle1', 58), ('Middle2', 72), ('Middle3', 50)):
        q = R.rot[s+'Hand'+k]; P.L[s+'Hand'+k] = q @ Quaternion(X, RAD(d*curl)) @ q.inverted()
    for k, d in (('Thumb1', .5), ('Thumb2', .8), ('Thumb3', .8)):
        q = R.rot[s+'Hand'+k]; P.L[s+'Hand'+k] = q @ Quaternion(X, RAD(thumb*d)) @ q.inverted()
def torso(P, hip, chest, head): # hip/chest/head = (pochylenie, skręt, przechył); klatka i głowa bezwzględnie, rozłożone na kręgi
    e = lambda p, y, r: ry(y) @ rx(p) @ rz(-r)
    P.L['Hips'] = e(*hip)
    d = [c-h for c, h in zip(chest, hip)]
    for k, w in (('Spine', .3), ('Spine1', .36), ('Spine2', .34)): P.L[k] = e(*(x*w for x in d))
    n = [h-c for c, h in zip(chest, head)]
    for k, w in (('Neck', .42), ('Head', .58)): P.L[k] = e(*(x*w for x in n))
def arm(P, s, flex, abd, twist, elbow, wrist=0, clav=(0, 0), dev=0): # flex + = ramię w przód, abd + = od tułowia, twist + = przedramię do środka
    g = SG[s]
    P.L[s+'Shoulder'] = ry(-g*clav[0]) @ rz(g*clav[1])
    P.L[s+'Arm'] = rz(g*abd) @ rx(-flex) @ ry(-g*twist)
    P.L[s+'ForeArm'] = rx(-elbow); P.L[s+'Hand'] = rx(-wrist) @ rz(g*dev)
def ankle(s, x, z, yaw, pitch, fw): # położenie kostki, gdy PŁASKI but ma piętę w (x, z); przetacza się przez piętę (palce w górze) albo staw palców
    Q0, Q = footq(s, yaw, 0), footq(s, yaw, pitch); a = R.head[s+'Foot']; base = Vector((x, 0, z))
    h, b, t = R.heel[s], R.ball[s], R.tip[s]
    if pitch > 0: return base + Q @ (a-h), Q
    # odbicie: do TIP stopni przez staw palców, dalej przez czubek buta (palce też odrywają się od ziemi)
    q1 = max(pitch, -TIP); QT = footq(s, yaw, pitch-q1); tip = base+Q0 @ (t-h)
    return tip+QT @ Q0.inverted() @ (Q0 @ (b-t)+footq(s, yaw, q1) @ (a-b)), Q
# ---- pętla chodu/biegu ----
EXT = .988 # największy wyprost nogi podporowej
def low(c, u): # obniżenie miednicy (cm), przy którym noga podporowa sięga ziemi bez rozciągania; liczone w settle()
    d = c.get('_low')
    if not d: return 0
    x = (u % 1)*len(d); i = int(x); return d[i % len(d)]*(1-x+i)+d[(i+1) % len(d)]*(x-i)
def settle(c, N=72):
    c['_low'] = None
    for it in range(3):
        need = []
        for i in range(N):
            P = gait(c, i/N); w = 0
            for s in SIDES:
                if (i/N-(0 if s == 'Left' else .5)) % 1 > c['stance']+.01: continue
                d = P.goal[s]-P.H[s+'UpLeg']; L = (R.l1[s]+R.l2[s])*c.get('ext', EXT); hz2 = d.x*d.x+d.z*d.z
                if d.length > L: w = max(w, -d.y-math.sqrt(max(0, L*L-hz2)))
            need.append(w*100)
        if max(need) < .05: break
        r = 3; top = [max(need[(i+k) % N] for k in range(-r, r+1)) for i in range(N)]; g = [math.exp(-(k/2.)**2) for k in range(-r, r+1)]; sm = [sum(top[(i+k) % N]*g[k+r] for k in range(-r, r+1))/sum(g) for i in range(N)]
        c['_low'] = [a+b for a, b in zip(c['_low'] or [0]*N, sm)]
    return max(c['_low'] or [0])
def gait(c, u):
    P = Pose(R); P.goal = {}; V, st = c['V'], c['stance']; phi = RAD(c.get('dir', 0)); mv = Vector((math.sin(phi), 0, math.cos(phi))); sd = Vector((mv.z, 0, -mv.x))*(-1 if mv.z < -.01 else 1) # ruch i oś rozstawu stóp (przy cofaniu po stronie postaci, inaczej nogi się krzyżują)
    k = lambda n, x=None, d=0: cyc(c[n], u if x is None else x, True) if n in c else d
    P.root = Vector((k('sway'), k('bob')-low(c, u), 0))/100+Vector((0, c['h']-R.head['Hips'].y, c.get('hz', 0)-R.head['Hips'].z))
    torso(P, (c['lean'][0]+k('pitch'), c.get('hyaw', 0)+k('yaw'), k('roll')), (c['lean'][1]+k('cpitch'), k('cyaw'), k('croll')), (c['lean'][2]+k('npitch'), k('nyaw'), k('nroll'))); P.fk()
    far = 0
    for s in SIDES:
        us = (u-(0 if s == 'Left' else .5)) % 1; g = SG[s]; A = P.H[s+'UpLeg']; fy = c['toe']+g*c.get('fyaw', 0)
        off = sd*g*c['track']/100+mv*(ry(c.get('hyaw', 0)) @ (X*g*.108)).dot(mv)*c.get('along', 0)
        def stance(x): # x = faza stopy 0..st
            p = cyc(c['foot'], x) if x <= st+1e-6 else cyc(c['foot'], x); f0 = Quaternion(Y, RAD(g*fy)) @ Vector((0, 0, .11)) # środek podeszwy na torze
            q = off+mv*(c['land']/100-V*x)-f0; return ankle(s, q.x, q.z, fy, p, mv)
        if us <= st: C, Q = stance(us)
        else:
            # zamach: biegunowo względem biodra; końce i prędkości z podpory (ciągłość C1)
            w = (us-st)/(1-st); e = 1e-3
            def polar(C, Hp):
                d = C-Hp; return (math.degrees(math.atan2(d.dot(mv), -d.y)), math.hypot(d.dot(mv), d.y), d.dot(sd))
            def hipat(x): # biodro nogi w fazie x stopy
                uu = x+(0 if s == 'Left' else .5); O = Pose(R); O.root = Vector((k('sway', uu), k('bob', uu)-low(c, uu), 0))/100+Vector((0, c['h']-R.head['Hips'].y, c.get('hz', 0)-R.head['Hips'].z))
                torso(O, (c['lean'][0]+k('pitch', uu), c.get('hyaw', 0)+k('yaw', uu), k('roll', uu)), (0,)*3, (0,)*3); return O.fk().H[s+'UpLeg']
            a0, am = polar(stance(st)[0], hipat(st)), polar(stance(st-e)[0], hipat(st-e)); b0 = polar(stance(0)[0], hipat(1)); bp = polar(stance(e)[0], hipat(1+e)); L = R.l1[s]+R.l2[s]
            sw = c['swing']; T = [0]+sorted(sw)+[1]; out = []
            for i in range(3):
                v = [a0[i]]+[(sw[t][0] if i == 0 else sw[t][1]*L if i == 1 else a0[2]+(b0[2]-a0[2])*smooth(t)-g*c.get('clear', 0)/100*math.sin(math.pi*t)*-1) for t in T[1:-1]]+[b0[i]]
                m = [(a0[i]-am[i])/e*(1-st)]+[0]*(len(T)-2)+[(bp[i]-b0[i])/e*(1-st)]
                for q in range(1, len(T)-1):
                    h0, h1 = T[q]-T[q-1], T[q+1]-T[q]; d0, d1 = (v[q]-v[q-1])/h0, (v[q+1]-v[q])/h1; m[q] = (d0*h1+d1*h0)/(h0+h1)
                q = next((n-1 for n, t in enumerate(T) if t > w), len(T)-2); h = T[q+1]-T[q]; y = (w-T[q])/h; y2, y3 = y*y, y*y*y
                out.append((2*y3-3*y2+1)*v[q]+(y3-2*y2+y)*m[q]*h+(-2*y3+3*y2)*v[q+1]+(y3-y2)*m[q+1]*h)
            th = RAD(out[0]); C = A+mv*math.sin(th)*out[1]-Y*math.cos(th)*out[1]+sd*out[2]
            Q = footq(s, fy, cyc(c['foot'], us))
        P.goal[s] = C; pole = Quaternion(Y, RAD(g*(fy*.8+c.get('knee', 4)))) @ (Z+Vector((0, .15, 0)))
        p = cyc(c['foot'], us); tq = footq(s, fy, max(p, min(0, p+(62 if us <= st else 26)))+(cyc(c['toes'], us) if 'toes' in c else 0)) # palce: w odbiciu zostają na ziemi, w zamachu lekko zgięte
        lag = min(0, p+TIP) # palce w odbiciu leżą, od TIP idą z butem; w zamachu doganiają but
        if us <= st and p < 0: tq = footq(s, fy, lag)
        elif us > st and p < 0: w = smooth((us-st)/.16); tq = footq(s, fy, lag*(1-w)+(p+10)*w)
        far = max(far, P.leg(s, C, pole, Q, tq))
    for s in SIDES: # ręce: krzywa lewej ręki, prawa przesunięta o pół cyklu
        us = u+(0 if s == 'Left' else .5); a = c['arm']; f = lambda n, d=0: cyc(a[n], us, True) if isinstance(a.get(n), dict) else a.get(n, d)
        arm(P, s, f('flex'), f('abd'), f('twist'), f('elbow'), f('wrist'), (f('cf'), f('cu')), f('dev')); fingers(P, s, f('curl', .3), f('thumb', 18))
    P.fk(); P.far = far; return P
half = lambda d: {**d, **{t+.5: v for t, v in d.items()}} # przebieg powtarzany co krok
anti = lambda d: {**d, **{t+.5: -v for t, v in d.items()}} # zmiana znaku co krok
LOOPS = {
 # dostojny chód 1,85 m/s: długi krok od biodra, miednica pracuje, barki przeciwnie, dłonie spóźnione za przedramieniem
 'Walk': dict(V=1.86, dur=1.005, stance=.59, land=49, ext=.997, track=6.5, toe=7, h=1.137, lean=(2.5, .5, 1), clear=1,
    bob=half({.0: -2.3, .05: -2.8, .29: 1.6, .42: -.4}), sway=anti({.12: 1.3, .32: 2.3}), yaw=anti({.0: -10, .30: 5}), roll=anti({.02: 0, .14: -3.6, .34: -1}), pitch=half({.1: 1, .35: -1}),
    cyaw=anti({.06: 7.5, .33: -3}), croll=anti({.16: 1.4}), cpitch=half({.12: .8, .35: -.8}), nyaw=anti({.1: 1.2}), nroll=anti({.2: .6}),
    foot={0: 20, .055: 8, .11: 0, .33: 0, .44: -14, .53: -36, .60: -58, .68: -54, .80: -12, .88: 8, .95: 19}, toes={.0: 6, .1: 0, .8: 0, .93: 9},
    swing={.18: (-20, .87), .45: (1, .885), .72: (22, .965)},
    arm=dict(flex={.02: -25, .27: -4, .52: 20, .78: 0}, abd=7, twist={.05: 4, .55: 12}, elbow={.10: 12, .60: 27}, wrist={.16: -7, .66: 9}, cf={.02: -4, .52: 5}, cu=0, curl={.1: .30, .6: .42}, thumb=16)),
 # trucht/ruch bojowy ~4,2 m/s
 'Jog': dict(V=2.9, dur=.69, stance=.33, land=36, ext=.995, track=4.5, toe=6, h=1.085, lean=(6, 7, 2), clear=.8,
    bob=half({.0: -.4, .14: -3.2, .33: 1.2, .42: 2.3}), sway=anti({.15: 1.6}), yaw=anti({.0: -8, .28: 5}), roll=anti({.13: -3.4, .36: .6}), pitch=half({.12: 1.5, .36: -1.5}),
    cyaw=anti({.02: 10, .30: -5}), croll=anti({.16: 1.8}), cpitch=half({.12: 1.6, .38: -1.2}), nyaw=anti({.06: 1.5}),
    foot={0: 10, .05: 2, .09: 0, .18: 0, .26: -20, .33: -45, .42: -62, .60: -34, .78: 0, .90: 12}, toes={.8: 0, .9: 8},
    swing={.16: (-31, .86), .40: (-10, .64), .62: (22, .69), .84: (30, .90)},
    arm=dict(flex={.02: -42, .27: -8, .52: 26, .78: -4}, abd=10, twist={.02: 4, .52: 15}, elbow={.08: 70, .56: 88}, wrist={.1: -5, .6: 6}, cf={.02: -7, .52: 8}, cu={.02: 2, .52: 0}, curl=.62, thumb=26)),
 # bieg 7 m/s: 1,55 cyklu/s, wyraźny lot, kolano wysoko, pięta pod pośladek, odbicie z wyprostem
 'Run': dict(V=4.5, dur=.645, stance=.172, land=37, ext=.955, track=3, toe=4, h=1.07, lean=(9, 11, 3), clear=.6,
    bob=half({.0: .2, .10: -4.2, .21: .6, .35: 5.0, .44: 3.2}), sway=anti({.1: 1.2}), yaw=anti({.0: -9, .24: 9}), roll=anti({.10: -4, .34: 1.5}), pitch=half({.10: 2, .30: -2.5}),
    cyaw=anti({.0: 14, .25: -11}), croll=anti({.14: 2.2}), cpitch=half({.10: 2, .33: -2}), nyaw=anti({.04: 2}),
    foot={0: 5, .03: 0, .08: -3, .13: -24, .172: -51, .26: -72, .45: -58, .66: -14, .84: 8, .94: 9}, toes={.8: 0, .92: 8},
    swing={.14: (-39, .84), .36: (-20, .50), .56: (18, .545), .72: (34, .70), .88: (34, .92)},
    arm=dict(flex={.0: -60, .25: -16, .5: 30, .75: -8}, abd={.0: 13, .5: 10}, twist={.0: 2, .5: 14}, elbow={.04: 84, .28: 76, .52: 102}, wrist={.1: -6, .6: 5}, cf={.0: -9, .5: 11}, cu={.0: 3, .5: 1}, curl=.72, thumb=30)),
 # sprint 10,9 m/s: tułów pochylony, krok 5,9 m na cykl, długi lot, ręce od biodra do brody
 'Sprint': dict(V=5.9, dur=.543, stance=.142, land=37, ext=.95, track=2, toe=2, h=1.055, lean=(15, 19, 6), clear=.4,
    bob=half({.0: .4, .085: -3.4, .18: .4, .32: 4.4, .43: 3}), sway=anti({.08: .8}), yaw=anti({.0: -12, .23: 13}), roll=anti({.09: -4, .32: 2}), pitch=half({.08: 2, .28: -3}),
    cyaw=anti({.0: 17, .24: -15}), croll=anti({.12: 2.6}), cpitch=half({.09: 2, .3: -2}), nyaw=anti({.04: 2.5}),
    foot={0: -4, .04: -3, .085: -13, .142: -54, .24: -78, .42: -70, .62: -22, .80: 6, .92: 2},
    swing={.12: (-46, .86), .33: (-28, .46), .53: (17, .47), .70: (42, .64), .87: (40, .90)},
    arm=dict(flex={.0: -76, .25: -22, .5: 42, .75: -8}, abd={.0: 14, .5: 9}, twist={.0: 0, .5: 14}, elbow={.03: 94, .27: 70, .5: 106}, wrist={.1: -5, .6: 5}, cf={.0: -12, .5: 14}, cu={.0: 4, .5: 1}, curl=.55, thumb=20)),
}
# ---- ruch kierunkowy (walka, celowanie): klatka piersiowa na cel, nogi niosą w bok/tył. Miednica oddaje najwyżej 28°, krok boczny to krzyżowanie. ----
def side(name, base, **kw): LOOPS[name] = {**base, **kw}
GUARD = dict(flex={.0: -20, .5: 14}, abd=13, twist=16, elbow={.05: 66, .55: 80}, wrist=0, cf={.0: -4, .5: 5}, cu=1, curl=.6, thumb=26)
jogd = dict(LOOPS['Jog'], arm=GUARD, lean=(5, 6, 1), cyaw=anti({.02: 4, .3: -3}), yaw=anti({.0: -5, .28: 4}), nyaw=0 and {}, along=1, toe=5)
jogd.pop('nyaw')
SIDEFOOT = {0: 2, .05: 0, .17: 0, .26: -20, .33: -40, .42: -48, .60: -24, .80: -2, .92: 4}
side('JogFL', jogd, dir=45, V=2.75, dur=.665, hyaw=20, fyaw=26, track=6)
side('JogL', jogd, dir=90, V=2.55, dur=.617, hyaw=26, fyaw=34, track=9, land=31, h=1.075, foot=SIDEFOOT, clear=2, swing={.18: (-29, .88), .42: (-8, .74), .64: (18, .78), .85: (27, .93)})
BACKFOOT = {0: -30, .06: -13, .13: 0, .22: 0, .29: 5, .34: 14, .42: 10, .60: -6, .80: -26, .92: -34}
back = dict(jogd, stance=.34, foot=BACKFOOT, toes={0: 0}, land=33, h=1.07, lean=(4, 6, 1), swing={.18: (-22, .87), .42: (-4, .74), .64: (16, .76), .85: (27, .91)}, pitch=half({.12: 0, .36: 1}), track=6.5)
side('JogBL', back, dir=135, V=2.35, dur=.635, hyaw=-18, fyaw=-20, track=8, clear=1)
side('JogB', back, dir=180, V=2.3, dur=.622, track=7, clear=1.5)
walkd = dict(LOOPS['Walk'], along=1, lean=(3, 2.5, 1), arm=dict(GUARD, flex={.0: -12, .5: 9}, elbow={.05: 38, .55: 50}, curl=.5), cyaw=anti({.06: 3, .33: -1}), yaw=anti({.0: -5, .3: 2}))
side('WalkFL', walkd, dir=45, V=1.62, dur=.95, hyaw=18, fyaw=24, land=43, track=7)
WSIDE = {0: 5, .06: 0, .36: 0, .47: -14, .58: -34, .66: -36, .80: -8, .90: 3}
side('WalkL', walkd, dir=90, V=1.36, dur=.95, hyaw=20, fyaw=28, land=38, track=9.5, foot=WSIDE, toes={0: 0}, clear=2, stance=.58, swing={.2: (-15, .93), .48: (1, .90), .75: (17, .955)})
WBACK = {0: -30, .08: -11, .16: 0, .40: 0, .50: 6, .58: 14, .68: 8, .82: -20, .93: -32}
wback = dict(walkd, foot=WBACK, toes={0: 0}, stance=.58, land=37, h=1.128, swing={.2: (-13, .93), .48: (2, .90), .75: (17, .945)})
side('WalkBL', wback, dir=135, V=1.3, dur=.95, hyaw=-15, fyaw=-17, track=8.5, clear=1)
side('WalkB', wback, dir=180, V=1.3, dur=.95, track=7.5, clear=1)
def mir(P): # odbicie lewo-prawo: ta sama animacja w drugą stronę
    M = Pose(R); f = lambda q: Quaternion((q.w, q.x, -q.y, -q.z)); sw = lambda k: k.replace('Left', '#').replace('Right', 'Left').replace('#', 'Right')
    for k, q in P.L.items(): M.L[sw(k)] = f(q)
    M.root = Vector((-P.root.x, P.root.y, P.root.z)); M.far = getattr(P, 'far', 0); M.fk(); return M

# ---- klipy z poz kluczowych: postoje, skok, lądowanie, hamowanie. Klucz = zmiany względem pozy BASE. ----
# korzeń x y z (cm), miednica hp hy hr, klatka cp cy cr, głowa np ny nr; stopa: x z (pięta, cm), y uniesienie, w skręt, p wychylenie buta, t palce, k kolano na zewnątrz
# ręka: f w przód, a odwiedzenie, t skręt do środka, e łokieć, w nadgarstek, d odchylenie dłoni, c zgięcie palców, h kciuk, s bark w przód, u bark w górę
BASE = dict(x=-1.6, y=0, z=0, hp=1, hy=-3, hr=-1.6, cp=-1, cy=1, cr=1.2, np=1, ny=2, nr=-.4,
    Lx=15.5, Lz=-11, Ly=0, Lw=15, Lp=0, Lt=0, Lk=2, Rx=-12, Rz=-18, Ry=0, Rw=13, Rp=0, Rt=0, Rk=2,
    Lf=1, La=9, Lr=9, Le=17, Lv=2, Ld=2, Lc=.36, Lh=15, Ls=0, Lu=0, Rf=-2, Ra=9, Rr=10, Re=14, Rv=2, Rd=2, Rc=.42, Rh=17, Rs=0, Ru=0)
H0 = 115.1 # wysokość bioder w postoju
def pose(v, air=False):
    P = Pose(R); P.root = Vector((v['x'], v['y']+H0, v['z']))/100-R.head['Hips']+Vector((0, 0, R.head['Hips'].z))+Vector((0, 0, -.005))
    torso(P, (v['hp'], v['hy'], v['hr']), (v['cp'], v['cy'], v['cr']), (v['np'], v['ny'], v['nr'])); P.fk(); P.far = 0
    for s in SIDES:
        q = s[0]; g = SG[s]; yaw = v[q+'w']
        if air: # stopa względem biodra: x bok (cm), z kąt nogi (+ w przód), y długość nogi (%)
            A = P.H[s+'UpLeg']; L = (R.l1[s]+R.l2[s])*v[q+'y']/100; a = RAD(v[q+'z']); C = A+Vector((v[q+'x']/100, -math.cos(a)*L, math.sin(a)*L)); Q = footq(s, yaw, v[q+'p'])
        else: C, Q = ankle(s, v[q+'x']/100, v[q+'z']/100, yaw, v[q+'p'], Z); C = C+Y*v[q+'y']/100
        lag = v[q+'p'] if air else (min(0, v[q+'p']+TIP) if v[q+'p'] < 0 else v[q+'p'])
        P.far = max(P.far, P.leg(s, C, ry(g*(yaw*.75+v[q+'k'])) @ (Z+Y*.15), Q, footq(s, yaw, lag+v[q+'t'])))
        arm(P, s, v[q+'f'], v[q+'a'], v[q+'r'], v[q+'e'], v[q+'v'], (v[q+'s'], v[q+'u']), v[q+'d']); fingers(P, s, v[q+'c'], v[q+'h'])
    return P.fk()
def braked(c, v, t): # stopa hamująca stoi na ziemi, a korzeń jeszcze jedzie: droga D wygasa liniowo przez T sekund (steering: hamowanie)
    D, Tb, on = c['brake']; left = D*max(0, 1-t/Tb)**2
    f = c['front']; k = smooth(t/on) if t < on else 1; v['Lz'] = v['Lz']*(1-k)+(f+left)*k
    e = c['dur']; r0, r1 = e*.42, e*.67; l0, l1 = e*.66, e*.88 # najpierw dostawia się noga zakroczna, potem hamująca
    step = lambda q, a, b, z0, up: v.update({q+'z': z0+(BASE[q+'z']-z0)*smooth((t-a)/(b-a)), q+'y': up*math.sin(math.pi*max(0, min(1, (t-a)/(b-a)))), q+'p': v[q+'p']*(1-smooth((t-a)/(b-a)))-16*math.sin(math.pi*max(0, min(1, (t-a)/(b-a))))})
    if t > r0: step('R', r0, r1, c['rear'], 7)
    if t > l0: step('L', l0, l1, f, 4)
    return v
def frames(keys, t, loop=0, base=BASE):
    out = {}
    for k in base:
        c = {a: p.get(k, base[k]) for a, p in keys.items()}
        out[k] = cyc({a/loop: x for a, x in c.items() if a < loop}, t/loop, True) if loop else line(c, t)
    return out
BR = dict(y=.35, cp=-2.1, Lu=1.1, Ru=1.1, np=1.5, La=10, Ra=10, Le=18.5, Re=15.5) # wdech
def mix(*a): r = {}; [r.update(x) for x in a]; return r
KEYED = {
 # spokojny postój: oddech 3,6 s, ciężar na prawej nodze, dłonie żyją z opóźnieniem
 'Stand': dict(loop=7.2, keys={0: {}, 1.5: mix(BR, dict(x=-1.9, ny=3, Lc=.32, Rc=.40)), 2.1: mix(BR, dict(x=-2.0, cp=-1.8, Lc=.30, Rc=.37, Rv=4)), 3.6: dict(x=-1.4, ny=0, Lc=.40, Rc=.44, Lv=4), 5.1: mix(BR, dict(x=-1.1, ny=-1, cp=-2.3, Lc=.35, Rc=.46)), 5.8: mix(BR, dict(x=-1.2, cp=-1.9, Lc=.33, Rc=.43, Lv=0))}),
 # przeniesienie ciężaru na lewą nogę i z powrotem
 'Shift': dict(dur=6.4, keys={0: {}, .7: dict(x=-2.4, y=-.5, hr=-2.2), 1.7: dict(x=3.4, y=-.2, z=.6, hp=0, hy=4, hr=2.6, cp=-1.5, cy=-1, cr=-1.8, ny=-6, nr=.6, Lf=-3, Rf=3, Re=19, Le=13, Rc=.36, Lc=.44), 2.6: mix(BR, dict(x=3.9, y=.1, z=.6, hp=0, hy=5, hr=3, cy=-2, cr=-2.2, ny=-9, nr=.8, Lf=-3, Rf=4, Re=21, Le=14, Rc=.34, Lc=.48)), 4.2: dict(x=3.6, y=-.1, z=.5, hp=0, hy=4, hr=2.8, cp=-.6, cy=-1, cr=-2, ny=-4, nr=.4, Lf=-2, Rf=3, Re=19, Le=14, Rc=.40, Lc=.42), 5.3: dict(x=-.4, y=-.7, hr=-.4, cr=.2, ny=1), 6.4: {}}),
 # obserwowanie otoczenia: najpierw głowa, potem barki; dłuższe zatrzymanie po każdej stronie
 'Look': dict(dur=7.4, keys={0: {}, .9: dict(ny=24, nr=-2, cy=5, np=-1), 1.5: dict(ny=36, nr=-3, cy=12, hy=0, np=-2, Rf=4, Lf=-4, Lc=.42), 2.8: mix(BR, dict(ny=33, nr=-3, cy=11, hy=0, np=0, Rf=4, Lf=-4)), 3.7: dict(ny=-6, cy=6, np=2, y=-.3), 4.4: dict(ny=-32, nr=3, cy=-9, hy=-5, np=-3, Lf=4, Rf=-5, Rc=.36), 5.8: mix(BR, dict(ny=-29, nr=3, cy=-9, hy=-5, np=-1, Lf=4, Rf=-5)), 6.7: dict(ny=-4, cy=-2), 7.4: {}}),
 # spojrzenie na własną dłoń: podniesienie prawego przedramienia, powolne zaciśnięcie i otwarcie palców
 'Hand': dict(dur=5.2, keys={0: {}, .5: dict(Re=30, Rf=2, Rc=.34, np=2), 1.2: dict(Rf=16, Ra=10, Rr=16, Re=84, Rv=8, Rc=.22, Rh=8, cp=-1, cy=4, np=14, ny=-15, Rs=3), 1.9: dict(Rf=17, Ra=10, Rr=17, Re=88, Rv=10, Rc=.16, Rh=4, cp=-1.6, cy=4, np=15, ny=-16, Rs=3), 2.7: dict(Rf=17, Ra=11, Rr=17, Re=90, Rv=4, Rc=.98, Rh=34, cp=-1.8, cy=4, np=15, ny=-16, Rs=3), 3.3: dict(Rf=16, Ra=11, Rr=16, Re=88, Rv=4, Rc=.95, Rh=33, cp=-2.4, cy=3, np=11, ny=-11, Rs=2, Ru=1), 4.1: dict(Rf=5, Re=44, Rv=0, Rc=.55, np=1, ny=2, cp=-1.6), 5.2: {}}),
 # gotowość: nogi do walki (lewa z przodu, ciężar nisko i pośrodku), ręce opuszczone, napięte
 'Ready': dict(loop=4.2, keys={k: mix(dict(x=0, y=-5.2, z=1, hp=5, hy=-16, hr=0, cp=5, cy=-7, cr=0, np=1, ny=0, Lx=15, Lz=15, Lw=8, Lk=4, Rx=-15, Rz=-31, Rw=38, Rk=4, Rp=0, Lf=6, La=15, Lr=14, Le=38, Lc=.55, Lh=24, Rf=-10, Ra=17, Rr=6, Re=30, Rc=.6, Rh=26), v) for k, v in {0: {}, 1.5: dict(y=-4.9, cp=3.9, Lu=1, Ru=1, La=16, Ra=18, x=.4), 2.1: dict(y=-4.9, cp=4.1, Lu=.9, Ru=.9, x=.5, Lc=.6, Rc=.65), 3.4: dict(x=-.2, y=-5.4)}.items()}),
 # przysiad przed wybiciem (czas = stopień naładowania): biodra w tył i w dół, ręce za plecy
 'Coil': dict(dur=1., keys={0: {}, .12: dict(y=-9, z=-4, hp=12, cp=16, np=-6, Lf=-14, Rf=-16, Le=24, Re=24, La=13, Ra=13, hr=0, x=-.5), .3: dict(x=0, y=-20, z=-9, hp=24, hr=0, cp=30, cy=0, cr=0, np=-16, ny=0, Lf=-34, Rf=-36, La=20, Ra=20, Le=30, Re=30, Lc=.7, Rc=.7, Lk=6, Rk=6),
     1: dict(x=0, y=-38, z=-13, hp=33, hy=0, hr=0, cp=44, cy=0, cr=0, np=-26, ny=0, nr=0, Lf=-50, Rf=-52, La=27, Ra=27, Le=38, Re=38, Lc=1, Rc=1, Lh=32, Rh=32, Lk=10, Rk=10, Lu=2, Ru=2)}),
 # lot skoku: czas = (1 - prędkość pionowa / prędkość wybicia) / 2, więc 0 = oderwanie, .5 = szczyt, 1 = opadanie z tą samą prędkością
 'Air': dict(dur=1., air=True, keys={
     0: dict(x=0, y=3, hp=-4, hy=0, hr=0, cp=-7, cy=0, cr=0, np=-6, ny=0, nr=0, Lx=2, Lz=-7, Ly=99, Lw=6, Lp=-58, Rx=-2, Rz=-10, Ry=99, Rw=6, Rp=-60, Lf=62, La=16, Lr=6, Le=34, Rf=58, Ra=16, Rr=6, Re=36, Ls=5, Rs=5, Lu=5, Ru=5, Lc=.3, Rc=.3),
     .16: dict(x=0, y=3, hp=2, hy=0, hr=0, cp=-3, cy=0, cr=0, np=-4, ny=0, nr=0, Lx=2, Lz=4, Ly=93, Lw=6, Lp=-52, Rx=-2, Rz=-12, Ry=97, Rw=6, Rp=-58, Lf=44, La=30, Lr=4, Le=42, Rf=40, Ra=30, Rr=4, Re=42, Ls=3, Rs=3, Lu=5, Ru=5, Lc=.25, Rc=.25),
     .5: dict(x=0, y=0, hp=12, hy=4, hr=0, cp=9, cy=-3, cr=0, np=4, ny=0, nr=0, Lx=3, Lz=33, Ly=74, Lw=8, Lp=-26, Rx=-3, Rz=-2, Ry=79, Rw=8, Rp=-44, Lf=10, La=44, Lr=8, Le=44, Rf=4, Ra=47, Rr=8, Re=42, Ls=0, Rs=0, Lu=3, Ru=3, Lc=.2, Rc=.2),
     .78: dict(x=0, y=0, hp=8, hy=4, hr=0, cp=11, cy=-3, cr=0, np=9, ny=0, nr=0, Lx=4, Lz=20, Ly=89, Lw=9, Lp=-20, Rx=-4, Rz=-1, Ry=90, Rw=9, Rp=-30, Lf=14, La=38, Lr=6, Le=40, Rf=8, Ra=46, Rr=6, Re=32, Lu=6, Ru=6, Lc=.2, Rc=.2),
     1: dict(x=0, y=0, hp=6, hy=3, hr=0, cp=13, cy=-2, cr=0, np=13, ny=0, nr=0, Lx=5, Lz=13, Ly=95, Lw=10, Lp=-12, Rx=-5, Rz=2, Ry=94, Rw=10, Rp=-16, Lf=20, La=34, Lr=8, Le=38, Rf=14, Ra=41, Rr=6, Re=30, Lu=6, Ru=6, Lc=.28, Rc=.28)}),
 # skok z biegu: wybicie z prawej nogi, wykrok lewą, przelot w rozkroku, lewa noga sięga ziemi
 'LeapL': dict(dur=1., air=True, keys={
     0: dict(x=0, y=3, hp=6, hy=-10, hr=0, cp=7, cy=10, cr=2, np=-2, ny=0, nr=0, Lx=0, Lz=36, Ly=62, Lw=4, Lp=2, Rx=0, Rz=-34, Ry=98, Rw=5, Rp=-62, Lf=-40, La=16, Lr=2, Le=66, Rf=48, Ra=12, Rr=10, Re=84, Ls=-6, Rs=8, Lu=3, Ru=3, Lc=.5, Rc=.5),
     .25: dict(x=0, y=3, hp=8, hy=-14, hr=1, cp=7, cy=11, cr=2, np=-1, ny=0, nr=0, Lx=0, Lz=47, Ly=80, Lw=4, Lp=4, Rx=0, Rz=-46, Ry=88, Rw=5, Rp=-64, Lf=-46, La=30, Lr=0, Le=44, Rf=56, Ra=20, Rr=8, Re=58, Ls=-6, Rs=8, Lu=4, Ru=4, Lc=.35, Rc=.35),
     .5: dict(x=0, y=0, hp=10, hy=-12, hr=1, cp=9, cy=9, cr=1, np=2, ny=0, nr=0, Lx=1, Lz=42, Ly=84, Lw=5, Lp=2, Rx=-1, Rz=-42, Ry=74, Rw=5, Rp=-58, Lf=-34, La=42, Lr=0, Le=38, Rf=42, Ra=32, Rr=6, Re=48, Lu=4, Ru=4, Lc=.3, Rc=.3),
     .78: dict(x=0, y=0, hp=8, hy=-8, hr=0, cp=10, cy=6, cr=0, np=8, ny=0, nr=0, Lx=2, Lz=30, Ly=92, Lw=6, Lp=2, Rx=-2, Rz=-30, Ry=72, Rw=6, Rp=-52, Lf=-20, La=46, Lr=2, Le=40, Rf=30, Ra=40, Rr=6, Re=48, Lu=5, Ru=5, Lc=.35, Rc=.35),
     1: dict(x=0, y=0, hp=7, hy=-6, hr=0, cp=12, cy=5, cr=0, np=11, ny=0, nr=0, Lx=2, Lz=22, Ly=96, Lw=6, Lp=3, Rx=-2, Rz=-26, Ry=70, Rw=6, Rp=-48, Lf=-16, La=40, Lr=4, Le=50, Rf=26, Ra=34, Rr=8, Re=60, Lu=4, Ru=4, Lc=.45, Rc=.45)}),
 # długie opadanie: równowaga rękami i nogami (pętla)
 'Drop': dict(loop=1.5, air=True, keys={k: mix(dict(x=0, y=0, hp=9, hy=3, hr=0, cp=14, cy=-2, cr=0, np=16, ny=0, nr=0, Lx=6, Lz=16, Ly=90, Lw=10, Lp=-16, Rx=-7, Rz=-6, Ry=86, Rw=10, Rp=-32, Lf=16, La=62, Lr=4, Le=30, Rf=8, Ra=66, Rr=4, Re=30, Lu=8, Ru=8, Lc=.15, Rc=.15), v) for k, v in {0: {}, .4: dict(La=70, Ra=58, Lf=22, Rf=0, hr=2, cr=-2, Lz=20, Rz=-2), .75: dict(Ly=86, Ry=90, La=60, Ra=68, Lz=12), 1.15: dict(La=54, Ra=72, Lf=8, Rf=18, hr=-2, cr=2, Rz=-10)}.items()}),
 # miękkie lądowanie: ugięcie do .09 s, tułów dochodzi później niż biodra, ręce opadają ostatnie
 'LandSoft': dict(dur=.62, keys={0: dict(x=0, y=-5, hp=6, hr=0, cp=9, np=8, La=34, Ra=40, Lf=14, Rf=8, Le=30, Re=30, Lu=4, Ru=4), .09: dict(x=0, y=-20, z=-4, hp=19, hr=0, cp=20, cr=0, np=-2, La=30, Ra=32, Lf=2, Rf=0, Le=36, Re=36, Lk=6, Rk=6), .17: dict(x=-.4, y=-17, z=-4, hp=17, hr=-.4, cp=25, np=-10, La=20, Ra=22, Lf=-8, Rf=-10, Le=30, Re=30, Lk=5, Rk=5), .36: dict(y=-5, z=-1, hp=5, cp=8, np=-4, La=12, Ra=12, Lf=-4, Rf=-6), .62: {}}),
 # twarde lądowanie: głęboki przysiad na przedniej nodze, prawa dłoń nad ziemią, chwila bezruchu, wstanie od bioder do głowy
 'LandHard': dict(dur=1.15, keys={0: dict(x=0, y=-8, hp=8, hr=0, cp=12, np=8, Lz=2, Rz=-20, La=48, Ra=50, Lf=10, Rf=6, Le=30, Re=30, Lu=5, Ru=5),
     .08: dict(x=0, y=-42, z=-4, hp=30, hy=-6, hr=0, cp=38, cy=-6, cr=0, np=-8, ny=0, Lz=9, Lk=10, Lx=17, Rx=-15, Rz=-36, Rp=-38, Rk=14, Lf=-14, La=42, Le=40, Rf=26, Ra=20, Re=24, Rr=10, Rc=.15, Lc=.5),
     .20: dict(x=0, y=-52, z=-5, hp=36, hy=-8, hr=0, cp=54, cy=-10, cr=0, np=-24, ny=4, Lz=9, Lk=12, Lx=17, Rx=-15, Rz=-36, Rp=-48, Rk=16, Lf=-34, La=40, Le=34, Rf=50, Ra=14, Re=14, Rr=12, Rc=.1, Lc=.6),
     .40: dict(x=0, y=-49, z=-5, hp=34, hy=-8, hr=0, cp=50, cy=-9, cr=0, np=-30, ny=3, Lz=9, Lk=12, Lx=17, Rx=-15, Rz=-36, Rp=-46, Rk=15, Lf=-30, La=34, Le=36, Rf=46, Ra=14, Re=18, Rr=12, Rc=.2, Lc=.65),
     .72: dict(x=1, y=-18, z=0, hp=14, hy=-4, cp=22, cy=-4, np=-14, Lz=7, Lx=16.5, Rz=-30, Rp=-20, Rx=-14, Lf=-10, La=16, Rf=8, Ra=12, Re=24), .92: dict(y=-4, hp=3, cp=5, np=-3, Lz=0, Ly=1, Rz=-19, Ry=3, Rp=-8), 1.15: {}}),
 # hamowanie: lewa noga wbita przed ciałem (jej tor = droga dobiegu korzenia), biodra za stopą, tułów najpierw w tył, potem dogania i wraca
 'BrakeL': dict(dur=.78, brake=(52, .15, .05), keys={0: dict(y=-5, hp=2, cp=0, Lz=30, Lp=12, Ly=6, Rz=-45, Rp=-40, Rf=22, Re=60, Lf=-22, Le=46),
     .05: dict(x=1, y=-13, z=-6, hp=-11, hy=-14, hr=0, cp=-9, cy=8, np=8, Lz=0, Lp=10, Lx=12, Lw=8, Rz=-44, Rp=-40, Rx=-11, Rk=8, Lf=-32, La=26, Le=44, Rf=40, Ra=20, Re=52, Rr=12),
     .16: dict(x=2, y=-19, z=-7, hp=-5, hy=-13, hr=2, cp=0, cy=7, np=2, Lz=0, Lp=0, Lx=12, Lw=8, Rz=-44, Rp=-34, Rx=-11, Rk=10, Lf=-22, La=34, Le=40, Rf=32, Ra=30, Re=46, Rr=10),
     .32: dict(x=1.5, y=-12, z=2, hp=8, hy=-9, hr=1, cp=15, cy=4, np=-7, Lx=12.5, Lz=0, Lw=10, Rz=-44, Rp=-34, Rx=-11, Rk=6, Lf=6, La=20, Le=30, Rf=10, Ra=20, Re=32), .52: dict(x=.5, y=-3.5, z=1, hp=3, hy=-4, cp=4, np=-2, Lz=-1, Lx=14, Lw=12, Rz=-24, Ry=5, Rp=-20, Rx=-11.5, Lf=-3, Rf=-4), .66: dict(y=-.8, cp=-2, Lz=-4, Lx=15, Rz=-13), .78: {}}, front=26, rear=-44),
 'SkidL': dict(dur=1.02, brake=(80, .15, .05), keys={0: dict(y=-8, hp=4, cp=2, Lz=30, Lp=14, Ly=6, Rz=-45, Rp=-40, Rf=30, Re=70, Lf=-30, Le=50),
     .05: dict(x=1, y=-19, z=-10, hp=-16, hy=-22, hr=0, cp=-13, cy=10, np=12, Lz=0, Lp=12, Lx=11, Lw=6, Rz=-46, Rp=-36, Rx=-13, Rk=12, Lf=-46, La=34, Le=42, Rf=54, Ra=26, Re=44, Rr=10),
     .18: dict(x=2, y=-30, z=-11, hp=-10, hy=-22, hr=3, cp=-3, cy=8, np=3, Lz=0, Lp=0, Lx=11, Lw=6, Rz=-46, Rp=-30, Rx=-13, Rk=14, Lf=-34, La=48, Le=34, Rf=42, Ra=44, Re=38, Rr=8),
     .40: dict(x=2, y=-22, z=2, hp=11, hy=-14, hr=2, cp=23, cy=5, np=-12, Lx=11.5, Lz=0, Lw=8, Rz=-46, Rp=-36, Rx=-12, Rk=8, Lf=14, La=30, Le=30, Rf=14, Ra=28, Re=30), .64: dict(x=1, y=-8, z=2, hp=6, hy=-7, cp=9, np=-6, Lz=0, Lx=13, Lw=10, Rz=-36, Ry=3, Rp=-28, Rx=-11.5, Lf=-4, Rf=-6), .84: dict(y=-1.4, cp=-3, Lz=-3, Lx=14.5, Lw=13, Rz=-13), 1.02: {}}, front=30, rear=-46),
}
FPS = 60
def ps2(ps): # lustro odwraca też role stóp: przesunięcie o pół cyklu przywraca fazę 0 = lewa stopa
    n = len(ps)-1; m = [mir(ps[(i+n//2) % n]) for i in range(n)]; return m+[m[0]]
def build(only=None):
    out = {}
    for n, c in LOOPS.items():
        if only and n not in only: continue
        lw = settle(c); N = max(24, 2*round(c['dur']*FPS/2)); ps = [gait(c, i/N) for i in range(N)]; ps.append(gait(c, 1.)) # ostatnia klatka = pierwsza
        out['ML_'+n] = (c['dur'], ps, {'stride': c['V'], 'stance': c['stance'], 'dir': c.get('dir', 0)})
        if c.get('dir', 0) not in (0, 180): out['ML_'+n[:-1]+'R'] = (c['dur'], ps2(ps), {'stride': c['V'], 'stance': c['stance'], 'dir': -c['dir']})
        print('CYKL', n, 'obniżenie', round(lw, 1), 'cm', 'V', c['V'], 'm', round(c['V']/c['dur'], 2), 'm/s', 'zasięg nogi max', round(max(p.far for p in ps), 3), 'fazy >1:', [round(i/N, 2) for i, p in enumerate(ps) if p.far > 1])
    for n, c in KEYED.items():
        if only and n not in only: continue
        d = c.get('loop') or c['dur']; N = round(d*(15 if d > 3 else FPS)); fr = [frames(c['keys'], d*i/N, c.get('loop', 0)) for i in range(N+1)]
        if 'brake' in c: fr = [braked(c, v, d*i/N) for i, v in enumerate(fr)]
        ps = [pose(v, c.get('air')) for v in fr]
        if c.get('loop'): ps[-1] = ps[0]
        out['ML_'+n] = (d, ps, {'loop': bool(c.get('loop'))})
        if n in ('LeapL', 'BrakeL', 'SkidL'): out['ML_'+n[:-1]+'R'] = (d, [mir(p) for p in ps], {'loop': False})
        print('KLIP', n, d, 's zasięg nogi max', round(max(p.far for p in ps), 3))
    return out
if __name__ == '__main__':
    only = opt('--only').split(',') if opt('--only') else None; clips = build(only)
    if not only or opt('--out'): out = os.path.abspath(opt('--out', os.path.join(ROOT, 'motion', 'hero-locomotion.glb'))); write_glb(out, R, clips); print('ZAPIS', out, os.path.getsize(out), len(clips))
    if opt('--sheet') or opt('--blend'):
        import hero_sheet; hero_sheet.run(R, clips, opt)
