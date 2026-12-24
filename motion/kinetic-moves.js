import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
// MOTION2: przejścia bohatera jako różnice pozy z Blendera (tools/assets/forge_motion.py -> motion/hero-transitions.glb, klipy MT_*).
// Różnica (poza klipu względem jego klatki 0) nakłada się na bieżący chód/bieg/postój, więc przejście NIGDY nie zatrzymuje sterowania
// ani fazy kroku. Na ziemi kostki zostają na miejscu (IK po zmianie bioder), dzięki czemu obniżenie środka masy ugina kolana.
// Kolejność: po inertia.apply, przed zwężeniem nóg i foot-ik. Kości przywraca inertia.restore() przed następnym mikserem.
const NAMES=['Hips','Spine','Spine1','Spine2','Neck','Head','LeftArm','RightArm','LeftForeArm','RightForeArm'],NB=NAMES.length;
export async function loadMoves(url=new URL('hero-transitions.glb',import.meta.url).href){
 const g=await new GLTFLoader().loadAsync(url),out={},q=new T.Quaternion(),r=new T.Quaternion();
 for(const c of g.animations){
  const n=Math.max(...c.tracks.map(t=>t.times.length)),d=c.duration,m={d,n,q:new Float32Array(n*NB*4),p:new Float32Array(n*3)};
  for(let b=0;b<NB;b++){const t=c.tracks.find(t=>new RegExp('^(mixamorig:?)?'+NAMES[b]+'\\.quaternion$').test(t.name));if(!t)throw Error('MT: brak toru '+NAMES[b]+' w '+c.name);
   const f=t.createInterpolant();r.fromArray(t.values,0).invert();
   for(let i=0;i<n;i++){q.fromArray(f.evaluate(d*i/(n-1))).premultiply(r);if(q.w<0)q.set(-q.x,-q.y,-q.z,-q.w);q.normalize().toArray(m.q,(i*NB+b)*4)}}
  const t=c.tracks.find(t=>/Hips\.position$/.test(t.name));
  if(t){const f=t.createInterpolant(),x=t.values[0],y=t.values[1],z=t.values[2];for(let i=0;i<n;i++){const v=f.evaluate(d*i/(n-1));m.p[i*3]=v[0]-x;m.p[i*3+1]=v[1]-y;m.p[i*3+2]=v[2]-z}}
  out[c.name.replace('MT_','')]=m}
 return out;
}
export function moves(G,F,clips){
 const {S,H,keys}=G,{clamp,damp,smoothstep}=T.MathUtils;
 let B=null,legs=null,fw=null;
 // 4 gniazda: nowe przejście zastępuje poprzednie (stare gaśnie w .1 s) + dwie pętle: postój i pochylenie sprintu
 const slots=[0,1,2,3].map(()=>({m:null,name:'',t:0,w:0,rate:1,out:0,k:1})),loop={Idle:{t:0,w:0},Stance:{t:0,w:0},Lean:{t:0,w:0}};
 const dq=new Float64Array(NB*4),dp=new T.Vector3(),q=new T.Quaternion(),q2=new T.Quaternion(),pq=new T.Quaternion(),v=new T.Vector3();
 const st={key:'',pivot:0,v:0,moving:false,err:0,wpn:F.W.wpn,step:F.style?.st?.count?.step||0,clip:null,ct:0,cd:0,guard:0,fall:0,still:0,roll:0,rollD:0,rt:0},log=[];
 const A=[new T.Vector3(),new T.Vector3()],AQ=[new T.Quaternion(),new T.Quaternion()];
 function find(){const b={};G.heroModel.traverse(o=>{if(o.isBone)b[o.name.replace(/^mixamorig:?/,'')]=o});B=NAMES.map(n=>b[n]);
  legs=['Left','Right'].map(s=>[b[s+'UpLeg'],b[s+'Leg'],b[s+'Foot']]);let sk=null;G.heroModel.traverse(o=>{if(!sk&&o.isSkinnedMesh)sk=o.skeleton});
  fw=legs.map(([u])=>new T.Vector3(0,0,1).transformDirection(sk.boneInverses[sk.bones.indexOf(u)]));if(B.some(x=>!x)||legs.flat().some(x=>!x))throw Error('MT: brak kości')}
 function play(name,w=1,rate=1){
  const m=clips[name];if(!m||w<=.02)return;
  for(const s of slots)if(s.m&&!s.out)s.out=1;
  const s=slots.find(s=>!s.m)||slots.reduce((a,b)=>a.k<b.k?a:b);
  s.m=m;s.name=name;s.t=0;s.w=w;s.rate=rate;s.out=0;s.k=1;log.push(name);if(log.length>32)log.shift()}
 const cut=n=>{for(const s of slots)if(s.m&&(!n||n.test(s.name)))s.out=1};
 // lokalny kierunek zrywu wg tych samych klawiszy co Solar Step (motion/style.js)
 function dash(){const s=(keys.KeyD?1:0)-(keys.KeyA?1:0),f=(keys.KeyW?1:0)-(keys.KeyS?1:0);
  if(!F.landed&&s){st.roll=.46;st.rollD=s}
  const yaw=F.landed&&!F.stepInfo?.armed?F.myaw||0:0,x=-s,z=f||(s?0:-1),c=Math.cos(yaw),n=Math.sin(yaw),lx=x*c-z*n,lz=x*n+z*c;
  play(Math.abs(lx)>Math.abs(lz)?lx>0?'DashL':'DashR':lz>0?'DashF':'DashB')}
 // wykrywanie przejść ze stanu gry; key/was: motionState (g ziemia, a skok, f lot, w woda, c klip ataku)
 function detect(dt,key,was){
  const a=F.stepInfo||{},W=F.W,ground=key==='g',spd=a.v||0,moving=ground&&spd>1&&!F.glide;
  if(ground)st.roll=0;
  if(key!==was){
   if(key==='g'&&(was==='f'||was==='a')){
    const imp=was==='f'?F.impact||0:st.fall,k=clamp(imp/230,.16,1);F.landK=k;play('Land',k*(moving?.6:1),T.MathUtils.lerp(1.6,.95,k))}
   else if(key==='g'&&was==='w')play('Water',moving?.85:1);
   else if(key==='f'&&(was==='g'||was==='a'))play('Launch');
   else if(was==='c'&&st.clip&&/^Sun_(?!Focus)/.test(st.clip)&&st.ct<st.cd-.12&&(ground||key==='f'))play('Recover',.9)}
  st.fall=key==='a'?Math.max(0,-F.jv):0;
  st.clip=S.clip?.n||null;if(S.clip){st.ct=S.clip.t;st.cd=S.clip.d}
  const n=F.style?.st?.count?.step||0;if(n!==st.step){if(n>st.step)dash();st.step=n}
  if(W.wpn!==st.wpn){st.wpn=W.wpn;if(!S.clip)play('Swap')}
  if(ground&&!a.armed){
   const err=Math.abs(a.err||0);
   // zawrót: stopa wbita (pivot), prędkość spada do 0 w tej samej klatce, więc wykrywa go zbocze pivot, nie ruch
   if(a.pivot>.99&&!(st.pivot>.99))play('Turn180'+(a.err>0?'L':'R'),clamp(st.v/32,.45,1));
   else if(moving&&err>.95&&err<=1.95&&st.err<.6&&st.v>6)play('Turn90'+(a.err>0?'L':'R'),clamp(st.v/38,.35,1));
   else if(moving&&!st.moving&&st.v<3&&was==='g'&&!slots.some(s=>s.m&&/Turn180|Dash/.test(s.name)))play('Start',clamp((keys.ShiftLeft||keys.ShiftRight?50:keys.ControlLeft?17:32)/42,.4,1));
   else if(!moving&&st.moving&&F.glide&&st.v>12){cut(/Start|Turn|Dash/);play('Stop',clamp(st.v/46,.25,1),st.v>40?1:1.2)}
   if(moving&&!st.moving)cut(/Stop|Relax/);
   st.err=moving?err:0;st.pivot=a.pivot||0
  }else st.err=st.pivot=0;
  if(ground&&st.guard>0&&!(W.guard>0)&&!S.clip&&!moving&&W.wpn===0&&!S.aim)play('Relax');
  st.guard=W.guard>0&&!(W.swing>0)?W.guard:0;
  // prędkość sprzed zatrzymania (F.glide zeruje stepInfo.v)
  if(moving||!F.glide)st.v=ground?moving?damp(st.v,spd,18,dt):0:st.v;
  st.moving=moving;
  const calm=ground&&!moving&&!F.glide&&!a.armed&&!a.turning&&!F.jcOn&&!(F.windup>0)&&!(W.guard>0);st.still=calm?st.still+dt:0;
  loop.Idle.w=damp(loop.Idle.w,st.still>.7?1:0,st.still>.7?1.6:9,dt);if(loop.Idle.w<.004&&st.still<=.7){loop.Idle.w=0;loop.Idle.t=0}
  loop.Stance.w=damp(loop.Stance.w,calm?1:0,calm?5:12,dt);
  loop.Lean.w=damp(loop.Lean.w,moving&&!a.armed?smoothstep(spd/Math.pow(S.grow||1,.6),36,50):0,7,dt);
 }
 function add(m,t,w){
  const x=clamp(t/m.d,0,1)*(m.n-1),i=Math.min(m.n-2,Math.floor(x)),f=x-i,a=i*NB*4;
  for(let b=0;b<NB;b++){const o=a+b*4;q.fromArray(m.q,o);q2.fromArray(m.q,o+NB*4);q.slerp(q2,f);q2.set(0,0,0,1).slerp(q,Math.min(1,w));
   q.fromArray(dq,b*4).multiply(q2).toArray(dq,b*4)}
  const p=m.p,j=i*3;dp.x+=(p[j]+(p[j+3]-p[j])*f)*w;dp.y+=(p[j+1]+(p[j+4]-p[j+1])*f)*w;dp.z+=(p[j+2]+(p[j+5]-p[j+2])*f)*w}
 function turnTo(b,child,dir){ // obrót kości tak, by b->child wskazywało dir (świat)
  b.parent.getWorldQuaternion(pq).invert();b.getWorldPosition(v);const c=child.getWorldPosition(_c).sub(v).normalize().applyQuaternion(pq);
  b.quaternion.premultiply(q.setFromUnitVectors(c,_d.copy(dir).normalize().applyQuaternion(pq)));b.updateWorldMatrix(false,true)}
 const _c=new T.Vector3(),_d=new T.Vector3(),P=new T.Vector3(),K=new T.Vector3(),C=new T.Vector3(),dr=new T.Vector3(),pole=new T.Vector3(),ac=new T.Vector3(),kn=new T.Vector3();
 function solve(i){
  const [u,k,f]=legs[i],tg=A[i];u.getWorldPosition(P);k.getWorldPosition(K);f.getWorldPosition(C);
  const l1=P.distanceTo(K),l2=K.distanceTo(C);dr.copy(tg).sub(P);const d=clamp(dr.length(),Math.abs(l1-l2)+1e-3,(l1+l2)*.999);dr.normalize();
  ac.copy(C).sub(P).normalize();pole.copy(K).sub(P);pole.addScaledVector(ac,-pole.dot(ac));
  _c.copy(fw[i]).applyQuaternion(u.getWorldQuaternion(q));_c.addScaledVector(ac,-_c.dot(ac));pole.addScaledVector(_c,l1*.2).applyQuaternion(q.setFromUnitVectors(ac,dr));
  pole.addScaledVector(dr,-pole.dot(dr)).normalize();
  const x=(d*d+l1*l1-l2*l2)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x));kn.copy(P).addScaledVector(dr,x).addScaledVector(pole,h);
  turnTo(u,k,C.copy(kn).sub(P));turnTo(k,f,C.copy(P).addScaledVector(dr,d).sub(kn));
  f.quaternion.copy(f.parent.getWorldQuaternion(pq).invert()).multiply(AQ[i]);f.updateWorldMatrix(false,true)}
 return {play,cut,log,st,slots,loop,
  get busy(){return slots.some(s=>s.m)},
  // obrót beczki w uniku bocznym w locie (rad); game.js dodaje go do przechyłu modelu
  roll(dt){if(st.roll<=0)return 0;st.roll=Math.max(0,st.roll-dt);const u=1-st.roll/.46;return st.rollD*2*Math.PI*T.MathUtils.smootherstep(u,0,1)},
  // beczka wokół środka masy (1 m nad stopami), nie wokół stóp: bohater nie wypada z kadru
  pivot(a){const m=G.heroModel;m.position.x=m.position.z=0;if(a)m.position.add(v.set(Math.sin(a),Math.cos(a)-1,0).applyQuaternion(m.quaternion))},
  reset(){for(const s of slots)s.m=null;loop.Idle.w=loop.Stance.w=loop.Lean.w=0;st.roll=0;st.still=0},
  update(dt,key,was,feet){
   if(!B)find();detect(dt,key,was);
   for(let i=0;i<NB*4;i++)dq[i]=i%4===3?1:0;dp.set(0,0,0);let any=false;
   for(const s of slots){if(!s.m)continue;s.t+=dt*s.rate;if(s.out)s.k=Math.max(0,s.k-dt/.12);
    if(s.t>=s.m.d||s.k<=0){s.m=null;continue}add(s.m,s.t,s.w*s.k*s.k*(3-2*s.k));any=true}
   for(const n in loop){const l=loop[n],m=clips[n];if(!m||l.w<=.004)continue;l.t+=dt;if(n==='Idle')l.t%=m.d;add(m,n==='Idle'?l.t:m.d,l.w);any=true}
   if(!any)return;
   if(feet){G.heroModel.updateWorldMatrix(true,true);legs.forEach(([,,f],i)=>{f.getWorldPosition(A[i]);f.getWorldQuaternion(AQ[i])})}
   for(let b=0;b<NB;b++)B[b].quaternion.multiply(q.fromArray(dq,b*4));B[0].position.add(dp);
   if(feet){G.heroModel.updateWorldMatrix(true,true);solve(0);solve(1)}
  }};
}
