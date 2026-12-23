# FORGE: grazer (animal_grazer.glb z Meshy) - szkielet czworonoga, wagi, normalne i klipy walk/run/idle.
# blender -b --factory-startup --python tools/assets/forge_grazer.py -- --in assets/meshy/animal_grazer.glb --blend wy.blend --glb wy.glb
# Oryginal nie ma szkieletu: w grze (motion/habitat.js) zwierze bez klipow tylko podskakuje i sie przesuwa.
# motion/cast.js uzywa klipow 'walk' i 'run' (1:1 przy 5.4 i 15 j./s, wysokosc 6.2 j.), wiec rytm i dlugosc kroku sa dobrane do tych predkosci.
# Geometria, UV i tekstura bez zmian (te same wierzcholki); zmiany: zszycie szwow UV dla normalnych, normalne wazone, szkielet, wagi, klipy.
import os, sys, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix, Quaternion
import bpy_common as C

A = C.parse(C.args_after_dashes(), {'--in': str, '--blend': str, '--glb': str})
bpy.ops.wm.read_factory_settings(use_empty=True)
objs = C.import_glb(A['--in'])
me_obj = next(o for o in objs if o.type == 'MESH')
me_obj.name = 'Grazer'
me = me_obj.data
fps = 30
bpy.context.scene.render.fps = fps

# ---------- 1. normalne: zszycie szwow UV (Meshy rozcina wierzcholki na szwach -> 526 wysp, widoczne krawedzie cieniowania) ----------
nv0 = len(me.vertices)
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bm.to_mesh(me); bm.free()
nv1 = len(me.vertices)
for p in me.polygons:
    p.use_smooth = True
# normalne wazone polem scian, ostre krawedzie powyzej 70 stopni zostaja ostre (rogi, kopyta)
bpy.context.view_layer.objects.active = me_obj
me_obj.select_set(True)
try:
    bpy.ops.object.shade_auto_smooth(angle=math.radians(70))
except Exception as e:
    print('auto smooth:', e)
wn = me_obj.modifiers.new('wn', 'WEIGHTED_NORMAL'); wn.mode = 'FACE_AREA'; wn.weight = 50; wn.keep_sharp = True
for m in list(me_obj.modifiers):
    bpy.ops.object.modifier_apply(modifier=m.name)
print('SZWY', nv0, '->', nv1, 'wierzcholkow po zszyciu')

# ---------- 2. szkielet ----------
co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
G = float(co[:, 2].min())          # poziom ziemi (model wycentrowany: z od -0.898)
def P(x, y, z):                    # punkt anatomiczny: z liczone od ziemi
    return Vector((x, y, z + G))

# punkty z przekrojow siatki (y < 0 przod, +x lewa strona zwierzecia)
J = {
    'Root': (P(0, 0.07, 0), P(0, 0.07, 0.25)),
    'Pelvis': (P(0, 0.50, 1.12), P(0, 0.16, 1.15)),
    'Spine': (P(0, 0.16, 1.15), P(0, -0.12, 1.13)),
    'Chest': (P(0, -0.12, 1.13), P(0, -0.33, 1.20)),
    'Neck1': (P(0, -0.33, 1.20), P(0, -0.45, 1.38)),
    'Neck2': (P(0, -0.45, 1.38), P(0, -0.56, 1.53)),
    'Head': (P(0, -0.56, 1.53), P(0, -0.86, 1.30)),
    'Tail1': (P(0, 0.76, 1.17), P(0, 0.85, 1.05)),
    'Tail2': (P(0, 0.85, 1.05), P(0, 0.89, 0.86)),
}
parent = {'Pelvis': 'Root', 'Spine': 'Pelvis', 'Chest': 'Spine', 'Neck1': 'Chest', 'Neck2': 'Neck1', 'Head': 'Neck2',
          'Tail1': 'Pelvis', 'Tail2': 'Tail1'}
