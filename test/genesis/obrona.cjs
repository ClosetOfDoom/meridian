// MERIDIAN Genesis. Obrona osady prawdziwymi atakami: miecz (F.duel, LPM), Blysk (bron 0) i promien (bron 2) wchodza ta sama sciezka
// co w grze (S.lmb*, F.duel.down/up), bez wywolywania zone.hit recznie. Sprawdza tez porazke obrony, ponowna probe i premie +90 tylko raz.
// node test/genesis/obrona.cjs http://127.0.0.1:4173/
'use strict';
const {open}=require('../flota/lib.cjs');
const fails=[];const ok=(n,c,d)=>{console.log(c?'ok  ':'FAIL',n,c?'':JSON.stringify(d));if(!c)fails.push(n)};
(async()=>{
let {p,close}=await open(process.argv[2]);
try{
 const INITF=()=>{
  const {S,H,THREE:T}=G;
  window.call7=()=>dispatchEvent(new KeyboardEvent('keydown',{code:'Digit7'}));
  // ciała pokonanych leżą kilkanaście sekund (GODLIKE §3) i nie należą już do fali
  window.wave=()=>F.life.zone.people.filter(x=>x.raid&&!F.deaths.lying(x));
  window.live=()=>wave().filter(x=>x.hp>0);
  window.land=i=>{F.life.travel(i);step(225,30);F.life.hour(12);step(10,60);if(F.landed!==F.life.worlds[i])throw Error('ladowanie');S.hp=100;H.inv=9};
  window.toChief=()=>{G.H.pos.copy(F.life.zone.people[0].world);step(2,60)};
  window.look=d=>{H.q.setFromRotationMatrix(new T.Matrix4().lookAt(new T.Vector3(),d.clone().negate(),new T.Vector3(0,1,0)))};
  // bohater 9 j. od bestii, patrzy na nia; zwraca odleglosc
  window.face=(a,r=9)=>{const dir=a.world.clone().sub(H.pos);dir.y*=.2;if(dir.length()<1)dir.set(0,0,1);dir.normalize();H.pos.copy(a.world).addScaledVector(dir,-r);look(dir);if(F.landed&&F.hd)F.hd.copy(dir);H.gv.set(0,0,0);H.spd=0;S.hp=100;H.inv=9;return H.pos.distanceTo(a.world)};
  window.attack=(w,frames)=>{
   if(w==='sword'){const a=live()[0];if(a)face(a,12); /* zasięg klingi, nie dawne 90 j. */S.aim=false;F.W.cd=0;S.lmbDown=S.lmb=true;F.duel.down();S.lmb=false;F.duel.up();step(60,60);return}
   const i=w==='blast'?0:2;F.W.wpn=i;F.W.cd=0;S.aim=true;S.lmbDown=S.lmb=true;S.lmbUp=false;
   for(let k=0;k<frames;k++){if(k%10===0){const a=live()[0];if(a)face(a)}step(1,60)}
   S.lmbDown=S.lmb=false;S.lmbUp=true;step(30,60);S.aim=false};
 };await p.evaluate(INITF);
 for(const [i,w,fr] of [[0,'sword',0],[1,'blast',113],[2,'beam',70]]){
  const R=await p.evaluate(([i,w,fr])=>{
   land(i);const z=F.life.zone;toChief();call7();step(2,60);
   if(live().length!==3)throw Error('spawn '+live().length);
   const res0=F.res,hp0=live().map(x=>x.hp);
   // pierwszy prawdziwy atak w pierwsza bestie
   const first=live()[0];face(first,w==='sword'?12:9);attack(w,fr);
   const dmg=first.hp<hp0[0];
   let tries=0;while(live().length&&tries<40){tries++;const a=live()[0];face(a,w==='sword'?12:9);attack(w,fr)}
   step(3,60);
   return {w,dmg,tries,left:live().length,safe:z.site.safe,dres:F.res-res0,raidsGone:wave().length===0}},[i,w,fr]);
  ok(`${R.w}: prawdziwy atak rani bestie`,R.dmg,R);
  ok(`${R.w}: obrona wygrana, osada bezpieczna, +90 raz`,R.left===0&&R.safe&&R.raidsGone&&R.dres>=90&&R.dres<=120,R);
  const again=await p.evaluate(()=>{const r0=F.res;toChief();call7();step(3,60);return {raid:wave().length,dres:F.res-r0}});
  ok(`${w}: po zwyciestwie 7 nie startuje drugiej obrony i nie daje premii`,again.raid===0&&again.dres===0,again);
 }
 // porazka -> ponowna proba -> premia tylko raz (swieza strona: ponowne ladowanie na tym samym swiecie)
 await close();({p,close}=await open(process.argv[2]));await p.evaluate(INITF);
 const F1=await p.evaluate(()=>{
  land(0);const z=F.life.zone;toChief();const res0=F.res;call7();step(2,60);
  const spawned=live().length;
  // gracz nie broni: bestie przerywaja linie strazy albo uplywa czas
  let t=0;while(wave().length&&t<70){G.S.hp=100;G.H.inv=9;toChief();step(60,30);t++}
  return {spawned,gone:wave().length===0,safe:z.site.safe,dres:F.res-res0,t}});
 ok('porazka: obrona konczy sie bez nagrody i bez statusu bezpiecznej osady',F1.spawned===3&&F1.gone&&!F1.safe&&F1.dres===0,F1);
 const F2=await p.evaluate(()=>{
  const z=F.life.zone,res0=F.res;toChief();call7();step(2,60);const spawned=live().length;
  let k=0;while(live().length&&k<40){k++;attack('sword',0)}
  step(3,60);return {spawned,left:live().length,safe:z.site.safe,dres:F.res-res0}});
 // Dominion I: porazka oznacza okupacje, odbicie to czterech napastnikow (pierwsza obrona nadal trzech, asercja wyzej)
 ok('porazka zajmuje osade, odbicie: czterech napastnikow',F2.spawned===4,F2);
 ok('ponowna proba po porazce: wygrana, +90',F2.left===0&&F2.safe&&F2.dres>=90&&F2.dres<=120,F2);
 const F3=await p.evaluate(()=>{const r0=F.res;toChief();call7();step(3,60);return {raid:wave().length,dres:F.res-r0}});
 ok('premia za obrone tylko raz',F3.raid===0&&F3.dres===0,F3);
}catch(e){console.log('FAIL wyjatek',e.message);fails.push('wyjatek')}
finally{await close()}
console.log(fails.length?'FAILED '+fails.length:'PASS');process.exit(fails.length?1:0);
})();
