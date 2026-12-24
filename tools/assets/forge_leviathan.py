# FORGE3: Lewiatan - tylko tekstury (kolor i szorstkosc). Siatka, UV, wagi i klipy sa bajt w bajt z oryginalu, bo motion/pantheon-skin.js i abyss.js licza z nich maski.
# Oryginal: szorstkosc ~0.42 na calym ciele (wszystko jak mokry plastik) i prawie czarne luski. Teraz klasy z barwy tekstury: luski (indygo, matowe), blony (nasycony fiolet),
# kosc (cieply krem, matowa), zyly (jasne, gladkie); grzbiet ciemniejszy, brzuch jasniejszy (normalna wierzcholkow rasteryzowana w UV).
# python tools/assets/forge_leviathan.py assets/leviathan.glb assets/forge/leviathan/leviathan.glb        (numpy, Pillow)
import sys, json, struct, io, os
import numpy as np
from PIL import Image, ImageFilter
src, dst = sys.argv[1:3]; b = open(src, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); o = 28 + n; bv = j['bufferViews']
raw = lambda i: b[o + bv[i].get('byteOffset', 0):o + bv[i].get('byteOffset', 0) + bv[i]['byteLength']]
def acc(i):
    a = j['accessors'][i]; v = bv[a['bufferView']]; t = {5121: 'u1', 5123: '<u2', 5125: '<u4', 5126: '<f4'}[a['componentType']]; k = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; assert not v.get('byteStride') or v['byteStride'] == k * np.dtype(t).itemsize
    return np.frombuffer(b, t, a['count'] * k, o + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, k)
mat = j['materials'][0]; tex = lambda t: j['textures'][t['index']]['source']; iC = tex(mat['pbrMetallicRoughness']['baseColorTexture']); iR = tex(mat['pbrMetallicRoughness']['metallicRoughnessTexture'])
C = np.asarray(Image.open(io.BytesIO(raw(j['images'][iC]['bufferView']))).convert('RGB'), np.float32) / 255; R = np.asarray(Image.open(io.BytesIO(raw(j['images'][iR]['bufferView']))).convert('RGB'), np.float32) / 255; S = C.shape[0]
# grzbiet/brzuch: skladowa Y normalnej w przestrzeni UV
p = j['meshes'][0]['primitives'][0]; N = acc(p['attributes']['NORMAL']); U = acc(p['attributes']['TEXCOORD_0']) * S; I = acc(p['indices']).reshape(-1, 3); up = np.zeros((S, S), np.float32); hit = np.zeros((S, S), bool)
for t in I:
    q = U[t]; x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int) + 1, S - 1); e1, e2 = q[1] - q[0], q[2] - q[0]; d = e1[0] * e2[1] - e1[1] * e2[0]
    if abs(d) < 1e-9 or x1 <= x0 or y1 <= y0: continue
    X, Y = np.meshgrid(np.arange(x0, x1) + .5 - q[0, 0], np.arange(y0, y1) + .5 - q[0, 1]); u = (X * e2[1] - Y * e2[0]) / d; v = (Y * e1[0] - X * e1[1]) / d; m = (u > -.15) & (v > -.15) & (u + v < 1.15); k = N[t, 1]
    up[y0:y1, x0:x1][m] = (k[0] + u * (k[1] - k[0]) + v * (k[2] - k[0]))[m]; hit[y0:y1, x0:x1] |= m
blur = lambda a, r: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32) / 255
up = blur(up * .5 + .5, 3) * 2 - 1; st = lambda a, c, x: np.clip((x - a) / (c - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (c - a), 0, 1))
L = C @ np.array([.3, .59, .11], np.float32); mx, mn = C.max(2), C.min(2); sat = (mx - mn) / np.maximum(mx, .02)
bone = blur(st(.30, .52, L) * (1 - st(.16, .34, sat)), 1); vein = st(.34, .62, C[..., 2]) * st(.30, .55, sat); flesh = st(.05, .16, C[..., 0] - C[..., 1]) * st(.0, .10, C[..., 0] - C[..., 2] * .72) * (1 - vein) * (1 - bone)
memb = st(.10, .26, C[..., 2]) * st(.22, .42, sat) * (1 - vein) * (1 - bone) * (1 - flesh); scale = np.clip(1 - bone - vein - flesh - memb, 0, 1)
det = np.clip(L / np.maximum(blur(L, 14), .03), .55, 1.7); belly = 1 - st(-.75, .05, up); mix = lambda a, c, k: a + (c - a) * k[..., None]; c3 = lambda *v: np.array(v, np.float32)[None, None]
A = mix(c3(.080, .125, .30), c3(.27, .32, .58), belly) * det[..., None]                                    # luski: indygo, brzuch popielaty fiolet
B = mix(c3(.27, .10, .48), c3(.46, .20, .62), belly) * det[..., None] ** .8                                    # blony i plyty
V = np.clip(C * c3(.95, .72, 1.25) + c3(.06, 0, .10), 0, 1); K = np.clip(c3(.86, .77, .62) * det[..., None] ** .7, 0, 1); F = np.clip(C * c3(1.5, .9, 1.15), 0, 1)
new = A * scale[..., None] + B * memb[..., None] + V * vein[..., None] + K * bone[..., None] + F * flesh[..., None]; new = np.where(hit[..., None], np.clip(new * .82 + C * .30, 0, 1), C)
rough = .66 * scale + .50 * memb + .30 * vein + .78 * bone + .42 * flesh + (R[..., 1] - .42) * .8 - .06 * (det - 1); R2 = R.copy(); R2[..., 1] = np.where(hit, np.clip(rough, .22, .92), R[..., 1])
enc = lambda a, q: (lambda f: (Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f, 'JPEG', quality=q, subsampling=0), f.getvalue())[1])(io.BytesIO())
rep = {j['images'][iC]['bufferView']: enc(new, 90), j['images'][iR]['bufferView']: enc(R2, 86)}
out = b''
for i, v in enumerate(bv):
    d = rep.get(i, raw(i)); v['byteOffset'] = len(out); v['byteLength'] = len(d); out += d + b'\0' * (-len(d) % 4)
j['buffers'][0]['byteLength'] = len(out); js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * (-len(js) % 4); os.makedirs(os.path.dirname(dst), exist_ok=True)
open(dst, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(js) + len(out)) + struct.pack('<I4s', len(js), b'JSON') + js + struct.pack('<I4s', len(out), b'BIN\0') + out)
for nme, a in (('luski', scale), ('blony', memb), ('zyly', vein), ('kosc', bone), ('cialo', flesh)): print('KLASA', nme, round(float(a[hit].mean()), 3))
print('ZAPIS', dst, 'jasnosc', round(float(L[hit].mean()), 3), '->', round(float((new @ np.array([.3, .59, .11]))[hit].mean()), 3), 'szorstkosc', round(float(R[..., 1][hit].mean()), 2), '->', round(float(R2[..., 1][hit].mean()), 2), '+-', round(float(R2[..., 1][hit].std()), 2))
