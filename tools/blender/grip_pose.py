# Gniazdo miecza i chwyt prawej dłoni bohatera (kości dłoni: Middle1-3, Thumb1-3). Jedno źródło dla renderów, klipów i gry.
# Układ dłoni (kość RightHand): +Y = do palców, +X = strona wnętrza dłoni, -Z = strona kciuka (tędy wychodzi klinga).
import bpy, math, os
from mathutils import Vector, Matrix, Quaternion
import bpy_common as C
P = 'mixamorig:'
TILT = 14.0                                   # odchylenie klingi od poprzecznej osi dłoni w stronę palców
BLADE = Vector((0, math.sin(math.radians(TILT)), -math.cos(math.radians(TILT))))
CENTER = Vector((.0115, .0985, .026))         # środek pięści (początek układu miecza) w układzie kości
CURL = {'Middle1': 56, 'Middle2': 52, 'Middle3': 78}                              # zgięcie wokół osi rękojeści (stopnie)
THUMB = {'Thumb1': ((1, 0, 0), 16), 'Thumb2': ((0, 0, 1), 24), 'Thumb3': ((0, 0, 1), 42)}  # (oś w układzie dłoni, stopnie)

def hero(root):
    objs = C.import_glb(os.path.join(root, 'assets', 'meridian_hero.glb')); arm = [o for o in objs if o.type == 'ARMATURE'][0]; body = [o for o in objs if o.type == 'MESH' and o.vertex_groups][0]
    arm.animation_data_clear()
    for b in arm.pose.bones: b.rotation_mode = 'QUATERNION'; b.matrix_basis = Matrix.Identity(4)
    bpy.context.view_layer.update(); return arm, body
def socket_local():
    """macierz miecza w układzie kości dłoni: Z = klinga, X = szerokość (ostrze w stronę palców), Y = grubość"""
    z = BLADE.normalized(); x = Vector((0, 1, 0)); x = (x-z*x.dot(z)).normalized(); y = z.cross(x)
    m = Matrix((x, y, z)).transposed().to_4x4(); m.translation = CENTER; return m
def socket(arm): return arm.matrix_world @ arm.pose.bones[P+'RightHand'].matrix @ socket_local()
def turn(arm, name, axis_hand, deg, side='Right'):
    """obrót kości palca wokół osi podanej w układzie dłoni"""
    h = arm.pose.bones[P+side+'Hand']; b = arm.pose.bones[P+name]; ax = h.matrix.to_3x3() @ Vector(axis_hand); p = b.head.copy()
    b.matrix = Matrix.Translation(p) @ Matrix.Rotation(math.radians(deg), 4, ax) @ Matrix.Translation(-p) @ b.matrix; bpy.context.view_layer.update()
def close(arm, k=1.):
    ax = BLADE.normalized()
    for n, d in CURL.items(): turn(arm, 'RightHand'+n, ax, d*k)
    for n, (a, d) in THUMB.items(): turn(arm, 'RightHand'+n, a, d*k)
def rot(arm, name, axis, deg):
    b = arm.pose.bones[P+name]; h = b.head.copy(); b.matrix = Matrix.Translation(h) @ Matrix.Rotation(math.radians(deg), 4, axis) @ Matrix.Translation(-h) @ b.matrix; bpy.context.view_layer.update()
def pose_guard(arm):
    """prosta poza prezentacyjna: ramię opuszczone na zewnątrz, klinga w dół i w przód"""
    rot(arm, 'RightArm', 'Y', 14); rot(arm, 'RightArm', 'X', -12); rot(arm, 'RightForeArm', 'X', -22); rot(arm, 'RightHand', 'X', 28); close(arm)
