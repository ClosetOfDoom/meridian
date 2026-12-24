# FORGE3: satelita (oryginal z Meshy: polkula wielkosci kadluba oderwana od reszty, z gry widac kule). Nowy: szescienny korpus w folii, plytka czasza z zebrami
# i emiterem na trzech pretach, lamane skrzydla z ogniw na przegubach. Najdluzszy wymiar 1.9 wzdluz X, jak oryginal.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_kit import *
A = C.parse(C.args_after_dashes(), {'--blend': str, '--glb': str})
K = Kit(); pi = math.pi
K.material('foil', (232, 176, 72), .38, .7, 'panel', cell=(.07, .07), line=.0016, accent=(196, 136, 52), rate=.35, bare=(255, 226, 150), grime=.35)
K.material('white', (230, 232, 226), .5, .2, 'panel', cell=(.11, .08), grime=.35)
K.material('dish', (236, 238, 232), .45, .15, 'panel', cell=(.5, .5), grime=.25)
K.material('dark', (50, 58, 82), .6, .5, 'panel', cell=(.05, .04), bare=(150, 160, 178))
K.material('metal', (156, 164, 178), .4, .8, 'plain', grime=.6)
K.material('solar', (38, 74, 158), .3, .35, 'solar', cell=(.0465, .0465), wear=0, grime=.2)
K.material('orange', (240, 122, 40), .55, .15, 'plain')
K.material('lamp', (120, 236, 255), .3, 0, 'glow', power=.95)
K.material('heat', (96, 84, 92), .5, .6, 'heat', x0=-.02, x1=.07, glow=(120, 210, 255))
# korpus: z przodu (Blender -Y) czasza, z tylu dysza
p = K.part('bus', 1.1)
p.box('foil', (.26, .34, .28), None, .022, 2); p.box('white', (.28, .05, .30), T(0, -.13, 0), .012); p.box('white', (.28, .05, .30), T(0, .13, 0), .012)
for s in (-1, 1):
    p.box('dark', (.03, .16, .18), T(s * .135, 0, 0), .006); p.lathe('metal', [(0, .045), (.05, .045), (.055, .034), (.09, .034)], 14, T(s * .14, 0, 0, rz=0 if s > 0 else pi), close=True)
    p.box('dark', (.15, .18, .02), T(0, 0, s * .145), .005)
    for j in range(3):
        p.box('lamp', (.018, .012, .006), T(-.04 + j * .04, .05, s * .156), .001)
p.lathe('metal', [(0, .03), (.02, .04), (.04, .04)], 14, T(0, .17, 0, rz=pi / 2), close=True)
p.lathe('dark', [(.03, .03), (.05, .04), (.09, .062), (.09, .056)], 18, T(0, .17, 0, rz=pi / 2)); p.lathe('heat', [(.09, .056), (.05, .034), (.03, 0)], 18, T(0, .17, 0, rz=pi / 2))
p.bar('metal', (.08, .08, .14), (.12, .10, .40), .005); p.bar('metal', (.12, .10, .40), (.15, .10, .40), .004); p.box('orange', (.02, .02, .02), T(.12, .10, .405), .004)
p.bar('metal', (-.08, .06, -.14), (-.12, .08, -.33), .005); p.lathe('dark', [(0, .018), (.05, .024)], 10, T(-.12, .08, -.37, ry=-pi / 2), close=True)
p.lathe('white', [(0, .004), (.012, .035), (.03, .052)], 16, T(-.09, .04, .19, ry=-pi / 2 + .6)); p.bar('metal', (-.09, .04, .14), (-.09, .04, .20), .007)
K.place('bus')
# czasza: paraboliczna, glebokosc 1/5 srednicy, grubosc blachy, zebra na odwrocie
p = K.part('dish', 1.15); R = .37; f = lambda r: r * r * .42 / R
m = T(0, -.22, 0, rz=-pi / 2); prof = [(f(r * R / 7), r * R / 7) for r in range(8)]
p.lathe('dish', prof + [(f(R) + .006, R + .006), (f(R) - .006, R + .010)] + [(f(r * R / 7) - .014, max(r * R / 7, 0)) for r in range(7, -1, -1)], 36, m)
p.lathe('orange', [(f(R) - .010, R + .004), (f(R) - .010, R + .016), (f(R) + .010, R + .016), (f(R) + .010, R + .002)], 36, m)
for i in range(10):
    a = i * pi / 5; c, s = math.cos(a), math.sin(a)
    for r0, r1 in ((.10, .24), (.24, .36)):
        p.bar('metal', m @ Vector((f(r0) - .026, r0 * c, r0 * s)), m @ Vector((f(r1) - .022, r1 * c, r1 * s)), .007, 5)
p.lathe('dark', [(-.07, .05), (-.02, .11), (.0, .10)], 18, m)
for i in range(3):
    a = i * 2 * pi / 3 + .5; p.bar('metal', m @ Vector((f(R * .92), R * .92 * math.cos(a), R * .92 * math.sin(a))), m @ Vector((.40, .012 * math.cos(a), .012 * math.sin(a))), .0055, 5)
p.lathe('white', [(.36, .012), (.37, .030), (.42, .034), (.435, .02)], 14, m, close=True); p.lathe('lamp', [(.352, .014), (.362, .016)], 12, m, close=True)
K.place('dish', T(0, 0, 0, rx=0))
# skrzydlo: 3 panele lekko zlamane, rama, przegub
p = K.part('panel', .9)
p.box('solar', (.205, .008, .42), None, .001)
for s in (-1, 1):
    p.box('metal', (.214, .014, .009), T(0, 0, s * .212), .002); p.box('metal', (.009, .014, .43), T(s * .105, 0, 0), .002)
p.box('white', (.205, .006, .42), T(0, .008, 0), .001); p.box('metal', (.20, .016, .012), T(0, .016, 0), .002)
for s in (-1, 1):
    x, y = .23, 0.0; ang = .0
    for j, bend in enumerate((.10, -.20, .20)):
        ang += bend; K.place('panel', T(s * (x + .112 * math.cos(ang)), y + .112 * math.sin(ang), 0, rz=s * ang)); x += .226 * math.cos(ang); y += .226 * math.sin(ang)
p = K.part('boom', .8); p.bar('metal', (.18, 0, 0), (.26, .006, 0), .016, 8); p.box('orange', (.03, .035, .06), T(.232, .002, 0), .005)
K.place('boom'); K.place('boom', T(rz=pi) @ T(0, 0, 0, s=(1, -1, 1)))
K.finish(A['--blend'], A['--glb'], 1024)