for s, sx in (('L', 1), ('R', -1)):
    f = lambda x, y, z: P(sx * x, y, z)
    J['UpperArm_' + s] = (f(0.13, -0.22, 1.00), f(0.12, -0.19, 0.74))
    J['Forearm_' + s] = (f(0.12, -0.19, 0.74), f(0.135, -0.255, 0.44))
    J['CannonF_' + s] = (f(0.135, -0.255, 0.44), f(0.18, -0.29, 0.10))
    J['HoofF_' + s] = (f(0.18, -0.29, 0.10), f(0.20, -0.39, 0.0))
    J['Thigh_' + s] = (f(0.13, 0.60, 1.08), f(0.11, 0.53, 0.79))
    J['Shin_' + s] = (f(0.11, 0.53, 0.79), f(0.10, 0.80, 0.49))
    J['CannonH_' + s] = (f(0.10, 0.80, 0.49), f(0.19, 0.60, 0.10))
    J['HoofH_' + s] = (f(0.19, 0.60, 0.10), f(0.22, 0.50, 0.0))
    parent.update({'UpperArm_' + s: 'Chest', 'Forearm_' + s: 'UpperArm_' + s, 'CannonF_' + s: 'Forearm_' + s, 'HoofF_' + s: 'CannonF_' + s,
                   'Thigh_' + s: 'Pelvis', 'Shin_' + s: 'Thigh_' + s, 'CannonH_' + s: 'Shin_' + s, 'HoofH_' + s: 'CannonH_' + s})

arm_d = bpy.data.armatures.new('GrazerRig'); arm = bpy.data.objects.new('GrazerRig', arm_d)
bpy.context.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode='EDIT')
for n, (h, t) in J.items():
    b = arm_d.edit_bones.new(n); b.head = h; b.tail = t; b.roll = 0
for n, p in parent.items():
    b = arm_d.edit_bones[n]; b.parent = arm_d.edit_bones[p]; b.use_connect = False
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- 3. wagi: odleglosc od odcinkow kosci, z ograniczeniem kandydatow do anatomicznego obszaru ----------
names = list(J.keys())
seg = {n: (np.array(J[n][0]), np.array(J[n][1])) for n in names}
def dist_seg(p, a, b):
    ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * ab), axis=1)
D = np.stack([dist_seg(co, *seg[n]) for n in names], 1)
x, y, z = co[:, 0], co[:, 1], co[:, 2] - G
allow = np.zeros_like(D, bool)
ix = {n: i for i, n in enumerate(names)}
def ok(mask, *bones):
    for b in bones:
        allow[mask, ix[b]] = True
body = ['Pelvis', 'Spine', 'Chest']
legsF = lambda s: ['UpperArm_' + s, 'Forearm_' + s, 'CannonF_' + s, 'HoofF_' + s]
legsH = lambda s: ['Thigh_' + s, 'Shin_' + s, 'CannonH_' + s, 'HoofH_' + s]
head = (y < -0.40) & (z > 1.05)
neck = (y < -0.28) & (z > 0.95) & ~head
tail = (y > 0.74) & (z > 0.70) & (np.abs(x) < 0.08)
low = z < 0.66                                     # ponizej brzucha (brzuch ~0.75): tylko noga danej cwiartki
front = y < 0.15
mid_belly = np.abs(x) < 0.06                       # linia srodkowa brzucha i grzbietu: bez kosci nog
for s, sx in (('L', 1), ('R', -1)):
    side = (x * sx) > 0
    ok(low & front & side, *legsF(s))
    ok(low & ~front & side, *legsH(s))
    # przejscie noga-tulow (lokiec, staw kolanowy): tylko wierzcholki blisko gornych kosci nogi, po swojej stronie
    nearF = np.minimum(D[:, ix['UpperArm_' + s]], D[:, ix['Forearm_' + s]]) < 0.085
    nearH = np.minimum(D[:, ix['Thigh_' + s]], D[:, ix['Shin_' + s]]) < 0.085
    trans = ~low & (z < 0.98) & side & ~mid_belly & ~head & ~neck & ~tail
    ok(trans & front & nearF, 'UpperArm_' + s, 'Forearm_' + s)
    ok(trans & ~front & nearH, 'Thigh_' + s, 'Shin_' + s)
