'use strict';
/* ŻYWE ŚWIATY: trzy grywalne sekwencje (SCENY=./sceny-swiaty.cjs node tools/qa/nagraj.cjs "<url>" <scena> plik.mp4).
   Zwykłe reguły gry: bohater traci życie i zasoby, świat działa własnym zegarem. Ułatwienia (miejsce startu, wybrana pogoda) są wypisane przy scenie. */
// pilot: klawisze i mysz jak u gracza. cel(): punkt świata, na który nos ma wskazywać w poziomie; alt: wysokość nad terenem lub wodą przed bohaterem
const pilot=`(()=>{const {H,S,THREE:T}=G,V=()=>new T.Vector3();
 window.ZIEMIA=n=>Math.max(F.near.sea!==undefined?F.near.R*(1+F.near.sea):0,F.heightAt(F.near,n));
 window.WYS=()=>{const b=F.near,n=H.pos.clone().sub(b.ctr),r=n.length();return r-ZIEMIA(n.divideScalar(r))};
 window.PILOT=(alt,cel,k=1)=>h=>{const b=F.near;if(!b)return;const n=H.pos.clone().sub(b.ctr),r=n.length();n.divideScalar(r);const f=V().set(0,0,1).applyQuaternion(H.q),v=H.spd+H.gv.length();
  // przepustnica jak u gracza: dopalacz trzymany do zadanej prędkości, puszczany nad nią
  if(window.VMAX){if(H.spd>VMAX*1.12)window.DOP=false;else if(H.spd<VMAX*.86)window.DOP=true;R.hold('KeyW',...(DOP?['ShiftLeft']:[]))}
  let g=ZIEMIA(n);for(const s of [.25,.5,.9,1.4,2]){const q=H.pos.clone().addScaledVector(f,v*s).sub(b.ctr).normalize();g=Math.max(g,ZIEMIA(q)-v*s*.04)}
  // docelowa prędkość pionowa z błędu wysokości (łagodnie przy dużym błędzie), nos liczony z prędkości; opadanie z grawitacji wyrównuje pomiar
  const err=alt-(r-g),dt=h/60,vr=(H.gv.dot(n)),chce=Math.max(-150,Math.min(err>2000?900:260,err*1.6)),nosc=Math.asin(Math.max(-.5,Math.min(.9,(chce-vr)/Math.max(150,H.spd)))),nose=Math.asin(Math.max(-1,Math.min(1,f.dot(n)))),p=Math.max(-1.7,Math.min(1.7,(nosc-nose)*5));
  let y=0;if(typeof cel==='number')y=cel;else if(cel){const c=cel().sub(H.pos);c.addScaledVector(n,-c.dot(n)).normalize();const e=f.clone().addScaledVector(n,-f.dot(n)).normalize(),x=V().crossVectors(n,e);window.BLAD=Math.atan2(c.dot(x),c.dot(e));y=Math.max(-1.3,Math.min(1.3,window.BLAD*2.2*k))}
  B.mouse(-y*dt/.0021,-p*dt/.0021)}})()`;
