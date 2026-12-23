'use strict';
// PANTHEON: diagnostyka kształtu ciała w czasie (samoprzecięcia, rozpiętość).
const {open}=require('./lib.cjs');
const [url,hz='60',secs='24']=process.argv.slice(2);
(async()=>{const g=await open(url);try{
 console.log((await g.p.evaluate(([hz,secs])=>{
  shot(hz,2.45);for(let i=0;i<20*hz&&!F.boss;i++)tick(1,hz);
  const b=F.boss,rig=b.encounter.rig,rows=[];
  for(let i=0;i<secs*hz&&F.boss;i++){
   const {H,THREE:T}=G;H.q.setFromUnitVectors(new T.Vector3(0,0,1),b.pos.clone().sub(H.pos).normalize());
   tick(1,hz);
   if(i%Math.round(hz/4)||!b.g.visible)continue;
   const J=Array.from({length:20},(_,k)=>rig.joint(k).clone());
   let m=1e9,mi='';for(let a=0;a<20;a++)for(let c=a+4;c<20;c++){const d=J[a].distanceTo(J[c]);if(d<m){m=d;mi=a+'-'+c}}
   rows.push([(i/hz).toFixed(2),b.state,Math.round(m),mi,Math.round(J[0].distanceTo(J[19])),Math.round(b.pos.distanceTo(H.pos))].join(' '));
   if(i===Math.round(10*hz))b.hp=48;if(i===Math.round(18*hz))b.hp=24;
  }
  return rows.join('\n')},[+hz,+secs])));
 console.log('errors',g.errors.length)}finally{await g.close()}})();
