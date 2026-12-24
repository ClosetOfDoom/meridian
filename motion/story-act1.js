/* AKT I · „OSTATNIA TRANSMISJA" – grywalny fragment (15–25 min) jako maszyna stanów. Czysty JS (bez DOM i three), deterministyczny.

   const story = storyAct1({query})
     query (opcjonalne, odczyt stanu gry przez integratora):
       echoDone(i)  -> bool   Echo i już odzyskane (F.echoes.save()[i]>0)
       ecoReady()   -> bool   ekosystem konwojów zbudowany (F.eco.built)
       pickConvoy() -> int    indeks konwoju dla rajdu (najbliższy nieścigany), -1 gdy brak
   story.onEvent(name, data) -> Command[]     zdarzenia gry:
       'talk'            {who}            gracz nacisnął T przy postaci (who = id z DLG: 'orion', …); wołać TYLKO gdy story.wantsTalk(who)
       'dialogue_choice' {who, choice}    gracz wybrał opcję z następnikiem '__story:<choice>'
       'echo_found'      {i}              pierwsze odzyskanie Echa i (diffEchoes)
       'echo_failed'     {i}              próba Echa przerwana / sygnał zgasł
       'raid_started'    {convoy}         F.eco.forceRaid() zwrócił rajd
       'raid_failed'     {}               forceRaid zwrócił null (brak ekosystemu / konwoju)
       'convoy_saved'    {convoy}         ecology: KONWÓJ URATOWANY (F.eco.lastReward się zmienił)
       'convoy_lost'     {convoy}         ecology: KONWÓJ ZNISZCZONY
       'raid_over'       {convoy}         rajd rozstrzygnięty bez pomocy gracza (piraci odlecieli)
       'enemy_killed'    {}               zabicie przez gracza (przyrost F.kills) – używane tylko w trybie zapasowym walki
       'settlement_visit'{planet, site}   gracz stoi przy strażniku osady (habitat: chief < 19 j.)
       'boss_spawned'    {id}             'leviathan' – abyssHit utworzył bestię
       'boss_defeated'   {id}             'leviathan' – breach(...) zakończony wygraną
   story.update(dt) -> Command[]          zegar stanu (ponawianie rajdu, tryb zapasowy)
   story.wantsTalk(who) -> bool           czy rozmowa z tą postacią ma iść przez fabułę (zamiast drzewa DLG)
   story.state / story.objective / story.choice / story.done
   story.save() -> {v,st,ch,cv,out,t,tries,kills} ; story.load(o) -> bool (walidacja; zły obiekt = start od 'idle')

   Command (wyjście dla integratora):
     {type:'dialog', who, name, title, node, tree}  pokaż dialog. tree w formacie DLG ({key:{t, o:[[tekst, następnik, zażyłość]]}}).
                                                     następnik: klucz w tym samym drzewie | '__story:<choice>' (-> onEvent('dialogue_choice')) | null (zamknij)
                                                     who='orion' -> scal z DLG.orion.tree (zostaje 'start' Oriona); inne who to postacie wirtualne
     {type:'objective', id, text, target}           cel na HUD; target: {kind:'being',who} | {kind:'echo',i} | {kind:'convoy',i}
                                                     | {kind:'planet',name,site} | {kind:'blackhole'} | null
     {type:'clearObjective'}
     {type:'startEcho', i}                          F.echoes.start(i) (ustawia też własną trasę Echa)
     {type:'forceRaid', raid, convoy}               F.eco.forceRaid(raid, convoy); wynik zgłosić 'raid_started'/'raid_failed'
     {type:'reward', res, rep:{who,add}, sl, light} materia (+F.res), zażyłość (b.rep, sojusz przy 3), Duch Słońca (F.sl=sl, S.buffs.light=light s)
     {type:'memory', kind, data}                    mem.record(kind, data)
     {type:'say', text, t}                          dymek bohatera (F.say)
     {type:'msg', title, sub}                       komunikat (G.msg)
     {type:'chapter', title, sub}                   karta rozdziału (G.msg wystarczy) */

export const ACT1_VERSION = 1;
export const STATES = ['idle','echo','transmission','convoy','decision','consequence','reward','leviathan','done'];
const ECHO = 4;                 // CON[4] = Orion, Echo „Ostatnia transmisja" (motion/echoes.js titles[4])
const KILLS_FALLBACK = 5;       // tryb zapasowy walki, gdy rajd nie da się uruchomić
const RAID_RETRY = 6, RAID_TRIES = 3;

