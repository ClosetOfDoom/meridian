// Ustawienia grafiki: presety Niska / Średnia / Wysoka / Ultra i Własna. Jedno źródło mnożników dla całej gry (G.gfx).
// Preset „Wysoka" = wygląd gry sprzed wprowadzenia presetów (wszystkie mnożniki 1; rozmycie ruchu `blur` doszło później). Ustawienia zmieniają WYŁĄCZNIE obraz:
// nie wolno czytać G.gfx w logice (ruch, obrażenia, kolizje, zapis) ani uzależniać od nich liczby wywołań Math.random
// (test/gfx/rownosc.cjs porównuje przebieg gry Niska i Ultra przy tym samym ziarnie). Dlatego cząstki są przerzedzane
// w emit() (wywołujący i tak wylosował parametry), a nie w pętlach, które je tworzą.
//
// Dla modułów (czytać na bieżąco, nie kopiować przy starcie):
//  G.gfx.veg        .. gęstość drobnej roślinności bez kolizji (trawa, paprocie, kępy), 0..1
//  G.gfx.far        .. mnożnik zasięgu dekoracji i progów LOD, 0.5..1.5
//  G.gfx.particles  .. udział rysowanych cząstek 0..1; keep() w pętli emisji: `if(!keep())return`
//  G.gfx.debris     .. udział rysowanych odłamków 0..1
//  G.gfx.ver        .. rośnie przy każdej zmianie (tani test „czy przebudować")
//  G.gfx.on(fn)     .. wywołanie po zmianie
// Zapis: localStorage mer_gfx_v1, oddzielnie od zapisu gry (mer_save_v1). ?gfx=low|medium|high|ultra wymusza preset bez zapisu.
export const KEY='mer_gfx_v1';
// uniform wspólny dla shaderów punktów: rozmiar w pikselach rośnie razem z rozdzielczością renderu (inaczej iskry w Niskiej byłyby większe)
export const PX={value:1};
export const FIELDS={
 scale:{l:'Rozdzielczość renderu',min:.5,max:1.5,step:.05,f:v=>Math.round(v*100)+'%'},
 msaa:{l:'Wygładzanie krawędzi',min:0,max:2,step:1,f:v=>['wył.','2×','4×'][v]},
 mat:{l:'Materiały',min:0,max:2,step:1,f:v=>['proste','relief','relief i niebo'][v]},
 shadows:{l:'Cienie na planetach',min:0,max:3,step:1,f:v=>['wył.','1024','1536','2560'][v]},
 veg:{l:'Gęstość roślinności',min:.2,max:1,step:.05,f:v=>Math.round(v*100)+'%'},
 far:{l:'Zasięg rysowania',min:.5,max:1.5,step:.05,f:v=>Math.round(v*100)+'%'},
 atmo:{l:'Atmosfera i smugi światła',min:0,max:3,step:1,f:v=>['prosta','niska','pełna','wysoka'][v]},
 fine:{l:'Cienie dalekie i kontaktowe',min:0,max:2,step:1,f:v=>['wył.','kontaktowe','kontaktowe i dalekie'][v]},
 aniso:{l:'Ostrość tekstur pod kątem',min:1,max:16,step:1,f:v=>v>1?Math.round(v)+'×':'zwykła'},
 ao:{l:'Cieniowanie zagłębień (AO)',min:0,max:3,step:1,f:v=>['wył.','niskie','pełne','wysokie'][v]},
 water:{l:'Woda i odbicia',min:0,max:2,step:1,f:v=>['prosta','pełna','z odbiciami'][v]},
 particles:{l:'Cząstki',min:.2,max:1,step:.05,f:v=>Math.round(v*100)+'%'},
 debris:{l:'Limit odłamków',min:.2,max:1,step:.05,f:v=>Math.round(v*100)+'%'},
 bloom:{l:'Poświata (bloom)',min:0,max:1.5,step:.05,f:v=>v?Math.round(v*100)+'%':'wył.'},
 motion:{l:'Efekty ruchu',min:0,max:1,step:.05,f:v=>v?Math.round(v*100)+'%':'wył.'},
 blur:{l:'Rozmycie ruchu',min:0,max:1,step:.05,f:v=>v?Math.round(v*100)+'%':'wył.'},
 grade:{l:'Barwy światów (gradacja)',min:0,max:1.5,step:.05,f:v=>v?Math.round(v*100)+'%':'wył.'}
};
export const PRESETS={
 low:{scale:.7,msaa:0,mat:0,shadows:1,fine:0,aniso:1,veg:.45,far:.6,atmo:0,ao:0,water:0,particles:.4,debris:.4,bloom:1,motion:1,blur:0,grade:1},
 medium:{scale:.85,msaa:1,mat:1,shadows:1,fine:0,aniso:1,veg:.75,far:.8,atmo:1,ao:1,water:1,particles:.7,debris:.7,bloom:1,motion:1,blur:.35,grade:1},
 high:{scale:1,msaa:2,mat:2,shadows:2,fine:0,aniso:1,veg:1,far:1,atmo:2,ao:2,water:1,particles:1,debris:1,bloom:1,motion:1,blur:.5,grade:1},
 ultra:{scale:1.25,msaa:2,mat:2,shadows:3,fine:2,aniso:16,veg:1,far:1.5,atmo:3,ao:3,water:2,particles:1,debris:1,bloom:1,motion:1,blur:.6,grade:1}
};
export const NAMES={low:'Niska',medium:'Średnia',high:'Wysoka',ultra:'Ultra',custom:'Własna'};
export const SHADOW=[0,1024,1536,2560],RAYS=[0,8,16,28],AO=[0,6,12,20],MSAA=[0,2,4],OCT=[3,4,5,5];
import {view,VIEWS} from './camera-view.js';import {controlsRow} from './controls.js';
import {RL,TD} from './relief.js';
import {SKY} from './skylight.js';
const snap=(k,v)=>{const f=FIELDS[k];v=Math.min(f.max,Math.max(f.min,+v));return +(Math.round((v-f.min)/f.step)*f.step+f.min).toFixed(3)};
const clean=o=>{const r={...PRESETS.high};for(const k in FIELDS)if(o&&Number.isFinite(o[k]))r[k]=snap(k,o[k]);return r};
const subs=[];let store={v:1,preset:'high',custom:null,vol:null},forced=false,acc=0;
export const gfx={ver:1,preset:'high',...PRESETS.high,on(fn){subs.push(fn);return fn},set,setPreset,peek,keep,panel,get vol(){return store.vol},rememberVol(v){store.vol={...v};persist()}};
// co n-ta cząstka zamiast losowania: nie zużywa Math.random, więc przebieg gry nie zależy od ustawień
export function keep(){if(gfx.particles>=1)return true;acc+=gfx.particles;if(acc<1)return false;acc-=1;return true}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(store))}catch(_){}}
function apply(vals,name){Object.assign(gfx,vals);gfx.preset=name;gfx.ver++;for(const f of subs)f(gfx)}
function setPreset(n,save=true){
 if(n==='custom')apply(clean(store.custom||gfx),n);else if(PRESETS[n])apply(PRESETS[n],n);else return false;
 if(save){store.preset=n;if(n==='custom')store.custom=pickVals();persist()}return true}
