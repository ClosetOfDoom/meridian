/* PAMIĘĆ ŚWIATA (CHRONICLE) – „Wszechświat pamięta wszystkie planety, które zniszczyłeś. Ty nie pamiętasz żadnej."
   Czysty JS: bez DOM, bez three, bez Math.random i Date. Ten sam ciąg wywołań daje ten sam stan (test w node).

   const mem = worldMemory({max:300, onRecord:e=>…})
   mem.tick(dt)                      zegar gry w sekundach (tylko czas grania, pauza = nie wołać; dt>1 s obcinane do 1 s); mem.time
   mem.record(kind, data)            -> wpis {n,k,t,id,f,c,t1,x} albo null (nieznany rodzaj / brak id / nieprawidłowe dane)
       kind: settlement_saved | settlement_destroyed | planet_destroyed | planet_created | convoy_saved |
             faction_attacked | boss_defeated | dialogue_choice | secret_found
       data: {id?, planet?, site?, faction?, inhabited?, t?, x?}
             id       – identyfikator; gdy brak, wyliczany: site ('NEMEA/0'), planet ('SARGA'), faction ('pirate')
             planet   – nazwa planety z gry (b.n: ZIELONA, LODOWA, PIASKOWA, NEMEA, SARGA, VELIN; stworzone: 'M<seed>')
             site     – klucz osady jak w dominion.js: b.n+'/'+s.id
             faction  – frakcja (patrz FACTIONS); gdy brak, wyliczana z planety/rodzaju
             inhabited– planet_destroyed: czy planeta miała osady (b.eco albo stworzona planeta w stadium osadniczym)
             t        – czas gry; domyślnie mem.time
             x        – drobne szczegóły (≤6 kluczy, tylko liczby/krótkie teksty/bool/wektor ≤4), np. {pos:[x,y,z],type:'ZIELONA'} dla planet_created;
                        dialogue_choice: x.w (-20..20) = wpływ wyboru na reputację frakcji data.faction (liczony raz na id)
       Powtórzenia: ten sam rodzaj + id w oknie MERGE[kind] sekund zwiększa licznik c i czas t1 zamiast nowego wpisu
       (np. seria ataków na konwój = jeden wpis). Odłamków, pojedynczych strzałów, zabójstw zwykłych statków nie zapisujemy.
   mem.has(kind, filter?)            filter: {id, planet, site, faction} (pola porównywane dokładnie) albo funkcja(wpis)
   mem.count(kind, filter?)          liczba zdarzeń (z licznikami c). Bez filtra albo z filtrem {id} lub {faction}
                                     liczy z sum zagregowanych, więc wynik nie maleje po przycięciu rejestru.
   mem.list(kind?, filter?, limit?)  kopie wpisów, od najstarszego; limit = ostatnie N
   mem.last(kind?, filter?)          ostatni pasujący wpis albo null
   mem.reputation(faction)           -100..100, liczona z sum zagregowanych (WEIGHTS); mem.reputations() – wszystkie
   mem.legend()                      {creator, breaker, title:'stwórca'|'niszczyciel'|'dwoisty'|'nieznany'} – jak pamiętają go ludy
   mem.mark(key) / mem.marked(key)   jednorazowe znaczniki (np. konsekwencja już odegrana), max 200
   mem.save()                        mały obiekt JSON {v,clock,seq,e,tot,m}
   mem.load(obj)                     -> {ok, migrated, reason}; null/undefined = pusta pamięć (stary zapis bez pola), uszkodzone pola są
                                     odrzucane pojedynczo, nieznana przyszła wersja = pusta pamięć i ok:false (gra ma wtedy nie nadpisywać)
   mem.reset()
   Pomocnicze czyste funkcje (eksport): diffDominion(prev,cur), diffEchoes(prev,cur), factionOfPlanet(name). */

