'use strict';
/* Straznik petli: jednorazowy wyjatek w update (zywa petla setAnimationLoop) nie zatrzymuje gry, a blad jest widoczny:
   na ekranie, w konsoli i w __diag.report() razem z buforem ostatnich klatek. Bez straznika three r160 nie zamawia
   kolejnej klatki i obraz stoi na stale. node loop.cjs URL */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await browser.newPage({viewport:{width:640,height:360}}),errors=[],diag=[];
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error'){const t=m.text();(t.startsWith('[diag]')?diag:errors).push(t.slice(0,300))}});
 const ev=(f,a)=>p.evaluate(f,a);
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'text/javascript'}})});
 await p.addInitScript(()=>{window.__NORAF=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await ev(()=>G.renderer.setAnimationLoop(t=>__M.frame(t)));
 const r=await ev(async()=>{
  const wait=ms=>new Promise(r=>setTimeout(r,ms)),post=F.post;let thrown=0;
  // rozbieg liczony klatkami, nie zegarem: __NORAF wyłącza kompilację w tle, więc pierwsza klatka czeka tu na wszystkie shadery (3-4 s bez karty)
  const k0=performance.now();let kl=0;{const p=F.post;F.post=function(...a){kl++;return p.apply(this,a)};while(kl<20&&performance.now()-k0<20000)await wait(50);F.post=p}
  await wait(500);const t0=G.S.t;
  let po=0;F.post=function(...a){po++;if(!thrown){thrown++;throw Error('test: wyjatek w klatce')}return post.apply(this,a)};
  // 90 klatek po wyjątku (limit 20 s): gdy pętla stanie, klatki nie przyjdą i sprawdzenia niżej nie przejdą
  {const k=performance.now();while((po<91||performance.now()-k<3000)&&performance.now()-k<20000)await wait(50)}F.post=post;
  const rep=__diag.report();
  const box=[...document.querySelectorAll('div')].find(d=>d.textContent.startsWith('BLAD'));
  return {advanced:+(G.S.t-t0).toFixed(2),thrown,first:rep.first&&{tag:rep.first.tag,msg:rep.first.msg,stack:rep.first.stack.includes('frameBody')},
   ring:rep.last.length,lastHasState:'wpn' in (rep.last.at(-1)||{}),box:box?.textContent.split('\n')[0]||null}});
 console.log(JSON.stringify(r));
 assert.equal(r.thrown,1);assert(r.advanced>1,'gra stoi po wyjatku');
 assert(r.first&&r.first.tag==='frame'&&r.first.msg.includes('test: wyjatek')&&r.first.stack,'pierwszy blad ze stosem');
 assert(r.ring>=60&&r.lastHasState,'bufor klatek');assert(r.box&&r.box.includes('test: wyjatek'),'komunikat na ekranie');
 assert(diag.length>=1,'blad w konsoli');assert.deepEqual(errors,[]);
 console.log('Loop guard PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
