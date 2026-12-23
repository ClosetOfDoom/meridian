# Testy kompatybilności bibliotek z three r160

Izolowane od gry: osobny `package.json` (wersje przypięte), `node_modules` poza gitem, żaden plik gry nie importuje tych bibliotek.

```
cd test/compat && npm ci --legacy-peer-deps      # --legacy-peer-deps: three.quarks 0.18 deklaruje three >= 0.182
node test/serve.mjs <repo> 4173                  # z katalogu repo
node test/compat/run.cjs           # Chromium z Playwright (GPU, gdy dostępne)
node test/compat/run.cjs --soft    # wymuszony SwiftShader
node test/compat/run.cjs --gpu     # Chrome z systemu
```

Testy: three.quarks 0.12.1 i 0.18.0 (cząstki, render), rapier3d-compat (200 kul, raycast), three-mesh-bvh (1500 promieni, zgodność z Raycasterem),
GLB z Blendera (szkielet, animacja), GLB po `gltf-transform optimize --compress meshopt`, koder meshoptimizer z dekoderem three r160, KTX2/Basis (UASTC+zstd, ETC1S).

Zasoby: `assets/test-anim*.glb` wyeksportowane z Blendera 5.2 przez Blender MCP; `assets/sample_*.ktx2` z repozytorium three.js (tag r160, examples/textures/compressed).
