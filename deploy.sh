#!/bin/sh
# Deploy MERIDIAN na Netlify (token poza repo: $HOME/nl/.ntoken). ID strony w .siteid
cd "$(dirname "$0")"
T=$(cat "$HOME/nl/.ntoken") || exit 1
if [ ! -f .siteid ]; then
  curl -s -X POST -H "Authorization: Bearer $T" -H "Content-Type: application/json" -d '{"name":"meridian-lamacz-swiatow"}' https://api.netlify.com/api/v1/sites | python3 -c "import json,sys;d=json.load(sys.stdin);print(d.get('id',''));sys.stderr.write(str(d.get('ssl_url') or d)[:200]+'\n')" > .siteid
fi
S=$(cat .siteid); [ -n "$S" ] || { rm -f .siteid; echo "brak site id"; exit 1; }
rm -f /tmp/mer-deploy.zip && zip -qr /tmp/mer-deploy.zip index.html mus.js assets/music game.js free.js atlas.js sectors.js motion assets/meshy assets/skyjunk.glb assets/leviathan.glb assets/p_crystal.glb assets/p_orb.glb assets/p_mushroom.glb assets/p_pillar.glb assets/p_tree.glb assets/p_boulder.glb assets/meridian.glb assets/apep_head.glb assets/fenrir_head.glb assets/b_*.glb assets/meridian_atk.glb intro.js dialogues.js touch.js assets/intro assets/voice assets/cosmos assets/living -x "*.rej" "*.orig" "*.tmp"
curl -s -H "Authorization: Bearer $T" -H "Content-Type: application/zip" --data-binary @/tmp/mer-deploy.zip "https://api.netlify.com/api/v1/sites/$S/deploys" | python3 -c "import json,sys;d=json.load(sys.stdin);print('deploy',d.get('id'),d.get('state'),d.get('ssl_url'))"
