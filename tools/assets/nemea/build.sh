#!/usr/bin/env bash
# LAS NEMEI: pelna budowa zasobow do assets/forge/nemea_*  (sh tools/assets/nemea/build.sh [atlas] [siatki] [impostory] [meta])
# Zrodla .blend i atlasy PNG trafiaja poza repo: %LOCALAPPDATA%/meridian-forge3/las-nemei. Bez argumentow: wszystkie kroki.
# Wymaga: Blender 5.x (BLENDER), gltf-transform globalnie (sharp), NODE_PATH z playwright, MERIDIAN_CHROME, MERIDIAN_THREE.
set -euo pipefail
cd "$(dirname "$0")/../../.."
BL="${BLENDER:-C:/dev/tools/blender-x64/blender.exe}"; W="${FORGE_WORK:-$LOCALAPPDATA/meridian-forge3/las-nemei}"; W="$(cygpath -m "$W")"; mkdir -p "$W/atlas" "$W/raw"
K=("$@"); [ $# -eq 0 ] && K=(atlas siatki impostory meta)
has(){ local x; for x in "${K[@]}"; do [ "$x" = "$1" ] && return 0; done; return 1; }
bl(){ timeout 1500 "$BL" -b --factory-startup --python "$@" 2>&1 | grep -E "^(KROK|ZAPIS)|Error|Traceback|line [0-9]" || true; }
has atlas && { bl tools/assets/nemea/atlas.py -- --out "$W/atlas"; node tools/assets/nemea/pas.mjs "$W/atlas" "$W/pas" assets/forge/nemea_atlas; } # pas po prawej stronie atlasu: tools/assets/las/nemea_pas_atlas.py (budowa.sh nemea atlas)
if has siatki; then
 bl tools/assets/nemea/drzewa.py -- --out "$W/raw" --blend "$W/las-nemei.blend" --atlas "$W/atlas/nemea_kolor.png"
 for n in nemea_olbrzym nemea_srodkowe nemea_podszyt; do mkdir -p "assets/forge/$n"; node tools/assets/asset-optimize.mjs "$W/raw/${n}_raw.glb" "assets/forge/$n/$n.glb" --keep-attrs --quantize --report "$W/raw/${n}_opt.json" | grep '^LOD'; done
 cp "$W/raw/nemea.json" assets/forge/nemea_atlas/nemea.json
fi
has impostory && node tools/assets/nemea/impostory.cjs assets/forge/nemea_atlas
has meta && node tools/assets/nemea/meta.mjs "$W/raw"
true
