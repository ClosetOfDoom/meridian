const assert=require('node:assert/strict');const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
 try{
 const p=await b.newPage({serviceWorkers:'block',viewport:{width:1080,height:608}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400){if(process.env.ALLOW_NO_MUSIC==='1'&&new URL(r.url()).pathname.startsWith('/assets/music/'))console.warn('Missing audio',r.url());else errors.push(r.url())}});
 p.on('requestfailed',r=>{if(r.resourceType()==='script')errors.push(r.url())});
 await require('./offline.cjs')(p,process.argv[2]);
 await p.addInitScript(()=>{window.__NORAF=true;localStorage.setItem('mer_intro','1')});
 await p.goto(process.argv[2]);
 await p.locator('#bF').click({timeout:30000});
 await p.waitForFunction(()=>window.F?.life&&G.S.running);
 await p.keyboard.press('j');
 console.log(await p.evaluate(()=>{if(!F.life.trip)throw Error('keyboard');for(let i=0;i<426;i++){__M.update(1/60);G.camera.updateMatrixWorld()}G.composer.render();if(F.landed?.n!=='NEMEA'||document.pointerLockElement!==G.renderer.domElement||F.life.zone.site.id!==0)throw Error('arrival or lock');return [F.landed.n,document.pointerLockElement?.id,F.life.zone.site.id]}))
 await p.screenshot({path:'screen.jpg'});
 await p.keyboard.down('w');
 console.log(await p.evaluate(()=>{const a=G.H.pos.clone();for(let i=0;i<121;i++){__M.update(1/60);G.camera.updateMatrixWorld()}if(a.distanceTo(G.H.pos)<65)throw Error("walk");return a.distanceTo(G.H.pos)}))
 await p.keyboard.up('w');await p.keyboard.press('g');console.log(await p.evaluate(()=>{__M.update(1/60);G.composer.render();if(F.life.zone.site.quest!==1)throw Error("quest");return F.life.zone.site.quest}));await p.screenshot({path:'screen2.jpg'});
 assert.deepEqual(errors,[]);console.log('PASS smoke')
 }finally{await b.close()}
})()
