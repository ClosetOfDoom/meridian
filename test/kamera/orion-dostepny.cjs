'use strict';
/* Istoty konstelacji poza planetami. Orion (akt I) leżał 4268 j. pod powierzchnią ZIELONEJ: nie dało się go zobaczyć ani do niego podejść.
   Sprawdza: (1) każda siedziba istoty nad atmosferą najbliższej planety (>= 1.1R + 2·R siedziby),
   (2) prawdziwe podejście: bohater 200 j. od Oriona w kosmosie nie zostaje ściągnięty na planetę, gra sama ustawia F.nearB,
   T otwiera rozmowę, a głowa Oriona jest w kadrze kamery dialogowej.
   node test/kamera/orion-dostepny.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
(async()=>{
 const {p,errors,close}=await open(process.argv[2]);let fail=0;
 const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?' '+JSON.stringify(x):''));if(!c)fail++};
 try{
  const L=await p.evaluate(()=>{const T=G.THREE;return F.beings.map(o=>{const g=o.g.getWorldPosition(new T.Vector3());
   const n=F.planets.map(b=>({n:b.n,clear:Math.round(b.ctr.distanceTo(g)-(b.R*1.1+(o.R||0)*2)+1)})).sort((a,b)=>a.clear-b.clear)[0];return {id:o.d.id,near:n.n,clear:n.clear}})});
  for(const x of L)ok(x.clear>=0,x.id+': siedziba nad atmosferą '+x.near,x.clear);
  ok(L.length>=9,'wszystkie istoty sprawdzone',L.length);
  await p.waitForFunction(()=>F.beings.find(b=>b.d.id==='orion')?.m,null,{timeout:120000});
  const R=await p.evaluate(()=>{const {H,S,THREE:T,camera}=G;const o=F.beings.find(b=>b.d.id==='orion');o.g.updateMatrixWorld(true);
   const op=o.g.getWorldPosition(new T.Vector3()),up=new T.Vector3(0,1,0).applyQuaternion(o.g.quaternion);
   const pos=op.clone().add(new T.Vector3(0,o.d.h*.4,200).applyQuaternion(o.g.quaternion));
   F.restorePos({layout:F.LAYOUT,abs:pos.toArray()});S.hover=true;H.spd=0;H.inv=1e9;F.nearB=null;step(120);
   const r={landed:F.landed?.n||null,dist:Math.round(H.pos.distanceTo(op)),nearB:F.nearB?.d?.id||null};
   dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT'}));step(120);
   camera.updateMatrixWorld();const q=op.clone().addScaledVector(up,o.d.h*.55).project(camera),h=H.pos.clone().project(camera);
   r.talk=F.talk?.d?.id||null;r.head=[+q.x.toFixed(2),+q.y.toFixed(2),q.z<1];r.hero=[+h.x.toFixed(2),+h.y.toFixed(2),h.z<1];
   dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}));step(30);return r});
  console.log('podejście',JSON.stringify(R));
  ok(R.landed===null&&R.dist<300,'bohater przy Orionie w kosmosie, bez ściągnięcia na planetę',R);
  ok(R.nearB==='orion','gra sama wykrywa bliskość Oriona (F.nearB bez wymuszania)',R.nearB);
  ok(R.talk==='orion','T otwiera rozmowę z Orionem',R.talk);
  ok(R.head[2]&&Math.abs(R.head[0])<.92&&Math.abs(R.head[1])<.92&&R.hero[2]&&Math.abs(R.hero[0])<.92&&Math.abs(R.hero[1])<.92,'głowa Oriona i bohater w kadrze rozmowy',R);
  ok(errors.length===0,'bez błędów strony ('+errors.length+')');
 }catch(e){console.error(e);fail++}
 await close();console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0);
})();
