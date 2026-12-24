# FORGE3: zestaw do twardych powierzchni (statki, satelity). Czesci z fazami i wazonymi normalnymi, wspolny atlas UV,
# wypalanie w Cycles (pozycja, normalna, AO, krawedzie, id materialu) i malowanie atlasu w numpy: panele, odpryski na krawedziach,
# zacieki, okna, ogniwa. Czesci powtarzane (kontenery, dysze) dziela UV; AO calego zlozenia idzie do kolorow wierzcholkow.
# Wynik: jedna siatka, jeden material (kolor, metal/szorstkosc, emisja) = 1 draw call.
import os, sys, math, time
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
from mathutils import Vector, Matrix, Euler
import bpy_common as C

RNG = np.random.default_rng(11)


def T(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    S = s if hasattr(s, '__len__') else (s, s, s)
    return Matrix.LocRotScale(Vector((x, y, z)), Euler((rx, ry, rz)), Vector(S))


class Part:
    """Czesc zlozona z bryl; kazda bryla ma material. Bryly w ukladzie czesci."""
    def __init__(self, kit, name, texel=1.0):
        self.kit, self.name, self.texel = kit, name, texel
        self.bm = bmesh.new()

    def _add(self, bm, mat, m, smooth=True):
        i = self.kit.mid(mat)
        me = bpy.data.meshes.new('t')
        for f in bm.faces:
            f.material_index = i; f.smooth = smooth
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.transform(m or Matrix()); bm.to_mesh(me); bm.free()
        self.bm.from_mesh(me); bpy.data.meshes.remove(me)
        return self

    def box(self, mat, size, m=None, bevel=0.004, seg=1, taper=None):
        """taper=(ky,kz): zwezenie sciany +X; prostopadloscian z fazami."""
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            if taper and v.co.x > 0:
                v.co.y *= taper[0]; v.co.z *= taper[1]
            v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
        if bevel:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bevel, min(size) * .3), segments=seg, affect='EDGES', profile=.5)
        return self._add(bm, mat, m)

    def loft(self, mat, sections, m=None, bevel=0.0, cap=True):
        """sections: [(x, [(y,z)...])...] o rownej liczbie punktow; bryla wzdluz X."""
        bm = bmesh.new(); rows = [[bm.verts.new((x, y, z)) for y, z in pts] for x, pts in sections]
        n = len(rows[0])
        for a, b in zip(rows, rows[1:]):
            for i in range(n):
                bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        if cap:
            bm.faces.new(rows[0][::-1]); bm.faces.new(rows[-1])
        if bevel:
            bmesh.ops.bevel(bm, geom=[e for e in bm.edges if e.calc_face_angle(0) > .45], offset=bevel, segments=1, affect='EDGES', profile=.5)
        return self._add(bm, mat, m)

    def lathe(self, mat, prof, n=20, m=None, close=False):
        """prof: [(x, r)...], obrot wokol X (dysze, zbiorniki, czasze)."""
        bm = bmesh.new(); rows = []
        for x, r in prof:
            rows.append([bm.verts.new((x, 0, 0))] if r < 1e-6 else [bm.verts.new((x, r * math.cos(2 * math.pi * i / n), r * math.sin(2 * math.pi * i / n))) for i in range(n)])
        for a, b in zip(rows, rows[1:]):
            for i in range(n):
                j = (i + 1) % n
                f = [a[i % len(a)], a[j % len(a)], b[j % len(b)], b[i % len(b)]]
                f = list(dict.fromkeys(f))
                if len(f) > 2:
                    bm.faces.new(f)
        if close:
            for r in (rows[0], rows[-1]):
                if len(r) > 1:
                    bm.faces.new(r)
        return self._add(bm, mat, m)

    def bar(self, mat, a, b, r=.006, n=6):
        """pret miedzy punktami."""
        a, b = Vector(a), Vector(b); d = b - a
        return self.lathe(mat, [(0, r), (d.length, r)], n, Matrix.LocRotScale(a, d.to_track_quat('X', 'Z'), None), close=True)


