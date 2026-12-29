// AUREOLA HELIOSA (F.aureola): jeden pierścień, kilka zastosowań, zawsze ten sam obiekt w ruchu ciągłym (bez podmiany i teleportu).
//  FLIGHT_DISC | HOVER         dysk pod stopami
//  SHIELD                      F przytrzymane: obręcz przechodzi łukiem przed sylwetkę, membrana, ochrona w stożku przed bohaterem
//  PERFECT_REFLECTION          pierwsze chwile tarczy: odbija pociski zgodne (info.reflectable) i ładuje magazyn mocniej
//  ORBITAL_BLADE               F + PPM: rzut obręczą, wraca do ręki          SOLAR_DOME   F + Q: czasza nad bohaterem i sojusznikami
//  GRAVITATIONAL_ANCHOR        request(): szeroki dysk, stoi w punkcie       ASCENDANT_HALO request(): pierścień z promieniami za plecami
// Krótkie F to dalej parowanie (motion/style.js, od razu na wciśnięcie); przytrzymanie dłuższe niż RULE.tap podnosi tarczę.
//
// Kontrakt dla właścicieli obrażeń:
//  onHurt(n,src,info) → true (pochłonięte) | liczba (reszta obrażeń) | false (tarcza nie działa); info.dir = kierunek lotu ciosu (źródło → bohater)
//  intercept(p0,p1,r,info) → null | {point,reflect,dir,rest}: pocisk na odcinku p0→p1 trafia w tarczę albo kopułę
//  covers(p) → czy punkt świata jest pod Słoneczną Kopułą
// Przejścia liczą krytycznie tłumione sprężyny z dokładnym rozwiązaniem: można je odwrócić w każdej chwili, wynik nie zależy od Hz.
import * as T from 'three';
import {ringFx,R0} from './aureola-fx.js';
export const RULE={tap:.12,tapOther:.07,perfect:.22,cone:78,drain:5.5,cost:1.5,regen:13,regenWait:1.1,back:35,lock:1.6,storeK:1.15,storePerfect:2,storeWait:2.2,storeDecay:9,pulseCd:.55,
 blade:{cost:14,cd:1.6,out:.46,back:.62,range:230,r:17,dmg:3},dome:{r:58,drain:13,open:5.5}};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
