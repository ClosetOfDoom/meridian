'use strict';
/* DOLINY: kanion słońca (PIASKOWA) i dolina lodowca (LODOWA). SCENY=./sceny-doliny.cjs node tools/qa/nagraj.cjs "<url>" <scena> plik.mp4
   Zwykłe reguły gry, klawisze i mysz jak u gracza; jedyne ułatwienie to miejsce startu. */
const {pilot}=require('./sceny-swiaty.cjs');
// OS(z): punkt na osi doliny, h nad dnem; ZET(): położenie bohatera wzdłuż osi
const start=(planeta,z0)=>`async()=>{window.__DIR?.open(false);${pilot};const {H,S,THREE:T}=G,V=()=>new T.Vector3();await R.until(()=>F.props&&F.cast?.ready,120);
 const b=R.P('${planeta}'),P=F.vales.plan(b);window.OS=(z,h=8,x=0)=>{const d=P.n.clone().multiplyScalar(b.R).addScaledVector(P.X,P.c(z)+x).addScaledVector(P.Z,z).normalize();return d.multiplyScalar(F.heightAt(b,d)+h).add(b.ctr)};
 window.ZET=()=>H.pos.clone().sub(b.ctr).dot(P.Z);
 const q=OS(${z0},0).sub(b.ctr),d=q.clone().normalize();F.restorePos({layout:F.LAYOUT,pl:b.n,rel:q.divideScalar(b.R).toArray(),landed:true,h:1});await R.until(()=>F.landed===b,40);
 F.hd=OS(${z0}+60).sub(OS(${z0})).projectOnPlane(d).normalize();G.S.sword=false;await R.sec(3);
 for(let i=0;i<120;i++){const v=OS(${z0}+80,10).applyMatrix4(G.camera.matrixWorldInverse);if(Math.abs(Math.atan2(v.x,-v.z))<.04)break;R.aim(()=>OS(${z0}+80,10));await R.step()}await R.sec(2)}`;
const kanion=`async()=>{const {H,S}=G,say=(t,x)=>R.say(t,{...(x||{}),z:Math.round(ZET()),v:Math.round(H.spd||0),hp:Math.round(S.hp)}),os=(o=70)=>k=>R.turn(OS(ZET()+o,6),.07*k);
 say('marsz dnem');R.hold('KeyW');await R.sec(2.2,os());say('sprint');R.hold('KeyW','ShiftLeft');await R.until(()=>ZET()>-330,9,os());
 say('skok w biegu');await R.tap('Space');await R.sec(1.3,os());await R.until(()=>ZET()>-190,8,os());
 say('cięcia w biegu');B.key('Digit1');for(let i=0;i<4;i++){await R.click();await R.sec(.42,os())}
 say('dalej biegiem');await R.until(()=>ZET()>60,10,os());R.hold('KeyW');await R.sec(.8,os());R.hold();say('rozejrzenie się po ścianach');
 await R.sec(1.6,k=>B.mouse(7*k,-1.6*k));await R.sec(3,k=>B.mouse(-7.4*k,0));await R.sec(1.4,k=>B.mouse(7*k,1.6*k));
 say('start');await R.tap('KeyE');await R.sec(.4);window.VMAX=230;window.DOP=true;const w=PILOT(46,()=>OS(ZET()+170,40));R.hold('KeyW','ShiftLeft');
 await R.until(()=>ZET()>640,14,w);say('wylot z kanionu',{wys:Math.round(WYS())});const up=PILOT(420,()=>OS(ZET()+500,40));await R.sec(2.4,up);
 say('nawrót nad kanion');const nad=PILOT(330,()=>OS(-200,40));await R.sec(9,nad);R.hold();say('koniec');return {hp:Math.round(S.hp),z:Math.round(ZET())}}`;
const lodowiec=`async()=>{const {H,S}=G,say=(t,x)=>R.say(t,{...(x||{}),z:Math.round(ZET()),v:Math.round(H.spd||0),wys:Math.round(WYS()),hp:Math.round(S.hp)}),os=k=>R.turn(OS(ZET()+70,6),.07*k);
 say('jęzor lodowca');R.hold('KeyW');await R.sec(4,os);say('start');await R.tap('KeyE');await R.sec(.4);R.hold('KeyW','ShiftLeft');
 window.VMAX=230;window.DOP=true;await R.until(()=>ZET()>-150,14,PILOT(62,()=>OS(ZET()+150,20)));say('niżej i szybciej');VMAX=290;await R.until(()=>ZET()>690,12,PILOT(34,()=>OS(ZET()+170,20)));
 say('wylot z doliny');await R.sec(2.6,PILOT(300,()=>OS(ZET()+500,20)));say('nawrót: dolina z góry');await R.sec(7,PILOT(300,()=>OS(-100,20)));
 say('drugi przelot środkiem');VMAX=300;await R.sec(7,PILOT(60,()=>OS(ZET()-200,30)));R.hold();say('koniec');return {hp:Math.round(S.hp),z:Math.round(ZET())}}`;
module.exports={
 'kanion-sprint':{opis:'kanion słońca na PIASKOWEJ: marsz, sprint, skok, cięcia w biegu, start i przelot między ścianami, nawrót nad kanionem; jedno ujęcie',ulatwienia:['miejsce startu'],przygotuj:start('PIASKOWA',-560),graj:kanion},
 'lodowiec-lot':{opis:'dolina lodowca na LODOWEJ: marsz jęzorem, start, niski lot między ścianami lodu, nawrót i drugi przelot; jedno ujęcie',ulatwienia:['miejsce startu'],przygotuj:start('LODOWA',-560),graj:lodowiec},
};
