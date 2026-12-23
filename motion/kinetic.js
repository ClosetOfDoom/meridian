import * as T from 'three';
// KINETIC: lokomocja w trybie walki/celowania (uzbrojony). Górna część ciała trzyma kierunek broni (= kierunek modelu,
// który w trybie uzbrojonym patrzy wzdłuż kamery), dolna część biegnie w kierunku faktycznego ruchu:
// - kąt ruchu θ w układzie bohatera (z F.stepInfo: x,z = kierunek faktycznego przemieszczenia po kolizjach),
// - przód/bok (|θ| <= 90° z histerezą): biodra obrócone o θ, faza chodu do przodu,
// - tył (|θ| > 90°): biodra obrócone o θ-180°, faza chodu wstecz (backpedal),
// - kręgosłup oddaje skręt bioder w trzech segmentach (Spine 40%, Spine1 30%, Spine2 30%), więc barki i broń
//   zostają w kierunku celowania; zmiana trybu przód/tył = obrót bioder wygładzony (pivot), stopy trzyma foot-ik.
// pre() wołaj PRZED warstwą chodu (zwraca kierunek fazy), apply() PO mixer.update i PRZED foot-ik.
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
export function strafe(G){
 let bones=null,yaw=0,back=false,w=0;
 const Q=new T.Quaternion(),P=new T.Quaternion(),up=new T.Vector3();
 function find(){
  const b={};G.heroModel.traverse(o=>{if(o.isBone)b[o.name.replace(/^mixamorig:?/,'')]=o});
  return b.Hips&&b.Spine&&b.Spine1&&b.Spine2?b:null}
 // obrót kości wokół osi świata (przez jej własny przegub)
 function turn(b,axis,a){
  b.parent.getWorldQuaternion(P);Q.setFromAxisAngle(axis,a);
  b.quaternion.premultiply(P.clone().invert().multiply(Q).multiply(P));b.updateWorldMatrix(false,true)}
 return {
  get yaw(){return yaw*w},get back(){return back},
  pre(dt,armed,a){
   const moving=armed&&a&&a.v>1.5&&!a.fixed;
   w=T.MathUtils.damp(w,moving?1:0,moving?12:8,dt);
   if(moving){
    const th=Math.atan2(a.x,a.z);
    // histereza wokół 90°: nie przełączaj przód/tył przy czystym kroku w bok
    if(back&&Math.abs(th)<Math.PI/2-.25)back=false;else if(!back&&Math.abs(th)>Math.PI/2+.25)back=true;
    const goal=back?wrap(th-Math.PI):th;
    yaw=T.MathUtils.clamp(yaw+T.MathUtils.clamp(wrap(goal-yaw),-dt*14,dt*14),-1.75,1.75);
   }else yaw=T.MathUtils.damp(yaw,0,8,dt);
   if(w<.02)back=false;
   return {back};
  },
  apply(){
   const k=yaw*w;if(Math.abs(k)<1e-4)return;
   bones??=find();if(!bones)return;
   G.heroModel.updateWorldMatrix(true,true);up.set(0,1,0).transformDirection(G.heroModel.matrixWorld);
   turn(bones.Hips,up,k);turn(bones.Spine,up,-k*.4);turn(bones.Spine1,up,-k*.3);turn(bones.Spine2,up,-k*.3);
  }
 };
}
// KINETIC: pochylenie całego ciała wokół punktu podparcia (początek modelu = grunt pod korzeniem):
// w zakręcie do środka (przyspieszenie dośrodkowe v·ω), przy przyspieszaniu do przodu, przy hamowaniu do tyłu.
// Zwraca kąty (rad) dla heroModel.rotation (kolejność YXZ: yaw, potem pitch wokół osi bocznej, roll wokół osi przodu).
export function posture(G){
 let pitch=0,roll=0,v0=null,acc=0,yaw0=null,om=0;
 const f=new T.Vector3(),n=new T.Vector3(),c=new T.Vector3(),last=new T.Vector3();
 return {get pitch(){return pitch},get roll(){return roll},
  update(dt,active,v,scale){
   if(!active||dt<=0){pitch=T.MathUtils.damp(pitch,0,10,dt);roll=T.MathUtils.damp(roll,0,10,dt);v0=null;yaw0=null;return}
   const m=G.heroModel;m.updateWorldMatrix(true,false);
   f.set(0,0,1).transformDirection(m.matrixWorld);n.set(0,1,0).transformDirection(G.heroRoot.matrixWorld);f.projectOnPlane(n).normalize();
   if(yaw0){const d=Math.atan2(c.crossVectors(last,f).dot(n),last.dot(f));om=T.MathUtils.damp(om,d/dt,12,dt)}
   yaw0=true;last.copy(f);
   const ms=v/scale; // m/s
   if(v0!==null)acc=T.MathUtils.damp(acc,(ms-v0)/dt,10,dt);v0=ms;
   const g=9.8,lat=ms*om,lon=acc;
   // dodatnie ω = skręt w lewo (+X modelu) -> przechył w lewo = ujemny roll
   const wantR=T.MathUtils.clamp(-Math.atan(lat/g)*.4,-.24,.24),wantP=T.MathUtils.clamp(Math.atan(lon/g)*.3,-.14,.12);
   roll=T.MathUtils.damp(roll,wantR,9,dt);pitch=T.MathUtils.damp(pitch,wantP,8,dt);
  }};
}
