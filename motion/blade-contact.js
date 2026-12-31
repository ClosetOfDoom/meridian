import * as T from 'three';
import {moves} from './duel.js';
import {materialOf} from './matter.js';
import {STOP} from './impact.js';
export {STOP};
/* KONTAKT MIECZA (F.contact): co i kiedy trafia zwykły cios. Dawniej trafiała niewidoczna kula o promieniu 58–91 j. przed bohaterem.
   Cztery rozdzielone źródła obrażeń:
   1. KLINGA     – odcinek od jelca do czubka, próbkowany po finalnej pozie dłoni w fazie cięcia (WINDOW wokół chwili trafienia);
                   między klatkami ruch jest dzielony na kroki po STEP j., razem z ruchem celu i bohatera (szybki lot niczego nie przeskakuje).
   2. KRAWĘDŹ    – świecące pasmo tuż za czubkiem (EDGE długości klingi, tyle samo rysuje vfx/trail.js).
   3. FALA CIOSU – krótka fala energii w kształcie faktycznego zamachu (echo śladu). Bryła obrażeń to ta sama geometria, którą widać:
                   te same punkty, środek, skala, przesunięcie i czas. Zasięg z tabeli STRIKES (ziemia) albo AIR (lot).
   4. Fala naładowana (Nova: waves w free.js) i ataki obszarowe Rezonansu (motion/style.js) zostają osobno i bez zmian.
   Ściana, teren i budowla między bohaterem a punktem kontaktu zatrzymują trafienie. Jeden cios trafia każdy cel najwyżej raz. */
export const WINDOW=[-.085,.13],WAVE_AT=.045,STEP=1,EDGE=.5;
// reach: zasięg fali od osi bohatera na ziemi [j]; life: czas rozejścia [s]; stop: zatrzymanie klipu bohatera przy kontakcie [s]
export const STRIKES={
 Dawn:{cls:'light',reach:19,life:.17,stop:.03},Zenith:{cls:'light',reach:20,life:.18,stop:.034},
 East:{cls:'heavy',reach:30,life:.21,stop:.056},West:{cls:'heavy',reach:30,life:.21,stop:.056},
 Crown:{cls:'finisher',reach:36,life:.24,stop:.074},Fall:{cls:'finisher',reach:34,life:.23,stop:.078}};