class Kit:
    def __init__(self):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.mats, self.names, self.parts, self.inst = {}, [], {}, []

    def material(self, name, color, rough=.6, metal=.2, kind='plain', **k):
        self.mats[name] = dict(color=np.array(color, float) / 255, rough=rough, metal=metal, kind=kind, **k); self.names.append(name)

    def mid(self, name):
        return self.names.index(name)

    def part(self, name, texel=1.0):
        p = self.parts[name] = Part(self, name, texel); return p

    def place(self, name, m=None):
        self.inst.append((name, m or Matrix()))

    # ---- skladanie, UV, wypalanie, malowanie, eksport ----
    def finish(self, blend, glb, size=1024, ao_dist=.09, sharp=38, angle=62, painter=None):
        used = list(dict.fromkeys(n for n, _ in self.inst))
        ms = []
        for n in self.names:
            m = bpy.data.materials.new(n); m.use_nodes = True; ms.append(m)
        obs = {}
        for i, n in enumerate(used):
            p = self.parts[n]; me = bpy.data.meshes.new(n)
            bmesh.ops.triangulate(p.bm, faces=[f for f in p.bm.faces if len(f.verts) > 4])
            p.bm.to_mesh(me); p.bm.free()
            for m in ms:
                me.materials.append(m)
            lp = me.attributes.new('lp', 'FLOAT_VECTOR', 'POINT')
            co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); lp.data.foreach_set('vector', co)
            o = bpy.data.objects.new(n, me); bpy.context.collection.objects.link(o); obs[n] = o
            o.location = (0, 0, i * 20)
        def select(objs):
            bpy.ops.object.select_all(action='DESELECT')
            for o in objs:
                o.select_set(True)
            bpy.context.view_layer.objects.active = objs[0]
        A = list(obs.values())
        for o in A:
            select([o]); bpy.ops.object.shade_auto_smooth(angle=math.radians(sharp))
            w = o.modifiers.new('wn', 'WEIGHTED_NORMAL'); w.mode = 'FACE_AREA'; w.weight = 60; w.keep_sharp = True
            for m in list(o.modifiers):
                bpy.ops.object.modifier_apply(modifier=m.name)
        # UV: rozwiniecie wszystkich czesci razem, gestosc tekseli wedlug Part.texel, jedno pakowanie
        select(A); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(angle), island_margin=0, area_weight=.3, scale_to_bounds=False)
        bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
        for n, o in obs.items():
            uv = o.data.uv_layers.active.data; a = np.empty(len(uv) * 2, np.float32); uv.foreach_get('uv', a); a *= self.parts[n].texel; uv.foreach_set('uv', a)
        select(A); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.select_all(action='SELECT')
        bpy.ops.uv.pack_islands(rotate=True, margin_method='ADD', margin=.0028, shape_method='AABB'); bpy.ops.object.mode_set(mode='OBJECT')
        G = self.bake(A, ms, size, ao_dist)
        col, orm, emi = self.paint(G, size)
        if painter:
            painter(G, col, orm, emi)
        # zlozenie
        final = []
        for n, m in self.inst:
            o = obs[n].copy(); o.data = obs[n].data.copy(); o.matrix_world = m; bpy.context.collection.objects.link(o); o.data.transform(m); o.matrix_world = Matrix()
            if m.determinant() < 0:
                o.data.flip_normals()
            final.append(o)
        for o in A:
            bpy.data.objects.remove(o)
        select(final); bpy.ops.object.join(); ob = bpy.context.active_object; ob.name = os.path.basename(glb).split('.')[0].replace('_raw', '')
        ob.data.attributes.remove(ob.data.attributes['lp'])
        self.vertex_ao(ob, ao_dist * 2.2)
        m = self.output(col, orm, emi, ob.name, size)
        ob.data.materials.clear(); ob.data.materials.append(m)
        for p in ob.data.polygons:
            p.material_index = 0
        ob.data.calc_loop_triangles(); bb = [Vector(c) for c in ob.bound_box]
        print('ZAPIS', ob.name, len(ob.data.loop_triangles), 'tri; bbox', [round(max(c[i] for c in bb) - min(c[i] for c in bb), 3) for i in range(3)])
        bpy.context.preferences.filepaths.save_version = 0
        if blend:
            bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(blend), compress=True)
        select([ob]); bpy.ops.export_scene.gltf(filepath=os.path.abspath(glb), export_format='GLB', use_selection=True, export_yup=True, export_animations=False,
                                               export_image_format='WEBP', export_image_quality=90, export_vertex_color='ACTIVE')
        return ob

    def bake(self, A, ms, S, ao_dist):
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.use_denoising = False
        sc.render.bake.margin = 0; sc.render.bake.use_clear = False
        out = {}
        def run(name, build, samples):
            img = bpy.data.images.new(name, S, S, alpha=True, float_buffer=True); img.colorspace_settings.name = 'Non-Color'
            img.generated_color = (0, 0, 0, 0)
            for i, m in enumerate(ms):
                nt = m.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o.inputs[0])
                build(nt, e, i); t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.nodes.active = t
            sc.cycles.samples = samples; t0 = time.time(); bpy.ops.object.bake(type='EMIT')
            a = np.empty(S * S * 4, np.float32); img.pixels.foreach_get(a); print('WYPALANIE', name, round(time.time() - t0, 1), 's', flush=True); out[name] = a.reshape(S, S, 4)
        def pos(nt, e, i):
            a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = 'lp'; nt.links.new(a.outputs['Vector'], e.inputs[0])
        def nrm(nt, e, i):
            nt.links.new(nt.nodes.new('ShaderNodeNewGeometry').outputs['True Normal'], e.inputs[0])
        def ao(nt, e, i):
            a = nt.nodes.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = ao_dist; a.samples = 6; nt.links.new(a.outputs['AO'], e.inputs[0])
        def edge(nt, e, i):
            b = nt.nodes.new('ShaderNodeBevel'); b.samples = 4; b.inputs['Radius'].default_value = ao_dist * .09; g = nt.nodes.new('ShaderNodeNewGeometry')
            d = nt.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; nt.links.new(b.outputs[0], d.inputs[0]); nt.links.new(g.outputs['True Normal'], d.inputs[1]); nt.links.new(d.outputs['Value'], e.inputs[0])
        def mid(nt, e, i):
            e.inputs[0].default_value = ((i + 1) / 64, 0, 0, 1)
        run('pos', pos, 1); run('nrm', nrm, 1); run('ao', ao, 8); run('edge', edge, 8); run('id', mid, 1)
        idm = np.rint(out['id'][..., 0] * 64).astype(int) - 1
        return dict(pos=out['pos'][..., :3], nrm=out['nrm'][..., :3], ao=out['ao'][..., 0], edge=1 - out['edge'][..., 0], id=idm, mask=idm >= 0)

    def paint(self, G, S):
        P, N, ao, ed, idm, mask = G['pos'], G['nrm'], G['ao'], np.clip(G['edge'], 0, 1), G['id'], G['mask']
        col = np.zeros((S, S, 3)); rough = np.full((S, S), .6); metal = np.zeros((S, S)); emi = np.zeros((S, S, 3))
        ax = np.argmax(np.abs(N), 2)
        # wspolrzedne na plaszczyznie sciany: u wzdluz X (kadlub), v w poprzek; dla scian czolowych u=Y, v=Z
        u = np.where(ax == 0, P[..., 1], P[..., 0]); v = np.where(ax == 2, P[..., 1], P[..., 2])
        n1 = noise(P * 9); n2 = noise(P * 34 + 5); n3 = noise(P * np.array([5, 60, 60]) + 9)
        for i, name in enumerate(self.names):
            m = self.mats[name]; s = idm == i
            if not s.any():
                continue
            k = m['kind']; c = np.broadcast_to(m['color'], (S, S, 3)).copy(); r = np.full((S, S), m['rough'], float); e = np.zeros((S, S, 3)); me = np.full((S, S), m['metal'], float)
            line = np.zeros((S, S))
            if k in ('panel', 'window'):
                pu, pv = m.get('cell', (.09, .05)); row = np.floor(v / pv); uu = u / pu + .5 * (row % 2); cu = np.floor(uu)
                fu = np.abs((uu % 1) - .5) * 2; fv = np.abs((v / pv % 1) - .5) * 2; w = m.get('line', .0022)
                line = np.maximum(fu > 1 - 2 * w / pu, fv > 1 - 2 * w / pv).astype(float)
                h = hsh(cu + 17 * ax, row); c *= (.9 + .2 * h)[..., None]; r += .12 * (h - .5)
                if 'accent' in m:                                                                  # pojedyncze plyty w drugim kolorze
                    acc = hsh(cu + 3, row + 71 + ax) < m.get('rate', .12); c[acc] = np.array(m['accent']) / 255 * (.92 + .16 * h[acc])[..., None]
                if k == 'window':
                    a, b = m.get('win', (.018, .02)); wu = np.floor(u / a); lit = hsh(wu, np.floor(v / b) + 9 * ax) < m.get('lit', .7)
                    box = (np.abs(u / a % 1 - .5) < .33) & (np.abs(v / b % 1 - .5) < .3)
                    c[box] *= .12; g = box & lit; e[g] = np.array(m['glow']) / 255 * (.55 + .45 * hsh(wu, wu + 4)[g])[..., None]; c[g] = np.array(m['glow']) / 255; line = np.where(box, 0, line)
            elif k == 'corr':                                                                       # blacha falista kontenera
                f = np.where(ax == 0, P[..., 1], P[..., 0]) / m.get('step', .011); tri = np.abs(f % 1 - .5) * 2
                c *= (.72 + .36 * np.clip(tri * 1.6 - .25, 0, 1))[..., None]
            elif k == 'solar':
                a, b = m.get('cell', (.03, .03)); f = np.maximum(np.abs(u / a % 1 - .5), np.abs(v / b % 1 - .5)) * 2
                h = hsh(np.floor(u / a), np.floor(v / b)); c *= (.75 + .5 * h)[..., None]; g = f > .88; c[g] = np.array((190, 205, 220)) / 255; me[g] = .3
                sh = np.clip((u + v) * 6 % 1, 0, 1); c += (.05 * sh * ~g)[..., None] * np.array([.4, .8, 1.4])
            elif k == 'hazard':
                g = ((u + v) / m.get('step', .02)) % 1 < .5; c[g] = np.array((28, 30, 38)) / 255
            elif k == 'glow':
                e[:] = m['color'] * m.get('power', 1)
            elif k == 'heat':                                                                      # wnetrze dyszy: zar rosnacy w glab
                q = np.clip((P[..., 0] - m['x0']) / (m['x1'] - m['x0']), 0, 1); hot = np.array(m['glow']) / 255
                e[:] = hot * (1 - q[..., None]) ** 1.6; c = c * (.3 + .7 * q[..., None])
            if k != 'glow':
                c *= (1 - .62 * line)[..., None]; r += .1 * line
                c *= (.42 + .58 * np.clip(ao, 0, 1) ** 1.2)[..., None]
                grime = np.clip((1 - ao) * 1.4 + .55 * (n3 - .5) + .35 * (n1 - .5), 0, 1) * m.get('grime', .5); c = c * (1 - .45 * grime[..., None]) + np.array([.035, .03, .05]) * .45 * grime[..., None]; r += .15 * grime
                wear = np.clip((ed * 7 - .25) * (.35 + 1.3 * n2), 0, 1) * m.get('wear', .7); bare = np.array(m.get('bare', (212, 218, 224))) / 255
                c = c * (1 - wear[..., None]) + bare * wear[..., None]; r -= .15 * wear; me = me + (.8 - me) * wear
            e *= (e.max(2) > 0)[..., None]
            col[s] = c[s]; rough[s] = r[s]; metal[s] = me[s]; emi[s] = e[s]
        o = [col, np.stack([np.ones_like(rough), np.clip(rough, .25, 1), np.clip(metal, 0, 1)], 2), emi]
        G['uu'], G['vv'], G['ax'] = u, v, ax
        self.mask = mask
        return [np.clip(a, 0, 1) for a in o]

    def vertex_ao(self, ob, dist):
        me = ob.data
        for m in list(me.color_attributes):
            me.color_attributes.remove(m)
        me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); me.color_attributes.active_color_index = 0; me.color_attributes.render_color_index = 0
        sc = bpy.context.scene; m = bpy.data.materials.new('vao'); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear()
        e = nt.nodes.new('ShaderNodeEmission'); o = nt.nodes.new('ShaderNodeOutputMaterial'); a = nt.nodes.new('ShaderNodeAmbientOcclusion'); a.inputs['Distance'].default_value = dist; a.samples = 8
        mr = nt.nodes.new('ShaderNodeMapRange'); mr.inputs[3].default_value = .38; nt.links.new(a.outputs['AO'], mr.inputs[0]); nt.links.new(mr.outputs[0], e.inputs[0]); nt.links.new(e.outputs[0], o.inputs[0])
        for i in range(len(me.materials)):
            me.materials[i] = m
        sc.cycles.samples = 12; sc.render.bake.target = 'VERTEX_COLORS'; bpy.ops.object.bake(type='EMIT'); sc.render.bake.target = 'IMAGE_TEXTURES'

    def output(self, col, orm, emi, name, S):
        tmp = C.tmpdir(); im = {}
        for k, a, cs in (('kolor', col, 'sRGB'), ('orm', orm, 'Non-Color'), ('emisja', emi, 'sRGB')):
            a = dilate(a, self.mask, 6)
            im[k] = save_image(name + '_' + k, a, cs, tmp)
        m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
        def tex(i):
            t = nt.nodes.new('ShaderNodeTexImage'); t.image = i; return t
        vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1
        nt.links.new(tex(im['kolor']).outputs[0], mx.inputs[6]); nt.links.new(vc.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
        sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tex(im['orm']).outputs[0], sp.inputs[0]); nt.links.new(sp.outputs[1], b.inputs['Roughness']); nt.links.new(sp.outputs[2], b.inputs['Metallic'])
        if emi.max() > 0:
            nt.links.new(tex(im['emisja']).outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1
        return m


def hsh(a, b):
    x = np.sin(np.asarray(a) * 127.1 + np.asarray(b) * 311.7) * 43758.5453; return x - np.floor(x)


def noise(p):
    """szum wartosciowy 3D (kratka losowa 32^3, interpolacja trojliniowa)."""
    g = np.random.default_rng(3).random((32, 32, 32)); i = np.floor(p).astype(int); f = p - i; f = f * f * (3 - 2 * f); r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (f[..., 0] if dx else 1 - f[..., 0]) * (f[..., 1] if dy else 1 - f[..., 1]) * (f[..., 2] if dz else 1 - f[..., 2])
                r = r + w * g[(i[..., 0] + dx) % 32, (i[..., 1] + dy) % 32, (i[..., 2] + dz) % 32]
    return r


def dilate(a, mask, n):
    """rozlanie koloru poza wyspy UV (mipmapy bez szwow)."""
    a = a.copy(); m = mask.copy()
    for _ in range(n):
        acc = np.zeros_like(a); cnt = np.zeros(m.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (-1, -1), (1, -1), (-1, 1)):
            sm = np.roll(m, (dy, dx), (0, 1)); acc += np.roll(a, (dy, dx), (0, 1)) * (sm[..., None] if a.ndim == 3 else sm); cnt += sm
        new = ~m & (cnt > 0); a[new] = acc[new] / (cnt[new][:, None] if a.ndim == 3 else cnt[new]); m |= new
    return a


def save_image(name, rgb, cs, tmp):
    """obraz przez plik PNG (pack() obrazu generowanego zapisuje pusty bufor)."""
    h, w = rgb.shape[:2]; g = bpy.data.images.new(name + '_g', w, h, alpha=False); g.pixels.foreach_set(np.concatenate([rgb, np.ones((h, w, 1))], 2).astype(np.float32).ravel())
    f = os.path.join(tmp, name + '.png'); g.filepath_raw = f; g.file_format = 'PNG'; g.save()
    i = bpy.data.images.load(f); i.name = name; i.colorspace_settings.name = cs; i.pack(); return i
