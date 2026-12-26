# Wspólna obsługa szkieletu bohatera w Blenderze: poza MS_Stand jako baza, IK rąk i nóg, chwyt miecza, zapis klipu, odchudzony GLB.
# Układ postaci: lewo +X, góra +Z, przód -Y. Wektory w kluczach klipów: (lewo, góra, przód).
import bpy, json, struct, math, os
from mathutils import Vector, Quaternion, Matrix
import grip_pose as GP
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
W = lambda v: Vector((v[0], -v[2], v[1]))          # (lewo, góra, przód) -> Blender
upd = lambda: bpy.context.view_layer.update()
def eul(p, y, r):
    """p = pochylenie w przód, y = skręt w lewo, r = przechył w prawo (stopnie)"""
    return Quaternion((0, 0, 1), math.radians(y)) @ Quaternion((1, 0, 0), math.radians(p)) @ Quaternion((0, -1, 0), math.radians(r))

def glb(path):
    raw = open(path, 'rb').read(); n = struct.unpack_from('<I', raw, 12)[0]; return json.loads(raw[20:20+n]), raw[28+n:]
def acc(j, b, i, n=None):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    if a['componentType'] != 5126: raise SystemExit('oczekiwano float32')
    return struct.unpack_from('<%df' % (c*(n or a['count'])), b, v.get('byteOffset', 0)+a.get('byteOffset', 0))
def worlds(j, over):
    out = {}; kids = set(k for n in j['nodes'] for k in n.get('children', []))
    def go(i, P):
        n = j['nodes'][i]; o = over.get(n.get('name'), {})
        if 'matrix' in n: M = Matrix([n['matrix'][r::4] for r in range(4)])
        else:
            q = o.get('rotation', n.get('rotation', (0, 0, 0, 1))); M = Matrix.LocRotScale(Vector(o.get('translation', n.get('translation', (0, 0, 0)))), Quaternion((q[3], q[0], q[1], q[2])), Vector(n.get('scale', (1, 1, 1))))
        Wm = P @ M; out[n.get('name')] = Wm
        for k in n.get('children', []): go(k, Wm)
    for i in range(len(j['nodes'])):
        if i not in kids: go(i, Matrix())
    return out

