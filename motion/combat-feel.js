import * as T from 'three';
import {readout} from './combat-readout.js';
import {heatMarks} from './vfx/heat.js';
import {rockShards} from './vfx/shards.js';
import {strike as rayHit} from './strike.js';
// COMBAT2: odczucie walki. Moduł nie liczy obrażeń ani HP: dostaje wynik trafienia policzony przez grę (motion/ships.js, hitBeast,
// solid.js, habitat.js) i zamienia go na reakcję zależną od klasy masy, przerwanie ataku, impuls kamery i czytelną informację.
//
// Klasy masy (MASS): push = impuls prędkości [j/s], tilt = wychylenie bryły [rad], freq/damp = powrót (sprężyna),
// poise = suma obrażeń, która wytrąca, cool = odporność po wytrąceniu [s], stop = hitstop [s], kick = impuls kamery [j].
//  LEKKA: silny odrzut i szybki powrót; ŚREDNIA: wytrącenie kierunkowe, częściowy opór; CIĘŻKA: małe przesunięcie, próg;
//  BOSS: reakcja miejscowa, nigdy nie jest wytrącany (poise = nieskończoność), stan ataku nietykalny.
//
// Wspólny interfejs dla bossów (LEVI2 i inni): F.combat
//  on(fn)            fn(r) po każdym potwierdzonym trafieniu gracza; r={kind,o,cls,dmg,dealt,type,p,dir,local,power,stagger,killed}
//                    r.type: 'hit'|'armor'|'weak'|'resist'|'immune'|'break'; r żyje tylko w czasie wywołania (jeden wspólny obiekt)
//  flinch(o)         {dir,p,amp,t} ostatniej reakcji miejscowej (amp gaśnie do 0), do wychylenia kości w miejscu trafienia
//  report(o,{...})   zgłoszenie własnego wyniku (np. płyta pancerza), gdy boss liczy obrażenia sam
//  threat(o,p,sec)   zapowiedź ataku: wskaźnik kierunku, gdy cel jest poza kadrem
export const MASS={
 light:{push:220,tilt:.7,freq:15,damp:.66,poise:2.5,cool:.9,stop:.045,kick:.55},
 medium:{push:120,tilt:.34,freq:9,damp:.62,poise:4,cool:2,stop:.065,kick:.9},
 heavy:{push:20,tilt:.075,freq:5,damp:.75,poise:9,cool:5,stop:.09,kick:1.35},
 boss:{push:0,tilt:0,freq:7,damp:.7,poise:Infinity,cool:0,stop:.085,kick:1.3}};
