/* KONSEKWENCJE (CHRONICLE) – trzy grywalne skutki zapisane w pamięci świata (motion/memory.js).
   Czyste funkcje decyzyjne + dane dialogów (format DLG z dialogues.js). Bez DOM, three i losowości: wynik zależy tylko od pamięci.

   1. UCHODŹCY    refugees(mem)            -> null | {key, entry, planet, people, to, speaker, dlg, calls}
                  po zniszczeniu ZAMIESZKANEJ planety (planet_destroyed z inhabited) pojawia się konwój ocalałych;
                  jeden ocalały rozpoznaje gracza. Po wykonaniu calls integrator woła mem.mark(key).
                  refugeeArrived(r)        -> {kind,data} do mem.record, gdy konwój dotrze (gracz go odprowadził)
   2. WDZIĘCZNOŚĆ gratitude(mem, siteKey) -> {mood, rep, greeting, dlg, services, note}
                  nastawienie osady (Dominion) wynikające z pamięci: inne dialogi, ceny usług (naprawa/zapas światła jak u Jeźdźca,
                  te same efekty), dostępność usług. Globalny balans walki bez zmian.
   3. DZIEDZICTWO legacy(mem)              -> [{id, pos, type, age, stage, name, inhabited}]
                  stworzona planeta po czasie gry rozwija życie (240 s), osadników (720 s), kolonię (1500 s).
                  legacyStep(planet, applied) -> {stage, props, msg} – co dobudować przy przejściu applied -> planet.stage
                  legacyRestore(mem)       -> [{id,pos,type,stage}] planety do odtworzenia po wczytaniu (gra nie zapisuje stworzonych planet)
                  legacyDestroyedKind(mem,id) -> {inhabited, faction} – do zapisu planet_destroyed stworzonej planety

   „calls" to opisy wywołań gry ({fn, args, note}); dokładne funkcje i brakujące API: docs/INTEGRATION-CHRONICLE.md. */

import {PEOPLES,factionOfPlanet} from './memory.js';

export const PEOPLE_NAMES = {nemea:'Przystań Korzeni',sarga:'Studnie Ochry',velin:'Port Mgieł'};
const PLANET_OF = {nemea:'NEMEA',sarga:'SARGA',velin:'VELIN'};
/* deterministyczny skrót tekstu (FNV-1a 32 bit) */
export function hash(s){let h=0x811c9dc5;for(const ch of String(s)){h^=ch.codePointAt(0);h=Math.imul(h,0x01000193)>>>0}return h>>>0}
const pickOf=(arr,seed)=>arr[seed%arr.length];

