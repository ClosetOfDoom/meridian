// Generowanie modeli Meshy dla MERIDIAN (Node 18+, bez Pythona). Klucz: .meshykey (poza gitem).
// node tools/meshy_gen.mjs [nazwa ...]
// Stan zadan w _archiwum/meshy-gen/state.json: ponowne uruchomienie wznawia i nie zleca drugi raz tego samego (kredyty).
// Surowe GLB trafiaja do _archiwum/meshy-gen/, do gry trafiaja dopiero po obrobce (tools/meshy_pack.mjs).
import fs from 'node:fs';import path from 'node:path';
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/,'$1')),'..');
const K=fs.readFileSync(path.join(ROOT,'.meshykey'),'utf8').trim();
const OUT=path.join(ROOT,'_archiwum','meshy-gen');fs.mkdirSync(OUT,{recursive:true});
const SF=path.join(OUT,'state.json');const st=fs.existsSync(SF)?JSON.parse(fs.readFileSync(SF,'utf8')):{};
const save=()=>fs.writeFileSync(SF,JSON.stringify(st,null,1));
const API='https://api.meshy.ai/openapi';
async function call(url,body){
 for(let a=0;a<4;a++){
  const r=await fetch(API+url,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+K,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
  const t=await r.text();if(r.ok)return JSON.parse(t);
  // POST nie jest powtarzany: blad zlecenia nie moze zlecic drugiego (platnego) zadania
  if(body||r.status<500)throw Error(r.status+' '+url+' '+t.slice(0,300));
  await new Promise(s=>setTimeout(s,5000))
 }
 throw Error('GET '+url)
}
const wait=async(url)=>{for(;;){const t=await call(url);if(['SUCCEEDED','FAILED','CANCELED','EXPIRED'].includes(t.status))return t;await new Promise(s=>setTimeout(s,8000))}};
const log=(...a)=>console.log(new Date().toISOString().slice(11,19),...a);

// Styl: jak bohater (pol-realistyczny komiksowy superbohater, malowane tekstury, zlote akcenty), kolory planet.
const CHAR=', full body game character, stylized comic book superhero art style, hand painted textures, clean readable silhouette, heroic proportions, T-pose, arms straight out, single character, no base, no background';
const OBJ=', stylized comic book game asset, hand painted textures, bold readable silhouette, single isolated object, no base, no background';
export const M={
 npc_nemea:{rig:true,poly:9000,p:'Jungle tribe villager of a tropical alien world, green and teal woven cloth tunic, carved wooden jewelry, leaf shoulder wraps, warm brown skin, gold sun amulet'+CHAR},
 npc_sarga:{rig:true,poly:9000,p:'Desert civilization villager of a sand world, flowing sand-colored robes with ochre and red trim, head wrap scarf, bronze bracers, gold sun amulet'+CHAR},
 npc_velin:{rig:true,poly:9000,p:'Ice land villager of a frozen world, thick white and pale blue fur parka, silver embroidery, fur boots, frost crystal pendant'+CHAR},
 npc_guard:{rig:true,poly:10000,p:'Settlement guardian warrior, ornate bronze and gold armor with sun emblem, short cape, spear on back, proud stance'+CHAR},
 mob_raider:{rig:true,poly:9000,p:'Hostile alien raider marauder, spiked dark purple armor, glowing magenta eyes, ragged cloak, menacing'+CHAR},
 mob_brute:{rig:true,poly:10000,p:'Hostile horned beast warrior, muscular reptilian humanoid, rough scaled skin in rust and dark green, bone armor plates, glowing amber eyes'+CHAR},
 animal_grazer:{rig:false,poly:7000,p:'Gentle alien grazing animal, four legged, long neck, soft orange fur with cream belly and dark stripes, small antlers, standing side view'+OBJ},
 tree_jungle:{rig:false,poly:6000,p:'Tall tropical jungle tree with curved trunk, broad lush layered canopy of big leaves, hanging vines, vivid greens'+OBJ},
 tree_broad:{rig:false,poly:6000,p:'Large broadleaf tree with thick gnarled trunk and full round leafy crown, rich green and yellow-green leaves, fantasy forest'+OBJ},
 tree_desert:{rig:false,poly:5000,p:'Desert acacia tree with twisted trunk and flat wide umbrella canopy, sparse olive leaves, sun-bleached bark'+OBJ},
 tree_ice:{rig:false,poly:5000,p:'Frosted alien pine tree, layered snowy branches, pale blue ice crystals on the needles, tall conical shape'+OBJ},
};

async function one(k){
 const m=M[k],s=st[k]||(st[k]={});
 if(!s.prev){s.prev=(await call('/v2/text-to-3d',{mode:'preview',prompt:m.p.slice(0,600),ai_model:'meshy-6',topology:'triangle',target_polycount:m.poly,should_remesh:true,...(m.rig?{pose_mode:'t-pose'}:{})})).result;save();log('preview',k)}
 if(!s.ref){const t=await wait('/v2/text-to-3d/'+s.prev);if(t.status!=='SUCCEEDED'){s.err='preview '+t.status;save();throw Error(k+' '+s.err)}
  s.ref=(await call('/v2/text-to-3d',{mode:'refine',preview_task_id:s.prev,enable_pbr:false})).result;save();log('refine',k)}
 if(!s.glb){const t=await wait('/v2/text-to-3d/'+s.ref);if(t.status!=='SUCCEEDED'){s.err='refine '+t.status;save();throw Error(k+' '+s.err)}
  const f=path.join(OUT,k+'.glb');fs.writeFileSync(f,Buffer.from(await (await fetch(t.model_urls.glb)).arrayBuffer()));s.glb=f;s.thumb=t.thumbnail_url;save();log('glb',k,fs.statSync(f).size)}
 if(m.rig&&!s.rig){s.rig=(await call('/v1/rigging',{input_task_id:s.ref,height_meters:1.8})).result;save();log('rigging',k)}
 if(m.rig&&!s.rigged){const t=await wait('/v1/rigging/'+s.rig);if(t.status!=='SUCCEEDED'){s.err='rig '+t.status+' '+JSON.stringify(t.task_error||'');save();throw Error(k+' '+s.err)}
  const r=t.result||{};const get=async(u,n)=>{if(!u)return;const f=path.join(OUT,k+'_'+n+'.glb');fs.writeFileSync(f,Buffer.from(await (await fetch(u)).arrayBuffer()));return f};
  s.rigged=await get(r.rigged_character_glb_url,'rig');const a=r.basic_animations||{};
  s.walk=await get(a.walking_glb_url,'walk');s.run=await get(a.running_glb_url,'run');save();log('rigged',k,!!s.walk,!!s.run)}
 return k
}
const only=process.argv.slice(2);const keys=only.length?only:Object.keys(M);
const res=await Promise.allSettled(keys.map(one));
for(const [i,r] of res.entries())log(keys[i],r.status==='fulfilled'?'OK':'FAIL '+r.reason.message);
log('DONE');
