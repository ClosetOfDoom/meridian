// Atlas NEMEI 2048 + pas 512 px po prawej = 2560x2048: node tools/assets/nemea/pas.mjs KATALOG_PNG_STAREGO KATALOG_PNG_PASA KATALOG_WYJ
import fs from 'fs';import path from 'path';import {createRequire} from 'module';import {execSync} from 'child_process';
const g=path.join(execSync('npm root -g').toString().trim(),'@gltf-transform','cli','node_modules'),sharp=createRequire(path.join(g,'x.js'))('sharp');
const [a,p,b]=process.argv.slice(2),W=2560,H=2048;
// surowe piksele: skladanie warstw w sharp mnozyloby barwe przez alfe i zgubilo kolor rozlany pod liscmi
async function zloz(stary,pas){const o=await sharp(stary).ensureAlpha().raw().toBuffer(),n=await sharp(pas).ensureAlpha().raw().toBuffer(),out=Buffer.alloc(W*H*4);for(let y=0;y<H;y++){o.copy(out,y*W*4,y*2048*4,(y*2048+2048)*4);n.copy(out,(y*W+2048)*4,y*2048*4,(y*2048+512)*4)}return sharp(out,{raw:{width:W,height:H,channels:4}})}
await (await zloz(a+'/nemea_kolor.png',p+'/nemeapas_kolor.png')).webp({quality:86,alphaQuality:90,effort:6,exact:true}).toFile(b+'/nemea_kolor.webp');
await sharp(await (await zloz(a+'/nemea_nm.png',p+'/nemeapas_nm.png')).png().toBuffer()).resize(1280,1024,{kernel:'lanczos3'}).webp({quality:84,alphaQuality:80,effort:6,exact:true}).toFile(b+'/nemea_nm.webp');
for(const f of ['nemea_kolor.webp','nemea_nm.webp'])console.log('ZAPIS',f,(fs.statSync(b+'/'+f).size/1024).toFixed(0)+' KB');
