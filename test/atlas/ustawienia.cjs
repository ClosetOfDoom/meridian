// MERIDIAN. F8 i suwaki (P) z prawdziwym AudioContext: zapis i odczyt po przeladowaniu. node ustawienia.cjs http://127.0.0.1:4173/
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
  assert(await p.evaluate(()=>!!G.AU.ctx&&G.AU.ctx.state!=='closed'&&!!G.AU.music&&!!G.AU.fx),'AudioContext i szyny music/fx');
  await p.keyboard.press('F8');
  assert(await p.evaluate(()=>!G.AU.on&&G.AU.m.gain.value===0),'F8 wycisza');
  await p.evaluate(()=>{F.vol.m=.2;F.vol.s=.3;F.vol.v=.4;G.AU.refresh()});
  assert(await p.evaluate(()=>Math.abs(G.AU.music.gain.value-.2)<1e-6&&Math.abs(G.AU.fx.gain.value-.3)<1e-6),'suwaki steruja szynami');
  await p.evaluate(()=>F.save?.());
  const sv=await p.evaluate(()=>({muted:localStorage.merMuted,save:Object.keys(localStorage)}));
  assert.equal(sv.muted,'1');
  await p.close();
  [p,errs]=await open();
  assert(await p.evaluate(()=>!G.AU.on),'wyciszenie po przeladowaniu');
  await p.keyboard.press('F8');
  assert(await p.evaluate(()=>G.AU.on&&G.AU.m.gain.value>0),'F8 wlacza');
  console.log('keys',sv.save.join(','),'vol',JSON.stringify(await p.evaluate(()=>F.vol)));
  assert.equal(errs.length,0,errs.join('|'));
  console.log('PASS');
 }finally{await browser.close()}
})();