ok(~low & ~head & ~neck & ~tail, *body)
ok(neck, 'Chest', 'Neck1', 'Neck2')
ok(head, 'Neck2', 'Head')
ok(tail, 'Pelvis', 'Tail1', 'Tail2')
# rogi i uszy sztywno z glowa
rigid_head = head & ((z > 1.62) | (np.abs(x) > 0.12))
allow[rigid_head] = False; allow[rigid_head, ix['Head']] = True
none = ~allow.any(1)
allow[none, ix['Spine']] = True
W = np.where(allow, 1.0 / (D ** 4 + 1e-7), 0)
# 4 najwieksze wplywy (limit glTF), normalizacja
order = np.argsort(-W, 1)
keep = np.zeros_like(W, bool); np.put_along_axis(keep, order[:, :4], True, 1)
W = np.where(keep, W, 0); W /= W.sum(1, keepdims=True)
W[W < 0.01] = 0; W /= W.sum(1, keepdims=True)
for n in names:
    vg = me_obj.vertex_groups.new(name=n)
    w = W[:, ix[n]]
    for i in np.nonzero(w)[0]:
        vg.add([int(i)], float(w[i]), 'REPLACE')
me_obj.parent = arm
mod = me_obj.modifiers.new('Armature', 'ARMATURE'); mod.object = arm
print('WAGI bez kandydata:', int(none.sum()), '| wplywow na wierzcholek srednio', float((W > 0).sum(1).mean()))

# ---------- 4. klipy: dwukosciowe IK w plaszczyznie strzalkowej liczone w Pythonie, zapis jako FK (kwaterniony) ----------
pb = arm.pose.bones
for b in pb:
    b.rotation_mode = 'QUATERNION'
rest = {n: arm_d.bones[n].matrix_local.copy() for n in names}
L = {n: (J[n][1] - J[n][0]).length for n in names}

def set_dir(n, head, d, twist=None):
    """Ustaw kosc n tak, by z glowy 'head' celowala w kierunku d (armature space), minimalny obrot wzgledem spoczynku."""
    R0 = rest[n].to_3x3()
    q = (R0 @ Vector((0, 1, 0))).rotation_difference(d)
    R = q.to_matrix() @ R0
    pb[n].matrix = Matrix.Translation(head) @ R.to_4x4()

def rotX(v, a):
    return Matrix.Rotation(a, 3, 'X') @ v

def solve2(B, T, a, b, bend):
    """IK dwoch kosci w plaszczyznie YZ (x liniowo). bend=+1: staw wypchniety do przodu (-Y), -1: do tylu."""
    d = T - B; dyz = Vector((0, d.y, d.z)); L2 = dyz.length
    L2 = min(max(L2, abs(a - b) + 1e-4), a + b - 1e-4)
    u = dyz.normalized()
    cosA = (a * a + L2 * L2 - b * b) / (2 * a * L2)
    ang = math.acos(max(-1, min(1, cosA)))
    c1 = B + rotX(u, ang) * a; c2 = B + rotX(u, -ang) * a
    # wybierz staw po zadanej stronie linii B-T
    def side(c):
        return (c - B).cross(Vector((0, d.y, d.z))).x
    J1 = c1 if (side(c1) > 0) == (bend > 0) else c2
    J1.x = B.x + (T.x - B.x) * a / (a + b)
    return J1, B + (Vector((T.x - B.x, 0, 0)) + u * L2)

LEGS = []
for s in ('L', 'R'):
    LEGS.append(dict(n=('UpperArm_' + s, 'Forearm_' + s, 'CannonF_' + s, 'HoofF_' + s), front=True, s=s))
    LEGS.append(dict(n=('Thigh_' + s, 'Shin_' + s, 'CannonH_' + s, 'HoofH_' + s), front=False, s=s))

def smooth(x):
    return x * x * (3 - 2 * x)

