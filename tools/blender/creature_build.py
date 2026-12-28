"""STUDIO STWORZEŃ: budowa gatunku, wypalenie map, szkielet, klipy, eksport GLB (body0/body1/body2 = LOD 0/1/2 na wspólnym szkielecie).
blender -b --factory-startup --python tools/blender/creature_build.py -- --species <gatunek> --work <katalog> [--blend plik.blend] [--glb plik.glb] [--res 1024] [--stage szkic|mesh|full] [--reuse]
Gatunek: tools/blender/species/<gatunek>.py. szkic: sama siatka i dodatki z barwą w wierzchołkach, bez wypalania (podgląd sylwetki i klipów).
Całość z optymalizacją: sh tools/assets/creature-build.sh <gatunek>."""
import os, sys, time
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, numpy as np
from mathutils import Vector
import importlib, creature_shape as CS, creature_parts as P, creature_paint as K, creature_moves as Mv
A = sys.argv[sys.argv.index('--') + 1:]
def opt(k, d=None): return A[A.index(k) + 1] if k in A else d
SP = importlib.import_module('species.' + opt('--species', 'predator_nemea')); S = SP.S; STAGE = opt('--stage', 'full'); get_ = lambda n, d: getattr(SP, n, d)
WORK = opt('--work'); RES = int(opt('--res', 1024)); T0 = time.time(); os.makedirs(WORK, exist_ok=True)
def log(*a): print('[%s %5.1f s]' % (SP.NAME, time.time() - T0), *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True); COL = bpy.context.scene.collection
SH = np.array([0, S.SHIFT, 0])
def to_bl(p): return (np.asarray(p) + SH) * [1, -1, 1]
def from_bl(p): return np.asarray(p) * [1, -1, 1] - SH
TAGS = ['torso', 'head', 'tail', 'legF', 'legH', 'jaw', 'sole', 'part', 'fur']
def select(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
def apply(o, name, typ, **kw):
    select(o); m = o.modifiers.new(name, typ)
    for k, v in kw.items(): setattr(m, k, v)
    bpy.ops.object.modifier_apply(modifier=name)
def get(coll, attr, n, k=3, t=np.float32): a = np.empty(n * k, t); coll.foreach_get(attr, a); return a.reshape(-1, k) if k > 1 else a
def coords(me): return get(me.vertices, 'co', len(me.vertices)).astype(float)
def setco(me, c): me.vertices.foreach_set('co', np.asarray(c, np.float32).ravel()); me.update()
def tris(o): return sum(p.loop_total - 2 for p in o.data.polygons)
def smooth(o): o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
def groups(o, W):
    g = {n: o.vertex_groups.new(name=n) for n in S.BONES if n != 'Root'}
    for i, w in enumerate(W):
        t = sum(w.values())
        for k, v in w.items():
            if v / t > .004: g[k].add([i], v / t, 'REPLACE')
# ————————————————— 1. połowa siatki klatkowej + UV —————————————————
SKIN = [None]
def half(name, M, f):
    v = M.v.copy(); mid = np.where(np.abs(v[:, 0]) < 1e-6)[0]; v = CS.relax(v, CS.adjacency(len(v), M.f), f, 5, .4, mid)
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in to_bl(v)], [], [tuple(reversed(x)) for x in M.f]); o = bpy.data.objects.new(name, me); COL.objects.link(o)
    me.attributes.new('tag', 'INT', 'FACE').data.foreach_set('value', [TAGS.index(t) for t in M.tag]); groups(o, M.w)
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); c = 0
    for q in bm.faces: m = q.calc_center_median(); c += q.normal.dot(m - Vector((.25, m.y, get_('MIDZ', (3.2, 3.9))[name != 'body']))) * q.calc_area()
    if c < 0: bmesh.ops.reverse_faces(bm, faces=bm.faces)
    if name == 'body': SKIN[0] = P.Skin(v, M.f, M.w)
    lay = bm.faces.layers.int['tag']; bm.verts.ensure_lookup_table(); sm = {frozenset(e) for e in M.seam}
    for e in bm.edges: e.seam = len({q[lay] for q in e.link_faces}) > 1 or frozenset((e.verts[0].index, e.verts[1].index)) in sm
    bm.to_mesh(me); bm.free(); return o
