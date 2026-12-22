import * as T from 'three';
// Warstwa ruchu po powierzchni i w wodzie. Nie przesuwa zegara miksera. Wywołuj update PRZED mixer.update(dt).
// Run/Sprint: fazy sterowane ręcznie (wspólna faza => brak skoku przy zmianie klipu), Coil/Rise/Land: czas ręczny.
const list=['Stand','Walk','Run','Sprint','Coil','Rise','Fall','Land','Tread','Swim'];
const DUR={Walk:1,Run:.5,Sprint:.42,Rise:.32,Fall:.48,Land:.35,Coil:.36};
export function groundLayer(mixer,clips){
  const A={};const have=new Set();for(const k of list){const c=clips[k]||(k==='Walk'?null:undefined);if(!c)continue;A[k]=mixer.clipAction(c);have.add(k)}
  if(A.Walk)DUR.Walk=clips.Walk.duration;
  if(clips.Run)DUR.Run=clips.Run.duration;if(clips.Sprint)DUR.Sprint=clips.Sprint.duration;
  const w={},g={};for(const k of list)w[k]=g[k]=0;
  const {clamp,smoothstep:s,damp}=T.MathUtils;
  let playing=false,phase=0,landT=-1,wasAir=false,total=0;
  const loop=new Set(['Stand','Tread','Swim']);
  function reset(){for(const k of list)A[k]?.stop();playing=false;phase=0;landT=-1;wasAir=false;total=0;for(const k of list)w[k]=g[k]=0}
  // st: {speed(m/s tangential, units), back, air, rising, coil(0..1|-1), swim(0|1|2), scale, tempoSwim}
  function update(dt,st,weight=1){
    weight=clamp(weight,0,1);
    if(weight===0){if(playing)reset();return}
    if(!playing){
      for(const k of list){const a=A[k];if(!a)continue;a.reset();a.setLoop(T.LoopRepeat,Infinity);a.clampWhenFinished=false;a.setEffectiveWeight(0).play();a.paused=!loop.has(k)}
      playing=true;wasAir=st.air;landT=-1;if(st.fresh&&!st.swim){landT=0;A.Land.time=0}
    }
    const sc=Math.max(.2,(st.scale||4.6)/4.6),sp=st.speed;
    if(wasAir&&!st.air&&!st.swim){landT=0;A.Land.time=0}
    wasAir=st.air;
    if(landT>=0){landT+=dt;if(landT>=DUR.Land)landT=-1}
    for(const k of list)g[k]=0;
    if(st.swim){
      if(st.swim===2)g.Swim=1;else g.Tread=1;
    }else if(st.air){
      if(st.rising)g.Rise=1;else g.Fall=1;
    }else if(st.coil>=0){
      g.Coil=1;
    }else if(st.armed){
      // uzbrojony: tylko Stand, kroki stawia footwork (jedna warstwa nog)
      g.Stand=1;
      if(landT>=0){const lk=Math.sin(Math.min(1,landT/DUR.Land)*Math.PI);const f=.15+.85*lk;g.Stand*=1-f;g.Land=f}
    }else{
      const mv=s(sp,1.5,12),spr=s(sp,38,50);
      const wk=A.Walk?1-s(sp,19,32):0;g.Stand=1-mv;g.Walk=mv*wk;g.Run=mv*(1-spr)*(1-wk);g.Sprint=mv*spr*(1-wk);
      if(landT>=0){const lk=Math.sin(Math.min(1,landT/DUR.Land)*Math.PI);const f=.15+.85*lk;for(const k of ['Stand','Walk','Run','Sprint'])g[k]*=1-f;g.Land=f}
    }
    // tempo biegu
    const dir=st.back?-1:1;
    // faza wspólna: długość kroku w jednostkach świata (chód 14, bieg 20, sprint 32.76) => stopy nie ślizgają się
    const mix=s(sp,38,50),wkp=A.Walk?1-s(sp,19,32):0;
    const stride=st.armed?7.36:(20*(1-mix)+32.76*mix)*(1-wkp)+14*wkp;
    if(sp>1.5)phase=(phase+dir*Math.min(.25,sp*dt/(stride*sc)))%1;if(phase<0)phase+=1;
    A.Run.time=phase*DUR.Run;A.Sprint.time=phase*DUR.Sprint;if(A.Walk)A.Walk.time=phase*DUR.Walk;
    if(g.Coil)A.Coil.time=clamp(st.coil,0,1)*(DUR.Coil-.001);
    if(g.Rise){const a=A.Rise;if(w.Rise<.05)a.time=0;else a.time=Math.min(a.time+dt,DUR.Rise-.001)}
    if(g.Fall){const a=A.Fall;if(w.Fall<.05)a.time=0;else a.time=Math.min(a.time+dt,DUR.Fall-.001)}
    if(landT>=0)A.Land.time=Math.min(landT,DUR.Land-.001);
    for(const k of ['Rise','Fall'])if(!g[k]&&w[k]<.02)A[k].time=0;
    let sum=0;
    for(const k of list){if(!A[k])continue;w[k]=!total?g[k]:damp(w[k],g[k],k==='Land'||k==='Rise'||k==='Coil'?30:14,dt);sum+=w[k]}
    total=sum||1;
    for(const k of list)if(A[k])A[k].setEffectiveWeight(weight*w[k]/total);
  }
  return {update,reset,get phase(){return phase},get weights(){const o={};for(const k of list)o[k]=A[k]?A[k].getEffectiveWeight():0;return o}};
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