class Hero:
    """szkielet assets/meridian_hero.glb ustawiony w pozie MS_Stand (t=0) z motion/meridian-motion.glb"""
    def __init__(s, clip='MS_Stand'):
        src = os.path.join(ROOT, 'assets', 'meridian_hero.glb'); before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=src, bone_heuristic='BLENDER')
        new = [o for o in bpy.data.objects if o not in before]; s.arm = next(o for o in new if o.type == 'ARMATURE'); s.body = next(o for o in new if o.type == 'MESH' and o.vertex_groups)
        ad = s.arm.animation_data or s.arm.animation_data_create()
        for tr in list(ad.nla_tracks): ad.nla_tracks.remove(tr)
        ad.action = None; s.ad = ad
        for a in list(bpy.data.actions): bpy.data.actions.remove(a)
        for b in s.arm.pose.bones: b.rotation_mode = 'QUATERNION'; b.matrix_basis.identity()
        upd(); s.PB = {b.name.replace('mixamorig:', ''): b for b in s.arm.pose.bones}; s.AW = s.arm.matrix_world.copy(); s.AI = s.AW.inverted()
        ja, ba = glb(src); jm, bm = glb(os.path.join(ROOT, 'motion', 'meridian-motion.glb')); an = next(a for a in jm['animations'] if a['name'] == clip); over = {}
        for c in an['channels']: over.setdefault(jm['nodes'][c['target']['node']]['name'], {})[c['target']['path']] = acc(jm, bm, an['samplers'][c['sampler']]['output'], 1)
        over = {k: {p: v[p] for p in v if p in ('rotation', 'translation')} for k, v in over.items()}
        sk = ja['skins'][0]; ib = acc(ja, ba, sk['inverseBindMatrices']); ST = worlds(ja, over); Y2Z = Matrix.Rotation(math.pi/2, 4, 'X'); want = {}
        for i, nd in enumerate(sk['joints']):
            nm = ja['nodes'][nd]['name']; f = ib[16*i:16*i+16]; bind = Matrix([f[r::4] for r in range(4)]).inverted(); want[nm] = (Y2Z @ ST[nm]) @ (Y2Z @ bind).inverted() @ (s.AW @ s.arm.data.bones[nm].matrix_local)
        for b in s.arm.pose.bones:
            if b.name in want: b.matrix = s.AI @ want[b.name]; upd()
        s.REST = {b.name: (b.location.copy(), b.rotation_quaternion.copy()) for b in s.arm.pose.bones}; s.S0 = {k: s.wm(k) for k in s.PB}
        p = lambda k: s.S0[k].translation; s.neck = (p('LeftArm')+p('RightArm'))/2; s.len = {}
        for sd in ('Left', 'Right'):
            s.len[sd] = ((p(sd+'ForeArm')-p(sd+'Arm')).length, (p(sd+'Hand')-p(sd+'ForeArm')).length)
        s.sock = GP.socket_local()
        # palce: zamknięte na rękojeści (prawa, lewa do chwytu oburęcznego) i luźne (lewa)
        s.reset(); GP.close(s.arm); s.gripR = {n: s.PB['RightHand'+n].rotation_quaternion.copy() for n in ('Middle1', 'Middle2', 'Middle3', 'Thumb1', 'Thumb2', 'Thumb3')}
        s.reset(); s.closeL(1); s.gripL = {n: s.PB['LeftHand'+n].rotation_quaternion.copy() for n in s.gripR}; s.reset(); s.closeL(.3); s.looseL = {n: s.PB['LeftHand'+n].rotation_quaternion.copy() for n in s.gripR}; s.reset()
        s.openR = {n: s.PB['RightHand'+n].rotation_quaternion.copy() for n in s.gripR}
    def closeL(s, k):
        # odbicie chwytu prawej dłoni: oś (x, -y, -z), ten sam kąt
        for n, (a, d) in {**{n: (GP.BLADE.normalized(), d) for n, d in GP.CURL.items()}, **GP.THUMB}.items(): GP.turn(s.arm, 'LeftHand'+n, (a[0], -a[1], -a[2]), d*k, 'Left')
    def wm(s, k): return s.AW @ s.PB[k].matrix
    def reset(s):
        for b in s.arm.pose.bones: b.location, b.rotation_quaternion = s.REST[b.name][0].copy(), s.REST[b.name][1].copy(); b.scale = (1, 1, 1)  # skala: zapis pose.matrix zostawia błąd zaokrąglenia, który narastał z klipu na klip
        upd()
    def setw(s, k, rot, pos=None):
        m = rot.to_matrix().to_4x4() if isinstance(rot, Quaternion) else rot.to_4x4(); m.translation = pos if pos is not None else s.wm(k).translation; s.PB[k].matrix = s.AI @ m; s.PB[k].scale = (1, 1, 1); upd()
    def turn(s, k, q, move=None):
        m = s.wm(k); s.setw(k, q.to_matrix() @ m.to_3x3(), m.translation+(move or Vector()))
    # --- ręce ---
    @staticmethod
    def frame(a, h):
        x = a.normalized(); z = (h-x*h.dot(x)).normalized(); return Matrix((x, z.cross(x), z)).transposed()
    def solve(s, side, A, T, pole):
        """dwie kości: kierunki ramienia i przedramienia do nadgarstka T, łokieć w stronę pole"""
        l1, l2 = s.len[side]; at = T-A; d = max(abs(l1-l2)+.002, min(at.length, (l1+l2)*.995)); dr = at.normalized(); x = (d*d+l1*l1-l2*l2)/(2*d); h = math.sqrt(max(0, l1*l1-x*x)); p = pole-dr*pole.dot(dr); p = p.normalized() if p.length > 1e-4 else Vector((0, 0, -1))
        u = dr*x+p*h; return u.normalized(), (dr*d-u).normalized(), at.length-d
    def arm_pose(s, side, u, f, Rh, tw=.55, grip=True):
        S0 = s.S0; p = lambda k: S0[side+k].translation; u0 = p('ForeArm')-p('Arm'); f0 = p('Hand')-p('ForeArm'); h0 = u0.cross(f0); h = u.cross(f)
        if h.length < .02: h = s._h.get(side, h0)
        s._h = getattr(s, '_h', {}); s._h[side] = h
        D1 = s.frame(u, h) @ s.frame(u0, h0).transposed(); D2 = s.frame(f, h) @ s.frame(f0, h0).transposed(); s.setw(side+'Arm', D1 @ S0[side+'Arm'].to_3x3()); Rf = D2 @ S0[side+'ForeArm'].to_3x3()
        # część skrętu dłoni bierze przedramię (bez zwężenia nadgarstka)
        rel = (Rh @ (D2 @ S0[side+'Hand'].to_3x3()).transposed()).to_quaternion(); a = 2*math.atan2(Vector((rel.x, rel.y, rel.z)).dot(f), rel.w); a = (a+math.pi) % (2*math.pi)-math.pi
        s.setw(side+'ForeArm', Quaternion(f, a*tw).to_matrix() @ Rf); s.setw(side+'Hand', Rh); return math.degrees(a)
    def shoulder(s, side, T):
        """bark idzie za ręką: unosi się przy ręce w górze, wysuwa przy wyproście w przód"""
        sg = 1 if side == 'Left' else -1; R = s.wm('Spine2').to_3x3() @ s.S0['Spine2'].to_3x3().transposed(); d = R.transposed() @ (T-s.wm(side+'Arm').translation).normalized(); up = max(0, d.z+.25)*17; fw = max(-.6, -d.y)*11
        s.turn(side+'Shoulder', (R @ Matrix.Rotation(math.radians(-sg*up), 3, 'Y') @ Matrix.Rotation(math.radians(-sg*fw), 3, 'Z') @ R.transposed()).to_quaternion())
    # --- nogi ---
    def leg(s, side, ankle, rot, toe, knee):
        a, k, f = side+'UpLeg', side+'Leg', side+'Foot'; A, B, C = (s.wm(x).translation.copy() for x in (a, k, f)); l1, l2 = (s.S0[k].translation-s.S0[a].translation).length, (s.S0[f].translation-s.S0[k].translation).length
        at = ankle-A; d = min(at.length, (l1+l2)*.998); dr = at.normalized(); x = (d*d+l1*l1-l2*l2)/(2*d); h = math.sqrt(max(0, l1*l1-x*x)); pole = knee-dr*knee.dot(dr); K = A+dr*x+pole.normalized()*h
        def aim(b, frm, to): s.turn(b, frm.normalized().rotation_difference(to.normalized()))
        # udo: kierunek i oś kolana, żeby rzepka patrzyła tam, gdzie kolano
        S0 = s.S0; u0 = S0[k].translation-S0[a].translation; g0 = S0[f].translation-S0[k].translation; h0 = Vector((1, 0, 0)); u1 = K-A; g1 = A+dr*d-K; hh = pole.cross(dr) if pole.length > 1e-4 else h0
        if hh.dot(h0) < 0: hh = -hh
        s.setw(a, s.frame(u1, hh) @ s.frame(u0, h0).transposed() @ S0[a].to_3x3()); s.setw(k, s.frame(g1, hh) @ s.frame(g0, h0).transposed() @ S0[k].to_3x3()); s.setw(f, rot)
        if toe: s.turn(side+'ToeBase', Quaternion(rot @ (S0[f].to_3x3().transposed() @ Vector((1, 0, 0))), math.radians(toe)))

