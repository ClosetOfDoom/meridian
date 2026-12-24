# MOTION2: generator klipów przejść bohatera (Blender 5.2, bpy, bez kosztów).
#   blender -b --factory-startup --python tools/assets/forge_motion.py -- [--blend plik.blend] [--sheet katalog]
# Wejście: motion/meridian-motion.glb (szkielet bohatera + MS_Stand). Wyjście: motion/hero-transitions.glb (klipy MT_*).
# Każdy klip zaczyna się dokładnie w pozie MS_Stand (t=0) i tam wraca; motion/kinetic-moves.js odejmuje pozę z t=0 i nakłada
# różnicę na bieżący chód/bieg/lot. Nogi: dwuczłonowe IK do przypiętych kostek (w grze robi to samo motion/foot-ik.js), więc
# klatka z obniżonymi biodrami od razu ma poprawnie ugięte kolana.
# Kąty w stopniach w układzie modelu: p = pochylenie (+ w przód), y = skręt (+ w lewo), r = przechył (+ w prawo). Biodra: cm (lewo, góra, przód).
import bpy, sys, os, math, json, struct
from mathutils import Vector, Quaternion, Matrix
argv = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
opt = lambda k, d=None: argv[argv.index(k)+1] if k in argv else d
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FPS = 60

# ---- pozy kluczowe: {czas: {część: (…)}} ; brak części = 0 ----
H, SP, HD, LA, RA, LF, RF = 'hips spine head larm rarm lfore rfore'.split()
def mirror(c):
    m = {H: H, SP: SP, HD: HD, LA: RA, RA: LA, LF: RF, RF: LF}
    def f(k, v):
        if k == H: return (-v[0], v[1], v[2], v[3], -v[4], -v[5])
        return (v[0], -v[1], -v[2])
    return {t: {m[k]: f(k, v) for k, v in p.items()} for t, p in c.items()}
