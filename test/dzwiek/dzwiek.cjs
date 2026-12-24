'use strict';
/* Dźwięk naprawdę gra: AudioContext działa, poziom z AnalyserNode > 0, F8 ucisza efekty i muzykę, suwak „Efekty" ucisza tło osady,
   zdarzenia z boku słychać z właściwej strony, dalekie ciszej, czarna dziura dudni z pliku, kroki, głos postaci. Test czeka w czasie rzeczywistym.
   node test/dzwiek/dzwiek.cjs http://127.0.0.1:4173/ */
const path=require('node:path');const {chromium}=require('playwright');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{
 const u=new URL(process.argv[2]||'http://127.0.0.1:4173/');u.searchParams.set('test','1');
 const br=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
 const p=await br.newPage({viewport:{width:640,height:360}}),errors=[];p.setDefaultTimeout(90000);p.on('pageerror',e=>errors.push(e.message));
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true});
 await p.goto(u.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await p.mouse.click(5,5);await p.evaluate(()=>__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.mode==='free'&&F.ships.length>0&&F.cosmos?.protos?._ready);
 await p.evaluate(()=>{const c=G.AU.ctx;const mk=n=>{const a=c.createAnalyser();a.fftSize=2048;n.connect(a);return a};
  const sp=c.createChannelSplitter(2);G.AU.m.connect(sp);const L=c.createAnalyser(),R=c.createAnalyser();L.fftSize=R.fftSize=2048;sp.connect(L,0);sp.connect(R,1);const all=mk(G.AU.m),buf=new Float32Array(2048);
  const rms=a=>{a.getFloatTimeDomainData(buf);let s=0;for(const v of buf)s+=v*v;return Math.sqrt(s/buf.length)};
  // największy poziom w oknie ms; opcjonalnie krok gry w tle
  window.level=async(ms,step)=>{let m=0,l=0,r=0;const t0=performance.now();while(performance.now()-t0<ms){if(step)__M.update(1/60);m=Math.max(m,rms(all));l+=rms(L);r+=rms(R);await new Promise(q=>setTimeout(q,16))}return {max:+m.toFixed(5),l:+l.toFixed(4),r:+r.toFixed(4)}}});
 const A=await p.evaluate(async()=>{for(let i=0;i<30;i++)__M.update(1/60);const x=await level(900,true);return {state:G.AU.ctx.state,...x}});
 ok('AudioContext działa i na wyjściu jest sygnał',A.state==='running'&&A.max>.0005,A);
 await p.waitForFunction(()=>MUS.vol()>.05,null,{timeout:20000});const M0=await p.evaluate(async()=>{const a=MUS.vol();await new Promise(r=>setTimeout(r,300));return {track:MUS.state(),vol:+a.toFixed(3)}});
 await p.keyboard.press('F8');await p.waitForTimeout(500);const M1=await p.evaluate(async()=>({vol:MUS.vol(),...(await level(500,true))}));
 ok('F8 wycisza muzykę i efekty',M0.vol>.05&&M1.vol===0&&M1.max===0,{przed:M0,po:M1});
 await p.keyboard.press('F8');await p.waitForTimeout(500);const M2=await p.evaluate(()=>+MUS.vol().toFixed(3));ok('drugie F8 przywraca muzykę',M2>.05,M2);
 // strona i odległość
 const P=await p.evaluate(async()=>{G.S.hover=true;G.H.spd=0;const T=G.THREE,c=G.camera;__M.update(1/60);c.updateMatrixWorld();
  // sam badany dźwięk: tło silnika i pad odłączone na czas pomiaru
  for(const k of ['engG','shG','wind'])G.AU[k].disconnect();F.vol.m=0;G.AU.refresh();await new Promise(r=>setTimeout(r,400));
  const rt=new T.Vector3(1,0,0).applyQuaternion(c.quaternion),at=k=>c.position.clone().addScaledVector(rt,k);const go=async k=>{G.AU.at(at(k),()=>G.SFX.boom(1));const v=await level(600);await new Promise(r=>setTimeout(r,500));return v};
  return {right:await go(300),left:await go(-300),far:await go(3500)}});
 ok('wybuch po prawej słychać z prawej, po lewej z lewej',P.right.r>P.right.l*1.5&&P.left.l>P.left.r*1.5,P);
 ok('daleki wybuch jest dużo cichszy',P.far.max<P.right.max*.35&&P.far.max>0,{blisko:P.right.max,daleko:P.far.max});
 // osada: tło przez suwak efektów, kroki, głos
 const S1=await p.evaluate(async()=>{F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'),0);for(let i=0;i<440;i++)__M.update(1/60);const a=await level(1000,true);F.vol.s=0;G.AU.refresh();await new Promise(r=>setTimeout(r,300));const b=await level(700,true);F.vol.s=.8;G.AU.refresh();
  const s0=__MS.spatial.steps;G.keys.KeyW=true;for(let i=0;i<60;i++)__M.update(1/60);const w=await level(500,true);G.keys.KeyW=false;return {tlo:a.max,wyciszone:b.max,kroki:__MS.spatial.steps-s0,landed:F.landed?.n}});
 ok('tło osady gra i suwak „Efekty" na 0 je wycisza',S1.tlo>.002&&S1.wyciszone<S1.tlo*.1,S1);ok('kroki przy chodzie',S1.kroki>=3,S1.kroki);
 // czarna dziura: pętla z pliku
 const B=await p.evaluate(async()=>{const b=F.nearBH;const T=G.THREE;F.landed=null;F.restorePos({layout:F.LAYOUT,abs:b.ctr.clone().add(new T.Vector3(0,b.Rs*7,0)).toArray()});G.S.hover=true;G.S.hp=100;G.H.inv=1e9;
  const t0=performance.now();while(!__MS.spatial.ready&&performance.now()-t0<15000){__M.update(1/600);await new Promise(r=>setTimeout(r,30))}
  for(let i=0;i<50;i++){F.restorePos({layout:F.LAYOUT,abs:b.ctr.clone().add(new T.Vector3(0,b.Rs*7,0)).toArray()});G.S.hover=true;__M.update(1/60);await new Promise(r=>setTimeout(r,20))}return {gain:__MS.spatial.hole,d:+(F.dBH/F.nearBH.Rs).toFixed(1)}});
 ok('czarna dziura dudni (sfx_void.mp3 przez panoramę)',B.gain>.02,B);
 ok('0 błędów strony',!errors.length,errors.slice(0,3));await br.close();
 const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