// w locie fala ciosu niesie dalej (walka ze statkami); reach rośnie z siłą ciosu tak jak dawny zasięg
export const AIR={light:92,heavy:112,finisher:118,life:.24,travel:.5};
const TIP=7.6; // promień czubka od osi bohatera w chwili trafienia (pomiar klipów)
export function bladeContact(G,F,X){
 const {S,H}=G,W=F.W,V=()=>new T.Vector3(),clamp=T.MathUtils.clamp;
 const cp0=V(),a=V(),b=V(),pa=V(),pb=V(),ph=V(),t1=V(),t2=V(),t3=V(),e0=V(),e1=V(),cp=V(),tp=V(),chest=V(),up=V(),side=V(),wd=V();
 const sweep=F.bladeSweep={active:false,a,b,pa,pb};let has=false,rel=9,cur=null,stats={strikes:0,hits:0,blade:0,edge:0,wave:0,blocked:0,misses:0,multi:0,tests:0};
 const seen=new Map(),log=[];let frame=0;const dbg={on:false,g:null,hits:[]};
 const grow=()=>Math.max(1,S.grow||1);
 const upAt=o=>{const p=F.landed||F.near;return p?.ctr&&F.landed?o.copy(H.pos).sub(p.ctr).normalize():o.set(0,1,0).applyQuaternion(H.q)};
 /* ——— geometria ——— */
 // odległość punktu p od odcinka u–v; zapisuje najbliższy punkt odcinka
 function segDist(p,u,v,out){t3.subVectors(v,u);const l=t3.lengthSq(),k=l>1e-9?clamp(cp.subVectors(p,u).dot(t3)/l,0,1):0;out.copy(u).addScaledVector(t3,k);segK=k;return out.distanceTo(p)}
 let segK=0;
 const cutV=V(),nrm=V(),ax0=V(),ax1=V(),q0v=V(),q1v=V();
 /* ——— cele: kule brył, te same co dla pocisków (motion/aim.js) ——— */
 const BONES=['Head','Neck','Spine','Hips','Tail'];
 function targets(R,fn){
  const near=(p,r)=>p.distanceToSquared(H.pos)<(R+r)*(R+r);
  const z=F.life?.zone;
  if(z?.root.visible){for(const o of z.people)if(!o.person&&o.hp>0&&o.world){const r=4.5*(o.sc||1);if(near(o.world,r))fn('mob',o,o.world,r)}
   for(const o of z.sky.actors)if(o.hostile&&o.hp>0&&near(o.world,7))fn('manta',o,o.world,7)}
  for(const e of X.ships())if(X.FS.available(e)&&e.m.visible){const r=X.FS.rad(e);if(near(e.m.position,r))fn('ship',e,e.m.position,r)}
  for(const be of X.beasts){if(!X.beastOK(be)||!near(be.pos,be.L))continue;fn('beast',be,be.pos,be.L*(be.encounter?.32:.3));
   if(be.encounter){for(const nm of BONES){const n=be.aimBones?.[nm]??be.g.getObjectByName(nm);if(n)fn('beast',be,n.getWorldPosition(tp),be.L*.145,nm)}}
   else if(be.fwdv)fn('beast',be,tp.copy(be.fwdv).multiplyScalar(be.L*.3).add(be.pos),be.L*.2,'glowa')}
  F.solids?.each((o,c,r)=>{if(near(c,r))fn('solid',o,c,r,c)});
  const A=G.A;if(A)for(let i=0;i<A.length;i++){const o=A[i];if(o.alive&&!o.mine&&near(o.p,o.s))fn('rock',o,o.p,o.s,i)}}
 // poprzednie położenie celu: ruch względny w klatce
 function was(o,part,p,out){let m=seen.get(o);if(!m)seen.set(o,m=new Map());let r=m.get(part);if(!r)m.set(part,r={p:p.clone(),q:p.clone(),f:frame});if(r.f!==frame){r.q.copy(r.f===frame-1?r.p:p);r.p.copy(p);r.f=frame}return out.copy(r.q)}
 // nic stałego między piersią bohatera a miejscem kontaktu
 function open(p,o,slack,s){return !F.aim?.clear||F.aim.clear(chest,p,o,slack,s?.b&&s.b===F.landed?s.col:null)}
 /* ——— cios ——— */
 function begin(q){
  const id=q.move,d=STRIKES[id]||STRIKES.Dawn,air=!F.landed&&!F.dock;
  cur={id:F.damage.newId(),move:id,def:d,air,k:q.k,dmg:(q.k>1.2?3:2)*(F.style?.mul()||1),hit:new Set(),n:0,wave:null,path:[],pathT:[],stopped:false,fired:false,event:false,dir:V(),counted:false,blocked:new Set(),b:F.landed,col:F.landed?.col||null};
  rel=-q.t;stats.strikes++;seen.clear();return cur}
 // chwila trafienia (duel.js): ustala kierunek; zwraca bieżący cios
 function strike(dir,k,move){
  if(!cur||cur.event)begin({move,k,t:0});cur.event=true;cur.dir.copy(dir);aimWave(cur);return cur}
 // fala leci w kierunku ciosu; gdy cel stoi niemal na wprost, dokładnie w niego (widać to na ekranie: fala leci tam, gdzie trafia)
 function aimWave(s){
  if(!s.air){s.wdir=s.dir.clone().projectOnPlane(upAt(up)).normalize();return}
  s.wdir=s.dir.clone();let best=.9;const L=F.aim?.lock?.o||F.aim?.focus?.()?.o;
  targets(s.def?AIR[s.def.cls]:92,(kind,o,p,r,part)=>{if(kind==='rock'||part==='glowa')return;t1.subVectors(p,H.pos);const l=t1.length();if(l<1)return;const c=t1.dot(s.dir)/l+(o===L?.3:0);if(c>best){best=c;s.wdir.copy(t1).divideScalar(l)}})}
 function reachOf(s){return (s.air?AIR[s.def.cls]:s.def.reach)*grow()}
 function register(s,kind,o,p,how,part){
  if(s.hit.has(o))return;
  // przeszkoda: najpierw odległość do powierzchni, potem linia wzroku
  const slack=kind==='ship'||kind==='solid'||kind==='beast'||kind==='rock'?4:3.2;
  if(!open(p,o,slack,s)){if(!s.blocked.has(o)){s.blocked.add(o);stats.blocked++;log.push({t:S.t,move:s.move,kind,how:'blocked'});if(log.length>200)log.shift()}return}
  s.wait?.delete(o);s.cut=cutOf(s,how,p,part);s.at=(s.at||V()).copy(p);
  // wysokość trafienia na ciele (0 biodra, 1 głowa) i zatrzymanie trafionego celu: czyta je reakcja (motion/deaths.js)
  s.high=kind==='mob'&&axis(o)?(t1.subVectors(p,ax0).dot(t2.subVectors(ax1,ax0))/Math.max(t2.lengthSq(),1e-6)):.5;
  s.hold=stopOf(s,(F.combat?.weight?.(kind,o)??1)*(how==='wave'?.8:1))*(s.n?.7:1);
  let ok=true;wd.subVectors(p,H.pos);if(wd.lengthSq()<1e-4)wd.copy(s.dir);wd.normalize();
  if(kind==='rock'){if(!o.alive)return;G.astBreak(part,0)}
  else ok=!!F.damage.apply(o,{amount:s.dmg,type:'blade',point:p.clone(),dir:s.dir.lengthSq()?s.dir:wd,id:s.id});
  s.hit.add(o);if(!ok)return;
  s.n++;stats.hits++;stats[how]++;if(s.n===2)stats.multi++;
  const r={t:S.t,move:s.move,kind,how,d:+p.distanceTo(H.pos).toFixed(2),rel:+rel.toFixed(3),p:p.clone(),o};log.push(r);if(log.length>200)log.shift();if(dbg.on)dbg.hits.push({...r,until:S.t+1.2});
  // czucie: zatrzymanie klipu tylko przy pierwszym kontakcie ciosu; kolejne cele dostają sam efekt materiału
  const mat=materialOf(kind,o);
  const far=how==='wave'?.8:1,stop=s.stopped?0:stopOf(s,(F.combat?.weight?.(kind,o)??1)*far);
  normalOf(kind,o,p,part,nrm);
  F.impacts?.emit({id:s.id,n:s.n,p,dir:s.cut,normal:nrm,speed:s.cutSpeed,power:s.k*far,weapon:how,cls:s.def.cls,material:mat,kind,o,move:s.move,stop,killed:o.hp<=0});
  if(s.n<=3)F.nova.contact(mat,p,how==='wave'?wd:t1.copy(wd).addScaledVector(s.cut,1.1).normalize(),{stop:stop>0,sec:stop,power:s.k*far,now:true});
  s.stopped=true;if(s.n===1)F.duel.extend?.(.25);
  for(const f of api.subs)f(r,s)}
 // kierunek i prędkość ostrza w punkcie kontaktu względem celu: z ruchu klingi w tej klatce, a dla fali z jej rozchodzenia się
 function cutOf(s,how,p,part){
  if(how==='wave'||!sweep.active){s.cutSpeed=how==='wave'?reachOf(s)/s.def.life:0;return cutV.copy(s.wdir||s.dir).lengthSq()>1e-6?cutV.normalize():cutV.subVectors(p,H.pos).normalize()}
  const k=clamp(segK*(1+EDGE),0,1);q1v.lerpVectors(a,b,k).sub(H.pos);q0v.lerpVectors(pa,pb,k).sub(ph);cutV.subVectors(q1v,q0v);const l=cutV.length();s.cutSpeed=l/Math.max(s.dt||1/60,1e-4);
  return l>1e-4?cutV.divideScalar(l):cutV.copy(s.dir)}
 // normalna powierzchni w punkcie kontaktu: od osi ciała, a bez osi od środka bryły; zwrócona na zewnątrz
 function normalOf(kind,o,p,part,out){
  if(kind==='mob'&&axis(o)){segDist(p,ax0,ax1,t1);out.subVectors(p,t1)}else out.subVectors(p,o.world||o.pos||o.m?.position||o.p||H.pos);
  return out.lengthSq()>1e-6?out.normalize():out.subVectors(H.pos,p).normalize()}
 // oś ciała wroga (biodra–głowa) i promień tułowia: obraz trafienia ma się zgadzać z ciałem, a nie z kulą celu
 function axis(o){const r=o.rig;if(!r?.obj)return 0;r.b0??=r.obj.getObjectByName('Hips')||null;r.b1??=r.obj.getObjectByName('Head')||null;if(!r.b0||!r.b1)return 0;
  r.b0.getWorldPosition(ax0);r.b1.getWorldPosition(ax1);return 1.05*(o.sc||1)*(o.heavy?1.3:1)}
 // odległość odcinka klingi od osi ciała; cp0 – punkt klingi, segK – jego miejsce na klindze
 function segSeg(u,v,x,y){const d1=t3.subVectors(v,u),d2=q0v.subVectors(y,x),r=q1v.subVectors(u,x),A=d1.lengthSq(),E=d2.lengthSq(),f=d2.dot(r),c=d1.dot(r),B=d1.dot(d2),D=A*E-B*B;
  let m=D>1e-6?clamp((B*f-c*E)/D,0,1):0,n=(B*m+f)/Math.max(E,1e-6);if(n<0){n=0;m=clamp(-c/Math.max(A,1e-6),0,1)}else if(n>1){n=1;m=clamp((B-c)/Math.max(A,1e-6),0,1)}
  segK=m;cp0.copy(u).addScaledVector(d1,m);return cp0.distanceTo(q1v.copy(x).addScaledVector(d2,n))}
 // zatrzymanie klipu bohatera [s]: widełki klasy ciosu; świat, kamera i wejście gracza nigdy nie stają
 const stopOf=(s,k)=>{const [lo,hi]=STOP[s.def.cls];return clamp(s.def.stop*k,lo,hi)};
 // klinga w ścianie, budowli albo gruncie: iskry i krótki opór, raz na cios
 function clang(s){if(s.clang||!F.landed||!F.aim?.cast)return;t1.subVectors(b,chest);const l=t1.length();if(l<1)return;t1.divideScalar(l);const h=F.aim.cast(chest,t1,l,0,null,false);if(!h||h.kind!=='wall'&&h.kind!=='structure')return;
  s.clang=true;stats.clangs=(stats.clangs||0)+1;cp0.copy(h.point);
  // rozcięcie w ścianie: wzdłuż ruchu klingi, na powierzchni zwróconej do bohatera
  cutV.subVectors(b,pb).sub(t2.subVectors(H.pos,ph));nrm.copy(h.normal||t1);if(nrm.dot(t1)>0||!h.normal)nrm.copy(t1).negate();if(cutV.lengthSq()>1e-4)F.combat?.heat?.mark(cp0,nrm,.34*grow(),{along:cutV,len:2.4*grow(),life:11,power:.9});F.nova.contact('rock',cp0,t1.clone(),{stop:!s.stopped,sec:STOP.light[0],power:.8,now:true})} // nie zajmuje zatrzymania: trafiony cel w tym samym ciosie nadal je dostaje
 /* ——— 1–2: klinga i krawędź ——— */
 // punkt klingi między klatkami względem bohatera: po łuku (długość promienia zachowana), więc przy 30 Hz zamach nie skraca się do cięciwy
 function arc(p,q,k,out){t2.subVectors(p,ph);t3.subVectors(q,H.pos);const l=t2.length()*(1-k)+t3.length()*k;out.lerpVectors(t2,t3,k);const m=out.length();return m>1e-3&&m>l*.5?out.multiplyScalar(l/m):out}
 function blade(s,k0,k1){ // k0..k1: część klatki, w której okno było otwarte
  const move=Math.max(t1.subVectors(b,pb).sub(t2.subVectors(H.pos,ph)).length(),1e-3),N=clamp(Math.ceil(move*(k1-k0)/(STEP*grow())),1,40);
  const len=a.distanceTo(b),R=TIP*grow()+len*(1+EDGE)+30;
  // ślad drogi klingi względem bohatera: z niego powstaje fala
  for(let i=1;i<=N;i++){const k=k0+(k1-k0)*i/N;s.path.push(arc(pa,a,k,V()),arc(pb,b,k,V()));s.pathT.push(s.r0+(rel-s.r0)*k)}
  targets(R,(kind,o,p,r,part)=>{if(s.hit.has(o))return;stats.tests++;const key=part??0;const q0=was(o,key,p,t2).clone(),P=p.clone();
   for(let i=0;i<=N;i++){const k=k0+(k1-k0)*i/N;t1.lerpVectors(ph,H.pos,k);arc(pa,a,k,e0).add(t1);arc(pb,b,k,e1).add(t1);e1.addScaledVector(t1.subVectors(e1,e0),EDGE);const T0=t1.lerpVectors(q0,P,k).clone();
    const d=segDist(T0,e0,e1,cp0);if(d<=r+.45*grow()){
     // wróg z ciałem: cios wchodzi dopiero, gdy klinga dojdzie do tułowia, a przy muśnięciu w miejscu największego zbliżenia (nie na brzegu kuli celu)
     const R=kind==='mob'?axis(o):0;if(R){const D=segSeg(e0,e1,ax0,ax1),w=(s.wait??=new Map()).get(o),how=segK>1/(1+EDGE)?'edge':'blade';
      if(D>R){if(!w||D<w.d){if(w){w.d=D;w.p.copy(cp0);w.how=how;w.k=segK}else s.wait.set(o,{d:D,p:cp0.clone(),how,k:segK,kind,part});continue}if(D<w.d+.25)continue;segK=w.k;register(s,kind,o,w.p,w.how,part);return}
      register(s,kind,o,cp0,how,part);return}
     const how=segK>1/(1+EDGE)?'edge':'blade';hitPoint(cp0,T0,r,d);register(s,kind,o,cp0,how,part);return}}});
  if(k1<1||rel>=WAIT)flush(s)}
 const WAIT=.05; // najpóźniej tyle po chwili trafienia cel dotknięty tylko brzegiem kuli dostaje cios
 function flush(s){if(s.wait)for(const [o,w] of [...s.wait]){segK=w.k;register(s,w.kind,o,w.p,w.how,w.part)}}
  // punkt kontaktu: najbliższy punkt klingi, a gdy jest w środku bryły – miejsce wejścia na powierzchni
 function hitPoint(p,c,r,d){if(d>=r)return p;t3.subVectors(H.pos,c);const l=t3.length();if(l<1e-3)return p;if(kindDeep(r,d))p.copy(c).addScaledVector(t3,r*.8/l);return p}
 const kindDeep=(r,d)=>r>9&&d<r*.7;
 /* ——— 3: fala ciosu ——— */
 function launch(s){
  s.fired=true;const g=grow(),pts=s.path,T_=s.pathT;
  // droga klingi ucięta dokładnie w chwili wypuszczenia fali: przy długiej klatce dalszy ciąg zamachu nie zmienia jej kształtu ani zasięgu
  let m=T_.length;while(m>1&&T_[m-1]>WAVE_AT)m--;
  if(m<T_.length&&m>0){const k=clamp((WAVE_AT-T_[m-1])/Math.max(T_[m]-T_[m-1],1e-6),0,1);pts[m*2].lerpVectors(pts[m*2-2],pts[m*2],k);pts[m*2+1].lerpVectors(pts[m*2-1],pts[m*2+1],k);pts.length=m*2+2}
  const n=pts.length/2;let P=pts;
  // brak śladu (cios bez widocznej klingi, bardzo długa klatka): łuk z tabeli ruchów
  if(n<3){P=[];upAt(up);side.crossVectors(s.wdir,up).normalize();for(let i=0;i<=12;i++){const an=(-70+140*i/12)*Math.PI/180;t1.copy(s.wdir).multiplyScalar(Math.cos(an)).addScaledVector(side,Math.sin(an));P.push(t1.clone().multiplyScalar(3.6*g).addScaledVector(up,4*g),t1.clone().multiplyScalar(TIP*g).addScaledVector(up,4*g))}}
  // najwyżej 28 żeber, równo wzdłuż drogi; koniec zamachu poza wyprzedzeniem ±100° nie niesie fali
  const ribs=[],piv=V();let len=0;const acc=[0];for(let i=3;i<P.length;i+=2)acc.push(len+=P[i].distanceTo(P[i-2]));
  const want=clamp(Math.ceil(len/1.1),6,28);let j=0;for(let i=0;i<=want;i++){const at=len*i/want;while(j<acc.length-2&&acc[j+1]<at)j++;const k=acc[j+1]>acc[j]?(at-acc[j])/(acc[j+1]-acc[j]):0;ribs.push([P[j*2].clone().lerp(P[Math.min(P.length-2,j*2+2)],k),P[j*2+1].clone().lerp(P[Math.min(P.length-1,j*2+3)],k)])}
  for(const r of ribs)piv.add(r[0]);piv.multiplyScalar(1/ribs.length);
  // skala z wysunięcia w kierunku ciosu (nie z najdłuższego żebra w bok), żeby zasięg nie zależał od tego, które klatki zamachu wypadły w oknie
  let rad=0,fw=0;for(const r of ribs){t1.subVectors(r[1],piv).addScaledVector(t2.subVectors(r[1],r[0]),EDGE*.35);rad=Math.max(rad,t1.length());fw=Math.max(fw,t1.dot(s.wdir))}rad=Math.max(fw,rad*.8);
  const reach=reachOf(s),adv=s.air?reach*AIR.travel:Math.max(0,reach-22)*.5,scale=clamp((reach-adv-piv.dot(s.wdir))/Math.max(rad,1),1.2,9);
  s.wave={t:0,life:s.air?AIR.life:s.def.life,piv,scale,adv:s.wdir.clone().multiplyScalar(adv),ribs,e:0};
  F.nova.crescent?.({pivot:piv,scale,life:s.wave.life,travel:s.wave.adv,k:s.k});
  // rekwizyty i budowle: ten sam zasięg, co fala; cios w pustkę kończy się w gruncie
  if(F.landed){t1.copy(H.pos).addScaledVector(s.wdir,reach*.5);X.smash?.(t1,reach*.5,s.wdir);F.structure?.hit(t1,reach*.5,s.dmg,{ray:{from:H.pos,dir:s.wdir,len:reach}});if(!s.n&&s.def.cls==='finisher')F.nova.ground(F.landed,s.wdir)}
  if(s.air)F.orbits?.hitJunk(t1.copy(H.pos).addScaledVector(s.wdir,reach*.5),reach*.5);
  return s.wave}
 const ease=k=>1-(1-k)*(1-k);
 // żebro fali w chwili e: to samo przekształcenie co w shaderze echa (piv+(p-piv)*skala+przesunięcie)
 function rib(w,r,e,u,v){const s=1+(w.scale-1)*e;u.copy(r[0]).lerp(r[1],.35).sub(w.piv).multiplyScalar(s).add(w.piv).addScaledVector(w.adv,e);v.copy(r[1]).addScaledVector(t3.subVectors(r[1],r[0]),EDGE*.5).sub(w.piv).multiplyScalar(s).add(w.piv).addScaledVector(w.adv,e)}
 function wave(s,dt){
  const w=s.wave,k0=w.e;w.t+=dt;const k1=w.e=ease(Math.min(1,w.t/w.life)),g=grow(),reach=reachOf(s),N=clamp(Math.ceil((k1-k0)*reach/(4*g)),1,16);
  targets(reach+12*g,(kind,o,p,r,part)=>{if(s.hit.has(o))return;stats.tests++;const q0=was(o,part??0,p,t2).clone(),P=p.clone();
   for(let i=1;i<=N;i++){const f=i/N,e=k0+(k1-k0)*f,s1=1+(w.scale-1)*e,W1=Math.min(3.4,.55*s1)*g,T0=t1.lerpVectors(q0,P,f).sub(t2.lerpVectors(ph,H.pos,f)).clone();
    if(T0.length()>reach+r)continue;
    for(const rb of w.ribs){rib(w,rb,e,e0,e1);const d=segDist(T0,e0,e1,cp0);if(d<=r+W1){cp0.add(t1.lerpVectors(ph,H.pos,f));t1.add(T0);
     // kontakt na powierzchni celu, od strony bohatera
     if(d<r){t3.subVectors(H.pos,t1);const l=t3.length();if(l>r)cp0.copy(t1).addScaledVector(t3,r*.85/l)}
     register(s,kind,o,cp0,'wave',part);return}}}});
  if(w.t>=w.life)s.wave.done=true}
 /* ——— klatka: po finalnej pozie dłoni (F.sampleBlade) ——— */
 function step(dt,bl){
  if(!(dt>0))return;frame++;sweep.active=false;
  const vis=!!bl&&bl.visible&&W.blade>.5&&!S.over;
  if(vis){pa.copy(b.lengthSq()?a:pa);if(has){pa.copy(a);pb.copy(b)}bl.updateWorldMatrix(true,false);const L=bl.userData.L||9.5;a.set(0,bl.userData.root??3.6,0).applyMatrix4(bl.matrixWorld);b.set(0,2.9+L,0).applyMatrix4(bl.matrixWorld);
   if(!has||b.distanceToSquared(pb)>62500){pa.copy(a);pb.copy(b);ph.copy(H.pos)}has=true}else has=false;
  upAt(up);chest.copy(H.pos).addScaledVector(up,4.5*grow());
  const q=W.pq?.find(q=>q.duel&&q.cut);
  if(cur&&!cur.event&&!q){cur=null}                                    // cios przerwany przed trafieniem
  if((!cur||cur.event&&rel>0)&&q&&q.t<=-WINDOW[0]){if(cur)finish(cur);begin(q);rel=-q.t-dt}
  if(cur){const s=cur,slow=F.nova.pace??1,r0=rel;s.dt=dt;rel=q&&!s.event?-q.t:rel+dt*slow;
   if(vis&&W.swing>0&&rel>WINDOW[0]&&r0<WINDOW[1]){const w=Math.max(rel-r0,1e-6);s.r0=r0;sweep.active=true;blade(s,clamp((WINDOW[0]-r0)/w,0,1),clamp((WINDOW[1]-r0)/w,0,1));clang(s)}
   else if(s.event&&s.wait?.size)flush(s);
   if(s.wave&&!s.wave.done)wave(s,dt);
   if(s.event&&!s.fired&&rel>=WAVE_AT)launch(s);
   if(s.fired&&s.wave.done&&rel>=WINDOW[1]){finish(s);cur=null}}
  ph.copy(H.pos);if(dbg.on)draw()}
 function finish(s){if(s.counted)return;s.counted=true;if(!s.n&&s.event){stats.misses++;for(const f of api.miss)f(s)}seen.clear()}
 function reset(){if(cur)cur.counted=true;cur=null;has=false;rel=9;seen.clear();sweep.active=false}
 /* ——— podgląd dla programisty: tor klingi, bryła klingi i fali, kule celów, punkty kontaktu, trafione cele ——— */
 const MAXV=24000;let nv=0,pos=null,col=null;const trailDbg=[];
 function debug(on=true){dbg.on=on;if(on&&!dbg.g){const g=new T.BufferGeometry();pos=new T.BufferAttribute(new Float32Array(MAXV*3),3).setUsage(T.DynamicDrawUsage);col=new T.BufferAttribute(new Float32Array(MAXV*3),3).setUsage(T.DynamicDrawUsage);g.setAttribute('position',pos);g.setAttribute('color',col);
   dbg.g=new T.LineSegments(g,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.95,depthTest:false,toneMapped:false}));dbg.g.frustumCulled=false;dbg.g.renderOrder=50;dbg.g.name='BladeContactDebug';G.scene.add(dbg.g)}
  if(dbg.g)dbg.g.visible=on;return on}
 const line=(p,q,r,g,bl)=>{if(nv+2>MAXV)return;const o=dbg.g.position;pos.setXYZ(nv,p.x-o.x,p.y-o.y,p.z-o.z);col.setXYZ(nv++,r,g,bl);pos.setXYZ(nv,q.x-o.x,q.y-o.y,q.z-o.z);col.setXYZ(nv++,r,g,bl)};
 const u1=V(),u2=V(),c1=V(),c2=V();
 function ball(p,r,R,Gc,B,n=20){for(let ax=0;ax<3;ax++)for(let i=0;i<n;i++){const f=(j,o)=>{const an=j/n*6.2832,c=Math.cos(an)*r,s=Math.sin(an)*r;return o.set(p.x+(ax===0?0:c),p.y+(ax===0?c:ax===1?0:s),p.z+(ax===2?0:s))};line(f(i,c1),f(i+1,c2),R,Gc,B)}}
 function draw(){nv=0;dbg.g.position.copy(H.pos);
  if(has&&W.swing>0){trailDbg.push([a.clone().sub(H.pos),b.clone().sub(H.pos),sweep.active,S.t])}while(trailDbg.length&&S.t-trailDbg[0][3]>.7)trailDbg.shift();
  let p=null;for(const r of trailDbg){u1.copy(r[0]).add(H.pos);u2.copy(r[1]).add(H.pos);const c=r[2]?[1,.75,.1]:[.35,.35,.4];line(u1,u2,...c);if(p){line(c1.copy(p[1]).add(H.pos),u2,...c)}p=r}
  if(cur?.wave&&!cur.wave.done){const w=cur.wave;let q=null;for(const rb of w.ribs){rib(w,rb,w.e,e0,e1);e0.add(H.pos);e1.add(H.pos);line(e0,e1,.2,.9,1);if(q)line(q,e1,.2,.9,1);q=e1.clone()}}
  targets(130,(kind,o,p,r)=>{const h=cur?.hit.has(o);ball(p,r,h?1:.25,h?.15:.9,h?.1:.35)});
  dbg.hits=dbg.hits.filter(h=>h.until>S.t);for(const h of dbg.hits){ball(h.p,1.2,1,.1,.1,10);line(chest,h.p,1,h.how==='wave'?.8:.2,h.how==='wave'?.9:.1)}
  pos.needsUpdate=col.needsUpdate=true;dbg.g.geometry.setDrawRange(0,nv)}
 const api={step,strike,reset,debug,sweep,stats,log,subs:[],miss:[],STRIKES,AIR,WINDOW,EDGE,get cur(){return cur},get rel(){return rel},reachOf:(id,air)=>air?AIR[(STRIKES[id]||STRIKES.Dawn).cls]:(STRIKES[id]||STRIKES.Dawn).reach,targets};
 return api}
