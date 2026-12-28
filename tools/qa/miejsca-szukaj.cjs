'use strict';
/* Szuka położeń odkrywalnych miejsc (motion/miejsca.js): równo na całej podstawie, sucho, z dala od osad, dolin, punktów orientacyjnych i siebie nawzajem.
   node tools/qa/miejsca-szukaj.cjs <url> <PLANETA> <promień> [ile] [odstęp]  -> kierunki d i obrót (przód bryły ku łagodniejszej stronie). Przegląd całej kuli, wynik stały.
   Planeta bez własnej doby (ZIELONA): tylko strona dzienna, przód bryły ku słońcu. */
const {open}=require('../../test/chronicle/gracz.cjs'),[,,url,pl,R='92',ile='3',odstep='2600']=process.argv;
(async()=>{const s=await open(url,{render:false,inv:true}),p=s.p;await p.waitForFunction(()=>window.F?.miejsca&&F.planets?.length,null,{timeout:90000});
 const r=await p.evaluate(async([pl,r,ile,odstep])=>{const T=G.THREE,V=(...a)=>new T.Vector3(...a),b=F.planets.find(b=>b.n===pl),sea=b.sea===undefined?-1e9:b.R*(1+b.sea),K=[],q=V();
  const lm=b.meadow||pl==='ZIELONA'?(await import(new URL('motion/verdure.js',document.baseURI).href)).landmarks(b,(b,d)=>F.heightAt(b,d)):null;
  const pkt=(n,x,z)=>{const e=V(0,1,0).cross(n).normalize(),s=e.clone().cross(n);return q.copy(n).multiplyScalar(b.R).addScaledVector(e,x).addScaledVector(s,z).normalize()};
  for(let i=0;i<60000;i++){const y=1-2*((i*.754877)%1),a=i*2.399963,w=Math.sqrt(1-y*y),n=V(w*Math.cos(a),y,w*Math.sin(a));if(Math.abs(y)>.9||!b.sun&&n.dot(G.sunDir)<.42)continue;const h=F.heightAt(b,n);if(h-sea<14)continue;
   if(b.dolina&&n.distanceTo(b.dolina.n)*b.R<2200||b.meadow&&n.distanceTo(b.meadow.n)*b.R<b.meadow.r+900||(b.sites||[]).some(s=>s.axis&&s.axis.distanceTo(n)*b.R<1100))continue;
   let zle=0,mn=1e9;for(const [f,m] of [[.35,6],[.7,10],[1,12]])for(let k=0;k<m;k++){const g=k/m*6.283,H=F.heightAt(b,pkt(n,Math.sin(g)*r*f,Math.cos(g)*r*f));zle=Math.max(zle,Math.abs(H-h));mn=Math.min(mn,H);if(zle>6)break}
   if(zle>6||mn-sea<8)continue;if(lm&&lm.near(n,r+230).length)zle+=6;K.push([zle,n,h-sea])}
  K.sort((a,b)=>a[0]-b[0]);const W=[];for(const k of K){if(W.length>=ile)break;if(W.every(w=>w[1].distanceTo(k[1])*b.R>odstep))W.push(k)}
  return {kandydatow:K.length,R:b.R,osady:(b.sites||[]).length,W:W.map(([z,n,h])=>{let best=-1e9,o=0;for(let k=0;k<24;k++){const g=k/24*6.283,c=pkt(n,Math.sin(g)*(r+60),Math.cos(g)*(r+60)).clone(),v=-Math.abs(F.heightAt(b,c)-F.heightAt(b,n))+(b.sun?0:14*c.sub(n).normalize().dot(G.sunDir));if(v>best){best=v;o=g}}return {nierownosc:+z.toFixed(2),nadWoda:+h.toFixed(1),d:n.toArray().map(v=>+v.toFixed(5)),obrot:+o.toFixed(3)}})}},[pl,+R,+ile,+odstep]);
 console.log(JSON.stringify({...r,W:undefined}));for(const w of r.W)console.log(JSON.stringify(w));await s.b?.close?.();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
