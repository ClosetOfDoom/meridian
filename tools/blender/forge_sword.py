# SOL INVICTUS: klipy szermierki bohatera (pełny szkielet, 60 kl./s) -> motion/sword-moves.glb.
# blender -b --factory-startup --python tools/blender/forge_sword.py -- [--only Dawn,Zenith] [--air] [--out plik.glb|-] [--blend plik.blend] [--sheet katalog] [--views przod,bok,gora] [--frames 12] [--miecz A.glb]
# Miecz prowadzi ruch, ciało go niesie: klucze opisują biodra, tułów, głowę, stopy oraz CHWYT (G, punkt na rękojeści) i KIERUNEK KLINGI (B)
# (G w układzie klatki piersiowej, więc skręt bioder i tułowia naprawdę napędza cięcie; B w układzie postaci, tylko w kluczu trafienia w układzie klatki). Ręka powstaje z IK; obrót klingi wokół własnej osi
# (którą krawędzią tnie) wybiera programowanie dynamiczne: krawędź w kierunku ruchu, nadgarstek i skręt przedramienia w granicach anatomii.
# Klucze: H biodra (cm lewo, góra, przód; stopnie pochylenie, skręt w lewo, przechył w prawo), S tułów (p, y, r), D głowa względem kierunku patrzenia (p, y, r),
#   G i B (lewo, góra, przód; metry od środka barków / kierunek), L lewa dłoń (jak G), T chwyt oburęczny 0..1, FL/FR stopy (cm lewo, przód, góra; skręt w lewo; pięta w górę), P łokieć prawy.
# Czas trafienia i długość każdego klipu = tabela moves w motion/duel.js (balans bez zmian): ostrze mija kierunek "w przód" dokładnie w chwili trafienia.
import bpy, sys, os, math
import numpy as np
from mathutils import Vector, Quaternion, Matrix
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..', 'assets'))
import hero_rig as R, grip_pose as GP
argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
opt = lambda k, d=None: argv[argv.index(k)+1] if k in argv else d
FPS = 60; W = R.W; eul = R.eul
# postawa bojowa: lewa noga lekko z przodu, prawa z tyłu na zewnątrz, prawa ręka nisko, klinga w dół, w przód i na zewnątrz
SL, SR = (1, 10, 0, 6, 0), (-3, -13, 0, -28, 0)
GD = dict(H=(-1, -3.2, -1, 1, -14, 0), S=(1, 4, 0), D=(0, 0, 0), G=(-.40, -.60, .13), B=(-.64, -.60, .48), L=(.33, -.60, .05), T=0, FL=SL, FR=SR, P=(-.75, -.35, -.55))
g = lambda **k: {**GD, **k}
CL = {
 # 01 lekkie cięcie poziome z prawej do lewej
 'Dawn': (.31, {0: g(),
  .15: dict(H=(-4, -6, -5, 2, -30, 1), S=(-2, -34, 3), G=(-.40, -.10, .02), B=(-.62, .30, -.72), L=(.22, -.22, .34), FR=(-3, -13, 0, -34, 0), FL=(1, 10, 1, 6, 0)),
  .235: dict(H=(0, -8, 1, 4, -8, 1), S=(2, -22, 2), G=(-.40, -.08, .22), B=(-.92, .12, .18), L=(.28, -.24, .22), FL=(2, 20, 0, 4, 0)),
  .31: dict(H=(3, -8, 6, 6, 14, 0), S=(5, 8, 0), G=(-.12, -.10, .48), B=(-.32, 0, .95), L=(.34, -.34, .02), FL=(2, 24, 0, 4, 0), FR=(-3, -13, 0, -20, 14)),
  .385: dict(H=(5, -7, 7, 5, 28, -1), S=(5, 27, -2), G=(.12, -.13, .42), B=(.80, -.10, .58), L=(.36, -.42, -.12), FR=(-3, -13, 0, -8, 24)),
  .47: dict(H=(5, -6, 6, 4, 32, -1), S=(4, 32, -2), G=(.17, -.17, .34), B=(.97, -.22, .05), L=(.36, -.44, -.12)),
  .62: dict(H=(3, -5, 3, 3, 16, 0), S=(3, 18, 0), G=(.08, -.30, .36), B=(.86, -.42, .28), L=(.35, -.50, -.04), FL=(2, 20, 0, 5, 0), FR=(-3, -13, 0, -16, 10))}),
 # 02 cięcie powrotne: z niskiej lewej w górę na prawo, z końca pierwszego ciosu
 'Zenith': (.34, {0: g(H=(5, -6, 6, 4, 28, -1), S=(4, 28, -2), G=(.12, -.24, .34), B=(.90, -.38, .15), L=(.35, -.46, -.08), FL=(2, 22, 0, 4, 0), FR=(-3, -13, 0, -10, 18)),
  .17: dict(H=(6, -11, 2, 8, 34, -2), S=(10, 32, -3), G=(.12, -.38, .28), B=(.78, -.56, -.30), L=(.30, -.38, .02), FR=(-3, -13, 0, -8, 16)),
  .265: dict(H=(2, -8, 5, 5, 12, 0), S=(4, 14, 0), G=(.08, -.30, .42), B=(.84, -.44, .32), L=(.32, -.30, .14)),
  .34: dict(H=(-2, -4, 7, 2, -10, 1), S=(-1, -10, 1), G=(-.14, -.04, .50), B=(.28, .16, .95), L=(.30, -.22, .20), FR=(-4, -8, 0, -20, 6)),
  .415: dict(H=(-4, -1, 5, -2, -24, 2), S=(-5, -26, 3), G=(-.38, .20, .36), B=(-.62, .62, .48), L=(.28, -.26, .22), FR=(-4, -8, 0, -28, 0), FL=(2, 22, 0, 4, 8)),
  .53: dict(H=(-4, -1, 3, -3, -28, 2), S=(-6, -30, 3), G=(-.44, .24, .24), B=(-.70, .70, .14), L=(.28, -.30, .20)),
  .66: dict(H=(-3, -3, 1, 0, -24, 1), S=(-3, -20, 2), G=(-.43, .06, .22), B=(-.72, .62, .10), L=(.30, -.40, .14), FL=(2, 18, 0, 5, 0))}),
 # 03 ukośne cięcie kończące: znad prawego barku w dół na lewo, z wypadem prawej nogi
 'Crown': (.292, {0: g(H=(-4, -2, 2, -2, -26, 2), S=(-5, -26, 3), G=(-.42, .20, .20), B=(-.60, .76, .06), L=(.28, -.24, .24), FL=(2, 18, 0, 5, 0), FR=(-4, -10, 0, -28, 0)),
  .13: dict(H=(-6, -9, -8, -4, -44, 4), S=(-12, -38, 6), G=(-.36, .30, .02), B=(-.40, .62, -.66), L=(.16, -.06, .40), FR=(-5, -8, 6, -30, 0), FL=(2, 18, 0, 0, 0)),
  .215: dict(H=(0, -9, 5, 5, -12, 1), S=(0, -20, 3), G=(-.32, .27, .28), B=(-.52, .82, .16), L=(.28, -.20, .24), FR=(-6, 26, 4, -8, -8)),
  .292: dict(H=(4, -11, 13, 11, 14, -1), S=(12, 8, -2), G=(-.10, -.02, .50), B=(-.16, .30, .94), L=(.35, -.36, -.02), FR=(-6, 42, 0, -4, 0), FL=(3, 10, 0, 14, 22)),
  .365: dict(H=(7, -17, 16, 15, 32, -3), S=(20, 27, -5), G=(.12, -.30, .42), B=(.72, -.40, .57), L=(.42, -.36, -.06), FL=(3, 10, 0, 18, 34)),
  # dobieg: masa ostrza ciągnie bark i biodra jeszcze za cel, dopiero potem nogi hamują i ciało się podnosi
  .44: dict(H=(8, -19, 17, 16, 42, -4), S=(21, 36, -7), G=(.19, -.36, .30), B=(.94, -.33, .02), L=(.46, -.30, -.10), FL=(3, 10, 0, 22, 38)),
  .56: dict(H=(5, -13, 13, 11, 30, -2), S=(13, 25, -3), G=(.13, -.42, .32), B=(.90, -.38, .22), L=(.42, -.40, -.06), FL=(3, 10, 0, 18, 26)),
  .75: dict(H=(1, -6, 7, 4, 10, 0), S=(5, 9, 0), G=(-.10, -.46, .34), B=(.18, -.34, .92), L=(.34, -.54, -.02), FL=(3, 12, 0, 12, 8), FR=(-6, 36, 0, -10, 0))}),
 # 04 ciężkie cięcie oburącz znad głowy
 'Fall': (.32, {0: g(H=(-3, -2, 1, -2, -20, 1), S=(-4, -18, 1), G=(-.32, .20, .24), B=(-.40, .88, .20), L=(.16, -.05, .34), T=.0, FL=(2, 16, 0, 5, 0), FR=(-4, -12, 0, -26, 0)),
  .17: dict(H=(0, 1, -7, -8, -4, 0), S=(-16, -4, 0), D=(-4, 0, 0), G=(-.05, .40, .10), B=(-.06, .30, -.95), T=1, FL=(2, 12, 0, 4, 10), FR=(-4, -14, 0, -20, 16)),
  .255: dict(H=(0, -5, 5, 5, 0, 0), S=(2, 0, 0), D=(0, 0, 0), G=(-.05, .36, .30), B=(-.02, .92, .30), T=1, FL=(3, 30, 3, 3, -8), FR=(-4, -14, 0, -18, 14)),
  .32: dict(H=(0, -14, 14, 13, 3, 0), S=(16, 2, 0), G=(-.05, -.04, .47), B=(0, .22, .97), T=1, FL=(3, 36, 0, 3, 0), FR=(-4, -14, 0, -16, 28)),
  .385: dict(H=(0, -20, 16, 17, 4, 0), S=(26, 3, 0), D=(-6, 0, 0), G=(-.04, -.38, .38), B=(.02, -.50, .86), T=1, FR=(-4, -14, 0, -14, 38)),
  .54: dict(H=(0, -21, 16, 17, 4, 0), S=(26, 3, 0), G=(-.04, -.42, .35), B=(.02, -.58, .81), T=1),
  .78: dict(H=(-1, -11, 9, 8, -4, 0), S=(11, 0, 0), D=(0, 0, 0), G=(-.22, -.46, .30), B=(-.18, -.52, .83), L=(.18, -.46, .28), T=0, FL=(3, 28, 0, 5, 0), FR=(-4, -14, 0, -22, 18))}),
 # 06 cios w lewo: głęboki wypad w bok, pełne wahnięcie bioder
 'West': (.29, {0: g(H=(-3, -3, 1, -1, -24, 1), S=(-3, -24, 2), G=(-.42, .06, .16), B=(-.74, .56, -.10), L=(.26, -.24, .28), FL=(2, 16, 0, 5, 0), FR=(-4, -11, 0, -28, 0)),
  .13: dict(H=(-7, -9, -3, 5, -40, 3), S=(4, -40, 5), G=(-.42, -.16, .02), B=(-.66, .10, -.75), L=(.20, -.20, .36), FL=(12, 14, 4, 20, 0)),
  .215: dict(H=(2, -11, 3, 7, -10, 0), S=(6, -24, 2), G=(-.40, -.16, .22), B=(-.95, 0, .10), L=(.30, -.26, .20), FL=(24, 18, 0, 30, 0), FR=(-4, -11, 0, -20, 10)),
  .29: dict(H=(9, -14, 6, 8, 20, -3), S=(8, 8, -3), G=(-.12, -.15, .48), B=(-.32, 0, .95), L=(.36, -.36, .0), FR=(-4, -11, 0, -8, 26)),
  .36: dict(H=(13, -14, 6, 7, 40, -5), S=(7, 30, -6), G=(.12, -.14, .42), B=(.80, .02, .58), L=(.37, -.42, -.14), FR=(-4, -11, 0, 0, 34)),
  .48: dict(H=(14, -13, 5, 6, 48, -5), S=(6, 38, -6), G=(.17, -.10, .33), B=(.99, .08, .02), L=(.37, -.44, -.14)),
  .72: dict(H=(9, -8, 4, 4, 24, -2), S=(4, 20, -2), G=(.08, -.30, .36), B=(.84, -.44, .28), L=(.35, -.50, -.04), FR=(-4, -11, 0, -12, 14), FL=(22, 18, 0, 26, 0))}),
 # 07 cios w prawo: bekhend z lewego biodra z wypadem prawej nogi
 'East': (.28, {0: g(H=(1, -4, 2, 2, 4, 0), S=(2, 8, 0), G=(-.10, .02, .40), B=(.40, .70, .50), L=(.30, -.26, .24), FL=(2, 18, 0, 5, 0), FR=(-4, -11, 0, -24, 0)),
  .125: dict(H=(6, -9, -2, 6, 36, -3), S=(6, 40, -4), G=(.14, -.12, .32), B=(.93, .05, -.32), L=(.28, -.40, .04), FR=(-14, -8, 4, -30, 0)),
  .205: dict(H=(0, -11, 3, 7, 12, 0), S=(5, 20, 0), G=(.08, -.12, .44), B=(.95, 0, .30), L=(.30, -.28, .18), FR=(-28, 2, 0, -46, 0), FL=(2, 18, 0, 0, 8)),
  .28: dict(H=(-8, -13, 6, 7, -16, 3), S=(3, -8, 2), G=(-.18, -.08, .50), B=(.26, .04, .96), L=(.28, -.20, .24), FL=(2, 18, 0, -6, 20)),
  .35: dict(P=(-.35, -.85, -.35), H=(-13, -13, 6, 5, -36, 5), S=(0, -28, 5), G=(-.44, -.02, .34), B=(-.76, .10, .64), L=(.24, -.18, .30), FL=(2, 18, 0, -12, 30)),
  .47: dict(P=(-.35, -.85, -.35), H=(-14, -12, 5, 3, -44, 5), S=(-3, -36, 6), G=(-.50, .06, .22), B=(-.96, .24, .02), L=(.24, -.22, .28)),
  .72: dict(P=(-.35, -.85, -.35), H=(-9, -8, 3, 2, -28, 2), S=(0, -16, 2), G=(-.45, -.26, .20), B=(-.74, -.22, .56), L=(.30, -.42, .14), FL=(2, 18, 0, 0, 10), FR=(-26, 0, 0, -44, 0))}),
 # 05 pchnięcie w głębokim wypadzie (LPM w celowaniu po dwóch cięciach: salwa promieni z czubka)
 'Arc': (.243, {0: g(H=(-3, -3, 0, -1, -26, 1), S=(-3, -24, 2), G=(-.40, -.02, .20), B=(-.40, .62, .60), L=(.24, -.24, .32), FL=(2, 16, 0, 5, 0), FR=(-4, -12, 0, -30, 0)),
  .125: dict(H=(-3, -8, -11, 3, -40, 1), S=(2, -34, 1), G=(-.38, -.15, .08), B=(.10, .10, .97), L=(.14, -.10, .48), FL=(2, 14, 4, 4, 0), P=(-.7, -.2, -.7)),
  .19: dict(H=(0, -12, 6, 8, -10, 0), S=(4, -10, 0), G=(-.24, -.10, .36), B=(.05, .06, .99), L=(.28, -.16, .20), FL=(3, 38, 2, 2, -8)),
  .243: dict(H=(1, -16, 18, 11, 16, 0), S=(8, 22, 0), G=(-.10, -.06, .56), B=(-.34, .04, .94), L=(.36, -.22, -.16), FL=(3, 46, 0, 2, 0), FR=(-4, -12, 0, -30, 26)),
  .33: dict(H=(1, -17, 20, 12, 19, 0), S=(9, 25, 0), G=(-.09, -.07, .57), B=(.14, -.04, .99), L=(.37, -.24, -.20), FR=(-4, -12, 0, -30, 32)),
  .64: dict(H=(-1, -8, 8, 4, -6, 0), S=(3, -4, 0), G=(-.34, -.34, .32), B=(-.30, -.28, .90), L=(.33, -.46, .04), FL=(3, 34, 0, 4, 0), FR=(-4, -12, 0, -28, 14), P=(-.75, -.35, -.55))}),
 # 12 ładowanie: zaparte nogi, tułów zwinięty, klinga za prawym barkiem; po .5 s lekkie drżenie i dalsze skręcanie
 'Focus': (0, {0: g(H=(-4, -3, 1, -1, -26, 1), S=(-4, -26, 2), G=(-.42, .10, .20), B=(-.62, .74, .10), L=(.26, -.20, .28), FL=(2, 18, 0, 5, 0), FR=(-4, -11, 0, -28, 0)),
  .2: dict(H=(-5, -12, -4, 5, -38, 2), S=(4, -28, 3), G=(-.30, -.10, .16), B=(-.44, .66, -.60), L=(-.06, -.12, .34), T=.6, FL=(8, 22, 0, 14, 0), FR=(-10, -20, 3, -40, 0)),
  .45: dict(H=(-6, -17, -6, 7, -44, 2), S=(8, -30, 4), D=(2, 0, 0), G=(-.27, -.16, .16), B=(-.42, .56, -.71), T=1, FL=(8, 22, 0, 14, 0), FR=(-10, -24, 0, -46, 0)),
  .9: dict(H=(-7, -19, -7, 8, -48, 2), S=(10, -31, 4), D=(3, 0, 0), G=(-.27, -.18, .15), B=(-.40, .50, -.77), T=1),
  1.5: dict(H=(-7, -20, -7, 9, -50, 2), S=(11, -32, 4), D=(3, 0, 0), G=(-.27, -.19, .15), B=(-.40, .47, -.79), T=1)}),
 'Nova': (.176, {0: g(H=(-7, -20, -7, 9, -50, 2), S=(11, -32, 4), D=(3, 0, 0), G=(-.27, -.19, .15), B=(-.40, .47, -.79), T=1, FL=(8, 22, 0, 14, 0), FR=(-10, -24, 0, -46, 0)),
  .10: dict(H=(-1, -15, 6, 8, -14, 0), S=(6, -24, 2), D=(0, 0, 0), G=(-.36, .10, .24), B=(-.70, .66, -.12), T=.6, FL=(8, 34, 2, 8, -6), FR=(-10, -24, 0, -34, 14)),
  .176: dict(H=(5, -15, 17, 12, 18, -1), S=(12, 10, -2), G=(-.12, 0, .50), B=(-.26, .24, .94), T=.0, L=(.33, -.30, .06), FL=(8, 40, 0, 6, 0), FR=(-10, -24, 0, -12, 34)),
  .25: dict(H=(9, -18, 19, 14, 42, -3), S=(17, 32, -5), G=(.12, -.28, .42), B=(.74, -.46, .48), L=(.37, -.42, -.18), FR=(-10, -24, 0, 0, 42)),
  .37: dict(H=(10, -19, 19, 13, 52, -3), S=(17, 40, -5), G=(.17, -.36, .32), B=(.92, -.38, -.05), L=(.37, -.44, -.18)),
  .56: dict(H=(10, -18, 18, 12, 50, -3), S=(16, 38, -5), G=(.17, -.36, .32), B=(.92, -.38, -.02), L=(.37, -.45, -.16)),
  .89: dict(H=(4, -9, 9, 5, 20, -1), S=(6, 18, -1), G=(.02, -.42, .34), B=(.62, -.58, .52), L=(.35, -.54, -.02), FL=(7, 34, 0, 8, 0), FR=(-10, -20, 0, -18, 18))}),
 # 08 cofające się cięcie obronne (S): ciężar na tylną nogę, tułów prosty, ostrze zamiata przed sobą
 'Retreat': (.31, {0: g(),
  .15: dict(H=(-4, -7, -10, -5, -22, 1), S=(-6, -26, 2), G=(-.40, -.02, .10), B=(-.70, .55, -.45), L=(.22, -.18, .36), FR=(-6, -34, 0, -34, 0), FL=(1, 8, 2, 6, 0)),
  .235: dict(H=(-2, -9, -14, -5, -4, 1), S=(-4, -12, 1), G=(-.38, -.02, .28), B=(-.86, .30, .38), L=(.28, -.22, .24), FL=(1, -4, 3, 6, 0)),
  .31: dict(H=(0, -10, -17, -4, 10, 0), S=(-2, 6, 0), G=(-.12, -.12, .48), B=(-.28, 0, .96), L=(.34, -.32, .04), FL=(1, -8, 0, 6, 0)),
  .385: dict(H=(1, -10, -18, -3, 20, 0), S=(-1, 22, -1), G=(.10, -.24, .42), B=(.74, -.30, .60), L=(.35, -.42, -.10), FL=(1, -8, 0, 6, 4)),
  .47: dict(H=(1, -10, -18, -2, 22, 0), S=(0, 25, -1), G=(.13, -.28, .36), B=(.88, -.40, .24), L=(.35, -.44, -.10)),
  .62: dict(H=(-1, -7, -12, 0, 2, 0), S=(1, 8, 0), G=(-.10, -.42, .34), B=(.36, -.56, .74), L=(.34, -.52, 0), FL=(1, -2, 0, 6, 0), FR=(-5, -28, 0, -32, 0))}),
 # 09 cięcie wznoszące (G): z przysiadu pionowo w górę, wyjście na palce
 'Rising': (.34, {0: g(),
  .18: dict(H=(-2, -20, -2, 16, -18, 0), S=(16, -20, 2), D=(-6, 0, 0), G=(-.30, -.48, .16), B=(-.30, -.66, -.62), L=(.24, -.30, .34), FL=(2, 16, 0, 5, 0)),
  .27: dict(H=(0, -14, 5, 8, -6, 0), S=(8, -8, 0), G=(-.24, -.44, .36), B=(-.14, -.86, .42), L=(.28, -.32, .20), FR=(-4, -6, 0, -18, 10)),
  .34: dict(H=(1, -3, 9, 1, 6, 0), S=(-2, 6, 0), D=(-4, 0, 0), G=(-.14, -.10, .50), B=(.04, .02, 1), L=(.32, -.40, .02), FL=(2, 18, 0, 5, 6), FR=(-4, -4, 0, -12, 16)),
  .41: dict(H=(0, 3, 8, -6, 8, 0), S=(-14, 8, 0), D=(-10, 0, 0), G=(-.16, .32, .36), B=(.02, .90, .42), L=(.34, -.46, -.10), FL=(2, 18, 0, 5, 20), FR=(-4, -4, 0, -10, 28)),
  .52: dict(H=(0, 4, 6, -8, 6, 0), S=(-17, 6, 0), G=(-.18, .40, .24), B=(-.02, .98, .05), L=(.34, -.46, -.12)),
  .66: dict(H=(0, -2, 3, -2, -6, 0), S=(-6, -6, 0), D=(-2, 0, 0), G=(-.30, .14, .26), B=(-.30, .88, .30), L=(.33, -.50, -.02), FL=(2, 16, 0, 5, 0), FR=(-4, -8, 0, -22, 6))}),
 # 11 zejście: ostrze pionowo w dół, oburącz, ciało nad klingą
 'Dive': (.32, {0: g(T=0, L=(.10, .0, .34), G=(-.24, .20, .30), B=(-.20, .90, .30), P=(-.75, .1, -.4)),
  .15: dict(P=(-.95, .35, 0), H=(0, -4, -2, -6, 0, 0), S=(-14, 0, 0), D=(8, 0, 0), G=(-.05, .30, .30), B=(0, .45, .89), T=1, FL=(4, 6, 24, 4, 20), FR=(-5, -16, 34, -12, 40)),
  .32: dict(H=(0, -6, 2, 12, 0, 0), S=(8, 0, 0), D=(10, 0, 0), G=(-.04, .02, .42), B=(0, -.93, .36), T=1, FL=(5, 8, 34, 4, 25), FR=(-6, -22, 42, -12, 48)),
  .78: dict(H=(0, -6, 2, 14, 0, 0), S=(10, 0, 0), D=(10, 0, 0), G=(-.04, -.02, .41), B=(0, -.95, .30), T=1, FL=(5, 8, 34, 4, 25), FR=(-6, -22, 42, -12, 48))}),
 # 13 parada: klinga ukosem przed ciałem w .06 s, lewa dłoń podpiera płaz, potem odbicie na zewnątrz
 'Parry': (.243, {0: g(H=(-1, -4, 0, 0, -10, 0), S=(0, -6, 0), G=(-.26, -.20, .34), B=(.30, .70, .60), L=(.20, .02, .36)),
  .07: dict(H=(-1, -8, -4, -2, -8, 0), S=(-3, -8, 0), G=(-.20, -.16, .40), B=(.62, .78, .10), L=(.13, .17, .44), FL=(2, 12, 0, 5, 0), FR=(-5, -20, 0, -34, 0)),
  .24: dict(H=(-1, -9, -5, -2, -10, 0), S=(-3, -9, 0), G=(-.20, -.15, .39), B=(.62, .78, .08), L=(.13, .18, .43)),
  .33: dict(H=(-3, -6, 4, 2, -24, 1), S=(0, -20, 2), G=(-.42, .02, .36), B=(-.10, .97, .20), L=(.26, -.14, .30), FL=(2, 20, 0, 5, 0)),
  .43: dict(P=(-.35, -.85, -.35), H=(-3, -6, 4, 2, -28, 1), S=(0, -24, 2), G=(-.48, .02, .26), B=(-.56, .82, .10), L=(.28, -.22, .24)),
  .64: dict(P=(-.35, -.85, -.35), H=(-2, -4, 1, 1, -18, 0), S=(1, -4, 0), G=(-.42, -.38, .18), B=(-.58, -.12, .70), L=(.32, -.48, .10), FR=(-4, -16, 0, -30, 0))}),
 # 14 kontra: skręt z niskiej pozycji i cięcie z lewej w górę przez cel
 'Counter': (.28, {0: g(H=(6, -14, 0, 10, 36, -2), S=(10, 36, -3), G=(.10, -.34, .30), B=(.86, -.48, -.10), L=(.28, -.40, .06), FL=(2, 20, 0, 10, 0), FR=(-6, -14, 0, -10, 20)),
  .13: dict(H=(6, -19, 0, 13, 46, -3), S=(14, 42, -4), G=(.12, -.38, .28), B=(.80, -.52, -.32), L=(.26, -.40, .06)),
  .21: dict(H=(1, -15, 8, 9, 12, 0), S=(8, 18, 0), G=(.06, -.30, .43), B=(.88, -.34, .34), L=(.30, -.26, .18), FR=(-10, 16, 3, -30, -6)),
  .28: dict(H=(-4, -11, 14, 4, -16, 2), S=(2, -8, 2), G=(-.18, -.06, .50), B=(.22, .16, .96), L=(.28, -.18, .26), FR=(-12, 26, 0, -34, 0), FL=(2, 20, 0, 0, 22)),
  .35: dict(P=(-.35, -.85, -.35), H=(-7, -8, 15, 0, -36, 4), S=(-5, -30, 4), G=(-.42, .22, .34), B=(-.66, .58, .48), L=(.24, -.20, .30), FL=(2, 20, 0, -8, 32)),
  .47: dict(P=(-.35, -.85, -.35), H=(-8, -7, 14, -2, -42, 4), S=(-7, -36, 5), G=(-.46, .28, .22), B=(-.74, .66, .08), L=(.24, -.24, .28)),
  .72: dict(P=(-.35, -.85, -.35), H=(-5, -6, 8, 1, -26, 2), S=(-1, -14, 2), G=(-.45, -.20, .18), B=(-.72, -.10, .62), L=(.30, -.42, .14), FL=(2, 20, 0, 4, 10), FR=(-11, 18, 0, -36, 0))}),
 # 15 cios z uniku: z głębokiego przysiadu, nisko, z obrotem bioder
 'Dodge': (.31, {0: g(H=(-6, -22, -2, 16, -34, 4), S=(14, -26, 6), G=(-.42, -.30, .06), B=(-.72, -.10, -.66), L=(.24, -.28, .32), FL=(8, 16, 0, 14, 0), FR=(-16, -20, 0, -40, 0)),
  .16: dict(H=(-7, -26, -3, 18, -42, 4), S=(16, -34, 6), G=(-.42, -.28, .02), B=(-.62, .0, -.78), L=(.20, -.24, .36), FL=(8, 20, 2, 12, 0)),
  .24: dict(H=(0, -25, 6, 17, -8, 1), S=(16, -20, 2), G=(-.40, -.22, .22), B=(-.94, .10, .15), L=(.28, -.26, .22), FL=(9, 32, 0, 10, 0)),
  .31: dict(H=(5, -23, 12, 16, 18, -1), S=(14, 8, 0), G=(-.12, -.18, .48), B=(-.30, .06, .95), L=(.35, -.34, .0), FR=(-16, -20, 0, -20, 28)),
  .385: dict(H=(8, -19, 13, 12, 36, -3), S=(8, 28, -3), G=(.12, -.10, .42), B=(.80, .14, .56), L=(.36, -.40, -.14), FR=(-16, -20, 0, -8, 36)),
  .47: dict(H=(8, -16, 12, 9, 40, -3), S=(5, 32, -3), G=(.17, -.06, .34), B=(.97, .20, .06), L=(.36, -.43, -.14)),
  .62: dict(H=(5, -10, 7, 5, 18, -1), S=(3, 18, 0), G=(.08, -.28, .36), B=(.86, -.40, .28), L=(.35, -.50, -.04), FL=(6, 24, 0, 8, 0), FR=(-12, -18, 0, -22, 14))}),
 # 16 przyzwanie: dłoń otwiera się przy lewym biodrze, zaciska na świetle, wyciąga ostrze łukiem i opuszcza do postawy
 'Summon': (0, {0: g(H=(0, -1, 0, 0, 0, 0), S=(0, 0, 0), G=(-.32, -.58, .06), B=(-.2, -.75, .60), FL=(0, 2, 0, 3, 0), FR=(0, -2, 0, -6, 0), grip=0),
  .14: dict(H=(1, -4, 1, 3, 12, 0), S=(4, 16, 0), D=(6, 0, 0), G=(-.06, -.38, .32), B=(.50, -.20, .74), L=(.26, -.44, .22), grip=.15),
  .36: dict(H=(0, -4, 1, 2, 2, 0), S=(2, 4, 0), D=(3, 0, 0), G=(-.12, -.18, .42), B=(.30, .62, .70), L=(.30, -.42, .18), grip=1),
  .53: dict(P=(-.35, -.85, -.35), H=(-1, -3, 0, -1, -12, 0), S=(-3, -10, 1), D=(0, 0, 0), G=(-.40, .02, .34), B=(-.42, .86, .28), L=(.32, -.46, .12), FL=SL, FR=(-2, -8, 1, -18, 0), grip=1),
  .70: dict(P=(-.35, -.85, -.35), H=(-1, -4, -1, 1, -18, 0), S=(1, -4, 1), G=(-.46, -.34, .22), B=(-.68, -.12, .70), L=(.33, -.56, .07), FR=SR, grip=1),
  .85: g(grip=1)}),
 # 17 odwołanie: krótkie strząśnięcie w dół, uniesienie, dłoń otwiera się, a klinga gaśnie od czubka
 'Dismiss': (0, {0: g(grip=1),
  .14: dict(H=(-1, -3, -1, 0, -18, 0), S=(0, -4, 1), G=(-.42, -.42, .16), B=(-.62, .10, .70), L=(.33, -.58, .06), grip=1),
  .27: dict(H=(-1, -4, 0, 2, -12, 0), S=(2, 2, 0), D=(4, -6, 0), G=(-.38, -.62, .16), B=(-.34, -.80, .48), grip=1),
  .42: dict(H=(-1, -3, 0, 1, -8, 0), S=(1, 2, 0), D=(5, -8, 0), G=(-.36, -.50, .24), B=(-.10, -.70, .70), grip=.9),
  .58: dict(H=(0, -2, 0, 0, -4, 0), S=(0, 1, 0), D=(3, -4, 0), G=(-.35, -.48, .24), B=(-.06, -.70, .70), grip=.25, FL=(0, 6, 0, 4, 0), FR=(-1, -7, 0, -16, 0)),
  .80: dict(H=(0, -.5, 0, 0, 0, 0), S=(0, 0, 0), D=(0, 0, 0), G=(-.32, -.62, .05), B=(-.10, -.80, .58), L=(.32, -.62, .02), grip=0, FL=(0, 0, 0, 0, 0), FR=(0, 0, 0, 0, 0))}),
 # 18 postawa bojowa (pętla z oddechem)
 'Guard': (0, {0: g(), .9: dict(H=(-1.4, -3.8, -1, 1.4, -14.5, 0), S=(-.4, 4.4, 0), D=(.4, 1.5, 0), G=(-.402, -.593, .135), B=(-.65, -.585, .48), L=(.332, -.594, .054)),
  2.0: dict(H=(-.6, -2.9, -1, .8, -13.6, 0), S=(1.6, 3.6, 0), D=(-.4, -1.5, 0), G=(-.400, -.606, .128), B=(-.64, -.61, .47), L=(.330, -.604, .048)), 3.0: g()}),
 # 19 ruch bojowy: ostrze za sobą, jeden cykl kroku (0 = kontakt lewej stopy, prawa ręka wtedy z przodu)
 'Move': (0, {0: g(H=(0, 0, 0, 0, 0, 0), S=(6, 6, 0), G=(-.42, -.50, .10), B=(-.34, -.46, -.62), FL=(0, 0, 0, 0, 0), FR=(0, 0, 0, 0, 0), P=(-.6, 0, -.8)),
  .30: dict(S=(6, -6, 0), G=(-.44, -.52, -.10), B=(-.36, -.30, -.86)), .60: g(H=(0, 0, 0, 0, 0, 0), S=(6, 6, 0), G=(-.42, -.50, .10), B=(-.34, -.46, -.62), P=(-.6, 0, -.8))}),
 # postawa w locie: ostrze wzdłuż ciała, za sobą
 'Fly': (0, {0: g(H=(0, 0, 0, 0, 0, 0), S=(0, -4, 0), G=(-.42, -.54, -.04), B=(-.30, -.62, -.62), FL=(0, 0, 0, 0, 0), FR=(0, 0, 0, 0, 0), P=(-.6, 0, -.8)),
  1.4: dict(G=(-.425, -.53, -.05), B=(-.31, -.58, -.66)), 2.8: g(H=(0, 0, 0, 0, 0, 0), S=(0, -4, 0), G=(-.42, -.54, -.04), B=(-.30, -.62, -.62), P=(-.6, 0, -.8))})}
