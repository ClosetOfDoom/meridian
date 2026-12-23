'use strict';
// MERIDIAN – powtarzalny benchmark gry w prawdziwej petli klatek (renderer.setAnimationLoop gry, bez __NORAF/__NOREN).
//
//   node tools/bench/run.cjs [--scenes=1,2,lot,...] [--runs=3] [--warm=4] [--seconds=12] [--headless]
//                            [--url=http://127.0.0.1:4182/] [--size=1920x1080] [--out=plik.json] [--md=plik.md] [--raw=katalog]
//
// Wymaga serwera gry (node test/serve.mjs <repo> 4182), NODE_PATH z playwright, opcjonalnie MERIDIAN_THREE (lokalne three r160
// zamiast CDN). Przegladarka: Chrome z systemu (channel 'chrome'); domyslnie okno widoczne (prawdziwy vsync ekranu),
// --headless: Chrome bez okna (tez GPU; wynik oznaczony). --chromium=sciezka: inny plik wykonywalny.
//
// Co mierzy (kazda scena w swiezej przegladarce, kazdy przebieg osobno, potem agregacja po przebiegach):
//  - czas klatki = roznice znacznikow rAF przekazywanych do petli gry (mediana, p95, p99, 5 najdluzszych z chwila wystapienia),
//  - CPU calego callbacku klatki (__M.frame: update + render), render CPU = G.composer.render (owiniety), dodatkowe
//    renderer.render poza composerem (np. przebiegi cieni, podglady) osobno, symulacja = calosc - composer - dodatkowe,
//  - czas GPU klatki z EXT_disjoint_timer_query_webgl2 (TIME_ELAPSED wokol calego callbacku; odrzucane przy GPU_DISJOINT),
//  - draw calls / trojkaty / punkty / linie na klatke (renderer.info.autoReset=false, reset na poczatku klatki),
//  - renderer.info.memory (geometrie, tekstury), liczba programow, obiekty sceny (traverse raz na sekunde, po pomiarze klatki),
//  - zywe czastki (G._P.pLife>0) i odlamki floty, sterta JS (performance.memory) na poczatku, koncu i maksimum,
//  - watchdog petli (tools/watchdog.cjs): STALL/HANG, dlugie zadania, wyjatki; bledy strony; obciazenie komputera
//    (procesy chrome/blender/node, zajetosc CPU systemu w oknie pomiaru).
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const {chromium}=require('playwright');
const {watchdog}=require('../watchdog.cjs');
const {scenes:ALL}=require('./scenes.cjs');

const argv=process.argv.slice(2),arg=(k,d)=>{const a=argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):(argv.includes('--'+k)?true:d)};
const runs=+arg('runs',3),warm=+arg('warm',4),seconds=+arg('seconds',12),headless=!!arg('headless',false);
const [W,Hh]=String(arg('size','1920x1080')).split('x').map(Number);
const base=new URL(arg('url','http://127.0.0.1:4182/'));base.searchParams.set('test','1');
if(!['127.0.0.1','localhost','[::1]'].includes(base.hostname))throw Error('Tylko lokalny serwer');
const pick=String(arg('scenes','all'));
const scenes=pick==='all'?ALL:pick.split(',').map(s=>ALL.find(x=>String(x.id)===s||x.key===s)||(()=>{throw Error('Nieznana scena '+s)})());
const root=path.resolve(__dirname,'..','..');
const stamp=new Date().toISOString().replace(/[:.]/g,'-').slice(0,19);
const label=headless?'chrome-headless':'chrome-okno';
const out=path.resolve(arg('out',path.join(__dirname,'results',`${label}-${stamp}.json`)));
const md=arg('md',out.replace(/\.json$/,'.md'));
const raw=arg('raw',null);