B = half('body', S.build_half(), lambda p: S.body_sdf(p)); J = half('jaw', S.jaw_half(), S.jaw_sdf); nb = len(B.data.vertices)
select(B); J.select_set(True); bpy.ops.object.join(); B.name = 'half'; me = B.data; log('klatka (połowa):', len(me.vertices), 'wierzch.,', len(me.polygons), 'ścian')
me.uv_layers.new(name='UVMap'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.004); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
# głowa i żuchwa dostają większą gęstość tekstury, ogon mniejszą
nl = len(me.loops); tag = get(me.attributes['tag'].data, 'value', len(me.polygons), 1, np.int32); pol = np.repeat(np.arange(len(me.polygons)), [p.loop_total for p in me.polygons]); uv = get(me.uv_layers['UVMap'].data, 'uv', nl, 2)
for t, k in (('head', 1.5), ('jaw', 1.25), ('tail', .8)): m = tag[pol] == TAGS.index(t); uv[m] = uv[m].mean(0) + (uv[m] - uv[m].mean(0)) * k
me.uv_layers['UVMap'].data.foreach_set('uv', uv.ravel()); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin=.012, scale=True); bpy.ops.object.mode_set(mode='OBJECT')
uv = get(me.uv_layers['UVMap'].data, 'uv', nl, 2); lo, hi = uv.min(0), uv.max(0); sx, sy = .985 / (hi[0] - lo[0]), (1 - S.STRIP - .015) / (hi[1] - lo[1]); uv = (uv - lo) * [sx, sy] + [.0075, S.STRIP + .0075]
me.uv_layers['UVMap'].data.foreach_set('uv', uv.astype(np.float32).ravel()); log('UV: skala', round(float(sx), 3), round(float(sy), 3))
JAW = np.zeros(len(me.vertices), np.float32); JAW[nb:] = 1; me.attributes.new('jaw', 'FLOAT', 'POINT').data.foreach_set('value', JAW)
# ————————————————— 2. poziomy szczegółów —————————————————
def level(name, lv, ks=1., detail=False):
    """odbicie, podział, rzut na pole odległości (ks: ostrość łączeń mięśni), opcjonalnie drobny relief siatki wzorcowej"""
    o = B.copy(); o.data = B.data.copy(); o.name = o.data.name = name; COL.objects.link(o)
    apply(o, 'm', 'MIRROR', use_clip=True, merge_threshold=1e-4, use_mirror_vertex_groups=True)
    if lv: apply(o, 's', 'SUBSURF', levels=lv, render_levels=lv, uv_smooth='PRESERVE_BOUNDARIES')
    c = from_bl(coords(o.data)); j = get(o.data.attributes['jaw'].data, 'value', len(c), 1) > .5; h = c.copy(); neg = h[:, 0] < 0; h[:, 0] = np.abs(h[:, 0]); r = h.copy(); S.KS = ks
    for q, f in ((~j, S.body_sdf), (j, S.jaw_sdf)):
        ix = np.where(q)[0]
        for i in range(0, len(ix), 60000):
            k = ix[i:i + 60000]; r[k] = CS.project(f, h[k], 4 if lv else 2)
            if detail:
                g = CS.grad(f, r[k]); g /= np.linalg.norm(g, axis=1)[:, None] + 1e-9; p = r[k]
                r[k] = p + g * SP.detail(p, g)[:, None] if hasattr(SP, 'detail') else p + g * (.012 * K.fbm(p * 4.5) + .006 * K.fbm(p * 11))[:, None]
    S.KS = 1.; r[np.abs(c[:, 0]) < 1e-5, 0] = 0; r[neg, 0] *= -1; setco(o.data, to_bl(r)); smooth(o); return o