AIR = ['Dawn', 'Zenith', 'Crown', 'Fall', 'West', 'East', 'Arc', 'Focus', 'Nova', 'Parry', 'Counter', 'Rising', 'Dodge']  # wersje z nogami w powietrzu: Air_*
# Walka w powietrzu (motion/aerial.js -> motion/sword-air.glb): cięcia kierunkowe w czasie Świtu (trafienie .31 s), pchnięcie z doskoku, beczka i szarża.
# Kierunek czyta się z całego ciała: przechył bioder idzie w stronę cięcia, bo w locie nie ma podłoża, od którego można się odepchnąć.
# A = nogi w powietrzu: 0..1 podkurczone, 0..-1 wyciągnięte za ciałem. Klipy tylko powietrzne: --only Left,Right,Up,Down,Thrust,Roll,Charge --out motion/sword-air.glb
SKY = {
 'Left': (.31, {0: g(H=(-3, -2, 0, 0, -18, 3), S=(-2, -18, 3), G=(-.42, .02, .14), B=(-.74, .50, -.25), L=(.26, -.24, .28), A=(0,)),
  .15: dict(H=(-6, -2, -3, 4, -38, 10), S=(2, -38, 6), G=(-.42, .10, .02), B=(-.62, .42, -.66), L=(.20, -.16, .36), A=(.35,)),
  .235: dict(H=(1, -2, 2, 6, -8, -4), S=(5, -22, 0), G=(-.40, -.04, .22), B=(-.95, .16, .16), L=(.30, -.24, .20)),
  .31: dict(H=(6, -3, 5, 8, 20, -14), S=(8, 8, -6), G=(-.12, -.13, .48), B=(-.32, -.02, .95), L=(.36, -.34, .02), A=(.1,)),
  .385: dict(H=(9, -3, 5, 7, 38, -21), S=(7, 28, -9), G=(.12, -.22, .42), B=(.78, -.26, .56), L=(.38, -.40, -.16)),
  .47: dict(H=(10, -3, 4, 6, 44, -23), S=(6, 35, -10), G=(.17, -.24, .33), B=(.94, -.34, .02), L=(.38, -.42, -.16)),
  .62: dict(H=(5, -2, 2, 3, 20, -9), S=(4, 18, -4), G=(.08, -.32, .36), B=(.84, -.46, .28), L=(.35, -.50, -.04), A=(0,))}),
 'Right': (.31, {0: g(H=(1, -2, 1, 2, 6, -2), S=(2, 10, -2), G=(-.08, 0, .40), B=(.46, .68, .48), L=(.30, -.26, .24), A=(0,)),
  .15: dict(H=(5, -2, -2, 5, 38, -10), S=(5, 40, -6), G=(.14, -.10, .32), B=(.92, .18, -.34), L=(.28, -.40, .04), A=(.35,)),
  .235: dict(H=(0, -2, 2, 6, 10, 4), S=(5, 18, 0), G=(.07, -.10, .44), B=(.93, .06, .34), L=(.30, -.28, .18)),
  .31: dict(H=(-6, -3, 5, 6, -18, 14), S=(3, -8, 6), G=(-.18, -.08, .50), B=(.24, .02, .97), L=(.28, -.20, .24), A=(.1,)),
  .385: dict(P=(-.35, -.85, -.35), H=(-10, -3, 5, 4, -36, 21), S=(0, -28, 9), G=(-.44, -.04, .34), B=(-.76, .04, .64), L=(.24, -.18, .30)),
  .47: dict(P=(-.35, -.85, -.35), H=(-11, -3, 4, 3, -42, 23), S=(-2, -34, 10), G=(-.49, .02, .22), B=(-.97, .16, .04), L=(.24, -.22, .28)),
  .62: dict(P=(-.35, -.85, -.35), H=(-6, -2, 2, 2, -24, 9), S=(0, -14, 4), G=(-.45, -.28, .20), B=(-.74, -.24, .56), L=(.30, -.42, .14), A=(0,))}),
 # w górę: z podkurczenia, ciało prostuje się i wygina za ostrzem
 'Up': (.31, {0: g(H=(-2, -3, 0, 6, -10, 0), S=(6, -10, 0), G=(-.36, -.44, .14), B=(-.42, -.55, -.30), L=(.28, -.34, .24), A=(.2,)),
  .15: dict(H=(-2, -7, -4, 24, -18, 0), S=(18, -20, 2), D=(-8, 0, 0), G=(-.30, -.50, .14), B=(-.30, -.60, -.70), L=(.24, -.28, .36), A=(1,)),
  .235: dict(H=(0, -4, 4, 12, -6, 0), S=(8, -8, 0), G=(-.24, -.44, .36), B=(-.14, -.86, .42), L=(.28, -.32, .20), A=(.6,)),
  .31: dict(H=(1, 1, 8, -4, 6, 0), S=(-4, 6, 0), D=(-6, 0, 0), G=(-.14, -.10, .50), B=(.04, .02, 1), L=(.32, -.40, .02), A=(.15,)),
  .385: dict(H=(0, 5, 7, -18, 8, 0), S=(-16, 8, 0), D=(-12, 0, 0), G=(-.16, .32, .36), B=(.02, .90, .42), L=(.34, -.46, -.12), A=(0,)),
  .47: dict(H=(0, 6, 5, -22, 6, 0), S=(-19, 6, 0), G=(-.18, .40, .24), B=(-.02, .98, .05), L=(.34, -.46, -.16)),
  .62: dict(H=(0, 0, 2, -5, -6, 0), S=(-6, -6, 0), D=(-2, 0, 0), G=(-.30, .14, .26), B=(-.30, .88, .30), L=(.33, -.50, -.02), A=(.1,))}),
 # w dół: oburącz znad głowy, ciało składa się nad klingą
 'Down': (.31, {0: g(H=(-2, 0, 0, -3, -14, 0), S=(-5, -14, 0), G=(-.30, .16, .26), B=(-.36, .90, .16), L=(.16, -.05, .34), T=0, A=(0,)),
  .16: dict(H=(0, 4, -6, -20, -4, 0), S=(-20, -4, 0), D=(8, 0, 0), G=(-.05, .40, .10), B=(-.06, .30, -.95), T=1, A=(.5,)),
  .245: dict(H=(0, 0, 3, 4, 0, 0), S=(0, 0, 0), D=(4, 0, 0), G=(-.05, .36, .30), B=(-.02, .92, .30), T=1),
  .31: dict(H=(0, -4, 9, 24, 3, 0), S=(17, 2, 0), G=(-.05, -.04, .47), B=(0, .22, .97), T=1, A=(.2,)),
  .375: dict(H=(0, -7, 10, 36, 4, 0), S=(27, 3, 0), D=(-14, 0, 0), G=(-.04, -.38, .38), B=(.02, -.50, .86), T=1, A=(.55,)),
  .48: dict(H=(0, -7, 9, 38, 4, 0), S=(27, 3, 0), G=(-.04, -.42, .35), B=(.02, -.58, .81), T=1),
  .62: dict(H=(-1, -3, 4, 14, -4, 0), S=(11, 0, 0), D=(0, 0, 0), G=(-.22, -.46, .30), B=(-.18, -.52, .83), L=(.18, -.46, .28), T=0, A=(.1,))}),
 # doskok: ciało w jednej linii z klingą, pchnięcie prosto w cel i przejście barkiem
 'Thrust': (.31, {0: g(H=(-2, 0, 0, 14, -20, 0), S=(2, -20, 1), D=(-4, 0, 0), G=(-.42, -.24, .02), B=(-.30, .10, .90), L=(.24, -.24, .32), A=(0,)),
  .15: dict(P=(-.7, -.2, -.7), H=(-2, 0, -6, 30, -36, 0), S=(4, -34, 1), D=(-14, 0, 0), G=(-.40, -.20, -.02), B=(-.05, .06, 1), L=(.16, -.06, .48), A=(.1,)),
  .245: dict(H=(0, 0, 4, 36, -8, 0), S=(6, -8, 0), D=(-16, 0, 0), G=(-.26, -.10, .34), B=(.02, -.02, 1), L=(.30, -.20, .10), A=(-.8,)),
  .31: dict(H=(1, 0, 12, 34, 14, 0), S=(8, 22, 0), D=(-14, 0, 0), G=(-.10, -.04, .56), B=(-.34, .10, .94), L=(.38, -.30, -.26)),
  .40: dict(H=(1, 0, 13, 28, 20, 0), S=(9, 26, 0), G=(-.08, -.06, .57), B=(.14, -.04, .99), L=(.38, -.32, -.28), A=(-.8,)),
  .62: dict(H=(0, 0, 4, 8, -4, 0), S=(3, -4, 0), D=(0, 0, 0), G=(-.34, -.34, .32), B=(-.30, -.28, .90), L=(.33, -.46, .04), P=(-.75, -.35, -.55), A=(.05,))}),
 # beczka (unik): sam obrót wokół osi lotu robi gra, klip zwija ciało i trzyma klingę przy boku
 'Roll': (0, {0: g(A=(0,)), .10: dict(H=(0, 3, -2, 16, -10, 0), S=(20, -10, 0), D=(6, 0, 0), G=(-.24, -.34, .28), B=(-.36, .62, -.70), L=(.10, -.26, .36), A=(1,)),
  .30: dict(H=(0, 3, -2, 18, -14, 0), S=(22, -12, 0), D=(6, 0, 0), G=(-.24, -.34, .28), B=(-.38, .60, -.70), L=(.10, -.26, .36), A=(1,)), .50: g(H=(0, 0, 0, 2, -8, 0), S=(2, -4, 0), A=(0,))}),
 # szarża i mrugnięcie bojowe: grot przed sobą, lewa ręka z tyłu, nogi w linii; pętla
 'Charge': (0, {0: g(H=(0, 0, 0, 42, -14, 0), S=(4, -16, 0), D=(-22, 0, 0), G=(-.22, .02, .46), B=(.02, .05, 1), L=(.40, -.40, -.26), A=(-1,)),
  .5: dict(H=(0, .6, 0, 43, -15, .8), S=(4.5, -17, 0), G=(-.222, .024, .455), B=(.025, .06, 1)), 1.0: g(H=(0, 0, 0, 42, -14, 0), S=(4, -16, 0), D=(-22, 0, 0), G=(-.22, .02, .46), B=(.02, .05, 1), L=(.40, -.40, -.26), A=(-1,))})}
