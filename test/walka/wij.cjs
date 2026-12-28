'use strict';
/* Wij próżni (motion/wij.js, tools/assets/bestia/wij.py): dzika bestia jest osobnym gatunkiem, a walka z nią zostaje bez zmian.
   node test/walka/wij.cjs http://127.0.0.1:4173/
   Dwa przebiegi tej samej gry: z modelem wija i z zablokowanym plikiem (dawny model). Liczby walki i kapsuły w szarży muszą być te same.
   1. dzikie bestie mają odnóża i chwytaki, Lewiatan nadal ma swój model   2. HP, długość, obrażenia szarży i czas zapowiedzi jak w dawnym modelu
   3. pysk w szarży na tym samym torze, kapsuły o tych samych promieniach   4. pancerz mieści się w kapsułach i je wypełnia (krążenie i szarża)
   5. ruch: fala odnóży w krążeniu, złożone w szarży   6. dwa osobniki się różnią   7. bez pliku gra działa na dawnym modelu */
const {open}=require('../flota/lib.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
const pomiar=()=>{const T=G.THREE,H=G.H,S=G.S,V=()=>new T.Vector3(),out={n:F.beasts.length,osob:[]};
 const kr=(n,f)=>{for(let i=0;i<n;i++){H.gv.setScalar(0);H.spd=0;f?.();__M.update(1/60)}};
 const kosci=be=>{const m={};be.g.traverse(o=>{if(o.isBone)m[o.name]=o});return m};
 // siatka po skórze względem kapsuł: ile pancerza wystaje, jak blisko pancerza jest każda kapsuła
 const zgodnosc=be=>{let sm;be.g.updateMatrixWorld(true);be.g.traverse(o=>{if(o.isSkinnedMesh)sm=o});sm.skeleton.update();const P=sm.geometry.attributes.position,J=sm.geometry.attributes.skinIndex,W=sm.geometry.attributes.skinWeight,ab=V(),ap=V(),v=V(),b=sm.skeleton.bones,naj=be.caps.map(()=>9),wyst=[];const skala=be.L*be.sc;
  for(let i=0;i<P.count;i+=3){let k=0;for(let j=1;j<4;j++)if(W.getComponent(i,j)>W.getComponent(i,k))k=j;if(!/^Spine/.test(b[J.getComponent(i,k)].name))continue;v.fromBufferAttribute(P,i);sm.applyBoneTransform(i,v);v.applyMatrix4(sm.matrixWorld);let d=9;
   be.caps.forEach((c,n)=>{ab.subVectors(c.b1,c.a1);ap.subVectors(v,c.a1);const t=Math.max(0,Math.min(1,ap.dot(ab)/ab.lengthSq())),q=ap.addScaledVector(ab,-t).length()/skala-c.r;d=Math.min(d,q);naj[n]=Math.min(naj[n],Math.abs(q))});wyst.push(d)}
  wyst.sort((a,b)=>a-b);const q=f=>+wyst[Math.floor((wyst.length-1)*f)].toFixed(4);return {n:wyst.length,mediana:q(.5),p95:q(.95),max:q(1),puste:+Math.max(...naj).toFixed(4)}};
 for(const be of F.beasts){const o={hp:be.hp,max:be.max,L:be.L},R=be.bh.Rs,z=()=>{H.pos.copy(be.bh.ctr).addScaledVector(be.bh.ax,R*6.5)};kr(330,()=>{S.hp=100;H.inv=9;z();be.rest=99});const K=kosci(be),nogi=Object.keys(K).filter(n=>n.startsWith('Noga')),r0=nogi.map(n=>K[n].quaternion.clone());
  o.nogi=nogi.length;o.chwytaki=!!K.Chw2L;let zam=nogi.map(()=>0),faz=[];kr(60,()=>{S.hp=100;z();be.rest=99;nogi.forEach((n,i)=>zam[i]=Math.max(zam[i],K[n].quaternion.angleTo(r0[i])))});o.zamach=nogi.length?Math.min(...zam):0;
  if(nogi.length){const L=['05','08','11'].map(n=>K['Noga'+n+'L']);o.fala=Math.max(...L.map((a,i)=>i?a.quaternion.angleTo(L[0].quaternion):0));o.krazenie=zgodnosc(be)}
  // zapowiedź i szarża na nieruchomego bohatera
  H.inv=0;S.hp=100;const cel=be.bh.ctr.clone().addScaledVector(be.bh.ax,R*6.5),st=()=>{H.pos.copy(cel);H.inv=0;S.lastHurt=0};be.pos.copy(cel).addScaledVector(be.bh.u,be.L*.32+500);be.fwdv.copy(be.bh.u).negate();be.tgt.copy(cel);be.state='tele';be.t=0;let t=0;while(be.state==='tele'&&t<3){kr(1,st);t+=1/60}o.tele=t;
  be.ph=0;be.mvK=1.3;be.lead=1;const fl=F.combat.flinch;F.combat.flinch=()=>null;const hp0=S.hp;kr(6,()=>{H.pos.copy(cel);H.inv=9});const inv=be.g.quaternion.clone().invert();o.pysk=be.caps.at(-1).b1.clone().sub(be.pos).applyQuaternion(inv).divideScalar(be.L).toArray().map(v=>+v.toFixed(4)+0);o.promienie=be.caps.map(c=>[c.i,c.j,c.r]);o.wSzarzy=be.state;
  if(nogi.length){o.szarza=zgodnosc(be);const wy=V(),s=[];for(const n of nogi){const i=+n.slice(4,6),sp=K['Spine'+n.slice(4,6)],b=K[n];b.getWorldQuaternion(new T.Quaternion());wy.setFromMatrixColumn(b.matrixWorld,1).normalize();const os=V().setFromMatrixPosition(K['Spine'+String(i+1).padStart(2,'0')].matrixWorld).sub(V().setFromMatrixPosition(sp.matrixWorld)).normalize();s.push(wy.dot(os))}o.zlozone=Math.max(...s)}
  o.hpPrzed=hp0;let i=0;while(be.state==='lunge'&&i++<200)kr(1,st);o.obrazenia=+(hp0-S.hp).toFixed(2);F.combat.flinch=fl;be.state='hidden';be.sc=0;be.g.visible=false;S.hp=100;H.inv=9;out.osob.push(o);const m=[];be.g.traverse(q=>{if(q.isSkinnedMesh)m.push(q.material)});o.barwa=m[0].color.toArray().concat(m[0].emissive.toArray());o.skale=nogi.map(n=>K[n].scale.x)}
 const e=F.leviathan?.qaFight?.(1);const lev=F.boss;if(lev){const K=kosci(lev);out.lewiatan={nogi:Object.keys(K).filter(n=>n.startsWith('Noga')).length,spine:Object.keys(K).filter(n=>/^Spine/.test(n)).length,hp:lev.max,L:lev.L}}return out};
(async()=>{const s=await open(process.argv[2]),p=s.p,gotowe=()=>p.waitForFunction(()=>window.F?.W&&G.S.running&&F.beasts?.length>1&&F.leviathan,null,{timeout:120000});
 try{
  await gotowe();const N=await p.evaluate(pomiar);
  await p.route(/assets\/forge\/wij\//,r=>r.fulfill({status:404,body:''}));await p.reload({waitUntil:'domcontentloaded'});await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>__M.startFree());await gotowe();const D=await p.evaluate(pomiar);
  const n=N.osob,d=D.osob;
  ok(n.length===2&&n.every(o=>o.nogi===36&&o.chwytaki)&&d.every(o=>o.nogi===0),'dzikie bestie to wije: 18 par odnóży i chwytaki; bez pliku dawny model',[n.map(o=>o.nogi),d.map(o=>o.nogi)]);
  ok(N.lewiatan&&N.lewiatan.nogi===0&&N.lewiatan.spine===26&&JSON.stringify(N.lewiatan)===JSON.stringify(D.lewiatan),'Lewiatan ma swój model i te same liczby',N.lewiatan);
  ok(n.every((o,i)=>o.hp===8&&o.max===8&&o.L===d[i].L&&Math.abs(o.tele-d[i].tele)<1e-9),'HP 8, długość ciała i czas zapowiedzi jak dotąd',n.map((o,i)=>[o.hp,o.L,+o.tele.toFixed(3),+d[i].tele.toFixed(3)]));
  ok(n.every((o,i)=>o.obrazenia>0&&Math.abs(o.obrazenia-d[i].obrazenia)<.05),'szarża zadaje tyle samo co dawny model',n.map((o,i)=>[o.obrazenia,d[i].obrazenia]));
  ok(n.every((o,i)=>o.wSzarzy==='lunge'&&Math.max(...o.pysk.map((v,j)=>Math.abs(v-d[i].pysk[j])))<.004&&Math.abs(o.pysk[2]-.36)<.004&&JSON.stringify(o.promienie)===JSON.stringify(d[i].promienie)),'szarża: pysk na tym samym torze i te same kapsuły co w dawnym modelu',n.map((o,i)=>[o.pysk,d[i].pysk]));
  ok(n.every(o=>[o.krazenie,o.szarza].every(z=>z.p95<.03&&z.max<.16&&z.puste<.03)),'pancerz wypełnia kapsuły; poza nie wystają tylko rogi i kolce (p95 < 3% długości)',n.map(o=>[o.krazenie,o.szarza]));
  ok(n.every(o=>o.zamach>.25&&o.fala>.2),'w krążeniu wszystkie odnóża pracują, sąsiednie w innej fazie',n.map(o=>[+o.zamach.toFixed(2),+o.fala.toFixed(2)]));
  ok(n.every(o=>o.zlozone<-.3),'w szarży odnóża są złożone ku tyłowi (rzut na oś ciała)',n.map(o=>+o.zlozone.toFixed(2)));
  const dc=Math.max(...n[0].barwa.map((v,i)=>Math.abs(v-n[1].barwa[i]))),ds=Math.max(...n[0].skale.map((v,i)=>Math.abs(v-n[1].skale[i])));ok(dc>.2&&ds>.05,'dwa osobniki różnią się barwą i odnóżami',[+dc.toFixed(2),+ds.toFixed(2)]);
  const bl=s.errors.filter(e=>!/404/.test(String(e)));ok(!bl.length,'brak błędów strony, także bez pliku modelu',bl.slice(0,3));
 }catch(e){ok(false,'przebieg testu',e.stack)}finally{await s.close()}
 console.log(fail?'BŁĘDY: '+fail:'OK');process.exit(fail?1:0)})();