FUR = get_('FUR', False); WHITE, NONE3 = np.ones(3), np.zeros(3)
def add_parts(o, lod):
    H, C = SP.accessories(lod, SKIN[0]) if FUR else SP.accessories(lod); v, f, uv, w, tg, vc, vn = [], [], [], [], [], [], []
    ren = lambda a: a[:-1] + 'R' if a.endswith('_L') or a in ('EarL', 'HornL') else a
    for X, mirs in ((H, (1, -1)), (C, (1,))):
        for m in mirs:
            n = len(v); v += [tuple(to_bl(p * [m, 1, 1])) for p in X.v]; vc += [X.col.get(i, WHITE) for i in range(len(X.v))]; vn += [X.nor[i] * [m, -1, 1] if i in X.nor else NONE3 for i in range(len(X.v))]; tg += [TAGS.index('fur' if k[:3] == 'fur' else 'part') for k in X.kind]; w += [{ren(a): b for a, b in q.items()} if m < 0 else q for q in X.w]
            for ids, t in zip(X.f, X.uv): ids = [i + n for i in ids]; f.append(tuple(ids if m > 0 else ids[::-1])); uv += t if m > 0 else t[::-1]
    q = bpy.data.meshes.new('parts'); q.from_pydata(v, [], f); q.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array(uv, np.float32).ravel()); q.attributes.new('tag', 'INT', 'FACE').data.foreach_set('value', tg)
    
    if FUR: q.attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.concatenate([np.array(vc), np.ones((len(vc), 1))], 1).astype(np.float32).ravel()); q.attributes.new('fn', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', np.array(vn, np.float32).ravel())
    po = bpy.data.objects.new('parts', q); COL.objects.link(po); groups(po, w); bm = bmesh.new(); bm.from_mesh(q); ly = bm.faces.layers.int['tag']; bmesh.ops.recalc_face_normals(bm, faces=[x for x in bm.faces if x[ly] != TAGS.index('fur')]); bm.to_mesh(q); bm.free(); smooth(po)
    select(po); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
def body_attrs(o):
    """barwa biała i brak własnej normalnej na siatce ciała, zanim dojdą karty sierści"""
    n = len(o.data.vertices); o.data.attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.ones(n * 4, np.float32)); o.data.attributes.new('fn', 'FLOAT_VECTOR', 'POINT')
def fur_normals(o):
    """karty sierści cieniują się jak skóra pod nimi, nie jak płaskie listki"""
    me = o.data; nl = len(me.loops); vi = get(me.loops, 'vertex_index', nl, 1, np.int32); f = get(me.attributes['fn'].data, 'vector', len(me.vertices)); c = get(me.corner_normals, 'vector', nl); m = np.linalg.norm(f, axis=1)[vi] > .1; c[m] = f[vi][m]; me.normals_split_custom_set([tuple(x) for x in c]); me.attributes.remove(me.attributes['fn'])
L0 = level('body0', 1, ks=.8); L1 = level('body1', 0); log('ciało: LOD0', tris(L0), 'LOD1', tris(L1))
bare = L0.copy(); bare.data = L0.data.copy(); bare.name = 'bare'; COL.objects.link(bare)     # samo ciało, cel wypalania
L2 = L1.copy(); L2.data = L1.data.copy(); L2.name = L2.data.name = 'body2'; COL.objects.link(L2); apply(L2, 'd', 'DECIMATE', ratio=float(opt('--lod2', .36)), use_symmetry=True, symmetry_axis='X')
for i, o in enumerate((L0, L1, L2)):   # normalne ważone polem, najwyżej 4 wpływy na wierzchołek
    if FUR: body_attrs(o)
    add_parts(o, i); apply(o, 'wn', 'WEIGHTED_NORMAL', keep_sharp=True, weight=60)
    bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False)
    if FUR: fur_normals(o); o.data.color_attributes.active_color_name = 'Col'
log('trójkąty z dodatkami:', tris(L0), tris(L1), tris(L2))
# ————————————————— 3. wypalanie —————————————————
TEX = {}
def cut(o, keep):
    bm = bmesh.new(); bm.from_mesh(o.data); ly = bm.faces.layers.int['tag']; bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(f, f[ly])], context='FACES'); bm.to_mesh(o.data); bm.free()
