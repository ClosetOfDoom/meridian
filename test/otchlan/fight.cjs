// MERIDIAN. Node 20+ i Playwright, test na osobnej, czystej sesji lokalnej gry.
// node test.cjs http://127.0.0.1:4173/
'use strict';
const path=require('node:path');
const {chromium}=require('playwright');
const address=new URL(process.argv[2]||'http://127.0.0.1:4173/');
if(!['localhost','127.0.0.1','[::1]'].includes(address.hostname))throw Error('Podaj lokalny URL gry');
const mode=process.argv[3]||'all';
if(!['all','lock','fast','movie','--clips'].includes(mode))throw Error('Użyj all, lock, fast albo --clips');
const summary=[],errors=[];
async function launch(browser,normal=false){
  const u=new URL(address);
  if(!normal)u.searchParams.set('test','1');else u.searchParams.delete('test');
  const p=await browser.newPage({viewport:{width:704,height:396}});
  p.setDefaultTimeout(25000);
  p.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message)});
  p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('404')){errors.push(m.text());console.error('console',m.text().slice(0,250))}});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',route=>{
    const f=route.request().url().split('@0.160.0/')[1].split('?')[0];
    return route.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}});
  });
  await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
  await p.goto(u.href,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>window.__M.startFree());
  await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
  await p.evaluate(()=>{
    const {S,H,THREE:T}=G;
    const c=G.renderer.domElement;
    if(c!==document.getElementById('c'))throw Error('Nie rozpoznano canvas gry');
    const qa=window.meridianProbe={};
    qa.step=(n,hz)=>{
      for(let j=0;j<n;j++){
        __M.update(1/hz);
        G.camera.updateMatrixWorld(true);
        if(!Number.isFinite(H.pos.lengthSq()+H.q.lengthSq()+S.t))throw Error('NaN');
      }
    };
  });
  return p;
}
(async()=>{
const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--no-proxy-server','--enable-unsafe-swiftshader']});
try{
 const p=await launch(browser);p.on('console',m=>{if(m.text().includes('ERROR'))console.log(m.text().slice(-440))});
 await p.evaluate(()=>{
 const {step}=meridianProbe;
 window.tick=step;window.snap=()=>{G.composer.render();return G.renderer.domElement.toDataURL('image/jpeg',.94)};
 window.state=()=>[F.landed?.n,F.alt,F.air,F.life.zone?.people.length,F.life.zone?.site?.id,G.H.pos.toArray(),G.renderer.info.render.calls]
 });
 const run=async fn=>console.log(await p.evaluate(fn));
 const save=async name=>require('fs').writeFileSync(name+'.jpg',Buffer.from((await p.evaluate(()=>snap())).split(',')[1],'base64'));
 await p.waitForFunction(()=>F.beasts.length>1);
 await run(()=>{
 window.key=code=>dispatchEvent(new KeyboardEvent('keydown',{code}));
 window.shot=(hz,sec)=>{key('Digit8');tick(hz,hz);G.S.aim=true;G.S.lmbDown=G.S.lmb=true;tick(Math.round(sec*hz),hz);G.S.lmb=false;G.S.lmbUp=true;tick(1,hz);G.S.aim=false};
 window.info=()=>[F.bhs.length,F.sparks.length,F.boss?.state,F.boss?.hp,G.S.hp,G.H.pos.toArray().map(Math.round),F.boss?.pos.toArray().map(Math.round)];
 shot(60,.12);return info()
 });
 await run(()=>{
 const {S,H,THREE:T}=G;tick(270,60);key('Digit1');
 S.aim=true;S.lmbDown=S.lmb=true;
 let states=[],last='';
 for(let i=0;i<60*75&&F.boss&&!S.over;i++){
  const b=F.boss,v=b.pos.clone().sub(H.pos).normalize();
  H.q.setFromUnitVectors(new T.Vector3(0,0,1),v);
  if(last!==b.state){states.push([b.state,b.hp,S.hp]);last=b.state}
  tick(1,60);
 }
 if(F.boss||S.over||!states.some(x=>x[0]==="fall"))throw Error("Błysk nie zabił Lewiatana");return [info(),states]
 })
 if(errors.length)throw Error(errors.join(','));console.log('PASS')
}finally{await browser.close()}})()
