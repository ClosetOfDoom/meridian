'use strict';
/* Grunt bez niewidzialnych progów: dwa punkty odległe o ok. 0,2 j. nie mogą różnić się wysokością o więcej niż 0,8 j. (17 cm).
   Dawniej przy granicach komórek siatki wchodziła wysokość z funkcji zamiast trójkąta: skoki 5–65 j. node grunt.cjs URL */
const {open}=require('../../flota/lib.cjs');
(async()=>{const s=await open(process.argv[2]||'http://127.0.0.1:4173/',{w:320,h:180});let bad=0;
 const R=await s.p.evaluate(()=>{let seed=11;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},T=G.THREE,d=new T.Vector3(),e=new T.Vector3(),o=new T.Vector3();
  return F.planets.filter(b=>b.mesh&&!b.made).map(b=>{let n=0,mx=0;for(let i=0;i<150000;i++){const y=rnd()*2-1,a=rnd()*6.283185,r=Math.sqrt(1-y*y);d.set(r*Math.cos(a),y,r*Math.sin(a));e.copy(d).add(o.set(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(.2/b.R)).normalize();const x=Math.abs(F.heightAt(b,d)-F.heightAt(b,e));if(x>.8)n++;mx=Math.max(mx,x)}return {n:b.n,progi:n,maks:+mx.toFixed(2)}})});
 for(const r of R){const c=r.progi===0;bad+=!c;console.log((c?'PASS ':'FAIL ')+r.n+': bez progów na 150 000 par punktów',JSON.stringify(r))}
 if(R.length<6){bad++;console.log('FAIL sprawdzono za mało planet',R.length)}
 if(s.errors?.length){bad++;console.log('FAIL błędy strony',s.errors.slice(0,3))}
 console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
