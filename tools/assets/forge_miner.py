# FORGE3: statek gorniczy (oryginal z Meshy: lazik na kolach lecacy w prozni). Nowy: krepy holownik z kabina w kopule, wiertlem-emiterem, dwoma ramionami
# z chwytakami, koszami urobku i czterema gondolami silnikow. Dziob w +X (obrot w motion/cosmos.js bez zmian), proporcje obwiedni jak oryginal 1.90 x 1.45 x 1.56.
import sys, os, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from forge_kit import *
A = C.parse(C.args_after_dashes(), {'--blend': str, '--glb': str})
K = Kit(); pi = math.pi
K.material('yellow', (244, 176, 44), .55, .15, 'panel', cell=(.16, .10), accent=(228, 228, 216), rate=.10)
K.material('white', (220, 224, 216), .5, .2, 'panel', cell=(.13, .08), grime=.6)
K.material('dark', (56, 62, 82), .6, .5, 'panel', cell=(.09, .06), bare=(150, 160, 178))
K.material('metal', (150, 156, 168), .4, .8, 'plain', grime=.8)
K.material('hazard', (246, 190, 52), .6, .1, 'hazard', step=.06)
K.material('glass', (70, 190, 216), .25, .1, 'glow', power=.42)
K.material('lamp', (255, 228, 160), .3, 0, 'glow', power=1)
K.material('win', (52, 60, 80), .4, .3, 'window', cell=(.4, .4), win=(.05, .05), glow=(255, 206, 120), lit=.7)
K.material('heat', (96, 84, 92), .5, .6, 'heat', x0=-.32, x1=-.12, glow=(120, 200, 255))
K.material('rock', (122, 84, 70), .9, 0, 'plain', wear=.35, bare=(190, 140, 110), grime=.9)
K.material('ore', (92, 230, 220), .4, 0, 'glow', power=.8)
K.material('beam', (255, 170, 80), .4, 0, 'glow', power=1)


def octo(w, h, c):
    return [(w, h - c), (w - c, h), (-w + c, h), (-w, h - c), (-w, -h + c), (-w + c, -h), (w - c, -h), (w, -h + c)]


p = K.part('hull', 1.1)
p.loft('yellow', [(-.52, octo(.26, .20, .08)), (-.44, octo(.32, .27, .10)), (.16, octo(.33, .28, .10)), (.34, octo(.27, .22, .09)), (.42, octo(.19, .15, .07))], bevel=.014)
p.box('white', (.44, .40, .08), T(-.18, 0, .30), .02, taper=(.85, .8)); p.box('dark', (.60, .44, .07), T(-.12, 0, -.29), .018); p.box('win', (.30, .405, .04), T(-.2, 0, .295), .004)
p.lathe('dark', [(-.02, .17), (.03, .17), (.03, .15)], 20, T(.13, 0, .27, ry=-pi / 2 + .35)); p.lathe('glass', [(.02, .15), (.08, .135), (.13, .095), (.155, .04), (.16, 0)], 20, T(.13, 0, .27, ry=-pi / 2 + .35))
for a in range(4):
    c, s = math.cos(a * pi / 4), math.sin(a * pi / 4); b = T(.13, 0, .27, ry=-pi / 2 + .35)
    p.bar('metal', b @ Vector((.02, .152 * c, .152 * s)), b @ Vector((.13, .102 * c, .102 * s)), .008, 5); p.bar('metal', b @ Vector((.02, -.152 * c, -.152 * s)), b @ Vector((.13, -.102 * c, -.102 * s)), .008, 5)
for s in (-1, 1):
    p.box('hazard', (.34, .02, .07), T(-.12, s * .325, .10), .004); p.box('dark', (.30, .03, .14), T(-.14, s * .325, -.05), .008)
    for j in range(3):
        p.box('lamp', (.05, .012, .03), T(.02 - j * .1, s * .338, .10), .003)
    p.bar('metal', (-.40, s * .16, .30), (-.44, s * .18, .62 if s > 0 else .5), .01); p.box('lamp', (.02, .02, .02), T(-.44, s * .18, .63 if s > 0 else .51), .004)
    p.lathe('white', [(0, .03), (.02, .055), (.05, .055)], 12, T(.33, s * .17, .16), close=True); p.lathe('lamp', [(.05, .045), (.056, .045)], 12, T(.33, s * .17, .16), close=True)
