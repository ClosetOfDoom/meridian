/* AKUSTYKA MIEJSCA (AU.room): co dzieje się z dźwiękiem między źródłem a uchem. Bez plików i bez muzyki: muzyka i głosy postaci omijają ten tor.
     ośrodek    AU.fx → AU.medium (filtr) → AU.m: pod wodą tłumi wysokie, w próżni zostaje to, co niesie kombinezon; przejście płynne z gęstością powietrza (F.air.here)
     pogłos     dwie odpowiedzi z ziarna: „ściany" (dolina, kanion) i „pnie" (las); siła z prawdziwej rzeźby: kąt horyzontu w 8 kierunkach i liczba drzew obok
     źródła     wodospady (motion/verdure.js) jako punkty w świecie, korony lasu szumią siłą wiatru z pogody
     zwierzęta  głos z miejsca zwierzęcia, wysokość z jego osobniczego ziarna; drapieżnik warczy, gdy zaczyna podchodzić
     bliskość bossa: dwa głuche uderzenia, tym częstsze, im bliżej
     miks       rozmowa i walka przygaszają samo otoczenie
   Własne losowanie: rozgrywka zużywa tyle samo losowań z dźwiękiem i bez niego. */
import * as T from 'three';
import {ROSTER} from './species.js';
const {clamp,lerp,smoothstep}=T.MathUtils,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
// gatunki, których korony szumią na wietrze (motion/biome-*.js); głazy, iglice, kłody, kaktusy i suche pnie tylko odbijają dźwięk
const LISCIE=/^(dab|buk|lipa|brzoza|klon|jarzab|olbrzym|srodkowe|swierk|limba|modrzew|skrzyp|smok|cyprys|palma|miedziak|bagienne)/;
export const RULE={probe:[90,230],wall:.95,wet:.5,woods:.26,water:560,vacuum:3600,call:190,every:[7,19],falls:900};
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// odpowiedź pomieszczenia: rzadkie wczesne odbicia, potem gęstniejący ogon, który ciemnieje z czasem
export function impulse(sr,sec,first,seed,dark){const n=Math.floor(sr*sec),out=[];
 for(let ch=0;ch<2;ch++){const r=rng(seed+ch*977),d=new Float32Array(n);let lp=0,e=0;
  for(let i=Math.floor(first*sr*.8);i<n;i++){const t=i/sr,k=Math.exp(-6.2*t/sec),a=clamp(1-Math.exp(-t*dark),0,.94);lp+=(r()*2-1-lp)*(1-a);d[i]=lp*k*Math.min(1,(t-first*.8)*18)}
  for(let j=0;j<9;j++){const i=Math.floor((first+first*1.9*j*(.8+.4*r()))*sr);if(i<n)d[i]+=(r()<.5?-1:1)*.6*Math.pow(.72,j)}
  for(const v of d)e+=v*v;const g=1/Math.sqrt(e||1);for(let i=0;i<n;i++)d[i]*=g;out.push(d)}
 return out}
/* głosy: [rodzaj fali, częstotliwości, czasy, formanty [Hz,Q,siła], szum, drżenie Hz, głośność, zasięg] */
export const CALLS={
 predator_nemea:{f:[74,92,60],t:[0,.35,1.3],fm:[[330,3,1],[820,4,.5]],n:.35,am:23,v:.34,ref:70},
 predator_lodowa:{f:[58,70,44],t:[0,.4,1.7],fm:[[240,2.6,1],[610,4,.45]],n:.5,am:17,v:.4,ref:85},
 predator_piaskowa:{f:[46,60,38],t:[0,.3,1.5],fm:[[190,2.5,1],[480,5,.6]],n:.6,am:31,v:.4,ref:80},
 herd_zielona:{f:[270,430,300],t:[0,.5,1.25],fm:[[900,4,1],[1700,6,.35]],n:.06,am:0,v:.12,ref:75},
 herd_lodowa:{f:[92,112,84],t:[0,.5,1.6],fm:[[340,3.5,1],[780,5,.4]],n:.12,am:6,v:.26,ref:80},
 herd:{f:[150,196,140],t:[0,.3,.9],fm:[[520,4,1],[1200,5,.4]],n:.12,am:9,v:.16,ref:70}};
