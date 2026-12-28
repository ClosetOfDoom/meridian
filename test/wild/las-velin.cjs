'use strict';
/* VELIN (motion/biome-velin.js, motion/miejsca.js): las skrzypów, smoczy gaj, wrzosowisko i torfowisko o różnym składzie, trzy odkrywalne miejsca i własna pogoda.
   node test/wild/las-velin.cjs <url>; części osobno: velin-staly, velin-biegi, velin-obraz, velin-miejsca.cjs. Sprawdziany: swiat-wspolne.cjs. */
require('./swiat-wspolne.cjs').swiat({planeta:'VELIN',biom:'biome-velin.js',opis:'VELIN',
 rodzaje:(m,N)=>{const otw=d=>Math.max(m.wrzosowisko(N,d),m.torf(N,d));return {skrzypy:d=>m.gaj(N,d)-1.5*otw(d),smoki:d=>1-m.gaj(N,d)-1.5*otw(d),wrzos:d=>m.wrzosowisko(N,d)-m.torf(N,d),torf:d=>m.torf(N,d)}},
 ocena(ok,c){const n=(q,...k)=>k.reduce((a,x)=>a+(q[x]||0),0),{skrzypy:a,smoki:b,wrzos:w,torf:t}=c,d=q=>n(q,'skrzyp','smok','cyprys');
  ok(n(a,'skrzyp')>=3*Math.max(1,n(b,'skrzyp'))&&n(b,'smok')>=3*Math.max(1,n(a,'smok')),'skrzypów w lesie / w gaju '+n(a,'skrzyp')+' / '+n(b,'skrzyp')+', smoczych drzew '+n(a,'smok')+' / '+n(b,'smok'));
  ok(d(w)*2<=d(a)&&d(t)*2<=d(a),'drzew w lesie / na wrzosowisku / na torfowisku '+[a,w,t].map(d).join(' / '));
  ok(n(w,'wrzos')>=2*Math.max(1,n(t,'wrzos'))&&n(t,'welnianka')>=3*Math.max(1,n(w,'welnianka')),'wrzosów '+n(w,'wrzos')+' / '+n(t,'wrzos')+', wełnianki '+n(w,'welnianka')+' / '+n(t,'welnianka'))},
 async dodatki(ok,p){const q=await p.evaluate(async()=>{const W=await import(new URL('motion/weather-cycle.js',document.baseURI).href),V=F.planets.find(b=>b.n==='VELIN'),L=F.planets.find(b=>b.n==='LODOWA');return {velin:W.klimat(V),lodowa:W.klimat(L),mokroV:W.mokro(V),mokroL:W.mokro(L)}});console.log('pogoda',JSON.stringify(q));ok(q.velin!==q.lodowa&&q.mokroV&&!q.mokroL,'VELIN ma mgłę i deszcz, nie śnieżny klimat LODOWEJ')}}).catch(e=>{console.error(e);process.exit(1)});
