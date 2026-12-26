# Arkusz klatek klipu w Blenderze (Workbench): wiersz = widok, kolumna = klatka. Kreska na górze: klatka trafienia.
import bpy, math, os, tempfile
import numpy as np
from mathutils import Vector
VIEWS = {'przod': (0, 5), 'bok': (-90, 5), 'tyl': (180, 12), 'gora': (180, 88), 'gra': (170, 18), 'q34': (-40, 12)}
class Sheet:
    def __init__(s, sc, body, sword, views, px=300):
        s.sc, s.views, s.px, s.rows = sc, views, px, {v: [] for v in views}; s.tmp = tempfile.mkdtemp(prefix='miecz')
        sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'TEXTURE'; sh.show_cavity = True; sh.show_shadows = True; sc.display.render_aa = 'FXAA'; sc.view_settings.view_transform = 'Standard'
        if not sc.world: sc.world = bpy.data.worlds.new('W')
        sh.background_type = 'VIEWPORT'; sh.background_color = (.30, .32, .36)
        sc.render.resolution_x = px; sc.render.resolution_y = px; sc.render.image_settings.file_format = 'PNG'
        m = bpy.data.materials.new('p'); m.diffuse_color = (.2, .21, .23, 1); me = bpy.data.meshes.new('p'); me.from_pydata([(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [], [(0, 1, 2, 3)]); me.materials.append(m); s.floor = bpy.data.objects.new('p', me); sc.collection.objects.link(s.floor)
        g = bpy.data.materials.new('klinga'); g.diffuse_color = (1, .62, .12, 1); sword.data.materials.clear(); sword.data.materials.append(g)
        s.cam = bpy.data.objects.new('K', bpy.data.cameras.new('K')); sc.collection.objects.link(s.cam); sc.camera = s.cam; s.cam.data.lens = 60; s.cam.data.clip_end = 100
    def shot(s, t, hit=0):
        for v in s.views:
            az, el = (math.radians(x) for x in VIEWS[v]); d = 2.75/(2*math.tan(s.cam.data.angle/2)); tg = Vector((0, -.12, 1.08)); q = Vector((math.sin(az)*math.cos(el), -math.cos(az)*math.cos(el), math.sin(el))); s.cam.location = tg+q*d; s.cam.rotation_euler = (-q).to_track_quat('-Z', 'Y').to_euler()
            p = os.path.join(s.tmp, 'k.png'); s.sc.render.filepath = p; bpy.ops.render.render(write_still=True); i = bpy.data.images.load(p); w, h = i.size; a = np.empty(w*h*4, np.float32); i.pixels.foreach_get(a); bpy.data.images.remove(i); a = a.reshape(h, w, 4)
            if hit and abs(t-hit) < .012: a[-6:, :] = (1, .7, .1, 1)
            s.rows[v].append(a)
    def save(s, path, cols=7):
        L = []; n = len(s.rows[s.views[0]])
        for k in range(0, n, cols):
            for v in s.views:
                r = s.rows[v][k:k+cols]; r = r+[np.zeros_like(r[0])]*(cols-len(r) if n > cols else 0); L.append(np.hstack(r))
        S = np.vstack(L[::-1]); im = bpy.data.images.new('S', S.shape[1], S.shape[0]); im.pixels.foreach_set(S.astype(np.float32).ravel()); im.filepath_raw = os.path.abspath(path); im.file_format = 'JPEG'; im.save(); bpy.data.images.remove(im); s.rows = {v: [] for v in s.views}; print('ARKUSZ', path)
