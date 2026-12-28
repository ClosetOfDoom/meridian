'use strict';
/* LEŚNY GRÓD i JEZIORO ZIELONEJ (motion/miejsca.js mieszkancy, krok, woda): mieszkańcy żyją bez osady Pogranicza i bez stanu w zapisie.
   Ośmioro, każdy z modelem; nikt nie stoi w ścianie; w 90 s część zmienia miejsce; po odlocie i powrocie są tam, gdzie byli; blisko nie ma drapieżników;
   zapis gry bez ich śladu. Jezioro: brodzenie w tafli, sucho na brzegu i na skarpie; wodospady miejsca na liście źródeł dźwięku.
   node test/osada/grod.cjs <url> */
const L=require('../wild/las-wspolne.cjs');
(async()=>{let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++},{p,errors,browser}=await L.start(process.argv[2]);
 try{await L.pomoc(p,{planeta:'ZIELONA',biom:'biome-zielona.js',opis:'ZIELONA'});
  const r=await p.evaluate(()=>{const {H}=G,Q=F.miejsca,m=Q.of(N).find(m=>m.geo==='grod0'),w=(m,x,z)=>m.n.clone().multiplyScalar(N.R).addScaledVector(m.X,x).addScaledVector(m.Z,z).normalize(),l=V(),lud=()=>(F.life.zone?.people||[]).filter(o=>o.osada),gdzie=()=>lud().map(o=>{Q.local(m,o.world.clone().sub(N.ctr).normalize(),l);return [+l.x.toFixed(2),+l.z.toFixed(2)]});
   const wSciane=P=>P.filter(([x,z])=>m.dane.kola.some(([a,b,r])=>Math.hypot(a-x,b-z)<r)).length,o={};
   land(N,w(m,0,60));fr(30);o.n=lud().length;o.model=lud().filter(o=>o.rig).length;const A=gdzie();o.sciana=wSciane(A);let zle=0;for(let i=0;i<18;i++){fr(300,1/60);zle=Math.max(zle,wSciane(gdzie()))}const B=gdzie();o.scianaWCzasie=zle;o.zmienilo=B.filter((q,i)=>Math.hypot(q[0]-A[i][0],q[1]-A[i][1])>5).length;o.pozy=lud().filter(o=>o.pose==='talk'||o.pose==='listen').length;
   o.wrogow=(F.life.zone.people).filter(o=>o.hostile&&o.hp>0&&o.world&&o.world.distanceTo(N.ctr.clone().addScaledVector(m.n,Q.base(m)))<120).length;
   land(N,w(m,0,2600));fr(60);o.daleko=lud().length;land(N,w(m,0,60));fr(3);const C=gdzie();o.powrot=+Math.max(...C.map((q,i)=>Math.hypot(q[0]-B[i][0],q[1]-B[i][1]))).toFixed(1);
   F.save?.();o.zapis=Object.values(localStorage).some(s=>/grod0|osada":\{"w"|"id":90[0-7]/.test(s));
   const j=Q.of(N).find(m=>m.geo==='lustro0'),t=j.dane.tafla,brod=(x,z)=>{land(N,w(j,x,z));fr(8);return !!F.life.zone.stream(H.pos)};o.woda=[brod(0,4),brod(t[3]*.6,4),brod(0,j.r-4)];o.poziom=+(Q.woda(N,w(j,0,4))-Q.base(j)).toFixed(2);o.fale=Q.wodospady(N).length;return o});
  console.log(JSON.stringify(r));
  ok(r.n===8&&r.model===8,r.n+' mieszkańców, z modelem '+r.model);ok(r.sciana===0&&r.scianaWCzasie===0,'w ścianie na starcie '+r.sciana+', w ciągu 90 s '+r.scianaWCzasie);ok(r.zmienilo>=2,'w 90 s zmieniło miejsce '+r.zmienilo+' (≥ 2)');ok(r.pozy>=2,'rozmawia '+r.pozy);ok(r.wrogow===0,'drapieżników w grodzie '+r.wrogow);
  ok(r.daleko===0&&r.powrot<4,'po odlocie '+r.daleko+' mieszkańców, po powrocie najdalej '+r.powrot+' j. od dawnego miejsca');ok(!r.zapis,'zapis gry bez śladu mieszkańców');
  ok(r.woda[0]&&r.woda[1]&&!r.woda[2],'jezioro: brodzenie na środku i przy brzegu, na lądzie sucho '+JSON.stringify(r.woda));ok(r.poziom===1.1,'lustro wody '+r.poziom);ok(r.fale===3,'wodospadów miejsc '+r.fale);ok(!errors.length,'bez błędów strony '+errors.slice(0,2).join(' | '));
 }catch(e){console.error(e);fail++}console.log(fail?'FAIL '+fail:'PASS');await browser.close();process.exit(fail?1:0)})();