/* ————————————————— 1. UCHODŹCY ————————————————— */
export const REFUGEE_DELAY = 20, REFUGEE_WINDOW = 900;
const SURVIVORS = ['Ilka','Toma','Brannoc','Sewa','Orest','Mirela','Jasza','Kalin'];
export function refugees(mem){
 const now=mem.time;
 const list=mem.list('planet_destroyed',e=>e.h===1);
 for(let i=list.length-1;i>=0;i--){
  const e=list[i],key='ref:'+e.n,age=now-e.t;
  if(mem.marked(key))continue;
  if(age<REFUGEE_DELAY||age>REFUGEE_WINDOW)continue;
  const people=e.f,planet=e.p||e.id;
  /* dokąd: lud o najwyższej reputacji, który nie jest ludem zniszczonej planety (deterministycznie: remis wg kolejności PEOPLES) */
  const rep=mem.reputations();
  const to=PEOPLES.filter(p=>p!==people).sort((a,b)=>rep[b]-rep[a]||PEOPLES.indexOf(a)-PEOPLES.indexOf(b))[0];
  const seed=hash(planet+'#'+e.n),name=pickOf(SURVIVORS,seed);
  const speaker={id:'chronicle_refugee',name,title:'Ocalały · '+(PEOPLE_NAMES[people]||planet)};
  return {key,entry:e,planet,people,to:PLANET_OF[to],speaker,dlg:refugeeDialog(mem,e,name),
   calls:[
    {fn:'F.eco.spawnRefugees',args:{from:planet,to:PLANET_OF[to],units:3,tag:key},note:'BRAK W GRZE: minimalna funkcja do dodania w motion/ecology.js (patrz INTEGRATION-CHRONICLE.md §5.1)'},
    {fn:'G.msg',args:['OCALENI Z '+planet,'Konwój uchodźców kieruje się na '+PLANET_OF[to]]},
    {fn:'story.dialog',args:{who:'chronicle_refugee',when:'gracz < 600 j. od transportowca konwoju (T)'}}
   ]};
 }
 return null;
}
function refugeeDialog(mem,e,name){
 const planet=e.p||e.id,people=e.f;
 const savedHere=mem.has('settlement_saved',x=>x.p===planet);
 const lg=mem.legend(),again=mem.count('planet_destroyed',{id:e.id})>1;
 const open=savedHere
  ?'To ty. Broniłeś nas przed bestiami. Wiwatowaliśmy. Potem wróciłeś z ostrzem.'
  :again?'Znowu ty. Planeta odrosła, my odbudowaliśmy domy. Myśleliśmy, że tym razem przelecisz obok.'
  :lg.title==='stwórca'?'Mówią, że tworzysz światy. Nasz był gotowy. Nie musiałeś go poprawiać.'
  :'Złote ostrze, biała maska. Nie odwracaj się. Chcę, żebyś zapamiętał moją twarz. Wiem, że nie zapamiętasz.';
 return {greet:name+': '+open,barks:['Nie podlatuj tak blisko.','Dzieci pytają, czy to ty.','Wieziemy, co zostało.'],tree:{
  start:{t:open,o:[['Nie pamiętam tego.','nie',0],['Przepraszam.','przep',0],['Odprowadzę was.','__cons:refugee_escort',0]]},
  nie:{t:'Wiem. Ty nigdy nie pamiętasz. My pamiętamy za ciebie. Każdą dolinę, każde imię.',o:[['Odprowadzę was.','__cons:refugee_escort',0],['Lećcie.',null,0]]},
  przep:{t:'Przeprosiny nie odbudują '+planet+'. Ale piraci nie wiedzą, że nic nie mamy. Jeśli chcesz coś zrobić, leć z nami.',o:[['Polecę.','__cons:refugee_escort',0],['Nie mogę.',null,0]]}
 }};
}
export function refugeeArrived(r){
 return {kind:'convoy_saved',data:{id:r.key,faction:'convoy',x:{refugees:1,from:r.planet}}};
}

/* ————————————————— 2. WDZIĘCZNOŚĆ ————————————————— */
/* ceny bazowe = sklep Jeźdźca (free.js SHOP: naprawa 60, zapas światła 80); efekty identyczne */
export const BASE_SERVICES = [{id:'repair',label:'Naprawa pancerza (pełne HP)',cost:60},{id:'light',label:'Zapas światła (Duch Słońca, 40 s)',cost:80}];
const PRICE = {grateful:.66,friendly:.85,neutral:1,wary:1.25};
export function gratitude(mem,siteKey){
 const key=String(siteKey||''),planet=key.split('/')[0],people=factionOfPlanet(planet);
 const rep=people?mem.reputation(people):0;
 const savedHere=mem.has('settlement_saved',{id:key}),lostHere=mem.has('settlement_destroyed',{id:key});
 const razedHome=people?mem.count('planet_destroyed',{faction:people}):0;
 const ember=mem.last('dialogue_choice',{id:'act1.ember'})?.x?.choice;
 let mood;
 if(razedHome>0&&!savedHere||rep<=-40)mood='hostile';
 else if(rep<-10)mood='wary';
 else if(savedHere)mood='grateful';
 else if(rep>=10)mood='friendly';
 else mood='neutral';
 const k=PRICE[mood];
 const services=k?BASE_SERVICES.map(s=>({...s,cost:Math.round(s.cost*k/5)*5})):[];
 const name=PEOPLE_NAMES[people]||planet;
 const G={
  grateful:'Wróciłeś. Dzieci rysują cię na murach, maska wychodzi im krzywo. Bierz, co trzeba. Dla ciebie taniej.',
  friendly:'Słyszeliśmy, co zrobiłeś dla naszych sąsiadów. Siadaj. Mamy, czym się podzielić.',
  neutral:'Strażnik '+name+'. Handlujemy uczciwie z każdym, kto nie pali nam pól.',
  wary:'Znamy twoje imię. Nie wszyscy tutaj chcą je słyszeć. Płać i leć.',
  hostile:razedHome?'Nasi bracia mieszkali na świecie, który przeciąłeś. Tu nic dla ciebie nie ma.':'Odejdź. Nie sprzedajemy nic komuś, kto przynosi noc.'
 }[mood];
 const extra=people==='sarga'&&ember==='give'?'Żar od Wesny grzeje nam studnie. Pamiętamy, kto go puścił.'
  :people==='sarga'&&ember==='take'?'Wesna przywiozła tylko wieści. Wiemy, gdzie jest nasz żar.'
  :lostHere?'Bestie zajęły nas raz. Nie przyleciałeś wtedy.':null;
 const opts=services.map((s,i)=>[s.label+' — '+s.cost,'__cons:buy:'+s.id,0]);
 opts.push(['Bywaj.',null,0]);
 const tree={start:{t:extra?G+' '+extra:G,o:opts.slice(0,3)}};
 return {site:key,planet,people,mood,rep,greeting:G,note:extra,services,heal:mood!=='hostile',dlg:{greet:G,barks:[],tree}};
}

