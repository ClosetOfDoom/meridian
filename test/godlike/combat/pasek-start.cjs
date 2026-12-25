'use strict';
/* Pierwszy pasek życia nie może zatrzymać klatki: po starcie gra rysuje próbny pasek i znacznik z niewidocznym kryciem, potem je usuwa.
   Sprawdza stan HUD-u, nie czas kompilacji (ten zależy od przeglądarki i jej pamięci podręcznej).  node test/godlike/combat/pasek-start.cjs <url> */
const {chromium}=require('playwright');const path=require('node:path');
(async()=>{const b=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME||undefined,headless:true}),p=await b.newPage({viewport:{width:1280,height:720}}),err=[];let bad=0;p.setDefaultTimeout(90000);
 const ok=(c,n,x)=>{console.log((c?'PASS ':'FAIL ')+n+(x===undefined?'':' '+JSON.stringify(x)));if(!c)bad++};p.on('pageerror',e=>err.push(e.message));
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>r.fulfill({path:path.join(process.env.MERIDIAN_THREE,r.request().url().split('@0.160.0/')[1].split('?')[0]),headers:{'Access-Control-Allow-Origin':'*','content-type':'text/javascript'}}));
 // zapis prób wprost z DOM, od pierwszego wstawienia #vit; krycie i liczba klatek, w których próba była na ekranie
 await p.addInitScript(()=>{window.__pr={n:0,op:[],arm:false,mark:false};const f=()=>{const v=document.getElementById('vit');if(v){const q=[...v.querySelectorAll('.v')].find(e=>e.textContent==='PRÓBA');if(q&&q.getClientRects().length){__pr.n++;__pr.op=[...new Set([...__pr.op,getComputedStyle(q).opacity])];__pr.arm||=getComputedStyle(q.children[1]).display==='block';__pr.mark||=[...v.querySelectorAll('.k')].some(e=>getComputedStyle(e).opacity==='0.01')}}requestAnimationFrame(f)};requestAnimationFrame(f)});
 await p.goto(process.argv[2],{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>__M.startFree());
 await p.waitForFunction(()=>window.F?.vitals&&window.__pr.n>0);await p.waitForFunction(()=>!document.getElementById('vit').textContent.includes('PRÓBA'));
 const r=await p.evaluate(()=>({...__pr,v:document.querySelectorAll('#vit .v').length,k:document.querySelectorAll('#vit .k').length,pula:F.vitals.pool.length}));
 ok(r.n>=3,'próba była na ekranie co najmniej 3 klatki',r.n);ok(r.op.length===1&&r.op[0]==='0.01','próba niewidoczna dla gracza, ale malowana (krycie 0,01)',r.op);ok(r.arm&&r.mark,'próba obejmuje pancerz i znacznik celu');
 ok(r.v===r.pula&&r.k===1,'po próbie zostaje tylko pula pasków i jeden znacznik',[r.v,r.k]);ok(!err.length,'bez błędów strony',err.slice(0,3));await b.close();process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
