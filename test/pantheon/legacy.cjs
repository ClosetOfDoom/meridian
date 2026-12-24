'use strict';
// PANTHEON: trwały skutek zwycięstwa nad Lewiatanem. Skamielina i zgaszona dziura po wygranej, po zapisie i ponownym wczytaniu,
// ponowne zapalenie dziury po czasie, zapis v4 sprzed tej zmiany (wpis bez x) i zapis bez wygranej.
// node test/pantheon/legacy.cjs <url>
const {open}=require('../flota/lib.cjs');const KEY='mer_save_v1';
let fail=0;const ok=(c,m,x)=>{if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{
 const {legacyState,CLOSED,REOPEN}=await import('../../motion/abyss-legacy.js');
 {
  const w=(t1,x)=>({id:'leviathan',n:1,t1,x});
  ok(legacyState([],9).closed===null&&legacyState([{id:'fenrir',t1:1}],9).last===null,'bez wygranej: nic');
  ok(legacyState([w(5,{hole:'PASZCZA',pos:[1,2,3]})],10).closed==='PASZCZA','świeża wygrana gasi pokonaną dziurę');
  ok(legacyState([w(5,{hole:'PASZCZA',pos:[1,2,3]})],6+CLOSED).closed===null,'po '+CLOSED+' s dziura wraca');
  ok(legacyState([w(5,{hole:'PASZCZA'}),{...w(50,{hole:'WRATA'}),n:2}],60).closed==='WRATA','zgaszona najwyżej jedna: ostatnia');
  ok(legacyState([w(5)],10).closed===null&&legacyState([w(5,{hole:3,pos:['a',1,2]})],10).pos===null,'wpis bez x lub uszkodzony: bez błędu, dziury bez zmian');
 }
 const look=()=>({mesh:!!G.scene.getObjectByName('LeviathanRemains'),pos:G.scene.getObjectByName('LeviathanRemains')?.position.toArray().map(Math.round),n:F.bhs.map(b=>b.n),v:JSON.parse(localStorage.getItem('mer_save_v1')||'{}').v});
 let s=await open(process.argv[2]),p=s.p;
 await p.waitForFunction(()=>F.beasts.length>1);
 const A=await p.evaluate(look=>{look=eval(look);const run=n=>{for(let i=0;i<n*60;i++){G.H.inv=1e9;G.S.hp=100;__M.update(1/60)}};
  const n0=F.bhs.length,before=look(),e=F.leviathan.qaFight(1),b=F.boss,hole=e.source.n,res=F.res;
  b.hp=1;F.shotHit(b.pos.clone(),2);run(5);const win=look();run(40);const later=look();F.save();return {n0,before,hole,gain:F.res-res,win,later}},'('+look+')');
 ok(!A.before.mesh&&A.win.mesh&&A.later.mesh,'skamielina zostaje po wygranej',A.win.pos);
 ok(A.win.n.length===A.n0-1&&!A.later.n.includes(A.hole),'dziura '+A.hole+' zgaszona także po 40 s',A.later.n);ok(A.gain>=700,'nagroda bez zmian',A.gain);
 const storage=await s.ctx.storageState();await s.close();
 s=await open(process.argv[2],{storage});p=s.p;await p.waitForFunction(()=>F.beasts.length>1);
 const B=await p.evaluate(look=>{look=eval(look);for(let i=0;i<8*60;i++)__M.update(1/60);const a=look();
  const seen=G.scene.getObjectByName('LeviathanRemains'),rad=seen?.geometry.boundingSphere?.radius;
  for(let i=0;i<1260;i++)F.memory.tick(1);for(let i=0;i<120;i++)__M.update(1/60);return {a,rad,b:look()}},'('+look+')');
 ok(B.a.mesh&&B.rad>300&&!B.a.n.includes(A.hole)&&B.a.v===4,'po wczytaniu zapisu v4: skamielina i zgaszona dziura wracają',B);
 ok(Math.hypot(...B.a.pos.map((x,i)=>x-A.win.pos[i]))<5,'skamielina w tym samym miejscu',[A.win.pos,B.a.pos]);
 ok(B.b.n.includes(A.hole)&&B.b.mesh,'po 20 min gry dziura zapala się ponownie, skamielina zostaje',B.b.n);
 await s.close();
 const raw=JSON.parse(storage.origins[0].localStorage.find(x=>x.name===KEY).value);
 const wins=raw.memory.e.filter(x=>x.k==='boss_defeated');for(const x of wins)delete x.x;
 for(const [name,mem,want] of [['stary v4: wygrana bez x',raw.memory,true],['stary v4 bez pamięci świata',undefined,false]]){
  const o={...raw,memory:mem};s=await open(process.argv[2],{seed:{[KEY]:JSON.stringify(o)}});p=s.p;await p.waitForFunction(()=>F.beasts.length>1);
  const C=await p.evaluate(look=>{look=eval(look);for(let i=0;i<8*60;i++)__M.update(1/60);return look()},'('+look+')');
  ok(C.mesh===want&&C.n.length===A.n0,name+': skamielina '+(want?'w miejscu domyślnym':'nieobecna')+', wszystkie dziury czynne',C);await s.close();
 }
 console.log(fail?'WYNIK: '+fail+' FAIL':'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
