# LOT: klipy lotu na obręczy z tych samych kluczy co ruch po ziemi (forge_locomotion.py: kąty, znaki, nazwy pól pozy).
#   blender -b --factory-startup --python tools/blender/forge_flight.py -- [--out motion/hero-flight.glb] [--only Orbit,Zenith] [--sheet katalog] [--klatki 8] [--widoki bok,przod]
# Płaszczyzna y=0 to płaszczyzna obręczy, środek obręczy w (0, 0). Stopy stoją w stałych kotwicach (extras.feet): w grze motion/flight.js
# dociska do nich but po zmieszaniu klipów, więc przy zmianie pozy pracują biodra i kolana, a stopa nie jedzie po obręczy.
# Klipy 'air' (Levitate, Reach, Tuck, Alight) mają nogi zawieszone od bioder, bez kotwic.
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_locomotion import *
# postawa bazowa: lewa stopa z przodu, prawa z tyłu i na zewnątrz, klatka otwarta
S0 = dict(BASE, x=0, y=-5, z=-2, hp=3, hy=-12, hr=0, cp=-2, cy=-3, cr=0, np=1, ny=2, nr=0, Lx=12, Lz=9, Lw=6, Lk=4, Rx=-14, Rz=-37, Rw=36, Rk=2, Rp=0,
    Lf=-3, La=15, Lr=8, Le=20, Lv=3, Lc=.34, Lh=14, Rf=-8, Ra=16, Rr=8, Re=20, Rv=3, Rc=.38, Rh=16)