// zmiana bez zapisu i bez przejścia na „Własna” (laboratorium grafiki)
function peek(k,v){if(!FIELDS[k])return false;const o=pickVals();o[k]=snap(k,v);apply(o,gfx.preset);return true}
const pickVals=()=>{const o={};for(const k in FIELDS)o[k]=gfx[k];return o};
function set(k,v){if(!FIELDS[k])return false;const o=pickVals();o[k]=snap(k,v);apply(o,'custom');store.preset='custom';store.custom=o;persist();return true}
{const q=new URLSearchParams(location.search).get('gfx');
 try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&o.v===1)store={v:1,preset:NAMES[o.preset]?o.preset:'high',custom:o.custom?clean(o.custom):null,vol:o.vol&&typeof o.vol==='object'?o.vol:null}}catch(_){}
 forced=!!PRESETS[q];setPreset(forced?q:store.preset,false)}

{const f=()=>{RL.k.value=TD.value=+(gfx.mat>0);SKY.on=gfx.mat>1;SKY.apply()};gfx.on(f);f()}
// podpięcie do renderera i postprocessu (raz, z game.js)
export function bindGfx({renderer,composer,bloom,comic,neb}){
 const base=()=>Math.min(devicePixelRatio,1.5),bloomSize=bloom.setSize.bind(bloom);let ratio=0,oct=0,br=0;
 bloom.setSize=(w,h)=>{const k=gfx.scale<.8?.5:1;bloomSize(Math.max(2,Math.round(w*k)),Math.max(2,Math.round(h*k)))};
 function run(){
  const r=base()*gfx.scale;PX.value=gfx.scale;
  if(Math.abs(r-ratio)>1e-4||br!==(gfx.scale<.8)){if(ratio||Math.abs(r-renderer.getPixelRatio())>1e-4){renderer.setPixelRatio(r);composer.setPixelRatio(r)}ratio=r;br=gfx.scale<.8}
  bloom.enabled=gfx.bloom>0;bloom.strength=.65*gfx.bloom;
  if(oct!==OCT[gfx.atmo]){oct=OCT[gfx.atmo];neb.defines.OCT=oct;neb.needsUpdate=true}
  comic.uniforms.uPx.value=gfx.scale;
 }
 gfx.on(run);run();menu();return gfx
}
// przycisk „Grafika” w menu głównym: ten sam panel w okienku
function menu(){
 const b=document.getElementById('bG');if(!b)return;let box=null;
 const open=()=>{if(!box){box=document.createElement('div');box.id='gfxBox';box.style.cssText='position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:#05040fcc';
   const w=document.createElement('div');w.style.cssText='background:#1a1440;border:3px solid #000;border-radius:14px;box-shadow:0 0 0 3px #ffcf5a;padding:6px 22px 18px;width:min(440px,92vw);max-height:92vh;overflow:auto';
   const ok=document.createElement('button');ok.textContent='GOTOWE';ok.style.cssText='margin-top:14px;width:100%;padding:9px;font:900 14px system-ui;background:#ffcf5a;color:#17122e;border:2px solid #000;border-radius:8px;cursor:pointer';ok.onclick=()=>{box.style.display='none';b.focus()};
   w.append(panel(),ok);box.append(w);box.onclick=e=>{if(e.target===box)ok.onclick()};box.addEventListener('keydown',e=>{if(e.code==='Escape')ok.onclick();e.stopPropagation()});document.body.append(box)}
  box.style.display='flex';box.querySelector('[aria-pressed=true]')?.focus()};
 b.onclick=e=>{e.stopPropagation();open()};b.onkeydown=e=>{if(e.code==='Enter'||e.code==='Space'){e.preventDefault();e.stopPropagation();open()}}
}

