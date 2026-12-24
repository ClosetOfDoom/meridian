# Wspolny przebieg budowy sanktuarium (bpy): materialy po nazwie, eksport GLB trzech LOD-ow i mechanizmow, wypiek mapy swiatla.
# Skrypt miejsca (forge_sanct_<id>.py) daje: build(lod, rects) -> Mesh, mech() -> {wezel: Mesh}, textures() i liste nazw materialow; konczy sie wywolaniem run(...).
import bpy, sys, os, math, json, time, re, collections
import numpy as np
from forge_sanct_kit import *
HERE = os.path.dirname(os.path.abspath(__file__))
argv = sys.argv[sys.argv.index('--') + 1:]
OUT = argv[0]
SPP = int(argv[argv.index('--spp') + 1]) if '--spp' in argv else 256
os.makedirs(OUT, exist_ok=True)
T0 = time.time()
NAMES = []


def layout_of(id):
    """uklad z motion/sanctuaries/<id>.js (JSON po export default)."""
    return json.loads(open(os.path.join(HERE, '../../motion/sanctuaries/%s.js' % id), encoding='utf8').read().split('\nexport default', 1)[1].strip().rstrip(';'))


def mats(name):
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name)
        m.use_backface_culling = name != 'leaf'
        # rozne kolory bazowe: inaczej dedup w asset-optimize scala materialy (gra podstawia wlasne po nazwie)
        k = NAMES.index(name)
        m.use_nodes = True
        m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.1 + .08 * k, .5, .5, 1)
    return m


def export(obs, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_format='GLB', export_yup=True, export_normals=True, export_texcoords=True,
                              export_materials='EXPORT', export_vertex_color='ACTIVE', export_animations=False, export_skins=False, export_morph=False)


