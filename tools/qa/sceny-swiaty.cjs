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
// punkty w układzie osady NEMEI (x w prawo traktu, z wzdłuż traktu do lasu)
const osadaNemei=`window.LAS=(()=>{const T=G.THREE,H=G.H,V=()=>new T.Vector3(),N=R.P('NEMEA'),s=N.sites[0],so=V().crossVectors(s.east,s.axis),p=(x,z,h=0)=>{const d=V().addScaledVector(s.axis,N.R*1.013).addScaledVector(s.east,x).addScaledVector(so,z).normalize();return d.clone().multiplyScalar(F.heightAt(N,d)+h).add(N.ctr)};
 const L={N,p,stan(x,z,tx,tz){const q=p(x,z,1),n=q.clone().sub(N.ctr).normalize();H.pos.copy(q);H.gv.setScalar(0);H.spd=0;F.gy=undefined;F.ja=F.jv=0;F.hd.copy(p(tx,tz)).sub(q).projectOnPlane(n).normalize()},
  // idzie do punktu, patrząc na cel (domyślnie ten sam punkt); mysz i klawisze jak u gracza
  async do(x,z,o={}){const c=p(x,z,5),pt=o.patrz,e=performance.now()+(o.t||14)*1000;R.hold('KeyW',...(o.bieg?['ShiftLeft']:[]));while(performance.now()<e&&H.pos.distanceTo(p(x,z,1))>(o.r||6))await R.sec(.02,k=>R.turn(pt?pt():c,.05*k));if(!o.dalej)R.hold()},
  async patrz(f,t){await R.sec(t,k=>{const q=f();if(q)R.aim(()=>q,.035*k,.012)})}};return L})()`;
const startDzungli=`async()=>{window.__DIR?.open(false);F.life.travel(0);await R.until(()=>F.landed&&!F.life.trip&&F.life.zone?.people?.length,60);await R.until(()=>F.life.zone?.las,25);${osadaNemei};${pilot};F.life.hour(6.15);F.weather.set('mist',true);await R.sec(4);LAS.stan(-6,300,-10,240);G.S.sword=false;await R.sec(6)}`;
const dzungla=`async()=>{const {H,S}=G,L=LAS,Z=()=>F.life.zone,say=(t,x)=>R.say(t,{...(x||{}),godz:+(L.N.hour??0).toFixed(1),pogoda:F.weather.state,mokro:+F.weather.now.wet.toFixed(2),stado:{pije:Z().herd.stats.drinks,poploch:Z().herd.stats.panics,czaty:Z().herd.stats.watches},hp:Math.round(S.hp)});
 const pack=()=>Z().herd.packs.find(p=>p.water),pijacy=()=>{const p=pack();const o=p&&(p.m.find(o=>o.sip)||p.m[0]);return o?.world},kot=()=>Z().people.filter(o=>o.hostile&&!o.raid&&o.hp>0&&o.world).sort((a,b)=>R.dist(a.world)-R.dist(b.world))[0];
 say('świt w lesie');await R.sec(1);await L.do(-10,240,{dalej:1});say('ścieżka');await L.do(-14,212);
 const k=kot();say('drapieżnik w oddali',{odl:k&&Math.round(R.dist(k.world)),patrzy:!!(k?.spy>0)});await L.patrz(()=>kot()?.world,3.4);
 await L.do(-40,190,{dalej:1});say('zwierzę u wodopoju',{odl:Math.round(R.dist(pijacy()||H.pos))});await L.do(-42,178,{patrz:()=>pijacy()||L.p(-57,125,4)});await L.patrz(pijacy,5);
 say('zaczyna padać');F.weather.set('rain');await L.patrz(pijacy,7);say('mokro');await L.do(-50,192,{patrz:()=>L.p(-60,250,8)});await R.sec(3);say('grzmot');F.weather.set('storm');await L.patrz(()=>pack()?.m[1]?.world,7);say('las w ulewie');
 await L.do(-40,206,{patrz:()=>L.p(4,300,10)});await R.sec(1.5);say('przejaśnia się');F.weather.set('clear');await L.patrz(()=>L.p(4,300,26),6);say('start przez korony');await R.tap('KeyE');await R.sec(.4);R.hold('KeyW','ShiftLeft');window.VMAX=380;window.DOP=true;await R.sec(6,PILOT(190,.12));say('nad lasem',{wys:Math.round(WYS()),wLocie:!F.landed});await R.sec(6,PILOT(165,-.14));VMAX=0;R.hold('KeyW','ShiftLeft');await R.sec(3,PILOT(900,0));say('w górę',{wys:Math.round(WYS()),wLocie:!F.landed});return {hp:Math.round(S.hp),...Z()?.herd.stats}}`;
