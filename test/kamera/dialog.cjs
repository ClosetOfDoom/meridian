'use strict';
/* Kamera dialogowa: przy rozmowie kamera kadruje rozmówcę i bohatera, po rozmowie wraca za bohatera.
   A) Orion (olbrzym, kosmos): ujęcie zza ramienia – głowa Oriona i bohater w kadrze.
   B) postać wirtualna przy wodzu osady NEMEA (dialog fabularny): ujęcie z boku – wódz i bohater w kadrze.
   node test/kamera/dialog.cjs http://127.0.0.1:4173/ */
const {open}=require('../flota/lib.cjs');
(async()=>{
 const {p,errors,close}=await open(process.argv[2]);let fail=0;
 const ok=(c,m,x)=>{console.log((c?'PASS ':'FAIL ')+m+(x!==undefined?' '+JSON.stringify(x):''));if(!c)fail++};
 try{
  await p.evaluate(()=>{
   window.__ndc=v=>{const c=G.camera;c.updateMatrixWorld();const q=v.clone().project(c);return [+q.x.toFixed(2),+q.y.toFixed(2),+q.z.toFixed(4)]};
   window.__in=q=>q[2]<1&&Math.abs(q[0])<.92&&Math.abs(q[1])<.92;
  });
  // A) Orion
  const A=await p.evaluate(()=>{const {H,S,THREE:T,camera}=G;const o=F.beings.find(b=>b.d.id==='orion');o.g.updateMatrixWorld(true);
   const op=o.g.getWorldPosition(new T.Vector3()),up=new T.Vector3(0,1,0).applyQuaternion(o.g.quaternion);
   const pos=op.clone().add(new T.Vector3(0,o.d.h*.35,o.d.h*1.5).applyQuaternion(o.g.quaternion));
   F.restorePos({layout:F.LAYOUT,abs:pos.toArray()});S.hover=true;H.spd=0;step(30);H.inv=1e9;
   const head=()=>op.clone().addScaledVector(up,o.d.h*.55);
   const before={hero:__ndc(H.pos),orion:__ndc(head())};
   F.nearB=o;dispatchEvent(new KeyboardEvent('keydown',{code:'KeyT'}));step(120);
   const during={talk:F.talk?.d?.id,k:+F.talkCamK().toFixed(3),hero:__ndc(H.pos),orion:__ndc(head())};
   dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}));step(120);
   const after={talk:F.talk?.d?.id||null,k:+F.talkCamK().toFixed(3),hero:__ndc(H.pos),dist:+camera.position.distanceTo(H.pos).toFixed(1)};
   return {before,during,after}});
  console.log('A',JSON.stringify(A));
  ok(A.during.talk==='orion','A: rozmowa z Orionem otwarta',A.during.talk);
  ok(A.during.k>.95,'A: kamera dialogowa w pełni włączona',A.during.k);
  ok(__inside(A.during.orion),'A: głowa Oriona w kadrze podczas rozmowy',A.during.orion);
  ok(__inside(A.during.hero),'A: bohater w kadrze podczas rozmowy',A.during.hero);
  console.log('   info: przed rozmową głowa Oriona w kadrze gry: '+__inside(A.before.orion));
  ok(A.after.talk===null&&A.after.k<.05,'A: po zamknięciu kamera wraca',A.after);
  ok(__inside(A.after.hero),'A: po rozmowie bohater w kadrze',A.after.hero);
  // B) dialog fabularny przy wodzu NEMEI
  const B=await p.evaluate(()=>{const {H,S,keys,camera}=G;const i=F.life.worlds.findIndex(w=>w.n==='NEMEA');F.life.travel(i,0);step(225,30);F.life.hour(12);step(10,60);S.hp=100;H.inv=1e9;
   const b=F.landed,z=F.life.zone,ch=z.people[0];if(!b||!ch?.world)return {err:'brak wodza'};
   // podejście pod wodza (prawdziwy marsz nie jest celem testu): pozycja 6 j. od wodza
   const n=ch.world.clone().sub(b.ctr).normalize(),t=new G.THREE.Vector3().crossVectors(n,new G.THREE.Vector3(0,1,0)).normalize();
   const d=ch.world.clone().addScaledVector(t,6).sub(b.ctr).normalize();
   F.restorePos({pl:b.n,rel:d.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+4);H.gv.setScalar(0);
   for(let k=0;k<150&&F.landed!==b;k++)__M.update(1/60);step(30);
   const near=ch.world.distanceTo(H.pos);
   F.storyDialog({who:'qa_kamera',name:'Wódz',title:'QA',node:'start',tree:{start:{t:'Test kamery.',o:[['Dobrze','']]}}});step(120);
   const chief=ch.world.clone().addScaledVector(n,2.6);
   const during={talk:F.talk?.d?.id,k:+F.talkCamK().toFixed(3),hero:__ndc(H.pos),chief:__ndc(chief),near:+near.toFixed(1)};
   dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}));step(120);
   return {during,after:{talk:F.talk?.d?.id||null,k:+F.talkCamK().toFixed(3),hero:__ndc(H.pos)}}});
  console.log('B',JSON.stringify(B));
  if(B.err)ok(false,'B: '+B.err);else{
   ok(B.during.near<19,'B: bohater przy wodzu',B.during.near);
   ok(B.during.talk==='qa_kamera'&&B.during.k>.95,'B: dialog fabularny i kamera dialogowa',B.during);
   ok(__inside(B.during.chief)&&__inside(B.during.hero),'B: wódz i bohater razem w kadrze',B.during);
   ok(B.after.talk===null&&B.after.k<.05&&__inside(B.after.hero),'B: po rozmowie kamera wraca za bohatera',B.after)}
  ok(errors.length===0,'bez błędów strony ('+errors.length+')');
 }catch(e){console.error(e);fail++}
 await close();console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0);
})();
function __inside(q){return !!q&&q[2]<1&&Math.abs(q[0])<.92&&Math.abs(q[1])<.92}
