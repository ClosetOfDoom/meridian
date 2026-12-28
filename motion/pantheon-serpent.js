// PANTHEON: wężowy rig Lewiatana (26 kości Spine00..Spine25, hierarchia od ogona; Spine19 = czaszka,
// 20..25 to sztywna głowa z żuchwą deformowaną w shaderze, patrz pantheon-skin.js).
// Ciało nie obraca się jak sztywny obiekt: każdy staw leży na historii ścieżki głowy w stałej
// odległości łuku za nią. Na ścieżkę nakłada się fala krzywizny biegnąca od głowy do ogona,
// a odpowiedź stawów jest opóźniana tym mocniej, im bliżej ogona. Długości segmentów są dokładne
// (rzut na sferę o promieniu segmentu), zgięcie między segmentami ograniczone, ramki orientacji
// z transportu równoległego od karku do ogona (bez przewrotek na pionowych łukach).
export function serpentRig(T,b,frame){
 const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),X=V(1,0,0);
 const up=frame.up.clone(),side=frame.side.clone(),g=b.g;
 const bone=Array.from({length:26},(_,i)=>g.getObjectByName('Spine'+String(i).padStart(2,'0')));
 if(bone.some(x=>!x))return null;
 b.mx?.stopAllAction();g.quaternion.identity();g.scale.setScalar(b.L);g.updateMatrixWorld(true);
 const rest=bone.map(x=>x.getWorldPosition(V())),rot=bone.map(x=>x.getWorldQuaternion(Q()));
 const N=19,ds=rest.slice(0,N).map((v,i)=>v.distanceTo(rest[i+1]));
 const behind=new Float64Array(N+1);for(let i=N-1;i>=0;i--)behind[i]=behind[i+1]+ds[i];
 const total=behind[0];
 const M=new T.Matrix4(),z=V(),x=V(),y=V(),zero=V();
 function basis(t,ref,q){
  y.copy(t).normalize();z.crossVectors(ref,y);
  if(z.lengthSq()<1e-8)z.crossVectors(side,y);
  z.normalize();x.crossVectors(y,z);
  return q.setFromRotationMatrix(M.makeBasis(x,y,z))
 }
 const offset=ds.map((_,i)=>basis(rest[i+1].clone().sub(rest[i]),X,Q()).invert().multiply(rot[i]));
 // --- historia ścieżki głowy: punkty chronologicznie, z narastającą długością łuku ---
 const hist=[],arcs=[],tA=V(),tB=V();
 function push(p){
  const n=hist.length;
  if(n&&hist[n-1].distanceToSquared(p)<9)return;
  arcs.push(n?arcs[n-1]+hist[n-1].distanceTo(p):0);hist.push(p.clone());
  while(hist.length>3&&arcs[arcs.length-1]-arcs[1]>total+600){hist.shift();arcs.shift()}
  if(hist.length>4000){hist.shift();arcs.shift()}
 }
 function seed(points){hist.length=arcs.length=0;for(const p of points)push(p)}

 // punkt historii u jednostek łuku za aktualną głową (głowa = b.pos, także gdy jeszcze nie zapisana)
 function sample(u,outP,outT){
  const n=hist.length,last=hist[n-1],headArc=arcs[n-1]+last.distanceTo(b.pos);
  const a=headArc-u;
  if(a>=arcs[n-1]){
   const L=headArc-arcs[n-1];
   if(L<1e-6){outP.copy(b.pos);outT.subVectors(b.pos,n>1?hist[n-2]:last);if(outT.lengthSq()<1e-9)outT.copy(frame.out);return outT.normalize()}
   outP.lerpVectors(last,b.pos,(a-arcs[n-1])/L);return outT.subVectors(b.pos,last).normalize();
  }
  if(a<=arcs[0]||n<2){
   outT.subVectors(hist[Math.min(1,n-1)],hist[0]);if(outT.lengthSq()<1e-9)outT.copy(frame.out);outT.normalize();
   return outP.copy(hist[0]).addScaledVector(outT,a-arcs[0]),outT;
  }
  let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(arcs[m]<=a)lo=m;else hi=m}
  const k=(a-arcs[lo])/Math.max(1e-6,arcs[hi]-arcs[lo]);
  outP.lerpVectors(hist[lo],hist[hi],k);
  // styczna wygładzona po sąsiednich punktach
  tA.copy(hist[Math.max(0,lo-1)]);tB.copy(hist[Math.min(n-1,hi+1)]);
  return outT.subVectors(tB,tA).normalize();
 }
 const pos=bone.map(()=>V()),want=bone.map(()=>V()),world=bone.map(Q),filtered=bone.map(Q);
 const c=V(),t=V(),lat=V(),ver=V(),dir=V(),prev=V(),tmp=Q(),turn=Q(),headRot=Q(),look=Q(),roll=Q();
 const restAxis=rest[N].clone().sub(rest[N-1]).normalize(),neck=V(),normal=V(),oldDir=V(),last=V(),ref=V(),headF=V();
 // czaszka jest wymodelowana ze zwieszonym pyskiem (oś szczęk ok. 45° poniżej +Z): uniesienie kieruje paszczę na cel
 const lift=Q().setFromAxisAngle(X,-.72);
 let clock=0,first=true,ready=false,bank=0;
 // impulsy: zaburzenie krzywizny biegnące od głowy do ogona (trafienie, kłapnięcie, odrzut); pula 5 slotów
 const kicks=Array.from({length:5},()=>({d:V(),a:0,t:9,u:0})),KV=2300,KW=260;let kickN=0;
 function kick(dirW,amp,u0=0){const k=kicks[kickN++%kicks.length];k.d.copy(dirW).normalize();k.a=amp;k.t=0;k.u=u0}
 // odległość (po ciele, od głowy) stawu najbliższego punktowi świata: tam zaczyna się fala ciosu
 function gdzie(p){let b=0,bd=1e18;for(let i=0;i<=N;i++){const d=pos[i].distanceToSquared(p);if(d<bd){bd=d;b=i}}return behind[b]}
 function reset(){first=true;ready=false;for(const k of kicks)k.t=9}
 // opts: wave (amplituda fali bocznej w jednostkach świata), heave (pionowa), speed (rad/s fazy),
 // look (kierunek głowy), bank (przechył głowy, rad), stiff (0..1 tłumi falę przy karku),
 // drag (0..1 opóźnienie ogona), maxBend (rad między segmentami), coil (0..1 skręt w S przed atakiem)
 function pose(dt,o){
  clock+=dt*(o.speed??2.4);
  const amp=o.wave??0,heave=o.heave??0,drag=o.drag??1,maxBend=o.maxBend??.62,coil=o.coil??0;
  pos[N].copy(b.pos);
  prev.copy(o.look).negate();
  for(const k of kicks)k.t+=dt;
  for(let i=N-1;i>=0;i--){
   const u=behind[i],f=u/total;
   sample(u,c,t);
   lat.crossVectors(t,up);if(lat.lengthSq()<.04)lat.copy(side);lat.normalize();ver.crossVectors(lat,t).normalize();
   // fala biegnie od głowy do ogona: faza k*u - w*t; amplituda rośnie ku ogonowi, kark sztywniejszy
   const env=(o.stiff??.5)*(1-Math.min(1,u/(.22*total)))+(1-(o.stiff??.5));
   const ph=u*.0048-clock;
   const A=amp*(.28+.72*f)*env;
   c.addScaledVector(lat,A*Math.sin(ph)+coil*.12*total*Math.sin(f*Math.PI*2.1)*(1-f*.5)).addScaledVector(ver,heave*(.3+.7*f)*Math.sin(.5*ph+1.3));
   for(const k of kicks)if(k.t<1.8){const q=(Math.abs(u-k.u)-KV*k.t)/KW,e=Math.exp(-q*q)*Math.exp(-k.t*.9)*(.45+.9*f);if(e>.004)c.addScaledVector(k.d,k.a*e)}
   if(first||!ready)want[i].copy(c);
   else want[i].lerp(c,1-Math.exp(-dt*(34-26*f*drag)));
   dir.subVectors(want[i],pos[i+1]);
   if(dir.lengthSq()<1e-9)dir.copy(t).negate();
   dir.normalize();
   // bicz: odcinki ogona przejmują kierunek uderzenia (abyss.js, stan lash), długości i kontakt liczą się z tych samych kości
   const wk=o.whip&&i<o.whip.n?o.whip.k:0;if(wk>0)dir.lerp(o.whip.dir(i,neck),wk).normalize();
   const ang=dir.angleTo(prev),lim=i===N-1?.9:maxBend+wk*.6;
   if(ang>lim)dir.applyQuaternion(turn.identity().slerp(tmp.setFromUnitVectors(dir,prev),1-lim/ang));
   prev.copy(dir);
   pos[i].copy(pos[i+1]).addScaledVector(dir,ds[i]);
  }
  ready=true;
  // głowa: kierunek patrzenia + przechył w zakręcie
  headF.copy(o.look).normalize();
  bank=T.MathUtils.damp(bank,o.bank??0,4,dt);
  look.setFromRotationMatrix(M.lookAt(headF,zero,up)).multiply(lift);
  look.premultiply(roll.setFromAxisAngle(headF,bank));
  if(first)headRot.copy(look);else headRot.slerp(look,1-Math.exp(-dt*(o.headRate??7)));
  // transport równoległy od karku do ogona
  for(let i=N-1;i>=0;i--){
   dir.subVectors(pos[i+1],pos[i]).normalize();
   if(i===N-1){
    neck.copy(restAxis).applyQuaternion(headRot);
    normal.copy(X).applyQuaternion(headRot).applyQuaternion(tmp.setFromUnitVectors(neck,dir));
   }else normal.applyQuaternion(tmp.setFromUnitVectors(oldDir,dir));
   normal.addScaledVector(dir,-normal.dot(dir)).normalize();oldDir.copy(dir);
   basis(dir,normal,world[i]).multiply(offset[i]);
  }
  world[N].copy(headRot).multiply(rot[N]);
  for(let i=N-1;i>=N-3;i--){
   const w=[.64,.30,.09][N-1-i];
   world[i].slerp(tmp.copy(headRot).multiply(rot[i]),w)
  }
  // ogranicznik prędkości kątowej (8 rad/s) chroni przed skokami ramek
  for(let i=0;i<=N;i++){if(first)filtered[i].copy(world[i]);else filtered[i].rotateTowards(world[i],dt*(i===N?6:o.whip&&i<=o.whip.n?26:8));world[i].copy(filtered[i])}
  first=false;g.position.copy(b.pos);
  bone[0].parent.getWorldQuaternion(tmp).invert();
  for(let i=0;i<=N;i++){bone[i].quaternion.copy(tmp).multiply(world[i]);tmp.copy(world[i]).invert()}
  g.updateMatrixWorld(true);
  g.position.add(last.subVectors(b.pos,bone[N].getWorldPosition(ref)));
  g.updateMatrixWorld(true);
 }
 // głowa wycofuje się dokładnie po własnej ścieżce o d jednostek (cofnięcie po ataku)
 const rP=V(),rT=V();
 function retract(d){
  if(hist.length<3||d<=0)return;
  sample(d,rP,rT);
  const n=hist.length,a=arcs[n-1]+hist[n-1].distanceTo(b.pos)-d;
  while(hist.length>2&&arcs[arcs.length-1]>=a){hist.pop();arcs.pop()}
  b.pos.copy(rP);
 }
 const jp=V(),hq=Q(),unrot=rot[N].clone().invert(),unlift=lift.clone().invert();
 // rzeczywista (nie docelowa) oś i góra głowy w tej klatce
 const headFrame=(f,u)=>{hq.copy(world[N]).multiply(unrot).multiply(unlift);f.set(0,0,1).applyQuaternion(hq);u.set(0,1,0).applyQuaternion(hq)};
 return {headFrame,behind,gdzie,at:pos,seed,push,pose,sample,retract,kick,reset,total,bone,N,
  joint:(i,out=jp)=>bone[i].getWorldPosition(out),
  headDir:()=>headF};
}
