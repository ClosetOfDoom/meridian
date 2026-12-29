#!/usr/bin/env bash
# LASY BIOMOW: budowa zasobow planety do assets/forge/las_<biom>  (sh tools/assets/las/budowa.sh zielona [atlas] [siatki] [impostory])
# Zrodla .blend i PNG poza repo: %LOCALAPPDATA%/meridian-forge3/las-<biom>. Wymaga: Blender 5.x (BLENDER), gltf-transform globalnie (sharp), NODE_PATH z playwright, MERIDIAN_CHROME, MERIDIAN_THREE.
set -euo pipefail
cd "$(dirname "$0")/../../.."; B="$1"; shift
BL="${BLENDER:-C:/dev/tools/blender-x64/blender.exe}"; W="$(cygpath -m "${FORGE_WORK:-$LOCALAPPDATA/meridian-forge3}/las-$B")"; mkdir -p "$W/atlas" "$W/raw"; O="assets/forge/las_$B"; mkdir -p "$O"
K=("$@"); [ $# -eq 0 ] && K=(atlas siatki impostory)
has(){ local x; for x in "${K[@]}"; do [ "$x" = "$1" ] && return 0; done; return 1; }
bl(){ timeout 1500 "$BL" -b --factory-startup --python "$@" 2>&1 | grep -E "^(KROK|ZAPIS)|Error|Traceback|line [0-9]" || true; }
AT="$W/atlas/${B}_kolor.png"
if [ "$B" = nemea ]; then # stary atlas i stare gatunki: tools/assets/nemea/build.sh; tu tylko pas po prawej stronie atlasu, gatunki bagienne i miejsca
 N="$(cygpath -m "${FORGE_WORK:-$LOCALAPPDATA/meridian-forge3}/las-nemei")"; AT=assets/forge/nemea_atlas/nemea_kolor.webp
 if has atlas; then bl tools/assets/las/nemea_pas_atlas.py -- --out "$N/pas"; node tools/assets/nemea/pas.mjs "$N/atlas" "$N/pas" assets/forge/nemea_atlas; fi
elif has atlas; then bl "tools/assets/las/${B}_atlas.py" -- --out "$W/atlas" --tylko "${TYLKO:-}"; node tools/assets/las/tekstury.mjs "$W/atlas" "$O" "$B"; fi
export PYTHONDONTWRITEBYTECODE=1
if has siatki; then
 bl "tools/assets/las/${B}_rosliny.py" -- --out "$W/raw" --blend "$W/las-$B.blend" --atlas "$AT"
 for f in "$W"/raw/*_raw.glb; do n="$(basename "$f" _raw.glb)"; node tools/assets/asset-optimize.mjs "$f" "$O/$n.glb" --keep-attrs --quantize --report "$W/raw/${n}_opt.json" | grep '^LOD' || true; done
 cp "$W/raw/$B.json" "$O/$B.json"
fi
if has impostory; then if [ "$B" = nemea ]; then node tools/assets/nemea/impostory.cjs assets/forge/nemea_atlas; else node tools/assets/las/impostory.cjs "$B"; fi; fi
