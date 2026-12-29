/* ZIELONA2 – ZWIERZĘTA w strefie (habitat.js): stada roślinożerców (wspólne pastwisko, wypas, wędrówka, noc na leżu, ucieczka całym
   stadem) i drapieżniki (terytorium, podchodzenie, pościg, posiłek, odpoczynek). Zachowanie wobec bohatera (zasięg 83 j., cios, obrażenia)
   zostaje w habitat.js bez zmian: ten moduł steruje zwierzęciem tylko wtedy, gdy nie zajmuje się nim bohater.
   Stan w polach obiektu zwierzęcia, bez alokacji na klatkę. */
import {charakter} from './species.js';
export const HERD=5,TERRITORY=92,SIGHT=70,ODSTEP=36;
export function herds(ciasno=null){
 // postój poza kępami roślin i przeszkodami: najbliższe najluźniejsze miejsce wokół zadanego punktu (stałe dla zwierzęcia, odświeżane co ok. 2 s)
 const punkt=[0,0];
 function luz(o,x,z,t){
  if(!ciasno){punkt[0]=x;punkt[1]=z;return punkt}
  if(o.lt===undefined||t>o.lt||t<o.lt-9||Math.hypot(x-o.lx,z-o.lz)>9){
   const r=2.6*(o.sc||1),was=o.lt!==undefined&&Math.hypot(x-o.lx,z-o.lz)<=9,zajete=(a,c)=>{if(o.pack)for(const q of o.pack.m)if(q!==o&&q.hp>0&&q.lt!==undefined&&Math.hypot(q.lx+q.lu-a,q.lz+q.lw-c)<5)return 1;return 0};
   let best=ciasno(x,z,r)*2,u=0,w=0;
   if(best>0&&was){const c=ciasno(x+o.lu,z+o.lw,r)*2;if(c<best){best=c;u=o.lu;w=o.lw}} // dotychczasowe miejsce, jeśli dalej dobre
   if(best>0)for(const q of [3.5,6.5,10,14,18]){for(let k=0;k<8;k++){const a=k*.7854+o.id*1.7,cx=q*Math.sin(a),cz=q*Math.cos(a),c=ciasno(x+cx,z+cz,r)*2+q*.05+zajete(x+cx,z+cz)*3;if(c<best-.01){best=c;u=cx;w=cz}}if(best<1)break}
   if(o.lt!==undefined&&Math.hypot(x+u-o.lx-o.lu,z+w-o.lz-o.lw)>2)o.go=true;
   if(best<1&&Math.hypot(o.x-x-u,o.z-z-w)>1.2&&ciasno(o.x,o.z,r))o.go=true; // stanęło blisko wolnego miejsca, ale jeszcze w kępie: kilka kroków dalej
   o.lx=x;o.lz=z;o.lu=u;o.lw=w;o.lt=t+1.6+(o.id*.618%1)}
  punkt[0]=x+o.lu;punkt[1]=z+o.lw;return punkt}
 function luka(o,r){for(let q=2;q<21;q+=2.5)for(let k=0;k<10;k++){const a=k*.6283+o.id*1.7+q,x=o.x+q*Math.sin(a),z=o.z+q*Math.cos(a);if(ciasno(x,z,r))continue;if(o.pack&&o.pack.m.some(e=>e!==o&&e.hp>0&&(Math.hypot(e.x-x,e.z-z)<4.5||e.sx!==undefined&&Math.hypot(e.sx-x,e.sz-z)<4.5)))continue;return [x,z]}return null}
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
  // legowiska drapieżników rozsunięte do osobnych terytoriów (o.home z ziarna świata bez zmian)
  const dzikie=list.filter(o=>o.hostile);for(const o of dzikie)o.den={x:o.home.x,z:o.home.z};
  for(let n=0;n<24;n++)for(const a of dzikie)for(const c of dzikie)if(a.id<c.id){let x=c.den.x-a.den.x,z=c.den.z-a.den.z,d=Math.hypot(x,z);if(d<ODSTEP*2){if(d<1){x=Math.sin(c.id);z=Math.cos(c.id);d=1}const q=(ODSTEP*2-d)*.25/d;a.den.x-=x*q;a.den.z-=z*q;c.den.x+=x*q;c.den.z+=z*q}}
  for(const o of dzikie){const x=o.den.x-o.home.x,z=o.den.z-o.home.z,d=Math.hypot(x,z);if(d>50){o.den.x=o.home.x+x/d*50;o.den.z=o.home.z+z/d*50}}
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
 // spokojne zwierzę nadrabia drogę najwyżej kłusem. Próg cwału liczy się w długościach ciała (creature.js: prędkość / skala), więc 11 j./s, kłus dorosłego, było dla młodego cwałem
 const klus=(o,v)=>{const r=o.rig,g=r?.eng?.SP?.run;return Math.min(v,g?g*.75*(o.sc||1)*r.vs:11)};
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
    if(d>1.6&&!(o.wet&&d<4))return to(bx,bz,d>24?klus(o,9):5);if(!o.wet)stats.drinks++;o.wet=true;o.face=Math.atan2(w.x-o.x,w.z-o.z);o.sip=1;o.pose=(t*.31+k)%1>.16?'graze':'look';return to(o.x,o.z,0)}}
  if(o.wet){o.wet=false;o.face=null}
  const near=1-.42*foul,[x,z]=luz(o,p.x+o.ox*near,p.z+o.oz*near,t),d=Math.hypot(x-o.x,z-o.z);
 // staje tylko w wolnym miejscu: gdy pod nim rośnie kępa, szuka najbliższej luki od siebie i tam dochodzi
  if(ciasno){const r=2.4*(o.sc||1);
   if(o.sx!==undefined){const e=Math.hypot(o.sx-o.x,o.sz-o.z);if(d>24||Math.hypot(o.sx-x,o.sz-z)>26)o.sx=undefined;else if(e>.9){o.go=true;return to(o.sx,o.sz,5)}}
   if(o.sx===undefined&&d<=(o.go?1.2:3.2)&&ciasno(o.x,o.z,r)){const c=luka(o,r);if(c){o.sx=c[0];o.sz=c[1];o.go=true;return to(o.sx,o.sz,5)}}
   if(o.sx!==undefined){if(ciasno(o.x,o.z,r)&&!(t<o.st)){const c=luka(o,r);o.st=t+3;if(c){o.sx=c[0];o.sz=c[1];return to(o.sx,o.sz,5)}}return postoj(o,t,night)}}
  if(d>(ciasno?3.2:5)||o.go&&d>1.2){o.go=true;return to(x,z,d>18?klus(o,d>55?20:11):5)}
  return postoj(o,t,night)
 }
 function postoj(o,t,night){
  o.go=false;o.pose=night||foul>.5&&(o.id*.618%1)<.55?'rest':Math.sin(t*.43+o.phase*2.9)>-.05-.6*charakter(o).smialosc?'graze':'look';return to(o.x,o.z,0)
 }
 // samotnicy: spokojny drapieżnik schodzi innemu z drogi, zanim zajmie się czymkolwiek poza polowaniem
 function rywal(o){let x=0,z=0,n=0;for(const q of list){if(q===o||!q.hostile||q.hp<=0)continue;const ex=o.x-q.x,ez=o.z-q.z,d=Math.hypot(ex,ez);if(d>=ODSTEP+(o.ustap?12:0))continue;const k=(ODSTEP+12-d)/Math.max(d,.1);x+=d<.1?Math.sin(o.id):ex*k;z+=d<.1?Math.cos(o.id):ez*k;n++}
  o.ustap=n>0;if(!n)return null;const l=Math.max(.01,Math.hypot(x,z));return to(o.x+x/l*20,o.z+z/l*20,8)}
 function predator(o,t,dt,night){
  o.mt-=dt;if((o.mode==='patrol'||o.mode==='rest')&&rywal(o)){o.spy=0;o.low=0;o.face=null;return out}
  const far=Math.hypot(o.x-o.home.x,o.z-o.home.z);
  if(o.mode==='eat'){o.pose='graze';if(o.mt<=0){o.mode='rest';o.mt=(24+o.id*3)*(.8+.4*charakter(o).lenistwo)}return to(o.x,o.z,0)}
  if(o.mode==='rest'){if(o.mt<=0){o.mode='patrol';o.mt=14+(o.id*7%13)}const [x,z]=luz(o,o.den.x,o.den.z,t),d=Math.hypot(o.x-x,o.z-z);o.pose=d<3?'rest':null;return to(x,z,d<3?0:6)}
  // z daleka: przystaje przodem do bohatera, nisko, patrzy, potem odchodzi łukiem. Bliżej niż 83 j. o tym, co widzi, decyduje foe-mind.js
  const L=Math.hypot(hx-o.x,hz-o.z);o.wt=(o.wt??o.id*3%11)-dt;
  if(o.mode==='patrol'&&L>40&&L<150){
   if(o.spy>0){o.spy-=dt;o.low=.75;o.face=Math.atan2(hx-o.x,hz-o.z);if(o.spy<=0){o.low=0;o.face=null;o.wt=9+o.id*2%7}return to(o.x,o.z,0)}
   if(o.wt<=0&&ciasno?.(o.x,o.z,2.6*(o.sc||1)))o.wt=.6; // nie przystaje w środku kępy
   if(o.wt<=0){o.spy=3.6+5.4*charakter(o).ciekawosc;stats.watches++}
  }else if(o.spy>0){o.spy=0;o.low=0;o.face=null}
  if(o.mode==='patrol'){
   if(o.mt<=0){ // głodny: najbliższy roślinożerca w zasięgu wzroku i w granicach terytorium
    let best=null,bd=SIGHT;for(const q of list)if(!q.hostile&&q.hp>0&&!(q.down>0)&&!list.some(e=>e!==o&&e.hostile&&e.hp>0&&(e.prey===q||Math.hypot(e.x-q.x,e.z-q.z)<ODSTEP))&&Math.hypot(q.x-o.home.x,q.z-o.home.z)<TERRITORY+20){const d=Math.hypot(q.x-o.x,q.z-o.z);if(d<bd){bd=d;best=q}}
    if(best){o.prey=best;o.mode='stalk';o.mt=26;stats.hunts++}else o.mt=6}
   const a=t*(night?.09:.06)+o.phase,r=TERRITORY*.42;const s=away(o.den.x+r*Math.sin(a),o.den.z+r*Math.cos(a));return to(s[0],s[1],7.9-1.8*charakter(o).lenistwo)}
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