p.box('dark', (.10, .46, .36), T(-.53, 0, 0), .03); p.box('white', (.06, .30, .20), T(-.585, 0, 0), .02)
K.place('hull')
# wiertlo / emiter wiazki
p = K.part('drill', 1.2)
p.lathe('dark', [(.38, .16), (.46, .17), (.50, .14), (.60, .13)], 20, close=True)
p.lathe('metal', [(.58, .115), (.63, .125), (.65, .11), (.68, .118), (.70, .10), (.73, .106), (.75, .088)], 20)
p.lathe('hazard', [(.46, .172), (.46, .182), (.50, .182), (.50, .15)], 20)
for i in range(3):
    a = i * 2 * pi / 3; c, s = math.cos(a), math.sin(a)
    p.bar('metal', (.60, .13 * c, .13 * s), (.80, .115 * c, .115 * s), .018, 6); p.bar('metal', (.80, .115 * c, .115 * s), (.90, .04 * c, .04 * s), .014, 6)
p.lathe('beam', [(.75, .05), (.80, .06), (.85, .03), (.87, 0)], 14); p.lathe('dark', [(.74, .088), (.76, .05)], 20)
K.place('drill', T(0, 0, -.03))
# ramie z chwytakiem
p = K.part('arm', 1.0)
p.lathe('dark', [(-.05, .075), (.05, .075)], 16, T(.18, .38, -.14, rz=pi / 2), close=True)
p.bar('white', (.18, .43, -.14), (.42, .58, -.24), .045, 8); p.lathe('dark', [(-.05, .06), (.05, .06)], 14, T(.42, .58, -.24, rz=pi / 2), close=True)
p.bar('yellow', (.42, .58, -.24), (.68, .46, -.22), .036, 8); p.bar('metal', (.22, .46, -.08), (.44, .59, -.17), .013, 6); p.lathe('hazard', [(-.03, .055), (.03, .055)], 12, T(.69, .455, -.22, rz=-.45), close=True)
for a in (-1, 0, 1):
    e = Vector((.72, .44, -.22)); q = e + Vector((.09, .07 * a + .02, .07 * (1 if a == 0 else -.6))); p.bar('metal', e, q, .017, 5); p.bar('metal', q, q + Vector((.08, -.05 * a - .02, -.05 * (1 if a == 0 else -.6))), .013, 5)
K.place('arm'); K.place('arm', T(s=(1, -1, 1)))
# kosz urobku z bryłami rudy
p = K.part('hopper', 1.0)
p.loft('dark', [(-.17, [(-.09, .10), (.10, .10), (.07, -.10), (-.09, -.10)]), (.17, [(-.09, .10), (.10, .10), (.07, -.10), (-.09, -.10)])], bevel=.008)
for z in (.10,):
    p.box('yellow', (.38, .02, .035), T(0, .105, z), .004); p.box('yellow', (.38, .02, .035), T(0, -.095, z), .004)
    for a in (-1, 1):
        p.box('yellow', (.025, .21, .035), T(a * .18, .005, z), .004)
for i in range(9):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=float(RNG.uniform(.045, .07)))
    for v in bm.verts:
        v.co *= float(RNG.uniform(.75, 1.2))
    p._add(bm, 'ore' if i % 4 == 1 else 'rock', T(-.13 + (i % 5) * .065, -.04 + (i % 2) * .09, .115 + .02 * (i % 3)), smooth=False)
K.place('hopper', T(-.20, .44, .02)); K.place('hopper', T(-.20, -.44, .02, s=(1, -1, 1)))
# gondole silnikow
p = K.part('pod', 1.1)
p.lathe('white', [(-.13, .085), (-.10, .10), (.06, .10), (.14, .07), (.17, .03), (.175, 0)], 18); p.lathe('hazard', [(-.03, .1005), (-.03, .106), (.02, .106), (.02, .1005)], 18)
p.lathe('dark', [(-.12, .085), (-.15, .07), (-.20, .08), (-.27, .105), (-.27, .098)], 18); p.lathe('heat', [(-.27, .098), (-.20, .072), (-.15, .05), (-.15, 0)], 18)
for s in (-1, 1):
    for t in (-1, 1):
        K.place('pod', T(-.52, s * .52, t * .36 - .02))
p = K.part('pylon', .8); p.box('dark', (.14, .28, .05), T(-.46, .38, .24, rx=.55), .012); K.place('pylon'); K.place('pylon', T(s=(1, -1, 1))); K.place('pylon', T(0, 0, -.04, s=(1, 1, -1))); K.place('pylon', T(0, 0, -.04, s=(1, -1, -1)))
K.finish(A['--blend'], A['--glb'], 1024, ao_dist=.16)
