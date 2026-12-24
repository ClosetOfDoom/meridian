import * as T from 'three';
import {upperBody} from './motion.js';
// Warstwa ruchu po powierzchni i w wodzie. Nie przesuwa zegara miksera. Wywołuj update PRZED mixer.update(dt).
// Run/Sprint: fazy sterowane ręcznie (wspólna faza => brak skoku przy zmianie klipu), Coil/Rise/Land: czas ręczny.
const list=['Stand','Walk','Run','Sprint','Coil','Rise','Fall','Land','Tread','Swim'];
const DUR={Walk:1,Run:.5,Sprint:.42,Rise:.32,Fall:.48,Land:.35,Coil:.36};
// cal: kalibracja z motion/kinetic-gait.js (stride w metrach modelu na cykl, offset = faza postawienia lewej stopy w klipie).
// Bez kalibracji: dawne stałe (14/20/32.76 j. na cykl przy skali 4.6).
const FALLBACK={Walk:{stride:14/4.6,offset:0,right:.5,stance:.3},Run:{stride:20/4.6,offset:0,right:.5,stance:.25},Sprint:{stride:32.76/4.6,offset:0,right:.5,stance:.2}};
export function groundLayer(mixer,clips,cal){
  const A={};const have=new Set();for(const k of list){const c=clips[k]||(k==='Walk'?null:undefined);if(!c)continue;A[k]=mixer.clipAction(c);have.add(k)}
  if(A.Walk)DUR.Walk=clips.Walk.duration;
  if(clips.Run)DUR.Run=clips.Run.duration;if(clips.Sprint)DUR.Sprint=clips.Sprint.duration;
  const C={};for(const k of ['Walk','Run','Sprint'])C[k]={...FALLBACK[k],...(cal?.[k]||{})};
  const w={},g={};for(const k of list)w[k]=g[k]=0;
  const {clamp,smoothstep:s,damp}=T.MathUtils;
  let playing=false,phase=0,landT=-1,wasAir=false,total=0,stride=C.Run.stride,stance=.25,right=.5,gait=0;
  const loop=new Set(['Stand','Tread','Swim']);
  // uzbrojony w ruchu: górna część ciała w dużej mierze z pozy Stand (ramiona nie wymachują jak w biegu; broń dokłada swoje warstwy)
  const up=clips.Stand?mixer.clipAction(upperBody(clips.Stand)):null;let upW=0;
  function reset(){for(const k of list)A[k]?.stop();up?.stop();upW=0;playing=false;phase=0;landT=-1;wasAir=false;total=0;for(const k of list)w[k]=g[k]=0}
  // st: {speed(j./s styczna), back, air, rising, coil(0..1|-1), swim(0|1|2), scale, armed}
  function update(dt,st,weight=1){
    weight=clamp(weight,0,1);
    if(weight===0){if(playing)reset();return}
    if(!playing){
      for(const k of list){const a=A[k];if(!a)continue;a.reset();a.setLoop(T.LoopRepeat,Infinity);a.clampWhenFinished=false;a.setEffectiveWeight(0).play();a.paused=!loop.has(k)}
      playing=true;wasAir=st.air;landT=-1;if(!st.snap&&st.fresh&&!st.swim){landT=0;A.Land.time=0}
    }
    const scale=st.scale||4.6,sp=st.speed;
    if(wasAir&&!st.air&&!st.swim){landT=0;A.Land.time=0}
    wasAir=st.air;
    if(landT>=0){landT+=dt;if(landT>=DUR.Land)landT=-1}
    for(const k of list)g[k]=0;
    // udziały chodu: Walk do ~9 j./s, mieszanka z Run (trucht) do ~26, Sprint od ~36 (prędkości w skali bohatera)
    const v=sp*4.6/scale,mv=s(v,1.5,8),run=A.Walk?s(v,9,26):1,spr=A.Sprint?s(v,36,48):0;
    const gw={Walk:A.Walk?mv*(1-run):0,Run:mv*run*(1-spr),Sprint:mv*run*spr};
    if(st.swim){
      if(st.swim===2)g.Swim=1;else g.Tread=1;
    }else if(st.air){
      if(st.rising)g.Rise=1;else g.Fall=1;
    }else if(st.coil>=0){
      g.Coil=1;
    }else{
      g.Stand=1-mv;g.Walk=gw.Walk;g.Run=gw.Run;g.Sprint=gw.Sprint;
      if(landT>=0){const lk=Math.sin(Math.min(1,landT/DUR.Land)*Math.PI);
        // głębokość przysiadu wg prędkości lądowania (landK .16..1); w ruchu nogi biegną dalej, przysiad tylko tłumi krok
        const f=(.15+.85*lk)*(.3+.7*(st.land??1))*(1-.6*mv);for(const k of ['Stand','Walk','Run','Sprint'])g[k]*=1-f;g.Land=f}
    }
    // wspólna faza = postawienie lewej stopy; długość cyklu z kalibracji (ważona udziałami chodu) => stopy nie ślizgają się
    const dir=st.back?-1:1;
    {const sum=gw.Walk+gw.Run+gw.Sprint;if(sum>1e-4){let L=0,S=0,R=0;for(const k of ['Walk','Run','Sprint']){const f=gw[k]/sum;L+=f*C[k].stride;S+=f*C[k].stance;R+=f*C[k].right}stride=L;stance=S;right=R}}
    gait=mv;
    if(sp>1.5)phase=(phase+dir*Math.min(.25,sp*dt/(stride*scale)))%1;if(phase<0)phase+=1;
    for(const k of ['Walk','Run','Sprint'])if(A[k])A[k].time=((phase+C[k].offset)%1)*DUR[k];
    if(g.Coil)A.Coil.time=clamp(st.coil,0,1)*(DUR.Coil-.001);
    if(g.Rise){const a=A.Rise;if(w.Rise<.05)a.time=0;else a.time=Math.min(a.time+dt,DUR.Rise-.001)}
    if(g.Fall){const a=A.Fall;if(w.Fall<.05)a.time=0;else a.time=Math.min(a.time+dt,DUR.Fall-.001)}
    if(landT>=0)A.Land.time=Math.min(landT,DUR.Land-.001);
    for(const k of ['Rise','Fall'])if(!g[k]&&w[k]<.02)A[k].time=0;
    let sum=0;if(st.snap)total=0; // zmiana stanu: wagi od razu, wygładza motion/kinetic-blend.js
    for(const k of list){if(!A[k])continue;w[k]=!total?g[k]:damp(w[k],g[k],k==='Land'||k==='Rise'||k==='Coil'?30:14,dt);sum+=w[k]}
    total=sum||1;
    for(const k of list)if(A[k])A[k].setEffectiveWeight(weight*w[k]/total);
    if(up){upW=damp(upW,st.armed&&!st.swim&&!st.air?1:0,10,dt);if(upW>.005&&!up.isRunning())up.reset().setLoop(T.LoopRepeat,Infinity).play();up.setEffectiveWeight(weight*upW*3);if(upW<=.005&&up.isRunning())up.stop()}
  }
  // podparcie stóp wg fazy (0..1 dla lewej/prawej), tylko dla chodu z kalibracji; ramp na brzegach fazy podparcia
  function support(side){
    const u=((phase-(side?right:0))%1+1)%1,e=.04;
    return s(u,0,e)*(1-s(u,stance-e,stance))*gait;
  }
  return {update,reset,support,get phase(){return phase},get stride(){return stride},get cal(){return C},get weights(){const o={};for(const k of list)o[k]=A[k]?A[k].getEffectiveWeight():0;return o}};
}

