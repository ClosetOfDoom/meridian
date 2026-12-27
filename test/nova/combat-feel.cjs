'use strict';
/* COMBAT2 (motion/combat-feel.js): klasy mas, wytrącenie, przerwanie ataku, hitstop tylko przy trafieniu, impuls kamery z suwakiem,
   liczby obrażeń, obrót po awarii silnika, odłamki asteroidy, studnia grawitacyjna, ślady cieplne. HP i obrażenia gry bez zmian.
   node test/nova/combat-feel.cjs http://127.0.0.1:4173/ [30,60,120] */
process.env.MERIDIAN_RNG||='4182';
const {open}=require('../flota/lib.cjs');
const HZ=(process.argv[3]||'60,30,120').split(',').map(Number);let fail=0,n=0;const peaks={};
const ok=(m,c,d)=>{n++;if(!c)fail++;console.log((c?'PASS ':'FAIL ')+m+(c&&!process.env.VERBOSE?'':'  '+JSON.stringify(d)))};
(async()=>{for(const hz of HZ){const o=await open(process.argv[2]),{p,errors}=o,t=`[${hz} Hz] `;
 try{
  await p.waitForFunction(()=>F.beasts.length,null,{timeout:120000}); // modele bestii wczytują się w tle; na obciążonym komputerze test ruszał przed nimi
  await p.evaluate(hz=>{const {S,H,THREE:T}=G,V=(...a)=>new T.Vector3(...a);
   let pin=null;const sh=F.fleet.update;
   window.C={V,T,hz,pin:f=>pin=f,tick:(n=1)=>{for(let i=0;i<n;i++){S.hp=100;H.inv=9;pin?.();__M.update(1/hz)}},
    sec:s=>C.tick(Math.round(s*hz)),
    space(){pin=null;F.combat.reset();F.duel.cancel();F.landed=null;H.pos.set(-30000,26000,-60000);H.gv.setScalar(0);H.spd=0;H.q.setFromAxisAngle(V(0,1,0),Math.PI);F.W.wpn=2;F.W.cd=0;C.sec(.5);H.spd=0;H.gv.setScalar(0)},
    ship:(ty,k=0)=>F.fleet.all().filter(e=>e.type===ty&&e.m.visible&&F.fleet.available(e)&&!e.free)[k],
    put:(e,at)=>{e.m.position.copy(at);e.nom?.copy(at);e.pp?.copy(at);e.fp?.copy(at);e.off?.set(0,0,0);e.ov?.set(0,0,0)},
    tap(){S.lmbDown=S.lmb=true;C.tick(1);S.lmbDown=S.lmb=false;S.lmbUp=true;C.tick(1);S.lmbUp=false},
    hull:e=>e.m.userData.hull||e.m.children[0]}},hz);
  const ev=f=>p.evaluate(f);

  // 1. klasy mas: odrzut i wychylenie maleją z masą, każda bryła wraca dokładnie do pozy (bez kumulacji)
  const mass=await ev(()=>{const R={};for(const ty of ['fighter','transport','freighter']){C.space();const e=C.ship(ty);F.fleet.ensure(e);const at=G.H.pos.clone().add(C.V(0,0,-400));C.put(e,at);
     const upd=F.combat,h=C.hull(e);e.ov.set(0,0,0);const v0=e.ov.clone(),hp=e.hp??F.fleet.maxHp(e),q0=h.quaternion.clone();
     const side=e.m.position.clone().add(C.V(20,8,6));upd.hit('ship',e,3,3,side,'blade');const push=e.ov.distanceTo(v0),wait=upd.rec(e).wait;
     let peak=0,settle=0;for(let i=0;i<4*C.hz;i++){upd.update(1/C.hz);const x=Math.abs(upd.rec(e)?.x||0);peak=Math.max(peak,x);if(x>.1*peak)settle=(i+1)/C.hz}
     for(let k=0;k<12;k++){upd.hit('ship',e,1,1,side,'blade');for(let i=0;i<C.hz*.2;i++)upd.update(1/C.hz)}for(let i=0;i<C.hz*5;i++)upd.update(1/C.hz);
     R[ty]={cls:upd.massOf('ship',e),push:+push.toFixed(1),peak:+peak.toFixed(4),settle:+settle.toFixed(2),wait,drift:+h.quaternion.angleTo(q0).toFixed(6),hpSame:(e.hp??F.fleet.maxHp(e))===hp}}return R});
  ok(t+'klasy: lekka > średnia > ciężka (odrzut)',mass.fighter.cls==='light'&&mass.transport.cls==='medium'&&mass.freighter.cls==='heavy'&&mass.fighter.push>2*mass.transport.push&&mass.transport.push>3*mass.freighter.push&&mass.freighter.push>0,mass);
  ok(t+'klasy: lekka > średnia > ciężka (wychylenie)',mass.fighter.peak>1.4*mass.transport.peak&&mass.transport.peak>2*mass.freighter.peak&&mass.freighter.peak>.01,mass);
  ok(t+'lekka wraca najszybciej',mass.fighter.settle<mass.transport.settle+.02&&mass.transport.settle<mass.freighter.settle+.02&&mass.fighter.settle<.7,mass);
  ok(t+'poza kadłuba wraca bez kumulacji (12 trafień)',Object.values(mass).every(x=>x.drift<1e-4),mass);
  ok(t+'reakcja nie rusza HP',Object.values(mass).every(x=>x.hpSame),mass);
  for(const k in mass)(peaks[k]??=[]).push(mass[k].peak);

  // 2. próg wytrącenia i odporność po wytrąceniu; boss nietykalny
  const st=await ev(()=>{const c=F.combat,run=(ty,d,n)=>{C.space();const e=C.ship(ty);F.fleet.ensure(e);const a=[];for(let i=0;i<n;i++)a.push(+c.hit('ship',e,d,d,e.m.position.clone().add(C.V(9,0,0)),'blade').stagger);return a.join('')};
    const R={light:run('fighter',3,3),medium:run('transport',2,5),heavy:run('freighter',3,5)};
    const e=C.ship('fighter');c.reset();e.ai.s='counter';e.ai.t=5;e.ai.n=0;c.hit('ship',e,1,1,e.m.position,'arrow');R.weak=e.ai.s;c.hit('ship',e,3,3,e.m.position,'blade');R.strong=e.ai.s;R.delay=e.ai.n>=1.2;
    let be=null;for(let i=0;i<120&&!(be=F.beasts.find(b=>!b.encounter&&b.state!=='tamed'&&b.state!=='dead'));i++)C.sec(1);if(!be)return {...R,brakBestii:F.beasts.map(b=>[b.kind||b.n,b.state,!!b.encounter])};const keep=[be.state,be.t,be.stun];c.reset();be.state='tele';be.t=.5;c.hit('beast',be,1,1,be.pos,'arrow');R.beastWeak=be.state;c.hit('beast',be,5,5,be.pos,'blade');R.beast=be.state;[be.state,be.t,be.stun]=keep;c.reset();return R});
  ok(t+'próg: lekka od razu, średnia po 2, ciężka po 3; potem odporność',st.light==='100'&&st.medium==='01000'&&st.heavy==='00100',st);
  ok(t+'przerwanie ataku tylko przy wytrąceniu (myśliwiec, bestia)',st.weak==='counter'&&st.strong==='dodge'&&st.delay&&st.beastWeak==='tele'&&st.beast==='recover',st);
  const boss=await ev(()=>{C.space();const E=F.leviathan.qaFight(2),be=F.boss;if(!E||!be)return {err:1};const c=F.combat,types={},q=be.g.quaternion.clone(),s0=be.state;let stag=0;const off=c.on(r=>{types[r.type]=(types[r.type]||0)+1;if(r.stagger)stag++});
    const hp0=be.hp,pl0=E.plates.reduce((a,q)=>a+q.hp,0),imp0=c.stats.interrupts;
    for(let i=0;i<30;i++)c.report(be,{dmg:7,dealt:7,p:be.pos.clone(),type:i%3?'hit':'armor'});
    // prawdziwe trafienie strzałą w pancerz: moduł czyta wynik ze spotkania
    c.preBeast(be);const P=E.plates[0];let real='brak płyt';if(P){const at=new C.T.Vector3();P.bone.getWorldPosition(at);E.hit(1,at);c.beastHit(be,1,at,'arrow');real=Object.keys(types).join()}
    const pl1=E.plates.reduce((a,q)=>a+q.hp,0),r={stag,int:c.stats.interrupts-imp0,q:be.g.quaternion.angleTo(q),st:be.state===s0,types,real,flinch:c.flinch(be)?.amp>0,dhp:hp0-be.hp,dpl:pl0-pl1};off();
    const th=c.threat(be,be.pos,.2);E.cancel?.();return r});
  ok(t+'boss: 30 mocnych trafień bez wytrącenia, przerwania i ruchu bryły, reakcja miejscowa jest',boss.stag===0&&boss.int===0&&boss.q<1e-6&&boss.st&&boss.flinch,boss);
  ok(t+'boss: typ trafienia z wyniku spotkania (pancerz albo HP)',boss.types&&(boss.dpl>0?boss.types.armor>10||boss.types.break:boss.dhp>0),boss);

  // 3. prawdziwy cios: hitstop i okno combo tylko przy trafieniu, HP jak w regule gry (2 × 1,5 = 3)
  const real=await ev(()=>{C.space();F.combat.on(r=>C.last={cls:r.cls,dealt:r.dealt,kind:r.kind,type:r.type});const ns=F.nova.stats,R={};
    let h0=ns.hitstops,k0=F.combat.stats.kicks,s0=F.combat.read.stats.shown;C.tap();C.sec(.8);R.miss={stops:ns.hitstops-h0,kicks:F.combat.stats.kicks-k0,nums:F.combat.read.stats.shown-s0};C.sec(1.5);
    const e=C.ship('transport');F.fleet.ensure(e);const hp0=e.hp??F.fleet.maxHp(e);C.pin(()=>{if(!C.last)C.put(e,G.H.pos.clone().addScaledVector(G.fwd,34))});const u=F.combat.update;
    // pozycja tuż przed trafieniem: strike przypina cel
    const fu=F.fleet.update;F.fleet.update=function(...a){const r=fu.apply(this,a);if(!C.last)C.put(e,G.H.pos.clone().addScaledVector(G.fwd,34));return r};
    h0=ns.hitstops;C.last=null;C.tap();for(let i=0;i<C.hz&&!C.last;i++)C.tick(1);R.hit={ev:C.last,dhp:hp0-e.hp,cam:F.combat.kickOffset};C.tick(2);R.hit.cam=+F.combat.kickOffset.toFixed(3);C.sec(.8);R.hit.stops=ns.hitstops-h0;R.hit.camEnd=+F.combat.kickOffset.toFixed(4);F.fleet.update=fu;C.pin(null);return R});
  ok(t+'pudło: bez hitstopu, impulsu i liczb',real.miss.stops===0&&real.miss.kicks===0&&real.miss.nums===0,real.miss);
  // GODLIKE §2: zwykłe cięcie = 2 punkty siły; transportowiec 8 HP = 16,6 punktu (TOUGH)
  ok(t+'trafienie: jeden hitstop, 2 punkty siły',real.hit.stops===1&&Math.abs(real.hit.dhp-2*8/16.6)<1e-6&&Math.abs(real.hit.ev?.dealt-2)<1e-6&&real.hit.ev.cls==='medium',real.hit);
  ok(t+'impuls kamery krótki',real.hit.cam>.01&&real.hit.camEnd<.01,real.hit);

  // 4. suwak wstrząsów = 0: kamera nieruchoma
  const cam=await ev(()=>{const c=F.combat,k=F.vol.k,run=v=>{c.reset();F.vol.k=v;c.kick(C.V(1,0,0),2);const cm=G.camera.clone();const p=cm.position.clone(),q=cm.quaternion.clone();let m=0,a=0;for(let i=0;i<C.hz*.5;i++){cm.position.copy(p);cm.quaternion.copy(q);c.camera(cm,1/C.hz);m=Math.max(m,cm.position.distanceTo(p));a=Math.max(a,cm.quaternion.angleTo(q))}return [m,a]};const R={on:run(1),half:run(.5),off:run(0)};F.vol.k=k;c.reset();return R});
  ok(t+'suwak wstrząsów skaluje impuls, 0 wyłącza',cam.on[0]>.1&&cam.on[0]<8&&Math.abs(cam.half[0]/cam.on[0]-.5)<.01&&cam.off[0]===0&&cam.off[1]===0,cam);

  // 5. liczby: scalanie, limit, rodzaje
  const num=await ev(()=>{C.space();const r=F.combat.read,R={},at=G.camera.position.clone().add(G.camera.getWorldDirection(C.V()).multiplyScalar(300)),lab=()=>r.pool.filter(e=>e.t<.9).map(e=>e.num.textContent+'|'+e.sub.textContent);
    r.clear();const o={};for(let i=0;i<10;i++){r.hit(o,at,1.5);r.update(1/60)}R.merged=lab();
    r.clear();r.stats.maxVisible=0;for(let i=0;i<20;i++){r.hit({},at,1);r.update(1/120)}R.max=r.stats.maxVisible;R.dom=r.root.querySelectorAll('div').length;
    for(const [k,o] of [['armor',{type:'armor'}],['weak',{type:'weak'}],['immune',{type:'immune'}],['resist',{type:'resist',pct:.7}],['break',{type:'break'}],['kill',{killed:true}]]){r.clear();r.hit({},at,k==='immune'?0:2,o);r.update(1/60);R[k]=lab()[0]}
    r.clear();r.hit({},at,2);r.update(1/60);const given=r.pool.find(e=>e.t<.9).col;const S=G.S,inv=G.H.inv;S.hp=100;G.H.inv=0;S.guard=0;const sty=F.style?.onHurt,ob=F.style;if(ob)ob.onHurt=()=>false;G.hurt(8,G.H.pos.clone().add(C.V(50,0,0)));if(ob)ob.onHurt=sty;R.hp=+S.hp.toFixed(3);R.mul=S.dmgMul;r.update(1/60);R.took=[...r.root.children].find(e=>/^−/.test(e.textContent))?.textContent;R.arc=r.arcs.hurt.t>0&&r.arcs.hurt.has;R.given=given;G.H.inv=inv;S.hp=100;return R});
  ok(t+'10 trafień w jeden cel = jedna liczba z sumą',num.merged.length===1&&num.merged[0].startsWith('15|'),num.merged);
  ok(t+'najwyżej 6 liczb, stały DOM',num.max===6&&num.dom<32,num);
  ok(t+'pancerz, słaby punkt, odporność, niewrażliwość rozróżnione',/PANCERZ$/.test(num.armor)&&/SŁABY PUNKT/.test(num.weak)&&/^0\|ODPORNY/.test(num.immune)&&/−70%/.test(num.resist)&&/PĘKŁ/.test(num.break)&&/ZNISZCZONY/.test(num.kill),num);
  ok(t+'otrzymane: osobna liczba i łuk kierunku, HP jak w regule gry',Math.abs(num.hp-(100-8*num.mul))<1e-6&&num.took==='−'+String(8*num.mul).replace('.',',')&&num.arc,num);
  const res=await ev(()=>{C.space();const e=C.ship('freighter');F.fleet.ensure(e);let k=null;for(const q of ['energy','collision','explosion','blade','ram','gravity','laser','arrow']){const x=C.ship('freighter');const h=x.hp??F.fleet.maxHp(x);F.fleet.hit(x,1,x.m.position,q,'env');const d=h-x.hp;if(d>0&&d<.999){k=[q,+d.toFixed(3)];F.combat.reset();F.combat.shipHit(x,1,h,x.m.position,q);break}}
    const l=F.combat.read.pool.find(e=>e.t<.9);return {k,txt:l?.sub.textContent,num:l?.num.textContent}});
  ok(t+'odporność typu pochodzi z reguły gry',res.k&&/ODPORNOŚĆ −\d+%/.test(res.txt),res);

  // 6. awaria silnika: obrót zależny od masy, resztkowy ciąg; awaria ze zderzenia (env) bez udziału gracza bez zmian
  const spin=await ev(()=>{const R={};for(const ty of ['fighter','transport','freighter']){C.space();const e=C.ship(ty);F.fleet.ensure(e);C.put(e,G.H.pos.clone().add(C.V(0,0,-900)));const m=F.fleet.maxHp(e);e.hp=undefined;e.stg=0;C.tick(1);e.vl.set(0,0,0);F.fleet.hit(e,m*.82,e.m.position.clone().add(C.V(15,5,0)),'energy','player');const w=e.w.length(),v=e.vl.clone();let turn=0,q=e.m.quaternion.clone();for(let i=0;i<C.hz*.5;i++){C.tick(1);turn+=e.m.quaternion.angleTo(q);q.copy(e.m.quaternion)}R[ty]={hp:+e.hp.toFixed(2),free:e.free,crip:!!e.crip,w:+w.toFixed(2),dv:+e.vl.distanceTo(v).toFixed(1),turn:+turn.toFixed(3),fin:Number.isFinite(e.m.position.x)}}return R});
  ok(t+'uszkodzony silnik: niekontrolowany obrót, lekki szybciej niż ciężki',Object.values(spin).every(x=>x.free&&x.crip&&x.w>=.29&&x.turn>.85*x.w*.5&&x.fin&&x.dv>1)&&spin.fighter.w>spin.freighter.w*1.5,spin);

  // 7. odłamki asteroidy: uszkadzają statek istniejącą regułą zderzenia, raz na asteroidę, nie dobijają; nagroda zostaje
  const sh=await ev(()=>{C.space();const k=F.combat.rocks,e=C.ship('cutter');F.fleet.ensure(e);const at=G.H.pos.clone().add(C.V(0,0,-900));C.put(e,at);F.combat.update(.25);const hp0=e.hp??F.fleet.maxHp(e),r0=F.fleet.stats.rewards,o={p:at.clone().add(C.V(0,0,60)),s:55};
    const go=()=>{k.clear();k.spawn({p:at.clone().add(C.V(0,0,90)),s:55},C.V(0,0,-1));for(const x of k.items)x.v.set(0,0,-260);for(let i=0;i<C.hz*2;i++){C.put(e,at);F.combat.update(1/C.hz)}};
    go();const d1=hp0-(e.hp??1e9),dbg={hits:k.stats.hits,near:F.fleet.available(e),hr:e.hr,vis:e.m.visible,d:e.m.position.distanceTo(at),H:G.H.pos.distanceTo(at)};e.hp=.4;const hits=k.stats.hits;go();const R={dbg,d1,low:e.hp,dead:e.dying>0||e.dead>0,hits:k.stats.hits-hits,rew:F.fleet.stats.rewards-r0,cap:0};for(let i=0;i<30;i++)k.spawn({p:at,s:60});R.cap=k.live;k.clear();R.left=k.live;return R});
  ok(t+'odłamki skały: 0,5 HP raz na asteroidę, bez dobijania, pula ≤72',sh.d1===.5&&sh.low===.4&&!sh.dead&&sh.hits>=1&&sh.rew===0&&sh.cap<=72&&sh.left===0,sh);

  // 8. studnia grawitacyjna ściąga gruz statków i skał
  const pull=await ev(()=>{C.space();const e=C.ship('miner');F.fleet.ensure(e);const at=G.H.pos.clone().add(C.V(0,0,-700));C.put(e,at);C.tick(1);C.put(e,at);F.fleet.hit(e,99,at,'energy','player');for(let i=0;i<C.hz*3&&!(e.dead>0);i++)C.tick(1);const D=F.fleet.debris.filter(x=>!x.sp).slice(-10),c=D[0].m.position.clone().add(C.V(260,0,0)),k=F.combat.rocks;G.H.pos.copy(c).add(C.V(0,0,700));k.clear();k.spawn({p:c.clone().add(C.V(-260,0,0)),s:50});
    const near=()=>D.filter(x=>x.m.position.distanceTo(c)<600&&x.t<x.life).reduce((a,x)=>a+x.v.dot(c.clone().sub(x.m.position).normalize()),0),v0=near(),r0=k.items.reduce((a,x)=>a+x.v.dot(c.clone().sub(x.p).normalize()),0);
    for(let i=0;i<C.hz*.4;i++)F.combat.pull(c,60,1/C.hz);return {n:D.length,ship:[+v0.toFixed(0),+near().toFixed(0)],rock:[+r0.toFixed(0),+k.items.reduce((a,x)=>a+x.v.dot(c.clone().sub(x.p).normalize()),0).toFixed(0)]}});
  ok(t+'studnia grawitacyjna: gruz statku i skały przyspiesza do środka',pull.n>0&&pull.ship[1]>pull.ship[0]+50&&pull.rock[1]>pull.rock[0]+50,pull);

  // 9. ślady cieplne: pula, przypięcie do bryły, wygaszenie
  const heat=await ev(()=>{const h=F.combat.heat,e=C.ship('freighter')||C.ship('mother')||C.ship('transport');h.clear();const m=new C.T.Matrix4(),a=C.V(),q=e.m.position.clone();const i=h.mark(q.clone().add(C.V(5,0,0)),C.V(1,0,0),4,{parent:e.m,life:2});h.update(.01);h.mesh.getMatrixAt(i,m);a.setFromMatrixPosition(m);const d0=a.distanceTo(e.m.position);e.m.position.x+=500;e.m.updateMatrixWorld(true);h.update(.01);h.mesh.getMatrixAt(i,m);a.setFromMatrixPosition(m);const d1=a.distanceTo(e.m.position);e.m.position.copy(q);
    for(let k=0;k<300;k++)h.mark(q,C.V(0,1,0),2,{life:1});const n=h.mesh.count;const on=h.active;for(let k=0;k<3*C.hz;k++)h.update(1/C.hz);return {d0:+d0.toFixed(3),d1:+d1.toFixed(3),n,on,off:h.active}});
  ok(t+'ślad cieplny leci ze statkiem, pula 72, gaśnie i zwalnia rysowanie',Math.abs(heat.d0-heat.d1)<.05&&heat.n===72&&heat.on&&!heat.off,heat);
  // 10. cios trafia statek tam, gdzie go widać: po uniku/odrzucie (off) i w dryfie bez napędu (fp), a nie w punkcie trasy
  const seen=await ev(()=>{const R={},T=C.T;for(const [id,ty,free] of [['unik','fighter',0],['odrzut','miner',0],['dryf','freighter',1]]){F.combat.reset();const e=C.ship(ty);F.fleet.ensure(e);
     if(free){F.fleet.toFree(e);e.crip=true;e.vl.set(0,60,0)}else e.off.set(0,420,0);
     const stay=()=>{G.H.pos.copy(e.m.position).add(C.V(0,0,F.fleet.rad(e)*.5+40));G.H.spd=0;G.H.gv.setScalar(0);G.H.q.setFromAxisAngle(C.V(0,1,0),Math.PI);if(!free){e.ov.set(0,0,0);e.off.set(0,420,0)}};
     F.W.cd=0;F.duel.cancel();F.landed=null;for(let i=0;i<C.hz*1.5;i++){stay();C.tick(1)}e.hp=undefined;F.damage.reset(e);const h0=F.W.hits||0,m=F.damage.left(e);stay();G.S.lmbDown=G.S.lmb=true;C.tick(1);G.S.lmbDown=G.S.lmb=false;G.S.lmbUp=true;for(let i=0;i<C.hz*.7;i++){stay();C.tick(1)}
     R[id]={swings:(F.W.hits||0)-h0,d:+(m-F.damage.left(e)).toFixed(6),lane:Math.round(e.m.position.distanceTo(e.nom))};if(!free)e.off.set(0,0,0)}return R});
  ok(t+'cios trafia widoczny statek po uniku, odrzucie i w dryfie (2 punkty, frachtowiec w pancerz)',Object.values(seen).every(x=>x.swings===1&&x.d===2&&x.lane>100),seen);
  // 10b. odrzut nie zrywa combo: cztery prawdziwe cięcia pod rząd niszczą myśliwiec (GODLIKE §2; dawniej dwa), mimo że jego AI po trafieniu rzuca się do ucieczki
  const combo=await ev(()=>{F.combat.reset();const e=C.ship('fighter');F.fleet.ensure(e);C.space();const hold=()=>{G.H.spd=0;G.H.gv.setScalar(0);G.S.hp=100};
     C.put(e,G.H.pos.clone().addScaledVector(G.fwd,62));e.hp=undefined;const m=F.fleet.maxHp(e),n0=e.nom.clone();const s0=F.combat.stats.hits,w0=F.W.hits||0;let off=0;
     const keep=()=>{hold();/* myśliwiec w pościgu odlatuje sam, zanim padnie pierwszy cios; do pierwszego trafienia stoi, potem AI ma pełną swobodę */if(F.combat.stats.hits===s0&&e.off){e.off.set(0,0,0);e.ov?.set(0,0,0)}if(!e.free)off=Math.max(off,e.off.length())};
     // punkt trasy zamrożony przed bohaterem: off = odrzut + ucieczka
     const u=[];for(const k of ['cosmos','armada','eco','life']){const M=F[k];if(M?.update){const f=M.update;u.push([M,f]);M.update=function(...x){const r=f.apply(this,x);if(!(e.dead>0)){e.m.position.copy(n0)}return r}}}
     for(let i=0;i<5&&!(e.dying>0||e.dead>0);i++){/* po trzecim cięciu silnik gaśnie i wrak dryfuje swobodnie: gracz dolatuje do niego */if(e.free)G.H.pos.copy(e.m.position).addScaledVector(G.fwd,-62);C.tap();for(let j=0;j<C.hz*.55;j++){keep();C.tick(1)}}
     for(const [M,f] of u)M.update=f;const r={swings:(F.W.hits||0)-w0,hits:F.combat.stats.hits-s0,lost:m-Math.max(0,e.hp??m),max:m,dead:!!(e.dying>0||e.dead>0||e.hp<=0),off:+off.toFixed(1)};return r});
  ok(t+'odrzut nie zrywa combo: każde cięcie trafia, myśliwiec zniszczony po 4–5',combo.swings>=4&&combo.swings<=5&&combo.hits===combo.swings&&combo.dead&&combo.off>5&&combo.off<90,combo);
  // 11. ślad promienia leży na siatce kadłuba, a wiązka obok bryły nie zostawia plamy w próżni
  const sc=await ev(()=>{C.space();const c=F.combat,e=C.ship('freighter');F.fleet.ensure(e);const at=G.H.pos.clone().add(C.V(0,0,-900));C.put(e,at);e.m.updateMatrixWorld(true);const box=new C.T.Box3().setFromObject(e.m.userData.hull||e.m),ctr=box.getCenter(C.V()).setY(box.min.y+.3*(box.max.y-box.min.y)),r=F.fleet.rad(e),dir=C.V(0,0,-1);G.S.t+=1;
    const on=c.scorch(e.m,ctr.clone().add(C.V(0,0,r)),dir,6);const m=new C.T.Matrix4(),p=C.V();let inBox=null;const n=c.heat.stats.made;if(on){c.heat.mesh.getMatrixAt((n-1)%72,m);p.setFromMatrixPosition(m);inBox=box.clone().expandByScalar(4).containsPoint(p)}
    const again=c.scorch(e.m,ctr.clone().add(C.V(0,0,r)),dir,6);G.S.t+=1;const off=c.scorch(e.m,box.max.clone().add(C.V(200,200,r)),dir,6);const T0=performance.now();for(let i=0;i<50;i++){G.S.t+=1;c.scorch(e.m,ctr.clone().add(C.V(0,0,r)),dir,6)}return {on,inBox,again,off,ms:+((performance.now()-T0)/50).toFixed(3)}});
  ok(t+'ślad promienia na siatce kadłuba, obok bryły brak, najwyżej co 0,2 s',sc.on&&sc.inBox&&!sc.again&&!sc.off,sc);
  ok(t+'bez błędów strony',errors.length===0,errors);
 }finally{await o.close()}}
 for(const k in peaks){const a=peaks[k];if(a.length>1)ok('wychylenie '+k+' niezależne od liczby klatek (±12%)',Math.max(...a)/Math.min(...a)<1.12,a)}
 console.log(fail?'FAILED '+fail+' / '+n:'ALL PASS '+n);process.exit(fail||!n?1:0)})().catch(e=>{console.error(e);process.exit(1)});
