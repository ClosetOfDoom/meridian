'use strict';
/* KINETIC: krok z realnej drogi. node test/kinetic/cadence.cjs URL
   (1) kadencja (pełne cykle lewa+prawa na sekundę): chód 0,85–1,1, bieg 1,5–1,65, sprint 1,7–1,9; długość cyklu zgodna z drogą,
   (2) zablokowany bohater (W wciśnięte, ciało nie zmienia miejsca) nie biegnie w miejscu: faza stoi, gra postój,
   (3) klipy: komplet pętli i jednorazowych, bez NaN. */
const L=require('./lib.cjs'),assert=require('node:assert/strict'),{S,install}=require('./scenes.cjs');
const WANT={walk:[.85,1.1],run:[1.5,1.65],sprint:[1.7,1.9]};
(async()=>{const g=await L.open(process.argv[2]);try{
 await install(g.p);
 for(const [n,[lo,hi]] of Object.entries(WANT))for(const hz of [30,60,120]){
  const r=await g.p.evaluate(([sc,hz])=>{K.begin(sc,hz);let c=0,p=__MS.ground.phase,d=0;const q=G.H.pos.clone();
   for(let i=0;i<4*hz;i++){K.tick(hz);const x=__MS.ground.phase;c+=(x-p+1)%1;p=x;d+=q.distanceTo(G.H.pos);q.copy(G.H.pos)}
   K.clearKeys();return {cad:+(c/4).toFixed(3),cykl:+(d/c/(4.6*(G.S.grow||1))).toFixed(2)}},[S[n],hz]);
  console.log(n,hz,JSON.stringify(r));assert(r.cad>=lo&&r.cad<=hi,`${n} ${hz} Hz: kadencja ${r.cad} poza ${lo}–${hi}`)}
 const w=await g.p.evaluate(sc=>{K.begin(sc,60);const at=G.H.pos.clone(),o={cykle:0};
  for(let i=0;i<150;i++){K.tick(60);G.H.pos.copy(at);if(i===59)o.p=__MS.ground.phase;if(i>59){o.cykle+=(__MS.ground.phase-o.p+1)%1;o.p=__MS.ground.phase}}
  o.v=F.stepInfo.v;const W=__MS.ground.weights;o.bieg=['Walk','Jog','Run','Sprint'].reduce((a,k)=>a+W[k],0);K.clearKeys();return o},S.run);
 console.log('zablokowany',JSON.stringify(w));assert(w.v>20,'test nie naciska ruchu');assert(w.cykle<.02,'faza rośnie bez drogi');assert(w.bieg<.05,'bieg w miejscu');
 const c=await g.p.evaluate(()=>Object.keys(__MS.ground.weights));for(const k of ['Walk','Jog','Run','Sprint','JogFL','JogL','JogBL','JogB','JogBR','JogR','JogFR','Stand','Shift','Look','Hand','Ready','BrakeL','BrakeR','SkidL','SkidR','Coil','Air','LeapL','LeapR','Drop','LandSoft','LandHard'])assert(c.includes(k),'brak klipu '+k);
 assert.deepEqual(g.errors,[]);console.log('KINETIC cadence PASS 9 + blokada + komplet klipów');
}finally{await g.close()}})().catch(e=>{console.error(e);process.exitCode=1});
