#!/usr/bin/env node
// asset-optimize: glTF Transform 4.5.1 (SDK z globalnej instalacji CLI): dedup, prune, weld, resample animacji,
// tekstury (resize, webp), kompresja EXT_meshopt_compression i LOD przez simplify (meshoptimizer).
// node tools/assets/asset-optimize.mjs we.glb wy.glb [--lod 0.5:0.004,0.22:0.012] [--lod-tex 512,256] [--tex 1024] [--webp 88]
//      [--quantize] [--no-meshopt] [--report raport.json] [--alpha-mask 0.5]
// --alpha-mask X: materialy w tryb MASK (alphaCutoff X) i dwustronne (karty lisci roslin z FORGE2).
// LOD-y trafiaja do wy_lod1.glb, wy_lod2.glb ... (wspolczynnik:limit bledu jako ulamek promienia siatki).
// --quantize: pelny meshopt glTF Transform (KHR_mesh_quantization + filtry). Bez niego kompresja meshopt na danych float:
//   pozycje zostaja Float32, bo kod gry (motion/cast.js, free.js loadProp) robi geometry.applyMatrix4/scale na sklonowanej
//   geometrii - na znormalizowanym Int16 wartosci > 1 zostalyby obciete.
// Dekoder w three r160 (three/addons/libs/meshopt_decoder.module.js) czyta tylko format v0 strumieni; zgodnosc sprawdza asset-validate.
import fs from 'fs';
import path from 'path';
import {createRequire} from 'module';
import {pathToFileURL} from 'url';
import {execSync} from 'child_process';

const gRoot=process.env.GLTF_TRANSFORM_MODULES||path.join(execSync('npm root -g').toString().trim(),'@gltf-transform','cli','node_modules');
const req=createRequire(path.join(gRoot,'x.js'));
const imp=async n=>import(pathToFileURL(req.resolve(n)).href);
const {NodeIO}=await imp('@gltf-transform/core');
const {ALL_EXTENSIONS,EXTMeshoptCompression}=await imp('@gltf-transform/extensions');
const F=await imp('@gltf-transform/functions');
const {MeshoptEncoder,MeshoptDecoder,MeshoptSimplifier}=await imp('meshoptimizer');
let sharp=null;try{sharp=(await imp('sharp')).default}catch{}

const a=process.argv.slice(2);
const opt=k=>{const i=a.indexOf(k);return i>=0?a[i+1]:null};
const [inp,out]=a.filter((x,i)=>!x.startsWith('--')&&!['--lod','--tex','--webp','--report','--lod-tex','--alpha-mask'].includes(a[i-1]));
if(!inp||!out){console.error('uzycie: asset-optimize.mjs we.glb wy.glb [--lod r:e,...] [--tex N] [--webp Q] [--quantize] [--no-meshopt] [--report r.json]');process.exit(2)}

await MeshoptEncoder.ready;await MeshoptDecoder.ready;await MeshoptSimplifier.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder,'meshopt.encoder':MeshoptEncoder});

const tris=doc=>{let n=0;for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives()){const i=p.getIndices(),pos=p.getAttribute('POSITION');n+=(i?i.getCount():pos.getCount())/3}return Math.round(n)};
const verts=doc=>{let n=0;for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives())n+=p.getAttribute('POSITION').getCount();return n};

// --keep-attrs: zostaw uv i normalne nieuzywane przez material z pliku (gdy gra podstawia wlasny shader, np. motion/sun-spirit.js)
const KEEP=a.includes('--keep-attrs');
async function base(){
 const doc=await io.read(inp);
 const tf=[F.dedup(),F.prune({keepAttributes:KEEP,keepLeaves:false}),F.weld()];
 if(doc.getRoot().listAnimations().length)tf.push(F.resample({tolerance:1e-4}));
 if(opt('--tex')||opt('--webp')){
  if(!sharp)throw Error('brak sharp (potrzebny do tekstur)');
  const n=+opt('--tex')||undefined;
  tf.push(F.textureCompress({encoder:sharp,targetFormat:opt('--webp')?'webp':undefined,quality:+opt('--webp')||undefined,resize:n?[n,n]:undefined}));
 }
 await doc.transform(...tf);
 if(opt('--alpha-mask'))for(const m of doc.getRoot().listMaterials())m.setAlphaMode('MASK').setAlphaCutoff(+opt('--alpha-mask')).setDoubleSided(true);
 return doc;
}
async function finish(doc,file){
 if(!a.includes('--no-meshopt')){
  if(a.includes('--quantize'))await doc.transform(F.reorder({encoder:MeshoptEncoder}),F.meshopt({encoder:MeshoptEncoder,level:'medium'}));
  else{await doc.transform(F.reorder({encoder:MeshoptEncoder}));doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({method:EXTMeshoptCompression.EncoderMethod.QUANTIZE})}
 }
 await io.write(file,doc);
 return {plik:path.basename(file),KB:+(fs.statSync(file).size/1024).toFixed(1),trojkaty:tris(doc),wierzcholki:verts(doc)};
}

const report={zrodlo:path.basename(inp),zrodloKB:+(fs.statSync(inp).size/1024).toFixed(1),meshopt:!a.includes('--no-meshopt'),kwantyzacja:a.includes('--quantize'),poziomy:[]};
{const src=await io.read(inp);report.zrodloTrojkaty=tris(src);report.zrodloWierzcholki=verts(src)}
report.poziomy.push({lod:0,...await finish(await base(),out)});
const lods=(opt('--lod')||'').split(',').filter(Boolean).map(s=>s.split(':').map(Number));
for(let i=0;i<lods.length;i++){
 const [ratio,error]=lods[i];const doc=await base();
 await doc.transform(F.simplify({simplifier:MeshoptSimplifier,ratio,error:error??0.01,lockBorder:false}),F.prune());
 // --lod-tex 512,256: mniejsze tekstury dla kolejnych LOD-ow (z daleka i tak nie widac 1024 px; mniejszy plik)
 const lt=(opt('--lod-tex')||'').split(',').filter(Boolean).map(Number)[i];
 if(lt){if(!sharp)throw Error('brak sharp');await doc.transform(F.textureCompress({encoder:sharp,targetFormat:opt('--webp')?'webp':undefined,quality:+opt('--webp')||undefined,resize:[lt,lt]}))}
 const file=out.replace(/\.glb$/i,`_lod${i+1}.glb`);
 report.poziomy.push({lod:i+1,wspolczynnik:ratio,bladMaks:error??0.01,...await finish(doc,file)});
}
for(const p of report.poziomy)console.log(`LOD${p.lod}: ${p.plik} ${p.KB} KB, ${p.trojkaty} tri, ${p.wierzcholki} wierzch.`);
console.log(`zrodlo ${report.zrodlo}: ${report.zrodloKB} KB, ${report.zrodloTrojkaty} tri`);
if(opt('--report'))fs.writeFileSync(opt('--report'),JSON.stringify(report,null,1)+'\n');
