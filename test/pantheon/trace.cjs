'use strict';
// PANTHEON: przebieg stanów spotkania (pasywny gracz, opcjonalnie strzały) – diagnostyka.
// node test/pantheon/trace.cjs <url> [hz] [sekundy]
const {open}=require('./lib.cjs');
const [url,hz='60',secs='40']=process.argv.slice(2);
(async()=>{const g=await open(url);try{
 console.log(JSON.stringify(await g.p.evaluate(([hz,secs])=>{
  shot(hz,hz===60?2.45:.13);for(let i=0;i<20*hz&&!F.boss;i++)tick(1,hz);
  const b=F.boss,log=[];let last='';
  for(let i=0;i<secs*hz&&F.boss;i++){tick(1,hz);const k=b.state+b.encounter.phase;if(k!==last){last=k;log.push([+(i/hz).toFixed(2),b.state,b.encounter.phase,b.hp,G.S.hp,Math.round(b.pos.distanceTo(G.H.pos))])}
   if(i===Math.round(9*hz))b.hp=48; if(i===Math.round(20*hz))b.hp=24;}
  return log}, [+hz,+secs])).replace(/\],\[/g,'],\n['));
 console.log('errors',g.errors.length)}finally{await g.close()}})();
