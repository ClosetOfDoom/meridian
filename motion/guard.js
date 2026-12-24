import * as T from 'three';
// Post-mixer pose. Each override is restored before the next animation frame.
export function lowGuard(G,F){
 const W=F.W,saved=[],q=new T.Quaternion(),delta=q.clone(),basis=q.clone();
 const x=new T.Vector3(),y=x.clone(),a=x.clone(),d=x.clone(),u=x.clone();
 let fore,upper,hand,weight=0,step=0,tick=0;const past=new Map();
 function restore(){while(saved.length){const [node,old]=saved.pop();node.quaternion.copy(old)}}
 function point(node,child,to,w){
  if(w<=0)return;
  node.getWorldPosition(x);child.getWorldPosition(y);a.subVectors(y,x).normalize();
  node.parent.getWorldQuaternion(q).invert();a.applyQuaternion(q);to.applyQuaternion(q).normalize();
  delta.setFromUnitVectors(a,to).multiply(node.quaternion);
  saved.push([node,node.quaternion.clone()]);node.quaternion.slerp(delta,w);
  // ramię nad głową (koniec cięcia) jest niemal przeciwne do celu: najkrótsza droga zmieniała stronę i ręka skakała o ~30° w klatce;
  // prędkość kątowa kości w opuszczaniu ograniczona do 14 rad/s względem poprzedniej klatki
  const p=past.get(node);if(p){q.copy(p.q).rotateTowards(node.quaternion,step);if(p.n===tick-1)node.quaternion.copy(q);p.q.copy(node.quaternion);p.n=tick}else past.set(node,{q:node.quaternion.clone(),n:tick})
 }
 function update(dt,blade){
  tick++;step=14*dt;
  if(!blade?.visible){weight=0;return}
  hand=blade.parent;fore=hand.parent;upper=fore.parent;
  if(!/ForeArm|LowerArm/i.test(fore.name)||!/Arm/i.test(upper.name))return;
  const target=W.guard>0&&!W.cK?1:0;
  weight=T.MathUtils.damp(weight,target,target?14:32,dt);
  if(weight<.003)return;
  G.heroModel.getWorldQuaternion(basis);
  upper.getWorldPosition(x);G.heroModel.getWorldPosition(y);
  const side=Math.sign(x.sub(y).dot(u.set(1,0,0).applyQuaternion(basis)))||-1;
  const move=F.landed?Math.min(1,(F.stepInfo?.v||0)/32):0;
  point(upper,fore,d.set(.32*side,-1,-.28-.18*move).applyQuaternion(basis),weight);
  point(fore,hand,d.set(.24*side,-1,.19-.26*move).applyQuaternion(basis),weight);
  // Aim the hilt in hand space, keeping the wrist's imported twist.
  blade.parent.getWorldQuaternion(q).invert();
  d.set(.63*side,F.landed?-.52:-.59,-.96).normalize().applyQuaternion(basis).applyQuaternion(q);
  a.set(0,1,0).applyQuaternion(blade.quaternion);
  delta.setFromUnitVectors(a,d).multiply(blade.quaternion);
  saved.push([blade,blade.quaternion.clone()]);blade.quaternion.slerp(delta,weight);blade.updateWorldMatrix(true,false)
 }
 return {update,restore}
}
