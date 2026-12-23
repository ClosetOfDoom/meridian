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
const WARDEN = {who:'chronicle_warden',name:'Strażnik Studni Ochry',title:'Sarga · osada'};

/* ——— dialogi (styl Oriona z dialogues.js: krótko, łowiecko, bez patosu) ——— */
const T_MEET = {
 a1_meet:{t:'Stój. Znam ten krok. Słońce chodziło tak samo, kiedy szło na łowy. Coś nadaje z mojego Pasa. Trzy noce ten sam sygnał. Moje psy by go wywęszyły. Psów już nie mam.',
  o:[['Co to za sygnał?','a1_signal',0],['Znajdę go.','__story:accept',1],['Pogadajmy o czym innym.','start',0]]},
 a1_signal:{t:'Echo. Głos, który przeżył własne gardło. Takie rzeczy zostają po światach. Ten powtarza twoje imię.',
  o:[['Moje imię?','a1_name',0],['Gdzie go szukać?','__story:accept',1]]},
 a1_name:{t:'Może jest więcej Meridianów. Może jest jeden. Łowca nie zgaduje, idzie po śladzie. Rdzenie echa rozbijesz Błyskiem. Szybko, zanim zgaśnie.',
  o:[['Idę.','__story:accept',1],['Później.',null,0]]}
};
const T_ECHO_WAIT = {
 a1_wait:{t:'Sygnał wciąż wisi nad Pasem. Słabnie. Nie każ mu czekać.',
  o:[['Wskaż mi go jeszcze raz.','__story:retry_echo',0],['Lecę.',null,0],['Pogadajmy o czym innym.','start',0]]}
};
const T_TRANSMISSION = {
 tr1:{t:'…tu Port Mgieł, kanał otwarty dla każdego, kto słucha. Niebo pękło na pół. Złote ostrze, biała maska. Wołaliśmy. Nie odpowiedział. Nie wiem, czy w ogóle nas słyszał.',
  o:[['(słuchaj dalej)','tr2',0]]},
 tr2:{t:'Ocaleni lecą konwojem na Sargę. Jeśli to odbierasz, nie pozwól, żeby skończyli jak my. I powiedz mu… nie. Nieważne. On i tak nie zapamięta.',
  o:[['Port Mgieł stoi. Byłem tam.','tr3',0],['(milcz)','tr3',0]]},
 tr3:{t:'Szum. Pod szumem znacznik czasu, którego nie umiesz odczytać. Ten sygnał jest starszy niż gwiazdy Pasa.',
  o:[['(zamknij kanał)','__story:transmission_done',0]]}
};
function T_DECISION(out){
 const open={
  saved:'Żyjemy. Dzięki. Moja babka opowiadała o białej masce nad Portem Mgieł. Myślałam, że to bajka na zimę.',
  lost:'Został tylko mój frachtowiec. Reszta… nie teraz. Ładunek przetrwał. Może to i źle.',
  missed:'Piraci odpuścili sami. Nie dzięki tobie. Ale skoro już jesteś, posłuchaj.',
  fallback:'Sygnał od Oriona? Dobrze. Pas widział, jak strzelasz. Piraci się wycofali. Posłuchaj.'
 }[out]||'Posłuchaj.';
 return {
  d1:{t:open,o:[['Co wieziecie?','d2',0]]},
  d2:{t:'Żar. Okruch Słońca, ostatni na tym szlaku. Studnie Ochry przetrwają na nim noc. A ty patrzysz na niego tak, jakby był twój. Był kiedyś?',
   o:[['Zawieźcie go do Studni Ochry.','__story:give',0],['Oddaj mi go.','__story:take',0],['Co będzie, jeśli go wezmę?','d3',0]]},
  d3:{t:'Nie wiem. Może coś sobie przypomnisz. Na pewno Studnie Ochry nie przetrwają zimy.',
   o:[['Lećcie do Studni.','__story:give',0],['Mimo to go wezmę.','__story:take',0]]}
 };
}
const T_TAKE_MEMORY = {
 m1:{t:'Żar wchodzi w ostrze jak woda w piasek. Przez chwilę widzisz własną dłoń na rękojeści. Pod tobą planeta z mgłą w dolinach. Nie wiesz, czy ją ratujesz, czy tniesz.',
  o:[['(otrząśnij się)','__story:memory_done',0]]}
};
const T_WARDEN = {
 w1:{t:'Żar dotarł przed zmrokiem. Dzieci pierwszy raz od tygodnia śpią w cieple. Na Pograniczu różnie mówią o białej masce. U nas od dziś mówi się jedno.',
  o:[['Pilnujcie go.','__story:visit_done',0],['Co mówią gdzie indziej?','w2',0]]},
 w2:{t:'Że tniesz planety jak chleb. Że jedne wracają, a inne nie. Nie pytam, która to prawda. Wesna mówi, że przyleciałeś, kiedy było trzeba. Tyle mi wystarczy.',
  o:[['Pilnujcie żaru.','__story:visit_done',0]]}
};
function T_REWARD(ch){
 return {
  rw1:{t:ch==='take'?'Pachniesz cudzym ogniem. Wziąłeś, co twoje? Czy to, co leżało najbliżej?':'Wracasz z pustymi rękami. Dobrze. Pusta ręka pewniej trzyma łuk.',
   o:[[ch==='take'?'Nie wiem.':'Żar był im potrzebny.','rw2',0]]},
  rw2:{t:'Za echo należy ci się nagroda. Pas daje to, co ma: światło i drogę. I jedno ostrzeżenie.',
   o:[['Słucham.','rw3',0]]},
  rw3:{t:'To echo nie jest najstarszą rzeczą, która cię zna. W czarnych dziurach śpi Lewiatan. Nie poluje. Pamięta. Kiedy go obudzisz, nie pytaj, skąd zna twoje imię.',
   o:[['Jak go obudzić?','rw4',0],['Zapamiętam.','__story:hint_done',1]]},
  rw4:{t:'Strzel w dziurę największym, co ma twój łuk. Naciągnij do końca. Potem bądź cierpliwy. Polowanie nie polega na zabijaniu.',
   o:[['Zapamiętam.','__story:hint_done',1]]}
 };
}
const T_REWARD_WAIT = {
 rv:{t:'Lewiatan śpi w czarnej dziurze. Pełny strzał z łuku. Potem cierpliwość.',o:[['Wiem.',null,0],['Pogadajmy o czym innym.','start',0]]}
};

