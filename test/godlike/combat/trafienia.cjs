'use strict';
/* GODLIKE/COMBAT: ile zwykłych trafień zabija cel, dla każdej pary broń × typ. Atak wyłącznie wejściem gracza (LPM / PPM+LPM),
   bohater jest przestawiany względem celu przed każdą klatką, celu nikt nie przypina i nie rani.
   node test/godlike/combat/trafienia.cjs http://127.0.0.1:4181/ [60]
   TABLE=<plik.json> zapisuje tabelę; NOASSERT=1 tylko mierzy (pomiar bazowy na starej wersji); ONLY=fighter,raid ogranicza cele. */
process.env.MERIDIAN_RNG||='20261';
const fs=require('node:fs');const {open}=require('../../flota/lib.cjs');
const hz=+(process.argv[3]||60),ONLY=(process.env.ONLY||'').split(',').filter(Boolean);
let fail=0,n=0;const ok=(m,c,d)=>{n++;if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m+(c?'':'  '+JSON.stringify(d)))};
// widełki ze zlecenia §2 (zwykłe trafienia do zabicia); miecz trafia mocniej niż pocisk, więc klasa celu wyznacza przedział dla obu
// miecz trafia ok. 1,7–2,9 razy mocniej niż Błysk (combo 2/2/3 i Rezonans do ×1,75), dlatego dla klas ciężkich ma własny dolny próg
const RANGE={zwierze:[1,3],drapieznik:[3,6],raid:[3,8],plaszczka:[3,6],fighter:[4,8],cutter:[4,8],wreck:[4,8],transport:[7,15],miner:[7,15],bestia:[7,15],freighter:[10,25],stacja:[10,25],mother:[14,40]};
const TARGETS=Object.keys(RANGE),WEAPONS=['miecz','blysk','luk'];
(async()=>{const o=await open(process.argv[2],{w:960,h:540}),{p,errors}=o,T={};
 try{
  await p.evaluate(hz=>{const {S,H,THREE:T}=G,V=(...a)=>new T.Vector3(...a),W=F.W;
   const K=window.K={hz,cam:null};window.__CAM=(c,H)=>{if(K.cam)K.cam(c,H)};
   K.dur=o=>F.damage?.left?F.damage.left(o):(o.hp??(o.m&&o.type?F.fleet.maxHp(o):0));
   K.dead=(k,o)=>k==='ship'?(o.dying>0||o.dead>0||!o.m.visible):k==='beast'?o.state==='dead':k==='solid'?o.dead>0:o.hp<=0;
   K.pos=(k,o)=>k==='ship'?o.m.position:k==='beast'?o.pos:k==='solid'?o.parts[0].c:o.world;
   K.rad=(k,o)=>k==='ship'?F.fleet.rad(o):k==='beast'?o.L*.3:k==='solid'?o.parts[0].radius:4;
   const dir=V(0,0,-1),up=V(0,1,0),m=new T.Matrix4(),tp=V();
   K.look=d=>H.q.setFromRotationMatrix(m.lookAt(V(),d.clone().negate(),up));
   // ustawienie bohatera względem celu: dist od środka celu, kamera za plecami patrzy w cel
   K.place=(k,o,dist)=>{tp.copy(K.pos(k,o));S.hp=100;H.inv=9;H.spd=0;H.boost=0;H.gv.setScalar(0);
    if(F.landed){up.copy(tp).sub(F.landed.ctr).normalize();dir.set(1,0,0).projectOnPlane(up).normalize();H.pos.copy(tp).addScaledVector(dir,-dist);
      dir.copy(tp).sub(H.pos).projectOnPlane(up).normalize();F.hd?.copy(dir)}
    else{ // od strony otwartej przestrzeni: bohater między celem a najbliższą planetą nie stoi
      if(K.dirFor!==o){K.dirFor=o;let bs=-1e9;for(let i=0;i<24;i++){const a=i*2.4,y=.7*Math.sin(i*1.7),c=V(Math.cos(a)*Math.sqrt(1-y*y),y,Math.sin(a)*Math.sqrt(1-y*y)),h=tp.clone().addScaledVector(c,-dist);let s=1e9;for(const q of F.planets)s=Math.min(s,q.ctr.distanceTo(h)-q.R*1.3);for(const e of F.fleet.all())if(e!==o&&e.m.visible)s=Math.min(s,e.m.position.distanceTo(h)-F.fleet.rad(e));s=Math.min(s,5e3);if(o.m&&k==='ship'&&c.dot(V(0,0,1).applyQuaternion(o.m.quaternion))>.6)s-=1e4; /* od rufy = słaby punkt, osobny test */if(s>bs){bs=s;K.dir=c}}}
      dir.copy(K.dir);up.set(0,1,0).addScaledVector(dir,-dir.y).normalize();H.pos.copy(tp).addScaledVector(dir,-dist)}
    K.look(dir);
    K.cam=c=>{c.position.copy(H.pos).addScaledVector(dir,-24).addScaledVector(up,F.landed?9:4);c.up.copy(up);c.lookAt(K.pos(k,o));c.updateMatrixWorld(true)}};
   K.run=(k,o,w,max=60)=>{
    W.wpn=w==='blysk'?0:w==='luk'?1:2;W.cd=0;F.duel.cancel();S.lmb=S.lmbDown=S.lmbUp=false;S.aim=w!=='miecz';F.slOn=false;S.keysQ=0;
    const r=K.rad(k,o),near=k==='ship'||k==='solid'?r+34:k==='beast'?r+20:10,far=k==='mob'||k==='manta'?45:r+260,dist=w==='miecz'?near:far;
    const tick=()=>{if(!K.dead(k,o)){if(k==='manta'&&w==='miecz'){const l=H.pos.clone().addScaledVector(dir,8).applyMatrix4(F.life.zone.frame.clone().invert());o.m.position.copy(l);o.world.copy(l).applyMatrix4(F.life.zone.frame);o.mode='circle';o.cool=9;o.t=0}K.place(k,o,dist)}F.sl=0;__M.update(1/hz)};
    for(let i=0;i<hz*.5;i++)tick();
    let hits=0,shots=0,last=K.dur(o),t=0;const max0=last,hold=w==='blysk';
    if(hold){S.lmbDown=S.lmb=true}
    const lim=hz*90;let press=0,idle=0;
    for(let i=0;i<lim&&!K.dead(k,o)&&hits<max;i++){
     if(!hold){if(press===0&&W.cd<=0){S.lmbDown=S.lmb=true;press=1;shots++;idle=0}else if(press===1&&++idle>=3){S.lmb=false;S.lmbUp=true;press=2;idle=0}else if(press===2&&++idle>=hz*(w==='luk'?1.1:.55)){press=0}}
     tick();t+=1/hz;const d=K.dur(o);if(d<last-1e-6)hits++;else if(K.dead(k,o)&&d>=last)hits++;last=d}
    if(K.dead(k,o)&&hits===0)hits=1;
    S.lmb=S.lmbDown=false;S.lmbUp=true;const dead=K.dead(k,o),nm=K.dead(k,o);for(let i=0;i<hz*.5;i++)__M.update(1/hz);S.aim=false;S.lmbUp=false;
    return {hits,shots,t:+t.toFixed(2),dead,max:+max0.toFixed(2),left:+K.dur(o).toFixed(2)}};
   K.space=()=>{F.landed=null;H.pos.set(-30000,26000,-60000);H.gv.setScalar(0);H.spd=0;K.cam=null;for(let i=0;i<30;i++)__M.update(1/60)};
   K.ship=ty=>{const all=F.fleet.all().filter(e=>e.type===ty&&e.m&&!(e.dead>0)&&!(e.dying>0)&&!e.free&&!e.suck&&!K.used.has(e));// jednostki, których tor liczy się od położenia bohatera (przeloty w kadrze), uciekałyby od przestawianego co klatkę bohatera: pomijamy je
    const free=e=>{const q=e.m.position.clone(),h=H.pos.clone();H.pos.x+=900;__M.update(1/60);H.pos.copy(h);const d=e.m.position.distanceTo(q);__M.update(1/60);return d<60};
    let e=all.find(e=>e.m.visible&&free(e))||all.find(e=>!e.m.visible)||all[0];if(!e)return null;
    if(!e.m.visible){H.pos.copy(e.m.position).add(V(0,0,900));for(let i=0;i<20;i++)__M.update(1/60)}K.used.add(e);F.fleet.ensure(e);e.hp=undefined;e.stg=0;F.damage?.reset?.(e);return e};
   K.used=new Set();
   K.land=i=>{K.cam=null;F.landed=null;F.life.travel(i);step(300,30);F.life.hour(12);step(10,60);return !!F.landed};
  },hz);
  for(const id of TARGETS){if(ONLY.length&&!ONLY.includes(id))continue;T[id]={};
   for(const w of WEAPONS){
    const r=await p.evaluate(([id,w])=>{const Z=()=>F.life.zone;
     try{
     if(['zwierze','drapieznik','raid','plaszczka'].includes(id)){
      if(!F.landed||K.world!==id){if(!K.land(id==='plaszczka'?0:0))return {err:'lądowanie'};K.world=id}
      let k='mob',t=null;const L=o=>o.world&&o.hp>0&&!K.used.has(o);
      if(id==='plaszczka'){k='manta';t=Z().sky.actors.find(o=>o.hostile&&L(o))}
      else if(id==='raid'){t=Z().people.find(o=>o.raid&&L(o));if(!t){for(let j=0;j<4&&!t;j++){const c=Z().people[0];if(!Z().site||!c?.world){K.land(0)}
         Z().site.safe=false;G.H.pos.copy(Z().people[0].world);G.H.pos.addScaledVector(G.H.pos.clone().sub(F.landed.ctr).normalize(),.1);step(3,60);Z().defend();step(6,60);t=Z().people.find(o=>o.raid&&L(o))}}}
      else t=Z().people.find(o=>!o.person&&!o.raid&&!!o.hostile===(id==='drapieznik')&&L(o));
      if(!t){K.land(id==='drapieznik'?1:2);t=k==='manta'?Z().sky.actors.find(o=>o.hostile&&L(o)):Z().people.find(o=>!o.person&&!o.raid&&!!o.hostile===(id==='drapieznik')&&L(o))}
      if(!t)return {err:'brak celu'};K.used.add(t);t.hp=t.raid||k==='manta'?4:3;return K.run(k,t,w)}
     K.space();
     if(id==='bestia'){const be=F.beasts.find(b=>!b.encounter&&!b.boss);if(!be)return {err:'brak bestii'};be.hp=be.max;F.damage?.reset?.(be);be.dead=0;be.state='circle';be.t=0;be.sc=1;be.rest=99;be.trust=0;be.angry=true;be.g.visible=true;G.H.pos.copy(be.bh.ctr).add(new G.THREE.Vector3(0,0,be.bh.Rs*5));step(20,60);be.hp=be.max;return K.run('beast',be,w)}
     if(id==='stacja'){const s=F.solids.objects.filter(o=>!o.dead&&o.m.visible&&o.max>=8).sort((a,b)=>b.max-a.max)[0];if(!s)return {err:'brak'};s.hp=s.max;return K.run('solid',s,w)}
     const e=K.ship(id)||(()=>{const x=F.fleet.all().find(e=>e.type===id);if(!x)return null;x.dying=0;x.dead=0;F.fleet.respawn(x);K.used.delete(x);return K.ship(id)})();if(!e)return {err:'brak statku'};return K.run('ship',e,w)}catch(e){return {err:String(e.stack).slice(0,400)}}
    },[id,w]);
    T[id][w]=r;console.log(id.padEnd(11),w.padEnd(6),JSON.stringify(r));
    if(!process.env.NOASSERT){const [a,b]=RANGE[id];ok(`${id} × ${w}: ${r.hits} trafień (widełki ${a}–${b})`,r.dead&&r.hits>=a&&r.hits<=b,r)}
   }}
  ok('bez błędów strony',errors.length===0,errors);
 }finally{await o.close()}
 if(process.env.TABLE)fs.writeFileSync(process.env.TABLE,JSON.stringify(T,null,1));
 console.log(fail?'FAILED '+fail+' / '+n:'ALL PASS '+n);process.exit(fail||!n?1:0)})().catch(e=>{console.error(e);process.exit(1)});
