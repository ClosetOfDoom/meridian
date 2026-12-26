'use strict';
// MERIDIAN – przycięcia: przebieg OD WEJŚCIA (nie od ustalonego stanu jak run.cjs) i przyczyna każdej długiej klatki.
//   node tools/bench/przyciecia.cjs <url> <osada|obrona|lewiatan|wszystkie> [--runs=5] [--trace] [--json=plik] [--prog=50] [--okno]
// Bez --trace: sam pomiar odstępów rAF (bez narzutu śledzenia). Z --trace: ślad Chrome (V8 + proces GPU) i rozbiór klatek > prog ms.
// Math.random z ziarnem, te same wejścia i czasy w każdym przebiegu; świeża przeglądarka na przebieg.
const {chromium}=require('playwright'),path=require('node:path'),fs=require('node:fs');
const av=process.argv.slice(2),opt=(k,d)=>{const a=av.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):av.includes('--'+k)||d};
const url=new URL(av[0]),pick=av[1]||'wszystkie',runs=+opt('runs',1),trace=!!opt('trace',false),prog=+opt('prog',50);url.searchParams.set('test','1');if(!url.searchParams.has('shadercheck'))url.searchParams.set('shadercheck','0'); // jak u gracza: sprawdzanie dziennika shaderów działa tylko w testach
if(!['127.0.0.1','localhost'].includes(url.hostname))throw Error('Tylko lokalny serwer');
const CATS=['toplevel','devtools.timeline','v8','gpu','blink.user_timing','disabled-by-default-devtools.timeline','disabled-by-default-v8.gc','disabled-by-default-v8.cpu_profiler','disabled-by-default-gpu.service','gpu.angle','disabled-by-default-gpu.angle','disabled-by-default-gpu.dawn','ui','viz','disabled-by-default-skia.shaders'];
const mark=(p,n)=>p.evaluate(n=>{performance.mark('ETAP '+n);__cut.etap=n},n);
const doOsady=async p=>{if(!await p.evaluate(()=>F.life.travel(0)))throw Error('travel odrzucone');
 await p.waitForFunction(()=>F.landed&&!F.life.trip&&F.life.zone?.people?.length,null,{timeout:60000})};
