#!/usr/bin/env bash
# FORGE2: budowa drzew proceduralnych do assets/forge/tree_<gatunek>/ (atlas numpy -> Blender -> glTF Transform -> walidacja -> podglady -> meta).
# sh tools/assets/flora-build.sh [ancient] [canopy] ...   (bez argumentow: wszystkie gatunki z listy SPECIES)
# Wymaga: python z numpy i Pillow, BLENDER (domyslnie C:/dev/tools/blender-x64/blender.exe), gltf-transform 4.5.1 globalnie (sharp),
# NODE_PATH z playwright, MERIDIAN_CHROME, MERIDIAN_THREE albo test/compat/node_modules. Pliki robocze: FORGE_WORK (domyslnie %TEMP%/forge-work).
set -euo pipefail
cd "$(dirname "$0")/../.."
BL="${BLENDER:-C:/dev/tools/blender-x64/blender.exe}"
WORK="${FORGE_WORK:-${TEMP:-/tmp}/forge-work}"; mkdir -p "$WORK"
export FORGE_TMP="$WORK/tiles"
SPECIES=(ancient canopy desert ice)
declare -A REF=([ancient]=assets/meshy/tree_jungle.glb [canopy]=assets/meshy/tree_broad.glb [desert]=assets/meshy/tree_desert.glb [ice]=assets/meshy/tree_ice.glb)
blender(){ timeout 1200 "$BL" -b --factory-startup --python "$@" 2>&1 | grep -E "^(KROK|ZAPIS|ARKUSZ)|Error:.*(Traceback|line)|Traceback" | grep -v "Shadow buffer" || true; }

build(){
 local sp="$1" n="tree_$1" d="assets/forge/tree_$1"
 [ -f "tools/assets/forge-notes/$n.json" ] || { echo "brak tools/assets/forge-notes/$n.json"; return 1; }
 mkdir -p "$d"
 echo "== $n: atlas"
 python tools/assets/flora_tex.py --species "$sp" --out "$WORK/${n}_atlas.png"
 echo "== $n: Blender"
 blender tools/assets/forge_flora.py -- --species "$sp" --atlas "$WORK/${n}_atlas.png" --blend "$d/$n.blend" --out "$WORK/$n"
 [ -s "$WORK/${n}_lod0_raw.glb" ] || { echo "brak eksportu $n"; return 1; }
 echo "== $n: optymalizacja (meshopt bez kwantyzacji: sciezka cast.js; LOD1/2 z tekstura 256, gra bierze atlas z LOD0)"
 local outs=()
 for i in 0 1 2; do
  local o="$d/$n$([ $i = 0 ] || echo _lod$i).glb" t
  t=$([ $i = 0 ] && echo "--webp 88" || echo "--webp 80 --tex 256")
  node tools/assets/asset-optimize.mjs "$WORK/${n}_lod${i}_raw.glb" "$o" $t --alpha-mask 0.5 --report "$WORK/${n}_opt$i.json" | grep '^LOD'
  outs+=("$o")
 done
 node -e "const f=require('fs'),r=[0,1,2].map(i=>JSON.parse(f.readFileSync(process.argv[1]+'_opt'+i+'.json')));const o=r[0];o.poziomy=r.map((x,i)=>({...x.poziomy[0],lod:i,zrodlo:x.zrodlo,zrodloTrojkaty:x.zrodloTrojkaty}));f.writeFileSync(process.argv[1]+'_opt.json',JSON.stringify(o,null,1))" "$WORK/$n"
 echo "== $n: walidacja three r160 (--game tree)"
 node tools/assets/asset-validate.cjs "${outs[@]}" --game tree --json > "$WORK/${n}_val.json" || true
 node -e "const r=JSON.parse(require('fs').readFileSync(process.argv[1]));for(const v of r){console.log((v.ok?'PASS ':'FAIL ')+v.info.plik.split('/').pop()+' '+v.info.trojkaty+' tri; '+v.checks.filter(c=>!c.ok).map(c=>c.name+' '+JSON.stringify(c.info)).join('; '))}if(r.some(v=>!v.ok))process.exitCode=1" "$WORK/${n}_val.json"
 echo "== $n: podglady"
 blender tools/assets/flora_preview.py -- --in "$WORK/${n}_lod0_raw.glb" --size 360 --out "$d/preview.jpg"
 blender tools/assets/lod_preview.py -- --in "$WORK/${n}_lod0_raw.glb" "$WORK/${n}_lod1_raw.glb" "$WORK/${n}_lod2_raw.glb" --out "$d/lod.jpg" --size 300
 python -c "import sys;from PIL import Image;a=Image.open(sys.argv[1]);b=Image.new('RGBA',a.size,(150,140,160,255));b.alpha_composite(a);b.convert('RGB').resize((512,512)).save(sys.argv[2],quality=85)" "$WORK/${n}_atlas.png" "$d/atlas.jpg"
 cp "$WORK/${n}_stats.json" "$d/stats.json"
 node tools/assets/forge-meta.mjs --name "$n" --orig "${REF[$sp]}" --dir "$d" --notes "tools/assets/forge-notes/$n.json" --validate "$WORK/${n}_val.json" --opt "$WORK/${n}_opt.json"
}
ARGS=("$@"); [ $# -eq 0 ] && ARGS=("${SPECIES[@]}")
for s in "${ARGS[@]}"; do build "$s"; done
echo "== gotowe"
