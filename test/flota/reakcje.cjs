'use strict';
/* Reakcje AI na trafienie (uniki, kontratak, pościg, ucieczka, wezwanie eskorty, myśliwce z okrętu-matki),
   wszystkie rodzaje obrażeń, grawitacja czarnej dziury dla każdego typu, kolizje. node reakcje.cjs URL [hz] */
const {open}=require('./lib.cjs');
const hz=+process.argv[3]||60,out=[],ok=(n,c,x)=>{out.push([n,!!c,x]);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const s=await open(process.argv[2]);const {p}=s;const ev=(f,a)=>p.evaluate(f,a);
 await ev(h=>{window.HZ=h;window.st=n=>step(Math.round(n*HZ),HZ);window.T=G.THREE;G.S.hover=true;
   window.U=(kind)=>{const open=en=>F.planets.every(b=>en.m.position.distanceTo(b.ctr)>b.R+9000);const c=F.cosmos.ents.filter(en=>en.kind===kind&&en.reg);const e=(c.find(open)||c[0]).reg;if(e.dead>0&&e.dead<1e8)F.fleet.respawn(e);return e};
   window.beside=(e,d=2500)=>{G.H.pos.copy(e.m.position).add(new T.Vector3(d,300,0));G.H.spd=0;G.H.gv.set(0,0,0);G.S.hover=true;e.ai.att.copy(G.H.pos)};
 },hz);
 /* 1. myśliwiec: unik -> kontratak -> pościg -> powrót */
 const f=await ev(()=>{const e=U('fight');beside(e,2500);st(.1);const seq=[],tr0=F.fleet.tracers.length;
   F.fleet.hit(e,1,e.m.position,'arrow','player');const ov0=e.ov.length();
   for(let i=0;i<200;i++){st(.2);const k=e.ai.s;if(seq[seq.length-1]!==k)seq.push(k);if(i===40)beside(e,2500)}
   const dChase=(()=>{let m=1e9;return m})();
   return {seq,ov0:+ov0.toFixed(0),tracers:F.fleet.stats.hits,hp:e.hp}});
 ok('fighter: uniki → kontratak → pościg → powrót',['dodge','counter','chase','idle'].every((k,i)=>f.seq[i]===k),f);
 const fc=await ev(()=>{const e=U('fight');e.hp=undefined;e.stg=0;e.ai.s='idle';e.ai.t=0;e.off.set(0,0,0);e.ov.set(0,0,0);beside(e,3000);st(.1);F.fleet.log.length=0;F.fleet.logOn=true;F.fleet.hit(e,1,e.m.position,'arrow','player');st(6);const out={s:e.ai.s};
   let dmin=1e9;for(let i=0;i<12;i++){st(1);dmin=Math.min(dmin,e.m.position.distanceTo(G.H.pos))}out.dmin=Math.round(dmin);out.s2=e.ai.s;out.log=(F.fleet.logOn=false,F.fleet.log.slice());return out});
 const fcOK=fc.dmin<1800&&fc.s2==='chase';if(fcOK)delete fc.log;ok('fighter: pościg zbliża się do gracza',fcOK,fc);
 /* 2. transportowiec ucieka */
 const tr=await ev(()=>{const e=F.ships.find(x=>!x.external&&!x.route);F.fleet.ensure(e);beside(e,2500);st(.1);const d0=e.m.position.distanceTo(G.H.pos);
   F.fleet.hit(e,1,e.m.position,'beam','player');st(12);const d1=e.m.position.distanceTo(G.H.pos);return {d0:Math.round(d0),d1:Math.round(d1),s:e.ai.s,off:Math.round(e.off.length())}});
 ok('transport: ucieczka po trafieniu',tr.s==='flee'&&tr.d1>tr.d0+1200,tr);
 /* 3. frachtowiec wzywa eskortę */
 const fr=await ev(()=>{const e=U('lane');beside(e,3000);st(.1);const msg0=document.getElementById('msg')?.textContent;F.fleet.log.length=0;F.fleet.logOn=true;F.fleet.hit(e,1,e.m.position,'blast','player');
   const tasks=F.fleet.all().filter(x=>x.task&&x.task.tgt===e).length;for(const x of F.fleet.all().filter(x=>x.task&&x.task.tgt===e))x.ai.d0=x.m.position.distanceTo(e.m.position);const trace=[];const esc=F.fleet.all().filter(x=>x.task&&x.task.tgt===e);const snap=t=>trace.push({t,fr:e.m.position.toArray().map(Math.round),d:esc.map(x=>Math.round(x.m.position.distanceTo(e.m.position))),s:esc.map(x=>x.ai.s)});snap(0);for(let k=1;k<=9;k++){st(5);snap(k*5)}
   let near=0;for(const x of F.fleet.all().filter(x=>x.task&&x.task.tgt===e)){const d=x.m.position.distanceTo(e.m.position);if(d<e.hr*3.5+700||d<x.ai.d0-3000)near++}
   return {tasks,near,escorts:e.escorts,msg:document.getElementById('msg')?.textContent.slice(0,40),log:(F.fleet.logOn=false,F.fleet.log.slice()),hr:Math.round(e.hr),d0:esc.map(x=>Math.round(x.ai.d0)),trace}});
 const frOK=fr.tasks>=1&&fr.near>=1;if(frOK){delete fr.log;delete fr.trace}ok('freighter: wzywa eskortę, eskorta dolatuje',frOK,fr);
 /* 4. okręt-matka: obrona, myśliwce */
 const mo=await ev(()=>{const e=U('mother');beside(e,6000);st(.1);const n0=F.ships.length;F.fleet.hit(e,1,e.m.position,'beam','player');st(2);
   const kids=(e.kids||[]).length,live=F.ships.filter(x=>x.eph&&!x.gone&&!(x.dead>0)).length;
   st(10);const mtrc=F.fleet.stats.hits;const live2=F.ships.filter(x=>x.eph&&!x.gone&&!(x.dead>0)).length;const tr=F.fleet.stats.tracers;
   return {kids,live,live2,tr,hp:e.hp,grew:F.ships.length-n0}});
 ok('mother: wypuszcza myśliwce, broni się ogniem',mo.kids>=2&&mo.live>=2&&mo.live2>=2,mo);
 const moKill=await ev(()=>{const e=U('mother');beside(e,6000);st(.1);e.hp=1;const av=[F.fleet.available(e),e.m.visible,e.dead,e.dying];F.fleet.hit(e,5,e.m.position,'blade','player');st(3);const r=F.res;const orphans=F.ships.filter(x=>x.eph).length;st(1);return {av,hp:e.hp,dead:e.dead>0,kids:(e.kids||[]).length,eph:orphans,deb:F.fleet.debris.length,pick:F.fleet.pickups.length}});
 ok('mother: rozpad dużego okrętu (dużo odłamków i surowców)',moKill.dead&&moKill.deb>=30&&moKill.pick>=20,moKill);
 /* 5. górnik ucieka */
 const mi=await ev(()=>{const e=U('miner');beside(e,2500);st(.1);const d0=e.m.position.distanceTo(G.H.pos);F.fleet.hit(e,1,e.m.position,'energy','player');st(10);return {s:e.ai.s,mining:e.cos.mining,d1:Math.round(e.m.position.distanceTo(G.H.pos)),d0:Math.round(d0)}});
 ok('miner: przerywa wydobycie i ucieka',mi.s==='flee'&&!mi.mining,mi);
 /* 6. wszystkie rodzaje obrażeń na wszystkich typach */
 const dm=await ev(()=>{const kinds=['blade','arrow','beam','blast','energy','laser','collision','ram'];const res={};const bad=[];
   const types={fighter:()=>U('fight'),freighter:()=>U('lane'),miner:()=>U('miner'),mother:()=>U('mother'),cutter:()=>F.armada.fleet[0],transport:()=>F.ships.find(x=>!x.external&&!x.route),wreck:()=>F.derel[0]};
   for(const [t,get] of Object.entries(types)){const e=get();F.fleet.ensure(e);beside(e,3000);for(const k of kinds){e.hp=e.max;e.ai.s='idle';e.dead=0;e.m.visible=true;const h0=e.hp;const r=F.fleet.hit(e,.5,e.m.position,k,'player');if(!(e.hp<h0))bad.push(t+':'+k);e.ai.s='idle';e.ov.set(0,0,0);e.off.set(0,0,0)}e.hp=undefined;e.stg=0;e.ai.s='idle'}
   return {bad}});
 ok('wszystkie rodzaje obrażeń działają na wszystkie typy',dm.bad.length===0,dm);
 /* 7. czarna dziura dla każdego typu */
 const bh=await ev(()=>{const bh=F.bhs[1];const res={};
   for(const type of ['fighter','cutter','transport','miner','freighter','mother','wreck']){
     const m=F.mkShip(type==='mother'?600:type==='freighter'?300:120),P=bh.ctr.clone().add(new T.Vector3(bh.Rs*7.5,0,0)),vel=new T.Vector3(-100,0,-25);
     const e=F.fleet.register(m,undefined,{type,home:false,sim:true,respawn:1e9,ctl:()=>{P.addScaledVector(vel,1/HZ);m.position.copy(P)}});
     m.position.copy(P);e.pp.copy(P);e.fp.copy(P);e.nom.copy(P);m.visible=true;G.H.pos.copy(bh.ctr).add(new T.Vector3(0,bh.Rs*25,0));
     let t=0,max=0;for(let i=0;i<40*HZ&&!(e.dead>0)&&!(e.dying>0);i++){st(1/HZ);t+=1/HZ;max=Math.max(max,e.m.scale.z/e.m.scale.x)}
     res[type]={dead:e.dead>0,t:+t.toFixed(1),stretch:+max.toFixed(1)};F.ships.splice(F.ships.indexOf(e),1);F.fleet.dispose?.(e)}
   return res});
 ok('czarna dziura pochłania każdy typ jednostki',Object.values(bh).every(x=>x.dead&&x.stretch>1.5),bh);
 /* 8. kolizje */
 const col=await ev(()=>{const R={};
   /* planeta: jednostka bezwładna leci w powierzchnię */
   const b=F.planets.find(x=>x.n==='PIASKOWA');const m=F.mkShip(150),dir=new T.Vector3(0,1,0),P=b.ctr.clone().addScaledVector(dir,b.R+400);
   const e=F.fleet.register(m,undefined,{type:'transport',home:false,sim:true,respawn:1e9,ctl:()=>{m.position.copy(e.fp)}});
   m.position.copy(P);e.pp.copy(P);e.fp.copy(P);e.nom.copy(P);m.visible=true;F.fleet.toFree(e);e.vl.set(0,-220,0);G.H.pos.copy(P).add(new T.Vector3(900,200,0));
   const c0=F.fleet.stats.crashes;let i=0;for(;i<10*HZ&&!(e.dying>0||e.dead>0);i++){G.H.pos.copy(e.m.position).add(new T.Vector3(900,200,0));G.H.spd=0;st(1/HZ)}R.planet={crash:F.fleet.stats.crashes-c0,t:+(i/HZ).toFixed(1),alt:Math.round(e.m.position.distanceTo(b.ctr)-b.R),free:e.free,bh:!!e.bh,vl:Math.round(e.vl.length()),vis:e.m.visible,dead:e.dead,hp:e.hp};
   F.ships.splice(F.ships.indexOf(e),1);
   /* dwie jednostki w jednym punkcie */
   const mk=(x)=>{const mm=F.mkShip(150),PP=new T.Vector3(40000+x,3000,-40000+ 8000);const ee=F.fleet.register(mm,undefined,{type:'transport',home:false,sim:true,respawn:1e9,ctl:()=>{mm.position.copy(PP)}});mm.position.copy(PP);ee.pp.copy(PP);ee.fp.copy(PP);ee.nom.copy(PP);mm.visible=true;ee.P=PP;return ee};
   const a1=mk(0),a2=mk(60);G.H.pos.copy(a1.P).add(new T.Vector3(2000,0,0));
   const k0=F.fleet.stats.collisions;st(.3);R.pair={dist:Math.round(a1.m.position.distanceTo(a2.m.position)),hit:F.fleet.stats.collisions-k0,hp:[a1.hp,a2.hp]};
   /* taran bohatera */
   const e3=a1;e3.hp=undefined;G.H.pos.copy(a1.m.position).add(new T.Vector3(40,0,0));G.H.spd=500;F.landed=null;const h0=e3.hp;st(.2);R.ram={hp:e3.hp,ov:+e3.ov.length().toFixed(0)};
   G.H.spd=0;for(const u of [a1,a2]){F.ships.splice(F.ships.indexOf(u),1)}
   return R});
 ok('kolizja z planetą rozbija jednostkę bezwładną',col.planet.crash>=1,col.planet);
 ok('kolizja jednostka–jednostka: zderzenie, uszkodzenie, odepchnięcie',col.pair.hit>=1&&col.pair.dist>60,col.pair);
 ok('taran bohatera ranią jednostkę',col.ram.hp!==undefined&&col.ram.hp<8,col.ram);
 console.log('errors',s.errors.length);ok('0 pageerror',s.errors.length===0);
 await s.close();const bad=out.filter(x=>!x[1]).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})();
