'use strict';
/* Ekosystem bez gracza i ratunek konwoju. node ekosystem.cjs URL */
const {open}=require('./lib.cjs');
const out=[],ok=(n,c,x)=>{out.push([n,!!c,x]);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const s=await open(process.argv[2]);const {p}=s;const ev=(f,a)=>p.evaluate(f,a);
 await ev(()=>{window.T=G.THREE;G.S.hover=true;window.st=(n,hz=20)=>{for(let i=0;i<n*hz;i++)__M.update(1/hz)};
   /* daleko od wszystkiego, ale przed krawędzią mapy: za 277 000 j. pustka Boötes zabija bohatera, a wskrzesza go zegar rzeczywisty,
      więc wynik zależał od obciążenia komputera */
   window.AWAY=()=>{G.H.pos.set(0,240000,0);G.H.spd=0;G.H.gv.set(0,0,0)};
   /* cały konwój sprawny: także jednostki bez napędu z części 1, które dryfują do 150 s i nie trzymają szyku */
   window.fresh=cv=>{for(const u of cv.units)if(u.dead>0||u.dying>0||u.crip||u.free||u.gone){F.fleet.vanish(u);F.fleet.respawn(u);u.dead=u.dying=0}cv.lostT=0};
   AWAY();G.H.spd=0;G.H.gv.set(0,0,0)});
 /* 1. autonomia (bohater 500 km od wszystkiego) */
 const A=await ev(()=>{
   st(2);const cv=F.eco.convoys,u0=cv.map(c=>c.u),miners=F.cosmos.ents.filter(e=>e.kind==='miner'),lanes=F.cosmos.ents.filter(e=>e.kind==='lane');
   st(1);const lu0=lanes.map(e=>e.u),rocks=new Set(),m0=miners.map(m=>m.pos?m.pos.clone():null);let maxStep=0;const prev=miners.map(m=>m.pos&&m.pos.clone());
   const stateLog=[];let raidStarted=false,attacks=0,resolved=0,rescued0=F.eco.stats.rescued;
   for(let i=0;i<500;i++){st(1);
     miners.forEach((m,k)=>{if(m.rock)rocks.add(G.A.indexOf(m.rock));if(m.pos&&prev[k]){maxStep=Math.max(maxStep,m.pos.distanceTo(prev[k]));prev[k].copy(m.pos)}else if(m.pos)prev[k]=m.pos.clone()});
     for(const r of F.eco.raids){if(r.state!=='wait')raidStarted=true;if(r.state==='attack')attacks++}
     if(i%50===0)stateLog.push(F.eco.raids.map(r=>r.state[0]).join(''))}
   const du=cv.map((c,i)=>+(Math.abs(c.u-u0[i])).toFixed(2)),dl=lanes.map((e,i)=>+(Math.abs(e.u-lu0[i])).toFixed(2));
   return {hero:{over:G.S.over,hp:Math.round(G.S.hp)},du,dl,rocks:rocks.size,maxStep:Math.round(maxStep),raidStarted,attacks,stateLog,stats:F.eco.stats,minerMoved:miners.map((m,k)=>m.pos&&m0[k]?Math.round(m.pos.distanceTo(m0[k])):null)}});
 ok('bohater żyje przez cały pomiar',!A.hero.over&&A.hero.hp>0,A.hero);
 ok('konwoje płyną bez gracza',A.du.every(x=>x>0)||A.du.filter(x=>x>0).length>=3,A.du);
 ok('frachtowce na trasach płyną bez gracza',A.dl.filter(x=>x>0).length>=3,A.dl);
 ok('górnicy: wiele asteroid, bez teleportów (krok <1000 j./s)',A.rocks>=2&&A.maxStep<1000,{rocks:A.rocks,maxStep:A.maxStep,moved:A.minerMoved});
 ok('piraci sami atakują konwoje i walka się rozstrzyga',A.raidStarted&&A.attacks>0&&A.stats.ticks>0,{log:A.stateLog,stats:A.stats});
 /* 2. ratunek konwoju: gracz pomaga */
 const R=await ev(()=>{
   /* świeży stan: wszystkie grupy w trybie oczekiwania */
   for(const r of F.eco.raids){if(r.state!=='wait'){for(const u of r.units){if(!(u.dead>0))F.fleet.vanish(u),u.dead=1e9}r.target&&(r.target.hunted=null);r.state='wait';r.timer=1e9;r.resolved=true}}
   const cv=F.eco.convoys[0];cv.dwell=0;const rd=F.eco.raids[0];
   /* konwój mógł zginąć w walkach z części 1 (piraci dobijają uszkodzone frachtowce): cały konwój żywy przed ratunkiem */
   fresh(cv);F.eco.forceRaid(0,0);G.H.pos.copy(cv.pos).add(new T.Vector3(2500,400,0));
   const res0=F.res,k0=F.kills,res=F.eco.stats.rescued;let t=0;
   while(rd.state!=='attack'&&t<120){st(1);t++;G.H.pos.copy(cv.pos).add(new T.Vector3(2500,400,0))}
   const tAttack=t;
   /* pirat dostaje obrażenia od gracza i ginie */
   const pirates=rd.units.filter(u=>!(u.dead>0));
   for(const u of pirates){u.m.visible=true;F.fleet.hit(u,2,u.m.position,'arrow','player')}
   st(3);for(const u of pirates){if(!(u.dead>0)&&!(u.dying>0))F.fleet.hit(u,99,u.m.position,'blade','player')}
   st(6);
   const info={tAttack,pirates:pirates.length,state:rd.state,rescued:F.eco.stats.rescued-res,dRes:F.res-res0,dKills:F.kills-k0,last:F.eco.lastReward,left:F.eco.alive(cv.units).length,units:cv.units.length};
   const r2=F.res;st(30);info.noRepeat=F.res-r2<5;info.rescued2=F.eco.stats.rescued-res;return info});
 ok('ratunek konwoju: nagroda dokładnie raz',R.rescued===1&&R.rescued2===1&&R.noRepeat&&R.last&&R.last.bonus>0,R);
 /* 3. zniszczenie przez NPC zostawia wrak i surowce, bez nagrody dla gracza */
 const W=await ev(()=>{
   const cv=F.eco.convoys[1];fresh(cv);const u=cv.units.find(x=>x.type==='transport'&&F.fleet.available(x));if(!u)return {brak:'żywego transportowca',units:cv.units.map(x=>[x.type,x.dead,x.dying])};G.H.pos.copy(u.m.position).add(new T.Vector3(1800,0,0));
   const k0=F.kills,r0=F.res,p0=F.fleet.pickups.length,d0=F.fleet.stats.debris;st(.5,30);
   F.fleet.hit(u,99,u.m.position,'laser','npc',true);st(1,30);
   return {dk:F.kills-k0,dr:F.res-r0,pickups:F.fleet.pickups.length-p0,debris:F.fleet.stats.debris-d0,hulk:F.fleet.debris.filter(d=>d.hulk).length}});
 ok('wrak i surowce po zniszczeniu przez NPC, bez nagrody dla gracza',W.dk===0&&W.dr===0&&W.pickups>=2&&W.debris>=6&&W.hulk>=1,W);
 /* 4. szyk eskorty */
 const FM=await ev(()=>{
   const cv=F.eco.convoys[2],es=cv.units.filter(x=>x.type==='fighter');fresh(cv);for(const x of cv.units)if(x.m)x.m.visible=true;
   for(const r of F.eco.raids){if(r.state!=='wait'){for(const u of r.units){if(!(u.dead>0))F.fleet.vanish(u),u.dead=1e9}r.target&&(r.target.hunted=null);r.state='wait';r.timer=1e9;r.resolved=true}}
   for(const r of F.eco.raids)r.timer=1e9; // także czekające: nowy napad w trakcie pomiaru płoszy eskortę (ucieczka jest poprawna, ale to nie test szyku)
   for(const e of es)if(e.ai){e.ai.s='idle';e.ai.t=0}
   AWAY();st(30);let maxErr=0; // po ewentualnym ataku z poprzednich prob eskorta wraca do szyku
   for(let i=0;i<60;i++){st(1);for(const e of es){if(e.dead>0)continue;const want=e.form.clone().applyQuaternion(cv.q).add(cv.pos);maxErr=Math.max(maxErr,e.m.position.distanceTo(want))}}
   return {maxErr:Math.round(maxErr),n:es.length}});
 ok('eskorta utrzymuje szyk',FM.maxErr<120,FM);
 console.log('errors',s.errors.length);ok('0 pageerror',s.errors.length===0);
 await s.close();const bad=out.filter(x=>!x[1]).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})();
