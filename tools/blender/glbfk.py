# Kinematyka GLB bez Blendera i bez przegladarki: probki klipow, macierze swiata, skora liniowa (jak w three.js). Czysty Python + numpy.
import numpy as np
import glbskin as G
def qmat(q):
    x, y, z, w = q; return np.array([[1-2*(y*y+z*z), 2*(x*y-z*w), 2*(x*z+y*w)], [2*(x*y+z*w), 1-2*(x*x+z*z), 2*(y*z-x*w)], [2*(x*z-y*w), 2*(y*z+x*w), 1-2*(x*x+y*y)]])
def short(n): return (n or '').split(':')[-1]
class Model:
    def __init__(s, path):
        s.path = path; s.g, s.b = G.load(path); s.nodes = s.g['nodes']; s.names = [short(n.get('name')) for n in s.nodes]; s.idx = {n: i for i, n in enumerate(s.names)}
        s.parent = [-1]*len(s.nodes)
        for i, n in enumerate(s.nodes):
            for c in n.get('children', []): s.parent[c] = i
        s.order = []; seen = set()
        def go(i):
            if i in seen: return
            if s.parent[i] >= 0: go(s.parent[i])
            seen.add(i); s.order.append(i)
        for i in range(len(s.nodes)): go(i)
        s.anims = {a.get('name', '?'): a for a in s.g.get('animations', [])}
        s.parts = []
        for i, n in enumerate(s.nodes):
            if 'mesh' not in n or 'skin' not in n: continue
            sk = s.g['skins'][n['skin']]; ibm = G.view(s.g, s.b, sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype('f8')
            for p in s.g['meshes'][n['mesh']]['primitives']:
                A = p['attributes']; w = G.view(s.g, s.b, A['WEIGHTS_0']); s.parts.append(dict(p=G.view(s.g, s.b, A['POSITION']).astype('f8'), j=np.array(G.view(s.g, s.b, A['JOINTS_0'])), w=G.norm(w, w), joints=sk['joints'], ibm=ibm))
    def duration(s, clip): return max(float(G.view(s.g, s.b, x['input'])[-1, 0]) for x in s.anims[clip]['samplers'])
    def sample(s, clip, t):
        """{kosc: {rotation, translation, scale}} w chwili t"""
        a = s.anims[clip]; out = {}
        for c in a['channels']:
            sm = a['samplers'][c['sampler']]; T = G.view(s.g, s.b, sm['input'])[:, 0]; V = G.view(s.g, s.b, sm['output']); k = int(np.clip(np.searchsorted(T, t, 'right')-1, 0, max(0, len(T)-2))); f = 0 if len(T) < 2 else float(np.clip((t-T[k])/max(1e-9, T[k+1]-T[k]), 0, 1))
            if sm.get('interpolation') == 'STEP': f = 0
            u = G.norm(V, V[k]) if V.dtype.kind in 'ui' else V[k].astype('f8'); v = u if len(T) < 2 else (G.norm(V, V[k+1]) if V.dtype.kind in 'ui' else V[k+1].astype('f8')); path = c['target']['path']
            if path == 'rotation' and np.dot(u, v) < 0: v = -v
            r = u*(1-f)+v*f
            if path == 'rotation': r = r/np.linalg.norm(r)
            out.setdefault(s.names[c['target']['node']], {})[path] = r
        return out
    def world(s, pose=None):
        W = [None]*len(s.nodes)
        for i in s.order:
            n = s.nodes[i]; o = (pose or {}).get(s.names[i], {}); M = np.eye(4)
            if 'matrix' in n and not o: M = np.array(n['matrix'], 'f8').reshape(4, 4).T
            else: M[:3, :3] = qmat(o.get('rotation', n.get('rotation', [0, 0, 0, 1])))*np.array(o.get('scale', n.get('scale', [1, 1, 1]))); M[:3, 3] = o.get('translation', n.get('translation', [0, 0, 0]))
            W[i] = M if s.parent[i] < 0 else W[s.parent[i]] @ M
        return W
    def skin(s, pose=None, part=0, idx=None):
        W = s.world(pose); q = s.parts[part]; J = np.stack([W[k] @ q['ibm'][i] for i, k in enumerate(q['joints'])]); sel = slice(None) if idx is None else idx
        P = np.c_[q['p'][sel], np.ones(len(q['p'][sel]))]; return np.einsum('vk,vkij,vj->vi', q['w'][sel], J[q['j'][sel]], P)[:, :3]
