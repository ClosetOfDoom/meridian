'use strict';
/* GODLIKE/COMBAT: sterowanie dotykowe po zmianach w walce. Przycisk ATAK daje jedno cięcie i nie naciska F (F = parada, przytrzymane = tarcza),
   CELUJ + ATAK strzela Błyskiem w cel pod celownikiem.
   node test/godlike/combat/dotyk.cjs http://127.0.0.1:4181/ */
const {open}=require('../../flota/lib.cjs');let fail=0,n=0;const ok=(m,c,d)=>{n++;if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m+(c?'':'  '+JSON.stringify(d)))};
(async()=>{const o=await open(process.argv[2],{w:960,h:540}),{p,errors}=o;
 try{
  await p.evaluate(()=>{dispatchEvent(new Event('touchstart'));document.body.classList.add('playing');window.KD=[];addEventListener('keydown',e=>KD.push(e.code),true)});
  await p.waitForFunction(()=>document.querySelectorAll('#tc .b').length>6);
  const r=await p.evaluate(()=>{const {S,H,THREE:T}=G,V=(...a)=>new T.Vector3(...a),btn=t=>[...document.querySelectorAll('#tc .b')].find(b=>b.textContent===t),
    press=(t,d)=>btn(t).dispatchEvent(new PointerEvent(d?'pointerdown':'pointerup',{pointerId:7,bubbles:true,cancelable:true}));
   F.landed=null;H.pos.set(-30000,26000,-60000);H.spd=0;H.gv.setScalar(0);H.q.setFromAxisAngle(V(0,1,0),Math.PI);step(60);
   const e=F.fleet.all().find(x=>x.type==='transport'&&x.m.visible&&F.fleet.available(x)&&!x.free);F.fleet.ensure(e);const pin=d=>{e.m.position.copy(H.pos).addScaledVector(G.fwd,d);S.hp=100;H.inv=9;H.spd=0;H.gv.setScalar(0)};
   const up=F.fleet.update;let D=0;F.fleet.update=function(...a){const r=up.apply(this,a);if(D)pin(D);return r};const R={};
   F.W.wpn=2;F.W.cd=0;D=F.fleet.rad(e)+30;const h0=F.W.hits||0,l0=F.damage.left(e),c0=F.style.st.count.parry,k0=KD.length;press('ATAK',true);step(4);press('ATAK',false);step(50);
   R.cut={hits:(F.W.hits||0)-h0,dmg:+(l0-F.damage.left(e)).toFixed(3),keys:KD.slice(k0),parry:F.style.st.parry>0||F.style.st.count.parry-c0};
   F.W.wpn=0;F.W.cd=0;D=600;press('CELUJ',true);step(30);const l1=F.damage.left(e);window.__CAM=c=>{c.lookAt(e.m.position);c.updateMatrixWorld(true)};press('ATAK',true);step(60);press('ATAK',false);step(20);R.shot={dmg:+(l1-F.damage.left(e)).toFixed(3),kind:G.lock.kind};press('CELUJ',false);step(2);R.aimOff=S.aim===false;F.fleet.update=up;return R});
  ok('ATAK: jedno cięcie za 2 punkty, bez klawisza F i bez parady',r.cut.hits===1&&Math.abs(r.cut.dmg-2)<.01&&!r.cut.keys.includes('KeyF')&&!r.cut.parry,r);
  ok('CELUJ + ATAK: Błysk rani cel pod celownikiem',r.shot.dmg>=2.4&&r.shot.kind==='ship',r);
  ok('puszczenie CELUJ kończy celowanie',r.aimOff,r);ok('bez błędów strony',errors.length===0,errors);
 }finally{await o.close()}
 console.log(fail?'FAILED '+fail+' / '+n:'ALL PASS '+n);process.exit(fail||!n?1:0)})().catch(e=>{console.error(e);process.exit(1)});