const SC={
 async osada(p){await mark(p,'zejscie');await doOsady(p);await mark(p,'spacer');
  await p.evaluate(()=>{const z=F.life.zone;G.H.pos.copy(z.people[0].world);G.H.gv.setScalar(0);G.S.aim=false});await p.mouse.move(800,450);
  for(let i=0;i<6;i++){await p.keyboard.down('KeyW');await p.waitForTimeout(1500);await p.keyboard.up('KeyW');await p.mouse.move(800+120*(i%2?1:-1),450,{steps:8});await p.waitForTimeout(500)}
  return p.evaluate(()=>({strefa:F.landed?.n,ludzie:F.life.zone?.people?.length}))},
 async obrona(p){await doOsady(p);await p.waitForTimeout(4000);await p.evaluate(()=>__cut.start());await mark(p,'najazd');
  await p.evaluate(()=>{G.S.aim=false;F.W.wpn=2;F.W.mode=0;window.__aim=()=>{const {H}=G,z=F.life.zone,n=H.pos.clone().sub(F.landed.ctr).normalize();let best=null,bd=1e9;
   for(const o of z.people)if(o.raid&&o.hp>0&&o.world){const d=o.world.distanceTo(H.pos);if(d<bd){bd=d;best=o}}if(!best)return -1;F.hd?.copy(best.world.clone().sub(H.pos).projectOnPlane(n).normalize());return bd}});
  let n=0;for(let k=0;k<6&&!n;k++){await p.evaluate(()=>{const z=F.life.zone;G.H.pos.copy(z.people[0].world);G.H.gv.setScalar(0)});await p.waitForTimeout(100);await p.keyboard.press('Digit7');await p.waitForTimeout(300);n=await p.evaluate(()=>F.life.zone.people.filter(o=>o.raid&&o.hp>0).length)}
  await p.mouse.move(800,450);const t0=Date.now();while(Date.now()-t0<20000){const d=await p.evaluate(()=>__aim());if(d<0)await p.waitForTimeout(250);else if(d>11){await p.keyboard.down('KeyW');await p.waitForTimeout(250);await p.keyboard.up('KeyW')}else{await p.mouse.down();await p.waitForTimeout(80);await p.mouse.up();await p.waitForTimeout(420)}}
  return {najezdzcy:n,...await p.evaluate(()=>({zywi:F.life.zone.people.filter(o=>o.raid&&o.hp>0).length}))}},
 async lewiatan(p){await p.waitForFunction(()=>F.bhs.length>0);await mark(p,'przyzwanie');await p.keyboard.press('Digit8');await p.waitForTimeout(1200);await p.mouse.move(800,450);
  for(let i=0;i<4;i++){await p.mouse.down({button:'right'});await p.waitForTimeout(150);await p.mouse.down();await p.waitForTimeout(2600);await p.mouse.up();await p.waitForTimeout(200);await p.mouse.up({button:'right'});
   if(await p.waitForFunction(()=>!!F.boss,null,{timeout:8000}).then(()=>1,()=>0))break}
  await p.waitForFunction(()=>F.boss&&F.boss.state!=='emerge'&&F.boss.state!=='sink',null,{timeout:30000});
  await p.evaluate(()=>{window.__st=[];window.__iv=setInterval(()=>{G.S.hp=100;const b=F.boss;if(!b)return;const k=(b.encounter?.phase)+':'+b.state;if(__st.at(-1)!==k){__st.push(k);performance.mark('ETAP '+k);__cut.etap=k}},50)});
  // trzy fazy i śmierć: równe porcje obrażeń (prawdziwa droga b.encounter.hit), faza trwa ok. 9 s
  const t0=Date.now();while(Date.now()-t0<45000){const w=await p.evaluate(()=>{const b=F.boss;if(!b)return 0;const {THREE:T,H}=G;H.q.setFromUnitVectors(new T.Vector3(0,0,1),b.pos.clone().sub(H.pos).normalize());b.encounter?.hit(Math.max(1,(b.max||b.hpMax||100)/60),b.pos.clone());return 1});if(!w)break;await p.waitForTimeout(450)}
  await p.waitForTimeout(3000);return p.evaluate(()=>{clearInterval(__iv);return {zywy:!!F.boss,stany:__st}})}
};
function analyse(ev,all){
 const nm={},pn={};for(const e of ev){if(e.name==='thread_name')nm[e.pid+'/'+e.tid]=e.args.name;if(e.name==='process_name')pn[e.pid]=e.args.name}
 const raf=ev.filter(e=>e.name==='FireAnimationFrame').sort((a,b)=>a.ts-b.ts),pid=raf[0].pid,tid=raf[0].tid;
 const marks=ev.filter(e=>/^ETAP /.test(e.name)).sort((a,b)=>a.ts-b.ts);
 // próbki profilera
 const nodes=new Map(),smp=[];let t=0;
 for(const e of ev.filter(e=>e.pid===pid&&(e.name==='Profile'||e.name==='ProfileChunk')).sort((a,b)=>a.ts-b.ts)){const d=e.args.data;if(e.name==='Profile'){t=d.startTime;continue}
  for(const n of d.cpuProfile?.nodes||[])nodes.set(n.id,n);const S=d.cpuProfile?.samples||[],D=d.timeDeltas||[];S.forEach((s,i)=>{t+=D[i]||0;smp.push([t,s,(D[i]||0)/1000])})}
 const fn=n=>{const c=n.callFrame;return (c.functionName||'(anon)')+(c.url?' '+c.url.split('/').pop().split('?')[0]+':'+(c.lineNumber+1):'')};
 const out=[];
 const main=raf.map(e=>e.ts).filter((x,i,a)=>!i||x-a[i-1]>1500);
 for(let i=1;i<main.length;i++){const a=main[i-1],z=main[i];if(z-a<prog*1000)continue;
  const self={},tot={};for(const [ts,id,d] of smp)if(ts>=a&&ts<z){const n=nodes.get(id);if(!n)continue;const k=fn(n);self[k]=(self[k]||0)+d;const seen=new Set;for(let q=n;q;q=nodes.get(q.parent)){const j=fn(q);if(!seen.has(j)){seen.add(j);tot[j]=(tot[j]||0)+d}}}
  const top=(o,n)=>Object.entries(o).filter(([k])=>!/^\((root|program)\)/.test(k)).sort((x,y)=>y[1]-x[1]).slice(0,n).map(([k,v])=>k+'='+v.toFixed(0));
  const agg={};for(const e of ev)if(e.ph==='X'&&e.dur>3000&&e.ts<z&&e.ts+e.dur>a){const th=(pn[e.pid]||'').slice(0,8)+'/'+(nm[e.pid+'/'+e.tid]||e.tid);if(e.pid===pid&&e.tid===tid&&!/GC|Commit|Decode/.test(e.name))continue;if(/RunTask|SimpleWatcher|mojo message|GpuVSync|^Scheduler/.test(e.name))continue;const k=th+' '+e.name;agg[k]=(agg[k]||0)+(Math.min(z,e.ts+e.dur)-Math.max(a,e.ts))/1000}
  const potoki=ev.filter(e=>e.name==='createGraphicsPipeline'&&e.ts>a-6e4&&e.ts<z).map(e=>e.args.desc);const m=marks.filter(m=>m.ts<=z).at(-1);out.push({ms:+((z-a)/1000).toFixed(0),t:+((a-main[0])/1e6).toFixed(2),etap:m?m.name.slice(5):'',self:top(self,12),tot:top(tot,all?34:22),inne:top(agg,14),potoki})}
 return out}