CL = {
 # ruszenie: opad środka masy przed odbicie, wychylenie w przód, wyprost
 'Start': {0: {}, .07: {H: (0, -4, -2, 5, 0, 0), SP: (7, 0, 0), HD: (-5, 0, 0)}, .18: {H: (0, -3, 3, 6, 0, 0), SP: (10, 0, 0), HD: (-8, 0, 0)}, .42: {}},
 # hamowanie: ciężar za stopy, ręce łapią równowagę, potem tułów dogania i wraca
 'Stop': {0: {}, .1: {H: (0, -9, -8, -9, 0, 0), SP: (-10, 5, 0), HD: (8, 0, 0), LA: (-16, 0, 16), RA: (-10, 0, -20), LF: (-14, 0, 0), RF: (-10, 0, 0)},
          .27: {H: (0, -10, 0, 5, 0, 0), SP: (12, -3, 0), HD: (-6, 0, 0), LA: (8, 0, 11), RA: (8, 0, -12)}, .46: {H: (0, -2, 1, -1, 0, 0), SP: (-3, 0, 0), HD: (2, 0, 0)}, .66: {}},
 'Turn90L': {0: {}, .05: {H: (1, -3, 0, 2, 0, -3), SP: (3, 10, -3), HD: (0, 18, 0)}, .14: {H: (3, -6, 0, 3, 0, -7), SP: (5, 9, -6), HD: (-2, 12, 3), LA: (0, 0, 4), RA: (-6, 0, -10)}, .4: {}},
 'Turn180L': {0: {}, .08: {H: (0, -12, -5, -7, 6, -4), SP: (7, 18, -4), HD: (-2, 24, 0), LA: (10, 0, 16), RA: (-14, 0, -20)},
              .2: {H: (0, -12, 3, 9, 0, 0), SP: (15, -6, 0), HD: (-9, 4, 0), LA: (6, 0, 12), RA: (10, 0, -12)}, .5: {}},
 # lądowanie: dodatek do MS_Land (ręce, tułów, głowa patrzy przed siebie), waga z prędkości opadania
 'Land': {0: {}, .07: {H: (0, -7, 0, 7, 0, 0), SP: (12, 0, 0), HD: (-8, 0, 0), LA: (-4, 0, 26), RA: (-4, 0, -26), LF: (-14, 0, 0), RF: (-14, 0, 0)},
          .2: {H: (0, -13, 1, 11, 0, 0), SP: (22, 4, 0), HD: (-16, 0, 0), LA: (12, 0, 32), RA: (4, 0, -30), LF: (-20, 0, 0), RF: (-20, 0, 0)},
          .46: {H: (0, -5, 1, 3, 0, 0), SP: (8, -2, 0), HD: (-6, 0, 0), LA: (4, 0, 9), RA: (2, 0, -9)}, .8: {}},
 # wybicie do lotu: wyprost i ręce wzdłuż ciała, potem poza lotu
 'Launch': {0: {}, .08: {SP: (-13, 0, 0), HD: (12, 0, 0), LA: (26, 0, 10), RA: (26, 0, -10), H: (0, 2, 0, -5, 0, 0)},
            .26: {SP: (6, 0, 0), HD: (-4, 0, 0), LA: (12, 0, 18), RA: (12, 0, -18)}, .6: {}},
 # wyjście z wody: ciężki krok, otrząśnięcie
 'Water': {0: {}, .16: {H: (0, -7, 3, 9, 0, 0), SP: (20, 0, 0), HD: (6, 0, 0), LA: (-20, 0, 12), RA: (-16, 0, -12), LF: (-22, 0, 0), RF: (-22, 0, 0)},
           .4: {H: (1, -3, 1, 4, 3, -2), SP: (9, 12, 5), HD: (4, 10, 8), LA: (4, 0, 16), RA: (4, 0, -12)}, .58: {H: (-1, -2, 0, 2, -2, 2), SP: (4, -10, -4), HD: (0, -9, -7), LA: (0, 0, 10), RA: (0, 0, -16)}, .95: {}},
 # zmiana broni: prawa dłoń do pasa i w przód
 'Swap': {0: {}, .13: {SP: (3, -12, 0), HD: (4, -7, 0), RA: (30, 0, -16), RF: (-52, 0, 0), H: (-1, -2, 0, 1, -3, 1)}, .29: {SP: (2, 7, 0), HD: (0, 3, 0), RA: (-20, 0, -9), RF: (-34, 0, 0), H: (1, -2, 1, 1, 2, 0)}, .5: {}},
 # walka -> eksploracja: wydech, rozluźnienie barków, ciężar na lewą nogę
 'Relax': {0: {}, .22: {SP: (-5, 0, 0), HD: (-2, 0, 0), LA: (0, 0, 5), RA: (0, 0, -5)}, .55: {H: (2.5, -2.2, 0, 0, 0, -2), SP: (6, 0, 2.5), HD: (4, 6, 0)}, 1.1: {}},
 # przerwany atak: zachwianie i odzyskanie równowagi
 'Recover': {0: {}, .08: {H: (-3, -6, -4, -5, -3, 4), SP: (-6, -11, 4), HD: (4, 4, -3), LA: (-8, 0, 18), RA: (6, 0, -14)}, .24: {H: (2, -5, 2, 4, 0, -2), SP: (9, 4, -2), HD: (-5, 0, 0), LA: (4, 0, 8), RA: (0, 0, -8)}, .5: {}},
 # zryw (Solar Step): pochylenie w stronę ruchu i wyhamowanie
 'DashF': {0: {}, .05: {H: (0, -12, 4, 12, 0, 0), SP: (20, 0, 0), HD: (-20, 0, 0), LA: (30, 0, 12), RA: (30, 0, -12)}, .2: {H: (0, -10, -4, -6, 0, 0), SP: (-8, 0, 0), HD: (6, 0, 0), LA: (-10, 0, 16), RA: (-10, 0, -16)}, .46: {}},
 'DashB': {0: {}, .05: {H: (0, -11, -5, -10, 0, 0), SP: (4, 0, 0), HD: (6, 0, 0), LA: (-28, 0, 14), RA: (-28, 0, -14)}, .2: {H: (0, -10, 4, 7, 0, 0), SP: (14, 0, 0), HD: (-9, 0, 0), LA: (8, 0, 10), RA: (8, 0, -10)}, .46: {}},
 'DashL': {0: {}, .05: {H: (5, -11, 0, 3, 0, -13), SP: (6, 6, -12), HD: (0, 8, 8), LA: (0, 0, 8), RA: (-6, 0, -34)}, .2: {H: (-4, -9, 0, 3, 0, 7), SP: (5, -3, 7), HD: (0, 0, -4), LA: (0, 0, 26), RA: (0, 0, -6)}, .46: {}},
 # stałe pochylenie sprintu (waga = udział sprintu); pętla
 'Lean': {0: {}, .05: {H: (0, -1.5, 1, 5, 0, 0), SP: (9, 0, 0), HD: (-9, 0, 0)}, 1: {H: (0, -1.5, 1, 5, 0, 0), SP: (9, 0, 0), HD: (-9, 0, 0)}},
 # korekta postawy: MS_Stand ma kolana ugięte o ok. 25° i tułów odchylony do tyłu; wyprost i barki nad stopami (waga jak Idle)
 'Stance': {0: {}, .05: {H: (0, 4.8, 3.6, 3, 0, 0), SP: (3, 0, 0), HD: (-4, 0, 0), LA: (3, 0, 3), RA: (3, 0, -3), LF: (-9, 0, 0), RF: (-9, 0, 0)}, 1: {H: (0, 4.8, 3.6, 3, 0, 0), SP: (3, 0, 0), HD: (-4, 0, 0), LA: (3, 0, 3), RA: (3, 0, -3), LF: (-9, 0, 0), RF: (-9, 0, 0)}},
 # postój: przenoszenie ciężaru z nogi na nogę, oddech, spojrzenie; pętla 8 s
 'Idle': {0: {}, 1.5: {H: (3.2, -1.1, 0, 0, 2, -2.6), SP: (1.5, -2, 4), HD: (1, 9, -1)}, 2.7: {H: (3.4, -1.2, .3, .5, 2, -2.8), SP: (-.5, -2, 4.2), HD: (-1, 11, -1)},
          4.4: {H: (-.6, -.3, 0, 0, 0, .5), SP: (1.5, 0, -.8), HD: (1, -2, 0)}, 5.7: {H: (-3.2, -1.1, 0, 0, -2, 2.6), SP: (-.5, 2, -4), HD: (0, -10, 1)}, 6.8: {H: (-3, -1, .2, .4, -2, 2.4), SP: (1.4, 2, -3.8), HD: (1, -8, 1)}, 8: {}},
}
for a, b in (('Turn90L', 'Turn90R'), ('Turn180L', 'Turn180R'), ('DashL', 'DashR')): CL[b] = mirror(CL[a])

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene; sc.render.fps = FPS
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'assets', 'meridian_atk.glb'), bone_heuristic='BLENDER')
arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
ad = arm.animation_data or arm.animation_data_create()
for tr in list(ad.nla_tracks): ad.nla_tracks.remove(tr)
ad.action = None
for b in arm.pose.bones: b.rotation_mode = 'QUATERNION'; b.matrix_basis.identity()
bpy.context.view_layer.update()
PB = {b.name.replace('mixamorig:', '').replace('mixamorig', ''): b for b in arm.pose.bones}
# poza MS_Stand (t=0) z meridian-motion.glb: ten plik ma same węzły (bez skóry), więc poza idzie przez macierze świata węzłów
def glb(path):
    raw = open(path, 'rb').read(); n = struct.unpack_from('<I', raw, 12)[0]; return json.loads(raw[20:20+n]), raw[28+n:]