const SHIP={fighter:'light',cutter:'light',transport:'medium',miner:'medium',wreck:'medium',freighter:'heavy',mother:'heavy'};
export const massOf=(kind,o)=>kind==='ship'?SHIP[o.type]||'medium':kind==='beast'?(o.boss||o.encounter?'boss':'medium'):kind==='solid'?'heavy':'light';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function combatFeel(G,F,X){
 const {S,H,camera,scene}=G,W=F.W,V=()=>new T.Vector3();
 const read=readout(G,F),heat=heatMarks(scene,F),rocks=rockShards(G,F,X);
 X.near=[];let nearT=0;
 const recs=new Map(),subs=[],stats={hits:0,staggers:0,interrupts:0,kicks:0,pushed:0,taken:0};
 const d=V(),ax=V(),t1=V(),t2=V(),q=new T.Quaternion(),out={kind:'',o:null,cls:'',dmg:0,dealt:0,type:'hit',p:null,dir:V(),local:V(),power:1,stagger:false,killed:false};
 const upW=()=>F.landed?t2.copy(H.pos).sub(F.landed.ctr).normalize():t2.copy(G.up);
 // kierunek ciosu: od bohatera do celu z domieszką kierunku zamachu (Zachód/Wschód w bok, Zenit w górę, Zmierzch w dół)
 function strikeDir(p,via,o){
  o.copy(p).sub(H.pos);if(o.lengthSq()<1e-4)o.copy(G.fwd);o.normalize();
  const cc=via==='blade'&&F.contact?.cur;if(cc?.cut&&cc.cut.lengthSq()>.5)return o.multiplyScalar(.6).addScaledVector(cc.cut,.8).normalize(); // prawdziwy tor klingi
  if(via==='blade'&&W.swing>0){const m={Left:'West',Right:'East',Up:'Zenith',Down:'Fall'}[W.airDir]||W.sunMove;
   if(m==='West')o.addScaledVector(G.right,.75);else if(m==='East')o.addScaledVector(G.right,-.75);
   else if(m==='Zenith')o.addScaledVector(upW(),.55);else if(m==='Fall')o.addScaledVector(upW(),-.6);
   o.normalize()}
  return o}
 function rec(kind,o){let r=recs.get(o);
  if(!r){r={kind,o,poise:0,cool:0,since:9,amp:0,vel:0,x:0,wait:0,dir:V(),p:V(),axis:V(),off:V(),oV:V(),sV:V(),hold:0,baseQ:new T.Quaternion(),outQ:new T.Quaternion(),baseP:V(),outP:V(),on:false,flinch:{dir:null,p:null,amp:0,t:9}};
   r.flinch.dir=r.dir;r.flinch.p=r.p;recs.set(o,r)}
  return r}
 const bodyOf=r=>r.kind==='ship'?(r.o.m.userData.hull||r.o.m.children[0]):r.kind==='beast'&&!r.o.encounter?r.o.g:null;
 // ——— główne wejście: potwierdzone trafienie gracza ———
 function hit(kind,o,dmg,dealt,p,via,{type='hit',killed=false,pct=0}={}){
  const cls=massOf(kind,o),M=MASS[cls],r=rec(kind,o),power=clamp(.55+dealt/5,.55,1.7);
  strikeDir(p,via,d);stats.hits++;
  r.since=0;r.dir.copy(d);r.p.copy(p);r.flinch.amp=power;r.flinch.t=0;
  // ciągły promień drży, ale nie odrzuca przy każdym ułamku trafienia
  const cont=via==='beam',f=cont?.22:1;
  let stagger=false;
  if(type!=='immune'&&!killed){
   r.poise+=dealt*(cont?.5:1);
   const lim=kind==='ship'&&cls==='heavy'?M.poise*Math.sqrt((X.maxHp(o)||20)/20):M.poise;
   if(r.poise>=lim&&r.cool<=0){stagger=true;r.poise=0;r.cool=M.cool;stats.staggers++}
   push(kind,o,M,d,power*f*(stagger?1.25:1));
   if((stagger||via==='blade'&&!cont)&&kind==='ship'&&(cls==='light'||cls==='medium')){r.hold=via==='blade'?.75:.6;r.grip=via==='blade'?30:9;if(via==='blade')o.held=S.t+r.hold} /* cięcie trzyma statek w zwarciu do następnego cięcia: myśliwiec wymaga teraz czterech, nie dwóch */ // wytrącony statek na chwilę traci ciąg
   if(stagger&&interrupt(kind,o,cls,dealt))stats.interrupts++;
   // oś wychylenia: moment siły względem środka celu (trafienie z boku obraca, w środek przechyla od ciosu)
   const c=kind==='ship'?o.m.position:o.pos;if(c){t1.copy(p).sub(c);ax.crossVectors(t1,d);if(ax.lengthSq()<1e-3)ax.crossVectors(upW(),d);if(ax.lengthSq()>1e-6){ax.normalize();if(r.x<.02)r.axis.copy(ax);else r.axis.lerp(ax,.6).normalize()}
    r.wait=cont?0:M.stop;r.vel+=M.tilt*M.freq*power*f*(stagger?1.5:1)}
  }
  if(via==='blade'||via==='arrow'||killed)kick(d,M.kick*power*(killed?1.35:1)*(via==='arrow'?.4:1),p);
  out.kind=kind;out.o=o;out.cls=cls;out.dmg=dmg;out.dealt=dealt;out.type=type;out.p=p;out.dir.copy(d);out.power=power;out.stagger=stagger;out.killed=killed;
  const node=o.m||o.g;if(node?.worldToLocal)node.worldToLocal(out.local.copy(p));
  for(const fn of subs)fn(out);
  contactFx(cls,type,p,d,power,stagger,cont);
  read.hit(o,p,dealt,{type,killed,strong:W.sunMove==='Nova'||dealt>=4.4,stagger,pct});
  return out}
 function push(kind,o,M,dir,k){
  if(!M.push)return;stats.pushed++;
  if(kind==='ship'){if(o.type==='wreck'&&!o.free)return;if(o.free)o.vl.addScaledVector(dir,M.push*k*.35);else if(o.ov){o.ov.addScaledVector(dir,M.push*k);recs.get(o).sV.addScaledVector(dir,M.push*k)}}
  else if(kind==='beast'){const r=recs.get(o);r.oV.addScaledVector(dir,M.push*k*1.5)}}
 // przerwanie ataku: tylko przy wytrąceniu. Statek zaczyna ostrzał od nowa, bestia traci zapowiedzianą szarżę; boss nigdy.
 function interrupt(kind,o,cls,dealt){
  if(kind==='ship'){const a=o.ai;if(!a||o.free)return false;
   a.n=Math.max(a.n||0,cls==='heavy'?2.2:1.3);
   if(a.s==='counter'){a.s='dodge';a.t=.75;return true}
   return a.s==='chase'||cls==='heavy'}
  if(kind==='beast'&&cls!=='boss'){
   o.stun=Math.max(o.stun||0,.28);
   if(o.state==='tele'||o.state==='lunge'&&dealt>=3){o.state='recover';o.t=0;return true}}
  return false}
 // reakcja materiału: pancerz odbija iskry po stycznej, odporność gasi błysk, słaby punkt rozlewa żar
 function contactFx(cls,type,p,dir,power,stagger,cont){
  const v=F.vfx;if(!v)return;const g=clamp(camera.position.distanceTo(p)/60,1,12);
  if(type==='armor'||type==='shield'||type==='resist'||cls==='heavy'&&!cont){
   ax.copy(dir).negate();t1.set(ax.y,ax.z,ax.x).cross(ax).normalize();t2.crossVectors(ax,t1);
   for(let i=0,n=v.count(cont?3:14*power,p,2);i<n;i++){const a=Math.random()*6.283,s=(50+Math.random()*110)*Math.sqrt(g),c=Math.cos(a)*s,e=Math.sin(a)*s;
    v.add.emit(p.x,p.y,p.z,t1.x*c+t2.x*e+ax.x*s*.25,t1.y*c+t2.y*e+ax.y*s*.25,t1.z*c+t2.z*e+ax.z*s*.25,.16+Math.random()*.24,.2*g,.3,.62,.8,1,1,1,3,0,0,0,2.6)}
   if(!cont)v.ring(p,ax,{size:7*g*power,life:.16,color:0x9fc4ff,prio:1})}
  if(type==='weak'||type==='break'){v.ring(p,ax.copy(dir).negate(),{size:12*g,life:.3,color:0xff7a20,prio:2});
   for(let i=0,n=v.count(20,p,5);i<n;i++){t1.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().addScaledVector(dir,-.6).multiplyScalar((60+Math.random()*120)*Math.sqrt(g));
    v.add.emit(p.x,p.y,p.z,t1.x,t1.y,t1.z,.3+Math.random()*.35,.3*g,.2,1,.42,.08,1,1,2.4,0,0,0,2)}}
  if(stagger){v.ring(p,ax.copy(dir),{size:16*g,life:.3,color:0xffe2a0,prio:2});
   for(let i=0,n=v.count(18,p,5);i<n;i++){t1.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(.7).add(dir).normalize().multiplyScalar((90+Math.random()*180)*Math.sqrt(g));
    v.add.emit(p.x,p.y,p.z,t1.x,t1.y,t1.z,.22+Math.random()*.3,.24*g,.2,1,.86,.55,1,1,3.2,0,0,0,2.4)}}
 }
 // masa celu wydłuża albo skraca zatrzymanie ostrza (motion/blade-contact.js trzyma je w widełkach klasy ciosu)
 const weight=(kind,o)=>{if(kind==='mob')return o.heavy?1.2:o.raid?1:.88;if(kind==='manta')return .85;if(kind==='rock')return 1.1;const c=massOf(kind,o);return c==='light'?.92:c==='medium'?1.06:1.28};
 const stopFor=(kind,o,power=1)=>MASS[massOf(kind,o)].stop*(power>1.2?1.25:1);
 // ——— kamera: krótki impuls w kierunku ciosu (sprężyna tłumiona krytycznie), mnożony przez suwak wstrząsów ———
 const kp=V(),kv=V(),kr=V();let kRoll=0,kRv=0;
 function kick(dir,amp,p){const far=p?clamp(1-camera.position.distanceTo(p)/2600,.12,1):1;amp=Math.min(3,amp*far);stats.kicks++;
  kr.copy(dir);const cd=camera.getWorldDirection(t1),along=kr.dot(cd);kr.addScaledVector(cd,-along*.35);
  kv.addScaledVector(kr,amp*34);if(kv.length()>90)kv.setLength(90);kRv+=clamp(kr.dot(G.right),-1,1)*-amp*.16}
 function cameraKick(cam,dt){
  const w=26,s=Math.min(dt,.05);if(kv.lengthSq()<1e-5&&kp.lengthSq()<1e-6&&Math.abs(kRoll)<1e-5&&Math.abs(kRv)<1e-4){kp.setScalar(0);kv.setScalar(0);kRoll=kRv=0;return}
  // rozwiązanie zamknięte (niezależne od liczby klatek): x(t)=(x0+(v0+w x0)t)e^{-wt}
  const e=Math.exp(-w*s);t1.copy(kv).addScaledVector(kp,w);kp.addScaledVector(t1,s).multiplyScalar(e);kv.copy(t1).multiplyScalar(e).addScaledVector(kp,-w);
  const b=kRv+w*kRoll;kRoll=(kRoll+b*s)*e;kRv=b*e-w*kRoll;
  const k=(F.vol?.k??1);if(k<=0)return;
  cam.position.addScaledVector(kp,k*Math.max(1,Math.sqrt(S.grow||1)));cam.rotateZ(kRoll*k)}
 // ——— wejścia z gry ———
 // statek: h0 = HP przed ciosem (gra policzyła już HP i odporność)
 function shipHit(e,dmg,h0,p,via){
  const killed=e.hp<=0||e.dying>0||e.dead>0,raw=killed?Math.min(h0,dmg):h0-e.hp;
  if(!(raw>0))return;const res=!killed&&raw<dmg*.999?1-raw/dmg:0;
  hit('ship',e,dmg,raw,p||e.m.position,via,{type:res?'resist':'hit',pct:res,killed})}
 const snap={hp:0,plates:0,open:true};
 function preBeast(be){snap.hp=be.hp;snap.plates=0;snap.open=be.encounter?be.encounter.open!==false:true;const P=be.encounter?.plates;if(P)for(const q of P)snap.plates+=q.hp;return snap}
 // f: ile HP to jeden punkt broni (pokazujemy i sumujemy punkty); weak: trafienie w głowę (motion/damage.js)
 function beastHit(be,dmg,p,via,f=1,weak=false){
  const E=be.encounter,lost=snap.hp-be.hp;let plates=0;if(E?.plates)for(const q of E.plates)plates+=q.hp;
  const pl=snap.plates-plates,pt=p||be.pos,killed=be.hp<=0||be.state==='dead';
  if(pl>0)hit('beast',be,dmg,pl,pt,via,{type:E.plates.some(q=>q.hp===0&&!q.seen&&(q.seen=1))?'break':'armor'});
  else if(lost>0)hit('beast',be,dmg/f,Math.min(lost,snap.hp)/f,pt,via,{type:weak||E&&lost>Math.min(8,dmg)*1.5?'weak':'hit',killed});
  else if(E&&!snap.open)hit('beast',be,dmg,0,pt,via,{type:'immune'})}
 function solidHit(o,dmg,h0,p){const killed=o.hp<=0;const f=F.damage?.scale('solid',o)||1;hit('solid',o,dmg/f,Math.min(dmg,h0)/f,p,W.lz?'beam':'blade',{killed})}
 // mieszkańcy strefy i drapieżniki: bez bryły do wychylenia, tylko informacja i lekki impuls
 function mobHit(o,dmg,h0){const cc=F.contact?.cur,p=W.swing>0&&cc?.at&&cc.cut?cc.at:o.world;if(!p||h0<=0)return;const killed=o.hp<=0;strikeDir(p,'blade',d);if(W.swing>0&&!(cc&&cc.n>0))kick(d,MASS.light.kick*(cc?cc.def.cls==='light'?.75:cc.def.cls==='heavy'?1.5:2.1:.7)*(o.heavy?1.25:1),p);
  if(F.vfx)for(let i=0,n=F.vfx.count(12,p,4);i<n;i++){t1.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(.9).add(d).normalize().multiplyScalar(18+Math.random()*50);F.vfx.add.emit(p.x,p.y,p.z,t1.x,t1.y,t1.z,.18+Math.random()*.25,.1,.2,1,.7,.35,1,1,1.2,0,0,0,3)}
  const f=F.damage?.scale(o.wings?'manta':'mob',o)||1;read.hit(o,p,Math.min(h0,dmg)/f,{killed});F.vitals?.mark(o)}
 function report(o,{dmg=0,dealt=dmg,p,type='hit',via='blade',killed=false}={}){return hit(o.pos?'beast':'ship',o,dmg,dealt,p||o.pos||o.m.position,via,{type,killed})}
 // obrażenia otrzymane przez bohatera (game.js hurt): kierunek ze źródła, a bez źródła z najbliższego atakującego
 function onHurt(n,src){
  stats.taken++;let s=src||null;
  if(!s){let best=Infinity;for(const be of X.beasts){if(!X.beastOK(be))continue;const k=be.pos.distanceTo(H.pos);if(k<be.L*2.5&&k<best){best=k;s=be.pos}}}
  if(s){d.copy(H.pos).sub(s);if(d.lengthSq()>1e-4){d.normalize();kick(d,clamp(n/14,.7,2.2))}}
  read.taken(n,s)}
 // ——— uszkodzony silnik: niekontrolowany obrót z ramienia trafienia i resztkowego ciągu ———
 function spin(e){
  const cls=massOf('ship',e),rate=cls==='light'?2.6:cls==='medium'?1.5:.42,w0=e.w.length();// w0: obrót wylosowany przez motion/ships.js, dolna granica
  strikeDir(e.m.position,'',d);
  if(e.hitL){t1.copy(e.hitL).applyQuaternion(e.m.quaternion);ax.crossVectors(t1,d)}else ax.set(0,0,0);
  if(ax.lengthSq()<1e-4)ax.set(Math.random()-.5,Math.random()-.5,Math.random()-.5);ax.normalize();
  // beczka wokół osi kadłuba: jeden silnik nadal ciągnie
  t2.set(0,0,1).applyQuaternion(e.m.quaternion);const side=(e.hitL?.x||0)>=0?1:-1;
  e.w.copy(ax).multiplyScalar(rate*.6).addScaledVector(t2,rate*.8*side);
  const wl=e.w.length(),lo=Math.max(w0,rate*.7);if(wl<1e-3)e.w.copy(t2).multiplyScalar(lo*side);else if(wl<lo)e.w.multiplyScalar(lo/wl);
  e.spinT=cls==='heavy'?5:3.2;spins.push(e)}
 const spins=[],box=new T.Box3(),tmp=V();
 // punkt na kadłubie, z którego lecą iskry: gondola silnika, a bez niej rufa z rzeczywistej bryły (raz na statek), nie z promienia kolizji
 function enginePoint(e,o){
  const g=e.eng&&e.eng[0];if(g){g.updateWorldMatrix(true,false);return o.setFromMatrixPosition(g.matrixWorld)}
  if(!e.stern){const h=e.m.userData.hull||e.m.children[0]||e.m,q0=e.m.quaternion.clone(),p0=e.m.position.clone();
   e.m.quaternion.identity();e.m.position.set(0,0,0);e.m.updateMatrixWorld(true);box.setFromObject(h);box.getCenter(o);box.getSize(tmp);
   e.stern=new T.Vector3(o.x+(e.hitL&&e.hitL.x<0?-.18:.18)*tmp.x,box.min.y+tmp.y*.2,o.z-.4*tmp.z);
   if(!Number.isFinite(e.stern.x))e.stern.set(0,0,0);e.m.quaternion.copy(q0);e.m.position.copy(p0);e.m.updateMatrixWorld(true)}
  return o.copy(e.stern).applyQuaternion(e.m.quaternion).add(e.m.position)}
 function spinUpdate(dt){for(let i=spins.length-1;i>=0;i--){const e=spins[i];e.spinT-=dt;
  if(e.spinT<=0||!e.free||e.bh||e.dead>0||e.dying>0||!e.m.visible){spins.splice(i,1);continue}
  const r=e.hr||e.m.scale.x,heavy=massOf('ship',e)==='heavy';t1.set(0,0,1).applyQuaternion(e.m.quaternion);
  e.vl.addScaledVector(t1,(heavy?14:90)*dt);if(e.vl.length()>700)e.vl.setLength(700);
  if(e.m.position.distanceToSquared(H.pos)>6e7||!F.vfx)continue;
  // ogon iskier i odłamków z uszkodzonego silnika, z prędkością statku
  e.spA=(e.spA||0)+dt*70;while(e.spA>=1){e.spA--;enginePoint(e,t2);
   const s=r*(.9+Math.random()),hot=Math.random()<.6;
   F.vfx.add.emit(t2.x,t2.y,t2.z,e.vl.x*.6-t1.x*s+(Math.random()-.5)*r,e.vl.y*.6-t1.y*s+(Math.random()-.5)*r,e.vl.z*.6-t1.z*s+(Math.random()-.5)*r,.35+Math.random()*.6,r*.035,.3,1,hot?.72:.36,hot?.35:.06,1,1,2.6,0,0,0,.8)}}}
 // ślad promienia na statku: trafienie gry liczy się na kuli, więc punkt i normalną bierzemy z próbki powierzchni kadłuba
 // (do 1500 wierzchołków na geometrię, liczone raz; pełny raycast siatki to kilkanaście ms). Wiązka obok bryły nie zostawia plamy w próżni.
 const skins=new Map(),inv=new T.Matrix4(),mw=new T.Matrix4(),nm=new T.Matrix3(),o3=V(),d3=V();let scT=-9;
 function skin(m){
  const parts=[];let n=0;(m.userData.hull||m).traverse(x=>{if(x.isMesh&&x.visible&&x.geometry?.attributes.normal&&x.material?.blending!==T.AdditiveBlending){parts.push(x);n+=x.geometry.attributes.position.count}});
  if(!parts.length)return null;const key=parts[0].geometry.uuid;let a=skins.get(key);if(a)return a;
  const step=Math.max(1,Math.ceil(n/1500)),out=[];inv.copy(m.matrixWorld).invert();
  for(const x of parts){const P=x.geometry.attributes.position,N=x.geometry.attributes.normal;mw.multiplyMatrices(inv,x.matrixWorld);nm.getNormalMatrix(mw);
   for(let i=0;i<P.count;i+=step){t1.fromBufferAttribute(P,i).applyMatrix4(mw);t2.fromBufferAttribute(N,i).applyMatrix3(nm).normalize();out.push(t1.x,t1.y,t1.z,t2.x,t2.y,t2.z)}}
  a={d:new Float32Array(out),r:0};for(let i=0;i<out.length;i+=6)a.r=Math.max(a.r,Math.hypot(out[i],out[i+1],out[i+2]));skins.set(key,a);return a}
 function scorch(m,end,dir,size,life=6){
  if(S.t-scT<.2)return false;scT=S.t;m.updateWorldMatrix(true,true);const a=skin(m);if(!a)return false;
  inv.copy(m.matrixWorld).invert();o3.copy(end).applyMatrix4(inv);d3.copy(dir).transformDirection(inv);
  const D=a.d,lim=a.r*.13;let best=-1,bs=Infinity;
  for(let i=0;i<D.length;i+=6){if(D[i+3]*d3.x+D[i+4]*d3.y+D[i+5]*d3.z>-.15)continue;// tylko powierzchnia zwrócona do wiązki
   const x=D[i]-o3.x,y=D[i+1]-o3.y,z=D[i+2]-o3.z,al=x*d3.x+y*d3.y+z*d3.z,p2=x*x+y*y+z*z-al*al;if(p2>lim*lim)continue;
   const sc=al+Math.sqrt(Math.max(0,p2))*2;if(sc<bs){bs=sc;best=i}}
  if(best<0)return false;
  t1.set(D[best],D[best+1],D[best+2]).applyMatrix4(m.matrixWorld);t2.set(D[best+3],D[best+4],D[best+5]).transformDirection(m.matrixWorld);
  heat.mark(t1,t2,size,{parent:m,life});stats.scorch=(stats.scorch||0)+1;return true}
 // Zgodność obrazu z trafieniem: gra liczy trafienie na kuli wokół celu, a kadłub i ciało bestii są od niej węższe. Zwraca punkt na torze strzału,
 // w którym tor dochodzi do widocznej powierzchni (gdy mija ją bokiem: miejsce największego zbliżenia). Tylko dla obrazu, obrażeń nie zmienia.
 const sf=V(),sd=V(),sg=V();
 function surface(kind,o,p,dir,out=V()){
  out.copy(p);if(dir.lengthSq()<1e-8)return out;sd.copy(dir).normalize();let al=0;
  if(kind==='ship'){
   // najbliższy trójkąt kadłuba na torze (paczki trójkątów z motion/strike.js)
   const m=o.m,R=F.shipRad(o)*3;m.updateWorldMatrix(true,true);t1.copy(p).addScaledVector(sd,-R);let q=Infinity;
   (m.userData.hull||m).traverse(x=>{if(x.isMesh&&x.visible&&x.geometry&&x.material?.blending!==T.AdditiveBlending)q=Math.min(q,rayHit(x,t1,sd,.04,R*3,x.material?.side!==T.FrontSide))});
   if(q<Infinity)return out.addScaledVector(sd,q-R);
   // tor mija bryłę (prześwit albo bok): miejsce największego zbliżenia do próbek powierzchni
   const a=skin(m);if(!a){al=sf.copy(m.position).sub(p).dot(sd);return out.addScaledVector(sd,al)}
   inv.copy(m.matrixWorld).invert();o3.copy(p).applyMatrix4(inv);d3.copy(sd).transformDirection(inv);
   const D=a.d;let bn=Infinity;
   for(let i=0;i<D.length;i+=6){const x=D[i]-o3.x,y=D[i+1]-o3.y,z=D[i+2]-o3.z,l=x*d3.x+y*d3.y+z*d3.z,p2=x*x+y*y+z*z-l*l;if(p2<bn){bn=p2;al=l}}
   al*=m.matrixWorld.getMaxScaleOnAxis()
  }else if(kind==='beast'&&o.caps&&!o.encounter){
   let bs=Infinity;for(const c of o.caps)for(let j=0;j<3;j++){sf.lerpVectors(c.a1,c.b1,j/2).sub(p);const l=sf.dot(sd),r=o.L*c.r*(o.sc||1),q=sg.copy(sf).addScaledVector(sd,-l).length(),s=q<r?l-Math.sqrt(r*r-q*q):l+(q-r)*4;if(s<bs){bs=s;al=q<r?s:l}}
   if(bs===Infinity)return out
  }else return out;
  return out.addScaledVector(sd,al)}
 // rozpad kadłuba: wybuch z krótkim jądrem, stożkiem w kierunku ostatniego ciosu i żarzącymi się blachami
 function explode(e){
  const v=F.vfx;if(!v)return;const p=e.m.position,r=e.hr||e.m.scale.x,k=clamp(r/50,.8,9);if(camera.position.distanceTo(p)>v.Q.far)return;
  const f=recs.get(e);if(f&&f.since<3)d.copy(f.dir);else d.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();
  v.flash(p,{size:r*1.5,life:.16,color:0xffb050,prio:3});v.ring(p,d,{size:r*3.4,life:.55,color:0xff9040,prio:3});v.pulse(p,{intensity:18,distance:r*9,color:0xffa050,life:.35});
  for(let i=0,n=v.count(110,p,26);i<n;i++){t1.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().addScaledVector(d,.55).normalize();const s=r*(1.2+Math.random()*4.2),hot=Math.random();
   v.add.emit(p.x+t1.x*r*.25,p.y+t1.y*r*.25,p.z+t1.z*r*.25,e.vl.x+t1.x*s,e.vl.y+t1.y*s,e.vl.z+t1.z*s,.45+hot*1.1,r*(.012+.02*Math.random()),.25,1,.3+.55*(1-hot),.05+.35*(1-hot),1,1,2.6,0,0,0,1.5)}
  for(let i=0,n=v.count(34,p,10);i<n;i++){t1.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize().addScaledVector(d,.4);const s=r*(.5+Math.random()*1.7),c=.12+Math.random()*.2;
   v.dust.emit(p.x,p.y,p.z,e.vl.x+t1.x*s,e.vl.y+t1.y*s,e.vl.z+t1.z*s,1.4+Math.random()*1.6,r*(.03+.05*Math.random()),.7,c*1.2,c,c*.95,1,3,1,0,0,0,.35)}
  for(let i=0,n=v.count(16,p,5);i<n;i++){t1.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();const s=r*(.3+Math.random()*.7);
   v.dust.emit(p.x,p.y,p.z,e.vl.x+t1.x*s,e.vl.y+t1.y*s,e.vl.z+t1.z*s,.9+Math.random()*.8,r*.22,2.4,.3,.2,.16,.34,0,1,0,0,0,1.4)}}
 // ——— zapowiedź ataku wroga: energia zbiera się przed strzałem / szarżą ———
 let teleA=0;
 function anticipate(dt){
  const v=F.vfx;if(!v)return;teleA+=dt*60;const n=Math.min(4,Math.floor(teleA));teleA-=n;
  for(const be of X.beasts){if(be.encounter||be.state!=='tele'||!X.beastOK(be))continue;
   const k=clamp(be.t/1.25,0,1);t2.copy(be.pos).addScaledVector(be.fwdv,be.L*.34);read.threat(be,t2,.12);
   for(let i=0;i<n;i++){t1.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();const R=be.L*(.3-.12*k),l=.3;
    v.add.emit(t2.x+t1.x*R,t2.y+t1.y*R,t2.z+t1.z*R,-t1.x*R/l,-t1.y*R/l,-t1.z*R/l,l,be.L*.008,.2,1,.2+.3*k,.45,.9,1,2,0,0,0,0)}}
  if(!n)return;
  for(const e of X.near){const a=e.ai;if(!a||e.free||!(a.n>0&&a.n<.32)||a.s!=='counter'&&a.s!=='chase'||e.m.position.distanceToSquared(H.pos)>9e6)continue;
   const r=e.hr||e.m.scale.x;t2.set(0,0,r*.9).applyQuaternion(e.m.quaternion).add(e.m.position);
   for(let i=0;i<Math.min(2,n);i++){t1.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();const l=.16,R=r*.35;
    v.add.emit(t2.x+t1.x*R,t2.y+t1.y*R,t2.z+t1.z*R,e.vl.x-t1.x*R/l,e.vl.y-t1.y*R/l,e.vl.z-t1.z*R/l,l,r*.04,.2,1,.35,.12,1,1,1.8,0,0,0,0)}}}
 // ——— klatka ———
 // Wychylenie jest nakładką: gdy kontroler nie nadpisał obrotu od poprzedniej klatki, bazą jest zapamiętana poza (bez kumulacji).
 function overlay(r,dt,M){
  const b=bodyOf(r);if(!b)return;const beast=r.kind==='beast';
  if(!(r.on&&b.quaternion.equals(r.outQ)))r.baseQ.copy(b.quaternion);
  if(beast&&!(r.on&&b.position.equals(r.outP)))r.baseP.copy(b.position);
  const L=beast?r.o.L:0,gone=r.kind==='ship'&&(r.o.dead>0||r.o.dying>0||r.o.free||r.o.bh)||beast&&r.o.state==='dead';
  if(gone){if(r.on&&!r.o.free)restore(r,b);else if(r.on)restore(r,b);r.x=r.vel=0;r.off.setScalar(0);r.oV.setScalar(0);return}
  if(Math.abs(r.x)<1e-3&&Math.abs(r.vel)<1e-2&&r.off.lengthSq()<1e-3&&r.oV.lengthSq()<1e-2){if(r.on)restore(r,b);r.x=r.vel=0;return}
  // oś w układzie świata -> obrót lokalny względem rodzica kadłuba
  ax.copy(r.axis);if(b.parent&&b.parent!==scene){b.parent.getWorldQuaternion(q).invert();ax.applyQuaternion(q)}
  q.setFromAxisAngle(ax,clamp(r.x,-1.1,1.1));b.quaternion.copy(q).multiply(r.baseQ);r.outQ.copy(b.quaternion);
  if(beast){b.position.copy(r.baseP).add(r.off.length()>L*.16?r.off.setLength(L*.16):r.off);r.outP.copy(b.position)}
  r.on=true}
 function restore(r,b){if(b.quaternion.equals(r.outQ))b.quaternion.copy(r.baseQ);if(r.kind==='beast'&&b.position.equals(r.outP))b.position.copy(r.baseP);r.on=false}
 // odrzut statku to krótkie szarpnięcie (gaśnie w ok. 0,1 s), a nie odlot: cel zostaje w zasięgu kolejnego cięcia combo.
 // Odejmowana jest tylko część prędkości nadana przez cios i jeszcze niezużyta przez sterowanie AI.
 function recoil(r,dt){const o=r.o;if(!o.ov||o.free||o.dead>0||o.dying>0){r.sV.setScalar(0);r.hold=0;return}
  if(r.hold>0){r.hold-=dt;o.ov.multiplyScalar(Math.exp(-(r.grip||9)*dt))}if(r.sV.lengthSq()<=1)return;
  const l=r.sV.length(),k=1-Math.exp(-14*dt);t1.copy(r.sV).divideScalar(l);const along=Math.max(0,o.ov.dot(t1));
  o.ov.addScaledVector(t1,-Math.min(l*k,along));r.sV.multiplyScalar(1-k)}
 function update(dt){
  if(!(dt>0))return;
  for(const [o,r] of recs){const M=MASS[massOf(r.kind,o)];
   r.since+=dt;r.cool=Math.max(0,r.cool-dt);if(r.since>.9)r.poise=Math.max(0,r.poise-dt*Math.min(4,M.poise*.5));
   r.flinch.t+=dt;r.flinch.amp*=Math.exp(-dt*5);
   if(r.wait>0)r.wait-=dt;else if(M.tilt){// sprężyna półniejawna w podkrokach: ta sama amplituda przy 30/60/120 Hz
    for(let i=0,n=Math.max(1,Math.ceil(dt*240)),h=dt/n;i<n;i++){r.vel+=(-M.freq*M.freq*r.x-2*M.damp*M.freq*r.vel)*h;r.x+=r.vel*h;
     r.oV.addScaledVector(r.off,-60*h).multiplyScalar(Math.exp(-9*h));r.off.addScaledVector(r.oV,h)}}
   if(r.sV.lengthSq()>1||r.hold>0)recoil(r,dt);
   overlay(r,dt,M);
   if(r.since>6&&!r.on||o.gone)recs.delete(o)}
  if((nearT-=dt)<=0){nearT=.2;X.near.length=0;for(const e of X.ships())if(e.m.visible&&e.m.position.distanceToSquared(H.pos)<3.6e7)X.near.push(e)}
  anticipate(dt);spinUpdate(dt);rocks.update(dt);heat.update(dt,S.t);read.update(dt)}
 // studnia grawitacyjna (czarna dziura z łuku): ściąga odłamki kadłubów, skał i surowce
 function pull(c,Rs,dt){
  rocks.pull(c,Rs,dt);const D=F.fleet?.debris;if(!D)return;const R=Rs*6+400;
  for(const x of D){if(x.sp)continue;t1.copy(c).sub(x.m.position);const l=t1.length();if(l>R)continue;
   if(l<Rs*1.02){x.t=x.life;continue}
   x.v.addScaledVector(t1.multiplyScalar(1/l),2080*Math.pow(Math.min(1,Rs*1.6/l),2)*dt*1.6).multiplyScalar(1-Math.min(.5,dt*.5));stats.pulled=(stats.pulled||0)+1}
 }
 function reset(){for(const r of recs.values()){const b=bodyOf(r);if(b&&r.on)restore(r,b)}recs.clear();spins.length=0;kp.setScalar(0);kv.setScalar(0);kRoll=kRv=0;rocks.clear();heat.clear();read.clear()}
 return {MASS,massOf,hit,shipHit,preBeast,beastHit,solidHit,mobHit,report,onHurt,kick,camera:cameraKick,spin,explode,pull,update,reset,stopFor,weight,
  on(fn){subs.push(fn);return ()=>{const i=subs.indexOf(fn);if(i>=0)subs.splice(i,1)}},flinch:o=>recs.get(o)?.flinch||null,threat:(o,p,s)=>read.threat(o,p,s),
  rec:o=>recs.get(o)||null,get kickOffset(){return kp.length()},heat,rocks,read,stats,recs,scorch,surface}
}
