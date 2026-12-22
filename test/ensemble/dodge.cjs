'use strict';
/* Prawdziwy unik mysliwca: trafienie strzala gracza, AI przechodzi w 'dodge', przesuniecie z ov/off (test ich nie zeruje).
   Statek schodzi z linii ognia o wiecej niz wlasny promien, wiec prosty strzal w stare miejsce chybia. node dodge.cjs URL [hz] */
const {open}=require('../flota/lib.cjs'),assert=require('node:assert/strict');
const hz=+process.argv[3]||60;
(async()=>{const s=await open(process.argv[2]);const {p}=s;
 try{
 const r=await p.evaluate(hz=>{
  const T=G.THREE,H=G.H;
  const open=en=>F.planets.every(b=>en.m.position.distanceTo(b.ctr)>b.R+9000);
  const c=F.cosmos.ents.filter(en=>en.kind==='fight'&&en.reg);const e=(c.find(open)||c[0]).reg;
  if(e.dead>0&&e.dead<1e8)F.fleet.respawn(e);
  H.pos.copy(e.m.position).add(new T.Vector3(2500,300,0));H.spd=0;H.gv.set(0,0,0);G.S.hover=true;e.ai.att.copy(H.pos);
  step(Math.round(.1*hz),hz);
  const p0=e.m.position.clone(),fire=p0.clone().sub(H.pos).normalize();
  F.fleet.hit(e,1,e.m.position,'arrow','player');
  const states=[e.ai.s],ov=[e.ov.length()];let side=0;
  for(let i=0;i<Math.round(.9*hz);i++){step(1,hz);states.push(e.ai.s);ov.push(e.ov.length());
   const d=e.m.position.clone().sub(p0);side=Math.max(side,d.sub(fire.clone().multiplyScalar(d.dot(fire))).length())}
  return {states:[...new Set(states)],ov0:ov[0],ovMin:Math.min(...ov.slice(0,Math.round(.5*hz))),side,radius:e.hr??e.m.scale.x}
 },hz);
 console.log(JSON.stringify(r));
 assert.equal(r.states[0],'dodge','AI po trafieniu w unik');
 assert(r.ov0>1,'jink nadaje predkosc uniku');
 assert(r.ovMin>1,'ov nie wyzerowane w pierwszej polowie uniku');
 assert(r.side>r.radius*2,'zejscie z linii ognia: '+r.side.toFixed(1)+' > '+(2*r.radius).toFixed(1));
 console.log('real dodge PASS');
 }finally{await s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
