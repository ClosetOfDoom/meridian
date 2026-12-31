'use strict';
/* Wspólny launcher testów floty: node <test>.cjs http://127.0.0.1:4173/  (MERIDIAN_CHROME, MERIDIAN_THREE, NODE_PATH jak w test/README.md) */
const path=require('node:path');const {chromium}=require('playwright');
exports.open=async function(url,opt={}){
  const u=new URL(url||'http://127.0.0.1:4173/');u.searchParams.set('test','1');
  const browser=await chromium.launch({headless:true,executablePath:process.env.MERIDIAN_CHROME||undefined,args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']});
  const errors=[];const ctx=await browser.newContext({viewport:{width:opt.w||640,height:opt.h||360},storageState:opt.storage});const p=await ctx.newPage();p.setDefaultTimeout(60000);
  p.on('pageerror',e=>{errors.push(e.message);console.error('pageerror',e.message,'\n'+(e.stack||'(brak stosu)'))});
  p.on('console',m=>{if(m.type()==='error'&&!/404|403|accounts.google/.test(m.text())){errors.push(m.text());console.error('console',m.text().slice(0,250))}});
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
  /* MERIDIAN_RNG=<ziarno>: pełna powtarzalność. Przy starcie modele wczytują się asynchronicznie w różnej kolejności, więc każde
     miejsce wywołania Math.random ma wtedy własny strumień; po starcie jeden strumień, zerowany przed każdym blokiem testu (s.ev),
     żeby zadania w tle (prekompilacja shaderów, doładowania) nie przesuwały losowań symulacji. */
  if(process.env.MERIDIAN_RNG)await p.addInitScript(sd=>{
    const gen=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
    const site=new Map();let main=null;
    Math.random=()=>{if(main)return main();const k=(new Error().stack||'').split('\n').slice(2,4).join('|');let g=site.get(k);
      if(!g){let h=2166136261^sd;for(let i=0;i<k.length;i++)h=Math.imul(h^k.charCodeAt(i),16777619);site.set(k,g=gen(h))}return g()};
    window.__reseed=v=>{main=gen(Math.imul(v+1,2654435761))}},+process.env.MERIDIAN_RNG);
  await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});if(!opt.storage&&!opt.seed)await p.addInitScript(()=>{try{if(!sessionStorage.__init){localStorage.clear();sessionStorage.__init=1}}catch(e){}});
  if(opt.seed)await p.addInitScript(seed=>{try{if(!sessionStorage.__init){localStorage.clear();for(const k in seed)localStorage.setItem(k,seed[k]);sessionStorage.__init=1}}catch(e){}},opt.seed);
  if(opt.przed)await opt.przed(p); // np. wstrzymanie pliku w sieci (test/zycie/podmiana-domow.cjs)
  await p.goto(u.href,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await p.evaluate(()=>window.__M.startFree());
  await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
  await p.waitForFunction(()=>F.cosmos?.protos?._ready&&F.shipSrc?.()&&F.fleet&&F.ships.length>0,null,{timeout:60000});
  await p.waitForFunction(()=>F.beasts?.length>0,null,{timeout:45000}).catch(()=>{}); // lewiatan bywa wczytany później niż statki; test, który go potrzebuje, sam zgłosi brak
  await p.evaluate(()=>{for(let i=0;i<6;i++)__M.update(1/60)});
  await p.evaluate(()=>{window.step=(n,hz=60)=>{for(let i=0;i<n;i++)__M.update(1/hz)}});
  const seed=process.env.MERIDIAN_RNG?+process.env.MERIDIAN_RNG:null;let block=0;
  // ziarno i blok testu w jednym wywołaniu: między dwoma evaluate wchodzą zadania w tle i zużywają liczby losowe
  const ev=(f,a)=>seed===null?p.evaluate(f,a):p.evaluate(({v,src,a})=>{__reseed(v);return (0,eval)('('+src+')')(a)},{v:seed*1000+block++,src:f.toString(),a});
  if(seed!==null)await p.evaluate(v=>__reseed(v),seed*1000+999);
  return {browser,ctx,p,errors,ev,close:()=>browser.close()}};
