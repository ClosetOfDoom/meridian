// MERIDIAN. Benchmark wydajnosci uruchamiany jednym poleceniem:
//   node test/bench/run.cjs            (GPU: ANGLE/D3D11 na Windows; z RTX 5060 zadziala domyslnie)
//   node test/bench/run.cjs --mode=swiftshader   (programowo, tylko do porownan CI; NIE jest pomiarem GPU)
// Opcje: --seconds=12 (czas pomiaru sceny)  --size=1920x1080  --out=test/bench/results
// Zmienne: MERIDIAN_CHROME (sciezka do chrome.exe; domyslnie Chromium z Playwrighta), NODE_PATH musi wskazywac Playwright.
// Mierzy w prawdziwej petli requestAnimationFrame (bez __NORAF/__NOREN): sredni FPS, 1% low FPS, p95/p99 czasu klatki,
// draw calls i trojkaty na klatke (renderer.info), pamiec JS (performance.memory). Wynik jest oznaczony rzeczywistym rendererem GL:
// jesli to SwiftShader, plik trafia do results/swiftshader-*.json, inaczej do results/gpu-*.json i nigdy sie nie mieszaja.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os');
const {chromium}=require('playwright');
const arg=(k,d)=>{const a=process.argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):d};
const mode=arg('mode','gpu'),seconds=+arg('seconds',12),[W,H]=arg('size','1280x720').split('x').map(Number);
const out=path.resolve(arg('out',path.join(__dirname,'results')));
const root=path.resolve(__dirname,'..','..');
const mt={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.json':'application/json','.glb':'model/gltf-binary','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.wav':'audio/wav','.webp':'image/webp','.css':'text/css'};
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(root,p);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);r.end();return}
 r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});fs.createReadStream(f).pipe(r)});