CL.update(SKY)

# Miednica rusza pierwsza: ruch bioder wyprzedza resztę o LEAD s, a kręgosłup oddaje różnicę, więc klatka piersiowa, dłoń i klinga
# idą dokładnie tym samym torem i w tym samym czasie (chwila trafienia bez zmian), a między biodrami i barkami powstaje skręt jak u szermierza.
LEAD = .030
def pelvis_first(tr, ts):
    end = ts[-1]; H, S_ = [], []; s0 = lambda k, t: sample(tr[k], t) if k in tr else GD[k]
    for t in ts:
        d = LEAD*max(0, min(1, t/.07, (end-t)/.16)); h, h1, s = s0('H', t), s0('H', min(end, t+d)), s0('S', t); H.append((t, h1)); S_.append((t, (s[0]+h[3]-h1[3], s[1]+(h[4]-h1[4])/YAW, s[2]+h[5]-h1[5])))
    tr['H'], tr['S'] = H, S_
# Głębszy zamach: w kluczach przed cięciem biodra skręcają się mocniej, siadają i cofają ciężar na tylną nogę (Crown ma to we własnych kluczach).
COIL = ('Dawn', 'Zenith', 'East', 'West', 'Retreat', 'Counter')
def coil(name, keys, strike):
    if name in COIL:
        for t, k in keys.items():
            if 0 < t < strike-.1 and 'H' in k: h = k['H']; k['H'] = (h[0], h[1]-2.5, h[2]-2.5, h[3], h[4]*1.22, h[5]*1.2)
