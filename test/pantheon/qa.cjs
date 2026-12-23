'use strict';
// PANTHEON: deterministyczne wyzwalacze QA (F.leviathan.qaSpawn / qaFight) – dwa przebiegi muszą dać ten sam stan.
const {open}=require('./lib.cjs');
(async()=>{let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 const runs=[];
 for(let k=0;k<2;k++){const g=await open(process.argv[2]);try{
  runs.push(await g.p.evaluate(()=>{const e=F.leviathan.qaSpawn();const s1=[!!e,F.boss?.state];for(let i=0;i<60*9;i++)tick(1,60);
   const a=[F.boss.state,F.boss.encounter.phase,F.boss.pos.toArray().map(x=>Math.round(x))];
   F.boss.encounter.cancel();tick(5,60);const f=F.leviathan.qaFight(3);const b=[!!f,F.boss.state,f.phase,f.open,F.boss.hp];
   return {s1,a,b}}));
  ok(!g.errors.length,'bez błędów strony');}finally{await g.close()}}
 console.log(JSON.stringify(runs));
 ok(runs[0].s1[0]&&runs[0].s1[1]==='sink','qaSpawn startuje ZAPAŚĆ');
 ok(runs[0].a[0]!=='sink'&&runs[0].a[0]!=='emerge','po 9 s trwa walka: '+runs[0].a[0]);
 ok(JSON.stringify(runs[0].a)===JSON.stringify(runs[1].a),'deterministyczne: '+JSON.stringify(runs[0].a)+' = '+JSON.stringify(runs[1].a));
 ok(runs[0].b[0]&&runs[0].b[2]===3&&runs[0].b[3],'qaFight(3) → faza III, okno otwarte: '+JSON.stringify(runs[0].b));
 console.log(fail?'FAIL '+fail:'ALL PASS');if(fail)process.exitCode=1})();