// panel: przyciski presetów i (rozwijane) suwaki; ten sam w pauzie i w menu głównym
let css=false;
function panel(){
 if(!css){css=true;const s=document.createElement('style');s.textContent=`
 .gfx{font:600 13px/1.35 system-ui;color:#fff6dc;text-align:left;margin-top:14px;text-shadow:none;letter-spacing:0}
 .gfx h4{font:700 14px system-ui;color:#ffcf5a;margin:0 0 7px}
 .gfx .ps{display:flex;gap:5px}.gfx .ps button{flex:1;padding:7px 0;font:700 12px system-ui;border:1px solid #ffda8b77;background:#11132a;color:#ffe9bd;border-radius:6px;cursor:pointer}
 .gfx .ps button[aria-pressed=true]{background:#ffcf5a;color:#17122e;border-color:#ffcf5a}
 .gfx .ps button:focus-visible,.gfx summary:focus-visible{outline:2px solid #8fe6ff;outline-offset:2px}
 .gfx summary{cursor:pointer;margin:9px 0 4px;color:#cdbdff}
 .gfx label{display:grid;grid-template-columns:148px 1fr 68px;align-items:center;gap:8px;margin:4px 0;font-size:12px}
 .gfx label input{width:100%;accent-color:#ffc928}.gfx label b{text-align:right;color:#ffe9bd;font-weight:600}`;document.head.append(s)}
 const el=document.createElement('div');el.className='gfx';el.innerHTML='<h4>Grafika</h4><div class="ps" role="group" aria-label="Preset grafiki"></div><details><summary>Dostosuj</summary></details><h4 style="margin-top:12px">Kamera (0)</h4><div class="ps" role="group" aria-label="Ustawienie kamery"></div>';
 const ps=el.querySelector('.ps'),dt=el.querySelector('details'),bt={},rows={};
 {const cs=el.querySelectorAll('.ps')[1],cb={};for(const n in VIEWS){const b=cb[n]=document.createElement('button');b.type='button';b.textContent=VIEWS[n].l;b.dataset.kamera=n;b.onclick=()=>view.set(n);cs.append(b)}view.on(n=>{for(const k in cb)cb[k].setAttribute('aria-pressed',String(k===n))})}
 for(const n in NAMES){const b=document.createElement('button');b.type='button';b.textContent=NAMES[n];b.dataset.gfx=n;b.onclick=()=>{setPreset(n);if(n==='custom')dt.open=true};ps.append(b);bt[n]=b}
 for(const k in FIELDS){const f=FIELDS[k],r=document.createElement('label');r.innerHTML='<span>'+f.l+'</span><input type="range" min="'+f.min+'" max="'+f.max+'" step="'+f.step+'" data-gfx="'+k+'"><b></b>';const i=r.querySelector('input');
  // rozdzielczość i shadery przebudowujemy po puszczeniu suwaka, resztę na żywo
  const live=['scale','msaa','shadows','fine','aniso','atmo','ao','water'].includes(k)?'change':'input';
  i.addEventListener('input',()=>{r.lastChild.textContent=f.f(+i.value)});i.addEventListener(live,()=>set(k,+i.value));dt.append(r);rows[k]=[i,r.lastChild]}
 const sync=()=>{for(const n in bt)bt[n].setAttribute('aria-pressed',String(gfx.preset===n));for(const k in rows){rows[k][0].value=gfx[k];rows[k][1].textContent=FIELDS[k].f(gfx[k])}};
 gfx.on(sync);sync();el.append(controlsRow());return el
}
