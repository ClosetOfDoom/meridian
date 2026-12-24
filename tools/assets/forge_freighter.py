# FORGE3: frachtowiec kosmiczny (zastepuje morski kontenerowiec z Meshy). Dziob w -X (jak oryginal, obrot w motion/cosmos.js bez zmian), najdluzszy wymiar 1.9.
# blender -b --factory-startup --python tools/assets/forge_freighter.py -- --blend wy.blend --glb wy.glb
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_kit import *
A = C.parse(C.args_after_dashes(), {'--blend': str, '--glb': str})
K = Kit(); pi = math.pi
K.material('hull', (112, 176, 178), .55, .25, 'panel', cell=(.075, .042), accent=(226, 232, 224), rate=.16)
K.material('white', (226, 228, 216), .5, .2, 'panel', cell=(.06, .035), accent=(236, 128, 48), rate=.06)
K.material('dark', (52, 60, 84), .6, .5, 'panel', cell=(.04, .03), bare=(150, 160, 178))
K.material('orange', (240, 122, 40), .55, .15, 'panel', cell=(.12, .06))
K.material('win', (60, 70, 92), .4, .3, 'window', cell=(.2, .2), win=(.017, .019), glow=(255, 214, 130), lit=.72)
K.material('visor', (255, 196, 92), .3, 0, 'glow', power=.95)
K.material('hazard', (246, 190, 52), .6, .1, 'hazard', step=.022)
K.material('tank', (232, 226, 206), .42, .35, 'panel', cell=(.07, .5), accent=(240, 122, 40), rate=.2)
K.material('metal', (150, 158, 172), .4, .8, 'plain', grime=.8)
K.material('heat', (96, 84, 92), .5, .6, 'heat', x0=-.02, x1=.1, glow=(255, 150, 60))
for n, c in (('cA', (232, 92, 44)), ('cB', (244, 170, 52)), ('cC', (56, 134, 150)), ('cD', (216, 210, 190))):
    K.material(n, c, .65, .15, 'corr', step=.0115, wear=.9)


def octo(w, h, c):   # przekroj osmiokatny: polszerokosc, polwysokosc, sciecie
    return [(w, h - c), (w - c, h), (-w + c, h), (-w, h - c), (-w, -h + c), (-w + c, -h), (w - c, -h), (w, -h + c)]


# --- dziob: modul zalogi ---
p = K.part('bow', 1.25)
p.loft('white', [(-.95, octo(.045, .022, .014)), (-.90, octo(.082, .046, .024)), (-.80, octo(.118, .078, .036)), (-.68, octo(.128, .094, .04)), (-.60, octo(.112, .084, .036))], bevel=.004)
p.loft('hull', [(-.79, [(y, z + .098) for y, z in octo(.05, .03, .014)]), (-.74, [(y, z + .112) for y, z in octo(.066, .034, .014)]), (-.63, [(y, z + .108) for y, z in octo(.066, .034, .014)])], bevel=.003)
p.box('visor', (.012, .098, .016), T(-.779, 0, .112, ry=-.5), .003)
for s in (-1, 1):
    p.box('win', (.13, .006, .036), T(-.70, s * .1285, .018), .002)
    p.box('dark', (.16, .02, .024), T(-.71, s * .124, -.040), .005)
    p.box('orange', (.10, .05, .012), T(-.70, s * .14, -.066, rx=s * .5), .004, taper=(1, .7))
    p.box('hazard', (.02, .03, .03), T(-.62, s * .112, .03), .003)
    p.lathe('metal', [(0, .012), (.03, .015), (.05, .009)], 10, T(-.90, s * .075, -.01), close=True)      # silniki manewrowe
p.box('win', (.09, .1, .005), T(-.72, 0, -.0965), .002)
p.bar('metal', (-.66, .03, .14), (-.63, .03, .235), .0035); p.bar('metal', (-.66, -.03, .14), (-.655, -.03, .20), .003)
p.lathe('white', [(0, .003), (.006, .022), (.016, .033)], 14, T(-.655, -.03, .20, ry=-pi / 2 + .5)); p.lathe('metal', [(0, .03), (.012, .03)], 14, T(-.60, 0, 0), close=True)
p.box('dark', (.05, .19, .14), T(-.585, 0, 0), .012)
K.place('bow')
# --- kregoslup z zebrami ---
p = K.part('spine', .8)
p.loft('dark', [(-.58, octo(.034, .034, .014)), (.50, octo(.034, .034, .014))], bevel=.002)
for s in (-1, 1):
    for t in (-1, 1):
        p.bar('metal', (-.56, s * .052, t * .052), (.48, s * .052, t * .052), .0065)