def pose_frame(t, gait):
    T, beta, lift, travel = gait['T'], gait['beta'], gait['lift'], gait['travel']
    ph = (t / T) % 1.0
    w = 2 * math.pi * ph
    # tulow: podskok dwa razy na cykl (step) albo raz (galop), kolysanie, zginanie kregoslupa w galopie
    bob = gait['bob'] * math.cos(2 * w if gait['name'] == 'walk' else w)
    pitch = gait['pitch'] * math.sin(w + gait.get('pitch_ph', 0))
    roll = gait['roll'] * math.sin(w)
    for b in pb:
        b.matrix_basis = Matrix.Identity(4)
    pb['Root'].location = (0, 0, 0)
    # kosci tulowia: obrot w ukladzie lokalnym kosci przez macierz w przestrzeni armatury
    def rot_local(n, rx=0.0, ry=0.0, rz=0.0, off=None):
        M = pb[n].matrix.copy()
        h = M.to_translation()
        R = (Matrix.Rotation(rz, 3, 'Z') @ Matrix.Rotation(ry, 3, 'Y') @ Matrix.Rotation(rx, 3, 'X')) @ M.to_3x3()
        pb[n].matrix = Matrix.Translation(h + (off or Vector())) @ R.to_4x4()
        bpy.context.view_layer.update()
    bpy.context.view_layer.update()
    rot_local('Pelvis', rx=pitch, ry=roll, off=Vector((0, 0, bob - gait['crouch'])))   # lekko ugiete nogi: wyprostowana noga nie ma zapasu na krok
    flex = gait['flex'] * math.sin(w + gait.get('flex_ph', 0))
    rot_local('Spine', rx=-flex * 0.5)
    rot_local('Chest', rx=-flex * 0.5 - pitch * 0.3)
    nod = gait['nod'] * math.sin(2 * w + gait.get('nod_ph', 0)) if gait['name'] == 'walk' else gait['nod'] * math.sin(w + gait.get('nod_ph', 0))
    rot_local('Neck1', rx=gait.get('neck', 0) + nod * 0.5)
    rot_local('Neck2', rx=nod * 0.5)
    rot_local('Head', rx=-nod * 0.7 - pitch * 0.5 + gait.get('head', 0))
    rot_local('Tail1', rx=gait.get('tail_up', 0), rz=gait['tail'] * math.sin(w))
    rot_local('Tail2', rx=gait.get('tail_up', 0) * 0.5 + 0.1 * math.sin(2 * w), rz=gait['tail'] * math.sin(w - 0.8))
    # nogi
    for leg in LEGS:
        up, mid, can, hoof = leg['n']
        off = gait['off'][('F' if leg['front'] else 'H') + leg['s']]
        p = (ph + off) % 1.0
        F0 = J[can][1]                                    # pozycja peciny w spoczynku
        half = travel / 2
        if p < beta:                                      # podporowa: stopa sunie do tylu po ziemi (+Y)
            s_ = p / beta
            dy = -half + travel * s_
            dz = 0.0
            hoof_a = 0.0
        else:                                             # wymach: luk do przodu
            s_ = (p - beta) / (1 - beta)
            dy = half - travel * smooth(s_)
            dz = lift * math.sin(math.pi * s_) * (1.15 if leg['front'] else 0.9)
            dy += (0.10 if leg['front'] else 0.04) * math.sin(math.pi * s_) * (1 - s_) * (lift / 0.12)   # stopa podciagnieta pod brzuch na poczatku wymachu
            hoof_a = gait['curl'] * math.sin(math.pi * min(1, s_ * 1.3))
        T_ = F0 + Vector((0, dy, dz))
        A_ = pb[up].head.copy()
        # lopatka/miednica: gdy stopa jest poza zasiegiem wyprostowanej nogi, staw barkowy/biodrowy przesuwa sie wzdluz tulowia (do 0.10)
        R_all = (L[up] + L[mid] + L[can]) * 0.995
        dzA = abs(T_.z - A_.z)
        if dzA < R_all:
            need = abs(T_.y - A_.y) - math.sqrt(R_all ** 2 - dzA ** 2)
            if need > 0:
                A_.y += math.copysign(min(need, 0.10), T_.y - A_.y)
        # gorna kosc (lopatka/udo) wychyla sie w strone stopy
        d0 = (J[up][1] - J[up][0]).normalized()
        sw = math.atan2(T_.y - F0.y, 0.9) * 0.55     # stopa z przodu (-Y) -> dolny koniec kosci tez do przodu
        d_up = rotX(d0, sw)
        set_dir(up, A_, d_up); bpy.context.view_layer.update()
        B_ = pb[up].tail.copy()
        if p < beta:
            # przetaczanie kopyta: czubek stoi na ziemi, a gdy pecina nie siega celu, kopyto obraca sie wokol czubka
            hv = J[hoof][1] - J[hoof][0]; toe = J[hoof][1] + Vector((0, dy, 0)); reach = (L[mid] + L[can]) * 0.998
            for k in range(0, 41):
                a_ = (k + 1) // 2 * 0.025 * (1 if k % 2 else -1)
                F_ = toe - rotX(hv, a_)
                if (F_ - B_).length <= reach:
                    T_, hoof_a = F_, a_
                    break
        Jt, Tf = solve2(B_, T_, L[mid], L[can], +1 if leg['front'] else -1)
        set_dir(mid, B_, (Jt - B_).normalized()); bpy.context.view_layer.update()
        set_dir(can, pb[mid].tail.copy(), (Tf - pb[mid].tail).normalized()); bpy.context.view_layer.update()
        hd = (J[hoof][1] - J[hoof][0]).normalized()
        # kopyto: plasko na ziemi, w wymachu podwiniete (czubek do tylu i w gore)
        set_dir(hoof, pb[can].tail.copy(), rotX(hd, hoof_a if (leg['front'] or p < beta) else hoof_a * 0.8)); bpy.context.view_layer.update()

