import * as T from 'three';
/* IMPACT (F.impacts): jedno zdarzenie na każdy potwierdzony kontakt. Moduł nie liczy obrażeń ani zasięgu; opisuje, co się stało,
   i rozdziela to na odbiorców (zatrzymanie, reakcja ciała, kamera, dźwięk, ślady). Kto chce reagować na uderzenie, podpina się tutaj.
   Zdarzenie e (jeden wspólny obiekt, ważny tylko w czasie wywołania):
    id        numer ciosu (jeden zamach = jeden numer, także przy wielu celach); n – który to cel tego ciosu
    p, dir, normal   punkt kontaktu, kierunek ruchu ostrza w tym punkcie, normalna powierzchni (w stronę atakującego)
    speed     prędkość ostrza względem celu [j./s]; power 0..2 siła ciosu; mass 0..3 masa celu; material jak w vfx/impacts.js
    weapon    'blade'|'edge'|'wave'|'charged'|'beam'|'arrow'|'parry'|'rupture'; cls 'light'|'heavy'|'finisher'|'charged'|'parry'
    kind, o   rodzaj celu i cel; killed; stop – zatrzymanie w sekundach (0 = bez zatrzymania)
   Zatrzymanie dotyczy tylko klipu bohatera i trafionego ciała. Świat, kamera, wejście gracza i render idą dalej. */
export const LEAD=.02; // tyle ciało trafionego zdąży drgnąć, zanim zastygnie razem z ostrzem [s]
export const STOP={light:[.025,.04],heavy:[.045,.07],finisher:[.06,.085],charged:[.075,.11],parry:[.055,.085]};
export const BUDGET=.13,RECOVER=.22; // najwyżej tyle zatrzymania naraz; oddaje się z prędkością RECOVER s na sekundę gry
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const stopOf=(cls,k=.5)=>{const [a,b]=STOP[cls]||STOP.light;return a+(b-a)*clamp(k,0,1)};
/* Zegar zatrzymania: najpierw twarde (ułamek HARD czasu), potem wyjście ze zwolnienia. Liczony w odcinkach 1/960 s,
   więc klip traci tyle samo czasu przy 30, 60 i 120 Hz. Zwraca część klatki, o którą klip idzie dalej. */
const HARD=.02,RAMP=.4;
export function stopClock(){
 let left=0,full=0,spent=0;
 return {get left(){return left},get spent(){return spent},
  add(sec){ // dłuższe z dwóch, bez sumowania; wspólny budżet na serie i wiele celów
   const s=Math.min(sec,Math.max(0,BUDGET-spent+left));if(!(s>left+1e-4))return 0;spent+=s-left;left=full=s;return s},
  tempo(dt){if(!(dt>0))return 1;spent=Math.max(0,spent-RECOVER*dt);if(left<=0)return 1;
   const n=Math.max(1,Math.ceil(dt*960)),h=dt/n;let go=0;
   for(let i=0;i<n;i++){if(left<=0){go+=h;continue}const r=left/full,q=r>RAMP?HARD:HARD+(1-HARD)*Math.pow(1-r/RAMP,2)*.6;go+=h*q;left-=h}
   if(left<1e-6)left=0;return go/dt},
  clear(){left=full=0}}}
export function impactBus(G,F){
 const V=()=>new T.Vector3(),subs=[],stats={events:0,stops:0,byWeapon:{}},log=[];
 const e={id:0,n:0,p:V(),dir:V(),normal:V(),speed:0,power:1,mass:1,material:'flesh',weapon:'blade',cls:'light',kind:'',o:null,killed:false,stop:0,move:''};
 const MASS={light:.5,medium:1,heavy:2,boss:3};
 const massOf=(kind,o)=>kind==='mob'?o.heavy?1.4:o.raid?.8:.7:kind==='manta'?.4:kind==='rock'||kind==='wall'?3:MASS[F.combat?.massOf?.(kind,o)]??1;
 function emit(x){
  e.id=x.id||0;e.n=x.n||1;e.p.copy(x.p);e.dir.copy(x.dir);if(e.dir.lengthSq()<1e-8)e.dir.copy(G.fwd);e.dir.normalize();
  if(x.normal)e.normal.copy(x.normal).normalize();else e.normal.copy(e.dir).negate();
  e.speed=x.speed||0;e.power=x.power??1;e.material=x.material||'flesh';e.weapon=x.weapon||'blade';e.cls=x.cls||'light';e.kind=x.kind||'';e.o=x.o||null;e.killed=!!x.killed;e.mass=x.mass??massOf(e.kind,e.o);e.move=x.move||'';
  e.stop=typeof x.stop==='number'?x.stop:stopOf(e.cls,x.k??.25+.3*e.mass);
  stats.events++;stats.byWeapon[e.weapon]=(stats.byWeapon[e.weapon]||0)+1;
  if(e.stop&&F.nova?.freeze(e.stop))stats.stops++;
  log.push({t:G.S.t,id:e.id,n:e.n,weapon:e.weapon,cls:e.cls,kind:e.kind,material:e.material,speed:+e.speed.toFixed(1),stop:+e.stop.toFixed(4),p:e.p.clone(),dir:e.dir.clone(),normal:e.normal.clone()});if(log.length>64)log.shift();
  for(const f of subs)f(e);return e}
 return {emit,stats,log,last:e,on(f){subs.push(f);return ()=>{const i=subs.indexOf(f);if(i>=0)subs.splice(i,1)}},stopOf}
}