// Zwęża boczny tor stóp tylko w wolnym chodzie (klip Walking ma szeroki rozstaw). Wywołuj PO mixer.update, PRZED foot-ik.
// Zachowuje obrót stawu skokowego i długości kości; nic nie zapisuje, bo mikser nadpisuje kości w każdej klatce.
export function narrowLegs(G){
  const legs=['Left','Right'].map(side=>{
    let thigh=null,foot=null;
    G.heroModel.traverse(o=>{if(!o.isBone)return;if(o.name.endsWith(side+'UpLeg'))thigh=o;else if(o.name.endsWith(side+'Foot'))foot=o});
    return thigh&&foot?{thigh,foot,p:new T.Vector3(),f:new T.Vector3()}:null;
  });
  const lateral=new T.Vector3(),center=new T.Vector3(),a0=new T.Vector3(),a1=new T.Vector3();
  const pq=new T.Quaternion(),fq=new T.Quaternion(),turn=new T.Quaternion();
  return w=>{
    if(w<.001||!legs[0]||!legs[1])return;
    G.heroModel.updateMatrixWorld(true);
    lateral.set(1,0,0).applyQuaternion(G.heroModel.getWorldQuaternion(pq));
    for(const l of legs)l.thigh.getWorldPosition(l.p);
    center.lerpVectors(legs[0].p,legs[1].p,.5);
    for(const l of legs){
      l.foot.getWorldPosition(l.f);l.foot.getWorldQuaternion(fq);
      a0.subVectors(l.f,l.p);
      const shift=a1.subVectors(center,l.f).dot(lateral)*.27*w;
      a1.copy(a0).addScaledVector(lateral,shift);
      turn.setFromUnitVectors(a0.normalize(),a1.normalize());
      l.thigh.parent.getWorldQuaternion(pq);
      turn.multiply(pq);turn.premultiply(pq.invert());l.thigh.quaternion.premultiply(turn);
      l.thigh.updateMatrixWorld(true);l.foot.parent.getWorldQuaternion(pq);
      l.foot.quaternion.copy(pq.invert()).multiply(fq);
    }
  };
}
