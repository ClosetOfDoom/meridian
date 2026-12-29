'use strict';
/* SZEŚĆ ŚWIATÓW: z orbity przez atmosferę do odkrywalnego miejsca, lądowanie, marsz, odlot w próżnię; każdy świat jednym ujęciem, bez cięć.
   SCENY=./sceny-etap.cjs node tools/qa/nagraj.cjs "<url>" swiat-nemea plik.mp4   (swiat-zielona, swiat-lodowa, swiat-piaskowa, swiat-sarga, swiat-velin) */
const scena=(pl,geo,godzina)=>({opis:pl+': wejście z orbity w atmosferę, niski lot, lądowanie przy miejscu, marsz, odlot; jedno ujęcie',
 ulatwienia:['miejsce startu na orbicie nad '+geo,...(godzina?['godzina '+godzina+' wybrana przed nagraniem']:[]),'pogodnie od wejścia w atmosferę','bohater steruje się sam według punktów'],
 przygotuj:`async()=>{const b=R.P('${pl}'),m=F.miejsca.of(b).find(m=>m.geo==='${geo}');window.CEL={b,m,na:(x,z,h)=>{const d=m.n.clone().multiplyScalar(b.R).addScaledVector(m.X,x).addScaledVector(m.Z,z).normalize();return b.ctr.clone().addScaledVector(d,F.heightAt(b,d)+h)}};
  R.place(b.ctr.clone().addScaledVector(m.n.clone().addScaledVector(m.Z,.16).normalize(),b.R*1.30),CEL.na(0,900,300));await R.sec(1.5);R.place(H0(),CEL.na(0,900,300));function H0(){return b.ctr.clone().addScaledVector(m.n.clone().addScaledVector(m.Z,.16).normalize(),b.R*1.30)}}`,
 graj:`async()=>{const {H,S}=G,{b,m,na}=CEL,wys=()=>{const d=H.pos.clone().sub(b.ctr),r=d.length();return r-F.heightAt(b,d.normalize())};
  if(S.hover)B.key('Space');
  const lec=async(get,stop,t,szybko)=>R.until(()=>R.dist(get())<stop,t,k=>{R.hold('KeyW',...(szybko(R.dist(get()))?['ShiftLeft']:[]));R.aim(get,.07*k)});
  R.say('wejście w atmosferę',{wys:Math.round(wys())});await lec(()=>na(0,1100,820),620,24,d=>d>3200);if(!S.hover)B.key('Space');F.weather?.set('clear',true);
  ${godzina?`F.life.hour?.(${godzina});`:''}R.say('niski lot',{wys:Math.round(wys()),powietrze:F.air?.layer});await R.kadr('${pl}-lot');
  await lec(()=>na(0,m.r+210,Math.max(m.H+90,440)),80,9,()=>false);R.hold();
  await R.sec(1.6,k=>R.aim(()=>na(0,0,m.H*.35),.09*k));R.say('nad miejscem',{nazwa:m.name,wys:Math.round(wys())});await R.kadr('${pl}-miejsce');
  B.key('Space');await R.until(()=>wys()<5,9,k=>{B.turn(m.n.clone().multiplyScalar(b.R).add(b.ctr),.05*k)});R.say('lądowanie',{wys:+wys().toFixed(1),stoi:!!F.landed});await R.sec(1);
  const p0=H.pos.clone();R.say('marsz');await R.go(()=>na(0,m.r*.75,2),14,28,60);R.say('przy miejscu',{przeszedl:Math.round(H.pos.distanceTo(p0))});await R.kadr('${pl}-marsz');
  await R.sec(5,k=>B.mouse(5*k,-.4*k));await R.sec(1.5);
  R.say('odlot');B.key('KeyE');await R.sec(1.2);const wyj=H.pos.clone().sub(b.ctr).normalize().addScaledVector(m.Z,.35).normalize().multiplyScalar(b.R*1.6).add(b.ctr);
  if(S.hover)B.key('Space');await R.until(()=>(H.pos.distanceTo(b.ctr)/b.R)>1.33,20,k=>{R.hold('KeyW','ShiftLeft');R.aim(()=>wyj,.05*k)});R.hold();R.say('próżnia',{R:+(H.pos.distanceTo(b.ctr)/b.R).toFixed(2)});
  await R.sec(2.5,k=>R.aim(()=>b.ctr,.06*k));await R.kadr('${pl}-odlot');return {miejsce:m.name,hp:Math.round(S.hp),koniec:S.over}}`});
module.exports={
 'swiat-nemea':scena('NEMEA','idol0',9),'swiat-zielona':scena('ZIELONA','pramatka0'),'swiat-lodowa':scena('LODOWA','lodospad0'),
 'swiat-piaskowa':scena('PIASKOWA','oaza0'),'swiat-sarga':scena('SARGA','katedra0',10),'swiat-velin':scena('VELIN','latarnia0',10)};