const ORION = {who:'orion',name:'Orion, Olbrzym Pasa',title:'Łowca Trzech Gwiazd'};
const ECHO_SPK = {who:'chronicle_echo',name:'Ostatnia transmisja',title:'Echo · Pas Oriona'};
const CAPTAIN = {who:'chronicle_captain',name:'Wesna',title:'Kapitan konwoju · Gildia Konwojów'};
const MEMORY = {who:'chronicle_memory',name:'Okruch pamięci',title:'Żar Słońca'};
const WARDEN = {who:'chronicle_warden',name:'Jarema',title:'Strażnik Studni Ochry · Sarga'};

/* ——— dialogi ———
   Każdy mówi we własnym interesie. Orion: łowca, szuka ostatniego psa, liczy ślady. Halszka (nagranie): dyżurna portu, melduje.
   Wesna: kapitan z terminem i fakturą, wnuczka drugiej Halszki. Jarema: liczy wiadra wody. Okruch: zmysły, nie wyjaśnienia. */
const T_MEET = {
 a1_meet:{t:'Stój. Mój ostatni pies poszedł za pewnym sygnałem i nie wrócił. Sygnał dalej nadaje, co noc o tej samej porze. Ja nie zejdę z Pasa. Ty latasz.',
  o:[['Co to za sygnał?','a1_signal',0],['Znajdę go.','__story:accept',1],['Pogadajmy o czym innym.','start',0]]},
 a1_signal:{t:'Kobieta woła o pomoc z portu, który stoi cały i zdrowy. Sprawdziłem dwa razy. Potem opisuje napastnika. Maska, ostrze, krok. Opisuje ciebie.',
  o:[['Nigdy jej nie słyszałem.','a1_name',0],['Gdzie go szukać?','__story:accept',1]]},
 a1_name:{t:'Wierzę. Dlatego idź sam i posłuchaj, zanim ja ci powiem, co usłyszałem. Rdzenie sygnału rozbij Błyskiem. Masz niecałą minutę, potem milknie.',
  o:[['Idę.','__story:accept',1],['Później.',null,0]]}
};
const T_ECHO_WAIT = {
 a1_wait:{t:'Nadaje dalej, tylko ciszej. Jeśli to pułapka, to cierpliwa. Takie szanuję. Ale psa mi nie oddała.',
  o:[['Wskaż mi go jeszcze raz.','__story:retry_echo',0],['Lecę.',null,0],['Pogadajmy o czym innym.','start',0]]}
};
const T_TRANSMISSION = {
 tr1:{t:'…tu Port Mgieł, dyżurna Halszka. Nadaję na otwartym kanale. Niebo pękło w poprzek, od latarni po mola. Złote ostrze, biała maska. Wołaliśmy go po imieniu.',
  o:[['(słuchaj dalej)','tr2',0]]},
 tr2:{t:'Kto miał czym lecieć, leci na Sargę. Jeśli mnie słyszysz, pilnuj ich transportu. A jemu przekaż… Nie. Nic. I tak nie będzie pamiętał.',
  o:[['Przecież Port Mgieł stoi.','tr3',0],['(milcz)','tr3',0]]},
 tr3:{t:'Nagranie się urywa. Znacznik czasu nie mieści się na skali. Kiedy Halszka siadała do nadajnika, gwiazdy Pasa jeszcze się nie zapaliły.',
  o:[['(zamknij kanał)','__story:transmission_done',0]]}
};
function T_DECISION(out){
 const open={
  saved:'Wszyscy cali. Frachtowiec do lakierowania, załoga do uspokojenia. Wesna, Gildia Konwojów. Rachunku ci nie wystawię, dziś jesteśmy kwita.',
  lost:'Został tylko jeden pojemnik i ja, w kapsule, z nim na kolanach. Sześć osób, Meridianie. Daj mi chwilę. Już. Mów, czego chcesz.',
  missed:'Piraci odpuścili sami. Policzyli paliwo i wyszło im, że się nie opłaca. Ty też liczyłeś, czy tylko patrzyłeś? Wesna, Gildia Konwojów.',
  fallback:'Przegoniłeś ich ze szlaku, zanim do nas dolecieli. Nawet nie zdążyłam się zdenerwować. Wesna, Gildia Konwojów.'
 }[out]||'Wesna, Gildia Konwojów. Mów krótko, mam termin.';
 return {
  d1:{t:open,o:[['Co wieziecie?','d2',0],['Znasz imię Halszka?','d4',0]]},
  d4:{t:'Moja babka. Pilnowała latarni w Porcie Mgieł. Umarła we własnym łóżku, po osiemdziesiątce. Skąd masz to imię?',
   o:[['Z nagrania. Wołała o pomoc.','d5',0],['Nieważne. Co wieziecie?','d2',0]]},
  d5:{t:'Babka bała się tylko jednego: białej maski nad molem. Śmialiśmy się z niej przy każdych świętach. Tego nagrania nie kasuj. A teraz do rzeczy, mam termin.',
   o:[['Co wieziecie?','d2',0]]},
  d2:{t:'Żar. Kawałek Słońca wielkości pięści. Studnie Ochry zapłaciły z góry, bo bez niego woda zamarza im przed świtem. Czemu on świeci mocniej, kiedy podlatujesz?',
   o:[['Nie wiem. Zawieź go do Studni.','__story:give',0],['Bo był mój.','d3',0]]},
  d3:{t:'Może był. Teraz jest na fakturze. Weź całość, a ja im powiem, czemu nie mają wody. Weź pół, a starczy im do wiosny. Albo zabierz ręce i daj mi lecieć.',
   o:[['Leć. Jest ich.','__story:give',0],['Przetnę go na pół.','__story:split',0],['Biorę cały.','__story:take',0]]}
 };
}
const T_TAKE_MEMORY = {
 m1:{t:'Żar gaśnie ci w dłoni i nagle wiesz, jak pachnie molo w Porcie Mgieł: smołą i rybami. Wisisz nad nim z uniesionym ostrzem. Ktoś macha z dołu. Myśli, że przylatujesz pomóc.',
  o:[['(zaciśnij dłoń)','__story:memory_done',0]]}
};
const T_SPLIT_MEMORY = {
 m1:{t:'Pół żaru, pół wspomnienia. Molo, latarnia, twoja ręka na ostrzu. Ktoś macha z dołu. Nie widać, co było potem.',
  o:[['(oddaj Wesnie drugą połowę)','__story:memory_done',0]]}
};
function T_WARDEN(ch){return {
 w1:{t:(ch==='split'?'Dojechała połówka. Do wiosny starczy, jeśli nikt nie będzie się kąpał. ':'Dojechał cały. Na razie leży w wiadrze. ')
   +'W studni ogrzeje wodę nam. Na wieży zobaczy go każdy, kto zgubi drogę. Piraci też. Ty go nam przysłałeś, to doradź.',
  o:[['Do studni. Najpierw woda.','__story:visit_done',0],['Na wieżę. Niech widzą.','__story:visit_tower',0],['Co u was mówią o masce?','w2',0]]},
 w2:{t:'Że kroisz światy jak chleb i nie pamiętasz, komu ukroiłeś. Moja wnuczka rysuje cię z chochlą zamiast ostrza. Mówi, że tak bezpieczniej. No to gdzie ten żar?',
  o:[['Do studni.','__story:visit_done',0],['Na wieżę.','__story:visit_tower',0]]}
}}
function T_REWARD(ch){
 return {
  rw1:{t:ch==='take'?'Pachniesz cudzym ogniem. Nie pytam, czy było warto. Pytam, czy coś sobie przypomniałeś.':'Wracasz z pustymi rękami i bez dziury w zbroi. Rzadko widuję jedno i drugie naraz. Znalazłeś mojego psa?',
   o:[[ch==='take'?'Port. I siebie nad nim.':'Nie. Tylko głos.','rw2',0]]},
  rw2:{t:'Pies nie szedł za głosem. Szedł za czymś, co też go słuchało. Ślady kończą się przy czarnej dziurze. Jego małe. Obok drugie, szerokie jak rzeka.',
   o:[['Co tam mieszka?','rw3',0]]},
  rw3:{t:'Lewiatan. Nie goni światów. Goni tych, którzy za dużo pamiętają. Mnie omija od lat. Ciebie przywita po imieniu. Wolę, żebyś wiedział to ode mnie.',
   o:[['Jak go obudzić?','rw4',0],['Znajdę go.','__story:hint_done',1]]},
  rw4:{t:'Strzel w czarną dziurę z łuku, cięciwa do końca. Wyjdzie zły. Jeśli znajdziesz w nim obrożę, przynieś. Nic przy tym nie musisz mówić.',
   o:[['Przyniosę.','__story:hint_done',1]]}
 };
}
const T_REWARD_WAIT = {
 rv:{t:'Czarna dziura, łuk, cięciwa do końca. Dalej już tylko cierpliwość. No i ta obroża.',o:[['Wiem.',null,0],['Pogadajmy o czym innym.','start',0]]}
};

