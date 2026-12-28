"""Wspólne narzędzia ciał bossów: barwy, szum, mapy z wysokości, siatka z UV, eksport. Układ siatki = układ gry (y góra), eksport zamienia na Blendera."""
import bpy, os, math, numpy as np
def lin(h): c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def enc(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def sm(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, t): return a + (b - a) * np.clip(t, 0, 1)[..., None]
def mix1(a, b, t): return a + (b - a) * np.clip(t, 0, 1)
def ang(a): return (a + np.pi) % (2 * np.pi) - np.pi
def hash2(a, b): return np.modf(np.abs(np.sin(a * 127.1 + b * 311.7 + 1.3) * 43758.5453))[0]
_g = np.random.RandomState(11).rand(256, 256) * 2 - 1
def _n2(x, y): i, j = np.floor(x).astype(int), np.floor(y).astype(int); f, g = x - i, y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); h = lambda a, b: _g[(i + a) & 255, (j + b) & 255]; return (h(0, 0) * (1 - f) + h(1, 0) * f) * (1 - g) + (h(0, 1) * (1 - f) + h(1, 1) * f) * g
def fbm2(x, y, _=None, o=4): return sum(_n2(x * 2 ** k + 13.7 * k, y * 2 ** k + 5.1 * k) / 2 ** k for k in range(o)) / 1.6
def rozmyj(a, r, wrap):
    k = np.exp(-.5 * (np.arange(-3 * r, 3 * r + 1) / r) ** 2); k /= k.sum()
    for ax in (0, 1): p = [(0, 0), (0, 0)]; p[ax] = (3 * r, 3 * r); b = np.pad(a, p, mode='wrap' if wrap and ax == 1 else 'edge'); a = np.apply_along_axis(lambda v: np.convolve(v, k, 'valid'), ax, b)
    return a
def zaglebienia(h, wrap): d = rozmyj(h, 9, wrap) - h; return np.clip(1 - np.maximum(d, 0) * 16, .15, 1)
def normalne(h, du, dv, wrap, sila=1.):
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 if wrap else np.gradient(h, axis=1); gy = np.gradient(h, axis=0); n = np.stack([-gx / du * sila, gy / dv * sila, np.ones_like(h)], -1); return n / np.linalg.norm(n, axis=-1)[..., None] * .5 + .5
def czysto(): bpy.ops.wm.read_factory_settings(use_empty=True)
def obraz(n, a, W, srgb):
    h, w = a.shape[:2]; i = bpy.data.images.new(n, w, h, alpha=False); i.colorspace_settings.name = 'sRGB' if srgb else 'Non-Color'; i.pixels.foreach_set(np.concatenate([np.clip(a[::-1], 0, 1), np.ones((h, w, 1))], -1).astype(np.float32).ravel()); i.filepath_raw = os.path.join(W, n + '.png'); i.file_format = 'PNG'; i.save(); i.pack(); return i
def material(n, IM, kolory=False):
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = next(x for x in nt.nodes if x.type == 'BSDF_PRINCIPLED'); t = {}
    for k, i in IM.items(): t[k] = nt.nodes.new('ShaderNodeTexImage'); t[k].image = i
    nt.links.new(t['kolor'].outputs[0], b.inputs['Base Color']); nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(t['normalne'].outputs[0], nm.inputs['Color']); nt.links.new(nm.outputs[0], b.inputs['Normal']); s = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(t['orm'].outputs[0], s.inputs[0]); nt.links.new(s.outputs['Green'], b.inputs['Roughness']); nt.links.new(s.outputs['Blue'], b.inputs['Metallic'])
    return m
class Siatka:
    def __init__(s): s.p, s.fa, s.uv, s.w, s.c = [], [], [], [], []
    def v(s, p, w=None, c=1.): s.p.append(tuple(float(x) for x in p)); s.w.append(w); s.c.append(c); return len(s.p) - 1
    def f(s, ids, uv): s.fa.append(tuple(ids)); s.uv.append(uv)
    def obiekt(s, n, mat, ostre=None):
        me = bpy.data.meshes.new(n); me.from_pydata([(x, -z, y) for x, y, z in s.p], [], s.fa); me.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array([c for t in s.uv for c in t], np.float32).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.materials.append(mat); o = bpy.data.objects.new(n, me); bpy.context.scene.collection.objects.link(o)
        bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); me.validate(); me.update()
        if any(q is not None for q in s.w):
            g = {}
            for i, q in enumerate(s.w):
                for k, a in (q or {}).items(): g.setdefault(k, o.vertex_groups.new(name=k) if k not in g else g[k]).add([i], a, 'REPLACE')
        print('KROK', n, 'trojkaty', sum(len(f) - 2 for f in s.fa)); return o
def zapisz(obs, W, n, **kw):
    src = os.path.join(W, n + '.blend'); bpy.ops.wm.save_as_mainfile(filepath=src); bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(W, n + '_raw.glb'), export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_image_format='AUTO', **kw); print('ZAPIS', n)