async function one(key){
 const b=await chromium.launch({channel:'chrome',headless:!opt('okno',false),args:['--use-angle=d3d11','--enable-precise-memory-info','--autoplay-policy=no-user-gesture-required','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding',...(opt('bez-graphite',false)?['--disable-features=SkiaGraphite']:[])]});
 try{const p=await b.newPage({viewport:{width:1600,height:900}}),err=[];p.setDefaultTimeout(120000);p.on('pageerror',e=>err.push(e.message));
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:path.join(process.env.MERIDIAN_THREE,r.request().url().split('@0.160.0/')[1].split('?')[0]),headers:{'Access-Control-Allow-Origin':'*','content-type':'text/javascript'}}));
  await p.addInitScript(()=>{let s=7;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
   const C=window.__cut={g:[],n:0,etap:'',t0:0,start(){C.g=[];C.n=0;C.sum=0;C.t0=performance.now()}};const info=()=>{const i=window.G?.renderer.info;return i?[i.programs?.length||0,i.memory.geometries,i.memory.textures]:[0,0,0]};let q=0;const f=t=>{if(q&&C.t0&&t>C.t0){C.n++;C.sum+=t-q;if(t-q>33){const a=C.h?.[0]||[],b=info(),n=['prog','geo','tex'].map((k,i)=>b[i]-a[i]?k+(b[i]>a[i]?'+':'')+(b[i]-a[i]):'').filter(Boolean).join(' ');C.g.push([Math.round(t-q),+((t-C.t0)/1000).toFixed(2),C.etap,n])}}q=t;(C.h??=[]).push(info());if(C.h.length>12)C.h.shift();requestAnimationFrame(f)};requestAnimationFrame(f)});
  if(opt('dom',false))await p.addInitScript(()=>{const L=window.__dom=[];addEventListener('DOMContentLoaded',()=>new MutationObserver(m=>{const t=performance.now();for(const x of m){const e=x.target.nodeType===3?x.target.parentElement:x.target;if(!e||L.length>4e5)continue;L.push([t,x.type==='attributes'?x.attributeName:'tekst',(e.id?'#'+e.id:'')+'.'+(e.className||'')+' <'+(e.parentElement?.id||'')+' '+(x.type==='attributes'?(e.getAttribute(x.attributeName)||'').slice(-160):e.textContent.slice(0,40))])}}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['style','class']}))});
  if(opt('gl',false))await p.addInitScript(()=>{const L=window.__gl=[],P=WebGL2RenderingContext.prototype;for(const k of ['texStorage2D','texStorage3D','texImage2D','texSubImage2D','texSubImage3D','compressedTexSubImage2D','generateMipmap','bufferData','linkProgram']){const f=P[k];P[k]=function(...a){const t=performance.now(),r=f.apply(this,a),d=performance.now()-t;if(k==='texSubImage2D'&&a[4]<=32&&a[5]<=32)return r;if(k!=='bufferData'||d>1)L.push([t,k,a.map(x=>x&&typeof x==='object'?(x.constructor.name+':'+(x.src||x.id||'')+(x.width||x.length||'')+'x'+(x.height||'')):x).join(','),+d.toFixed(1),/^tex(Storage|Image)/.test(k)?(Error().stack||'').split('\n').slice(2).filter(x=>!/three\.module/.test(x)).slice(0,3).map(x=>x.trim().replace(/https?:\/\/[^/]+/,'')).join(' < '):'']);return r}}});
  if(opt('bezhud',false))await p.addInitScript(()=>addEventListener('DOMContentLoaded',()=>{const s=document.createElement('style');s.textContent='body.playing *:not(canvas#c){visibility:hidden!important}';document.head.append(s)}));
  await p.goto(url.href,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>__M.startFree());
  await p.waitForFunction(()=>window.F?.W&&F.cosmos?.protos?._ready&&F.fleet&&F.ships.length>0&&F.life);
  await p.waitForFunction(()=>!F.warm?.on||F.warm.ready!=null);await p.waitForTimeout(8000);
  if(trace)await b.startTracing(p,{categories:CATS});
  await p.evaluate(()=>__cut.start());const dowod=await SC[key](p);const m=await p.evaluate(()=>({g:__cut.g,n:__cut.n,sum:__cut.sum}));
  const r={klatek:m.n,fps:+(1000*m.n/m.sum).toFixed(1),nad33:m.g.length,nad50:m.g.filter(x=>x[0]>50).length,nad100:m.g.filter(x=>x[0]>100).length,max:Math.max(0,...m.g.map(x=>x[0])),stracone:m.g.reduce((a,x)=>a+x[0]-16.7,0)|0,lista:m.g.filter(x=>x[0]>=prog),dowod,err};
  if(opt('dom',false))r.dom=await p.evaluate(()=>{const seen=new Set,key=x=>x[2].replace(/-?[\d.]+/g,'0').slice(0,120);const out=[];const g=__cut.g.filter(x=>x[0]>75);let i=0;for(const [ms,t,et] of g){const z=__cut.t0+t*1000,a=z-ms-220,N=[];for(;i<__dom.length&&__dom[i][0]<z;i++){const k=key(__dom[i]);if(!seen.has(k)){seen.add(k);if(__dom[i][0]>a)N.push(__dom[i][1]+' '+__dom[i][2])}}out.push([ms,t,et,N.slice(0,25)])}return out});
  if(opt('gl',false))r.gl=await p.evaluate(()=>__cut.g.filter(x=>x[0]>45).map(([ms,t,et,d])=>{const z=__cut.t0+t*1000;return [ms,t,d,__gl.filter(x=>x[0]>z-ms-40&&x[0]<z+5).slice(0,24)]}));
  if(trace){const buf=await b.stopTracing();const s=buf.toString();r.rozbior=analyse(JSON.parse(s).traceEvents,opt('all',false));if(opt('slad',false))fs.writeFileSync(opt('slad'),s)}
  return r}finally{await b.close()}}
(async()=>{const keys=pick==='wszystkie'?Object.keys(SC):pick.split(','),R={};
 for(const k of keys){R[k]=[];for(let i=0;i<runs;i++){const r=await one(k).catch(e=>({blad:e.message}));R[k].push(r);
  console.log(k,'#'+(i+1),r.blad?'BŁĄD '+r.blad:`fps ${r.fps} >33: ${r.nad33} >50: ${r.nad50} >100: ${r.nad100} max ${r.max} ms | ${r.lista.map(x=>x[0]+'@'+x[1]+' '+x[2]+(x[3]?' ['+x[3]+']':'')).join(', ')} | ${JSON.stringify(r.dowod).slice(0,400)} ${r.err.length?'BŁĘDY '+r.err.slice(0,3):''}`);
  for(const g of r.rozbior||[])console.log(`\n== ${g.ms} ms @${g.t}s [${g.etap}]\n  WŁASNY ${g.self.join(' | ')}\n  RAZEM ${g.tot.join(' | ')}\n  INNE ${g.inne.join(' | ')}\n  POTOKI HTML ${(g.potoki||[]).join(' ; ')}`)}}
 if(opt('json',false))fs.writeFileSync(opt('json'),JSON.stringify(R,null,1));process.exit(0)})();
