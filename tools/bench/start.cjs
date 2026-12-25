'use strict';
/* Zimny start i rozgrzana gra osobno, w tej samej sesji i w tym samym miejscu (bohater leci prosto przed siebie).
   node tools/bench/start.cjs <url> [--runs 3] [--json plik]
   zimny  = pierwsze 15 s po kliknięciu startu (wczytywanie modeli, kompilacja shaderów, tekstury), świeża przeglądarka z pustą pamięcią shaderów
   ciepły = 20 s od 35. sekundy. Przy każdej klatce > 100 ms: ile z niej zajął JavaScript i ile powstało programów oraz tekstur. */
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const url=process.argv[2],opt=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1]};
const kill=setTimeout(()=>{console.log('LIMIT');process.exit(2)},(+opt('runs',3))*150000);
const one=async()=>{const b=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=d3d11','--disable-gpu-shader-disk-cache']});try{const p=await b.newPage({viewport:{width:1920,height:1080}});p.setDefaultTimeout(90000);const err=[];p.on('pageerror',e=>err.push(e.message));
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:path.join(process.env.MERIDIAN_THREE,r.request().url().split('@0.160.0/')[1].split('?')[0]),headers:{'Access-Control-Allow-Origin':'*','content-type':'text/javascript'}}));
 await p.addInitScript(()=>{window.__L=[];new PerformanceObserver(l=>{for(const e of l.getEntries())__L.push([e.startTime,e.duration])}).observe({type:'longtask'});let q=0;window.__g=[];const f=t=>{const i=window.G?.renderer?.info;__g.push([t,q?t-q:0,i?.programs?.length||0,i?.memory.textures||0]);q=t;requestAnimationFrame(f)};requestAnimationFrame(f)});
 await p.goto(url,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);const menu=await p.evaluate(()=>performance.now());await p.evaluate(()=>{window.__s=performance.now();__M.startFree()});
 await p.waitForFunction(()=>window.F?.W&&G.S.running&&F.ships?.length>0);const play=await p.evaluate(()=>performance.now()-__s);await p.keyboard.down('KeyW');await p.waitForTimeout(56000);
 const r=await p.evaluate(()=>{const w=(a,z)=>{const g=__g.filter((x,i)=>i&&x[0]-__s>=a&&x[0]-__s<z),v=g.map(x=>x[1]).sort((x,y)=>x-y),q=k=>+(v[Math.max(0,Math.ceil(k*v.length)-1)]||0).toFixed(1);
   const big=[];for(let i=1;i<__g.length;i++){const [t,d,pr,tx]=__g[i];if(t-__s<a||t-__s>=z||d<100)continue;const js=__L.reduce((s,[u,e])=>s+Math.max(0,Math.min(u+e,t)-Math.max(u,t-d)),0);big.push({s:+((t-__s)/1000).toFixed(1),ms:Math.round(d),js:Math.round(js),programy:pr-__g[Math.max(0,i-1)][2],tekstury:tx-__g[Math.max(0,i-1)][3]})}
   return {fps:+(1000*v.length/v.reduce((s,x)=>s+x,0)).toFixed(1),p50:q(.5),p95:q(.95),p99:q(.99),max:q(1),ponad50:v.filter(x=>x>50).length,dlugie:big}};return {zimny:w(0,15000),cieply:w(35000,55000)}});
 return {menuMs:Math.round(menu),doGryMs:Math.round(play),...r,bledy:err}}finally{await b.close()}};
(async()=>{const R=[];for(let i=0;i<+opt('runs',3);i++){const r=await one();R.push(r);const f=x=>`${x.fps} FPS p50 ${x.p50} p95 ${x.p95} p99 ${x.p99} max ${x.max} >50 ms: ${x.ponad50}`;
  console.log(`menu ${r.menuMs} ms, gra po ${r.doGryMs} ms\n  zimny  ${f(r.zimny)}\n    ${r.zimny.dlugie.map(d=>`${d.s}s:${d.ms}(js ${d.js}, prog +${d.programy}, tex +${d.tekstury})`).join('  ')}\n  ciepły ${f(r.cieply)}  ${JSON.stringify(r.cieply.dlugie)}${r.bledy.length?'\n  BŁĘDY '+r.bledy[0]:''}`)}
 if(opt('json'))fs.writeFileSync(opt('json'),JSON.stringify(R,null,1));clearTimeout(kill);process.exit(0)})().catch(e=>{console.error(e.message);process.exit(1)});
