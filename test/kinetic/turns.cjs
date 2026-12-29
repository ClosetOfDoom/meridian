'use strict';
/* KINETIC: skręty, start, hamowanie, obrót w miejscu i pochylenie przy 30/60/120 Hz.
   node test/kinetic/turns.cjs URL
   - start: 90% prędkości biegu w <= 0,25 s, bez skoku do pełnej w pierwszej klatce
   - stop: po puszczeniu W bohater dobiega 1..6 j. i stoi po <= 0,3 s
   - zawrót 180°: twarz w nowym kierunku (<20°) po <= 0,35 s, w trakcie kostka stopy podporowej zablokowana (oś obrotu; średni poślizg < 1,5 cm/klatkę @60 przy obrocie ciała o 180° w 0,2 s)
   - skręt w lewo/prawo w biegu: przechył do środka zakrętu (roll ujemny w lewo, dodatni w prawo)
   - obrót kamery o 180° na postoju: model zostaje w świecie do progu, potem obraca się w miejscu krokami
     (każda stopa zrobiła krok, poślizg stóp w kontakcie < 25 cm/s), na końcu twarz w strefie martwej (< 75° od kamery) */
const L=require('./lib.cjs'),assert=require('node:assert/strict');
(async()=>{
 const g=await L.open(process.argv[2]);await g.p.evaluate(()=>K.golyGrunt('PIASKOWA'));const out=[];
 try{
  await g.p.evaluate(()=>{
   const {THREE:T,H,S,keys}=G;
   K.site=()=>{const d=G.sunDir.clone().multiplyScalar(4).add(new T.Vector3(.3,1,.2)).normalize();return K.land('PIASKOWA',d.toArray(),[0,0,1])};
   K.facing=()=>{const n=H.pos.clone().sub(F.landed.ctr).normalize();G.heroModel.updateWorldMatrix(true,false);return new T.Vector3(0,0,1).transformDirection(G.heroModel.matrixWorld).projectOnPlane(n).normalize()};
   K.ang=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a.dot(b))))*180/Math.PI;
   K.sole=k=>K.B[k+'Foot'].getWorldPosition(new T.Vector3()).add(K.B[k+'ToeBase'].getWorldPosition(new T.Vector3())).multiplyScalar(.5);
  });
  for(const hz of [30,60,120]){
   const r=await g.p.evaluate(hz=>{
    const {THREE:T,H,S,keys}=G,o={hz};
    // start
    const b=K.site();keys.KeyW=true;let p0=H.pos.clone();K.step(1,hz);o.first=+(H.pos.distanceTo(p0)*hz).toFixed(1);
    let t=1/hz;for(;t<1;t+=1/hz){p0.copy(H.pos);K.step(1,hz);if(H.pos.distanceTo(p0)*hz>.9*32)break}o.start=+t.toFixed(3);
    K.step(hz,hz);
    // stop
    keys.KeyW=false;p0.copy(H.pos);let stopT=0,prev=H.pos.clone();
    for(let i=0;i<hz;i++){K.step(1,hz);const v=H.pos.distanceTo(prev)*hz;prev.copy(H.pos);if(v>.5)stopT=(i+1)/hz}
    o.glide=+H.pos.distanceTo(p0).toFixed(2);o.stopT=+stopT.toFixed(3);
    // zawrót 180°
    keys.KeyW=true;K.step(hz,hz);const want=K.facing().negate();keys.KeyW=false;keys.KeyS=true;
    let turnT=null,slip=0,sn=0;const ank=k=>K.B[k+'Foot'].getWorldPosition(new T.Vector3());const lp=['Left','Right'].map(k=>ank(k).sub(b.ctr));
    for(let i=0;i<hz*.6;i++){K.step(1,hz);
     ['Left','Right'].forEach((k,j)=>{const P=ank(k).sub(b.ctr);if(__MS.ik.locks[j]>.99&&i<hz*.35){slip+=K.cm(P.clone().sub(lp[j]).projectOnPlane(P.clone().normalize()).length());sn++}lp[j]=P});
     if(turnT===null&&K.ang(K.facing(),want)<20)turnT=(i+1)/hz}
    o.turnT=turnT;o.turnSlip=+(slip/Math.max(1,sn)*hz/60).toFixed(2);o.turnLocked=sn;keys.KeyS=false;K.step(hz,hz);
    // przechył w zakręcie (obrót kamery w biegu)
    const roll=dir=>{keys.KeyW=true;K.step(hz*.6,hz);let m=0;for(let i=0;i<hz*.5;i++){const n=H.pos.clone().sub(b.ctr).normalize();F.hd.applyAxisAngle(n,dir*2.2/hz);K.step(1,hz);m+=__MS.lean.roll}keys.KeyW=false;K.step(hz,hz);return m/(hz*.5)};
    o.rollL=+roll(1).toFixed(3);o.rollR=+roll(-1).toFixed(3);
    // obrót w miejscu
    K.site();K.step(hz,hz);const f0=K.facing();let still=0,steps=[0,0],low=[true,true],cs=0,cn=0;const last=['Left','Right'].map(k=>K.sole(k).sub(b.ctr)),base=['Left','Right'].map(k=>K.cm(K.alt(b,K.sole(k))));
    for(let i=0;i<hz*1.6;i++){
     const n=H.pos.clone().sub(b.ctr).normalize();if(i<hz)F.hd.applyAxisAngle(n,Math.PI/hz);K.step(1,hz);
     if(i<hz*.3)still=Math.max(still,K.ang(K.facing(),f0));
     ['Left','Right'].forEach((k,j)=>{const P=K.sole(k);const a=K.cm(K.alt(b,P));const R=P.clone().sub(b.ctr);
      if(a>base[j]+3&&low[j]){steps[j]++;low[j]=false}if(a<base[j]+1.5)low[j]=true;
      if(a<base[j]+1.5){cs+=K.cm(R.clone().sub(last[j]).projectOnPlane(n).length());cn++}last[j]=R});
    }
    o.idleStill=+still.toFixed(1);o.steps=steps;o.idleSlip=+(cs/Math.max(1,cn)*hz).toFixed(1);o.idleEnd=+K.ang(K.facing(),F.hd.clone().projectOnPlane(H.pos.clone().sub(b.ctr).normalize()).normalize()).toFixed(1);
    K.clearKeys();return o},hz);
   out.push(r);console.log(JSON.stringify(r));
  }
  for(const o of out){
   assert(o.first<32*.5,'start bez przyspieszenia '+JSON.stringify(o));
   assert(o.start<=.25,'start za wolny '+JSON.stringify(o));
   assert(o.glide>1&&o.glide<6&&o.stopT<=.3,'hamowanie '+JSON.stringify(o));
   assert(o.turnT!==null&&o.turnT<=.35,'zawrót za wolny '+JSON.stringify(o));
   assert(o.turnSlip<1.5&&o.turnLocked>0,'poślizg zablokowanej stopy w zawrocie '+JSON.stringify(o));
   assert(o.rollL<-.02&&o.rollR>.02,'przechył w złą stronę '+JSON.stringify(o));
   assert(o.idleStill<15,'model obraca się z kamerą na postoju '+JSON.stringify(o));
   assert(o.steps[0]>=1&&o.steps[1]>=1,'obrót w miejscu bez kroków '+JSON.stringify(o));
   assert(o.idleSlip<25,'poślizg stóp przy obrocie w miejscu '+JSON.stringify(o));
   assert(o.idleEnd<76,'po obrocie twarz dalej od kamery niż próg obrotu w miejscu (75°) '+JSON.stringify(o));
  }
  assert.deepEqual(g.errors,[]);
  console.log('KINETIC turns PASS',out.length);
 }finally{await g.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
