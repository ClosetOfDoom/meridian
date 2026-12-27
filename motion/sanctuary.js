import * as T from 'three';
import orion from './sanctuaries/orion.js';
import polaris from './sanctuaries/polaris.js';
import leo from './sanctuaries/leo.js';
import cassio from './sanctuaries/cassio.js';
import cygnus from './sanctuaries/cygnus.js';
import ursa from './sanctuaries/ursa.js';
import rider from './sanctuaries/rider.js';
import lyra from './sanctuaries/lyra.js';
import crux from './sanctuaries/crux.js';
import {sanctView} from './sanctuary-view.js';
import {titleClear} from './title-clear.js';
/* SANKTUARIA strażników konstelacji: miejsce, na którym można stanąć (lądowanie, chód, kolizje, rozmowa, sekret, zapis).

   Dlaczego płaska platforma, a nie mini-planeta: chód, skok, IK stóp i lądowanie w free.js opierają się na heightAt(b, kierunek) wokół
   środka kuli. Mini-planeta o promieniu kilkuset jednostek zakrzywiałaby posadzki, schody i ściany, a wpis w `defs` wystawiłby ją na
   pochłanianie, cięcie, osadnictwo i zapis. Dlatego sanktuarium jest ciałem wirtualnym W spoza `defs`: środek 100 000 j. pod podłogą,
   więc „góra” jest stała (odchyłka < 0,3°), a tH/floorAt przeliczają płaską podłogę na promień. walk(), land(), takeoff() i footIK
   działają bez zmian, a planety go nie widzą.

   Nowe sanktuarium: układ motion/sanctuaries/<id>.js (podłogi, bryły, strefy, sekret, teksty; sam JSON), wygląd ruchomych części
   motion/sanctuaries/<id>-view.js (wpis w VIEWS w sanctuary-view.js), skrypt tools/assets/forge_sanct_<id>.py i wpis w LAYOUTS.
   Id = id istoty z BEINGS. Ten plik nie zna żadnego konkretnego miejsca. */
export const LAYOUTS={orion,polaris,leo,cassio,cygnus,ursa,rider,lyra,crux};
const RW=1e5,OFF=-400,HERO=5,REACH=1.2,RAD=Math.PI/180,V=(...a)=>new T.Vector3(...a),{clamp,smoothstep:sm}=T.MathUtils;
const TOPS=new Set(['arch','pedestal','horn','cheek','rail','stela','seat']);

/* kra: wielokąt gwiaździsty wokół środka; R = promienie wierzchołków co 360/N stopni od azymutu 0. Zwraca promień prostej krawędzi w kierunku (dx,dz) */
export function rim(f){
 const n=f.R.length,A=Math.PI*2/n,vx=f.R.map((r,i)=>r*Math.sin(i*A)),vz=f.R.map((r,i)=>r*Math.cos(i*A));
 return (dx,dz)=>{const l=Math.hypot(dx,dz);if(l<1e-6)return 1e6;let a=Math.atan2(dx,dz);if(a<0)a+=Math.PI*2;const i=Math.min(n-1,Math.floor(a/A)),j=(i+1)%n,ex=vx[j]-vx[i],ez=vz[j]-vz[i],ux=dx/l,uz=dz/l;return (vx[i]*ez-vz[i]*ex)/(ux*ez-uz*ex)}}

