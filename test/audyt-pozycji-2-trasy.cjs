'use strict';
const {chromium}=require('playwright');const path=require('node:path');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:800,height:450}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{const f=route.request().url().split('@0.160.0/')[1].split('?')[0];return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
await p.goto((process.argv[2]||'http://127.0.0.1:4173/').replace(/\/?$/,'/')+'?test=1',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
await p.evaluate(()=>window.__M.startFree());
await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
await p.waitForFunction(()=>(F.derel||[]).length>0&&(F.cosmos?.ents||[]).length>0,null,{timeout:60000}).catch(()=>console.log('timeout modeli'));
const out=await p.evaluate(()=>{
  const P=F.planets.filter(b=>!b.made);const rows=[];const T=G.THREE;
  const segd=(a,b,c)=>{const ab=b.clone().sub(a),t=Math.max(0,Math.min(1,c.clone().sub(a).dot(ab)/ab.lengthSq()));return a.clone().addScaledVector(ab,t).distanceTo(c)};
  const kinds={};
  for(const e of F.cosmos.ents){kinds[e.kind]=(kinds[e.kind]||0)+1;
    if(e.a&&e.b){for(const q of P){const m=segd(e.a.pos,e.b.pos,q.ctr)-q.R;if(m<q.R*.08+300)rows.push({kind:e.kind+'-trasa',planet:q.n,minAlt:Math.round(m)})}}
    if(e.path){let mn={};for(let t=0;t<3000;t+=3){const v=e.path(t);for(const q of P){const al=v.distanceTo(q.ctr)-q.R;if(mn[q.n]===undefined||al<mn[q.n])mn[q.n]=al}}for(const q of P)if(mn[q.n]<q.R*.08+300)rows.push({kind:e.kind+'-orbita',planet:q.n,minAlt:Math.round(mn[q.n])})}
    if(e.m){for(const q of P){const al=e.m.position.distanceTo(q.ctr)-q.R;if(al<q.R*.08+300)rows.push({kind:e.kind+'-poz',planet:q.n,alt:Math.round(al)})}}
  }
  // statki konstelacji na calej trasie
  for(const s of F.ships){const c=s.c;if(!c)continue;for(let u=0;u<=2*c.L;u+=c.L/200){const out=new T.Vector3(),tn=new T.Vector3();
     // pathAt niedostepne: interpolacja po c.path
     let d=u%(2*c.L);d=d<c.L?d:2*c.L-d;let i=1;while(i<c.len.length-1&&c.len[i]<d)i++;const t=(d-c.len[i-1])/(c.len[i]-c.len[i-1]||1);out.copy(c.path[i-1]).lerp(c.path[i],t);
     for(const q of P){const al=out.distanceTo(q.ctr)-q.R;if(al<q.R*.08+300){rows.push({kind:'trasa-konstelacji',planet:q.n,alt:Math.round(al)});u=1e9;break}}if(u>1e8)break}}
  return {kinds,rows};
});
console.log(JSON.stringify(out));console.log('pageerrors',errs.length);
await browser.close();})();