// ---------- instrumentacja w stronie (instalowana po starcie gry; nie zmienia kodu gry) ----------
function install(){
 const r=G.renderer,gl=r.getContext(),info=r.info,comp=G.composer;
 const B=window.__bench={on:false,t0:0};
 info.autoReset=false;
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');B.gpuExt=!!ext;
 let inComp=0,compMs=0,extraMs=0;
 const cr=comp.render;comp.render=function(...a){inComp++;const s=performance.now();try{return cr.apply(this,a)}finally{compMs+=performance.now()-s;inComp--}};
 const rr=r.render;r.render=function(s,c){if(inComp)return rr.call(this,s,c);const t=performance.now();try{return rr.call(this,s,c)}finally{extraMs+=performance.now()-t}};
 const pend=[];
 const poll=()=>{while(pend.length){const [q,on]=pend[0];if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))break;const dis=gl.getParameter(ext.GPU_DISJOINT_EXT),ns=gl.getQueryParameter(q,gl.QUERY_RESULT);pend.shift();gl.deleteQuery(q);if(on){if(dis)B.gpuDis++;else B.gpu.push(ns/1e6)}}};
 const P=G._P;
 const sample=()=>{let n=0,vis=0;G.scene.traverse(o=>{n++;if(o.visible&&(o.isMesh||o.isPoints||o.isLine||o.isSprite))vis++});
  let parts=0;const L=G._P.pLife;for(let i=0;i<L.length;i++)if(L[i]>0)parts++;
  B.obj.push(n);B.vis.push(vis);B.parts.push(parts);B.deb.push(F.fleet?.debris?.length??0);if(performance.memory){const m=performance.memory.usedJSHeapSize;B.heapMax=Math.max(B.heapMax,m)}};
 let prev=0,lastS=0;
 r.setAnimationLoop(t=>{
  if(ext)poll();
  const on=B.on;info.reset();compMs=0;extraMs=0;
  let q=null;if(ext&&on){q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q)}
  const s=performance.now();__M.frame(t);const e=performance.now();
  if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);pend.push([q,on])}
  if(on){
   if(prev)B.iv.push(+(t-prev).toFixed(3));B.at.push(+((t-B.t0)/1000).toFixed(3));
   B.cpu.push(+(e-s).toFixed(3));B.comp.push(+compMs.toFixed(3));B.extra.push(+extraMs.toFixed(3));
   B.calls.push(info.render.calls);B.tris.push(info.render.triangles);B.pts.push(info.render.points);B.lines.push(info.render.lines);
   if(t-lastS>1000){lastS=t;sample()}
  }
  prev=t});
 try{new PerformanceObserver(l=>{for(const x of l.getEntries())if(B.long&&x.startTime>=B.t0&&(!B.t1||x.startTime<=B.t1))B.long.push([+x.duration.toFixed(0),+((x.startTime-B.t0)/1000).toFixed(2)])}).observe({type:'longtask'})}catch(_){}
 B.begin=()=>{Object.assign(B,{long:[],iv:[],at:[],cpu:[],comp:[],extra:[],calls:[],tris:[],pts:[],lines:[],gpu:[],gpuDis:0,obj:[],vis:[],parts:[],deb:[],heap0:performance.memory?.usedJSHeapSize??null,heapMax:0,t0:performance.now(),t1:0,on:true});lastS=0};
 B.end=()=>{B.on=false;B.t1=performance.now();const m=info.memory;return new Promise(res=>setTimeout(()=>{if(ext)poll();
  res({long:B.long,iv:B.iv,at:B.at,cpu:B.cpu,comp:B.comp,extra:B.extra,calls:B.calls,tris:B.tris,pts:B.pts,lines:B.lines,gpu:B.gpu,gpuDis:B.gpuDis,gpuExt:B.gpuExt,obj:B.obj,vis:B.vis,parts:B.parts,deb:B.deb,
   heap0:B.heap0,heap1:performance.memory?.usedJSHeapSize??null,heapMax:B.heapMax,geometries:m.geometries,textures:m.textures,programs:info.programs?.length??null,
   canvas:[r.domElement.width,r.domElement.height],pixelRatio:r.getPixelRatio(),dpr:devicePixelRatio})},300))};
 return {gpuExt:!!ext};
}

