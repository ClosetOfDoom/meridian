// MERIDIAN. Zapis postepu ech (Echa) po prawdziwym przeladowaniu strony; trwajaca ekspedycja nie jest zapisywana. node zapis-echa.cjs http://127.0.0.1:4173/
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
  const ctx=await browser.newContext({viewport:{width:1280,height:720}});
  const open=async()=>{const p=await ctx.newPage();p.setDefaultTimeout(120000);const errs=[];p.on('pageerror',e=>errs.push(String(e)));
   if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
   await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true});
   await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
   await p.evaluate(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
   await p.evaluate(()=>__M.update(.016));return [p,errs]};
  let [p,errs]=await open();
  // ukoncz ekspedycje 1 (rdzenie, Blysk) prawdziwymi wywolaniami modulu
  const r1=await p.evaluate(()=>{const x=F.echoes,old=F.res;if(!x.start(1))return 'nostart';const a=x.active,T=G.THREE;G.H.pos.copy(G.echoPoint).addScaledVector(a.axis,-300);x.update(.02);x.update(.02);
   for(let j=0;j<a.n;j++){const pt=G.echoPoint.clone();x.update(.02);x.hit(pt.clone().addScaledVector(new T.Vector3(1,0,0),160),pt,1)}
   return [x.count(),F.res-old,!x.active]});
  console.log('ukonczona',JSON.stringify(r1));assert.equal(r1[0],1);assert.equal(r1[1],120);
  // trwajaca ekspedycja 2 + zapis
  assert(await p.evaluate(()=>{F.echoes.start(2);F.save();return !!F.echoes.active}));
  await p.close();
  [p,errs]=await open();
  const r2=await p.evaluate(()=>[F.echoes.count(),!F.echoes.active,F.res,JSON.parse(localStorage.mer_save_v1).echoes]);
  console.log('po przeladowaniu',JSON.stringify(r2));
  assert.equal(r2[0],1,'rekord zachowany');assert(r2[1],'trwajaca nie zapisana');
  // duplikat nie wyplaca ponownie
  const r3=await p.evaluate(()=>{const x=F.echoes,old=F.res,T=G.THREE;x.start(1);const a=x.active;G.H.pos.copy(G.echoPoint).addScaledVector(a.axis,-300);x.update(.02);x.update(.02);for(let j=0;j<a.n;j++){const pt=G.echoPoint.clone();x.update(.02);x.hit(pt.clone().addScaledVector(new T.Vector3(1,0,0),160),pt,1)}return F.res-old});
  assert.equal(r3,0,'duplikat bez nagrody');
  // stary zapis bez pola echoes = brak rekordow
  assert(await p.evaluate(()=>{const o=JSON.parse(localStorage.mer_save_v1);delete o.echoes;localStorage.mer_save_v1=JSON.stringify(o);F.echoes.load(undefined);return F.echoes.count()===0}));
  await p.close();
  console.log('PASS');
 }finally{await browser.close()}
})();
