'use strict';
/* RING: ruch w locie. Prawdziwe klawisze (gra bez ?test=1). Zawis zatrzymuje, WASD/spacja/C dają 6 kierunków, S hamuje do zera,
   zawis dorównuje prędkości ruchomego statku, wynik nie zależy od Hz, a grawitacja przy planecie działa dalej.
   node test/godlike/ring/ruch.cjs http://127.0.0.1:4173/ */
const {open}=require('../../chronicle/gracz.cjs');
(async()=>{
 const {p,errors,close}=await open(process.argv[2]);let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
 const R=await p.evaluate(()=>{const {H,S,THREE:T}=G,V=(...a)=>new T.Vector3(...a),out={};
  const zone=()=>{for(const k in G.keys)G.keys[k]=false;F.landed=null;F.hover.reset();F.aureola.reset();H.pos.set(0,0,0);H.gv.set(0,0,0);H.q.identity();H.spd=0;S.hover=false;S.over=false;
   // puste miejsce: jak najdalej od planet, dziur i statków
   let best=null,bd=-1e18;for(let i=0;i<400;i++){const c=V(Math.sin(i*2.4)*Math.sqrt(i)*3000,Math.cos(i*1.7)*9000,Math.cos(i*2.4)*Math.sqrt(i)*3000);let d=1e9;for(const b of F.planets)d=Math.min(d,b.ctr.distanceTo(c)-b.R*4);for(const h of F.bhs)d=Math.min(d,h.ctr.distanceTo(c)-h.Rs*30);for(const e of F.targetsNear())d=Math.min(d,e.m.position.distanceTo(c)-900);if(d>bd){bd=d;best=c}}
   H.pos.copy(best);B.step(2);H.spd=0;H.gv.set(0,0,0)};
  out.hz={};
  for(const hz of [30,60,120]){B.hz=hz;zone();const r=out.hz[hz]={};
   H.spd=130;const p0=H.pos.clone();B.key('Space');B.step(hz*4);r.stop=H.pos.distanceTo(p0);const p1=H.pos.clone();B.step(hz*5);r.drift=H.pos.distanceTo(p1);r.mode=F.hover.mode;
   r.dirs={};const loc=d=>[d.dot(G.right)*-1,d.dot(G.up),d.dot(G.fwd)].map(x=>+x.toFixed(1));
   for(const [n,k] of [['w','KeyW'],['s','KeyS'],['a','KeyA'],['d','KeyD'],['dol','KeyC'],['gora','Space']]){const a=H.pos.clone();B.down(k);B.step(hz);B.up(k);if(!S.hover)r.lost=n;B.step(hz);r.dirs[n]=loc(H.pos.clone().sub(a));const e=H.pos.clone();B.step(hz);r.dirs[n].push(+H.pos.distanceTo(e).toFixed(3))}
   // impuls obcy znika
   H.gv.set(90,-40,30);B.step(hz*4);const q=H.pos.clone();B.step(hz*2);r.after=H.pos.distanceTo(q);r.hover=S.hover;
   // S w przelocie: do zera i tak zostaje
   B.key('Space');B.step(hz*2);r.cruise=H.spd;const c=H.pos.clone();B.down('KeyS');B.step(hz*3);B.up('KeyS');r.brakeV=H.spd;r.brakeD=H.pos.distanceTo(c);const c2=H.pos.clone();B.step(hz*2);r.brakeDrift=H.pos.distanceTo(c2);r.brakeMode=F.hover.mode;
   B.key('Space');B.down('ShiftLeft');B.step(hz*2);r.boost=H.spd;B.up('ShiftLeft')}
  B.hz=60;
  // ruchomy statek: zawis obok leci razem z nim
  zone();{const o=new T.Group();G.scene.add(o);const e=F.fleet.register(o,500,{type:'freighter',hpExplicit:true,rad:40,root:true,home:false,respawn:1e12}),pos=H.pos.clone().add(V(50+F.shipRad(e),0,0)),v=V(0,0,70);let on=true;
   const step=()=>{pos.addScaledVector(v,1/60);o.position.copy(pos)};const hold=n=>{for(let i=0;i<n;i++){step();B.step(1);o.position.copy(pos)}};
   o.position.copy(pos);H.spd=0;B.key('Space');hold(120);const rel=H.pos.clone().sub(pos);hold(240);out.ship={slip:H.pos.clone().sub(pos).distanceTo(rel),moved:H.pos.distanceTo(V().copy(pos).sub(v.clone().multiplyScalar(6)).add(rel)),ref:!!F.hover.ref,v:F.hover.st.relV.length()};
   // wolny statek przelatujący 100 j. obok oraz statek przy strażniku nie zabierają bohatera
   F.hover.reset();S.hover=true;B.step(60);const w0=H.pos.clone(),side=V(0,0,20);pos.copy(H.pos).add(V(140+F.shipRad(e),0,-60));v.copy(side);hold(180);out.pass=H.pos.distanceTo(w0);
   const n=F.beings.find(b=>b.d.id==='cygnus');H.pos.copy(n.g.position).add(V(0,n.d.h*.4,n.d.h*1.4).applyQuaternion(n.g.quaternion));H.gv.set(0,0,0);H.spd=0;S.hover=true;B.step(2);const n0=H.pos.clone();pos.copy(H.pos).add(V(20+F.shipRad(e),0,-30));hold(150);out.npc={near:F.nearB?.d.id,d:H.pos.distanceTo(n0),ref:!!F.hover.ref};o.visible=false;e.dead=1e9}
  // planeta: poniżej 350 j. zawis opada, wyżej trzyma
  const b=F.planets[0];const alt=a=>{zone();const d=V(.3,.8,.5).normalize();H.pos.copy(b.ctr).addScaledVector(d,b.R*(1+F.tH(b,d,true))+a);B.step(1);H.spd=0;H.gv.set(0,0,0);S.hover=true;const p=H.pos.clone();const y0=H.pos.distanceTo(b.ctr);B.step(60);return y0-H.pos.distanceTo(b.ctr)};
  out.low=alt(250);out.high=alt(900);
  // czarna dziura dalej ciągnie
  const h=F.bhs[0];zone();H.pos.copy(h.ctr).add(V(h.Rs*6,0,0));S.hover=true;H.spd=0;H.gv.set(0,0,0);const d0=H.pos.distanceTo(h.ctr);B.step(30);out.hole=d0-H.pos.distanceTo(h.ctr);
  return out});
 for(const hz of [30,60,120]){const r=R.hz[hz],d=r.dirs;
  ok(r.stop<60&&r.drift<.05,`${hz} Hz: zawis z przelotu 130 staje po ${r.stop.toFixed(1)} j., dryf 5 s ${r.drift.toFixed(3)} j.`);
  ok(d.w[2]>30&&d.s[2]<-30&&d.d[0]>30&&d.a[0]<-30&&d.gora[1]>20&&d.dol[1]<-30&&!r.lost,`${hz} Hz: 6 kierunków w zawisie ${JSON.stringify(d)}`);
  ok(Object.values(d).every(x=>x[3]<.35),`${hz} Hz: po puszczeniu klawisza bohater stoi`);
  ok(r.after<.05&&r.hover,`${hz} Hz: obcy pęd wygaszony (${r.after.toFixed(3)} j.)`);
  ok(r.cruise>100&&r.brakeV===0&&r.brakeD<15+.32*r.cruise&&r.brakeDrift<.05,`${hz} Hz: S hamuje z ${r.cruise.toFixed(0)} do ${r.brakeV} na ${r.brakeD.toFixed(1)} j., potem dryf ${r.brakeDrift.toFixed(3)}`);
  ok(r.boost>250,`${hz} Hz: Shift wychodzi z zawisu w dopalacz (${r.boost.toFixed(0)})`)}
 const s=[30,60,120].map(h=>R.hz[h].stop),w=[30,60,120].map(h=>R.hz[h].dirs.w[2]);
 ok((Math.max(...s)-Math.min(...s))/s[1]<.06&&(Math.max(...w)-Math.min(...w))/w[1]<.06,`droga hamowania ${s.map(x=>x.toFixed(1))} i krok W ${w} zgodne między 30/60/120 Hz (6%)`);
 ok(R.ship.ref&&R.ship.slip<8,`zawis przy statku 70 j./s: poślizg względem statku ${R.ship.slip.toFixed(2)} j. w 4 s ${JSON.stringify(R.ship)}`);
 ok(R.pass<.1,`wolny statek 100 j. obok nie porywa bohatera (${R.pass.toFixed(2)} j.)`);ok(R.npc.near==='cygnus'&&!R.npc.ref&&R.npc.d<25,'statek przelatujący przy strażniku nie zabiera bohatera od rozmówcy '+JSON.stringify(R.npc));
 ok(R.low>1,`250 j. nad planetą zawis opada do lądowania (${R.low.toFixed(1)} j./s)`);ok(Math.abs(R.high)<.2,`900 j. nad planetą zawis trzyma (${R.high.toFixed(3)})`);
 ok(R.hole>1,`czarna dziura ciągnie mimo zawisu (${R.hole.toFixed(1)} j. w 0,5 s)`);
 ok(!errors.length,'bez błędów strony: '+errors.length);
 await close();console.log(bad?'FAIL ruch: '+bad:'PASS ruch');process.exit(bad?1:0)
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
