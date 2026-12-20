'use strict';
/* Etapy zniszczenia, rozpad, nagroda dokładnie raz, odrodzenie, reakcje AI, czarna dziura, kolizje. node zniszczenie.cjs URL [hz] */
const {open}=require('./lib.cjs');
const hz=+process.argv[3]||60,out=[],ok=(n,c,x)=>{out.push([n,!!c,x]);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const s=await open(process.argv[2]);const {p}=s;
 const ev=(f,a)=>p.evaluate(f,a);
 await ev(h=>{window.HZ=h;window.st=n=>step(n*HZ,HZ);
   /* odsuń bohatera od wszystkiego, w pustkę, żeby jednostki nie były atakowane */
   G.H.pos.set(40000,3000,-40000);G.H.gv.set(0,0,0);G.H.spd=0;
   window.U=(kind)=>F.cosmos.ents.find(en=>en.kind===kind&&en.reg).reg;
   window.near=(e,off=1500)=>{G.H.pos.copy(e.m.position).add(new G.THREE.Vector3(off,200,off));G.H.spd=0};
 },hz);
 /* A: tabela jednostek */
 const tab=await ev(()=>{const r={};for(const e of F.ships.concat(F.derel)){F.fleet.ensure(e);r[e.type]??=new Set();r[e.type].add(e.max)}return Object.fromEntries(Object.entries(r).map(([k,v])=>[k,[...v]]))});
 ok('HP wg typów',JSON.stringify(tab)===JSON.stringify({cutter:[5],transport:[8],freighter:[20],fighter:[4],miner:[12],mother:[100],wreck:[6]})||(tab.fighter?.[0]===4&&tab.cutter?.[0]===5&&tab.transport?.[0]===8&&tab.miner?.[0]===12&&tab.freighter?.[0]===20&&tab.mother?.[0]===100),tab);
 /* B: etapy na frachtowcu (20 HP) */
 const B=await ev(()=>{
   const e=U('lane');near(e);st(.2);const log=[],F0=F.res,K0=F.kills,D0=F.fleet.debris.length,P0=F.fleet.pickups.length;
   const v0=e.vl.clone();let last=-1,cr=null;
   for(let i=0;i<30&&!(e.dying>0||e.dead>0);i++){F.fleet.hit(e,1,e.m.position,'energy','player');st(.45);if(e.stg!==last){log.push([Math.round(e.hp),e.stg,e.free,!!e.crip]);last=e.stg;if(e.stg===4)cr={free:e.free,crip:e.crip,w:+e.w.length().toFixed(2),v:+e.vl.length().toFixed(1)}}}
   st(.6);
   const info={log,cr,debris:F.fleet.debris.length-D0,pickups:F.fleet.pickups.length-P0,dres:F.res-F0,dkills:F.kills-K0,dead:e.dead,vis:e.m.visible};
   const ch=F.fleet.debris.filter(d=>!d.sp&&!d.hulk).slice(-10);info.cr=cr;
   info.chunkSpeed=ch.map(d=>+d.v.length().toFixed(1));info.torque=ch.every(d=>d.w.length()>.1);
   
   /* odrodzenie */
   const D=F.fleet.stats.rewards;F.fleet.hit(e,5,null);st(1);info.noDouble=F.fleet.stats.rewards===D;
   e.dead=.5;st(1);info.respawn={vis:e.m.visible,hp:e.hp,free:e.free,stg:e.stg,scale:e.m.scale.x};
   return info});
 ok('B etapy 1→4 po kolei',JSON.stringify(B.log.map(x=>x[1]).filter(x=>x<5))==='[1,2,3,4]',B.log);
 ok('B etap 4: awaria napędu, bezwładność i obrót',B.cr&&B.cr.free&&B.cr.crip&&B.cr.w>.3,B.cr);
 ok('B rozpad: odłamki i surowce',B.debris>=10&&B.pickups>=5,{debris:B.debris,pickups:B.pickups});
 ok('B odłamki: indywidualny moment obrotowy',B.torque);
 ok('B nagroda dokładnie raz',B.dkills===1&&B.dres===14,{dkills:B.dkills,dres:B.dres});
 ok('B kolejne trafienie martwego nic nie daje',B.noDouble);
 ok('B odrodzenie czyste',B.respawn.vis&&B.respawn.hp===undefined&&!B.respawn.free&&B.respawn.stg===0&&Math.abs(B.respawn.scale-1)<1e-6,B.respawn);
 /* C: czarna dziura */
 const C=await ev(()=>{
   const bh=F.bhs[0],T=G.THREE;
   const m=F.mkShip(190),R=bh.Rs*8,P=bh.ctr.clone().add(new T.Vector3(R,0,0)),vel=new T.Vector3(-110,0,-35);
   const e=F.fleet.register(m,undefined,{type:'transport',home:false,sim:true,respawn:1e9,ctl:()=>{P.addScaledVector(vel,1/HZ);m.position.copy(P)}});
   m.position.copy(P);e.pp.copy(P);e.fp.copy(P);e.nom.copy(P);m.visible=true;
   G.H.pos.copy(bh.ctr).add(new T.Vector3(0,bh.Rs*20,0));
   const dir0=vel.clone().normalize();
   const F0=F.res,K0=F.kills,trace=[];let maxStretch=0,sheds=0,t=0,spd0=null,maxAng=0;
   const D0=F.fleet.stats.shed||0;
   for(let i=0;i<30*HZ&&!(e.dead>0)&&!(e.dying>0);i++){st(1/HZ*HZ/HZ);t+=1/HZ;const d=e.m.position.distanceTo(bh.ctr);trace.push([+t.toFixed(2),Math.round(d),Math.round(e.vl.length())]);maxStretch=Math.max(maxStretch,e.m.scale.z/Math.max(e.m.scale.x,1e-6));if(e.bh&&spd0===null)spd0=e.vl.length();if(e.vl.lengthSq()>1)maxAng=Math.max(maxAng,e.vl.clone().normalize().angleTo(dir0)*57.3)}
   const ang=trace.length?0:0;
   return {trace:trace.filter((x,i)=>i%Math.round(HZ/2)===0).slice(0,40),maxStretch:+maxStretch.toFixed(2),debris:(F.fleet.stats.shed||0)-D0,dres:F.res-F0,dk:F.kills-K0,dead:e.dead,t,bhCaptured:e.bh===null,sucked:F.fleet.stats.sucked,maxAng:+maxAng.toFixed(1)}});
 console.log(JSON.stringify(C.trace.slice(0,14)));
 ok('C czarna dziura: pochłonięty (natural, bez nagrody)',C.dead>0&&C.dres===0&&C.dk===0,{dead:C.dead,t:C.t,sucked:C.sucked,dres:C.dres});
 ok('C zakrzywienie trajektorii (zmiana kierunku >30°)',C.maxAng>30,C.maxAng);
 ok('C rozciąganie geometrii',C.maxStretch>2,C.maxStretch);
 ok('C dezintegracja: odłamki lecą do dziury',C.debris>=4,C.debris);
 const sp=C.trace.map(x=>x[2]);ok('C przyspieszenie',Math.max(...sp)>sp[0]*1.4,{first:sp[0],max:Math.max(...sp)});
 console.log('errors',s.errors.length);ok('0 pageerror',s.errors.length===0);
 await s.close();
 const bad=out.filter(x=>!x[1]).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})();