def bake():
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 1; sc.render.threads_mode = 'FIXED'; sc.render.threads = 8
    lo = bare; cut(lo, lambda f, t: f.calc_center_median().x > 0)       # UV są wspólne dla obu stron, wypala się jedną
    hi = level('wzor', int(opt('--hi', 4)), ks=.4, detail=True); log('siatka wzorcowa', tris(hi)); pr = L0.copy(); pr.data = L0.data.copy(); COL.objects.link(pr); cut(pr, lambda f, t: t == TAGS.index('part'))       # sierść nie zaciemnia skóry pod sobą: robi to jej własna mapa
    mt = bpy.data.materials.new('bake'); mt.use_nodes = True; nt = mt.node_tree; nt.nodes.clear(); out = nt.nodes.new('ShaderNodeOutputMaterial'); em = nt.nodes.new('ShaderNodeEmission'); nt.links.new(em.outputs[0], out.inputs[0])
    img = nt.nodes.new('ShaderNodeTexImage'); at = nt.nodes.new('ShaderNodeAttribute')
    for o in (lo, hi, pr): o.data.materials.clear(); o.data.materials.append(mt)
    sc.render.bake.margin = 12; sc.render.bake.margin_type = 'EXTEND'
    for o in (L0, L1, L2, B): o.hide_render = True
    def run(n, typ, sel=False, **kw):
        i = bpy.data.images.new(n, RES, RES, float_buffer=True, alpha=True); i.colorspace_settings.name = 'Non-Color'; img.image = i; nt.nodes.active = img; select(lo)
        if sel: hi.select_set(True)
        bpy.ops.object.bake(type=typ, use_selected_to_active=sel, use_clear=True, **kw); a = np.empty(RES * RES * 4, np.float32); i.pixels.foreach_get(a); TEX[n] = a.reshape(RES, RES, 4); bpy.data.images.remove(i); log('wypalone', n)
    def attr(name, typ, dom, key, vals, sock):
        a = lo.data.attributes.new(name, typ, dom); a.data.foreach_set(key, np.asarray(vals, np.float32).ravel()); at.attribute_name = name; nt.links.new(at.outputs[sock], em.inputs[0])
    hi.hide_render = pr.hide_render = True; n = len(lo.data.vertices)
    attr('pos', 'FLOAT_VECTOR', 'POINT', 'vector', from_bl(coords(lo.data)), 'Vector'); run('pos', 'EMIT')
    attr('nor', 'FLOAT_VECTOR', 'POINT', 'vector', get(lo.data.vertices, 'normal', n) * [1, -1, 1], 'Vector'); run('nor', 'EMIT')
    t = get(lo.data.attributes['tag'].data, 'value', len(lo.data.polygons), 1, np.int32); f = np.repeat(np.arange(len(t)), [p.loop_total for p in lo.data.polygons])
    attr('ctag', 'FLOAT_VECTOR', 'CORNER', 'vector', np.stack([t[f] / 10., t[f] * 0 + 1, t[f] * 0], 1), 'Vector'); run('tag', 'EMIT')
    hi.hide_render = False; run('norm', 'NORMAL', True, cage_extrusion=.1, max_ray_distance=.3, normal_space='TANGENT')
    pr.hide_render = False; sc.cycles.samples = 24; sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = 1.6; run('ao', 'AO', True, cage_extrusion=.1, max_ray_distance=.3)
    for o in (hi, pr): bpy.data.objects.remove(o)
    np.savez_compressed(NPZ, **TEX)
