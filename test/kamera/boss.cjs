'use strict';
/* Kamera walki z Lewiatanem: łagodny obrót kamery w stronę głowy bossa, bohater zawsze w kadrze.
   Dwa przebiegi qaFight(2) po 10 s (ta sama logika spotkania, bez losowości): z kamerą bossa i z window.__NOBOSSCAM.
   Wymaga: głowa w kadrze w wyraźnie większej części klatek, bohater w kadrze w 100% klatek z kamerą bossa.
   node test/kamera/boss.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
(async()=>{
 let fail=0;const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?' '+JSON.stringify(x):''));if(!c)fail++};
 const run=async off=>{const {p,errors,close}=await open(process.argv[2]);
  await p.waitForFunction(()=>window.F?.leviathan,null,{timeout:120000});
  let r=null;for(let i=0;i<60&&!r;i++){r=await p.evaluate(off=>{window.__NOBOSSCAM=off;G.S.hp=100;G.H.inv=1e9;const e=F.leviathan.qaFight(2);if(!e){step(30);return null}
   const {camera,H}=G;let n=0,head=0,hero=0,maxK=0;const v=new G.THREE.Vector3();
   for(let f=0;f<600&&F.boss;f++){__M.update(1/60);H.inv=1e9;camera.updateMatrixWorld();n++;maxK=Math.max(maxK,F.bossCamK());
    v.copy(F.boss.pos).project(camera);if(v.z<1&&Math.abs(v.x)<1&&Math.abs(v.y)<1)head++;
    v.copy(H.pos).project(camera);if(v.z<1&&Math.abs(v.x)<=.8&&Math.abs(v.y)<=.8)hero++}
   return {n,head,hero,maxK:+maxK.toFixed(3)}},off)}
  await close();return {r,errors:errors.length}};
 try{
  const A=await run(false),B=await run(true);
  console.log('z kamerą bossa',JSON.stringify(A),' bez',JSON.stringify(B));
  ok(A.r&&B.r&&A.r.n>=500,'walka trwała w obu przebiegach',[A.r?.n,B.r?.n]);
  ok(A.r.maxK>.95&&B.r.maxK===0,'kamera bossa włączona / wyłączona przełącznikiem',[A.r.maxK,B.r.maxK]);
  ok(A.r.hero===A.r.n,'bohater w kadrze w każdej klatce z kamerą bossa',A.r);
  ok(A.r.head/A.r.n>=B.r.head/B.r.n+.2,'głowa Lewiatana w kadrze częściej o >=20 pp',{z:+(A.r.head/A.r.n).toFixed(2),bez:+(B.r.head/B.r.n).toFixed(2)});
  ok(A.errors===0&&B.errors===0,'bez błędów strony');
 }catch(e){console.error(e);fail++}
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0);
})();