def tracks(keys):
    out = {}
    for t, k in keys.items():
        for p, v in k.items(): out.setdefault(p, []).append((t, v if isinstance(v, tuple) else (v,)))
    return out
def sample(tr, t):
    """Hermite: zerowa styczna na końcach i w ekstremach, ograniczona (bez przestrzelenia) w środku"""
    if t <= tr[0][0]: return tr[0][1]
    if t >= tr[-1][0]: return tr[-1][1]
    i = next(i for i in range(len(tr)-1) if tr[i+1][0] > t); (ta, a), (tb, b) = tr[i], tr[i+1]; h = tb-ta; u = (t-ta)/h; out = []
    for c in range(len(a)):
        def tan(j):
            if j == 0 or j == len(tr)-1: return 0
            d0 = (tr[j][1][c]-tr[j-1][1][c])/(tr[j][0]-tr[j-1][0]); d1 = (tr[j+1][1][c]-tr[j][1][c])/(tr[j+1][0]-tr[j][0])
            return 0 if d0*d1 <= 0 else 2*d0*d1/(d0+d1)*1.15
        m0, m1 = tan(i)*h, tan(i+1)*h; u2, u3 = u*u, u*u*u; out.append((2*u3-3*u2+1)*a[c]+(u3-2*u2+u)*m0+(-2*u3+3*u2)*b[c]+(u3-u2)*m1)
    return tuple(out)

bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; sc.render.fps = FPS
hero = R.Hero(); S0 = hero.S0; PB = hero.PB; ANK = {s: S0[s+'Foot'].translation.copy() for s in ('Left', 'Right')}
print('POZA barki', [round(x, 3) for x in hero.neck], 'kostki', [[round(x, 3) for x in ANK[s]] for s in ANK], 'ręka', [round(x, 3) for x in hero.len['Right']])
SOCK = hero.sock; SR3 = SOCK.to_3x3(); NPHI = 48; YAW = .8
def blade_mat(B, ref, phi):
    z = B.normalized(); x = (ref-z*ref.dot(z)).normalized(); x = Quaternion(z, phi) @ x; return Matrix((x, z.cross(x), z)).transposed()

def body(tr, t, air):
    """tułów, głowa, nogi; zwraca układ klatki piersiowej (obrót, środek barków)"""
    hero.reset(); v = lambda k: sample(tr[k], t) if k in tr else GD[k]; h, s, d = v('H'), v('S'), v('D')
    hero.turn('Hips', eul(*h[3:]), W((h[0]/100, h[1]/100, h[2]/100)))
    for b, k in (('Spine', .28), ('Spine1', .36), ('Spine2', .36)): hero.turn(b, eul(s[0]*k, s[1]*k*YAW, s[2]*k))
    # głowa patrzy na cel: kierunek świata, szyja oddaje resztę skrętu
    want = eul(d[0], d[1]+.10*(h[4]+s[1]), d[2]).to_matrix() @ S0['Head'].to_3x3(); n0 = hero.wm('Neck').to_quaternion(); n1 = (eul(d[0]*.5, .45*(h[4]+s[1]), 0).to_matrix() @ S0['Neck'].to_3x3()).to_quaternion(); hero.setw('Neck', n0.slerp(n1, .6)); hero.setw('Head', want)
    for sd, k in (('Left', 'FL'), ('Right', 'FR')):
        f = v(k); sg = 1 if sd == 'Left' else -1; ay = h[4]*.35 if air else 0; q = eul(0, f[3], 0)
        if air:  # w powietrzu: jedna noga podkurczona z przodu, druga ciągnie się z tyłu, reagują na skręt bioder
            lead = sd == 'Left'; tw = math.sin(math.radians(h[4])); a_ = sample(tr['A'], t)[0] if 'A' in tr else 0; tk = max(0, a_); st = max(0, -a_); base = Vector((sg*.10, (-.16 if lead else .24)-sg*.10*tw-tk*(.16 if lead else .30)+st*(.70 if lead else .36), (-.74 if lead else -.80)+h[1]*.0022+tk*(.34 if lead else .26)+st*(.18 if lead else .22))); hp = hero.wm('Hips').translation; ank = hp+eul(0, ay, 0) @ base; rot = eul(38 if lead else 58, ay+sg*4, 0).to_matrix() @ S0[sd+'Foot'].to_3x3(); toe = 0
        else:
            pivot = S0[sd+'ToeBase'].translation; r = eul(f[4], 0, 0); a0 = ANK[sd]; heel = pivot+r @ (a0-pivot) if f[4] > 0 else a0+Vector((0, 0, 0)); ank = Vector((a0.x, a0.y, 0))+q @ (heel-Vector((a0.x, a0.y, 0)))+W((f[0]/100, f[2]/100, f[1]/100)); rot = q.to_matrix() @ r.to_matrix() @ S0[sd+'Foot'].to_3x3(); toe = -max(0, f[4])*.8
        knee = eul(0, (h[4]*.35 if not air else ay)+f[3]*.6, 0) @ Vector((sg*.22, -1, .12)); hero.leg(sd, ank, rot, toe, knee)
    C = hero.wm('Spine2').to_3x3() @ S0['Spine2'].to_3x3().transposed(); c = hero.wm('Spine2') @ (S0['Spine2'].inverted() @ hero.neck); return C, c