def slim(path, out=None, keep=None, prefix=''):
    """z eksportu Blendera zostają same węzły szkieletu i klipy: obroty kości + pozycja bioder; stałe tory do 2 próbek; kwaterniony w int16"""
    j, b = glb(path); data = bytearray(); views, accs = [], []; j['nodes'] = [n for n in j['nodes']]
    def put(vals, typ, comp=5126, minmax=False):
        while len(data) % 4: data.append(0)
        off = len(data); raw = struct.pack('<%d%s' % (len(vals), 'f' if comp == 5126 else 'h'), *vals); data.extend(raw); views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(raw)}); c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[typ]
        a = {'bufferView': len(views)-1, 'componentType': comp, 'count': len(vals)//c, 'type': typ}
        if comp != 5126: a['normalized'] = True
        if minmax: a.update(min=[min(vals)], max=[max(vals)])
        accs.append(a); return len(accs)-1
    anims = []
    for an in j['animations']:
        ch, sm, tc = [], [], {}
        for c in an['channels']:
            nm = j['nodes'][c['target']['node']]['name'].replace('mixamorig:', ''); pth = c['target']['path']
            if keep and nm not in keep or not (pth == 'rotation' or (pth == 'translation' and nm == 'Hips')): continue
            q = an['samplers'][c['sampler']]; t = list(acc(j, b, q['input'])); v = list(acc(j, b, q['output'])); n = 4 if pth == 'rotation' else 3
            if max(max(v[i::n])-min(v[i::n]) for i in range(n)) < 2e-4: t = [t[0], t[-1]]; v = v[:n]*2
            key = (len(t), round(t[-1], 5))
            if key not in tc: tc[key] = put(t, 'SCALAR', minmax=True)
            o = put([max(-32767, min(32767, round(x*32767))) for x in v], 'VEC4', 5122) if n == 4 else put(v, 'VEC3')
            sm.append({'input': tc[key], 'output': o, 'interpolation': 'LINEAR'}); ch.append({'sampler': len(sm)-1, 'target': c['target']})
        anims.append({'name': an['name'], 'channels': ch, 'samplers': sm})
    nodes = [{k: v for k, v in n.items() if k in ('name', 'children', 'translation', 'rotation', 'scale')} for n in j['nodes']]
    d = {'asset': {'version': '2.0', 'generator': 'MERIDIAN tools/blender/hero_rig.py'}, 'scene': 0, 'scenes': [{'nodes': j['scenes'][0]['nodes']}], 'nodes': nodes, 'animations': anims, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(data)}]}
    while len(data) % 4: data.append(0)
    d['buffers'][0]['byteLength'] = len(data); t = json.dumps(d, separators=(',', ':')).encode(); t += b' '*(-len(t) % 4)
    open(out or path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(t)+len(data))+struct.pack('<II', len(t), 0x4E4F534A)+t+struct.pack('<II', len(data), 0x004E4942)+bytes(data))
