#!/usr/bin/env bash
# WIJ PRÓŻNI (dzika bestia) -> assets/forge/wij/wij.glb     bash tools/assets/bestia/budowa.sh
# Wymaga: Blender 5.x (BLENDER), gltf-transform globalnie. Zrodla posrednie (.blend, mapy PNG): %LOCALAPPDATA%/meridian-forge3/bestia
set -euo pipefail
cd "$(dirname "$0")/../../.."; BL="${BLENDER:-C:/dev/tools/blender-x64/blender.exe}"; W="$(cygpath -m "${FORGE_WORK:-$LOCALAPPDATA/meridian-forge3}/bestia")"; O=assets/forge/wij; mkdir -p "$W" "$O"
"$BL" -b --factory-startup --python tools/assets/bestia/wij.py -- "$W" 2>&1 | grep -E "^(KROK|ZAPIS)|Error|line [0-9]|assert"; node tools/assets/asset-optimize.mjs "$W/wij_raw.glb" "$O/wij.glb" --webp 88
ls -la "$O"
