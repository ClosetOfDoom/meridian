import * as T from 'three';
import {sunArc} from './sunsteel.js';
import {sunFocus} from './duel.js';
import {debrisSample} from './ships.js';
import {growthSample} from './genesis.js';
// PERF: prekompilacja programów shaderów w tle, zamiast kompilacji w klatce pierwszego cięcia / rozłamu / strzału / bossa.
// 1) Po starcie (świat gotowy) cała scena, także obiekty ukryte (efekty, broń w dłoni, planety poza kadrem), jest kompilowana
//    porcjami w kolejnych zadaniach (setTimeout), renderer.compile: z KHR_parallel_shader_compile sterownik kompiluje w tle.
//    Klucze programów zależą od celu rysowania: gra rysuje do bufora composera (liniowo, bez tone mappingu), więc ten sam cel.
// 2) Próbki efektów tworzonych dopiero w chwili ciosu (fala/łuk słońca, rozłam planety z czapkami) są trzymane w grupie,
//    która nigdy nie jest rysowana: trzymają swoje programy, więc po dispose() efektu program nie jest niszczony i kompilowany od nowa.
// 3) Program, który powstaje drugi raz z tym samym kluczem (efekt tworzony i niszczony co użycie), zostaje przypięty
//    (usedTimes+1, limit PIN_MAX), więc kolejne użycia nie kompilują go ponownie.
// Wyłączenie do porównań: ?warm=0 (albo ?perf=0 = wszystkie zmiany PERF wyłączone).
const PIN_MAX=64,SLICE_MS=6;
export function warmup(G,F){
 const r=G.renderer,q=new URLSearchParams(location.search);
 const st={on:q.get('warm')!=='0'&&q.get('perf')!=='0',started:null,compiled:null,ready:null,objects:0,programs0:0,programs1:0,pinned:0,errors:0,slices:0,maxSlice:0,
  parallel:!!r.extensions?.has?.('KHR_parallel_shader_compile')};
 if(!st.on)return st;
 const keep=new T.Group();keep.name='WarmKeep';
 function samples(){
  const out=[];
  try{out.push(sunArc(true,1),sunArc(false,1),sunFocus(),debrisSample())}catch(e){st.errors++;console.warn('[warm] efekty',e)}
  try{if(F.warmCut)out.push(F.warmCut())}catch(e){st.errors++;console.warn('[warm] rozłam',e)}
  try{if(F.warmDisk)out.push(F.warmDisk())}catch(e){st.errors++;console.warn('[warm] dysk',e)}
  try{out.push(growthSample())}catch(e){st.errors++;console.warn('[warm] narodziny planety',e)}
  return out
 }
 // wariant przebiegu cieni dnia (motion/daylight.js): bohater (z bronią, także ukrytą) rysowany kamerą warstwy 27, bez świateł
 const shadowCam=new T.PerspectiveCamera();shadowCam.layers.set(27);
 function compile(o,cam=G.camera){
  const rt=r.getRenderTarget();
  // compile(), nie compileAsync(): oba zlecają te same programy sterownikowi (KHR_parallel_shader_compile kompiluje w tle), ale
  // compileAsync() odpytuje potem co 10 ms MATERIAŁY i rzuca TypeError (currentProgram undefined → isReady) z setTimeout, gdy któryś
  // zostanie w tym czasie zwolniony. Zwolnienie jest poprawne: do grupy Cosmos należą myśliwce wypuszczone z okrętu-matki, a ich
  // poświaty silników znikają razem z nimi (cosmos.js drop). Test: test/flota/prekompilacja.cjs
  try{r.setRenderTarget(G.composer?.readBuffer||null);r.compile(o,cam,G.scene)}
  finally{r.setRenderTarget(rt)}
 }
 // gotowość liczona po żywych PROGRAMACH: program zwolnionego materiału znika z listy, więc nie ma na co czekać
 function whenReady(){
  if((r.info.programs||[]).every(p=>p.isReady())||r.getContext().isContextLost())st.ready=performance.now()-st.started;
  else setTimeout(whenReady,50)
 }
 function run(){
  st.started=performance.now();st.programs0=r.info.programs?.length??0;
  for(const o of samples())keep.add(o);
  try{F.vfx?.prewarm?.([],false)}catch(e){st.errors++;console.warn('[warm] NOVA',e)}
  const queue=[keep,...G.scene.children,[G.heroRoot,shadowCam]].filter(Boolean);st.objects=queue.length;
  (function slice(){
   const t0=performance.now();
   while(queue.length&&performance.now()-t0<SLICE_MS){
    const e=queue.shift(),[o,cam]=Array.isArray(e)?e:[e];if(!o)continue;
    try{compile(o,cam)}catch(e){st.errors++;console.warn('[warm] kompilacja',o.name||o.type,e)}
   }
   const dt=performance.now()-t0;if(dt>st.maxSlice)st.maxSlice=+dt.toFixed(1);st.slices++;
   if(queue.length)return setTimeout(slice,0);
   st.compiled=performance.now()-st.started;st.programs1=r.info.programs?.length??0;
   whenReady();
  })();
 }
 // start, gdy gra działa w trybie swobodnym i modele Meshy są wczytane (kolejne doładowania i tak kompilują się przy pierwszym użyciu)
 (function wait(){
  if(G.S.running&&G.S.mode==='free'&&F.cosmos?.protos?._ready&&F.ships?.length)return setTimeout(run,0);
  setTimeout(wait,250)
 })();
 // przypinanie programów tworzonych ponownie po zniszczeniu (ten sam klucz)
 const seen=new Set(),known=new WeakSet();
 setInterval(()=>{
  const list=r.info.programs;if(!list)return;
  for(const p of list){
   if(known.has(p))continue;known.add(p);
   if(seen.has(p.cacheKey)){if(st.pinned<PIN_MAX){p.usedTimes++;st.pinned++}}
   else if(seen.size<4000)seen.add(p.cacheKey)
  }
 },200);
 return st
}