const OBJ = {
 echo:{id:'act1.echo',text:'Odzyskaj Echo „Ostatnia transmisja" w Pasie Oriona · rozbij rdzenie Błyskiem',target:{kind:'echo',i:ECHO}},
 convoy:i=>({id:'act1.convoy',text:'Obroń konwój ocalałych przed piratami',target:{kind:'convoy',i}}),
 convoyWait:{id:'act1.convoy',text:'Konwój ocalałych wychodzi na szlak · leć na trasę konwojów',target:null},
 kills:n=>({id:'act1.kills',text:'Odpędź piratów ze szlaku Pasa · '+n+'/'+KILLS_FALLBACK,target:null}),
 visit:{id:'act1.visit',text:'Leć do Studni Ochry na Sardze (J: planeta, K: osada) i pomów ze strażnikiem',target:{kind:'planet',name:'SARGA',site:0}},
 orion:{id:'act1.orion',text:'Wróć do Oriona',target:{kind:'being',who:'orion'}},
 leviathan:{id:'act1.leviathan',text:'Obudź Lewiatana: pełny strzał łuku w czarną dziurę',target:{kind:'blackhole'}},
 leviathanFight:{id:'act1.leviathan',text:'Pokonaj Lewiatana',target:{kind:'blackhole'}}
};

