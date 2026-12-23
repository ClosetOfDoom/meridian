#!/usr/bin/env node
// asset-inspect: statystyki pliku GLB bez zaleznosci (czyta JSON i BIN wprost).
// node tools/assets/asset-inspect.mjs plik.glb [plik2.glb ...] [--json] [--md]
// Liczy: trojkaty, wierzcholki, prymitywy, materialy (z parametrami PBR), tekstury (format, wymiary z naglowka obrazu),
// skory i kosci, klipy (czas, kanaly), bounding box w ukladzie sceny (z transformacjami wezlow, bez skinningu), rozszerzenia, rozmiar.
import fs from 'fs';
import path from 'path';

export function readGlb(file){
 const buf=fs.readFileSync(file);
 if(buf.readUInt32LE(0)!==0x46546c67)throw Error('to nie GLB: '+file);
 let off=12,json=null,bin=null;
 while(off<buf.length){const len=buf.readUInt32LE(off),type=buf.readUInt32LE(off+4);const chunk=buf.subarray(off+8,off+8+len);
  if(type===0x4e4f534a)json=JSON.parse(chunk.toString('utf8'));else if(type===0x004e4942)bin=chunk;off+=8+len}
 return {json,bin,size:buf.length};
}

function imageSize(b){
 if(!b||b.length<24)return null;
 if(b[0]===0x89&&b[1]===0x50)return {fmt:'png',w:b.readUInt32BE(16),h:b.readUInt32BE(20)};
 if(b[0]===0xff&&b[1]===0xd8){let i=2;while(i<b.length){if(b[i]!==0xff){i++;continue}const m=b[i+1];if(m>=0xc0&&m<=0xcf&&m!==0xc4&&m!==0xc8&&m!==0xcc)return {fmt:'jpeg',h:b.readUInt16BE(i+5),w:b.readUInt16BE(i+7)};i+=2+b.readUInt16BE(i+2)}return {fmt:'jpeg'}}
 if(b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'){const t=b.toString('ascii',12,16);
  if(t==='VP8 ')return {fmt:'webp',w:b.readUInt16LE(26)&0x3fff,h:b.readUInt16LE(28)&0x3fff};
  if(t==='VP8L'){const v=b.readUInt32LE(21);return {fmt:'webp',w:(v&0x3fff)+1,h:((v>>14)&0x3fff)+1}}
  if(t==='VP8X')return {fmt:'webp',w:1+b.readUIntLE(24,3),h:1+b.readUIntLE(27,3)}}
 if(b[0]===0xab&&b.toString('ascii',1,4)==='KTX')return {fmt:'ktx2',w:b.readUInt32LE(20),h:b.readUInt32LE(24)};
 return {fmt:'?'};
}

// macierz 4x4 (kolumnowa jak w glTF)
const ident=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}
function trs(n){if(n.matrix)return n.matrix.slice();const [x,y,z,w]=n.rotation||[0,0,0,1],[sx,sy,sz]=n.scale||[1,1,1],[tx,ty,tz]=n.translation||[0,0,0];
 return [(1-2*(y*y+z*z))*sx,2*(x*y+z*w)*sx,2*(x*z-y*w)*sx,0, 2*(x*y-z*w)*sy,(1-2*(x*x+z*z))*sy,2*(y*z+x*w)*sy,0, 2*(x*z+y*w)*sz,2*(y*z-x*w)*sz,(1-2*(x*x+y*y))*sz,0, tx,ty,tz,1]}
const xf=(m,p)=>[m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12],m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13],m[2]*p[0]+m[6]*p[1]+m[10]*p[2]+m[14]];

