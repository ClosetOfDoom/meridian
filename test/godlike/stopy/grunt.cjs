'use strict';
/* Grunt bez niewidzialnych progów: dwa punkty odległe o ok. 0,2 j. nie mogą różnić się wysokością o więcej niż 0,8 j. (17 cm).
   Dawniej przy granicach komórek siatki wchodziła wysokość z funkcji zamiast trójkąta: skoki 5–65 j. node grunt.cjs URL
   Bryły miejsc i masywów (motion/miejsca.js) wczytują się po starcie, a ich wierzch jest gruntem, więc test czeka na nie; wcześniej wynik zależał od tego, czy zdążyły.
   Na ich terenie próg jest widoczną krawędzią skały i musi mieć obok koło kolizji (ściana, nie uskok pod stopami);
   bez koła najwyżej 1,5 j. (32 cm, widoczny niski stopień). Łagodna wydma i stożek popiołu: najwyżej 1 j. */
const {open}=require('../../flota/lib.cjs');
(async()=>{const s=await open(process.argv[2]||'http://127.0.0.1:4173/',{w:320,h:180});let bad=0;
 await s.p.waitForFunction(()=>F.planets.every(b=>[...F.miejsca.of(b),...F.miejsca.masywy(b)].every(m=>m.dane)),null,{timeout:90000});
 const R=await s.p.evaluate(()=>{let seed=11;const rnd=()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296},T=G.THREE,d=new T.Vector3(),e=new T.Vector3(),o=new T.Vector3(),p=new T.Vector3();
  const skok=b=>Math.abs(F.heightAt(b,d)-F.heightAt(b,e)),obok=()=>e.copy(d).add(o.set(rnd()-.5,rnd()-.5,rnd()-.5).multiplyScalar(.2/window.BR)).normalize();
  // odległość od najbliższego koła kolizji bryły (w poziomie, minus promień)
  const kolo=(b,m)=>{const k=b.R/d.dot(m.n),x=d.dot(m.X)*k,z=d.dot(m.Z)*k;let r=1e9;for(const [a,c,q] of m.dane.kola)r=Math.min(r,Math.hypot(x-a,z-c)-q);return r};
  return F.planets.filter(b=>b.mesh&&!b.made).map(b=>{window.BR=b.R;let n=0,mx=0,par=0,naBryle=0;for(let i=0;i<150000;i++){const y=rnd()*2-1,a=rnd()*6.283185,r=Math.sqrt(1-y*y);d.set(r*Math.cos(a),y,r*Math.sin(a));obok();if(F.miejsca.blocked(b,d,40)){naBryle++;continue}par++;const x=skok(b);if(x>.8)n++;mx=Math.max(mx,x)}
   const L=[...F.miejsca.of(b),...F.miejsca.masywy(b)],S={brył:L.length,par:0,krawedzie:0,bezKola:[],wydmy:0};
   for(const m of L)for(let i=0;i<Math.max(120,Math.min(6000,60000/L.length));i++){const a=rnd()*6.283185,q=(m.r+40)*Math.sqrt(rnd());d.copy(m.n).multiplyScalar(b.R).addScaledVector(m.X,Math.cos(a)*q).addScaledVector(m.Z,Math.sin(a)*q).normalize();obok();S.par++;
     // idący po gruncie: wierzch bryły i łuk nad głową nie są jego podłożem (F.miejsca.over patrzy na stopy bohatera)
     const H=G.H.pos;H.copy(b.ctr);H.copy(b.ctr).addScaledVector(d,F.heightAt(b,d));const x=skok(b);if(x<=.8)continue;
    if(m.dane.grunt)S.wydmy=Math.max(S.wydmy,+x.toFixed(2));else{S.krawedzie++;const k=kolo(b,m);if(k>4&&x>1.5)S.bezKola.push([m.geo,+x.toFixed(2),+k.toFixed(1)])}}
   return {n:b.n,par,naBryle,progi:n,maks:+mx.toFixed(2),S}})});
 const ok=(c,n,i)=>{bad+=!c;console.log((c?'PASS ':'FAIL ')+n,JSON.stringify(i))};
 for(const {S,...r} of R){ok(r.progi===0&&r.par>75000,r.n+': grunt poza bryłami bez progów na 150 000 par punktów',r);if(S.brył)ok(!S.bezKola.length&&S.wydmy<=1,r.n+': próg na bryle to krawędź skały z kolizją obok',{...S,bezKola:S.bezKola.slice(0,6),ileBezKola:S.bezKola.length})}
 if(R.length<6){bad++;console.log('FAIL sprawdzono za mało planet',R.length)}
 if(s.errors?.length){bad++;console.log('FAIL błędy strony',s.errors.slice(0,3))}
 console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