def acc(j, bin, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
    if a['componentType'] != 5126: raise SystemExit('oczekiwano float32')
    return struct.unpack_from('<%df' % c, bin, v.get('byteOffset', 0)+a.get('byteOffset', 0))
def worlds(j, over):
    out = {}; kids = set(k for n in j['nodes'] for k in n.get('children', []))
    def go(i, P):
        n = j['nodes'][i]; o = over.get(n.get('name'), {})
        if 'matrix' in n: M = Matrix([n['matrix'][r::4] for r in range(4)])
        else:
            t = o.get('translation', n.get('translation', (0, 0, 0))); q = o.get('rotation', n.get('rotation', (0, 0, 0, 1))); s = n.get('scale', (1, 1, 1))
            M = Matrix.LocRotScale(Vector(t), Quaternion((q[3], q[0], q[1], q[2])), Vector(s))
        W = P @ M; out[n.get('name')] = W
        for k in n.get('children', []): go(k, W)
    for i in range(len(j['nodes'])):
        if i not in kids: go(i, Matrix())
    return out
ja, _ = glb(os.path.join(ROOT, 'assets', 'meridian_atk.glb')); jm, bm = glb(os.path.join(ROOT, 'motion', 'meridian-motion.glb'))
an = next(a for a in jm['animations'] if a['name'] == 'MS_Stand'); over = {}
for c in an['channels']: over.setdefault(jm['nodes'][c['target']['node']]['name'], {})[c['target']['path']] = acc(jm, bm, an['samplers'][c['sampler']]['output'])
over = {k: {p: v[p] for p in v if p in ('rotation', 'translation')} for k, v in over.items()}
# poza spoczynkowa kości = macierz wiązania skóry; węzeł w pozie wiązania = odwrotność inverseBindMatrix
sk = ja['skins'][0]; ib = ja['accessors'][sk['inverseBindMatrices']]; _, ba = glb(os.path.join(ROOT, 'assets', 'meridian_atk.glb'))
ibo = ja['bufferViews'][ib['bufferView']].get('byteOffset', 0)+ib.get('byteOffset', 0); ST = worlds(ja, over); Y2Z = Matrix.Rotation(math.pi/2, 4, 'X')
upd0 = bpy.context.view_layer.update; want = {}
for i, nd in enumerate(sk['joints']):
    nm = ja['nodes'][nd]['name']; f = struct.unpack_from('<16f', ba, ibo+64*i); bind = Matrix([f[r::4] for r in range(4)]).inverted()
    want[nm] = (Y2Z @ ST[nm]) @ (Y2Z @ bind).inverted() @ (arm.matrix_world @ arm.data.bones[nm].matrix_local)
for b in arm.pose.bones: # rodzice przed dziećmi
    if b.name in want: b.matrix = arm.matrix_world.inverted() @ want[b.name]; upd0()
REST = {b.name: (b.location.copy(), b.rotation_quaternion.copy()) for b in arm.pose.bones}
AW = arm.matrix_world.copy(); AI = AW.inverted()
upd = lambda: bpy.context.view_layer.update()
# oś modelu -> Blender: lewo +X, góra +Z, przód -Y
def eul(p, y, r):
    return Quaternion((0, 0, 1), math.radians(y)) @ Quaternion((1, 0, 0), math.radians(p)) @ Quaternion((0, -1, 0), math.radians(r))
def wm(b): return AW @ b.matrix
def turn(b, q, move=None):
    m = wm(b); h = m.translation.copy()
    n = Matrix.Translation(h + (move or Vector())) @ q.to_matrix().to_4x4() @ Matrix.Translation(-h) @ m
    b.matrix = AI @ n; upd()
def aim(b, frm, to):
    turn(b, frm.normalized().rotation_difference(to.normalized()))
def leg(s, tgt, rot, knee0):
    u, k, f = PB[s+'UpLeg'], PB[s+'Leg'], PB[s+'Foot']
    A, B, C = (wm(x).translation.copy() for x in (u, k, f))
    l1, l2 = (B-A).length, (C-B).length; at = tgt-A; d = min(at.length, (l1+l2)*.999); dr = at.normalized()
    x = (d*d+l1*l1-l2*l2)/(2*d); h = math.sqrt(max(0, l1*l1-x*x))
    pole = knee0-A; pole -= dr*pole.dot(dr); pole.normalize()
    K = A+dr*x+pole*h
    aim(u, B-A, K-A); B, C = wm(k).translation.copy(), wm(f).translation.copy(); aim(k, C-B, A+dr*d-B)
    m = wm(f); f.matrix = AI @ (Matrix.Translation(m.translation) @ rot.to_matrix().to_4x4()); upd()
def reset():
    for b in arm.pose.bones: b.location, b.rotation_quaternion = REST[b.name][0].copy(), REST[b.name][1].copy()
    upd()
reset()
print('KOSTKI', [tuple(round(x, 3) for x in wm(PB[s+'Foot']).translation) for s in ('Left', 'Right')], 'BIODRA', tuple(round(x, 3) for x in wm(PB['Hips']).translation))
FOOT = {s: (wm(PB[s+'Foot']).translation.copy(), wm(PB[s+'Foot']).to_quaternion()) for s in ('Left', 'Right')}
KNEE = {s: wm(PB[s+'Leg']).translation + Vector((0, -.6, 0)) for s in ('Left', 'Right')}
def sample(keys, part, t, n):
    ts = sorted(keys); val = lambda i: keys[ts[i]].get(part, (0,)*n)
    i = max(0, min(len(ts)-2, next((j-1 for j, x in enumerate(ts) if x > t), len(ts)-2)))
    a, b = ts[i], ts[i+1]; u = max(0, min(1, (t-a)/(b-a))); out = []
    for c in range(n):
        p0, p1 = val(i)[c], val(i+1)[c]
        # styczne: 0 na końcach i w ekstremach (bez przestrzelenia), Catmull-Rom w środku ruchu
        def tan(j):
            if j == 0 or j == len(ts)-1: return 0
            q0, q1, q2 = val(j-1)[c], val(j)[c], val(j+1)[c]
            return 0 if (q1-q0)*(q2-q1) <= 0 else (q2-q0)/(ts[j+1]-ts[j-1])
        m0, m1 = tan(i)*(b-a), tan(i+1)*(b-a); s2, s3 = u*u, u*u*u
        out.append((2*s3-3*s2+1)*p0+(s3-2*s2+u)*m0+(-2*s3+3*s2)*p1+(s3-s2)*m1)
    return out
for a in list(bpy.data.actions):
    bpy.data.actions.remove(a)
KEEP = [b for b in arm.pose.bones if not any(x in b.name for x in ('Middle', 'Thumb', 'Index', 'Ring', 'Pinky', 'ToeBase'))]
made = []
for name, keys in CL.items():
    end = max(keys); act = bpy.data.actions.new('MT_'+name); act.use_fake_user = True
    slot = act.slots.new(id_type='OBJECT', name=arm.name); ad.action = act; ad.action_slot = slot
    n = round(end*(30 if end > 2 else FPS)); step = FPS*end/n; prev = {}
    for i in range(n+1):
        t = end*i/n; reset()
        dx, dy, dz, p, y, r = sample(keys, H, t, 6)
        turn(PB['Hips'], eul(p, y, r), Vector((dx, -dz, dy))/100)
        p, y, r = sample(keys, SP, t, 3)
        for b, k in (('Spine', .3), ('Spine1', .35), ('Spine2', .35)): turn(PB[b], eul(p*k, y*k, r*k))
        p, y, r = sample(keys, HD, t, 3)
        for b, k in (('Neck', .4), ('Head', .6)): turn(PB[b], eul(p*k, y*k, r*k))
        for part, b in ((LA, 'LeftArm'), (RA, 'RightArm'), (LF, 'LeftForeArm'), (RF, 'RightForeArm')): turn(PB[b], eul(*sample(keys, part, t, 3)))
        for s in ('Left', 'Right'): leg(s, FOOT[s][0], FOOT[s][1], KNEE[s])
        for b in KEEP:
            q = b.rotation_quaternion
            if b.name in prev and q.dot(prev[b.name]) < 0: b.rotation_quaternion = -q
            prev[b.name] = b.rotation_quaternion.copy()
            b.keyframe_insert('rotation_quaternion', frame=i*step)
        PB['Hips'].keyframe_insert('location', frame=i*step)
    made.append(act); print('CLIP', act.name, round(end, 2), 's', n+1, 'klatek')
# eksport: tylko szkielet i klipy MT_*
reset(); ad.action = None
for a in made:
    tr = ad.nla_tracks.new(); tr.name = a.name; st = tr.strips.new(a.name, 0, a)
    if hasattr(st, 'action_slot'): st.action_slot = a.slots[0]
for o in list(bpy.data.objects):
    if o.type == 'MESH': bpy.data.objects.remove(o)
out = opt('--out', os.path.join(ROOT, 'motion', 'hero-transitions.glb'))
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_animations=True, export_animation_mode='NLA_TRACKS', export_force_sampling=False,
                          export_optimize_animation_size=True, export_skins=True, export_yup=True, export_def_bones=False)
