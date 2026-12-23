# FORGE: Orion (assets/living/b_orion.glb) - normalne wazone po zszyciu szwow UV, mapa metal/szorstkosc z albedo, ta sama rig i klipy.
# blender -b --factory-startup --python tools/assets/forge_orion.py -- --in assets/living/b_orion.glb --blend wy.blend --glb wy.glb [--mr-preview mr.png]
# Oryginal: jeden material metal 0 / szorstkosc 0.8 na calym modelu (zloto, srebrne plyty, tkanina i skora wygladaja tak samo matowo).
# Szkielet (Anchor, Chest, Helm, Sword, Grip, Guard, Cloak) i klipy (Rest, Greet, Speak) przechodza bez zmian:
# import z bone_heuristic='BLENDER' zachowuje TRS wezlow (sprawdzone w asset-validate --ref).
import os, sys, math
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
import numpy as np
import bpy_common as C

A = C.parse(C.args_after_dashes(), {'--in': str, '--blend': str, '--glb': str, '--mr-preview': str, '--mr-size': int})
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(A['--in']), bone_heuristic='BLENDER')
scn = list(bpy.context.scene.objects)
ob = next(o for o in scn if o.type == 'MESH' and o.find_armature())
me = ob.data
nv0 = len(me.vertices)

# 1. normalne: zszycie szwow UV, wygladzenie wazone polem scian z zachowaniem krawedzi > 55 st. (krawedzie zbroi, rogi helmu)
bm = bmesh.new(); bm.from_mesh(me)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
bm.to_mesh(me); bm.free()
nv1 = len(me.vertices)
for p in me.polygons:
    p.use_smooth = True
bpy.context.view_layer.objects.active = ob; ob.select_set(True)
bpy.ops.object.shade_auto_smooth(angle=math.radians(55))
wn = ob.modifiers.new('wn', 'WEIGHTED_NORMAL'); wn.mode = 'FACE_AREA'; wn.weight = 50; wn.keep_sharp = True
# modyfikator Armature musi zostac: stosujemy tylko pozostale (auto smooth jest modyfikatorem wezlowym w 5.x)
for m in list(ob.modifiers):
    if m.type != 'ARMATURE':
        bpy.ops.object.modifier_apply(modifier=m.name)
print('SZWY', nv0, '->', nv1)

# 2. mapa metal/szorstkosc z albedo (glTF: G = szorstkosc, B = metalicznosc)
mat = me.materials[0]
nt = mat.node_tree
bsdf = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
img = next(n.image for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image)
W_, H_ = img.size
px = np.array(img.pixels[:], np.float32).reshape(H_, W_, img.channels)[..., :3]
mx = px.max(2); mn = px.min(2); val = mx; sat = np.where(mx > 1e-4, (mx - mn) / np.maximum(mx, 1e-4), 0)
r, g, b = px[..., 0], px[..., 1], px[..., 2]
hue = np.zeros_like(mx)
d = np.maximum(mx - mn, 1e-6)
hue = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
gold = (hue > 28) & (hue < 62) & (sat > 0.42) & (val > 0.30)
silver = (sat < 0.22) & (val > 0.45)
cloth = (hue > 190) & (hue < 300) & (sat > 0.30)           # plaszcz i tkaniny w odcieniach niebieskiego i fioletu
metal = np.where(gold, 0.85, np.where(silver, 0.75, 0.0))      # nie 1.0: przy slabym otoczeniu w grze czyste metale ciemnieja
rough = np.where(gold, 0.38, np.where(silver, 0.42, np.where(cloth, 0.80, 0.62)))
# miekkie przejscia (rozmycie 3x3 dwukrotnie), zeby granice nie migotaly przy mipmapach
def blur(a):
    p = np.pad(a, 1, mode='edge')
    return sum(p[1 + dy:1 + dy + a.shape[0], 1 + dx:1 + dx + a.shape[1]] for dy in (-1, 0, 1) for dx in (-1, 0, 1)) / 9
for _ in range(2):
    metal = blur(metal); rough = blur(rough)
print('MAPA MR: zloto %.1f%%, srebro %.1f%%, tkanina %.1f%% tekseli' % (100 * gold.mean(), 100 * silver.mean(), 100 * cloth.mean()))
S = A['--mr-size'] or 512
k = W_ // S
mr = np.stack([np.ones_like(rough), rough, metal, np.ones_like(rough)], 2)
mr = mr.reshape(H_ // k, k, W_ // k, k, 4).mean((1, 3))
# obraz generowany trzeba zapisac i wczytac jako plik, inaczej pack() zapisuje pusty bufor (eksport dawal czarna mape)
gen = bpy.data.images.new('orion_mr_gen', S, S, alpha=False)
gen.pixels.foreach_set(mr.astype(np.float32).ravel())
tmp_png = os.path.join(C.tmpdir(), 'orion_mr.png')
gen.filepath_raw = tmp_png; gen.file_format = 'PNG'; gen.save()
mimg = bpy.data.images.load(tmp_png); mimg.name = 'orion_mr'
mimg.colorspace_settings.name = 'Non-Color'
mimg.pack()
tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = mimg; tn.location = (-600, -300)
uvsrc = next((n for n in nt.nodes if n.type == 'TEX_IMAGE' and n.image == img), None)
sep = nt.nodes.new('ShaderNodeSeparateColor'); sep.location = (-300, -300)
nt.links.new(tn.outputs['Color'], sep.inputs['Color'])
nt.links.new(sep.outputs['Green'], bsdf.inputs['Roughness'])
nt.links.new(sep.outputs['Blue'], bsdf.inputs['Metallic'])
if A['--mr-preview']:
    prev = np.concatenate([np.stack([metal] * 3, 2), np.stack([rough] * 3, 2)], 1)
    pi = bpy.data.images.new('mrprev', prev.shape[1], prev.shape[0], alpha=False)
    pi.pixels.foreach_set(np.concatenate([prev, np.ones(prev.shape[:2] + (1,))], 2).astype(np.float32).ravel())
    pi.filepath_raw = os.path.abspath(A['--mr-preview']); pi.file_format = 'PNG'; pi.save()

os.makedirs(os.path.dirname(os.path.abspath(A['--blend'])), exist_ok=True)
bpy.context.preferences.filepaths.save_version = 0   # bez kopii .blend1
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(A['--blend']), compress=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.abspath(A['--glb']), export_format='GLB', export_animations=True,
                          export_animation_mode='ACTIONS', export_force_sampling=False, export_yup=True,
                          export_def_bones=False, export_image_format='WEBP', export_image_quality=90)
print('ZAPIS', A['--blend'], A['--glb'])
