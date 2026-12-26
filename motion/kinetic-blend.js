import * as T from 'three';
// KINETIC: przejścia między stanami ruchu przez bezwładność pozy (inertialization) zamiast przenikania klipów.
// Przenikanie (fadeIn/fadeOut + wagi warstw) miało dwa błędy u źródła:
//  1. mikser miesza kwaterniony najkrótszą drogą; gdy pozy różnią się o ok. 180° (ramię biegu i zamach miecza), najkrótsza droga
//     zmienia stronę w trakcie przejścia i kość przeskakuje w jednej klatce (zmierzone 88° w starcie cięcia),
//  2. PropertyMixer nie zapisuje kości, której wynik się nie zmienił, więc poprawki nakładane po mikserze (skręt bioder, IK, straż)
//     zostawały na kości i dodawały się w następnej klatce.
// Tu nowy stan gra od razu z pełną wagą, a różnica między pozą narysowaną w poprzedniej klatce i nową pozą (liczona RAZ, z prędkością)
// wygasa do zera wielomianem 3. stopnia. Wejście gracza działa natychmiast; wygasa tylko wygląd.
// Kolejność w klatce: restore() -> mixer.update -> capture() -> strafe -> apply(dt) -> stopy/IK.
export function inertia(G,skip=/Hand(Thumb|Index|Middle|Ring|Pinky)|Toe_End|HeadTop/){
 let B=null,N=0,raw,p1,p2,x0,v0,hips=-1,have=0,t=1,dur=0,pend=0,dt1=1/60;
 const hr=new T.Vector3(),h1=new T.Vector3(),h2=new T.Vector3(),hx=new T.Vector3(),hv=new T.Vector3();
 let my=0,myv=0,y1=0,y2=0,mt=1,md=1,mhave=0;const w1=new T.Quaternion(),w2=new T.Quaternion(),wx=new T.Vector3(),wv=new T.Vector3();
 const q=new T.Quaternion(),c=new T.Quaternion(),a=new T.Vector3(),b=new T.Vector3();
 function find(){
  B=[];G.heroModel.traverse(o=>{if(o.isBone&&!skip.test(o.name))B.push(o)});N=B.length;hips=B.findIndex(o=>/Hips$/.test(o.name));
  raw=B.map(()=>new T.Quaternion());p1=B.map(()=>new T.Quaternion());p2=B.map(()=>new T.Quaternion());
  x0=B.map(()=>new T.Vector3());v0=B.map(()=>new T.Vector3());return N>0}
 // log(p*c^-1) jako wektor obrotu (krótsza droga)
 function log(p,cur,out){
  q.copy(cur).invert().premultiply(p);if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);
  const s=Math.hypot(q.x,q.y,q.z),k=s<1e-7?2:2*Math.atan2(s,q.w)/s;return out.set(q.x*k,q.y*k,q.z*k)}
 function exp(v,out){const g=v.length();if(g<1e-7)return out.set(0,0,0,1);const s=Math.sin(g/2)/g;return out.set(v.x*s,v.y*s,v.z*s,Math.cos(g/2))}
 // kość nie może "przestrzelić" celu: prędkość początkowa ograniczona do -3x0/dur..; w stronę oddalania najwyżej .6 rad drogi
 const lim=(x,v,d)=>{const l=x.length();if(l<1e-5){v.setScalar(0);return}const along=v.dot(x)/l,k=T.MathUtils.clamp(along,-3*l/d,1.2*l/d);v.copy(x).multiplyScalar(k/l)};
 return {
  get active(){return t<1},get left(){return t<1?1-t:0},
  restore(){if(!have)return;for(let i=0;i<N;i++)B[i].quaternion.copy(raw[i]);if(hips>=0)B[hips].position.copy(hr)},
  capture(){if(!B&&!find())return;for(let i=0;i<N;i++)raw[i].copy(B[i].quaternion);if(hips>=0)hr.copy(B[hips].position);have=Math.max(have,1)},
  trigger(d){pend=Math.max(pend,d)},
  reset(){t=mt=1;pend=0;mhave=0;have=Math.min(have,1)},
  // wysokość i orientacja modelu w świecie (PRZED mikserem i IK). y = lokalna wysokość docelowa; obrót modelu ustaw przed wywołaniem.
  // Start z planety obracał korzeń o ok. 57° w jednej klatce, a wejście/wyjście z wody przestawiało model o 0,55-0,75 m.
  // Duży obrót (cios w odwrocie: ciało biegło tyłem do celu) trwa dłużej niż wygaszenie pozy: 180° w ok. ćwierć sekundy, przed chwilą trafienia.
  // Barki prowadzą, bo motion/kinetic.js kieruje je na cel, a stopa podporowa obraca się w miejscu (stepInfo.pivot).
  model(dt,y){
   const m=G.heroModel,r=G.heroRoot,fresh=pend>0&&mhave>1;
   c.copy(r.quaternion).multiply(m.quaternion);
   if(fresh){md=pend;mt=0;if(G.S.clip){const l=log(w1,c,wx).length();if(l>.6)md=Math.max(md,.1+.05*l)}my=y1-y;const l=Math.abs(my);myv=T.MathUtils.clamp((y1-y2)/dt1,-3*l/md,3*l/md);if(myv*my>0)myv*=.35;
    log(w1,c,wx);log(w2,c,wv).sub(wx).multiplyScalar(-1/dt1);lim(wx,wv,md)}
   if(mt<1){mt=Math.min(1,mt+dt/md);const s=1-mt,k0=s*s*(1+2*mt),k1=s*s*mt*md;
    if(mt<1){y+=my*k0+myv*k1;a.copy(wx).multiplyScalar(k0).addScaledVector(wv,k1);c.premultiply(exp(a,q));
     m.quaternion.copy(r.quaternion).invert().multiply(c)}}
   m.position.y=y;y2=y1;y1=y;w2.copy(w1);w1.copy(c);mhave=Math.min(2,mhave+1)},
  apply(dt){
   if(!have||dt<=0)return;
   if(pend>0){if(have>1){dur=pend;t=0;
     for(let i=0;i<N;i++){c.copy(B[i].quaternion);log(p1[i],c,x0[i]);log(p2[i],c,v0[i]).sub(x0[i]).multiplyScalar(-1/dt1);lim(x0[i],v0[i],dur)}
     if(hips>=0){hx.copy(h1).sub(B[hips].position);hv.copy(h1).sub(h2).divideScalar(dt1);lim(hx,hv,dur)}}
    pend=0}
   if(t<1){t=Math.min(1,t+dt/dur);
    const s=1-t,k0=s*s*(1+2*t),k1=s*s*t*dur;
    if(t<1){for(let i=0;i<N;i++){a.copy(x0[i]).multiplyScalar(k0).addScaledVector(v0[i],k1);B[i].quaternion.premultiply(exp(a,q))}
     if(hips>=0)B[hips].position.addScaledVector(hx,k0).addScaledVector(b.copy(hv),k1)}}
   for(let i=0;i<N;i++){p2[i].copy(p1[i]);p1[i].copy(B[i].quaternion)}
   if(hips>=0){h2.copy(h1);h1.copy(B[hips].position)}
   if(have<2)have=2;else have=3;dt1=dt;
  }
 };
}
// Stan ruchu (klucz) i czas wygaszania przy zmianie. Klip z ataku ma krótki czas (reakcja), zmiany ośrodka dłuższy.
export function motionState(G,F){
 const {S,H}=G;let key='',n=0,prev='';
 const of=()=>S.clip?'c':H.punch>0?'p':!F||S.mode!=='free'?'x':F.dock?'d':F.landed?F.swim?'w':F.ja>.25?'a':'g':'f';
 const D={c:.1,'cg':.24,'ca':.18,'cf':.24,'gf':.24,'af':.24,'fg':.22,'wg':.42,'gw':.3,'fw':.3,'wf':.3,'ga':.1,'ag':.12,'wa':.2,'aw':.2};
 return {get key(){return key},
  // stan z poprzedniej klatki (dla motion/kinetic-moves.js)
  get was(){return prev||key},
  // zwraca czas wygaszania przy zmianie stanu albo 0
  step(){const k=of(),clip=S.clip,id=k==='c'?clip:null,was=key;const change=k!==key||k==='c'&&id!==n;key=k;n=id;prev=was;
   if(!was||!change)return 0;return k==='c'?D.c:D[was+k]||.2}};
}
// Klipy cięć (Slash_*) mają obroty bez toru Hips.position (retarget zgubił ruch bioder), więc stopy schodziły do 9 cm pod grunt
// i wisiały do 15 cm nad nim. Dopisuje tor bioder: niższa stopa (palce/kostka) stoi na wysokości spoczynkowej.
export function groundClips(root,clips,re=/^Slash_/){
 const B={};root.traverse(o=>{if(o.isBone)B[o.name.replace(/^mixamorig:?/,'')]=o});
 const mixer=new T.AnimationMixer(root),inv=new T.Matrix4(),v=new T.Vector3(),saved=[];
 root.traverse(o=>{if(o.isBone)saved.push([o,o.position.clone(),o.quaternion.clone()])});
 const y=n=>B[n].getWorldPosition(v).applyMatrix4(inv).y;
 // wysokości podeszwy z pozy wiązania skóry (poza spoczynkowa węzłów stoi 43 cm wyżej)
 let sk=null;root.traverse(o=>{if(!sk&&o.isSkinnedMesh)sk=o.skeleton});if(!sk)return [];
 const by=n=>v.setFromMatrixPosition(new T.Matrix4().copy(sk.boneInverses[sk.bones.indexOf(B[n])]).invert()).y;
 const rest=['ToeBase','Foot'].map(s=>(by('Left'+s)+by('Right'+s))/2);
 const low=()=>{inv.copy(root.matrixWorld).invert();return Math.min(y('LeftToeBase')-rest[0],y('RightToeBase')-rest[0],y('LeftFoot')-rest[1],y('RightFoot')-rest[1])};
 const base=B.Hips.position.clone(),done=[];
 for(const clip of clips){
  const name=clip.name;if(!re.test(name)||clip.tracks.some(t=>/Hips\.position$/.test(t.name)))continue;
  const a=mixer.clipAction(clip);a.play();mixer.setTime(.01);const n=Math.ceil(clip.duration*30),ts=[],vs=[];let raw=[];
  for(let i=0;i<=n;i++){const t=Math.min(clip.duration-1e-4,clip.duration*i/n);mixer.setTime(t);root.updateMatrixWorld(true);raw.push(low());ts.push(clip.duration*i/n)}
  // lekkie wygładzenie (bez szarpnięć przy zmianie nogi podporowej)
  for(let p=0;p<2;p++)raw=raw.map((h,i)=>((raw[i-1]??h)+2*h+(raw[i+1]??h))/4);
  // przesunięcie w górę świata zapisane w układzie rodzica bioder
  const up=v.set(0,1,0).applyQuaternion(B.Hips.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(root.getWorldQuaternion(new T.Quaternion()))).clone();
  for(const h of raw)vs.push(base.x-up.x*h,base.y-up.y*h,base.z-up.z*h);
  a.stop();mixer.uncacheAction(clip);
  clip.tracks.push(new T.VectorKeyframeTrack(B.Hips.name+'.position',ts,vs));done.push(name)}
 for(const [o,p,r] of saved){o.position.copy(p);o.quaternion.copy(r)}root.updateMatrixWorld(true);
 return done;
}
