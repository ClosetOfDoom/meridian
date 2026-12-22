'use strict';
// Soak: kilka minut losowej gry (deterministyczne ziarno) w żywej pętli (setAnimationLoop + composer) z prawdziwymi klawiszami:
// ruch, bronie, kliknięcia, ładowane ataki, celowanie, skoki między planetami (strefy), wizyty przy flocie.
// PASS: brak błędów strony i __diag, czas gry rośnie przez cały przebieg, zasoby GPU nie rosną bez końca
// (geometrie bez obiektu w scenie: najwyżej +25 względem pierwszej minuty; tekstury <= 1,3x). node soak.cjs URL [sekundy=180] [ziarno=11]
// KeyO/KeyP (ustawienia, pauza) i Escape są pominięte: zatrzymują czas gry z założenia.
const {chromium}=require('playwright');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');
 const SEC=+(process.argv[3]||180);let seed=+(process.argv[4]||11);const R=()=>{seed=(seed*16807)%2147483647;return seed/2147483647};
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required','--enable-precise-memory-info']});
 const errors=[];let fail=0;const bad=m=>{fail++;console.log('FAIL '+m)};
 try{
  const p=await browser.newPage({viewport:{width:640,height:360}});p.setDefaultTimeout(600000);
  p.on('pageerror',e=>{errors.push('PAGEERROR '+String(e.stack||e).slice(0,600))});
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,600))});
  const ev=(f,a)=>p.evaluate(f,a);
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*'}})});
  // ?test=1 wywołuje update już w menu (przed F), więc prawdziwą pętlę włączamy po starcie gry
  await p.addInitScript(()=>{window.__NORAF=true});
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
  await p.waitForFunction(()=>F.props&&F.cosmos.protos._ready);
  await ev(()=>{window.__dts=[];window.__spikes=[];let last=0;
   G.renderer.setAnimationLoop(t=>{const p0=G.renderer.info.programs.length,c0=performance.now();__M.frame(t);const w=performance.now()-c0;if(last)__dts.push(t-last);last=t;
    if(w>150)__spikes.push({ms:Math.round(w),prog:G.renderer.info.programs.length-p0,at:+G.S.t.toFixed(1),pl:F.landed?.n||null,act:window.__lastAct})});
   // geometrie na GPU: renderer rejestruje je nasłuchem dispose przy pierwszym wysłaniu (WebGLGeometries), zwolnienie je usuwa
   const gpu=new Set(),BG=G.THREE.BufferGeometry.prototype,al=BG.addEventListener,rl=BG.removeEventListener;
   BG.addEventListener=function(t,fn){if(t==="dispose")gpu.add(this);return al.call(this,t,fn)};BG.removeEventListener=function(t,fn){if(t==="dispose")gpu.delete(this);return rl.call(this,t,fn)};
   window.snap=()=>{const m=G.renderer.info.memory;let objs=0;const gs=new Set();G.scene.traverse(o=>{objs++;if(o.geometry)gs.add(o.geometry)});let orph=0;for(const g of gpu)if(!gs.has(g))orph++;return {geo:m.geometries,orph,tex:m.textures,prog:G.renderer.info.programs.length,objs,heap:Math.round((performance.memory?.usedJSHeapSize||0)/1e6),t:+G.S.t.toFixed(1),planets:F.planets.length,res:F.res}}});
  const keys=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','Space','KeyQ','KeyE','KeyF','KeyR','KeyT','KeyV','KeyX','KeyZ','KeyC','KeyB','KeyG','KeyH','KeyJ','KeyU','KeyI','Digit6','Digit7','Digit8'];
  const acts={
   key:async()=>{const k=keys[Math.floor(R()*keys.length)];await p.keyboard.down(k);await p.waitForTimeout(80+R()*1200);await p.keyboard.up(k);return k},
   weapon:()=>ev(w=>{F.W.wpn=w;F.W.cd=0;return 'wpn'+w},Math.floor(R()*4)),
   click:()=>ev(()=>new Promise(res=>{const S=G.S;S.lmbDown=S.lmb=true;setTimeout(()=>{S.lmb=false;S.lmbUp=true;res('click')},60)})),
   charge:()=>ev(ms=>new Promise(res=>{F.W.cd=0;const S=G.S;S.lmbDown=S.lmb=true;setTimeout(()=>{S.lmb=false;S.lmbUp=true;res('charge')},ms)}),600+Math.floor(R()*1800)),
   aim:()=>ev(()=>{G.S.aim=!G.S.aim;return 'aim'}),
   jump:()=>ev(([i,a])=>{const {H,THREE:T}=G,pl=F.planets.filter(b=>!b.made||b.birth>=1),b=pl[i%pl.length];const n=new T.Vector3(Math.cos(a),.4,Math.sin(a)).normalize();
     H.pos.copy(b.ctr).addScaledVector(n,b.R*(1.02+(i%5)*.15));H.q.setFromUnitVectors(new T.Vector3(0,0,1),n.clone().negate());H.spd=0;G.S.hover=false;return 'jump'},[Math.floor(R()*1000),R()*6.28]),
   fleet:()=>ev(()=>{const e=F.cosmos.ents.find(x=>x.reg&&x.kind==='fight')?.reg;if(!e)return 'fleet-none';G.H.pos.copy(e.m.position).add(new G.THREE.Vector3(1200,200,0));G.H.spd=0;return 'fleet'}),
   wait:async()=>{await p.waitForTimeout(500+R()*2000);return 'wait'}
  };
  const pick=['key','key','key','key','weapon','click','click','charge','charge','aim','jump','fleet','wait','wait'];
  const t0=Date.now(),log=[],marks=[];let nextMark=0;
  while(Date.now()-t0<SEC*1000){
   const a=pick[Math.floor(R()*pick.length)];await ev(a=>{window.__lastAct=a},a);
   try{log.push(await acts[a]())}catch(e){bad('akcja '+a+': '+e.message.slice(0,160))}
   if(Date.now()-t0>=nextMark){marks.push({s:Math.round((Date.now()-t0)/1000),...await ev(()=>snap())});nextMark+=30000}
  }
  await ev(()=>{for(const k in G.keys)G.keys[k]=false;G.S.lmb=false});await p.waitForTimeout(3000);
  const end=await ev(()=>{const d=__dts.slice(200).sort((a,b)=>a-b);const q=f=>+(d[Math.floor(d.length*f)]||0).toFixed(1);
   return {snap:snap(),frames:__dts.length,p50:q(.5),p95:q(.95),p99:q(.99),max:+(d.at(-1)||0).toFixed(1),spikes:__spikes,diag:(window.__diag?.errors||[]).map(e=>e.tag+': '+e.msg+' @'+(e.stack.split('\n')[1]||'').trim())}});
  marks.push({s:SEC,...end.snap});
  console.log('akcje:',log.length,Object.entries(log.reduce((o,x)=>{o[x]=(o[x]||0)+1;return o},{})).map(e=>e.join('=')).join(' '));
  console.table(marks);
  console.log('klatki',end.frames,'dt p50/p95/p99/max ms',end.p50,end.p95,end.p99,end.max,'(SwiftShader, procesor)');
  console.log('klatki >150 ms:',end.spikes.length,JSON.stringify(end.spikes.slice(0,12)));
  const tt=marks.map(m=>m.t);if(tt.slice(1).some((x,i)=>x<=tt[i]))bad('czas gry stoi: '+tt.join(' '));
  // wyciek = geometrie w pamięci GPU bez obiektu w scenie (orph); nowe planety Stwórcy i strefy to uzasadniony przyrost geo
  const ref=marks.find(m=>m.s>=60)||marks[1];const last=marks.at(-1);const orph=marks.slice(1).map(m=>m.orph);
  if(last.orph>ref.orph+25)bad('osierocone geometrie rosną: '+orph.join(' '));if(last.tex>ref.tex*1.3)bad('tekstury rosną: '+ref.tex+' -> '+last.tex);
  if(end.diag.length)bad('__diag: '+end.diag.slice(0,4).join(' | '));
  if(errors.length)bad('błędy strony: '+[...new Set(errors)].slice(0,4).join(' | '));
 }finally{await browser.close()}
 console.log(fail?`FAIL (${fail})`:'PASS');process.exitCode=fail?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});
