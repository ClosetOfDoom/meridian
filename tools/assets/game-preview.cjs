'use strict';
// game-preview: zrzut test/forge/gamelook.html - modele obok siebie w materialach gry (drzewo: detailedTree z motion/sight.js,
// postac: toon z motion/cast.js, istota: MeshStandard + emisja z free.js) z kamery gracza (FOV 70).
// node tools/assets/game-preview.cjs --out podglad.jpg --mode tree|cast|std a.glb b.glb [--labels przed,po] [--clip walk --t 0.3] [--tint ffcc66] [--bench N]
// --bench N: N egzemplarzy kazdego modelu (drzewa: InstancedMesh jak w grze; postacie: klony z mikserami) i pomiar ms/klatke (gl.finish, 200 klatek)
const path=require('path'),fs=require('fs'),http=require('http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..','..');
const a=process.argv.slice(2),opt=k=>{const i=a.indexOf(k);return i>=0?a[i+1]:null};
const valued=['--out','--mode','--labels','--clip','--t','--tint','--w','--h','--bench'];
const files=a.filter((x,i)=>!x.startsWith('--')&&!valued.includes(a[i-1]));
if(!files.length||!opt('--out')){console.error('uzycie: game-preview.cjs --out x.jpg --mode tree|cast|std a.glb [b.glb]');process.exit(2)}
const rel=f=>{const r=path.relative(root,path.resolve(f));return r.startsWith('..')||path.isAbsolute(r)?'/__abs/'+path.resolve(f).split(path.sep).join('/'):'/'+r.split(path.sep).join('/')};
const port=+(process.env.FORGE_PORT||4181);
const mt={'.html':'text/html','.js':'text/javascript','.glb':'model/gltf-binary'};
const srv=http.createServer((q,r)=>{const p=decodeURIComponent(q.url.split('?')[0]);const abs=p.startsWith('/__abs/');const f=abs?path.resolve(p.slice(7)):path.join(root,p);
 if((abs&&!/\.glb$/i.test(f))||(!abs&&!f.startsWith(root))||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(f).pipe(r)});
(async()=>{
 await new Promise((res,rej)=>srv.listen(port,'127.0.0.1',res).on('error',rej));
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME||undefined,headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader']});
 try{
  const W=+(opt('--w')||520),H=+(opt('--h')||420);
  const p=await browser.newPage({viewport:{width:W*files.length,height:H}});const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  let url=`http://127.0.0.1:${port}/test/forge/gamelook.html?f=${files.map(f=>encodeURIComponent(rel(f))).join(',')}&mode=${opt('--mode')||'std'}&w=${W}&h=${H}`;
  for(const k of ['labels','clip','t','tint','bench'])if(opt('--'+k))url+=`&${k}=${encodeURIComponent(opt('--'+k))}`;
  await p.goto(url);await p.waitForFunction(()=>window.__look,null,{timeout:120000});
  const r=await p.evaluate(()=>window.__look);
  await p.screenshot({path:opt('--out'),type:'jpeg',quality:82});
  console.log((r.ok&&!errors.length?'OK ':'BLAD ')+opt('--out')+' '+JSON.stringify(r.info||r.blad)+(errors.length?' '+errors.join(' | '):''));
  process.exitCode=r.ok&&!errors.length?0:1;
 }finally{await browser.close();srv.close()}
})().catch(e=>{console.error(e);process.exitCode=1;srv.close()});