export function storyAct1(opts={}){
 const q=opts.query||{};
 const echoDone=i=>!!q.echoDone?.(i),ecoReady=()=>q.ecoReady?!!q.ecoReady():true,pick=()=>{const i=q.pickConvoy?.();return Number.isInteger(i)?i:0};
 let st='idle',ch=null,cv=-1,out=null,t=0,tries=0,kills=0,objective=null,raidOn=false,retry=0;

 const dialog=(spk,tree,node)=>({type:'dialog',who:spk.who,name:spk.name,title:spk.title,node,tree});
 const setObj=o=>{objective=o?{...o,target:o.target?{...o.target}:null}:null;return o?{type:'objective',...objective}:{type:'clearObjective'}};
 function go(s){st=s;t=0}

 function startEcho(){
  if(echoDone(ECHO))return toTransmission();
  go('echo');
  return [setObj(OBJ.echo),{type:'startEcho',i:ECHO},{type:'say',text:'Pas Oriona. Trzy gwiazdy, jeden głos.',t:2.6}];
 }
 function toTransmission(){
  go('transmission');
  return [setObj(null),dialog(ECHO_SPK,T_TRANSMISSION,'tr1')];
 }
 function toConvoy(){
  go('convoy');tries=0;kills=0;raidOn=false;retry=0;out=null;cv=-1;
  const c=[{type:'memory',kind:'secret_found',data:{id:'act1:transmission',x:{echo:ECHO}}},{type:'say',text:'Port Mgieł stoi. Byłem tam. Prawda?',t:3}];
  return c.concat(tryRaid());
 }
 function tryRaid(){
  if(!ecoReady()){retry=RAID_RETRY;return [setObj(OBJ.convoyWait)]}
  cv=pick();if(cv<0)cv=0;
  return [setObj(OBJ.convoyWait),{type:'forceRaid',raid:0,convoy:cv}];
 }
 function toDecision(o){
  out=o;go('decision');raidOn=false;
  return [setObj(null),{type:'msg',title:'WESNA, KAPITAN KONWOJU',sub:'Połączenie na kanale Gildii'},dialog(CAPTAIN,T_DECISION(o),'d1')];
 }
 function choose(c){
  ch=c;go('consequence');
  const mem={type:'memory',kind:'dialogue_choice',data:{id:'act1.ember',faction:'sarga',x:{choice:c,w:c==='give'?15:-15}}};
  if(c==='give')return [mem,{type:'say',text:'Lećcie. Nie oglądajcie się.',t:2.6},setObj(OBJ.visit)];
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
    if((c==='give'||c==='take')&&st==='decision')return choose(c);
    if(c==='memory_done'&&st==='consequence'&&ch==='take'){
     go('reward');
     return [{type:'msg',title:'GILDIA KONWOJÓW',sub:'Wesna: Studnie Ochry dostaną od nas tylko wieści.'},setObj(OBJ.orion)];
    }
    if(c==='visit_done'&&st==='consequence'&&ch==='give'){go('reward');return [setObj(OBJ.orion)]}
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
    if(d.i===ECHO&&st==='echo')return [{type:'say',text:'Zgasło. Orion wskaże drogę jeszcze raz.',t:2.6},setObj(OBJ.echo)];
    return [];
   case 'raid_started':
    if(st!=='convoy'||raidOn)return [];
    raidOn=true;if(Number.isInteger(d.convoy))cv=d.convoy;
    return [setObj(OBJ.convoy(cv)),{type:'msg',title:'KONWÓJ OCALAŁYCH',sub:'Piraci na kursie przechwycenia'}];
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
    if(st==='consequence'&&ch==='give'&&String(d.planet).toUpperCase()==='SARGA')return [dialog(WARDEN,T_WARDEN,'w1')];
    return [];
   case 'boss_spawned':
    if(st==='leviathan'&&d.id==='leviathan')return [setObj(OBJ.leviathanFight),{type:'say',text:'Patrzy na mnie, jakby czekał.',t:2.6}];
    return [];
   case 'boss_defeated':
    if(st==='leviathan'&&d.id==='leviathan'){
     go('done');
     return [setObj(null),{type:'say',text:'Znał mnie. Skąd mnie znał?',t:3.2},{type:'chapter',title:'AKT I · OSTATNIA TRANSMISJA',sub:'Koniec rozdziału'}];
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
 function save(){return {v:ACT1_VERSION,st,ch,cv,out,t:Math.round(t*10)/10,tries,kills}}
 function load(o){
  st='idle';ch=null;cv=-1;out=null;t=0;tries=0;kills=0;raidOn=false;retry=0;objective=null;
  if(!o||typeof o!=='object'||o.v!==ACT1_VERSION||!STATES.includes(o.st))return false;
  st=o.st;ch=o.ch==='give'||o.ch==='take'?o.ch:null;cv=Number.isInteger(o.cv)?o.cv:-1;
  out=['saved','lost','missed','fallback'].includes(o.out)?o.out:null;t=Number.isFinite(o.t)?o.t:0;
  tries=Math.max(0,Math.min(RAID_TRIES,o.tries|0));kills=Math.max(0,Math.min(KILLS_FALLBACK,o.kills|0));
  if((st==='consequence'||st==='reward')&&!ch){st='decision'}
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
   case 'consequence':return ch==='give'?{...OBJ.visit}:null;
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
  get state(){return st},get objective(){return objective?{...objective}:null},get choice(){return ch},get outcome(){return out},get done(){return st==='done'}};
}
