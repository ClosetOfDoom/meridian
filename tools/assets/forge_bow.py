# FORGE2: Luk Gwiezdny (Stellar Bow) - model, materialy, szkielet i klip naciagu (Blender 5.2, bpy, tryb -b).
# blender -b --factory-startup --python tools/assets/forge_bow.py -- --blend assets/forge/stellar_bow/stellar_bow.blend --glb WORK/stellar_bow_raw.glb
#
# Uklad jak mkBow() w free.js / motion/bow-contact.js (glTF): Y w gore, konce ramion y = +-10, cieciwa w spoczynku z = -0.5,
# strzal w +Z (przod luku), uchwyt w (0,0,0). Blender: Z w gore, przod = -Y (eksport glTF: Y_gltf = Z, Z_gltf = -Y).
# Elementy: majdan (obsydianowy oplot + zlote obraczki, polka strzaly), dwa ramiona recurve (zloto postarzane, wklad obsydianowy na
# brzuscu, turkusowa zyla energii), skrzydla-ornamenty przy majdanie, 5 punktow akumulacji energii (krysztaly: konce ramion,
# srodek majdanu, konce skrzydel), cieciwa. Materialy rozdzielone: gold_aged, obsidian, energy_turquoise, string.
# Szkielet: root, limb_up_1..3, limb_dn_1..3, nock. Klipy: Rest, Draw (0 -> pelny naciag 0.8 s), Release (0.25 s, powrot z drganiem).
# Ksztalt "drawn" (morph target) = poza pelnego naciagu, dla silnikow bez skinningu (uzywac klipu ALBO morfu, nie obu naraz).
import bpy, bmesh, sys, os, math
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
A = {argv[i]: argv[i + 1] for i in range(0, len(argv), 2)}
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
DRAW = 5.2          # dlugosc naciagu (j.), cieciwa z y=0.5 do 5.7 (Blender +Y = do lucznika)
STRING_Y = 0.5