// ---------- statystyki ----------
const sorted=a=>[...a].sort((x,y)=>x-y);
const q=(a,p)=>{if(!a.length)return null;const s=sorted(a);return s[Math.min(s.length-1,Math.max(0,Math.ceil(p/100*s.length)-1))]};
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const r2=x=>x==null?null:Math.round(x*100)/100;
function stats(d){
 const sim=d.cpu.map((c,i)=>Math.max(0,c-d.comp[i]-d.extra[i]));
 const top=d.iv.map((v,i)=>[v,d.at[i+1]??null]).sort((a,b)=>b[0]-a[0]).slice(0,5).map(([v,t])=>({ms:r2(v),s:t}));
 const S=a=>({med:r2(q(a,50)),p95:r2(q(a,95)),p99:r2(q(a,99)),max:r2(a.length?Math.max(...a):null),avg:r2(mean(a))});
 return {frames:d.iv.length,fps:r2(1000/mean(d.iv)),frame:{...S(d.iv),top5:top,over16:r2(100*d.iv.filter(x=>x>16.7).length/d.iv.length),over33:r2(100*d.iv.filter(x=>x>33.4).length/d.iv.length)},
  cpu:S(d.cpu),render:S(d.comp),extraRender:S(d.extra),sim:S(sim),
  gpu:d.gpu.length?{...S(d.gpu),n:d.gpu.length,disjoint:d.gpuDis}:{n:0,disjoint:d.gpuDis,note:d.gpuExt?'brak wynikow zapytan':'EXT_disjoint_timer_query_webgl2 niedostepne'},
  calls:{med:q(d.calls,50),max:Math.max(...d.calls)},tris:{med:q(d.tris,50),max:Math.max(...d.tris)},points:q(d.pts,50),lines:q(d.lines,50),
  objects:{med:q(d.obj,50),max:d.obj.length?Math.max(...d.obj):null},visibleDrawables:q(d.vis,50),particles:{med:q(d.parts,50),max:d.parts.length?Math.max(...d.parts):null},debris:{max:d.deb.length?Math.max(...d.deb):null},
  heapMB:{start:d.heap0&&r2(d.heap0/2**20),end:d.heap1&&r2(d.heap1/2**20),max:d.heapMax&&r2(d.heapMax/2**20),delta:d.heap0&&r2((d.heap1-d.heap0)/2**20)},
  longTasks:{n:d.long.length,sumMs:d.long.reduce((a,x)=>a+x[0],0),top:[...d.long].sort((a,b)=>b[0]-a[0]).slice(0,5)},geometries:d.geometries,textures:d.textures,programs:d.programs,canvas:d.canvas,pixelRatio:d.pixelRatio,dpr:d.dpr};
}
function load(){
 let tl='';try{tl=cp.execSync('tasklist /FO CSV /NH',{encoding:'utf8',stdio:['ignore','pipe','ignore']})}catch(_){}
 const c=n=>tl.split('\n').filter(l=>l.toLowerCase().startsWith('"'+n)).length;
 return {chrome:c('chrome.exe'),blender:c('blender.exe'),node:c('node.exe')};
}
const cpuT=()=>os.cpus().map(c=>c.times);
const busy=(a,b)=>{let idle=0,tot=0;b.forEach((t,i)=>{const p=a[i];const d=k=>t[k]-p[k];idle+=d('idle');tot+=d('user')+d('nice')+d('sys')+d('idle')+d('irq')});return r2(100*(1-idle/tot))};

async function runScene(sc,run,browserInfo){
 const opts={channel:arg('chromium')?undefined:'chrome',executablePath:arg('chromium')||undefined,headless,
  args:['--enable-precise-memory-info','--autoplay-policy=no-user-gesture-required','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-features=CalculateNativeWinOcclusion',...(headless?['--use-angle=d3d11']:[]),`--window-size=${W},${Hh+140}`,'--window-position=0,0']};
 const browser=await chromium.launch(opts);
 const errors=[],note={};const t0=Date.now();
 try{
  const page=await browser.newPage({viewport:{width:W,height:Hh}});page.setDefaultTimeout(180000);
  page.on('pageerror',e=>errors.push(String(e.message).slice(0,300)));
  page.on('console',m=>{if(m.type()==='error'&&!/404|favicon/.test(m.text()))errors.push(m.text().slice(0,300))});
  if(process.env.MERIDIAN_THREE)await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'text/javascript'}})});
  const wd=await watchdog(page,{stallMs:2000,hangMs:8000});
  await page.goto(base.href,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await page.evaluate(()=>window.__M.startFree());
  await page.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
  await page.waitForFunction(()=>F.cosmos?.protos?._ready&&F.fleet&&F.ships.length>0&&F.life,null,{timeout:120000});
  await wd.start();
  const inst=await page.evaluate(install);
  if(!browserInfo.gl)browserInfo.gl=await page.evaluate(()=>{const gl=G.renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),vendor:e?gl.getParameter(e.UNMASKED_VENDOR_WEBGL):'',ua:navigator.userAgent,screen:[screen.width,screen.height],dpr:devicePixelRatio}});
  browserInfo.version=browser.version();browserInfo.gpuTimer=inst.gpuExt;
  const h={note,ev:(f,a)=>page.evaluate(f,a),wait:ms=>page.waitForTimeout(ms),center:async()=>{const b=await page.locator('#c').boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}}};
  await sc.setup(page,h);
  await page.waitForTimeout(warm*1000);
  const ld=load(),c0=cpuT();
  await page.evaluate(()=>__bench.begin());
  if(sc.act)await sc.act(page,h,seconds*1000);else await page.waitForTimeout(seconds*1000);
  const d=await page.evaluate(()=>__bench.end());
  const cpuBusy=busy(c0,cpuT());
  const chk=await sc.check(page).catch(e=>({blad:e.message}));
  const rep=await wd.stop();
  for(const k of ['KeyW','ShiftLeft'])await page.keyboard.up(k).catch(()=>{});
  if(raw){fs.mkdirSync(raw,{recursive:true});fs.writeFileSync(path.join(raw,`${label}-${sc.key}-r${run}.json`),JSON.stringify(d))}
  return {ok:true,secs:Math.round((Date.now()-t0)/1000),stats:stats(d),check:{...chk,...note},load:{...ld,cpuBusyPct:cpuBusy},
   watchdog:{freeze:rep.freeze,events:rep.events.map(e=>({type:e.type,ms:e.ms,sinceMs:e.sinceMs,stack:e.stack?.slice(0,6)})),longCount:rep.page?.longCount??null,longTop:rep.page?.longTop??[],longSumMs:rep.page?.longSumMs??null},errors:errors.slice(0,8)};
 }catch(e){return {ok:false,error:String(e.message).slice(0,500),errors:errors.slice(0,8),check:note}}
 finally{await browser.close().catch(()=>{})}
}

