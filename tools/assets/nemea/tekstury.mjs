// atlas PNG -> WebP: node tools/assets/nemea/tekstury.mjs KATALOG_PNG KATALOG_WYJ
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import {execSync} from 'child_process';
const g=path.join(execSync('npm root -g').toString().trim(),'@gltf-transform','cli','node_modules');const sharp=createRequire(path.join(g,'x.js'))('sharp');
const [a,b]=process.argv.slice(2);fs.mkdirSync(b,{recursive:true});
// kolor pelny, alfa bez strat; normalne+maska+AO w polowie rozdzielczosci (z bliska i tak prowadzi kolor)
await sharp(a+'/nemea_kolor.png').webp({quality:86,alphaQuality:90,effort:6}).toFile(b+'/nemea_kolor.webp');
await sharp(a+'/nemea_nm.png').resize(1024,1024,{kernel:'lanczos3'}).webp({quality:84,alphaQuality:80,effort:6,exact:true}).toFile(b+'/nemea_nm.webp');
for(const f of ['nemea_kolor.webp','nemea_nm.webp'])console.log('ZAPIS',f,(fs.statSync(b+'/'+f).size/1024).toFixed(0)+' KB');
