// PANTHEON: czarne dziury bez przeglądarki – leapfrog, energia, moment pędu, brak NaN, zasięgi.
// node test/pantheon/orbits.mjs
import {radii,accel,leap} from '../../motion/pantheon-holes.js';
const b=radii({Rs:150,ctr:{x:0,y:0,z:0}},2080);
let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
ok(b.Rv===150&&b.Rcap>b.Rv&&b.Rg>b.Rcap*5,`trzy promienie Rv=${b.Rv} Rcap=${b.Rcap} Rg=${b.Rg}`);
const o=[0,0,0];
ok(accel(b,b.Rg+1,0,0,o)===0&&accel(b,b.Rg*.74,0,0,o)>0,'wpływ grawitacji kończy się na Rg, wewnątrz działa');
// ciągłość: brak skoku siły na granicy (stary kod miał próg przy 9 Rs)
const a1=accel(b,b.Rg-.5,0,0,o),a2=accel(b,b.Rg-1.5,0,0,o);ok(a1<.05&&Math.abs(a1-a2)<.05,'gładkie wygaszenie przy Rg: '+a1.toFixed(4)+' '+a2.toFixed(4));
ok(Number.isFinite(accel(b,1e-7,0,0,o))&&Number.isFinite(accel(b,0,0,0,o)),'brak osobliwości liczbowej w r→0');
// bez zmiękczenia przyciągnięcie nie jest liniowe: a(2r)/a(r) ≈ 1/4 daleko od środka
const r1=accel(b,450,0,0,o),r2=accel(b,900,0,0,o);ok(Math.abs(r2/r1-.25)<.02,'odwrotność kwadratu: a(900)/a(450)='+(r2/r1).toFixed(3));
const E=s=>{const r=Math.hypot(s[0],s[1],s[2]);// potencjał zmiękczony (tylko wewnątrz 0.75 Rg, tam brak wygaszania)
 return .5*(s[3]**2+s[4]**2+s[5]**2)-b.GM/Math.sqrt(r*r+b.eps*b.eps)};
const L=s=>s[0]*s[4]-s[1]*s[3];
for(const hz of [30,60,120]){
 for(const [r,f,name] of [[450,1,'kołowa 3 Rs'],[600,.8,'eliptyczna 4 Rs']]){
  const v=Math.sqrt(b.GM*r/(r*r+b.eps*b.eps))*f,s=new Float64Array([r,0,0,0,v,0]);
  const e0=E(s),l0=L(s);let rmin=1e9,rmax=0,nan=false;
  for(let i=0;i<120*hz;i++){leap(b,s,1,1/hz);const q=Math.hypot(s[0],s[1],s[2]);rmin=Math.min(rmin,q);rmax=Math.max(rmax,q);if(!Number.isFinite(q))nan=true}
  const de=Math.abs((E(s)-e0)/e0),dl=Math.abs((L(s)-l0)/l0);
  ok(!nan&&de<2e-3&&dl<1e-6&&rmin>b.Rcap&&rmax<b.Rg*.75,`${hz} Hz ${name}: 120 s, ΔE/E=${de.toExponential(2)} ΔL/L=${dl.toExponential(2)} r∈[${rmin.toFixed(0)},${rmax.toFixed(0)}]`);
 }
}
// spadek radialny bez momentu pędu: przekracza Rcap (przechwyt), bez NaN po drodze
{const s=new Float64Array([900,0,0,0,0,0]);let t=0,nan=false;while(Math.hypot(s[0],s[1],s[2])>b.Rcap&&t<30){leap(b,s,1,1/60);t+=1/60;if(!Number.isFinite(s[0]))nan=true}
 ok(!nan&&t<30,'ciało bez momentu pędu spada i zostaje przechwycone po '+t.toFixed(2)+' s');}
if(fail){console.log('FAIL',fail);process.exitCode=1}else console.log('ALL PASS');
