# LOD1 rekwizytow planet (assets/p_*.glb, 4000 trojkatow kazdy) do rysowania poza 430 j. od bohatera (motion/prop-lod.js).
# blender -b --factory-startup --python tools/assets/prop_lod.py -- <repo> <katalog wyjsciowy> (bez meshopt: 20-45 KB kazdy, UV do tekstury LOD0).
import bpy,bmesh,sys,os
repo,out=sys.argv[sys.argv.index('--')+1:][:2]
os.makedirs(out,exist_ok=True)
for n,tris in dict(tree=900,boulder=420,mushroom=520,crystal=420,pillar=460).items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=os.path.join(repo,'assets','p_%s.glb'%n))
    o=[x for x in bpy.data.objects if x.type=='MESH'][0]
    bm=bmesh.new();bm.from_mesh(o.data)
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4)   # szwy UV zostaja w petlach, ale nie blokuja upraszczania
    bm.to_mesh(o.data);bm.free()
    d=o.modifiers.new('d','DECIMATE');d.ratio=tris/len(o.data.polygons);d.use_collapse_triangulate=True
    for m in o.data.materials: m.node_tree.nodes.clear()    # tekstury bierze z LOD0
    bpy.ops.object.select_all(action='DESELECT');o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(out,n+'.glb'),use_selection=True,export_apply=True,export_tangents=False,export_normals=True)
    print('LOD',n,tris)