/* ————————————————— 3. DZIEDZICTWO ————————————————— */
export const LEGACY_STAGES = [0,240,720,1500];   // s czasu gry od planet_created: nagi świat, życie, osadnicy, kolonia
const COLONY = ['Nowy Świt','Drugi Brzeg','Zmierzchowo','Ciche Pole','Iskra','Popielnik','Ostatnia Przystań'];
export function legacy(mem){
 const now=mem.time,out=[];
 for(const e of mem.list('planet_created')){
  if(mem.has('planet_destroyed',{id:e.id}))continue;
  const age=Math.max(0,now-e.t);let stage=0;
  for(let s=1;s<LEGACY_STAGES.length;s++)if(age>=LEGACY_STAGES[s])stage=s;
  out.push({id:e.id,pos:e.x?.pos||null,type:e.x?.type||'ZIELONA',age,stage,name:stage>=3?pickOf(COLONY,hash(e.id)):null,inhabited:stage>=2});
 }
 return out;
}
/* kierunki rekwizytów na sferze (jednostkowe), deterministyczne z id */
function dirs(id,n,salt){
 const out=[];let h=hash(id+'/'+salt);
 for(let i=0;i<n;i++){
  h=Math.imul(h^(h>>>15),0x2c1b3c6d)>>>0;const u=(h&0xffff)/0x10000*2-1;
  h=Math.imul(h^(h>>>12),0x297a2d39)>>>0;const a=(h&0xffff)/0x10000*Math.PI*2;
  const r=Math.sqrt(1-u*u);out.push([+(r*Math.cos(a)).toFixed(4),+u.toFixed(4),+(r*Math.sin(a)).toFixed(4)]);
 }
 return out;
}
export function legacyStep(p,applied=0){
 const props=[],msgs=[];
 for(let s=applied+1;s<=p.stage;s++){
  if(s===1){for(const d of dirs(p.id,10,'life'))props.push({kind:d[1]>.35?'mushroom':'tree',dir:d});msgs.push(['OZNAKI ŻYCIA','Na twoim świecie zieleni się pierwsza dolina'])}
  if(s===2){const c=dirs(p.id,1,'camp')[0];props.push({kind:'pillar',dir:c},...dirs(p.id+'@'+c.join(),4,'huts').map(d=>({kind:'boulder',dir:near(c,d)})));msgs.push(['PIERWSI OSADNICY','Ktoś rozpalił ogień na planecie, którą stworzyłeś'])}
  if(s===3){const c=dirs(p.id,1,'camp')[0];props.push(...dirs(p.id,3,'spire').map(d=>({kind:'crystal',dir:near(c,d)})));msgs.push(['KOLONIA '+(p.name||'').toUpperCase(),'Osadnicy nazwali świat. Mówią o tobie: Stwórca'])}
 }
 return {stage:p.stage,props,msg:msgs.length?msgs[msgs.length-1]:null};
}
/* punkt blisko środka osady (rozrzut ok. 4°) */
function near(c,d){const k=.07,v=[c[0]+d[0]*k,c[1]+d[1]*k,c[2]+d[2]*k],L=Math.hypot(...v)||1;return v.map(x=>+(x/L).toFixed(4))}
export function legacyRestore(mem){
 return legacy(mem).filter(p=>Array.isArray(p.pos)&&p.pos.length===3).map(({id,pos,type,stage})=>({id,pos,type,stage}));
}
export function legacyDestroyedKind(mem,id){
 const p=legacy(mem).find(x=>x.id===id);
 return {inhabited:!!p?.inhabited,faction:p?.inhabited?'settlers':'none'};
}