const pct=(a,p)=>{const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(p/100*s.length))]};
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;
 const args=['--no-proxy-server','--enable-precise-memory-info','--disable-frame-rate-limit','--disable-gpu-vsync',mode==='gpu'?'--use-angle=d3d11':'--enable-unsafe-swiftshader',mode==='gpu'?'--ignore-gpu-blocklist':'--use-angle=swiftshader'];
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME||undefined,headless:true,args});
 const page=await browser.newPage({viewport:{width:W,height:H}});page.setDefaultTimeout(120000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 if(process.env.MERIDIAN_THREE)await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{const f=route.request().url().split('@0.160.0/')[1].split('?')[0];return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
 await page.addInitScript(()=>{window.__MUSOFF=true;window.__NORAF=true}); // petla klatek prowadzona recznie (patrz nizej): unika wyscigu F/startFree w trybie RAF gry
 await page.goto(`http://127.0.0.1:${port}/?test=1`,{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await page.evaluate(()=>window.__M.startFree());
 await page.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await page.waitForFunction(()=>F.cosmos?.protos?._ready&&F.fleet&&F.ships.length>0,null,{timeout:120000}).catch(()=>{});
 const env=await page.evaluate(()=>{const gl=G.renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),vendor:ext?gl.getParameter(ext.UNMASKED_VENDOR_WEBGL):'',pixelRatio:devicePixelRatio,canvas:[G.renderer.domElement.width,G.renderer.domElement.height]}});
 const soft=/swiftshader|llvmpipe|software/i.test(env.renderer),label=soft?'swiftshader':'gpu';
 if(mode==='gpu'&&soft)console.warn('UWAGA: zadano GPU, ale przegladarka uzywa renderera programowego ('+env.renderer+'). Wynik zapisany jako swiftshader i nie jest pomiarem GPU.');
 console.log('Renderer:',env.renderer,'| tryb pliku:',label);
 const scenes={
  'kosmos-lot':()=>{const {H,S}=G;F.landed=null;S.hover=true;const b=F.planets.find(x=>x.n==='ZIELONA');H.pos.copy(b.ctr).add(new G.THREE.Vector3(0,b.R*1.4,b.R*1.1));H.gv.set(0,0,0);H.spd=140;},
  'kosmos-walka':()=>{const {H,S}=G;F.landed=null;S.hover=true;const st=F.solids.objects[0];H.pos.copy(st.m.position).add(new G.THREE.Vector3(0,300,1400));H.gv.set(0,0,0);H.spd=0;
   window.__bt=setInterval(()=>{try{F.W.wpn=0;F.W.cd=0;F.duel.down();F.duel.up()}catch(e){}},450)},
  'ziemia-marsz':()=>{clearInterval(window.__bt);const b=F.planets.find(x=>x.n==='PIASKOWA'),{H,S}=G;S.hover=false;const n=new G.THREE.Vector3(0,1,0);H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+F.tH(b,n))+.2);H.gv.set(0,0,0);H.spd=0;G.keys.KeyW=true;
   window.__bt=setInterval(()=>{try{F.W.wpn=0;F.W.cd=0;F.duel.down();F.duel.up()}catch(e){}},700)}
 };
 const results={};
 for(const [name,setup] of Object.entries(scenes)){
  await page.evaluate(setup);
  // rozgrzewka: 20-80 klatek (maks. ok. 10 s) bez pomiaru (kompilacja shaderow, doladowanie modeli/LOD)
  await page.evaluate(()=>{const gl=G.renderer.getContext();const w0=performance.now();for(let i=0;i<80&&(i<20||performance.now()-w0<10000);i++){__M.update(1/60);G.composer.render();gl.finish()}});
  const r=await page.evaluate(([sec,minFrames])=>new Promise(res=>{
   // Jedna klatka = G.__M.update(dt) (symulacja gry) + G.composer.render() (pelny pipeline renderu) + gl.finish() (czekanie na GPU).
   // 'ts' to odstep miedzy klatkami rAF, 'work' to czas pracy klatki wraz z oczekiwaniem na GPU.
   const info=G.renderer.info;info.autoReset=false;const gl=G.renderer.getContext(),ts=[],work=[],calls=[],tris=[],mem=[];let prev=performance.now();const t=prev;
   const tick=now=>{const dt=Math.min(.05,(now-prev)/1000);ts.push(now-prev);prev=now;const w0=performance.now();
    __M.update(dt||1/60);info.reset();G.composer.render();gl.finish();work.push(performance.now()-w0);
    calls.push(info.render.calls);tris.push(info.render.triangles);if(performance.memory)mem.push(performance.memory.usedJSHeapSize);
    if((now-t<sec*1000||ts.length<minFrames)&&now-t<120000)requestAnimationFrame(tick);else{clearInterval(window.__bt);G.keys.KeyW=false;res({ts,work,calls,tris,mem,geometries:info.memory.geometries,textures:info.memory.textures})}};
   requestAnimationFrame(tick)}),[seconds,30]);
  if(r.ts.length<30)console.warn('  UWAGA: tylko',r.ts.length,'klatek w scenie',name,'(bardzo wolny renderer?)');
  const skip=Math.min(5,Math.max(0,r.ts.length-5)),work=r.work.slice(skip),iv=r.ts.slice(skip),mean=a=>a.reduce((x,y)=>x+y,0)/a.length,
   worst=[...iv].sort((a,b)=>b-a).slice(0,Math.max(1,Math.ceil(iv.length*.01)));
  results[name]={frames:iv.length,avgFps:+(1000/mean(iv)).toFixed(1),low1pctFps:+(1000/mean(worst)).toFixed(1),
   frameMs:{note:'odstep miedzy klatkami rAF (to jest czas klatki widziany przez gracza); cpuMs = praca JS+submit klatki',avg:+mean(iv).toFixed(2),p95:+pct(iv,95).toFixed(2),p99:+pct(iv,99).toFixed(2),max:+Math.max(...iv).toFixed(2)},
   cpuMs:{avg:+mean(work).toFixed(2),p95:+pct(work,95).toFixed(2),p99:+pct(work,99).toFixed(2)},
   drawCalls:{avg:Math.round(r.calls.slice(skip).reduce((a,b)=>a+b,0)/Math.max(1,r.calls.length-skip)),max:Math.max(...r.calls)},triangles:{avg:Math.round(r.tris.slice(skip).reduce((a,b)=>a+b,0)/Math.max(1,r.tris.length-skip)),max:Math.max(...r.tris)},
   jsHeapMB:{avg:r.mem.length?+(r.mem.reduce((a,b)=>a+b,0)/r.mem.length/1048576).toFixed(1):null,max:r.mem.length?+(Math.max(...r.mem)/1048576).toFixed(1):null},geometries:r.geometries,textures:r.textures};
 }
 const doc={label,requestedMode:mode,when:new Date().toISOString(),commit:(()=>{try{return require('node:child_process').execSync('git rev-parse --short HEAD',{cwd:root}).toString().trim()}catch(e){return null}})(),
  host:{cpu:os.cpus()[0]?.model,cores:os.cpus().length,ramGB:+(os.totalmem()/2**30).toFixed(1),platform:os.platform()},gl:env,viewport:[W,H],secondsPerScene:seconds,scenes:results,pageErrors:errors.slice(0,5)};
 fs.mkdirSync(out,{recursive:true});const f=path.join(out,`${label}-${new Date().toISOString().replace(/[:.]/g,'-')}.json`);fs.writeFileSync(f,JSON.stringify(doc,null,1));
 console.log('\nScena'.padEnd(16),'FPS(rAF)'.padStart(9),'1%low'.padStart(7),'avg ms'.padStart(8),'p95'.padStart(7),'p99'.padStart(7),'calls'.padStart(7),'tris'.padStart(9),'JS MB'.padStart(7));
 for(const [n,r] of Object.entries(results))console.log(n.padEnd(15),String(r.avgFps).padStart(9),String(r.low1pctFps).padStart(7),String(r.frameMs.avg).padStart(8),String(r.frameMs.p95).padStart(7),String(r.frameMs.p99).padStart(7),String(r.drawCalls.avg).padStart(7),String(r.triangles.avg).padStart(9),String(r.jsHeapMB.avg).padStart(7));
 console.log('\nZapisano',f);if(errors.length)console.log('Bledy strony:',errors.slice(0,3));
 await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1)});
