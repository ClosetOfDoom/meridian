// LevArm has a tail-first hierarchy. Solve in reverse, then write parent-local rotations.
export function serpent(T,b,origin,out,side){
 const V=(...a)=>new T.Vector3(...a),Q=()=>new T.Quaternion(),Y=V(0,1,0),X=V(1,0,0);
 const up=V().crossVectors(out,side).normalize(),g=b.g;
 const bone=Array.from({length:26},(_,i)=>g.getObjectByName('Spine'+String(i).padStart(2,'0')));
 if(bone.some(x=>!x))return null;
 b.mx?.stopAllAction();g.quaternion.identity();g.scale.setScalar(b.L);g.updateMatrixWorld(true);
 const rest=bone.map(x=>x.getWorldPosition(V())),rot=bone.map(x=>x.getWorldQuaternion(Q()));
 const N=19,ds=rest.slice(0,N).map((v,i)=>v.distanceTo(rest[i+1]));
 const arc=[0];for(let i=N-1;i>=0;i--)arc.push(arc.at(-1)+ds[i]);
 const frame=new T.Matrix4(),z=V(),x=V(),y=V();
 function basis(t,ref,q){
  y.copy(t).normalize();z.crossVectors(ref,y).normalize();x.crossVectors(y,z);
  return q.setFromRotationMatrix(frame.makeBasis(x,y,z))
 }
 const offset=ds.map((_,i)=>basis(rest[i+1].clone().sub(rest[i]),X,Q()).invert().multiply(rot[i]));
 const pos=bone.map(()=>V()),world=bone.map(Q),last=V(),want=V(),dir=V(),normal=V(),prev=V(),tmp=Q();
 const at=(a,h,d)=>origin.clone().addScaledVector(side,a).addScaledVector(up,h).addScaledVector(out,d);
 const route=new T.CatmullRomCurve3([
  at(0,0,-3100),at(0,0,-650),at(0,0,0),at(310,180,255),
  at(555,384,420),at(425,540,545),at(-25,468,616),at(-446,194,735),
  at(-545,0,845),at(-295,-86,950),at(88,10,1040),at(275,192,1090)
 ]);
 route.arcLengthDivisions=1024;
 const length=route.getLength(),start=2580;
 const smooth=t=>t*t*(3-2*t);
 function head(t){
  const u=Math.min(1,t/4.15);
  // Brief hesitation as the skull clears the lip, then a long looping climb.
  const k=u<.26?.195*smooth(u/.26):.195+.805*smooth((u-.26)/.74);
  const s=start+(length-start)*k;
  route.getPointAt(s/length,b.pos);
  for(let i=0;i<=N;i++)route.getPointAt(Math.max(0,(s-arc[N-i])/length),pos[i]);
 }
 const oldDir=V(),a=V(),ref=V(),headRot=Q(),look=Q(),M=new T.Matrix4(),zero=V();
 let tension=0,fan=0,clock=0,live=0,coil=0,first=true;
 const filtered=world.map(Q);
 const restAxis=rest[N].clone().sub(rest[N-1]).normalize(),neck=V(),turn=Q(),lift=Q().setFromAxisAngle(X,-.24);
 const follow=pos.map(()=>V());
 function pose(dt,spawn){
  if(!spawn){
   // Salvo gathers vertically, the charge gathers sideways. The collision head stays fixed.
   const gather=b.state==='tele'||b.state==='volley';
   tension=T.MathUtils.damp(tension,gather?1:0,gather?4:9,dt);
   fan=T.MathUtils.damp(fan,b.state==='volley'?1:0,5,dt);
   live+=dt;clock+=dt*(b.state==='lunge'?4.7:b.state==='tele'?1.3:2.55);
   pos[N].copy(b.pos);
   coil+=((b.state==='lunge'?0:b.state==='tele'||b.state==='volley'?1:.67)-coil)*(1-Math.exp(-dt*2.35));
   // Each joint follows the previous world-space track. A lateral wave continues
   // along the back even while the head locks on for a strike.
   const blend=smooth(Math.min(1,live/1.26));
   follow[N].copy(b.pos);
   for(let i=N-1;i>=0;i--){
    const s=arc[N-i],p=clock-s*.00465;
    want.copy(out).multiplyScalar(.4+.18*Math.cos(p*2))
     .addScaledVector(side,1.23*Math.sin(p)).addScaledVector(up,-.48*Math.cos(p)-.26).normalize();
    const curve=Math.sin(s*.009+clock*.18)*tension;
    want.addScaledVector(side,(.56-.7*fan)*curve).addScaledVector(up,(.16+.68*fan)*curve).normalize();
    if(b.state==='recover')want.addScaledVector(up,.38*Math.exp(-b.t*2)).normalize();
    if(b.state==='lunge')want.lerp(b.fwdv,.76).normalize();
    dir.subVectors(follow[i+1],follow[i]).normalize();
    follow[i].copy(follow[i+1]).addScaledVector(dir,-ds[i]);
    dir.lerp(want,blend*coil*smooth(Math.min(1,s/660))).normalize();
    if(i<N-1){
     const alpha=dir.angleTo(prev);
     if(alpha>.81)dir.applyQuaternion(turn.identity().slerp(tmp.setFromUnitVectors(dir,prev),1-.81/alpha));
    }
    prev.copy(dir);
    pos[i].copy(pos[i+1]).addScaledVector(dir,-ds[i]);
   }
  }else{
   for(let i=N-1;i>=0;i--){
    dir.subVectors(pos[i+1],pos[i]).normalize();
    pos[i].copy(pos[i+1]).addScaledVector(dir,-ds[i])
   }
  }
  if(spawn)for(let i=0;i<=N;i++)follow[i].copy(pos[i]);
  a.copy(b.fwdv).normalize();if(spawn)a.lerp(prev.subVectors(pos[N],pos[N-1]).normalize(),.43).normalize();
  look.setFromRotationMatrix(M.lookAt(a,zero,up)).multiply(lift);
  headRot.slerp(look,1-Math.exp(-dt*8));
  // Parallel transport from neck to tip prevents roll flips on vertical bends.
  normal.copy(side);
  for(let i=N-1;i>=0;i--){
   dir.subVectors(pos[i+1],pos[i]).normalize();
   if(i===N-1){
    neck.copy(restAxis).applyQuaternion(headRot);
    normal.copy(X).applyQuaternion(headRot).applyQuaternion(tmp.setFromUnitVectors(neck,dir));
   }else normal.applyQuaternion(tmp.setFromUnitVectors(oldDir,dir));
   normal.addScaledVector(dir,-normal.dot(dir)).normalize();oldDir.copy(dir);
   basis(dir,normal,world[i]).multiply(offset[i]);
  }
  // Skull and whiskers keep their authored proportions.
  world[N].copy(headRot).multiply(rot[N]);
  // Restore bind-space roll and retain a short articulated neck.
  for(let i=N-1;i>=N-3;i--){
   const weight=[.64,.30,.09][N-1-i];
   world[i].slerp(tmp.copy(headRot).multiply(rot[i]),weight)
  }
  for(let i=0;i<=N;i++){if(first)filtered[i].copy(world[i]);else filtered[i].rotateTowards(world[i],dt*(i===N?6:8));world[i].copy(filtered[i])}
  first=false;g.position.copy(b.pos);
  bone[0].parent.getWorldQuaternion(tmp).invert();
  for(let i=0;i<=N;i++){
   bone[i].quaternion.copy(tmp).multiply(world[i]);tmp.copy(world[i]).invert();
  }
  g.updateMatrixWorld(true);
  g.position.add(last.subVectors(b.pos,bone[N].getWorldPosition(ref)));
  g.updateMatrixWorld(true);
 }
 headRot.setFromRotationMatrix(M.lookAt(out,zero,up));
 return {head,pose};
}
