// RING: tryb rozmowy (F.stage). Obserwuje F.talk, więc działa dla każdej drogi otwarcia: strażnicy konstelacji, strażnik osady,
// konwój ocalałych, sceny sagi i dialogi fabuły; drzewa, zadania i zapis zostają bez zmian w free.js.
//  pre(dt)   przed ruchem: zatrzymanie i stabilizacja względem rozmówcy (F.hover.hold), obrót bohatera, blokada wejścia, przerwania
//  view()    po kamerze gry: kadr zależny od mówiącego, przejścia po łuku po jednej stronie osi (bez przeskoku przez oś 180°)
//  pose(dt)  po mikserze: głowa i szyja patrzą na rozmówcę, gesty bohatera, gdy to on mówi
import * as T from 'three';
export const SHOT={ // az: 0 = zza pleców bohatera, 90 = z boku, 180 = zza pleców rozmówcy; pm: punkt obrotu bohater(0)–rozmówca(1); L: na kogo patrzy
 near:{npc:{az:31,r:13.5,h:3.4,pm:0,L:.72},hero:{az:146,r:12.5,h:3.2,pm:.9,L:.16},both:{az:76,r:15,h:2.4,pm:.5,L:.5}},
 far:{npc:{az:30,r:17.6,h:3.6,pm:0,L:1},hero:{az:104,r:12.5,h:1.9,pm:0,L:0},both:{az:42,r:25,h:5,pm:0,L:.8}}};
