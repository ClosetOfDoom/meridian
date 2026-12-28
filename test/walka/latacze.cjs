'use strict';
/* Rodzina latająca (motion/flyer.js) w ciałach podniebnych płaszczek (motion/aerie.js) na sześciu światach.
   node test/walka/latacze.cjs http://127.0.0.1:4173/
   Model: 13 klipów, szkielet, LOD. Gra: liczba i wrogość jak dawniej, zapowiedź 0,92 s, nurkowanie, 8 obrażeń, trafienie z właściwej strony,
   upadek i leżenie na gruncie, znikanie i powrót do puli, lądowanie spokojnych poza kępami, zerwanie się przed bohaterem. */
const {open}=require('../flota/lib.cjs'),{przybycie,SWIATY}=require('./przybycie.cjs');
let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fail++};
const KLIPY=['fly','glide','hover','flee','warn','dive','land','perch','rise','hitL','hitR','death','lie'];
const FORMA={ZIELONA:'flyer_las',NEMEA:'flyer_nemea',PIASKOWA:'flyer_pustynia',SARGA:'flyer_sarga',LODOWA:'flyer_lod',VELIN:'flyer_velin'};
(async()=>{const s=await open(process.argv[2]),p=s.p;
 try{
  await p.waitForFunction(()=>F.cast?.ready,null,{timeout:120000});await przybycie(p);
  for(const f of new Set(Object.values(FORMA))){
   const M=await p.evaluate(f=>{const E=F.cast.flyers[f],i=E.take(null),r={tri:i.lod.map(m=>m.geometry.index.count/3),kosci:Object.keys(i.bones).length,klipy:Object.keys(i.act)};
    // każdy klip naprawdę rusza skrzydłami albo trzyma inną pozę niż pozostałe
    const o={i:0,hp:4,m:i.root,phase:0},poza=n=>[.2,.35,.55].flatMap(q=>{i.st='';i.mixer.stopAllAction();i.play(n,0);i.mixer.update(i.act[n].getClip().duration*q);return Object.values(i.bones).flatMap(b=>b.quaternion.toArray())});const P=r.klipy.map(poza);let min=9;for(let a=0;a<P.length;a++)for(let b=0;b<a;b++)min=Math.min(min,Math.max(...P[a].map((v,k)=>Math.abs(v-P[b][k]))));r.roznica=+min.toFixed(3);E.give(i);return r},f);
   ok(M.tri.length===3&&M.tri[0]<=7000&&M.tri[0]>2*M.tri[1]&&M.tri[1]>2*M.tri[2]&&M.kosci>=28,f+': szkielet i trzy poziomy szczegółu',{tri:M.tri,kosci:M.kosci});
   ok(KLIPY.every(k=>M.klipy.includes(k))&&M.roznica>.12,f+': komplet 13 klipów, każdy z inną pozą (najmniejsza różnica)',M.roznica)}
  // sylwetka z góry (siatka 0,5 j., model w szybowaniu): na żadnych dwóch światach nie jest ta sama, a krewniacy z pary różnią się co najmniej o piątą część
  const O=await p.evaluate(L=>{const S=L.map(f=>{const E=F.cast.flyers[f],i=E.take(null),g=i.lod[0].geometry,L0=i.lod[0],I=g.index,s=new Set(),v=[0,1,2].map(()=>new G.THREE.Vector3());i.mixer.stopAllAction();i.st='';i.play('glide',0);i.mixer.update(0);i.root.updateMatrixWorld(true);L0.skeleton.update();
    for(let t=0;t<I.count;t+=3){v.forEach((q,k)=>{L0.getVertexPosition(I.getX(t+k),q);q.applyMatrix4(L0.matrixWorld)});for(let a=0;a<=8;a++)for(let b=0;a+b<=8;b++){const c=8-a-b,x=(v[0].x*a+v[1].x*b+v[2].x*c)/8,z=(v[0].z*a+v[1].z*b+v[2].z*c)/8;s.add(Math.round(x*2)+','+Math.round(z*2))}}
    E.give(i);return s});const r={};for(let a=0;a<S.length;a++)for(let b=0;b<a;b++){let n=0;for(const k of S[a])n+=S[b].has(k);r[L[b]+'/'+L[a]]=+(1-n/(S[a].size+S[b].size-n)).toFixed(2)}return {pola:S.map(s=>s.size),r}},Object.values(FORMA));
  ok(O.pola.every(n=>n>250)&&Object.values(O.r).every(d=>d>.12)&&['flyer_las/flyer_nemea','flyer_pustynia/flyer_sarga','flyer_lod/flyer_velin'].every(k=>O.r[k]>=.2),'sześć różnych sylwetek (część obrysu z góry, która się nie pokrywa)',O);
  for(const [n,w] of SWIATY){console.log('— '+n);
   const R=await p.evaluate(async w=>{const [x,z]=przybadz(w),Z=F.life.zone,A=Z.sky.actors,V=(...a)=>new G.THREE.Vector3(...a),H=G.H,out={n:F.landed.n};
    const zyw=()=>{G.S.hp=100;H.inv=0},b=F.landed;
    out.ile=A.length;out.wrogie=A.filter(o=>o.hostile).length;out.formy=[...new Set(A.map(o=>o.rig?.form))];out.podpiete=A.every(o=>o.rig&&o.rig.root.parent===o.m);
    // zapowiedź i nurkowanie
    for(const q of Z.people)if(!q.person)q.hp=0;const a=A.find(o=>o.hostile);for(const o of A)if(o!==a&&o.hostile){o.cool=1e9;o.mode='circle'}
    a.cool=0;let warn=0,klip={},hurt=[],h0=G.hurt,v=0,last=null;G.hurt=(d,...r)=>{hurt.push(d)};
    for(let i=0;i<60*30&&!hurt.length;i++){if(i%20===0)postaw(x,z);zyw();const m0=a.mode;step(1);if(m0==='warn')warn+=1/60;if(a.mode==='dive'){if(last)v=Math.max(v,a.m.position.distanceTo(last)*60);last=a.m.position.clone()}else last=null;(klip[a.mode]||={})[a.rig.st]=1;if(m0==='dive'&&a.mode==='circle'&&!hurt.length){warn=0;a.cool=0}}
    G.hurt=h0;out.warn=+warn.toFixed(2);out.klip=Object.fromEntries(Object.entries(klip).map(([k,q])=>[k,Object.keys(q)]));out.hurt=hurt;out.v=Math.round(v);
    // trafienie z lewej i z prawej
    a.mode='circle';a.cool=1e9;a.away=0;step(120);out.traf=[1,-1].map(k=>{const d=V(k,0,0).applyQuaternion(a.m.quaternion).transformDirection(Z.frame);Z.sky.harm(a,1,d);step(3);const r=a.rig.st;step(60);return r});out.hp=a.hp;out.away=a.away>0;
    // śmierć: upadek, leżenie na gruncie, zniknięcie
    const rig=a.rig;Z.sky.harm(a,99,V(1,0,0).transformDirection(Z.frame));step(6);out.upadek=rig.st;let t=0;while(!a.dth?.on&&t<600){step(1);t++}step(90);out.lezy=rig.st;
    const nad=o=>{o.m.updateMatrixWorld(true);const m=o.rig.lod.find(q=>q.visible),c=m.geometry.attributes.position,q=V();m.skeleton.update();let lo=1e9;for(let i=0;i<c.count;i+=3){m.getVertexPosition(i,q);q.applyMatrix4(m.matrixWorld);const u=q.clone().sub(b.ctr),h=u.length()-F.heightAt(b,u.normalize());lo=Math.min(lo,h)}return +lo.toFixed(2)};
    out.lezyNad=nad(a);step(60*10);out.znika=a.dth.off&&!a.m.visible;
    // spokojna siada, a przed bohaterem się zrywa
    const c=A.find(o=>o.i===3);c.hostile=false;postaw(x,z);c.nap=0;let k=0;for(;k<60*90&&c.sit!=='siad';k++){if(k%20===0)postaw(x,z);zyw();if(!c.sit&&c.nap>2.5)c.nap=0;step(1)}
    out.siad=c.sit;if(c.sit==='siad'){step(80);out.klipSiad=c.rig.st;out.siadNad=nad(c);const [px,pz]=[c.m.position.x,c.m.position.z];out.kepa=Z.kepa(px,pz,4);out.y0=c.m.position.y;postaw(px+20,pz);step(4);out.zryw=[c.sit,c.rig.st];step(150);out.wzlot=+(c.m.position.y-out.y0).toFixed(1)}
    return out},w);
   ok(R.ile===5&&R.wrogie===(n==='SARGA'||n==='PIASKOWA'?3:2)&&R.podpiete&&R.formy.length===1&&R.formy[0]===FORMA[n],n+': pięć płaszczek z właściwym ciałem, wrogich tyle co dawniej',{ile:R.ile,wrogie:R.wrogie,formy:R.formy});
   ok(Math.abs(R.warn-.92)<.04&&R.klip.warn?.includes('warn')&&R.klip.dive?.includes('dive')&&R.v>95&&R.v<106&&R.hurt[0]===8,n+': zapowiedź 0,92 s, nurkowanie 102 j./s, 8 obrażeń',{warn:R.warn,v:R.v,hurt:R.hurt,klip:R.klip});
   ok(R.traf[0]!==R.traf[1]&&R.traf.every(q=>/^hit/.test(q))&&R.hp===2&&R.away,n+': trafienie z każdej strony ma swój klip, ranna odlatuje',R.traf);
   ok(R.upadek==='death'&&R.lezy==='lie'&&R.lezyNad>-1.1&&R.lezyNad<.6&&R.znika,n+': spada, leży na gruncie i znika',{upadek:R.upadek,lezy:R.lezy,nadGruntem:R.lezyNad});
   ok(R.siad==='siad'&&R.klipSiad==='perch'&&R.siadNad>-1.1&&R.siadNad<.6&&!R.kepa,n+': spokojna ląduje i siedzi na gruncie poza kępą',{sit:R.siad,klip:R.klipSiad,nadGruntem:R.siadNad,kepa:R.kepa});
   ok(R.zryw&&R.zryw[0]===null&&R.zryw[1]==='rise'&&R.wzlot>5,n+': zrywa się, gdy bohater jest bliżej niż 54 j.',{zryw:R.zryw,wzlot:R.wzlot});
  }
  const L=await p.evaluate(()=>{const f=F.cast.flyers,w=F.life.zone.sky.actors.map(o=>o.rig);F.life.travel(1);step(260,30);return w.every(r=>!r.root.parent||F.life.zone.sky.actors.some(o=>o.rig===r))});
  ok(L,'po zmianie świata ciała wracają do puli');
  ok(!s.errors.length,'bez błędów strony',s.errors.slice(0,3));
 }finally{await s.close()}
 console.log(fail?'FAIL '+fail:'ALL PASS');process.exit(fail?1:0)})().catch(e=>{console.error(e);process.exit(1)});
