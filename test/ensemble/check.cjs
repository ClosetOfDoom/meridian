const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');
 if(!['127.0.0.1','localhost','[::1]'].includes(url.hostname))throw Error('Local server only');
 url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
 p.setDefaultTimeout(120000);
 p.on('pageerror',e=>errors.push(String(e)));
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,550));console.error(errors.at(-1))}});
 const ev=f=>p.evaluate(f),key=k=>p.keyboard.press(k);
 await p.addInitScript(()=>{window.__NORAF=true;window.__NOREN=true});
 await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await ev(()=>__M.update(.016));assert.equal(await ev(()=>F.beings.length),9);
 console.log(await ev(()=>{
 const {S,H,keys,THREE:T,heroModel:m}=G;
 F.life.travel(1,0);F.life.descend(6.6);
 const tick=(n,hz=60)=>{for(let i=0;i<n;i++)__M.update(1/hz)};
 tick(36);
 const home=H.pos.clone(),face=F.hd.clone();
 const bones={};m.traverse(o=>{if(o.isBone)bones[o.name.replace('mixamorig','')]=o});
 const report={};let count=0;
 const vec=()=>new T.Vector3();
 const legs=Object.keys(bones).filter(k=>/Leg|Foot/.test(k));
 console.log('rig',legs,F.landed?.n);
 if(legs.length!==6)throw Error('bones');
 for(const hz of [30,60,120])for(const aim of [false,true])for(const k of ['W','WD','D','SD','S','SA','A','WA']){
   H.pos.copy(home);F.hd.copy(face);S.aim=aim;
   for(const c of 'WSAD')keys['Key'+c]=k.includes(c);
   tick(Math.ceil(.32*hz),hz);
   const v=H.pos.clone();tick(1,hz);
   const n=H.pos.clone().sub(F.landed.ctr).normalize(),travel=H.pos.clone().sub(v).projectOnPlane(n).normalize();
   const front=new T.Vector3(0,0,1).applyQuaternion(m.getWorldQuaternion(new T.Quaternion())).projectOnPlane(n).normalize();
   const expected=face.clone().multiplyScalar(+k.includes('W')-k.includes('S')).addScaledVector(vec().crossVectors(face,n),+k.includes('D')-k.includes('A')).normalize();
   if(travel.dot(expected)<.985||front.dot(aim?face:travel)<.985)throw Error([hz,aim,k,travel.dot(expected),front.dot(aim?face:travel),JSON.stringify(F.stepInfo)]);
   for(const k of legs)if(!(Math.abs(bones[k].quaternion.length()-1)<.001))throw Error(k);
   count++;
   if(aim&&k==='D'&&hz===60){
    report.feet=[];for(let i=0;i<20;i++){tick(1);const foot=m.worldToLocal(bones.LeftFoot.getWorldPosition(vec()));report.feet.push(foot.toArray().map(x=>+x.toFixed(3)))}
   }
 }
 for(const c of 'WSAD')keys['Key'+c]=false;
 tick(8);const phase=F.stridePhase;tick(8);if(F.stridePhase!==phase)throw Error('idle drift');
 return {count,...report}
 }));
 console.log(await ev(()=>{
  const {S,H,keys,THREE:T}=G;
  const tick=n=>{for(let i=0;i<n;i++)__M.update(1/60)};
  const check=(v,m)=>{if(!v)throw Error(m)};
  S.aim=false;keys.KeyW=true;keys.ShiftLeft=true;tick(14);
  check(F.stepInfo.v>48,'sprint '+F.stepInfo.v);
  keys.KeyW=false;keys.KeyS=true;tick(1);check(F.stepInfo.v<1,'reversal');
  tick(16);check(F.stepInfo.v>48,'resume');
  keys.KeyS=keys.ShiftLeft=false;keys.KeyD=true;
  const distance=(a)=>a.clone().sub(H.pos).projectOnPlane(H.pos.clone().sub(F.landed.ctr).normalize()).length();
  tick(12);F.W.wpn=0;F.W.cd=0;S.lmbDown=S.lmb=true;tick(2);
  S.lmbUp=true;S.lmb=false;tick(2);check(S.clip?.n?.startsWith('Sun_'),'melee '+S.clip?.n);
  const slash=H.pos.clone();tick(6);check(distance(slash)<.025,'attack slide '+distance(slash));
  tick(65);check(F.stepInfo.v>5,'resume from slash');
  keys.Space=true;tick(16);const base=H.pos.clone();tick(10);
  check(F.jcOn&&distance(base)<.025,'jump slide');
  keys.KeyC=true;tick(1);keys.KeyC=keys.Space=keys.KeyD=false;tick(2);
  return 'sprint, reversal, attack, charge PASS'
 }));
 await p.waitForFunction(()=>F.beings.every(q=>q.actor)&&__M.apep.actor&&__M.fen.actor&&F.beasts?.length>0);
 console.log(await ev(async()=>{
  const T=G.THREE, V=(...a)=>new T.Vector3(...a),test=root=>root.traverse(o=>{if(!Number.isFinite(o.quaternion.length())||Math.abs(o.quaternion.length()-1)>.001)throw Error('rotation '+o.name)});
  for(const a of F.beings){
   for(let i=0;i<220;i++)a.actor.npc(1/60,1.3,i>=130,.3,.2);
   test(a.m)
  }
  for(const a of [__M.apep,__M.fen]){
   for(let i=0;i<200;i++)a.actor.boss(1/60,i<120?'tele':'idle',2-i/60,2);
   test(a.model)
  }
  const b=F.beasts[0],{serpent}=await import('./motion/slither.js');
  const origin=V(),rig=serpent(T,b,origin,V(0,0,1),V(1,0,0));
  if(!rig)throw Error('missing rig');
  b.fwdv.set(0,0,1);
  for(const st of ['emerge','circle','tele','lunge','recover','volley']){
   b.state=st;
   for(let i=0;i<90;i++){
    b.t=i/60;
    if(st==='emerge')rig.head(4.15*i/89);
    rig.pose(1/60,st==='emerge');
    const head=b.g.getObjectByName('Spine19').getWorldPosition(V());
    if(!(head.distanceTo(b.pos)<.01))throw Error('head '+st);
   }
   test(b.g)
  }
  return '9 guardians, Apep, Fenrir, Leviathan PASS'
 }));
 assert.deepEqual(errors,[]);console.log('PASS')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
