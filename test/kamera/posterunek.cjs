'use strict';
// Kamera przy posterunku Dominium (STRUCT): bohater obchodzi posterunek dookoła i przechodzi pod nim.
// Kamera nie może być zasłonięta przez siatkę posterunku (raycast klatka piersiowa <-> kamera, w obie strony),
// bohater w kadrze. Bez __NOREN kamera nie jest renderowana, więc macierze kamery aktualizujemy ręcznie.
const {open}=require('../flota/lib.cjs');
(async()=>{const o=await open(process.argv[2]);let fail=0;
 try{
  const r=await o.p.evaluate(()=>{const {H,S,THREE:T,keys}=G,cam=G.camera,out={};
   const step=(n,hz=60)=>{for(let i=0;i<n;i++){__M.update(1/hz);cam.updateMatrixWorld()}};
   const w=F.life.worlds.find(w=>w.n==='NEMEA'),i=F.life.worlds.indexOf(w);w.sites[0].occupied=true;F.life.travel(i,0);step(225,30);H.inv=1e9;S.hp=100;
   const s=F.structure.outpost;if(!s)return {err:'brak posterunku'};const b=F.landed;out.landed=b?.n;
   const up=s.up,fw=new T.Vector3(0,0,1).applyQuaternion(s.q),rt=new T.Vector3().crossVectors(up,fw).normalize(),c=s.origin;
   const ray=new T.Raycaster(),chest=new T.Vector3(),d=new T.Vector3(),nd=new T.Vector3();let frames=0,occ=0,out_=0,worst=0;
   const check=()=>{chest.copy(H.pos).addScaledVector(H.pos.clone().sub(b.ctr).normalize(),3*Math.pow(S.grow||1,.95));d.copy(cam.position).sub(chest);const L=d.length();d.normalize();
    ray.set(chest,d);ray.far=L;let h=ray.intersectObject(s.mesh,false);ray.set(cam.position,d.clone().negate());ray.far=L;h=h.concat(ray.intersectObject(s.mesh,false));
    frames++;if(h.length){occ++;worst=Math.max(worst,L-Math.min(...h.map(x=>x.distance)))}
    nd.copy(H.pos).project(cam);if(Math.abs(nd.x)>.95||Math.abs(nd.y)>.95||nd.z>1){out_++;(out.bad??=[]).push([frames,+nd.x.toFixed(2),+nd.y.toFixed(2),+cam.position.distanceTo(H.pos).toFixed(1),+(F.cp||0).toFixed(2),F.landed?1:0,+(H.pos.clone().sub(b.ctr).length()-b.R-F.heightAt(b,H.pos.clone().sub(b.ctr).normalize())).toFixed(1)])}};
   // okrąg wokół posterunku (promień 30 j.) oraz przejście pod nim przez środek, kierunek patrzenia: po stycznej / do środka
   const place=(x,z)=>{const n=c.clone().addScaledVector(rt,x).addScaledVector(fw,z).sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(n,F.heightAt(b,n)+3);H.gv.setScalar(0)};
   const face=(x,z)=>{const n=H.pos.clone().sub(b.ctr).normalize(),p=c.clone().addScaledVector(rt,x).addScaledVector(fw,z),v=p.sub(H.pos);v.addScaledVector(n,-v.dot(n));if(v.lengthSq()>1e-6)F.hd.copy(v.normalize())};
   place(0,40);step(60);
   for(let a=0;a<=Math.PI*2;a+=Math.PI/24){const x=Math.sin(a)*30,z=Math.cos(a)*30;face(Math.sin(a+.4)*30,Math.cos(a+.4)*30);keys.KeyW=true;step(8);check()}
   keys.KeyW=false;
   for(const dir of [1,-1]){place(0,40*dir);face(0,-60*dir);step(60);for(let k=0;k<90;k++){face(0,-60*dir);keys.KeyW=true;step(2);check()}keys.KeyW=false}
   return {...out,frames,occ,out:out_,worst:+worst.toFixed(2),standing:s.alive}});
  console.log(JSON.stringify(r));
  const ok=(n,c)=>{console.log((c?'PASS ':'FAIL ')+n);if(!c)fail++};
  ok('posterunek przy NEMEA, bohater wylądował',!r.err&&r.landed==='NEMEA');
  ok('próbek kamery >= 200 ('+r.frames+')',r.frames>=200);
  ok('kamera nie zasłonięta przez posterunek ('+r.occ+' klatek, najgłębiej '+r.worst+')',r.occ===0);
  ok('bohater w kadrze ('+r.out+' klatek poza)',r.out===0);
  ok('bez błędów strony ('+o.errors.length+')',o.errors.length===0);
  console.log(fail?'FAIL '+fail:'PASS');if(fail)process.exitCode=1;
 }finally{await o.close()}})().catch(e=>{console.error(e);process.exitCode=1});
