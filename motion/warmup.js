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
// 4) Bramka: obiekt z nowym rodzajem materiału, który pierwszy raz wchodzi w kadr, czeka z rysowaniem, aż sterownik skompiluje program w tle
//    (zwykle kilka klatek), zamiast zatrzymywać całą grę na 30–750 ms. Rodzaj już widziany rysuje się od razu.
// 4a) Pierwsze użycie programu (dziennik linkowania, lista uniformów i atrybutów) to synchroniczne pytania do procesu GPU, po kilka na
//    program. Zadawane w klatce pierwszego rysowania dawały 50–100 ms naraz; tu są zadawane po klatce, po trochu, gdy program jest gotowy.
// 5) Obrazy tekstur są dekodowane poza głównym wątkiem, zanim trafią na kartę.
// Wyłączenie do porównań: ?warm=0 (albo ?perf=0 = wszystkie zmiany PERF wyłączone).
const PIN_MAX=64,SLICE_MS=6;
const GATE_MAX=90,GATE_MS=5,TOUCH_MS=3; // najwyżej tyle klatek czekania; tyle ms zlecania programów na klatkę
// podpis = to, od czego three zależnie buduje osobny program; w razie pomyłki obiekt rysuje się od razu (jak bez bramki)
const MAPS=['map','matcap','envMap','lightMap','aoMap','emissiveMap','bumpMap','normalMap','displacementMap','roughnessMap','metalnessMap','alphaMap','gradientMap'];
function signature(m,o){
 let k=m.type+(m.side||0)+(m.flatShading?'f':'')+(m.vertexColors?'c':'')+(m.fog?'g':'')+(m.transparent?'t':'')+(m.alphaTest>0?'a':'')+(m.alphaHash?'h':'')+(m.premultipliedAlpha?'p':'')+(m.toneMapped?'':'n')+(m.sizeAttenuation?'s':'')+(m.dithering?'d':'')
  +(o.isInstancedMesh?'I'+(o.instanceColor?'C':''):'')+(o.isSkinnedMesh?'S':'')+(o.receiveShadow?'R':'')+(o.geometry?.morphAttributes?.position?'M':'')+(o.geometry?.attributes?.color?.itemSize===4?'4':'')+'|';
 for(const n of MAPS){const t=m[n];if(t)k+=n+(t.channel||'')+(t.colorSpace||'')+','}
 k+='|'+m.customProgramCacheKey();if(m.defines)k+=JSON.stringify(m.defines);if(m.isShaderMaterial)k+=m.vertexShader+m.fragmentShader;
 return k
}
if(new URLSearchParams(location.search).get('warm')!=='0'){
 // Numery kości z GLB są w Uint8/Uint16. Direct3D (ANGLE) buduje w tle wariant shadera dla atrybutów zmiennoprzecinkowych, a dla całkowitych
 // potrzebuje drugiego i kompiluje go dopiero w klatce pierwszego rysowania (75–110 ms przestoju karty na rodzaj postaci). Te same liczby
 // jako Float32 nie wymagają wariantu.
 const set=T.BufferGeometry.prototype.setAttribute;
 T.BufferGeometry.prototype.setAttribute=function(n,a){
  if(n==='skinIndex'&&a&&!a.normalized&&!((a.array||a.data?.array) instanceof Float32Array)){const k=a.itemSize,f=new Float32Array(a.count*k);const get=['getX','getY','getZ','getW'];/* nie getComponent: atrybut przepleciony (GLB z Meshy) go w r160 nie ma */for(let j=0;j<k;j++){const g=get[j];for(let i=0;i<a.count;i++)f[i*k+j]=a[g](i)}a=new T.BufferAttribute(f,k)}
  return set.call(this,n,a)};
 // <img> dekoduje się dopiero przy wysyłce na kartę (do 120 ms na teksturę 2048); ImageBitmap powstaje w tle, od razu obrócony jak trzeba
 if(window.createImageBitmap&&!window.__NORAF)T.TextureLoader.prototype.load=function(url,ok,progress,fail){
  const t=new T.Texture(),L=new T.ImageLoader(this.manager);L.setCrossOrigin(this.crossOrigin);L.setPath(this.path);
  L.load(url,img=>{const done=x=>{t.image=x;if(x!==img)t.flipY=false;t.needsUpdate=true;ok?.(t)};
   createImageBitmap(img,{imageOrientation:t.flipY?'flipY':'none',premultiplyAlpha:t.premultiplyAlpha?'premultiply':'none',colorSpaceConversion:'none'}).then(done,()=>done(img))},progress,fail);
  return t}
}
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
 function compile(o){
  const rt=r.getRenderTarget();
  // compile(), nie compileAsync(): oba zlecają te same programy sterownikowi (KHR_parallel_shader_compile kompiluje w tle), ale
  // compileAsync() odpytuje potem co 10 ms MATERIAŁY i rzuca TypeError (currentProgram undefined → isReady) z setTimeout, gdy któryś
  // zostanie w tym czasie zwolniony. Zwolnienie jest poprawne: do grupy Cosmos należą myśliwce wypuszczone z okrętu-matki, a ich
  // poświaty silników znikają razem z nimi (cosmos.js drop). Test: test/flota/prekompilacja.cjs
  try{r.setRenderTarget(G.composer?.readBuffer||null);r.compile(o,G.camera,G.scene)}
  finally{r.setRenderTarget(rt)}
 }
 // ——— pierwsza klatka ———
 // Rysowanie zleca program i od razu na niego czeka, więc kilkadziesiąt shaderów kompilowało się jeden po drugim (2,4 s bez obrazu).
 // Tu wszystkie widoczne rodzaje materiałów są zlecane naraz, przed klatką: sterownik kompiluje je równolegle.
 function first(){
  const done=new Set(),list=[];
  G.scene.updateMatrixWorld();G.scene.traverseVisible(o=>{if(!o.material)return;let k='';for(const m of [].concat(o.material))k+=signature(m,o)+'#';if(!done.has(k)){done.add(k);list.push(o)}});
  for(const o of list){const kids=o.children;o.children=[];try{compile(o)}catch(e){st.errors++}finally{o.children=kids}}
  st.first=list.length
 }
 if(st.parallel&&!window.__NORAF&&!window.__NOREN)first();
 // ——— bramka pierwszego rysowania ———
 const drawn=new WeakSet(),kinds=new Set(),wait=new Map(),draw=r.renderBufferDirect;st.gated=0;st.forced=0;
 if(st.parallel&&!window.__NORAF&&!window.__NOREN)r.renderBufferDirect=function(camera,scene,geometry,m,o,group){
  if(scene===G.scene&&G.S.running)shown=true;
  if(scene!==G.scene||drawn.has(m)||!st.live||camera!==G.camera)return draw.call(this,camera,scene,geometry,m,o,group);
  let w=wait.get(m);
  if(!w){
   const p=r.properties.get(m).currentProgram,k=signature(m,o); // p: zlecony wcześniej (st.add), ale sterownik mógł jeszcze nie skończyć
   if(p?p.isReady()&&touched.has(p):kinds.has(k)){kinds.add(k);drawn.add(m);return draw.call(this,camera,scene,geometry,m,o,group)}
   wait.set(m,w={o,k,n:0,ok:false,asked:!!p});st.gated++}
  if(!w.ok)return;
  wait.delete(m);drawn.add(m);kinds.add(w.k);draw.call(this,camera,scene,geometry,m,o,group)};
 // po klatce: zlecenie programów i sprawdzenie bez czekania, czy sterownik skończył
 const touched=new WeakSet();st.touched=0;st.maxTouch=0;
 function touch(budget){const t0=performance.now();
  for(const p of r.info.programs||[]){if(touched.has(p))continue;if(!p.isReady())continue;touched.add(p);
   try{p.getUniforms();p.getAttributes()}catch(e){st.errors++}st.touched++;const d=performance.now()-t0;if(d>st.maxTouch)st.maxTouch=+d.toFixed(1);if(d>budget)return}}
 // czy obiekt (z potomkami) można narysować bez czekania na sterownik
 st.settled=o=>{let ok=true;o.traverse(x=>{if(ok)for(const m of [x.material].flat())if(m){const p=r.properties.get(m).currentProgram;if(p&&!touched.has(p)){ok=false;break}}});return ok};
 let shown=false; // pierwsza klatka czeka na swoje programy i jest kompletna, dalej nic nie zatrzymuje gry
 function gate(){
  if(shown){st.live=true;touch(TOUCH_MS)}
  if(wait.size){const t0=performance.now();
   for(const [m,w] of wait){
    if(w.ok){if(++w.n>GATE_MAX*2)wait.delete(m);continue}
    if(!w.asked){if(performance.now()-t0>GATE_MS)continue;w.asked=true;const kids=w.o.children;w.o.children=[];try{compile(w.o)}catch(e){w.ok=true;st.errors++}finally{w.o.children=kids}}
    const p=r.properties.get(m).currentProgram;w.n++;
    if(p?p.isReady()&&touched.has(p):w.n>3)w.ok=true;else if(w.n>GATE_MAX){w.ok=true;st.forced++}}}
  requestAnimationFrame(gate)}
 if(r.renderBufferDirect!==draw)requestAnimationFrame(gate);
 // zasób wczytany po starcie (np. sanktuarium): kompilacja od razu, a przed startem i tak obejmie go kolejka sceny
 st.add=o=>{if(st.started)try{compile(o)}catch(e){st.errors++;console.warn('[warm] '+o.name,e)}};
 // gotowość liczona po żywych PROGRAMACH: program zwolnionego materiału znika z listy, więc nie ma na co czekać
 function whenReady(){
  if((r.info.programs||[]).every(p=>p.isReady()&&(!st.live||touched.has(p)))||r.getContext().isContextLost()){st.ready=performance.now()-st.started;stage();setTimeout(stage,6000)}
  else setTimeout(whenReady,50)
 }
 // Broń i zbroja schowane przy starcie (miecz Sol Invictus: 4 tekstury 2048x512 i siatka) trafiały na kartę dopiero w klatce pierwszego
 // ciosu (25-40 ms). Tu, gdy programy są gotowe, idzie jedna tekstura na klatkę, a potem niewidocznie mała kopia siatki jest rysowana raz.
 const staged=new WeakSet();st.staged=0;
 function stage(){
  if(r.renderBufferDirect===draw)return;
  const list=[],tex=[];G.heroRoot?.traverse(o=>{if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||staged.has(o.geometry))return;let v=true;for(let q=o;q;q=q.parent)v&&=q.visible;staged.add(o.geometry);if(v)return;
   list.push(o);for(const m of [o.material].flat())for(const k of MAPS)if(m?.[k]?.isTexture&&!m[k].isRenderTargetTexture&&!tex.includes(m[k]))tex.push(m[k])});
  let ghost=null,left=0;
  (function next(){
   if(ghost){if(--left>0)return requestAnimationFrame(next);G.scene.remove(ghost);ghost=null}
   if(tex.length){const t=tex.shift();try{if(t.image&&!r.properties.get(t).__webglTexture)r.initTexture(t)}catch(e){st.errors++}return requestAnimationFrame(next)}
   const o=list.shift();if(!o)return;
   ghost=new T.Mesh(o.geometry,o.material);ghost.name='WarmGhost';ghost.frustumCulled=false;ghost.scale.setScalar(1e-4);ghost.position.copy(G.H.pos);ghost.raycast=()=>{};G.scene.add(ghost);left=8;st.staged++;
   requestAnimationFrame(next)})()
 }
 function run(){
  st.started=performance.now();st.programs0=r.info.programs?.length??0;
  for(const o of samples())keep.add(o);
  try{F.vfx?.prewarm?.([],false)}catch(e){st.errors++;console.warn('[warm] NOVA',e)}
  const queue=[keep,...G.scene.children].filter(Boolean);st.objects=queue.length;
  (function slice(){
   const t0=performance.now();
   while(queue.length&&performance.now()-t0<SLICE_MS){
    const o=queue.shift();
    try{compile(o)}catch(e){st.errors++;console.warn('[warm] kompilacja',o.name||o.type,e)}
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
