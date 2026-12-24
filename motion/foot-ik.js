import * as T from 'three';
// KINETIC: stopy na terenie planety + blokada stopy podporowej (foot locking). Działa tylko na suchym lądzie.
// rootDrop(): PRZED mixer.update — lokalne obniżenie modelu, by podeszwy stały na terenie pod korzeniem
//   (punkt kolizji H.pos leży 1,1 j. + wygładzenie F.gy nad gruntem); game.js wpisuje je w heroModel.position.y.
// update(): PO mixer.update, przed rękami/bronią. Dla każdej nogi cel kostki = pozycja z animacji przesunięta radialnie
//   o różnicę terenu pod stopą i pod korzeniem. W fazie podparcia (gait.support z warstwy chodu) punkt postawienia stopy
//   jest zamrażany względem środka planety (kontakt wykrywany z animowanej kostki: wysokość + prędkość względem planety) (stopa nie jedzie po ziemi przy skręcie, hamowaniu, zmianie prędkości),
//   miednica schodzi do najniżej stojącej stopy, dwuczłonowe IK (udo-łydka) bez rozciągania kości,
//   podeszwa układana wg normalnej terenu (ważona podparciem). Wysokość terenu: floor(b,dir) (siatka renderowana).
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
  return {hips,L,fw}}
 function aim(b,child,dir){ // obróć kość b tak, by kierunek b->child był równy dir (świat)
  const inv=b.parent.getWorldQuaternion(Q()).invert();
  const cur=child.getWorldPosition(tmp.a).sub(b.getWorldPosition(tmp.b)).normalize().applyQuaternion(inv);
  const q=Q().setFromUnitVectors(cur,tmp.c.copy(dir).normalize().applyQuaternion(inv));
  b.quaternion.premultiply(q);b.updateWorldMatrix(true,true)}
 const scaleOf=()=>Math.max(.5,(G.hscale||4.6)*(G.S.grow||1));
 function release(){for(const s of st){s.lock=null;s.lw=0;s.on=false;s.prev=null;s.qL=null;s.twist=0;s.step=null;s.disp=null}}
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
  tmp.a.copy(H.pos).sub(ctr);if(at===b&&tmp.a.distanceTo(pos)>Math.max(hs*.7,160*(G.S.grow||1)*dt)){tmp.b.copy(tmp.a).sub(pos);for(const s of st){for(const p of [s.lock,s.prev,s.disp,s.step?.from])if(p){const h=p.length()-floor(b,tmp.c.copy(p).normalize());p.add(tmp.b);p.setLength(floor(b,tmp.c.copy(p).normalize())+h)}}}
  pos.copy(tmp.a);at=b;
  G.heroRoot.updateWorldMatrix(true,true);
  const nrm=tmp.n.copy(H.pos).sub(ctr).normalize(),G0=floor(b,nrm),base=ctr.clone().addScaledVector(nrm,G0);
  // zawrót (steering.pivot): niższa stopa staje się osią obrotu - blokada pozycji bez blokady obrotu
  const pv=active&&(F.stepInfo?.pivot||0)>.5,low=bones.L.map(([u,k,f])=>f.getWorldPosition(V()).sub(base).dot(nrm)),pf=low[0]<=low[1]?0:1;
  const info=bones.L.map(([u,k,f],i)=>{
   const P=f.getWorldPosition(V()),dir=P.clone().sub(ctr).normalize();
   const dg=floor(b,dir)-G0,hA=P.clone().sub(base).dot(nrm);
   const free=P.clone().addScaledVector(nrm,dg),rel=free.clone().sub(ctr);
   const s=st[i];
   // kontakt z animacji (niezależnie od klipu, kierunku i mieszanki): kostka nisko nad gruntem modelu
   // i stopa prawie nieruchoma względem planety (zsynchronizowany krok) -> blokada; zwolnienie: uniesienie lub rozjazd
   const v=s.prev&&dt>0?s.prev.distanceTo(rel)/dt:0;s.prev=(s.prev||V()).copy(rel);
   const body=(F.stepInfo?.v)||0;
   // krok proceduralny (obrót w miejscu, rozjazd zablokowanej stopy): łuk od punktu blokady do celu z animacji
   if(s.step){
    s.step.t+=dt/s.step.dur;const e=T.MathUtils.smootherstep(Math.min(1,s.step.t),0,1);
    const from=s.step.from.clone().add(ctr);
    const tgt=from.lerp(free,e).addScaledVector(nrm,Math.sin(Math.PI*Math.min(1,s.step.t))*.08*hs);
    if(s.step.t>=1){s.step=null;s.on=active&&hA<.18*hs;s.lock=(s.lock||V()).copy(rel);s.qL=null;s.lw=s.on?1:0}
    s.disp=(s.disp||V()).copy(tgt).sub(ctr);
    return {dir,dg,tgt,land:free,sup:0};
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
     // w biegu noga u kresu zasięgu po prostu odrywa się w zamach (krok .2 s trzymał ją prostą i kolano strzelało przy 30 Hz)
     if(body>6&&s.reach)s.on=false;
     else if(!st[1-i].step&&active){s.on=false;const fr=(s.disp||s.lock).clone();s.step={from:fr,t:0,dur:.2,tw:s.tw};s.lw=0;s.lock=null;s.qL=null;return {dir,dg,tgt:fr.clone().add(ctr),sup:0}}
     // na postoju stopa czeka na swoją kolej (druga jest w kroku), zamiast puścić blokadę i jechać po ziemi
     if(body>1&&(L.distanceTo(free)>hs*.34||s.reach))s.on=false;
    }
    s.lw=s.on?1:T.MathUtils.damp(s.lw,0,18,dt); // łagodne zwolnienie w zamachu (przy 32 kolano przeskakiwało w 3 klatkach)
    if(s.lw<.01&&!s.on){s.lock=null;s.qL=null}
    else{
     const ld=L.clone().sub(ctr).normalize(),dgL=floor(b,ld)-G0;
     if(s.pivot)s.h0=Math.min(s.h0??hA,hA);else s.h0=null;
     L.addScaledVector(nrm,-L.clone().sub(base).dot(nrm)+dgL+(s.pivot?s.h0:hA));
     tgt=free.clone().lerp(L,s.lw);
    }
   }else s.lw=0;
   // stopa nie schodzi pod teren (wyjście z wody, głębokie przyklęki): kostka co najmniej 9,5 cm nad gruntem pod nią
   {const lowest=.095*hs-tgt.clone().sub(base).dot(nrm)+(floor(b,tgt.clone().sub(ctr).normalize())-G0);if(lowest>0)tgt=tgt.clone().addScaledVector(nrm,lowest)}
   s.disp=(s.disp||V()).copy(tgt).sub(ctr);
   return {dir,dg,tgt,sup:s.lw}});
  // miednica: w dół do najniżej stojącej stopy (z limitem zasięgu)
  let want=Math.min(0,...info.map(x=>x.dg));// postój na stoku: miednica schodzi tyle, by obie stopy były w zasięgu (97% nogi); inaczej noga niżej bez końca przestępowała w miejscu
  if(active&&!((F.stepInfo?.v||0)>2))bones.L.forEach(([u,k,f],i)=>{const A=u.getWorldPosition(tmp.a),K=k.getWorldPosition(tmp.b),l=(A.distanceTo(K)+K.distanceTo(f.getWorldPosition(tmp.c)))*.97;
   const d=tmp.b.copy(info[i].land||info[i].tgt).sub(A),y=-d.dot(nrm),h2=d.lengthSq()-y*y;want=Math.min(want,Math.sqrt(Math.max(0,l*l-h2))-y)});
  want=Math.max(want,-hs*.45);
  shift=T.MathUtils.damp(shift,want,14,dt);
  const hp=bones.hips.getWorldPosition(V()).addScaledVector(nrm,shift*wgt);
  bones.hips.position.copy(bones.hips.parent.worldToLocal(hp));bones.hips.updateWorldMatrix(true,true);
  bones.L.forEach(([u,k,f],i)=>{
   const x=info[i];
   const A=u.getWorldPosition(V()),B=k.getWorldPosition(V()),C=f.getWorldPosition(V());
   const tgt=C.clone().lerp(x.tgt,wgt);
   const l1=A.distanceTo(B),l2=B.distanceTo(C);
   const AT=tgt.clone().sub(A);let d=AT.length();const dirAT=AT.clone().divideScalar(d||1);
   st[i].reach=d>(l1+l2)*.985&&st[i].on; // poza zasięgiem nogi: w następnej klatce krok albo zwolnienie (bez rozciągania)
   // miękki zasięg: ostatnie 4% długości nogi dochodzi wykładniczo, więc kolano nie "strzela" przy prostowaniu
   {const L=l1+l2,ds=L*.04,da=L-ds;if(d>da)d=da+ds*(1-Math.exp(-(d-da)/ds))}
   d=T.MathUtils.clamp(d,Math.abs(l1-l2)+1e-3,(l1+l2)*.999);
   const xx=(d*d+l1*l1-l2*l2)/(2*d),hh=Math.sqrt(Math.max(0,l1*l1-xx*xx));
   // kierunek kolana: z animacji (względem osi biodro-kostka z animacji) + oś przodu uda, przeniesiony najkrótszym obrotem na nową oś.
   // Liczony względem nowej osi zmieniał znak (kolano do tyłu, skok goleni o ~170°), gdy stopa odchodziła od animacji (stok, brzeg, zwrot).
   const ac=C.clone().sub(A).normalize(),pole=B.clone().sub(A);pole.addScaledVector(ac,-pole.dot(ac));
   if(bones.fw[i]){const h=bones.fw[i].clone().applyQuaternion(u.getWorldQuaternion(Q()));h.addScaledVector(ac,-h.dot(ac));pole.addScaledVector(h,l1*.2)}
   pole.applyQuaternion(Q().setFromUnitVectors(ac,dirAT));pole.addScaledVector(dirAT,-pole.dot(dirAT));if(pole.lengthSq()<1e-8)pole.copy(G.fwd);pole.normalize();
   const knee=A.clone().addScaledVector(dirAT,xx).addScaledVector(pole,hh);
   const q0=f.getWorldQuaternion(Q());
   aim(u,k,knee.clone().sub(A));
   aim(k,f,A.clone().addScaledVector(dirAT,d).sub(knee));
   // podeszwa: normalna terenu pod stopą; w zamachu stopa w większości zachowuje pozę klipu
   const e=hs*.4,tA=V().crossVectors(nrm,G.fwd).normalize(),tB=V().crossVectors(tA,nrm).normalize();
   const hgt=o=>{const dd=x.dir.clone().addScaledVector(o,e/b.R).normalize();return dd.multiplyScalar(floor(b,dd))};
   const pa=hgt(tA),pb=hgt(tA.clone().negate()),pc=hgt(tB),pd=hgt(tB.clone().negate());
   const nt=V().crossVectors(pa.sub(pb),pc.sub(pd)).normalize();if(nt.dot(nrm)<0)nt.negate();
   const qa=Q().setFromUnitVectors(nrm,nt);
   const qi=Q().slerp(qa,Math.min(1,(.4+.6*x.sup)*wgt));
   const qw=qi.multiply(q0),s=st[i];
   // zablokowana stopa trzyma też obrót (nie obraca się z biodrami przy skręcie w miejscu)
   if(s.lock&&s.lw>0&&!s.pivot){if(!s.qL)s.qL=qw.clone();
    // blokada trzyma tylko kierunek stopy (obrót wokół pionu); przetoczenie pięta-palce zostaje z klipu, więc stopa odrywa się bez skoku
    const e=s.qL.clone().multiply(qw.clone().invert()),along=e.x*nrm.x+e.y*nrm.y+e.z*nrm.z,tw=Q().set(nrm.x*along,nrm.y*along,nrm.z*along,e.w).normalize();
    if(tw.w<0)tw.set(-tw.x,-tw.y,-tw.z,-tw.w);s.twist=2*Math.acos(Math.min(1,tw.w));s.tw=Q().slerp(tw,s.lw*wgt);qw.premultiply(s.tw)}
   // krok: skręt trzymany przez blokadę schodzi do zera w trakcie kroku (dawniej stopa obracała się o ten kąt w jednej klatce)
   else{s.twist=0;if(s.step?.tw)qw.premultiply(Q().slerp(s.step.tw,1-T.MathUtils.smootherstep(Math.min(1,s.step.t),0,1)));if(s.pivot)s.qL=null}
   s.qd=(s.qd||Q()).copy(qw);
   f.quaternion.copy(f.parent.getWorldQuaternion(Q()).invert().multiply(qw));
   f.updateWorldMatrix(true,true)});
 }}
}
