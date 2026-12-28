#!/bin/sh
# Strumieniec (wąż wodny) od zera: Blender (kształt, mapy, szkielet, klipy) -> GLB -> meshopt. sh tools/assets/serpent-build.sh [katalog roboczy]
# Opis budowy: tools/blender/serpent_build.py. BLENDER: ścieżka do blender.exe. Źródłowy .blend: %LOCALAPPDATA%/meridian-forge3/strumieniec.blend
set -e
R="$(cd "$(dirname "$0")/../.." && pwd)"; W="${1:-$(mktemp -d)}"; B="${BLENDER:-/c/dev/tools/blender-x64/blender.exe}"; D="$LOCALAPPDATA/meridian-forge3"
w(){ command -v cygpath >/dev/null && cygpath -m "$1" || echo "$1"; }
mkdir -p "$W" "$D" "$R/assets/forge/strumieniec"
"$B" -b --factory-startup --python "$(w "$R/tools/blender/serpent_build.py")" -- --work "$(w "$W")" --glb "$(w "$W/raw.glb")" --blend "$(w "$D/strumieniec.blend")"
node "$(w "$R/tools/assets/asset-optimize.mjs")" "$(w "$W/raw.glb")" "$(w "$R/assets/forge/strumieniec/strumieniec.glb")" --webp 90 --quantize
