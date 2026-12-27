'use strict';
/* Wrażenia kamery (motion/camera.js): baza naziemna 23,5/7,6, zryw oddala i wraca, przechył z zakrętem i powrót do poziomu,
   wstrząs i „Efekty ruchu" na 0 wyłączają poprawki, celowanie bez przechyłu, bohater zawsze w kadrze. 30/60/120 Hz.
   node test/kamera/odczucia.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const s=await open(process.argv[2],{w:1280,h:720}),p=s.p;
 // liczby 23,5/7,6 i 18,9/7 opisują kadr z ead6ed9 = ustawienie „dawna”; nowe ustawienia sprawdza test/kamera/ustawienia.cjs
 await p.evaluate(()=>import('./motion/camera-view.js').then(m=>{m.view.set('dawna',false);for(let i=0;i<240;i++)__M.update(1/60)}));
 for(const hz of (process.env.HZ||"30,60,120").split(",").map(Number)){
  const R=await p.evaluate(hz=>{const T=G.THREE,{H,S,camera:c,keys}=G,v=new T.Vector3(),r={},st=()=>__MS.camFeel.state;let worst=0;
   const run=(t,fn)=>{for(let i=0;i<Math.round(t*hz);i++){fn?.();__M.update(1/hz);c.updateMatrixWorld();v.copy(H.pos).project(c);worst=Math.max(worst,v.z<1?Math.max(Math.abs(v.x),Math.abs(v.y)):9)}};
   const rel=()=>{v.copy(c.position).sub(H.pos);return [+(-v.dot(G.fwd)).toFixed(2),+v.dot(G.up).toFixed(2)]};
   const roll=()=>{const rt=new T.Vector3(1,0,0).applyQuaternion(c.quaternion);return +(Math.asin(rt.dot(G.up))*57.3).toFixed(2)};
   S.shake=0;G.gfx.setPreset('high',false);F.vol.k=1;const b=F.planets.find(x=>x.n==='LODOWA'),space=()=>{F.landed=null;F.restorePos({layout:F.LAYOUT,abs:b.ctr.clone().add(new T.Vector3(0,b.R*5,0)).toArray()});S.hover=false;H.spd=0;for(const k in keys)keys[k]=false};
   // lot: przelot -> zryw -> stały boost
   space();run(4);r.cruise=rel()[0];keys.KeyW=keys.ShiftLeft=true;r.surge=0;run(1.2,()=>{r.surge=Math.max(r.surge,st().surge)});run(8.5);r.boost=rel()[0];r.after=+st().surge.toFixed(3);keys.KeyW=keys.ShiftLeft=false;run(1.5);
   // zakręt i powrót
   keys.KeyA=true;run(1.2);r.left=roll();r.bankL=+H.bank.toFixed(2);keys.KeyA=false;run(2.5);r.level=roll();keys.KeyD=true;run(1.2);r.right=roll();keys.KeyD=false;run(1);
   // efekty ruchu 0
   G.gfx.set('motion',0);keys.KeyA=true;run(1.2);r.off=roll();r.offRoll=G.gfx.motion*st().roll;r.offSurge=__MS.camFeel.arm(0,true).dist;keys.KeyA=false;G.gfx.setPreset('high',false);
   // wstrząs
   const jit=(k,on=1)=>{F.vol.k=k;S.hover=true;H.spd=0;S.shake=0;run(1.5);const a=c.position.clone(),h=H.pos.clone();S.shake=on;run(1/hz*2);const m=c.position.clone().sub(a).sub(H.pos.clone().sub(h)).length();S.shake=0;return +m.toFixed(2)};
   const still=jit(1,0);r.j0=+Math.abs(jit(0)-still).toFixed(2);r.j1=Math.max(jit(1),jit(1),jit(1));F.vol.k=1;r.air=+worst.toFixed(2);worst=0;
   // ziemia: spoczynek 23,5/7,6 (planeta bez przeciwników w pobliżu), bieg
   F.restorePos({pl:b.n,rel:[0,1.02,0],landed:true,h:1});H.pos.copy(b.ctr).add(new T.Vector3(0,b.R*(1+F.tH(b,new T.Vector3(0,1,0),true))+4,0));H.gv.setScalar(0);H.spd=0;S.hover=false;for(let i=0;i<hz*4&&F.landed!==b;i++)__M.update(1/hz);run(3);
   F.cp=0;r.fightRel=rel();r.push=+(F.camRig?.st.push||0).toFixed(2);r.foe=+st().fight.toFixed(2);const foes=(F.life?.zone?.people||[]).filter(o=>o.hostile);foes.forEach(o=>o.hostile=false);run(5);/* spokój: bez wrogów w pobliżu */r.landed=F.landed?.n;r.fight=+st().fight.toFixed(2);r.arm={...__MS.camFeel.arm(0,false)};r.ground=rel();worst=0;keys.KeyW=keys.ShiftLeft=true;run(2.5);r.run=+st().run.toFixed(2);r.fov=+c.fov.toFixed(1);keys.KeyW=keys.ShiftLeft=false;run(3);r.back=+st().run.toFixed(2);r.gnd=+worst.toFixed(2);
   return r},hz);
  ok(hz+' Hz: zryw przy dopalaczu i powrót do stałego kadru',R.surge>.4&&R.after<.05&&R.boost<R.cruise*.75,{cruise:R.cruise,surge:+R.surge.toFixed(2),boost:R.boost,po:R.after});
  ok(hz+' Hz: dodatkowy przechył 2–6° w stronę zakrętu, symetryczny, i powrót do poziomu',R.left-R.off>2&&R.left-R.off<6&&Math.abs(R.left+R.right)<1&&Math.abs(R.level)<.6,{L:R.left,R:R.right,bezEfektow:R.off,poziom:R.level,bank:R.bankL});
  ok(hz+' Hz: Efekty ruchu 0 = bez przechyłu i zrywu; Wstrząsy 0 = bez drgań',R.offRoll===0&&Math.abs(R.offSurge)<1e-6&&R.j0<.05&&R.j1>.3,{roll:R.offRoll,dist:R.offSurge,k0:R.j0,k1:R.j1});
  ok(hz+' Hz: na ziemi w spoczynku 23,5/7,6, przy wrogu bliżej 18,9/7, w biegu szerzej i powrót',R.landed==='LODOWA'&&R.fight<.01&&(R.foe<.9||Math.abs(R.fightRel[0]-18.9)<.4+R.push /* odsunięcie obiektywu od pnia (motion/camera-rig.js) */&&Math.abs(R.fightRel[1]-7)<.3)&&Math.abs(R.arm.dist)<.05&&Math.abs(R.arm.hgt)<.05&&Math.abs(R.ground[0]-23.5)<.1&&Math.abs(R.ground[1]-7.6)<.1&&R.run>.8&&R.fov>68&&R.back<.05,{rel:R.ground,wrog:R.foe,zWrogiem:R.fightRel,pien:R.push,dist:+R.arm.dist.toFixed(3),run:R.run,fov:R.fov,back:R.back});
  ok(hz+' Hz: bohater w kadrze przez cały przebieg',R.air<.85&&R.gnd<.95,{lot:R.air,ziemia:R.gnd})}
 ok('0 błędów strony',!s.errors.length,s.errors.slice(0,3));await s.close();
 const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error(e);process.exit(1)});
