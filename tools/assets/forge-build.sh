#!/usr/bin/env bash
# FORGE: odtworzenie poprawionych modeli w assets/forge/<nazwa>/ z oryginalow (Blender -b -> glTF Transform -> walidacja three r160 -> podglady).
# sh tools/assets/forge-build.sh [animal_grazer] [tree_broad] [b_orion]      (bez argumentow: wszystkie)
# Wymaga: BLENDER (domyslnie C:/dev/tools/blender-x64/blender.exe), gltf-transform 4.5.1 globalnie, NODE_PATH z playwright,
# MERIDIAN_CHROME, test/compat/node_modules (three r160). Pliki robocze: FORGE_WORK (domyslnie %TEMP%/forge-work), nie w repo.
set -euo pipefail
cd "$(dirname "$0")/../.."
BL="${BLENDER:-C:/dev/tools/blender-x64/blender.exe}"
WORK="${FORGE_WORK:-${TEMP:-/tmp}/forge-work}"; mkdir -p "$WORK"
export FORGE_TMP="$WORK/tiles"
blender(){ timeout 1200 "$BL" -b --factory-startup --python "$@" 2>&1 | grep -E "^(SZWY|WAGI|KROK|STOPY|SCIANY|KEPKI|NAWIN|NORMALNE|AO|MAPA|ARKUSZ|ZAPIS)|Error|Traceback" || true; }

build(){ # nazwa oryginal skrypt opcje_optymalizacji tryb_gry klip_podgladu
 local n="$1" orig="$2" script="$3" opt="$4" game="$5" clip="${6:-}" d="assets/forge/$1"
 mkdir -p "$d"
 echo "== $n: Blender ($script)"
 blender "tools/assets/$script" -- --in "$orig" --blend "$d/$n.blend" --glb "$WORK/${n}_raw.glb"
 [ -s "$WORK/${n}_raw.glb" ] || { echo "brak eksportu $n"; exit 1; }
 echo "== $n: optymalizacja"
 node tools/assets/asset-optimize.mjs "$WORK/${n}_raw.glb" "$d/$n.glb" $opt --report "$WORK/${n}_opt.json" | grep -v '^prune'
 node tools/assets/asset-optimize.mjs "$WORK/${n}_raw.glb" "$WORK/${n}_plain.glb" $opt --no-meshopt | grep -v '^prune' >/dev/null
 echo "== $n: walidacja three r160"
 local gm=""; [ "$game" != "std" ] && gm="--game $game"
 local clips=""; [ -n "$clip" ] && clips="--clips $clip"
 local outs; outs=$(node -e "for(const p of JSON.parse(require('fs').readFileSync(process.argv[1])).poziomy)console.log(process.argv[2]+'/'+p.plik)" "$WORK/${n}_opt.json" "$d")
 node tools/assets/asset-validate.cjs $outs --ref "$orig" $gm $clips --json > "$WORK/${n}_val.json" || true
 node -e "const r=JSON.parse(require('fs').readFileSync(process.argv[1]));for(const v of r){console.log((v.ok?'PASS ':'FAIL ')+v.info.plik.split('/').pop()+' '+v.info.trojkaty+' tri; '+v.checks.filter(c=>!c.ok).map(c=>c.name+' '+JSON.stringify(c.info)).join('; '))}if(r.some(v=>!v.ok))process.exitCode=1" "$WORK/${n}_val.json"
 echo "== $n: podglady"
 local lab="przed po"
 blender tools/assets/asset_preview.py -- --in "$orig" "$WORK/${n}_raw.glb" --labels $lab --views przod34 bok gra --wire --size 300 --out "$d/preview.jpg"
 local lods=("$WORK/${n}_plain.glb"); for f in "$WORK/${n}"_plain_lod*.glb; do [ -e "$f" ] && lods+=("$f"); done   # robocze LOD-y bez meshopt (Blender nie czyta EXT_meshopt_compression)
 [ ${#lods[@]} -gt 1 ] && blender tools/assets/lod_preview.py -- --in "${lods[@]}" --out "$d/lod.jpg" --size 300
 local gc=""; [ -n "$clip" ] && gc="--clip ${clip%%,*} --t 0.3"
 node tools/assets/forge-meta.mjs --name "$n" --orig "$orig" --dir "$d" --notes "tools/assets/forge-notes/$n.json" --validate "$WORK/${n}_val.json" --opt "$WORK/${n}_opt.json"
 node tools/assets/game-preview.cjs --out "$d/game.jpg" --mode "$( [ "$game" = tree ] && echo tree || ([ "$game" = cast ] && echo cast || echo std))" "$orig" "$d/$n.glb" --labels "przed (gra),po (gra)" $gc
}

want(){ [ $# -eq 0 ] && return 0; for a in "${ARGS[@]}"; do [ "$a" = "$1" ] && return 0; done; return 1; }
ARGS=("$@"); all=$([ $# -eq 0 ] && echo 1 || echo 0)
sel(){ [ "$all" = 1 ] || want "$1"; }

if sel animal_grazer; then
 build animal_grazer assets/meshy/animal_grazer.glb forge_grazer.py "--quantize --webp 88 --lod 0.5:0.01 --lod-tex 512" cast walk,run,idle
 for c in walk run; do blender tools/assets/animation_preview.py -- --in "$WORK/animal_grazer_raw.glb" --clip $c --frames 8 --views bok przod --size 200 --out "assets/forge/animal_grazer/anim_$c.jpg"; done
 node tools/assets/game-preview.cjs --out assets/forge/animal_grazer/game_run.jpg --mode cast assets/meshy/animal_grazer.glb assets/forge/animal_grazer/animal_grazer.glb --labels "przed (statyczny),po (run)" --clip run --t 0.2
fi
if sel tree_broad; then
 build tree_broad assets/meshy/tree_broad.glb forge_tree.py "--webp 88 --lod 0.75:0.01 --lod-tex 512" tree
fi
if sel b_orion; then
 build b_orion assets/living/b_orion.glb forge_orion.py "--quantize --webp 88 --lod 0.5:0.005,0.2:0.02 --lod-tex 512,512" std Rest,Greet,Speak
fi
echo "== gotowe"
