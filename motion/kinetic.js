import * as T from 'three';
// RUCH: kąt ruchu względem tułowia. W walce i przy celowaniu tułów patrzy wzdłuż kamery, a nogi niosą go w dowolną stronę: warstwa chodu
// (motion/ground.js) miesza dwa sąsiednie z ośmiu klipów kierunkowych. Miednica w klipach oddaje najwyżej 28°, więc kręgosłup się nie skręca.
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x)),clamp=T.MathUtils.clamp;
export function strafe(){
 let dir=0,on=false;
 return {get yaw(){return dir},get back(){return Math.abs(dir)>Math.PI/2},
  pre(dt,armed,a){
   const moving=armed&&a&&a.v>1.5&&!a.fixed;
   if(moving){const th=Math.atan2(a.x,a.z);dir=on?wrap(dir+clamp(wrap(th-dir),-dt*16,dt*16)):th}else if(!armed)dir=0;
   on=!!moving;return dir}};
}
// RUCH: głowa wyprzedza ciało. W biegu patrzy tam, dokąd gracz skręca (błąd kierunku ze steering), barki oddają część skrętu;
// na postoju głowa idzie za kamerą do granicy anatomicznej, dopiero potem obracają się nogi (motion/footwork.js).
// W walce i przy celowaniu barki trzymają kierunek celu: nadmiar skrętu z klipu kierunkowego (ponad 8°) zdejmuje kręgosłup.
export function gaze(G,F){
 let B=null,yaw=0,ch=0,pit=0,arm=0;const up=new T.Vector3(),rt=new T.Vector3(),c=new T.Vector3(),P=new T.Quaternion(),Q=new T.Quaternion();
 function turn(b,axis,a){b.parent.getWorldQuaternion(P);Q.setFromAxisAngle(axis,a);b.quaternion.premultiply(P.clone().invert().multiply(Q).multiply(P));b.updateWorldMatrix(false,true)}
 return {get yaw(){return yaw},apply(dt,on,k=1){
  const a=F.stepInfo||{},moving=a.v>1.5&&!F.glide;let want=0,wp=0;
  if(on&&!a.armed){want=moving?clamp((a.err||0)*.75,-.85,.85):clamp(-(F.myaw||0)*.8,-1,1)*k;G.camera.getWorldDirection(c);wp=moving?0:clamp(-c.dot(G.up)*.5-.1,-.22,.22)*k}
  yaw=T.MathUtils.damp(yaw,want,moving?13:5.5,dt);ch=T.MathUtils.damp(ch,moving?want*.45:want*.16,9,dt);pit=T.MathUtils.damp(pit,wp,4,dt);arm=T.MathUtils.damp(arm,on&&a.armed?1:0,12,dt);
  if(Math.abs(yaw)+Math.abs(ch)+Math.abs(pit)+arm<.002)return;
  if(!B){B={};G.heroModel.traverse(o=>{if(o.isBone)B[o.name.replace(/^mixamorig:?/,'')]=o})}
  G.heroModel.updateWorldMatrix(true,true);up.set(0,1,0).transformDirection(G.heroModel.matrixWorld);rt.set(1,0,0).transformDirection(G.heroModel.matrixWorld);
  if(arm>.01&&F.hd){c.subVectors(B.LeftArm.getWorldPosition(c),B.RightArm.getWorldPosition(rt)).cross(up).projectOnPlane(up).normalize();rt.copy(F.hd).projectOnPlane(up).normalize();
   const e=Math.atan2(rt.cross(c).dot(up),rt.copy(F.hd).projectOnPlane(up).normalize().dot(c)),x=clamp(-(e-clamp(e,-.14,.14))*arm,-.7,.7);/* przy obrocie całego ciała barki wyprzedzają biodra najwyżej o 40° */if(x)for(const n of ['Spine','Spine1','Spine2'])turn(B[n],up,x/3);
   rt.set(1,0,0).transformDirection(G.heroModel.matrixWorld)}
  turn(B.Spine1,up,ch*.5);turn(B.Spine2,up,ch*.5);turn(B.Neck,up,(yaw-ch)*.45);turn(B.Head,up,(yaw-ch)*.55);
  if(Math.abs(pit)>.002){rt.applyAxisAngle(up,yaw);turn(B.Neck,rt,pit*.4);turn(B.Head,rt,pit*.6)}}};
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
