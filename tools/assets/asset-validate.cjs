'use strict';
// asset-validate: import GLB w three r160 w przegladarce (Playwright), wynik PASS/FAIL z liczbami.
// node tools/assets/asset-validate.cjs plik.glb [--ref oryginal.glb] [--clips walk,run] [--game tree|cast|being] [--base body0] [--view gora] [--json] [--soft]
// Wymaga: test/compat/node_modules/three (cd test/compat && npm ci --legacy-peer-deps), playwright w NODE_PATH,
// przegladarka: MERIDIAN_CHROME (sciezka chrome.exe) albo Chromium z Playwright. Serwer plikow startuje sam (port FORGE_PORT, domyslnie 4181).
const path=require('path'),fs=require('fs'),http=require('http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..','..');
const args=process.argv.slice(2);
const opt=k=>{const i=args.indexOf(k);return i>=0?args[i+1]:null};
const files=args.filter((a,i)=>!a.startsWith('--')&&!['--ref','--clips','--game','--base','--view'].includes(args[i-1]));
if(!files.length){console.error('uzycie: asset-validate.cjs plik.glb [...] [--ref oryginal.glb] [--clips a,b] [--json]');process.exit(2)}
// pliki w repo pod wlasna sciezka, pliki spoza repo (np. robocze w scratchpadzie) pod /__abs/<sciezka bezwzgledna>
const rel=f=>{const r=path.relative(root,path.resolve(f));return r.startsWith('..')||path.isAbsolute(r)?'/__abs/'+path.resolve(f).split(path.sep).join('/'):'/'+r.split(path.sep).join('/')};
const port=+(process.env.FORGE_PORT||4181);
const mt={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);const abs=p.startsWith('/__abs/');const f=abs?path.resolve(p.slice(7)):path.join(root,p);
 if(abs&&!/\.glb$/i.test(f)){r.writeHead(403);return r.end()}
 if((!abs&&!f.startsWith(root))||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(f).pipe(r)});
(async()=>{
 await new Promise((res,rej)=>srv.listen(port,'127.0.0.1',res).on('error',rej));
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME||undefined,headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist',...(args.includes('--soft')?['--use-angle=swiftshader']:[])]});
 let fail=0;const all=[];
 try{
  for(const f of files){
   const p=await browser.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
   let url=`http://127.0.0.1:${port}/test/forge/validate.html?f=${encodeURIComponent(rel(f))}`;
   if(opt('--ref'))url+='&ref='+encodeURIComponent(rel(opt('--ref')));
   if(opt('--game'))url+='&game='+opt('--game');
   if(opt('--view'))url+='&view='+opt('--view'); // gora: plaskie modele (skrzydla) z gory, prog pokrycia ten sam
   if(opt('--base'))url+='&base='+opt('--base');
   if(opt('--clips'))url+='&clips='+encodeURIComponent(opt('--clips'));
   await p.goto(url);await p.waitForFunction(()=>window.__validate,null,{timeout:120000});
   const r=await p.evaluate(()=>window.__validate);
   if(errors.length){r.ok=false;r.checks.push({name:'bledy strony',ok:false,info:errors.slice(0,5)})}
   all.push(r);await p.close();
   if(!r.ok)fail++;
   if(!args.includes('--json')){
    const i=r.info;console.log(`${r.ok?'PASS':'FAIL'} ${i.plik}  three r${i.three} · ${i.gpu}`);
    console.log(`   ${i.trojkaty} tri, ${i.wierzcholki} wierzch., meshe ${i.meshe} (skinned ${i.skinned}), kosci ${i.kosci}, klipy [${(i.klipy||[]).map(c=>c.nazwa+' '+c.s+'s').join(', ')}], bbox ${i.bbox}, wczytanie ${i.msWczytania} ms, 10 renderow ${i.msRenderu10} ms`);
    if(i.uwaga)console.log('   uwaga: '+i.uwaga);
    for(const c of r.checks)console.log(`   ${c.ok?'ok  ':'FAIL'} ${c.name} ${JSON.stringify(c.info)}`);
   }
  }
 }finally{await browser.close();srv.close()}
 if(args.includes('--json'))console.log(JSON.stringify(all,null,1));
 (args.includes('--json')?console.error:console.log)(fail?`FAIL (${fail}/${files.length})`:`PASS (${files.length}/${files.length})`);process.exitCode=fail?1:0;
})().catch(e=>{console.error(e);process.exitCode=1;srv.close()});
