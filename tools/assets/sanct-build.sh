#!/bin/sh
# Sanktuarium: Blender -> GLB + tekstury webp w assets/forge/sanct_<id>/ (bez platnych uslug).
#   BLENDER=C:/dev/tools/blender-x64/blender.exe sh tools/assets/sanct-build.sh orion KATALOG_ROBOCZY [opcje skryptu Blendera, np. --spp 256 --tex]
# Skrypt Blendera: tools/assets/forge_sanct_<id>.py, uklad: motion/sanctuaries/<id>.js. Katalog roboczy poza repo.
set -e
ID=$1; W=$2; shift 2
cd "$(dirname "$0")/../.."
"${BLENDER:-blender}" -b --factory-startup --python-exit-code 3 --python tools/assets/forge_sanct_$ID.py -- "$W" "$@"
O=assets/forge/sanct_$ID; mkdir -p $O
for f in "" _lod1 _lod2 _mech; do node tools/assets/asset-optimize.mjs "$W/sanct_$ID$f.glb" $O/sanct_$ID$f.glb --quantize --keep-attrs; done
node tools/assets/sanct-tex.mjs "$W" $O
du -k $O/*
