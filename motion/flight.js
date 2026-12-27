import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {spring} from './flight-state.js';
// LOT: warstwa pozy na obręczy. Klipy z tools/blender/forge_flight.py -> motion/hero-flight.glb (FL_*). Nie przesuwa zegara miksera.
// Wagi wynikają z tego, co ciało naprawdę robi: prędkość, przyspieszenie i prędkość kątowa z przemieszczenia korzenia, kąt toru względem pionu.
// Model nie obraca się w całości: pochylenie, przysiad i skręt są w biodrach i kręgosłupie, a stopy stoją w kotwicach na obręczy (feet()).
// Obręcz odpowiada na te same siły z opóźnieniem (ring: pochylenie, przechył, unoszenie, flare = rozbłysk przy zrywie, grip = zwarcie przy hamowaniu),
// stopy idą za jej płaszczyzną, a biodra (m.sx, m.sz) zostają za ruchem jak masa na sprężynie. Nazwy stanów i ręce/głowa: motion/flight-state.js.
// Kolejność w klatce: update -> mixer.update -> inertia.apply -> feet. Obręcz rysuje motion/aureola.js.
const LOOP=['Orbit','Stance','Cruise','Glide','Low','Ignition','Zenith','Brake','BankLeft','BankRight','TurnLeft','TurnRight','Climb','Dive','Levitate','Reach','Tuck','Alight','Depart','Launch'],ONCE=['Settle'],list=[...LOOP,...ONCE];
export async function loadFlight(root,url=new URL('hero-flight.glb',import.meta.url).href){
 const g=await new GLTFLoader().loadAsync(url),info=g.parser.json.animations,clips={},feet={};
 for(const name of list){const i=g.animations.findIndex(c=>c.name==='FL_'+name),c=g.animations[i];if(!c||!(c.duration>0))throw Error('Brak klipu lotu: '+name);
  for(const t of c.tracks){const b=T.PropertyBinding.parseTrackName(t.name);if(!T.PropertyBinding.findNode(root,b.nodeName)?.isBone)throw Error('Klip '+name+': brak kości '+t.name)}
  clips[name]=c;feet[name]=info[i].extras?.feet||null}
 return {clips,feet};
}
export function flightLayer(mixer,{clips,feet},G){
 const {H,S}=G,{clamp,smoothstep:s,damp}=T.MathUtils,A={},w={},g={};for(const k of list){A[k]=mixer.clipAction(clips[k]);w[k]=g[k]=0}
 const V=()=>new T.Vector3(),pos=V(),v=V(),v0=V(),a=V(),acc=V(),loc=V(),up=V(),q0=new T.Quaternion(),q=new T.Quaternion(),q2=new T.Quaternion(),e=V();
 const sig={speed:0,ax:0,ay:0,az:0,yaw:0,pit:0,climb:0,low:0,sink:0},ring={pitch:0,roll:0,y:0,flare:0,grip:0},rp=spring(8.5,.5),rr=spring(7.5,.48),hx=spring(9,.45),hz=spring(8,.5),m={push:0,stop:0,up:-1,kick:0,sx:0,sz:0,la:4,lev:0,reach:0,air:false,mount:-1,settle:-1,press:0,pin:0,k:1,plant:1,th:0,tc:0};
 let playing=false,total=0,have=0;
 function reset(){for(const k of list){A[k].stop();w[k]=g[k]=0}playing=false;total=0;m.mount=m.settle=m.up=-1;m.lev=m.reach=m.press=m.pin=m.kick=m.push=m.stop=m.sx=m.sz=0;m.la=4;hx.reset();hz.reset();m.air=false;m.th=m.tc=0;have=0;acc.set(0,0,0);loc.set(0,0,0)}
 // co ciało robi naprawdę; przeskok (mapa, odrodzenie, tunel) to nie ruch
 function sense(dt){
  const F=window.F,free=S.mode==='free'&&!!F,hv=free?F.hover:null;q.copy(H.q);
  if(have&&dt>0){a.subVectors(H.pos,pos);const far=a.length()>Math.max(60,(H.spd+(H.gvLen||0)+300)*dt*3);
   if(!far){a.divideScalar(dt*(S.slow||1));if(hv?.holding)a.set(0,0,0);else if(hv?.ref)a.sub(hv.st.relV);
    // prędkość w osiach ciała: skręt ze stałą prędkością nie jest zrywem
    a.applyQuaternion(q2.copy(q).invert());v0.copy(loc);loc.lerp(a,1-Math.exp(-20*dt));if(have>1)acc.lerp(a.subVectors(loc,v0).divideScalar(dt),1-Math.exp(-11*dt))}
   q2.copy(q0).invert().multiply(q);const y=2*Math.atan2(q2.y,Math.abs(q2.w))*(q2.w<0?-1:1)/dt;sig.yaw=damp(sig.yaw,Math.abs(y)<14?y:0,12,dt);const x=2*Math.atan2(q2.x,Math.abs(q2.w))*(q2.w<0?-1:1)/dt;sig.pit=damp(sig.pit,Math.abs(x)<14?x:0,12,dt)}
  pos.copy(H.pos);q0.copy(q);have=Math.min(3,have+1);
  sig.ax=acc.x;sig.ay=acc.y;sig.az=acc.z;
  const b=free?F.near:null;sig.vz=loc.z;sig.speed=loc.length();v.copy(loc).applyQuaternion(q);
  up.set(0,1,0);sig.low=sig.sink=0;
  if(b?.ctr){const alt=a.subVectors(H.pos,b.ctr).length()-b.R;if(alt<b.R*.36){up.copy(a).normalize();
   if(alt<Math.max(500,b.R*.1)){const h=a.length()-(F.floorAt||F.heightAt)(b,up),vr=-v.dot(up);sig.low=1-s(h,70,300);sig.sink=vr>12?(1-s(h/vr,.35,1.1))*(1-s(h,60,220)):0}}}
  sig.climb=sig.speed>1?Math.asin(clamp(v.dot(up)/sig.speed,-1,1)):0}
 // st: {boost 0..1, turn -1..1 (+ w lewo), fresh (wejście na obręcz z ziemi), weight}
 function update(dt,{boost=0,turn=0,fresh=false,weight=1}={}){
  weight=clamp(weight,0,1);if(weight===0){if(playing)reset();ring.pitch=rp.step(dt,0);ring.roll=rr.step(dt,0);ring.y=0;ring.flare=damp(ring.flare,0,6,dt);ring.grip=damp(ring.grip,0,6,dt);return}
  sense(dt);
  if(!playing){for(const k of list){const x=A[k].reset(),l=k!=='Settle';x.setLoop(T.LoopRepeat,Infinity);x.setEffectiveWeight(0).play();x.paused=!l}playing=true}
  if(fresh){m.mount=m.up=0;m.settle=-1}
  const Au=S.mode==='free'?window.F?.aureola:null,sp=sig.speed,flat=Math.hypot(loc.x,loc.z),cruise=s(flat,4,91),/* opadanie na stojąco to nie przelot */fast=Math.max(s(boost,.32,.88),s(sp,800,2800)*.6*cruise),bk=s(-sig.vz,10,60);
  const bank=s(Math.abs(turn),.06,.66)*.92*(1-.6*fast),rev=s(Math.abs(sig.yaw),2.95,4.6),low=sig.low*cruise*(1-fast),cl=s(sig.climb,.22,.75)*cruise*(1-.55*fast),dv=s(-sig.climb,.3,.85)*cruise*(1-.55*fast)*s(sig.vz,10,70);
  for(const k of list)g[k]=0;const over=(k,x)=>{for(const n of list)g[n]*=1-x;g[k]+=x};
  // odmiany: spokojny zawis i postawa swobodna, przelot prowadzący i spływający
  m.th=cruise<.1?(m.th+dt)%24:Math.min(m.th,1);m.tc=cruise>.9?(m.tc+dt)%16:m.tc;
  const st=s(m.th,8.5,10)*(1-s(m.th,20.5,22)),gl=s(m.tc,6.5,7.8)*(1-s(m.tc,13,14.3));
  g.Orbit=(1-cruise)*(1-st);g.Stance=(1-cruise)*st;g.Cruise=cruise*(1-gl);g.Glide=cruise*gl;
  if(low)over('Low',low*.9);if(cl)over('Climb',cl);if(dv)over('Dive',dv);if(fast)over('Zenith',fast*(1-.55*Math.max(cl,dv)));if(bk*cruise)over('Brake',bk*cruise*.55);
  if(bank)over(turn>0?'BankLeft':'BankRight',bank*Math.max(cruise,.45));if(rev)over(sig.yaw>0?'TurnLeft':'TurnRight',rev*(1-.4*fast));
  // zryw liczy się względem ostatnich chwil: ciało rzuca się w przód na początku rozpędzania i osiada w pozycji dopalacza, choć prędkość dalej rośnie
  const la=Math.log(Math.max(60,sig.az)),stir=clamp(la-m.la,-1,2.6);m.la=damp(m.la,la,la>m.la?1.5:5,dt);
  // siła narasta w ciele przez ok. 0,05 s: waga pozy rusza bez szarpnięcia nawet przy hamowaniu z prądu gwiezdnego (−19 tys. j./s²)
  const push=m.push=damp(m.push,s(sig.az,130,430)*clamp(.1+stir*.62,.1,.88),24,dt),stop=m.stop=damp(m.stop,s(-sig.az,80,380)*.95,24,dt);if(push)over('Ignition',push);if(stop)over('Brake',stop);
  if(sig.sink)over('Alight',sig.sink*(1-fast));
  // ruszenie z zawisu: ciężar spada przed obręcz, zanim ta nabierze prędkości; start z gruntu: ciało wyciąga się w górę
  if(m.up>=0){m.up+=dt;if(m.up>1.6)m.up=-1}const rise=m.up>=0?s(m.up,.16,.34)*(1-s(m.up,.92,1.42))*s(sig.climb,.2,.55)*(1-.6*fast):0;
  const dep=s(sig.az,50,150)*s(flat,2,18)*(1-s(flat,92,150))*(1-s(boost,.45,.9))*(1-rise)*(1-sig.sink);if(dep)over('Depart',dep*.94);if(rise)over('Launch',rise*.96);
  // tarcza: stopy odrywają się (Levitate), w powrocie nogi szukają obręczy (Reach), kontakt ugina całe ciało (Settle)
  const L=Au?clamp(Au.lift/.3,0,1):0,up_=!!Au&&(Au.levitating||Au.arc>.55);m.reach=damp(m.reach,up_?0:1,up_?20:9,dt);m.lev=s(L,.04,.4);
  if(L>.5)m.air=true;else if(m.air&&!up_&&L<.2){m.air=false;m.settle=0}
  if(m.lev){over('Levitate',m.lev);g.Reach+=g.Levitate*m.reach;g.Levitate*=1-m.reach}
  if(m.mount>=0){m.mount+=dt;const t=m.mount,r=s(t,.18,.34);over('Tuck',1-r);if(r)over('Reach',r*(1-s(t,.36,.46)));if(m.settle<0&&t>.36)m.settle=0;if(t>.5)m.mount=-1}
  if(m.settle>=0){m.settle+=dt;A.Settle.time=Math.min(m.settle,.799);if(m.settle>=.8)m.settle=-1;else over('Settle',s(m.settle,0,.07)*(1-s(m.settle,.5,.8))*(1-.55*Math.max(cruise,fast))*(1-.7*rise))}
  let sum=0,pl=0;for(const k of list){w[k]=!total?g[k]:damp(w[k],g[k],/Tuck|Reach|Settle|Levitate|Brake|Ignition/.test(k)?17:/Depart|Launch/.test(k)?12:/Stance|Orbit|Glide/.test(k)?6:10,dt);if(w[k]<1e-4&&!g[k])w[k]=0;sum+=w[k];if(feet[k])pl+=w[k]}
  total=sum||1;m.plant=pl/total;for(const k of list)A[k].setEffectiveWeight(weight*w[k]/total);
  // obręcz: przód w dół przy zrywie, w górę przy hamowaniu, krawędź do środka skrętu; ugięcie kolan od przyspieszenia w osi ciała
  m.kick=damp(m.kick,push,push>m.kick?16:5,dt);
  ring.pitch=rp.step(dt,clamp(sig.az/1000,-1,.8)*.2+.05*fast);ring.roll=rr.step(dt,clamp(-turn*.15-sig.yaw*.035,-.3,.3));
  ring.flare=damp(ring.flare,Math.max(push*1.1,dep*.5,rise*.7),ring.flare<push?15:4.2,dt);ring.grip=damp(ring.grip,stop,ring.grip<stop?14:4.5,dt);
  // biodra: masa na sprężynie; zostają za zrywem i wypadają na zewnątrz skrętu, kolana to widać, bo stopy stoją w kotwicach
  const sx=sig.ax+sp*sig.yaw;m.sx=hx.step(dt,-sx/(500+Math.abs(sx))*.055);m.sz=hz.step(dt,-sig.az/(700+Math.abs(sig.az))*.05);
  ring.y=Math.sin(S.t*2.2)*.015*(1-cruise);m.press=damp(m.press,clamp(sig.ay/1400,-.5,1)*.08,9,dt)}
 // ————— stopy na obręczy: po mikserze i bezwładności pozy —————
 let legs=null,hips=null;const P=V(),K=V(),C=V(),dr=V(),ac=V(),pole=V(),kn=V(),tg=[V(),V()],tq=[new T.Quaternion(),new T.Quaternion()],Qr=new T.Quaternion(),hq=new T.Quaternion(),pq=new T.Quaternion(),eu=new T.Euler();
 function find(){const b={};G.heroModel.traverse(o=>{if(o.isBone)b[o.name.replace(/^mixamorig:?/,'')]??=o});hips=b.Hips;legs=['Left','Right'].map(n=>[b[n+'UpLeg'],b[n+'Leg'],b[n+'Foot']])}
 function aim(b,child,dir){b.parent.getWorldQuaternion(pq).invert();b.getWorldPosition(e);const c=child.getWorldPosition(C).sub(e).normalize().applyQuaternion(pq);b.quaternion.premultiply(q.setFromUnitVectors(c,e.copy(dir).normalize().applyQuaternion(pq)));b.updateWorldMatrix(false,true)}
 // k: siła dociśnięcia z zewnątrz (0 w beczce uniku i zaraz po zmianie stanu, gdy poza jeszcze wygasa)
 function pinFeet(dt,k=1){
  if(!playing){m.k=k;return}if(!legs)find();k=m.k=damp(m.k,k,k?9:22,dt);
  m.pin=k*s(m.plant,.35,.95);if(m.pin){hips.position.y-=m.press*m.pin;hips.position.x+=m.sx*m.pin;hips.position.z+=m.sz*m.pin}if(m.pin<.002)return;
  let sum=0;for(let i=0;i<2;i++){tg[i].set(0,0,0);tq[i].set(0,0,0,0)}
  for(const n of list)if(feet[n]&&w[n]){sum+=w[n];for(let i=0;i<2;i++){const f=feet[n][i],o=tq[i],x=w[n]*(o.x*f[3]+o.y*f[4]+o.z*f[5]+o.w*f[6]<0?-1:1);tg[i].x+=f[0]*w[n];tg[i].y+=f[1]*w[n];tg[i].z+=f[2]*w[n];o.set(o.x+f[3]*x,o.y+f[4]*x,o.z+f[5]*x,o.w+f[6]*x)}}
  if(!sum)return;Qr.setFromEuler(eu.set(ring.pitch,0,ring.roll));const M=G.heroModel;M.updateWorldMatrix(true,true);M.getWorldQuaternion(hq);const sc=M.getWorldScale(e).x;
  for(let i=0;i<2;i++){tg[i].divideScalar(sum).applyQuaternion(Qr).applyMatrix4(M.matrixWorld);tq[i].normalize().premultiply(Qr).premultiply(hq)}
  // biodra niżej, gdy noga nie sięga obręczy
  let drop=0;legs.forEach(([u,k_,f],i)=>{u.getWorldPosition(P);k_.getWorldPosition(K);f.getWorldPosition(C);const l=P.distanceTo(K)+K.distanceTo(C);drop=Math.max(drop,P.distanceTo(tg[i])-l*.985)});
  if(drop>0){hips.position.y-=Math.min(.25,drop*1.1/sc)*m.pin;hips.updateWorldMatrix(false,true)}
  legs.forEach(([u,k_,f],i)=>{u.getWorldPosition(P);k_.getWorldPosition(K);f.getWorldPosition(C);const l1=P.distanceTo(K),l2=K.distanceTo(C);
   f.getWorldQuaternion(q2);q2.slerp(tq[i],m.pin);C.lerp(tg[i],m.pin);const goal=kn.copy(C);f.getWorldPosition(C);
   dr.copy(goal).sub(P);const d=clamp(dr.length(),Math.abs(l1-l2)+1e-3,(l1+l2)*.999);dr.normalize();
   ac.copy(C).sub(P).normalize();pole.copy(K).sub(P);pole.addScaledVector(ac,-pole.dot(ac));e.set(0,0,1).applyQuaternion(hq);e.addScaledVector(ac,-e.dot(ac));pole.addScaledVector(e,l1*.05).applyQuaternion(q.setFromUnitVectors(ac,dr));pole.addScaledVector(dr,-pole.dot(dr)).normalize();
   const x=(d*d+l1*l1-l2*l2)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),dirK=K.copy(dr).multiplyScalar(x).addScaledVector(pole,h),end=ac.copy(dr).multiplyScalar(d).sub(dirK);
   aim(u,k_,dirK);aim(k_,f,end);f.quaternion.copy(f.parent.getWorldQuaternion(pq).invert()).multiply(q2);f.updateWorldMatrix(false,true)})}
 return {update,reset,feet:pinFeet,ring,sig,m,clips,anchors:feet,get weights(){return Object.fromEntries(list.map(k=>[k,A[k].getEffectiveWeight()]))}};
}
