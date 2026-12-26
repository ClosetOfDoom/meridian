'use strict';
/* Sceny kamera i obrona nagrywaj bez ?dev=1 (panel reżysera zasłania kadr).
   Nagrania etapu „płynność i dopracowanie” (SCENY=./sceny-dopracowanie.cjs node tools/qa/nagraj.cjs "<url>/?dev=1" <scena> plik.mp4).
   Prawdziwa gra w czasie rzeczywistym; tempo 25% tylko tam, gdzie scena to ogłasza. */
const start=require('./sceny-postac.cjs').minuta.przygotuj;
const L=['start na równej polanie dziennej strony SARGI','drapieżniki nie atakują','bez HUD'];
const osada=async()=>{F.life.travel(0);await R.until(()=>F.landed&&!F.life.trip&&F.life.zone?.people?.length,60);await R.sec(4);B.key('Digit1');await R.sec(1)};
const bieg=async()=>{F.life.travel(0);await R.until(()=>F.landed&&!F.life.trip&&F.life.zone?.people?.length,60);await R.sec(4)};
module.exports={
 przejscia:{opis:'dziesięć przejść ruchu z ukosa, potem cios w odwrocie i z boku w tempie 25%',ulatwienia:[...L,'kamera inspekcyjna','końcówka w tempie 25%'],przygotuj:start,graj:async()=>{
  __DIR.view('skos');B.key('Digit1');await R.sec(1.2,CISZA);const go=(t,...k)=>{R.hold(...k);return R.sec(t,CISZA)},cut=async()=>{await R.click(0,50);await R.sec(.3)};
  R.say('sprint i nagły stop');await go(1.8,'KeyW','ShiftLeft');await go(1.4);
  R.say('przód, potem tył');await go(1.3,'KeyW');await go(1.3,'KeyS');await go(.8);
  R.say('cios w odwrocie');await go(1,'KeyS');await cut();await go(1.2);
  R.say('bieg bokiem i cios');await go(1,'KeyD');await cut();await go(1.2);
  R.say('cios i unik');await cut();B.down('KeyA');B.key('KeyX');await R.sec(.4);B.up('KeyA');await go(1.2);
  R.say('walka w biegu');R.hold('KeyW');await R.sec(.8,CISZA);for(let i=0;i<4;i++){await cut();await R.sec(.25)}await go(1);
  R.say('zmiana broni w biegu');R.hold('KeyW');for(const k of ['Digit2','Digit3','Digit1']){B.key(k);await R.sec(.9,CISZA)}await go(.8);
  R.say('lądowanie w sprint');B.down('Space');await R.sec(.08);B.up('Space');R.hold('KeyW','ShiftLeft');await R.sec(2.6,CISZA);await go(1.2);
  R.say('tempo 25%: cios w odwrocie, cios z boku');R.speed=.25;for(const k of ['KeyS','KeyD']){R.hold(k);await R.sec(2);await R.click(0,200);R.hold();await R.sec(4.5)}R.speed=1;return {}}},
 lot:{opis:'z lotu w walkę, z zawisu w tarczę',ulatwienia:['start na orbicie NEMEI','bez HUD','kamera inspekcyjna'],przygotuj:require('./sceny-postac.cjs').lot.przygotuj,graj:async()=>{__DIR.view('skos');B.key('Digit1');
  for(const v of ['skos','bok']){__DIR.view(v);R.say('przelot i cios');R.hold('KeyW');await R.sec(1.5);for(let i=0;i<3;i++){await R.click(0,50);await R.sec(.35)}await R.sec(.8);R.hold('KeyS');await R.sec(2);R.hold();
   R.say('zawis i tarcza');await R.sec(1.2);B.down('KeyF');await R.sec(1.8);B.up('KeyF');await R.sec(1.2)}return {}}},
 miecz:{opis:'miecz bez poświaty bloom: postawa z czterech stron, cięcia, cięcia w tempie 25%',ulatwienia:[...L,'bloom i cząstki wyłączone','kamera inspekcyjna','końcówka w tempie 25%'],przygotuj:start,graj:async()=>{B.key('Digit1');
  for(const v of ['skos','bok','przod','tyl']){__DIR.view(v);R.say(v);await R.click(0,50);await R.sec(2.6,CISZA)}
  __DIR.view('skos');R.say('kombinacja');for(let i=0;i<5;i++){await R.click(0,50);await R.sec(.32)}await R.sec(1.4);R.say('tempo 25%');R.speed=.25;for(let i=0;i<3;i++){await R.click(0,200);await R.sec(1.5)}await R.sec(3);R.speed=1;return {}}},
 ...Object.fromEntries(['SARGA','VELIN'].map(pl=>['promien-'+pl.toLowerCase(),{opis:'promień słoneczny na jasnej planecie '+pl+', zwykła kamera gry, trzy odmiany',ulatwienia:L,
  przygotuj:pl==='SARGA'?start:'async()=>{await ('+start+')();const b=R.P("VELIN");F.restorePos({pl:"VELIN",rel:(b.sun||G.sunDir).clone().normalize().multiplyScalar(1.02).toArray(),landed:true,h:1});await R.until(()=>F.landed===b,40);await R.sec(6)}',
  graj:async()=>{__DIR.fx(true);__DIR.view(null);B.key('Digit3');await R.sec(1);
   const shot=async()=>{B.btn(2,true);await R.sec(.5);B.btn(0,true);await R.until(()=>F.W.lz||F.W.lzK>=1,6);await R.sec(.2);B.btn(0,false);R.say('strzał',{ok:await R.until(()=>F.W.lz,2)});await R.until(()=>!F.W.lz,5);B.btn(2,false);await R.sec(.6)};
   for(let i=0;i<3;i++){F.W.tier=i;await shot()}return {pl:F.landed?.n}}}])),
 kamera:{opis:'ustawienia kamery przełączane klawiszem 0 w biegu: zbalansowana, taktyczna, dawna, kinowa',ulatwienia:['przeniesienie do osady NEMEI'],przygotuj:bieg,graj:async()=>{
  const go=(t,...k)=>{R.hold(...k);return R.sec(t,h=>B.mouse(2.2*h,0))};for(let i=0;i<4;i++){const m=await import('./motion/camera-view.js');R.say(m.view.label);await go(3,'KeyW');await go(1.5,'KeyW','ShiftLeft');await go(1.5);B.key('Digit0')}await go(3,'KeyW');await go(1);return {}}},
 obrona:{opis:'obrona osady od pierwszej chwili najazdu: zwykła kamera, HUD, bez montażu',ulatwienia:['najazd wywołany klawiszem 7','bohater wraca do osady po wyborze miejsca','życie bohatera uzupełniane'],przygotuj:osada,graj:async()=>{
  const Z=()=>F.life.zone,raid=()=>Z().people.filter(o=>o.raid&&o.hp>0&&o.world);for(let k=0;k<6&&!raid().length;k++){G.H.pos.copy(Z().people[0].world);G.H.gv.setScalar(0);await R.sec(.1);B.key('Digit7');await R.sec(.3)}R.say('najazd',{ilu:raid().length});
  const aim=()=>{G.S.hp=100;const l=raid();if(!l.length)return -1;const n=G.H.pos.clone().sub(F.landed.ctr).normalize();let b=null,d=1e9;for(const o of l){const q=o.world.distanceTo(G.H.pos);if(q<d){d=q;b=o}}F.hd.lerp(b.world.clone().sub(G.H.pos).projectOnPlane(n).normalize(),.2).projectOnPlane(n).normalize();return d};
  const e=performance.now()+30000;while(performance.now()<e){const d=aim();if(d<0)break;if(d>11){R.hold('KeyW');await R.sec(.2,aim)}else{R.hold();await R.click(0,60);await R.sec(.4,aim)}}R.hold();await R.sec(3);return {zostalo:raid().length}}},
};
