/* MERIDIAN – reżyser muzyki, część czysta (bez DOM i Web Audio, testowana w node: test/muzyka/logika.mjs).
   sygnały gry -> stan (priorytety, histereza) + napięcie 0..1 -> utwór. */
/* p – priorytet; in – ile s kandydat musi trwać, by wejść; hold – najkrótszy pobyt; out – ile s trwa zejście do niższego priorytetu;
   fade – przejście w s; base – napięcie wyjściowe */
export const STATES={
 MAIN_MENU:{p:0,in:0,hold:0,out:0,fade:1.6,base:1},
 PROLOGUE:{p:95,in:0,hold:0,out:0,fade:1,base:.5},
 SPACE_IDLE:{p:10,in:3,hold:6,out:0,fade:4,base:.25},
 SPACE_CRUISE:{p:12,in:1.5,hold:5,out:2.5,fade:3,base:.45},
 SPACE_BOOST:{p:14,in:.6,hold:4,out:2.5,fade:2,base:.8},
 HYPERSPEED:{p:16,in:.5,hold:5,out:3,fade:2,base:1},
 ATMOSPHERIC_ENTRY:{p:18,in:.8,hold:4,out:2,fade:2.5,base:.6},
 PLANET_EXPLORATION:{p:20,in:1.5,hold:8,out:3,fade:4,base:.35},
 SETTLEMENT:{p:22,in:2.5,hold:8,out:5,fade:4,base:.4},
 DISCOVERY:{p:40,in:0,hold:6,out:.5,fade:2.5,base:.5},
 AFTERMATH:{p:44,in:0,hold:8,out:.5,fade:5,base:.2},
 NARRATIVE_REVELATION:{p:46,in:0,hold:8,out:.5,fade:3,base:.35},
 DANGER:{p:50,in:.8,hold:5,out:4,fade:2,base:.7},
 COMBAT_LIGHT:{p:60,in:.5,hold:8,out:6,fade:1.4,base:.75},
 COMBAT_HEAVY:{p:64,in:.8,hold:14,out:8,fade:1,base:.9},
 PLANET_CREATION:{p:70,in:0,hold:5,out:.5,fade:2,base:.7},
 BOSS_INTRO:{p:80,in:0,hold:5,out:1,fade:.8,base:.6},
 BOSS_PHASE_ONE:{p:82,in:.3,hold:6,out:3,fade:1,base:.8},
 BOSS_PHASE_TWO:{p:84,in:.3,hold:6,out:3,fade:1,base:.9},
 BOSS_FINAL_PHASE:{p:86,in:.3,hold:6,out:3,fade:1,base:1},
 PLANET_DESTRUCTION:{p:90,in:0,hold:3.2,out:0,fade:2.5,base:.3},
 ENDING:{p:92,in:0,hold:0,out:0,fade:3,base:.7}
};
/* c – sygnały z game-state.js. Zdarzenia (c.ev) to pozostały czas w sekundach. */
export function candidate(c){
 if(c.intro)return 'PROLOGUE';if(!c.running)return 'MAIN_MENU';if(c.won)return 'ENDING';const e=c.ev||{};
 if(e.destruction>0)return 'PLANET_DESTRUCTION';
 if(c.boss){if(c.boss.fin||c.boss.phase>=3)return 'BOSS_FINAL_PHASE';if(c.boss.phase===2)return 'BOSS_PHASE_TWO';return c.boss.age<6?'BOSS_INTRO':'BOSS_PHASE_ONE'}
 if(e.creation>0)return 'PLANET_CREATION';
 if(c.threat>=2.5)return 'COMBAT_HEAVY';if(c.threat>=.8)return 'COMBAT_LIGHT';if(c.threat>=.35||c.hole)return 'DANGER';
 if(e.revelation>0)return 'NARRATIVE_REVELATION';if(e.aftermath>0)return 'AFTERMATH';if(e.discovery>0)return 'DISCOVERY';
 if(c.landed)return c.settlement?'SETTLEMENT':'PLANET_EXPLORATION';if(c.entry)return 'ATMOSPHERIC_ENTRY';
 if(c.hyper)return 'HYPERSPEED';if(c.boost>.5)return 'SPACE_BOOST';return c.speed>120?'SPACE_CRUISE':'SPACE_IDLE'}
