# Kontrola GLB przed wpuszczeniem do gry: naglowek, zakresy, NaN, wagi, indeksy, klipy, rozmiar. python tools/blender/validate_glb.py plik.glb [...] [--kosci-z wzorzec.glb]
import sys, os
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.dont_write_bytecode = True
import glbskin as G
a = sys.argv[1:]; ref = None
if '--kosci-z' in a: i = a.index('--kosci-z'); g, _ = G.load(a[i+1]); ref = {n.get('name') for n in g['nodes']}; del a[i:i+2]
bad = 0
for p in a:
    E, W = [], []
    if open(p, 'rb').read(4) != b'glTF': print('BLAD', p, 'to nie GLB'); bad += 1; continue
    g, b = G.load(p); ext = set(g.get('extensionsRequired', [])); packed = ext & {'EXT_meshopt_compression', 'KHR_draco_mesh_compression'}; tri = ver = 0
    if 'KHR_draco_mesh_compression' in ext: E.append('Draco: gra nie ma dekodera')
    for i, v in enumerate(g.get('bufferViews', [])):
        if v.get('byteOffset', 0)+v['byteLength'] > g['buffers'][v['buffer']]['byteLength']: E.append(f'bufferView {i} poza buforem')
    for m in g.get('meshes', []):
        for q in m['primitives']:
            A = q['attributes']; n = g['accessors'][A['POSITION']]['count']; ver += n; tri += g['accessors'][q['indices']]['count']//3 if 'indices' in q else n//3
            if packed: continue
            for k, x in A.items():
                v = G.view(g, b, x)
                if v.dtype.kind == 'f' and not np.isfinite(v).all(): E.append(f'{m.get("name")}: NaN w {k}')
            if 'indices' in q and int(G.view(g, b, q['indices']).max()) >= n: E.append(f'{m.get("name")}: indeks poza zakresem')
            if 'WEIGHTS_0' in A:
                w = G.view(g, b, A['WEIGHTS_0']); s = G.norm(w, w).sum(1)
                if (abs(s-1) > .02).any(): E.append(f'{m.get("name")}: {(abs(s-1)>.02).sum()} wierzcholkow z suma wag != 1')
            if 'NORMAL' not in A: W.append(f'{m.get("name")}: brak normalnych')
    for c in g.get('animations', []):
        for s in c['samplers']:
            if packed: break
            t = G.view(g, b, s['input'])[:, 0]; v = G.view(g, b, s['output'])
            if len(t) > 1 and (np.diff(t) <= 0).any(): E.append(f'{c.get("name")}: czasy kluczy nie rosna')
            if v.dtype.kind == 'f' and not np.isfinite(v).all(): E.append(f'{c.get("name")}: NaN')
        if ref: miss = {g['nodes'][x['target']['node']].get('name') for x in c['channels']}-ref; miss and E.append(f'{c.get("name")}: kosci spoza wzorca {sorted(miss)[:4]}')
    print(('BLAD' if E else 'OK  '), p, f'{os.path.getsize(p)/1024:.0f} KB, {tri} trojkatow, {ver} wierzcholkow, {len(g.get("materials", []))} mat., {len(g.get("skins", []))} szkielet, klipy {len(g.get("animations", []))}', ('| spakowany: bez kontroli danych' if packed else ''))
    for x in E: print('   BLAD:', x)
    for x in W: print('   uwaga:', x)
    bad += bool(E)
sys.exit(1 if bad else 0)