def bake(name, gait, frames):
    act = bpy.data.actions.new(name); act.use_fake_user = True
    arm.animation_data_create(); arm.animation_data.action = act
    for f in range(frames + 1):
        t = f / fps
        pose_frame(t, gait)
        for b in pb:
            b.keyframe_insert('rotation_quaternion', frame=f, group=b.name)
            if b.name == 'Pelvis' or b.name.startswith(('UpperArm_', 'Thigh_')):
                b.keyframe_insert('location', frame=f, group=b.name)
    # ciaglosc petli: ostatnia klatka = pierwsza
    for fc in C_fcurves(act):
        k = fc.keyframe_points
        k[-1].co.y = k[0].co.y
        for p in k:
            p.interpolation = 'LINEAR'
    return act

def C_fcurves(act):
    try:
        return list(act.fcurves)
    except AttributeError:   # akcje warstwowe (Blender 4.4+/5.x)
        out = []
        for layer in act.layers:
            for strip in layer.strips:
                for cb in strip.channelbags:
                    out += list(cb.fcurves)
        return out

# predkosci modelu przy 1:1 w grze: walk 5.4 j/s, run 15 j/s; skala = 6.2 j / wysokosc modelu
H = float(co[:, 2].max() - co[:, 2].min())
norm = 6.2 / H
v_walk, v_run = 5.4 / norm, 15.0 / norm
WALK = dict(name='walk', crouch=0.04, T=0.6, beta=0.68, lift=0.12, bob=0.012, pitch=0.015, roll=0.02, flex=0.0, nod=0.05, tail=0.05, curl=1.1,
            off={'HL': 0.0, 'FL': 0.25, 'HR': 0.5, 'FR': 0.75}, neck=0.0, head=0.0)
WALK['travel'] = v_walk * WALK['beta'] * WALK['T']
RUN = dict(name='run', crouch=0.03, T=0.4, beta=0.34, lift=0.24, bob=0.05, pitch=0.09, pitch_ph=0.6, roll=0.015, flex=0.14, flex_ph=0.3, nod=0.07, nod_ph=2.2,
           tail=0.04, tail_up=-0.12, curl=1.6, off={'HL': 0.0, 'HR': 0.1, 'FL': 0.5, 'FR': 0.6}, neck=-0.12, head=0.1)
RUN['travel'] = v_run * RUN['beta'] * RUN['T']
# start petli w chwili, gdy noga w wymachu prawie dotyka ziemi (klatka 0 = poza stojaca, ktorej cast.js uzywa na postoju)
# (faza p: 0 = postawienie stopy z przodu, beta = oderwanie). Dla stepu jedna noga zawsze jest w wymachu: wybieramy chwile,
# gdy lewa tylna (HL) konczy wymach (p=0.95), a pozostale stoja.
for g in (WALK, RUN):
    shift = 0.95 - g['off']['HL']
    g['off'] = {k: (v + shift) % 1.0 for k, v in g['off'].items()}