def paint():
    pos, nor, tg = TEX['pos'][..., :3].astype(float), TEX['nor'][..., :3].astype(float), np.round(TEX['tag'][..., 0] * 10).astype(int); ao = np.clip(TEX['ao'][..., 0].astype(float), 0, 1); mask = TEX['tag'][..., 1] > .5
    nor /= np.linalg.norm(nor, axis=-1)[..., None] + 1e-6; pos[..., 0] = np.abs(pos[..., 0]); col = np.zeros((RES, RES, 3)) + SP.BASE; alf = np.ones((RES, RES)); ro = np.full((RES, RES), .7); em = np.zeros((RES, RES, 3)); ht = np.zeros((RES, RES))
    tn = TEX['norm'][..., :3].astype(float) * 2 - 1; tn[~mask] = [0, 0, 1]
    for t, sel in enumerate((~np.isin(tg, (1, 5)), tg == 1, tg == 5)): m = mask & sel; col[m], ro[m], em[m], ht[m] = SP.body(pos[m], nor[m], ao[m], t)
    yy, xx = np.mgrid[0:RES, 0:RES]; U, W = (xx + .5) / RES, (yy + .5) / RES; ok = mask | (W < S.STRIP)
    for k, (x, y, w, h) in S.RECT.items():
        m = (U >= x - .004) & (U < x + w + .004) & (W >= y - .006) & (W < y + h + .004) & ~mask; tn[m] = [0, 0, 1]; q = SP.strip(k, np.clip((U[m] - x) / w, 0, 1), np.clip((W[m] - y) / h, 0, 1)); col[m], ro[m], em[m], ht[m] = q[:4]
        if len(q) > 4: alf[m] = q[4]
    # drobny relief (włos, fałdy) z wysokości, dołożony do normalnych z siatki wzorcowej
    gy, gx = np.gradient(ht); lim = ok & np.roll(ok, 1, 0) & np.roll(ok, -1, 0) & np.roll(ok, 1, 1) & np.roll(ok, -1, 1); k = RES / 1024 * .9
    tn[..., 0] -= gx * k * lim; tn[..., 1] -= gy * k * lim; tn /= np.linalg.norm(tn, axis=-1)[..., None] + 1e-6
    fill = ok.copy()     # rozlanie koloru poza wyspy
    for _ in range(14):
        for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)):
            r = np.roll(fill, s, ax) & ~fill
            for a in (col, em, tn, ro): a[r] = np.roll(a, s, ax)[r]
            fill |= r
    ims = {}
    for n, a in dict(kolor=K.enc(col), normalne=tn * .5 + .5, szorstkosc=np.stack([ao * 0 + 1, ro, ro * 0], -1), swiecenie=K.enc(em)).items():
        i = bpy.data.images.new(get_('IMG', SP.NAME + '_') + n, RES, RES, alpha=FUR and n == 'kolor'); i.colorspace_settings.name = 'sRGB' if n in ('kolor', 'swiecenie') else 'Non-Color'
        i.pixels.foreach_set(np.concatenate([np.clip(a, 0, 1), (alf if n == 'kolor' else np.ones((RES, RES)))[..., None]], -1).astype(np.float32).ravel()); i.filepath_raw = os.path.join(WORK, n + '.png'); i.file_format = 'PNG'; i.save(); i.pack(); ims[n] = i
    log('tekstury zapisane'); return ims
NPZ = os.path.join(WORK, 'wypalone.npz')
if STAGE == 'szkic':     # podgląd: barwa wzoru ciała w wierzchołkach, paski dodatków na małej mapie
    TEX = {n: np.zeros((RES, RES, 4)) for n in ('pos', 'nor', 'tag', 'norm', 'ao')}; TEX['norm'][...] = [.5, .5, 1, 1]
    for o in (L0, L1, L2):
        me = o.data; n = len(me.vertices); nl = len(me.loops); tg = get(me.attributes['tag'].data, 'value', len(me.polygons), 1, np.int32); pol = np.repeat(np.arange(len(me.polygons)), [p.loop_total for p in me.polygons]); vi = get(me.loops, 'vertex_index', nl, 1, np.int32); part = tg[pol] >= TAGS.index('part')
        c = from_bl(coords(me)); c[:, 0] = np.abs(c[:, 0]); nn = get(me.vertices, 'normal', n).astype(float) * [1, -1, 1]; nn[:, 0] *= np.where(coords(me)[:, 0] < 0, -1, 1); vt = np.zeros(n, int); vt[vi] = tg[pol]
        if not me.attributes.get('Col'): me.attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.ones(n * 4, np.float32))
        v = get(me.attributes['Col'].data, 'color', n, 4); own = np.zeros(n, bool); own[vi[~part]] = True
        for t, q in enumerate((~np.isin(vt, (1, 5)), vt == 1, vt == 5)): q = q & own; v[q, :3] = SP.body(c[q], nn[q], np.ones(q.sum()), t)[0]
        me.attributes['Col'].data.foreach_set('color', np.clip(v, 0, 1).ravel()); me.color_attributes.active_color_name = 'Col'; uv = get(me.uv_layers['UVMap'].data, 'uv', nl, 2); uv[~part] = [.5, .9]; me.uv_layers['UVMap'].data.foreach_set('uv', uv.ravel())
    SP.BASE = np.ones(3); FUR = True