K.place('spine')
p = K.part('rib', 1.0)
p.loft('hull', [(-.011, octo(.066, .062, .022)), (.011, octo(.066, .062, .022))], bevel=.003)
for t in (-1, 1):
    p.box('orange', (.016, .30, .012), T(0, 0, t * .061), .003); p.box('hazard', (.018, .02, .03), T(0, .15, t * .068), .003); p.box('hazard', (.018, .02, .03), T(0, -.15, t * .068), .003)
    for s in (-1, 1):
        p.bar('metal', (0, s * .064, t * .02), (0, s * .14, t * .058), .005)
K_N = 5; step = .208
for i in range(K_N + 1):
    K.place('rib', T(-.55 + i * step))
# --- kontenery: cztery warianty barw, wspolne UV w wariancie ---
for n in 'ABCD':
    p = K.part('box' + n, 1.0); L, W_, H = .188, .092, .062
    p.box('c' + n, (L - .012, W_ - .006, H - .006), None, .002)
    for a in (-1, 1):
        for b in (-1, 1):
            p.box('dark' if n == 'D' else 'c' + n, (L, .007, .007), T(0, a * (W_ / 2 - .0035), b * (H / 2 - .0035)), 0)
        p.box('metal', (.007, W_, H), T(a * (L / 2 - .0045), 0, 0), 0)
layout = 'ABACDBAACABDCAABACADABCBAADCAB'; k = 0
for i in range(K_N):
    x = -.55 + step * (i + .5)
    for t in (-1, 1):
        for lvl in (0, 1):
            for j in (-1, 0, 1):
                if lvl == 1 and (i, j, t) in ((1, 1, 1), (3, -1, 1), (0, 0, -1), (4, 1, -1), (2, -1, -1)):      # luki w stosie: nieregularna sylwetka
                    k += 1; continue
                K.place('box' + layout[k % 30], T(x, j * .097, t * (.100 + lvl * .065), rx=0 if t > 0 else pi)); k += 1
# --- zbiorniki paliwa po bokach ---
p = K.part('tank', .9)
p.lathe('tank', [(-.145, 0), (-.142, .018), (-.125, .036), (-.10, .043), (.10, .043), (.125, .036), (.142, .018), (.145, 0)], 18)
for x in (-.075, .075):
    p.lathe('dark', [(x - .008, .0425), (x - .008, .047), (x + .008, .047), (x + .008, .0425)], 18)
p.box('metal', (.05, .016, .016), T(0, 0, -.045), .003)
for x in (-.40, 0, .33):
    for s in (-1, 1):
        K.place('tank', T(x, s * .165, 0, rx=s * pi / 2 + (0 if s > 0 else 0)))
# --- rufa: blok silnikow ---
p = K.part('stern', 1.1)
p.loft('hull', [(.49, octo(.10, .09, .034)), (.54, octo(.15, .125, .046)), (.70, octo(.165, .14, .05)), (.80, octo(.15, .128, .05)), (.83, octo(.125, .108, .045))], bevel=.005)
p.box('white', (.18, .13, .05), T(.65, 0, .155), .012, taper=(.75, .6)); p.box('win', (.11, .134, .016), T(.64, 0, .158), .002)
p.box('dark', (.16, .12, .04), T(.66, 0, -.15), .01, taper=(.8, .7))
for s in (-1, 1):
    p.box('orange', (.20, .055, .19), T(.66, s * .172, 0), .012, taper=(.7, .8)); p.box('dark', (.13, .012, .10), T(.65, s * .2, 0), .004)
    p.box('white', (.15, .11, .012), T(.73, s * .22, .0, rx=0), .004, taper=(.5, .8))                                                 # radiatory
    for j in range(4):
        p.box('visor', (.014, .004, .06), T(.60 + j * .028, s * .2055, 0), .001)
p.bar('metal', (.70, .03, .17), (.74, .03, .27), .004); p.box('orange', (.012, .012, .012), T(.74, .03, .272), .003)
K.place('stern')
p = K.part('engine', 1.2)
p.lathe('dark', [(-.03, .036), (.0, .05), (.018, .05), (.022, .043), (.05, .047), (.085, .058), (.115, .066), (.12, .066), (.118, .060)], 22)
p.lathe('heat', [(.118, .060), (.085, .052), (.05, .041), (.0, .030), (-.02, .018), (-.02, 0)], 22)
for a in range(6):
    p.box('metal', (.07, .008, .012), T(.055, .054 * math.cos(a * pi / 3), .054 * math.sin(a * pi / 3), rx=a * pi / 3), .002)
for s in (-1, 1):
    K.place('engine', T(.83, s * .066, 0))
    for t in (-1, 1):
        K.place('engine', T(.82, s * .062, t * .088, s=.5))
K.finish(A['--blend'], A['--glb'], 1024)
