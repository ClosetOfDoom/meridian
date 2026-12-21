const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 p.setDefaultTimeout(120000);
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,200))});
 const ev=f=>p.evaluate(f),key=k=>p.keyboard.press(k);
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await ev(()=>__M.update(.016));assert.equal(await ev(()=>F.beings.length),9);
 await key('m');await p.locator('#atlas').waitFor();
 await p.waitForTimeout(350);await p.mouse.click(490,340);await p.waitForTimeout(750);
 assert(await p.locator('#atlas aside select option').count()>0);
 await key('F8');assert(await ev(()=>!G.AU.on&&G.AU.m.gain.value===0));
 await p.locator('#route').click();await ev(()=>G.routeUpdate());
 assert(await ev(()=>!window.__atlasOpen&&!window.__PAUSE));
 await key('p');await key('F8');assert(await ev(()=>G.AU.m.gain.value>0));
 await ev(()=>{for(const r of document.querySelectorAll('#sv input')){r.value=0;r.dispatchEvent(new Event('input'))}});
 assert(await ev(()=>G.AU.music.gain.value===0&&G.AU.fx.gain.value===0&&F.vol.v===0));
 await key('m');await key('Escape');assert(await ev(()=>window.__PAUSE));
 await key('p');await key('m');const before=await p.locator('#atlas h2').innerText();await key('ArrowRight');
 assert.notEqual(await p.locator('#atlas h2').innerText(),before);await key('m');
 await p.setViewportSize({width:850,height:480});await key('m');await p.waitForTimeout(480);
 assert(await p.locator('#atlas canvas').isVisible());await key('m');
 await ev(()=>window.__M.frame(performance.now()));assert.deepEqual(errors,[]);
 console.log('Atlas Node PASS');
 if(process.argv.includes('--echoes'))await require('../echoes/check.cjs')({ev,key,p,assert});
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
