/* Szyny dźwięku. MASTER = AU.m (F8), MUSIC = AU.music (suwak Muzyka), SFX = AU.fx (Efekty), VOICE = AU.voice (głosy: suwak Głosy na elemencie),
   AMBIENCE = AU.amb i UI = AU.ui (osobne suwaki, pod „Efektami"). Za MASTER stoi limiter: suma muzyki i wybuchów nie przesterowuje. */
export function limiter(c){const k=c.createDynamicsCompressor(),g=c.createGain();k.threshold.value=-4;k.knee.value=2;k.ratio.value=20;k.attack.value=.002;k.release.value=.16;
 g.gain.value=.8; /* kompresor przeglądarki sam dodaje wzmocnienie; tu wraca poziom sprzed limitera */
 k.connect(g).connect(c.destination);k.post=g;return k}
export function buses(AU){const c=AU.ctx;AU.voice=c.createGain();AU.voice.connect(AU.m);AU.amb=c.createGain();AU.duck=c.createGain();AU.amb.connect(AU.duck).connect(AU.fx);AU.ui=c.createGain();AU.ui.connect(AU.m);
 /* AU.fx → AU.medium (motion/acoustics.js: woda, próżnia, pogłos) → AU.m; interfejs omija ośrodek, a suwak Efekty dostaje w applyVol */
 AU.fx.disconnect();AU.medium=c.createBiquadFilter();AU.medium.type='lowpass';AU.medium.frequency.value=19000;AU.medium.Q.value=.2;AU.fx.connect(AU.medium).connect(AU.m);
 AU.padG=c.createGain();AU.padG.gain.value=.0001;AU.padG.connect(AU.music)}
/* Ochrona przed spiętrzeniem: ten sam efekt najwyżej raz na 30 ms (kilka trafień w jednej klatce) i najwyżej MAX głosów syntezy naraz. */
export const MAX=80;
export function guard(AU,SFX,skip=['swap']){const last={},st=AU.voices={live:0,peak:0,dropped:0};
 for(const k of Object.keys(SFX)){const f=SFX[k];SFX[k]=function(...a){const t=AU.ctx?.currentTime??0;
   /* w tej samej chwili z innego miejsca (AU.out) to inny dźwięk */
   const id=k+(AU.out?'@':'');if(AU.ctx&&t-(last[id]??-1)<.03){st.dropped++;return}last[id]=t;
   if(skip.includes(k)&&AU.ui&&!AU.out){const o=AU.out;AU.out=AU.ui;try{return f.apply(SFX,a)}finally{AU.out=o}}return f.apply(SFX,a)}}
 AU.take=n=>{if(st.live>=MAX){st.dropped++;return false}st.live++;st.peak=Math.max(st.peak,st.live);n.addEventListener('ended',()=>{st.live--;n.disconnect()},{once:true});return true}}
