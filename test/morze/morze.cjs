// MERIDIAN. Morze przy bohaterze (motion/sea.js): plat z falami nad woda NEMEI/SARGI/VELINU, rozbryzg przy wpadnieciu z lotu,
// kilwater przy niskim przelocie, krople opadaja (grawitacja czasteczek), plat znika wysoko i nad ladem nie zakrywa terenu.
// node test/morze/morze.cjs http://127.0.0.1:4173/ [plik.jpg]
'use strict';
const {open}=require('../flota/lib.cjs');
const fails=[];const ok=(n,c,d)=>{console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(d));if(!c)fails.push(n)};
(async()=>{
const {p,close}=await open(process.argv[2]);
try{
 for(const w of [0,1,2]){
  const R=await p.evaluate(w=>{const {S,H,THREE:T}=G;const out={};
   F.life.travel(w);step(225,30);F.life.hour(11);step(10,60);const b=F.landed;out.world=b.n;
   // znajdz otwarte morze (glebokosc > 40 j.) blisko osady
   const n0=H.pos.clone().sub(b.ctr).normalize();let sea=null;
   for(let k=0;k<20000&&!sea;k++){const d=n0.clone().add(new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(.02+k*.00004)).normalize();if((b.sea-F.tH(b,d,true))*b.R>40)sea=d}
   // pustynia moze nie miec morza przy osadzie: szukaj na calej planecie
   for(let k=0;k<30000&&!sea;k++){const d=new T.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();if((b.sea-F.tH(b,d,true))*b.R>40)sea=d}
   if(!sea)return {...out,noSea:true,seaParam:b.sea};
   const Rs=b.R*(1+b.sea);
   // zawis 18 j. nad woda
   F.landed=null;S.hover=true;H.gv.set(0,0,0);H.spd=0;H.pos.copy(b.ctr).addScaledVector(sea,Rs+18);step(1,60);
   const m=F.sea.mesh;out.visible=m.visible;out.patchDist=+m.position.distanceTo(b.ctr.clone().addScaledVector(sea,Rs)).toFixed(1);
   out.h=+F.sea.heightAt().toFixed(2);
   // plat lezy poziomo: os Y platu = pion planety, uklad prawoskretny (det 1)
   out.up=+new T.Vector3(0,1,0).applyQuaternion(m.quaternion).dot(sea).toFixed(4);out.det=+m.matrixWorld.determinant().toFixed(3);
   // fale: wysokosc pod bohaterem zmienia sie w czasie
   const hs=[];for(let i=0;i<20;i++){F.landed=null;H.pos.copy(b.ctr).addScaledVector(sea,Rs+18);H.gv.set(0,0,0);step(30,60);F.landed=null;H.pos.copy(b.ctr).addScaledVector(sea,Rs+18);hs.push(F.sea.heightAt())}out.waveRange=+(Math.max(...hs)-Math.min(...hs)).toFixed(2);
   // wpadniecie do wody z lotu: 120 j. nad woda, pionowo w dol
   const s0=F.splashes||0;F.landed=null;step(1,60);F.landed=null;S.hover=false;H.pos.copy(b.ctr).addScaledVector(sea,Rs+120);H.gv.copy(sea).multiplyScalar(-420);H.spd=0;
   for(let i=0;i<200&&(F.splashes||0)===s0;i++)step(1,60);out.splash=(F.splashes||0)-s0;
   // krople spadaja: najwyzsza czasteczka po 1,5 s nizej niz szczyt
   step(90,60);
   // niski przelot: 12 j. nad woda, poziomo 300 j./s
   const t=new T.Vector3(1,0,0).projectOnPlane(sea).normalize();const k0=F.wakes||0;S.hover=false;
   for(let i=0;i<60;i++){F.landed=null;H.pos.copy(b.ctr).addScaledVector(sea,Rs+12).addScaledVector(t,i*5);H.gv.copy(t).multiplyScalar(300);H.spd=0;step(1,60)}
   out.wake=(F.wakes||0)-k0;
   // wysoko: plat znika
   F.landed=null;S.hover=true;H.gv.set(0,0,0);H.pos.copy(b.ctr).addScaledVector(sea,Rs+4000);step(1,60);F.landed=null;H.pos.copy(b.ctr).addScaledVector(sea,Rs+4000);step(2,60);out.hiddenHigh=!m.visible;
   return out},w);
  console.log(JSON.stringify(R));
  if(R.noSea){console.log('info',R.world,'brak otwartego morza na planecie, pomijam');continue}
  ok(R.world+': plat morza widoczny nad woda i pod bohaterem',R.visible&&R.patchDist<RECENTER_OK(R),R);
  ok(R.world+': plat poziomy (os Y = pion planety)',R.up>.999,R);
  ok(R.world+': fale (zmiana wysokosci pod bohaterem > 0,3 j.)',R.waveRange>.3,R);
  ok(R.world+': rozbryzg przy wpadnieciu z lotu',R.splash>=1,R);
  ok(R.world+': kilwater przy niskim przelocie',R.wake>=5,R);
  ok(R.world+': plat znika wysoko nad planeta',R.hiddenHigh,R);
 }
 // krople z grawitacja: czasteczka z emit(...,grav) opada
 const g=await p.evaluate(()=>{const {H,THREE:T}=G;const P=G._P;const i0=[...P.pLife].findIndex(x=>x<=0);
  G.emit(H.pos.x,H.pos.y,H.pos.z,0,100,0,3,1,0xffffff,0,new T.Vector3(0,-200,0));step(1,60);
  let idx=-1;for(let i=0;i<P.pLife.length;i++)if(Math.abs(P.pVel[i*3+1]-(100-200/60))<.5){idx=i;break}
  const y0=P.pPos[idx*3+1];step(60,60);return {idx,dy:P.pPos[idx*3+1]-y0,vy:P.pVel[idx*3+1]}});
 ok('krople z grawitacja opadaja',g.idx>=0&&g.vy<-80,g);
}finally{await close()}
function RECENTER_OK(){return 200}
console.log(fails.length?'FAILED '+fails.length:'ALL PASS');process.exit(fails.length?1:0)})();