const med=a=>{const v=a.filter(x=>x!=null);return v.length?q(v,50):null};
const rng=a=>{const v=a.filter(x=>x!=null);return v.length?[Math.min(...v),Math.max(...v)]:null};
function aggregate(rs){
 const ok=rs.filter(r=>r.ok).map(r=>r.stats);if(!ok.length)return null;
 const g=f=>{const v=ok.map(f);return {med:med(v),min:rng(v)?.[0]??null,max:rng(v)?.[1]??null}};
 return {runs:ok.length,fps:g(s=>s.fps),frameMed:g(s=>s.frame.med),frameP95:g(s=>s.frame.p95),frameP99:g(s=>s.frame.p99),frameMax:g(s=>s.frame.max),over16:g(s=>s.frame.over16),
  cpuMed:g(s=>s.cpu.med),cpuP95:g(s=>s.cpu.p95),simMed:g(s=>s.sim.med),simP95:g(s=>s.sim.p95),renderMed:g(s=>s.render.med),renderP95:g(s=>s.render.p95),extraMed:g(s=>s.extraRender.med),
  gpuMed:g(s=>s.gpu.med??null),gpuP95:g(s=>s.gpu.p95??null),calls:g(s=>s.calls.med),callsMax:g(s=>s.calls.max),tris:g(s=>s.tris.med),trisMax:g(s=>s.tris.max),
  objects:g(s=>s.objects.med),particlesMax:g(s=>s.particles.max),heapDelta:g(s=>s.heapMB.delta),geometries:g(s=>s.geometries),textures:g(s=>s.textures),programs:g(s=>s.programs),
  freezes:rs.filter(r=>r.ok&&r.watchdog.freeze).length,longTasks:rs.filter(r=>r.ok).reduce((a,r)=>a+(r.stats.longTasks.n||0),0),failed:rs.filter(r=>!r.ok).length};
}
const f=(x,d=1)=>x==null?'n/a':(+x).toFixed(d);
const fr=(o,d=1)=>o.med==null?'n/a':o.min===o.max?f(o.med,d):`${f(o.med,d)} (${f(o.min,d)}–${f(o.max,d)})`;
const k=x=>x==null?'n/a':x>=1e6?(x/1e6).toFixed(2)+' M':x>=1e3?(x/1e3).toFixed(0)+' k':String(x);
function table(res){
 const L=['| # | Scena | FPS | klatka med ms | p95 ms | p99 ms | max ms | >16,7 ms % | CPU med/p95 ms | sym med | render med | GPU med/p95 ms | draw calls med (max) | trojkaty med (max) | obiekty | czastki max | sterta Δ MB | dl. zadania | zamrozenia |','|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|'];
 for(const s of res){const a=s.agg;if(!a){L.push(`| ${s.id} | ${s.name} | BLAD: ${s.runs.map(r=>r.error).join('; ')} |`);continue}
  L.push(`| ${s.id} | ${s.name} | ${fr(a.fps)} | ${fr(a.frameMed,2)} | ${fr(a.frameP95)} | ${fr(a.frameP99)} | ${fr(a.frameMax)} | ${fr(a.over16)} | ${f(a.cpuMed.med,2)} / ${f(a.cpuP95.med,2)} | ${f(a.simMed.med,2)} | ${f(a.renderMed.med,2)} | ${f(a.gpuMed.med,2)} / ${f(a.gpuP95.med,2)} | ${k(a.calls.med)} (${k(a.callsMax.max)}) | ${k(a.tris.med)} (${k(a.trisMax.max)}) | ${k(a.objects.med)} | ${k(a.particlesMax.max)} | ${fr(a.heapDelta)} | ${a.longTasks} | ${a.freezes}/${a.runs}${a.failed?' (+'+a.failed+' blad)':''} |`)}
 return L.join('\n');
}

