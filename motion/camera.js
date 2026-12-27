// Wrażenia kamery: reakcja na przyspieszenie, przechył w zakręcie, bieg, lądowanie, walka, ciosy i wstrząs.
// Bazowe kadry zostają w game.js (naziemny 26/8,4, lot 46 -> 26); ten moduł dodaje tylko małe poprawki do ramienia i obrotu wokół
// osi patrzenia, więc celownik (środek ekranu) i kierunek ruchu są nietknięte. Celowanie i rozmowa wygaszają poprawki.
// Suwak „Efekty ruchu" (gfx.motion) skaluje przechył, zryw i FOV; „Wstrząsy kamery" (F.vol.k) – drgania i szarpnięcia.
import {gfx} from './gfx.js';
import {view} from './camera-view.js';
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),sm=(x,a,b)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)},damp=(v,to,k,dt)=>v+(to-v)*(1-Math.exp(-k*dt));
// gładki szum bez losowania: suma sinusów o niewspółmiernych częstościach, ok. -1..1
const wob=(t,s)=>(Math.sin(t*61+s)+.62*Math.sin(t*97.3+s*2.7)+.38*Math.sin(t*151.7+s*5.1))/1.7;
export function cameraFeel(G){
 const {S,H,camera}=G,T=G.THREE,q=new T.Quaternion(),z=new T.Vector3(0,0,1),v=new T.Vector3(),z2=new T.Vector3();
 const c={surge:0,run:0,fight:0,side:0,roll:0,dip:0,dipV:0,jolt:0,joltV:0,fov:0,lead:0,far:0,scan:0,foe:0,pSpd:0,pHp:100,air:false,fall:0,event:0,evR:0,cover:0,lift:0,mask:0,duel:0,arm:1};
 // poprawki ramienia (przed kolizjami kamery): dist, hgt, side w jednostkach gry; zwracany obiekt jest wspólny
 const out={dist:0,hgt:0,side:0,fov:0,duel:0};
 // przeciwnik tuż przed bohaterem chowa się za jego plecami: waga zależy od kąta względem środka kadru i odległości
 function masked(p,fwd){v.subVectors(p,H.pos);const d=v.length();if(d>48||d<1e-3)return 0;const up=G.up,h=v.dot(up);v.addScaledVector(up,-h);const f=v.dot(fwd),s=v.dot(z2.crossVectors(fwd,up)),a=Math.atan2(Math.abs(s),f);const k=(1-sm(a,.17,.6))*(1-sm(d,28,48));if(k>.05&&Math.abs(c.duel)<.06)c.arm=s<-.8?-1:1;return k}
 // cięta, rozpadająca się lub pochłaniana planeta w pobliżu: szerszy kadr, żeby skala była widoczna
 function spectacle(F){let k=0;for(const b of F.planets||[]){if(!(b.cutT>0||b.absT>0))continue;const d=b.ctr.distanceTo(H.pos)/b.R;k=Math.max(k,clamp(3.4-d,0,1))}return k}
 // przeciwnik stoi na linii kamera–bohater: ramię unosi się, żeby postać nie zniknęła za jego plecami
 function between(p){const e=camera.position;v.subVectors(H.pos,e);const L2=v.lengthSq()||1,k=((p.x-e.x)*v.x+(p.y-e.y)*v.y+(p.z-e.z)*v.z)/L2;if(k<.12||k>.97)return false;return Math.hypot(p.x-e.x-v.x*k,p.y-e.y-v.y*k,p.z-e.z-v.z*k)<6.5}
 function arm(dt,air){
  const F=window.F,free=S.mode==='free'&&!!F,m=gfx.motion*(1-(S.aimK||0))*(F?.talk?0:1),gnd=free&&!!F.landed&&!F.dock;
  const acc=dt>0?(H.spd-c.pSpd)/dt:0;c.pSpd=H.spd;
  // zryw: postać wyrywa się do przodu, kamera ją dogania; przy hamowaniu dojeżdża bliżej
  c.surge=damp(c.surge,air&&Math.abs(acc)<6000?clamp(acc/800,-.5,1):0,air&&acc>120?7:3.6,dt);
  c.side=damp(c.side,air?clamp(H.bank/.7,-1,1):0,3,dt);
  // lot: kamera wychodzi w stronę skrętu, zanim ciało się położy (widać, dokąd się leci), a przy dużej prędkości zostaje dalej i szerzej;
  // zbliżenie w dopalaczu zostaje, to tylko dodatek na wierzchu
  const fl=air?window.__MS?.flight?.sig:null;c.lead=damp(c.lead,fl?clamp(fl.yaw/2.6,-1,1):0,fl&&Math.abs(fl.yaw)>.4?4.2:2.2,dt);c.far=damp(c.far,fl?sm(H.spd,520,5200):0,1.8,dt);
  const vT=gnd?(window.__MS?.vT||0):0;c.run=damp(c.run,gnd&&!F.swim?clamp((vT-34)/12,0,1):0,3,dt);
  // walka na ziemi: przeciwnik w pobliżu = kamera bliżej, widać klingę i pracę nóg (sprawdzane 5 razy na sekundę)
  if((c.scan-=dt)<=0){c.scan=.2;c.foe=c.cover=c.mask=0;if(gnd)for(const o of F.life?.zone?.people||[])if(o.hostile&&o.hp>0&&o.world){const d=o.world.distanceTo(H.pos);if(d<62)c.foe=1;if(d<34&&between(o.world))c.cover=1;c.mask=Math.max(c.mask,masked(o.world,G.fwd))}c.evR=free?spectacle(F):0}
  c.fight=damp(c.fight,c.foe,1.8,dt);c.lift=damp(c.lift,c.cover,c.cover>c.lift?3.2:1.4,dt);c.event=damp(c.event,c.evR,c.evR>c.event?2.2:1.1,dt);
  // pojedynek: kamera wychodzi nad ramię bohatera, żeby było widać całego przeciwnika i jego zapowiedź ciosu
  c.duel=damp(c.duel,c.mask*c.arm,2.6,dt);
  // lądowanie po skoku lub z lotu: krótkie ugięcie (sprężyna tłumiona)
  const up=gnd&&F.ja>.25;if(gnd&&!up&&c.air)c.dipV-=clamp(c.fall*.16,2.5,11);if(up)c.fall=Math.max(c.fall*.98,Math.abs(F.jv||0));else if(!c.air)c.fall=0;c.air=up;
  for(let left=Math.min(dt,.1);left>1e-5;left-=1/120){const h=Math.min(left,1/120);c.dipV+=(-150*c.dip-17*c.dipV)*h;c.dip+=c.dipV*h;c.joltV+=(-260*c.jolt-19*c.joltV)*h;c.jolt+=c.joltV*h}
  out.dist=m*(c.surge*6.5+c.run*1.2*view.run+c.event*16)-(1-(S.aimK||0))*c.fight*4.6*view.fight;
  out.hgt=m*(-c.run*1.6*view.run+c.event*3)+(1-(S.aimK||0))*(-c.fight*.6+c.lift*8)+c.dip*gfx.motion;
  {const k=c.duel*(1-(S.aimK||0))*(F?.talk?0:1);out.duel=k*6.4;out.hgt+=Math.abs(k)*2.6}
  out.side=m*(c.side*3.2-c.lead*2.6);out.dist+=m*c.far*5.5;
  // Aureola: tarcza w przelocie bliżej i lekko z boku, żeby było widać obręcz, dłoń i membranę
  {const k=free?(F.aureola?.cam||0)*(1-(S.aimK||0))*(F.talk?0:1):0;if(k){out.dist-=(air?17:7)*k;out.hgt-=(air?6.5:2)*k;out.side+=(air?8:4.5)*k}}
  c.fov=damp(c.fov,m*(c.run*4*view.run+Math.max(0,c.surge)*3+c.far*6+c.event*7),4,dt);out.fov=c.fov;
  return out
 }
 // po kolizjach: obrót wokół osi patrzenia i drgania
 function finish(dt){
  const F=window.F,k=F?.vol?.k??1,free=S.mode==='free'&&!!F,m=gfx.motion*(1-.8*(S.aimK||0))*(F?.talk?0:1);
  const flying=!(free&&(F.landed||F.dock));
  c.roll=damp(c.roll,flying?-clamp(H.bank,-.7,.7)*.17:0,4.5,dt);
  if(S.hp<c.pHp-1&&!S.over)c.joltV+=clamp((c.pHp-S.hp)/9,.4,1.6)*(Math.sin(S.t*37)>0?1:-1)*.62;c.pHp=S.hp;
  let r=c.roll*m+c.jolt*k;
  if(S.shake>0){
   const a=Math.min(1.6,S.shake)*k,t=S.t;v.set(wob(t,.3),wob(t,2.1),0).multiplyScalar(a*3.4).applyQuaternion(camera.quaternion);camera.position.add(v);r+=wob(t*.8,4.4)*a*.016;
   S.shake=Math.max(0,S.shake-dt*2.2)}
  // napór powietrza: drobne drgania rosną z gęstością i prędkością (F.air.wind), w próżni zero
  const w=flying&&free?(F.air?.wind||0)*m*k:0;if(w>.002){const t=S.t;v.set(wob(t*.42,1.1),wob(t*.37,3.3),0).multiplyScalar(w*.34).applyQuaternion(camera.quaternion);camera.position.add(v);r+=wob(t*.3,5.2)*w*.004}
  if(Math.abs(r)>1e-5)camera.quaternion.multiply(q.setFromAxisAngle(z,r))
 }
 return {arm,finish,state:c}
}
