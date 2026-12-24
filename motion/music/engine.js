/* Odtwarzanie: 4 stałe tory (element <audio> strumieniowany z sieci -> wzmocnienie), wspólny filtr napięcia -> szyna MUSIC.
   Liczba węzłów Web Audio jest stała: tor jest używany ponownie, nic nie powstaje przy zmianie utworu.
   Ścieżki (stems) to krótkie bufory startowane w tej samej próbce; powyżej LIMIT s łącznie gra pełny miks. */
import {cutoff,level,layer} from './logic.js';
const LIMIT=200,DECKS=4;
export function engine(AU,{base='assets/music/',log=()=>{}}={}){
 const c=AU.ctx,out=c.createGain(),lp=c.createBiquadFilter(),duck=c.createGain(),dip=c.createGain();
 lp.type='lowpass';lp.Q.value=.5;lp.frequency.value=18500;out.connect(lp).connect(duck).connect(dip).connect(AU.music);
 const decks=Array.from({length:DECKS},(_,i)=>{const el=new Audio();el.preload='none';el.crossOrigin='anonymous';const g=c.createGain();g.gain.value=0;c.createMediaElementSource(el).connect(g).connect(out);
  const d={i,el,g,t:null,on:false,stop:0,err:null};el.addEventListener('error',()=>{if(d.t&&el.getAttribute('src')){d.err=el.error?.message||'błąd';onerror?.(d.t,d.err);d.on=false}});return d});
 let cur=null,stem=null,spare=null,onerror=null,I=1,loops=0,frozen=false;const vol={};
 const gainOf=t=>(t.gain??1)*(vol[t.id]??1);
 /* równa moc: suma kwadratów stała w czasie przejścia */
 function ramp(p,from,to,s,at=c.currentTime){const N=24,a=new Float32Array(N);for(let i=0;i<N;i++){const k=i/(N-1);a[i]=to>=from?from+(to-from)*Math.sin(k*Math.PI/2):to+(from-to)*Math.cos(k*Math.PI/2)}
  const v=p.value;p.cancelScheduledValues(0);if(Math.abs(v-from)>.02&&from===0)p.setValueAtTime(0,at);p.setValueCurveAtTime(a,at,Math.max(.03,s))}
 function free(){const q=decks.find(d=>!d.on&&c.currentTime>=d.stop);if(q)return q;return decks.filter(d=>d!==cur&&!olds.some(o=>o.d===d)).sort((a,b)=>a.g.gain.value-b.g.gain.value)[0]}
 function fadeOut(d,s){if(!d)return;d.on=false;const n=c.currentTime;ramp(d.g.gain,d.g.gain.value,0,s,n);d.stop=n+s+.05}
 function arm(d,t){const u=base+t.file;if(d.el.getAttribute('src')!==u){d.el.setAttribute('src',u);d.el.preload='auto';d.el.load()}d.t=t;d.err=null}
 /* poprzednicy cichną dopiero, gdy następca naprawdę gra (wolna sieć nie robi dziury); najdalej po 5 s */
 let olds=[];
 function hand(d,s){if(d)olds.push({d,s,by:c.currentTime+5})}
 function settle(all){const n=c.currentTime;olds=olds.filter(o=>{if(all||n>o.by){fadeOut(o.d,o.s);return false}return true})}
 function drop(d){if(d.el.getAttribute('src')){d.el.pause();d.el.removeAttribute('src');d.el.load()}d.t=null}
 function start(t,at,s){
  const same=decks.find(d=>!d.on&&d!==cur&&d.t===t&&c.currentTime>=d.stop&&!olds.some(o=>o.d===d)),d=same||free();if(d.on)fadeOut(d,.05);arm(d,t);d.on=true;d.stop=1e9;d.want=at;d.g.gain.cancelScheduledValues(0);d.g.gain.setValueAtTime(0,c.currentTime);
  d.live=false;const el=d.el,go=()=>{if(!d.on||d.t!==t)return;try{if(Math.abs(el.currentTime-at)>.05&&el.seekable.length&&el.seekable.end(0)>=at)el.currentTime=at}catch(e){}
   const p=el.play();const up=()=>{if(d.on&&d.t===t){ramp(d.g.gain,0,gainOf(t),s);d.live=true;settle(true)}};p?.then?p.then(up,e=>{d.on=false;if(e.name!=='AbortError')log('play '+t.id+': '+e.name);if(d===cur)cur=null}):up()};
  el.readyState>=1?go():el.addEventListener('loadedmetadata',go,{once:true});return d}
 /* ścieżki: jeden zegar dla wszystkich warstw */
 async function loadStems(t){const L=t.stems||[];if(!L.length||(t.duration||1e9)*L.length>LIMIT)return null;
  try{const b=await Promise.all(L.map(async s=>{const r=await fetch(base+s.file);if(!r.ok)throw Error(s.file+' '+r.status);return c.decodeAudioData(await r.arrayBuffer())}));return {t,b}}catch(e){onerror?.(t,'ścieżki: '+e.message,true);return null}}
 let cache=null;
 function startStems(q,at,s){const t=q.t,n=c.currentTime+.03,g=c.createGain();g.gain.value=0;g.connect(out);
  const v=q.b.map((b,i)=>{const src=c.createBufferSource(),lg=c.createGain();src.buffer=b;src.loop=true;src.loopStart=t.loopStart||0;src.loopEnd=Math.min(b.duration,t.loopEnd||b.duration);lg.gain.value=layer(t.stems[i],I);src.connect(lg).connect(g);src.start(n,at);return {src,lg,s:t.stems[i]}});
  ramp(g.gain,0,gainOf(t),s,n);return {t,g,v,t0:n-at}}
 function stopStems(q,s){if(!q)return;ramp(q.g.gain,q.g.gain.value,0,s);const e=c.currentTime+s+.1;for(const x of q.v)x.src.stop(e);q.v[0].src.onended=()=>{for(const x of q.v){x.src.disconnect();x.lg.disconnect()}q.g.disconnect()}}
 const api={
  set onerror(f){onerror=f},vol,decks,
  get track(){return stem?.t.id||cur?.t?.id||null},get active(){return decks.filter(d=>d.on||c.currentTime<d.stop&&d.stop<1e9).length+(stem?1:0)},get loops(){return loops},
  get pos(){if(stem){const t=stem.t,a=t.loopStart||0,b=Math.min(stem.v[0].src.buffer.duration,t.loopEnd||1e9);let p=c.currentTime-stem.t0;if(p>b)p=a+(p-a)%(b-a);return Math.max(0,p)}return cur?.el.currentTime||0},
  get gain(){return stem?stem.g.gain.value:cur?cur.g.gain.value:0},get layers(){return stem?stem.v.map(x=>({name:x.s.name,gain:+x.lg.gain.value.toFixed(3)})):cur?[{name:'miks',gain:+cur.g.gain.value.toFixed(3)}]:[]},
  get lowpass(){return lp.frequency.value},get duck(){return duck.gain.value*dip.gain.value},
  play(t,at=0,s=2){
   const was=cur;cur=null;if(stem){stopStems(stem,s);stem=null}if(!t){settle(true);fadeOut(was,s);return}
   if(cache?.t===t){stem=startStems(cache,at,s);settle(true);fadeOut(was,s)}else{hand(was,s);cur=start(t,at,s)}},
  async preload(t){if(!t)return;if(t.stems?.length){if(cache?.t!==t){const q=await loadStems(t);if(q)cache=q}return}
   if(decks.some(d=>d.t===t))return;const d=decks.find(d=>!d.on&&d!==spare&&c.currentTime>=d.stop);if(d){arm(d,t);d.idle=c.currentTime+60}},
  intensity(i,charge=0){I=i;const n=c.currentTime;if(stem){lp.frequency.setTargetAtTime(18500-12000*charge,n,.4);for(const x of stem.v)x.lg.gain.setTargetAtTime(layer(x.s,i),n,.5)}else lp.frequency.setTargetAtTime(cutoff(i,charge),n,.4);out.gain.setTargetAtTime(level(i),n,.5)},
  duckTo(v,tau=.25){duck.gain.setTargetAtTime(v,c.currentTime,tau)},
  /* uderzenie: szybkie wyciszenie, chwila ciszy, powolny powrót */
  impact(depth=.06,hold=1.1,back=2.4){const n=c.currentTime,g=dip.gain;g.cancelScheduledValues(n);g.setTargetAtTime(depth,n,.05);g.setTargetAtTime(1,n+hold,back/3)},
  setVol(id,v){vol[id]=v;if(cur?.t.id===id)cur.g.gain.setTargetAtTime(gainOf(cur.t),c.currentTime,.05);if(stem?.t.id===id)stem.g.gain.setTargetAtTime(gainOf(stem.t),c.currentTime,.05)},
  freeze(on){if(on===frozen)return;frozen=on;if(on){for(const d of decks)if(!d.el.paused)d.el.pause()}else if(cur)cur.el.play().catch(()=>{})},
  seek(p){if(cur)try{cur.el.currentTime=p}catch(e){}},
  tick(){const n=c.currentTime;
   settle(false);
   for(const d of decks)if(!d.on&&n>=d.stop&&!d.el.paused){d.el.pause();d.idle=n}
   /* tor bezczynny 30 s oddaje połączenie i bufor */
   for(const d of decks)if(!d.on&&d.t&&n>=d.stop&&d.idle&&n-d.idle>30&&d!==spare){drop(d);d.idle=0}
   /* pętla: drugi tor wchodzi od loopStart na zakładkę, zanim pierwszy dojdzie do loopEnd (bez dziury i trzasku) */
   if(cur&&cur.on&&cur.live&&!frozen){const t=cur.t,x=t.loopFade??2,end=Math.min(t.loopEnd||1e9,cur.el.duration||1e9);
    const left=end-cur.el.currentTime;
    if(left<20&&!(spare?.t===t&&!spare.on)){spare=decks.find(d=>!d.on&&d!==cur&&n>=d.stop)||null;if(spare){arm(spare,t);const d=spare,go=()=>{if(!d.on&&d.t===t)try{d.el.currentTime=t.loopStart||0}catch(e){}};d.el.readyState>=1?go():d.el.addEventListener('loadedmetadata',go,{once:true})}}
    if(left<=x||cur.el.ended){const o=cur;loops++;hand(o,x);cur=start(t,t.loopStart||0,x);spare=null}}}};
 return api}
