#!/bin/sh
# Najeźdźca Dominium: Blender (skóra, pancerz, mapy, szkielet, klipy) -> GLB -> meshopt. sh tools/assets/trooper-build.sh <zbir|brutal> [katalog roboczy]
# Opis budowy: tools/blender/trooper_build.py. BLENDER: ścieżka do blender.exe. Źródłowy .blend: %LOCALAPPDATA%/meridian-forge3/<mob_raider|mob_brute>.blend
set -e
N="$1"; [ -n "$N" ] || { echo "podaj forme: zbir, brutal"; exit 2; }
case "$N" in zbir) M=mob_raider;; brutal) M=mob_brute;; *) exit 2;; esac
R="$(cd "$(dirname "$0")/../.." && pwd)"; W="${2:-$(mktemp -d)}"; B="${BLENDER:-/c/dev/tools/blender-x64/blender.exe}"; D="$LOCALAPPDATA/meridian-forge3"
w(){ command -v cygpath >/dev/null && cygpath -m "$1" || echo "$1"; }
mkdir -p "$W" "$D" "$R/assets/forge/$M"
"$B" -b --factory-startup --python-exit-code 1 --python "$(w "$R/tools/blender/trooper_build.py")" -- --forma "$N" --work "$(w "$W")" --glb "$(w "$W/raw.glb")" --blend "$(w "$D/$M.blend")"
node "$(w "$R/tools/assets/asset-optimize.mjs")" "$(w "$W/raw.glb")" "$(w "$R/assets/forge/$M/$M.glb")" --webp 90 --quantize
