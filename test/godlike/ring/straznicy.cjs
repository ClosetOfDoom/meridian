'use strict';
/* RING: statki konstelacji mijają strażników bokiem, więc nie spychają bohatera sprzed rozmówcy.
   Każdy statek jest prowadzony przez całą trasę obok każdego strażnika swojej konstelacji; liczy się odległość burty od punktu rozmowy.
   node test/godlike/ring/straznicy.cjs http://127.0.0.1:4173/ */
const {open}=require('../../chronicle/gracz.cjs');
(async()=>{const {p,errors,close}=await open(process.argv[2],{w:640,h:360});let bad=0;const ok=(c,m,d)=>{console.log((c?'PASS ':'FAIL ')+m+(d?' '+JSON.stringify(d):''));if(!c)bad++};
 const R=await p.evaluate(()=>{B.hz=30;const {H,S}=G,ships=F.fleet.all().filter(s=>s.c&&s.u!==undefined&&s.v&&!s.route&&!s.external),out=[];
  for(const b of F.beings){if(b.sanct)continue;
   // punkt trasy najbliższy strażnikowi
   const near=ships.map(s=>{let bd=1e9,bu=0,u=0;const P=s.c.path;for(let i=1;i<P.length;i++){const L=P[i].distanceTo(P[i-1]);for(let k=0;k<=8;k++){const d=P[i-1].clone().lerp(P[i],k/8).distanceTo(b.g.position);if(d<bd){bd=d;bu=u+L*k/8}}u+=L}return {s,bd,bu}}).filter(x=>x.bd<b.d.h*3).slice(0,2);
   for(const {s,bd,bu} of near){H.pos.copy(b.g.position);H.pos.y+=9000;H.gv.set(0,0,0);H.spd=0;S.hover=true;s.u=Math.max(0,bu-3500);s.pos=null;let min=1e9,jump=0,o=null;
    for(let i=0;i<30*28;i++){S.hp=100;B.step();const q=s.m.position;if(o&&i>2)jump=Math.max(jump,q.distanceTo(o));o=q.clone();min=Math.min(min,q.distanceTo(b.g.position)-s.m.scale.x*.95)}
    out.push({id:b.d.id,trasa:Math.round(bd),h:b.d.h,min:Math.round(min),skok:Math.round(jump)})}}
  return out});
 ok(R.length>=6,'są trasy przechodzące przez strażników',{n:R.length});
 for(const r of R)ok(r.min>r.h*.9+40&&r.skok<60,r.id+': statek mija strażnika i miejsce rozmowy bez skoku',r);
 ok(!errors.length,'bez błędów strony',errors.length?errors:null);await close();console.log((bad?'FAIL ':'PASS ')+'straznicy'+(bad?': '+bad:''));process.exitCode=bad?1:0})().catch(e=>{console.error(e);process.exit(1)});