export function inspect(file){
 const {json:g,bin,size}=readGlb(file);
 const acc=g.accessors||[],bv=g.bufferViews||[];
 const r={plik:path.basename(file),bajty:size,KB:+(size/1024).toFixed(1),generator:g.asset?.generator,rozszerzenia:{uzyte:g.extensionsUsed||[],wymagane:g.extensionsRequired||[]},
  meshe:(g.meshes||[]).length,prymitywy:0,trojkaty:0,wierzcholki:0,atrybuty:new Set(),materialy:[],tekstury:[],kosci:0,skory:[],klipy:[],wezly:(g.nodes||[]).length};
 for(const m of g.meshes||[])for(const p of m.primitives){r.prymitywy++;const pos=acc[p.attributes.POSITION];r.wierzcholki+=pos?.count||0;
  Object.keys(p.attributes).forEach(a=>r.atrybuty.add(a));const n=p.indices!=null?acc[p.indices].count:pos?.count||0;if((p.mode??4)===4)r.trojkaty+=n/3}
 r.atrybuty=[...r.atrybuty].sort();
 for(const m of g.materials||[]){const pb=m.pbrMetallicRoughness||{};r.materialy.push({nazwa:m.name,kolor:pb.baseColorFactor,metal:pb.metallicFactor??1,szorstkosc:pb.roughnessFactor??1,
  mapy:Object.entries({base:pb.baseColorTexture,mr:pb.metallicRoughnessTexture,normal:m.normalTexture,occl:m.occlusionTexture,emis:m.emissiveTexture}).filter(([,v])=>v).map(([k])=>k),
  emisja:m.emissiveFactor,alfa:m.alphaMode||'OPAQUE',dwustronny:!!m.doubleSided,ext:Object.keys(m.extensions||{})})}
 for(const im of g.images||[]){let info={fmt:im.mimeType||'?'},bytes=0;
  if(im.bufferView!=null&&bin){const v=bv[im.bufferView];const b=bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength);bytes=v.byteLength;info=imageSize(b)||info}
  r.tekstury.push({nazwa:im.name,mime:im.mimeType,...info,KB:+(bytes/1024).toFixed(1)})}
 for(const s of g.skins||[]){r.kosci+=s.joints.length;r.skory.push({nazwa:s.name,kosci:s.joints.length,nazwyKosci:s.joints.map(j=>g.nodes[j].name)})}
 for(const a of g.animations||[]){let dur=0;for(const s of a.samplers){const m=acc[s.input]?.max;if(m)dur=Math.max(dur,m[0])}
  r.klipy.push({nazwa:a.name,s:+dur.toFixed(3),kanaly:a.channels.length,klatki:acc[a.samplers[0]?.input]?.count})}
 // bbox: min/max akcesora POSITION przeniesione przez macierze swiata wezlow
 const mn=[1e30,1e30,1e30],mx=[-1e30,-1e30,-1e30];
 const scene=g.scenes?.[g.scene||0];
 const walk=(i,M)=>{const n=g.nodes[i],W=mul(M,trs(n));
  const Wm=n.skin!=null?ident():W;
  if(n.mesh!=null)for(const p of g.meshes[n.mesh].primitives){const a=acc[p.attributes.POSITION];if(!a?.min)continue;
   // skinned mesh: wg glTF transformacja wezla mesha jest ignorowana (wierzcholki w ukladzie pozy wiazania)
   for(let c=0;c<8;c++){const q=xf(Wm,[c&1?a.max[0]:a.min[0],c&2?a.max[1]:a.min[1],c&4?a.max[2]:a.min[2]]);for(let k=0;k<3;k++){mn[k]=Math.min(mn[k],q[k]);mx[k]=Math.max(mx[k],q[k])}}}
  for(const c of n.children||[])walk(c,W)};
 for(const i of scene?.nodes||[])walk(i,ident());
 r.bbox={min:mn.map(v=>+v.toFixed(4)),max:mx.map(v=>+v.toFixed(4)),rozmiar:mx.map((v,k)=>+(v-mn[k]).toFixed(4))};
 r.trojkaty=Math.round(r.trojkaty);
 return r;
}

function md(r){
 const t=r.tekstury.map(t=>`${t.fmt} ${t.w||'?'}x${t.h||'?'} (${t.KB} KB)`).join(', ')||'brak';
 return `| ${r.plik} | ${r.KB} | ${r.trojkaty} | ${r.wierzcholki} | ${r.materialy.length} | ${t} | ${r.kosci} | ${r.klipy.map(k=>k.nazwa+' '+k.s+'s').join(', ')||'-'} | ${r.bbox.rozmiar.join(' x ')} | ${r.rozszerzenia.uzyte.join(', ')||'-'} |`;
}

if(process.argv[1]&&/asset-inspect\.mjs$/.test(process.argv[1])){
 const files=process.argv.slice(2).filter(a=>!a.startsWith('--'));
 if(!files.length){console.error('uzycie: asset-inspect.mjs plik.glb [...] [--json|--md]');process.exit(2)}
 const out=files.map(inspect);
 if(process.argv.includes('--json'))console.log(JSON.stringify(out.length===1?out[0]:out,null,1));
 else if(process.argv.includes('--md')){console.log('| plik | KB | trójkąty | wierzch. | mat. | tekstury | kości | klipy | bbox | rozszerzenia |\n|---|---|---|---|---|---|---|---|---|---|');out.forEach(r=>console.log(md(r)))}
 else for(const r of out){console.log(`${r.plik}: ${r.KB} KB, ${r.trojkaty} tri, ${r.wierzcholki} wierzch., ${r.prymitywy} prym., mat ${r.materialy.length}, tekstury [${r.tekstury.map(t=>t.fmt+' '+t.w+'x'+t.h+' '+t.KB+'KB').join('; ')}], kosci ${r.kosci}, klipy [${r.klipy.map(k=>k.nazwa+':'+k.s+'s/'+k.kanaly+'ch').join(', ')}], bbox ${r.bbox.rozmiar.join('x')}, ext [${r.rozszerzenia.uzyte}], attr [${r.atrybuty}]`);
  for(const m of r.materialy)console.log(`   mat ${m.nazwa}: kolor ${JSON.stringify(m.kolor)} metal ${m.metal} rough ${m.szorstkosc} mapy ${m.mapy} ${m.alfa}${m.dwustronny?' 2s':''}`)}
}
