'use strict';
// PANTHEON: wspólny launcher. Gra w trybie testowym (?test=1, __NORAF, __NOREN),
// render ręczny przez G.composer (snap). Zmienne: MERIDIAN_CHROME, MERIDIAN_THREE, NODE_PATH.
const path=require('node:path');const {chromium}=require('playwright');
exports.open=async function(url,opt={}){
 const u=new URL(url||'http://127.0.0.1:4173/');
 if(!['localhost','127.0.0.1','[::1]'].includes(u.hostname))throw Error('Podaj lokalny URL gry');
 u.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--no-proxy-server','--enable-unsafe-swiftshader',...(opt.gpu?['--use-angle=d3d11','--ignore-gpu-blocklist']:[])]});
 const p=await browser.newPage({viewport:{width:opt.w||704,height:opt.h||396}});
 p.setDefaultTimeout(60000);const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});
 p.on('console',m=>{if(m.type()==='error'&&!/404|403/.test(m.text())){errors.push(m.text());console.error('console',m.text().slice(0,250))}});
 if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{
  const f=route.request().url().split('@0.160.0/')[1].split('?')[0];
  return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
 await p.goto(u.href,{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await p.evaluate(()=>window.__M.startFree());
 await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await p.waitForFunction(()=>F.beasts.length>1);
 await p.evaluate(()=>{
  const {S,H}=G;
  window.tick=(n,hz)=>{for(let j=0;j<n;j++){__M.update(1/hz);G.camera.updateMatrixWorld(true);
   if(!Number.isFinite(H.pos.lengthSq()+H.q.lengthSq()+S.t))throw Error('NaN bohatera');}};
  window.key=code=>dispatchEvent(new KeyboardEvent('keydown',{code}));
  // Strzał łuku: Digit8 ustawia gracza 2250 j. od czarnej dziury i wybiera łuk.
  window.shot=(hz,sec)=>{key('Digit8');tick(hz,hz);S.aim=true;S.lmbDown=S.lmb=true;tick(Math.round(sec*hz),hz);S.lmb=false;S.lmbUp=true;tick(1,hz);S.aim=false};
  window.snap=(q=.86)=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',q)};
  // Kamera boczna: chwilowo przestawia kamerę gry, renderuje i przywraca.
  // Planety są ukrywane na czas zrzutu bocznego, żeby nie zasłaniały areny.
  window.sideSnap=(eye,at,q=.86,fov=40)=>{const c=G.camera,p0=c.position.clone(),q0=c.quaternion.clone(),f0=c.fov;
   const hidden=F.planets.filter(b=>b.mesh?.visible);for(const b of hidden)b.mesh.visible=false;
   c.position.copy(eye);c.lookAt(at);c.fov=fov;c.updateProjectionMatrix();c.updateMatrixWorld(true);G.composer.render();const r=G.renderer.domElement.toDataURL('image/jpeg',q);
   for(const b of hidden)b.mesh.visible=true;
   c.position.copy(p0);c.quaternion.copy(q0);c.fov=f0;c.updateProjectionMatrix();c.updateMatrixWorld(true);return r};
 });
 return {browser,p,errors,close:()=>browser.close()};
};
exports.save=(file,url)=>require('fs').writeFileSync(file,Buffer.from(url.split(',')[1],'base64'));