/* ————— układ: podłogi i bryły w układzie lokalnym ————— */
export function plan(D){
 const fl=D.floors.map(f=>{const o={...f};if(f.t==='floe')o.rim=rim(f);if(f.a){const dx=f.b[0]-f.a[0],dz=f.b[1]-f.a[1],L=Math.hypot(dx,dz);Object.assign(o,{ux:dx/L,uz:dz/L,L})}return o});
 const so=D.solids.map(s=>{const o={...s,cx:s.x,cz:s.z};if(s.t==='box'){const a=s.yaw*RAD;o.c=Math.cos(a);o.s=Math.sin(a);o.rad=Math.hypot(s.hw,s.hd)}else if(s.t==='arc'){o.rad=s.r+s.hw;o.am=(s.a0+s.a1)/2*RAD;o.ah=(s.a1-s.a0)/2*RAD}else o.rad=s.r;return o});
 // wysokość podłogi f w (x,z); tread: prawdziwe stopnie, inaczej linia nosków (gładki chód); undefined = poza podłogą
 function level(f,x,z,tread){
  if(f.t==='disc'){const dx=x-f.x,dz=z-f.z;return dx*dx+dz*dz<=f.r*f.r?f.y:undefined}
  if(f.t==='floe'){const dx=x-f.x,dz=z-f.z;return Math.hypot(dx,dz)<=f.rim(dx,dz)?f.y:undefined}
  if(f.t==='cone'){const r=Math.hypot(x-f.x,z-f.z),d=(f.r0-f.r1)/f.n,h=(f.y1-f.y0)/f.n,s=f.r0-r;
   if(r<f.r1-.01||s<(tread?0:-d))return undefined;return tread?f.y0+(Math.min(f.n-1,Math.floor(s/d))+1)*h:Math.min(f.y1,f.y0+h*(1+s/d))}
  const dx=x-f.a[0],dz=z-f.a[1],s=dx*f.ux+dz*f.uz,w=Math.abs(dx*f.uz-dz*f.ux);
  if(w>f.w)return undefined;
  if(f.t==='rect')return s>=0&&s<=f.L?f.y:undefined;
  const d=f.L/f.n,h=(f.y1-f.y0)/f.n;if(s<(tread?0:-d)||s>f.L)return undefined;
  return tread?f.y0+(Math.min(f.n-1,Math.floor(s/d))+1)*h:Math.min(f.y1,f.y0+h*(1+s/d))}
 // bryła stojąca na posadzce: lot nie spycha pod nią (tylko w bok albo na wierzch)
 for(const o of so)if(o.t!=='arc'){let y=OFF;for(const f of fl){const h=level(f,o.x,o.z,false);if(h>y)y=h}o.foot=Math.abs(y-o.y0)<3}
 // odległość pozioma od bryły (ujemna w środku) i kierunek na zewnątrz w out
 function side(o,x,z,out){
  const dx=x-o.x,dz=z-o.z;
  if(o.t==='cyl'){const l=Math.hypot(dx,dz)||1e-6;out.x=dx/l;out.z=dz/l;return l-o.r}
  if(o.t==='box'){const u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c,qu=Math.abs(u)-o.hw,qv=Math.abs(v)-o.hd,su=Math.sign(u)||1,sv=Math.sign(v)||1;let a,b,d;
   if(qu>0&&qv>0){d=Math.hypot(qu,qv);a=su*qu/d;b=sv*qv/d}else if(qu>qv){d=qu;a=su;b=0}else{d=qv;a=0;b=sv}
   out.x=a*o.c+b*o.s;out.z=-a*o.s+b*o.c;return d}
  // łuk: odległość od odcinka łuku o promieniu r
  let a=Math.atan2(dx,dz)-o.am;a=Math.atan2(Math.sin(a),Math.cos(a));const l=Math.hypot(dx,dz)||1e-6;
  if(Math.abs(a)<=o.ah||o.ah>=Math.PI){const k=l-o.r,s=k<0?-1:1;out.x=s*dx/l;out.z=s*dz/l;return Math.abs(k)-o.hw}
  const e=o.am+Math.sign(a)*o.ah,ex=o.r*Math.sin(e),ez=o.r*Math.cos(e),qx=dx-ex,qz=dz-ez,q=Math.hypot(qx,qz)||1e-6;out.x=qx/q;out.z=qz/q;return q-o.hw}
 const tmp={x:0,z:0};
 // feet: wysokość stóp; wierzchy niskich brył (balustrada, architraw, cokół) też są podłogą, gdy stopy są nad nimi
 function floor(x,z,tread=false,feet=Infinity){
  let y=OFF;for(const f of fl){const h=level(f,x,z,tread);if(h>y)y=h}
  if(feet<Infinity)for(const o of so)if(TOPS.has(o.k)&&o.y1>y&&o.y1<=feet+REACH&&side(o,x,z,tmp)<=.6)y=o.y1;
  return y}
 // podłoga dla lotu: pod architrawem liczy się posadzka, nad nim jego wierzch
 const roof=(x,z,y)=>floor(x,z,false,y+1.5);
 return {floors:fl,solids:so,floor,roof,side,level}}

/* ————— wyspa pod podłogą: walec muru i zwężająca się skała (kolizja lotu z boku i od spodu) ————— */
// podłoga z polem deep ma pod sobą bryłę: mur wysokości wall i skałę (lód) głębokości deep
const ROCK=D=>D.floors.filter(f=>f.deep).map(f=>({x:f.x,z:f.z,r:(f.r||0)+2.6,rim:f.t==='floe'?rim(f):null,y:f.y,wall:f.wall??26,deep:f.deep}));

