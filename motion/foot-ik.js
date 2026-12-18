import * as T from 'three';
// IK stóp na terenie (planety). Wywołaj PO mixer.update, przed rękami/bronią. Działa tylko na suchym lądzie.
// Dwuczłonowe IK (udo-łydka-stopa), cel stopy = wysokość terenu pod stopą względem terenu pod rootem,
// ważony fazą podparcia (stopa przy najniższym punkcie cyklu), miednica obniżana do najniżej stojącej stopy,
// podeszwa układana wg normalnej terenu. Gradient/wysokość: F.heightAt(b,dir).
export function footIK(G,F){
 const V=()=>new T.Vector3(),Q=()=>new T.Quaternion();
 let bones=null,wgt=0,shift=0;
 const st=[{min:null,cw:0},{min:null,cw:0}];
 const tmp={a:V(),b:V(),c:V(),d:V(),e:V(),n:V(),f:V()};
 function find(){
  const bn=n=>G.heroModel.getObjectByName('mixamorig'+n)||G.heroModel.getObjectByName('mixamorig:'+n);
  const hips=bn('Hips');if(!hips)return null;
  const L=['Left','Right'].map(s=>[bn(s+'UpLeg'),bn(s+'Leg'),bn(s+'Foot')]);
  if(L.flat().some(x=>!x))return null;return {hips,L}}
 function aim(b,child,dir){ // obróć kość b tak, by kierunek b->child był równy dir (świat)
  const inv=b.parent.getWorldQuaternion(Q()).invert();
  const cur=child.getWorldPosition(tmp.a).sub(b.getWorldPosition(tmp.b)).normalize().applyQuaternion(inv);
  const q=Q().setFromUnitVectors(cur,tmp.c.copy(dir).normalize().applyQuaternion(inv));
  b.quaternion.premultiply(q);b.updateWorldMatrix(true,true)}
 return {get weight(){return wgt},get shift(){return shift},
 update(dt,active){
  bones??=find();if(!bones||!window.F?.heightAt)return;
  wgt=T.MathUtils.damp(wgt,active?1:0,active?16:10,dt);
  if(wgt<.01){st[0].min=st[1].min=null;shift=0;return}
  const b=F.landed;if(!b)return;
  const {H,S}=G,hs=Math.max(.5,(G.hscale||4.6)*(S.grow||1)),ctr=b.ctr;
  G.heroRoot.updateWorldMatrix(true,true);
  const nrm=tmp.n.copy(H.pos).sub(ctr).normalize(),r0=H.pos.distanceTo(ctr),G0=F.heightAt(b,nrm);
  const info=bones.L.map(([u,k,f],i)=>{
   const P=f.getWorldPosition(V()),dir=P.clone().sub(ctr),rho=dir.length();dir.normalize();
   const dg=F.heightAt(b,dir)-G0,dyA=rho-r0,s=st[i];
   s.min=s.min===null?dyA:Math.min(dyA,s.min+dt*hs*.05); // minimum cyklu, powoli się relaksuje
   const cw=1-T.MathUtils.smoothstep(dyA-s.min,0,hs*.14);s.cw=T.MathUtils.damp(s.cw,cw,30,dt);
   return {P,dir,dg,dyA,cw:s.cw}});
  // miednica: w dół do najniżej stojącej stopy (z limitem zasięgu)
  let want=Math.min(0,...info.map(x=>x.dg*x.cw));want=Math.max(want,-hs*.45);
  shift=T.MathUtils.damp(shift,want,14,dt);
  const hp=bones.hips.getWorldPosition(V()).addScaledVector(nrm,shift*wgt);
  bones.hips.position.copy(bones.hips.parent.worldToLocal(hp));bones.hips.updateWorldMatrix(true,true);
  bones.L.forEach(([u,k,f],i)=>{
   const x=info[i];
   const A=u.getWorldPosition(V()),B=k.getWorldPosition(V()),C=f.getWorldPosition(V());
   const add=(x.dg*x.cw)*wgt;                         // ile podnieść/opuścić stopę względem animacji
   const tgt=C.clone().addScaledVector(nrm,add-shift*wgt); // C jest już po obniżeniu miednicy
   const l1=A.distanceTo(B),l2=B.distanceTo(C);
   const AT=tgt.clone().sub(A);let d=AT.length();const dirAT=AT.clone().divideScalar(d||1);
   d=T.MathUtils.clamp(d,Math.abs(l1-l2)+1e-3,(l1+l2)*.999);
   const xx=(d*d+l1*l1-l2*l2)/(2*d),hh=Math.sqrt(Math.max(0,l1*l1-xx*xx));
   const pole=B.clone().sub(A);pole.addScaledVector(dirAT,-pole.dot(dirAT));if(pole.lengthSq()<1e-8)pole.copy(G.fwd);pole.normalize();
   const knee=A.clone().addScaledVector(dirAT,xx).addScaledVector(pole,hh);
   const q0=f.getWorldQuaternion(Q());
   aim(u,k,knee.clone().sub(A));
   aim(k,f,A.clone().addScaledVector(dirAT,d).sub(knee));
   // podeszwa: normalna terenu pod stopą
   const e=hs*.4,tA=V().crossVectors(nrm,G.fwd).normalize(),tB=V().crossVectors(tA,nrm).normalize();
   const hgt=(o)=>{const dd=x.dir.clone().addScaledVector(o,e/b.R).normalize();return dd.multiplyScalar(F.heightAt(b,dd))};
   const pa=hgt(tA),pb=hgt(tA.clone().negate()),pc=hgt(tB),pd=hgt(tB.clone().negate());
   const nt=V().crossVectors(pa.sub(pb),pc.sub(pd)).normalize();if(nt.dot(nrm)<0)nt.negate();
   const qa=Q().setFromUnitVectors(nrm,nt);
   const qi=Q().slerp(qa,Math.min(1,x.cw*wgt));
   f.quaternion.copy(f.parent.getWorldQuaternion(Q()).invert().multiply(qi.multiply(q0)));
   f.updateWorldMatrix(true,true)});
 }}
}