def bake(ob, size, D, guardian, dist=70):
    """guardian: (plik GLB wzgledem repo, wysokosc w grze, najmniej wierzcholkow siatki ciala): rzuca cien na posadzke."""
    glb, high, least = guardian
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    try:
        pf = bpy.context.preferences.addons['cycles'].preferences
        for t in ('OPTIX', 'CUDA'):
            try:
                pf.compute_device_type = t
                pf.get_devices()
                for d in pf.devices:
                    d.use = d.type == t
                if any(d.use for d in pf.devices):
                    sc.cycles.device = 'GPU'
                    break
            except Exception as e:
                print('GPU', t, e)
    except Exception as e:
        print('CPU', e)
    print('wypiek na', sc.cycles.device)
    # straznik rzuca cien (poza spoczynkowa)
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(HERE, '../..', glb))
    new = [o for o in bpy.data.objects if o not in before]
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ __import__('mathutils').Vector(c) for o in new if o.type == 'MESH' and len(o.data.vertices) > least for c in o.bound_box]
    z0, z1 = min(p.z for p in pts), max(p.z for p in pts)
    k = high / (z1 - z0)
    for o in new:
        if o.parent is None:
            o.scale = o.scale * k
            o.location = o.location * k
            o.location.z -= z0 * k
        if o.type == 'MESH' and len(o.data.vertices) <= least:
            o.hide_render = True
    im = bpy.data.images.new('LM', size, size, float_buffer=True)
    for sl in ob.material_slots:
        nt = sl.material
        nt.use_nodes = True
        n = nt.node_tree
        n.nodes.clear()
        o = n.nodes.new('ShaderNodeOutputMaterial'); d = n.nodes.new('ShaderNodeBsdfDiffuse')
        n.links.new(d.outputs[0], o.inputs[0])
        t = n.nodes.new('ShaderNodeTexImage'); t.image = im
        n.nodes.active = t
    ob.data.uv_layers.active = ob.data.uv_layers['LM']
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True); bpy.context.view_layer.objects.active = ob
    w = bpy.data.worlds.new('W'); sc.world = w
    w.light_settings.distance = dist
    az, el = D['sun']['az'] * RAD, D['sun']['elev'] * RAD
    sd = np.array([math.sin(az) * math.cos(el), math.sin(el), math.cos(az) * math.cos(el)])
    sb = np.array([sd[0], -sd[2], sd[1]])
    L = bpy.data.lights.new('S', 'SUN'); L.energy = math.pi; L.angle = 1.1 * RAD
    lo = bpy.data.objects.new('S', L); sc.collection.objects.link(lo)
    import mathutils
    lo.rotation_euler = mathutils.Vector(sb.tolist()).to_track_quat('Z', 'Y').to_euler()
    def get():
        a = np.empty(size * size * 4, np.float32)
        im.pixels.foreach_get(a)
        return a.reshape(size, size, 4)[::-1, :, :3].copy()      # wiersz 0 = gora
    kw = dict(margin=4, margin_type='EXTEND', use_clear=True)
    sc.cycles.samples = SPP
    bpy.ops.object.bake(type='AO', **kw); ao = get()[..., 0]
    print('AO', round(time.time() - T0)); sc.cycles.samples = max(48, SPP // 4)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT'}, **kw); di = get()[..., 0]
    sc.cycles.samples = 1
    bpy.ops.object.bake(type='NORMAL', normal_space='OBJECT', **kw); no = get() * 2 - 1
    ndl = np.clip(no @ sb, 0, 1)
    print('zakres: ao', ao.min(), ao.max(), 'slonce', np.percentile(di, 99.5), 'ndl', ndl.max())
    vis = np.where(ndl > .06, np.clip(di / np.maximum(ndl, .06), 0, 1), 1.0)
    # plynne przejscie przy kacie bliskim zera: tam i tak decyduje N.L
    t = np.clip((ndl - .06) / .1, 0, 1)
    vis = vis * t + (1 - t) * np.where(ndl > .06, vis, .6)
    png(OUT + '/lm.png', np.stack([np.clip(ao, 0, 1), vis, np.zeros_like(ao)], -1))
    print('wypiek gotowy', round(time.time() - T0), 's')


def run(id, D, names, build, mech, textures, guardian, size=2048, dist=70):
    NAMES[:] = names
    nm = 'sanct_' + id
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if '--tex' in argv or not [f for f in os.listdir(OUT) if f.startswith('tex_')]:
        textures(); print('tekstury', round(time.time() - T0), 's')
    rects = {}
    m0 = build(0, rects)
    dens, layout = pack(dict(rects), size)
    print('mapa swiatla: gestosc %.2f px/j., siatek %d' % (dens, len(rects)))
    o0, t0 = to_blender(bpy, nm, m0, layout, size, mats)
    export([o0], OUT + '/%s.glb' % nm)
    print('LOD0', t0)
    st = collections.Counter()
    for (k, _), f in zip(m0.L, m0.F):
        st[re.sub(r'\d*:.*', '', k)] += 2 * len(f)
    print('udzial', dict(st.most_common()))
    for l in (1, 2):
        m = build(l, rects)
        # siatki obecne tylko w LOD (inny podzial) dostaja cudzy prostokat: nie powinno ich byc
        miss = [k for k in m.used if k not in layout]
        if miss:
            print('UWAGA brak prostokata', len(miss), miss[:4])
            for k in miss:
                layout[k] = layout[m.used[0]]
        o, t = to_blender(bpy, nm + '_lod%d' % l, m, layout, size, mats)
        export([o], OUT + '/%s_lod%d.glb' % (nm, l))
        print('LOD%d' % l, t)
        o.hide_render = True
        bpy.data.objects.remove(o)
    tot = 0; obs = []
    for name, m in mech().items():
        o, t = to_blender(bpy, name, m, None, size, mats); obs.append(o); tot += t
    export(obs, OUT + '/%s_mech.glb' % nm)
    print('mechanizmy', tot)
    for o in obs:
        bpy.data.objects.remove(o)
    if '--no-bake' not in argv:
        bake(o0, size, D, guardian, dist)
    print('KONIEC', round(time.time() - T0), 's')