print('KROK walk: v=%.3f m/s, przesuw stopy %.3f; run: v=%.3f, przesuw %.3f' % (v_walk, WALK['travel'], v_run, RUN['travel']))

def gait_report(name, gait, v):
    """Kontrola stop z wypieczonego klipu: w fazie podporowej kopyto powinno sunac do tylu z predkoscia v i lezec na ziemi."""
    arm.animation_data.action = bpy.data.actions[name]
    n = int(round(gait['T'] * fps)); worst_slip = 0.0; worst_lift = 0.0
    prev = {}
    for f in range(n + 1):
        bpy.context.scene.frame_set(f)
        ph = (f / fps / gait['T']) % 1.0
        for leg in LEGS:
            hoof = leg['n'][3]
            p_ = (ph + gait['off'][('F' if leg['front'] else 'H') + leg['s']]) % 1.0
            tip = arm.matrix_world @ pb[hoof].tail
            if p_ < gait['beta'] * 0.92 and hoof in prev and prev[hoof][1]:
                dy = tip.y - prev[hoof][0].y
                worst_slip = max(worst_slip, abs(dy - v / fps) * fps)        # roznica predkosci stopy [m/s]
                worst_lift = max(worst_lift, tip.z - (G + 0.0))
            prev[hoof] = (tip.copy(), p_ < gait['beta'] * 0.92)
    print('STOPY %s: maks. roznica predkosci stopy w podporze %.3f m/s (%.1f%% predkosci), maks. uniesienie %.3f m' % (name, worst_slip, 100 * worst_slip / v, worst_lift))

bake('walk', WALK, int(round(WALK['T'] * fps)))
bake('run', RUN, int(round(RUN['T'] * fps)))
gait_report('walk', WALK, v_walk)
gait_report('run', RUN, v_run)

# idle: oddech, ruch glowy i ogona (4 s); poza stojaca z nogami w spoczynku
act = bpy.data.actions.new('idle'); act.use_fake_user = True; arm.animation_data.action = act
TI = 4.0
for f in range(int(TI * fps) + 1):
    t = f / fps; w = 2 * math.pi * t / TI
    for b in pb:
        b.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update()
    def rl(n, rx=0.0, rz=0.0):
        M = pb[n].matrix.copy(); h = M.to_translation()
        pb[n].matrix = Matrix.Translation(h) @ (Matrix.Rotation(rz, 3, 'Z') @ Matrix.Rotation(rx, 3, 'X') @ M.to_3x3()).to_4x4()
        bpy.context.view_layer.update()
    rl('Chest', rx=0.012 * math.sin(4 * w))
    rl('Neck1', rx=0.06 * math.sin(w), rz=0.10 * math.sin(w + 1))
    rl('Neck2', rx=0.05 * math.sin(w + .5), rz=0.10 * math.sin(w + 1.3))
    rl('Head', rx=-0.05 * math.sin(w + .5), rz=0.12 * math.sin(w + 1.6))
    rl('Tail1', rz=0.25 * math.sin(3 * w))
    rl('Tail2', rz=0.3 * math.sin(3 * w - .7))
    for b in pb:
        b.keyframe_insert('rotation_quaternion', frame=f, group=b.name)
for fc in C_fcurves(act):
    fc.keyframe_points[-1].co.y = fc.keyframe_points[0].co.y

arm.animation_data.action = bpy.data.actions['walk']
bpy.context.scene.frame_set(0)

# ---------- 5. zapis ----------
os.makedirs(os.path.dirname(os.path.abspath(A['--blend'])), exist_ok=True)
bpy.context.preferences.filepaths.save_version = 0   # bez kopii .blend1
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend']), compress=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.abspath(A['--glb']), export_format='GLB', export_animations=True,
                          export_animation_mode='ACTIONS', export_force_sampling=True, export_frame_step=1,
                          export_def_bones=False, export_yup=True, export_skins=True, export_all_influences=False,
                          export_image_format='AUTO', export_apply=False)
print('ZAPIS', A['--blend'], A['--glb'])
