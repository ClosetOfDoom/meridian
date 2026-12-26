# SOL INVICTUS: trzy koncepcje miecza bohatera (A ECLIPSE, B CORONA, C SOLAR EDGE) jako prawdziwa geometria.
# blender -b --factory-startup --python tools/blender/sol_invictus.py -- --out katalog [--set A,B,C] [--view arkusz,dlon] [--blend plik.blend] [--glb plik.glb] [--tex 2048] [--px 900] [--gorace]
#   --glb: jedna siatka i jeden materiał; barwa, metal/szorstkość, normalne i maska energii wypalone w Cycles (R kanał, G ostrze, B grawer).
# Układ: metry modelu bohatera (wzrost 1,9 m). Z = klinga (w glTF +Y), X = szerokość, Y = grubość. Początek = środek pięści na rękojeści.
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy_common as C
A = C.parse(C.args_after_dashes(), {'--out': str, '--set': str, '--view': str, '--blend': str, '--glb': str, '--tex': int, '--px': int, '--gorace': bool})
OUT = os.path.abspath(A['--out'] or '.'); os.makedirs(OUT, exist_ok=True); PX = A['--px'] or 900
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
sc = C.reset_scene()
DARK, STEEL, GOLD, LEATHER, GLOW, HOT, INK = range(7)  # INK: ciemna tarcza zaćmienia
Z0, Z1 = .092, 1.085      # nasada i czubek klingi
smooth = lambda a, b, x: (lambda t: t*t*(3-2*t))(max(0, min(1, (x-a)/(b-a))))
lerp = lambda a, b, t: a+(b-a)*t

# ---------- grawer: orbity, podziałka i gwiazdozbiory jako obraz wysokości (u wzdłuż klingi, v w poprzek) ----------
def engraving():
    W, Hh = 4096, 256; im = np.zeros((Hh, W), np.float32); yy, xx = np.mgrid[0:Hh, 0:W].astype(np.float32)
    X = xx/(W/(Z1-Z0)); Y = (yy-Hh/2)/(Hh/.066)
    put = lambda m: np.maximum(im, np.clip(m, 0, 1), out=im)
    ring = lambda cx, r, w=.00045: put(1-np.abs(np.hypot(X-cx, Y)-r)/w)
    dot = lambda cx, cy, r: put((r-np.hypot(X-cx, Y-cy))/.0004)
    def line(x0, y0, x1, y1, w=.0004):
        dx, dy = x1-x0, y1-y0; t = np.clip(((X-x0)*dx+(Y-y0)*dy)/(dx*dx+dy*dy), 0, 1); put(1-np.hypot(X-x0-t*dx, Y-y0-t*dy)/w)
    for r in (.010, .0165, .0235, .031, .039): ring(.085, r)   # orbity przy nasadzie
    for r, a in ((.0165, 2.2), (.0235, 4.05), (.031, .75), (.039, 5.55)): dot(.085+r*math.cos(a), r*math.sin(a), .0016)
    for i in range(46):                                        # podziałka astrolabium na obu płazach
        x = .15+i*.0105; l = .0042 if i % 5 == 0 else .0022
        for s in (-1, 1): line(x, s*.0145, x, s*(.0145-l), .00035)
    st = [(.17, .0065), (.20, .0100), (.235, .0070), (.262, .0105), (.30, .0080), (.345, .0108), (.39, .0072), (.42, .0100)]
    for s in (-1, 1):
        for a, b in zip(st, st[1:]): line(a[0], s*a[1], b[0], s*b[1], .00028)
        for i, p in enumerate(st): dot(p[0], s*p[1], .0011 if i % 3 else .0016)
    return im
ENG = bpy.data.images.new('grawer', 4096, 256, float_buffer=True, is_data=True)
ENG.pixels.foreach_set(np.repeat(engraving()[..., None], 4, 2).ravel()); ENG.pack()

