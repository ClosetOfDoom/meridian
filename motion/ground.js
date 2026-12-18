import * as T from 'three';
// Warstwa ruchu po powierzchni i w wodzie. Nie przesuwa zegara miksera. Wywołuj update PRZED mixer.update(dt).
// Run/Sprint: fazy sterowane ręcznie (wspólna faza => brak skoku przy zmianie klipu), Coil/Rise/Land: czas ręczny.
const list=['Stand','Run','Sprint','Coil','Rise','Fall','Land','Tread','Swim'];
const DUR={Run:.5,Sprint:.42,Rise:.32,Fall:.48,Land:.35,Coil:.36};
export function groundLayer(mixer,clips){
  const A={};for(const k of list){A[k]=mixer.clipAction(clips[k])}
  const w={},g={};for(const k of list)w[k]=g[k]=0;
  const {clamp,smoothstep:s,damp}=T.MathUtils;
  let playing=false,phase=0,landT=-1,wasAir=false,total=0;
  const loop=new Set(['Stand','Tread','Swim']);
  function reset(){for(const k of list)A[k].stop();playing=false;phase=0;landT=-1;wasAir=false;total=0;for(const k of list)w[k]=g[k]=0}
  // st: {speed(m/s tangential, units), back, air, rising, coil(0..1|-1), swim(0|1|2), scale, tempoSwim}
  function update(dt,st,weight=1){
    weight=clamp(weight,0,1);
    if(weight===0){if(playing)reset();return}
    if(!playing){
      for(const k of list){const a=A[k];a.reset();a.setLoop(T.LoopRepeat,Infinity);a.clampWhenFinished=false;a.setEffectiveWeight(0).play();a.paused=!loop.has(k)}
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
    }else{
      const mv=s(sp,1.5,12),spr=s(sp,56,70);
      g.Stand=1-mv;g.Run=mv*(1-spr);g.Sprint=mv*spr;
      if(landT>=0){const lk=Math.sin(Math.min(1,landT/DUR.Land)*Math.PI);const f=.15+.85*lk;for(const k of ['Stand','Run','Sprint'])g[k]*=1-f;g.Land=f}
    }
    // tempo biegu
    const dir=st.back?-1:1;
    const tempoRun=clamp(sp/(40*sc),.28,1.9),tempoSpr=clamp(sp/(78*sc),.7,1.4);
    const mix=s(sp,56,70);
    const tempo=tempoRun*(1-mix)+tempoSpr*mix;
    phase=(phase+dir*dt*tempo/(DUR.Run*(1-mix)+DUR.Sprint*mix)*(1))%1;if(phase<0)phase+=1;
    A.Run.time=phase*DUR.Run;A.Sprint.time=phase*DUR.Sprint;
    if(g.Coil)A.Coil.time=clamp(st.coil,0,1)*(DUR.Coil-.001);
    if(g.Rise){const a=A.Rise;if(w.Rise<.05)a.time=0;else a.time=Math.min(a.time+dt,DUR.Rise-.001)}
    if(g.Fall){const a=A.Fall;if(w.Fall<.05)a.time=0;else a.time=Math.min(a.time+dt,DUR.Fall-.001)}
    if(landT>=0)A.Land.time=Math.min(landT,DUR.Land-.001);
    for(const k of ['Rise','Fall'])if(!g[k]&&w[k]<.02)A[k].time=0;
    let sum=0;
    for(const k of list){w[k]=!total?g[k]:damp(w[k],g[k],k==='Land'||k==='Rise'||k==='Coil'?30:14,dt);sum+=w[k]}
    total=sum||1;
    for(const k of list)A[k].setEffectiveWeight(weight*w[k]/total);
  }
  return {update,reset,get weights(){const o={};for(const k of list)o[k]=A[k].getEffectiveWeight();return o}};
}
