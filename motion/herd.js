/* ZIELONA2 – ZWIERZĘTA w strefie (habitat.js): stada roślinożerców (wspólne pastwisko, wypas, wędrówka, noc na leżu, ucieczka całym
   stadem) i drapieżniki (terytorium, podchodzenie, pościg, posiłek, odpoczynek). Zachowanie wobec bohatera (zasięg 83 j., cios, obrażenia)
   zostaje w habitat.js bez zmian: ten moduł steruje zwierzęciem tylko wtedy, gdy nie zajmuje się nim bohater.
   Stan w polach obiektu zwierzęcia, bez alokacji na klatkę. */
export const HERD=5,TERRITORY=92,SIGHT=70;
export function herds(){
 // osada: pastwiska i obchody poza zabudową i traktem najazdu (dawniej zwierzęta krążyły ±17 j. wokół legowiska, 125–217 j. od placu)
 let keep=0;const away=(x,z)=>{const d=Math.hypot(x,z);spot[0]=d<keep&&d>1?x*keep/d:x;spot[1]=d<keep&&d>1?z*keep/d:z;return spot},spot=[0,0];
 const packs=[],stats={hunts:0,kills:0,panics:0,drinks:0,watches:0};let list=[],hx=1e9,hz=1e9;
 // water: {x,z,r} staw osady; najbliższe stado pasie się obok i podchodzi pić po jednym
 function init(people,site,water=null){keep=site?132:0;
  list=people.filter(o=>!o.person&&!o.raid);packs.length=0;
  // sąsiednie roślinożerce (kolejność po kącie) tworzą stada po ok. 5
  const g=list.filter(o=>!o.hostile);
  for(let i=0;i<g.length;i+=HERD){
   const m=g.slice(i,i+HERD),p={x:0,z:0,hx:0,hz:0,flee:0,fx:0,fz:0,id:packs.length,m};
   for(const o of m){p.hx+=o.home.x/m.length;p.hz+=o.home.z/m.length}p.x=p.hx;p.z=p.hz;
   m.forEach((o,k)=>{o.pack=p;o.ox=9*Math.sin(k*2.4+p.id)*Math.sqrt(k+.4);o.oz=9*Math.cos(k*2.4+p.id)*Math.sqrt(k+.4)});packs.push(p)
  }
  if(water&&packs.length){let p=null,bd=1e9;for(const q of packs){const d=Math.hypot(q.hx-water.x,q.hz-water.z);if(d<bd){bd=d;p=q}}
   p.water=water;p.hx=p.x=water.x-7;p.hz=p.z=water.z+44;for(const o of p.m){o.x=p.x+o.ox;o.z=p.z+o.oz}}
  for(const o of list)if(o.hostile){o.mode='patrol';o.mt=o.phase*7%24;o.hunts=o.id}
 }
 // wspólny punkt stada: co ok. 50 s przejście na następne pastwisko; nocą stado stoi
 // sky: pogoda (weather-cycle.js). W ulewie i zamieci stado zbija się i stoi, grzmot podrywa je na chwilę
 let foul=0,struck=null;
 function tick(dt,t,night,sky=null,strikes=0,hero=null){
  hx=hero?hero.x:1e9;hz=hero?hero.z:1e9;
  foul=sky?Math.max(0,Math.min(1,(sky.precip-.35)*2.5)):0;
  if(struck!==null&&strikes>struck&&packs.length)for(const p of packs){const a=strikes*2.4+p.id*.3;if((strikes+p.id)%3!==2){if(p.flee<=0)stats.panics++;p.flee=Math.max(p.flee,1.5);p.fx=p.x+60*Math.sin(a);p.fz=p.z+60*Math.cos(a)}}
  struck=strikes;
  for(const p of packs){
   if(p.flee>0){p.flee-=dt;p.ft=(p.ft||0)+dt}else p.ft=0;
   const k=Math.floor((t+p.id*17)/50)%5,a=k*2.4+p.id,r=night||foul>.5?0:p.water?9:26,[gx,gz]=away(p.hx+r*Math.sin(a),p.hz+r*Math.cos(a)),d=Math.hypot(gx-p.x,gz-p.z);
   if(p.flee<=0&&d>.5){const s=Math.min(d,4.2*dt)/d;p.x+=(gx-p.x)*s;p.z+=(gz-p.z)*s}
  }
 }
 // strach rozchodzi się na całe stado
 function alarm(o,x,z,t=2.6){const p=o.pack;if(!p)return;if(p.flee<=0)stats.panics++;p.flee=Math.max(p.flee,t);p.fx=x;p.fz=z}
 const out=[0,0,0],to=(x,z,v)=>{out[0]=x;out[1]=z;out[2]=v;return out};
 function think(o,t,dt,night){
  o.pose=null;
  if(o.fear>0){o.fear-=dt;if(o.pack)alarm(o,o.fx,o.fz,1.2);let dx=o.x-o.fx,dz=o.z-o.fz,d=Math.hypot(dx,dz);if(d<1){dx=Math.sin(o.yaw||0);dz=Math.cos(o.yaw||0);d=1}/* wybuch dokładnie pod nim: ucieka przed siebie */return to(o.x+dx/d*40,o.z+dz/d*40,o.hostile?22:29)}
  if(o.hostile)return predator(o,t,dt,night);
  const p=o.pack;if(!p)return to(o.home.x,o.home.z,5);
  if(p.flee>0&&!o.fear&&(p.ft||0)<(o.id*.618%1)*.38){o.pose='look';return to(o.x,o.z,0)} // spłoszone podrywają się jedno po drugim
  if(p.flee>0){const dx=p.x-p.fx,dz=p.z-p.fz,d=Math.max(1,Math.hypot(dx,dz)),ex=o.x-p.fx,ez=o.z-p.fz,e=Math.max(1,Math.hypot(ex,ez));
   return to(o.x+(dx/d+ex/e)*22,o.z+(dz/d+ez/e)*22,25+(o.id*.37%1)*4)}
  o.sip=0;
  if(p.water&&!night&&foul<.6){const w=p.water,m=p.m.length,k=p.m.indexOf(o),turn=Math.floor(t/17),me=k===turn%m||k===(turn+2)%m&&m>3;
   if(me){const a=k===turn%m?.12:-.42,bx=w.x+(w.r+1.2)*Math.sin(a),bz=w.z+(w.r+1.2)*Math.cos(a),d=Math.hypot(bx-o.x,bz-o.z);o.go=true;
    if(d>1.6&&!(o.wet&&d<4))return to(bx,bz,d>24?9:5);if(!o.wet)stats.drinks++;o.wet=true;o.face=Math.atan2(w.x-o.x,w.z-o.z);o.sip=1;o.pose=(t*.31+k)%1>.16?'graze':'look';return to(o.x,o.z,0)}}
  if(o.wet){o.wet=false;o.face=null}
  const near=1-.42*foul,x=p.x+o.ox*near,z=p.z+o.oz*near,d=Math.hypot(x-o.x,z-o.z);
  if(d>5||o.go&&d>1.4){o.go=true;return to(x,z,d>55?20:d>18?11:5)}
  o.go=false;o.pose=night||foul>.5&&(o.id*.618%1)<.55?'rest':Math.sin(t*.43+o.phase*2.9)>-.35?'graze':'look';return to(o.x,o.z,0)
 }
 function predator(o,t,dt,night){
  o.mt-=dt;
  const far=Math.hypot(o.x-o.home.x,o.z-o.home.z);
  if(o.mode==='eat'){o.pose='graze';if(o.mt<=0){o.mode='rest';o.mt=24+o.id*3}return to(o.x,o.z,0)}
  if(o.mode==='rest'){if(o.mt<=0){o.mode='patrol';o.mt=14+(o.id*7%13)}o.pose=far<8?'rest':null;return to(o.home.x,o.home.z,far<3?0:6)}
  // z daleka: przystaje przodem do bohatera, nisko, patrzy, potem odchodzi łukiem. Bliżej niż 83 j. o tym, co widzi, decyduje foe-mind.js
  const L=Math.hypot(hx-o.x,hz-o.z);o.wt=(o.wt??o.id*3%11)-dt;
  if(o.mode==='patrol'&&L>40&&L<150){
   if(o.spy>0){o.spy-=dt;o.low=.75;o.face=Math.atan2(hx-o.x,hz-o.z);if(o.spy<=0){o.low=0;o.face=null;o.wt=9+o.id*2%7}return to(o.x,o.z,0)}
   if(o.wt<=0){o.spy=5+o.id*1.7%4;stats.watches++}
  }else if(o.spy>0){o.spy=0;o.low=0;o.face=null}
  if(o.mode==='patrol'){
   if(o.mt<=0){ // głodny: najbliższy roślinożerca w zasięgu wzroku i w granicach terytorium
    let best=null,bd=SIGHT;for(const q of list)if(!q.hostile&&q.hp>0&&!(q.down>0)&&Math.hypot(q.x-o.home.x,q.z-o.home.z)<TERRITORY+20){const d=Math.hypot(q.x-o.x,q.z-o.z);if(d<bd){bd=d;best=q}}
    if(best){o.prey=best;o.mode='stalk';o.mt=26;stats.hunts++}else o.mt=6}
   const a=t*(night?.09:.06)+o.phase,r=TERRITORY*.42;const s=away(o.home.x+r*Math.sin(a),o.home.z+r*Math.cos(a));return to(s[0],s[1],7)}
  const q=o.prey;if(!q||q.hp<=0||q.down>0||far>TERRITORY+45||o.mt<=0){o.prey=null;o.mode='rest';o.mt=16;return to(o.home.x,o.home.z,7)}
  const d=Math.hypot(q.x-o.x,q.z-o.z);
  if(o.mode==='stalk'){if(d<24){o.mode='chase';o.mt=6.5;o.hunts++;if(q.pack)alarm(q,o.x,o.z,3.4)}return to(q.x,q.z,d<40?5.5:10)}
  // co trzecie polowanie z zaskoczenia: szybszy skok, ofiara zwykle ucieka
  if(d<4.6){q.down=70;q.hp=0;q.dx=q.x;q.dz=q.z;stats.kills++;o.prey=null;o.mode='eat';o.mt=9;return to(o.x,o.z,0)}
  if(q.pack)alarm(q,o.x,o.z,1.4);return to(q.x,q.z,o.hunts%3===0?34:25)
 }
 // upolowane zwierzę: leży, potem znika; stado uzupełnia się nowym osobnikiem z dala od bohatera
 function fallen(o,dt,L){
  if(!(o.down>0))return 0;
  o.down-=dt;if(o.down<=0){if(L<95){o.down=4;return 2}o.x=o.pack.x+o.ox;o.z=o.pack.z+o.oz;o.down=0;return 0}
  return o.down>50||L<40&&o.down>20?1:2 // 1 = leży, 2 = nie rysuj
 }
 return {init,tick,think,alarm,fallen,stats,packs,get list(){return list}}
}
