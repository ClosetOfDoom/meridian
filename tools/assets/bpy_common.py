# Wspolne funkcje podgladow Blendera (bpy 5.2, tryb -b). Importowane przez asset_preview.py, animation_preview.py, lod_preview.py.
# Render EEVEE z oswietleniem trojpunktowym, kafelki skladane numpy w arkusz JPG; podpisy jako obiekty tekstowe przed kamera.
import bpy, sys, os, math
import numpy as np
from mathutils import Vector, Matrix


def args_after_dashes():
    a = sys.argv
    return a[a.index('--') + 1:] if '--' in a else []


def parse(argv, spec):
    """spec: {'--in': list, '--out': str, '--size': int, ...}; flagi bez wartosci: typ bool."""
    out = {k: ([] if t is list else (False if t is bool else None)) for k, t in spec.items()}
    i = 0
    while i < len(argv):
        k = argv[i]
        if k not in spec:
            raise SystemExit('nieznany argument: ' + k)
        t = spec[k]
        if t is bool:
            out[k] = True; i += 1; continue
        if t is list:
            i += 1
            while i < len(argv) and not argv[i].startswith('--'):
                out[k].append(argv[i]); i += 1
            continue
        out[k] = t(argv[i + 1]); i += 2
    return out


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    w = bpy.data.worlds.new('W'); sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes.get('Background')
    bg.inputs[0].default_value = (0.16, 0.17, 0.2, 1)
    bg.inputs[1].default_value = 0.6
    return sc


def import_glb(path):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.abspath(path))
    # tylko obiekty w scenie (importer 5.x dodaje poza scena ksztalty kosci typu Icosphere)
    scn = set(bpy.context.scene.objects)
    objs = [o for o in bpy.data.objects if o not in before and o in scn]
    # ksztalty kosci (custom_shape) nie sa czescia modelu: wyklucz i ukryj w renderze
    shapes = {pb.custom_shape for o in objs if o.type == 'ARMATURE' for pb in o.pose.bones if pb.custom_shape}
    for o in shapes:
        o.hide_render = True
    return [o for o in objs if o not in shapes]


def mesh_bbox(objs):
    dg = bpy.context.evaluated_depsgraph_get()
    mn = Vector((1e9, 1e9, 1e9)); mx = Vector((-1e9, -1e9, -1e9))
    for o in objs:
        if o.type != 'MESH':
            continue
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        M = o.matrix_world
        if len(me.vertices):
            co = np.empty(len(me.vertices) * 3, dtype=np.float32); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
            co = co @ np.array(M.to_3x3()).T + np.array(M.translation)
            mn = Vector(np.minimum(np.array(mn), co.min(0))); mx = Vector(np.maximum(np.array(mx), co.max(0)))
        ev.to_mesh_clear()
    return mn, mx


def tri_count(objs):
    n = 0
    for o in objs:
        if o.type == 'MESH':
            o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    return n


def add_lights(center, size):
    r = max(size) * 3
    def sun(name, rot, energy, color):
        d = bpy.data.lights.new(name, 'SUN'); d.energy = energy; d.color = color; d.angle = 0.2
        o = bpy.data.objects.new(name, d); bpy.context.collection.objects.link(o)
        o.rotation_euler = rot
        return o
    # klucz z przodu-z lewa-z gory, wypelnienie z prawej, kontra z tylu (czytelnosc sylwetki)
    sun('key', (math.radians(40), 0, math.radians(-35)), 3.2, (1, 0.96, 0.9))
    sun('fill', (math.radians(70), 0, math.radians(60)), 1.0, (0.75, 0.85, 1))
    sun('rim', (math.radians(-60), 0, math.radians(10)), 2.4, (1, 0.92, 0.8))
    # podloga (cien kontaktowy)
    bpy.ops.mesh.primitive_plane_add(size=max(size) * 12, location=(center.x, center.y, center.z - size.z / 2 - 0.0005 * max(size)))
    fl = bpy.context.active_object
    m = bpy.data.materials.new('floor'); m.use_nodes = True
    m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.035, 0.037, 0.045, 1)
    m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.9
    fl.data.materials.append(m)
    return fl


# Widoki w ukladzie Blendera (Z w gore, -Y przod modelu po imporcie glTF +Z przod -> Blender -Y).
VIEWS = {
    'przod':  (0, 0),      # azymut (od -Y), elewacja
    'bok':    (90, 0),
    'tyl34':  (150, 12),
    'przod34': (-35, 15),
    'gora34': (30, 55),
    'gra':    (180, 24),   # kamera gameplayowa: za postacia, wyzej, FOV 70 jak w grze
}


