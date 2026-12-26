# Kontakt stop w klipach (przed gra): najnizszy punkt podeszwy w czasie, zapadanie, wysokosc zamachu i podpora.
# python tools/blender/validate_contacts.py model.glb klipy.glb [klip,klip] [--max-pod 1.0 (cm)]   kod 1 = but pod ziemia glebiej niz limit
import sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import glbfk
a = [x for x in sys.argv[1:] if not x.startswith('--')]; lim = float(sys.argv[sys.argv.index('--max-pod')+1]) if '--max-pod' in sys.argv else 1.
if '--max-pod' in sys.argv: a.remove(sys.argv[sys.argv.index('--max-pod')+1])
m = glbfk.Model(a[0]); c = glbfk.Model(a[1]) if len(a) > 1 else m; names = a[2].split(',') if len(a) > 2 else list(c.anims)
q = m.parts[0]; bone = np.array([m.names[k] for k in q['joints']]); top = bone[q['j'][np.arange(len(q['j'])), q['w'].argmax(1)]]; S = {s: np.where((q['p'][:, 1] < .022) & np.isin(top, [s+'Foot', s+'ToeBase']))[0] for s in ('Left', 'Right')}
bad = 0; print(f'{"klip":14}{"czas":>6} | {"L min/max cm":>14} | {"P min/max cm":>14} | podpora L/P/lot %')
for n in names:
    d = c.duration(n); H = []
    for t in np.linspace(0, d, 49): P = c.sample(n, t); H.append([m.skin(P, 0, S[s])[:, 1].min()*100 for s in ('Left', 'Right')])
    H = np.array(H); st = H < 1.5; ok = H.min() >= -lim; bad += not ok
    print(f'{n:14}{d:6.2f} | {H[:,0].min():6.1f} {H[:,0].max():6.1f}  | {H[:,1].min():6.1f} {H[:,1].max():6.1f}  | {st[:,0].mean()*100:3.0f} {st[:,1].mean()*100:3.0f} {(~st.any(1)).mean()*100:3.0f}  {"" if ok else "POD ZIEMIA"}')
sys.exit(1 if bad else 0)
