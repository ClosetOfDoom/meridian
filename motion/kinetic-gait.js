import * as T from 'three';
// KINETIC: klipy chodu/biegu bohatera i ich kalibracja z danych (bez stałych "na oko").
// Walk  = Walking (meridian_atk.glb) z torem Hips.position (bez niego biodra stoją w pozie wiązania i stopy wchodzą 10 cm w teren).
// Run   = Running.
// Sprint= Running po "stride warping": większy zakres ruchu ud w płaszczyźnie strzałkowej (dane klipu, nie rotacja w locie).
// Kalibracja: próbkuje klip w przestrzeni modelu, wyznacza dla każdej stopy fazę postawienia (touchdown) i oderwania,
// prędkość podłoża (stopa podporowa porusza się do tyłu z prędkością biegu) i długość cyklu w metrach modelu.
// Faza 0 każdego klipu = postawienie LEWEJ stopy, więc mieszanie Walk/Run/Sprint nie miesza sprzecznych faz nóg.
const keep=t=>(t.name.endsWith('.quaternion')||/Hips\.position$/.test(t.name))&&!/Hand|Finger|Thumb|Index|Middle|Ring|Pinky/.test(t.name);
export function buildGait(acts,clips){
 const wc=acts.Walking?.getClip(),rc=acts.Running?.getClip();
 if(wc)clips.Walk=new T.AnimationClip('MS_Walk',wc.duration,wc.tracks.filter(keep).map(t=>t.clone()));
 if(rc){
  clips.Run=new T.AnimationClip('MS_Run',rc.duration,rc.tracks.filter(keep).map(t=>t.clone()));
  clips.Sprint=warpStride(clips.Run,'MS_Sprint',1.3,.035);
 }
 return clips;
}
// Wzmacnia odchylenie obrotu ud od średniej klipu (wykładnik k) i lekko obniża biodra (drop, m) -> dłuższy krok.
export function warpStride(clip,name,k,drop){
 const out=clip.clone();out.name=name;
 const q=new T.Quaternion(),avg=new T.Quaternion(),inv=new T.Quaternion(),d=new T.Quaternion(),I=new T.Quaternion();
 for(const t of out.tracks){
  if(/(Left|Right)UpLeg\.quaternion$/.test(t.name)){
   const v=t.values,n=v.length/4;let x=0,y=0,z=0,w=0;
   for(let i=0;i<n;i++){q.fromArray(v,i*4);if(i&&q.dot(avg.set(x,y,z,w))<0)q.set(-q.x,-q.y,-q.z,-q.w);x+=q.x;y+=q.y;z+=q.z;w+=q.w}
   avg.set(x,y,z,w).normalize();inv.copy(avg).invert();
   for(let i=0;i<n;i++){
    q.fromArray(v,i*4);d.multiplyQuaternions(inv,q);if(d.w<0)d.set(-d.x,-d.y,-d.z,-d.w);
    // d^k przez oś-kąt
    const ang=2*Math.acos(Math.min(1,d.w)),s=Math.sqrt(Math.max(1e-12,1-d.w*d.w));
    if(ang>1e-5){const a=ang*k;d.set(d.x/s*Math.sin(a/2),d.y/s*Math.sin(a/2),d.z/s*Math.sin(a/2),Math.cos(a/2))}else d.copy(I);
    q.multiplyQuaternions(avg,d).toArray(v,i*4);
   }
  }else if(/Hips\.position$/.test(t.name)){const v=t.values;for(let i=1;i<v.length;i+=3)v[i]-=drop}
 }
 return out;
}
// root = korzeń miksera (scena glTF bohatera), B = kości po nazwie bez prefiksu mixamorig.
export function calibrate(root,clips,B,names=['Walk','Run','Sprint']){
 const mixer=new T.AnimationMixer(root),inv=new T.Matrix4(),A=new T.Vector3(),C=new T.Vector3(),cal={};
 const saved=[];root.traverse(o=>{if(o.isBone)saved.push([o,o.position.clone(),o.quaternion.clone()])});
 for(const name of names){
  const clip=clips[name];if(!clip)continue;
  const act=mixer.clipAction(clip);act.play();act.setEffectiveWeight(1);
  const N=120,d=clip.duration,s={L:[],R:[]};
  for(let i=0;i<N;i++){
   mixer.setTime(d*i/N);root.updateMatrixWorld(true);inv.copy(root.matrixWorld).invert();
   for(const side of ['L','R']){const p=side==='L'?'Left':'Right';
    B[p+'Foot'].getWorldPosition(A);B[p+'ToeBase'].getWorldPosition(C);s[side].push(A.add(C).multiplyScalar(.5).applyMatrix4(inv).clone())}
  }
  act.stop();mixer.uncacheAction(clip);
  const feet={};
  for(const side of ['L','R']){
   const P=s[side],ys=P.map(p=>p.y),mn=Math.min(...ys),mx=Math.max(...ys),th=mn+Math.max(.012,(mx-mn)*.06);
   const st=ys.map(y=>y<th);
   // najdłuższy ciągły (cyklicznie) odcinek podparcia
   let best=[0,0];for(let i=0;i<N;i++){if(!st[i]||st[(i+N-1)%N])continue;let j=0;while(j<N&&st[(i+j)%N])j++;if(j>best[1])best=[i,j]}
   const [td,len]=best,lo=(td+len)%N;
   const travel=P[td].z-P[(td+len-1)%N].z,time=(len-1)/N*d;
   feet[side]={td:td/N,len:len/N,v:time>0?travel/time:0,ground:mn,x:P.reduce((a,p)=>a+p.x,0)/N};
  }
  const v=(feet.L.v+feet.R.v)/2;
  cal[name]={dur:d,offset:feet.L.td,right:((feet.R.td-feet.L.td)%1+1)%1,stance:(feet.L.len+feet.R.len)/2,speed:v,stride:v*d,ground:(feet.L.ground+feet.R.ground)/2,width:feet.L.x-feet.R.x};
 }
 for(const [o,p,q] of saved){o.position.copy(p);o.quaternion.copy(q)}
 root.updateMatrixWorld(true);
 return cal;
}
