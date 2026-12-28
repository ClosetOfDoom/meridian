/* WALKA W POWIETRZU (F.aerial): ruch bohatera w czasie ciosu, uniku i szarży w locie. Obrażeń nie liczy: zadaje je klinga i fala ciosu
   (motion/blade-contact.js) albo sztuki z motion/style.js; ten moduł doprowadza bohatera tam, gdzie widoczne ostrze naprawdę sięga celu.
   Jedna prędkość v na cały manewr: na wejściu bierze pęd przelotu, zawisu i grawitacji, na wyjściu go oddaje (H.spd + F.hover.v), więc
   lot niczego nie gubi i nie skacze. Zero teleportów: także mrugnięcie bojowe to ruch ciągły, tylko bardzo szybki.

     LPM w locie       cios w stronę ruchu (A/D w bok, W pchnięcie z doskokiem, S albo SPACJA w górę, C w dół; bez klawisza zwykła seria)
     LPM, cel dalej    doskok: prowadzenie na punkt spotkania liczone z prędkości celu (GAP..REACH; na lock-onie dalej)
     po ciosie         trzymanie dystansu do celu przez okno serii; A/D okrąża, S albo dopalacz odrywa
     X + W             mrugnięcie bojowe do celu (do BLINK j.), bez celu krótki zryw            X + A/D   beczka w bok (wokół celu, gdy jest)
     Z                 szarża na cel albo z góry w ziemię; po trafieniu bohater przelatuje obok i zachowuje pęd
   Prawo prowadzenia: najmniejsze przyspieszenie, które w czasie τ daje zadane położenie i prędkość, a = 6Δp/τ² − (4v₀+2v₁)/τ,
   całkowane krokiem 1/240 s, więc tor nie zależy od liczby klatek. */
import * as T from 'three';
import {moves} from './duel.js';
export const RULE={gap:9,near:26,reach:420,lockReach:760,cone:.24,blink:920,blinkT:.13,step:44,stepT:.15,rollT:.42,roll:62,orbit:125,hold:.32,
 charge:{range:3200,min:950,max:2400,acc:5200,turn:7.5,life:2.4,ground:2600,dmg:5}};
