'use strict';
/* RING: rozmowa. 9 strażników zaczepionych w przelocie (dryf, obrót, kadr, wyjście), strażnik osady na planecie, konwój w ruchu,
   przerwania (cios, teleport, zniknięcie rozmówcy, śmierć, pauza) bez blokady sterowania.
   node test/godlike/ring/rozmowa.cjs http://127.0.0.1:4173/ */
const {open}=require('../../chronicle/gracz.cjs');
(async()=>{
 const {p,errors,close}=await open(process.argv[2]);let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
 const R=await p.evaluate(()=>{const {H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a),out={npc:[],br:{}},cam=G.camera,ray=new T.Raycaster();
  const ndc=v=>{cam.updateMatrixWorld();return v.clone().project(cam)};
  const go=(o,spd)=>{const pos=o.g.position.clone().add(V(50,o.d.h*.4,Math.max(110,o.d.h*1.2)).applyQuaternion(o.g.quaternion));F.landed=null;H.pos.copy(pos);H.gv.set(0,0,0);S.hover=!spd;H.spd=spd;H.q.setFromUnitVectors(V(0,0,1),o.g.position.clone().sub(pos).normalize());F.nearB=null;B.step(2);H.spd=spd;if(!F.talk)B.key('KeyT');B.step(1)};
  const inside=()=>{let n=0;for(const b of F.planets)if(!b.absT&&cam.position.distanceTo(b.ctr)<b.R*.99)n++;return n};
  const free=()=>{const a=H.pos.clone();S.hover=false;H.spd=0;B.step(60);return !F.talk&&!F.hover.holding&&H.pos.distanceTo(a)>20};
  for(const o of F.beings){go(o,130);const r={id:o.d.id,talk:F.talk?.d.id};const p0=H.pos.clone(),w=F.hover.held('talk'),o0=w.off.clone();B.step(45);r.appr=w.off.distanceTo(o0);r.stop=H.pos.distanceTo(p0);/* appr: celowy dojazd do pasma rozmowy (np. gdy statek zepchnął bohatera tuż przed T); hamowanie to reszta */const p1=H.pos.clone();let mx=0,out1=0,frames=0,clip=0;const q=V(),lp=cam.position.clone(),lq=V();let jump=0;
   // dobicie do pasma odległości jest celowe: dryf liczymy względem punktu, który trzyma F.hover
   const step=()=>{lp.copy(cam.position);const hp=H.pos.clone();B.step(1);jump=Math.max(jump,cam.position.distanceTo(lp)-H.pos.distanceTo(hp));frames++;mx=Math.max(mx,H.pos.distanceTo(hp));const h=ndc(H.pos.clone().addScaledVector(G.up,4.6)),f=ndc(F.stage.face);if(!(h.z<1&&Math.abs(h.x)<1.02&&Math.abs(h.y)<1.02)&&!(f.z<1&&Math.abs(f.x)<1&&Math.abs(f.y)<1))out1++;
    const a=H.pos.clone().addScaledVector(G.up,5),d=cam.position.clone().sub(a),L=d.length();ray.set(a,d.normalize());ray.far=L;ray.near=.1;const ms=[];o.g.traverseVisible(m=>{if(m.isMesh&&!m.isSkinnedMesh&&!m.material.transparent)ms.push(m)});if(frames%10===0&&ray.intersectObjects(ms,false).length)clip++;if(inside())clip++};
   for(let i=0;i<60;i++)step();
   const dir=V().subVectors(o.g.position,H.pos).projectOnPlane(G.up).normalize();r.face=dir.dot(G.fwd.clone().projectOnPlane(G.up).normalize());
   B.key('Space');for(let i=0;i<30;i++)step();const tx=document.querySelector('#dlg .tx').getBoundingClientRect();r.sub=tx.height>0&&tx.bottom<=innerHeight&&tx.top>=0;
   B.key('Digit1');for(let i=0;i<90;i++)step();r.mx=mx;r.off=out1/frames;r.clip=clip;r.jump=jump;const e=H.pos.clone();B.step(30);r.late=H.pos.distanceTo(e);
   for(let i=0;i<6&&F.talk;i++)B.key('Escape');B.step(2);r.end=!F.talk;r.free=free();out.npc.push(r)}
  const o=F.beings[0],reset=()=>{for(let i=0;i<4&&F.talk;i++)B.key('Escape');B.step(5)};
  H.inv=0;go(o,0);{const inv=H.inv;out.br.t0=!!F.talk}
  // cios: przerywa rozmowę
  H.inv=0;G.hurt(5,H.pos.clone().addScaledVector(G.fwd,50),{kind:'body'});out.br.hit=!F.talk;B.step(3);out.br.hitFree=free();S.hp=100;
  go(o,0);out.br.t1=!!F.talk;H.pos.x+=4000;B.step(3);out.br.tele=!F.talk&&free();
  go(o,0);out.br.t2=!!F.talk;const par=o.g.parent,g=o.g;const wp=g.getWorldPosition;g.getWorldPosition=t=>t.set(NaN,NaN,NaN);B.step(40);g.getWorldPosition=wp;out.br.gone=!F.talk;out.br.dbg=[H.pos.x,H.q.x,G.camera.position.x,H.spd,F.landed?.n,S.over,S.hover,F.hover.holding,F.dBH|0];B.step(2);out.br.goneFree=free();
  go(o,0);out.br.t3=!!F.talk;S.over=true;B.step(3);out.br.dead=!F.talk;S.over=false;S.hp=100;F.respawn();B.step(10);out.br.deadFree=free();
  go(o,0);B.step(30);B.key('KeyP');const pa=H.pos.clone(),was=!!window.__PAUSE;B.step(30);out.br.pause={was,talk:!!F.talk,d:H.pos.distanceTo(pa)};reset();out.br.pauseFree=free();
  // statek przelatujący dokładnie przez bohatera: w rozmowie ani zaraz po niej nie spycha go z miejsca; poza rozmową kolizja działa
  // statki omijają sanktuaria (godlike/orion/kolizje), dlatego tu wypychanie z obrysu jest wyłączone
  {const ex=F.sanct.expel;F.sanct.expel=()=>false;go(o,0);B.step(240);const m=new T.Group();m.scale.setScalar(60);m.position.copy(H.pos).add(V(0,6000,0));G.scene.add(m);const e=F.fleet.register(m,500,{type:'freighter',hpExplicit:true,rad:60,root:true,home:false,respawn:1e12});out.br.ship={found:!!e};if(e){const a=H.pos.clone(),s=V(1,0,0).applyQuaternion(o.g.quaternion),fly=(x,n)=>{let m=0;for(let i=0;i<n;i++){e.m.position.copy(a).addScaledVector(s,x+i*4);B.step(1);m=Math.max(m,H.pos.distanceTo(a))}return m};
   const r=e.m.scale.x;out.br.ship.talk=fly(-r-60,Math.ceil((r+60)/4));out.br.ship.still=!!F.talk;const c=H.pos.clone();reset();e.m.position.copy(H.pos).addScaledVector(s,2);B.step(1);out.br.ship.after=H.pos.distanceTo(c);
   e.m.position.copy(H.pos).addScaledVector(s,r*3);B.step(3);a.copy(H.pos);out.br.ship.solid=fly(-r-60,Math.ceil((r+60)/4));e.m.position.addScaledVector(s,6000);e.dead=1e9;e.m.visible=false}reset();F.sanct.expel=ex}
  out.save=typeof F.save==='function';
  return out});
 const R2=await p.evaluate(()=>{const {H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a),o={};
  // strażnik osady
  B.travel('ZIELONA',0);const ch=F.life.zone?.people?.[0];if(ch?.world){const d=ch.world.clone().sub(F.landed.ctr).normalize(),t=V(0,1,0).projectOnPlane(d).normalize();H.pos.copy(ch.world).addScaledVector(t,12);B.step(3);B.key('KeyT');o.talk=!!F.talk;const p0=H.pos.clone();B.step(60);o.drift=H.pos.distanceTo(p0);o.face=V().subVectors(F.stage.face,H.pos).projectOnPlane(G.up).normalize().dot(F.hd);
   const dc=V().copy(G.camera.position).sub(F.landed.ctr);o.camAlt=dc.length()-F.heightAt(F.landed,dc.clone().normalize());o.gest=F.stage.gesture;B.key('Escape');B.step(2);const a=H.pos.clone();B.down('KeyW');B.step(30);B.up('KeyW');o.walk=!F.talk&&H.pos.distanceTo(a)>5}
  // rozmówca w ruchu: najszybszy z konwojów (postój nic by nie sprawdzał). Statki ruszają się w klatce po bohaterze, więc względem położenia,
  // które bohater widział, poślizg ma być zerowy, a względem bieżącego najwyżej jedna klatka ruchu statku
  const cs=(F.eco?.convoys||[]).filter(c=>c.units?.length),at0=cs.map(c=>c.units[0].m.position.clone());if(cs.length&&F.landed)B.takeoff();B.step(20);const sp=cs.map((c,i)=>c.units[0].m.position.distanceTo(at0[i])),/* konwój schodzący do portu przy gruncie odpada: bohater przestawiony obok niego po prostu by wylądował */high=cs.map(c=>F.planets.every(q=>c.units[0].m.position.distanceTo(q.ctr)>q.R*1.35)),cv=cs[sp.map((v,i)=>high[i]?v:-1).reduce((b,v,i,a)=>v>a[b]?i:b,0)];if(cv){const u=cv.units[0].m;const at=u.position.clone().add(V(70,20,70)),b={d:{id:'__t',h:8,name:'test'},g:u,virt:false};
   H.pos.copy(at);H.spd=0;H.gv.set(0,0,0);S.hover=true;B.step(2);F.hover.hold({owner:'t',target:u});const r0=H.pos.clone().sub(u.position),u0=u.position.clone();const pv=u.position.clone();let sl=0,over=0;for(let i=0;i<150;i++){B.step(1);const now=H.pos.clone().sub(u.position).distanceTo(r0);sl=Math.max(sl,H.pos.clone().sub(pv).distanceTo(r0));over=Math.max(over,now-u.position.distanceTo(pv));pv.copy(u.position)}o.ship={slip:sl,over,ship:u.position.distanceTo(u0),landed:F.landed?.n};F.hover.release('t')}
  return o});
 for(const r of R.npc){ok(r.talk===r.id&&r.stop-r.appr<30&&r.appr<120&&r.late<.6,`${r.id}: rozmowa z przelotu 130, zatrzymanie po ${r.stop.toFixed(1)} j. (w tym dojazd ${r.appr.toFixed(1)}), koniec: ${r.late.toFixed(2)} j./s`);
  ok(r.face>.97&&r.sub,`${r.id}: bohater zwrócony do rozmówcy (${r.face.toFixed(3)}), napisy w kadrze`);
  ok(r.off<.02&&r.clip===0&&r.jump<12,`${r.id}: kadr pusty ${(100*r.off).toFixed(1)}%, kamera w bryle ${r.clip}, największy skok kamery ${r.jump.toFixed(1)} j./klatkę`);
  ok(r.end&&r.free,`${r.id}: Esc oddaje sterowanie`)}
 const b=R.br;ok(b.t0&&b.hit&&b.hitFree,'cios przerywa rozmowę i oddaje sterowanie');ok(b.t1&&b.tele,'teleport kończy rozmowę');ok(b.t2&&b.gone&&b.goneFree,'zniknięcie rozmówcy kończy rozmowę '+JSON.stringify(b));ok(b.t3&&b.dead&&b.deadFree,'śmierć w rozmowie: po odrodzeniu sterowanie wraca');ok(b.ship.found&&b.ship.still&&b.ship.talk<.5&&b.ship.after<3&&b.ship.solid>20,'statek przelatujący przez bohatera nie spycha go w rozmowie ani tuż po niej, poza rozmową kolizja działa '+JSON.stringify(b.ship));ok(!b.pause.was&&b.pause.talk&&b.pause.d<.5&&b.pauseFree,'P w rozmowie nie pauzuje ani jej nie zrywa, bez dryfu, potem sterowanie wraca '+JSON.stringify(b.pause));
 ok(R2.talk&&R2.drift<1&&R2.face>.95&&R2.camAlt>1&&R2.gest&&R2.walk,'strażnik osady na planecie: '+JSON.stringify(R2,(k,v)=>k==='ship'?undefined:v));
 ok(R2.ship&&R2.ship.slip<1.5&&R2.ship.over<.5&&R2.ship.ship>100,'stabilizacja względem statku konwoju: '+JSON.stringify(R2.ship));
 ok(!errors.length,'bez błędów strony: '+errors.length);await close();console.log(bad?'FAIL rozmowa: '+bad:'PASS rozmowa');process.exit(bad?1:0)
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