const startPolowania=`async()=>{window.__DIR?.open(false);F.life.travel(0);await R.until(()=>F.landed&&!F.life.trip&&F.life.zone?.people?.length,60);await R.until(()=>F.life.zone?.las,25);${osadaNemei};F.life.hour(9.2);F.weather.set('clear',true);
 const k=F.life.zone.people.filter(o=>o.hostile&&!o.raid&&o.hp>0).sort((a,b)=>Math.hypot(a.home.x,a.home.z-190)-Math.hypot(b.home.x,b.home.z-190))[0];window.KOT=k;const d=Math.hypot(k.home.x,k.home.z)||1;await R.sec(4);const kx=k.home.x,kz=k.home.z;LAS.stan(kx*(1+150/d),kz*(1+150/d),kx,kz);B.key('Digit1');await R.sec(1.5)}`;
const polowanie=`async()=>{const {H,S}=G,Z=()=>F.life.zone,st=F.style.st.count,n0={...st},c0={...F.contact.stats},say=(t,x)=>R.say(t,{...(x||{}),hp:Math.round(S.hp)});
 const koty=()=>Z().people.filter(o=>o.hostile&&!o.raid&&!o.person&&o.hp>0&&o.world&&!F.deaths.lying(o)).sort((a,b)=>R.dist(a.world)-R.dist(b.world)),cel=()=>koty()[0],ku=k=>{const t=koty().find(o=>o.warn>0&&R.dist(o.world)<34)||cel();if(t)B.turn(t.world,.13*k)};
 say('trop',{odl:Math.round(R.dist(KOT.world||H.pos))});await R.until(()=>{const c=cel();return c&&(R.dist(c.world)<46||c.mind?.st>1)},16,k=>{ku(k*.6);R.hold('KeyW')});R.hold();say('drapieżnik widzi bohatera',{odl:Math.round(R.dist(cel()?.world||H.pos))});
 let tura=0,padlo=0;const koniec=performance.now()+70000;
 // pierwsze starcie: bohater czeka na atak i odpowiada unikiem, potem paradą; dopiero potem atakuje
 for(const co of ['unik','parada','unik']){if(!await R.until(()=>koty().some(o=>o.warn>0&&o.warn<(co==='parada'?.2:.26)&&R.dist(o.world)<30),9,k=>{ku(k);const t=cel();R.hold(...(t&&R.dist(t.world)>26&&!(t.warn>0)?['KeyW']:[]))}))continue;R.hold();say(co);
  if(co==='parada'){await R.tap('KeyF',50);await R.sec(.4,ku)}else{const bok=tura++%2?'KeyA':'KeyD';B.down(bok);B.key('KeyX');await R.sec(.16,ku);B.up(bok);await R.sec(.3,ku)}
  if(F.style.st.counter>0){say('kontra');await R.click();await R.sec(.8,ku)}else await R.sec(.4,ku)}
 while(performance.now()<koniec&&!S.over&&S.hp>18&&padlo<2){const t=cel();if(!t||R.dist(t.world)>320)break;const d=R.dist(t.world),h0=t.hp;
  const z=koty().find(o=>o.warn>0&&o.warn<.24&&R.dist(o.world)<28);
  if(z){tura++;if(tura%3===0){say('parada');await R.tap('KeyF',50);await R.sec(.35,ku)}else{const bok=tura%2?'KeyA':'KeyD';say('unik');B.down(bok);B.key('KeyX');await R.sec(.16,ku);B.up(bok);await R.sec(.26,ku)}
   if(F.style.st.counter>0){say('kontra');await R.click();await R.sec(.7,ku)}continue}
  if(koty().some(o=>o.warn>0&&R.dist(o.world)<34)){R.hold();await R.sec(.02,ku);continue}
  if(d>14){R.hold('KeyW');await R.sec(.05,ku)}else{R.hold();await R.click(0,50);await R.sec(.36,ku)}
  if(t.hp<=0){padlo++;R.hold();say('drapieżnik pada',{ktory:padlo});await R.sec(2.4)}}
 R.hold();await R.sec(2);const c=F.contact.stats;return {padlo,uniki:st.dodge-n0.dodge,parady:st.parry-n0.parry,trafienia:c.hits-c0.hits,pudla:c.misses-c0.misses,hp:Math.round(S.hp),koniec:S.over}}`;
module.exports={
 'polowanie':{opis:'spotkanie z drapieżnikiem NEMEI w lesie: czaty, okrążanie, zapowiedź i skok, unik, parada, kontra, trafienia, śmierć; jedno ujęcie',ulatwienia:['miejsce startu 105 j. od legowiska','godzina 9:12, pogodnie','miecz w dłoni od początku'],przygotuj:startPolowania,graj:polowanie},
 'zywa-dzungla':{opis:'świt w lesie NEMEI: drapieżnik na czatach, zwierzę u wodopoju, deszcz, burza, start przez korony; jedno ujęcie',ulatwienia:['miejsce startu','godzina 6:15 i kolejność pogody wybrane','bez obrażeń wyłączonych: życie jak w grze'],przygotuj:startDzungli,graj:dzungla},
 'lot-sloneczny':{opis:'start w dolinie ZIELONEJ, nisko nad wodą, klify, chmury, orbita; jedno ujęcie',ulatwienia:['miejsce startu','wybrana pogoda: pochmurno'],przygotuj:startLotu,graj:lotSloneczny},
};
Object.defineProperty(module.exports,'pilot',{value:pilot}); // wspólny pilot, nie scena (sceny-doliny.cjs)
