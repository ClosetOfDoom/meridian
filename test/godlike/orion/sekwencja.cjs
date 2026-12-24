'use strict';
/* Pełna sekwencja u Oriona prawdziwymi klawiszami przy 30, 60 i 120 klatkach/s:
   dolot (W, mysz) → zawis (spacja) → lądowanie → marsz schodami (W) → T → rozmowa i zadanie (cyfry) → E, odlot (W) bez ponownego ściągnięcia.
   Mierzy: czas marszu (< 25 s), stopy bohatera i Oriona na posadzce, kadr rozmowy, stały punkt odniesienia (stojący bohater nie dryfuje).
   node test/godlike/orion/sekwencja.cjs http://127.0.0.1:4173/ [30,60,120] */
const {run}=require('./lib.cjs');const HZ=(process.argv[3]||'30,60,120').split(',').map(Number);
run('orion/sekwencja',async({p,ok})=>{
 for(const hz of HZ){
  const r=await p.evaluate(hz=>{const s=SC,T=G.THREE,r={hz},{S,H}=G,o=s.be;B.hz=hz;const N=t=>Math.round(t*hz);
   if(F.quest)F.quest=null;o.qd=0;
   F.restorePos({layout:F.LAYOUT,abs:W(260,180,1700).toArray()});S.hover=true;B.step(N(.5));r.start={near:F.near===s.W,landed:F.landed?.n||null};
   /* dolot: W + mysz na taras, zawis spacją 60 j. nad nim */
   const over=()=>W(0,42,340);B.hover(false);B.down('KeyW');let t=0;const t0=B.t;while(B.t-t0<60&&H.pos.distanceTo(over())>70){B.turn(over(),.3);B.step()}B.up('KeyW');B.hover(true);B.step(N(2.5));r.fly=+(B.t-t0).toFixed(1);r.hover={p:LA(),v:+(H.spd+H.gv.length()).toFixed(1),landed:F.landed?.n||null};
   /* lądowanie: puszczony zawis, kamera w dół na taras */
   B.hover(false);const t1=B.t;let vmax=0;while(B.t-t1<20&&!F.landed){B.turn(W(0,-30,330),.3);B.step();vmax=Math.max(vmax,H.spd+H.gv.length())}r.land={t:+(B.t-t1).toFixed(1),n:F.landed?.n||null,p:LA(),hp:S.hp};B.step(N(1.2));
   if(!F.landed)return r;
   /* stanie: brak dryfu */
   const a=L();B.step(N(2));r.drift=+L().distanceTo(a).toFixed(3);
   /* marsz: najpierw u stóp schodów, potem na wprost do miejsca rozmowy */
   const t2=B.t;let low=1e9,wall=-1e9;const ft=[];const go=(x,z,stop)=>{const to=()=>W(x,L().y,z);B.down('KeyW');while(B.t-t2<60&&H.pos.distanceTo(to())>stop){B.turn(to(),.3);B.step();const q=L();low=Math.min(low,q.y-s.P.floor(q.x,q.z,true));wall=Math.max(wall,inside().d);if(q.z<235&&q.z>205||q.z<180)ft.push(Math.min(...feet()))}B.up('KeyW')};
   go(0,262,8);go(0,112,6);r.walk=+(B.t-t2).toFixed(1);B.step(N(.8));r.at=LA();r.low=+low.toFixed(2);r.wall=wall;ft.sort((a,b)=>a-b);r.feet={min:+ft[0].toFixed(2),p10:+ft[ft.length*.1|0].toFixed(2),med:+ft[ft.length>>1].toFixed(2),p90:+ft[ft.length*.9|0].toFixed(2)};r.idle=+Math.min(...feet()).toFixed(2);
   /* Orion: podeszwy (najniższy punkt siatki po skórowaniu) względem podium */
   {o.g.updateMatrixWorld(true);let m=1e9;const v=new T.Vector3();o.m.traverse(q=>{if(!q.isSkinnedMesh)return;const n=q.geometry.attributes.position.count;for(let i=0;i<n;i+=3){q.getVertexPosition(i,v).applyMatrix4(q.matrixWorld);m=Math.min(m,s.local(v,v).y)}});r.orion=+m.toFixed(2)}
   for(let i=0;i<N(1);i++){B.turn(W(0,70,0),.3);B.step()}
   r.near=F.nearB?.d.id||null;B.key('KeyT');B.step(N(2.2));const d=B.dlg();r.talk=d&&{who:d.who,op:d.op,fit:d.fit};
   {const c=G.camera;c.updateMatrixWorld();const P=v=>{const q=v.project(c);return [+q.x.toFixed(2),+q.y.toFixed(2),q.z<1]};r.head=P(W(0,o.d.h*.86,0));r.hero=P(H.pos.clone().addScaledVector(s.up,2));const cl=s.local(c.position,new T.Vector3()),q={x:0,z:0};let m=1e9;for(const b of s.P.solids)if(cl.y<b.y1&&cl.y>b.y0)m=Math.min(m,s.P.side(b,cl.x,cl.z,q));r.cam={p:cl.toArray().map(v=>+v.toFixed(1)),clear:+Math.min(m,cl.y-s.P.floor(cl.x,cl.z)).toFixed(1)}}
   return r},hz);
  ok(r.hover?.landed===null&&r.hover.v<12&&r.fly<60,`${hz} Hz: dolot i zawis nad tarasem`,{fly:r.fly,...r.hover});
  ok(r.land?.n==='SANKTUARIUM ORIONA'&&r.land.t<20&&r.land.hp>0,`${hz} Hz: lądowanie na tarasie`,r.land);
  ok(r.drift<.05,`${hz} Hz: stojący bohater nie dryfuje`,r.drift);
  ok(r.walk<25&&Math.abs(r.at?.[2]-112)<12&&Math.abs(r.at[0])<12,`${hz} Hz: dojście do Oriona w < 25 s`,{t:r.walk,at:r.at});
  ok(r.low>=0&&r.wall<=-.5,`${hz} Hz: w marszu nigdy pod posadzką ani w ścianie`,{low:r.low,wall:r.wall});
  ok(r.feet?.min>-1.2&&r.feet.med<1.6,`${hz} Hz: stopy bohatera przy posadzce i na stopniach`,{...r.feet,idle:r.idle});
  ok(Math.abs(r.orion)<1.5,`${hz} Hz: Orion stoi stopami na podium`,r.orion);
  ok(r.near==='orion'&&r.talk?.who==='orion'&&r.talk.op.length>0&&r.talk.fit,`${hz} Hz: T otwiera rozmowę`,r.talk);
  ok(r.head?.[2]&&Math.abs(r.head[0])<.95&&Math.abs(r.head[1])<.95&&r.hero[2]&&Math.abs(r.hero[0])<.95&&Math.abs(r.hero[1])<.95&&r.cam.clear>1,`${hz} Hz: w kadrze głowa Oriona i bohater, obiektyw poza bryłami`,{head:r.head,hero:r.hero,cam:r.cam});
  const q=await p.evaluate(hz=>{const r={ops:[]};let d=B.dlg();for(let i=0;i<14&&!F.quest;i++){if(!d){B.step(hz);B.key('KeyT');B.step(4);d=B.dlg();if(!d)break}r.ops.push(d.op);let k=d.op.findIndex(o=>/czym innym/.test(o));if(k<0)k=d.op.findIndex(o=>/pomoc|zadani|trzeba|zrobi|Przyjm|Pomo|Zgoda|Wchodz/i.test(o));if(k<0)k=0;B.key('Digit'+(k+1));B.step(4);d=B.dlg()}
   r.quest=F.quest&&{who:F.quest.b.d.id,type:F.quest.type,need:F.quest.need};if(F.talk){B.key('Escape');B.step(4)}r.closed=!F.talk;
   /* odlot */
   const s=SC;B.key('KeyE');for(let i=0;i<3*hz&&F.landed;i++)B.step();r.off=!F.landed;const t0=B.t;B.down('KeyW');B.down('ShiftLeft');let re=0;const to=W(-500,900,2600);while(B.t-t0<25&&G.H.pos.distanceTo(s.O)<2700){B.turn(to,.3);B.step();if(F.landed)re++}act();r.re=re;r.away=Math.round(G.H.pos.distanceTo(s.O));r.t=+(B.t-t0).toFixed(1);B.step(hz);r.near=F.near?.n;r.dep=F.depart?.n||null;return r},hz);
  ok(q.quest?.who==='orion'&&q.closed,`${hz} Hz: zadanie od Oriona przyjęte w rozmowie`,{q:q.quest,ops:q.quest?q.ops.length:q.ops});
  ok(q.off&&q.re===0&&q.away>=2700&&q.near!=='SANKTUARIUM ORIONA'&&q.dep!=='SANKTUARIUM ORIONA',`${hz} Hz: odlot bez ponownego ściągnięcia`,{off:q.off,re:q.re,away:q.away,t:q.t,near:q.near,dep:q.dep});
 }
});
