const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await browser.newPage({viewport:{width:360,height:202}}),errors=[];
 p.setDefaultTimeout(120000);
 p.on('pageerror',e=>{console.error(e.stack);errors.push(String(e))});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,550));console.error(errors.at(-1))}});
 const ev=f=>p.evaluate(f),key=k=>p.keyboard.press(k);
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await ev(()=>__M.update(.016));assert.equal(await ev(()=>F.beings.length),9);
 await p.waitForFunction(()=>F.props&&F.cosmos.protos._ready);
 console.log(await ev(()=>{
 const {THREE:T,H,S,camera}=G,V=(...a)=>new T.Vector3(...a),d=V(0,0,-1);
 const b=F.planets[0];F.W.wpn=2;H.pos.copy(b.ctr).add(V(0,0,b.R+6859));H.gv.setScalar(0);H.spd=130;H.q.setFromAxisAngle(V(0,1,0),Math.PI);
 G.renderer.setSize(360,202);G.composer.setSize(360,202);let rendered=0;const times=[],frames=[],sweep=F.post;
 F.post=(...args)=>{const a=performance.now();sweep(...args);times.push(performance.now()-a)};
 function tick(count){for(let j=0;j<count;j++){
  camera.position.copy(H.pos);camera.up.set(0,1,0);camera.lookAt(H.pos.clone().add(d));camera.updateMatrixWorld();
  const t=performance.now();__M.update(1/60);frames.push(performance.now()-t);
  if((window.__WV.length&&rendered===0)||(b.cutT>0&&rendered===1)||(b.absT&&rendered===2)){
   G.composer.render();G.renderer.getContext().finish();rendered++
  }
 }}
 function charge(n){S.lmbDown=S.lmb=true;tick(n);S.lmb=false;S.lmbUp=true;tick(1)}
 S.aim=true;charge(70);const bolt=!!F.W.lz;tick(125);S.aim=false;
 charge(103);tick(234);const cut=b.cutT;
 tick(420);
 if(!bolt||!F.W.sunNova||!cut||!b.absT)throw Error(JSON.stringify({bolt,nova:F.W.sunNova,cut,abs:b.absT,times:times.length}));
 const stats=a=>({count:a.length,total:a.reduce((x,y)=>x+y,0).toFixed(1),max:Math.max(...a),p95:a.sort((x,y)=>x-y)[Math.floor(a.length*.95)],slow:a.filter(x=>x>16.67).length});
 if(rendered!==3)throw Error("render count "+rendered);return {rendered,bolt,cut,sweeps:stats(times),logic:stats(frames)}
 }));
 assert.deepEqual(errors,[]);console.log('Charged PASS')
 }finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1})
