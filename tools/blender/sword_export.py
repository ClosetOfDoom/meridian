# Eksport miecza (wywołuje sol_invictus.py --glb): UV, wypalenie map w Cycles, jeden materiał, GLB.
# Atlas 4:1. Pas klingi na górze (oba płazy dzielą teksele), reszta (jelec, rękojeść, głowica) spakowana pod nim.
# emissiveTexture to maska energii: R kanał, G ostrze, B grawer; shader w motion/sol-invictus.js zamienia ją na światło.
import bpy, bmesh, math, os
STRIP = .40   # część wysokości atlasu na klingę

def uvs(o):
    me = o.data; uv = me.uv_layers.new(name='UVMap'); bpy.context.view_layer.objects.active = o; o.select_set(True)
    bm = bmesh.new(); bm.from_mesh(me); seen = set(); best = None
    for v in bm.verts:  # klinga = powłoka sięgająca najwyżej
        if v.index in seen: continue
        st, comp = [v], []; seen.add(v.index)
        while st:
            a = st.pop(); comp.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b.index not in seen: seen.add(b.index); st.append(b)
        z = max(p.co.z for p in comp)
        if best is None or z > best[0]: best = (z, set(f.index for p in comp for f in p.link_faces))
    bm.free(); blade = best[1]; vs = [me.vertices[i].co for f in blade for i in me.polygons[f].vertices]; z0, z1 = min(p.z for p in vs), max(p.z for p in vs); w = max(abs(p.x) for p in vs)
    for p in me.polygons: p.select = p.index not in blade
    bpy.ops.object.mode_set(mode='EDIT'); bpy.context.tool_settings.mesh_select_mode = (False, False, True)
    bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0); bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode='OBJECT'); uv = me.uv_layers['UVMap']; asp = 4/(1-STRIP)  # szerokość/wysokość prostokąta na okucia
    for p in me.polygons:
        if p.index not in blade:
            for l in p.loop_indices: uv.data[l].uv.x /= asp
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=False, scale=True, margin_method='FRACTION', margin=.0025); bpy.ops.object.mode_set(mode='OBJECT'); uv = me.uv_layers['UVMap']
    for p in me.polygons:
        for l in p.loop_indices:
            if p.index in blade:
                c = me.vertices[me.loops[l].vertex_index].co; uv.data[l].uv = (.002+.996*(c.z-z0)/(z1-z0), 1-STRIP*(.5+.485*c.x/w))
            else: uv.data[l].uv.y *= (1-STRIP)*.99

def run(sc, o, MATS, PAL, out, tex):
    uvs(o); me = o.data; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; sc.cycles.device = 'GPU'
    except Exception as e: print('Cycles na CPU', e)
    for x in bpy.data.objects: x.select_set(x is o)
    bpy.context.view_layer.objects.active = o; IM = {}
    for kind, srgb in (('barwa', True), ('mr', False), ('energia', False), ('normalna', False)):
        im = bpy.data.images.new('SolInvictus_'+kind, tex, tex//4, alpha=False, is_data=not srgb); IM[kind] = im; undo = []
        for name, M in MATS.items():
            T = M['m'].node_tree; L = T.links; n = T.nodes.new('ShaderNodeTexImage'); n.image = im; T.nodes.active = n; out_n = next(x for x in T.nodes if x.type == 'OUTPUT_MATERIAL'); keep = out_n.inputs['Surface'].links[0].from_socket
            if kind != 'normalna':
                em = T.nodes.new('ShaderNodeEmission')
                if kind == 'barwa': L.new(M['base'], em.inputs[0])
                elif kind == 'energia': L.new(M['mask'], em.inputs[0])
                else:
                    cb = T.nodes.new('ShaderNodeCombineXYZ'); L.new(M['rough'], cb.inputs[1]); cb.inputs[2].default_value = M['metal']; cb.inputs[0].default_value = 1; L.new(cb.outputs[0], em.inputs[0])
                L.new(em.outputs[0], out_n.inputs['Surface'])
            undo.append((L, keep, out_n))
        bpy.ops.object.bake(type='NORMAL' if kind == 'normalna' else 'EMIT', margin=6, use_clear=True)
        for L, keep, out_n in undo: L.new(keep, out_n.inputs['Surface'])
        im.filepath_raw = os.path.splitext(out)[0]+'_'+kind+'.png'; im.file_format = 'PNG'; im.save(); print('MAPA', kind, tex, tex//4)
    m = bpy.data.materials.new('SolInvictus'); m.use_nodes = True; T = m.node_tree; L = T.links; bs = T.nodes['Principled BSDF']; t = {}
    for k in IM: t[k] = T.nodes.new('ShaderNodeTexImage'); t[k].image = IM[k]
    L.new(t['barwa'].outputs[0], bs.inputs['Base Color']); sp = T.nodes.new('ShaderNodeSeparateColor'); L.new(t['mr'].outputs[0], sp.inputs[0]); L.new(sp.outputs[1], bs.inputs['Roughness']); L.new(sp.outputs[2], bs.inputs['Metallic'])
    nm = T.nodes.new('ShaderNodeNormalMap'); L.new(t['normalna'].outputs[0], nm.inputs['Color']); L.new(nm.outputs[0], bs.inputs['Normal']); L.new(t['energia'].outputs[0], bs.inputs['Emission Color']); bs.inputs['Emission Strength'].default_value = 1
    e = o.copy(); e.data = o.data.copy(); e.name = 'SolInvictus'; e.data.materials.clear(); e.data.materials.append(m); sc.collection.objects.link(e)
    e.data.polygons.foreach_set('material_index', [0]*len(e.data.polygons)); e.location = (0, 0, 0)
    for x in bpy.data.objects: x.select_set(x is e)
    bpy.context.view_layer.objects.active = e
    os.makedirs(os.path.dirname(out), exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_apply=True, export_image_format='AUTO'); print('GLB', out, os.path.getsize(out))