SW = (-50, -25, 0, 25, 50)
TRANS = np.array([[(min((a//5-b//5) % NPHI, (b//5-a//5) % NPHI)*72/NPHI)**2*.10+((a % 5-b % 5)*1.3)**2 for b in range(NPHI*5)] for a in range(NPHI*5)], float)
def roll(F, dt, n):
    """obrót klingi wokół osi i wychylenie łokcia: programowanie dynamiczne po klatkach"""
    mid = [f['G']+f['B']*.7 for f in F]
    for i, f in enumerate(F):
        V = (mid[min(n, i+1)]-mid[max(0, i-1)])/(dt*(min(n, i+1)-max(0, i-1))); V -= f['B']*V.dot(f['B']); f['v'] = V.length; f['V'] = V.normalized() if V.length > 1e-4 else None
    # odniesienie transportowane równolegle, żeby numer kąta znaczył to samo w kolejnych klatkach
    ref = Vector((0, -1, 0)) if abs(F[0]['B'].y) < .9 else Vector((0, 0, 1)); pb = F[0]['B']; cost = np.zeros((n+1, NPHI*5)); s0 = hero.TW0
    def grade(f, phi, sw):
        Rh = blade_mat(f['B'], f['ref'], phi) @ SR3.transposed(); T = f['G']-Rh @ GP.CENTER; u, fo, over = hero.solve('Right', f['A'], T, Quaternion((T-f['A']).normalized(), math.radians(sw)) @ f['P']); bend = math.degrees(Rh.col[1].angle(fo)); h = u.cross(fo); tw = 0
        if h.length > .05: Y = Rh.col[0]-fo*Rh.col[0].dot(fo); hn = (h-fo*h.dot(fo)).normalized(); tw = (math.degrees(math.atan2(fo.dot(hn.cross(Y)), hn.dot(Y)))-s0+180) % 360-180
        return Rh, fo, bend, tw, over
    for i, f in enumerate(F):
        ref = pb.rotation_difference(f['B']) @ ref; ref = (ref-f['B']*ref.dot(f['B'])).normalized(); pb = f['B']; f['ref'] = ref
        for j in range(NPHI):
            e = (blade_mat(f['B'], ref, 2*math.pi*j/NPHI)).col[0]; ce = min(1, (f['v']-1.5)/6)*3.2*(1-e.dot(f['V'])**2) if f['V'] and f['v'] > 1.5 else 0
            for k, sw in enumerate(SW):
                Rh, fo, bend, tw, over = grade(f, 2*math.pi*j/NPHI, sw); cost[i, j*5+k] = ce+(max(0, bend-25)/20)**2+(max(0, bend-55)/6)**2+(max(0, abs(tw)-50)/18)**2+(max(0, over)*60)**2+(sw/50)**2*.5
    acc = cost[0].copy(); back = []
    for i in range(1, n+1): m = acc[None, :]+TRANS; k = m.argmin(1); back.append(k); acc = m.min(1)+cost[i]
    path = [int(acc.argmin())]
    for k in reversed(back): path.append(int(k[path[-1]]))
    path = np.array(path[::-1]); phi = np.unwrap((path//5)*2*math.pi/NPHI); sw = np.array(SW, float)[path % 5]
    for _ in range(4 if n > 6 else 0):
        for a in (phi, sw): a[1:-1] = (a[:-2]+2*a[1:-1]+a[2:])/4
    q = []
    for i, f in enumerate(F): Rh, fo, bend, tw, over = grade(f, phi[i], sw[i]); f['fo'] = fo; f['Y'] = Rh.col[1].copy(); f['P2'] = Quaternion(((f['G']-Rh @ GP.CENTER)-f['A']).normalized(), math.radians(sw[i])) @ f['P']; q.append((bend, tw, over))
    return phi, sw, q

def solve_clip(name, keys, air=False, strike=0):
    keys = {t: dict(k) for t, k in keys.items()}
    if '--sztywno' not in argv: coil(name, keys, strike)
    if strike in keys and strike:  # klucz trafienia zapisany w układzie klatki piersiowej: na świat
        k = keys[strike]; k['B'] = tuple((lambda v: (v.x, v.z, -v.y))(eul(*k['H'][3:]) @ (eul(k['S'][0], k['S'][1]*YAW, k['S'][2]) @ W(k['B'])).normalized()))
    tr = tracks(keys); end = max(keys); n = round(end*(30 if end > 1.6 else FPS)); ts = [end*i/n for i in range(n+1)]; F = []
    if strike and name != 'Parry' and '--sztywno' not in argv: pelvis_first(tr, ts)
    for t in ts:
        C, c = body(tr, t, air); v = lambda k: sample(tr[k], t) if k in tr else GD[k]
        G = c+C @ W(v('G')); B = W(v('B')).normalized(); hero.shoulder('Right', G); A = hero.wm('RightArm').translation.copy()
        F.append(dict(C=C, c=c, G=G, B=B, A=A, P=(C @ W(v('P'))).normalized()))
    dt = end/n
    for it in range(3):
        path, sw, q = roll(F, dt, n)
        if it == 2: break
        # nadgarstek poza zakresem: klinga oddaje kąt (wygładzony w czasie), a nie dłoń
        cor = []
        for i, f in enumerate(F):
            ex = max(0, q[i][0]-50)*.85; ax = f['fo'].cross(f['Y']); cor.append(ax.normalized()*-ex if ex and ax.length > 1e-3 else Vector())
        k = 4 if n > 20 else 1
        for i, f in enumerate(F):
            w = [(math.exp(-(d/2.2)**2), cor[min(n, max(0, i+d))]) for d in range(-k, k+1)]; c = sum((v*a for a, v in w), Vector())/sum(a for a, _ in w); c = max((c, cor[i]*.6), key=lambda v: v.length)
            if c.length > .3: f['B'] = Quaternion(c.normalized(), math.radians(c.length)) @ f['B']
    hit = round(strike/dt) if strike else None
    print('KLIP', ('Air_' if air else '')+name, f'{end:.2f}s', 'nadgarstek max', round(max(x[0] for x in q)), 'skręt max', round(max(abs(x[1]) for x in q)), 'brak zasięgu cm', round(max(x[2] for x in q)*100, 1), 'czubek m/s max', round(max(f['v'] for f in F), 1), 'w chwili', round(ts[max(range(n+1), key=lambda i: F[i]['v'])], 3), ('trafienie: klinga świat (l,g,p) %s, %.1f m/s' % ([round(x, 2) for x in (F[hit]['B'].x, F[hit]['B'].z, -F[hit]['B'].y)], F[hit]['v'])) if hit else '')
    if '--log' in argv:
        for i, t in enumerate(ts):
            if any(abs(t-k) < dt*.51 for k in keys): print(f'   {t:.3f} nadgarstek {q[i][0]:.0f} skręt {q[i][1]:.0f} zasięg {q[i][2]*100:.1f} v {F[i]["v"]:.1f} B świat {F[i]["B"].x:.2f} {F[i]["B"].z:.2f} {-F[i]["B"].y:.2f} G {F[i]["G"].x:.2f} {F[i]["G"].z:.2f} {-F[i]["G"].y:.2f}')
    return tr, ts, F, path

def pose(tr, t, f, phi, air):
    body(tr, t, air); hero.shoulder('Right', f['G']); v = lambda k: sample(tr[k], t) if k in tr else GD.get(k, (1,))
    M = blade_mat(f['B'], f['ref'], phi); Rh = M @ SR3.transposed(); T = f['G']-Rh @ GP.CENTER; u, fo, _ = hero.solve('Right', hero.wm('RightArm').translation, T, f['P2']); hero.arm_pose('Right', u, fo, Rh)
    # lewa ręka: swobodna (przeciwwaga) albo na dolnej części rękojeści
    w = max(0, min(1, (v('T') if isinstance(v('T'), tuple) else (v('T'),))[0])); free = f['c']+f['C'] @ W(v('L')); two = f['G']-f['B']*.088; Tl = free.lerp(two, w); hero.shoulder('Left', Tl); A = hero.wm('LeftArm').translation; pl = f['C'] @ Vector((.65, .45, -.55)).lerp(Vector((.7, .0, -.7)), w)
    CL_ = Vector((-GP.CENTER.x, GP.CENTER.y, GP.CENTER.z)); best = None
    u, fo, _ = hero.solve('Left', A, Tl-(Tl-A).normalized()*.08, pl)
    # luźna dłoń: przedłużenie przedramienia z naturalnym skrętem
    h0 = (S0['LeftForeArm'].translation-S0['LeftArm'].translation).cross(S0['LeftHand'].translation-S0['LeftForeArm'].translation); hh = u.cross(fo); hh = hh if hh.length > .03 else h0
    Rfree = hero.frame(fo, hh) @ hero.frame(S0['LeftHand'].translation-S0['LeftForeArm'].translation, h0).transposed() @ S0['LeftHand'].to_3x3()
    if w > .01:
        for j in range(36):
            Rl = blade_mat(f['B'], f['ref'], 2*math.pi*j/36) @ SR3.transposed(); T2 = two-Rl @ CL_; u2, f2, ov = hero.solve('Left', A, T2, pl); c = Rl.col[1].angle(f2)+max(0, ov)*20
            if best is None or c < best[0]: best = (c, Rl)
        Rl = Rfree.to_quaternion().slerp(best[1].to_quaternion(), w).to_matrix()
    else: Rl = Rfree
    u, fo, _ = hero.solve('Left', A, Tl-Rl @ CL_, pl); hero.arm_pose('Left', u, fo, Rl)
    gr = v('grip')[0] if 'grip' in tr else 1
    for n in hero.gripR:
        PB['RightHand'+n].rotation_quaternion = hero.openR[n].slerp(hero.gripR[n], max(0, min(1, gr))); PB['LeftHand'+n].rotation_quaternion = hero.looseL[n].slerp(hero.gripL[n], w)
    R.upd()

# naturalny skręt przedramienia w pozie MS_Stand: odniesienie do limitu
_u = S0['RightForeArm'].translation-S0['RightArm'].translation; _f = (S0['RightHand'].translation-S0['RightForeArm'].translation).normalized(); _h = _u.cross(_f).normalized(); _y = S0['RightHand'].to_3x3().col[0]; _y = _y-_f*_y.dot(_f); hero.TW0 = math.degrees(math.atan2(_f.dot(_h.cross(_y)), _h.dot(_y)))
KEEP = [k for k in PB if 'Toe_End' not in k and 'HeadTop' not in k]
only = opt('--only').split(',') if opt('--only') else [n for n in CL if n not in SKY]; jobs = [(n, a) for n in only for a in ([True] if n in SKY else [False, True] if n in AIR and ('--air' in argv or not opt('--only')) else [False])]
SHEET = opt('--sheet'); made = []; sword = None
if SHEET:
    os.makedirs(SHEET, exist_ok=True); before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=opt('--miecz') or os.path.join(R.ROOT, 'assets', 'forge', 'sol_invictus', 'sol_invictus.glb')); sword = [o for o in bpy.data.objects if o not in before and o.type == 'MESH'][0]; sword.rotation_mode = 'QUATERNION'
    import sheet_view as SV; view = SV.Sheet(sc, hero.body, sword, (opt('--views') or 'przod,bok,gora').split(','), int(opt('--px') or 300))
for name, air in jobs:
    strike, keys = CL[name]; hero._h = {}; tr, ts, F, path = solve_clip(name, keys, air, strike); full = ('Air_' if air else 'Sun_')+name if name not in ('Summon', 'Dismiss', 'Guard', 'Move', 'Fly') else 'Sol_'+name; end = ts[-1]
    prev = {}; rec = []; nf = int(opt('--frames') or 12); pick = set(round(i*(len(ts)-1)/(nf-1)) for i in range(nf)) if SHEET else ()
    # najpierw same pozy, akcja powstaje po nich: przypięta w trakcie nadpisywałaby pozę przy każdym przeliczeniu sceny
    for i, t in enumerate(ts):
        pose(tr, t, F[i], path[i], air); row = {}
        for k in KEEP:
            q = PB[k].rotation_quaternion.copy()
            if k in prev and q.dot(prev[k]) < 0: q = -q
            prev[k] = row[k] = q
        rec.append((row, PB['Hips'].location.copy()))
        if i in pick: sword.matrix_world = hero.wm('RightHand') @ SOCK; view.shot(t, strike)
    act = bpy.data.actions.new(full); act.use_fake_user = True; slot = act.slots.new(id_type='OBJECT', name=hero.arm.name); hero.ad.action = act; hero.ad.action_slot = slot
    for t, (row, loc) in zip(ts, rec):
        for k, q in row.items(): PB[k].rotation_quaternion = q; PB[k].keyframe_insert('rotation_quaternion', frame=t*FPS)
        PB['Hips'].location = loc; PB['Hips'].keyframe_insert('location', frame=t*FPS)
    hero.ad.action = None
    if SHEET: view.save(os.path.join(SHEET, full+'.jpg'))
    made.append(act)
hero.reset(); hero.ad.action = None; out = opt('--out', os.path.join(R.ROOT, 'motion', 'sword-moves.glb'))
if out != '-':
    for a in made:
        tk = hero.ad.nla_tracks.new(); tk.name = a.name; st = tk.strips.new(a.name, 0, a)
        if hasattr(st, 'action_slot'): st.action_slot = a.slots[0]
    if opt('--blend'): os.makedirs(os.path.dirname(os.path.abspath(opt('--blend'))), exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(opt('--blend')))
    for o in list(bpy.data.objects):
        if o.type == 'MESH': bpy.data.objects.remove(o)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=False, export_optimize_animation_size=True, export_skins=True, export_yup=True, export_def_bones=False)
    R.slim(out); print('ZAPIS', out, os.path.getsize(out), len(made), 'klipów')