def smooth(a, b, x):
    t = min(1, max(0, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


# ------------------------------------------------------------------ materialy
def mat(name, base, metal, rough, emit=None, strength=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*base, 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if emit:
        b.inputs['Emission Color'].default_value = (*emit, 1)
        b.inputs['Emission Strength'].default_value = strength
    return m


GOLD = mat('gold_aged', (0.62, 0.42, 0.14), 1.0, 0.38)
OBS = mat('obsidian', (0.035, 0.025, 0.05), 0.0, 0.12)
ENERGY = mat('energy_turquoise', (0.1, 0.85, 0.78), 0.0, 0.2, (0.15, 1.0, 0.88), 6.0)
STRING = mat('string', (0.75, 1.0, 0.97), 0.0, 0.3, (0.55, 1.0, 0.95), 2.5)
MATS = [GOLD, OBS, ENERGY, STRING]

# zloto postarzane: ciemniejsze w zaglebieniach i na krawedziach (kolor wierzcholkow mnozy kolor bazowy)
verts, faces, fmat, vcol, vgroup = [], [], [], [], []   # vgroup: lista {kosc: waga}


def V(co, col=(1, 1, 1), w=None):
    verts.append(tuple(co)); vcol.append(col); vgroup.append(w or {'root': 1.0})
    return len(verts) - 1


def F(idx, m):
    faces.append(tuple(idx)); fmat.append(m)


# ------------------------------------------------------------------ ramie: os, przekroj, wagi
def limb_center(h):
    """os ramienia dla h w [1.2, 10] (gorne; dolne lustrzane): wygiecie do przodu (-y), recurve na koncu (+y)."""
    t = (h - 1.2) / 8.8
    y = -1.05 * math.sin(math.pi * min(1, t / 0.82) * 0.5) * (1 - smooth(0.72, 1.0, t)) - 0.35 * t
    y += 1.55 * smooth(0.70, 1.0, t) ** 1.6
    return Vector((0, y, h))


def limb_weights(h, side):
    s = 'up' if side > 0 else 'dn'
    if h < 1.2:
        return {'root': 1.0}
    k = [1.2, 4.0, 7.0, 10.0]
    w = {}
    for i in range(3):
        mid = (k[i] + k[i + 1]) / 2
        w['limb_%s_%d' % (s, i + 1)] = max(0.0, 1 - abs(h - mid) / ((k[i + 1] - k[i]) * 0.85))
    w['root'] = max(0.0, 1 - (h - 1.2) / 1.4) * 0.8
    tot = sum(w.values()) or 1
    return {b: v / tot for b, v in w.items() if v > 1e-3}


def frame(h, side):
    c = limb_center(h)
    c2 = limb_center(min(10, h + 0.05)) if h < 9.95 else c
    c1 = limb_center(max(1.2, h - 0.05)) if h > 1.25 else c
    tan = (c2 - c1).normalized()
    nrm = Vector((1, 0, 0)).cross(tan).normalized()   # w plaszczyznie YZ, prostopadle do osi (brzusiec/plecy)
    if side < 0:
        c = Vector((c.x, c.y, -c.z)); tan = Vector((tan.x, tan.y, -tan.z)); nrm = Vector((nrm.x, nrm.y, -nrm.z))
    return c, tan, nrm


def limb(side, n=48, sides=14):
    rings = []
    for i in range(n + 1):
        h = 1.2 + 8.8 * i / n
        c, tan, nrm = frame(h, side)
        t = (h - 1.2) / 8.8
        wx = 0.52 * (1 - 0.62 * t) + 0.06 * math.sin(t * 40) * smooth(0.0, 0.1, t) * 0      # szerokosc (x)
        th = 0.24 * (1 - 0.55 * t) + 0.08 * smooth(0.9, 1.0, t)                          # grubosc (brzusiec-plecy)
        ring = []
        for j in range(sides):
            a = 2 * math.pi * j / sides
            ca, sa = math.cos(a), math.sin(a)
            # superelipsa: plaskie ramie z zaokraglonymi krawedziami
            px = math.copysign(abs(ca) ** 0.6, ca) * wx
            pz = math.copysign(abs(sa) ** 0.6, sa) * th
            co = c + Vector((px, 0, 0)) + nrm * pz
            edge = abs(ca) ** 6                                                         # krawedzie ciemniejsze (patyna)
            dirt = 0.78 + 0.22 * (1 - edge) - 0.12 * smooth(0.0, 0.15, t) * 0
            ring.append(V(co, (dirt, dirt * 0.96, dirt * 0.9), limb_weights(h, side)))
        rings.append(ring)
    for i in range(n):
        for j in range(sides):
            a, b = rings[i][j], rings[i][(j + 1) % sides]
            c_, d = rings[i + 1][(j + 1) % sides], rings[i + 1][j]
            F((a, b, c_, d) if side > 0 else (a, d, c_, b), 0)
    # zamkniecie konca
    tip = rings[-1]
    cc, _, _ = frame(10, side)
    ci = V(cc, (0.8, 0.77, 0.7), limb_weights(10, side))
    for j in range(sides):
        F((tip[j], tip[(j + 1) % sides], ci) if side > 0 else (tip[j], ci, tip[(j + 1) % sides]), 0)
    # wklad obsydianowy na brzuscu (strona cieciwy, +nrm) i zyla energii
    for part, (w0, lift, m) in enumerate([(0.26, 0.012, 1), (0.05, 0.022, 2)]):
        strip = []
        for i in range(4, n - 5):
            h = 1.2 + 8.8 * i / n
            c, tan, nrm = frame(h, side)
            t = (h - 1.2) / 8.8
            th = 0.24 * (1 - 0.55 * t) + 0.08 * smooth(0.9, 1.0, t)
            w = w0 * (1 - 0.6 * t) * (0.6 + 0.4 * math.sin(math.pi * (i - 4) / (n - 9)))
            base = c + nrm * (th + lift)
            col = (1, 1, 1)
            strip.append((V(base - Vector((w, 0, 0)), col, limb_weights(h, side)), V(base + Vector((w, 0, 0)), col, limb_weights(h, side))))
        for i in range(len(strip) - 1):
            a, b = strip[i], strip[i + 1]
            F((a[0], a[1], b[1], b[0]) if side > 0 else (a[0], b[0], b[1], a[1]), m)


def box(center, size, m, w=None, col=(1, 1, 1), rot=None):
    bm_v = []
    for dx in (-1, 1):
        for dy in (-1, 1):
            for dz in (-1, 1):
                p = Vector((dx * size[0], dy * size[1], dz * size[2]))
                if rot:
                    p = rot @ p
                bm_v.append(V(center + p, col, w))
    q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    for f in q:
        F(tuple(bm_v[i] for i in f), m)


def ring_band(z, r, height, m, sides=16):
    a0 = [V((r * math.cos(2 * math.pi * j / sides), r * 1.25 * math.sin(2 * math.pi * j / sides), z - height / 2)) for j in range(sides)]
    a1 = [V((r * math.cos(2 * math.pi * j / sides), r * 1.25 * math.sin(2 * math.pi * j / sides), z + height / 2)) for j in range(sides)]
    for j in range(sides):
        F((a0[j], a0[(j + 1) % sides], a1[(j + 1) % sides], a1[j]), m)


def gem(center, size, axis_len, m, w=None, up=Vector((0, 0, 1))):
    """krysztal (podwojna piramida 6-boczna, wydluzona wzdluz up)"""
    up = up.normalized()
    s1 = up.orthogonal().normalized(); s2 = up.cross(s1)
    ring = [V(center + (s1 * math.cos(a) + s2 * math.sin(a)) * size, (1, 1, 1), w) for a in (2 * math.pi * k / 6 for k in range(6))]
    top = V(center + up * axis_len, (1, 1, 1), w); bot = V(center - up * axis_len, (1, 1, 1), w)
    for k in range(6):
        F((ring[k], ring[(k + 1) % 6], top), m); F((ring[(k + 1) % 6], ring[k], bot), m)
    return center


# ------------------------------------------------------------------ budowa
limb(+1); limb(-1)
# majdan: rdzen obsydianowy (oplot) i zlote obraczki
n, sides = 24, 16
rings = []
for i in range(n + 1):
    z = -1.35 + 2.7 * i / n
    rr = 0.26 + 0.05 * math.cos(z * 2.2) + 0.02 * (math.sin(z * 30) > 0.2)            # zwoje oplotu
    ring = [V((rr * math.cos(2 * math.pi * j / sides), 0.06 + rr * 1.3 * math.sin(2 * math.pi * j / sides), z), (1, 1, 1), limb_weights(abs(z), 1 if z >= 0 else -1) if abs(z) > 1.2 else {'root': 1}) for j in range(sides)]
    rings.append(ring)
for i in range(n):
    for j in range(sides):
        F((rings[i][j], rings[i][(j + 1) % sides], rings[i + 1][(j + 1) % sides], rings[i + 1][j]), 1)
for z in (-1.3, -0.45, 0.45, 1.3):
    ring_band(z, 0.31, 0.12, 0)
# polka strzaly (zloty klin po lewej stronie majdanu, +x)
box(Vector((0.3, 0.0, 0.62)), (0.06, 0.22, 0.05), 0, {'root': 1})
# skrzydla-ornamenty przy majdanie (polksiezyce wysuniete do przodu, -y), gore i dol
for side in (1, -1):
    for k in range(3):
        h0 = 1.4 + k * 0.55
        c, tan, nrm = frame(h0, side)
        L = 2.0 - k * 0.5
        base = c + Vector((0, -0.05, 0))
        pts = []
        for s in range(9):
            t = s / 8
            p = base + Vector((0, -L * t, side * (0.55 * t * t + 0.12 * math.sin(t * math.pi))))
            pts.append(p)
        prev = None
        for s, p in enumerate(pts):
            wid = 0.17 * (1 - s / 9) + 0.02
            a = V(p + Vector((-0.05, 0, -wid * side)), (0.9, 0.85, 0.75), limb_weights(h0, side))
            b = V(p + Vector((0.05, 0, -wid * side)), (0.9, 0.85, 0.75), limb_weights(h0, side))
            cc = V(p + Vector((0.05, 0, wid * side)), (0.9, 0.85, 0.75), limb_weights(h0, side))
            d = V(p + Vector((-0.05, 0, wid * side)), (0.9, 0.85, 0.75), limb_weights(h0, side))
            if prev:
                pa, pb, pc, pd = prev
                for q in ((pa, pb, b, a), (pb, pc, cc, b), (pc, pd, d, cc), (pd, pa, a, d)):
                    F(q if side > 0 else q[::-1], 0)
            prev = (a, b, cc, d)
        if k == 0:
            gem(pts[-1] + Vector((0, -0.08, side * 0.05)), 0.07, 0.16, 2, limb_weights(h0, side), Vector((0, -1, side * 0.6)))
# punkty akumulacji energii: srodek majdanu (duzy), konce ramion
gem(Vector((0, -0.38, 0)), 0.16, 0.36, 2, {'root': 1}, Vector((0, 0, 1)))
ring_band(0.0, 0.2, 0.06, 0)
for side in (1, -1):
    c, tan, nrm = frame(9.6, side)
    gem(c + Vector((0, -0.12, 0)), 0.09, 0.24, 2, limb_weights(9.6, side), tan)
    # nasadka konca (zloty pierscien z wycieciem na cieciwe)
    c2, _, _ = frame(9.85, side)
    box(c2, (0.12, 0.1, 0.06), 0, limb_weights(9.85, side))

# cieciwa: od konca gornego przez punkt nocku do konca dolnego, 2 x 12 segmentow, wagi do nock i kosci konca
top = frame(9.9, 1)[0]; bottom = frame(9.9, -1)[0]
nock = Vector((0, STRING_Y, 0))
srings = []
SEG = 12
for half, tipp, bone in ((0, top, 'limb_up_3'), (1, bottom, 'limb_dn_3')):
    for i in range(SEG + (1 if half == 1 else 0)):
        t = i / SEG
        if half == 0:
            p = tipp.lerp(nock, t); wn = t
        else:
            p = nock.lerp(tipp, t); wn = 1 - t
        w = {'nock': wn, bone: 1 - wn} if 0 < wn < 1 else ({'nock': 1.0} if wn >= 1 else {bone: 1.0})
        srings.append([V(p + Vector((0.03 * math.cos(a), 0.03 * math.sin(a), 0)), (1, 1, 1), w) for a in (2 * math.pi * k / 6 for k in range(6))])
for i in range(len(srings) - 1):
    for j in range(6):
        F((srings[i][j], srings[i][(j + 1) % 6], srings[i + 1][(j + 1) % 6], srings[i + 1][j]), 3)

me = bpy.data.meshes.new('stellar_bow')
me.from_pydata(verts, [], faces)
me.validate()
for m in MATS:
    me.materials.append(m)
for p, mi in zip(me.polygons, fmat):
    p.material_index = mi
    p.use_smooth = mi != 2
ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
for i, c in enumerate(vcol):
    ca.data[i].color = (*c, 1)
ob = bpy.data.objects.new('stellar_bow', me)
sc.collection.objects.link(ob)
# kolor wierzcholkow mnozy kolor bazowy zlota (patyna)
nt = GOLD.node_tree
vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'
mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
mix.inputs[6].default_value = (0.62, 0.42, 0.14, 1)
nt.links.new(vc.outputs['Color'], mix.inputs[7]); nt.links.new(mix.outputs[2], nt.nodes['Principled BSDF'].inputs['Base Color'])

# ------------------------------------------------------------------ szkielet
arm = bpy.data.armatures.new('bow_rig')
ao = bpy.data.objects.new('bow_rig', arm)
sc.collection.objects.link(ao)
bpy.context.view_layer.objects.active = ao
bpy.ops.object.mode_set(mode='EDIT')
eb = arm.edit_bones
root = eb.new('root'); root.head = (0, 0, -0.6); root.tail = (0, 0, 0.6)
for side, s in ((1, 'up'), (-1, 'dn')):
    parent = root
    k = [1.2, 4.0, 7.0, 10.0]
    for i in range(3):
        b = eb.new('limb_%s_%d' % (s, i + 1))
        b.head = frame(k[i], side)[0]; b.tail = frame(k[i + 1], side)[0]
        b.parent = parent; b.use_connect = i > 0
        parent = b
nb = eb.new('nock'); nb.head = (0, STRING_Y, 0); nb.tail = (0, STRING_Y + 0.8, 0); nb.parent = root
bpy.ops.object.mode_set(mode='OBJECT')
ob.parent = ao
for b in arm.bones:
    ob.vertex_groups.new(name=b.name)
for i, w in enumerate(vgroup):
    for bn, val in w.items():
        if val > 0:
            ob.vertex_groups[bn].add([i], val, 'REPLACE')
mod = ob.modifiers.new('rig', 'ARMATURE'); mod.object = ao

# ------------------------------------------------------------------ klipy
fps = 30
sc.render.fps = fps
def key_pose(action_name, frames):
    act = bpy.data.actions.new(action_name)
    ao.animation_data_create(); ao.animation_data.action = act
    for f, pose in frames:
        for pb in ao.pose.bones:
            pb.rotation_mode = 'XYZ'
            pb.rotation_euler = (0, 0, 0); pb.location = (0, 0, 0)
        for bn, (rot, loc) in pose.items():
            pb = ao.pose.bones[bn]
            pb.rotation_euler = rot; pb.location = loc
        for pb in ao.pose.bones:
            pb.keyframe_insert('rotation_euler', frame=f); pb.keyframe_insert('location', frame=f)
    act.use_fake_user = True
    tr = ao.animation_data.nla_tracks.new(); tr.name = action_name
    st = tr.strips.new(action_name, int(frames[0][0]), act); tr.mute = True
    ao.animation_data.action = None
    return act


def drawn(k):
    """poza naciagu k (0..1): ramiona ugiete ku lucznikowi (+y), nock cofniety o DRAW*k"""
    p = {}
    for s, sg in (('up', 1), ('dn', -1)):
        for i, a in enumerate((0.12, 0.18, 0.22)):
            p['limb_%s_%d' % (s, i + 1)] = ((sg * a * k, 0, 0), (0, 0, 0))
    # kosc nock: os Y kosci = swiatowe +Y, lokalne przesuniecie wzdluz y kosci
    p['nock'] = ((0, 0, 0), (0, DRAW * k, 0))
    return p


key_pose('Rest', [(0, drawn(0)), (1, drawn(0))])
key_pose('Draw', [(0, drawn(0)), (8, drawn(0.35)), (18, drawn(0.8)), (24, drawn(1.0))])
key_pose('Release', [(0, drawn(1.0)), (2, drawn(-0.12)), (4, drawn(0.06)), (6, drawn(-0.03)), (8, drawn(0))])

# ksztalt "drawn" (morph target) z pozy pelnego naciagu
ao.animation_data.action = bpy.data.actions['Draw']
sc.frame_set(24)
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
ob.shape_key_add(name='Basis', from_mix=False)
dg = bpy.context.evaluated_depsgraph_get()
ev = ob.evaluated_get(dg)
emesh = ev.to_mesh()
sk = ob.shape_key_add(name='drawn', from_mix=False)
for i, v in enumerate(emesh.vertices):
    sk.data[i].co = v.co
ev.to_mesh_clear()
sk.value = 0.0
ao.animation_data.action = None
sc.frame_set(0)
for pb in ao.pose.bones:
    pb.rotation_euler = (0, 0, 0); pb.location = (0, 0, 0)
tri = sum(len(p.vertices) - 2 for p in me.polygons)
print('KROK luk tri', tri, 'verts', len(verts), 'kosci', len(arm.bones))

os.makedirs(os.path.dirname(os.path.abspath(A['--blend'])), exist_ok=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend']), compress=True)
for o in sc.objects:
    o.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(A['--glb']), export_format='GLB', export_yup=True, export_skins=True,
                          export_animations=True, export_animation_mode='NLA_TRACKS', export_morph=True, export_vertex_color='ACTIVE',
                          export_def_bones=False, export_force_sampling=True)
print('ZAPIS', A['--blend'], A['--glb'])
