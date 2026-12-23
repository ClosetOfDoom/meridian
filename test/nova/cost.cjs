'use strict';
/* NOVA: orientacyjny koszt klatki walki (GPU współdzielone, headless Chromium, 960x540).
   Ten sam przebieg na dowolnym serwerze (np. stara i nowa wersja): spokój, combo Świt-Zenit-Korona, ładowanie i Supernowa.
   Czas = __M.update + composer.render + gl.finish (synchronizacja GPU), średnia i p95 w ms.
   node test/nova/cost.cjs http://127.0.0.1:4173/ [powtórzenia=3] */
const path=require('node:path');const {chromium}=require('playwright');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');const reps=+(process.argv[3]||3);
 const b=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist']});
 try{
  const p=await b.newPage({viewport:{width:960,height:540}});p.setDefaultTimeout(180000);
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:path.join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*','content-type':'application/javascript'}})});
  await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true;window.__MUSOFF=true});
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>__M.startFree());
  await p.waitForFunction(()=>window.F?.W&&G.S.running);await p.waitForFunction(()=>F.cosmos?.protos?._ready&&F.props,null,{timeout:120000});
  const r=await p.evaluate(reps=>{
   const {S,H,THREE:T}=G,W=F.W,gl=G.renderer.getContext();
   const frame=()=>{const a=performance.now();S.hp=100;H.inv=9;__M.update(1/60);G.composer.render();gl.finish();return performance.now()-a};
   const tap=()=>{S.lmbDown=S.lmb=true;F.duel.down();S.lmb=false;S.lmbUp=true;F.duel.up()};
   const b=F.planets.find(b=>b.n==='PIASKOWA');const n=new T.Vector3(0,1,0);H.pos.copy(b.ctr).addScaledVector(n,b.R*(1+F.tH(b,n))+.2);H.gv.set(0,0,0);H.spd=0;H.q.setFromAxisAngle(new T.Vector3(0,1,0),Math.PI);
   for(let i=0;i<90;i++)frame();W.wpn=0;W.cd=0;
   const seg={idle:[],combo:[],charge:[]};
   for(let k=0;k<reps;k++){
    for(let i=0;i<60;i++)seg.idle.push(frame());
    tap();for(let i=0;i<24;i++)seg.combo.push(frame());tap();for(let i=0;i<34;i++)seg.combo.push(frame());tap();for(let i=0;i<60;i++)seg.combo.push(frame());
    for(let i=0;i<120;i++)frame();W.cd=0;
    tap();for(let i=0;i<24;i++)frame();tap();for(let i=0;i<34;i++)frame();S.lmbDown=S.lmb=true;for(let i=0;i<70;i++)seg.charge.push(frame());S.lmb=false;S.lmbUp=true;for(let i=0;i<50;i++)seg.charge.push(frame());
    for(let i=0;i<180;i++)frame();W.cd=0;
   }
   const st=a=>{const s=a.slice().sort((x,y)=>x-y);return {n:a.length,mean:+(a.reduce((x,y)=>x+y,0)/a.length).toFixed(2),p95:+s[Math.floor(s.length*.95)].toFixed(2),max:+s.at(-1).toFixed(2)}};
   return {renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),idle:st(seg.idle),combo:st(seg.combo),charge:st(seg.charge),calls:G.renderer.info.render.calls,nova:!!F.nova};
  },reps);
  console.log(JSON.stringify(r,null,1));
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
