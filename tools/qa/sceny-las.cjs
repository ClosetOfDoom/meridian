'use strict';
/* Las NEMEI w ruchu (SCENY=./sceny-las.cjs node tools/qa/nagraj.cjs "<url>/?dev=1" <scena> plik.mp4): zwykła kamera gry, bez montażu.
   Droga po ścieżce prowadzona punktami ze stałej TRAIL (motion/forest-plan.js), sterowanie klawiszem W i Shift. */
const start=async()=>{F.life.travel(0);await R.until(()=>F.landed&&!F.life.trip&&F.life.zone?.people?.length,60);await R.until(()=>F.life.zone?.las,20);await R.sec(4);F.life.hour(11);
 const N=R.P('NEMEA'),s=N.sites[0],so=R.V().crossVectors(s.east,s.axis);window.LAS={N,p:(x,z,h=0)=>{const d=R.V().addScaledVector(s.axis,N.R*1.013).addScaledVector(s.east,x).addScaledVector(so,z).normalize();return d.clone().multiplyScalar(F.heightAt(N,d)+h).add(N.ctr)},
  stan:(x,z,tx,tz)=>{const q=LAS.p(x,z,1),n=q.clone().sub(N.ctr).normalize();G.H.pos.copy(q);G.H.gv.setScalar(0);G.H.spd=0;F.gy=undefined;F.ja=F.jv=0;F.hd.copy(LAS.p(tx,tz)).sub(q).projectOnPlane(n).normalize()},
  ku:(x,z)=>{const n=G.H.pos.clone().sub(N.ctr).normalize(),d=LAS.p(x,z).sub(G.H.pos).projectOnPlane(n).normalize();F.hd.lerp(d,.06).projectOnPlane(n).normalize()}};
 __DIR?.hud?.(false)};
module.exports={
 las:{opis:'wejście do lasu z traktu, bieg ścieżką przez polanę do Matki, cięcie podszytu',ulatwienia:['przeniesienie na koniec traktu','bez HUD','kierunek biegu prowadzony punktami ścieżki'],przygotuj:'async()=>{await ('+start+')();LAS.stan(0,196,2,240)}',graj:async()=>{
  const T=[[2,240],[15,288],[-9,345],[24,408],[18,444]];R.hold('KeyW');for(const [x,z] of T){R.say('punkt '+x+','+z);await R.until(()=>G.H.pos.distanceTo(LAS.p(x,z))<9,9,()=>LAS.ku(x,z))}
  R.hold();R.say('Matka');await R.sec(2);B.key('Digit1');await R.sec(.6);R.say('cięcie');for(let i=0;i<3;i++){await R.click(0,50);await R.sec(.5)}await R.sec(1.5);return {klatki:F.life.zone.las.stats}}},
 przelot:{opis:'niski przelot nad koronami z dziczy do osady',ulatwienia:['start w powietrzu nad lasem','bez HUD','wysokość trzymana 140 j. nad gruntem (korony sięgają 118 j.)'],przygotuj:'async()=>{await ('+start+')();R.place(LAS.p(500,1500,140),LAS.p(200,700,140),false)}',graj:async()=>{
  const n=R.V(),lot=(x,z,h)=>()=>{const H=G.H,N=LAS.N;F.landed=null;G.S.hover=false;n.copy(H.pos).sub(N.ctr);const r=n.length();n.divideScalar(r);H.pos.addScaledVector(n,(F.heightAt(N,n)+h-r)*.08);const d=LAS.p(x,z,h).sub(H.pos).projectOnPlane(n).normalize(),q=H.q.clone().setFromRotationMatrix(new G.THREE.Matrix4().makeBasis(R.V().crossVectors(n,d),n,d));H.q.slerp(q,.05)};
  R.hold('KeyW');R.say('nad koronami');await R.sec(9,lot(60,620,140));R.say('nad osadę');await R.sec(5,lot(0,0,150));R.hold();return {klatki:F.life.zone.las?.stats}}},
};
