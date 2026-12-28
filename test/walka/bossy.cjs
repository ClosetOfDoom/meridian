'use strict';
/* Ciała bossów (motion/boss-body.js, motion/deaths.js, motion/pantheon-serpent.js, game.js: Apep i Fenrir).
   node test/walka/bossy.cjs http://127.0.0.1:4173/
   1. dzika bestia: ugięcie dokładnie w trafionym miejscu, zgodnie z kierunkiem ciosu, z lewej i z prawej w przeciwne strony; HP schodzi tyle co zadano
   2. śmierć bestii: ciało wiotczeje bardziej przy ogonie, bez NaN, znika w 4,2 s, wraca do puli z pełnym HP; trzy śmierci niczego nie zostawiają w scenie
   3. Lewiatan: fala ciosu zaczyna się w trafionym stawie i idzie w obie strony; w walce kick dostaje miejsce i kierunek
   4. Apep i Fenrir: jeden pocisk = 1 HP, odrzut od strony ciosu, osłona Fenrira trzyma; śmierć trwa i kończy się przed wybuchem planety, wybuch po tym samym czasie
   5. trafienia w martwego Apepa: pocisk znika jak dawniej, ale nie liczy HP, zabić ani wygranej drugi raz */
const {open}=require('../flota/lib.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.beasts?.length>0&&F.beasts[0].g);
  // ---------- 1. bestia ----------
  const B=await p.evaluate(()=>{const T=G.THREE,H=G.H,be=F.beasts[0],V=()=>new T.Vector3(),out={ciosy:[]};
   let bok=0;const trzymaj=()=>{G.S.hp=100;H.inv=9;H.gv.setScalar(0);H.spd=0;const c=be.bh.ctr;if(!bok)H.pos.copy(c).addScaledVector(be.bh.ax,be.bh.Rs*6.5);else H.pos.copy(be.pos).addScaledVector(V().copy(be.fwdv).cross(be.bh.ax).normalize(),bok*be.L*1.4);be.rest=99;if(bok&&be.state!=='dead')be.state='circle'};
   window.trzymajB=v=>{bok=v};window.krokB=(n,dt=1/60)=>{for(let i=0;i<n;i++){trzymaj();__M.update(dt)}};
   krokB(330);const P=i=>be.spine[i].getWorldPosition(V());
   // wygięcie łuku kręgosłupa w kości c względem cięciwy c-3..c+3
   const luk=c=>{be.g.updateMatrixWorld(true);return P(c).sub(P(c-3).add(P(c+3)).multiplyScalar(.5))};
   for(const [s,k] of [[1,9],[-1,9],[1,16],[-1,16]]){trzymajB(s);krokB(3);const hp=be.hp,at=P(k),d=F.hitBeast(be,1.2,at),dhp=hp-be.hp;krokB(2);
    // ta sama klatka z ugięciem i bez: jedyna różnica to odpowiedź na cios
    const fl=F.combat.flinch,f=fl(be),e=1/240;krokB(1,e);const kosc=f.kosc,A=[];for(let i=4;i<be.spine.length-4;i++)A[i]=luk(i);F.combat.flinch=()=>null;krokB(1,e);const D=[];for(let i=4;i<be.spine.length-4;i++)D[i]=A[i].sub(luk(i));F.combat.flinch=fl;
    let naj=0;D.forEach((v,i)=>{if(!naj||v.length()>D[naj].length())naj=i});
    out.ciosy.push({s,k,kosc,naj,ile:D[naj].length()/be.L,zgodnie:D[naj].clone().normalize().dot(f.dir),dir:f.dir.dot(V().copy(be.fwdv).cross(be.bh.ax).normalize()),dhp,d:typeof d==='number'?d:1.2,stan:be.state});krokB(100);be.hp=be.max}
   return out});
  ok(B.ciosy.every(c=>Math.abs(c.kosc-c.k)<=1&&Math.abs(c.naj-c.k)<=2),'bestia: ugina się w trafionej kości, nie gdzie indziej',B.ciosy.map(c=>[c.k,c.kosc,c.naj]));
  ok(B.ciosy.every(c=>c.ile>.004&&c.zgodnie>.6),'bestia: miejsce ciosu ustępuje w kierunku uderzenia',B.ciosy.map(c=>[+c.ile.toFixed(4),+c.zgodnie.toFixed(2)]));
  ok(B.ciosy.every(c=>c.dir*c.s<-.5),'bestia: cios z lewej i z prawej wygina w przeciwne strony',B.ciosy.map(c=>+c.dir.toFixed(2)));
  ok(B.ciosy.every(c=>Math.abs(c.dhp-1.2)<1e-6),'bestia: HP schodzi dokładnie o zadane 1,2',B.ciosy.map(c=>+c.dhp.toFixed(3)));
  // ---------- 2. śmierć bestii ----------
  const D=await p.evaluate(()=>{const T=G.THREE,be=F.beasts[0],r=[];const licz=()=>{const m=new Map();G.scene.traverse(o=>m.set(o,o));return m};
   // skala śladów: pełny spokój przed pierwszą i po ostatniej śmierci
   const spokoj=()=>{trzymajB(0);krokB(400)};spokoj();const przed=licz(),ciala=F.deaths.beasts.length;
   for(let n=0;n<3;n++){let g=0;while(!(be.state!=='hidden'&&be.state!=='dead'&&be.sc>.9)&&g++<6000)krokB(1);if(be.sc<=.9){r.push({brak:true});break}
    trzymajB(n%2?-1:1);krokB(3);const poza0=be.spine.map(b=>b.quaternion.clone());F.hitBeast(be,99,be.spine[9].getWorldPosition(new T.Vector3()));const w={stan:be.state,t:0};const q0=be.spine.map(b=>b.quaternion.clone());let nan=false;
    while(F.deaths.beasts.length&&w.t<6){krokB(1);w.t+=1/60;for(const b of be.spine)if(!Number.isFinite(b.quaternion.x+b.quaternion.w))nan=true;if(Math.abs(w.t-2.5)<.009){const a=be.spine.map((b,i)=>b.quaternion.angleTo(q0[i])),sr=(x,y)=>a.slice(x,y).reduce((s,v)=>s+v,0)/(y-x);w.ogon=sr(1,7);w.kark=sr(19,25);w.widac=be.g.visible}}
    w.nan=nan;w.ukryta=!be.g.visible;let k=0;while(be.state==='dead'&&k++<20000)krokB(1);w.wraca=be.state;w.hp=be.hp===be.max;r.push(w)}
   spokoj();const po1=licz();krokB(1200);const po=licz(),nowe=[];/* zostało = pojawiło się przy śmierciach i trwa 20 s po nich; przelotne światła i komety nieba znikają same *//* wraki bitew statków, które toczą się obok, i stała pula błysków mają właścicieli poza bestią: rozpoznawane po ich własnych listach, nie po kształcie */const obce=new Set([...F.fleet.pickups,...F.fleet.debris].map(x=>x.m)),cudze=o=>{for(let q=o;q;q=q.parent)if(obce.has(q)||q.userData.vfxPool)return true;return false};for(const o of po.keys())if(!przed.has(o)&&po1.has(o)&&!cudze(o))nowe.push([o.type,o.name,o.geometry?.type,o.material?.type,o.parent?.name,o.parent?.type,o.parent?.children.length,JSON.stringify(o.userData).slice(0,80),o.visible]);return {r,przed:przed.size,po:po.size,nowe,ciala,cialaPo:F.deaths.beasts.length}});
  ok(D.r.length===3&&D.r.every(w=>w.stan==='dead'&&!w.nan&&w.widac&&w.ogon>.08&&w.ogon>w.kark*1.3),'śmierć bestii: ciało wiotczeje, ogon mocniej niż kark',D.r.map(w=>[+(w.ogon||0).toFixed(3),+(w.kark||0).toFixed(3)]));
  ok(D.r.every(w=>w.ukryta&&Math.abs(w.t-4.2)<.1&&w.wraca!=='dead'&&w.hp),'śmierć bestii: znika po 4,2 s i wraca do puli z pełnym HP',D.r.map(w=>[+w.t.toFixed(2),w.wraca,w.hp]));
  ok(!D.nowe.length&&D.cialaPo===D.ciala,'trzy śmierci bestii: w scenie nie zostaje żaden obiekt',{przed:D.przed,po:D.po,ciala:D.cialaPo,nowe:D.nowe});
  // ---------- 3. Lewiatan ----------
  const L=await p.evaluate(async()=>{const T=G.THREE,S=G.S,H=G.H,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),key=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c})),kr=n=>{for(let i=0;i<n;i++){S.hp=100;H.inv=9;__M.update(1/60)}};
   key('Digit8');kr(60);S.aim=true;S.lmbDown=S.lmb=true;kr(130);S.lmb=false;S.lmbUp=true;kr(1);S.aim=false;let i=0;while(!(F.boss?.encounter?.open&&F.boss.state==='circle')&&i++<4000)kr(1);const be=F.boss;if(!be?.encounter?.rig)return {brak:true};
   const R=be.encounter.rig,k0=R.kick,w=[];R.kick=(d,a,u)=>{w.push({d:d.clone(),a,u});return k0(d,a,u)};const at=R.joint(7,V()),hp=be.hp;F.hitBeast(be,3,at);R.kick=k0;const q=w[0],zad=hp-be.hp;
   // dwa takie same ciała, jedno trafione w staw 9
   const {serpentRig}=await import('./motion/pantheon-serpent.js'),fr={out:V(0,0,1),side:V(1,0,0),up:V(0,1,0)},zrob=()=>{const g=be.g.clone(true),b={g,L:be.L,pos:V()},r=serpentRig(T,b,fr);const pts=[];for(let n=0;n<=40;n++)pts.push(V(0,0,-(r.total+700)*(1-n/40)));r.seed(pts);return r};
   const A=zrob(),C=zrob(),o={look:V(0,0,1)},f=n=>{for(let j=0;j<n;j++){A.pose(1/60,o);C.pose(1/60,o)}};f(30);const zero=Math.max(...A.at.slice(0,20).map((v,j)=>v.distanceTo(C.at[j])));
   A.kick(V(1,0,0),75,A.gdzie(A.at[9]));const ruch=()=>A.at.slice(0,19).map((v,j)=>v.clone().sub(C.at[j]).x);f(4);const r1=ruch();f(12);const r2=ruch();f(160);const r3=ruch();
   return {n:w.length,u:q?.u,staw:R.behind[7],kier:q?.d.dot(at.clone().sub(H.pos).normalize()),zad,zero,r1,r2,koniec:Math.max(...r3.map(Math.abs)),nan:[...r1,...r2].some(v=>!Number.isFinite(v))}});
  const szczyt=a=>a.indexOf(Math.max(...a));
  ok(!L.brak&&L.n===1&&Math.abs(L.u-L.staw)<1&&L.kier>.99&&L.zad>0,'Lewiatan w walce: fala dostaje trafiony staw i kierunek ciosu',{n:L.n,u:L.u,staw:L.staw,kier:L.kier,hp:L.zad});
  ok(!L.brak&&!L.nan&&L.zero<1e-6&&Math.abs(szczyt(L.r1)-9)<=2&&L.r1[szczyt(L.r1)]>5,'Lewiatan: ciało ustępuje najpierw w miejscu trafienia',L.r1?.map(v=>+v.toFixed(1)));
  ok(!L.brak&&L.koniec<.5,'Lewiatan: fala wygasa, ciało wraca na tor',L.koniec);
  // ---------- 4 i 5. Apep i Fenrir ----------
  await p.goto(p.url());await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);await p.evaluate(()=>__M.startCamp());await p.waitForFunction(()=>__M.fen.model&&__M.apep.model&&G.S.running);
  const C={};for(const kto of ['apep','fenrir'])C[kto]=await p.evaluate(async kto=>{const T=G.THREE,H=G.H,S=G.S,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),f=kto==='fenrir',B=f?__M.fen:__M.apep,c=()=>f?B.hd:B.pos[0],hp=()=>f?B.hp:B.hpHead,o={odrzut:[]};
   let wygrane=0;const win=G.SFX.win;G.SFX.win=(...a)=>{wygrane++;return win?.apply(G.SFX,a)};let n0=null;const trz=()=>{S.hp=100;H.inv=9;if(n0){H.pos.copy(c()).addScaledVector(n0,330);H.gv?.setScalar(0);H.spd=0}if(f){B.vol=9;B.ring=9}else if(n0&&B.state!=='dead'){B.state='orbit';B.tele=9;B.spit=9;B.t=1}},kr=(n,dt=1/60)=>{for(let i=0;i<n;i++){trz();__M.update(dt)}};
   if(f)__M.fenWake();else __M.apepWake();kr(f?30:330);n0=c().clone().normalize();const bok=V(0,1,0).cross(n0).normalize();kr(60);
   const strzal=s=>{const m=new T.Mesh(new T.SphereGeometry(4),new T.MeshBasicMaterial());G.scene.add(m);const q={m,v:bok.clone().multiplyScalar(-s*900),life:3,r:7,tgt:null};m.position.copy(c()).addScaledVector(bok,s*50);G.shots.push(q);return q};
   if(f){S.seals=0;S.sealsTotal=S.sealsTotal||3;const h=hp();strzal(1);kr(3);o.oslona=h-hp();S.seals=S.sealsTotal;kr(10)}
   if(!f)for(let i=1;i<7;i++)B.alive[i]=false; // szyja zdjęta wcześniej, żeby pocisk z drugiej strony trafił w głowę, a nie w ciało
   const m0=B.model.position.clone(),q0=B.model.quaternion.clone();
   for(const s of [1,-1]){const h=hp();strzal(s);kr(4);const g=B.model.parent,w=B.model.localToWorld(V()),r=g.localToWorld(m0.clone());o.odrzut.push({s,hp:h-hp(),ruch:w.sub(r).dot(bok)*-s,obrot:B.model.quaternion.angleTo(q0)});kr(120);o.powrot=B.model.position.distanceTo(m0)}
   if(f)B.hp=1;else B.hpHead=1;const kills=S.kills,zywe=f?0:B.alive.filter(Boolean).length;const pamiec=()=>F?.memory?.state?.events?.length??null;strzal(1);kr(1);const t0=performance.now();o.wygrane1=wygrane;o.faza=S.phase;o.hp=hp();
   const grupa=B.model.parent.parent===G.scene?B.model.parent:B.model.parent,widac=()=>{let x=B.model;while(x){if(!x.visible)return false;x=x.parent}return true};o.widacPo=widac();
   let last=t0,strzaly=0,znik=0,znikS=0,czas=0,nan=false,q=null;const maxObr={v:0};
   while(performance.now()-t0<6000&&S.phase!=='after'){await new Promise(r=>setTimeout(r,8));const t=performance.now(),dt=Math.min(.05,(t-last)/1000);last=t;czas+=dt;if(!f&&strzaly<4&&czas>.3+strzaly*.25){q=strzal(1);strzaly++;kr(1,1e-4);o.pochloniete=(o.pochloniete||0)+(G.shots.includes(q)?0:1)}kr(1,dt);maxObr.v=Math.max(maxObr.v,B.model.quaternion.angleTo(q0));if(!Number.isFinite(B.model.position.x+B.model.quaternion.w))nan=true;if(!znik&&!widac()){znik=(performance.now()-t0)/1000;znikS=czas}}
   Object.assign(o,{wybuch:(performance.now()-t0)/1000,znik,znikS,nan,obrot:maxObr.v,strzaly,wygrane,hpKoniec:hp(),zabicia:S.kills-kills,zywe,faza2:S.phase,planeta:__M.planet.visible});
   G.SFX.win=win;if(f){__M.fenWake();kr(5);o.odnowa={hp:B.hp,poza:B.model.quaternion.angleTo(q0),widac:widac()}}return o},kto);
  for(const [k,o] of Object.entries(C)){
   ok(o.odrzut.every(q=>q.hp===1&&q.ruch>2&&q.obrot>.05)&&o.powrot<.6,k+': jeden pocisk zabiera 1 HP, głowa odskakuje od strony ciosu i wraca',{o:o.odrzut.map(q=>[q.hp,+q.ruch.toFixed(1),+q.obrot.toFixed(2)]),powrot:+o.powrot.toFixed(2)});
   ok(o.widacPo&&!o.nan&&o.obrot>.6&&o.znikS>1.5&&o.znikS<2.1&&o.znik<o.wybuch,k+': śmierć trwa, głowa bezwładnie opada i pęka przed wybuchem planety',{znika:+o.znikS.toFixed(2),obrot:+o.obrot.toFixed(2)});
   ok(o.faza==='ignite'&&o.faza2==='after'&&o.wybuch>=2.6&&o.wybuch<3.6,k+': planeta wybucha po tym samym odliczaniu (2,6 s)',+o.wybuch.toFixed(2))}
  ok(C.fenrir.oslona===0,'fenrir: osłona łańcuchów dalej zatrzymuje pociski',C.fenrir.oslona);
  ok(C.fenrir.odnowa.hp===10&&C.fenrir.odnowa.widac&&C.fenrir.odnowa.poza<.5,'fenrir: po ponownym przebudzeniu głowa jest prosta i ma 10 HP',C.fenrir.odnowa);
  const a=C.apep;ok(a.strzaly===4&&a.pochloniete===4&&a.wygrane1===1&&a.wygrane===1&&a.hpKoniec===0&&a.zabicia===a.zywe,'apep: trafienia w martwego giną na głowie, ale nie liczą się drugi raz',{strzaly:a.strzaly,pochloniete:a.pochloniete,wygrane:a.wygrane,hp:a.hpKoniec,zabicia:a.zabicia,zywe:a.zywe});
  ok(!s.errors.length,'brak błędów strony',s.errors)
 }catch(e){ok(false,'przebieg testu',e.stack)}finally{await s.close()}
 console.log(fail?'BŁĘDY: '+fail:'OK');process.exit(fail?1:0)})();
