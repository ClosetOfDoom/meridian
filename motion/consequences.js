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
    {fn:'G.msg',args:['OCALENI · '+planet,'Konwój uchodźców, kurs: '+PLANET_OF[to]]},
    {fn:'story.dialog',args:{who:'chronicle_refugee',when:'gracz < 600 j. od transportowca konwoju (T)'}}
   ]};
 }
 return null;
}
/* ocaleni czytają spis i liczą rzeczy; żal idzie w szczegół, nie w wielkie słowa */
const CARRY={nemea:'worek nasion, dwie kozy i garnki po babci',sarga:'liczydło od studni i pół wiadra wody',velin:'szkło z latarni, owinięte w koce'};
const LIST={nemea:'Wera z młyna. Obaj Tomalowie. Stary Henio, który nie chciał wsiąść bez psa.',sarga:'Dorota od pomp. Trzej bracia Suchy. Nauczycielka z piątą klasą.',velin:'Latarnik Ignac. Załoga kutra „Mewa”. Pani z piekarni, tej na rogu.'};
function refugeeDialog(mem,e,name){
 const planet=e.p||e.id,people=e.f;
 const savedHere=mem.has('settlement_saved',x=>x.p===planet);
 const lg=mem.legend(),again=mem.count('planet_destroyed',{id:e.id})>1;
 const open=savedHere
  ?'To ty. Broniłeś nas przed bestiami, matka nosiła ci wtedy zupę. Potem wróciłeś z ostrzem. Zupa stała na kuchni.'
  :again?'Znowu ty. Planeta odrosła, postawiliśmy domy w tych samych miejscach. Myśleliśmy, że tym razem przelecisz obok.'
  :lg.title==='stwórca'?'Mówią, że robisz światy. Nasz był już zrobiony. Nie trzeba było poprawiać.'
  :'Złote ostrze, biała maska. Nie odwracaj się. Mam tu spis, kto był w domu, a kto w polu. Chcę ci go przeczytać.';
 return {greet:name+': '+open,barks:['Nie podlatuj tak blisko.','Dzieci pytają, czy to ty.','Wieziemy, co zostało.'],tree:{
  start:{t:open,o:[['Nie pamiętam tego.','nie',0],['Czytaj. Słucham.','przep',0],['Odprowadzę was.','__cons:refugee_escort',0]]},
  nie:{t:'Wiem. U nas pamięć działa aż za dobrze. Wieziemy '+(CARRY[people]||'narzędzia i jeden piec')+'. Tyle zostało z planety '+planet+'. Zapamiętaj chociaż to.',o:[['Odprowadzę was.','__cons:refugee_escort',0],['Lećcie.',null,0]]},
  przep:{t:(LIST[people]||'Marta od pieca. Jej syn. Geometra, który dopiero przyjechał.')+' Dalej jest jeszcze czterysta imion, a piraci nie poczekają, aż skończę.',o:[['Polecę z wami.','__cons:refugee_escort',0],['Nie mogę.',null,0]]}
 }};
}
export function refugeeArrived(r){
 return {kind:'convoy_saved',data:{id:r.key,faction:'convoy',x:{refugees:1,from:r.planet,...(r.to?{to:r.to}:{})}}};
}