const spring=(w,x=0)=>({x,v:0,to:x,w,step(dt,w=this.w){const e=Math.exp(-w*dt),d=this.x-this.to,c=this.v+w*d;this.x=this.to+(d+c*dt)*e;this.v=(this.v-w*c*dt)*e;if(Math.abs(this.x-this.to)<1e-4&&Math.abs(this.v)<1e-3){this.x=this.to;this.v=0}return this.x},snap(x){this.x=this.to=x;this.v=0}});
export function aureola(G,F){
 const {S,H,ring,heroRoot,burst,SFX}=G,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),fx=ringFx(G),{u}=fx;
 const lift=spring(15),arc=spring(11.5),open=spring(10),grow=spring(9,1),dist=spring(12,1.05),plates=spring(9),dome=spring(RULE.dome.open),rec=spring(13),wob=spring(7),arm=spring(12);
 const st={fala:[],key:false,t:0,energy:100,wait:0,store:0,storeT:0,lock:0,over:0,brk:0,active:false,up:false,want:false,since:0,side:1,spin:0,cd:0,pulse:0,blade:null,dome:false,gnd:false,reqs:new Map(),ids:new Map(),aimWas:false,rmb:false,
  count:{raise:0,block:0,perfect:0,reflect:0,overload:0,pulse:0,blade:0,bladeHits:0,dome:0,missed:0},last:null,stress:0,dropped:''};
 const D=V(0,0,1),dir=V(0,-1,0),Q=new T.Quaternion(),R=new T.Quaternion(),q=new T.Quaternion(),Q0=new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2),DOWN=V(0,-1,0),ZA=V(0,0,1),ax=V(),a=V(),b=V(),c=V(),d=V(),home=V(),homeW=V(),nrm=V(0,0,1),veilQ=new T.Quaternion(),mi=new T.Matrix4(),tilt=new T.Euler();
 const free=()=>S.mode==='free'&&!S.over&&!F.talk&&!window.__PAUSE&&!F.dock&&!F.swim&&!F.life?.trip&&!F.jcOn&&!(F.megaT>0)&&!F.style?.active;
 const scaleW=()=>heroRoot.scale.x;
 // ————— wejście —————
 addEventListener('keydown',e=>{if(e.code!=='KeyF'||e.repeat||S.mode!=='free')return;
  if(window.__TOUCH&&S.lmb)return;          // dotyk: przycisk ATAK wysyła też F (touch.js), tarcza ma własny przycisk
  st.key=true;st.t=0;st.dropped='';st.aimWas=!!S.aim});
 addEventListener('keyup',e=>{if(e.code==='KeyF')st.key=false});
 addEventListener('mousedown',e=>{if(e.button===2)st.rmb=true},true);addEventListener('mouseup',e=>{if(e.button===2)st.rmb=false},true);
 addEventListener('blur',()=>{st.key=st.rmb=false});
 const holds=()=>st.key&&!st.dropped&&!st.lock&&!st.over&&st.t>=(F.W?.wpn===0?RULE.tap:RULE.tapOther)&&free();
 // F + Q należy do kopuły; free.js pyta, zanim przełączy Ducha Słońca
 function claims(code){if(code!=='KeyQ'||!st.key||!free())return false;
  if(st.dome)st.dome=false;else if(!st.lock&&!st.blade&&st.energy>12){st.dome=true;st.count.dome++;SFX.seal?.()}return true}
 // ————— stany na żądanie innych modułów —————
 function request(state,{owner='?'}={}){st.reqs.delete(owner);st.reqs.set(owner,state);if(state==='GRAVITATIONAL_ANCHOR'&&!F.landed)F.hover?.hold({owner:'aureola:'+owner});return true}
 function release(owner){const s=st.reqs.get(owner);if(!s)return false;st.reqs.delete(owner);if(s==='GRAVITATIONAL_ANCHOR')F.hover?.release('aureola:'+owner);return true}
 const asked=()=>[...st.reqs.values()].pop();
 const state=()=>st.blade?'ORBITAL_BLADE':st.dome?'SOLAR_DOME':st.active?(st.since<RULE.perfect?'PERFECT_REFLECTION':'SHIELD'):asked()||(F.hover?.on?'HOVER':'FLIGHT_DISC');
 // ————— logika: na początku klatki —————
 function pre(dt){
  if(st.fala.length)pulseHits();
  if(st.key)st.t+=dt;
  st.lock=Math.max(0,st.lock-dt);st.cd=Math.max(0,st.cd-dt);st.pulse=Math.max(0,st.pulse-dt);
  if(st.over&&!st.lock&&st.energy>=RULE.back){st.over=0;u.uBreak.value=0}
  const want=holds();
  if(want){
   if(S.aim&&!st.aimWas&&!st.blade&&!st.dome)throwRing();
   if(S.lmbDown){S.lmbDown=S.lmb=false;if(!st.blade)pulse()}
   S.aim=false;if(F.W)F.W.ch=false;
  }else{if(st.dome&&(!st.key||!free()))st.dome=false;if(!st.key&&st.aimWas){if(st.rmb&&free())S.aim=true;st.aimWas=false}}
  if(want&&!st.want){st.count.raise++;G.AU?.body?.shield('raise')}st.want=want;
  st.up=want&&!st.blade&&!st.dome;
  // ochrona zaczyna się, gdy obręcz wyszła spod stóp; okno idealne liczy się od tej chwili i zachodzi na okno parady
  const was=st.active;st.active=st.up&&arc.x>.16&&st.side>0;if(st.active)st.since=was?st.since+dt:0;
  if(st.up||st.dome){st.wait=RULE.regenWait;st.energy=Math.max(0,st.energy-(st.dome?RULE.dome.drain:RULE.drain)*dt);if(st.energy<=0)collapse()}
  else if(st.wait>0)st.wait-=dt;else st.energy=Math.min(100,st.energy+RULE.regen*dt);
  if((st.storeT-=dt)<=0)st.store=Math.max(0,st.store-RULE.storeDecay*dt);
  st.stress*=Math.exp(-2.6*dt);
  for(const [k,t] of st.ids)if(S.t-t>1.5||t>S.t)st.ids.delete(k);
 }
 // ————— trafienia —————
 const center=o=>o.set(0,1.15,0).applyMatrix4(heroRoot.matrixWorld);
 const normalW=o=>o.copy(D).applyQuaternion(heroRoot.quaternion);
 // kierunek od bohatera ku źródłu (świat) albo null, gdy nieznany (wtedy cios uznajemy za zablokowany)
 function facing(src,info){
  if(info?.dir&&info.dir.lengthSq()>1e-6)return a.copy(info.dir).normalize().negate();
  const p=src?.isVector3?src:info?.point;if(p?.isVector3){a.subVectors(p,center(c));if(a.lengthSq()>1)return a.normalize()}return null}
 function ripple(dirW,point,amp){
  fx.veil.updateWorldMatrix(true,false);mi.copy(fx.veil.matrixWorld).invert();
  if(point)b.copy(point);else center(b).addScaledVector(dirW,1.5*scaleW());
  // przecięcie toru ciosu z płaszczyzną tarczy
  b.applyMatrix4(mi);d.copy(dirW).transformDirection(mi);if(Math.abs(d.z)>.15)b.addScaledVector(d,-b.z/d.z);
  let x=b.x/1.43,y=b.y/1.43;if(!Number.isFinite(x+y))x=y=0;fx.hit(x,y,clamp(amp,.35,1.4));u.uFlash.value=Math.min(1,u.uFlash.value+.25*amp)}
 // magazyn: tylko ciosy przeciwnika, raz na cios; skały i upadki nie ładują
 function addStore(n,perfect,info,src){
  if(info?.kind==='rock'||info?.kind==='gravity'||!(src||info))return;
  const id=info?.id??src??info?.kind;if(st.ids.has(id)&&S.t-st.ids.get(id)<.6)return;st.ids.set(id,S.t);
  st.store=Math.min(100,st.store+n*(perfect?RULE.storePerfect:RULE.storeK));st.storeT=RULE.storeWait}
 function onHurt(n,src,info){
  if(n>=900||info?.blockable===false)return false;
  if(st.dome){if(dome.x<.35)return false}else if(!st.active)return false;
  const f=facing(src,info);
  if(!st.dome&&f&&f.dot(normalW(d))<Math.cos(RULE.cone*Math.PI/180)){st.count.missed++;return false}
  const w=f?V().copy(f):normalW(V());
  if(H.inv>0){if(st.dome)fx.domeHit(q.copy(heroRoot.quaternion).invert(),w);else ripple(w,info?.point,.35);return true}
  const perfect=!st.dome&&st.since<RULE.perfect,mulD=S.dmgMul||1,cost=n*mulD*RULE.cost*(perfect?.2:1);
  st.last={n,perfect,dir:w.clone(),t:S.t};st.wait=RULE.regenWait;st.count.block++;
  if(st.dome)fx.domeHit(q.copy(heroRoot.quaternion).invert(),w);else ripple(w,info?.point,.6+n/38);
  rec.v+=Math.min(9,2.5+n*.16);st.stress=Math.min(1,st.stress+n/70);
  if(!F.landed&&!F.hover?.holding)H.gv.addScaledVector(w,-Math.min(46,10+n));
  const p=center(V()).addScaledVector(w,1.1*scaleW());burst(p,perfect?30:14,perfect?230:150,.4,3.2,perfect?0xfff2c0:0xffb545);
  S.shake=Math.max(S.shake,perfect?.22:.12+n*.006);G.AU?.body?.shield(perfect?'perfect':'block',p);
  addStore(n,perfect,info,src);
  if(perfect){st.count.perfect++;u.uFlash.value=1;if(F.style){F.style.st.counter=Math.max(F.style.st.counter,1.7);F.style.st.counterKind='shield';F.style.strike(1)}
   if(info?.reflectable&&info.reflect){info.reflect(aimBack(V(),p,w,src),p.clone());st.count.reflect++}}
  const left=st.energy-cost;st.energy=Math.max(0,left);if(left>0)return true;
  collapse();return left===0?true:-left/RULE.cost/mulD}
 // dokąd odbić: w cel pod osią tarczy, inaczej do strzelca, inaczej lustrzane odbicie
 function aimBack(o,p,w,src){normalW(d);const t=F.style?.targets?.(1800).find(t=>a.subVectors(t.p,p).normalize().dot(d)>.965);
  if(t)return o.subVectors(t.p,p).normalize();if(src?.isVector3)return o.subVectors(src,p).normalize();return o.copy(d).multiplyScalar(2*d.dot(w)).sub(w).normalize()}
 // pocisk: p0→p1 z promieniem r; koszt i fala liczą się tutaj, właściciel usuwa albo odbija pocisk
 function intercept(p0,p1,r=0,info={}){
  if(info.blockable===false)return null;const n=info.amount??8;
  if(st.dome&&dome.x>.35){const Rw=RULE.dome.r*dome.x,s0=p0.distanceTo(H.pos),s1=p1.distanceTo(H.pos);if(!(s0>=Rw&&s1<Rw+r))return null;const f=V().subVectors(p0,H.pos).normalize();if(f.dot(a.set(0,1,0).applyQuaternion(heroRoot.quaternion))<-.35)return null;
   const pt=V().copy(H.pos).addScaledVector(f,Rw);onHurt(n,null,{...info,dir:f.clone().negate(),point:pt});return {point:pt,reflect:false,dir:f,rest:0}}
  if(!st.active)return null;
  fx.veil.updateWorldMatrix(true,false);mi.copy(fx.veil.matrixWorld).invert();const l0=V().copy(p0).applyMatrix4(mi),l1=V().copy(p1).applyMatrix4(mi),rr=r/scaleW();
  if(l0.z<=0||l1.z>rr)return null;const k=clamp((l0.z-rr)/Math.max(1e-6,l0.z-l1.z),0,1),h=l0.lerp(l1,k);if(Math.hypot(h.x,h.y)>1.62+rr)return null;
  const perfect=st.since<RULE.perfect,pt=h.applyMatrix4(fx.veil.matrixWorld),dr=V().subVectors(p1,p0).normalize();
  const res=onHurt(n,info.src||null,{...info,reflect:undefined,dir:dr,point:pt});if(res===false)return null;const reflect=perfect&&!!info.reflectable;if(reflect)st.count.reflect++;
  return {point:pt,reflect,rest:res===true?0:res,dir:reflect?aimBack(V(),pt,dr.clone().negate(),info.src):dr}}
 // stały koszt osłaniania sojuszników (napad na osadę)
 function tax(n){if(st.over)return;st.wait=RULE.regenWait;st.energy=Math.max(0,st.energy-n);if(st.energy<=0)collapse()}
 function covers(p){return st.dome&&dome.x>.35&&p.distanceTo(H.pos)<RULE.dome.r*dome.x}
 // kontrolowane załamanie: komórki wypadają, obręcz traci blask i spływa pod stopy; podniesie się znowu po RULE.back energii
 function collapse(){if(st.over)return;st.over=1;st.brk=.001;st.lock=RULE.lock;st.energy=0;st.count.overload++;st.active=st.up=st.dome=false;wob.v+=7;S.shake=Math.max(S.shake,.3);
  burst(center(V()).addScaledVector(normalW(d),scaleW()),34,190,.7,3.5,0xff7a2a);G.AU?.tone?.(240,48,.6,'sawtooth',.16);SFX.seal?.()}
 // ————— impuls: LPM przy podniesionej tarczy oddaje zmagazynowaną energię —————
 function pulse(){
  if(st.pulse>0||arc.x<.7||st.dome)return false;st.pulse=RULE.pulseCd;st.count.pulse++;const s=st.store/100;st.store=0;st.energy=Math.max(1,st.energy-6);
  const n=normalW(V()),reach=70+190*s;rec.v-=9+5*s;fx.hit(0,0,1.3);u.uFlash.value=1;S.shake=Math.max(S.shake,.12+.3*s);G.AU?.tone?.(90,420+300*s,.3,'triangle',.2);
  const w=fx.shock(center(V()),n,1.6*scaleW(),reach,s);F.react?.shock(H.pos,reach,.45+.55*s,n,.8);
  burst(center(V()).addScaledVector(n,scaleW()),18+Math.round(50*s),220+260*s,.45,3.5+2*s,0xffc552);let k=0;
  for(const t of F.style?.targets?.(reach+400)||[]){a.subVectors(t.p,H.pos);const l=a.length()||1;if(l>reach+t.r||a.dot(n)/l<.5)continue;a.divideScalar(l);st.fala.push({t,w,out:a.clone(),s});k++}
  F.life?.hit?.(V().copy(H.pos).addScaledVector(n,Math.min(24,reach*.3)),Math.min(30,16+18*s),1+5*s,n);
  st.lastPulse={s,k,reach};return true}
 // cel wybrany w chwili impulsu obrywa, gdy dochodzi do niego widoczna fala (najpóźniej, zanim fala zgaśnie)
 function pulseHits(){st.fala=st.fala.filter(({t,w,out,s})=>{
  if(w.on&&w.t<w.dur*.75&&w.m.scale.x<t.p.distanceTo(w.m.position)-t.r)return true;
  if(F.damage.alive(t.o)){F.style.damage(t,1+6*s);F.style.launch(t,60+160*s,220+520*s,out)}return false})}
 // po opuszczeniu tarczy: premia do kontry (Zaćmienie), zużywana przez style.js
 function spend(){const k=st.store/100;st.store=0;return 1+.5*k}
 // ————— ORBITAL BLADE —————
 function throwRing(){
  if(st.cd>0||st.energy<RULE.blade.cost||arc.x<.55)return false;st.energy-=RULE.blade.cost;st.wait=RULE.regenWait;st.count.blade++;st.cd=RULE.blade.cd;
  const p=ring.getWorldPosition(V()),cam=G.camera,dirW=V(0,0,-1).applyQuaternion(cam.quaternion),end=V().copy(cam.position).addScaledVector(dirW,RULE.blade.range+cam.position.distanceTo(H.pos));
  let best=null,bk=.93;for(const t of F.style?.targets?.(RULE.blade.range+260)||[]){const k=a.subVectors(t.p,p).normalize().dot(dirW);if(k>bk&&t.d-t.r<RULE.blade.range+60){bk=k;best=t}}
  if(best)end.copy(best.p).addScaledVector(a.subVectors(best.p,p).normalize(),12);
  const up=V(0,1,0).applyQuaternion(H.q);
  st.blade={t:0,from:p,end,up,side:V().crossVectors(a.subVectors(end,p).normalize(),up).normalize(),hit:new Set(),pos:p.clone(),spin:0,leg:0};
  S.shake=Math.max(S.shake,.15);SFX.sword?.(2);G.AU?.tone?.(300,900,.35,'triangle',.14);return true}
 function bladeStep(dt){const B=st.blade,L=RULE.blade;B.t+=dt;const u1=clamp(B.t/L.out,0,1),u2=clamp((B.t-L.out)/L.back,0,1);c.copy(B.pos);
  if(u2>0&&!B.leg){B.leg=1;B.hit.clear()}
  const e1=1-(1-u1)*(1-u1),e2=u2*u2*(1+.65*(1-u2)*1.4),len=B.from.distanceTo(B.end);
  if(u2<=0)B.pos.lerpVectors(B.from,B.end,e1).addScaledVector(B.side,Math.sin(Math.PI*e1)*len*.10);
  else B.pos.lerpVectors(B.end,homeW,Math.min(1,e2)).addScaledVector(B.side,-Math.sin(Math.PI*Math.min(1,e2))*len*.14);
  B.spin+=dt*26*(1-.6*u2);
  const was=V().copy(c),step=V().subVectors(B.pos,was),steps=Math.max(1,Math.ceil(step.length()/L.r)),list=F.style?.targets?.(L.range+900)||[];
  for(let i=1;i<=steps;i++){const at=V().copy(was).addScaledVector(step,i/steps);
   for(const t of list)if(!B.hit.has(t.o)&&t.p.distanceTo(at)<L.r+t.r){B.hit.add(t.o);st.count.bladeHits++;F.style.damage(t,L.dmg*F.style.mul());F.style.strike(1);burst(at,18,240,.4,4,0xffe0a0);S.shake=Math.max(S.shake,.16)}
   const A=G.A;if(A)for(let k=0;k<A.length;k++){const o=A[k];if(o.alive&&o.p.distanceTo(at)<L.r*.7+o.s)G.astBreak(k,0)}}
  if(u1>=1&&!B.apex){B.apex=1;F.solids?.area?.(B.end,L.r,L.dmg);F.life?.hit?.(B.end,L.r,L.dmg*1.6,null)}
  G.emit?.(B.pos.x,B.pos.y,B.pos.z,G.rnd(-14,14),G.rnd(-14,14),G.rnd(-14,14),.45,2.2,0xffc860,1.5);
  if(u2>=1){st.blade=null;SFX.sword?.(0)}}
 // ————— rysowanie: po ustawieniu heroRoot i pozie —————
 function draw(dt){
  const ground=!!(F.landed||F.dock),ask=asked(),haloOn=ask==='ASCENDANT_HALO'&&!st.up&&!st.dome&&!st.blade,anchor=ask==='GRAVITATIONAL_ANCHOR'&&!st.up&&!st.dome;
  const busy=st.up||!!st.blade||haloOn,sideTo=haloOn?-1:1;
  // kolejność: stopy i lewitacja → łuk → membrana; w powrocie: membrana gaśnie → łuk w dół → stopy
  if(st.side!==sideTo&&arc.x<.05)st.side=sideTo;
  lift.to=busy||arc.x>.3?1:0;lift.step(dt,lift.to?17:7);
  if(busy&&st.side===sideTo){if(lift.x>.22||ground)arc.to=1}else if(open.x<.55||st.over)arc.to=0;
  arc.step(dt,arc.to?11.5:st.over?6:8.5);
  open.to=st.up&&arc.x>.7?1:0;if(!st.over)open.step(dt,open.to?8.5:st.blade?45:15);
  arm.to=st.up?1:st.blade?(st.blade.t<.3||st.blade.t>RULE.blade.out+.25?1:0):0;arm.step(dt,arm.to?13:7);
  plates.to=st.up&&arc.x>.45||haloOn&&arc.x>.4||st.blade?1:0;plates.step(dt);
  dist.to=st.up||st.blade?.9:haloOn?.62:1.05;dist.step(dt);rec.step(dt);wob.step(dt);
  dome.to=st.dome?1:0;dome.step(dt,st.dome?RULE.dome.open:8);
  // na ziemi obręcz wyrasta spod stóp i wraca do małego kręgu; przy lądowaniu z tarczą zostaje pełna
  const need=busy||st.dome||arc.x>.12||dome.x>.05;
  if(ground){if(!st.gnd&&!need)grow.snap(0);grow.to=need?1:0;grow.step(dt,grow.to?14:9);ring.visible=grow.x>.02}
  else{grow.to=1;grow.step(dt)}st.gnd=ground;
  // kierunek obrony w układzie bohatera: przód, na ziemi z pochyleniem kamery, lekko ku ostatniemu ciosowi
  if(ground){ // na stoku obręcz ustawia się prostopadle do zbocza, żeby nie wchodziła w teren
   const L=F.landed;let sl=0;if(L&&need){b.subVectors(H.pos,L.ctr);d.copy(b).addScaledVector(F.hd,7).normalize();sl=Math.atan2(F.heightAt(L,d)-F.heightAt(L,b.normalize()),7)}
   st.slope=(st.slope||0)+(sl-(st.slope||0))*(1-Math.exp(-7*dt));const p=clamp(-(F.cp||0)*1.1+st.slope*.8,-.4,.9);a.set(0,Math.sin(p),Math.cos(p))}else a.set(0,.06,1);
  if(st.last&&S.t>=st.last.t&&S.t-st.last.t<.7){b.copy(st.last.dir).applyQuaternion(q.copy(heroRoot.quaternion).invert());a.addScaledVector(b,.32*(1-(S.t-st.last.t)/.7))}
  D.lerp(a.normalize(),1-Math.exp(-9*dt)).normalize();
  const A=clamp(arc.x,0,1);if(st.side<0)nrm.set(0,.17,-1).normalize();else nrm.copy(D);
  ax.crossVectors(DOWN,nrm).normalize();R.setFromAxisAngle(ax,Math.acos(clamp(DOWN.dot(nrm),-1,1))*A);dir.copy(DOWN).applyQuaternion(R);
  const push=rec.x*.55;
  // w locie dysk odpowiada na przyspieszenie i skręt razem z ciałem (motion/flight.js); tarcza ma własny kierunek
  const rg=ground?null:window.__MS?.flight?.ring,flat=1-A;
  home.set(0,1.05+(ground?.27:.30*lift.x)*A+Math.sin(S.t*2.1)*.02*A+(st.side<0?.16*A:0)+(rg?rg.y*flat:0),0).addScaledVector(dir,dist.x-push*A);
  st.spin+=dt*((2+H.boost*8+(rg?rg.flare*7:0))*(1-.75*A)*(1-(rg?rg.grip*.6:0))+(st.up?1.1:0)+Math.abs(rec.v)*.25+(st.dome?.8:0));
  veilQ.copy(R).multiply(Q0);if(wob.x>1e-3)veilQ.multiply(q.setFromAxisAngle(a.set(Math.cos(S.t*9),Math.sin(S.t*9),0),wob.x*.5));
  if(rg&&flat>.001)veilQ.premultiply(q.setFromEuler(tilt.set(rg.pitch*flat,0,rg.roll*flat)));
  Q.copy(veilQ).multiply(q.setFromAxisAngle(ZA,st.spin));
  const wide=(ground?1-.17*A:1+.06*A*(st.side>0?1:3))*(anchor?1.3:1);st.wide=st.wide===undefined?wide:st.wide+(wide-st.wide)*(1-Math.exp(-10*dt));
  const sc=(1+H.boost*.3*(1-A))*grow.x*st.wide*(rg?1+(.09*rg.flare-.15*rg.grip)*flat:1); // rozbłysk przy zrywie, zwarcie przy hamowaniu
  heroRoot.updateWorldMatrix(true,false);homeW.copy(home).applyMatrix4(heroRoot.matrixWorld);
  if(st.blade)bladeStep(dt);
  if(st.blade){const B=st.blade,L=RULE.blade,k=sm(0,.12,B.t)*(1-sm(L.out+L.back-.16,L.out+L.back,B.t));
   ring.position.copy(B.pos).applyMatrix4(mi.copy(heroRoot.matrixWorld).invert());
   // w locie leży płasko i tnie krawędzią
   d.copy(B.up).applyQuaternion(q.copy(heroRoot.quaternion).invert());R.setFromUnitVectors(ZA,d).multiply(q.setFromAxisAngle(ZA,B.spin));ring.quaternion.copy(Q).slerp(R,k);ring.scale.setScalar(sc*(1+1.1*k));
  }else{ring.position.copy(home);ring.quaternion.copy(Q);ring.scale.setScalar(sc)}
  // kopuła: obręcz rozsuwa się w podstawę czaszy
  const s0=R0*scaleW()*ring.scale.x,Rw=s0+(RULE.dome.r-s0)*dome.x;fx.grow.value=dome.x>.001?Math.max(0,Rw/scaleW()/Math.max(.05,ring.scale.x)-R0):0;
  if(dome.x>.004){const M=fx.dome;M.visible=true;M.position.copy(homeW);M.quaternion.copy(heroRoot.quaternion);M.scale.setScalar(Rw);M.material.uniforms.uOpen.value=sm(.2,1,dome.x)}else if(fx.domeMade)fx.dome.visible=false;
  fx.setPlates(plates.x*(dome.x>.05?0:1),st.side<0?sm(.3,1,arc.x):0);
  // membrana
  if(st.over&&st.brk<9){st.brk+=dt*2.3;u.uBreak.value=st.brk;if(st.brk>=1.15){open.snap(0);st.brk=9}}
  const vo=clamp(open.x,0,1);fx.veil.visible=vo>.01;fx.veil.position.copy(home);fx.veil.quaternion.copy(veilQ);fx.veil.scale.setScalar(sc);
  u.uOpen.value=vo;u.uStress.value=clamp(Math.max(st.stress,sm(.45,1,1-st.energy/100)*.9),0,1);u.uStore.value=st.store/100;fx.tick(dt);
  const glow=st.over?.18:.42-.05*A+u.uFlash.value*.9+(st.dome?.5:0)+(st.side<0?.8*A:0)+(rg?(rg.flare*.5-rg.grip*.16)*flat:0);fx.metal.emissiveIntensity+=(glow-fx.metal.emissiveIntensity)*(1-Math.exp(-9*dt));
  hud()}
 // ————— poza: ręka prowadzi obręcz, dłoń otwarta ku obronie; nogi prowadzi motion/flight.js (Levitate, Reach, Settle) —————
 let fingers=null;
 function palm(){if(fingers)return fingers;const c=window.__MS?.flight?.clips.Levitate;if(!c)return [];
  return fingers=c.tracks.filter(t=>/LeftHand(Middle|Thumb)\d\.quaternion$/.test(t.name)).map(t=>[t.name.replace(/^mixamorig:?/,'').replace(/\..*/,''),new T.Quaternion().fromArray(t.createInterpolant().evaluate(0))])}
 function pose(dt,rig){
  const w=clamp(arm.x,0,1),halo=st.side<0?sm(.1,1,arc.x):0,dk=clamp(dome.x,0,1);if(w<.004&&halo<.004&&dk<.004)return;
  if(!rig.begin())return;const B=rig.bones(),bend=clamp(rec.x*1.6,-.2,.8),t=S.t;
  // cel dłoni: środek obręczy w układzie modelu; ramię idzie za nią przez cały łuk
  if(w>.004){
   rig.turn('Spine1',0,1,0,-.16,w);rig.turn('Spine2',0,1,0,-.24,w);rig.turn('Spine1',1,0,0,.07-.32*bend,w);
   B.LeftArm.getWorldPosition(b);a.copy(home).applyMatrix4(heroRoot.matrixWorld).sub(b).applyQuaternion(G.heroModel.getWorldQuaternion(q).invert()).normalize();
   rig.aim('LeftArm','LeftForeArm',a.x+.16+.5*bend,a.y-.10-.45*bend,a.z,w);rig.aim('LeftForeArm','LeftHand',a.x-.10-.25*bend,a.y+.10+.3*bend,a.z,w);
   rig.aim('LeftHand','LeftHandMiddle1',a.x*.4+.12,a.y+1.15,a.z*.42,w*.95);
   const g=w*(F.landed?.55:.8);rig.aim('RightArm','RightForeArm',-.62,-.74+.05*Math.sin(t*1.7),-.26,g);rig.aim('RightForeArm','RightHand',-.40,-.80,.34,g*.85);
   rig.turn('Neck',0,1,0,.18,w);rig.turn('Head',0,1,0,.2,w);
   for(const [n,k] of palm())rig.local(n,k,w)}
  if(halo>.004){rig.aim('LeftArm','LeftForeArm',.74,-.6,.12,halo*.9);rig.aim('LeftForeArm','LeftHand',.5,-.55,.55,halo*.9);rig.aim('RightArm','RightForeArm',-.74,-.6,.12,halo*.8);rig.aim('RightForeArm','RightHand',-.5,-.55,.55,halo*.8);rig.turn('Spine2',-1,0,0,.14,halo);rig.turn('Head',-1,0,0,.08,halo)}
  if(dk>.004){rig.aim('LeftArm','LeftForeArm',.52,.80,.16,dk);rig.aim('LeftForeArm','LeftHand',.16,.98,.12,dk);rig.turn('Head',-1,0,0,.22,dk);rig.turn('Spine2',-1,0,0,.1,dk)}}
 // ————— HUD: cienka kreska nad paskiem życia, tylko gdy coś się dzieje —————
 let el=null,fill=null,gold=null;
 function hud(){
  if(!el){const box=document.getElementById('hp');if(!box)return;el=document.createElement('div');el.id='aureolaHud';el.setAttribute('role','meter');el.setAttribute('aria-label','Energia tarczy');el.style.cssText='position:relative;height:5px;margin:0 0 7px;background:#0a0a1ecc;border-radius:3px;overflow:hidden;opacity:0;transition:opacity .25s';
   fill=document.createElement('i');gold=document.createElement('i');fill.style.cssText='position:absolute;inset:0;transform-origin:0 50%;background:#8fd6ff;display:block';gold.style.cssText='position:absolute;left:0;right:0;bottom:0;height:2px;transform-origin:0 50%;background:#ffc23a;display:block';el.append(fill,gold);box.insertBefore(el,box.querySelector('.bar'))}
  const show=st.up||st.dome||st.energy<99||st.store>1,e=Math.round(st.energy)/100,s=Math.round(st.store)/100,o=show?'1':'0';
  if(el._o!==o)el.style.opacity=el._o=o;if(el._e!==e){el._e=e;fill.style.transform='scaleX('+e+')';el.setAttribute('aria-valuenow',Math.round(e*100))}if(el._s!==s){el._s=s;gold.style.transform='scaleX('+s+')'}
  const col=st.over?'#ff5a3a':e<.35?'#ff9a4a':'#8fd6ff';if(el._c!==col)fill.style.background=el._c=col}
 // natychmiastowe odpuszczenie (rozmowa, dokowanie): F trzeba puścić i wcisnąć od nowa; ruch powrotny zostaje płynny
 function drop(why='?'){st.dropped=why;st.dome=st.up=st.active=st.want=false}
 function reset(){drop('reset');st.fala.length=0;st.blade=null;st.energy=100;st.store=0;st.over=st.lock=st.stress=0;st.brk=0;u.uBreak.value=0;st.reqs.clear();st.side=1;for(const s of [lift,arc,open,plates,dome,rec,wob,arm])s.snap(0);dist.snap(1.05);grow.snap(1);fx.veil.visible=false;fx.waveOff();for(const h of u.uHit.value)h.w=0;st.last=null}
 return {pre,draw,pose,onHurt,intercept,covers,tax,request,release,claims,pulse,throwRing,spend,drop,reset,collapse,st,fx,RULE,home,
  get state(){return state()},get active(){return st.active||st.dome},get perfect(){return st.active&&st.since<RULE.perfect},get levitating(){return !!(st.up||st.blade||st.dome||asked()==='ASCENDANT_HALO')},
  get holds(){return st.want},get arc(){return arc.x},get open(){return open.x},get domeK(){return dome.x},
  // uniesienie modelu nad dysk (jednostki lokalne) i wpływ na kamerę
  get lift(){return F.landed||F.dock?0:.30*clamp(lift.x,0,1)},get cam(){return clamp(arc.x,0,1)*(st.side>0?1:.4)}}
}
