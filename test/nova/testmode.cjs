'use strict';
// ?test=1 z prawdziwą pętlą klatek od wczytania strony (bez __NORAF): start wolnego lotu nie może rzucać wyjątków w klatce.
// Wcześniej: tryb 'free' ustawiony przed załadowaniem free.js, a w trybie testowym update biegnie już w menu -> F is not defined (kilkadziesiąt razy, ramka BLAD).
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:960,height:540}}),errors=[];p.setDefaultTimeout(300000);
  p.on('pageerror',e=>errors.push(String(e)));p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*'}})});
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
  const t0=await p.evaluate(()=>G.S.t);await p.waitForTimeout(4000);
  const r=await p.evaluate(()=>{const d=window.__diag?.report?.();return {first:d?.first?{tag:d.first.tag,msg:d.first.msg}:null,t:G.S.t,box:[...document.querySelectorAll('div')].some(x=>x.textContent.startsWith('BLAD'))}});
  console.log(JSON.stringify({...r,dt:+(r.t-t0).toFixed(2),errors:errors.slice(0,3)}));
  assert.equal(r.first,null,'wyjatek w klatce: '+JSON.stringify(r.first));assert(!r.box,'ramka BLAD na ekranie');assert(r.t-t0>1,'czas gry nie plynie');assert.deepEqual(errors,[]);
  console.log('Testmode PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