elif '--reuse' in A and os.path.exists(NPZ): TEX = dict(np.load(NPZ)); log('mapy z poprzedniego wypalania')
else: bake()
IM = paint(); bpy.data.objects.remove(bare); bpy.data.objects.remove(B)
mat = bpy.data.materials.new(SP.NAME); mat.use_backface_culling = not FUR; mat.use_nodes = True; nt = mat.node_tree; bs = nt.nodes['Principled BSDF']
def tex(n): t = nt.nodes.new('ShaderNodeTexImage'); t.image = IM[n]; return t.outputs[0]
kol = tex('kolor')
if FUR:      # barwa wierzchołków niesie kolor sierści, krycie kosmyków jest w kanale alfa koloru
    mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1; vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; nt.links.new(kol, mx.inputs['A']); nt.links.new(vc.outputs['Color'], mx.inputs['B']); nt.links.new(mx.outputs['Result'], bs.inputs['Base Color']); nt.links.new(kol.node.outputs['Alpha'], bs.inputs['Alpha'])
else: nt.links.new(kol, bs.inputs['Base Color'])
nm = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tex('normalne'), nm.inputs['Color']); nt.links.new(nm.outputs[0], bs.inputs['Normal'])
sp = nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(tex('szorstkosc'), sp.inputs[0]); nt.links.new(sp.outputs['Green'], bs.inputs['Roughness']); nt.links.new(sp.outputs['Blue'], bs.inputs['Metallic'])
nt.links.new(tex('swiecenie'), bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1
for o in (L0, L1, L2):
    o.hide_render = False; o.data.materials.clear(); o.data.materials.append(mat)
    for n in ('tag', 'jaw'):
        if o.data.attributes.get(n): o.data.attributes.remove(o.data.attributes[n])
# ————————————————— 4. szkielet, klipy, zapis —————————————————
ad = bpy.data.armatures.new(SP.RIG); arm = bpy.data.objects.new(SP.RIG, ad); COL.objects.link(arm); select(arm); bpy.ops.object.mode_set(mode='EDIT')
r = ad.edit_bones.new('Root'); r.head = (0, 0, 0); r.tail = (0, 0, .5)
for n, (h, t) in S.JT.items(): b = ad.edit_bones.new(n); b.head = Vector(to_bl(h)); b.tail = Vector(to_bl(t)); b.roll = 0
for n, p in S.PARENT.items(): ad.edit_bones[n].parent = ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
for o in (L0, L1, L2): o.parent = arm; o.modifiers.new('Armature', 'ARMATURE').object = arm
log('kości', len(ad.bones)); FULL = STAGE in ('full', 'szkic')
if FULL:
    Mv.build(SP.KIT, arm, log)
if opt('--blend'): bpy.ops.wm.save_as_mainfile(filepath=opt('--blend')); log('blend')
if opt('--glb'):
    bpy.ops.object.select_all(action='DESELECT')
    for o in (arm, L0, L1, L2): o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=opt('--glb'), export_format='GLB', use_selection=True, export_animations=FULL, export_animation_mode='ACTIONS', export_force_sampling=False, export_optimize_animation_size=False,
                              export_rest_position_armature=True, export_image_format='AUTO', export_influence_nb=4, export_yup=True, export_extras=True, **(dict(export_vertex_color='ACTIVE', export_all_vertex_colors=False) if FUR else {}))
    log('glb', os.path.getsize(opt('--glb')) // 1024, 'KB')