const MOVE=['KeyW','KeyA','KeyS','KeyD','KeyC','Space','ShiftLeft','ShiftRight','ControlLeft','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'];
export function talkStage(G,F,X){
 const {H,S,keys}=G,V=()=>new T.Vector3(),clamp=T.MathUtils.clamp,sm=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
 const fTry=V(),uTry=V(),face=V(),nUp=V(),last=V(),up=V(),dir=V(),side=V(),head=V(),chest=V(),pv=V(),pos=V(),look=V(),tmp=V(),goal=V(),cur=V(),prev=V();
 const q=new T.Quaternion(),q2=new T.Quaternion(),m=new T.Matrix4(),ray=new T.Raycaster();
 const st={who:null,has:false,k:0,side:0,t:0,lost:0,held:false,lineT:0,key:null,shot:'npc',ends:{},spd0:0,gx:0,gy:0,gest:0,clip:1,clipT:0,clipTo:1,yaw:0,pitch:0,hw:0,seenT:0};
 const P={az:0,r:0,h:0,pm:0,L:0},Pv={az:0,r:0,h:0,pm:0,L:0};let mesh=null,meshOf=null;
 const owner='talk';
 const bandOf=b=>{const h=b.d.h||8;return {lo:.8*h+10,hi:Math.max(1.55*h,70)}};
 // twarz rozmówcy w świecie; false = rozmówca bez ciała (głos) albo już go nie ma
 function focus(b){if(!X.focus(b,fTry,uTry)||!Number.isFinite(fTry.x+fTry.y+fTry.z+uTry.x+uTry.y+uTry.z))return false;face.copy(fTry);nUp.copy(uTry);return true}
 const flying=()=>!F.landed&&!F.dock&&!F.life?.trip;
 function begin(b){
  st.who=b;st.t=0;st.lost=0;st.lineT=0;st.key=null;st.has=focus(b);st.side=0;st.clip=st.clipTo=1;meshOf=null;st.gx=st.gy=0;prev.copy(H.pos);
  S.lmb=S.lmbDown=S.lmbUp=false;S.aim=false;F.duel?.cancel?.();F.aureola?.drop?.('talk');
  st.held=false;if(flying()){st.held=true;F.hover.hold({owner,target:st.has&&b.g?b.g:st.has&&b.virt?()=>focus(b)?face:null:null});cur.copy(F.hover.held(owner).off);place(b)}
 }
 // bezpieczne miejsce: w paśmie odległości, z którego widać twarz; dojazd powolny i tylko, gdy droga jest wolna
 function place(b){
  goal.copy(cur);if(!b.g||!st.has)return;const c=bandOf(b),h=b.d.h;tmp.copy(goal);const y=tmp.dot(nUp),yy=clamp(y,.12*h,.75*h);
  tmp.addScaledVector(nUp,-y);const l=tmp.length();if(l<1)tmp.set(0,0,1).applyQuaternion(b.g.quaternion);tmp.normalize().multiplyScalar(clamp(l,c.lo,c.hi)).addScaledVector(nUp,yy);
  if(!hit(H.pos,pos.copy(b.g.position).add(tmp),b))goal.copy(tmp)
 }
 function end(why){
  if(!st.who)return;st.ends[why]=(st.ends[why]||0)+1;st.who=null;F.hover.release(owner);st.held=false;
  if(!flying())return;S.hover=true
 }
 // przerwanie z zewnątrz: okno rozmowy zamyka gra (closeTalk), stan fabuły zostaje taki jak po Esc
 function interrupt(why,line){if(!F.talk)return;X.close();end(why);if(line&&!S.over)X.say(line,2.4)}
 function onHurt(){if(F.talk)interrupt('atak','Dokończymy później. Mamy towarzystwo.')}
 function pre(dt){
  const b=F.talk;
  if(!b){if(st.who)end('koniec');return}
  if(S.over){interrupt('smierc');return}
  if(b!==st.who){if(st.who)end('zmiana');begin(b)}
  st.t+=dt;
  // teleport (mapa, mrugnięcie, odrodzenie, podróż) nie jest ruchem w rozmowie
  if(prev.distanceTo(H.pos)>Math.max(260,3000*dt)||F.life?.trip){interrupt('teleport');return}
  const has=focus(b);if(has){st.has=true;st.lost=0}else if(st.has&&(st.lost+=dt)>.45){interrupt('brak rozmówcy','Halo? …Cisza.');return}
  // wejście: ruch i broń wyłączone; mysz daje tylko lekkie rozejrzenie w kadrze
  st.gx=clamp(st.gx+S.dx*.0011,-.3,.3)*Math.exp(-.9*dt);st.gy=clamp(st.gy+S.dy*.0009,-.18,.18)*Math.exp(-.9*dt);
  S.dx=S.dy=0;for(const k of MOVE)if(keys[k])keys[k]=false;S.aim=false;S.lmb=S.lmbDown=S.lmbUp=false;
  if(st.held&&!flying()){F.hover.release(owner);st.held=false}else if(!st.held&&flying()){begin(b)}
  if(st.held){cur.lerp(goal,1-Math.exp(-1.5*dt));F.hover.aim(owner,cur)}
  // obrót bohatera do rozmówcy
  if(st.has){
   dir.subVectors(face,H.pos);
   if(F.landed){up.subVectors(H.pos,F.landed.ctr).normalize();dir.addScaledVector(up,-dir.dot(up));if(dir.lengthSq()>.04&&F.hd){dir.normalize();const a=Math.atan2(tmp.crossVectors(F.hd,dir).dot(up),F.hd.dot(dir));F.hd.applyAxisAngle(up,a*(1-Math.exp(-6*dt)))}}
   else if(!F.dock&&dir.lengthSq()>.04){
    up.copy(b.g?nUp:tmp.set(0,1,0).applyQuaternion(H.q));dir.normalize();const s=clamp(dir.dot(up),-.98,.98);
    if(Math.abs(s)<.97){tmp.copy(dir).addScaledVector(up,-s).normalize();dir.copy(tmp).multiplyScalar(Math.cos(clamp(Math.asin(s),-.3,.42))).addScaledVector(up,Math.sin(clamp(Math.asin(s),-.3,.42)));
     m.lookAt(dir,tmp.set(0,0,0),up);q.setFromRotationMatrix(m);H.q.slerp(q,1-Math.exp(-4.2*dt)).normalize()}
    H.yawV=H.pitchV=0}
  }
 }
 // po ruchu: punkt odniesienia dla wykrycia teleportu
 function post(){prev.copy(H.pos)}
 // ————— kadr —————
 function speaker(dt){
  const i=X.info();if(!i)return 'npc';
  if(i.id!==st.key){st.key=i.id;st.lineT=i.line?1.7:0}
  st.lineT=Math.max(0,st.lineT-dt);
  if(st.lineT>0)return 'hero';if(i.speaking){st.seenT=0;return 'npc'}
  st.seenT+=dt;return st.seenT>.7?'both':'npc'}
 // siatki otoczenia rozmówcy (siedziba, świątynia) i bryły stacji: kamera i dojazd ich nie przecinają
 function meshes(b){if(meshOf===b&&mesh)return mesh;meshOf=b;mesh=[];const add=o=>{if(!o.visible)return;if(o.isMesh&&!o.isSkinnedMesh&&o.material&&!o.material.transparent&&o.geometry?.attributes?.position)mesh.push(o);for(const c of o.children)if(c!==b.pv||!b.m)add(c);else for(const k of b.pv.children)if(k!==b.m)add(k)};
  if(b.g)add(b.g);for(const o of F.stageMeshes?.(b)||[])add(o);return mesh}
 function hit(a,z,b){tmp2.subVectors(z,a);const L=tmp2.length();if(L<1e-3)return 0;ray.set(a,tmp2.divideScalar(L));ray.near=0;ray.far=L;const h=ray.intersectObjects(meshes(b),false)[0];return h?h.distance:0}
 const tmp2=V();
 function view(cam,dt){
  const b=F.talk,on=!!b&&b===st.who&&focus(b);if(on)last.copy(face);
  dt=Math.min(.1,dt||0);st.k+=((on?1:0)-st.k)*(1-Math.exp(-(on?3.5:4.5)*dt));if(!on&&st.k<.003){st.k=0;st.side=0;return}
  if(!on&&!st.has&&!st.side)return;
  const gk=G.heroRoot.scale.x/(G.hscale||1),pl=F.landed;
  if(pl)up.subVectors(H.pos,pl.ctr).normalize();else if(on&&b.g)up.copy(nUp);else if(!st.side)up.set(0,1,0).applyQuaternion(cam.quaternion);
  chest.copy(H.pos).addScaledVector(up,4.6*gk);head.copy(H.pos).addScaledVector(up,6.6*gk);
  dir.subVectors(last,chest);const D=dir.length();if(D<1e-3)return;dir.divideScalar(D);
  side.crossVectors(dir,up);if(side.lengthSq()<1e-6)side.set(1,0,0);side.normalize();
  const first=!st.side;if(first)st.side=side.dot(tmp.subVectors(cam.position,chest))>=0?1:-1;side.multiplyScalar(st.side);
  const near=D<40*gk,kind=on?speaker(dt):st.shot;st.shot=kind;const s=SHOT[near?'near':'far'][kind];
  const to={az:s.az,r:s.r*gk,h:s.h*gk,pm:s.pm,L:s.L};
  if(near&&kind==='both')to.r=Math.max(to.r,D*1.05+6*gk);
  if(first)for(const k in P){P[k]=to[k];Pv[k]=0}
  // sprężyna krytyczna: przejście bez szarpnięcia także przy szybkim przeklikiwaniu odpowiedzi
  for(const k in P){const w=k==='L'?(to.L<P.L?5.5:2.6):3.3,x=P[k]-to[k],e=Math.exp(-w*dt),c=Pv[k]+w*x;P[k]=to[k]+(x+c*dt)*e;Pv[k]=(Pv[k]-w*c*dt)*e}
  const az=(P.az+1.4*Math.sin(S.t*.31))*Math.PI/180+st.gx*st.side,R=P.r*(1-.05*(1-Math.exp(-st.t*.12)));
  pv.copy(chest).addScaledVector(dir,P.pm*D);
  pos.copy(pv).addScaledVector(dir,-Math.cos(az)*R).addScaledVector(side,Math.sin(az)*R).addScaledVector(up,P.h+st.gy*R);
  // obrót spojrzenia po kącie, nie po odcinku: przy odległym olbrzymie bohater nie ucieka z kadru w połowie przejścia
  const fit=b?.g&&!near?clamp((b.d.h||8)/D,0,1.2):0;tmp.copy(last);if(b?.g)tmp.addScaledVector(nUp,-.05*(b.d.h||0));
  look.subVectors(head,pos).normalize();tmp.sub(pos).normalize();
  {const L=near?P.L:P.L*(1-sm(44,88,P.az)),an=Math.acos(clamp(look.dot(tmp),-1,1)),sn=Math.sin(an);if(sn>1e-3){const x=Math.sin((1-L)*an)/sn,y=Math.sin(L*an)/sn;look.multiplyScalar(x).addScaledVector(tmp,y)}}
  look.multiplyScalar(50).add(pos);
  // zasłona: skróć ramię do 88% drogi do przeszkody
  if((st.clipT-=dt)<=0&&b){st.clipT=.1;const h=hit(pv,pos,b),L=pv.distanceTo(pos);st.clipTo=h?clamp(h*.88/L,.25,1):1}
  st.clip+=(st.clipTo-st.clip)*(1-Math.exp(-(st.clipTo<st.clip?14:3)*dt));if(st.clip<.995)pos.sub(pv).multiplyScalar(st.clip).add(pv);
  m.lookAt(pos,look,up);q.setFromRotationMatrix(m);
  q.multiply(q2.setFromAxisAngle(tmp.set(1,0,0),-.105*(1-sm(.4,.75,fit)))); // napisy zajmują dół: postacie wyżej w kadrze
  const k=st.k*st.k*(3-2*st.k);cam.position.lerp(pos,k);cam.quaternion.slerp(q,k)
 }
 // ————— mowa ciała bohatera —————
 function pose(dt,rig){
  const on=!!F.talk&&st.has&&!S.over&&!F.swim;st.hw+=((on?1:0)-st.hw)*(1-Math.exp(-5*dt));if(st.hw<.004)return;
  if(!rig.begin())return;const B=rig.bones();
  if(on){B.Head.getWorldPosition(tmp);dir.subVectors(face,tmp).normalize();G.heroModel.getWorldQuaternion(q).invert();dir.applyQuaternion(q);
   st.yawT=clamp(Math.atan2(dir.x,dir.z),-1.05,1.05);st.pitchT=clamp(Math.asin(clamp(dir.y,-1,1)),-.5,.62)}
  const f=1-Math.exp(-6*dt);st.yaw+=((st.yawT||0)-st.yaw)*f;st.pitch+=((st.pitchT||0)-st.pitch)*f;
  const speak=on&&st.shot==='hero',w=st.hw,t=S.t;st.gest+=((speak?1:0)-st.gest)*(1-Math.exp(-(speak?6:3.2)*dt));const g=st.gest*w;
  rig.turn('Spine2',0,1,0,st.yaw*.16,w);rig.turn('Neck',0,1,0,st.yaw*.34,w);rig.turn('Neck',-1,0,0,st.pitch*.32,w);
  rig.turn('Head',0,1,0,st.yaw*.42,w);rig.turn('Head',-1,0,0,st.pitch*.46+.05*g*Math.sin(t*5.6),w);rig.turn('Head',0,0,1,.05*Math.sin(t*.7),w*(1-g));
  // mówi: otwarta lewa dłoń prowadzi zdanie, prawa domyka; słucha: ręce luźno, oddech
  if(g>.004){const a=Math.sin(t*2.6),c=Math.sin(t*3.7+1);
   rig.aim('LeftArm','LeftForeArm',.42,-.86,.34+.1*a,g*.85);rig.aim('LeftForeArm','LeftHand',.36+.16*c,.1+.2*a,.92,g*.85);
   rig.aim('RightArm','RightForeArm',-.34,-.92,.2,g*.5);rig.aim('RightForeArm','RightHand',-.25+.1*a,-.28+.12*c,.92,g*.5)}
  else rig.turn('Spine1',1,0,0,.02*Math.sin(t*1.5),w)
 }
 return {pre,post,view,pose,onHurt,interrupt,st,P,face,get k(){return st.k},get active(){return !!st.who},
  // gest rozmówcy na planecie (motion/cast.js): mówi / słucha
  get gesture(){return F.talk?(X.info()?.speaking?'talk':'listen'):null}}
}
