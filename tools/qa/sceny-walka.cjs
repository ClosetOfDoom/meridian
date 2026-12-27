'use strict';
/* Nagrania etapu „czucie gry i walka” (SCENY=./sceny-walka.cjs node tools/qa/nagraj.cjs <url> <scena> plik.mp4). Nagrywać bez ?dev=1.
   demo    jedno ciągłe ujęcie, zwykłe zasady: bez nietykalności, uzupełniania życia, przenoszenia bohatera i cięć; narzędzia tylko przed startem nagrania
   kamera  diagnostyka kolizji kamery: pełne obroty przy ścianach, w przejściu, przy pniu
   miecz   diagnostyka zasięgu: cel na 14, 22, 30 i 45 j., trzy cele, cel za ścianą; włączony podgląd brył kontaktu */
const {pilot}=require('./sceny-swiaty.cjs');
// demo zaczyna o świcie: doba na NEMEI trwa ok. 7 minut, więc całe ujęcie mieści się w dniu
const osadaRano=`async()=>{${pilot};F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'));await R.until(()=>F.landed&&!F.life.trip&&F.life.zone?.people?.length,60);await R.sec(4);F.life.hour(6.6);F.weather.set('clear',true);B.key('Digit1');await R.sec(1)}`;
const osada=async()=>{F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'));await R.until(()=>F.landed&&!F.life.trip&&F.life.zone?.people?.length,60);await R.sec(4);F.life.hour(10);B.key('Digit1');await R.sec(1)};
module.exports={
 demo:{opis:'chód, sprint, zmiany kierunku, przejście między domami, las, prawdziwy najazd, serie, pudła, blok, parada, unik, strzał, start, szybki lot, lądowanie',ulatwienia:['początek w osadzie NEMEI o godzinie 6:36, pogodnie (ustawione przed nagraniem)'],przygotuj:osadaRano,graj:async()=>{
  const {H,S}=G,mow=(m,d)=>R.say(m,{zycie:Math.round(S.hp),...d}),up=()=>H.pos.clone().sub(F.landed.ctr).normalize(),Z=()=>F.life.zone,hp0=S.hp,p0={...F.style.st.count},q0={...F.aureola.st.count},c0={...F.contact.stats},st=F.style.st.count,sh=F.aureola.st.count,W=F.W;
  const turn=(sec,v)=>R.sec(sec,k=>{B.mouse(v*k,0);straz()});
  const near=()=>(Z()?.people||[]).filter(o=>o.hostile&&!o.person&&o.hp>0&&o.world&&!F.deaths.lying(o)).sort((a,b)=>R.dist(a.world)-R.dist(b.world));
  // obrona: bohater stoi przodem do najbliższego i odpowiada na zapowiedzi ciosów (paradą, blokiem, unikiem), potem kontra
  const warned=r=>near().find(o=>o.warn>0&&o.warn<r&&R.dist(o.world)<26),face=k=>{const l=near();if(l[0]){const t=l.find(o=>o.warn>0)||l[0];B.turn(t.world,.2*k)}};
  const obrona=async(co,n)=>{for(let i=0;i<n&&near().length&&!S.over&&S.hp>30;i++){mow(co);const r=co==='blok tarczą'?.55:.22;if(!await R.until(()=>warned(r),6,k=>{face(k);if(r>.3||co!=='parada')return;straz()}))return;
   if(co==='parada'){await R.tap('KeyF',50);await R.sec(.4,face);if(F.style.st.counter>0){mow('kontra');await R.click();await R.sec(.8,face)}}
   else if(co==='blok tarczą'){B.down('KeyF');await R.sec(.9,face);B.up('KeyF');await R.sec(.2,face)}
   else{B.down(i%2?'KeyA':'KeyD');B.key('KeyX');await R.sec(.15);B.up(i%2?'KeyA':'KeyD');await R.sec(.3,face);if(F.style.st.counter>0){mow('kontra po uniku');await R.click();await R.sec(.8,face)}}}};
  const atak=async(sek,zostaw=0)=>{const end=performance.now()+sek*1000;let k=0;while(performance.now()<end&&!S.over){const l=near();if(l.length<=zostaw)break;const t=l[0],d=R.dist(t.world);
   if(warned(.22)){await R.tap('KeyF',50);await R.sec(.25,face);continue}
   if(d>15){R.hold('KeyW',...(d>45?['ShiftLeft']:[]));await R.sec(.1,q=>B.turn(t.world,.16*q))}
   else{R.hold();await R.click(0,50);await R.sec(++k%3?.34:.7,q=>B.turn(t.world,.16*q))}}R.hold()};
  // w marszu bot też odpowiada na zapowiedź ciosu (parada), jak gracz
  let pt=0;const straz=()=>{const n=performance.now();if(n>pt&&warned(.2)){pt=n+950;B.key('KeyF')}};
  // ——— ruch ———
  mow('chód');R.hold('KeyW','ControlLeft');await turn(7,1);
  // drapieżnik z pobliskiego legowiska zwykle sam wychodzi bohaterowi naprzeciw: pierwsza prawdziwa walka
  const kot=()=>near().filter(o=>!o.raid)[0];if(kot()){R.hold();if(R.dist(kot().world)>46){mow('strzały z daleka');B.btn(2,true);await R.sec(.7,()=>kot()&&R.aim(()=>kot()?.world));B.btn(0,true);await R.sec(1.1,()=>kot()&&R.aim(()=>kot()?.world));B.btn(0,false);B.btn(2,false);await R.sec(.3)}
   if(await R.until(()=>near().some(o=>R.dist(o.world)<34),14,k=>{const c=kot();if(c){B.turn(c.world,.2*k);R.hold(...(R.dist(c.world)>60?['KeyW']:[]))}})){R.hold();mow('drapieżnik');await obrona('parada',1);await obrona('unik',1);mow('serie');await atak(25);mow('po walce');await R.sec(1.2)}}
  // płaszczka nurkująca nad osadą: oswojenie światłem (Q), potem krąży obok i powoli leczy
  {const res=F.res;mow('światło Q: oswajanie płaszczki');B.down('KeyQ');const ok=await R.until(()=>F.res>=res+12,14,()=>straz());B.up('KeyQ');await R.sec(.8,straz);mow(ok?'płaszczka oswojona':'płaszczka nie podleciała')}
  mow('bieg i zmiany kierunku');R.hold('KeyW');await turn(2.5,-2);R.hold('KeyW','KeyD');await turn(1.4,0);R.hold('KeyW','KeyA');await turn(1.4,0);R.hold('KeyS');await turn(1.2,0);
  mow('sprint');R.hold('KeyW','ShiftLeft');await turn(4,1.5);R.hold();await R.sec(1);
  // ——— ciasne przejście i ściana: pełny obrót kamery ———
  const c=F.landed.col,o=[];for(let k=0;k<c.length;k+=5)if(c[k+3]>=6&&c[k+4]>18&&c[k+4]<80)o.push({p:R.V(c[k],c[k+1],c[k+2]),r:c[k+3]});o.sort((a,b)=>R.dist(a.p)-R.dist(b.p));
  if(o[0]){mow('przy ścianie domu, obrót 360°');const b=o[0],goal=()=>b.p.clone().add(H.pos.clone().sub(b.p).projectOnPlane(up()).setLength(b.r+4));await R.go(goal,3,12);R.hold();await turn(6.2,8);}
  if(o[1]){mow('między domami');const m=()=>o[0].p.clone().add(o[1].p).multiplyScalar(.5);await R.go(m,7,12);R.hold();await turn(3,-7)}
  // ——— las ———
  mow('las');let far=null,fd=0;for(let k=0;k<c.length;k+=5)if(c[k+3]<6&&c[k+3]>.8){const p=R.V(c[k],c[k+1],c[k+2]),d=R.dist(p);if(d>60&&d<170&&d>fd){fd=d;far=p}}
  if(far){await R.go(()=>far,9,14);R.hold();await turn(4,6)}
  // ——— najazd: zwykłe wezwanie klawiszem 7 u wodza ———
  mow('powrót do wodza');await R.go(()=>Z().people[0].world,14,30,30);R.hold();await R.sec(.6);B.key('Digit7');await R.sec(1.2);mow('najazd',{wrogow:near().filter(o=>o.raid).length,zycie:Math.round(S.hp)});
  const n0={...st},b0={...sh};let hits0=F.contact.stats.hits,miss0=F.contact.stats.misses;
  // ciosy w powietrze: pudło brzmi i wygląda inaczej
  await R.click();await R.sec(.5);await R.click();await R.sec(.9);
  // naprzeciw najeźdźcom: przy strażniku osady odbierają mu odporność i obrona przepada
  const raid=()=>near().filter(o=>o.raid);mow('naprzeciw najeźdźcom');await R.until(()=>!raid().length||R.dist(raid()[0].world)<26,14,k=>{const t=raid()[0];if(t)B.turn(t.world,.14*k);R.hold('KeyW',...(t&&R.dist(t.world)>45?['ShiftLeft']:[]))});R.hold();
  await obrona('parada',1);mow('serie');await atak(16,2);await obrona('blok tarczą',1);await atak(16,1);await obrona('unik',1);await obrona('parada',1);await atak(40);
  R.hold();mow('koniec najazdu',{trafienia:F.contact.stats.hits-hits0,pudla:F.contact.stats.misses-miss0,parady:st.parry-n0.parry,kroki:st.step-n0.step,idealneUniki:st.dodge-n0.dodge,bloki:sh.block-b0.block+(sh.perfect-b0.perfect),zycie:Math.round(S.hp),zostalo:near().length});await R.sec(2);
  if(S.over)return {przegrana:true};
  // ——— Korona i Supernowa w pustce ———
  mow('pełna seria: Świt, Zenit, Korona');await R.click();await R.sec(.45);await R.click();await R.sec(.6);await R.click();await R.sec(1.3);
  // ——— start, lot, lądowanie ———
  mow('start');const home=F.landed;B.key('KeyE');await R.until(()=>!F.landed,12);await R.sec(1.2);if(S.hover)B.key('Space');R.hold('KeyW');await R.sec(1.2,k=>B.mouse(0,-3*k));
  // nisko nad puszczą na dopalaczu (bez dopalacza niski lot kończy się lądowaniem), ok. 170 j. nad gruntem, łagodny łuk
  mow('nisko nad koronami');window.VMAX=430;window.DOP=true;
  await R.sec(7,PILOT(170,.10));await R.sec(6,PILOT(150,-.16));window.VMAX=0;R.hold('KeyW','ShiftLeft');mow('w górę',{wLocie:!F.landed});await R.sec(2,k=>B.mouse(0,-4*k));mow('szybki lot');R.hold('KeyW','ShiftLeft');await R.sec(12,k=>B.mouse(1.6*k,-.5*k));mow('beczki i zwroty');R.hold('KeyW','ShiftLeft','KeyA');await R.sec(1.5);R.hold('KeyW','ShiftLeft','KeyD');await R.sec(1.5);
  mow('powrót i lądowanie',{wLocie:!F.landed,wys:Math.round(F.alt||0)});R.hold('KeyW');const back=await R.until(()=>F.landed,60,k=>{const d=R.dist(home.ctr)-home.R;R.hold('KeyW',...(d>6000?['ShiftLeft']:[]));B.turn(home.ctr,.07*k)});R.hold();await R.sec(2.5);
  // ——— dzicz po lądowaniu: marsz, bieg między pniami, broń dystansowa i naładowane cięcie w olbrzyma, walka, jeśli ktoś przyjdzie ———
  if(back){mow('marsz przez dzicz');await R.until(()=>Z()?.las,6);R.hold('KeyW');await turn(5,.7);mow('sprint między pniami');R.hold('KeyW','ShiftLeft');await turn(5,-.9);mow('skok w biegu');await R.tap('Space');await turn(1.6,0);R.hold('KeyW');await turn(1.5,0);
   const pien=()=>{const c=F.landed.col,l=[];for(let k=0;k<c.length;k+=5){const p=R.V(c[k],c[k+1],c[k+2]),d=R.dist(p);if(c[k+4]>40&&c[k+3]>3&&d>26&&d<110)l.push([d,p.addScaledVector(up(),9)])}return l.sort((a,b)=>a[0]-b[0])[0]?.[1]},cel=pien();R.hold();
   if(cel){const na=k=>{R.aim(()=>cel,.12*k);straz()};mow('broń dystansowa: Błysk',{odl:Math.round(R.dist(cel))});await R.sec(1.2,na);B.btn(2,true);await R.sec(.6,na);B.btn(0,true);await R.sec(1.6,na);B.btn(0,false);
    B.key('Digit3');mow('promień słoneczny');await R.sec(.7,na);B.btn(0,true);await R.sec(1.8,na);B.btn(0,false);await R.sec(.5,na);B.btn(2,false);B.key('Digit1');await R.sec(.6,straz);
    mow('dojście do olbrzyma');await R.go(()=>cel,13,10);R.hold();mow('naładowane cięcie');await R.sec(.4,k=>B.turn(cel,.2*k));B.btn(0,true);await R.sec(1.5,k=>B.turn(cel,.1*k));B.btn(0,false);await R.sec(1.4,straz);await R.click();await R.sec(.45);await R.click();await R.sec(.6);await R.click();await R.sec(1.3)}
   if(near()[0]&&R.dist(near()[0].world)<140){mow('drapieżnik w dziczy');await obrona('parada',2);await atak(18)}
   mow('zwroty i spojrzenie w korony');R.hold('KeyW');await turn(3,1.6);await turn(3,-1.6);R.hold();await R.sec(2.2,k=>B.mouse(1.2*k,-2*k));await R.sec(2.4,k=>B.mouse(1.2*k,1.6*k));mow('koniec',{czas:1})}
  return {wyladowal:back,parady:st.parry-p0.parry,kroki:st.step-p0.step,idealneUniki:st.dodge-p0.dodge,kontry:st.counter-p0.counter,bloki:sh.block-q0.block,idealneBloki:sh.perfect-q0.perfect,trafienia:F.contact.stats.hits-c0.hits,pudla:F.contact.stats.misses-c0.misses,zostaloWrogow:near().length,zycie:[Math.round(hp0),Math.round(S.hp)]}}},
 kamera:{opis:'kolizje kamery: pełny obrót przy dwóch ścianach, w najwęższym przejściu, przy najgrubszym pniu, bieg wzdłuż domów',ulatwienia:['bohater ustawiany w miejscach pomiaru'],przygotuj:osada,graj:async()=>{
  const {H,THREE:T}=G,put=(p,a)=>{const b=F.landed,n=p.clone().sub(b.ctr).normalize();H.pos.copy(b.ctr).addScaledVector(n,(F.floorAt||F.heightAt)(b,n)+1.1);F.ja=F.jv=0;F.gy=undefined;H.gv.setScalar(0);F.hd.copy(a).projectOnPlane(n).normalize()};
  const spin=async(m,s=7)=>{R.say(m);await R.sec(.8);const t0=F.hd.clone();let sum=0;await R.until(()=>sum>=6.4,20,k=>{B.mouse(7.5*k,0);sum+=7.5*k*.0021});await R.sec(.6)};
  const c=F.landed.col,o=[];let tr=null;for(let k=0;k<c.length;k+=5){const q={p:R.V(c[k],c[k+1],c[k+2]),r:c[k+3]};if(q.r>=6&&c[k+4]>18&&c[k+4]<80)o.push(q);else if(q.r<6&&(!tr||q.r>tr.r))tr=q}o.sort((a,b)=>R.dist(a.p)-R.dist(b.p));let gap=null,gd=1e9;for(const x of o)for(const y of o)if(x!==y){const d=x.p.distanceTo(y.p)-x.r-y.r;if(d>5.6&&d<gd){gd=d;gap=[x,y]}}
  for(const [i,s] of [[0,0],[1,2.1]]){const n=o[i].p.clone().sub(F.landed.ctr).normalize(),d=R.V(1,0,0).projectOnPlane(n).normalize().applyAxisAngle(n,s);put(o[i].p.clone().addScaledVector(d,o[i].r+3),d);await spin('ściana domu '+(i+1)+', 3 j. od muru')}
  if(gap){const [x,y]=gap,d=y.p.clone().sub(x.p),l=d.length();d.normalize();put(x.p.clone().addScaledVector(d,x.r+(l-x.r-y.r)/2),d.clone().cross(x.p.clone().sub(F.landed.ctr).normalize()));await spin('przejście '+gd.toFixed(0)+' j. między domami');R.say('bieg przejściem');R.hold('KeyW');await R.sec(1.6);R.hold('KeyS');await R.sec(1.6);R.hold()}
  if(tr){const n=tr.p.clone().sub(F.landed.ctr).normalize(),d=R.V(1,0,0).projectOnPlane(n).normalize();put(tr.p.clone().addScaledVector(d,tr.r+2.8),d);await spin('najgrubszy pień')}
  return {domy:o.length,przejscie:+gd.toFixed(1)}}},
 miecz:{opis:'zasięg miecza: bryły klingi (żółte), fali (błękit), cele (zielone, trafione czerwone)',ulatwienia:['podgląd brył','cel ustawiany w zmierzonej odległości i nieśmiertelny','bohater nietykalny','część w tempie 25%'],przygotuj:async()=>{F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'));await R.until(()=>F.landed&&!F.life.trip&&F.life.zone?.people?.length,60);await R.sec(3);F.life.hour(12);F.contact.debug(true)},graj:async()=>{
  const {H,S}=G,Z=F.life.zone,foes=Z.people.filter(o=>!o.person&&o.hp>0).slice(0,3),up=()=>H.pos.clone().sub(F.landed.ctr).normalize(),dir=()=>G.camera.getWorldDirection(R.V()).projectOnPlane(up()).normalize();let pos=[];
  const keep=()=>{S.hp=100;H.inv=9;Z.people.forEach(o=>{if(!foes.includes(o)&&!o.person&&o.hp>0&&R.dist(o.world)<70)o.stun=.3});foes.forEach((o,i)=>{const w=pos[i]||H.pos.clone().addScaledVector(dir(),-300),l=w.clone().applyMatrix4(Z.frame.clone().invert());o.x=l.x;o.z=l.z;o.stun=.3;o.hp=99})};
  const at=(d,s=0)=>H.pos.clone().addScaledVector(dir(),d).addScaledVector(dir().cross(up()),s);const res={};
  const cut=async(id,n,sp=1)=>{F.contact.log.length=0;await R.sec(.5,keep);R.speed=sp;F.duel.start(id);await R.sec(1/sp,keep);R.speed=1;const h=[...new Set(F.contact.log.filter(l=>l.how!=='blocked'&&foes.includes(l.o)).map(l=>l.how+' '+l.d+' j.'))];res[n]=h;R.say(n,h.length?h:'brak trafienia')};
  for(const D of [14,22,30,45]){pos=[at(D)];await cut('Dawn','Świt, cel '+D+' j.')}
  for(const D of [30,38,45]){pos=[at(D)];await cut('Crown','Korona, cel '+D+' j.')}
  pos=[at(13,-6),at(15,1),at(14,7)];await cut('East','trzy cele, 25%',.25);pos=[at(12),at(50)];await cut('Crown','cel 12 j. i drugi 50 j. za nim, 25%',.25);
  pos=[];await cut('East','pudło, 25%',.25);return res}},
};
