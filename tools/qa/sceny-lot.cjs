'use strict';
/* LOT: jedna sekwencja od startu z gruntu do lądowania (SCENY=./sceny-lot.cjs node tools/qa/nagraj.cjs "<url>/?dev=1" <scena> plik.mp4).
   Sterowanie: klawisze i mysz; mysz prowadzi prosty pilot (wysokość nad terenem przed bohaterem i tempo skrętu), tak jak robi to ręka gracza. */
const start=async()=>{window.__DIR?.open(false);const {H,S,THREE:T}=G,b=R.P(window.__PL||'ZIELONA'),d=(b.sun||G.sunDir).clone().normalize().applyAxisAngle(new T.Vector3(0,1,0),1.4);
 for(let i=0;i<4000&&F.tH(b,d,true)<(b.sea??-1)+.006;i++)d.applyAxisAngle(new T.Vector3(.3,.8,.2).normalize(),.02).normalize();
 F.restorePos({pl:b.n,rel:d.multiplyScalar(1.02).toArray(),landed:true,h:1});await R.until(()=>F.landed===b,40);await R.sec(5);
 const V=()=>new T.Vector3();window.PIL=(alt,yaw=0,k=1)=>h=>{H.inv=1e9;S.hp=100;const b=F.near;if(!b)return;const n=H.pos.clone().sub(b.ctr),r=n.length();n.divideScalar(r);const f=V().set(0,0,1).applyQuaternion(H.q),v=H.spd+H.gv.length();
  let g=F.heightAt(b,n);for(const s of [.3,.7,1.2,1.9]){const q=H.pos.clone().addScaledVector(f,v*s).sub(b.ctr).normalize();g=Math.max(g,F.heightAt(b,q)-v*s*.05)}
  const vr=H.gv.dot(n),want=Math.max(-.5,Math.min(1.1,(alt-(r-g))/Math.max(90,v*.4)-vr*1.3/Math.max(120,H.spd))),nose=Math.asin(Math.max(-1,Math.min(1,f.dot(n)))),dt=h/60*R.speed,p=Math.max(-1.6,Math.min(1.6,(want-nose)*4*k));
  B.mouse(-yaw*dt/.0021,-p*dt/.0021)}};
const lot=async()=>{const say=t=>R.say(t,{stan:F.flightState.state,v:Math.round(__MS.flight.sig.speed)});
 await R.sec(1.6);say('start');await R.tap('KeyE');await R.sec(.4/R.speed);R.hold('KeyW');await R.sec(.75/R.speed);
 say('zejście nad teren');await R.sec(1.5/R.speed,PIL(110));say('niski lot, skręty');await R.sec(1.3/R.speed,PIL(85,.95));await R.sec(1.5/R.speed,PIL(85,-1.05));await R.sec(.3/R.speed,PIL(110));
 say('dopalacz nisko');R.hold('KeyW','ShiftLeft');await R.sec(1.35/R.speed,PIL(190));say('ciasny skręt w dopalaczu');await R.sec(1.2/R.speed,PIL(420,1.4));await R.sec(1.1/R.speed,PIL(900,-1.2));
 say('hamowanie');R.hold('KeyS');await R.sec(1.5/R.speed,PIL(700,0,.3));R.hold();await R.sec(.5/R.speed);say('ruszenie i ostry nawrót');R.hold('KeyW');await R.sec(1.3/R.speed,PIL(400));await R.sec(.6/R.speed,PIL(400,4.8));say('nurkowanie');const alt=()=>{const b=F.near,n=G.H.pos.clone().sub(b.ctr),r=n.length();return r-F.heightAt(b,n.divideScalar(r))},end=performance.now()+7000/R.speed;while(alt()>330&&performance.now()<end)await R.sec(.03,PIL(-900));
 say('podejście');R.hold('KeyS');await R.sec(.8/R.speed);R.hold();const t=performance.now()+12000/R.speed;while(!F.landed&&performance.now()<t)await R.sec(.05);say('na ziemi');await R.sec(1.6/R.speed);return {landed:!!F.landed}};
const scena=(opis,przed,predkosc)=>({opis,ulatwienia:['start na równej polanie dziennej strony','bohater nie traci życia',...(predkosc<1?['tempo 25%']:[]),...(przed?['kamera inspekcyjna']:[])],przygotuj:start,graj:'async()=>{R.speed='+predkosc+';__DIR.view('+JSON.stringify(przed)+');try{return await ('+lot+')()}finally{R.speed=1}}'});
module.exports={
 sekwencja:scena('start, przelot, niski lot, dopalacz, hamowanie, nawrót, lądowanie; kamera gry',null,1),
 wolno:scena('ta sama sekwencja w tempie 25%; kamera gry',null,.25),
 postac:scena('ta sama sekwencja z ukosa, praca ciała i obręczy','skos',1),
 bok:scena('ta sama sekwencja z boku','bok',1),
};
