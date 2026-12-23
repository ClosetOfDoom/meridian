import * as T from 'three';
const tau=2*Math.PI,wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),sat=T.MathUtils.clamp;
export function steering(){
 let last=null,yaw=0,plant=0,lean=0;
 const prev=new T.Vector3(),side=new T.Vector3();
 return function(F,G,b,normal,mv,speed,dt,swim,charge,moving){
  const {S,H}=G,W=F.W;
  if(last!==b||F.lb<1||prev.distanceToSquared(H.pos)>2500||swim){yaw=lean=plant=0;last=b}
  prev.copy(H.pos);
  const clip=S.clip,slash=clip&&/^(Sun_|Slash_|Punch)/.test(clip.n);
  const armed=!!(S.aim||S.lmbDown||W.ch||W.swing>0||W.lz||W.castT>0||slash||H.punch>0||F.archer?.status?.weight>.05);
  const fixed=charge||!!slash||H.punch>0;
  const a=F.stepInfo={v:0,back:false,armed:armed&&!swim,fixed:!!fixed,turn:0,lean:0,x:0,z:0};
  if(swim){F.myaw=0;return speed}
  side.crossVectors(normal,F.hd).normalize();
  let amount=1;
  if(armed){
   yaw=0;plant=0;
   if(moving){const forward=mv.dot(F.hd)/mv.length();speed=Math.min(speed,(forward<-.25?17:forward<.8?19:24)*(S.spdMul||1)*Math.pow(S.grow||1,.6))}
  }else if(moving&&!fixed&&F.ja<.2){
   const goal=Math.atan2(mv.dot(side),mv.dot(F.hd)),err=wrap(goal-yaw);
   const delta=sat(err,-dt*19,dt*19);
   yaw=wrap(yaw+delta);
   // A reversal pivots over the supporting foot before pushing off.
   plant=Math.abs(err)>1.95?1:Math.max(0,plant-dt*12);
   amount=1-T.MathUtils.smoothstep(Math.abs(err-delta),.12,1.35);
   mv.copy(F.hd).multiplyScalar(Math.cos(yaw)).addScaledVector(side,Math.sin(yaw));
   a.turn=dt>0?delta/dt:0;
  }else if(!fixed&&F.ja<.2)plant=0;
  lean=T.MathUtils.damp(lean,!armed&&moving&&!fixed?sat(-a.turn*.009,-.115,.115)*amount:0,14,dt);
  a.lean=lean;a.pivot=plant;F.myaw=yaw;
  return fixed?0:speed*amount
 }
}
export function measured(F,delta,n,dt,limit,moving,swim){
 const a=F.stepInfo;
 if(!a||!moving||F.lb<1||dt<=0||swim||limit<=0)return;
 const length=delta.projectOnPlane(n).length();
 if(length<.00001)return;
 delta.divideScalar(length);
 a.v=Math.min(limit,length/dt);a.z=delta.dot(F.hd);a.x=delta.dot(_right.crossVectors(n,F.hd));
 if(!a.armed&&F.ja<.2&&a.v>1)F.myaw=Math.atan2(a.x,a.z);
}
const _right=new T.Vector3();
