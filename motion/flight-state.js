// STANY LOTU: jedno źródło prawdy o tym, co bohater robi w powietrzu, i jak gęste jest to powietrze.
//   F.flightState = {state,k,g,bank,air,low,speed,t,was}  – ten sam obiekt co klatkę; tylko do odczytu dla innych modułów
//     state: STATES poniżej, k: pewność stanu 0..1, g: przeciążenie w g (siła bezwładności, bez ciążenia), bank: -1..1 (+ w lewo),
//     air: gęstość powietrza 0..1, low: 0..1 (1 = tuż nad gruntem, 0 = powyżej 300 j. albo poza atmosferą planety), speed: j./s, t: czas w stanie.
//   F.air(planeta|nazwa, wysokość) → 0..1  – ta sama krzywa, która hamuje pęd w fizyce (motion/terra.js air), próżnia = 0
//     F.air.temp(planeta) -1 (mróz) .. 1 (żar), F.air.tint(planeta) i F.air.heat(planeta) → THREE.Color (mgła pary, poświata wejścia),
//     F.air.wind 0..1: siła wiatru (sygnał dla dźwięku i peleryny), F.air.here: gęstość przy bohaterze.
//     F.air.world/opacity/layer: dawne pola nieba, nadal ustawia je motion/terra.js.
// Stan wynika z przyspieszenia, prędkości kątowej i toru (motion/flight.js sig), nie z klawisza. Moduł niczego nie zmienia w ruchu:
// czyta H, a pisze tylko obroty kości (F.rig, cofane co klatkę) i własne pola.
import * as T from 'three';
import {air as density,unfinished} from './terra.js';
import {gfx} from './gfx.js';
export const STATES=['ziemia','zawis','ruszenie','przelot','rozpedzanie','dopalacz','hamowanie','przechyl-l','przechyl-p','wznoszenie','nurkowanie','nawrot','niski','podejscie','start'];
const {clamp,smoothstep:s,damp}=T.MathUtils;
// sprężyna tłumiona o stałym podkroku: ten sam ruch przy 30, 60 i 120 Hz; w = pulsacja, z = tłumienie (<1 lekko przestrzeliwuje)
export function spring(w,z){return {x:0,v:0,step(dt,to){for(let left=Math.min(dt,.1);left>1e-6;left-=1/240){const h=Math.min(left,1/240);this.v+=(w*w*(to-this.x)-2*z*w*this.v)*h;this.x+=this.v*h}return this.x},reset(x=0){this.x=x;this.v=0}}}
export const G1=45; // 1 g w jednostkach gry (9,81 m/s² · 4,6 j./m)
export function flightState(G,F){
 const {H,S}=G,cols={};
 // ————— powietrze —————
 const air=(b,h)=>{if(typeof b==='string'){const n=b;b=null;for(const p of F.planets)if(p.n===n)b=p}return b&&b.R>0&&!unfinished(b)&&!(b.cutT>0||b.absT>0)?Math.min(1,density(b,h)):0};
 // barwa i temperatura z barwy atmosfery planety; nieznany świat dostaje je tą samą drogą
 const look=b=>{if(!b)return look({n:'',atm:0xcfe4ff});const k=b.n+b.atm;if(cols[k])return cols[k];const a=new T.Color(b.horizon??b.atm??0xcfe4ff),o=new T.Color(b.atm??0xcfe4ff),cold=clamp((o.b-o.r)*1.25,-1,1);
  const temp=b.n==='LODOWA'?-1:clamp(cold>0?-cold*.3:-cold,-1,1),tint=a.clone().lerp(new T.Color(0xffffff),.55),heat=new T.Color(temp>.2?0xff6420:temp<-.6?0x62b0ff:0xff7c2c).lerp(o,.12);
  return cols[k]={temp,tint,heat}};
 air.temp=b=>look(b).temp;air.tint=b=>look(b).tint;air.heat=b=>look(b).heat;air.wind=0;air.here=0;air.world=null;air.opacity=0;air.layer='';
 // terra.js przypisuje tu opis nieba (albo null): trafia do pól, funkcja zostaje
 Object.defineProperty(F,'air',{configurable:true,enumerable:true,get:()=>air,set:v=>{air.world=v?.world??null;air.opacity=v?.opacity??0;air.layer=v?.layer??''}});
 // ————— stan —————
 const st={state:'ziemia',k:1,g:0,bank:0,air:0,low:0,speed:0,t:0,was:''},K={};let hold=0;
 const ORDER=['start','podejscie','nawrot','hamowanie','ruszenie','rozpedzanie','przechyl-l','przechyl-p','dopalacz','wznoszenie','nurkowanie','niski','przelot','zawis'];
 function classify(dt,fl){
  const g=fl.sig,m=fl.m,b=H.boost,sp=g.speed,mv=s(sp,8,60),turn=st.bank;
  K.start=m.up>=0?(1-s(m.up,.95,1.25))*(m.up<.3?1:s(g.climb,.1,.35)):0;
  K.podejscie=Math.max(g.sink*(1-s(b,.3,.8)),S.hover&&g.climb<-1.1&&sp>25?s(g.low,.05,.4):0);
  K.nawrot=s(Math.abs(g.yaw),2.4,4.2);
  K.hamowanie=s(-g.az,70,260)*s(sp,6,40);
  K.ruszenie=s(g.az,55,140)*s(sp,2,14)*(1-s(sp,95,150));
  K.rozpedzanie=s(g.az/(sp+110),.45,1)*s(Math.max(b,(sp-260)/900),.08,.4);
  const bank=s(Math.abs(turn),.18,.5)*mv;K['przechyl-l']=turn>0?bank:0;K['przechyl-p']=turn<0?bank:0;
  K.dopalacz=s(Math.max(b,(sp-900)/1800),.35,.8);
  K.wznoszenie=s(g.climb,.2,.55)*mv;K.nurkowanie=s(-g.climb,.35,.8)*mv*s(g.vz,10,60);
  K.niski=g.low*mv;K.przelot=mv;K.zawis=1;
  let to='zawis';for(const n of ORDER)if(K[n]>(n===st.state?.3:.55)){to=n;break}
  if(to!==st.state&&(st.state==='ziemia'||(hold+=dt)>=.05)){st.was=st.state;st.state=to;st.t=0;hold=0}else{if(to===st.state)hold=0;st.t+=dt}
  st.k=to===st.state?clamp(K[to],0,1):st.k}
 // ————— bezwładność ciała —————
 // siła w osiach ciała (g): x + w lewo, y + w górę, z + w przód; skręt przy stałej prędkości liczy się jako dośrodkowa
 const f=new T.Vector3(),aLon=spring(10.5,.42),aLat=spring(9.5,.42),aVer=spring(9,.4),eLon=spring(14,.38),eLat=spring(13,.38),torso=spring(8.5,.55),roll=spring(8,.5),head=spring(12,.62);let w=0;
 const soft=(x,a)=>x/(a+Math.abs(x)); // nasycenie: 5 g i 50 g mieszczą się w zakresie stawu
 function body(dt,fl,on){
  const rig=F.rig,W=F.W,busy=S.clip||S.over||H.punch>0||W&&(W.ch||W.swing>0||W.lz||W.guard>0||W.rec>0);
  w=damp(w,on&&!busy?(1-(S.aimK||0))*(1-clamp((F.aureola?.lift||0)/.2,0,1)):0,busy?22:7,dt);
  const lon=on?soft(f.z,9):0,lat=on?soft(f.x,7):0,ver=on?soft(f.y,8):0;
  aLon.step(dt,lon);aLat.step(dt,lat);aVer.step(dt,ver);eLon.step(dt,aLon.x);eLat.step(dt,aLat.x);torso.step(dt,lon);roll.step(dt,lat);head.step(dt,clamp(fl?fl.sig.yaw/3.2:0,-1,1)*(on?1:0));
  if(w<.004||!rig||!rig.begin())return;
  const q=air.wind,t=S.t,fl1=(Math.sin(t*31)+.6*Math.sin(t*47.3+1.7))*q*.016,fl2=(Math.sin(t*37.1+2)+.6*Math.sin(t*53.9))*q*.016;
  // tułów zostaje za zrywem i dogania go z lekkim przestrzeleniem; w skręcie kładzie się do środka
  rig.turn('Spine1',1,0,0,clamp(-torso.v*.012,-.14,.14),w);rig.turn('Spine1',0,0,1,-roll.x*.13,w);
  rig.turn('Neck',0,1,0,head.x*.2,w);rig.turn('Head',1,0,0,clamp(torso.v*.009,-.1,.1)+aVer.x*.07,w);
  // ręce: do tyłu przy rozpędzaniu i pod naporem powietrza, w przód przy hamowaniu, na zewnątrz łuku w skręcie, ciężkie przy wyrwaniu w górę
  const back=aLon.x*.34+q*.1,side=-aLat.x*.3,down=aVer.x*.2;
  rig.turn('LeftArm',1,0,0,back+fl1*.5,w);rig.turn('RightArm',1,0,0,back+fl2*.5,w);
  rig.turn('LeftArm',0,0,1,Math.max(-.12,side-down+Math.abs(aLat.x)*.08),w);rig.turn('RightArm',0,0,1,Math.min(.12,side+down-Math.abs(aLat.x)*.08),w);
  // przedramiona spóźniają się za ramionami
  rig.turn('LeftForeArm',1,0,0,clamp((aLon.x-eLon.x)*-.5,-.3,.3)+fl1,w);rig.turn('RightForeArm',1,0,0,clamp((aLon.x-eLon.x)*-.5,-.3,.3)+fl2,w);
  rig.turn('LeftForeArm',0,0,1,clamp((aLat.x-eLat.x)*.45,-.25,.25),w);rig.turn('RightForeArm',0,0,1,clamp((aLat.x-eLat.x)*.45,-.25,.25),w)}
 function reset(){for(const x of [aLon,aLat,aVer,eLon,eLat,torso,roll,head])x.reset();w=0;hold=0}
 // co klatkę, po pozie z klipów i przed rysowaniem obręczy
 function pose(dt){
  const ms=window.__MS,fl=ms?.ok?ms.flight:null,gnd=!!(F.landed||F.dock),b=F.near;if(!(dt>0))return;
  const h=b?.ctr?H.pos.distanceTo(b.ctr)-b.R*(b.size??1):1e9;air.here=air(b,Math.max(0,h));
  const on=!!fl&&!gnd&&ms.fw>.5;
  st.air=air.here;st.low=!gnd&&b&&fl&&air.here>0?fl.sig.low:0;
  if(on){const g=fl.sig,v=g.speed;f.set((g.ax+v*g.yaw)/G1,(g.ay-v*g.pit)/G1,g.az/G1);st.g=damp(st.g,Math.min(60,f.length()),12,dt);st.speed=v;st.bank=clamp(-H.bank/.7,-1,1);classify(dt,fl)}
  else{f.set(0,0,0);st.g=damp(st.g,0,12,dt);st.speed=0;st.bank=0;st.k=1;if(gnd&&st.state!=='ziemia'){st.was=st.state;st.state='ziemia';st.t=0}else st.t+=dt}
  air.wind=damp(air.wind,gnd?0:Math.sqrt(air.here)*s(H.spd+(H.gv?.length()||0),90,1500),gnd?9:5,dt);if(air.wind<1e-4)air.wind=0;if(!air.here)air.wind=0;
  if(fl)body(dt,fl,on)}
 F.flightState=st;
 return {state:st,pose,reset,force:f,get weight(){return w},K,motion:()=>gfx.motion}}
