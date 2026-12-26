# Raport skory bez renderu: wplywy, wierzcholki bez wag, obce wagi (udo trzymane przez dlon) i rozciagniecie krawedzi w klipach.
# python tools/blender/inspect_skinning.py model.glb [klipy.glb klip,klip]
import sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import glbfk, glbskin as G
m = glbfk.Model(sys.argv[1]); clips = glbfk.Model(sys.argv[2]) if len(sys.argv) > 2 else m; want = sys.argv[3].split(',') if len(sys.argv) > 3 else list(clips.anims)[:6]
def group(n):
    for k, w in (('Hand', 'reka'), ('Arm', 'reka'), ('Shoulder', 'bark'), ('UpLeg', 'noga'), ('Leg', 'noga'), ('Foot', 'noga'), ('Toe', 'noga')):
        if k in n: return w+n[0]
    return 'tulow'
prims = [p for n in m.nodes if 'mesh' in n and 'skin' in n for p in m.g['meshes'][n['mesh']]['primitives']]
for i, q in enumerate(m.parts):
    w = q['w']; s = w.sum(1); names = [m.names[k] for k in q['joints']]; g = np.array([group(n) for n in names])[q['j']]; arm = np.where(np.char.startswith(g, 'reka'), w, 0).sum(1); leg = np.where(np.char.startswith(g, 'noga'), w, 0).sum(1)
    lr = (np.where(g == 'nogaL', w, 0).sum(1) > .15) & (np.where(g == 'nogaR', w, 0).sum(1) > .15)
    print(f'czesc {i}: {len(w)} wierzch., kosci {len(names)}, wplywow sr. {(w>.004).sum(1).mean():.2f}, bez wag {(s<.5).sum()}, suma!=1 {(abs(s-1)>.02).sum()}, reka+noga naraz {((arm>.05)&(leg>.05)).sum()}, obie nogi >15% {lr.sum()}')
    ix = np.array(G.view(m.g, m.b, prims[i]['indices'])).reshape(-1, 3); E = np.unique(np.sort(np.r_[ix[:, :2], ix[:, 1:], ix[:, ::2]], 1), axis=0); L = lambda P: np.linalg.norm(P[E[:, 0]]-P[E[:, 1]], axis=1); L0 = L(m.skin(part=i))
    for c in want:
        d = clips.duration(c); worst, n5 = 0, 0
        for t in np.linspace(0, d, 13): e = L(m.skin(clips.sample(c, t), i))-L0; worst = max(worst, e.max()); n5 = max(n5, int((e > .05).sum()))
        print(f'  {c}: najdluzsze rozciagniecie {worst*100:.1f} cm, krawedzi >5 cm: {n5}')