export function sanctuaries(G,F,ui){
 const {S,H}=G,list=[],q=V(),l=V(),l0=V(),t=V(),n=V(),out={x:0,z:0},hit={x:0,y:0,z:0};
 for(const be of F.beings){const D=LAYOUTS[be.d.id];if(D)list.push(make(be,D))}

 function make(be,D){
  const g=be.g,P=plan(D),rock=ROCK(D);
  /* układ lokalny: pion przechylony tak, by słońce świeciło pod zadanym kątem i z zadanej strony; położenie strażnika bez zmian (zapisy, zadania) */
  {const s=G.sunDir.clone().normalize(),r=V(0,1,0).applyQuaternion(g.quaternion),e=D.sun.elev*RAD,a=D.sun.az*RAD;
   const p=r.clone().addScaledVector(s,-r.dot(s)).normalize(),up=s.clone().multiplyScalar(Math.sin(e)).addScaledVector(p,Math.cos(e)).normalize();
   const h=s.clone().addScaledVector(up,-s.dot(up)).normalize(),front=h.clone().applyAxisAngle(up,-a),side=V().crossVectors(up,front);
   g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side,up,front))}
  g.updateMatrixWorld(true);
  const O=g.position.clone(),Q=g.quaternion.clone(),I=Q.clone().invert(),up=V(0,1,0).applyQuaternion(Q);
  const local=(p,o=V())=>o.copy(p).sub(O).applyQuaternion(I),world=(p,o=V())=>o.copy(p).applyQuaternion(Q).add(O);
  const C=O.clone().addScaledVector(up,-RW),d=V();
  // kierunek z środka W -> wysokość podłogi jako promień
  const radial=(dir,tread)=>{d.copy(dir).applyQuaternion(I);const feet=F.landed===W?local(H.pos,l0).y-REACH:Infinity;let y=0,x,z;
   for(let i=0;i<2;i++){const k=(RW+y)/d.y;x=d.x*k;z=d.z*k;y=P.floor(x,z,tread,feet)}
   return (RW+y)/d.y};
  const W={n:D.name,sanct:true,id:D.id,R:RW,ctr:C,g:D.g,atm:D.atm,col:[],be,heightAt:b=>radial(b,false),floor:b=>radial(b,true)};
  const s={id:D.id,D,be,W,P,rock,O,Q,I,up,local,world,k:0,alt:1e9,pad:V(D.pad.x,D.pad.y,D.pad.z),foot:0,line:0,trail:new WeakMap()};
  be.sanct=s;s.cam=D.cam;
  // chmury planety, nad którą wisi sanktuarium: otwór, żeby powłoka nie przecinała tarasów
  const pl=be.lifted&&F.planets.find(b=>b.n===be.lifted.from),hole=pl?.cl?.material.uniforms.uHole;if(hole)hole.value.set(O.x,O.y,O.z,1500);
  s.view=sanctView(G,F,s);
  return s}

 const near=()=>{let b=null;for(const s of list)if(s.k>0&&(!b||s.k>b.k))b=s;return b};
 const at=(s,x,y,z)=>s.local(q.set(x,y,z),l);

 /* ————— pole ciążenia: w zasięgu sanktuarium znika ciążenie planety, nad tarasami działa słabe własne ————— */
 const calm=(s,d)=>1-sm(d,s.D.calm[0],s.D.calm[1]);
 function field(x,y,z,o,hold){
  for(const s of list){const d=Math.hypot(x-s.O.x,y-s.O.y,z-s.O.z);if(d>s.D.calm[1])continue;
   const k=calm(s,d);for(const i of [0,1,2,7])o[i]*=1-k;
   if(hold||d>s.D.bounds+s.D.top)continue;const p=at(s,x,y,z);
   const f=s.P.floor(p.x,p.z);if(p.y>s.D.top||f<=OFF||p.y<f-2||F.depart===s.W&&F.lift>0)continue;
   const a=44*k*(F.depart===s.W?.25:1);o[0]-=s.up.x*a;o[1]-=s.up.y*a;o[2]-=s.up.z*a}}
 // najbliższe ciało dla lotu, kamery i podpowiedzi
 function nearest(){
  for(const s of list){const d=H.pos.distanceTo(s.O);s.k=calm(s,d);s.dist=d;
   if(F.depart===s.W&&d>900)F.depart=null;
   if(s.k<=.5){s.alt=1e9;continue}
   const p=s.local(H.pos,l),y=d<700?s.P.roof(p.x,p.z,p.y):OFF;s.alt=y>OFF&&p.y>y-3?p.y-y-REACH+.1:Math.max(300,d-200);
   F.near=s.W;F.alt=s.alt}}

 /* ————— lot: zamiatana kula o promieniu HERO przeciw podłogom, bryłom, pierścieniowi i skale; lądowanie ————— */
 function push(s,p,r){ // największe wejście w bryłę: wektor wyjścia w hit, zwraca głębokość
  let deep=0;const set=(k,x,y,z)=>{if(k>deep){deep=k;hit.x=x;hit.y=y;hit.z=z}};
  for(const o of s.P.solids){
   if(p.y>o.y1+r||p.y<o.y0-r||Math.hypot(p.x-o.cx,p.z-o.cz)>o.rad+r)continue;
   const a=r-s.P.side(o,p.x,p.z,out);if(a<=0)continue;const b=o.y1+r-p.y,c=o.foot?1e9:p.y-o.y0+r;
   if(a<=b&&a<=c)set(a,out.x,0,out.z);else if(b<=c){if(!TOPS.has(o.k)||b>r*1.4)set(b,0,1,0)}else set(c,0,-1,0)}
  const A=s.D.armillary;if(A){const w=Math.hypot(p.x-A.x,p.y-A.y)||1e-6,e=w-A.R,f=p.z-A.z,m=Math.hypot(e,f)||1e-6,a=r+6-m;if(a>0)set(a,(p.x-A.x)/w*e/m,(p.y-A.y)/w*e/m,f/m)}
  for(const k of s.rock){const dy=k.y-p.y;if(dy<3||dy>k.wall+k.deep+r)continue;const dx=p.x-k.x,dz=p.z-k.z,w=Math.hypot(dx,dz)||1e-6;
   const kr=k.rim?k.rim(dx,dz):k.r,v=dy<=k.wall?kr:(kr-9)*Math.pow(Math.max(0,1-Math.pow(Math.min(1,(dy-k.wall)/k.deep),1.55)),.8),a=v+r-w;if(a>0){if(dy<k.wall||a<30)set(a,dx/w,0,dz/w);else set(r*2,dx/w*.5,-.87,dz/w*.5)}}
  return deep}
 function flight(dt,last,swept){
  const s=near();if(!s||s.dist>s.D.bounds+s.D.top+900)return false;
  const p1=s.local(H.pos,V()),p0=swept?s.local(last,V()):p1.clone(),L=p0.distanceTo(p1);
  if(!swept&&L===0&&s.P.floor(p1.x,p1.z)<=OFF&&p1.length()>s.D.bounds)return false;
  // hamowanie przy podejściu: prędkość pionowa nie większa niż pozwala wysokość
  const step=2.5,N=Math.min(400,Math.max(1,Math.ceil(L/step))),dx=V().subVectors(p1,p0).divideScalar(N),p=p0.clone();let bump=null;
  for(let i=1;i<=N;i++){const y0=p.y;p.add(dx);if(p.length()>s.D.bounds+s.D.top)continue;
   const f=s.P.roof(p.x,p.z,Math.max(y0,p.y));
   if(f>OFF&&!(F.lift>0)&&p.y-f<=REACH&&Math.max(y0,p.y)-f>-3){ // stopy na posadzce
    p.y=f+1.1;s.world(p,H.pos);n.subVectors(H.pos,s.W.ctr).normalize();F.near=s.W;F.alt=0;ui.land(s.W,n);s.cool=0;return true}
   for(let j=0;j<4;j++){const a=push(s,p,HERO);if(a<=0)break;p.x+=hit.x*(a+.05);p.y+=hit.y*(a+.05);p.z+=hit.z*(a+.05);bump=(bump||V()).set(hit.x,hit.y,hit.z);
    const into=dx.dot(bump);if(into<0)dx.addScaledVector(bump,-into)}
   }
  if(bump){s.world(p,H.pos);const w=t.copy(bump).applyQuaternion(s.Q),v=H.gv.dot(w),a=G.fwd.dot(w)*H.spd,imp=-Math.min(0,v)-Math.min(0,a);
   if(v<0)H.gv.addScaledVector(w,-v);if(a<0)H.spd*=Math.exp(-dt*9)*(1-.35*Math.min(1,-a/Math.max(1,H.spd)));
   if(imp>140&&!(s.hitT>S.t)){s.hitT=S.t+.8;S.shake=Math.max(S.shake,Math.min(.6,imp/600));G.burst(H.pos,14,90,.5,3,0xffd9a0);ward(s,H.pos,.35)}}
  if(s.alt<260&&!(F.lift>0)&&F.depart!==s.W){const down=-(G.fwd.dot(s.up)*H.spd+H.gv.dot(s.up)),cap=Math.sqrt(26*26+2*130*Math.max(0,s.alt));
   if(down>cap){const k=cap/down;H.spd*=k;const g=H.gv.dot(s.up);if(g<0)H.gv.addScaledVector(s.up,g*(k-1))}}
  return false}

 /* ————— chód: ściany, stopnie, krawędzie ————— */
 function walk(start){
  const s=F.landed?.sanct&&F.landed.be.sanct;if(!s)return false;
  const p=s.local(H.pos,l),a=s.local(start,V()),feet=a.y-REACH,r=2.6*Math.max(1,S.grow||1);
  // co najwyżej 1,2 j. na podkrok: szybki krok (Solar Step, niska liczba klatek) nie przeskoczy balustrady
  const L=Math.hypot(p.x-a.x,p.z-a.z),N=Math.min(160,Math.max(1,Math.ceil(L/1.2))),sx=(p.x-a.x)/N,sz=(p.z-a.z)/N;let x=a.x,z=a.z;const here=s.P.floor(x,z,false,feet);
  for(let i=0;i<N;i++){const px=x,pz=z;x+=sx;z+=sz;
   for(let j=0;j<3;j++){let any=false;for(const o of s.P.solids){if(feet>o.y1-.4||feet+8<o.y0||Math.hypot(x-o.cx,z-o.cz)>o.rad+r)continue;const k=r-s.P.side(o,x,z,out);if(k>0){x+=out.x*k;z+=out.z*k;any=true}}if(!any)break}
   // próg wyższy niż krok blokuje
   if(s.P.floor(x,z,false,feet)>feet+2.4){x=px;z=pz;break}}
  const y=s.P.floor(x,z,false,feet);p.x=x;p.z=z;s.world(p,H.pos);
  if(y<=OFF){leave(s);return true}
  if(y<here-1.6){if(F.ja<.05)F.jv=0;F.ja+=here-y;F.gy=undefined}else if(y>here+1.3){F.ja=Math.max(0,F.ja+here-y);F.gy=undefined}
  return false}
 // wyhamowanie po lądowaniu przesuwa bohatera poza walk(): nie może wsunąć go w bryłę
 function clear(s){
  const p=s.local(H.pos,l),feet=p.y-REACH,r=2.6*Math.max(1,S.grow||1);let any=false;
  for(let j=0;j<3;j++){let hitAny=false;for(const o of s.P.solids){if(feet>o.y1-.4||feet+8<o.y0||Math.hypot(p.x-o.cx,p.z-o.cz)>o.rad+r)continue;const k=r-s.P.side(o,p.x,p.z,out);if(k>.02){p.x+=out.x*k;p.z+=out.z*k;hitAny=any=true}}if(!hitAny)break}
  if(any&&s.P.floor(p.x,p.z)>OFF)s.world(p,H.pos)}
 // zejście poza krawędź: pierścień łapie bohatera i przechodzi w zawis
 function leave(s){F.landed=null;F.jcOn=false;F.windup=0;F.swim=0;F.myaw=0;G.ring.visible=true;S.hover=true;H.spd=0;H.gv.copy(F.hd).multiplyScalar(34);F.lift=.5;F.depart=null}

 /* ————— kamera: mur, słup ani posadzka nie wchodzą między bohatera a obiektyw ————— */
 // probe: ile z odcinka p+dir*L jest wolne od brył i posadzki (motion/camera-rig.js); test=true: czy w ogóle jesteśmy przy sanktuarium
 const c0=V(),c1=V(),cp=V();
 function probe(p,dir,L,test=false){
  const s=near(),off=!s||s.dist>s.D.bounds+s.D.top;if(test)return !off;if(off)return L;
  s.local(p,c0);s.local(t.copy(p).addScaledVector(dir,L),c1);const N=Math.max(1,Math.ceil(L/.8));
  for(let i=1;i<=N;i++){cp.lerpVectors(c0,c1,i/N);const f=s.P.floor(cp.x,cp.z);if(f>cp.y-1.7&&f<cp.y+24)return L*(i-1)/N;
   for(const o of s.P.solids){if(cp.y>o.y1+1.7||cp.y<o.y0-1.7||Math.hypot(cp.x-o.cx,cp.z-o.cz)>o.rad+1.7)continue;if(s.P.side(o,cp.x,cp.z,out)<1.7){if(i*L/N<3&&s.P.side(o,c0.x,c0.z,out)<1.7)continue;return L*(i-1)/N}}}
  return L}
 // nad wodą, nie pod nią: obiektyw pod taflą widzi tylko barwę morza; próg narasta od brzegu, żeby kadr nie skakał
 function wet(cam){const s=near();if(!s||s.dist>s.D.bounds+s.D.top)return;const W=s.D.sea;if(!W)return;s.local(cam.position,c1);const e=Math.min(1,Math.max(0,(W.r+6-Math.hypot(c1.x-W.x,c1.z-W.z))/14)),up=W.y+3-c1.y;if(e>0&&up>0){c1.y+=up*e;cam.position.copy(s.world(c1,t))}}

 /* ————— ataki: kamień chroni gwiezdna osłona; czytelna odpowiedź zamiast zniszczenia ————— */
 function ward(s,p,k=1){
  s.view.ward(s.local(p,V()),k);if(k<.5)return;
  G.burst(p,18,130,.5,4,s.D.ward?.spark??0xffe2a0);if(!(s.wardT>S.t)){s.wardT=S.t+.35;G.SFX.hit?.()}
  s.anger=(s.anger||0)+1;
  if(!(s.sayT>S.t)&&!F.talk){s.sayT=S.t+9;G.msg('OSŁONA SANKTUARIUM',s.D.text.ward);ui.bark(s.be,s.D.text.lines[s.line++%s.D.text.lines.length])}}
 // punkt lokalny w bryle budowli albo w ciele strażnika
 const solidAt=(s,p,r)=>{if(p.length()>s.D.bounds+s.D.top)return false;for(const o of s.P.solids)if(p.y<o.y1+r&&p.y>o.y0-r&&s.P.side(o,p.x,p.z,out)<r)return true;const f=s.P.floor(p.x,p.z);return f>OFF&&p.y<f+r&&p.y>f-26};
 // pocisk prev→p: true = zatrzymany na osłonie
 function strike(prev,p,r=0){
  for(const s of list){const R=s.D.bounds+s.D.top,a=s.local(prev,V()),b=s.local(p,V()),e=b.clone().sub(a),L=e.length();
   // odcinek przycięty do kuli wokół sanktuarium: długi promień też jest sprawdzany co 4 j.
   if(L>1e-6){const u=e.divideScalar(L),m=-a.dot(u),h=a.lengthSq()-m*m;if(h>R*R)continue;const w=Math.sqrt(R*R-h),t0=Math.max(0,m-w),t1=Math.min(L,m+w);if(t0>=t1)continue;b.copy(a).addScaledVector(u,t1);a.addScaledVector(u,t0)}else if(a.length()>R)continue;
   const N=Math.max(1,Math.ceil(a.distanceTo(b)/4));
   for(let i=1;i<=N;i++){cp.lerpVectors(a,b,i/N);if(solidAt(s,cp,Math.min(r,3)+.5)){ward(s,s.world(cp,V()));return true}}}
  return false}
 // fala, wybuch, promień obszarowy: osłona rozbłyska, budowla stoi
 function area(p,r){for(const s of list)if(p.distanceTo(s.O)<r+260){if(!(s.areaT>S.t)){s.areaT=S.t+.6;ward(s,p)}return true}return false}
 // czarne iskry łuku i promień Cosmic Bolt (nie przechodzą przez shotHit): sprawdzane tutaj, bez zmian w kodzie broni
 function weapons(s){
  if(s.dist>12000)return;
  const sp=ui.sparks?.()||[];for(const k of sp.slice()){const p=k.g?.position;if(!p||k.ph!==0)continue;const a=s.trail.get(k)||p.clone();if(strike(a,p,Math.min(12,k.r||2)))ui.fizzle(k);else s.trail.set(k,a.copy(p))}
  const bm=ui.beam?.();if(bm&&!(s.beamT>S.t)&&strike(bm[0],bm[1],2))s.beamT=S.t+.3}
 // nowa planeta nie może przeciąć budowli (obwiednia bounds+top); obok wolno, ciążenie i tak wygasza pole sanktuarium
 const blocks=(p,r)=>list.some(s=>p.distanceTo(s.O)<r+s.D.bounds+s.D.top);

 /* ————— zapis: stanie na sanktuarium; stary zapis wewnątrz bryły trafia na taras lądowania ————— */
 function capture(pos){const s=F.landed?.sanct&&F.landed.be.sanct;if(s)pos.s={id:s.id,p:s.local(H.pos).toArray().map(x=>+x.toFixed(2))};return pos}
 function settle(p,pos){ // zwraca ciało, na którym trzeba postawić bohatera
  for(const s of list){
   const own=pos.s&&pos.s.id===s.id&&Array.isArray(pos.s.p)&&pos.s.p.length===3&&pos.s.p.every(Number.isFinite);
   if(!own&&p.distanceTo(s.O)>s.D.bounds+60)continue;
   const a=own?V(...pos.s.p):s.local(p,V()),f=s.P.floor(a.x,a.z,false,own?a.y-REACH+.3:Infinity),stuck=()=>s.P.solids.some(o=>a.y<o.y1&&a.y+7>o.y0&&s.P.side(o,a.x,a.z,out)<2.4);
   if(own&&f>OFF){a.y=f+1.1;if(stuck())a.set(s.pad.x,s.pad.y+1.1,s.pad.z)}
   else{const A=s.D.armillary,ringHit=A&&Math.hypot(Math.hypot(a.x-A.x,a.y-A.y)-A.R,a.z-A.z)<12;
    if(!own&&!(push(s,a,HERO)>0||ringHit||f>OFF&&a.y<f+2))return null;a.set(s.pad.x,s.pad.y+1.1,s.pad.z)}
   s.view.load();s.world(a,p);return s.W}
  return null}

 /* ————— sekret: przyrząd na uboczu, T przy nim. Pole secret układu: key, x, z, r, teksty; aim = azymut punktu, na który trzeba patrzeć (stopnie tolerancji deg) ————— */
 const key=s=>'sanct:'+s.id+':'+s.D.secret.key;
 const found=s=>!!s.D.secret&&!!F.memory?.has('secret_found',{id:key(s)});
 // czy obiektyw patrzy w kierunku celu (liczy się sam azymut, jak na kompasie)
 const aimed=(s,A,p)=>{if(!A.aim)return true;const v=G.camera.getWorldDirection(V()).applyQuaternion(s.I),x=A.aim[0]-p.x,z=A.aim[1]-p.z;return Math.abs(Math.atan2(v.x*z-v.z*x,v.x*x+v.z*z))<A.aim[2]*RAD};
 function use(probe){
  const s=F.landed?.sanct&&F.landed.be.sanct;if(!s||F.talk||F.ja>.5)return null;
  const A=s.D.secret,p=s.local(H.pos,l);if(!A||Math.hypot(p.x-A.x,p.z-A.z)>A.r+4)return null;
  const ok=aimed(s,A,p),got=found(s);
  if(probe)return got?A.hint[1]:ok&&A.aim?A.hint[2]:A.hint[0];
  if(got){s.view.wake(true);G.SFX.hit?.();return true}
  if(!ok){G.msg(...A.miss);G.SFX.hit?.();s.view.miss?.();return true}
  F.memory.record('secret_found',{id:key(s)});s.view.wake(true);G.msg(...A.msg);G.SFX.seal?.();ui.bark(s.be,A.bark);F.save?.();
  return true}

 /* statki konwojów i piratów opływają sanktuarium: odsunięcie w bok od osi lotu fw łagodnym łukiem, dlatego strona ominięcia nie zmienia się w trakcie przelotu */
 const e0=V();
 function detour(p,fw,rad=0){
  for(const s of list){const R0=s.D.bounds+s.D.top+rad,A=R0*2.6;e0.copy(p).sub(s.O);const a=e0.dot(fw);if(Math.abs(a)>=A)continue;
   e0.addScaledVector(fw,-a);const l=e0.length();if(l>=R0)continue;
   const u=t.copy(s.up).addScaledVector(fw,-s.up.dot(fw));e0.addScaledVector(u,260);const m=e0.length();if(m<1e-3)continue;const w=1-(a/A)**2;p.addScaledVector(e0,(R0*1.05-l)*w*w/m)}
  return p}

 // statek zepchnięty unikiem, trafieniem albo awarią silnika nie wchodzi w obrys budowli; true = przesunięty, n = kierunek na zewnątrz
 function expel(p,rad,n){for(const s of list){const R=s.D.bounds+s.D.top+rad;n.copy(p).sub(s.O);const l=n.length();if(l<R&&l>1){n.multiplyScalar(1/l);p.copy(s.O).addScaledVector(n,R);return true}}return false}

 let marked=false;const clearTitle=titleClear();
 function update(dt){
  clearTitle();
  for(const s of list){
   if(F.landed===s.W&&F.ja<.05)clear(s);
   if(F.landed||F.dock){s.dist=H.pos.distanceTo(s.O);s.k=calm(s,s.dist)}
   if(!s.ready&&F.loaded){s.ready=true;if(found(s))s.view.wake(false)}
   if(!marked&&ui.mark)s.marker=ui.mark(s.D.name,s.world(V(0,60,0)),s);
   // cięcie mieczem w kolumnę, balustradę albo strażnika
   const sw=F.W?.swing>0;if(sw&&!s.sw&&s.dist<s.D.bounds+s.D.top){const p=s.local(H.pos,V()),f=t.copy(G.fwd).applyQuaternion(s.I);p.y+=3;for(const d of [6,12,18]){cp.copy(p).addScaledVector(f,d);let h=false;for(const o of s.P.solids)if(o.k!=='rail'&&cp.y<o.y1+2&&cp.y>o.y0-2&&s.P.side(o,cp.x,cp.z,out)<2){h=true;break}if(h){ward(s,s.world(cp,V()));break}}}s.sw=sw;
   if(!s.stood&&s.be.m&&s.be.actor&&s.dist<4000)stand(s);
   weapons(s);s.view.update(dt)}
  marked=true}
 // podeszwy strażnika na posadzce: najniższy punkt siatki po skórowaniu (ramka modelu z pozy wiązania jest niższa niż stopy)
 function stand(s){let m=1e9;const g=s.be.g;g.updateMatrixWorld(true);s.be.m.traverse(o=>{if(!o.isSkinnedMesh)return;const n=o.geometry.attributes.position.count;for(let i=0;i<n;i+=2)m=Math.min(m,s.local(o.getVertexPosition(i,t).applyMatrix4(o.matrixWorld),q).y)});
  if(m<1e8){s.foot+=s.be.pv.position.y-s.foot-m;s.stood=true}}
 /* ujęcie rozmowy: zza ramienia bohatera, z niskiego punktu; w kadrze stopy bohatera i głowa olbrzyma, żadnej bryły między nimi */
 function shot(b,pos,look){
  const s=b&&F.landed?.sanct&&F.landed.be===b&&b.sanct;if(!s)return false;
  const p=s.local(H.pos,V()),a=Math.atan2(p.x,p.z),k=Math.max(1,(S.grow||1)**.95),h=b.d.h*.82;
  let best=null,bc=-1;for(const w of [1,-1])for(const r of [36,27]){const x=p.x+(Math.sin(a)*r+Math.cos(a)*w*13)*k,z=p.z+(Math.cos(a)*r-Math.sin(a)*w*13)*k;const f=s.P.floor(x,z),y=Math.max(f>OFF?f+4.5:p.y+3,p.y+4)*1;let c=30;for(const o of s.P.solids)if(y<o.y1+2&&y>o.y0-2)c=Math.min(c,s.P.side(o,x,z,out));c+=r*.1+(w===1?1.5:0);if(c>bc){bc=c;best=V(x,y,z)}}
  // oś pionowa: środek między głową strażnika a stopami bohatera
  const d1=Math.hypot(best.x,best.z),d2=Math.hypot(best.x-p.x,best.z-p.z),e=(Math.atan2(h-best.y,d1)+Math.atan2(p.y-1-best.y,d2))/2;
  const m=V(p.x*.35,0,p.z*.35),D=Math.hypot(m.x-best.x,m.z-best.z);m.y=best.y+Math.tan(e)*D;
  pos.copy(s.world(best,t));look.copy(s.world(m,t));return true}
 const talkR=b=>F.landed?.sanct&&F.landed.be===b?b.sanct.D.talk.r:0;
 return {list,field,nearest,flight,walk,probe,wet,strike,area,blocks,capture,settle,use,update,detour,expel,talkR,shot,ward,plan}}
