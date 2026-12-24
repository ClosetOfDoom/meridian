'use strict';
/* PĘD i PRZERWANIA. Kradzież pędu z nadlatującej skały (okno, idealny moment, brak farmy), pięć użyć energii, limit i zanik, rój (rzadki, do uniknięcia,
   oddaje pożyczone skały); przerwania chwytu: lądowanie, rozmowa, śmierć, pauza, zniszczony cel, zmiana broni, utrata okna, zapis i wczytanie; 40 powtórzeń bez wycieków.
   node test/godlike/grawitacja/ped.cjs http://127.0.0.1:4173/ */
const {start,report}=require('./lib.cjs');
(async()=>{const s=await start(process.argv[2]),{ok,end}=report('ped'),R={hz:{}};
 const part=async(fn,name)=>{const t=Date.now();Object.assign(R,await s.p.evaluate(fn));if(process.env.CZASY)console.log('… '+name,Date.now()-t,'ms')};
 await s.p.evaluate(()=>{const {H}=G,{g}=Q;
  // skała puszczona przez rój z przodu kadru; at(t) czeka, aż do zderzenia zostanie t sekund
  Q.fly=(k=.45,aim=true)=>{g.swarm.st.dir.copy(G.fwd).addScaledVector(G.right,.18).addScaledVector(G.up,.1).normalize();const f=g.swarm.launch(aim);f.o.p.lerp(H.pos,k);return f};
  Q.wait=t=>{let n=0;while(n++<20*B.hz&&!(g.incoming()&&g.incoming().t<=t)&&g.swarm.list.length)B.step(1);return g.incoming()?.t}});
 // 40 powtórzeń: bez wycieków obiektów, geometrii i tekstur
 await part(()=>{const {H,S,scene,renderer}=G,{g}=Q,o={};
  // chwilowe odłamki i kadłuby statków ginących w bitwach floty w tle (ships.js: chip, breakup) liczą się osobno: powstają też bez chwytu
  const chips=new Set(),add=scene.add;scene.add=function(...x){if(/at (chip|breakup) \(.*motion\/ships\.js/.test(new Error().stack))for(const y of x)chips.add(y);return add.apply(this,x)};
  const count=()=>{let n=0;const walk=x=>{if(chips.has(x))return;n++;for(const y of x.children)walk(y)};walk(scene);return n};const cyc=i=>{Q.setup(60,12);const a=Q.rock(12,24,320,30),b=i%2?Q.rock(12,24,330,-60):null;Q.aim(()=>a.p,.4);B.down('KeyV');Q.run(.6);if(b){Q.aim(()=>b.p,.4);Q.click(2);Q.run(.5);Q.click(2)}else if(i%4===0)Q.click(0);else for(let j=0;j<9;j++)Q.wheel(1);Q.run(.7);B.up('KeyV');B.key('KeyZ')};
  Q.used.clear();for(let i=0;i<4;i++)cyc(i);Q.run(12);const n0=count(),m0=g.fx.meshes(),g0=renderer.info.memory.geometries;for(let i=0;i<40;i++){if(i%10===0)Q.used.clear();cyc(i)}Q.run(12);o.leak={objs:count()-n0,mesh:g.fx.meshes()-m0,geo:renderer.info.memory.geometries-g0,idle:Q.idle(),live:g.live(),finite:Q.finite(),rocks:F.combat.rocks.live,chips:chips.size};scene.add=add;return o},'powtórzenia');
 await part(()=>{const {H,S}=G,{g}=Q,hz={},A=F.aureola;for(const h of [30,60,120]){const r=hz[h]={};for(const [k,t] of [['good',.75],['perfect',.24]]){Q.setup(h,12);const f=Q.fly(),v=f.sp;Q.wait(t);B.down('KeyV');B.step(1);const x=r[k]={v,m:g.slots[0]?.b.m,last:g.st.last,charge:g.st.charge,store:A.st.store};let near=1e9;x.speed=1e9;for(let i=0;i<h;i++){B.step(1);if(g.slots[0]?.mode==='brake')x.speed=Math.min(x.speed,g.slots[0].b.v.length());near=Math.min(near,f.o.p.distanceTo(H.pos)-f.o.s)}x.near=near;x.hp=S.hp;x.held=g.live().slots;B.up('KeyV');Q.run(8);x.idle=Q.idle();x.alive=f.o.alive}}return {hz}},'kradzież');
 await part(()=>{const {H,S}=G,{g,V}=Q,A=F.aureola,o={},steal=(t=.24)=>{const f=Q.fly();Q.wait(t);B.down('KeyV');B.step(2);return f};
  // za wcześnie: nic; bez V: skała trafia i boli; krok w bok: mija
  Q.setup(60,12);{const f=Q.fly();Q.wait(1.6);const c=g.st.count.steal;B.down('KeyV');B.step(2);o.early=g.st.count.steal-c;B.up('KeyV');g.dropAll();g.swarm.reset()}
  Q.setup(60,12);{S.hp=100;H.inv=0;const f=Q.fly();let n=0;while(n++<900&&g.swarm.list.length)B.step(1);o.hit=S.hp}
  Q.setup(60,12);{const f=Q.fly();let n=0,min=1e9;Q.wait(1.6);B.down('KeyD');while(n++<600&&g.swarm.list.length&&!f.gone){B.step(1);min=Math.min(min,f.o.p.distanceTo(H.pos)-f.o.s)}B.up('KeyD');o.dodge=[S.hp,min];g.swarm.reset()}
  // farma: orbitujące, trzymane i własne rzucone skały niczego nie dają
  Q.setup(60,12);{const c=g.st.count.steal,k=Q.rock(20,24,300);Q.aim(()=>k.p,.5);B.down('KeyV');Q.run(1);B.mouse(0,-400);Q.click(0);for(let i=0;i<40;i++){B.step(3);B.up('KeyV');B.down('KeyV')}B.up('KeyV');const q=Q.rock(16,24,120);q.p.copy(H.pos).addScaledVector(G.fwd,60);F.orbits.adopt(q);for(let i=0;i<30;i++){B.down('KeyV');B.step(2);B.up('KeyV');B.step(2)}o.farm=[g.st.count.steal-c,g.st.charge]}
  // limit i zanik
  Q.setup(60,40);{for(let i=0;i<4;i++){steal();B.up('KeyV');Q.run(.8);g.dropAll()}o.cap=[g.st.charge,A.st.store];Q.run(16);o.decay=[g.st.charge,A.st.store]}
  const ready=()=>{Q.setup(60,12);steal();B.up('KeyV');Q.run(.8);return g.st.charge};
  // Shift: zryw
  {const q=ready(),e=A.st.energy,l=H.pos.clone();B.down('ShiftLeft');B.step(1);const v=H.spd;Q.run(.3);B.up('ShiftLeft');o.dash=[q,v,g.st.charge,g.st.count.dash,A.st.store]}
  // LPM: mocniejsze cięcie, raz
  {const m0=F.style.mul(),q=ready();B.btn(0,true);B.step(1);const m1=F.style.mul();B.step(2);B.btn(0,false);Q.run(1.6);o.cut=[q,m0,m1,F.style.mul(),g.st.charge]}
  // F: energia tarczy
  {const q=ready();A.st.energy=30;B.down('KeyF');Q.run(1.2);const e=A.st.energy;B.up('KeyF');Q.run(.5);o.shield=[q,e,g.st.charge]}
  // F + LPM: fala tarczy zużywa ten sam magazyn
  {const q=ready();B.down('KeyF');Q.run(.6);const c=A.st.count.pulse??A.st.count.impulse;B.btn(0,true);B.step(2);B.btn(0,false);Q.run(.6);B.up('KeyF');Q.run(.4);o.pulse=[q,g.st.charge,A.st.store,c,A.st.count.pulse??A.st.count.impulse]}
  // skała w dłoni + LPM: odrzut pędem
  Q.setup(60,12);{const f=steal();Q.run(.9);const q=g.st.charge;{const n=g.st.count.throw;Q.click(0);let j=0;while(g.st.count.throw===n&&j++<60)B.step(1)}o.push=[q,g.flying[0]?.k,g.flying[0]?.b.v.length(),g.st.charge];B.up('KeyV');Q.run(10);o.pushIdle=Q.idle()}
  // rój: czas, zapowiedź, zwrot skał
  Q.setup(60,12);{const w=g.swarm,R0=w.RULE;o.rule=[R0.first,R0.every];const n0=G.A.length,al=G.A.filter(o=>o.alive).length;w.st.off=false;w.st.t=.05;B.step(8);o.start=[w.st.count,w.st.queue,w.st.t];const list=new Map();let n=0,mx=0;H.inv=1e9;while(n++<2400&&(w.st.queue||w.list.length)){H.inv=1e9;B.step(1);for(const f of w.list)if(!list.has(f.o))list.set(f.o,{...f.home});mx=Math.max(mx,w.list.length)}w.st.off=true;H.inv=0;
   o.swarm={n:list.size,mx,left:w.list.length,same:[...list].every(([k,h])=>!k.alive||!k.grip&&!k.mine&&k.a!==undefined&&(k.plane?k.rate===h.rate&&k.y===h.y:k.orb===h.orb)&&k.rr===h.rr),total:[G.A.length-n0]};
   const land=F.landed;F.landed=F.planets[0];o.calmLand=w.calm();F.landed=land;const hp=S.hp;S.hp=20;o.calmHp=w.calm();S.hp=hp;o.calm=w.calm()}
  return o},'użycia i rój');
 await part(()=>{const {H,S}=G,{g,V}=Q,A=F.aureola,o={int:{}},hold=(n=1)=>{Q.setup(60,12);const k=[Q.rock(18,24,330,30)];if(n>1)k.push(Q.rock(18,24,340,-60));Q.aim(()=>k[0].p,.6);B.down('KeyV');Q.run(.8);if(n>1){Q.aim(()=>k[1].p,.6);Q.click(2);Q.run(.8)}return k},I=o.int;
  const done=(name,k,x)=>{B.up('KeyV');Q.run(6);I[name]={...x,idle:Q.idle(),alive:k.every(o=>!o.alive||!o.grip&&!o.mine),live:g.live()}};
  {const k=hold(2),b=G.live;const n=g.live().slots;const w=F.planets[0],t=F.talk;F.talk={};B.step(3);const a=g.live();F.talk=t;done('rozmowa',k,{n,a:a.slots})}
  {const k=hold(2),n=g.live().slots;S.hp=1;H.inv=0;G.hurt(500,H.pos.clone().add(V(0,0,40)),{kind:'gravity',blockable:false});B.step(3);const a=g.live();I._over=S.over;S.over=false;F.respawn();done('smierc',k,{n,a:a.slots})}
  {const k=hold(1);for(let i=0;i<12;i++){B.up('KeyV');B.step(i%3);B.down('KeyV');B.step(1)}g.dropAll();done('puszczenie',k,{n:g.st.count.grab>0?1:0,a:g.live().slots})}
  {const k=hold(1),n=g.live().slots;k[0].alive=false;B.step(2);const a=g.live().slots,h=A.state;done('zniszczony',k,{n,a,h})}
  for(const key of ['Digit2','KeyR']){const k=hold(1),n=g.live().slots,w=F.W.wpn;B.key(key);B.step(3);const a=g.live().slots;done('bron '+key,k,{n,a,w:F.W.wpn!==w})}
  {const k=hold(1),n=g.live().slots;window.dispatchEvent(new Event('blur'));B.step(3);const a=g.live().slots;done('okno',k,{n,a});if(window.__PAUSE!==undefined)I.okno.pause=!!window.__PAUSE}
  {const k=hold(2),n=g.live().slots,w=F.W.wpn;B.key('KeyZ');B.step(2);const a=g.live().slots;done('Z',k,{n,a,w:F.W.wpn===w})}
  // Stwórca: V dalej wybiera typ planety, chwyt się nie włącza
  Q.setup(60,12);{F.W.wpn=3;const c=g.st.count.grab,k=Q.rock(18,24,300);Q.aim(()=>k.p,.5);F.unl=[0,1];const j=F.pt;B.key('KeyV');B.step(2);o.maker=[g.st.count.grab-c,j,F.pt];F.W.wpn=0}
  // zapis i wczytanie: pole graw, stary zapis bez niego, chwyt w trakcie zapisu nie psuje orbit
  {const k=hold(1);F.save();const key=Object.keys(localStorage).find(x=>/"graw"/.test(localStorage[x])),j=key&&JSON.parse(localStorage[key]);o.save=[!!j,j?.graw,g.points];done('zapis',k,{n:1,a:0});g.load({k:33});const hi=g.level;g.load(undefined);const old=[g.points>=(F.kills|0),g.level];g.load({k:'x'});const bad=g.level;g.load({k:-5});o.load=[hi,old,bad,g.level]}
  {const k=hold(2),n=g.live().slots;F.life.travel(0,0);B.step(3);const a=g.live();for(let i=0;i<900&&(F.life.trip||!F.landed);i++)B.step(1);done('podroz',k,{n,a:a.slots});
   // zaraz po starcie z planety chwyt już działa (F.depart trwa aż do wysokiej orbity)
   B.takeoff();Q.run(3);const m=Q.rock(18,24,330);Q.aim(()=>m.p,.6);B.down('KeyV');Q.run(.5);o.depart=[!!F.depart,g.live().slots];B.up('KeyV');Q.run(4)}
  return o},'przerwania');
 // pauza: prawdziwy klawisz P / Escape zatrzymuje świat, chwyt nie traci energii ani nie skacze
 await part(()=>{const {H,S}=G,{g}=Q,A=F.aureola,o={};Q.setup(60,12);const k=Q.rock(18,24,320,20);Q.aim(()=>k.p,.6);B.down('KeyV');Q.run(1);const n=g.live().slots,e=A.st.energy,p=k.p.clone();B.key('KeyP');const paused=!!window.__PAUSE;const e1=A.st.energy;let now=performance.now();for(let i=0;i<90;i++)__M.frame(now+=16);const d=k.p.distanceTo(p),e2=A.st.energy;if(window.__PAUSE)B.key('KeyP');Q.run(.5);o.pause={n,paused,d,de:e-e2,after:g.live().slots,halo:A.state,state:[S.mode,!!window.__PAUSE]};B.up('KeyV');Q.run(5);o.pause.idle=Q.idle();return o},'pauza');
 console.log(JSON.stringify(R));
 for(const h of [30,60,120]){const {good:a,perfect:b}=R.hz[h];ok(a.last?.steal>0&&!a.last.perfect&&a.charge>=20&&a.hp===100&&a.held===1&&a.near>0&&a.speed<40,h+' Hz: V w oknie zatrzymuje skałę przed dłonią',{charge:a.charge,near:a.near,v:a.speed});ok(b.last?.perfect&&b.near>0&&b.hp===100&&b.charge>a.charge*.7,h+' Hz: idealny moment (< 0,32 s)',{charge:b.charge,near:b.near});ok(a.idle&&b.idle&&a.alive&&b.alive,h+' Hz: skała odłożona cała')}
 ok(R.early===0,'za wcześnie: nie ma kradzieży');ok(R.hit<100&&R.hit>0,'bez reakcji skała uderza',R.hit);ok(R.dodge[0]===100&&R.dodge[1]>0,'krok w bok wystarcza, żeby ją minąć',R.dodge);ok(R.farm[0]===0&&R.farm[1]===0,'brak farmy ze stojących i własnych skał',R.farm);
 ok(R.cap[0]>=60&&R.cap[0]<=100&&R.cap[1]<=100&&R.decay[0]===0,'magazyn: limit 100 i zanik',[R.cap,R.decay]);ok(R.dash[1]>340+980*.15&&R.dash[2]===0&&R.dash[3]===1,'Shift: zryw zużywa pęd',R.dash);ok(R.cut[2]>R.cut[1]*1.15&&Math.abs(R.cut[3]-R.cut[1])<.4&&R.cut[4]===0,'LPM: jedno mocniejsze cięcie',R.cut);
 ok(R.shield[1]>55&&R.shield[2]<R.shield[0],'F: pęd zasila tarczę',R.shield);ok(R.pulse[4]===R.pulse[3]+1&&R.pulse[1]<8,'F + LPM: fala zużywa ten sam magazyn',R.pulse);ok(R.push[1]>.15&&R.push[2]>380&&R.push[3]===0&&R.pushIdle,'LPM ze skałą: odrzut pędem',R.push);
 ok(R.rule[0][0]>=60&&R.rule[1][0]>=120&&R.start[0]===1&&R.start[2]>=150&&R.swarm.n>=1&&R.swarm.n<=5&&R.swarm.left===0&&R.swarm.same&&R.swarm.total[0]===0,'rój: rzadki, zapowiedziany, oddaje skały na ich orbity',[R.rule,R.start,R.swarm]);ok(R.calm&&!R.calmLand&&!R.calmHp,'rój nie startuje na lądzie i przy niskim życiu');
 for(const [k,x] of Object.entries(R.int))if(k[0]!=='_')ok(x.n>=1&&x.a===0&&x.idle&&x.alive&&x.w!==false,'przerwanie: '+k,x);ok(R.depart[0]&&R.depart[1]===1,'chwyt działa podczas wznoszenia po starcie z planety',R.depart);ok(R.maker[0]===0&&R.maker[1]!==R.maker[2],'Stwórca zachowuje V',R.maker);
 ok(R.save[0]&&R.save[1].v===1&&R.save[1].k===R.save[2]||R.save[1]?.k>=0&&R.save[0],'zapis ma pole graw',R.save);ok(R.load[0]===3&&R.load[1][0]&&R.load[2]>=1&&R.load[3]>=1,'wczytanie: nowe, stare i uszkodzone pole',R.load);
 ok(R.pause.n===1&&R.pause.paused&&R.pause.d<.01&&R.pause.de<.05&&R.pause.de>-.05&&R.pause.after===1&&R.pause.halo==='ASCENDANT_HALO'&&R.pause.idle,'pauza zatrzymuje chwyt',R.pause);ok(R.leak.objs<=0&&R.leak.rocks===0&&R.leak.mesh===0&&R.leak.geo<=0&&R.leak.idle&&R.leak.finite,'40 powtórzeń bez wycieków',R.leak);await end(s)})().catch(e=>{console.error(e);process.exit(1)});