const OBJ = {
 echo:{id:'act1.echo',text:'Odzyskaj Echo „Ostatnia transmisja” nad Pasem Oriona · rozbij rdzenie Błyskiem',target:{kind:'echo',i:ECHO}},
 convoy:i=>({id:'act1.convoy',text:'Obroń konwój Wesny · zestrzel piratów',target:{kind:'convoy',i}}),
 convoyWait:{id:'act1.convoy',text:'Ktoś wzywa pomocy na kanale Halszki · leć na szlak konwojów',target:null},
 kills:n=>({id:'act1.kills',text:'Przegoń piratów ze szlaku, zanim dolecą do konwoju · '+n+'/'+KILLS_FALLBACK,target:null}),
 visit:{id:'act1.visit',text:'Zdecyduj na Sardze, gdzie zawiśnie żar · J: planeta, K: osada, strażnik Studni Ochry',target:{kind:'planet',name:'SARGA',site:0}},
 orion:{id:'act1.orion',text:'Powiedz Orionowi, co było w sygnale',target:{kind:'being',who:'orion'}},
 leviathan:{id:'act1.leviathan',text:'Znajdź, co zabrało psa Oriona · pełny strzał z łuku w czarną dziurę',target:{kind:'blackhole'}},
 leviathanFight:{id:'act1.leviathan',text:'Pokonaj Lewiatana',target:{kind:'blackhole'}}
};