const {clamp,smoothstep}=T.MathUtils,H1=1/240;
export function aerial(G,F){
 const {S,H,keys}=G,W=F.W,V=()=>new T.Vector3(),v=V(),d=V(),e=V(),u=V(),w=V(),tv=V(),n=V(),qa=new T.Quaternion(),mx=new T.Matrix4();
 const st={kind:'',roll:0,count:{lunge:0,intercept:0,blink:0,roll:0,charge:0,hit:0,ground:0,directed:0},ghost:0,last:null};
 let m=null;
 const flying=()=>S.mode==='free'&&!F.landed&&!F.dock&&!S.over&&!F.talk&&!F.life?.trip&&!F.swim&&!F.jcOn&&!(F.megaT>0)&&!F.depart&&!(F.lift>0)&&!F.hover?.holding&&!F.nearB;
 const ready=()=>flying()&&W.wpn===0&&!S.aim&&!F.aureola?.levitating&&!F.grav?.busy&&H.spd<3000;
 // ————— cel: zawsze ten sam, który pokazuje znacznik (motion/aim.js) —————
 const target=()=>F.aim?.focus?.()||null;
 const posOf=t=>F.aim.posOf(t.kind,t.o),radOf=t=>t.kind==='ship'?F.fleet.rad(t.o)*.93:t.kind==='beast'?t.o.L*.3:t.kind==='mob'?4.5*(t.o.sc||1):7;
 const alive=t=>F.aim.good(t.kind,t.o);
 // prędkość celu z jego kolejnych położeń; przeskok (odrodzenie, mapa) to nie prędkość
 function watch(t,dt){const p=posOf(t);if(t.p&&dt>0){w.subVectors(p,t.p).divideScalar(dt);if(w.lengthSq()<9e6){t.v.lerp(w,t.n?1-Math.exp(-dt*24):1);t.n=1}}else t.v=V();(t.p??=V()).copy(p);return t.v}
 const mkTarget=c=>{const t={kind:c.kind,o:c.o,v:V().copy(c.v||n.set(0,0,0)),n:c.v?1:0,p:V().copy(posOf(c))};return t};
 // ————— wejście i wyjście: pęd —————
 function take(){v.copy(G.fwd).multiplyScalar(H.spd).add(H.gv);if(F.hover)v.add(F.hover.v),F.hover.v.set(0,0,0);if(m?.str)v.addScaledVector(G.right,-m.str*95);H.gv.set(0,0,0)}
 function give(){const f=clamp(v.dot(G.fwd),0,1200*(S.spdMul||1));H.spd=f;if(F.hover){F.hover.v.copy(v).addScaledVector(G.fwd,-f).clampLength(0,700)}else H.gv.copy(v).addScaledVector(G.fwd,-f)}
 function start(o){const on=!!m;if(on&&m.kind==='charge'&&o.kind!=='pass')endCharge();if(!on)take();m={t:0,left:0,...o};st.kind=m.kind;F.stellar?.advance?.(0,false,0);return true}
 function end(){if(!m)return;if(m.kind==='charge')endCharge();m=null;st.kind='';st.roll=0;give()}
 function cancel(){end()}
 // najmniejsze przyspieszenie do punktu E z prędkością V1 po czasie tau
 function guide(E,V1,tau,h){tau=Math.max(tau,h);e.subVectors(E,H.pos).multiplyScalar(6/(tau*tau)).addScaledVector(v,-4/tau).addScaledVector(V1,-2/tau);const a=e.length(),A=m?.kind==='blink'?6e5:6e4;if(a>A)e.multiplyScalar(A/a);
  H.pos.addScaledVector(v,h).addScaledVector(e,h*h*.5);v.addScaledVector(e,h)}
 // punkt docelowy nie może leżeć w gruncie
 function above(E){const b=F.near;if(!b||!F.heightAt||E.distanceTo(b.ctr)>b.R*1.2)return E;n.subVectors(E,b.ctr);const l=n.length();n.divideScalar(l||1);const g=F.heightAt(b,n)+14;if(l<g)E.addScaledVector(n,g-l);return E}
 const gapTo=t=>posOf(t).distanceTo(H.pos)-radOf(t);
 const seen=t=>F.aim.clear(H.pos,posOf(t),t.o,Math.max(4,radOf(t)*1.15));
 // ————— cięcia kierunkowe i doskok: woła je motion/duel.js na początku ciosu —————
 // zwraca nazwę klipu z motion/sword-air.glb albo '' (zwykła seria)
 const wish=()=>keys.KeyA&&!keys.KeyD?'Left':keys.KeyD&&!keys.KeyA?'Right':keys.KeyC?'Down':keys.KeyS||keys.Space?'Up':keys.KeyW?'Thrust':'';
 function swing(id){
  W.airDir='';if(!ready()||W.sunVariant||m?.kind==='dash'&&m.tg)return ''; // sztuki ze style.js (kontra, egzekucja, wzniesienie) mają własny klip i dojście
  const light=id==='Dawn'||id==='Zenith',hit=moves[id]?.[1]||.3,t=target();let dir=light?wish():'';
  if(t&&id!=='Nova'&&id!=='Focus'){const g=gapTo(t),far=t.locked?RULE.lockReach:RULE.reach,away=keys.KeyS&&!keys.KeyW;
   if(!away&&g<far&&(g>RULE.near||t.v&&t.v.length()>45)&&seen(t)){const T0=mkTarget(t);start({kind:'lunge',tg:T0,tau:hit,hit,from:H.pos.clone(),str:0});st.count.lunge++;
     if(T0.v.length()>120&&g>RULE.near)st.count.intercept++;st.last={g,v:T0.v.length()}}
   else if(g<=RULE.near&&!away&&!m)start({kind:'stick',tg:mkTarget(t)})}
  // pchnięcie ma sens tylko z drogą do przebycia; w zwarciu W zostaje zwykłą serią
  if(dir==='Thrust'&&(m?.kind!=='lunge'||st.last?.g<60))dir='';
  if(!dir)return '';W.airDir=dir;st.count.directed++;return dir}
 // ————— uniki —————
 const upW=o=>o.copy(G.up);
 function step(f,s){
  if(!ready())return false;const t=target();
  if(s){ // beczka: przesunięcie w bok albo po łuku wokół celu, pełny obrót wokół osi lotu
   const T0=t&&gapTo(t)<900?mkTarget(t):null;start({kind:'roll',tg:T0,side:s,ang:0,dist:RULE.roll*Math.min(2.2,1+H.spd/420)});st.count.roll++;clip('Roll',.5);return 'roll'}
  if(f>0&&t){const g=gapTo(t);if(g>RULE.near&&g<RULE.blink&&seen(t)){start({kind:'blink',tg:mkTarget(t),tau:RULE.blinkT,from:H.pos.clone()});st.count.blink++;clip('Charge',.3);return 'blink'}}
  d.copy(G.fwd).multiplyScalar(f>0?1:-1);above(e.copy(H.pos).addScaledVector(d,RULE.step));
  start({kind:'dash',to:e.clone(),tau:RULE.stepT,v1:V()});m.v1.copy(v);return 'dash'}
 // dojście do punktu (kontra i egzekucja ze style.js); face: na koniec bohater jest zwrócony do celu
 function glide(p,tau,{tg=null,face=null}={}){if(!flying())return false;start({kind:'dash',to:above(p.clone()),tau,v1:V(),tg:tg&&mkTarget(tg),face:face?face.clone():null,q0:H.q.clone()});if(m.tg)m.off=m.to.clone().sub(m.tg.p);return true}
 function clip(name,dur){const c=G.acts['Air_'+name];if(!c||W.swing>0)return;if(G.playClip('Air_'+name,0,dur,1,.06)){W.guard=Math.max(W.guard,1.4)}}
 // ————— szarża (Z) —————
 function charge(){
  if(!ready()||m?.kind==='charge')return false;const C=RULE.charge,t=target();
  if(t&&gapTo(t)<C.range&&seen(t)){start({kind:'charge',tg:mkTarget(t)})}
  else{const b=F.near;if(!b||F.alt>C.ground)return false;G.camera.getWorldDirection(d);n.subVectors(H.pos,b.ctr).normalize();
   // w dół: pod celownikiem, a gdy celownik patrzy w niebo, 35° przed bohaterem
   if(d.dot(n)>-.35)d.addScaledVector(n,-.35-d.dot(n)-.5).normalize();const h=F.aim.cast(H.pos,d,C.ground*3,0,null,false);
   if(!h||h.kind!=='planet'&&h.kind!=='wall')return false;start({kind:'charge',at:h.point.clone(),body:b})}
  st.count.charge++;H.inv=Math.max(H.inv,.5);m.hit=false;clip('Charge',C.life);G.SFX.sword?.(2);return true}
 function endCharge(){if(S.clip?.n==='Air_Charge')S.clip=null}
 function strikeTarget(t){m.hit=true;st.count.hit++;const p=posOf(t),k=clamp(v.length()/1600,.6,1.6);
  F.style.damage({kind:t.kind,o:t.o,p},RULE.charge.dmg*F.style.mul());u.copy(v).normalize();
  F.combat?.kick(u,1.4*k,p);F.vfx?.ring?.(p,u,{size:26+radOf(t)*1.4,life:.32,color:0xffd890,prio:3});F.react?.shock?.(p,160*k,.9*k);G.burst(p,34,360,.5,4,0xffe2a0);F.style.strike(2)}
 // uderzenie w ziemię po szarży z nieba: wołane przez motion/style.js przy zetknięciu
 const slamming=()=>m?.kind==='charge'&&!m.tg;
 // ————— krok: zamiast całkowania przelotu w game.js; true = pozycja policzona tutaj —————
 function drive(dt,{thr=0,str=0,boosting=false}={}){
  if(!m)return false;if(!flying()){m=null;st.kind='';st.roll=0;return false}
  if(!(dt>0))return true;
  v.add(H.gv);H.gv.set(0,0,0);F.stellar?.advance?.(dt,false,0);H.boost+=((m.kind==='charge'||m.kind==='blink'?1:0)-H.boost)*(1-Math.exp(-(m.kind==='charge'?7:3)*dt));
  if(m.tg){if(!alive(m.tg)&&m.kind!=='pass'){if(m.kind==='charge'&&m.hit)pass();else if(m.kind!=='dash'){end();return false}}else watch(m.tg,dt)}
  let left=dt;while(left>1e-7&&m){const h=Math.min(left,H1);left-=h;m.t+=h;sub(h,thr,str,dt-left)}
  if(!m)return true;
  H.spd=Math.max(0,v.dot(G.fwd));
  if(boosting&&m.kind==='stick'||m.kind==='stick'&&thr<0&&!(W.swing>0))end();
  return true}
 function aimPoint(t,gap,lead,ahead){ // punkt przy powierzchni celu od strony bohatera, za ahead sekund
  e.copy(t.p).addScaledVector(t.v,lead);u.subVectors(H.pos,e);const l=u.length();if(l<1e-3)u.copy(G.fwd).negate();else u.divideScalar(l);return d.copy(e).addScaledVector(u,radOf(t)+gap)}
 function sub(h,thr,str,at){
  const k=m.kind,t=m.tg;
  if(k==='lunge'){m.tau-=h;if(m.tau>H1){guide(above(aimPoint(t,RULE.gap,at+m.tau)),t.v,m.tau,h);return}
   m.kind=st.kind='stick';m.t=0;return}
  if(k==='stick'){ // stała odległość od celu w jego układzie; A/D okrąża, W dociska
   const L=radOf(t);e.copy(t.p).addScaledVector(t.v,at);u.subVectors(H.pos,e);const l=u.length()||1;u.divideScalar(l);w.subVectors(v,t.v);const vr=w.dot(u),x=l-L-(thr>0?RULE.gap*.7:RULE.gap*1.4);
   if(x>150||!(W.swing>0||F.duel?.stage>0||F.duel?.held)&&(m.idle=(m.idle||0)+h)>RULE.hold){end();return}
   w.addScaledVector(u,-vr);d.copy(G.right).multiplyScalar(-str*RULE.orbit);d.addScaledVector(u,-d.dot(u));
   v.addScaledVector(d.sub(w),1-Math.exp(-8*h)).addScaledVector(u,(-110*x-21*vr)*h);H.pos.addScaledVector(v,h);return}
  if(k==='blink'){m.tau-=h;if(m.tau>H1){guide(above(aimPoint(t,RULE.gap*1.3,at+m.tau)),t.v,m.tau,h);trail(h);return}
   m.kind=st.kind='stick';m.t=0;m.idle=-.55;return}
  if(k==='dash'){m.tau-=h;if(m.off&&t){m.to.copy(t.p).addScaledVector(t.v,at).add(m.off);m.v1.copy(t.v)}
   if(m.face){const total=m.total??=m.tau+h;n.subVectors(m.face,m.to);if(t)n.subVectors(t.p,m.to);qa.setFromRotationMatrix(mx.lookAt(n,w.set(0,0,0),G.up));H.q.slerpQuaternions(m.q0,qa,smoothstep(1-m.tau/total,.15,1))}
   if(m.tau>H1){guide(m.to,m.v1,m.tau,h);trail(h);return}
   if(t){m.kind=st.kind='stick';m.t=0;m.idle=-.6}else end();return}
  if(k==='roll'){const T0=RULE.rollT,x=Math.min(1,m.t/T0),bump=m.dist*2/T0*Math.sin(Math.PI*x)**2;
   m.ang=x;st.roll=m.side*Math.PI*2*(x*x*(3-2*x));d.copy(G.right).multiplyScalar(-m.side);
   if(t){u.subVectors(H.pos,t.p).normalize();d.addScaledVector(u,-d.dot(u)).normalize()}
   H.pos.addScaledVector(v,h).addScaledVector(d,bump*h);if(x>=1){st.roll=0;end()}return}
  if(k==='charge'){const C=RULE.charge;
   if(m.hit&&t){pass();return}
   if(t)aimPoint(t,0,Math.min(1.2,H.pos.distanceTo(t.p)/Math.max(700,v.length())));else d.copy(m.at);
   e.subVectors(d,H.pos);const L=e.length();e.divideScalar(L||1);const sp=v.length();u.copy(v).divideScalar(sp||1);
   const want=clamp(sp+C.acc*h,Math.min(C.min,sp+C.acc*2*h),C.max);if(sp<40)u.copy(e);else{const a=Math.acos(clamp(u.dot(e),-1,1));if(a>1e-4)u.lerp(e,Math.min(1,C.turn*(1+sp/600)*h/a)).normalize()}
   v.copy(u).multiplyScalar(want);H.pos.addScaledVector(v,h);H.inv=Math.max(H.inv,.12);trail(h);
   if(t&&L<Math.max(22,want*h*1.5)){strikeTarget(t);pass();return}
   if(m.t>C.life){end();return}return}
  if(k==='pass'){H.pos.addScaledVector(v,h);v.addScaledVector(m.up,m.lift*h);if(m.t>.34)end();return}
  end()}
 // po trafieniu: bohater mija cel nad nim i niesie dalej 70% prędkości
 function pass(){const t=m.tg,sp=v.length();if(m.kind==='charge')endCharge();upW(u);const r=t?radOf(t):40;m={kind:'pass',t:0,tg:null,up:u.clone(),lift:-(sp*.5)};st.kind='pass';v.multiplyScalar(.7).addScaledVector(u,Math.min(900,sp*.45+r*1.2));G.SFX.sword?.(1)}
 // ślad: ciało zostawia odbicie co stały kawałek drogi, nie co klatkę
 function trail(h){st.ghost+=v.length()*h;const gap=Math.max(26,v.length()*.03);if(st.ghost>gap){st.ghost=0;F.style?.ghost?.()}}
 function reset(){m=null;st.kind='';st.roll=0;W.airDir=''}
 return {drive,swing,step,charge,glide,cancel,reset,target,ready,st,RULE,velocity:v,get active(){return !!m},get kind(){return m?.kind||''},get roll(){return st.roll},get slamming(){return slamming()},get charging(){return m?.kind==='charge'},get target0(){return m?.tg||null}}}
