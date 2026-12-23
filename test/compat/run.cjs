'use strict';
// Uruchamia test/compat/index.html w Chromium i wypisuje wynik każdej biblioteki.
// node test/compat/run.cjs [url] [--gpu]   (serwer: node test/serve.mjs <repo> 4173)
// Domyślnie Chromium z Playwright (GPU, gdy dostępne), --soft: wymuszony SwiftShader (bez GPU), --gpu: Chrome z systemu.
const {chromium}=require('playwright');
(async()=>{
 const gpu=process.argv.includes('--gpu'),url=process.argv.slice(2).find(a=>!a.startsWith('--'))||'http://127.0.0.1:4173/test/compat/index.html';
 const opts=gpu?{channel:'chrome',headless:true,args:['--use-angle=d3d11','--ignore-gpu-blocklist','--enable-gpu']}:{executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader',...(process.argv.includes('--soft')?['--use-angle=swiftshader']:[])]};
 const browser=await chromium.launch(opts);let fail=0;
 try{
  const p=await browser.newPage();const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(url);await p.waitForFunction(()=>window.__compat,null,{timeout:180000});
  const r=await p.evaluate(()=>window.__compat);
  console.log('three r'+r.three+' · GPU: '+r.gpu);
  for(const [n,t] of Object.entries(r.testy)){if(!t.ok)fail++;console.log((t.ok?'PASS ':'FAIL ')+n+'  '+JSON.stringify(t.info||{blad:t.blad}))}
  if(errors.length){fail++;console.log('FAIL błędy strony',errors.slice(0,3))}
 }finally{await browser.close()}
 console.log(fail?`FAIL (${fail})`:'PASS');process.exitCode=fail?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});