const startLotu=`async()=>{window.__DIR?.open(false);${pilot};const {H,THREE:T}=G,b=R.P('ZIELONA'),s=(b.sun||G.sunDir).clone().normalize(),V=()=>new T.Vector3();
 // dolina górska przy brzegu: droga do morza niżej niż oba zbocza
 const h=n=>(F.tH(b,n,true)-b.sea)*b.R;let best=null;const e1=V().set(.3,1,.2).cross(s).normalize(),e2=V().crossVectors(s,e1);let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 for(let i=0;i<5000;i++){const a=rnd()*6.283,t=.5+.55*rnd(),n=s.clone().multiplyScalar(Math.cos(t)).addScaledVector(e1,Math.sin(t)*Math.cos(a)).addScaledVector(e2,Math.sin(t)*Math.sin(a)),z=h(n);if(z<25||z>240)continue;
  const w=rnd()*6.283,u=V().crossVectors(n,V().set(.2,.9,.4)).normalize(),q=V().crossVectors(n,u),d=u.multiplyScalar(Math.cos(w)).addScaledVector(q,Math.sin(w)),x=V().crossVectors(d,n);let k=0,sea=0;
  for(let j=1;j<=10;j++){const p=n.clone().addScaledVector(d,j*420/b.R).normalize(),c=h(p),l=h(p.clone().addScaledVector(x,420/b.R).normalize()),m=h(p.clone().addScaledVector(x,-420/b.R).normalize());if(j<=6)k+=Math.min(260,Math.min(l,m)-c)-(c>z+120?200:0);else if(c<-4)sea++}
  if(sea>=3&&(!best||k>best.k))best={k,n,d,z}}
 window.TRASA=best;F.restorePos({pl:b.n,rel:best.n.clone().multiplyScalar(1.02).toArray(),landed:true,h:1});await R.until(()=>F.landed===b,40);
 const look=()=>{const n=H.pos.clone().sub(b.ctr).normalize();return best.d.clone().addScaledVector(n,-best.d.dot(n)).normalize()};
 for(let i=0;i<60;i++){const v=look().transformDirection(G.camera.matrixWorldInverse);if(Math.abs(Math.atan2(v.x,-v.z))<.05)break;R.aim(()=>G.camera.position.clone().addScaledVector(look(),500).addScaledVector(H.pos.clone().sub(b.ctr).normalize(),-30));await R.step()}
 F.weather.set('cloudy',true);await R.sec(4)}`;
const lotSloneczny=`async()=>{const {H,S,THREE:T}=G,b=F.near||F.landed,say=(t,x)=>R.say(t,{...(x!==undefined?{x}:{}),stan:F.flightState.state,v:Math.round(__MS.flight.sig.speed),wys:Math.round(WYS()),hp:Math.round(S.hp)});
 const at=(m,side=0)=>()=>{const n=TRASA.n,x=new T.Vector3().crossVectors(TRASA.d,n),p=n.clone().addScaledVector(TRASA.d,m/b.R).addScaledVector(x,side/b.R).normalize();return p.multiplyScalar(b.R*(1+b.sea)).add(b.ctr)},czas=async(s,f)=>{const e=performance.now()+s*1000;let t=performance.now()+500;while(performance.now()<e){await R.sec(.02,f)}};
 const za=m=>H.pos.clone().sub(b.ctr).normalize().sub(TRASA.n).dot(TRASA.d)*b.R>m;
 await R.sec(1.5);say('start z doliny');await R.tap('KeyE');await R.sec(.4);R.hold('KeyW','ShiftLeft');await R.sec(.5);
 say('dolina');window.VMAX=0;window.DOP=true;const w=PILOT(75,at(9000));for(let i=0;i<700&&!za(2600);i++)await R.sec(.02,w);
 say('nad wodą');const n1=PILOT(24,at(14000));let ok=0;for(let i=0;i<230;i++){await R.sec(.02,n1);if(WYS()<32)ok++}
 say('skręty nisko nad wodą',ok);await R.sec(1.2,PILOT(34,.8));await R.sec(1.5,PILOT(34,-.9));await R.sec(.5,PILOT(30,0));
 say('zwrot ku klifom');await R.sec(1.4,PILOT(60,1.3));await R.sec(3.4,PILOT(85,at(1300,800)));say('przy klifach');await R.sec(1,PILOT(85,1));await R.sec(1,PILOT(85,-1));
 say('w górę, przez chmury');VMAX=0;R.hold('KeyW','ShiftLeft');const up=PILOT(9e4,0),end=performance.now()+26000;while(performance.now()<end&&WYS()<b.R*.55)await R.sec(.03,up);
 say('orbita');R.hold('KeyW');await R.sec(1.5);R.hold();const v=()=>b.ctr;await R.sec(2.6,()=>R.aim(v,.05,.02));say('koniec');return {hp:Math.round(S.hp),wys:Math.round(WYS()),przezOknoWody:ok}}`;
module.exports={
 'lot-sloneczny':{opis:'start w dolinie ZIELONEJ, nisko nad wodą, klify, chmury, orbita; jedno ujęcie',ulatwienia:['miejsce startu','wybrana pogoda: pochmurno'],przygotuj:startLotu,graj:lotSloneczny},
};
