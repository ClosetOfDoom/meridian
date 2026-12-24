// ROJE METEORÓW: rzadkie, zapowiedziane przeloty skał prosto w stronę bohatera (do uniknięcia i do Kradzieży Pędu, motion/gravity-grip.js).
// Skały są pożyczone z istniejących pól (dalekie od bohatera) i po przelocie wracają na swoje orbity, więc liczba obiektów się nie zmienia.
// Lot: do RULE.lock sekund przed bohaterem lekko koryguje kurs, potem leci prosto; krok w bok w zawisie wystarcza, żeby ją minąć.
// Własny generator losowy: nie zużywa Math.random, więc testy z ustalonym ziarnem widzą ten sam świat. Przy ?test=1 roje startują tylko na żądanie.
import * as T from 'three';
export const RULE={first:[70,120],every:[170,300],warn:2.6,dist:2300,speed:[310,370],life:14,lock:1.25,turn:.16,size:[13,30]};
export function meteors(G,F){
 const {S,H}=G,V=()=>new T.Vector3(),list=[],a=V(),b=V(),u=V(),r=V(),test=new URLSearchParams(location.search).get('test')==='1';
 let seed=test?20477:Date.now()|0;const R=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296,rnd=(x,y)=>x+(y-x)*R();
 const st={t:rnd(...RULE.first),queue:0,qt:0,first:false,dir:V(),count:0,passed:0,off:test,force:false};
 // spokojny lot: bez fabuły, bossa, lądowania, planety tuż obok, czarnej dziury i przy sporym zapasie życia
 const calm=()=>S.mode==='free'&&S.running!==false&&!S.over&&!F.landed&&!F.dock&&!F.talk&&!F.life?.trip&&!F.depart&&!F.finale&&!F.storyRaid&&!F.yard&&!(F.boss&&F.boss.state!=='dead')&&!(F.near&&F.alt<F.near.R*.45)&&!(F.bhs||[]).some(h=>h.ctr.distanceTo(H.pos)<h.Rs*9)&&S.hp>35;
 const blocked=(p0,p1)=>(F.planets||[]).some(w=>{if(w.absT>0)return false;a.subVectors(p1,p0);const t=Math.min(1,Math.max(0,b.subVectors(w.ctr,p0).dot(a)/a.lengthSq()));return b.copy(p0).addScaledVector(a,t).distanceTo(w.ctr)<w.R*1.25});
 // kierunek nadlatywania: z przodu kadru, z boku lub lekko z góry, żeby gracz widział skałę
 function course(){for(let k=0;k<12;k++){const an=rnd(-.75,.75)+(k>7?Math.PI:0),el=rnd(-.12,.38);u.copy(G.fwd).multiplyScalar(Math.cos(an)).addScaledVector(G.right,Math.sin(an)).addScaledVector(G.up,Math.sin(el)).normalize();
  if(!blocked(r.copy(H.pos).addScaledVector(u,RULE.dist),H.pos)){st.dir.copy(u);return true}}return false}
 function borrow(){const A=G.A,n0=(R()*A.length)|0;for(let k=0;k<A.length;k++){const o=A[(n0+k)%A.length];if(o.alive&&!o.grip&&!o.fx&&o.s>=RULE.size[0]&&o.s<=RULE.size[1]&&o.p.distanceTo(H.pos)>2600)return o}return null}
 const home=o=>o.plane?{a:o.a,rr:o.rr,y:o.y,rate:o.rate,rz:o.rz||0}:{a:o.a,rr:o.rr,orb:o.orb,py:o.p.y};
 function launch(aim=true){const o=borrow();if(!o)return null;const f={o,v:V(),off:V(),t:0,home:home(o),sp:rnd(...RULE.speed),aim,locked:false,gone:false};
  o.grip=1;o.p.copy(H.pos).addScaledVector(st.dir,RULE.dist);if(!aim){o.p.addScaledVector(G.right,rnd(-160,160)).addScaledVector(G.up,rnd(-90,90));f.off.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(rnd(70,150))}
  f.v.copy(H.pos).add(f.off).sub(o.p).normalize().multiplyScalar(f.sp);list.push(f);return f}
 function back(f){const o=f.o,h=f.home;o.grip=0;o.mine=false;o.a=h.a;o.rr=h.rr;if(o.plane){o.y=h.y;o.rate=h.rate;o.rz=h.rz}else{o.orb=h.orb;o.p.y=h.py}}
 // skała przejęta przez chwyt: dalej prowadzi ją gravity-grip.js i tam wraca na orbitę
 function forget(o){const i=list.findIndex(f=>f.o===o);if(i>=0)list.splice(i,1)}
 function start(n=0){if(!course())return false;st.count++;st.queue=n||(R()<.35?1:2+((R()*3)|0));st.first=true;st.qt=RULE.warn;
  G.msg?.(st.queue>1?'RÓJ METEORÓW':'SAMOTNA SKAŁA',st.queue>1?'nadlatują w twoją stronę · V zatrzymuje skałę':'leci prosto na ciebie · V zatrzymuje ją dłonią');G.AU?.tone?.(520,340,.5,'triangle',.10);return true}
 function update(dt){
  if(!st.off&&!list.length&&!st.queue&&calm()&&(st.t-=dt)<=0){st.t=rnd(...RULE.every);if(!start())st.t=12}
  if(st.queue>0){if(!calm()&&!st.force)st.queue=0;else if((st.qt-=dt)<=0){st.qt=rnd(.7,1.3);st.queue--;launch(st.first);st.first=false}}
  for(let i=list.length-1;i>=0;i--){const f=list[i],o=f.o;f.t+=dt;if(!o.alive){o.grip=0;list.splice(i,1);continue}
   a.copy(H.pos).add(f.off).sub(o.p);const l=a.length()||1,al=a.dot(f.v)/f.sp;
   if(!f.locked){if(l/f.sp<RULE.lock||al<0)f.locked=true;else{ // ograniczony skręt: kąt na sekundę, niezależny od Hz
     u.copy(f.v).normalize();a.multiplyScalar(1/l);const an=Math.acos(Math.min(1,Math.max(-1,u.dot(a)))),k=an>1e-5?Math.min(1,RULE.turn*dt/an):1;f.v.copy(u.lerp(a,k).normalize()).multiplyScalar(f.sp)}}
   o.p.addScaledVector(f.v,dt);if(al<-o.s-20&&!f.gone){f.gone=true;st.passed++}
   if(F.vfx&&o.p.distanceTo(G.camera.position)<3600)for(let k=0;k<Math.min(4,Math.ceil(120*dt));k++){b.set(rnd(-1,1),rnd(-1,1),rnd(-1,1)).normalize().multiplyScalar(o.s*.8).add(o.p);
    F.vfx.add.emit(b.x-f.v.x*dt*R(),b.y-f.v.y*dt*R(),b.z-f.v.z*dt*R(),f.v.x*.06,f.v.y*.06,f.v.z*.06,rnd(.6,1.3),o.s*.5,o.s*.06,1,rnd(.32,.62),.14,.7,0,2,0,0,0,.6)}
   if(f.t>RULE.life||f.gone&&al<-1700||(F.planets||[]).some(w=>!(w.absT>0)&&o.p.distanceTo(w.ctr)<w.R*1.02)){back(f);list.splice(i,1)}}}
 function reset(){for(const f of list.splice(0))back(f);st.queue=0;st.force=false}
 return {list,st,RULE,update,start,launch,forget,reset,calm,course}
}
