'use strict';
/* PIASKOWA (motion/biome-piaskowa.js, motion/miejsca.js, motion/masywy.js): skalisko, równina, suche koryto i erg o różnym składzie,
   cztery odkrywalne miejsca, masywy bez nazwy (góry stołowe, kaniony szczelinowe, pola wydm) i burza piaskowa.
   node test/wild/las-piaskowa.cjs <url>; części osobno: piaskowa-staly, piaskowa-biegi, piaskowa-obraz, piaskowa-miejsca.cjs. Sprawdziany: swiat-wspolne.cjs. */
require('./swiat-wspolne.cjs').swiat({planeta:'PIASKOWA',biom:'biome-piaskowa.js',opis:'PIASKOWA',
 // równina i skalisko jako pierwsze: na nich biegi, kolizje i LOD
 rodzaje:(m,N)=>{const e=d=>m.erg(N,d),k=d=>m.koryto(N,d),s=d=>m.skalisko(N,d);return {rownina:d=>1-s(d)-2*k(d)-2*e(d),skalisko:d=>s(d)-k(d)-e(d),koryto:d=>k(d),erg:d=>e(d)}},
 ocena(ok,c){const n=(q,...k)=>k.reduce((a,x)=>a+(q[x]||0),0),{skalisko:s,rownina:r,koryto:k,erg:e}=c,d=q=>n(q,'butla','kolczan','kaktus','palma');
  ok(n(s,'iglica','grzyb')>=3*Math.max(1,n(r,'iglica','grzyb')),'iglic i grzybów skalnych w skalisku / na równinie '+n(s,'iglica','grzyb')+' / '+n(r,'iglica','grzyb'));
  ok(n(k,'palma')>=5&&n(k,'palma')>=4*Math.max(1,n(s,'palma')+n(r,'palma')+n(e,'palma')),'palm w korycie / poza nim '+n(k,'palma')+' / '+(n(s,'palma')+n(r,'palma')+n(e,'palma')));
  ok(n(r,'kaktus')>=5&&n(r,'butla')>=1,'kaktusów i drzew butelkowych na równinie '+n(r,'kaktus')+' i '+n(r,'butla'));
  ok(d(e)*4<=d(r)&&n(e,'wydmuch')>=2*Math.max(1,n(r,'wydmuch')),'drzew na równinie / w ergu '+d(r)+' / '+d(e)+', wydm-sierpów '+n(r,'wydmuch')+' / '+n(e,'wydmuch'))},
 async dodatki(ok,p){const q=await p.evaluate(()=>{const L=F.miejsca.masywy(N),o={n:L.length,rodzaje:{},rown:0,blisko:1e9,indeks:0,grunt:0,wydm:0};for(const m of L)o.rodzaje[m.geo]=(o.rodzaje[m.geo]||0)+1;
   const W=[...L,...F.miejsca.of(N)];for(let i=0;i<L.length;i++){const m=L[i];for(const x of W)if(x!==m)o.blisko=Math.min(o.blisko,x.n.distanceTo(m.n)*N.R-x.r-m.r);if(N.dolina)o.blisko=Math.min(o.blisko,m.n.distanceTo(N.dolina.n)*N.R-m.r-1500);if(F.miejsca.blocked(N,m.n)!==m)o.indeks++;
    if(m.geo==='wydmy1'){o.wydm++;const h=F.heightAt(N,m.n)-F.miejsca.base(m);if(!(h>8&&h<30))o.grunt++}}
   return o});console.log('masywy',JSON.stringify(q));ok(q.n>300&&Object.keys(q.rodzaje).length===3&&q.blisko>40,q.n+' masywów trzech rodzajów, najmniejszy prześwit '+Math.round(q.blisko)+' j. (> 40)');ok(q.indeks===0&&q.wydm>0&&q.grunt===0,'każdy masyw znaleziony w swojej komórce (pudeł '+q.indeks+'), wydma jest gruntem ('+q.grunt+' złych z '+q.wydm+')');
  const b=await p.evaluate(()=>{const s=F.weather?.set('sandstorm',true);fr(4);const w=F.weather?.on(N);return {s,pyl:w?.precip,wiatr:w?.wind,mgla:w?.fog}});console.log('pogoda',JSON.stringify(b));ok(b.s==='sandstorm'&&b.pyl>.7&&b.wiatr>1.8,'burza piaskowa na dzikiej PIASKOWEJ: pył '+b.pyl+', wiatr '+b.wiatr);await p.evaluate(()=>F.weather.set(null,true))}}).catch(e=>{console.error(e);process.exit(1)});
