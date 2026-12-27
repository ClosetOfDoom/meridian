import * as T from 'three';
// KINETIC: stopy na terenie planety + blokada stopy podporowej (foot locking). Działa tylko na suchym lądzie.
// rootDrop(): PRZED mixer.update — lokalne obniżenie modelu, by podeszwy stały na terenie pod korzeniem
//   (punkt kolizji H.pos leży 1,1 j. + wygładzenie F.gy nad gruntem); game.js wpisuje je w heroModel.position.y.
// update(): PO mixer.update, przed rękami/bronią. Dla każdej nogi cel kostki = pozycja z animacji przesunięta radialnie
//   o różnicę terenu pod stopą i pod korzeniem. W fazie podparcia (gait.support z warstwy chodu) punkt postawienia stopy
//   jest zamrażany względem środka planety (kontakt wykrywany z animowanej kostki: wysokość + prędkość względem planety) (stopa nie jedzie po ziemi przy skręcie, hamowaniu, zmianie prędkości),
//   miednica schodzi do najniżej stojącej stopy, dwuczłonowe IK (udo-łydka) bez rozciągania kości,
//   Wysokość terenu: floor(b,dir) (siatka renderowana).
// PODESZWA: wysokość kostki nie jest stałą. Punkty spodu buta (pięta, śródstopie, palce) pochodzą z geometrii modelu i jadą z kośćmi
//   Foot/ToeBase; kostka stoi tam, gdzie najniższy z nich dotyka terenu. W podporze but leży płasko, a wychylenie klipu ponad FLAT
//   (uderzenie piętą, odbicie) przetacza się przez piętę albo staw palców (blokada trzyma punkt kontaktu, nie kostkę); palce zostają na ziemi.
const FLAT=.42,TOE=.8;
/* punkty podparcia: wierzchołki spodu buta skrajne w kierunkach, w których but może się pochylić */
function soles(sk,mesh,L){
 const g=mesh.geometry,P=g.attributes.position,I=g.attributes.skinIndex,W=g.attributes.skinWeight,K=['getX','getY','getZ','getW'],v=new T.Vector3();
 return L.map(([, ,f],s)=>{const t=f.children.find(c=>/ToeBase/.test(c.name));if(!t)return null;
  const ids=[f,t].map(b=>sk.bones.indexOf(b)),pick=ids.map(()=>[]);
  for(let i=0;i<P.count;i++){if(P.getY(i)>.06)continue;for(const k of K)if(W[k](i)>.8){const j=ids.indexOf(I[k](i));if(j>=0)pick[j].push(i)}}
  if(!pick[0].length||!pick[1].length)return null;
  const out=ids.map((id,j)=>{const S=new Set(),Bi=sk.boneInverses[id];
   for(let a=-75;a<=75;a+=15)for(const r of [-25,0,25]){const d=v.set(Math.sin(r*T.MathUtils.DEG2RAD),-1,Math.tan(a*T.MathUtils.DEG2RAD)).normalize().clone();let m=-1e9,q=-1;for(const i of pick[j]){const h=P.getX(i)*d.x+P.getY(i)*d.y+P.getZ(i)*d.z;if(h>m){m=h;q=i}}S.add(q)}
   return {pts:[...S].map(i=>new T.Vector3().fromBufferAttribute(P,i).applyMatrix4(mesh.bindMatrix).applyMatrix4(Bi)),up:new T.Vector3(0,1,0).transformDirection(Bi)}});
  // osie przetoczenia (układ kości Foot): tył pięty i staw palców rzutowany na podeszwę
  const Bi=sk.boneInverses[ids[0]],zm=Math.min(...pick[0].map(i=>P.getZ(i))),heel=pick[0].filter(i=>P.getY(i)<.022&&P.getZ(i)<zm+.02).reduce((a,i,_,A)=>a.addScaledVector(v.fromBufferAttribute(P,i),1/A.length),new T.Vector3());
  const ball=new T.Vector3().setFromMatrixPosition(sk.boneInverses[ids[1]].clone().invert());ball.y=0;
  return {t,foot:out[0],toe:out[1],heel:heel.applyMatrix4(Bi),ball:ball.applyMatrix4(Bi)}})}
