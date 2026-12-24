'use strict';
/* Muzyka adaptacyjna w prawdziwej grze i w czasie rzeczywistym: poziomy z AnalyserNode za szyną MUSIC, nie same stany.
   Wstrzyknięte: sygnały gry przez MUS.simulate (przejścia), rozcięcie planety przez F.cleave. Odsłuchu ten test nie zastępuje.
   node test/muzyka/muzyka.cjs http://127.0.0.1:4173/ */
const path=require('node:path');const {chromium}=require('playwright');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{
 const br=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
 const errs=[],reqs=[];
 const open=async(q='',opt={})=>{const cx=await br.newContext({viewport:{width:800,height:450}}),p=await cx.newPage();p.setDefaultTimeout(120000);p.on('pageerror',e=>errs.push(e.message));p.on('request',r=>{if(/assets\/music\//.test(r.url()))reqs.push(r.url().split('/').pop())});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
  if(opt.route)await opt.route(p);await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true});const u=new URL(process.argv[2]||'http://127.0.0.1:4173/');u.search='?test=1'+q;await p.goto(u.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G&&window.MUS);return p};
 const meter=p=>p.evaluate(()=>{const a=G.AU,c=a.ctx,n=c.createAnalyser(),m=c.createAnalyser();n.fftSize=m.fftSize=4096;a.music.connect(n);a.limit.post.connect(m);const b=new Float32Array(4096),r=x=>{x.getFloatTimeDomainData(b);let s=0,k=0;for(const v of b){s+=v*v;k=Math.max(k,Math.abs(v))}return [Math.sqrt(s/4096),k]};
  window.music=()=>r(n)[0];window.peak=()=>r(m)[1];window.sample=async(ms,f)=>{const L=[],t=performance.now();while(performance.now()-t<ms){f?.();L.push(music());await new Promise(q=>setTimeout(q,50))}return L};window.avg=L=>L.reduce((a,b)=>a+b,0)/L.length});
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 /* menu */
 const p=await open();ok('przed gestem nic nie gra i nic się nie pobiera poza manifestem',await p.evaluate(()=>!MUS.engine)&&reqs.every(r=>r==='soundtrack.json'),reqs);
 await p.mouse.click(5,5);await p.waitForFunction(()=>MUS.vol()>.4);await meter(p);
 const m=await p.evaluate(async()=>({t:MUS.state(),pos:MUS.pos,lvl:avg(await sample(2500))}));ok('menu: motyw od razu słyszalny, od rozwiniętej części',m.t==='theme'&&m.pos>28&&m.lvl>.02,m);
 ok('brakujące utwory: zero zapytań o pliki',reqs.every(r=>['soundtrack.json','theme.mp3'].includes(r)),[...new Set(reqs)]);
 const nodes=await p.evaluate(()=>MUS.engine.decks.length);
 /* gra */
 await p.evaluate(()=>__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.mode==='free'&&F.ships.length>0&&F.cosmos?.protos?._ready);
 const g=await p.evaluate(async()=>{for(let i=0;i<120;i++){__M.update(1/60);await new Promise(r=>setTimeout(r,50))}return {s:MUS.gameState(),t:MUS.state(),v:MUS.vol()}});ok('po wejściu do gry gra utwór lotu',g.t==='cruise'&&/^SPACE/.test(g.s),g);
 const sig=o=>p.evaluate(o=>MUS.simulate(o),{running:true,speed:0,boost:0,threat:0,damage:0,hp:100,...o});
 await sig({});await p.waitForFunction(()=>MUS.gameState()==='SPACE_IDLE'&&MUS.level<.32,null,{timeout:60000});await wait(1500);const calm=await p.evaluate(async()=>({lp:MUS.engine.lowpass,l:avg(await sample(2500)),s:MUS.gameState(),t:MUS.state()}));
 await sig({speed:1500,boost:1,hyper:true});await wait(5000);const fast=await p.evaluate(async()=>({lp:MUS.engine.lowpass,l:avg(await sample(2500)),s:MUS.gameState(),t:MUS.state()}));
 ok('napięcie rośnie z prędkością w tym samym utworze (głośniej i jaśniej)',calm.t===fast.t&&fast.lp>calm.lp*2&&fast.l>calm.l*1.05&&fast.s==='HYPERSPEED',{calm,fast});
 /* walka: przejście bez dziury, powrót w to samo miejsce */
 const pos0=await p.evaluate(()=>MUS.pos);await sig({speed:300,threat:4});const x=await p.evaluate(async()=>{const L=await sample(4500);return {min:Math.min(...L.slice(4)),t:MUS.state(),s:MUS.gameState(),act:MUS.engine.active}});ok('walka: battle wchodzi na zakładkę, bez ciszy',x.t==='battle'&&x.min>.012,x);
 await sig({speed:300});await wait(26000);const y=await p.evaluate(()=>({t:MUS.state(),pos:MUS.pos,s:MUS.gameState(),act:MUS.engine.active}));ok('po walce lot wraca tam, gdzie był',y.t==='cruise'&&y.pos>pos0-1&&y.pos<pos0+32,{pos0,...y});
 /* szybkie przełączanie */
 const n0=await p.evaluate(()=>MUS.log.filter(l=>l.k==='utwór').length);for(let i=0;i<20;i++){await sig({speed:300,threat:i%2?4:0});await wait(300)}const z=await p.evaluate(()=>({n:MUS.log.filter(l=>l.k==='utwór').length,act:MUS.engine.active,d:MUS.engine.decks.length}));ok('20 zmian sygnału w 6 s: najwyżej 1 zmiana utworu, stała liczba torów',z.n-n0<=1&&z.act<=2&&z.d===nodes,z);
 /* pętla */
 await sig({speed:300});await p.waitForFunction(()=>MUS.state()==='cruise',null,{timeout:40000});const q=await p.evaluate(async()=>{const t=MUS.tracks.cruise,l=MUS.engine.loops;MUS.engine.seek(t.loopEnd-9);await new Promise(r=>setTimeout(r,3500));const L=await sample(8000);return {loops:MUS.engine.loops-l,min:Math.min(...L),avg:avg(L),pos:MUS.pos,L:L.filter((_,i)=>i%4===0).map(v=>Math.round(v*1000)).join(' ')}});ok('pętla: bez dziury na szwie',q.loops===1&&q.min>q.avg*.25&&q.pos<12,q);
 /* rozmowa, ładowanie, pauza, F8, suwak */
 const d=await p.evaluate(async()=>{const S={running:true,speed:300,boost:0,threat:0,damage:0,hp:100},o={};const lv=async x=>{MUS.simulate({...S,...x});await new Promise(r=>setTimeout(r,2200));return +avg(await sample(1500)).toFixed(4)};o.norm=await lv({});o.talk=await lv({talk:true});o.norm2=await lv({});o.charge=await lv({charge:1});o.lp=Math.round(MUS.engine.lowpass);await lv({});o.pause=await lv({paused:true});await lv({});return o});
 ok('rozmowa i pauza przyciszają, ładowanie zamyka filtr',d.talk<d.norm*.75&&d.pause<d.norm2*.75&&d.lp<1600&&d.charge<d.norm2,d);
 const v=await p.evaluate(async()=>{const o={};F.vol.m=0;G.AU.music.gain.value=0;await new Promise(r=>setTimeout(r,300));o.m0=Math.max(...await sample(500));F.vol.m=.8;G.AU.music.gain.value=.8;G.AU.toggle();await new Promise(r=>setTimeout(r,300));o.f8=peak();o.v=MUS.vol();G.AU.toggle();await new Promise(r=>setTimeout(r,300));o.back=peak();return o});ok('suwak 0 i F8 dają pełną ciszę, F8 przywraca',v.m0===0&&v.f8===0&&v.v===0&&v.back>0,v);
 /* rozcięcie planety: prawdziwe zdarzenie */
 const c=await p.evaluate(async()=>{MUS.simulate(null);G.H.inv=1e9;const go=async s=>{const L=[],t=performance.now();while(performance.now()-t<s*1000){__M.update(1/60);L.push([MUS.engine.duck,MUS.gameState()]);await new Promise(r=>setTimeout(r,40))}return L};await go(9);const T=G.THREE,b=F.planets.find(b=>!b.eco&&!(b.cutT>0)&&!b.absT);const s0=MUS.gameState();F.cleave(b,new T.Vector3(0,1,0),new T.Vector3(1,0,0));const L=await go(9);return {b:b.n,s0,min:Math.min(...L.map(x=>x[0])),seq:[...new Set(L.map(x=>x[1]))],end:L.at(-1)[0],t:MUS.state(),pos:MUS.pos}});
 ok('rozcięcie planety: chwila ciszy, potem spokojny fragment motywu',c.min<.2&&c.seq.includes('PLANET_DESTRUCTION')&&c.seq.at(-1)==='AFTERMATH'&&c.t==='theme'&&c.pos>85,c);
 /* przesterowanie: wybuchy na muzyce */
 const k=await p.evaluate(async()=>{const a=G.AU,c=a.ctx,n=c.createAnalyser();n.fftSize=32768;const off=a.voices.dropped;let pk=0;for(let i=0;i<25;i++){for(let j=0;j<8;j++){G.SFX.boom(2);G.SFX.swordHit();G.SFX.shatter()}pk=Math.max(pk,peak());await new Promise(r=>setTimeout(r,60))}return {pk,peakVoices:a.voices.peak,dropped:a.voices.dropped-off}});ok('200 wybuchów w 1,5 s: limit głosów działa, na wyjściu bez przesterowania',k.peakVoices<=80&&k.dropped>100&&k.pk<1,k);
 /* karta w tle */
 const h=await p.evaluate(async()=>{Object.defineProperty(document,'hidden',{get:()=>window.__hid||false,configurable:true});MUS.simulate({running:true,speed:300,boost:0,threat:0,damage:0,hp:100});await new Promise(r=>setTimeout(r,15000));const t=MUS.state();window.__hid=true;document.dispatchEvent(new Event('visibilitychange'));await new Promise(r=>setTimeout(r,400));const a=MUS.pos,pl=MUS.engine.decks.some(d=>!d.el.paused);await new Promise(r=>setTimeout(r,800));const b=MUS.pos;window.__hid=false;document.dispatchEvent(new Event('visibilitychange'));await new Promise(r=>setTimeout(r,1200));return {t,pl,stop:b-a,on:MUS.pos-b,t2:MUS.state()}});ok('karta w tle: pauza, powrót w tym samym miejscu',!h.pl&&h.stop===0&&h.on>.3&&h.t===h.t2,h);
 await p.context().close();
 /* uszkodzony plik: jedno zapytanie i zastępstwo */
 const n1=reqs.length;const p2=await open('&audio=1',{route:async p=>{await p.route('**/assets/music/soundtrack.json',async r=>{const j=await (await r.fetch()).json();const a=j.tracks.find(t=>t.id==='afterglow');Object.assign(a,{file:'nie-ma.mp3',loopStart:0,loopEnd:40,duration:40});r.fulfill({json:j})})}});await p2.mouse.click(5,5);await p2.waitForFunction(()=>MUS.vol()>.4);await wait(3000);
 const f=await p2.evaluate(()=>({t:MUS.state(),bad:[...MUS.bad.keys()]}));const miss=reqs.slice(n1).filter(r=>r==='nie-ma.mp3').length;ok('brak pliku: motyw dotychczasowy gra, bez ponawiania zapytań',f.t==='theme'&&f.bad[0]==='afterglow'&&miss===1,{...f,miss});
 const pn=await p2.evaluate(async()=>{const e=document.getElementById('muz'),B=[...e.querySelectorAll('button')];B.find(b=>/stary/.test(b.textContent)).click();await new Promise(r=>setTimeout(r,1500));const o=MUS.pos;B.find(b=>/nowy/.test(b.textContent)).click();await new Promise(r=>setTimeout(r,1500));return {stary:o,nowy:MUS.pos,wierszy:e.querySelectorAll('[data-id]').length,brak:(e.textContent.match(/brak pliku/g)||[]).length}});ok('panel: porównanie starego i nowego początku motywu bez restartu',pn.stary<4&&pn.nowy>28&&pn.wierszy===25&&pn.brak===19,pn);
 if(process.argv[3])await p2.screenshot({path:process.argv[3]});await p2.context().close();
 /* powrót do starego odtwarzacza */
 const p3=await open('&muzyka=stara');await p3.mouse.click(5,5);await p3.waitForFunction(()=>MUS.vol()>.2);ok('?muzyka=stara uruchamia dotychczasowy odtwarzacz; panel ukryty w zwykłej grze',await p3.evaluate(()=>!MUS.version&&MUS.state()==='theme'&&!document.getElementById('muz')));
 ok('0 błędów strony',!errs.length,errs.slice(0,3));await br.close();const b=out.filter(x=>!x).length;console.log(b?'FAILED '+b:'ALL PASS');process.exit(b?1:0)})().catch(e=>{console.error(e);process.exit(1)});