# ---------- materiały: każdy daje barwę, metal, szorstkość, wysokość i maskę energii ----------
MATS = {}
def material(name, base, metal, rough, var=.0, brush=0., scale=60., bump=0., mask=(0, 0, 0), wear=None, engrave=0., emis=(1, .33, .045), pattern=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; T = m.node_tree; L = T.links; bs = T.nodes['Principled BSDF']
    def nd(t, **k):
        n = T.nodes.new(t)
        for a, v in k.items(): setattr(n, a, v)
        return n
    def mix(a, b, f):
        n = nd('ShaderNodeMix', data_type='RGBA')
        for so, v in zip([x for x in n.inputs if x.name in ('A', 'B') and x.type == 'RGBA'], (a, b)):
            if isinstance(v, tuple): so.default_value = v
            else: L.new(v, so)
        L.new(f, n.inputs[0]); return [o for o in n.outputs if o.type == 'RGBA'][0]
    def rng(sock, lo, hi, a=.3, b=.7, clamp=True):
        r = nd('ShaderNodeMapRange', clamp=clamp)
        for k, v in (('From Min', a), ('From Max', b), ('To Min', lo), ('To Max', hi)): r.inputs[k].default_value = v
        L.new(sock, r.inputs['Value']); return r.outputs[0]
    def mul(sock, k):
        v = nd('ShaderNodeVectorMath', operation='SCALE'); L.new(sock, v.inputs[0]); L.new(k, v.inputs['Scale']); return v.outputs[0]
    co = nd('ShaderNodeTexCoord').outputs['Object']; mp = nd('ShaderNodeMapping'); L.new(co, mp.inputs[0])
    if brush: mp.inputs['Scale'].default_value = (1, 1, brush)
    no = nd('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = scale; no.inputs['Detail'].default_value = 6; L.new(mp.outputs[0], no.inputs[0])
    lo = nd('ShaderNodeTexNoise'); lo.inputs['Scale'].default_value = 14; lo.inputs['Detail'].default_value = 4; L.new(co, lo.inputs[0])
    col = nd('ShaderNodeRGB'); col.outputs[0].default_value = (*base, 1); c = mul(col.outputs[0], rng(lo.outputs[0], 1-var, 1+var))
    if pattern:  # warstwy kucia: fale wzdłuż klingi zniekształcone szumem
        w = nd('ShaderNodeTexWave', bands_direction='X')
        for k, v in (('Scale', 34), ('Distortion', 9), ('Detail', 3), ('Detail Scale', 1.6)): w.inputs[k].default_value = v
        m2 = nd('ShaderNodeMapping'); m2.inputs['Scale'].default_value = (1, 1, .28); L.new(co, m2.inputs[0]); L.new(m2.outputs[0], w.inputs[0]); c = mul(c, rng(w.outputs['Fac'], 1-pattern, 1+pattern))
    if wear is not None:  # brud w zagłębieniach
        ao = nd('ShaderNodeAmbientOcclusion', samples=16); ao.inputs['Distance'].default_value = .008; c = mix((*wear, 1), c, rng(ao.outputs['AO'], 0, 1, .35, .95))
    r = rng(no.outputs[0], max(.04, rough-.09), rough+.09); mk = nd('ShaderNodeRGB'); mk.outputs[0].default_value = (*mask, 1); ms = mk.outputs[0]
    bh = nd('ShaderNodeMath', operation='MULTIPLY'); bh.inputs[1].default_value = bump; L.new(no.outputs[0], bh.inputs[0]); hs = bh.outputs[0]
    if engrave:
        tx = nd('ShaderNodeTexImage', image=ENG, extension='CLIP'); sp = nd('ShaderNodeSeparateXYZ'); L.new(co, sp.inputs[0]); cb = nd('ShaderNodeCombineXYZ')
        L.new(rng(sp.outputs['Z'], 0, 1, Z0, Z1, False), cb.inputs[0]); L.new(rng(sp.outputs['X'], 0, 1, -.033, .033, False), cb.inputs[1]); L.new(cb.outputs[0], tx.inputs[0])
        g = nd('ShaderNodeMath', operation='MULTIPLY'); g.inputs[1].default_value = -engrave; L.new(tx.outputs[0], g.inputs[0]); ad = nd('ShaderNodeMath', operation='ADD'); L.new(hs, ad.inputs[0]); L.new(g.outputs[0], ad.inputs[1]); hs = ad.outputs[0]
        c = mix(c, (.62, .40, .15, 1), tx.outputs[0])   # złota inkrustacja rowków
        gm = nd('ShaderNodeVectorMath', operation='MULTIPLY'); gm.inputs[1].default_value = (0, 0, 1); L.new(tx.outputs[0], gm.inputs[0])
        am = nd('ShaderNodeVectorMath', operation='ADD'); L.new(ms, am.inputs[0]); L.new(gm.outputs[0], am.inputs[1]); ms = am.outputs[0]
    bp = nd('ShaderNodeBump'); bp.inputs['Distance'].default_value = .001; bp.inputs['Strength'].default_value = 1 if (bump or engrave) else 0; L.new(hs, bp.inputs['Height'])
    L.new(c, bs.inputs['Base Color']); bs.inputs['Metallic'].default_value = metal; L.new(r, bs.inputs['Roughness']); L.new(bp.outputs[0], bs.inputs['Normal'])
    # podgląd energii: kanał świeci umiarkowanie, ostrze i grawer dopiero przy --gorace
    s2 = nd('ShaderNodeSeparateXYZ'); L.new(ms, s2.inputs[0]); tot = None
    for i, k in enumerate((1.1, 0., 0.) if not A['--gorace'] else (4., 1.2, 2.0)):
        q = nd('ShaderNodeMath', operation='MULTIPLY'); q.inputs[1].default_value = k; L.new(s2.outputs[i], q.inputs[0])
        if tot is not None: a2 = nd('ShaderNodeMath', operation='ADD'); L.new(tot, a2.inputs[0]); L.new(q.outputs[0], a2.inputs[1]); tot = a2.outputs[0]
        else: tot = q.outputs[0]
    bs.inputs['Emission Color'].default_value = (*emis, 1); L.new(tot, bs.inputs['Emission Strength'])
    MATS[name] = dict(m=m, base=c, rough=r, metal=metal, mask=ms); return m
PAL = [
 material('gwiezdna_stal', (.046, .050, .062), 1, .36, .22, scale=90, bump=.10, engrave=.45, pattern=.34),
 material('szlif', (.50, .52, .56), 1, .20, .05, brush=.05, scale=420, bump=.05, mask=(0, 1, 0)),
 material('stare_zloto', (.60, .385, .135), 1, .30, .14, brush=.12, scale=260, bump=.10, wear=(.10, .055, .022)),
 material('skora', (.020, .015, .014), 0, .62, .3, scale=520, bump=.5, wear=(.006, .005, .005)),
 material('kanal_energii', (.30, .13, .03), .2, .45, .05, mask=(1, 0, 0)),
 material('zar_krawedzi', (.42, .30, .20), .8, .24, .05, mask=(0, 1, 0), emis=(1, .36, .06)),
 material('tarcza', (.018, .018, .024), 1, .24, .15, scale=120, bump=.06)]

# ---------- budowa ----------
class Part:
    def __init__(s): s.v = []; s.f = []; s.m = []
    def add(s, rings, mats, caps=(None, None)):
        """rings: przekroje o tej samej liczbie punktów; mats: materiał albo f(i_stacji, j)"""
        b = len(s.v); n = len(rings[0])
        for r in rings: s.v += [tuple(p) for p in r]
        for i in range(len(rings)-1):
            for j in range(n):
                a, c = b+i*n+j, b+i*n+(j+1) % n; s.f.append((a, c, c+n, a+n)); s.m.append(mats(i, j) if callable(mats) else mats)
        for k, m in zip((0, len(rings)-1), caps):
            if m is None: continue
            ids = [b+k*n+j for j in range(n)]; s.f.append(tuple(ids[::-1] if k == 0 else ids)); s.m.append(m)
    def mesh(s, name):
        me = bpy.data.meshes.new(name); me.from_pydata(s.v, [], s.f)
        for m in PAL: me.materials.append(m)
        me.polygons.foreach_set('material_index', s.m); bm = bmesh.new(); bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=2e-5); bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in bm.faces: f.smooth = True
        for e in bm.edges: e.smooth = len(e.link_faces) == 2 and e.calc_face_angle(0) < math.radians(32) and e.link_faces[0].material_index == e.link_faces[1].material_index
        bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o

def lathe(P, prof, n=20, oy=1., mat=GOLD, caps=(None, None)):
    """prof: [(r, z, mat?)] wokół osi Z, przekrój owalny"""
    P.add([[(r[0]*math.cos(a), r[0]*oy*math.sin(a), r[1]) for a in (2*math.pi*j/n for j in range(n))] for r in prof], lambda i, j: prof[i][2] if len(prof[i]) > 2 else mat, caps=caps)
def disc(P, cx, cz, prof, n=36):
    """tarcza w płaszczyźnie klingi (oś Y); prof: [(r, y, mat)] od środka na zewnątrz, odbita na drugą stronę"""
    full = list(prof)+[(prof[i][0], -prof[i][1], prof[max(0, i-1)][2]) for i in range(len(prof)-1, -1, -1)]
    P.add([[(cx+max(r, 1e-6)*math.cos(a), y, cz+max(r, 1e-6)*math.sin(a)) for a in (2*math.pi*j/n for j in range(n))] for r, y, m in full], lambda i, j: full[i][2])
def horn(P, pts, size, mat):
    """wygięte ramię: oś (x, z), size(t) -> (pół szerokości, pół grubości); przekrój soczewkowy z granią"""
    rs = []
    for i, p in enumerate(pts):
        d = (Vector(pts[min(len(pts)-1, i+1)])-Vector(pts[max(0, i-1)])).normalized(); w, t = size(i/(len(pts)-1))
        rs.append([(p[0]-d.y*w*u, t*v, p[1]+d.x*w*u) for u, v in ((1, 0), (.62, .62), (0, 1), (-.62, .62), (-1, 0), (-.62, -.62), (0, -1), (.62, -.62))])
    P.add(rs, mat, caps=(mat, mat))
def bez(p0, p1, p2, p3, n):
    return [tuple(sum(c*p[k] for c, p in zip(((1-t)**3, 3*t*(1-t)**2, 3*t*t*(1-t), t**3), (p0, p1, p2, p3))) for k in (0, 1)) for t in (i/n for i in range(n+1))]
def grip(P, z0, z1, rx, ry, ribs=15, wire=True, waist=.10):
    """rękojeść: owal owinięty rzemieniem (zwoje w geometrii) i złotym drutem"""
    n, st, rs = 16, ribs*3, []; W = lambda t: 1-waist*math.sin(math.pi*t)*.9+.05*math.sin(math.pi*2*(t+.25))
    for i in range(st+1):
        t = i/st; ring = []
        for j in range(n):
            a = 2*math.pi*j/n; k = W(t)*(.97+.055*(1-abs(2*((t*ribs+j/n) % 1)-1))**.6); ring.append((rx*k*math.cos(a), ry*k*math.sin(a), lerp(z0, z1, t)))
        rs.append(ring)
    P.add(rs, LEATHER)
    if wire:
        rs = []; m = 90; q = .0012
        for i in range(m+1):
            t = i/m; a = 2*math.pi*t*ribs/3; o = Vector((math.cos(a), math.sin(a), 0)); c = Vector((rx*W(t)*1.02*o.x, ry*W(t)*1.02*o.y, lerp(z0+.002, z1-.002, t)))
            rs.append([c+o*q*math.cos(b)+Vector((0, 0, 1))*q*math.sin(b) for b in (0, math.pi/2, math.pi, 3*math.pi/2)])
        P.add(rs, GOLD)
stations = lambda n, extra: sorted(set(round(i/n, 5) for i in range(n+1)) | set(extra))
def sym(up): return lambda z: [(x, y, z) for x, y in up]+[(x, -y, z) for x, y in reversed(up)]

def concept_A():
    P = Part(); L = Z1-Z0
    def half(s):  # łagodne zwężenie, smukły sztych, zwężone ricasso
        a = lerp(.0340, .0240, s**1.15)  # szerokość dobrana do kamery gry: bohater ma w kadrze ok. 190 px
        if s > .84: a *= max(0, 1-((s-.84)/.16)**1.75)
        return a if s > .055 else a*.70
    thick = lambda s: lerp(.0062, .0034, s)*(1 if s < .9 else max(.12, 1-(s-.9)/.1*.88))
    ss = stations(46, (.0499, .0581, .735, .86, .9, .93, .955, .975, .99, .997)); rs = []
    for s in ss:
        a, t = half(s), thick(s); c = min(.0050*(1-smooth(.62, .74, s))+.0001, a*.3); d = .0030*(1-smooth(.66, .745, s)); sharp = s > .055
        ed = min(.0004 if sharp else .0022, t); h = .84 if sharp else .97; hy = min(.0017 if sharp else .0036, t)
        rs.append(sym([(a, ed), (a*h, hy), (a*.55, t*.97), (c+a*.05, t), (c, t-.0002), (c*.72, t-d), (0, t-d*1.06), (-c*.72, t-d), (-c, t-.0002), (-c-a*.05, t), (-a*.55, t*.97), (-a*h, hy), (-a, ed)])(Z0+L*s))
    seg = [STEEL, DARK, DARK, GOLD, GOLD, GLOW, GLOW, GOLD, GOLD, DARK, DARK, STEEL, STEEL]
    def bm(i, j):
        m = seg[j if j < 13 else 24-j if j < 25 else 12]; s = ss[i]
        return DARK if (s < .055 and m == STEEL) or (s >= .735 and m in (GLOW, GOLD)) else m
    P.add(rs, bm, caps=(DARK, STEEL)); cz = .080
    # jelec: ciemna tarcza zasłania świecący pierścień (zaćmienie), z niej dwa smukłe sierpy
    disc(P, 0, cz, [(0, .0108, INK), (.0120, .0106, INK), (.0205, .0092, INK), (.0222, .0078, GLOW), (.0246, .0078, GOLD), (.0252, .0100, GOLD), (.0272, .0110, GOLD), (.0300, .0096, GOLD), (.0318, .0050, GOLD), (.0322, 0, GOLD)], 40)
    for s in (1, -1):
        horn(P, bez((s*.026, cz-.006), (s*.052, cz-.016), (s*.088, cz-.008), (s*.112, cz+.030), 18), lambda t: (lerp(.0098, .0012, t**.85), lerp(.0074, .0010, t**.9)), GOLD)
        horn(P, bez((s*.026, cz+.010), (s*.044, cz+.006), (s*.064, cz+.010), (s*.080, cz+.030), 14), lambda t: (lerp(.0050, .0008, t), lerp(.0052, .0008, t)), DARK)
    lathe(P, [(.0146, .034), (.0168, .036), (.0168, .0385), (.0152, .0400, INK), (.0152, .0435), (.0178, .0455), (.0184, .0500), (.0150, .0540)], 20, .56, caps=(GOLD, GOLD)); grip(P, -.118, .036, .0150, .0125)
    lathe(P, [(.0150, -.117), (.0172, -.1185), (.0172, -.122), (.0150, -.124, INK), (.0144, -.128), (.0185, -.1315), (.0212, -.139), (.0208, -.147), (.0165, -.155, INK), (.0110, -.1585), (.0100, -.1625), (.0040, -.1665)], 20, .80, caps=(GOLD, GOLD))
    disc(P, 0, -.1425, [(0, .0186, INK), (.0085, .0182, INK), (.0092, .0174, GLOW), (.0104, .0174, GOLD), (.0112, .0186, GOLD), (.0130, .0176, GOLD), (.0136, .0120, GOLD)], 24)
    return P.mesh('A_ECLIPSE')

def concept_B():
    P = Part(); L = Z1-Z0
    def half(s):
        a = lerp(.0315, .0225, s)+.0025*math.sin(math.pi*s); return a*max(0, 1-((s-.80)/.20)**1.45) if s > .80 else a
    thick = lambda s: lerp(.0060, .0032, s)*(1 if s < .92 else max(.12, 1-(s-.92)/.08*.88))
    ss = stations(44, (.36, .3601, .72, .9, .93, .955, .975, .99, .997)); rs = []
    for s in ss:  # złota listwa grani do 1/3 długości, zakończona ostrołukiem
        a, t = half(s), thick(s); pl = s <= .36; c = min(.0105*(1-smooth(.05, .36, s)**2)+.0012 if pl else .0012, a*.6); gl = min(.0016, c*.5) if s < .72 else c*.3; ed = min(.0004, t); hy = min(.0014, t*.5)
        rs.append(sym([(a, ed), (a*.91, hy), (max(a*.60, c+.0008), t*.60), (max(a*.52, c+.0006), t*.52), (c+.0004, t*.88), (c, t*(1.08 if pl else .93)), (gl, t*(1.16 if pl else 1)), (0, t*(1.10 if s < .72 else 1.02)), (-gl, t*(1.16 if pl else 1)), (-c, t*(1.08 if pl else .93)), (-c-.0004, t*.88), (-max(a*.52, c+.0006), t*.52), (-max(a*.60, c+.0008), t*.60), (-a*.91, hy), (-a, ed)])(Z0+L*s))
    seg = [STEEL, DARK, DARK, DARK, GOLD, GOLD, GLOW, GLOW, GOLD, GOLD, DARK, DARK, DARK, STEEL, STEEL]
    def bm(i, j):
        m = seg[j if j < 15 else 28-j if j < 29 else 14]; s = ss[i]
        return DARK if (m == GOLD and s >= .36) or (m == GLOW and s >= .72) else m
    P.add(rs, bm, caps=(GOLD, STEEL)); cz = .080
    for i in range(9):  # promienie korony
        a = math.radians(22+17*i); l = .072 if i % 2 == 0 else .052
        if abs(22+17*i-90) < 18: continue
        horn(P, [((lerp(.018, l, t))*math.cos(a), cz-.004+lerp(.018, l, t)*math.sin(a)) for t in (0, .25, .5, .75, 1)], lambda t: (lerp(.0046, .0006, t), lerp(.0050, .0008, t)), GOLD if i % 2 == 0 else DARK)
    for s in (1, -1):
        horn(P, bez((0, cz-.018), (s*.045, cz-.022), (s*.095, cz-.014), (s*.128, cz+.004), 18), lambda t: (lerp(.0100, .0050, t), lerp(.0098, .0050, t)), GOLD)
        disc(P, s*.130, cz+.006, [(0, .0070, GLOW), (.0032, .0070, GOLD), (.0040, .0080, GOLD), (.0080, .0064, GOLD), (.0092, 0, GOLD)], 16)
    disc(P, 0, cz-.004, [(0, .0136, GLOW), (.0060, .0136, GOLD), (.0070, .0150, GOLD), (.0110, .0140, INK), (.0170, .0128, GOLD), (.0182, .0140, GOLD), (.0215, .0122, GOLD), (.0225, 0, GOLD)])
    lathe(P, [(.0150, .044), (.0180, .046), (.0180, .050), (.0160, .052), (.0205, .060)], 20, .85, caps=(GOLD, GOLD)); grip(P, -.128, .045, .0152, .0128, 13)
    lathe(P, [(.0142, -.040), (.0168, -.0415), (.0168, -.0455), (.0142, -.047)], 20, .84); lathe(P, [(.0150, -.127), (.0180, -.129), (.0170, -.134), (.0120, -.137)], 20, .84, caps=(GOLD, GOLD))
    disc(P, 0, -.158, [(0, .0112, GLOW), (.0050, .0112, GOLD), (.0058, .0128, GOLD), (.0100, .0118, INK), (.0160, .0102, GOLD), (.0170, .0112, GOLD), (.0210, .0086, GOLD), (.0222, 0, GOLD)], 32)
    for i in range(12):
        a = 2*math.pi*i/12; horn(P, [((.020+.012*t)*math.cos(a), -.158+(.020+.012*t)*math.sin(a)) for t in (0, .5, 1)], lambda t: (lerp(.0042, .0006, t), lerp(.0060, .0008, t)), GOLD)
    return P.mesh('B_CORONA')

def concept_C():
    P = Part(); L = Z1-Z0
    # jednosieczna: gruby ciemny grzbiet po -X, rozżarzone ostrze po +X, sztych ścięty
    back = lambda s: -.0165-.0015*math.sin(math.pi*s)+(0 if s < .80 else ((s-.80)/.20)**1.25*.046)
    bl = lambda s: .0215+.0075*math.sin(math.pi*min(1, s*1.05)**1.5)-.004*(1-smooth(0, .16, s)); edge = lambda s: bl(s) if s < .90 else bl(.9)+(s-.9)/.1*(.0275-bl(.9))
    thick = lambda s: lerp(.0072, .0042, s)*(1 if s < .86 else max(.1, 1-(s-.86)/.14*.9))
    ss = stations(46, (.12, .86, .9, .93, .955, .975, .99)); rs = []
    for s in ss:
        b, e, t = back(s), edge(s), thick(s); x = lambda k: b+max(e-b, .0006)*k
        rs.append(sym([(x(1), min(.0004, t)), (x(.93), min(.0011, t)), (x(.62), t*.56), (x(.55), t*.60), (x(.545), t*.38), (x(.50), t*.36), (x(.495), t*.92), (x(.30), t), (x(.10), t*.96), (x(0), t*.55)])(Z0+L*s))
    seg = [HOT, HOT, STEEL, DARK, GLOW, DARK, DARK, DARK, DARK, DARK]
    P.add(rs, lambda i, j: (lambda m: DARK if ss[i] >= .90 and m == GLOW else m)(seg[j if j < 10 else 18-j if j < 19 else 0]), caps=(DARK, HOT)); cz = .078
    def slab(pts, t0, m):
        n = len(pts); c = (sum(p[0] for p in pts)/n, sum(p[1] for p in pts)/n); r = lambda k, y: [(c[0]+(p[0]-c[0])*k, y, c[1]+(p[1]-c[1])*k) for p in pts]
        P.add([r(.80, -t0), r(1, -t0*.62), r(1, t0*.62), r(.80, t0)], m, caps=(m, m))
    # jelec kątowy, niesymetryczny: szpon od strony ostrza, krótki zaczep od grzbietu
    slab([(-.032, cz-.016), (.028, cz-.018), (.060, cz-.010), (.082, cz+.028), (.050, cz+.010), (.026, cz+.012), (-.022, cz+.012), (-.046, cz-.002)], .0125, DARK)
    slab([(.030, cz-.012), (.056, cz-.006), (.072, cz+.018), (.048, cz+.004), (.028, cz+.004)], .0142, GOLD)
    slab([(-.018, cz-.010), (.016, cz-.010), (.012, cz+.004), (-.014, cz+.004)], .0150, GOLD); slab([(-.010, cz-.0055), (.009, cz-.0055), (.006, cz+.0005), (-.008, cz+.0005)], .0158, GLOW)
    lathe(P, [(.0155, .044), (.0178, .047), (.0178, .056), (.0200, .062, DARK)], 8, .86, caps=(GOLD, GOLD)); grip(P, -.112, .045, .0150, .0128, 11, False)
    for z in (-.075, -.035, .005): lathe(P, [(.0138, z-.003), (.0160, z-.002), (.0160, z+.002), (.0138, z+.003)], 8, .86, DARK)
    slab([(-.018, -.112), (.018, -.112), (.024, -.128), (.010, -.156), (-.004, -.150), (-.020, -.130)], .0135, DARK); slab([(-.010, -.118), (.011, -.118), (.014, -.128), (.006, -.142), (-.010, -.130)], .0150, GOLD)
    return P.mesh('C_SOLAR_EDGE')

CON = {'A': concept_A, 'B': concept_B, 'C': concept_C}; SET = (A['--set'] or 'A,B,C').split(','); SW = {}
for k in SET:
    SW[k] = CON[k](); me = SW[k].data; me.calc_loop_triangles(); d = [v.co for v in me.vertices]
    print('MIECZ', SW[k].name, len(me.loop_triangles), 'tri', len(me.vertices), 'wierzch.', 'z', round(min(p.z for p in d), 3), round(max(p.z for p in d), 3), 'szer.', round(max(p.x for p in d)-min(p.x for p in d), 3))

# ---------- studio ----------
def studio():
    w = sc.world.node_tree.nodes['Background']; w.inputs[0].default_value = (.16, .175, .21, 1); w.inputs[1].default_value = .75
    for loc, e, sx, sy, col in (((-1.6, -2.2, 2.6), 130, .5, 2.4, (1, .95, .88)), ((2.4, -1.4, 1.2), 70, .4, 2.4, (.78, .87, 1)), ((.4, 2.6, 2.2), 150, 2.2, .5, (1, .93, .82)), ((0, -3., .3), 26, 3, 3, (1, 1, 1))):
        l = bpy.data.lights.new('L', 'AREA'); l.shape = 'RECTANGLE'; l.energy = e; l.size = sx; l.size_y = sy; l.color = col; o = bpy.data.objects.new('L', l); o.location = loc
        o.rotation_euler = (Vector((0, 0, .9))-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
    cam = bpy.data.objects.new('K', bpy.data.cameras.new('K')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.lens = 80; cam.data.clip_start = .01
    sc.render.image_settings.file_format = 'PNG'; sc.eevee.taa_render_samples = 48
    try: sc.eevee.use_raytracing = True
    except Exception: pass
    return cam
def shoot(cam, az, el, target, frame, path, w, h, roll=0):
    """frame: szerokość większego boku kadru w metrach"""
    sc.render.resolution_x, sc.render.resolution_y = w, h; d = frame/(2*math.tan(cam.data.angle/2)); a, e = math.radians(az), math.radians(el)
    v = Vector((math.sin(a)*math.cos(e), -math.cos(a)*math.cos(e), math.sin(e))); cam.location = Vector(target)+v*d
    cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = (-v).to_track_quat('-Z', 'Y') @ Quaternion((0, 0, 1), math.radians(roll)); sc.render.filepath = path; bpy.ops.render.render(write_still=True)
def load(f):
    i = bpy.data.images.load(f); w, h = i.size; a = np.empty(w*h*4, np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); os.remove(f); return a.reshape(h, w, 4)
def save(S, out):
    im = bpy.data.images.new('S', S.shape[1], S.shape[0]); im.pixels.foreach_set(S.astype(np.float32).ravel()); im.filepath_raw = out; im.file_format = 'JPEG'; im.save(); print('ARKUSZ', out)

VIEW = (A['--view'] or 'arkusz,dlon').split(',') if A['--out'] else []
cam = studio() if VIEW else None; tag = '-goracy' if A['--gorace'] else ''
if 'arkusz' in VIEW:
    for k, o in SW.items():
        for q in SW.values(): q.hide_render = q is not o
        W = PX*2; f = lambda n: os.path.join(OUT, f'_{k}{n}.png')
        shoot(cam, 0, 0, (0, 0, .46), 1.36, f(0), W, 380, 90); shoot(cam, 62, 0, (0, 0, .46), 1.36, f(1), W, 200, 90); shoot(cam, 24, 14, (0, 0, .04), .36, f(2), PX, 620); shoot(cam, 12, 4, (0, 0, .30), .30, f(3), PX, 620, 90)
        a, b, c, d = (load(f(i)) for i in range(4)); save(np.vstack([np.hstack([c, d]), b, a]), os.path.join(OUT, f'miecz-{o.name}{tag}.jpg'))
if 'dlon' in VIEW:
    import grip_pose as GP
    arm, body = GP.hero(ROOT); rows = []; GP.pose_guard(arm)
    for k, o in SW.items():
        for q in SW.values(): q.hide_render = q is not o
        o.matrix_world = GP.socket(arm); c = tuple(o.matrix_world.translation); r = []
        for i, (az, el, tg, fr) in enumerate(((-28, 6, (0, 0, .95), 2.2), (-90, 5, (0, 0, .95), 2.2), (-75, 8, c, .42), (20, 0, c, .42))):
            p = os.path.join(OUT, f'_h{k}{i}.png'); shoot(cam, az, el, tg, fr, p, PX//2, PX*7//10); r.append(load(p))
        rows.append(np.hstack(r)); o.matrix_world = Matrix.Identity(4)
    save(np.vstack(rows[::-1]), os.path.join(OUT, f'miecze-w-dloni{tag}.jpg'))
    # chwyt z bliska od strony palców, kciuka i nadgarstka: ramię wysunięte w bok, żeby tułów nie zasłaniał
    k = SET[0]; o = SW[k]
    for q in SW.values(): q.hide_render = q is not o
    GP.rot(arm, 'RightArm', 'Y', 60); o.matrix_world = GP.socket(arm); c = tuple(o.matrix_world.translation); r = []
    for i, (az, el) in enumerate(((0, 0), (90, 5), (180, 0), (-90, 0), (0, -70), (60, 50))):
        p = os.path.join(OUT, f'_g{i}.png'); shoot(cam, az, el, c, .34, p, PX//2, PX//2); r.append(load(p))
    save(np.vstack([np.hstack(r[3:]), np.hstack(r[:3])]), os.path.join(OUT, f'chwyt-{o.name}.jpg')); o.matrix_world = Matrix.Identity(4)
    for o in (arm, body): o.hide_render = True
for q in SW.values(): q.hide_render = False

# ---------- eksport: wypalenie map i jeden materiał ----------
if A['--blend']:
    for i, o in enumerate(SW.values()): o.location.x = i*.4
    os.makedirs(os.path.dirname(os.path.abspath(A['--blend'])), exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend'])); print('BLEND', A['--blend'])
    for o in SW.values(): o.location.x = 0
if A['--glb']:
    import sword_export; sword_export.run(sc, SW[SET[0]], MATS, PAL, os.path.abspath(A['--glb']), A['--tex'] or 2048)