export function footIK(G,F){
 const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
 let bones=null,wgt=0,shift=0,drop=0,at=null;const pos=new T.Vector3();
 const st=[0,1].map(()=>({lock:null,lw:0,on:false,prev:null,qL:null,twist:0,step:null,reach:false}));
 const floor=(b,d)=>F.floorAt(b,d);
 const tmp={a:V(),b:V(),c:V(),n:V()};
 function find(){
  const bn=n=>G.heroModel.getObjectByName('mixamorig'+n)||G.heroModel.getObjectByName('mixamorig:'+n);
  const hips=bn('Hips');if(!hips)return null;
  const L=['Left','Right'].map(s=>[bn(s+'UpLeg'),bn(s+'Leg'),bn(s+'Foot')]);
  if(L.flat().some(x=>!x))return null;
  // kierunek zgięcia kolana w układzie uda (przód siatki w pozie wiązania): jednoznaczny także przy prawie prostej nodze
  let sk=null;G.heroModel.traverse(o=>{if(!sk&&o.isSkinnedMesh)sk=o.skeleton});
  const fw=L.map(([u])=>{const i=sk?sk.bones.indexOf(u):-1;return i<0?null:V().set(0,0,1).transformDirection(sk.boneInverses[i])});
  let ms=null;G.heroModel.traverse(o=>{if(!ms&&o.isSkinnedMesh)ms=o});
  return {hips,L,fw,sole:sk?soles(sk,ms,L):[null,null]}}
 function aim(b,child,dir){ // obróć kość b tak, by kierunek b->child był równy dir (świat)
  const inv=b.parent.getWorldQuaternion(Q()).invert();
  const cur=child.getWorldPosition(tmp.a).sub(b.getWorldPosition(tmp.b)).normalize().applyQuaternion(inv);
  const q=Q().setFromUnitVectors(cur,tmp.c.copy(dir).normalize().applyQuaternion(inv));
  b.quaternion.premultiply(q);b.updateWorldMatrix(true,true)}
 /* ustawienie buta: q0 = obrót z klipu (świat), n = normalna gruntu, k = podparcie 0..1. Zwraca obrót stopy i palców oraz przesunięcie osi przetoczenia. */
 function poseFoot(so,q0,qt,n,k,sc){
  const up=so.foot.up.clone().applyQuaternion(q0),R0=Q().setFromUnitVectors(up,n),ang=2*Math.acos(Math.min(1,Math.abs(R0.w)));
  const keep=ang>1e-4?Math.max(0,ang-FLAT)/ang:0,flat=R0.clone().multiply(q0),q=Q().slerp(R0,k*(1-keep)).multiply(q0);
  // palce: w podporze leżą na ziemi do kąta TOE (odbicie), w zamachu poza z klipu
  const qT=q.clone().multiply(qt),ut=so.toe.up.clone().applyQuaternion(qT),RT=Q().setFromUnitVectors(ut,n),at=2*Math.acos(Math.min(1,Math.abs(RT.w)));
  qT.premultiply(Q().slerp(RT,k*Math.min(1,TOE/(at||1))));
  // przetoczenie: kostka krąży wokół pięty (palce w górze) albo stawu palców (pięta w górze)
  const pv=V().copy(so.ball).sub(so.heel).applyQuaternion(q).dot(n)>0?so.heel:so.ball;
  const roll=pv.clone().applyQuaternion(flat).sub(pv.clone().applyQuaternion(q)).multiplyScalar(sc);roll.addScaledVector(n,-roll.dot(n));
  return {q,qT,roll,flat}}
 /* odległość najniższego punktu buta od terenu, gdy kostka stoi w A (świat) */
 function clear(b,so,A,ps,n,sc,ctr){
  const c=[],t0=so.t.position.clone().applyQuaternion(ps.q);
  for(const p of so.foot.pts)c.push(p.clone().applyQuaternion(ps.q));for(const p of so.toe.pts)c.push(p.clone().applyQuaternion(ps.qT).add(t0));
  for(const p of c)p.h=p.dot(n);c.sort((x,y)=>x.h-y.h);let m=1e9;
  for(let i=0;i<Math.min(5,c.length);i++){const w=c[i].multiplyScalar(sc).add(A).sub(ctr),r=w.length();m=Math.min(m,r-floor(b,w.divideScalar(r)))}
  return m}
 const scaleOf=()=>Math.max(.5,(G.hscale||4.6)*(G.S.grow||1));
 function release(){for(const s of st){s.lock=null;s.lw=0;s.on=false;s.prev=null;s.qL=null;s.twist=0;s.step=null;s.disp=null;s.k=0;s.pole=null;s.nq=null;s.lf=0;s.dj=0;s.pdg=undefined;s.tp=0;s.shown=s.off=null}}
 return {get weight(){return wgt},get shift(){return shift},get drop(){return drop},get locks(){return st.map(s=>s.lw)},get feet(){return st},release,
 rootDrop(dt,active){
  const b=F.landed;
  if(!active||!b||!F.floorAt){drop=T.MathUtils.damp(drop,0,12,dt);return drop}
  const {H}=G,n=tmp.n.copy(H.pos).sub(b.ctr),r=n.length();n.normalize();
  const alt=r-floor(b,n)-(F.ja||0);
  const want=-T.MathUtils.clamp(alt,0,4.6)/scaleOf();
  drop=Math.abs(want-drop)>.3?want:T.MathUtils.damp(drop,want,25,dt);
  return drop},
 update(dt,active){
  bones??=find();if(!bones||!F.floorAt)return;
  wgt=T.MathUtils.damp(wgt,active?1:0,active?16:10,dt);
  if(wgt<.01){release();shift=0;return}
  const b=F.landed;if(!b){release();return}
  const {H}=G,hs=scaleOf(),ctr=b.ctr;
  // zryw/teleport (Solar Step, blink): blokady jadą z bohaterem (ta sama wysokość nad gruntem), inaczej nogi zostawały 20 j. z tyłu i strzelały o ~130°
  tmp.a.copy(H.pos).sub(ctr);if(at===b&&tmp.a.distanceTo(pos)>Math.max(hs*.7,160*(G.S.grow||1)*dt)){tmp.b.copy(tmp.a).sub(pos);for(const s of st){s.tp=1;for(const p of [s.lock,s.prev,s.disp,s.step?.from])if(p){const h=p.length()-floor(b,tmp.c.copy(p).normalize());p.add(tmp.b);p.setLength(floor(b,tmp.c.copy(p).normalize())+h)}}}
  pos.copy(tmp.a);at=b;
  G.heroRoot.updateWorldMatrix(true,true);
  const nrm=tmp.n.copy(H.pos).sub(ctr).normalize(),G0=floor(b,nrm),base=ctr.clone().addScaledVector(nrm,G0);
  // zawrót (steering.pivot): niższa stopa staje się osią obrotu - blokada pozycji bez blokady obrotu
  const pv=active&&(F.stepInfo?.pivot||0)>.5,low=bones.L.map(([u,k,f])=>f.getWorldPosition(V()).sub(base).dot(nrm)),pf=low[0]<=low[1]?0:1;
  const info=bones.L.map(([u,k,f],i)=>{
   const P=f.getWorldPosition(V()),dir=P.clone().sub(ctr).normalize();
   const s=st[i],dg=floor(b,dir)-G0,hA=P.clone().sub(base).dot(nrm);
   // próg terenu pod stopą w zamachu (brzeg, krater, stopień): różnica wysokości gaśnie w kilka klatek zamiast skoku
   if(s.pdg!==undefined&&Math.abs(dg-s.pdg)>.05*hs+1.2*(F.stepInfo?.v||0)*dt)s.dj=T.MathUtils.clamp((s.dj||0)+s.pdg-dg,-.5*hs,.5*hs);s.pdg=dg;s.dj=s.on?0:T.MathUtils.damp(s.dj||0,0,18,dt);
   const free=P.clone().addScaledVector(nrm,dg+(s.on?0:s.dj)),rel=free.clone().sub(ctr);
   // normalna gruntu pod stopą, na długości buta
   const so=bones.sole[i],ef=hs*(so?.14:.4),tA=V().crossVectors(nrm,G.fwd).normalize(),tB=V().crossVectors(tA,nrm).normalize();
   const nAt=c0=>{const hg=o=>{const dd=c0.clone().addScaledVector(o,ef/b.R).normalize();return dd.multiplyScalar(floor(b,dd))};
    const n=V().crossVectors(hg(tA).sub(hg(tA.clone().negate())),hg(tB).sub(hg(tB.clone().negate()))).normalize();if(n.dot(nrm)<0)n.negate();const c=n.dot(nrm);/* staw skokowy: przechył stopy do 35 st. (brzeg, krawędź krateru) */if(c<.82){n.addScaledVector(nrm,-c).normalize().multiplyScalar(.572).addScaledVector(nrm,.82)}return n};
   const sc=f.getWorldScale(V()).x,q0=f.getWorldQuaternion(Q());
   /* kostka tak, by podeszwa dotykała terenu (k=1) albo tylko w niego nie wchodziła (k=0) */
   const seat=(tgt,k)=>{const nt=nAt(tgt.clone().sub(ctr).normalize());s.nt=nt;if(!so)return tgt;
    if(s.nq)s.nq.lerp(nt,1-Math.exp(-dt*30)).normalize();else s.nq=nt.clone();const e=Q().setFromUnitVectors(nrm,s.nq),qa=Q().slerp(e,.4+.6*k).multiply(q0),yaw=s.yaw;if(yaw)qa.premultiply(yaw);
    const ps=poseFoot(so,qa,so.t.quaternion,nt,k,sc);s.ps=ps;tgt=tgt.clone().addScaledVector(ps.roll,k);
    const c=clear(b,so,tgt,ps,nt,sc,ctr);
    // zamach nad progiem terenu: stopa unosi się w kilka klatek, nie skokiem; w podporze kontakt dokładny
    s.lf=k>=1?0:T.MathUtils.damp(s.lf||0,Math.max(0,-c),45,dt);s.gap=(c+s.lf)*(1-k);/* odstęp rysowanej podeszwy od gruntu: motion/step-audio.js */return tgt.addScaledVector(nrm,s.lf*(1-k)-c*k)};
   s.yaw=null;
   // kontakt z animacji (niezależnie od klipu, kierunku i mieszanki): kostka nisko nad gruntem modelu
   // i stopa prawie nieruchoma względem planety (zsynchronizowany krok) -> blokada; zwolnienie: uniesienie lub rozjazd
   const v=s.v=s.prev&&dt>0?s.prev.distanceTo(rel)/dt:0;s.prev=(s.prev||V()).copy(rel);
   const body=(F.stepInfo?.v)||0;
   // krok proceduralny (obrót w miejscu, rozjazd zablokowanej stopy): łuk od punktu blokady do celu z animacji
   if(s.step){
    s.step.t+=dt/s.step.dur;const e=T.MathUtils.smootherstep(Math.min(1,s.step.t),0,1);
    const from=s.step.from.clone().add(ctr);
    const tgt=from.lerp(free,e).addScaledVector(nrm,Math.sin(Math.PI*Math.min(1,s.step.t))*.08*hs);
    if(s.step.t>=1){s.step=null;s.on=active&&hA<.18*hs;s.lock=(s.lock||V()).copy(rel);s.qL=null;s.lw=s.on?1:0}
    s.disp=(s.disp||V()).copy(tgt).sub(ctr);
    if(s.step?.tw)s.yaw=Q().slerp(s.step.tw,1-e);s.twist=0;
    {const t1=seat(tgt,0),land=body>2?null:seat(free,1);if(land)seat(tgt,0);return {dir,dg,tgt:t1,land,sup:0}}
   }
   s.pivot=pv&&i===pf&&!st[i].step;
   if(active&&!s.on&&(s.pivot||hA<.18*hs&&v<Math.max(.6*hs,.2*body))){s.on=true;
    // blokada od miejsca, gdzie stopa była rysowana w poprzedniej klatce (bez przeskoku; ważne przy zawrocie, gdy oś łapie stopę w ruchu)
    s.lock=(s.lock||V()).copy(s.disp?s.disp:rel);s.qL=s.lw>0&&s.qd?s.qd.clone():null}
   if(s.on&&!s.pivot&&(!active||hA>.22*hs))s.on=false;
   let tgt=free;
   if(s.lock){
    const L=s.lock.clone().add(ctr);
    // rozjazd (pozycja lub obrót stopy względem blokady) -> krok, o ile druga stopa nie jest w kroku
    if(s.on&&s.pivot&&s.reach){s.on=false;s.pivot=false}
    if(s.on&&!s.pivot&&(L.distanceTo(free)>hs*.24||s.twist>.75||s.reach)){
     // w biegu noga po rozjeździe albo u kresu zasięgu po prostu odrywa się w zamach (krok .2 s trzymał ją prostą, a but przeskakiwał o ~40° w klatce)
     if(body>6)s.on=false;
     else if(!st[1-i].step&&active){s.on=false;const fr=(s.disp||s.lock).clone();s.step={from:fr,t:0,dur:.2,tw:s.tw};s.lw=0;s.lock=null;s.qL=null;s.yaw=s.tw;return {dir,dg,tgt:seat(fr.clone().add(ctr),0),sup:0}}
     // na postoju stopa czeka na swoją kolej (druga jest w kroku), zamiast puścić blokadę i jechać po ziemi
     if(body>1&&(L.distanceTo(free)>hs*.34||s.reach))s.on=false;
    }
    if(s.on){s.lw=1;s.rl=0}else{s.rl=(s.rl||0)+dt/.2;s.lw=Math.min(s.lw,1-T.MathUtils.smoothstep(s.rl,0,1))} // łagodne zwolnienie w zamachu (przy 32 kolano przeskakiwało w 3 klatkach)
    if(s.lw<.01&&!s.on){s.lock=null;s.qL=null}
    else{
     const ld=L.clone().sub(ctr).normalize(),dgL=floor(b,ld)-G0;
     if(s.pivot)s.h0=Math.min(s.h0??hA,hA);else s.h0=null;
     L.addScaledVector(nrm,-L.clone().sub(base).dot(nrm)+dgL+(s.pivot?s.h0:hA));
     tgt=free.clone().lerp(L,s.lw);
    }
   }else s.lw=0;
   // stopa nie schodzi pod teren (wyjście z wody, głębokie przyklęki): kostka co najmniej 9,5 cm nad gruntem pod nią
   if(!so){const lowest=.095*hs-tgt.clone().sub(base).dot(nrm)+(floor(b,tgt.clone().sub(ctr).normalize())-G0);if(lowest>0)tgt=tgt.clone().addScaledVector(nrm,lowest)}
   s.disp=(s.disp||V()).copy(tgt).sub(ctr);
   // zablokowana stopa trzyma kierunek (obrót wokół pionu) z chwili postawienia; wychylenie pięta-palce zostaje z klipu
   s.twist=0;
   if(s.lock&&s.lw>0&&!s.pivot){const nt=nAt(tgt.clone().sub(ctr).normalize()),qw=Q().slerp(Q().setFromUnitVectors(nrm,nt),.4+.6*s.lw).multiply(q0);if(!s.qL)s.qL=qw.clone();
    const e=s.qL.clone().multiply(qw.invert()),along=e.x*nrm.x+e.y*nrm.y+e.z*nrm.z,tw=Q().set(nrm.x*along,nrm.y*along,nrm.z*along,e.w).normalize();
    if(tw.w<0)tw.set(-tw.x,-tw.y,-tw.z,-tw.w);s.twist=2*Math.acos(Math.min(1,tw.w));s.tw=Q().slerp(tw,s.lw*wgt);s.yaw=s.tw}
   else if(s.pivot)s.qL=null;
   // docisk podeszwy narasta przez ~2 klatki (przy postawieniu but nie przeskakuje do płasko w jednej)
   s.k=s.on&&s.lw===1?Math.min(1,(s.k||0)+dt/.045):Math.min(s.k||0,s.lw);
   return {dir,dg,tgt:seat(tgt,s.k),sup:s.lw}});
  // miednica: w dół do najniżej stojącej stopy (z limitem zasięgu)
  let want=Math.min(0,...info.map(x=>x.dg));// postój na stoku: miednica schodzi tyle, by obie stopy były w zasięgu (97% nogi); inaczej noga niżej bez końca przestępowała w miejscu
  if(active&&!((F.stepInfo?.v||0)>2))bones.L.forEach(([u,k,f],i)=>{const A=u.getWorldPosition(tmp.a),K=k.getWorldPosition(tmp.b),l=(A.distanceTo(K)+K.distanceTo(f.getWorldPosition(tmp.c)))*.97;
   const d=tmp.b.copy(info[i].land||info[i].tgt).sub(A),y=-d.dot(nrm),h2=d.lengthSq()-y*y;want=Math.min(want,Math.sqrt(Math.max(0,l*l-h2))-y)});
  // w ruchu miednica ugina się tylko tyle, by stopa podporowa sięgnęła ziemi (do 4,5 cm; bez pompowania ciałem)
  else if(active)bones.L.forEach(([u,k,f],i)=>{if(!st[i].on)return;const A=u.getWorldPosition(tmp.a),K=k.getWorldPosition(tmp.b),l=(A.distanceTo(K)+K.distanceTo(f.getWorldPosition(tmp.c)))*.985;
   const d=tmp.b.copy(info[i].tgt).sub(A),y=-d.dot(nrm),h2=d.lengthSq()-y*y;want=Math.min(want,Math.max(-.045*hs+Math.min(0,...info.map(x=>x.dg)),Math.sqrt(Math.max(0,l*l-h2))-y))});
  want=Math.max(want,-hs*.45);
  shift=T.MathUtils.damp(shift,want,14,dt);
  const hp=bones.hips.getWorldPosition(V()).addScaledVector(nrm,shift*wgt);
  bones.hips.position.copy(bones.hips.parent.worldToLocal(hp));bones.hips.updateWorldMatrix(true,true);
  bones.L.forEach(([u,k,f],i)=>{
   const x=info[i];
   const A=u.getWorldPosition(V()),B=k.getWorldPosition(V()),C=f.getWorldPosition(V());
   const tgt=C.clone().lerp(x.tgt,wgt);
   if(wgt<.995){const w=tgt.clone().sub(ctr),r=w.length(),low=.095*hs-(r-floor(b,w.divideScalar(r)));if(low>0)tgt.addScaledVector(nrm,low)} // wejście warstwy: kostka nie nurkuje
   const l1=A.distanceTo(B),l2=B.distanceTo(C);
   const AT=tgt.clone().sub(A);let d=AT.length();const dirAT=AT.clone().divideScalar(d||1);
   {const far=d>(l1+l2)*((F.stepInfo?.v||0)>2?1.0:.985)&&st[i].on;st[i].rt=far?(st[i].rt||0)+dt:0;st[i].reach=far&&((F.stepInfo?.v||0)>2||st[i].rt>.35);if(st[i].reach&&(F.stepInfo?.v||0)>6&&!st[i].pivot)st[i].on=st[i].reach=false}/* na postoju dopiero, gdy miednica zdążyła zejść */ // poza zasięgiem nogi: w następnej klatce krok albo zwolnienie (bez rozciągania)
   // miękki zasięg: ostatnie 4% długości nogi dochodzi wykładniczo, więc kolano nie "strzela" przy prostowaniu
   {const L=l1+l2,ds=L*.04,da=L-ds;if(d>da)d=da+ds*(1-Math.exp(-(d-da)/ds))}
   d=T.MathUtils.clamp(d,Math.abs(l1-l2)+1e-3,(l1+l2)*.999);
   const xx=(d*d+l1*l1-l2*l2)/(2*d),hh=Math.sqrt(Math.max(0,l1*l1-xx*xx));
   // kierunek kolana: z animacji (względem osi biodro-kostka z animacji) + oś przodu uda, przeniesiony najkrótszym obrotem na nową oś.
   // Liczony względem nowej osi zmieniał znak (kolano do tyłu, skok goleni o ~170°), gdy stopa odchodziła od animacji (stok, brzeg, zwrot).
   const ac=C.clone().sub(A).normalize(),pole=B.clone().sub(A);pole.addScaledVector(ac,-pole.dot(ac));
   if(bones.fw[i]){const h=bones.fw[i].clone().applyQuaternion(u.getWorldQuaternion(Q()));h.addScaledVector(ac,-h.dot(ac));pole.addScaledVector(h,l1*.2)}
   // kolano nigdy nie zgina się do tyłu: gdy poza (np. gasnące przejście z pływania) ustawia je za osią nogi, wraca przed miednicę
   {const pf=tmp.c.set(0,0,1).applyQuaternion(G.heroModel.getWorldQuaternion(Q()));pf.addScaledVector(ac,-pf.dot(ac));const L=pf.length();if(L>.15){pf.divideScalar(L);const m=pole.length(),c=m>1e-6?pole.dot(pf)/m:0,min=.25;if(c<min)pole.addScaledVector(pf,(min-c)*m+l1*.05)}}
   pole.applyQuaternion(Q().setFromUnitVectors(ac,dirAT));pole.addScaledVector(dirAT,-pole.dot(dirAT));if(pole.lengthSq()<1e-8)pole.copy(G.fwd);pole.normalize();
   // płaszczyzna kolana gładko w czasie (układ modelu): przy mocno ugiętej nodze drobna zmiana celu obracała kolano o kilkadziesiąt stopni w klatce
   {const mq=G.heroModel.getWorldQuaternion(Q()),z=st[i],loc=pole.clone().applyQuaternion(mq.clone().invert());if(z.pole&&wgt>.02)loc.lerp(z.pole,Math.exp(-dt*26)).normalize();z.pole=loc.clone();pole.copy(loc).applyQuaternion(mq);pole.addScaledVector(dirAT,-pole.dot(dirAT)).normalize()}
   const knee=A.clone().addScaledVector(dirAT,xx).addScaledVector(pole,hh);
   const q0=f.getWorldQuaternion(Q());
   aim(u,k,knee.clone().sub(A));
   aim(k,f,A.clone().addScaledVector(dirAT,d).sub(knee));
   const s=st[i],qw=q0.slerp(s.ps?s.ps.q:Q().setFromUnitVectors(nrm,s.nt).multiply(q0),wgt);
   s.qd=(s.qd||Q()).copy(qw);
   f.quaternion.copy(f.parent.getWorldQuaternion(Q()).invert().multiply(qw));
   if(s.ps)bones.sole[i].t.quaternion.slerp(qw.clone().invert().multiply(s.ps.qT),wgt);
   // przeniesienie o kilka metrów (Solar Step): jedna dziesiąta różnicy pozy gaśnie w ~30 ms (więcej wkładałoby but w nowy stok)
   {const J=[u,k,f];if(s.tp===1&&s.shown&&(s.tp=.24))s.off=J.map((o,j)=>s.shown[j].clone().multiply(o.quaternion.clone().invert()));
    if(s.tp>0&&s.off){const w=T.MathUtils.smootherstep(s.tp,0,1);J.forEach((o,j)=>o.quaternion.premultiply(Q().slerp(s.off[j],w)));s.tp=Math.max(0,s.tp-dt/.09)}else{s.tp=0;s.off=null}
    s.shown=J.map((o,j)=>(s.shown?.[j]||Q()).copy(o.quaternion))}
   f.updateWorldMatrix(true,true)});
 }}
}
