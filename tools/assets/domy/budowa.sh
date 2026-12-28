#!/usr/bin/env bash
# BUDOWNICTWO OSAD -> assets/forge/osady/{nemea,sarga,velin}.glb + _kolor.webp + _nm.webp     (sh tools/assets/domy/budowa.sh [nemea,sarga,velin])
# Wymaga: Blender 5.x (BLENDER), python z numpy i Pillow, gltf-transform globalnie. Zrodla posrednie: %LOCALAPPDATA%/meridian-forge3/osady
set -euo pipefail
cd "$(dirname "$0")/../../.."; KTO="${1:-nemea,sarga,velin}"; BL="${BLENDER:-C:/dev/tools/blender-x64/blender.exe}"; W="$(cygpath -m "${FORGE_WORK:-$LOCALAPPDATA/meridian-forge3}/osady")"; O=assets/forge/osady; mkdir -p "$W" "$O"
python tools/assets/domy/domy_tex.py "$W"
"$BL" -b --factory-startup --python tools/assets/domy/domy.py -- "$W" "$KTO" 2>&1 | grep -E "^(KROK|ZAPIS)|Error|line [0-9]"
for n in ${KTO//,/ }; do node tools/assets/asset-optimize.mjs "$W/${n}_raw.glb" "$O/$n.glb" --keep-attrs --quantize --report "$W/${n}_opt.json" | grep '^LOD' || true; cp "$W/${n}_kolor.webp" "$W/${n}_nm.webp" "$O/"; done
