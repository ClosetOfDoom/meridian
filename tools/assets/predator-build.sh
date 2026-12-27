#!/bin/sh
# Drapieżnik Nemei od zera: Blender (kształt, mapy, szkielet, klipy) -> GLB -> meshopt. sh tools/assets/predator-build.sh [katalog roboczy] [--reuse]
# BLENDER: ścieżka do blender.exe (domyślnie C:/dev/tools/blender-x64/blender.exe). Źródłowy .blend: %LOCALAPPDATA%/meridian-forge3/predator_nemea.blend
set -e
R="$(cd "$(dirname "$0")/../.." && pwd)"; W="${1:-$(mktemp -d)}"; [ $# -gt 0 ] && shift; B="${BLENDER:-/c/dev/tools/blender-x64/blender.exe}"; D="$LOCALAPPDATA/meridian-forge3"
w(){ command -v cygpath >/dev/null && cygpath -m "$1" || echo "$1"; }
mkdir -p "$W" "$D" "$R/assets/forge/predator_nemea"
"$B" -b --factory-startup --python "$(w "$R/tools/blender/predator_build.py")" -- --work "$(w "$W")" --glb "$(w "$W/raw.glb")" --blend "$(w "$D/predator_nemea.blend")" "$@"
"$B" -b "$(w "$D/predator_nemea.blend")" --factory-startup --python "$(w "$R/tools/blender/predator_check.py")"
node "$(w "$R/tools/assets/asset-optimize.mjs")" "$(w "$W/raw.glb")" "$(w "$R/assets/forge/predator_nemea/predator_nemea.glb")" --webp 90 --quantize
