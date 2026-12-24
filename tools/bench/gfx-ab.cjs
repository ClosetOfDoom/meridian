'use strict';
// Koszt presetów grafiki w jednej stronie i tej samej scenie: presety przełączane na przemian (kolejność obracana co rundę),
// więc obce obciążenie GPU/CPU rozkłada się na wszystkie po równo. Prawdziwa pętla klatek, domyślnie 1920x1080, GPU z EXT_disjoint_timer_query_webgl2.
//   node tools/bench/gfx-ab.cjs --url=http://127.0.0.1:4173/ [--scenes=lot,dzungla,...] [--rounds=6] [--settle=600] [--ms=1400] [--size=3840x2160] [--out=plik.json]
// Uwaga: TIME_ELAPSED obejmuje czekanie GPU na polecenia z CPU, więc gdy ogranicza CPU, różnice między presetami są w 1080p zaniżone;
// --size=3840x2160 (te same polecenia, 4x więcej pikseli) pokazuje koszt samego GPU.
// Wymaga jak run.cjs: NODE_PATH z playwright, Chrome, opcjonalnie MERIDIAN_THREE. Kod wyjścia 1, gdy scena padnie albo brak pomiaru GPU.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {chromium}=require('playwright'),{scenes:ALL}=require('./scenes.cjs');
const arg=(k,d)=>{const a=process.argv.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):d};
const PRE=arg('presets','low,medium,high,ultra').split(','),rounds=+arg('rounds',6),settle=+arg('settle',600),ms=+arg('ms',1400);
const pick=arg('scenes','lot,dzungla,osada,walka,lewiatan,destrukcja').split(',').map(k=>ALL.find(s=>s.key===k||String(s.id)===k)||(()=>{throw Error('Nieznana scena '+k)})());
const [VW,VH]=arg('size','1920x1080').split('x').map(Number);
const base=new URL(arg('url','http://127.0.0.1:4182/'));base.searchParams.set('test','1');
if(!['127.0.0.1','localhost'].includes(base.hostname))throw Error('Tylko lokalny serwer');
function install(){
 const r=G.renderer,gl=r.getContext(),info=r.info,ext=gl.getExtension('EXT_disjoint_timer_query_webgl2'),pend=[],A=window.__ab={cur:null,ext:!!ext};
 info.autoReset=false;let prev=0;
 const poll=()=>{while(pend.length){const [q,b]=pend[0];if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))break;const dis=gl.getParameter(ext.GPU_DISJOINT_EXT),ns=gl.getQueryParameter(q,gl.QUERY_RESULT);pend.shift();gl.deleteQuery(q);if(!dis)b.gpu.push(ns/1e6)}};
 r.setAnimationLoop(t=>{if(ext)poll();info.reset();const b=A.cur;let q=null;if(b&&ext){q=gl.createQuery();gl.beginQuery(ext.TIME_ELAPSED_EXT,q)}
  const s=performance.now();__M.frame(t);const e=performance.now();if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);pend.push([q,b])}
  if(b){if(prev)b.frame.push(t-prev);b.cpu.push(e-s);b.calls.push(info.render.calls);b.tris.push(info.render.triangles)}prev=b?t:0});
 A.run=async(P,rounds,settle,ms)=>{const w=x=>new Promise(f=>setTimeout(f,x)),R={};for(const p of P)R[p]={frame:[],cpu:[],gpu:[],calls:[],tris:[],med:[]};
  for(const p of P){G.gfx.setPreset(p,false);await w(900)} // rozgrzewka: kompilacja wariantów poza pomiarem
  for(let i=0;i<rounds;i++)for(let j=0;j<P.length;j++){const p=P[(i+j)%P.length],b=R[p],n=b.gpu.length;G.gfx.setPreset(p,false);await w(settle);A.cur=b;await w(ms);A.cur=null;await w(120);const s=b.gpu.slice(n).sort((x,y)=>x-y);if(s.length)b.med.push(s[s.length>>1])}
  return R};
}
const q=(a,p)=>{const s=[...a].sort((x,y)=>x-y);return s.length?s[Math.min(s.length-1,Math.max(0,Math.ceil(p/100*s.length)-1))]:NaN},c=(x,d=1)=>Number.isFinite(x)?x.toFixed(d).replace('.',','):'–';
const cpuT=()=>os.cpus().reduce((a,x)=>{const t=x.times;return [a[0]+t.idle,a[1]+t.idle+t.user+t.sys+t.nice+t.irq]},[0,0]);
(async()=>{let bad=0;const doc=[],N={low:'Niska',medium:'Średnia',high:'Wysoka',ultra:'Ultra'};
 console.log('| Scena | Preset | klatek | klatka med / p95 / p99 ms | CPU med / p95 / p99 ms | GPU med / p95 / p99 ms | GPU: mediana rund (min–max) | draw calls | trójkąty mln | CPU komputera |\n|---|---|---|---|---|---|---|---|---|---|');
 for(const sc of pick){const br=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,channel:process.env.MERIDIAN_CHROME?undefined:'chrome',args:['--use-angle=d3d11','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required','--disable-renderer-backgrounding','--disable-background-timer-throttling']});
  try{const page=await br.newPage({viewport:{width:VW,height:VH}});page.setDefaultTimeout(300000);
   if(process.env.MERIDIAN_THREE)await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'text/javascript'}})});
   await page.goto(base.href,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await page.evaluate(()=>__M.startFree());
   await page.waitForFunction(()=>window.F?.W&&G.S.running&&F.cosmos?.protos?._ready&&F.fleet&&F.ships.length>0&&F.life);await page.evaluate(install);
   const h={note:{},ev:(f,a)=>page.evaluate(f,a),wait:x=>page.waitForTimeout(x),center:async()=>{const b=await page.locator('#c').boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}}};
   await sc.setup(page,h);await page.waitForTimeout(2500);
   const total=PRE.length*(900+rounds*(settle+ms+120))+1500,t0=cpuT();let actErr=null;
   const act=sc.act?Promise.resolve(sc.act(page,h,total)).catch(e=>{actErr=e}):null;
   const R=await page.evaluate(([P,r,s,m])=>__ab.run(P,r,s,m),[PRE,rounds,settle,ms]);await act;const t1=cpuT(),busy=100*(1-(t1[0]-t0[0])/(t1[1]-t0[1]));
   if(actErr){bad++;console.error('UWAGA '+sc.key+': sterowanie sceny przerwane: '+actErr.message.slice(0,160))}
   for(const p of PRE){const b=R[p];if(!b.gpu.length)bad++;
    console.log(`| ${sc.key} | ${N[p]||p} | ${b.frame.length} | ${c(q(b.frame,50))} / ${c(q(b.frame,95))} / ${c(q(b.frame,99))} | ${c(q(b.cpu,50))} / ${c(q(b.cpu,95))} / ${c(q(b.cpu,99))} | ${c(q(b.gpu,50))} / ${c(q(b.gpu,95))} / ${c(q(b.gpu,99))} | ${c(q(b.med,50))} (${c(Math.min(...b.med))}–${c(Math.max(...b.med))}) | ${q(b.calls,50)} | ${c(q(b.tris,50)/1e6)} | ${busy.toFixed(0)} % |`)}
   doc.push({scene:sc.key,busy,R})}
  catch(e){bad++;console.error('BLAD '+sc.key+': '+String(e.message).slice(0,300))}finally{await br.close()}}
 const out=arg('out',null);if(out)fs.writeFileSync(out,JSON.stringify(doc));process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
