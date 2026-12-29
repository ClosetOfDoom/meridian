#!/usr/bin/env bash
# CIAŁA BOSSÓW -> assets/forge/bossy/{apep,fenrir}_cialo.glb     (sh tools/assets/bossy/budowa.sh [apep,fenrir])
# Wymaga: Blender 5.x (BLENDER), gltf-transform globalnie. Zrodla posrednie (.blend, mapy PNG): %LOCALAPPDATA%/meridian-forge3/bossy
set -euo pipefail
cd "$(dirname "$0")/../../.."; KTO="${1:-apep,fenrir}"; BL="${BLENDER:-C:/dev/tools/blender-x64/blender.exe}"; W="$(cygpath -m "${FORGE_WORK:-$LOCALAPPDATA/meridian-forge3}/bossy")"; O=assets/forge/bossy; mkdir -p "$W" "$O"
for n in ${KTO//,/ }; do "$BL" -b --factory-startup --python "tools/assets/bossy/$n.py" -- "$W" 2>&1 | grep -E "^(KROK|ZAPIS)|Error|line [0-9]"; node tools/assets/asset-optimize.mjs "$W/${n}_cialo_raw.glb" "$O/${n}_cialo.glb" --webp 88; done
ls -la "$O"
