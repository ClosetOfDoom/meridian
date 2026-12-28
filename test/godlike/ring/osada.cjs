'use strict';
/* RING: Słoneczna Kopuła osłania strażnika osady. Ci sami trzej napastnicy stoją przy strażniku 1 s bez kopuły i 2 s pod kopułą
   (prawdziwe F + Q); liczy się procent strażnika z panelu i energia pierścienia. Potem kopuła gaśnie i ciosy wracają.
   node test/godlike/ring/osada.cjs http://127.0.0.1:4173/ */
const {open}=require('../../chronicle/gracz.cjs');
(async()=>{const {p,errors,close}=await open(process.argv[2],{inv:false,w:800,h:450});let bad=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)bad++};
 const R=await p.evaluate(()=>{const {H,S}=G,A=F.aureola,o={};B.hz=30;F.life.travel(0);B.step(900);F.life.hour(12);B.step(20);B.hz=60;
  const z=F.life.zone,chief=z.people[0];H.pos.copy(chief.world);B.step(4);B.key('Digit7');B.step(4);const foes=z.people.filter(x=>x.raid);o.n=foes.length;
  const pct=()=>{const m=/Strażnik (\d+)%/.exec(document.body.innerText);return m?+m[1]:null};
  const press=t=>{for(let i=0;i<t*60;i++){foes.forEach((f,k)=>{f.x=(k-1)*4;f.z=24;f.stun=0;f.warn=0;f.cool=9});for(const m of z.people)if(!m.person&&!m.raid&&m.hostile&&m.hp>0)m.hp=0;/* drapieżnik z dżungli gryzłby kopułę (7 × 1,5), a mierzymy trzech napastników */H.pos.lerp(chief.world,.2);S.hp=100;B.step(1)}};
  for(const m of z.sky.actors)if(m.hostile)m.hp=0;/* manty atakują bohatera, nie strażnika */press(.2);o.a=pct();press(1);o.b=pct();
  B.down('KeyF');press(.4);B.down('KeyQ');B.up('KeyQ');press(1);o.dome=A.st.dome&&A.covers(chief.world);A.st.energy=100;o.c=pct();const e=A.st.energy;press(2);o.d=pct();o.cost=e-A.st.energy;
  B.up('KeyF');press(1);o.off=!A.st.dome;o.e=pct();press(.5);o.f=pct();return o});
 ok(R.n===3&&R.a!==null,'napad: trzech napastników, panel pokazuje stan strażnika '+JSON.stringify(R));
 ok(R.a-R.b>=20,'bez kopuły strażnik traci stan: '+R.a+'% → '+R.b+'%');
 ok(R.dome&&R.c-R.d<=1,'pod kopułą nie traci: '+R.c+'% → '+R.d+'%');
 ok(R.cost>38&&R.cost<50,'osłona kosztuje energię: kopuła 26 + napastnicy 18 = '+R.cost.toFixed(1));
 ok(R.off&&R.f!==null&&R.e-R.f>=10,'po zgaśnięciu kopuły ciosy wracają: '+R.e+'% → '+R.f+'%');
 ok(!errors.length,'bez błędów strony '+errors.slice(0,2));await close();console.log((bad?'FAIL ':'PASS ')+'osada');process.exitCode=bad?1:0})().catch(e=>{console.error('FAIL',e);process.exit(1)});