export function acoustics(G,F){
 const {AU,S,H,camera}=G,R=rng(4177),st={wild:true,under:0,air:1,walls:0,woods:0,calls:0,falls:0,beats:0,duck:1},cd=new Map(),d=V(),n=V(),e1=V(),e2=V(),p=V(),q=V();
 let c=null,L=null,next=0,probeT=0,woodT=0,beatT=0,fallT=0,trees=0,korony=0,wall=0,hush=0,calm=0,lastB=null;
 function init(){c=AU.ctx;L={};AU.wet=c.createGain();AU.wet.gain.value=(F.vol?.s??1)>0?1:0;AU.wet.connect(AU.m); // wspólne wyjście pogłosu: suwak Efekty na zerze ucina też wybrzmiewanie (applyVol)
  const conv=(sec,first,seed,dark)=>{const k=c.createConvolver(),x=impulse(c.sampleRate,sec,first,seed,dark),b=c.createBuffer(2,x[0].length,c.sampleRate);b.copyToChannel(x[0],0);b.copyToChannel(x[1],1);k.normalize=false;k.buffer=b;const g=c.createGain();g.gain.value=0;AU.medium.connect(k).connect(g).connect(AU.wet);return g.gain};
  L.walls=conv(2.1,.075,11,2.2);L.woods=conv(.75,.021,29,6);
  L.falls=[0,1].map(()=>{const s=c.createBufferSource(),lo=c.createBiquadFilter(),hi=c.createBiquadFilter(),h=c.createGain(),g=c.createGain(),o=c.createStereoPanner();s.buffer=AU.nb;s.loop=true;lo.type='lowpass';lo.frequency.value=520;hi.type='bandpass';hi.frequency.value=1900;hi.Q.value=.4;h.gain.value=.4;g.gain.value=0;s.connect(lo).connect(g);s.connect(hi).connect(h).connect(g);g.connect(o).connect(AU.amb);s.start(0,R());return {g:g.gain,h:h.gain,o:o.pan}});
  const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();s.buffer=AU.nb;s.loop=true;b.type='bandpass';b.frequency.value=2600;b.Q.value=.5;g.gain.value=0;s.connect(b).connect(g).connect(AU.amb);s.start(0,.9);L.leaves=g.gain;L.leavesF=b.frequency}
 const G0=(x,v,t,k)=>{x.cancelScheduledValues(t);x.setTargetAtTime(v,t,k)};
 // kąt horyzontu nad uchem: 0 = otwarta równina, 1 = dno kanionu
 function enclosure(b){n.subVectors(camera.position,b.ctr);const r0=n.length();n.divideScalar(r0);e1.set(n.y,n.z,-n.x).cross(n).normalize();e2.crossVectors(n,e1);let s=0;
  for(let i=0;i<8;i++){let m=0;const a=i*Math.PI/4;for(const D of RULE.probe){q.copy(n).addScaledVector(e1,Math.cos(a)*D/b.R).addScaledVector(e2,Math.sin(a)*D/b.R).normalize();m=Math.max(m,Math.atan2(F.heightAt(b,q)-r0,D))}s+=clamp((m-.1)/RULE.wall,0,1)}return s/8}
 function cry(kind,o,power=1){const K=CALLS[kind]||CALLS.herd;AU.at?.(o.world,()=>{
   const t=c.currentTime+.01,z=1.18-.36*((o.id*.618+.31)%1),end=K.t[2],osc=c.createOscillator(),env=c.createGain();if(AU.take&&!AU.take(osc))return;osc.type='sawtooth';
   osc.frequency.setValueAtTime(K.f[0]*z,t);osc.frequency.linearRampToValueAtTime(K.f[1]*z,t+K.t[1]);osc.frequency.linearRampToValueAtTime(K.f[2]*z,t+end);
   const v=K.v*power*(F.vol?.a??1);env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(v,t+.09);env.gain.setValueAtTime(v,t+end*.55);env.gain.linearRampToValueAtTime(0,t+end);env.connect(AU.out||AU.fx);
   const mix=c.createGain(),parts=[env,mix];osc.connect(mix);let ns=null;if(K.n){ns=c.createBufferSource();ns.buffer=AU.nb;const g=c.createGain();g.gain.value=K.n;parts.push(ns,g);ns.connect(g).connect(mix);ns.start(t,R()*.5);ns.stop(t+end)}
   let am=null;if(K.am){am=c.createOscillator();const g=c.createGain();am.type='triangle';am.frequency.value=K.am*z;g.gain.value=.55;parts.push(am,g);am.connect(g).connect(mix.gain);am.start(t);am.stop(t+end)}
   for(const [f,Q,g0] of K.fm){const b=c.createBiquadFilter(),g=c.createGain();b.type='bandpass';b.frequency.value=f*z;b.Q.value=Q;g.gain.value=g0*2.4;parts.push(b,g);mix.connect(b).connect(g).connect(env)}
   osc.addEventListener('ended',()=>{for(const x of parts)x.disconnect()},{once:true});osc.start(t);osc.stop(t+end+.02);st.calls++;st.last=kind},K.ref)}
 // zwierzęta w pobliżu: spokojne odzywają się rzadko, drapieżnik na początku podchodów
 // jedno zwierzę najwyżej co 6 s, cała okolica spokojnie co 4–9 s, podchody najwyżej co 1,6 s (zmiana zamiaru drapieżnika nie może powtarzać krzyku)
 function wildlife(z,dt){if(!st.wild)return;hush-=dt;calm-=dt;const kin=ROSTER[z.name]||{};for(const o of z.people||[]){if(o.person||o.raid||!(o.hp>0)||!o.world||o.world.distanceTo(H.pos)>RULE.call){if(cd.has(o))cd.delete(o);continue}
   const k=o.hostile?kin.wild:kin.herd,hunt=o.hostile&&(o.mind?.mode||o.mode||'')!=='rest'&&o.world.distanceTo(H.pos)<75;let w=cd.get(o);
   if(!w)cd.set(o,w={t:2+R()*RULE.every[1],hunt});w.t-=dt;w.gap=(w.gap||0)-dt;if(hush>0)continue;if(hunt&&!w.hunt&&w.gap<=0){cry(k,o,1.25);hush=1.6;calm=Math.max(calm,3);w.gap=6;w.t=6+6*R()}else if(w.t<=0){if(calm>0)continue;if(o.pose!=='rest'){cry(k,o,.75);hush=1.6;calm=4+5*R();w.gap=6}w.t=lerp(...RULE.every,R())}w.hunt=hunt}}
 function falls(z,b,t){if((fallT-=.1)>0&&L.near){for(const f of L.near)f[0]=f[1].distanceTo(camera.position)}else{fallT=.7;const near=L.near=[];if(z?.lm)for(const f of z.lm.near(n.subVectors(H.pos,b.ctr).normalize(),RULE.falls)){if(f.kind!=='fall')continue;p.copy(f.n).normalize();p.multiplyScalar(F.heightAt(b,p)).add(b.ctr);near.push([p.distanceTo(camera.position),p.clone()])}
   for(const f of F.miejsca?.wodospady(b)||[])if(f.p.distanceTo(H.pos)<RULE.falls)near.push([f.p.distanceTo(camera.position),f.p.clone()])}
  const near=L.near;near.sort((x,y)=>x[0]-y[0]);st.falls=near.length;for(let i=0;i<2;i++){const f=near[i],l=L.falls[i];if(!f){G0(l.g,0,t,.4);continue}const k=AU.place?AU.place(f[1],150):{gain:1/(1+(f[0]/150)**1.6),pan:0,cut:9e3};G0(l.g,.34*k.gain,t,.25);G0(l.h,clamp(k.cut/9000,.05,.6),t,.3);G0(l.o,k.pan,t,.12)}}
 function heart(dt){let m=0;for(const be of [F.boss,...(F.beasts||[]).filter(x=>x.boss)])if(be?.pos&&be.state!=='dead'&&!(be.hp<=0)){const R0=1100+(be.L||0)*4;m=Math.max(m,1-be.pos.distanceTo(H.pos)/R0)}
  st.boss=Math.max(0,m);if(m<=.04){beatT=.4;return}if((beatT-=dt)>0)return;beatT=lerp(1.5,.62,m);st.beats++;const v=.1+.24*m;AU.tone?.(58,36,.24,'sine',v);AU.tone?.(50,31,.3,'sine',v*.7,.2)}
 function update(dt){
  if(!AU.ctx||!AU.medium||!AU.nb||!F.planets)return;if(!c)init();const t=c.currentTime;if(t<next)return;const step=Math.min(.5,t-next+.1);next=t+.1;
  const b=F.landed||F.near,stop=!AU.on||S.over||!!globalThis.__PAUSE,z=F.life?.zone,alt=b?camera.position.distanceTo(b.ctr):1e9;
  // pod wodą liczy się ucho (kamera), nie samo pływanie
  const sea=b&&b.sea!==undefined?b.R*(1+b.sea):null,deep=sea!==null&&F.swim>0&&alt<sea-.6;
  st.under=deep?1:0;st.air=F.landed?1:F.air?clamp((F.air.here??1)/.6,0,1):b?1-smoothstep(alt,b.R*1.05,b.R*1.3):0;
  const cut=deep?RULE.water:lerp(RULE.vacuum,19000,Math.sqrt(st.air));G0(AU.medium.frequency,cut,t,deep?.05:.22);
  if(F.landed!==lastB){lastB=F.landed;probeT=woodT=fallT=0} // inna planeta: otoczenie od razu od nowa, bez szumu poprzedniego lasu
  if(b&&st.air>.2&&(probeT-=step)<=0){probeT=.6;wall=alt<b.R*1.12?enclosure(b):0}if(!b||st.air<=.2)wall=0;
  if(b&&st.air>.2&&F.life?.zone?.cave)wall=Math.max(wall,st.cave=F.life.zone.cave(camera.position));else st.cave=0; // jaskinia: pełny pogłos ścian niezależnie od horyzontu
  if((woodT-=step)<=0){woodT=1;const l=F.landed===b&&z?.las;const x=l?l.items(75,false):[];trees=Math.min(1,x.length/26);korony=Math.min(1,x.filter(i=>LISCIE.test(i[0])).length/26)}const las=trees*(1-(st.cave||0)),szum=korony*(1-(st.cave||0));
  st.walls=wall;st.woods=trees;st.leaves=korony;const talk=F.talk?1:0,fight=/^(COMBAT|BOSS)/.test(globalThis.MUS?.state?.()||'')?1:0;st.duck=(talk?.45:1)*(fight?.6:1);
  G0(L.walls,stop?0:deep?.22:RULE.wet*wall*st.air,t,.5);G0(L.woods,stop||deep?0:RULE.woods*las*(1-.5*wall),t,.5);G0(AU.duck.gain,st.duck,t,.35);
  const w=F.weather?.now?.wind??.6,gust=.7+.3*Math.sin(S.t*.43)+.18*Math.sin(S.t*1.31+2);G0(L.leaves,stop||!szum?0:.05*szum*gust*(.5+.7*w)*st.air,t,.4);G0(L.leavesF,2100+900*gust,t,.6);
  if(stop){for(const l of L.falls)G0(l.g,0,t,.1);return}
  if(z&&b&&F.landed===b){falls(z,b,t);wildlife({people:z.people,name:b.n},step)}else for(const l of L.falls)G0(l.g,0,t,.3);
  heart(step)}
 return AU.room={update,st,cry,enclosure,get ready(){return !!L}}}
