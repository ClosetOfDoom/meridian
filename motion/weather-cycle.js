// POGODA (F.weather): stany pogody każdej planety, przejścia, mokry grunt, pokrywa śniegu i pyłu, wiatr, błyskawice.
// Przebieg zależy tylko od ziarna planety i czasu gry: ten sam moment daje tę samą pogodę po wczytaniu i po powrocie na planetę.
// Odbiorcy: opad (wilderness.js), światło, chmury i mokre powierzchnie (daylight.js), pył i liście (biome-air.js), dźwięk (tutaj).
// F.weather.set('storm') wymusza stan (testy, nagrania), set(null) oddaje przebieg planecie; k = 0 wraca do dawnych opadów (laboratorium).
import * as T from 'three';
import {gfx} from './gfx.js';
const SLOT=110,BLEND=16,sm=T.MathUtils.smoothstep,clamp=T.MathUtils.clamp;
const KEYS=['precip','cloud','fog','wind','storm'];
//            opad chmury mgła wiatr burza
// klimat: VELIN ma eco 3 (chłodny), ale to świat mgieł i mżawki od morza, nie śniegu; SARGA ma eco 2 (suchy), ale sypie popiół z żarem, nie piasek; mokro = opad jest deszczem
export const klimat=b=>b.n==='VELIN'?4:b.n==='SARGA'?5:b.eco,mokro=b=>{const k=klimat(b);return k===1||k===4};
const TABLE={
 1:{clear:[0,.06,0,.6,0],cloudy:[0,.62,.10,.9,0],mist:[0,.34,.85,.25,0],rain:[.72,.84,.30,1,0],storm:[1,1,.42,1.9,1]},
 2:{clear:[0,0,0,.7,0],breeze:[.42,.05,.10,1.25,0],heat:[0,0,.12,.3,0],sandstorm:[1,.80,1.05,2.3,0]},
 3:{clear:[0,.05,0,.7,0],frost:[.12,0,.10,.35,0],snow:[.68,.70,.28,.8,0],blizzard:[1,.95,1.35,2.1,0]},
 4:{clear:[0,.26,.14,.8,0],haar:[0,.42,1.0,.35,0],drizzle:[.36,.70,.50,.8,0],rain:[.78,.88,.34,1.3,0],storm:[1,1,.46,2.0,1]},
 5:{clear:[0,.10,.04,.7,0],embers:[.30,.16,.08,1.35,0],ash:[.55,.48,.30,.75,0],heat:[0,0,.12,.3,0],ashstorm:[1,.95,.95,2.1,.75]}
};
const ODDS={1:[['clear',.30],['cloudy',.20],['mist',.14],['rain',.22],['storm',.14]],2:[['clear',.36],['breeze',.30],['heat',.18],['sandstorm',.16]],3:[['clear',.32],['frost',.20],['snow',.30],['blizzard',.18]],4:[['clear',.30],['haar',.22],['drizzle',.20],['rain',.17],['storm',.11]],5:[['clear',.34],['ash',.26],['embers',.18],['heat',.08],['ashstorm',.14]]};
export const NAMES={clear:'Pogodnie',cloudy:'Pochmurno',mist:'Mgła',rain:'Deszcz',storm:'Burza',breeze:'Wiatr z pyłem',heat:'Upał',sandstorm:'Burza piaskowa',frost:'Mróz',snow:'Śnieg',blizzard:'Zamieć',haar:'Mgła od morza',drizzle:'Mżawka',ash:'Opad popiołu',embers:'Iskry na wietrze',ashstorm:'Burza popiołu'};
const hash=(a,b)=>{let h=Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x7f4a7c15,0xc2b2ae35);h=Math.imul(h^h>>>15,0x2c1b3c6d);h=Math.imul(h^h>>>13,0x297a2d39);return((h^h>>>16)>>>0)/4294967296};
export function weatherCycle(G,F){
 const {S}=G,now={precip:0,cloud:0,fog:0,wind:.7,storm:0,wet:0,cover:0,flash:0},cur={v:0};
 let planet=null,last=0,force=null,ft=0,from=null,quiet=0;
 const slotName=(b,i)=>{const o=ODDS[klimat(b)];let r=hash((b.seed||1)*7.31,i),k=0;while(k<o.length-1&&(r-=o[k][1])>0)k++;return o[k][0]};
 const row=(b,t,out)=>{const i=Math.floor(t/SLOT),A=TABLE[klimat(b)][slotName(b,i-1)],B=TABLE[klimat(b)][slotName(b,i)],k=sm(t-i*SLOT,0,BLEND);for(let j=0;j<5;j++)out[j]=A[j]+(B[j]-A[j])*k;return out};
 const r=[0,0,0,0,0],goal=[0,0,0,0,0];
 // mokro: moknie w kilkanaście sekund ulewy, schnie minutę i dłużej; pokrywa śniegu i pyłu narasta i znika wolniej
 function soak(b,dt){const p=now.precip;
  if(mokro(b)){now.wet=clamp(now.wet+dt*(p>.05?p/16:-(1-.6*now.cloud)/70),0,1);now.cover=0}
  else{now.wet=0;const top=b.eco===3?.85:.55,up=b.eco===3?55:34,down=b.eco===3?150:60;now.cover=clamp(now.cover+dt*(p>.3?p*top/up:-1/down*top),0,top)}}
 const put=a=>{for(let j=0;j<5;j++)now[KEYS[j]]=a[j]};
 // wejście na planetę: stan liczony z ostatnich pięciu minut jej pogody, więc grunt bywa mokry po deszczu, którego gracz nie widział
 function enter(b,t){planet=b;now.wet=now.cover=0;for(let s=300;s>0;s-=5){put(row(b,Math.max(0,t-s),r));soak(b,5)}put(row(b,t,r))}
 // błyskawice: losowane z ziarna co 6 s burzy, dwa krótkie błyski, potem grzmot z opóźnieniem według odległości
 let struck=-1;
 function lightning(b,t){now.flash=0;if(now.storm<.35)return;const c=Math.floor(t/6),h=hash(b.seed*13+5,c);if(h>.62)return;const at=c*6+1+3.4*hash(b.seed,c*3+1),d=t-at;if(d<0||d>.75)return;
  const e=Math.exp(-d*13)+(d>.16?.75*Math.exp(-(d-.16)*8):0);now.flash=e*now.storm*(.4+.6*gfx.motion);if(struck!==c){struck=c;api.strikes++;thunder(.5+2.6*hash(b.seed,c*5+2))}}
 function thunder(delay){const a=G.AU;if(!a?.ctx||!a.on||!a.nz)return;const v=.30/(.8+delay*.55);a.nz(.35,v*.55,1500,260,delay);a.nz(3.4,v,210,46,delay+.05);a.nz(2.2,v*.5,120,40,delay+.9)}
 // szum deszczu i wichury: jedna pętla szumu na każdy, cisza po 0,3 s bez odświeżenia (pauza)
 let bus=null,next=0;
 function sound(alt){const a=G.AU;if(!a?.ctx||!a.nb||!(a.amb||a.fx))return;const c=a.ctx,t=c.currentTime;if(t<next)return;next=t+.09;
  if(!bus){if(now.precip<.02&&now.wind<1.1)return;bus={};for(const [k,type,f,q] of [['rain','bandpass',2900,.35],['drip','bandpass',900,.6],['gale','bandpass',310,.8]]){const s=c.createBufferSource(),b=c.createBiquadFilter(),g=c.createGain();b.type=type;b.frequency.value=f;b.Q.value=q;s.buffer=a.nb;s.loop=true;g.gain.value=0;s.connect(b).connect(g).connect(a.amb||a.fx);s.start(0,Math.abs(hash(k.length*31,f))*(a.nb.duration||1));bus[k]=[g.gain,b.frequency]}}
  const on=a.on&&!S.over&&!globalThis.__PAUSE?1-sm(alt,60,260):0,wet=planet&&mokro(planet)?now.precip:0,gust=.75+.25*Math.sin(S.t*.7)+.2*Math.sin(S.t*1.9+1);
  for(const [k,v] of [['rain',.075*wet],['drip',.045*wet],['gale',.10*Math.max(0,now.wind-1)*gust]]){const g=bus[k][0];g.cancelScheduledValues(t);g.setTargetAtTime(v*on,t,.18);g.setTargetAtTime(0,t+.35,.12)}
  bus.gale[1].setTargetAtTime(250+150*gust,t,.3)}
 const api={now,NAMES,strikes:0,k:1,
  get state(){return planet?force||slotName(planet,Math.floor(S.t/SLOT)):null},get planet(){return planet},
  // stan dla planety o tej nazwie (strefy planet fabularnych dostają kopię obiektu z polem eco, więc nie porównujemy obiektów)
  on:b=>api.k&&planet&&b&&planet.n===b.n?now:null,
  states:b=>Object.keys(b&&TABLE[klimat(b)]||{}),
  at:(b,t)=>slotName(b,Math.floor(t/SLOT)),
  // full: od razu pełny stan, z mokrym gruntem albo pokrywą
  set(name,full){if(name&&!TABLE[planet?klimat(planet):1][name])return null;from=KEYS.map(k=>now[k]);ft=0;force=name||null;if(full&&planet){ft=1e3;put(name?TABLE[klimat(planet)][name]:row(planet,S.t,r));if(name){now.wet=mokro(planet)?+(now.precip>.05):0;now.cover=!mokro(planet)&&now.precip>.3?(planet.eco===3?.85:.55):0}}return api.state},
  update(b,alt){
   if(!b?.eco||!api.k){if(quiet++>2)planet=null;now.flash=0;return now}quiet=0;
   const t=S.t;if(b!==planet){force=null;from=null;enter(b,t);last=t}
   const dt=clamp(t-last,0,.25);last=t;ft+=dt;
   if(dt>0){if(force)for(let j=0;j<5;j++)goal[j]=TABLE[klimat(b)][force][j];else row(b,t,goal);
    if(from){const k=sm(ft,0,8);for(let j=0;j<5;j++)goal[j]=from[j]+(goal[j]-from[j])*k;if(ft>8)from=null}
    put(goal);soak(b,dt);lightning(b,t)}
   sound(alt);return now}};
 (window.__LABQ??=[]).push({id:'weather',l:'Pogoda: chmury, mokry grunt, pokrywa, burze',group:'Pogoda',max:1,step:1,base:0,get:()=>api.k,set:v=>{api.k=v>0?1:0}});
 return api
}