/* ————————————————— 2. WDZIĘCZNOŚĆ ————————————————— */
/* ceny bazowe = sklep Jeźdźca (free.js SHOP: naprawa 60, zapas światła 80); efekty identyczne */
export const BASE_SERVICES = [{id:'repair',label:'Naprawa pancerza (pełne HP)',cost:60},{id:'light',label:'Zapas światła (Duch Słońca, 40 s)',cost:80}];
/* strażnicy osad: jedno imię na osadę, jeden zawodowy sposób patrzenia na lud (ogrodnicy, ludzie liczący wodę, wachta portowa) */
export const WARDENS = {nemea:['Bogna','Lubek','Halina','Drogosz','Wit','Marzena'],sarga:['Jarema','Sulima','Dobek','Wacława','Orsza','Kaja'],velin:['Ludmiła','Hubert','Neta','Borys','Cyryl','Tekla']};
const GREET = {
 nemea:{kin:'Moja siostra miała tam sad.',
  grateful:'Wróciłeś. Posadziliśmy coś tam, gdzie biłeś bestie. Rośnie krzywo, ale rośnie. Bierz, co trzeba, dla ciebie taniej.',
  friendly:'Sąsiedzi mówią, że pomagasz i nie depczesz grządek. Rzadkie połączenie. Siadaj.',
  neutral:'Handlujemy z każdym, kto zamyka za sobą furtkę.',
  wary:'Znamy twoje imię. Ścieżką proszę, nie przez pole. Płać i leć.'},
 sarga:{kin:'Liczyliśmy im wodę na trzy lata naprzód.',
  grateful:'Dla ciebie kubek pełny, nie w trzech czwartych. Tak się u nas mówi „dziękuję”. Z cen też schodzę.',
  friendly:'Trzy wiadra dziennie na dom, a i tak ci naleję. Sąsiedzi dobrze o tobie liczą.',
  neutral:'Woda za materię, materia za wodę. Obietnic nie przyjmujemy, parują.',
  wary:'Wiadra policzone, zanim wylądowałeś. Policzę też po. Płać i leć.'},
 velin:{kin:'Ich statki mam dalej wpisane jako spóźnione.',
  grateful:'Latarnia świeciła całą noc, bo było komu ją zapalić. Cumuj za darmo, resztę sprzedam taniej.',
  friendly:'W dzienniku portu masz przy imieniu plus. Niewielu kapitanów ma.',
  neutral:'Port Mgieł. Cumowanie po lewej, opłata z góry, historie po służbie.',
  wary:'Wpisuję: biała maska, godzina, cel wizyty nieznany. Płać i leć.'}
};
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
 const warden=(WARDENS[people]||WARDENS.nemea)[(+key.split('/')[1]||0)%6];
 const T=GREET[people]||GREET.nemea;
 const G=mood==='hostile'?(razedHome?'Nasi mieszkali na świecie, który przeciąłeś. '+T.kin+' Tu nic dla ciebie nie ma.':'Odejdź. Nie sprzedajemy nic komuś, kto przynosi noc.'):T[mood];
 const place=mem.last('dialogue_choice',{id:'act1.ember_place'})?.x?.place,saga=id=>mem.last('dialogue_choice',{id:'saga.'+id})?.x||{};
 const camp=mem.last('convoy_saved',e=>e.x?.refugees===1&&e.x?.to===planet);
 const extra=people==='sarga'&&(ember==='give'||ember==='split')?(place==='tower'?'Żar od Wesny świeci na wieży. Wczoraj trafił po nim do nas zagubiony tragarz.':ember==='split'?'Żar od Wesny przyjechał w połówce. Do wiosny starczy.':'Żar od Wesny grzeje nam studnie. Dzieci myją się bez krzyku.')
  :people==='sarga'&&ember==='take'?'Wesna przywiozła zaliczkę zamiast ognia. Wiemy, gdzie jest nasz żar.'
  :camp&&mood!=='hostile'?'Ci z namiotów są od niedawna. Ziemię dostali, o tobie nie chcą rozmawiać.'
  :saga('arka').to===planet&&mood!=='hostile'?'Śpiochy z arki pytają, który mamy rok. Nikt nie umie im odpowiedzieć.'
  :people==='velin'&&saga('posag').out==='announce'&&mood!=='hostile'?'Odda dostała katedrę. Codziennie odprawiam łódź pielgrzymów pod ten twój pomnik.'
  :lostHere?'Bestie zajęły nas raz. Nie przyleciałeś wtedy.':null;
 const opts=services.map((s,i)=>[s.label+' — '+s.cost,'__cons:buy:'+s.id,0]);
 opts.push(['Bywaj.',null,0]);
 const tree={start:{t:extra?G+' '+extra:G,o:opts.slice(0,3)}};
 return {site:key,planet,people,mood,rep,greeting:G,note:extra,warden,services,heal:mood!=='hostile',dlg:{greet:G,barks:[],tree}};
}

/* ————————————————— 3. DZIEDZICTWO ————————————————— */
export const LEGACY_STAGES = [0,240,720,1500];   // s czasu gry od planet_created: nagi świat, życie, osadnicy, kolonia
export const COLONY = ['Nowy Świt','Drugi Brzeg','Zmierzchowo','Ciche Pole','Iskra','Popielnik','Ostatnia Przystań'];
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
  if(s===3){const c=dirs(p.id,1,'camp')[0];props.push(...dirs(p.id,3,'spire').map(d=>({kind:'crystal',dir:near(c,d)})));msgs.push(['KOLONIA '+(p.name||'').toUpperCase(),'Stoi młyn, studnia i szkoła bez dachu · leć i [T] porozmawiaj'])}
 }
 return {stage:p.stage,props,msg:msgs.length?msgs[msgs.length-1]:null};
}
/* środek osady na stworzonym świecie (też motion/saga.js) */
export const campOf=id=>dirs(id,1,'camp')[0];
/* punkt blisko środka osady (rozrzut ok. 4°) */
function near(c,d){const k=.07,v=[c[0]+d[0]*k,c[1]+d[1]*k,c[2]+d[2]*k],L=Math.hypot(...v)||1;return v.map(x=>+(x/L).toFixed(4))}
export function legacyRestore(mem){
 return legacy(mem).filter(p=>Array.isArray(p.pos)&&p.pos.length===3).map(({id,pos,type,stage})=>({id,pos,type,stage}));
}
export function legacyDestroyedKind(mem,id){
 const p=legacy(mem).find(x=>x.id===id);
 return {inhabited:!!p?.inhabited,faction:p?.inhabited?'settlers':'none'};
}
