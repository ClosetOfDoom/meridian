'use strict';
// Watchdog pętli gry działający POZA stroną (Node + CDP). Nie wymaga haków w kodzie gry, więc działa też na wersji produkcyjnej.
// Wykrywa:
//  STALL – pętla klatek umarła: brak nowych wywołań requestAnimationFrame i brak nowych klatek WebGL przez stallMs, a strona odpowiada,
//  HANG  – wątek główny zablokowany (nieskończona pętla, ciężka synchroniczna operacja): page.evaluate nie wraca przez hangMs;
//          wtedy watchdog wstrzymuje debugger przez CDP i zapisuje stos wywołań, w którym utknął wątek.
// Zbiera też: nieprzechwycone wyjątki, odrzucone obietnice, długie zadania (longtask), utratę kontekstu WebGL.
//
// Użycie jako moduł:  const wd=await watchdog(page,{stallMs,hangMs}); ... await page.goto(...); wd.start(); ... const rep=await wd.stop();
//   (watchdog(page) trzeba wywołać PRZED page.goto, bo instaluje skrypt startowy)
// Użycie z wiersza poleceń:
//   node tools/watchdog.cjs <url> [--seconds 60] [--scenario plik.js] [--stall 2000] [--hang 5000] [--gpu]
//   plik scenariusza eksportuje async (page)=>{...} i steruje grą; watchdog pilnuje pętli przez cały czas.
//   Kod wyjścia 1, gdy wykryto STALL lub HANG.

const INIT=()=>{
 const wd=window.__wd={raf:0,gl:0,lastRaf:0,errors:[],rejections:[],long:[],ctxLost:0,started:performance.now()};
 const raf=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=cb=>raf(t=>{wd.raf++;wd.lastRaf=performance.now();return cb(t)});
 // klatki liczone osobno dla każdego płótna: strona może mieć inne pętle i konteksty (UI, minimapa), które żyją dalej po śmierci pętli gry;
 // sygnałem życia jest największe widoczne płótno (główny widok gry)
 wd.by=new Map();
 for(const C of [window.WebGL2RenderingContext,window.WebGLRenderingContext])if(C){const clear=C.prototype.clear;C.prototype.clear=function(m){wd.gl++;const c=this.canvas;wd.by.set(c,(wd.by.get(c)||0)+1);return clear.call(this,m)}}
 wd.main=()=>{let best=null,a=-1;for(const [c,n] of wd.by){const r=c.getBoundingClientRect?.(),s=r?r.width*r.height:0;if(s>a){a=s;best=n}}return best??0};
 addEventListener('error',e=>{if(wd.errors.length<50)wd.errors.push(String(e.error?.stack||e.message).slice(0,600))});
 addEventListener('unhandledrejection',e=>{if(wd.rejections.length<50)wd.rejections.push(String(e.reason?.stack||e.reason).slice(0,600))});
 document.addEventListener('webglcontextlost',()=>{wd.ctxLost++},true);
 try{new PerformanceObserver(l=>{for(const e of l.getEntries()){wd.long.push(Math.round(e.duration));if(wd.long.length>400)wd.long.splice(0,200)}}).observe({type:'longtask',buffered:true})}catch(_){}
};

