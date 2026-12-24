// Dźwięk przestrzenny bez nowych plików: efekty z miejsca zdarzenia (panorama względem kamery, tłumienie i ciemnienie z odległością),
// głosy postaci z ich strony, dudnienie czarnej dziury (assets/intro/sfx_void.mp3), rozpalenie Ducha Słońca (sfx_ignite.mp3) i kroki.
// Wszystko przez AU.fx (suwak „Efekty") i AU.m (F8). Pula 10 torów; gdy brak wolnego, używany jest najstarszy.
import * as T from 'three';
export function spatial(G){
 const {AU,SFX,S,H,camera}=G,rt=new T.Vector3(),d=new T.Vector3(),pool=[];let head=0,hole=null,buf=null,ign=null,load=0,wasSl=false,step=0,lastPh=0;
 // panorama i wzmocnienie dla punktu: ref = odległość, przy której słychać połowę głośności
 function place(p,ref){
  d.subVectors(p,camera.position);const L=d.length()||1;rt.set(1,0,0).applyQuaternion(camera.quaternion);
  const near=Math.min(1,L/ref*2);return {pan:Math.max(-.92,Math.min(.92,rt.dot(d)/L*1.05*near)),gain:1/(1+Math.pow(L/ref,1.6)),cut:Math.max(420,18000/(1+Math.pow(L/ref,1.25)*3))}}
 function lane(){
  const c=AU.ctx;let q=pool[head%10];
  if(!q){q={g:c.createGain(),f:c.createBiquadFilter(),p:c.createStereoPanner()};q.f.type='lowpass';q.f.connect(q.g).connect(q.p).connect(AU.fx);pool[head%10]=q}
  head++;return q}
 // wszystkie dźwięki zlecone w fn() wychodzą z punktu p
 function at(p,fn,ref=700){
  if(!AU.ctx||!p||!AU.ctx.createStereoPanner){fn();return}
  const k=place(p,ref);if(k.gain<.012)return;
  const q=lane(),t=AU.ctx.currentTime;q.g.gain.setValueAtTime(k.gain,t);q.p.pan.setValueAtTime(k.pan,t);q.f.frequency.setValueAtTime(k.cut,t);
  const o=AU.out;AU.out=q.f;try{fn()}finally{AU.out=o}}
 // ryk: z głowy bossa albo najbliższej bestii
 const roar=SFX.roar;SFX.roar=()=>{const F=window.F;let p=F?.boss?.pos;if(!p&&S.mode==='free'){let m=2e4;for(const b of F?.beasts||[]){const L=b.pos?.distanceTo(H.pos);if(L<m){m=L;p=b.pos}}}p?at(p,roar,2600):roar()};
 // głos (element <audio>) przez panoramę; głośność i wyciszenie elementu zostają po stronie wywołującego
 const lanes=new Map();
 function voice(el,p){
  const c=AU.ctx;if(!c||!p||!c.createStereoPanner)return;
  let q=lanes.get(el);if(!q){try{const s=c.createMediaElementSource(el);q={p:c.createStereoPanner(),g:c.createGain()};q.g.gain.value=1/.55;s.connect(q.p).connect(q.g).connect(AU.voice||AU.m);lanes.set(el,q)}catch(e){console.warn('[dźwięk] głos',e);return}}
  q.p.pan.value=place(p,60).pan*.7}
 async function files(){
  load=1;const get=async n=>{const r=await fetch('assets/intro/'+n);if(!r.ok)throw Error(n+' '+r.status);return AU.ctx.decodeAudioData(await r.arrayBuffer())};
  try{[buf,ign]=await Promise.all([get('sfx_void.mp3'),get('sfx_ignite.mp3')])}catch(e){console.warn('[dźwięk] pliki',e)}}
 function update(dt){
  const F=window.F,c=AU.ctx;if(!c||S.mode!=='free'||!F)return;
  const t=c.currentTime;
  if(!load&&(F.nearBH&&F.dBH<F.nearBH.Rs*30||F.slOn||F.sl>0&&S.t>12))files();
  // czarna dziura: pętla, głośność i strona z położenia
  const b=F.nearBH,want=!!(buf&&b&&F.dBH<b.Rs*16&&!S.over);
  if(want&&!hole){const s=c.createBufferSource(),g=c.createGain(),p=c.createStereoPanner();s.buffer=buf;s.loop=true;s.loopStart=.6;s.loopEnd=Math.max(1.2,buf.duration-.6);g.gain.value=0;s.connect(g).connect(p).connect(AU.fx);s.start();hole={s,g,p}}
  if(hole){const k=want?place(b.ctr,b.Rs*3.2):null,v=k?Math.min(.55,k.gain*.9)*(window.__PAUSE?0:1):0;hole.g.gain.setTargetAtTime(v,t,.35);if(k){hole.p.pan.setTargetAtTime(k.pan,t,.12);hole.s.playbackRate.setTargetAtTime(.72+.3*(1-Math.min(1,F.dBH/(b.Rs*10))),t,.4)}
   if(!want&&(hole.off=(hole.off||0)+dt)>2){hole.s.stop();hole.s.disconnect();hole.g.disconnect();hole.p.disconnect();hole=null}else if(want)hole.off=0}
  // rozpalenie Ducha Słońca
  if(F.slOn&&!wasSl&&ign&&AU.on){const s=c.createBufferSource(),g=c.createGain();s.buffer=ign;g.gain.setValueAtTime(.3,t);g.gain.setTargetAtTime(0,t+1.6,.4);s.connect(g).connect(AU.fx);s.start();s.stop(t+3.4);s.onended=()=>g.disconnect()}wasSl=!!F.slOn;
  // kroki: kontakt stopy dwa razy na cykl chodu, barwa z podłoża
  const v=window.__MS?.vT||0,ph=F.stridePhase||0;step=Math.max(0,step-dt);
  if(F.landed&&!F.swim&&!(F.ja>.2)&&v>6&&AU.on&&!window.__PAUSE&&AU.nz){const h=x=>Math.floor((((x%1)+1)%1)*2);if(h(ph)!==h(lastPh)&&step<=0){step=.14;
    const e=F.landed.eco||0,run=v>38,hz=e===2?1500:e===3?3200:F.landed.n==='LODOWA'?3600:F.landed.n==='PIASKOWA'?1500:900,o=AU.out;AU.out=AU.fx;
    AU.nz(run?.09:.075,(run?.085:.045),hz,hz*.28,0,'lowpass');if(!e||e!==2)AU.tone(run?92:78,44,.06,'sine',run?.05:.028);AU.out=o;api.steps++}}
  lastPh=ph}
 const api={at,voice,update,place,steps:0,get hole(){return hole?hole.g.gain.value:null},get ready(){return !!buf}};
 AU.at=at;return api
}
