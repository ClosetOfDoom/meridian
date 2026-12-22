'use strict';
// Przestoje przy podejściu do planety: strefa (habitat) budowana jest, gdy bohater zbliża się do planety.
// Sprawdza: (1) lot tam i z powrotem przy progu strefy nie przebudowuje jej za każdym przekroczeniem,
// (2) po przebudowie zejście do osady nie kompiluje shaderów w klatce (programy gotowe wcześniej),
// (3) strefa jest widoczna po zejściu i znika po odlocie (bez zmian w zachowaniu).
const {chromium}=require('playwright');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
 let fail=0;const bad=m=>{fail++;console.log('FAIL '+m)};
 try{
  const p=await browser.newPage({viewport:{width:640,height:360}});p.setDefaultTimeout(900000);const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  const ev=(f,a)=>p.evaluate(f,a);
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*'}})});
  await p.addInitScript(()=>{window.__NORAF=true});
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
  await p.waitForFunction(()=>F.props&&F.cosmos.protos._ready&&(!F.cast||F.cast.ready));
  await ev(()=>{
   const {THREE:T,H,renderer}=G;window.__t=performance.now();
   window.put=(name,alt,abs)=>{const b=F.planets.find(x=>x.n===name);const n=new T.Vector3(.2,.9,.4).normalize();H.pos.copy(b.ctr).addScaledVector(n,abs?b.R+alt:F.heightAt(b,n)+alt);H.gv?.setScalar(0);H.spd=0;G.S.hover=true;return b};
   // klatki z przerwą (kompilacja w tle może się dokończyć), pomiar: czas klatki, nowe programy w klatce, zmiany strefy
   window.run=async n=>{let worst=0,progs=0,zones=0,z=F.life.zone;for(let i=0;i<n;i++){const p0=renderer.info.programs.length,c0=performance.now();__t+=16.7;__M.frame(__t);
     worst=Math.max(worst,performance.now()-c0);progs+=Math.max(0,renderer.info.programs.length-p0);if(F.life.zone!==z){zones++;z=F.life.zone}await new Promise(r=>setTimeout(r,4))}
     return {worst:Math.round(worst),progs,zones,zone:!!F.life.zone,vis:!!F.life.zone?.root.visible}};
  });
  // rozgrzewka: pierwsze podejście (programy strefy powstają po raz pierwszy)
  const r0=await ev(async()=>{const b=put('PIASKOWA',.5*16800);await run(20);put('PIASKOWA',b.R*.20);const a=await run(60);put('PIASKOWA',600);const d=await run(80);put('PIASKOWA',b.R*.6);const u=await run(30);return {a,d,u}});
  console.log('pierwsze podejście',JSON.stringify(r0));
  if(!r0.a.zone)bad('brak strefy po wejściu w próg');if(!r0.d.vis)bad('osada niewidoczna po zejściu');if(r0.u.zone)bad('strefa została po odlocie na 0.6R');
  // lot przy progu: 0.22R <-> 0.26R (próg 0.24R), osiem razy
  const r1=await ev(async()=>{const b=F.planets.find(x=>x.n==='PIASKOWA');let zones=0,progs=0,worst=0;
   for(let k=0;k<8;k++){put('PIASKOWA',b.R*(k%2?.26:.22),true);const r=await run(30);zones+=r.zones;progs+=r.progs;worst=Math.max(worst,r.worst)}return {zones,progs,worst}});
  console.log('lot przy progu',JSON.stringify(r1));
  if(r1.zones>1)bad('strefa przebudowana '+r1.zones+' razy przy wahaniu wokół progu');
  // drugie podejście z daleka, potem zejście do osady: programy mają być gotowe przed pierwszym rysowaniem
  const r2=await ev(async()=>{const b=F.planets.find(x=>x.n==='PIASKOWA');put('PIASKOWA',b.R*.7);await run(20);put('PIASKOWA',b.R*.20);const a=await run(40);put('PIASKOWA',600);const d=await run(60);return {a,d}});
  console.log('drugie podejście',JSON.stringify(r2));
  if(r2.d.progs>2)bad('zejście do osady kompiluje '+r2.d.progs+' programów w klatkach');if(!r2.d.vis)bad('osada niewidoczna po drugim zejściu');
  // planeta eko: drugi wariant programów (pass cieni dnia bez świateł) też prekompilowany
  const r3=await ev(async()=>{const b=F.planets.find(x=>x.n==="NEMEA");put("NEMEA",b.R*.6,true);await run(20);put("NEMEA",b.R*.25,true);const a=await run(30);put("NEMEA",300);const d=await run(40);return {a,d}});
  console.log("NEMEA (eko)",JSON.stringify(r3));
  if(!r3.a.zone)bad("NEMEA: brak strefy po wejściu w próg");if(r3.d.progs>20)bad("NEMEA: zejście kompiluje "+r3.d.progs+" programów w klatkach");if(!r3.d.vis)bad("NEMEA: osada niewidoczna");
  if(errors.length)bad('błędy strony: '+errors.slice(0,3).join(' | '));
 }finally{await browser.close()}
 console.log(fail?`FAIL (${fail})`:'PASS');process.exitCode=fail?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});