async function watchdog(page,{stallMs=2000,hangMs=5000,pollMs=500,log=()=>{}}={}){
 await page.addInitScript(INIT);
 const cdp=await page.context().newCDPSession(page);
 let timer=null,busy=false,last=null,lastChange=Date.now(),events=[],samples=0,maxGap=0,hung=false;
 const to=(p,ms,v)=>Promise.race([p,new Promise(r=>setTimeout(()=>r(v),ms))]);
 // debugger włączony zawczasu: przy zablokowanym wątku głównym Debugger.enable już nie przejdzie, a Debugger.pause przerywa pętlę JS
 let dbg=false;const enableDbg=async()=>{if(dbg)return;dbg=!!(await to(cdp.send('Debugger.enable').then(()=>true,()=>false),3000,false))};
 const snap=()=>page.evaluate(()=>{const w=window.__wd;if(!w)return null;return {raf:w.raf,gl:w.gl,main:w.main(),vis:document.visibilityState,err:w.errors.length,rej:w.rejections.length,ctx:w.ctxLost,long:w.long.length}});
 async function hangStack(){
  // wątek główny nie odpowiada: wstrzymaj debugger i pobierz stos
  try{
   if(!dbg)return ['(debugger nie był włączony przed zawieszeniem)'];
   const paused=new Promise(res=>cdp.once('Debugger.paused',res));
   await to(cdp.send('Debugger.pause'),3000);
   const ev=await Promise.race([paused,new Promise(r=>setTimeout(()=>r(null),4000))]);
   if(!ev)return ['(debugger nie zatrzymał wątku w 4 s)'];
   const st=ev.callFrames.slice(0,12).map(f=>`${f.functionName||'(anonimowa)'} ${f.url.split('/').pop()}:${f.location.lineNumber+1}:${f.location.columnNumber+1}`);
   await to(cdp.send('Debugger.resume').catch(()=>{}),2000);
   return st;
  }catch(e){return ['(CDP: '+e.message+')']}
 }
 async function poll(){
  if(busy||hung)return;busy=true;const t0=Date.now();
  try{
   const s=await Promise.race([snap(),new Promise(r=>setTimeout(()=>r('HANG'),hangMs))]);
   if(s==='HANG'){hung=true;const stack=await hangStack();events.push({type:'HANG',t:Date.now(),ms:Date.now()-t0,stack});log('HANG',stack);return}
   samples++;maxGap=Math.max(maxGap,Date.now()-t0);
   if(!s)return;
   // życie = nowe klatki głównego płótna; gdy strona nie ma WebGL, nowe wywołania rAF
   const beat=s.gl>0?s.main:s.raf;
   if(!last||beat!==last.beat){lastChange=Date.now()}
   else if(s.vis==='visible'&&Date.now()-lastChange>stallMs&&!events.some(e=>e.type==='STALL'&&e.beat===beat)){events.push({type:'STALL',t:Date.now(),beat,raf:s.raf,gl:s.gl,sinceMs:Date.now()-lastChange});log('STALL',s)}
   last={...s,beat};
  }catch(e){if(!/Target closed|has been closed/.test(e.message))events.push({type:'ERROR',msg:e.message})}
  finally{busy=false}
 }
 return {
  async start(){lastChange=Date.now();await enableDbg();timer=setInterval(poll,pollMs)},
  async stop(){clearInterval(timer);while(busy)await new Promise(r=>setTimeout(r,50));
   // przy zablokowanym wątku strona nie odpowie: raport bez danych ze strony zamiast czekania w nieskończoność
   const d=await Promise.race([page.evaluate(()=>{const w=window.__wd;if(!w)return null;const l=[...w.long].sort((a,b)=>b-a);return {raf:w.raf,gl:w.gl,mainFrames:w.main(),errors:w.errors,rejections:w.rejections,ctxLost:w.ctxLost,longCount:w.long.length,longTop:l.slice(0,8),longSumMs:w.long.reduce((a,b)=>a+b,0)}}).catch(()=>null),new Promise(r=>setTimeout(()=>r(null),hangMs))]);
   await to(cdp.detach().catch(()=>{}),2000);
   return {freeze:events.some(e=>e.type==='STALL'||e.type==='HANG'),events,samples,maxPollMs:maxGap,page:d}},
  events:()=>events
 };
}
module.exports={watchdog,INIT};

if(require.main===module){
 const {chromium}=require('playwright');
 const a=process.argv.slice(2),opt=(k,d)=>{const i=a.indexOf(k);return i>=0?a[i+1]:d};
 const url=a.find(x=>/^https?:/.test(x));if(!url){console.error('podaj adres strony');process.exit(2)}
 (async()=>{
  const gpu=a.includes('--gpu');
  const browser=await chromium.launch(gpu?{channel:'chrome',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist']}:{executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
  try{
   const page=await browser.newPage({viewport:{width:1280,height:720}});page.setDefaultTimeout(600000);
   if(process.env.MERIDIAN_THREE)await page.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*'}})});
   const wd=await watchdog(page,{stallMs:+opt('--stall',2000),hangMs:+opt('--hang',5000),log:(t,x)=>console.log('[watchdog]',t,JSON.stringify(x).slice(0,600))});
   await page.goto(url);await wd.start();
   const sc=opt('--scenario');
   if(sc){const fn=require(require('node:path').resolve(sc));await fn(page).catch(e=>console.log('[scenariusz] błąd:',e.message.slice(0,300)))}
   await page.waitForTimeout(+opt('--seconds',sc?5:30)*1000);
   const rep=await wd.stop();console.log(JSON.stringify(rep,null,1));
   console.log(rep.freeze?'WATCHDOG: ZAMROŻENIE':'WATCHDOG: pętla żyje');process.exitCode=rep.freeze?1:0;
  }finally{await browser.close()}
 })().catch(e=>{console.error(e);process.exitCode=2});
}
