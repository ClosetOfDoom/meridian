'use strict';
const {chromium}=require('playwright');const path=require('node:path');const fs=require('fs');
const out=process.argv[3]||'camA';fs.mkdirSync(out,{recursive:true});
(async()=>{
const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:800,height:450}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{const f=route.request().url().split('@0.160.0/')[1].split('?')[0];return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
await p.goto(process.argv[2]+'?test=1',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
await p.evaluate(()=>window.__M.startFree());
await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
await p.evaluate(()=>{
  const {S,H,THREE:T}=G,V=(x,y,z)=>new T.Vector3(x,y,z),w=F.W;
  window.stepN=(n,dt)=>{for(let j=0;j<n;j++){__M.update(dt);G.camera.updateMatrixWorld(true)}};
  const b=F.planets.find(q=>q.n==='ZIELONA');window.tgt=b;
  const dir=V(0,.35,1).normalize();
  H.pos.copy(b.ctr).addScaledVector(dir,b.R+2600);H.gv.set(0,0,0);H.spd=0;H.boost=0;F.landed=null;S.hover=true;
  H.q.setFromUnitVectors(V(0,0,1),dir.clone().negate());
  window.snap=()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.82)};
  stepN(20,1/60);
  w.wpn=1;S.aim=true;stepN(20,1/60);w.cd=0;S.lmbDown=S.lmb=true;
});
// naladuj (2 s w 1/60), potem zwolnij i nagrywaj 1x
await p.evaluate(()=>{stepN(120,1/60);G.S.lmb=false;G.S.lmbUp=true;});
const mode=process.argv[4]||'1x'; const dt=mode==='1x'?1/30:1/120;
const N=+process.argv[5]||90;
for(let i=0;i<N;i++){const r=await p.evaluate(dt=>{stepN(1,dt);const s=F.sparks.filter(s=>s.big)[0];return {s:s?{ph:s.ph,cap:!!s.captured,r:Math.round(s.rc||s.r)}:null,absT:tgt.absT>0,cut:tgt.cutT>0}},dt);
  if(i%1===0){const url=await p.evaluate(()=>snap());fs.writeFileSync(out+'/'+String(i).padStart(3,'0')+'.jpg',Buffer.from(url.split(',')[1],'base64'))}
  if(i%15===0)console.log(i,JSON.stringify(r))}
console.log('pageerrors',errs.length,errs.slice(0,3));await browser.close();})();
