'use strict';
// Sprawdza sam watchdog (tools/watchdog.cjs) na kontrolowanych stronach:
// 1. pętla rAF żyje -> brak zamrożenia, 2. pętla rAF umiera po wyjątku -> STALL, 3. nieskończona pętla JS -> HANG ze stosem wskazującym funkcję.
const {chromium}=require('playwright'),{watchdog}=require('../../tools/watchdog.cjs');
const page=(body)=>'data:text/html,'+encodeURIComponent(`<canvas id=c></canvas><script>const gl=c.getContext('webgl2');${body}</script>`);
const CASES=[
 ['żywa pętla',page(`function f(){gl.clear(16384);requestAnimationFrame(f)}requestAnimationFrame(f)`),r=>!r.freeze&&r.page.raf>60],
 ['pętla umiera po wyjątku',page(`let n=0;function f(){gl.clear(16384);if(++n===30)throw Error('test: blad w klatce');requestAnimationFrame(f)}requestAnimationFrame(f)`),r=>r.events.some(e=>e.type==='STALL')&&r.page.errors.some(e=>e.includes('test: blad'))],
 ['nieskończona pętla',page(`function f(){gl.clear(16384);requestAnimationFrame(f)}requestAnimationFrame(f);function zawieszenieTestowe(){let x=0;for(;;){x++}}setTimeout(zawieszenieTestowe,1000)`),r=>r.events.some(e=>e.type==='HANG'&&e.stack.some(s=>s.includes('zawieszenieTestowe')))&&r.page===null]
];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true});let fail=0;
 try{for(const [name,url,ok] of CASES){
  const p=await browser.newPage();const wd=await watchdog(p,{stallMs:1500,hangMs:3000,pollMs:300});
  await p.goto(url);await wd.start();await new Promise(r=>setTimeout(r,6000));const r=await wd.stop();
  const pass=ok(r);if(!pass)fail++;
  console.log((pass?'PASS ':'FAIL ')+name+'  '+JSON.stringify({freeze:r.freeze,events:r.events.map(e=>({type:e.type,stack:e.stack?.slice(0,2)})),raf:r.page?.raf,errors:r.page?.errors?.length}));
  await Promise.race([p.close().catch(()=>{}),new Promise(r=>setTimeout(r,2000))]);
 }}finally{await Promise.race([browser.close().catch(()=>{}),new Promise(r=>setTimeout(r,5000))])}
 console.log(fail?`FAIL (${fail})`:'PASS');process.exit(fail?1:0);
})().catch(e=>{console.error(e);process.exitCode=1});