export const MEMORY_VERSION = 1;
export const KINDS = ['settlement_saved','settlement_destroyed','planet_destroyed','planet_created','convoy_saved','faction_attacked','boss_defeated','dialogue_choice','secret_found'];
/* frakcje: trzy ludy Pogranicza (osady Dominion), Gildia Konwojów, piraci, Konstelacje, Pustka */
export const FACTIONS = ['nemea','sarga','velin','convoy','pirate','constellations','void'];
export const PEOPLES = ['nemea','sarga','velin'];
const PLANET_PEOPLE = {NEMEA:'nemea',SARGA:'sarga',VELIN:'velin'};
export function factionOfPlanet(name){return PLANET_PEOPLE[String(name||'').toUpperCase()]||null}
/* okno łączenia powtórzeń (s); 0 = nigdy nie łącz */
const MERGE = {settlement_saved:0,settlement_destroyed:30,planet_destroyed:0,planet_created:0,convoy_saved:0,faction_attacked:120,boss_defeated:0,dialogue_choice:1e9,secret_found:1e9};
/* rodzaje chronione przy przycinaniu (potrzebne dla konsekwencji: pozycje stworzonych planet, bossowie, tajemnice) */
const PINNED = new Set(['planet_created','boss_defeated','secret_found']);
/* wagi reputacji: self = frakcja zdarzenia, peoples = każdy z trzech ludów (wieści się rozchodzą), inne frakcje wprost */
const WEIGHTS = {
 settlement_saved:{self:12,peoples:2,constellations:1},
 settlement_destroyed:{self:-10},
 planet_destroyed:{self:-45,peoples:-8,pirate:3},          // tylko zamieszkane (faction = lud planety); niezamieszkane mają faction 'none'
 planet_created:{peoples:3,constellations:2},
 convoy_saved:{self:10,pirate:-6,peoples:1},
 faction_attacked:{self:-6},
 boss_defeated:{peoples:4,constellations:3,void:-10},
 dialogue_choice:{},
 secret_found:{}
};
const ID_RE = /^[\w:./#\- ]{1,48}$/;
const clean = v => typeof v === 'number' ? (Number.isFinite(v) ? Math.round(v*1000)/1000 : undefined)
 : typeof v === 'boolean' ? v
 : typeof v === 'string' ? v.slice(0,64)
 : Array.isArray(v) && v.length <= 4 && v.every(n=>typeof n==='number'&&Number.isFinite(n)) ? v.map(n=>Math.round(n*100)/100)
 : undefined;
function cleanX(x){
 if(!x||typeof x!=='object'||Array.isArray(x))return undefined;
 const o={};let n=0;
 for(const k of Object.keys(x).sort()){if(n>=6)break;if(!/^\w{1,16}$/.test(k))continue;const v=clean(x[k]);if(v!==undefined){o[k]=v;n++}}
 return n?o:undefined;
}

export function worldMemory(opts={}){
 const MAX = Math.max(20, opts.max|0 || 300), onRecord = typeof opts.onRecord==='function'?opts.onRecord:null;
 let clock=0, seq=0, entries=[], tot={}, marks={};
 const now = () => typeof opts.now==='function' ? +opts.now() || 0 : clock;

 function idOf(kind,d){
  if(d.id!=null)return String(d.id);
  if(d.site)return String(d.site);
  if(d.planet)return String(d.planet);
  if(d.faction)return String(d.faction);
  return null;
 }
 function factionOf(kind,d){
  if(d.faction&&FACTIONS.includes(d.faction))return d.faction;
  const pl=d.planet||(d.site?String(d.site).split('/')[0]:null);
  if(kind==='planet_destroyed')return d.inhabited?(factionOfPlanet(pl)||'settlers'):'none';
  if(kind==='convoy_saved')return 'convoy';
  if(kind==='boss_defeated')return 'void';
  return factionOfPlanet(pl)||'none';
 }
 function addTot(kind,id,f,c,w){
  const T=tot[kind]||(tot[kind]={n:0,id:{},f:{}});
  T.n+=c;T.f[f]=(T.f[f]||0)+c;
  if(w&&FACTIONS.includes(f)){T.w=T.w||{};T.w[f]=(T.w[f]||0)+w}
  // liczba różnych id ograniczona (identyfikatory w grze są skończone, ale zapis ma być mały)
  if(T.id[id]!==undefined||Object.keys(T.id).length<200)T.id[id]=(T.id[id]||0)+c;
 }
 function trim(){
  while(entries.length>MAX){
   let i=entries.findIndex(e=>!PINNED.has(e.k));
   if(i<0)i=0;
   entries.splice(i,1);
  }
 }
 function record(kind,data={}){
  if(!KINDS.includes(kind)||!data||typeof data!=='object')return null;
  const id=idOf(kind,data);
  if(!id||!ID_RE.test(id))return null;
  const t=Number.isFinite(data.t)?data.t:now(),f=factionOf(kind,data),x=cleanX(data.x);
  const w=MERGE[kind];
  if(w>0){
   for(let i=entries.length-1;i>=0;i--){
    const e=entries[i];
    if(e.k===kind&&e.id===id){
     if(t-e.t1<=w){e.c++;e.t1=t;if(x)e.x=x;addTot(kind,id,e.f,1);onRecord?.(copy(e),true);return copy(e)}
     break;
    }
   }
  }
  const e={n:++seq,k:kind,t,id,f,c:1,t1:t};
  if(data.planet)e.p=String(data.planet).slice(0,24);
  if(data.site)e.s=String(data.site).slice(0,32);
  if(kind==='planet_destroyed')e.h=data.inhabited?1:0;
  if(x)e.x=x;
  entries.push(e);addTot(kind,id,f,1,wOf(kind,x));trim();
  onRecord?.(copy(e),false);
  return copy(e);
 }
 /* waga wyboru w dialogu (x.w, -20..20) liczy się raz, przy pierwszym wpisie danego id */
 const wOf=(kind,x)=>kind==='dialogue_choice'&&Number.isFinite(x?.w)?Math.max(-20,Math.min(20,Math.round(x.w))):0;
 const copy=e=>{const o={...e};if(e.x)o.x={...e.x};else delete o.x;return o};
 function match(e,kind,filter){
  if(kind&&e.k!==kind)return false;
  if(!filter)return true;
  if(typeof filter==='function')return !!filter(copy(e));
  for(const k of ['id','faction','planet','site']){
   if(filter[k]===undefined)continue;
   const v=k==='faction'?e.f:k==='planet'?e.p:k==='site'?e.s:e.id;
   if(v!==filter[k])return false;
  }
  return true;
 }
 function count(kind,filter){
  const T=kind?tot[kind]:null;
  if(kind&&(!filter||(typeof filter==='object'&&Object.keys(filter).every(k=>k==='id'||k==='faction')&&Object.keys(filter).length===1))){
   if(!T)return 0;
   if(!filter)return T.n;
   if(filter.id!==undefined&&T.id[filter.id]!==undefined)return T.id[filter.id];
   if(filter.faction!==undefined)return T.f[filter.faction]||0;
  }
  let n=0;for(const e of entries)if(match(e,kind,filter))n+=e.c;return n;
 }
 function list(kind,filter,limit){
  const out=entries.filter(e=>match(e,kind,filter)).map(copy);
  return limit>0?out.slice(-limit):out;
 }
 function last(kind,filter){for(let i=entries.length-1;i>=0;i--)if(match(entries[i],kind,filter))return copy(entries[i]);return null}
 function reputations(){
  const r=Object.fromEntries(FACTIONS.map(f=>[f,0]));
  for(const kind of Object.keys(tot)){
   const W=WEIGHTS[kind]||{},T=tot[kind];
   for(const [f,c] of Object.entries(T.f)){
    if(kind==='planet_destroyed'&&f==='none')continue; // pusta planeta nikogo nie obchodzi
    if(W.self&&r[f]!==undefined)r[f]+=W.self*c;
    if(W.peoples)for(const p of PEOPLES)if(!(W.self&&p===f))r[p]+=W.peoples*c;
    for(const g of FACTIONS)if(W[g])r[g]+=W[g]*c;
   }
   if(T.w)for(const [f,w] of Object.entries(T.w))if(r[f]!==undefined)r[f]+=w;
  }
  for(const f of FACTIONS)r[f]=Math.max(-100,Math.min(100,r[f]));
  return r;
 }
 function legend(){
  const pd=tot.planet_destroyed,inh=pd?PEOPLES.reduce((s,p)=>s+(pd.f[p]||0),0)+(pd.f.settlers||0):0;
  const creator=(tot.planet_created?.n||0)*2+(tot.settlement_saved?.n||0)+(tot.convoy_saved?.n||0);
  const breaker=inh*4+(tot.settlement_destroyed?.n||0);
  const title=!creator&&!breaker?'nieznany':creator>=breaker*2?'stwórca':breaker>=creator*2?'niszczyciel':'dwoisty';
  return {creator,breaker,inhabitedDestroyed:inh,title};
 }
 function mark(key){key=String(key).slice(0,48);if(marks[key])return false;if(Object.keys(marks).length>=200)return false;marks[key]=clock||1;return true}
 function save(){
  return {v:MEMORY_VERSION,clock:Math.round(clock*100)/100,seq,
   e:entries.map(e=>{const o={n:e.n,k:e.k,t:Math.round(e.t*100)/100,id:e.id,f:e.f};if(e.c>1){o.c=e.c;o.t1=Math.round(e.t1*100)/100}if(e.p)o.p=e.p;if(e.s)o.s=e.s;if(e.h!==undefined)o.h=e.h;if(e.x)o.x=e.x;return o}),
   tot:JSON.parse(JSON.stringify(tot)),m:{...marks}};
 }
 function reset(){clock=0;seq=0;entries=[];tot={};marks={}}
 /* MIGRACJE rejestru. v0 = goła tablica wpisów {kind,id,t,...} (format roboczy sprzed wersjonowania). */
 const MIGRATE={0:o=>({v:1,clock:0,seq:0,e:(Array.isArray(o)?o:[]).map((w,i)=>w&&({n:i+1,k:w.kind||w.k,t:w.t,id:w.id,f:w.f||w.faction})).filter(Boolean),tot:null,m:{}})};
 function load(obj){
  reset();
  if(obj==null)return {ok:true,migrated:false,reason:'empty'};
  let o=obj,migrated=false;
  if(Array.isArray(o))o={v:0,data:o};
  if(typeof o!=='object'||!Number.isInteger(o.v))return {ok:false,migrated:false,reason:'corrupt'};
  if(o.v>MEMORY_VERSION)return {ok:false,migrated:false,reason:'future'};
  while(o.v<MEMORY_VERSION){const f=MIGRATE[o.v];if(!f)return {ok:false,migrated,reason:'no-migration'};o=f(o.v===0?o.data:o);migrated=true}
  clock=Number.isFinite(o.clock)&&o.clock>=0?o.clock:0;
  const raw=Array.isArray(o.e)?o.e:[];let bad=0;
  for(const w of raw){
   if(!w||!KINDS.includes(w.k)||typeof w.id!=='string'||!ID_RE.test(w.id)||!Number.isFinite(w.t)){bad++;continue}
   const e={n:Number.isInteger(w.n)&&w.n>0?w.n:0,k:w.k,t:w.t,id:w.id,f:FACTIONS.includes(w.f)||w.f==='none'||w.f==='settlers'?w.f:'none',c:Number.isInteger(w.c)&&w.c>0?Math.min(w.c,1e6):1,t1:Number.isFinite(w.t1)?w.t1:w.t};
   if(typeof w.p==='string')e.p=w.p.slice(0,24);
   if(typeof w.s==='string')e.s=w.s.slice(0,32);
   if(w.h===0||w.h===1)e.h=w.h;
   const x=cleanX(w.x);if(x)e.x=x;
   entries.push(e);
  }
  entries.sort((a,b)=>a.n-b.n||a.t-b.t);
  let n=0;for(const e of entries){if(e.n<=n)e.n=n+1;n=e.n}
  seq=Math.max(n,Number.isInteger(o.seq)?o.seq:0);
  trim();
  /* sumy: zaufane tylko, gdy są spójne (każda suma ≥ suma wpisów danego rodzaju); inaczej przeliczane z wpisów */
  const fromEntries={};for(const e of entries){const T=fromEntries[e.k]||(fromEntries[e.k]={n:0,id:{},f:{}});T.n+=e.c;T.f[e.f]=(T.f[e.f]||0)+e.c;T.id[e.id]=(T.id[e.id]||0)+e.c;const w=wOf(e.k,e.x);if(w&&FACTIONS.includes(e.f)){T.w=T.w||{};T.w[e.f]=(T.w[e.f]||0)+w}}
  const ok=o.tot&&typeof o.tot==='object'&&KINDS.every(k=>{const T=o.tot[k],E=fromEntries[k];if(T===undefined)return !E;
   return T&&Number.isInteger(T.n)&&T.n>=0&&T.id&&T.f&&typeof T.id==='object'&&typeof T.f==='object'&&(!E||T.n>=E.n)&&Object.values(T.f).every(v=>Number.isInteger(v)&&v>=0)&&Object.values(T.id).every(v=>Number.isInteger(v)&&v>=0)&&(T.w===undefined||T.w&&typeof T.w==='object'&&Object.entries(T.w).every(([f,v])=>FACTIONS.includes(f)&&Number.isInteger(v)&&Math.abs(v)<=1e6))})
   &&Object.keys(o.tot).every(k=>KINDS.includes(k));
  tot=ok?JSON.parse(JSON.stringify(o.tot)):fromEntries;
  if(o.m&&typeof o.m==='object')for(const [k,v] of Object.entries(o.m))if(Object.keys(marks).length<200&&typeof k==='string'&&k.length<=48&&Number.isFinite(v))marks[k]=v;
  return {ok:true,migrated,reason:bad?'dropped:'+bad:(ok||!entries.length?'':'totals-rebuilt')};
 }
 return {
  record,has:(k,f)=>count(k,f)>0,count,list,last,reputation:f=>reputations()[f]??0,reputations,legend,
  mark,marked:k=>!!marks[String(k).slice(0,48)],save,load,reset,
  tick(dt){if(Number.isFinite(dt)&&dt>0)clock+=Math.min(dt,1)},
  get time(){return now()},get size(){return entries.length},get max(){return MAX}
 };
}

/* ——— Obserwatory stanu (czyste): integrator podaje migawki z F.dominion.save() i F.echoes.save(), bez zmian w tych modułach ——— */
/* dominion: {v:1,sites:{'NEMEA/0':{safe,occupied,…}}} -> zdarzenia pamięci */
export function diffDominion(prev,cur){
 const out=[],A=prev?.sites||{},B=cur?.sites||{};
 for(const key of Object.keys(B).sort()){
  const a=A[key]||{},b=B[key]||{},planet=key.split('/')[0];
  if(b.safe&&!a.safe)out.push({kind:'settlement_saved',data:{site:key,planet}});
  else if(b.occupied&&!a.occupied&&!b.safe)out.push({kind:'settlement_destroyed',data:{site:key,planet,x:{cause:'occupied'}}});
 }
 return out;
}
/* echoes: tablica 9 rekordów czasu (0 = nieodzyskane). Pierwsze odzyskanie Echa = fragment pamięci Meridiana. */
export function diffEchoes(prev,cur){
 const out=[];
 for(let i=0;i<9;i++)if(!(prev?.[i]>0)&&cur?.[i]>0)out.push({kind:'secret_found',data:{id:'echo:'+i,x:{echo:i,time:cur[i]}}});
 return out;
}
