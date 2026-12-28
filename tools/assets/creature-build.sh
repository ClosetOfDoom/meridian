#!/bin/sh
# Stworzenie od zera: Blender (kształt, mapy, szkielet, klipy) -> GLB -> meshopt. sh tools/assets/creature-build.sh <gatunek> [katalog roboczy] [--reuse]
# Gatunek: tools/blender/species/<gatunek>.py. BLENDER: ścieżka do blender.exe (domyślnie C:/dev/tools/blender-x64/blender.exe). Źródłowy .blend: %LOCALAPPDATA%/meridian-forge3/<gatunek>.blend
set -e
N="$1"; [ -n "$N" ] || { echo "podaj gatunek"; exit 2; }; shift
R="$(cd "$(dirname "$0")/../.." && pwd)"; W="${1:-$(mktemp -d)}"; [ $# -gt 0 ] && shift; B="${BLENDER:-/c/dev/tools/blender-x64/blender.exe}"; D="$LOCALAPPDATA/meridian-forge3"
w(){ command -v cygpath >/dev/null && cygpath -m "$1" || echo "$1"; }
mkdir -p "$W" "$D" "$R/assets/forge/$N"
"$B" -b --factory-startup --python "$(w "$R/tools/blender/creature_build.py")" -- --species "$N" --work "$(w "$W")" --glb "$(w "$W/raw.glb")" --blend "$(w "$D/$N.blend")" "$@"
"$B" -b "$(w "$D/$N.blend")" --factory-startup --python "$(w "$R/tools/blender/creature_check.py")"
node "$(w "$R/tools/assets/asset-optimize.mjs")" "$(w "$W/raw.glb")" "$(w "$R/assets/forge/$N/$N.glb")" --webp 90 --quantize
