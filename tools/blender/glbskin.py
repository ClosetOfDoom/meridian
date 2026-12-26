# Odczyt i podmiana skory (JOINTS_0/WEIGHTS_0) w GLB bez ruszania kolejnosci wierzcholkow, klipow i tekstur. Czysty Python + numpy.
import json, struct
import numpy as np
CT = {5120: 'i1', 5121: 'u1', 5122: 'i2', 5123: 'u2', 5125: 'u4', 5126: 'f4'}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
def load(p):
    d = open(p, 'rb').read(); n = struct.unpack_from('<I', d, 12)[0]; return json.loads(d[20:20 + n]), bytearray(d[28 + n:28 + n + struct.unpack_from('<I', d, 20 + n)[0]])
def save(p, g, b):
    while len(b) % 4: b.append(0)
    g['buffers'][0]['byteLength'] = len(b); j = json.dumps(g, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
    open(p, 'wb').write(struct.pack('<4sII', b'glTF', 2, 20 + 8 + len(j) + len(b)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(b), b'BIN\0') + bytes(b))
def view(g, b, i):
    a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = np.dtype('<' + CT[a['componentType']]); n = NC[a['type']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or t.itemsize * n
    return np.ndarray((a['count'], n), t, b, o, (st, t.itemsize))
def skin(g, b, mesh=0):
    A = g['meshes'][mesh]['primitives'][0]['attributes']; j = view(g, b, A['JOINTS_0']); w = view(g, b, A['WEIGHTS_0']); s = [n for n in g['nodes'] if 'skin' in n and n['mesh'] == mesh][0]['skin']
    return j, w, [g['nodes'][k]['name'].split(':')[-1] for k in g['skins'][s]['joints']]
def norm(w, a): return a.astype('f8') / (np.iinfo(w.dtype).max if w.dtype.kind == 'u' else 1)
def put(j, w, W, names):
    """W: macierz wierzcholki x kosci (gesta); zapis 4 najwiekszych, suma 1"""
    o = np.argsort(-W, 1)[:, :4]; v = np.take_along_axis(W, o, 1); v[v < .004] = 0; v /= v.sum(1, keepdims=True); o[v == 0] = 0
    if w.dtype.kind == 'u':
        m = np.iinfo(w.dtype).max; q = np.round(v * m).astype('i8'); q[:, 0] += m - q.sum(1); w[:] = q
    else: w[:] = v
    j[:] = o
def dense(j, w, n):
    W = np.zeros((len(j), n)); v = norm(w, w)
    for k in range(4): np.add.at(W, (np.arange(len(j)), j[:, k]), v[:, k])
    return W / W.sum(1, keepdims=True)
