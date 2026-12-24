// RING: ruch precyzyjny w locie. Jeden właściciel prędkości bohatera poza przelotem i dopalaczem (F.hover).
// Tryby (F.hover.mode):
//  CRUISE  przelot (pierścień ciągnie do przodu; liczy go jak dotąd game.js)     BRAKE   przytrzymane S: świadome hamowanie do zera
//  HOVER   zawis: kasuje niechciany ruch, dorównuje prędkości ruchomego celu       MOVE    zawis + WASD / góra / dół (6 kierunków)
//  DRIFT   swobodny dryf po orbicie (silniki stop, styczna prędkość orbitalna)     HOLD    stabilizacja na żądanie (rozmowa, lądowisko)
// Grawitacja nie jest wyłączana globalnie: poniżej FLOOR nad planetą zawis dalej opada do lądowania, czarne dziury ciągną zawsze,
// a orbita, skok i start przechodzą bez hamowania (warunki w steady()).
//
// Klawisze: SPACJA krótko = zawis / lot, SPACJA przytrzymana w zawisie = w górę, C = w dół (także X pada). Lewy Ctrl odpada:
// Ctrl+W zamyka kartę przeglądarki i strona nie może tego zablokować, a „w dół i naprzód” to zwykły ruch przy statku.
//
//  F.hover.hold({owner,target?,offset?}) stabilizuje względem punktu albo ruchomego obiektu (Object3D, {position}, ()=>Vector3)
//  F.hover.aim(owner,offset) przesuwa punkt docelowy, F.hover.release(owner) oddaje sterowanie (zostaje zawis)
// Wszystkie całki są ścisłe (wykładnicze), więc droga hamowania i dryf nie zależą od liczby klatek na sekundę.
import * as T from 'three';
export const RULE={move:78,near:36,nearPass:60,rateGo:5.5,rateStop:8,spd:3.1,gv:2.6,brakeSpd:3.3,brakeGv:2.6,floor:350,refR:150,refOut:340,refSlow:45,cone:.8,omega:6,tap:.2};
export function hover(G,F){
 const {H,S,keys}=G,V=()=>new T.Vector3(),v=V(),tgt=V(),d=V(),ref={o:null,p:V(),k:0,stay:null,stayT:0},holds=new Map();
 const st={mode:'CRUISE',on:false,holding:null,braking:false,latch:false,sp:null,spT:0,scan:0,entry:0,orbit:0,relV:V(),near:false,shown:0,since:0};
 // ściśle: x += całka z prędkości gasnącej do celu tv w tempie r
 function ease(vel,tv,r,dt,out,slow){const k=Math.exp(-r*dt);out.addScaledVector(tv,dt*slow).addScaledVector(d.subVectors(vel,tv),(1-k)/r*slow);vel.copy(tv).add(d.multiplyScalar(k))}
 const free=()=>S.mode==='free'&&!F.landed&&!F.dock&&!S.over&&!F.life?.trip;
 const posOf=(t,out)=>{const p=typeof t==='function'?t():t?.isObject3D?t.getWorldPosition(out):t?.isVector3?t:t?.position||t?.m?.position;return p&&Number.isFinite(p.x+p.y+p.z)?out.copy(p):null};
 // ————— spacja —————
 // krótko: przełącza zawis (jak dotąd, od razu na wciśnięcie); przytrzymana w zawisie: wznoszenie (zawis zostaje)
 function space(){
  if(F.talk||window.__PAUSE||S.over)return;
  if(!free()){S.hover=!S.hover;return}
  if(!S.hover){S.hover=true;st.sp=null;st.entry=.5;st.since=0;st.shown++}
  else{S.hover=false;st.sp='tap';st.spT=0}
 }
 function readSpace(dt){
  if(!st.sp)return 0;
  if(!keys.Space||!free()){st.sp=null;return 0}
  st.spT+=dt;if(st.sp==='tap'&&st.spT>=RULE.tap){st.sp='rise';S.hover=true}
  return st.sp==='rise'?1:0
 }
 // ————— dorównanie prędkości: statek, wrak, konwój, stacja —————
 // obiekt szybki łapiemy tylko świadomie (wejście w zawis albo hamowanie, cel przed bohaterem); wolny po chwili w pobliżu
 function each(fn){for(const e of F.targetsNear?.()||[]){if(!e.m?.visible||e.dead>0||e.dying>0||e.suck>0)continue;fn(e.m,F.shipRad?.(e)??40,e.m.position)}F.solids?.each?.((o,c,r)=>{if(o?.m?.position)fn(o.m,r,c)})}
 function pick(dt,want){
  if(ref.o){const p=posOf(ref.o,d),gone=!p||ref.o.visible===false||p.distanceTo(H.pos)-ref.r>RULE.refOut;if(gone)drop()}
  if((st.scan-=dt)>0&&!want)return;st.scan=.2;if(ref.o&&!want)return;
  let best=null,bd=RULE.refR,br=0;
  each((m,r,c)=>{const g=d.subVectors(c,H.pos).length();if(g-r<bd&&(!want||g<r*1.3||d.dot(G.fwd)/g>RULE.cone||g-r<60)){bd=g-r;best=m;br=r}});
  if(!best){ref.stay=null;if(want&&!ref.o)drop();return}
  if(want){if(ref.o!==best){ref.o=best;ref.r=br;ref.p.copy(best.position);ref.k=0}return}
  if(bd>RULE.nearPass)return; // przelatujący obok statek nie porywa bohatera; musi być tuż przy nim
  if(ref.stay!==best){ref.stay=best;ref.stayT=0;ref.sp=(ref.sp||V()).copy(best.position);return}
  ref.stayT+=.2;const sp=ref.sp.distanceTo(best.position)/ref.stayT;
  if(ref.stayT>.5&&sp<RULE.refSlow){ref.o=best;ref.r=br;ref.p.copy(best.position);ref.k=0;ref.stay=null}
 }
 function drop(){if(ref.o&&ref.k>.5)v.addScaledVector(st.relV,.35);ref.o=null;ref.k=0;ref.stay=null;st.relV.set(0,0,0)}
 function follow(dt){
  if(!ref.o||!posOf(ref.o,d)){ref.o=null;return}
  tgt.subVectors(d,ref.p);ref.p.copy(d);
  if(tgt.length()>Math.max(60,1600*dt)){drop();return}   // przeskok celu (mapa, odrodzenie) to nie ruch
  ref.k=Math.min(1,ref.k+dt/.45);const k=ref.k*ref.k*(3-2*ref.k);H.pos.addScaledVector(tgt,k);if(dt>0)st.relV.copy(tgt).multiplyScalar(1/dt)
 }
 // ————— stabilizacja na żądanie —————
 // punkt docelowy = tam, gdzie bohater sam by się zatrzymał (droga v/ω), więc wyhamowanie jest wykładnicze i bez cofania
 function hold({owner='?',target=null,offset=null}={}){
  const h={owner,target,off:V(),x:V(),u:V(),p:V(),ok:true};const p=target&&posOf(target,h.p);
  h.u.copy(G.fwd).multiplyScalar(H.spd).add(H.gv).add(v);if(p&&h.base===undefined)h.p.copy(p);
  h.off.copy(h.u).multiplyScalar(1/RULE.omega);if(h.off.length()>90)h.off.setLength(90);h.off.add(H.pos);if(p)h.off.sub(h.p);if(offset)h.off.copy(offset);
  holds.delete(owner);holds.set(owner,h);H.spd=0;H.gv.set(0,0,0);v.set(0,0,0);if(free())S.hover=true;st.sp=null;return h}
 const aim=(owner,off)=>{const h=holds.get(owner);if(h)h.off.copy(off);return !!h};
 function release(owner){const h=holds.get(owner);if(!h)return false;holds.delete(owner);if(!holds.size&&free()){v.copy(h.u).clampLength(0,40);S.hover=true;st.latch=!!keys.KeyS;ref.o=null}return true}
 function holdStep(dt,h){
  const moving=h.target&&posOf(h.target,d);
  if(h.target){if(!moving){h.ok=false}else{tgt.subVectors(d,h.p);if(tgt.length()<Math.max(80,2500*dt))H.pos.add(tgt);h.p.copy(d)}}
  // sprężyna krytyczna w układzie celu, rozwiązanie dokładne
  const w=RULE.omega,e=Math.exp(-w*dt);tgt.copy(h.off);if(h.target)tgt.add(h.p);
  h.x.subVectors(H.pos,tgt);d.copy(h.u).addScaledVector(h.x,w);
  H.pos.copy(tgt).addScaledVector(h.x,e).addScaledVector(d,dt*e);
  h.u.copy(d).multiplyScalar(1-w*dt).addScaledVector(h.x,-w).multiplyScalar(e);
  H.spd=0;H.gv.set(0,0,0);v.set(0,0,0);H.boost*=Math.exp(-4*dt)}
 // ————— krok lotu; true = prędkość i pozycja policzone tutaj —————
 function drive(dt,{thr=0,str=0,boosting=false,lk=false}){
  const h=[...holds.values()].pop()||null;st.holding=h?h.owner:null;st.since+=dt;
  if(h){st.mode='HOLD';st.on=true;st.braking=false;F.stellar?.advance?.(dt,false,0);holdStep(dt,h);return true}
  const rise=readSpace(dt),pend=st.sp==='tap',sink=lk&&keys.KeyC?1:0;
  if(thr>=0)st.latch=false;
  const hov=(S.hover||pend||!!F.aureola?.levitating)&&!boosting;st.on=hov;
  st.braking=!hov&&!boosting&&lk&&thr<0&&F.megaT<=0&&!F.lift;
  if(!hov&&!st.braking){
   if(ref.o)drop();if(v.lengthSq()>1){tgt.set(0,0,0);ease(v,tgt,2.2,dt,H.pos,S.slow)}else v.set(0,0,0);
   st.mode='CRUISE';st.near=false;return false}
  F.stellar?.advance?.(dt,false,0);H.boost+=(0-H.boost)*(1-Math.exp(-3*dt));
  // przelot gaśnie do zera
  {const r=st.braking?RULE.brakeSpd:RULE.spd,k=Math.exp(-r*dt);H.pos.addScaledVector(G.fwd,H.spd*(1-k)/r*S.slow);H.spd*=k;if(H.spd<1)H.spd=0}
  if(st.braking){
   if(str){tgt.copy(G.right).multiplyScalar(-str*RULE.move)}else tgt.set(0,0,0);ease(v,tgt,RULE.rateGo,dt,H.pos,S.slow);
   pick(dt,H.spd<160);follow(dt);st.mode='BRAKE';
   if(H.spd<4&&H.gv.length()<6){S.hover=true;st.latch=true;st.since=0;st.shown++}
   return true}
  st.entry=Math.max(0,st.entry-dt);if(st.orbit>.35||F.nearB){if(ref.o)drop()}else{pick(dt,st.entry>0&&!ref.o);follow(dt)}
  const back=st.latch?0:Math.min(0,thr),fz=Math.max(0,thr)+back,fy=rise-sink;
  st.near=!!ref.o||!!F.nearB;
  tgt.copy(G.fwd).multiplyScalar(fz).addScaledVector(G.right,-str).addScaledVector(G.up,fy);
  const go=tgt.lengthSq()>.01;if(go)tgt.normalize().multiplyScalar(st.near?Math.max(RULE.near,Math.min(RULE.move,(F.nearB?.d.h||0)*.6)):RULE.move);
  ease(v,tgt,go?RULE.rateGo:RULE.rateStop,dt,H.pos,S.slow);if(!go&&v.lengthSq()<.04)v.set(0,0,0);
  st.mode=go?'MOVE':st.orbit>.35?'DRIFT':'HOVER';return true}
 // wołane przez F.post przed całkowaniem pól: czy pierścień trzyma bohatera przeciw grawitacji planety; tłumi pęd obcy
 function steady(dt,{alt,hole,share}){
  st.orbit=share;
  if(holds.size)return true;
  if(!(st.on||st.braking)||F.megaT>0||F.depart||F.lift||!(alt>RULE.floor))return false;
  if(F.sling?.budget>20)return false;
  if(st.on&&share>.35)return false;                       // świadomy dryf po orbicie
  if(hole)return st.on&&H.spd<1&&H.gv.lengthSq()<1;       // przy czarnej dziurze pęd zostaje: ucieczka wymaga dopalacza
  H.gv.multiplyScalar(Math.exp(-(st.braking?RULE.brakeGv:RULE.gv)*dt));if(H.gv.lengthSq()<.02)H.gv.set(0,0,0);return true}
 // wysokość dla progu lądowania: liczona od promienia planety, ale nad płaskowyżem decyduje teren (inaczej zawis wisiał nad górami bez końca)
 function clear(b,nd,heightAt){if(!b||!(nd<b.R*.2)||b.made&&b.birth<1)return nd;const c=nd+b.R*(b.size??1)-heightAt(b,d.subVectors(H.pos,b.ctr).normalize());return c<230?Math.min(c,nd):nd}
 function reset(){holds.clear();v.set(0,0,0);ref.o=ref.stay=null;ref.k=0;st.sp=null;st.latch=false;st.braking=false;st.mode='CRUISE'}
 return {clear,drive,steady,space,hold,aim,release,reset,st,v,RULE,get mode(){return st.mode},get on(){return st.on||!!st.holding},get holding(){return st.holding},get ref(){return ref.o},
  held:o=>holds.get(o)||null,get speed(){return v.length()}}
}
