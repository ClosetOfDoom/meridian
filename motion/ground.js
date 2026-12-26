import * as T from 'three';
import {upperBody} from './motion.js';
import {DIRS,GAITS,SOLO} from './kinetic-gait.js';
// Warstwa ruchu po powierzchni i w wodzie. Nie przesuwa zegara miksera. Wywołuj update PRZED mixer.update(dt).
// Chód i bieg: wspólna faza liczona z przebytej drogi (pod ścianą bohater nie biegnie w miejscu), prędkość wybiera tempo
// (Walk 1,85 / Jog 4,2 / Run 7 / Sprint 10,9 m/s), kąt ruchu względem tułowia wybiera kierunek (8 klipów co 45°).
// Skok: czas klipu z prędkości pionowej. Lądowanie, hamowanie i warianty postoju: klipy jednorazowe.
const list=[...GAITS,...SOLO,'Tread','Swim'],self=new Set(['Stand','Ready','Drop','Tread','Swim']),FAST=/^(Land|Coil|Air|Leap|Brake|Skid)/,VAR=['Shift','Look','Hand'];
export function groundLayer(mixer,clips,C){
  const A={},DUR={};for(const k of list){A[k]=mixer.clipAction(clips[k]);DUR[k]=clips[k].duration}
  const w={},g={};for(const k of list)w[k]=g[k]=0;
  const {clamp,smoothstep:s,damp}=T.MathUtils,sect=new Float64Array(8);
  let playing=false,phase=0,total=0,stride=C.Run.stride,stance=.25,gait=0,wasAir=false,landT=-1,landK=.2,fall=0,land=0,v0=58,leap='',shot='',shotT=0,vPrev=0,calm=0,next=5,seed=7,last='';
  const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  // uzbrojony w ruchu: ramiona w dużej mierze z pozy gotowości (nie wymachują jak w biegu; broń dokłada swoje warstwy)
  const up=mixer.clipAction(upperBody(clips.Ready));let upW=0;
  function reset(){for(const k of list){A[k].stop();w[k]=g[k]=0}up.stop();upW=0;playing=false;landT=-1;wasAir=false;total=0;shot='';calm=0;vPrev=0;phase=0}
  // noga, która właśnie idzie w przód (lewa: od przelotu do postawienia)
  const lead=()=>(phase+.4)%1<.5?'L':'R';
  // st: {speed (j./s styczna, wygładzona), raw (bez wygładzania), dir (rad, + w lewo od przodu tułowia), air, jv, coil 0..1|-1, swim 0|1|2, scale, armed, ready, stop, impact, calm}
  function update(dt,st,weight=1){
    weight=clamp(weight,0,1);
    if(weight===0){if(playing)reset();return}
    if(!playing){
      for(const k of list){const a=A[k];a.reset();a.setLoop(T.LoopRepeat,Infinity);a.clampWhenFinished=false;a.setEffectiveWeight(0).play();a.paused=!self.has(k)}
      playing=true;wasAir=st.air;landT=-1;if(st.fresh&&!st.swim&&!st.air){landT=0;landK=clamp((st.impact||0)/230,.16,1)}
    }
    const scale=st.scale||4.6,sp=st.speed,v=sp*4.6/scale,mv=s(v,1,6.5);
    if(st.air){
      if(!wasAir){v0=Math.max(30,st.jv);leap=v>12?'Leap'+lead():''}
      fall=Math.max(0,-st.jv);landT=-1;shot='';
    }else if(wasAir&&!st.swim){landT=0;landK=clamp(fall/230,.16,1)}
    wasAir=st.air;
    if(landT>=0){landT+=dt;if(landT>=(landK>.55?DUR.LandHard:DUR.LandSoft))landT=-1}
    for(const k of list)g[k]=0;
    // hamowanie: noga idąca w przód wbija się przed ciało; wznowienie ruchu przerywa klip
    if(st.stop&&!shot&&vPrev>14&&landT<0&&!st.armed){shot=(vPrev>40?'Skid':'Brake')+lead();shotT=0}
    if(shot){shotT+=dt;if(shotT>=DUR[shot]||st.moving&&!st.stop||st.coil>=0||st.swim)shot=''}
    if(!st.stop)vPrev=v;
    const jog=s(v,9,18),run=s(v,21,31),spr=s(v,35,49);
    if(mv>0){ // dwa sąsiednie kierunki z ośmiu
      sect.fill(0);const a=(((st.armed?st.dir||0:0)/(Math.PI/4))%8+8)%8,i=Math.floor(a)%8,f=a-Math.floor(a);sect[i]=1-f;sect[(i+1)%8]+=f;
      for(let i=0;i<8;i++){if(!sect[i])continue;const q=mv*sect[i];g['Walk'+DIRS[i]]=q*(1-jog);
        if(i)g['Jog'+DIRS[i]]=q*jog;else{g.Jog=q*jog*(1-run);g.Run=q*run*(1-spr);g.Sprint=q*run*spr}}
      let sum=0,L=0,S=0;for(const k of GAITS)if(g[k]){sum+=g[k];L+=g[k]*C[k].stride;S+=g[k]*C[k].stance}
      stride=L/sum;stance=S/sum;
    }
    // ruszenie z postoju: lewa stopa już się odrywa, prawa stoi
    if(gait<.02&&mv>0&&!st.air&&total)phase=.6;
    gait=mv;
    // droga z tej klatki bez wygładzania (st.raw): spóźniona faza rozjeżdżała stopę z ziemią przy wejściu w sprint;
    // przysiad lądowania (stopy w miejscu) odbiera część kroku, więc reszta idzie szybciej, inaczej stopa jechałaby po ziemi
    if(sp>1.5)phase=(phase+Math.min(.25,(sp+(Math.max(st.raw??sp,sp*.5)-sp)*s(v,22,31)*(landT<0?1:0))*dt/(stride*scale*(1-land))))%1;
    for(const k of GAITS)A[k].time=phase*DUR[k];
    const only=(k,q)=>{for(const n of list)g[n]*=1-q;g[k]+=q};
    // postój: spokojny albo gotowość; po chwili bezczynności co kilka sekund subtelny wariant (zaczyna się i kończy w tej samej pozie)
    const rest=1-mv;calm=st.calm?calm+dt:0;
    if(st.ready){g.Ready=rest}else g.Stand=rest;
    if(calm>next){let k;do k=VAR[Math.floor(rnd()*VAR.length)];while(k===last);last=k;A[k].time=0;calm=0;next=DUR[k]+4+rnd()*6}
    if(last){const a=A[last];if(!st.calm&&w[last]<.02)last='';else{a.time=Math.min(a.time+dt,DUR[last]-.001);const q=st.calm?s(a.time,0,.35)*(1-s(a.time,DUR[last]-.35,DUR[last]-.01)):0;if(q)only(last,q)}}
    if(st.swim){for(const k of list)g[k]=0;g[st.swim===2?'Swim':'Tread']=1}
    else if(st.air){
      for(const k of list)g[k]=0;const u=st.jv/v0,d=s(-u,1.05,1.7),t=clamp((1-u)/2,0,1)*.999;
      A.Air.time=t;g.Drop=d;if(leap){A[leap].time=t;const q=s(v,8,24);g[leap]=q*(1-d);g.Air=(1-q)*(1-d)}else g.Air=1-d;
    }else{
      if(shot){A[shot].time=Math.min(shotT,DUR[shot]-.001);only(shot,1-s(shotT,DUR[shot]-.12,DUR[shot]))}
      if(landT>=0){ // w biegu nogi biegną dalej, przysiad tylko tłumi krok
        const h=s(landK,.42,.72),t=landT;A.LandSoft.time=Math.min(t,DUR.LandSoft-.001);A.LandHard.time=Math.min(t,DUR.LandHard-.001);
        const q=(1-.62*mv)*(1-s(t,.3,.62)*mv)*(h>.5?1:.45+.55*s(landK,.16,.34));
        if(h<1&&t<DUR.LandSoft)only('LandSoft',q*(1-h)*(1-s(t,.5,.62)));if(h>0)only('LandHard',q*h*(1-s(t,.95,1.15)))}
      if(st.coil>=0){A.Coil.time=clamp(st.coil,0,1)*.999;only('Coil',st.coil>.2?1:(1-.5*mv)*s(st.coil,0,.1))}
    }
    let sum=0;if(st.snap)total=0; // zmiana stanu: wagi od razu, wygładza motion/kinetic-blend.js
    for(const k of list){w[k]=!total?g[k]:damp(w[k],g[k],FAST.test(k)?30:14,dt);if(w[k]<1e-4&&!g[k])w[k]=0;sum+=w[k]}
    total=sum||1;land=mv*Math.min(.45,(w.LandSoft+w.LandHard)/total);
    for(const k of list)A[k].setEffectiveWeight(weight*w[k]/total);
    upW=damp(upW,st.armed&&!st.swim&&!st.air?1:0,10,dt);if(upW>.005&&!up.isRunning())up.reset().setLoop(T.LoopRepeat,Infinity).play();up.setEffectiveWeight(weight*upW*3);if(upW<=.005&&up.isRunning())up.stop();
  }
  return {update,reset,get phase(){return phase},get stride(){return stride},get stance(){return stance},get cal(){return C},get shot(){return shot},get landing(){return landT},
    get weights(){const o={};for(const k of list)o[k]=A[k].getEffectiveWeight();return o}};
}
