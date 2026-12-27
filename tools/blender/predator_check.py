"""Skóra drapieżnika w skrajnych pozach: objętość ciała, zapadanie barków i bioder, rozciągnięcie krawędzi we wszystkich klipach.
blender -b plik.blend --factory-startup --python tools/blender/predator_check.py -- [LOD]"""
import bpy, sys, numpy as np
a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; o = bpy.data.objects['body' + (a[0] if a else '0')]; arm = bpy.data.objects['PredatorRig']; me = o.data
n = len(me.vertices); ed = np.empty(len(me.edges) * 2, np.int32); me.edges.foreach_get('vertices', ed); ed = ed.reshape(-1, 2)
# spójne części: ciało to największa wyspa, reszta (ostrza, zęby, pazury) osobno
lab = np.arange(n)
while True:
    m = np.minimum(lab[ed[:, 0]], lab[ed[:, 1]]); new = lab.copy(); np.minimum.at(new, ed[:, 0], m); np.minimum.at(new, ed[:, 1], m); new = new[new]
    if (new == lab).all(): break
    lab = new
body = lab == np.bincount(lab).argmax(); me.calc_loop_triangles(); T = np.empty(len(me.loop_triangles) * 3, np.int32); me.loop_triangles.foreach_get('vertices', T); T = T.reshape(-1, 3); T = T[body[T[:, 0]]]
names = {g.index: g.name for g in o.vertex_groups}; W = {k: np.zeros(n) for k in names.values()}
for v in me.vertices:
    for g in v.groups: W[names[g.group]][v.index] = g.weight
sumw = sum(W.values()); print('bez wag: %d, suma wag poza 1: %d, wierzch. ciała: %d' % ((sumw < .5).sum(), (abs(sumw - 1) > .02).sum(), body.sum()))
def pose():
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); m = e.to_mesh(); c = np.empty(n * 3, np.float32); m.vertices.foreach_get('co', c); e.to_mesh_clear(); return c.reshape(-1, 3).astype(float)
vol = lambda c: np.einsum('ij,ij->', c[T[:, 0]], np.cross(c[T[:, 1]], c[T[:, 2]])) / 6
E = ed[body[ed[:, 0]]]; L = lambda c: np.linalg.norm(c[E[:, 0]] - c[E[:, 1]], axis=1); arm.animation_data_create(); arm.animation_data.action = None
for b in arm.pose.bones: b.matrix_basis.identity()
bpy.context.view_layer.update(); c0 = pose(); v0, l0 = vol(c0), L(c0); J = {}
# strefy stawów: skóra dzielona między sąsiednie kości, odległość od osi stawu nie może spaść
for z, (up, lo) in {'bark': ('Scapula_L', 'UpperArm_L'), 'łokieć': ('UpperArm_L', 'Forearm_L'), 'biodro': ('Hips', 'Thigh_L'), 'kolano': ('Thigh_L', 'Shin_L'), 'pięta': ('Shin_L', 'Hock_L')}.items():
    m = body & (np.minimum(W[up], W[lo]) > .15); h = np.array(arm.pose.bones[lo].head); J[z] = (lo, m, np.linalg.norm(c0[m] - h, axis=1))
print('%-10s %8s %14s %s' % ('klip', 'objętość', 'rozciągn. p99', '  '.join('%s (śr. / 5%%)' % z for z in J))); wv, wz = 1, {z: 1 for z in J}
for act in bpy.data.actions:
    arm.animation_data.action = act
    if act.slots: arm.animation_data.action_slot = act.slots[0]
    s, e = act.frame_range; r = [1, 0, {z: [9, 9] for z in J}]
    for t in np.linspace(s, e, 13):
        bpy.context.scene.frame_set(int(t), subframe=float(t - int(t))); c = pose(); r[0] = min(r[0], vol(c) / v0); r[1] = max(r[1], np.percentile(L(c) / l0, 99))
        for z, (lo, m, d0) in J.items(): q = np.linalg.norm(c[m] - np.array(arm.pose.bones[lo].head), axis=1) / d0; r[2][z] = [min(r[2][z][0], q.mean()), min(r[2][z][1], np.percentile(q, 5))]
    print('%-10s %7.1f%% %13.2fx %s' % (act.name, r[0] * 100, r[1], '  '.join('%4.2f / %4.2f  ' % tuple(r[2][z]) for z in J))); wv = min(wv, r[0])
    for z in J: wz[z] = min(wz[z], r[2][z][0])
print('NAJGORZEJ: objętość %.1f%%, ' % (wv * 100) + ', '.join('%s %.2f' % (z, v) for z, v in wz.items()))
