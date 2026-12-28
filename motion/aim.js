/* GODLIKE/COMBAT: jedno rozwiązanie celowania (F.aim).
   1. solve(): promień kamery przez środek ekranu -> najbliższy z: statki, bestie, moby, płaszczki, stacje, asteroidy, grunt planet, budynki.
      Wynik w G.lock (p, kind, depth, o). p tylko dla celów; dla gruntu i ścian p=null, a depth kończy promień na przeszkodzie.
   2. dir(): kierunek od lufy do punktu pod celownikiem. Cel w ruchu: punkt na jego powierzchni jest wyprzedzany o czas lotu pocisku
      (tylko cel, który naprawdę jest pod celownikiem; kamera i punkt na celu się nie zmieniają, więc nie jest to autoaim).
   3. cast(): odcinek lotu pocisku -> pierwsze trafienie z tej samej listy, więc pocisk nie przechodzi przez ścianę, wzgórze ani bliższego wroga.
   4. blocked: między lufą a punktem pod celownikiem stoi przeszkoda -> ten sam celownik zmienia wygląd (klasa .blocked).
   5. lock-on (środkowy przycisk myszy): łagodnie prowadzi kamerę na cel; ruch myszy ma pierwszeństwo, kółko zmienia cel. */
import {entry} from './helios.js';
const BONES=['Spine05','Spine10','Spine15','Spine20','Spine23'];
export const BOLT_LIFE=3.2;
export const LOCK={angle:.25,range:5000,lose:7000,grace:1.5,rate:1.1,gain:4.5};
export function aiming(G,F,X){
 const T=G.THREE,{S,H,camera,lock}=G,W=F.W,V=()=>new T.Vector3(),c0=V(),d0=V(),q=V(),n=V(),e1=V(),v1=V(),aimP=V(),m0=V(),md=V(),last=V(),vel=V();
 const hit={kind:'',o:null,t:Infinity,point:V(),i:-1},rc=new T.Raycaster(),rh=[];
 /* ——— przeszkody stałe ——— */
 // grunt: krok proporcjonalny do wysokości nad terenem, na końcu połowienie; zwraca odległość albo L
 function terrain(o,d,L){
  for(const b of F.planets){if(X.unfinished(b)||b.cutT>0||b.absT>0)continue;
   const R=b.R*1.13,t0=entry(o,d,b.ctr,R);if(t0>=L)continue;
   let t=t0,a=t0;
   for(let i=0;i<72&&t<L;i++){q.copy(o).addScaledVector(d,t).sub(b.ctr);const r=q.length();if(r>R*1.002&&q.dot(d)>0)break;
    const alt=r-X.heightAt(b,n.copy(q).divideScalar(r));
    if(alt<=0){let lo=a,hi=t;for(let j=0;j<12;j++){const m=(lo+hi)/2;q.copy(o).addScaledVector(d,m).sub(b.ctr);const l=q.length();if(l-X.heightAt(b,n.copy(q).divideScalar(l))>0)lo=m;else hi=m}hit.o=b;L=hi;break}
    a=t;t+=Math.max(alt*.6,.7+t*.0015)}
   if(t>=L&&a<L&&L-a>1&&hit.o!==b){q.copy(o).addScaledVector(d,L).sub(b.ctr);const l=q.length();if(l<R&&l<X.heightAt(b,n.copy(q).divideScalar(l))){hit.o=b;L=a}}}
  return L}
 // ściany budynków i pnie: walce b.col wzdłuż pionu planety (te same, które zatrzymują bohatera)
 // thin: linia wzroku pomija pnie i słupki (r<6), pocisk zatrzymuje się także na nich
 let thin=0,stale=null; // stale: przeszkody z chwili startu ciosu (drzewo ścięte tym samym ciosem jeszcze go zatrzymuje)
 function walls(o,d,L){
  const b=F.landed||F.near;if(!b?.col?.length||o.distanceTo(b.ctr)>b.R*1.3)return L;const col=stale||b.col;
  for(let k=0;k<col.length;k+=5){if(col[k+3]<thin)continue;const r=col[k+3]*.94,h=col[k+4]*.85;v1.set(o.x-col[k],o.y-col[k+1],o.z-col[k+2]);
   const reach=L+r+h;if(v1.lengthSq()>reach*reach)continue;
   n.set(col[k],col[k+1],col[k+2]).sub(b.ctr).normalize();
   const dn=d.dot(n),on=v1.dot(n);e1.copy(d).addScaledVector(n,-dn);v1.addScaledVector(n,-on);
   const A=e1.lengthSq(),B=v1.dot(e1),C=v1.lengthSq()-r*r;if(C<=0)continue; // lufa wewnątrz obrysu (np. taras): nie blokuje
   let t=Infinity;if(A>1e-9){const D=B*B-A*C;if(D>=0){const s=(-B-Math.sqrt(D))/A,y=on+dn*s;if(s>=0&&y>-6&&y<h)t=s}}
   if(on>h&&dn<0){const s=(h-on)/dn;if(s<t&&e1.multiplyScalar(s).add(v1).lengthSq()<r*r)t=s}
   if(t<L){L=t;hit.o=null}}
  return L}
 function structures(o,d,L){
  const st=F.structure?.list;if(!st?.length||!F.landed&&!F.near)return L;
  for(const s of st){if(!s.mesh?.visible||!s.alive||o.distanceTo(s.b.ctr)>s.b.R*1.3)continue;rc.set(o,d);rc.near=0;rc.far=L;rh.length=0;rc.intersectObject(s.mesh,false,rh);if(rh.length&&rh[0].distance<L){L=rh[0].distance;hit.o=s}}
  return L}
 function solidWorld(o,d,L){ // teren + ściany + budowle; ustawia hit.kind
  hit.o=null;let t=terrain(o,d,L),kind=t<L?'planet':'';if(kind&&hit.o?.dolina&&F.vales.steep(hit.o,n.copy(o).addScaledVector(d,t).sub(hit.o.ctr).normalize()))kind='wall'; // ściana doliny: klinga odbija się jak od muru
  let w=walls(o,d,t);if(w<t){t=w;kind='wall'}w=F.vales?.cast(o,d,t,thin)??t;if(w<t){t=w;kind='wall';hit.o=null}w=structures(o,d,t);if(w<t){t=w;kind='structure'}
  if(kind){hit.kind=kind;hit.t=t}return t}
 /* ——— cele ruchome: r = promień pocisku ——— */
 function cast(from,dir,L,r=0,ignore=null,targets=true){
  hit.kind='';hit.o=null;hit.t=Infinity;hit.i=-1;let best=solidWorld(from,dir,L),kind=best<L?hit.kind:'',who=kind?hit.o:null,idx=-1;
  const offer=(p,R,k,o,i=-1)=>{if(o===ignore)return;const t=entry(from,dir,p,R+r);if(t===0&&v1.subVectors(p,from).dot(dir)<0&&(o.boss||v1.subVectors(p,H.pos).dot(dir)<0||from.distanceToSquared(H.pos)>1600))return;/* lufa minęła już środek wroga stojącego tuż przed bohaterem: trafia go; cel za plecami nie */if(t<=best){best=t;kind=k;who=o;idx=i}};
  if(targets){
   for(const e of X.ships())if(X.FS.available(e))offer(e.m.position,X.FS.rad(e)*.93,'ship',e);
   for(const be of X.beasts){if(be.encounter){if(!be.encounter.open)continue;offer(be.pos,be.L*.32,'beast',be);
      for(const nm of BONES){const b=(be.aimBones??={})[nm]??=be.g.getObjectByName(nm);if(b)offer(b.getWorldPosition(e1),be.L*.145,'beast',be)}}
     else if(X.beastOK(be)){offer(be.pos,be.L*.28,'beast',be);offer(e1.copy(be.fwdv).multiplyScalar(be.L*.3).add(be.pos),be.L*.2,'beast',be)}}
   const z=F.life?.zone;if(z?.root.visible){for(const o of z.sky.actors)if(o.hostile&&o.hp>0)offer(o.world,7,'manta',o);
     for(const o of z.people)if(!o.person&&o.hp>0&&o.world)offer(o.world,4.5*(o.sc||1),'mob',o)}
   for(let i=0;i<G.A.length;i++){const a=G.A[i];if(a.alive&&!a.mine)offer(a.p,a.s,'rock',a,i)}
   for(const h of X.bhs)offer(h.ctr,h.Rs*1.05-r,'hole',h)}
  F.solids?.each((o,c,R)=>offer(c,R,'solid',o));
  if(!kind||best>L){hit.kind='';return null}
  hit.kind=kind;hit.o=who;hit.t=best;hit.i=idx;hit.point.copy(from).addScaledVector(dir,best);return hit}
 // linia wzroku od punktu do punktu: tylko bryły stałe (planety, ściany, stacje)
 function clear(from,to,ignore=null,slack=3,col=null){md.copy(to).sub(from);const L=md.length()-slack;if(L<=0)return true;md.normalize();thin=6;stale=col;const h=cast(from,md,L,0,ignore,false);thin=0;stale=null;return !h}
 /* ——— 1. punkt pod celownikiem ——— */
 let cand=null,candP=null,ct=0,lastO=null,lastT=-1,sampled=false;
 function solve(){
  camera.getWorldDirection(d0);c0.copy(camera.position);lock.p=null;lock.kind='';lock.o=null;
  const near=Math.max(.1,v1.subVectors(H.pos,c0).dot(d0)),far=near+reach();let best=far;
  // punkty między kamerą a bohaterem się nie liczą; cel tuż przy bohaterze liczy się, gdy jego tylna ściana jest dalej niż bohater
  function offer(p,r,kind,o=null){
   if(!p||kind==='peace')return;const along=v1.subVectors(p,c0).dot(d0);if(along<=near)return;
   const k=r*r-v1.lengthSq()+along*along;if(k<0)return;const depth=Math.max(near+.5,along-Math.sqrt(k));
   if(depth>=best)return;best=depth;lock.p=p;lock.kind=kind;lock.o=o}
  F.lockT(offer);
  for(const a of G.A)if(a.alive&&!a.mine)offer(a.p,a.s,'ast',a);
  F.solids?.each((o,c,r)=>offer(c,r,'solid',o));
  const z=F.life?.zone;if(z?.root.visible)for(const o of z.people)if(!o.person&&o.hp>0&&o.world)offer(o.world,6*(o.sc||1),'local',o);
  // przeszkoda stała bliżej niż cel zasłania go; promień startuje za bohaterem, żeby nie łapać ściany za plecami
  q.copy(c0).addScaledVector(d0,near);e1.copy(q);const L=Math.min(far,best)-near,start=v1.copy(e1);aimP.copy(start);
  const t=solidWorld(aimP,d0,L);
  if(t<L-.01){lock.p=null;lock.kind='';lock.o=null;lock.depth=near+t;lock.wall=hit.kind}else{lock.depth=lock.p?best:Infinity;lock.wall=''}
  velocity()}
 // prędkość celu pod celownikiem z dwóch kolejnych klatek (gra ma kilka kontrolerów ruchu, pozycja jest jedyną wspólną prawdą)
 function velocity(){
  const o=lock.o,dt=S.t-lastT; // bez obiektu (sam punkt) nie ma czego wyprzedzać
  if(!o||!lock.p){lastO=null;vel.setScalar(0);sampled=false}
  else if(o!==lastO){lastO=o;last.copy(lock.p);vel.setScalar(0);sampled=false}
  else if(dt>1e-5){v1.copy(lock.p).sub(last).divideScalar(dt);if(v1.lengthSq()>9e6)v1.setScalar(0);if(sampled)vel.lerp(v1,1-Math.exp(-dt*22));else{vel.copy(v1);sampled=true}last.copy(lock.p)}
  lastT=S.t}
 // Błysk: w prądzie gwiezdnym (ponad 3500 j./s) co najmniej 700 j./s szybszy od bohatera; dawne 1400+0,8·v od 7000 j./s było wolniejsze niż on sam
 const boltSpeed=()=>W.wpn===1?1900+H.spd*.4:Math.max(1400+H.spd*.8,H.spd+700);
 // zasięg celownika = zasięg broni w dłoni: pocisk żyje BOLT_LIFE s i leci tym dalej, im szybciej leci bohater; łuk i reszta 4200 j.
 const reach=()=>W.wpn===0?boltSpeed()*BOLT_LIFE:4200;
 /* ——— 2. kierunek od lufy ——— */
 function dir(o,from,range=1400,speed=boltSpeed()){
  camera.getWorldDirection(d0);const D=lock.depth??Infinity;aimP.copy(camera.position).addScaledVector(d0,Number.isFinite(D)?D:Math.max(range,20000));
  if(lock.p&&sampled&&vel.lengthSq()>.25){let t=0;for(let i=0;i<3;i++){t=Math.min(3.2,v1.copy(aimP).addScaledVector(vel,t).distanceTo(from)/speed)}aimP.addScaledVector(vel,t)}
  o.copy(aimP).sub(from);if(o.lengthSq()<1||o.dot(d0)<0)return o.copy(d0);return o.normalize()}
 /* ——— 4. lufa zasłonięta ——— */
 let bT=0;const api={blocked:false};
 function muzzleCheck(dt){if((bT-=dt)>0)return;bT=.07;api.blocked=false;
  if(!S.aim||W.wpn>2||!S.muzzle||S.over)return;const D=Number.isFinite(lock.depth)?lock.depth:1400;
  m0.copy(S.muzzle);aimP.copy(camera.position).addScaledVector(camera.getWorldDirection(d0),D);md.copy(aimP).sub(m0);const L=md.length();if(L<6)return;md.divideScalar(L);
  const h=cast(m0,md,L-Math.max(4,L*.03),0,lock.o);api.blocked=!!h&&h.kind!=='hole'}
 /* ——— 5. lock-on ——— */
 const L={o:null,kind:'',lost:0,user:0},alive={o:null,p:V()}; // alive: ostatnie położenie żywego celu; wrak bywa od razu przeniesiony
 const posOf=(k,o)=>k==='ship'?o.m.position:k==='beast'?o.pos:o.world;
 const good=(k,o)=>k==='ship'?X.FS.available(o)&&!o.noLock:k==='beast'?X.beastOK(o)||!!o.encounter?.open:o.hp>0&&(k!=='manta'||o.hostile);
 const cam=V();
 function each(fn){
  for(const e of X.ships())if(X.FS.available(e)&&!e.noLock)fn('ship',e,(e.type==='wreck'?.2:0)-(e.faction==='pirate'?.06:0)-(S.t-(e.ai?.plT??-1e9)<20?.05:0));
  for(const be of X.beasts)if(good('beast',be))fn('beast',be,be.angry||be.boss?-.08:.15);
  const z=F.life?.zone;if(z?.root.visible){for(const o of z.sky.actors)if(o.hostile&&o.hp>0)fn('manta',o,-.03);for(const o of z.people)if(!o.person&&o.hp>0&&o.world&&o.hostile)fn('mob',o,-.05)}}
 // kąt od celownika (w radianach) albo -1, gdy cel za kamerą
 function angle(p){cam.subVectors(p,camera.position);const l=cam.length();const a=cam.dot(d0)/l;return a<=0?-1:Math.acos(Math.min(1,a))}
 function acquire(side=0,kin=null){
  camera.getWorldDirection(d0);let best=Infinity,bk='',bo=null,base=0;
  if(side&&L.o){cam.copy(posOf(L.kind,L.o)).applyMatrix4(camera.matrixWorldInverse);base=Math.atan2(cam.x,-cam.z)}
  each((k,o,bias)=>{if(o===L.o||kin&&!kin(k,o))return;const p=posOf(k,o),D=p.distanceTo(H.pos);if(D>LOCK.range)return;const a=angle(p);if(a<0)return;
   let s;if(side){cam.copy(p).applyMatrix4(camera.matrixWorldInverse);const x=Math.atan2(cam.x,-cam.z)-base;if(a>.75||x*side<=0)return;s=Math.abs(x)+Math.max(0,bias)}
   else{if(a>LOCK.angle)return;s=a+D/LOCK.range*.12+bias}
   if(s<best&&clear(camera.position,p,o,Math.max(3,radius(k,o)))){best=s;bk=k;bo=o}});
  if(bo){L.o=bo;L.kind=bk;L.lost=0;L.user=0;return true}return false}
 const radius=(k,o)=>k==='ship'?X.FS.rad(o):k==='beast'?o.L*.3:7;
 function release(){L.o=null;L.kind=''}
 function toggle(){if(L.o){release();G.SFX.swap?.();return}if(acquire())G.SFX.swap?.()}
 function wheel(dy){if(!L.o)return false;acquire(dy>0?1:-1);return true}
 addEventListener('mousemove',e=>{if(L.o&&Math.abs(e.movementX)+Math.abs(e.movementY)>1)L.user=.4});
 addEventListener('mousedown',e=>{if(e.button!==1)return;if(S.mode!=='free'||!S.running)return;e.preventDefault();if(S.over||F.talk||window.__PAUSE||F.dock)return;toggle()});
 addEventListener('auxclick',e=>{if(e.button===1&&S.mode==='free')e.preventDefault()});
 let losT=0;
 // po śmierci celu blokada przechodzi tylko na wroga z tej samej walki: ta sama frakcja albo rodzaj, blisko poległego, albo ktoś, kto właśnie atakuje
 const hostile=(k,o)=>k==='ship'?o.ai?.s==='counter'||o.ai?.s==='chase':k==='beast'?o.angry||o.boss||o.state==='tele'||o.state==='lunge':!!o.hostile;
 function related(k,o,at){return (k2,o2)=>{const near=posOf(k2,o2).distanceTo(at)<1500;return near&&(hostile(k2,o2)||k2===k&&(k==='ship'?o2.faction===o.faction&&S.t-(o2.ai?.plT??-1e9)<20:k!=='beast'))}}
 /* ——— 6. cel miecza w locie (F.aim.focus): jeden wybór dla doskoku, mrugnięcia, szarży i znacznika na ekranie ———
    Wynik = kąt od środka ekranu do krawędzi celu + odległość + zagrożenie + przewidywany ruch + przywiązanie do obecnego celu, a na końcu
    linia wzroku. Lock-on ma zawsze pierwszeństwo. Zmiana celu wymaga wyraźnej przewagi (KEEP), więc wybór nie skacze między statkami. */
 const FO={o:null,kind:'',v:V(),p:V(),n:0,t:0,score:0},FOCUS={angle:.3,range:3200,keep:.085,every:.07},f1=V(),f2=V(),flist=[];let focT=0,focOut=null;
 const fwdAng=(p,r)=>{cam.subVectors(p,camera.position);const l=cam.length(),c=cam.dot(d0)/l;return c<=.2?9:Math.max(0,Math.acos(Math.min(1,c))-Math.asin(Math.min(1,r/l))*.8)};
 function choose(){
  camera.getWorldDirection(d0);flist.length=0;const side=(G.keys.KeyA?1:0)-(G.keys.KeyD?1:0);
  each((k,o,bias)=>{const p=posOf(k,o),r=radius(k,o),D=p.distanceTo(H.pos)-r;if(D>FOCUS.range)return;const a=fwdAng(p,r);if(a>FOCUS.angle)return;
   let s=a+Math.max(0,D)/FOCUS.range*.16+bias-(hostile(k,o)?.07:0);
   const v=k==='ship'?o.vl:null;if(v&&v.lengthSq()>900)s+=Math.max(-.05,Math.min(.05,(fwdAng(f1.copy(p).addScaledVector(v,.4),r)-a)*.5)); // leci ku środkowi ekranu: łatwiejszy cel
   if(side){cam.copy(p).applyMatrix4(camera.matrixWorldInverse);if(cam.x*-side>r*.5)s-=.03}
   if(o===FO.o)s-=FOCUS.keep;flist.push([s,k,o,r])});
  flist.sort((a,b)=>a[0]-b[0]);for(let i=0;i<Math.min(4,flist.length);i++){const [s,k,o,r]=flist[i];if(clear(camera.position,posOf(k,o),o,Math.max(4,r*1.15))){FO.score=s;return set(k,o)}}set('',null)}
 function set(k,o){if(FO.o===o)return;FO.o=o;FO.kind=k;FO.n=0;FO.v.set(0,0,0)}
 function focusTick(dt){
  const on=S.mode==='free'&&!F.landed&&!F.dock&&!S.over&&W.wpn===0&&!S.aim;focOut=null;if(!on){set('',null);return}
  if(L.o)set(L.kind,L.o);else if((focT-=dt)<=0||FO.o&&!good(FO.kind,FO.o)){focT=FOCUS.every;choose()}
  if(!FO.o||!good(FO.kind,FO.o)){set('',null);return}
  const p=posOf(FO.kind,FO.o);if(FO.n&&dt>0){f2.subVectors(p,FO.p).divideScalar(dt);if(f2.lengthSq()<9e6){if(FO.n>1)FO.v.lerp(f2,1-Math.exp(-dt*22));else FO.v.copy(f2);FO.n=2}else FO.n=1}else FO.n=1;FO.p.copy(p);
  FO.locked=!!L.o;focOut=FO}
 function steer(dt){
  if(!L.o)return;const k=L.kind,o=L.o;
  if(!good(k,o)||S.over||F.dock||F.talk||F.life?.trip||posOf(k,o).distanceTo(H.pos)>LOCK.lose){const dead=!good(k,o),at=alive.o===o?alive.p.clone():posOf(k,o)?.clone();release();if(dead&&at&&!S.over&&!F.talk)acquire(0,related(k,o,at));return}
  const p=posOf(k,o);alive.o=o;alive.p.copy(p);if((losT-=dt)<=0){losT=.12;if(clear(camera.position,p,o,Math.max(3,radius(k,o))))L.lost=0;else L.lost+=.12;if(L.lost>LOCK.grace){release();return}}
  L.user=Math.max(0,L.user-dt);
  cam.copy(p).applyMatrix4(camera.matrixWorldInverse);const yaw=Math.atan2(cam.x,-cam.z),pit=Math.atan2(cam.y,Math.hypot(cam.x,cam.z));
  if(Math.abs(yaw)>1.2){release();return}
  const g=(L.user>0?0:1)*LOCK.gain,lim=LOCK.rate,sens=.0021*(S.aim?.55:1),dead=.004,f=x=>Math.abs(x)<dead?0:Math.max(-lim,Math.min(lim,x*g));
  if(!g)return;S.dx+=f(yaw)*dt/sens;S.dy-=f(pit)*dt/sens*(S.invY?-1:1)}
 function update(dt){steer(dt);focusTick(dt);muzzleCheck(dt);const el=X.ret;if(el&&S.mode==='free'){if(el._b!==api.blocked){el._b=api.blocked}el.classList.toggle('blocked',api.blocked)}}
 return Object.assign(api,{boltSpeed,reach,solve,dir,cast,clear,update,acquire,release,toggle,wheel,good,focus:()=>focOut&&good(FO.kind,FO.o)?focOut:null,FOCUS,lock:L,LOCK,vel,posOf,radius,get hit(){return hit}})}