SURF = dict(Lz=17, Lx=12, Rz=-47, Rx=-14, Rw=40, Rp=-20) # szeroki rozkrok w dopalaczu, tylna stopa na śródstopiu
A0 = dict(x=0, y=0, z=0, hy=-6, hr=0, cr=0, nr=0, Lk=4, Rk=2)
def cyk(d, base, ks): return dict(loop=d, keys={t: mix(base, v) for t, v in ks.items()})
AIR = {}
def air(name, d, base, ks, loop=True): AIR[name] = 1; return dict(cyk(d, mix(A0, base), ks), air=True) if loop else dict(dur=d, keys={t: mix(A0, base, v) for t, v in ks.items()}, air=True)
FLY = {
 # zawis: boski spokój; oddech co 4 s, ciężar wędruje między stopami, dłonie otwierają się z opóźnieniem
 'Orbit': cyk(8., {}, {0: {}, 1.6: dict(y=-4.5, x=-.8, cp=-3.4, np=2, Lu=1, Ru=1, La=16.5, Ra=17.5, Lc=.28), 2.6: dict(y=-4.7, x=-1.2, cp=-3, hr=-.8, Lc=.26, Rc=.32, ny=5), 4.: dict(x=0, y=-5.3, cp=-1.8, Rc=.4), 5.6: dict(x=1.2, y=-4.6, cp=-3.6, Lu=1, Ru=1, hr=.9, La=16, Ra=17, ny=-2, Rc=.33), 6.6: dict(x=1., y=-4.8, cp=-3, hr=.7, Lc=.38, ny=-3)}),
 # swobodna postawa: ciężar na tylnej nodze, przednie kolano miękkie, lewa dłoń otwarta na wysokości pasa
 'Stance': cyk(9.6, dict(x=-3.6, z=-8, y=-5.6, hr=-3.6, hy=-20, cr=2.6, cy=-6, cp=-4, ny=8, nr=-2, np=0, Lk=9, Lf=12, La=11, Lr=22, Le=62, Lv=-6, Lc=.22, Lh=6, Rf=-12, Ra=13, Re=16, Rc=.44), {0: {}, 2.: dict(cp=-5.4, y=-5.1, Lu=1, Ru=1, Le=65, Lc=.16), 3.4: dict(cp=-4.6, ny=20, nr=-3, cy=-3, Lc=.2), 5.: dict(cp=-3.8, y=-5.9, ny=17, Le=59, Lc=.34, x=-3.), 6.8: dict(cp=-5.2, Lu=1, Ru=1, y=-5.2, ny=-6, nr=1, cy=-9, Lc=.26), 8.2: dict(ny=-3, cy=-8, cp=-4.4)}),
 # przelot: lekkie pochylenie, kolana amortyzują, przednia ręka prowadzi, tylna równoważy
 'Cruise': cyk(5.6, dict(y=-12, z=1, hp=9, hy=-20, cp=14, cy=-10, np=-6, ny=6, Lf=32, La=26, Lr=4, Le=24, Lc=.2, Lh=8, Rf=-34, Ra=30, Rr=4, Re=26, Rc=.3), {0: {}, 1.3: dict(y=-10.4, cp=12, La=30, Ra=33, x=-1, hr=-1.6, cr=1.4), 2.8: dict(y=-13, cp=15, Lf=27, Rf=-30, x=.4, np=-7), 4.2: dict(y=-11, cp=13, La=23, Ra=35, x=1.2, hr=1.6, cr=-1.6, Lc=.28)}),
 # przelot, odmiana: ciężar bardziej z tyłu, ręce spływają za ciałem, spojrzenie po horyzoncie
 'Glide': cyk(6.8, dict(y=-4, z=-3, hp=-1, hy=-32, cp=2, cy=-18, np=-4, ny=14, Lf=-10, La=27, Lr=2, Le=20, Lc=.24, Lh=8, Rf=-26, Ra=25, Re=18, Rc=.3, Lk=7), {0: {}, 1.7: dict(y=-2.8, cp=.6, La=31, Ra=28, x=-1.4, hr=-2, cr=1.6, ny=20), 3.4: dict(y=-4.8, cp=3, Lf=-4, x=0, ny=16), 5.1: dict(y=-3.4, cp=1, La=24, Ra=31, x=1.2, hr=1.4, cr=-1.8, ny=4)}),
 # nisko nad ziemią: niski środek ciężkości, wzrok przed stopami, ręce szeroko, częste poprawki równowagi
 'Low': cyk(3.2, dict(y=-22, z=-1, hp=18, hy=-20, cp=25, cy=-12, np=-8, ny=8, Lf=26, La=50, Lr=2, Le=30, Lc=.18, Lh=6, Rf=-14, Ra=54, Rr=2, Re=32, Rc=.2, Rh=8, Lk=9, Rk=6), {0: {}, .7: dict(y=-19.5, x=1.6, hr=3, cr=-3, La=42, Ra=62), 1.5: dict(y=-23.5, x=0, cp=27, La=52, Ra=50), 2.3: dict(y=-20.5, x=-1.8, hr=-3, cr=3.4, La=61, Ra=43)}),
 # przyspieszenie: ciało rzuca się w przód, zanim obręcz je pociągnie; ręce zostają z tyłu
 'Ignition': cyk(1.6, dict(y=-24, z=7, hp=24, hy=-16, cp=36, cy=-6, np=-22, ny=4, Lf=-22, La=26, Lr=0, Le=30, Lc=.55, Lh=22, Rf=-44, Ra=30, Re=40, Rc=.6, Rh=26, Lk=7, Rk=6, Rp=-24), {0: {}, .4: dict(y=-25.4, cp=38, La=29), .8: dict(y=-23, cp=35, Ra=33), 1.2: dict(y=-24.6, La=24, cp=37)}),
 # dopalacz: przysiad opływowy, tułów prawie wzdłuż lotu, ramiona wzdłuż ciała, głowa patrzy naprzód
 'Zenith': cyk(4.8, mix(SURF, dict(y=-47, z=-3, hp=40, hy=-12, cp=62, cy=-5, np=-46, ny=3, Lf=-26, La=20, Lr=-6, Le=10, Lv=4, Lc=.3, Lh=8, Rf=-34, Ra=44, Rr=-4, Re=12, Rc=.34, Rh=10, Lk=7, Rk=8)), {0: {}, 1.1: dict(y=-44.5, cp=59.5, La=24, Lf=-22, x=1, hr=2, cr=-2), 2.3: dict(y=-48.5, cp=64, x=0, La=18, Ra=41, Rf=-38), 3.6: dict(y=-45, cp=60, Ra=47, Rf=-29, x=-1, hr=-2.2, cr=2.4)}),
 # hamowanie: biodra za stopy, przednia noga oporowa, tułów przeciwko pędowi, ręce łapią powietrze przed ciałem
 'Brake': cyk(1.6, mix(SURF, dict(Rp=0, Rz=-41, y=-27, z=-17, hp=-8, hy=-24, cp=-15, cy=-12, np=17, ny=8, Lf=52, La=36, Lr=6, Le=26, Lv=-22, Lc=.1, Lh=2, Rf=34, Ra=50, Rr=4, Re=30, Rv=-18, Rc=.12, Rh=4, Rk=10)), {0: {}, .4: dict(y=-29, La=40, cp=-13), .8: dict(y=-26, Ra=55, cp=-16.5), 1.2: dict(y=-28, La=33, Lf=56)}),
 # przechył w lewo: ciężar na lewej (wewnętrznej) nodze, biodra do środka, barki i głowa wyprzedzają skręt, prawa ręka przeciwwagą
 'BankLeft': cyk(3.2, dict(x=5, y=-19, z=2, hp=9, hy=0, hr=9, cp=13, cy=15, cr=17, np=-3, ny=34, nr=5, Lf=-12, La=20, Le=34, Lc=.4, Rf=14, Ra=66, Rr=0, Re=24, Rc=.14, Rh=6, Lk=12, Rk=-4, Rp=-14), {0: {}, .8: dict(y=-17.6, Ra=61, cr=15.4), 1.6: dict(y=-20, La=23, cp=14.5), 2.4: dict(y=-18.4, Ra=70, cr=18)}),
 # przechył w prawo: ciężar na tylnej prawej, przednia noga prostsza, tułów skręca od bioder
 'BankRight': cyk(3.2, dict(x=-6, y=-19, z=-6, hp=8, hy=-34, hr=-9, cp=13, cy=-35, cr=-17, np=-3, ny=-46, nr=-5, Rf=-16, Ra=20, Re=34, Rc=.4, Lf=26, La=64, Lr=0, Le=22, Lc=.14, Lh=6, Rk=10, Lk=-2), {0: {}, .8: dict(y=-17.6, La=60, cr=-15.4), 1.6: dict(y=-20, Ra=23, cp=14.5), 2.4: dict(y=-18.4, La=68, cr=-18)}),
 # szybki zwrot: głęboki przysiad na wewnętrznej nodze, klatka i wewnętrzna ręka otwierają nowy kierunek, biodra dogania reszta
 'TurnLeft': cyk(1.6, dict(x=7, y=-31, z=0, hp=20, hy=10, hr=12, cp=28, cy=36, cr=22, np=-12, ny=58, nr=6, Lf=20, La=56, Lr=-10, Le=30, Lc=.16, Lh=4, Rf=44, Ra=40, Rr=16, Re=62, Rc=.5, Lk=16, Rk=-6, Rp=-30), {0: {}, .4: dict(y=-32.4, La=59), .8: dict(y=-29.8, Ra=43), 1.2: dict(y=-31.6, La=53)}),
 'TurnRight': cyk(1.6, dict(x=-8, y=-31, z=-8, hp=20, hy=-44, hr=-12, cp=28, cy=-58, cr=-22, np=-12, ny=-72, nr=-6, Rf=16, Ra=58, Rr=-10, Re=30, Rc=.16, Rh=4, Lf=48, La=36, Lr=18, Le=60, Lc=.5, Rk=14, Lk=-6), {0: {}, .4: dict(y=-32.4, Ra=61), .8: dict(y=-29.8, La=39), 1.2: dict(y=-31.6, Ra=55)}),
 # wznoszenie: ciało wyciąga się za wzrokiem, mostek w górę, ręce spływają w dół i w tył
 'Climb': cyk(4.4, dict(y=-5.5, z=11, hp=19, hy=-12, cp=21, cy=-6, np=-36, ny=3, Lf=-26, La=17, Lr=0, Le=12, Lc=.26, Lh=8, Rf=-34, Ra=19, Re=14, Rc=.3, Rp=-26), {0: {}, 1.1: dict(y=-4.4, cp=19, La=21, Ra=22), 2.2: dict(y=-6.4, cp=22, x=.9, hr=1.4), 3.3: dict(y=-4.8, cp=19.6, La=15, Ra=25, x=-.8, hr=-1.4)}),
 # ruszenie z zawisu: ciężar spada przed obręcz, przednie kolano bierze napęd, lewy bark i ręka otwierają drogę, prawa odpycha się za plecami
 'Depart': cyk(1.6, dict(y=-17, z=9, x=1, hp=20, hy=-26, cp=25, cy=-32, cr=4, np=-18, ny=26, Lf=58, La=24, Lr=6, Le=34, Lc=.2, Lh=4, Rf=-52, Ra=28, Rr=2, Re=22, Rc=.5, Rh=20, Lk=8, Rk=3, Rp=-32), {0: {}, .4: dict(y=-18.2, cp=27, Lf=62), .8: dict(y=-16.4, Ra=31, cp=24), 1.2: dict(y=-17.6, La=27)}),
 # start: wystrzał w górę; przód ciała patrzy w niebo, więc prawa pięść prowadzi tor, lewa ręka spływa wzdłuż biodra, ciało wyciąga się od śródstopia
 # (ramię najwyżej ok. 110° w przód: dalej kwaternion mieszany z rękami z tyłu skacze na drugą stronę)
 'Launch': cyk(2., dict(y=-5, z=7, x=-1, hp=13, hy=-4, cp=9, cy=20, cr=-5, np=-10, ny=4, nr=3, Rf=100, Ra=12, Rr=-6, Re=9, Rc=.72, Rh=20, Lf=-34, La=20, Lr=0, Le=14, Lc=.34, Lh=10, Rp=-32), {0: {}, .5: dict(cp=7.6, Rf=103, La=23), 1.: dict(y=-6, Re=12, cp=10), 1.5: dict(cp=8, Rf=98, La=18)}),
 # nurkowanie: kolana pod klatkę, biodra cofnięte, ręce rozpostarte za barkami jak lotki
 'Dive': cyk(3.6, dict(y=-34, z=-12, hp=28, hy=-14, cp=34, cy=-6, np=-10, ny=3, Lf=-30, La=46, Lr=-8, Le=20, Lc=.16, Lh=5, Rf=-36, Ra=48, Rr=-8, Re=22, Rc=.18, Rh=6, Lk=10, Rk=10), {0: {}, .9: dict(y=-32, La=51, Ra=43, hr=2, cr=-2.4), 1.8: dict(y=-35, cp=36, La=44), 2.7: dict(y=-33, La=41, Ra=54, hr=-2, cr=2.4)}),
 # stopy wracają na obręcz: ugięcie od kostek po barki, ręce kończą ruch ostatnie; kończy się pozą zawisu
 'Settle': dict(dur=.8, keys={0: mix(S0, dict(y=-7, hp=5, cp=2, La=26, Ra=29, Lf=8, Rf=2)), .1: mix(S0, dict(y=-20, z=-4, hp=15, cp=15, np=-6, La=29, Ra=31, Lf=10, Rf=2, Le=30, Re=30, Lk=9, Rk=7)), .2: mix(S0, dict(y=-22, z=-5, hp=17, cp=21, np=-11, La=23, Ra=25, Lf=0, Rf=-6, Le=30, Re=30, Lk=9, Rk=7)), .46: mix(S0, dict(y=-9, z=-3, hp=6, cp=5, np=-5, La=15, Ra=16, Lf=-7, Rf=-12)), .8: mix(S0)}),
 # lewitacja za tarczą: nogi wiszą swobodnie na różnych wysokościach, lewa dłoń otwarta (barki i ramię prowadzi motion/aureola.js)
 'Levitate': air('Levitate', 6., dict(hp=-3, cp=-3, cy=-8, np=4, ny=6, Lx=3, Lz=27, Ly=80, Lw=8, Lp=-34, Rx=-4, Rz=-7, Ry=95, Rw=14, Rp=-46, Lf=60, La=20, Lr=0, Le=30, Lv=-40, Lc=.1, Lh=2, Rf=-16, Ra=26, Rr=6, Re=30, Rc=.5, Rh=20), {0: {}, 1.5: dict(Lz=30, Ly=77, Rz=-10, cp=-4.4, Lu=1, Ru=1), 3.: dict(Lz=25, Ly=81, Rz=-4, Ry=93, Lp=-28), 4.5: dict(Lz=28, Rz=-9, cp=-4, Rp=-52, Ry=96)}),
 # nogi szukają podparcia: wyprost w dół, przednia pięta i tylne śródstopie, palce w górę
 'Reach': air('Reach', 1.6, dict(hp=4, cp=4, np=12, Lx=1, Lz=13, Ly=96, Lw=6, Lp=-6, Rx=-3, Rz=-17, Ry=95, Rw=30, Rp=-24, Lf=8, La=34, Le=26, Lc=.2, Rf=2, Ra=36, Re=26, Rc=.24), {0: {}, .8: dict(Lz=11, La=37, Ra=33)}),
 # wejście na obręcz po starcie: kolana podciągnięte, obręcz wsuwa się pod stopy
 'Tuck': air('Tuck', 1.6, dict(hp=10, cp=12, np=2, Lx=1, Lz=48, Ly=66, Lw=6, Lp=-8, Rx=-3, Rz=16, Ry=76, Rw=20, Rp=-34, Lf=18, La=42, Le=36, Lc=.24, Rf=-10, Ra=46, Re=34, Rc=.24), {0: {}, .8: dict(Ly=68, La=45)}),
 # zejście z obręczy tuż nad ziemią: krok w dół, stopy szukają gruntu, ręce trzymają równowagę
 'Alight': air('Alight', 2., dict(hp=2, cp=6, np=17, ny=0, Lx=2, Lz=21, Ly=90, Lw=8, Lp=-10, Rx=-4, Rz=-9, Ry=94, Rw=14, Rp=-28, Lf=16, La=38, Lr=4, Le=34, Lc=.2, Rf=4, Ra=44, Rr=4, Re=32, Rc=.22), {0: {}, .7: dict(La=43, Ra=39, Lz=24), 1.4: dict(La=35, Ra=48, Rz=-12)}),
}
def build_fly(only=None):
    out = {}
    for n, c in FLY.items():
        if only and n not in only: continue
        d = c.get('loop') or c['dur']; N = round(d*(15 if d > 2 else 60)); ps = [pose(frames(c['keys'], d*i/N, c.get('loop', 0), S0), c.get('air')) for i in range(N+1)]
        if c.get('loop'): ps[-1] = ps[0]
        ex = {'loop': bool(c.get('loop')), 'air': bool(c.get('air'))}
        if not c.get('air'): # kotwice: kostka i obrót buta w układzie modelu
            P = ps[0].fk(); ex['feet'] = [[round(x, 5) for x in P.H[s+'Foot']]+[round(x, 6) for x in (lambda q: (q.x, q.y, q.z, q.w))(P.D[s+'Foot'] @ R.rot[s+'Foot'])] for s in SIDES]
            drift = max((q.H[s+'Foot']-P.H[s+'Foot']).length for q in ps for s in SIDES)*100
        else: drift = 0
        out['FL_'+n] = (d, ps, ex); print('KLIP', n, d, 's zasięg nogi max', round(max(p.far for p in ps), 3), 'ruch kotwicy', round(drift, 2), 'cm')
    return out
if __name__ == '__main__':
    only = opt('--only').split(',') if opt('--only') else None; clips = build_fly(only)
    if not only or opt('--out'): out = os.path.abspath(opt('--out', os.path.join(ROOT, 'motion', 'hero-flight.glb'))); write_glb(out, R, clips); print('ZAPIS', out, os.path.getsize(out), len(clips))
    if opt('--sheet') or opt('--blend'):
        import hero_sheet; hero_sheet.run(R, clips, opt)
