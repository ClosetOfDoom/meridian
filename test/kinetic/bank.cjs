'use strict';
/* KINETIC: lot - przechył i poza przy 30/60/120 Hz.
   node test/kinetic/bank.cjs URL
   - skręt w lewo (A) / w prawo (D) w przelocie: kierunek lotu skręca w tę stronę, głowa bohatera przesuwa się do środka skrętu
     (względem kości Hips, wzdłuż lewej osi bohatera), normalna pierścienia przechyla się do środka skrętu; L i R symetryczne względem lotu prostego (C)
   - boost: całe ciało pochylone w kierunku lotu (głowa przed biodrami > 25 cm modelu), pierścień nie zasłania sylwetki:
     kamera dalej niż 1,8 wysokości bohatera i rzut głowy oraz stóp mieści się w kadrze
   - hamowanie (puszczony boost, prędkość spada): pochylenie maleje, bez NaN */
const L=require('./lib.cjs'),assert=require('node:assert/strict');
(async()=>{
 const g=await L.open(process.argv[2]);const out=[];
 try{
  for(const hz of [30,60,120]){
   const r=await g.p.evaluate(hz=>{
    const {THREE:T,H,S,keys,camera:cam}=G,V=()=>new T.Vector3(),o={hz};
    const fly=()=>{K.clearKeys();F.landed=null;F.dock=null;S.hover=false;H.pos.set(-18000,26000,-63000);H.q.identity();H.spd=130;H.boost=0;H.yawV=H.pitchV=0;H.bank=0;F.stellar?.reset();K.step(hz,hz)};
    const left=()=>new T.Vector3(1,0,0).applyQuaternion(H.q);
    const fwd=()=>new T.Vector3(0,0,1).applyQuaternion(H.q);
    const head=()=>K.B.Head.getWorldPosition(V()).sub(K.B.Hips.getWorldPosition(V()));
    // normalna pierścienia: oś lokalna pierścienia, która w locie prostym pokrywa się z górą bohatera (pierścień leży pod stopami)
    let ax=null;const ringN=()=>{G.ring.updateWorldMatrix(true,false);const up=new T.Vector3(0,1,0).applyQuaternion(H.q);
     if(!ax){let b=0;for(const a of [[1,0,0],[0,1,0],[0,0,1]]){const v=new T.Vector3(...a).transformDirection(G.ring.matrixWorld),d=v.dot(up);if(Math.abs(d)>Math.abs(b)){b=d;ax=new T.Vector3(...a).multiplyScalar(Math.sign(d))}}}
     return ax.clone().transformDirection(G.ring.matrixWorld)};
    const turn=key=>{fly();ringN();const f0=fwd(),l0=left();keys[key]=true;let hd=0,rg=0,n=0;
     let yaw=null;for(let i=0;i<hz*1.2;i++){K.step(1,hz);if(i===Math.round(hz*.4))yaw=Math.atan2(fwd().dot(l0),fwd().dot(f0))*180/Math.PI;if(i>hz*.5){const L=left();hd+=K.cm(head().dot(L));rg+=ringN().dot(L);n++}}
     keys[key]=false;return {yaw:+yaw.toFixed(1),head:+(hd/n).toFixed(1),ringTilt:+(rg/n).toFixed(3),bank:+H.bank.toFixed(3)}};
    fly();{let c=0;for(let i=0;i<hz*.5;i++){K.step(1,hz);c+=K.cm(head().dot(left()))}o.C=+(c/(hz*.5)).toFixed(1)}
    o.L=turn('KeyA');o.R=turn('KeyD');
    // boost: pochylenie
    fly();const h0=K.cm(head().dot(fwd()));keys.ShiftLeft=true;K.step(hz*2,hz);
    o.cruiseLean=+h0.toFixed(1);o.boostLean=+K.cm(head().dot(fwd())).toFixed(1);o.boostSpd=+H.spd.toFixed(0);
    // kadr: odległość kamery i rzut głowy/stóp
    const hh=K.B.Head.getWorldPosition(V()),ft=K.B.LeftFoot.getWorldPosition(V());
    o.camDist=+cam.position.distanceTo(H.pos).toFixed(1);o.heroH=+hh.distanceTo(ft).toFixed(1);
    cam.updateMatrixWorld(true);const ph=hh.clone().project(cam),pf=ft.clone().project(cam);
    o.inFrame=[ph,pf].every(p=>Math.abs(p.x)<.95&&Math.abs(p.y)<.95&&p.z<1);
    keys.ShiftLeft=false;K.step(hz,hz);
    o.brakeLean=+K.cm(head().dot(fwd())).toFixed(1);o.airLean=+(__MS.airLean||0).toFixed(3);
    o.nan=!Number.isFinite(o.brakeLean)||!Number.isFinite(o.boostLean);
    K.clearKeys();return o},hz);
   out.push(r);console.log(JSON.stringify(r));
  }
  for(const o of out){const s=JSON.stringify(o);
   assert(o.L.yaw>5&&o.R.yaw<-5,'skręt nie zmienia kierunku lotu '+s);
   assert(o.L.head>3&&o.R.head<-3,'głowa nie idzie do środka skrętu '+s);
   assert(o.L.ringTilt>.03&&o.R.ringTilt<-.03,'pierścień nie przechyla się do środka '+s);
   assert(Math.abs(o.L.head+o.R.head-2*o.C)<Math.max(4,.25*Math.abs(o.L.head-o.C)),'asymetria L/P (względem lotu prostego) '+s);
   assert(o.boostLean>o.cruiseLean+25,'boost: brak pochylenia w kierunku lotu '+s);
   assert(o.camDist>1.8*o.heroH&&o.inFrame,'boost: kamera za blisko lub sylwetka poza kadrem '+s);
   assert(o.brakeLean<o.boostLean-10&&!o.nan,'hamowanie: pochylenie nie maleje '+s);
  }
  const hs=out.map(o=>o.L.head);assert(Math.max(...hs)-Math.min(...hs)<6,'zależność od Hz '+hs);
  assert(!g.errors.length,'błędy strony '+g.errors.join('|'));
  console.log('PASS bank '+out.length);
 }finally{await g.close()}
})().catch(e=>{console.error(e);process.exit(1)});
