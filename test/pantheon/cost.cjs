'use strict';
// PANTHEON: orientacyjny koszt CPU symulacji (__M.update bez renderu) i renderu (SwiftShader) z Lewiatanem i bez.
const {open}=require('./lib.cjs');
(async()=>{const g=await open(process.argv[2]);try{console.log(JSON.stringify(await g.p.evaluate(()=>{
 const m=(n,f)=>{const t0=performance.now();for(let i=0;i<n;i++)f();return +((performance.now()-t0)/n).toFixed(3)};
 key('Digit8');tick(120,60);
 const r={};r.simBez=m(240,()=>tick(1,60));r.renderBez=m(10,()=>snap(.5));
 F.leviathan.qaFight(2);r.simZ=m(240,()=>tick(1,60));r.renderZ=m(10,()=>snap(.5));
 const rig=F.boss.encounter.rig,t=performance.now();for(let i=0;i<600;i++)rig.pose(1/60,{look:F.boss.fwdv,wave:100});r.rigPose=+((performance.now()-t)/600).toFixed(3);
 r.calls=G.renderer.info.render.calls;return r})))}finally{await g.close()}})();
