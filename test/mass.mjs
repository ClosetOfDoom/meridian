import {swarm} from '../motion/gravity.mjs';
import assert from 'node:assert/strict';
for(const seed of [53,66,79,92,105,118,131,144,157,170]){
 const sys=swarm(seed);let error=0;
 for(let i=1;i<=7200&&sys.a.length>1;i++){
  sys.advance();
  const mass=sys.a.reduce((s,p)=>s+p.m,0);
  error=Math.max(error,Math.abs(1-mass));
  assert.ok(error<1e-10);
 }
 assert.equal(sys.a.length,1);
 console.log({seed,time:sys.time,maxMassError:error});
}
