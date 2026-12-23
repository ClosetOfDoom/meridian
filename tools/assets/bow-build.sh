#!/usr/bin/env bash
# FORGE2: Luk Gwiezdny -> assets/forge/stellar_bow/ (Blender -b -> glTF Transform -> walidacja three r160 -> podglady -> meta).
# sh tools/assets/bow-build.sh   (zmienne jak forge-build.sh: BLENDER, FORGE_WORK, NODE_PATH, MERIDIAN_CHROME)
set -euo pipefail
cd "$(dirname "$0")/../.."
BL="${BLENDER:-C:/dev/tools/blender-x64/blender.exe}"
WORK="${FORGE_WORK:-${TEMP:-/tmp}/forge-work}"; mkdir -p "$WORK"
blender(){ timeout 1200 "$BL" -b --factory-startup --python "$@" 2>&1 | grep -E "^(KROK|ARKUSZ|ZAPIS)|Error|Traceback" || true; }
n=stellar_bow; d=assets/forge/$n; mkdir -p "$d"
echo "== $n: Blender"
blender tools/assets/forge_bow.py -- --blend "$d/$n.blend" --glb "$WORK/${n}_raw.glb"
[ -s "$WORK/${n}_raw.glb" ] || { echo "brak eksportu"; exit 1; }
echo "== $n: optymalizacja (meshopt z kwantyzacja; LOD1 50%)"
node tools/assets/asset-optimize.mjs "$WORK/${n}_raw.glb" "$d/$n.glb" --quantize --lod 0.5:0.01 --report "$WORK/${n}_opt.json" | grep -v '^prune'
echo "== $n: walidacja three r160"
outs=$(node -e "for(const p of JSON.parse(require('fs').readFileSync(process.argv[1])).poziomy)console.log(process.argv[2]+'/'+p.plik)" "$WORK/${n}_opt.json" "$d")
node tools/assets/asset-validate.cjs $outs --clips Rest,Draw,Release --json > "$WORK/${n}_val.json" || true
node -e "const r=JSON.parse(require('fs').readFileSync(process.argv[1]));for(const v of r){console.log((v.ok?'PASS ':'FAIL ')+v.info.plik.split('/').pop()+' '+v.info.trojkaty+' tri; '+v.checks.filter(c=>!c.ok).map(c=>c.name+' '+JSON.stringify(c.info)).join('; '))}if(r.some(v=>!v.ok))process.exitCode=1" "$WORK/${n}_val.json"
echo "== $n: podglady"
blender tools/assets/asset_preview.py -- --in "$WORK/${n}_raw.glb" --labels "luk gwiezdny" --views przod34 bok przod --wire --size 360 --out "$d/preview.jpg"
blender tools/assets/animation_preview.py -- --in "$WORK/${n}_raw.glb" --clip Draw --frames 4 --views bok --size 260 --out "$d/anim_draw.jpg"
node tools/assets/forge-meta.mjs --name "$n" --orig "$d/$n.glb" --dir "$d" --notes "tools/assets/forge-notes/$n.json" --validate "$WORK/${n}_val.json" --opt "$WORK/${n}_opt.json"
echo "== gotowe"