export function storyAct1(opts={}){
 const q=opts.query||{};
 const echoDone=i=>!!q.echoDone?.(i),ecoReady=()=>q.ecoReady?!!q.ecoReady():true,pick=()=>{const i=q.pickConvoy?.();return Number.isInteger(i)?i:0};
 let st='idle',ch=null,em=null,cv=-1,out=null,t=0,tries=0,kills=0,objective=null,raidOn=false,retry=0;

 const dialog=(spk,tree,node)=>({type:'dialog',who:spk.who,name:spk.name,title:spk.title,node,tree});
 const setObj=o=>{objective=o?{...o,target:o.target?{...o.target}:null}:null;return o?{type:'objective',...objective}:{type:'clearObjective'}};
 function go(s){st=s;t=0}

 function startEcho(){
  if(echoDone(ECHO))return toTransmission();
  go('echo');
  return [setObj(OBJ.echo),{type:'startEcho',i:ECHO},{type:'say',text:'Nadaje, jakby ktoś miał zaraz odebrać.',t:2.6}];
 }
 function toTransmission(){
  go('transmission');
  return [setObj(null),dialog(ECHO_SPK,T_TRANSMISSION,'tr1')];
 }
 function toConvoy(){
  go('convoy');tries=0;kills=0;raidOn=false;retry=0;out=null;cv=-1;
  const c=[{type:'memory',kind:'secret_found',data:{id:'act1:transmission',x:{echo:ECHO}}},{type:'say',text:'Ten sam kanał. Dziś. Ktoś znowu leci na Sargę.',t:3.2}];
  return c.concat(tryRaid());
 }
 function tryRaid(){
  if(!ecoReady()){retry=RAID_RETRY;return [setObj(OBJ.convoyWait)]}
  cv=pick();if(cv<0)cv=0;
  return [setObj(OBJ.convoyWait),{type:'forceRaid',raid:0,convoy:cv}];
 }
 function toDecision(o){
  out=o;go('decision');raidOn=false;
  return [setObj(null),{type:'msg',title:'WESNA, KAPITAN KONWOJU',sub:'Odzywa się na kanale Halszki'},dialog(CAPTAIN,T_DECISION(o),'d1')];
 }
 function choose(c){
  ch=c;go('consequence');
  const mem={type:'memory',kind:'dialogue_choice',data:{id:'act1.ember',faction:'sarga',x:{choice:c,w:c==='give'?15:c==='split'?5:-15}}};
  if(c==='give')return [mem,{type:'say',text:'Leć. Masz termin.',t:2.6},setObj(OBJ.visit)];
  if(c==='split')return [mem,{type:'reward',light:30},dialog(MEMORY,T_SPLIT_MEMORY,'m1')];
  return [mem,{type:'memory',kind:'secret_found',data:{id:'memory:ember',x:{echo:ECHO}}},
   {type:'reward',sl:100,light:60},dialog(MEMORY,T_TAKE_MEMORY,'m1')];
 }

 function onEvent(name,d={}){
  d=d||{};
  if(st==='done')return [];
  switch(name){
   case 'talk':
    if(d.who==='orion'){
     if(st==='idle')return [dialog(ORION,T_MEET,'a1_meet')];
     if(st==='echo')return [dialog(ORION,T_ECHO_WAIT,'a1_wait')];
     if(st==='reward')return [dialog(ORION,T_REWARD(ch),'rw1')];
     if(st==='leviathan')return [dialog(ORION,T_REWARD_WAIT,'rv')];
    }
    return [];
   case 'dialogue_choice':{
    const c=d.choice;
    const rec=[{type:'memory',kind:'dialogue_choice',data:{id:'act1.'+String(c).slice(0,24),x:{who:String(d.who||'').slice(0,24)}}}];
    if(c==='accept'&&st==='idle')return rec.concat(startEcho());
    if(c==='retry_echo'&&st==='echo')return [{type:'startEcho',i:ECHO},setObj(OBJ.echo)];
    if(c==='transmission_done'&&st==='transmission')return toConvoy();
    if((c==='give'||c==='take'||c==='split')&&st==='decision')return choose(c);
    if(c==='memory_done'&&st==='consequence'&&ch==='take'){
     go('reward');
     return [{type:'msg',title:'GILDIA KONWOJÓW',sub:'Wesna: „Zwracam im zaliczkę. Wody nie zwrócę.”'},setObj(OBJ.orion)];
    }
    if(c==='memory_done'&&st==='consequence'&&ch==='split')return [setObj(OBJ.visit)];
    if((c==='visit_done'||c==='visit_tower')&&st==='consequence'&&ch!=='take'){
     em=c==='visit_tower'?'tower':'well';go('reward');
     return [{type:'memory',kind:'dialogue_choice',data:{id:'act1.ember_place',faction:'sarga',x:{place:em}}},
      {type:'say',text:em==='tower'?'Zobaczą go z orbity.':'Woda już paruje.',t:3},setObj(OBJ.orion)];
    }
    if(c==='hint_done'&&st==='reward'){
     go('leviathan');
     return rec.concat([{type:'reward',res:80,rep:{who:'orion',add:2}},{type:'msg',title:'NAGRODA ORIONA',sub:'+80 materii · zażyłość +2'},setObj(OBJ.leviathan)]);
    }
    return [];
   }
   case 'echo_found':
    if(d.i===ECHO&&st==='echo')return toTransmission();
    return [];
   case 'echo_failed':
    if(d.i===ECHO&&st==='echo')return [{type:'say',text:'Zamilkła. Orion słyszy ją lepiej, zapytam go.',t:2.6},setObj(OBJ.echo)];
    return [];
   case 'raid_started':
    if(st!=='convoy'||raidOn)return [];
    raidOn=true;if(Number.isInteger(d.convoy))cv=d.convoy;
    return [setObj(OBJ.convoy(cv)),{type:'msg',title:'KONWÓJ GILDII WZYWA POMOCY',sub:'Trzy pirackie myśliwce na kursie przechwycenia'}];
   case 'raid_failed':
    if(st!=='convoy'||raidOn)return [];
    tries++;
    if(tries>=RAID_TRIES){retry=0;return [setObj(OBJ.kills(kills))]}
    retry=RAID_RETRY;return [];
   case 'enemy_killed':
    if(st!=='convoy'||raidOn||tries<RAID_TRIES)return [];
    kills++;
    if(kills>=KILLS_FALLBACK)return toDecision('fallback');
    return [setObj(OBJ.kills(kills))];
   case 'convoy_saved': case 'convoy_lost': case 'raid_over':
    if(st!=='convoy'||!raidOn)return [];
    if(Number.isInteger(d.convoy)&&cv>=0&&d.convoy!==cv)return [];
    return toDecision(name==='convoy_saved'?'saved':name==='convoy_lost'?'lost':'missed');
   case 'settlement_visit':
    if(st==='consequence'&&(ch==='give'||ch==='split')&&String(d.planet).toUpperCase()==='SARGA')return [dialog(WARDEN,T_WARDEN(ch),'w1')];
    return [];
   case 'boss_spawned':
    if(st==='leviathan'&&d.id==='leviathan')return [setObj(OBJ.leviathanFight),{type:'say',text:'Wymówił moje imię.',t:2.6}];
    return [];
   case 'boss_defeated':
    if(st==='leviathan'&&d.id==='leviathan'){
     go('done');
     return [setObj(null),{type:'memory',kind:'secret_found',data:{id:'act1:collar',x:{echo:ECHO}}},{type:'say',text:'W pysku miał obrożę. Małą, psią.',t:4},{type:'chapter',title:'AKT I · OSTATNIA TRANSMISJA',sub:'Koniec rozdziału · Orion czeka na obrożę'}];
    }
    return [];
  }
  return [];
 }
 function update(dt){
  if(!(dt>0))return [];
  t+=Math.min(dt,1);
  if(st==='convoy'&&!raidOn&&retry>0&&tries<RAID_TRIES){
   retry-=Math.min(dt,1);
   if(retry<=0){retry=0;return tryRaid()}
  }
  return [];
 }
 function wantsTalk(who){
  if(who!=='orion')return false;
  return st==='idle'||st==='echo'||st==='reward'||st==='leviathan';
 }
 function save(){return {v:ACT1_VERSION,st,ch,em,cv,out,t:Math.round(t*10)/10,tries,kills}}
 function load(o){
  st='idle';ch=null;em=null;cv=-1;out=null;t=0;tries=0;kills=0;raidOn=false;retry=0;objective=null;
  if(!o||typeof o!=='object'||o.v!==ACT1_VERSION||!STATES.includes(o.st))return false;
  st=o.st;ch=['give','take','split'].includes(o.ch)?o.ch:null;em=o.em==='well'||o.em==='tower'?o.em:null;cv=Number.isInteger(o.cv)?o.cv:-1;
  out=['saved','lost','missed','fallback'].includes(o.out)?o.out:null;t=Number.isFinite(o.t)?o.t:0;
  tries=Math.max(0,Math.min(RAID_TRIES,o.tries|0));kills=Math.max(0,Math.min(KILLS_FALLBACK,o.kills|0));
  if((st==='consequence'||st==='reward')&&!ch){st='decision'}
  /* zapisy sprzed wyboru miejsca żaru: rozmowa ze strażnikiem już była, żar trafił do studni */
  if(!em&&(ch==='give'||ch==='split')&&['reward','leviathan','done'].includes(st))em='well';
  /* stan przejściowy po wczytaniu: rajd nie przetrwał przeładowania (ecology nie zapisuje rajdów), więc spróbuj ponownie;
     dialog decyzji / transmisji wraca przez resume() */
  if(st==='convoy'){raidOn=false;retry=tries>=RAID_TRIES?0:1}
  objective=objFor();
  return true;
 }
 function objFor(){
  switch(st){
   case 'echo':return {...OBJ.echo};
   case 'convoy':return tries>=RAID_TRIES?OBJ.kills(kills):{...OBJ.convoyWait};
   case 'consequence':return ch==='give'||ch==='split'?{...OBJ.visit}:null;
   case 'reward':return {...OBJ.orion};
   case 'leviathan':return {...OBJ.leviathan};
  }
  return null;
 }
 /* po wczytaniu: polecenia odtwarzające HUD i przerwany dialog */
 function resume(){
  const o=objFor(),c=[o?setObj(o):setObj(null)];
  if(st==='transmission')c.push(dialog(ECHO_SPK,T_TRANSMISSION,'tr1'));
  if(st==='decision')c.push(dialog(CAPTAIN,T_DECISION(out||'missed'),'d1'));
  if(st==='consequence'&&ch==='take')c.push(dialog(MEMORY,T_TAKE_MEMORY,'m1'));
  return c;
 }
 return {onEvent,update,wantsTalk,save,load,resume,
  get state(){return st},get objective(){return objective?{...objective}:null},get choice(){return ch},get ember(){return em},get outcome(){return out},get done(){return st==='done'}};
}