(async()=>{
 const browserInfo={};const host={cpu:os.cpus()[0]?.model,cores:os.cpus().length,ramGB:r2(os.totalmem()/2**30),os:os.release()};
 let commit=null;try{commit=cp.execSync('git rev-parse --short HEAD',{cwd:root,encoding:'utf8'}).trim()}catch(_){}
 const res=scenes.map(s=>({id:s.id,key:s.key,name:s.name,runs:[]}));
 console.log(`MERIDIAN bench: ${label}, ${W}x${Hh}, ${runs}x przebieg, rozgrzewka ${warm} s, pomiar ${seconds} s, sceny: ${scenes.map(s=>s.key).join(',')}`);
 for(let r=1;r<=runs;r++)for(const [i,sc] of scenes.entries()){
  const x=await runScene(sc,r,browserInfo);res[i].runs.push(x);
  const s=x.stats;console.log(`[${r}/${runs}] ${sc.id} ${sc.key}: `+(x.ok?`fps ${s.fps} med ${s.frame.med} p95 ${s.frame.p95} p99 ${s.frame.p99} max ${s.frame.max} | cpu ${s.cpu.med}/${s.cpu.p95} sim ${s.sim.med} render ${s.render.med} | gpu ${s.gpu.med??'n/a'}/${s.gpu.p95??'n/a'} | calls ${s.calls.med} tris ${s.tris.med} | wd ${x.watchdog.freeze?'ZAMROZENIE':'ok'} long ${s.longTasks.n} | ${JSON.stringify(x.check)} | load ${JSON.stringify(x.load)} | err ${x.errors.length}`:`BLAD ${x.error}`));
 }
 for(const s of res)s.agg=aggregate(s.runs);
 const doc={label,when:new Date().toISOString(),commit,host,browser:browserInfo,viewport:[W,Hh],headless,runs,warmS:warm,measureS:seconds,
  vsyncNote:'rAF zsynchronizowany z ekranem (144 Hz na tym laptopie, takze w trybie headless); czas klatki ponizej 6,9 ms jest niemozliwy',scenes:res};
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(doc));
 const t=table(res);
 const det=res.map(s=>`### ${s.id}. ${s.name}\n`+s.runs.map((r,i)=>r.ok?`- przebieg ${i+1}: 5 najdluzszych klatek ${r.stats.frame.top5.map(x=>x.ms+' ms @'+x.s+' s').join(', ')}; dlugie zadania ${r.stats.longTasks.n} (suma ${r.stats.longTasks.sumMs} ms; ${r.stats.longTasks.top.map(x=>x[0]+' ms @'+x[1]+' s').join(', ')||'-'}); GPU n=${r.stats.gpu.n} disjoint=${r.stats.gpu.disjoint}; geometrie ${r.stats.geometries}, tekstury ${r.stats.textures}, programy ${r.stats.programs}; sterta ${r.stats.heapMB.start}->${r.stats.heapMB.end} MB (max ${r.stats.heapMB.max}); dowod ${JSON.stringify(r.check)}; obciazenie ${JSON.stringify(r.load)}; watchdog ${r.watchdog.freeze?'ZAMROZENIE '+JSON.stringify(r.watchdog.events):'ok'}; bledy ${r.errors.length?JSON.stringify(r.errors):'brak'}`:`- przebieg ${i+1}: BLAD ${r.error}`).join('\n')).join('\n\n');
 fs.writeFileSync(md,`# MERIDIAN bench ${label} ${doc.when}\n\nCommit ${commit}, ${browserInfo.gl?.renderer}, Chrome ${browserInfo.version}, ${W}x${Hh}, ${runs} przebiegi, rozgrzewka ${warm} s, pomiar ${seconds} s. Wartosc = mediana przebiegow (min–max).\n\n${t}\n\n## Szczegoly przebiegow\n\n${det}\n`);
 console.log('\n'+t+'\n\nZapisano',out,'i',md);
})().catch(e=>{console.error(e);process.exitCode=1});
