// atlas PNG -> WebP: node tools/assets/las/tekstury.mjs KATALOG_PNG KATALOG_WYJ BIOM   (barwa pelna, normalne + przeswiecanie w polowie rozdzielczosci)
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import {execSync} from 'child_process';
const g=path.join(execSync('npm root -g').toString().trim(),'@gltf-transform','cli','node_modules'),sharp=createRequire(path.join(g,'x.js'))('sharp');
const [a,b,n]=process.argv.slice(2);fs.mkdirSync(b,{recursive:true});
await sharp(`${a}/${n}_kolor.png`).webp({quality:86,alphaQuality:90,effort:6}).toFile(b+'/kolor.webp');
await sharp(`${a}/${n}_nm.png`).resize(1024,1024,{kernel:'lanczos3'}).webp({quality:84,alphaQuality:80,effort:6,exact:true}).toFile(b+'/nm.webp');
for(const f of ['kolor.webp','nm.webp'])console.log('ZAPIS',f,(fs.statSync(b+'/'+f).size/1024).toFixed(0)+' KB');
