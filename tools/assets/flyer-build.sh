#!/bin/sh
# Latacz od zera: Blender (kształt, mapy, szkielet skrzydeł, klipy) -> GLB -> meshopt. sh tools/assets/flyer-build.sh <las|pustynia|lod> [katalog roboczy]
# Opis budowy: tools/blender/flyer_build.py. BLENDER: ścieżka do blender.exe. Źródłowy .blend: %LOCALAPPDATA%/meridian-forge3/flyer_<forma>.blend
set -e
N="$1"; [ -n "$N" ] || { echo "podaj forme: las, pustynia, lod"; exit 2; }
R="$(cd "$(dirname "$0")/../.." && pwd)"; W="${2:-$(mktemp -d)}"; B="${BLENDER:-/c/dev/tools/blender-x64/blender.exe}"; D="$LOCALAPPDATA/meridian-forge3"
w(){ command -v cygpath >/dev/null && cygpath -m "$1" || echo "$1"; }
mkdir -p "$W" "$D" "$R/assets/forge/flyer_$N"
"$B" -b --factory-startup --python "$(w "$R/tools/blender/flyer_build.py")" -- --forma "$N" --work "$(w "$W")" --glb "$(w "$W/raw.glb")" --blend "$(w "$D/flyer_$N.blend")"
node "$(w "$R/tools/assets/asset-optimize.mjs")" "$(w "$W/raw.glb")" "$(w "$R/assets/forge/flyer_$N/flyer_$N.glb")" --webp 90 --quantize
