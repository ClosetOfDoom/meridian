'use strict';
const {chromium}=require('playwright');const path=require('node:path');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:800,height:450}});const errs=[];
p.on('pageerror',e=>{errs.push(e.message)});
await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{const f=route.request().url().split('@0.160.0/')[1].split('?')[0];return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
await p.goto((process.argv[2]||'http://127.0.0.1:4173/').replace(/\/?$/,'/')+'?test=1',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
await p.evaluate(()=>window.__M.startFree());
await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
await p.waitForFunction(()=>(F.derel||[]).length>0&&(F.ships||[]).length>0&&(F.cosmos?.ents||[]).length>0,null,{timeout:60000}).catch(()=>console.log('UWAGA: timeout czekania na zaladowanie modeli'));await p.evaluate(()=>0);
const out=await p.evaluate(()=>{
  const P=F.planets.filter(b=>!b.made).map(b=>({n:b.n,c:b.ctr.clone(),R:b.R}));const rows=[];
  const chk=(kind,name,pos)=>{if(!pos)return;for(const q of P){const d=pos.distanceTo(q.c);const alt=d-q.R;if(alt<q.R*.02+60)rows.push({kind,name,planet:q.n,alt:Math.round(alt)})}};
  (F.derel||[]).forEach((d,i)=>chk('wrak',i,d.m.position));
  (F.ships||[]).forEach((d,i)=>chk('statek-konstelacji',i,d.m.position));
  (F.bhs||[]).forEach(b=>chk('czarna-dziura',b.n,b.ctr));
  (F.beasts||[]).forEach((b,i)=>chk('bestia',i,b.pos));
  for(const c of (window.CON||F.CON||[]))(c.pts||[]).forEach((pt,i)=>chk('gwiazda',c.n+i,pt));
  const cs=F.cosmos;const keys=cs?Object.keys(cs):[];
  const ents=cs?.ents||cs?.list||cs?.all||[];ents.forEach((e,i)=>chk('kosmos',e.kind+i,e.m?.position));
  // pozycje startowe i fabularne
  chk('start','H.pos',G.H.pos);
  const sc=[];F.scene?0:0;
  return {rows,planets:P.map(q=>[q.n,q.R]),cosmosKeys:keys,entsN:ents.length,derelN:(F.derel||[]).length,shipsN:(F.ships||[]).length,beastsN:(F.beasts||[]).length};
});
console.log(JSON.stringify(out,null,1));console.log('pageerrors',errs.length,errs.slice(0,3));
await browser.close();})();
