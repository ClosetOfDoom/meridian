# Film klipu na modelu bohatera, tempo 1 albo 0.25: blender -b --factory-startup --python tools/blender/render_animation.py -- --in model.glb --clips klipy.glb --only ML_Run --video bieg.mp4 [--tempo 0.25] [--az 90]
import sys, os
if '--video' not in sys.argv: sys.exit('podaj --video plik.mp4')
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'preview_actions.py'); exec(compile(open(p, encoding='utf8').read(), p, 'exec'))
