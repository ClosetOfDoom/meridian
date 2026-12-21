// Pakowanie modeli z Meshy do gry: _archiwum/meshy-gen/*.glb -> assets/meshy/*.glb
// Postacie: siatka z pliku walk + animacja z pliku run w jednym GLB (klipy "walk" i "run"), tekstury 1024 JPEG.
// Drzewa i zwierze: tekstury 1024, prune/dedup.
// Wymaga @gltf-transform/{core,extensions,functions} i sharp zainstalowanych poza repo:
//   GT_DIR=<katalog z node_modules> node tools/meshy_pack.mjs
import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';import {pathToFileURL} from 'node:url';
const GT=process.env.GT_DIR;if(!GT){console.error('Ustaw GT_DIR (katalog z node_modules gltf-transform i sharp)');process.exit(1)}
const req=createRequire(path.join(GT,'package.json'));const imp=m=>import(pathToFileURL(req.resolve(m)).href);
const {NodeIO}=await imp('@gltf-transform/core');const {ALL_EXTENSIONS}=await imp('@gltf-transform/extensions');
const {mergeDocuments,prune,dedup,textureCompress,unpartition}=await imp('@gltf-transform/functions');const sharp=(await imp('sharp')).default;
const ROOT=path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/,'$1')),'..');
const SRC=path.join(ROOT,'_archiwum/meshy-gen'),OUT=path.join(ROOT,'assets/meshy');fs.mkdirSync(OUT,{recursive:true});
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const CHARS=['npc_nemea','npc_sarga','npc_velin','npc_guard','mob_raider','mob_brute'],PROPS=['animal_grazer','tree_jungle','tree_broad','tree_desert','tree_ice'];
async function finish(doc,name){
 await doc.transform(unpartition(),textureCompress({encoder:sharp,targetFormat:'jpeg',resize:[1024,1024],quality:82}),dedup(),prune());
 const f=path.join(OUT,name+'.glb');await io.write(f,doc);console.log(name,(fs.statSync(f).size/1024|0)+' KB')
}
for(const k of CHARS){
 const doc=await io.read(path.join(SRC,k+'_walk.glb')),run=await io.read(path.join(SRC,k+'_run.glb'));
 const byName=new Map(doc.getRoot().listNodes().map(n=>[n.getName(),n]));
 doc.getRoot().listAnimations()[0].setName('walk');
 mergeDocuments(doc,run);
 const anims=doc.getRoot().listAnimations();const ra=anims[anims.length-1];ra.setName('run');
 for(const ch of ra.listChannels()){const t=byName.get(ch.getTargetNode().getName());if(!t)throw Error(k+': brak kosci '+ch.getTargetNode().getName());ch.setTargetNode(t)}
 const scenes=doc.getRoot().listScenes();for(const s of scenes.slice(1)){for(const n of s.listChildren())n.traverse(x=>x.dispose());s.dispose()}
 doc.getRoot().setDefaultScene(scenes[0]);
 await finish(doc,k)
}
for(const k of PROPS)await finish(await io.read(path.join(SRC,k+'.glb')),k);
