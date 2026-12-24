#!/usr/bin/env bash
# FORGE3: osadnicy (3 sylwetki), stado (dorosly, mlode, przywodca), frachtowiec, gornik, satelita, Duch Slonca.
# bash tools/assets/forge3-build.sh [nazwa ...]      nazwy: npc_nemea npc_sarga npc_velin animal_herd freighter miner satellite sun_spirit (bez argumentow: wszystkie)
# Wymagania jak forge-build.sh. Edytowalne .blend i surowe GLB: FORGE_WORK (domyslnie %LOCALAPPDATA%/meridian-forge3), poza repo.
# SKIP_BLENDER=1: tylko optymalizacja, walidacja i meta z istniejacych <nazwa>_raw.glb.
set -euo pipefail
cd "$(dirname "$0")/../.."
BL="${BLENDER:-C:/dev/tools/blender-x64/blender.exe}"; WORK="${FORGE_WORK:-$LOCALAPPDATA/meridian-forge3}"; mkdir -p "$WORK"
one(){ # nazwa oryginal skrypt "argumenty skryptu" "opcje optymalizacji" "opcje walidacji"
 local n="$1" d="assets/forge/$1"; mkdir -p "$d"
 [ -n "${SKIP_BLENDER:-}" ] || "$BL" -b --factory-startup --python "tools/assets/$3" -- $4 --blend "$WORK/$n.blend" --glb "$WORK/${n}_raw.glb" | grep -E "^(SYLW|ZAPIS|KOSM)|Error|Traceback"
 node tools/assets/asset-optimize.mjs "$WORK/${n}_raw.glb" "$d/$n.glb" $5 --webp 88 --report "$WORK/${n}_opt.json" | grep -v '^prune'
 node tools/assets/asset-validate.cjs "$d/$n.glb" $6 --json > "$WORK/${n}_val.json" || { echo "FAIL walidacja $n"; exit 1; }
 node tools/assets/forge-meta.mjs --name "$n" --orig "$2" --dir "$d" --notes "tools/assets/forge-notes/$n.json" --validate "$WORK/${n}_val.json" --opt "$WORK/${n}_opt.json"
}
for n in ${@:-npc_nemea npc_sarga npc_velin animal_herd freighter miner satellite sun_spirit}; do case $n in
 npc_*) one $n assets/meshy/$n.glb forge_villager.py "--in assets/meshy/$n.glb --kind ${n#npc_}" --quantize "--ref assets/meshy/$n.glb --base body0 --game cast --clips walk,run";;
 animal_herd) g=assets/forge/animal_grazer/animal_grazer.glb; one $n $g forge_herd.py "--in $g" --quantize "--ref $g --base body0 --game cast --clips walk,run,idle";;
 freighter|miner|satellite) one $n assets/cosmos/$n.glb forge_$n.py "" "" "";;
 sun_spirit) one $n assets/forge/sun_spirit/sun_spirit.glb forge_phoenix.py "" --keep-attrs "--view gora";;
 *) echo "nieznany model $n"; exit 2;; esac; done