def make_camera(center, size, view, fov=None, dist_k=None):
    az, el = VIEWS[view]
    cd = bpy.data.cameras.new('cam'); co = bpy.data.objects.new('cam', cd); bpy.context.collection.objects.link(co)
    h = max(size.z, 0.6 * max(size.x, size.y))
    if view == 'gra':
        cd.angle = math.radians(fov or 70)
        dist = h * (dist_k or 2.3)
    else:
        cd.angle = math.radians(fov or 30)
        dist = h * (dist_k or 0.56) / math.tan(cd.angle / 2) + max(size.x, size.y) * 0.5
    a, e = math.radians(az), math.radians(el)
    d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)))
    target = center.copy()
    if view == 'gra':
        target.z += h * 0.15
    co.location = target + d * dist
    co.rotation_euler = (target - co.location).to_track_quat('-Z', 'Y').to_euler()
    cd.clip_start = dist * 0.01; cd.clip_end = dist * 20
    bpy.context.scene.camera = co
    return co


def label(cam, text, size_px, res):
    """Tekst w lewym gornym rogu kadru (obiekt dziecko kamery)."""
    cd = cam.data
    cu = bpy.data.curves.new('lbl', 'FONT'); cu.body = text
    o = bpy.data.objects.new('lbl', cu); bpy.context.collection.objects.link(o)
    o.parent = cam
    z = cd.clip_start * 4
    half = math.tan(cd.angle / 2) * z
    cu.size = half * 2 * size_px / res
    o.location = (-half * 0.95, half * 0.95 - cu.size, -z)
    m = bpy.data.materials.new('lblm'); m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    em = nt.nodes.new('ShaderNodeEmission'); em.inputs[0].default_value = (1, 0.85, 0.3, 1); em.inputs[1].default_value = 4
    out = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(em.outputs[0], out.inputs[0])
    cu.materials.append(m)
    return o


def render_tile(path, res):
    sc = bpy.context.scene
    sc.render.resolution_x = res; sc.render.resolution_y = res; sc.render.resolution_percentage = 100
    sc.render.image_settings.file_format = 'PNG'
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    img = bpy.data.images.load(path)
    px = np.array(img.pixels[:], dtype=np.float32).reshape(res, res, 4)
    bpy.data.images.remove(img)
    return px


def save_sheet(rows, out, quality=82):
    """rows: lista list kafelkow (H,W,4) float; zapis JPG (numpy -> bpy.Image)."""
    W = max(sum(t.shape[1] for t in r) for r in rows)
    lines = []
    for r in rows:
        line = np.concatenate(r, axis=1)
        if line.shape[1] < W:
            line = np.concatenate([line, np.zeros((line.shape[0], W - line.shape[1], 4), np.float32)], axis=1)
        lines.append(line)
    # obrazy Blendera maja wiersz 0 na dole: pierwszy wiersz arkusza ma byc na gorze
    sheet = np.concatenate(lines[::-1], axis=0)
    sheet[..., 3] = 1
    h, w = sheet.shape[:2]
    img = bpy.data.images.new('sheet', w, h, alpha=False)
    img.pixels.foreach_set(sheet.ravel())
    sc = bpy.context.scene
    sc.render.image_settings.file_format = 'JPEG'; sc.render.image_settings.quality = quality
    img.filepath_raw = out; img.file_format = 'JPEG'
    img.save_render(out, scene=sc)
    print('ARKUSZ', out, w, 'x', h, os.path.getsize(out) // 1024, 'KB')


def tmpdir():
    d = os.environ.get('FORGE_TMP') or os.path.join(os.environ.get('TEMP', '.'), 'forge-preview')
    os.makedirs(d, exist_ok=True)
    return d


def set_action(objs, clip, frac):
    """Ustawia klip (akcje) na armaturze i czas jako ulamek dlugosci; zwraca (start, koniec) w klatkach."""
    arm = next((o for o in objs if o.type == 'ARMATURE'), None)
    if not arm or not clip:
        return None
    act = bpy.data.actions.get(clip)
    if act is None:
        cand = [a for a in bpy.data.actions if a.name.startswith(clip)]
        act = cand[0] if cand else None
    if act is None:
        raise SystemExit('brak klipu ' + clip + ' (sa: ' + ', '.join(a.name for a in bpy.data.actions) + ')')
    arm.animation_data_create()
    # glTF importer w Blenderze 5.x tworzy akcje warstwowe ze slotami; przypisz slot zgodny z armatura
    arm.animation_data.action = act
    try:
        if act.slots and arm.animation_data.action_slot is None:
            arm.animation_data.action_slot = act.slots[0]
    except AttributeError:
        pass
    f0, f1 = act.frame_range
    f = f0 + (f1 - f0) * frac
    bpy.context.scene.frame_set(int(math.floor(f)), subframe=f - math.floor(f))
    return f0, f1
