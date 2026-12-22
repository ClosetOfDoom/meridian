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
 await key('j');
 await ev(()=>{window.steps=n=>{for(let i=0;i<n;i++)__M.update(1/30)};steps(203)});
 await ev(()=>{
 const z=F.life.zone;console.log(z.site?.id);
 window.nearChief=()=>{const z=F.life.zone;G.H.pos.copy(z.people[0].world);G.H.gv.setScalar(0);steps(1)};
 nearChief()
 });
 await key('7');
 console.log(await ev(()=>{window.defeat=()=>{
 const z=F.life.zone;steps(2);
 const foes=z.people.filter(o=>o.raid);
 for(const o of foes)if(!z.hit(o.world,1,4))throw Error('hit');
 steps(2);return foes.length};
 window.startRes=F.res;return [defeat(),F.res-startRes,F.life.zone.site.safe,F.dominion.summary()]
 }));
 assert.equal(await ev(()=>F.res-startRes),90);
 await key('7');assert.equal(await ev(()=>F.dominion.fighting),null);
 assert(await ev(()=>{G.S.hp=60;steps(3);return G.S.hp>60}));
 await ev(()=>{const d=F.dominion;window.one=F.life.zone.site;window.two=d.target;d.update(181);F.save()});
 assert(await ev(()=>two.occupied&&!two.safe&&F.dominion.target!==two));
 await key('Shift+j');assert(await ev(()=>!!F.life.trip));
 await ev(()=>{steps(204);nearChief()});
 await key('7');assert.equal(await ev(()=>defeat()),3);
 await ev(()=>{F.life.travel(0,two.id);steps(204);nearChief()});
 await key('7');assert.equal(await ev(()=>defeat()),4);
 assert(await ev(()=>two.safe&&!two.occupied&&F.res-startRes===270));
 await ev(()=>{F.save();one.safe=two.safe=false;F.load()});
 assert(await ev(()=>one.safe&&two.safe&&F.res-startRes===270));
 assert.deepEqual(errors,[]);console.log('Dominion PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
