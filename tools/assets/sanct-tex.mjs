// Tekstury sanktuarium: PNG z Blendera -> webp (kolory 86, normalne 90, mapa swiatla 90). Uzywane przez sanct-build.sh.
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import {execSync} from 'child_process';
const root=process.env.GLTF_TRANSFORM_MODULES||path.join(execSync('npm root -g').toString().trim(),'@gltf-transform','cli','node_modules');
const sharp=createRequire(path.join(root,'x.js'))('sharp');const [W,O]=process.argv.slice(2);
for(const f of fs.readdirSync(W).filter(f=>/^(tex_.*|lm)\.png$/.test(f))){
 const q=f==='lm.png'?86:/_(n|mr)\./.test(f)?84:84;
 let s=sharp(path.join(W,f));if(f==='lm.png')s=s.median(3);
 const r=await s.webp({quality:q,effort:6,smartSubsample:true}).toFile(path.join(O,f.replace('.png','.webp')));console.log(f,(r.size/1024).toFixed(0)+' KB')}
