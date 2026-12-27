'use strict';
/* KINETIC: klawisz wciśnięty tuż przed dotknięciem ziemi nie ginie. node test/kinetic/bufor.cjs URL
   Start (E) i skok (Spacja) podczas opadania z niskiego skoku, przy 30, 60 i 120 Hz: wciśnięte 0,1 s przed ziemią działają,
   wciśnięte dawno temu (skok 0,5 s, start 0,8 s) nie działają same z siebie. */
const L=require('./lib.cjs'),assert=require('node:assert/strict');
(async()=>{const g=await L.open(process.argv[2]);try{
 for(const hz of [30,60,120])for(const [co,przed,ma] of [['start',.1,true],['skok',.1,true],['start',.8,false],['skok',.5,false]]){
  const r=await g.p.evaluate(([co,przed,hz])=>{const b=K.land('ZIELONA',[.3,.8,.5]),{keys}=G,e=c=>dispatchEvent(new KeyboardEvent('keydown',{code:c}));
   // spadek o zadanym czasie do ziemi; g planety jak w grze
   const t0=przed;F.jv=0;F.ja=.5*b.g*t0*t0;const h0=F.ja;
   if(co==='start')e('KeyE');else keys.Space=true;
   let ziemia=null,skutek=null;for(let i=0;i<1.4*hz&&skutek===null;i++){K.step(1,hz);const t=(i+1)/hz;if(ziemia===null&&(F.ja<=0||!F.landed))ziemia=t;
    if(co==='start'?(F.windup>0||!F.landed):F.jcOn)skutek=t}
   K.clearKeys();K.step(3,hz);F.windup=0;F.eBuf=0;F.jcOn=false;return {h0:+h0.toFixed(2),ziemia,skutek}},[co,przed,hz]);
  console.log(hz+' Hz',co,przed+' s przed ziemią',JSON.stringify(r));
  assert(r.h0>=(co==='start'?.2:.05),'test nie zaczyna w powietrzu');assert.equal(r.skutek!==null,ma,ma?'klawisz zginął':'klawisz zadziałał po czasie');if(ma)assert(r.skutek-(r.ziemia??przed)<=.05+2/hz,'spóźnione')}
 assert.deepEqual(g.errors,[]);console.log('KINETIC bufor PASS')}finally{await g.close?.();await g.browser?.close()}})().catch(e=>{console.error(e);process.exit(1)});