# odchudzenie: w grze potrzebne są tylko obroty tułowia, głowy i rąk + pozycja bioder (nogi liczy IK); próbki co 1/30 s w długich klipach
def slim(path):
    j, b = glb(path); keep = ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm')
    data = bytearray(); views, accs = [], []
    def put(vals, typ, minmax=False):
        off = len(data); raw = struct.pack('<%df' % len(vals), *vals); data.extend(raw); views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(raw)})
        c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[typ]; a = {'bufferView': len(views)-1, 'componentType': 5126, 'count': len(vals)//c, 'type': typ}
        if minmax: a.update(min=[min(vals)], max=[max(vals)])
        accs.append(a); return len(accs)-1
    def full(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return list(struct.unpack_from('<%df' % (a['count']*c), b, v.get('byteOffset', 0)+a.get('byteOffset', 0))), c, a['type']
    anims = []
    for an in j['animations']:
        ch, sm, tc = [], [], {}
        for c in an['channels']:
            nm = j['nodes'][c['target']['node']]['name'].replace('mixamorig:', ''); pth = c['target']['path']
            if nm not in keep or not (pth == 'rotation' or (pth == 'translation' and nm == 'Hips')): continue
            q = an['samplers'][c['sampler']]
            if q['input'] not in tc: tc[q['input']] = put(full(q['input'])[0], 'SCALAR', True)
            v, n, typ = full(q['output'])
            # STEP eksporter daje tylko stałym torom; niestały tor schodkowy byłby błędem
            if q.get('interpolation', 'LINEAR') != 'LINEAR' and any(abs(v[k]-v[k % n]) > 1e-4 for k in range(len(v))): raise SystemExit('niestały tor '+q['interpolation']+' '+nm)
            sm.append({'input': tc[q['input']], 'output': put(v, typ), 'interpolation': 'LINEAR'}); ch.append({'sampler': len(sm)-1, 'target': c['target']})
        anims.append({'name': an['name'], 'channels': ch, 'samplers': sm})
    nodes = [{k: v for k, v in n.items() if k in ('name', 'children', 'translation', 'rotation', 'scale')} for n in j['nodes']]
    d = {'asset': {'version': '2.0', 'generator': 'MERIDIAN forge_motion.py'}, 'scene': 0, 'scenes': [{'nodes': j['scenes'][0]['nodes']}], 'nodes': nodes, 'animations': anims, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(data)}]}
    t = json.dumps(d, separators=(',', ':')).encode(); t += b' '*(-len(t) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(t)+len(data))+struct.pack('<II', len(t), 0x4E4F534A)+t+struct.pack('<II', len(data), 0x004E4942)+bytes(data))
slim(out)
if opt('--blend'):
    os.makedirs(os.path.dirname(os.path.abspath(opt('--blend'))), exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(opt('--blend')))
print('ZAPIS', out, os.path.getsize(out))
