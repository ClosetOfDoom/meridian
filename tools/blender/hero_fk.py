# Szkielet bohatera do klipów generowanych z kluczy (bpy tylko do zapisu .blend i podglądu; matematyka na mathutils).
# Układ modelu jak w glTF i w grze: +X lewa, +Y góra, +Z przód, metry siatki. Poza = obroty kości względem pozy wiązania, w osiach
# postaci: D[kość] = D[rodzic] @ L[kość], więc "obrót barku o -30° wokół X" zawsze znaczy ramię w przód, bez oglądania osi kości.
import json, struct, math
from mathutils import Vector, Quaternion, Matrix
RAD = math.radians
X, Y, Z = Vector((1, 0, 0)), Vector((0, 1, 0)), Vector((0, 0, 1))
def rx(d): return Quaternion(X, RAD(d))
def ry(d): return Quaternion(Y, RAD(d))
def rz(d): return Quaternion(Z, RAD(d))
def read_glb(path):
    raw = open(path, 'rb').read(); n = struct.unpack_from('<I', raw, 12)[0]; return json.loads(raw[20:20+n]), raw[28+n:]
def accessor(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
    f, s = {5126: ('f', 4), 5123: ('H', 2), 5121: ('B', 1)}[a['componentType']]
    o = v.get('byteOffset', 0)+a.get('byteOffset', 0); st = v.get('byteStride') or c*s
    return [struct.unpack_from('<%d%s' % (c, f), b, o+k*st) for k in range(a['count'])]
class Rig:
    def __init__(s, path):
        j, b = read_glb(path); s.j = j; sk = j['skins'][0]; s.bind, s.par = {}, {}
        nm = lambda i: j['nodes'][i]['name'].split(':')[-1]
        for i, m in zip(sk['joints'], accessor(j, b, sk['inverseBindMatrices'])): s.bind[nm(i)] = Matrix([m[r::4] for r in range(4)]).inverted()
        par = {c: i for i, n in enumerate(j['nodes']) for c in n.get('children', [])}
        for i in sk['joints']: s.par[nm(i)] = nm(par[i]) if i in par and nm(par[i]) in s.bind else None
        s.order = []
        while len(s.order) < len(s.bind): s.order += [k for k in s.bind if k not in s.order and (s.par[k] is None or s.par[k] in s.order)]
        s.head = {k: m.translation.copy() for k, m in s.bind.items()}
        s.rot = {k: m.to_quaternion() for k, m in s.bind.items()}
        # węzły nad biodrami (jednostkowe w tym modelu) sprawdzamy, bo tor bioder zapisujemy w przestrzeni modelu
        i = par.get(next(i for i in sk['joints'] if nm(i) == 'Hips'))
        while i is not None:
            n = j['nodes'][i]
            if any(k in n for k in ('matrix', 'translation', 'rotation', 'scale')): raise SystemExit('niejednostkowy węzeł nad biodrami: '+n['name'])
            i = par.get(i)
        # podeszwa: pięta i staw palców z wierzchołków spodu buta
        p = j['meshes'][0]['primitives'][0]['attributes']; P, J, W = (accessor(j, b, p[k]) for k in ('POSITION', 'JOINTS_0', 'WEIGHTS_0')); ids = [nm(i) for i in sk['joints']]
        s.heel, s.ball, s.tip = {}, {}, {}
        for side in ('Left', 'Right'):
            f = [Vector(P[k]) for k in range(len(P)) if P[k][1] < .022 and any(w > .5 and ids[q] in (side+'Foot', side+'ToeBase') for q, w in zip(J[k], W[k]))]
            zm = min(v.z for v in f); zt = max(v.z for v in f); hx = sum(v.x for v in f if v.z < zm+.03)/len([1 for v in f if v.z < zm+.03])
            s.heel[side] = Vector((hx, 0, zm+.012)); t = s.head[side+'ToeBase']; s.ball[side] = Vector((t.x, 0, t.z)); s.tip[side] = Vector((t.x, 0, zt))
        s.l1 = {q: (s.head[q+'Leg']-s.head[q+'UpLeg']).length for q in ('Left', 'Right')}; s.l2 = {q: (s.head[q+'Foot']-s.head[q+'Leg']).length for q in ('Left', 'Right')}
class Pose:
    def __init__(s, rig): s.r = rig; s.L = {k: Quaternion() for k in rig.bind}; s.root = Vector(); s.D = {}; s.H = {}
    def fk(s, only=None):
        r = s.r
        for k in r.order:
            p = r.par[k]
            if p is None: s.D[k] = s.L[k].copy(); s.H[k] = r.head[k]+s.root
            else: s.D[k] = s.D[p] @ s.L[k]; s.H[k] = s.H[p]+s.D[p] @ (r.head[k]-r.head[p])
        return s
    def world(s, k, q): # kość k ma mieć obrót bezwzględny q (osie postaci)
        p = s.r.par[k]; s.L[k] = (s.D[p].inverted() if p else Quaternion()) @ q; s.fk()
    # noga: kostka w C, zgięcie kolana w stronę pole, but o obrocie Q
    def leg(s, side, C, pole, Q, toe=None):
        r = s.r; u, k, f, t = side+'UpLeg', side+'Leg', side+'Foot', side+'ToeBase'; s.fk(); A = s.H[u]; l1, l2 = r.l1[side], r.l2[side]
        d = C-A; n = d.length; L = l1+l2; far = n/L
        dr = d.normalized(); n = min(n, L*.9985); x = (n*n+l1*l1-l2*l2)/(2*n); h = math.sqrt(max(0, l1*l1-x*x))
        pp = pole-dr*pole.dot(dr); pp.normalize(); K = A+dr*x+pp*h; hinge = pp.cross(dr).normalized() # oś zawiasu: +X dla nogi w dół i kolana w przód
        def frame(a, h):
            a = a.normalized(); h = (h-a*h.dot(a)).normalized(); return Matrix((h, a, h.cross(a))).transposed()
        def orient(b0, b1, tgt): return (frame(tgt, hinge) @ frame(r.head[b1]-r.head[b0], X).transposed()).to_quaternion()
        s.world(u, orient(u, k, K-A)); s.world(k, orient(k, f, A+dr*n-K)); s.world(f, Q)
        if toe is not None: s.world(t, toe)
        return far
    def node_tracks(s): # lokalne obroty węzłów glTF i pozycja bioder
        r = s.r; out = {}
        for k in r.order: W = s.D[k] @ r.rot[k]; p = r.par[k]; out[k] = (s.D[p] @ r.rot[p]).inverted() @ W if p else W
        return out, s.H['Hips'].copy()
# okresowa krzywa z kluczy {faza: wartość}: Hermite z ograniczonymi stycznymi (bez przestrzelenia w ekstremach) albo Catmull-Rom (smooth)
def cyc(keys, u, smooth=False):
    ts = sorted(keys); n = len(ts); u %= 1
    if n == 1: return keys[ts[0]]
    i = next((k-1 for k, t in enumerate(ts) if t > u), n-1); T = lambda k: ts[k % n]+(k//n); V = lambda k: keys[ts[k % n]]
    if i < 0: i = n-1; u += 1
    a, b = T(i), T(i+1); h = b-a; w = (u-a)/h
    def tan(k):
        d0, d1 = (V(k)-V(k-1))/(T(k)-T(k-1)), (V(k+1)-V(k))/(T(k+1)-T(k))
        if smooth: return (V(k+1)-V(k-1))/(T(k+1)-T(k-1))
        return 0 if d0*d1 <= 0 else 3*(T(k+1)-T(k-1))/((2*(T(k+1)-T(k))+T(k)-T(k-1))/d0+(T(k+1)-T(k)+2*(T(k)-T(k-1)))/d1)
    w2, w3 = w*w, w*w*w
    return (2*w3-3*w2+1)*V(i)+(w3-2*w2+w)*tan(i)*h+(-2*w3+3*w2)*V(i+1)+(w3-w2)*tan(i+1)*h
# krzywa nieokresowa (klipy jednorazowe): wartości trzymane na końcach
def line(keys, t):
    ts = sorted(keys)
    if t <= ts[0]: return keys[ts[0]]
    if t >= ts[-1]: return keys[ts[-1]]
    i = next(k-1 for k, q in enumerate(ts) if q > t); a, b = ts[i], ts[i+1]; h = b-a; w = (t-a)/h; V = lambda k: keys[ts[k]]
    def tan(k):
        if k in (0, len(ts)-1): return 0
        d0, d1 = (V(k)-V(k-1))/(ts[k]-ts[k-1]), (V(k+1)-V(k))/(ts[k+1]-ts[k]); h0, h1 = ts[k]-ts[k-1], ts[k+1]-ts[k]
        return 0 if d0*d1 <= 0 else 3*(h0+h1)/((2*h1+h0)/d0+(h1+2*h0)/d1)
    w2, w3 = w*w, w*w*w
    return (2*w3-3*w2+1)*V(i)+(w3-2*w2+w)*tan(i)*h+(-2*w3+3*w2)*V(i+1)+(w3-w2)*tan(i+1)*h
# zapis: tylko węzły szkieletu i animacje; clips = {nazwa: (czas, [Pose], extras)}
def write_glb(path, rig, clips, eps=2e-5):
    j = rig.j; data = bytearray(); views, accs, anims = [], [], []
    idx = {n['name'].split(':')[-1]: i for i, n in enumerate(j['nodes']) if n.get('name', '').startswith('mixamorig')}
    def put(vals, typ, mm=False):
        c = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}[typ]; raw = struct.pack('<%df' % len(vals), *vals); views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': len(raw)}); data.extend(raw)
        a = {'bufferView': len(views)-1, 'componentType': 5126, 'count': len(vals)//c, 'type': typ}
        if mm: a.update(min=[min(vals)], max=[max(vals)])
        accs.append(a); return len(accs)-1
    def putq(vals): # obroty jako znormalizowane int16 (błąd < 0,002°), połowa rozmiaru
        raw = struct.pack('<%dh' % len(vals), *(max(-32767, min(32767, round(x*32767))) for x in vals)); views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': len(raw)}); data.extend(raw)
        accs.append({'bufferView': len(views)-1, 'componentType': 5122, 'normalized': True, 'count': len(vals)//4, 'type': 'VEC4'}); return len(accs)-1
    for name, (dur, poses, extra) in clips.items():
        n = len(poses); tr = [p.fk().node_tracks() for p in poses]; ti = put([dur*i/(n-1) for i in range(n)], 'SCALAR', True); t1 = put([0.], 'SCALAR', True); sm, ch = [], []
        def add(node, pth, v, c):
            const = all(abs(v[k]-v[k % c]) < eps for k in range(len(v)))
            sm.append({'input': t1 if const else ti, 'output': putq(v[:c] if const else v) if c == 4 else put(v[:c] if const else v, 'VEC3'), 'interpolation': 'LINEAR'}); ch.append({'sampler': len(sm)-1, 'target': {'node': node, 'path': pth}})
        for k in rig.order:
            v = []; prev = None
            for q, _ in tr:
                q = q[k].normalized()
                if prev and q.dot(prev) < 0: q = -q
                prev = q; v += [q.x, q.y, q.z, q.w]
            add(idx[k], 'rotation', v, 4)
        add(idx['Hips'], 'translation', [x for _, h in tr for x in h], 3)
        anims.append({'name': name, 'channels': ch, 'samplers': sm, 'extras': extra})
    nodes = [{k: v for k, v in n.items() if k in ('name', 'children', 'translation', 'rotation', 'scale')} for n in j['nodes']]
    d = {'asset': {'version': '2.0', 'generator': 'MERIDIAN hero_fk.py'}, 'scene': 0, 'scenes': [{'nodes': j['scenes'][0]['nodes']}], 'nodes': nodes, 'animations': anims, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(data)}]}
    t = json.dumps(d, separators=(',', ':')).encode(); t += b' '*(-len(t) % 4)
    open(path, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28+len(t)+len(data))+struct.pack('<II', len(t), 0x4E4F534A)+t+struct.pack('<II', len(data), 0x004E4942)+bytes(data))