const cl=x=>Math.max(0,Math.min(1,x));
export function tension(c,state){
 const b=(STATES[state]||{}).base??.5;let v=b;
 if(state==='SPACE_CRUISE')v=.35+.3*cl(c.speed/900);
 if(/^COMBAT|^DANGER|^BOSS/.test(state))v=b+.1*cl((c.threat||0)/5)+.12*cl((c.damage||0)/30)+(c.hp<35?.1:0)+.05*cl((c.combo||0)/8);
 return cl(v)}
export function machine(start='MAIN_MENU'){
 let cur=start,held=0,next=null,wait=0,I=STATES[start].base;
 return {get state(){return cur},get intensity(){return I},get pending(){return next},
  /* zwraca true przy zmianie stanu */
  step(c,dt){
   const n=candidate(c),A=STATES[cur],B=STATES[n];held+=dt;let sw=false;
   if(n===cur){next=null;wait=0}
   else{
    /* licznik nie zeruje się, gdy kandydat skacze między innymi stanami po tej samej stronie (np. bieg-dopalacz-bieg) */
    if(!next||(STATES[next].p>A.p)!==(B.p>A.p))wait=0;next=n;wait+=dt;
    const up=B.p>A.p,menu=n==='MAIN_MENU'||cur==='MAIN_MENU'||cur==='PROLOGUE'||n==='PROLOGUE'||n==='ENDING';
    if(menu||(up?wait>=B.in:held>=A.hold&&wait>=A.out)){cur=n;held=0;next=null;wait=0;sw=true}}
   const t=tension(c,cur),k=1-Math.exp(-dt/(t>I?.7:3.5));I+=(t-I)*k;return sw}}}
/* wybór utworu. tracks: {id:meta}; hist: {id:{end}} czas końca ostatniego grania; now w s; bad: Set uszkodzonych.
   Kolejność w meta.states rozstrzyga priorytet utworu, przy remisie gra dawniej słyszany. */
export function pick(tracks,state,{cur=null,hist={},now=0,bad=new Set(),place=null}={}){
 const ok=Object.values(tracks).filter(t=>t.file&&!bad.has(t.id)&&t.states?.includes(state)&&(!t.where||place&&t.where.some(w=>place.includes(w))));if(!ok.length)return null;
 const cool=t=>t.id!==cur&&hist[t.id]&&now-hist[t.id].end<(t.cooldown||0);const free=ok.filter(t=>!cool(t)),L=free.length?free:ok;
 const top=Math.max(...L.map(t=>t.priority||0)),best=L.filter(t=>(t.priority||0)===top);
 return (best.find(t=>t.id===cur)||best.sort((a,b)=>(hist[a.id]?.end||-1)-(hist[b.id]?.end||-1))[0]).id}
/* początek: kolejne wejścia do tego samego stanu zaczynają od innego miejsca (tablica starts), a przerwany niedawno utwór wraca tam, gdzie był
   (chyba że stan ma w manifeście własne miejsce startu, np. spokojny fragment motywu po zniszczeniu planety) */
export function startAt(t,state,{hist={},now=0,resume=240}={}){
 const h=hist[t.id],own=t.starts?.[state];if(!own&&h&&h.pos>0&&now-h.end<resume)return h.pos;
 const s=own||t.starts?.['*'];if(!s||!s.length)return t.loopStart||0;return s[(h?.plays||0)%s.length]}
/* czas do najbliższego taktu przy znanym BPM (zmiana na takcie), najwyżej max s */
export function toBar(t,pos,max=2.5){if(!t?.bpm)return 0;const bar=240/t.bpm,off=t.barOffset||0,d=bar-(((pos-off)%bar)+bar)%bar;return d>bar-.03||d>max?0:d}
/* napięcie -> odcięcie filtra i głośność pełnego miksu (gdy utwór nie ma ścieżek) */
export const cutoff=(i,charge=0)=>650*Math.pow(18500/650,cl(.35+i*.8)*(1-.8*charge));
export const level=i=>.72+.28*cl(i);
/* głośność warstw: każda ścieżka ma okno from..full na skali napięcia */
export const layer=(s,i)=>{const a=s.from||0,b=s.full??a;return b<=a?+(i>=a):cl((i-a)/(b-a))};
