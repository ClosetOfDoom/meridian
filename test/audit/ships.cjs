'use strict';
// Statki i rajdy (motion/ships.js, motion/ecology.js):
// 1. zabicie pirata w jednym rajdzie nie daje „pomocy gracza” (i premii za ratunek) w następnym rajdzie tej grupy,
// 2. dwa rajdy nie polują na ten sam konwój; bez wolnego konwoju rajd czeka,
// 3. eskorta trafiona przez NPC nie kontratakuje gracza (po trafieniu przez gracza: kontratak jak dotąd),
// 4. statek naprawiony po dryfie (także po czarnej dziurze) wraca do zwykłego AI, bez chybotania, z silnikami,
// 5. skręt rajdu w pościgu nie zależy od częstotliwości klatek (30/60/120 Hz),
// 6. myśliwce z okrętu-matki, który ginie lub zostaje unieruchomiony, lecą dalej z miejsca, w którym są (bez skoku do punktu startu);
//    myśliwiec, który wrócił i stoi w kadłubie, znika razem z matką (wcześniej wyrzucało go z kadłuba),
// 7. uszkodzony frachtowiec, który odpłynął od konwoju, zostaje dobity przez piratów (wcześniej był poza zasięgiem i rajd wisiał do limitu 150 s).
const {chromium}=require('playwright');
(async()=>{
 const url=new URL(process.argv[2]||'http://127.0.0.1:4173/');url.searchParams.set('test','1');
 const browser=await chromium.launch({executablePath:process.env.MERIDIAN_CHROME,headless:true,args:['--enable-unsafe-swiftshader']});
 let fail=0;const ok=(n,c,x)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
 try{
  const p=await browser.newPage({viewport:{width:640,height:360}});p.setDefaultTimeout(900000);const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  const ev=(f,a)=>p.evaluate(f,a);
  if(process.env.MERIDIAN_THREE)await p.route('https://cdn.jsdelivr.net/npm/three@0.160.0/**',r=>{const f=r.request().url().split('@0.160.0/')[1].split('?')[0];return r.fulfill({path:require('node:path').join(process.env.MERIDIAN_THREE,f),headers:{'Access-Control-Allow-Origin':'*'}})});
  await p.addInitScript(()=>{window.__NORAF=true});
  await p.goto(url.href);await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
  await ev(()=>window.__M.startFree());await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
  await p.waitForFunction(()=>F.props&&F.cosmos.protos._ready);
  await ev(()=>{window.st=(n,hz=20)=>{for(let i=0;i<n*hz;i++)__M.update(1/hz)};G.S.hover=true;G.H.pos.set(500000,0,0);G.H.spd=0;G.H.gv?.set(0,0,0)});
  await p.waitForFunction(()=>{st(.5);return F.eco.built&&F.eco.raids.length>=2},null,{polling:200});
  // 1. stare pKill
  const A=await ev(()=>{const E=F.eco,r=E.raids[0];for(const x of E.raids){x.timer=1e9}
   E.forceRaid(0,0);const u=r.units[0];F.fleet.hit(u,1e6,u.m.position,'blade','player');st(.2);
   const killed=!!u.pKill;
   // koniec rajdu i nowy rajd tej samej grupy, bez udziału gracza
   for(const x of r.units)if(!(x.dead>0)){F.fleet.vanish(x);x.dead=1e9}st(.2);
   r.state='wait';r.resolved=true;for(const c of E.convoys)c.hunted=null;E.forceRaid(0,1%E.convoys.length);st(.2);
   return {killed,stale:r.units.some(x=>x.pKill),helped:r.helped}});
  ok('pKill z poprzedniego rajdu nie przechodzi na następny',A.killed&&!A.stale&&!A.helped,A);
  // 2. jeden konwój = jeden rajd
  const B=await ev(()=>{const E=F.eco,rnd0=Math.random;
   for(const r of E.raids){for(const u of r.units)if(!(u.dead>0)){F.fleet.vanish(u);u.dead=1e9}r.state='wait';r.resolved=true;r.timer=1e9;r.target=null}
   for(const c of E.convoys)c.hunted=null;
   // wszystkie konwoje poza jednym zajęte; los wskazuje drugą pozycję listy
   const freeCv=E.convoys[E.convoys.length-1];for(const c of E.convoys)if(c!==freeCv)c.hunted={fake:1};
   Math.random=()=>.99;const r1=E.raids[0],r2=E.raids[1];
   r1.timer=0;st(.05);const t1=r1.target;
   r2.timer=0;st(.05);const t2=r2.target,s2=r2.state,timer2=r2.timer;Math.random=rnd0;
   const res={r1free:t1===freeCv,r2:s2,r2target:t2===null?null:(t2===freeCv?'ten sam':'zajety'),timer2:Math.round(timer2)};
   for(const c of E.convoys)if(c.hunted?.fake)c.hunted=null;return res});
  ok('rajd bierze wolny konwój; bez wolnego czeka (bez drugiego rajdu na ten sam)',B.r1free&&B.r2==='wait'&&B.r2target===null&&B.timer2>0,B);
  // 3. eskorta trafiona przez NPC
  const C=await ev(()=>{const E=F.eco,cv=E.convoys[0],u=cv.units.find(x=>x.type==='fighter');G.H.pos.copy(u.m.position).add(new G.THREE.Vector3(1500,0,0));st(.3);
   const out={};for(const src of ['npc','player']){F.fleet.respawn(u);u.dead=0;u.m.visible=true;u.ai.s='idle';u.ai.t=0;st(.1);
    F.fleet.hit(u,1,u.m.position,'laser',src,true);const s0=u.ai.s;st(1.6);out[src]=[s0,u.ai.s]}
   G.H.pos.set(500000,0,0);return out});
  ok('eskorta trafiona przez NPC nie kontratakuje gracza',C.npc[1]!=='counter'&&C.npc[1]!=='chase'&&C.player[1]==='counter',C);
  // 4. naprawa po dryfie
  const D=await ev(()=>{const cv=F.eco.convoys[F.eco.convoys.length-1],e=cv.units.find(x=>x.type==='fighter'&&!(x.dead>0));if(!e)return null;
   F.fleet.ensure(e);G.H.pos.set(500000,0,0);
   F.fleet.cripple(e);e.ai.s='bh';e.wob=1;e.thr=.15;for(const s of e.eng||[])s.visible=false;e.freeT=151;st(.1);
   return {crip:e.crip,free:e.free,s:e.ai.s,wob:e.wob,thr:e.thr,eng:(e.eng||[]).every(s=>s.visible)}});
  ok('statek naprawiony po dryfie: zwykłe AI, bez chybotania, silniki działają',D&&!D.crip&&!D.free&&D.s==='idle'&&D.wob===0&&D.thr===1&&D.eng,D);
  // 4b. taran statku bez napędu: impuls zostaje w jego prędkości (wcześniej nadpisywany prędkością z przesunięcia)
  const RM=await ev(()=>{const cv=F.eco.convoys[0],e=cv.units.find(x=>x.type==='fighter'&&!(x.dead>0));const T=G.THREE;F.fleet.respawn(e);e.dead=0;e.m.visible=true;
   G.H.pos.copy(e.m.position).add(new T.Vector3(2000,0,0));G.S.hover=true;__M.update(1/60);F.fleet.cripple(e);e.vl.set(0,0,0);e.w.set(0,0,0);__M.update(1/60);
   const r=F.fleet.rad(e);G.H.pos.copy(e.m.position).add(new T.Vector3(r*.3,0,0));G.H.spd=500;e.ramT=-1e9;const v0=e.vl.length();F.fleet.update(1/60);const v1=e.vl.length();
   const away=e.vl.x;G.H.spd=0;G.H.pos.set(500000,0,0);return {v0:+v0.toFixed(1),v1:+v1.toFixed(1),away:+away.toFixed(1),free:e.free}});
  ok('taran statku bez napędu odpycha go',RM.free&&RM.v1>100&&RM.away<0,RM);
  // 5. skręt rajdu w pościgu przy 30/60/120 Hz
  const E5=await ev(()=>{const E=F.eco,r=E.raids[0],T=G.THREE;const res={};
   for(const hz of [30,60,120]){for(const c of E.convoys)c.hunted=null;r.state='wait';r.resolved=true;E.forceRaid(0,0);
    const cv=E.convoys[0];r.pos.copy(cv.pos).add(new T.Vector3(9000,0,0));r.fw.set(0,0,1);
    for(const x of E.raids)if(x!==r)x.timer=1e9;
    for(let i=0;i<hz;i++)__M.update(1/hz);
    const to=cv.pos.clone().sub(r.pos).normalize();res[hz]=+Math.acos(Math.min(1,r.fw.dot(to))).toFixed(3)}
   return res});
  const spread=Math.max(...Object.values(E5))-Math.min(...Object.values(E5));
  ok('skręt rajdu po 1 s podobny przy 30/60/120 Hz',spread<.08,{kat:E5,rozrzut:+spread.toFixed(3)});
  // 6. okręt-matka unieruchomiony / ginie: myśliwce bez skoku
  for(const how of ['cripple','kill']){
   const M=await ev(how=>{const T=G.THREE,fl=F.fleet,mo=fl.all().find(x=>x.type==='mother');if(!mo)return null;
    fl.respawn(mo);mo.dead=0;mo.m.visible=true;G.H.pos.copy(mo.m.position).add(new T.Vector3(0,3000,0));st(.2);
    mo.launchT=-1e9;mo.kids=[];fl.launch(mo);const kids=(mo.kids||[]).slice();if(!kids.length)return {kids:0};
    const p0=mo.m.position.clone();
    for(let i=0;i<20*30;i++){__M.update(1/30);G.H.pos.copy(mo.m.position).add(new T.Vector3(0,3000,0))}
    const moved=mo.m.position.distanceTo(p0);
    // połowa myśliwców w powietrzu (2,5 promienia matki), połowa wróciła i stoi w kadłubie
    kids.forEach((k,j)=>{if(j%2===0){const R=F.fleet.rad(mo)*2.5;k.off.set(Math.cos(j)*R,0,Math.sin(j)*R);k.ov.set(0,0,0);k.ai.s='chase'}else{k.off.set(0,0,0);k.ov.set(0,0,0);k.ai.s='idle'}});__M.update(1/30);
    const prev=kids.map(k=>k.m.position.clone());if(how==='cripple')fl.cripple(mo);else fl.kill(mo);
    let jump=0;for(let i=0;i<15;i++){__M.update(1/30);kids.forEach((k,j)=>{if(!k.gone)jump=Math.max(jump,k.m.position.distanceTo(prev[j]));prev[j].copy(k.m.position)})}
    const res={kids:kids.length,matkaPrzesunieta:Math.round(moved),maxSkok:Math.round(jump),wolne:kids.filter(k=>!k.gone&&k.free&&!k.mother).length,zadokowaneUsuniete:kids.filter((k,j)=>j%2===1&&k.gone).length};
    for(const k of kids)if(!k.gone)fl.dispose(k);fl.respawn(mo);G.H.pos.set(500000,0,0);return res},how);
   // 1500 j/s to limit prędkości (ov); przy 30 Hz to 50 j na klatkę, z zapasem na rozpychanie i zderzenia
   ok('okręt-matka '+(how==='cripple'?'unieruchomiony':'ginie')+': myśliwce bez skoku, zwolnione',M&&M.kids>0&&M.matkaPrzesunieta>300&&M.maxSkok<150&&M.wolne===Math.ceil(M.kids/2)&&M.zadokowaneUsuniete===Math.floor(M.kids/2),M);
  }
  // 7. rajd dobija uszkodzony frachtowiec, który odpłynął od konwoju
  const W=await ev(()=>{const E=F.eco,FS=F.fleet,T=G.THREE;G.H.pos.set(500000,0,0);
   for(const r of E.raids){for(const u of r.units)if(!(u.dead>0)){FS.vanish(u);u.dead=1e9}r.state='wait';r.resolved=true;r.timer=1e9;r.target=null}
   for(const c of E.convoys)c.hunted=null;
   const cv=E.convoys[0],r=E.raids[0];for(const u of cv.units){FS.respawn(u);u.dead=0}
   cv.hunted=r;E.forceRaid(0,0);r.pos.copy(cv.pos).add(new T.Vector3(1500,0,0));st(.5);
   const c=cv.units.find(u=>u.type!=='fighter'&&!(u.dead>0));if(!c)return null;
   FS.ensure(c);c.hp=FS.maxHp(c)*.08;FS.cripple(c);c.vl.set(0,0,0);c.w.set(0,0,0);
   const away=new T.Vector3(8000,0,0);c.fp.add(away);c.pp.add(away);c.m.position.add(away);
   const s0=r.state;let tDead=null;
   for(let i=0;i<60*10;i++){__M.update(1/10);if(tDead===null&&(c.dead>0||c.dying>0||c.gone))tDead=+(i/10).toFixed(1)}
   return {stan0:s0,frachtowiecZniszczony:tDead,stanRajdu:r.state,czasAtaku:Math.round(r.attackT||0)}});
  ok('rajd dobija uszkodzony frachtowiec poza konwojem',W&&W.stan0==='attack'&&W.frachtowiecZniszczony!==null&&W.frachtowiecZniszczony<60,W);
  if(errors.length)ok('brak błędów strony',false,errors.slice(0,3));
 }finally{await browser.close()}
 console.log(fail?`FAIL (${fail})`:'PASS');process.exitCode=fail?1:0;
})().catch(e=>{console.error(e);process.exitCode=1});
