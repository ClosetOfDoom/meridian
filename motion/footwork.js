import * as T from 'three';
const tau=2*Math.PI,wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),sat=T.MathUtils.clamp;
// KINETIC: prędkość pożądana (z wejścia) != prędkość faktyczna: krótkie przyspieszenie (~0,18 s do pełnej) i hamowanie
// (~0,15 s), po puszczeniu klawiszy bohater dobiega po F.glide (haczyk w free.js walk()). Kierunek twarzy (F.myaw, względem
// kierunku kamery F.hd) obraca się z ograniczoną prędkością; na postoju twarz trzyma kierunek w świecie, a po przekroczeniu
// ~75° od kamery bohater obraca się w miejscu (stopy przestawia foot-ik).
const YAW_RATE=15,YAW_SPRINT=10.5,TURN_IDLE=1.3,TURN_RATE=7,ACC_T=.18,DEC_T=.15;
export function steering(){
 let last=null,yaw=0,plant=0,lean=0,vel=0,turning=false,push=0;
 const prev=new T.Vector3(),side=new T.Vector3(),prevHd=new T.Vector3(),dir=new T.Vector3(),cr=new T.Vector3();
 return function(F,G,b,normal,mv,speed,dt,swim,charge,moving){
  const {S,H}=G,W=F.W;
  if(last!==b||prev.distanceToSquared(H.pos)>2500||swim||F.landVel&&F.lb<.1){yaw=lean=plant=vel=0;turning=false;last=b;prevHd.set(0,0,0);
   // lądowanie: pęd styczny z lotu przechodzi w bieg albo dobieg (dawniej .42 s bez ruchu); limit = sprint
   if(F.landVel&&!swim){const v=F.landVel.projectOnPlane(normal),l=v.length();if(l>1){dir.copy(v).divideScalar(l);vel=Math.min(l,50*Math.pow(S.grow||1,.6));side.crossVectors(normal,F.hd).normalize();yaw=Math.atan2(dir.dot(side),dir.dot(F.hd))}}
   F.landVel=null}
  // odzyskanie równowagi: im twardsze lądowanie, tym wolniejszy pierwszy krok (pełna prędkość najpóźniej po .42 s, jak dotąd)
  if(F.lb<1&&!swim)speed*=T.MathUtils.lerp(1-.65*sat((F.impact||0)/260,0,1),1,F.lb);
  prev.copy(H.pos);
  const clip=S.clip,slash=clip&&/^(Sun_|Slash_|Punch)/.test(clip.n);
  const armed=!!(S.aim||S.lmbDown||W.ch||W.swing>0||W.lz||W.castT>0||slash||H.punch>0||F.archer?.status?.weight>.05);
  const fixed=charge||!!slash||H.punch>0;
  const a=F.stepInfo={v:0,back:false,armed:armed&&!swim,fixed:!!fixed,turn:0,lean:0,x:0,z:0};
  F.glide=null;
  // zmiana kierunku kamery w tej klatce (dodatnia = w stronę +X modelu, czyli w lewo postaci)
  const dh=prevHd.lengthSq()>.5?Math.atan2(cr.crossVectors(prevHd,F.hd).dot(normal),prevHd.dot(F.hd)):0;prevHd.copy(F.hd);
  if(swim){F.myaw=0;vel=0;return speed}
  side.crossVectors(normal,F.hd).normalize();
  let amount=1;
  if(armed){
   // cios albo celowanie w biegu w inną stronę: ciało obraca się na stopie podporowej (foot-ik czyta pivot)
   plant=Math.abs(yaw)>.9?1:Math.max(0,plant-dt*2.4);yaw=0;turning=false;
   if(moving){const forward=mv.dot(F.hd)/mv.length();speed=Math.min(speed,(forward<-.25?17:forward<.8?19:24)*(S.spdMul||1)*Math.pow(S.grow||1,.6))}
  }else if(moving&&!fixed&&F.ja<.2){
   turning=false;
   const goal=Math.atan2(mv.dot(side),mv.dot(F.hd)),err=wrap(goal-yaw);a.err=err;
   // promień skrętu zależny od prędkości: sprint skręca szerszym łukiem; zawrót (>112°) obraca się na stopie z pełnym tempem
   const rate=Math.abs(err)>1.95||plant>0?YAW_RATE:T.MathUtils.lerp(YAW_RATE,YAW_SPRINT,T.MathUtils.smoothstep(vel,32,50));
   const delta=sat(err,-dt*rate,dt*rate);
   yaw=wrap(yaw+delta);
   // A reversal pivots over the supporting foot before pushing off.
   // zawrót: stopa podporowa wbija się w grunt, pęd gaszony od razu (kontrakt test/ensemble/check: v<1 w pierwszej klatce)
   if(Math.abs(err)>1.95){plant=1;vel=0;push=.45}else plant=Math.max(0,plant-dt*12);
   amount=1-T.MathUtils.smoothstep(Math.abs(err-delta),.12,1.35);
   mv.copy(F.hd).multiplyScalar(Math.cos(yaw)).addScaledVector(side,Math.sin(yaw));
   a.turn=dt>0?delta/dt:0;
  }else if(!fixed&&F.ja<.2){
   plant=0;
   // postój: twarz zostaje w świecie, obrót w miejscu po przekroczeniu progu
   yaw=wrap(yaw-dh);
   if(Math.abs(yaw)>TURN_IDLE)turning=true;
   if(turning){const d=sat(-yaw,-dt*TURN_RATE,dt*TURN_RATE);yaw+=d;a.turn=dt>0?d/dt:0;if(Math.abs(yaw)<.05)turning=false}
  }
  // prędkość faktyczna dąży do pożądanej z ograniczonym przyspieszeniem
  const want=moving&&!fixed?speed*amount:0,ref=Math.max(want,vel,1);
  // po zawrocie odbicie z wbitej stopy: krótszy rozpęd (.1 s zamiast ACC_T)
  push=Math.max(0,push-dt);
  if(fixed)vel=0; // cios od razu zatrzymuje bohatera (kontrakt test/ensemble: attack slide = 0); ciągłość daje poza (kinetic-blend)
  else if(want>vel)vel=Math.min(want,vel+ref/(push>0?.1:ACC_T)*dt);
  else vel=Math.max(want,vel-Math.max(ref,32)/DEC_T*dt);
  if(moving&&mv.lengthSq()>1e-8)dir.copy(mv).projectOnPlane(normal).normalize();
  else if(vel>.5&&F.ja<.2&&dir.lengthSq()>.5){dir.projectOnPlane(normal).normalize();F.glide=dir.clone().multiplyScalar(vel)}
  else if(!moving)vel=0;
  lean=T.MathUtils.damp(lean,!armed&&moving&&!fixed?sat(-a.turn*.009,-.115,.115)*amount:0,14,dt);
  a.lean=lean;a.pivot=fixed||!armed?plant:0;a.turning=turning;F.myaw=yaw;
  return fixed?0:moving?vel:0
 }
}
export function measured(F,delta,n,dt,limit,moving,swim){
 const a=F.stepInfo;
 if(!a||!moving||dt<=0||swim||limit<=0)return;
 const length=delta.projectOnPlane(n).length();
 if(length<.00001)return;
 delta.divideScalar(length);
 a.v=Math.min(limit,length/dt);a.z=delta.dot(F.hd);a.x=delta.dot(_right.crossVectors(n,F.hd));
 // ześlizg po przeszkodzie: ciało obraca się w stronę faktycznego ruchu z tempem skrętu, nie w jednej klatce
 if(!a.armed&&F.ja<.2&&a.v>1){const off=wrap(Math.atan2(a.x,a.z)-F.myaw),w=F.slipYaw||0;F.slipYaw=wrap(w+sat(wrap(off-w),-dt*YAW_RATE,dt*YAW_RATE));F.myaw=wrap(F.myaw+F.slipYaw)}else F.slipYaw=0;
}
const _right=new T.Vector3();
