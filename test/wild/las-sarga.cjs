'use strict';
/* SARGA (motion/biome-sarga.js, motion/miejsca.js, motion/masywy.js): pogorzelisko, pole szkliwa, popielisko, ochrowa niecka i pole lawy o różnym składzie,
   trzy odkrywalne miejsca, masywy bez nazwy (stożki, granie, jęzory lawy), osady bez lawy i deszcz popiołu z żarem.
   node test/wild/las-sarga.cjs <url>; części osobno: sarga-staly, sarga-biegi, sarga-obraz, sarga-miejsca.cjs. Sprawdziany: swiat-wspolne.cjs. */
require('./swiat-wspolne.cjs').swiat({planeta:'SARGA',biom:'biome-sarga.js',opis:'SARGA',
 // pogorzelisko (najgęstsze) i szkliwo jako pierwsze: na nich biegi, kolizje i LOD
 rodzaje:(m,N)=>{const l=d=>m.lawa(N,d),p=d=>m.popiol(N,d),s=d=>m.szkliwo(N,d),n=d=>m.niecka(N,d);return {pogorzelisko:d=>1-2*l(d)-2*p(d)-2*s(d)-2*n(d),szkliwo:d=>s(d)-2*l(d)-2*p(d)-2*n(d),popielisko:d=>p(d)-2*l(d)-2*n(d),niecka:d=>n(d)-2*l(d)-p(d),lawa:d=>l(d)}},
 ocena(ok,c){const n=(q,...k)=>k.reduce((a,x)=>a+(q[x]||0),0),{pogorzelisko:g,szkliwo:s,niecka:w}=c;
  ok(n(s,'iglica')>=3*Math.max(1,n(g,'iglica')),'iglic obsydianu na szkliwie / w pogorzelisku '+n(s,'iglica')+' / '+n(g,'iglica'));
  ok(n(w,'czara')>=3&&n(w,'czara')>=4*Math.max(1,n(g,'czara')+n(s,'czara')),'czar w niecce / w pogorzelisku i na szkliwie '+n(w,'czara')+' / '+(n(g,'czara')+n(s,'czara')))},
 // krainy SARGI bywają węższe niż 300 j., więc drzewa liczymy według krainy w miejscu pnia, na jednostkę powierzchni tej krainy
 async dodatki(ok,p){const g=await p.evaluate(async()=>{const M=await import(new URL('motion/biome-sarga.js',document.baseURI).href),pole={},ile={},R=420;
   const kraina=d=>{const l=M.lawa(N,d),o=M.popiol(N,d),s=M.szkliwo(N,d),w=M.niecka(N,d);return l>.7?'lawa':l>.05||w>.05?null:o>.7?'popielisko':o>.05?null:s>.7?'szkliwo':s>.05?null:'pogorzelisko'};
   let pkt=0;for(let i=7;pkt<16&&i<4000;i+=37){const y=1-2*((i*.754877)%1),a=i*2.399963,q=Math.sqrt(1-y*y),c=V(q*Math.cos(a),y,q*Math.sin(a));if(F.miejsca.blocked(N,c,620)||N.sites.some(s=>s.axis.distanceTo(c)*N.R<2600))continue;pkt++;
    for(let j=0;j<1500;j++){const r=R*Math.sqrt((j+.5)/1500),k=kraina(dokad(c,r*Math.cos(j*2.399963),r*Math.sin(j*2.399963)));if(k)pole[k]=(pole[k]||0)+Math.PI*R*R/1500/1e4}
    for(const e of scratch(c,R)){if(BIO.K[e[0]]>=BIO.mlode)continue;const k=kraina(V(e[1],e[2],e[3]).normalize());if(!k)continue;const n=e[0].replace(/\d+$/,''),u=ile[k]??={};u[n]=(u[n]||0)+1}}
   const o={pole,ile,ha:{}};for(const k in pole){const u=ile[k]||{};o.ha[k]={};for(const n of ['zarnik','iglica','komin','miedziak','kandelabr'])o.ha[k][n]=(u[n]||0)/pole[k]}return o});console.log('krainy',JSON.stringify(g));
  const h=g.ha,dr=k=>h[k].zarnik+h[k].miedziak+h[k].kandelabr;ok(['pogorzelisko','szkliwo','popielisko','lawa'].every(k=>g.pole[k]>20),'każda kraina zbadana na ponad 20 ha');
  ok(h.pogorzelisko.zarnik>=4*Math.max(h.popielisko.zarnik,h.lawa.zarnik,.01),'żarników na hektar: pogorzelisko '+h.pogorzelisko.zarnik.toFixed(2)+', popielisko '+h.popielisko.zarnik.toFixed(2)+', lawa '+h.lawa.zarnik.toFixed(2));
  ok(h.lawa.komin>.2&&h.pogorzelisko.komin+h.szkliwo.komin+h.popielisko.komin===0,'kominy tylko na lawie: '+h.lawa.komin.toFixed(2)+' na hektar');
  ok(dr('pogorzelisko')>=4*dr('lawa'),'drzew na hektar: pogorzelisko '+dr('pogorzelisko').toFixed(2)+', lawa '+dr('lawa').toFixed(2));
  const q=await p.evaluate(async()=>{const M=await import(new URL('motion/biome-sarga.js',document.baseURI).href),L=F.miejsca.masywy(N),o={n:L.length,rodzaje:{},blisko:1e9,indeks:0,grunt:0,lawaOsada:0};for(const m of L)o.rodzaje[m.geo]=(o.rodzaje[m.geo]||0)+1;
   const W=[...L,...F.miejsca.of(N)];for(let i=0;i<L.length;i++){const m=L[i];for(const x of W)if(x!==m)o.blisko=Math.min(o.blisko,x.n.distanceTo(m.n)*N.R-x.r-m.r);if(F.miejsca.blocked(N,m.n)!==m)o.indeks++;
    const h=F.heightAt(N,m.n)-F.miejsca.base(m);if(m.geo==='jezor0'&&!(h>1&&h<20))o.grunt++}
   for(const s of N.sites)for(let i=0;i<400;i++){const a=i*2.399963,r=1050*Math.sqrt(i/400);o.lawaOsada=Math.max(o.lawaOsada,M.lawa(N,s.axis.clone().multiplyScalar(N.R).addScaledVector(s.east,r*Math.cos(a)).addScaledVector(s.north,r*Math.sin(a)).normalize()))}
   return o});console.log('masywy',JSON.stringify(q));ok(q.n>300&&Object.keys(q.rodzaje).length===3&&q.blisko>40,q.n+' masywów trzech rodzajów, najmniejszy prześwit '+Math.round(q.blisko)+' j. (> 40)');ok(q.indeks===0&&q.grunt===0,'każdy masyw znaleziony w swojej komórce (pudeł '+q.indeks+'), po jęzorach lawy można chodzić (złych '+q.grunt+')');
  ok(q.lawaOsada===0,'w promieniu 1050 j. od środka sześciu osad nie ma lawy (największe pole '+q.lawaOsada+')');
  const b=await p.evaluate(()=>{const o={};for(const k of ['ash','ashstorm','sandstorm']){const s=F.weather.set(k,true);fr(4);const w=F.weather.on(N);o[k]={s,opad:w?.precip,wiatr:w?.wind,burza:w?.storm}}return o});console.log('pogoda',JSON.stringify(b));
  ok(b.ash.s==='ash'&&b.ash.opad>.4&&b.ashstorm.s==='ashstorm'&&b.ashstorm.opad>.7&&b.ashstorm.burza>.5,'opad popiołu '+b.ash.opad+' i burza popiołu '+b.ashstorm.opad+' (burza '+b.ashstorm.burza+')');await p.evaluate(()=>F.weather.set(null,true))}}).catch(e=>{console.error(e);process.exit(1)});
