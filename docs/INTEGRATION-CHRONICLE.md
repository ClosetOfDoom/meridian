# Integracja CHRONICLE (pamięć świata, akt I, konsekwencje)

Dla integratora (sesja główna, jedyna edytująca `game.js`, `free.js`, `index.html`). Numery linii według bazy `0bec84e` (gałąź `sprint-chronicle`, przed integracją). Po każdej wstawce linie poniżej się przesuną, więc szukaj po nazwie funkcji.

Moduły (czysty JS, bez DOM i three, testowane w node):
- `motion/memory.js` – `worldMemory()`, `diffDominion()`, `diffEchoes()`
- `motion/story-act1.js` – `storyAct1({query})`
- `motion/consequences.js` – `refugees`, `refugeeArrived`, `gratitude`, `legacy`, `legacyStep`, `legacyRestore`, `legacyDestroyedKind`

Testy: `node test/chronicle/memory.mjs`, `node test/chronicle/story.mjs` (z korzenia repo, bez przeglądarki).

Interfejsy są opisane w nagłówkach plików. Tu tylko miejsca podpięcia.

---

## 1. Import i utworzenie (`free.js`)

`free.js:33` (obok `import {DLG} from './dialogues.js'`):
```js
import {worldMemory,diffDominion,diffEchoes} from './motion/memory.js';
import {storyAct1} from './motion/story-act1.js';
import {refugees,refugeeArrived,gratitude,legacy,legacyStep,legacyRestore,legacyDestroyedKind} from './motion/consequences.js';
```
Po `free.js:1556` (`F.armada=…;F.eco=ecology(G,F,FS);`):
```js
F.memory=worldMemory();
F.story=storyAct1({query:{
  echoDone:i=>F.echoes.save()[i]>0,
  ecoReady:()=>!!F.eco.built,
  pickConvoy:()=>{const c=F.eco.convoys.filter(c=>!c.hunted&&!c.lostT).sort((a,b)=>a.pos.distanceTo(H.pos)-b.pos.distanceTo(H.pos))[0];return c?c.i:-1}
}});
F.storyNpc={};
```
`F.memory` musi istnieć przed pierwszym `loadSave()` (woła je `goalUpdate`, `free.js:1315`), więc nie twórz go leniwie.

## 2. Wykonawca poleceń fabuły (nowa funkcja w `free.js`, obok systemu dialogów, po `free.js:1277`)

```js
function chron(cmds){for(const c of cmds||[])switch(c.type){
  case 'dialog':storyDialog(c);break;
  case 'objective':F.storyObj=c;break;
  case 'clearObjective':F.storyObj=null;break;
  case 'startEcho':if(!F.echoes.active)F.echoes.start(c.i);break;
  case 'forceRaid':{const ri=F.eco.raids.findIndex(r=>r.state==='wait');const r=ri<0?null:F.eco.forceRaid(ri,c.convoy);
    F.storyRaid=r?{r,cv:F.eco.convoys[c.convoy],lost:F.eco.stats.lost,rescued:F.eco.convoys[c.convoy].rescued}:null;
    chron(F.story.onEvent(r?'raid_started':'raid_failed',{convoy:c.convoy}));break}
  case 'reward':if(c.res)F.res+=c.res;
    if(c.rep){const b=F.beings.find(x=>x.d.id===c.rep.who);if(b){b.rep+=c.rep.add;if(b.rep>=3&&!b.ally){b.ally=true;msg('SOJUSZNIK',b.d.name)}}}
    if(c.sl){F.sl=c.sl}if(c.light)S.buffs.light=Math.max(S.buffs.light||0,c.light);F.save();break;
  case 'memory':F.memory.record(c.kind,c.data);break;
  case 'say':say(c.text,c.t);break;
  case 'msg':case 'chapter':msg(c.title,c.sub);break;
}}
function storyDialog(c){
  let b;
  if(c.who==='orion'){b=F.beings.find(x=>x.d.id==='orion');Object.assign(DLG.orion.tree,c.tree)}   // drzewo Oriona zachowuje 'start'
  else{DLG[c.who]={greet:'',barks:[],tree:c.tree};
    b=F.storyNpc[c.who]||(F.storyNpc[c.who]={d:{id:c.who},rep:0,ally:false,met:true,seen:{}});b.d.name=c.name;b.d.title=c.title}
  F.talk=b;b.met=true;dlgEl.classList.add('on');updHead(b);showNode(b,c.node,'')}
F.chron=chron;
```
Wartości nagród fabuły są w skali istniejących nagród (Echo +120…200, osada +90, zadanie +40, Lewiatan +700): akt I daje +80 materii, zażyłość Oriona +2 (oraz +1 za każdą z dwóch opcji z wagą 1 w jego węzłach, `a1_*` i `rw*`, liczone przez istniejący `choose`; razem +4, czyli sojusz przy zerowej zażyłości startowej) oraz przy wyborze „weź żar" pełne `F.sl` i 60 s `S.buffs.light` (identycznie jak nagroda zadania w `claimQuest`, `free.js:1264`). Statystyki walki bez zmian.

## 3. System dialogów (istniejący, `free.js:1222–1282`)

| Element | Miejsce | Zmiana |
|---|---|---|
| `showNode(b,key,heroLine)` | `free.js:1230` | bez zmian; pokazuje `DLG[b.d.id].tree[key]`, opcje 1–3 |
| `choose(k)` | `free.js:1236` | dodać przed `if(!o[1]){closeTalk();…}`: patrz niżej |
| `openTalk(b)` | `free.js:1276` | na początku: przekierowanie do fabuły |
| `closeTalk()` | `free.js:1277` | bez zmian |
| klawisz T | `free.js:1282` | dodać rozmowę ze strażnikiem osady (WDZIĘCZNOŚĆ, §6.2) |

`choose(k)`, przed obsługą `__a`:
```js
if(o[1]&&o[1].startsWith('__story:')){closeTalk();chron(F.story.onEvent('dialogue_choice',{who:b.d.id,choice:o[1].slice(8)}));return}
if(o[1]&&o[1].startsWith('__cons:')){consChoice(b,o[1].slice(7));return}
```
`openTalk(b)`, pierwsza linia:
```js
if(F.story.wantsTalk(b.d.id)){const c=F.story.onEvent('talk',{who:b.d.id});if(c.length){playVoice(b.d.id);chron(c);return}}
```
`choose` dla postaci wirtualnych (`chronicle_*`) działa bez zmian: `b.seen`, `b.rep` istnieją w obiekcie z `storyDialog`. `playVoice` nie wołamy dla postaci wirtualnych (brak plików głosu; ElevenLabs wyłączony w tym sprincie).

## 4. Cel na HUD

Pasek celu: `goalUpdate`, `free.js:1315–1320` (`setText(goalEl,t)`, `free.js:1320`). Przed `setText` dodać:
```js
if(F.storyObj&&F.finale!==1&&!(F.quest&&!F.quest.done))t='★ '+F.storyObj.text;
```
(zadanie Konstelacji i finał mają pierwszeństwo).

Znacznik kierunku: `G.echoRoute(q)` (`atlas.js:65`, rysowany przez `G.routeUpdate`, `atlas.js:193`, wołane z `game.js:767`) przyjmuje `{p:Vector3,name}`. Echo ustawia go samo (`echoes.js:37`), więc fabuła ustawia go tylko gdy `!F.echoes.active`, co 0,5 s w `F.post`:
```js
function storyTarget(tg){if(!tg)return null;
  if(tg.kind==='being'){const b=F.beings.find(x=>x.d.id===tg.who);return b&&b.g.position}
  if(tg.kind==='convoy'){const cv=F.eco.convoys[tg.i];return cv&&cv.pos}
  if(tg.kind==='planet'){const b=F.life.worlds.find(w=>w.n===tg.name);return b&&b.ctr}
  if(tg.kind==='blackhole'){let best=null,bd=1e18;for(const h of F.bhs){const d=h.ctr.distanceToSquared(H.pos);if(d<bd){bd=d;best=h.ctr}}return best}
  return null}   // 'echo': trasę rysuje echoes.js
```
`if(!F.echoes.active){const p=storyTarget(F.storyObj?.target);G.echoRoute?.(p?{p,name:F.storyObj.text.split(' · ')[0]}:null)}`. Dla `kind:'planet'` gracz ma też skrót J (podróż, `frontier.js:139`) i K (osada, `frontier.js:141`); `F.life.travel(F.life.worlds.indexOf(b),site)` (`frontier.js:124`) można wywołać z celu przyciskiem, ale nie jest to wymagane.

## 5. Zdarzenia gry → pamięć i fabuła

Wspólna pętla obserwatorów w `F.post` (`free.js:910`, wołane co klatkę z `game.js:594` tylko w trybie `free`). Dodać na końcu `F.post`:
```js
F.memory.tick(dt);chron(F.story.update(dt));
F.chronT=(F.chronT||0)+dt;if(F.chronT>=.5){F.chronT=0;chronWatch()}
```
`chronWatch()` (nowa funkcja) robi wszystkie odczyty migawek opisane niżej. Migawki `F._domPrev`, `F._echoPrev`, `F._killPrev`, `F._rescPrev`, `F._pdmgPrev` ustaw po wczytaniu zapisu (§7), żeby wczytany stan nie wygenerował zdarzeń.

| Zdarzenie | Gdzie gra je rozstrzyga | Jak podpiąć (bez edycji modułu źródłowego) |
|---|---|---|
| **Ocalenie osady** `settlement_saved` | `motion/dominion.js:22–33` `finish(s,won)` (wołane z `motion/habitat.js:358` po obronie, klawisz 7) | `chronWatch`: `const d=F.dominion.save();for(const e of diffDominion(F._domPrev,d))F.memory.record(e.kind,e.data);F._domPrev=d` |
| **Utrata osady** `settlement_destroyed` (`x.cause:'occupied'`) | `dominion.js:17–21` `occupy(r)` z `update` (`dominion.js:39–41`, alarm 180 s) i z `finish(s,false)` | jak wyżej (ta sama różnica migawek) |
| **Ratunek konwoju** `convoy_saved` | `motion/ecology.js:111–119` `resolve(r)` (`cv.rescued++`, `F.eco.lastReward`) | `chronWatch`: porównaj `F.eco.convoys.map(c=>c.rescued)` z `F._rescPrev`; przyrost w konwoju i → `F.memory.record('convoy_saved',{id:'convoy:'+i})` |
| fabuła: `convoy_saved` / `convoy_lost` / `raid_over` | `ecology.js:110` (`cv.lostT`, `stats.lost++`, „KONWÓJ ZNISZCZONY"), `ecology.js:111` `resolve` (`r.resolved=true`) | dla `F.storyRaid={r,cv,lost,rescued}`: `cv.rescued>rescued` → `convoy_saved`; `F.eco.stats.lost>lost` → `convoy_lost`; `r.resolved` bez obu → `raid_over`; potem `F.storyRaid=null`, wszystkie z `{convoy:cv.i}` przez `chron(F.story.onEvent(…))` |
| **Atak gracza na frakcję** `faction_attacked` | `motion/ships.js:48` (`e.pDmg+=dmg` dla `src==='player'`) | `chronWatch`: suma `u.pDmg` jednostek `F.eco.convoys[i].units`; przyrost → `F.memory.record('faction_attacked',{faction:'convoy',x:{convoy:i}})` (pamięć sama łączy serię w 120 s) |
| **Zabicie wroga** (tylko fabuła, tryb zapasowy) | `ships.js:66` (`F.kills++`), `motion/solid.js:54` | `chronWatch`: `for(;F._killPrev<F.kills;F._killPrev++)chron(F.story.onEvent('enemy_killed'))`; do pamięci nie zapisujemy |
| **Zniszczenie planety** `planet_destroyed` | rozcięcie: `free.js:899` `cleaveUpdate`, gałąź `if(t>=CUT_HOLD+CUT_BACK){…F.res+=Math.round(b.R/10);` ; pochłonięcie: `free.js:632` `absorbUpdate`, gałąź `if(b.absK>=1){…grantTitan(b);…F.res+=Math.round(b.R/8)` | w obu gałęziach, przed usunięciem stworzonej planety z `defs`: `chronPlanetGone(b,'cleave'|'absorb')` (niżej) |
| **Utworzenie planety** `planet_created` | `free.js:747` `creatorFire` → `makePlanet(pos,ty)` (`free.js:731–734`) | tylko w `creatorFire` (nie w `makePlanet`, bo używa go też `F.mk` i odtwarzanie): `const nb=makePlanet(pos,ty);nb.memId='M'+nb.seed+'_'+Math.round(F.memory.time);F.memory.record('planet_created',{id:nb.memId,planet:nb.memId,x:{pos:pos.toArray().map(Math.round),type:ty}});nb.legacyApplied=0` |
| **Pokonanie Lewiatana** `boss_defeated` | `free.js:594–597` callback `breach(…,win=>{…})`, gałąź `if(win)` | `F.memory.record('boss_defeated',{id:'leviathan'});chron(F.story.onEvent('boss_defeated',{id:'leviathan'}))` |
| pojawienie się Lewiatana | `free.js:590–594` `abyssHit` po `F.boss=be` | `chron(F.story.onEvent('boss_spawned',{id:'leviathan'}))` |
| **Inni bossowie** | `free.js:270` `beastDie(be)` gałąź `if(be.boss)` (Serce Pustki: `be.fin`); kampania: `game.js:711` `apepDie`, `game.js:760` `fenDie` | `F.memory.record('boss_defeated',{id:be.fin?'serce_pustki':'pierwotny'})`; w `game.js`: `window.F?.memory?.record('boss_defeated',{id:'apep'})` / `'fenrir'` (w kampanii `F` może nie istnieć) |
| **Wybór w dialogu** `dialogue_choice` | `free.js:1236` `choose(k)` | wybory fabularne zapisuje sama fabuła (polecenie `memory`). Wyborów drzew Konstelacji nie zapisujemy (mają własne `b.seen`). |
| **Odkrycie Echa** `secret_found` | `motion/echoes.js:69–77` `next()` (pierwsze `records[i]`), błędy: `echoes.js:94` („PRÓBA PRZERWANA"), `echoes.js:100` („SYGNAŁ ZGASŁ") | `chronWatch`: `const e=F.echoes.save();for(const x of diffEchoes(F._echoPrev,e)){F.memory.record(x.kind,x.data);chron(F.story.onEvent('echo_found',{i:x.data.x.echo}))}F._echoPrev=e`; porażka: zapamiętaj `F._echoRun=F.echoes.active?.i`; gdy `active` stało się `null`, a rekord `i` nadal 0 → `chron(F.story.onEvent('echo_failed',{i}))` |
| **Wizyta w osadzie** (fabuła + WDZIĘCZNOŚĆ) | strażnik: `motion/habitat.js:123` (`chief=people[0]`), interakcja `habitat.js:329–335` (zasięg 19 j.) | `chronWatch`: `const z=F.life.zone,ch=z?.people?.[0];const near=F.landed&&F.landed.eco&&z?.site&&ch?.world&&ch.world.distanceTo(H.pos)<19;` przy zboczu `near` (false→true): `chron(F.story.onEvent('settlement_visit',{planet:F.landed.n,site:F.landed.n+'/'+z.site.id}))` |

```js
function chronPlanetGone(b,how){
  const id=b.made?b.memId:b.n;if(!id)return;
  const inhabited=b.made?legacyDestroyedKind(F.memory,id).inhabited:!!(b.eco&&b.sites?.length);
  F.memory.record('planet_destroyed',{planet:id,inhabited,x:{how}})}
```
Przecięta planeta fabularna/Frontier odrasta (`absWait=75`), więc może być niszczona wielokrotnie; każde zniszczenie to osobny wpis (to zamierzone: „Znowu ty").

## 6. Konsekwencje

### 6.1 UCHODŹCY
W `chronWatch`: `const r=refugees(F.memory);if(r&&spawnRefugees(r))F.memory.mark(r.key)`.

**Brakujące API (minimalne, do dodania w `motion/ecology.js`):** w grze nie ma tworzenia nowego konwoju w trakcie gry (`buildConvoys`, `ecology.js:28`, działa raz). Proponowana funkcja, zwracana obok `forceRaid` (`ecology.js:130–131`), korzysta z istniejących `mk`, `poseOf`, `convoyCtl`:
```js
function spawnRefugees({from,to,units=3,tag}){
  const A=F.planets.find(b=>b.n===from),B=F.planets.find(b=>b.n===to);if(!A||!B||!built)return null;
  const cv={i:convoys.length,A,B,u:0,dir:1,dwell:0,speed:360,units:[],pos:V(),fw:V(0,0,1),q:new T.Quaternion(),rescued:0,refugees:tag};
  const pd=B.ctr.clone().sub(A.ctr).normalize();cv.p0=A.ctr.clone().addScaledVector(pd,A.R*1.5);cv.p1=B.ctr.clone().addScaledVector(pd,-B.R*1.5);cv.L=cv.p0.distanceTo(cv.p1);
  cv.alarm=()=>{cv.alarmT=t};
  const off=[V(0,0,0),V(-500,40,-300),V(500,-30,-300)].slice(0,units);
  cv.units=off.map(f=>mk('skyjunk',cv,f,'transport',{respawn:1e9}));
  for(const u of cv.units)u.ctl=dt=>convoyCtl(cv,u,dt);
  cv.pose=()=>poseOf(cv);poseOf(cv);convoys.push(cv);return cv}
```
`stepConvoy` zawróci go na końcu trasy; dla uchodźców integrator po dotarciu (`cv.u>=1`) zapisuje `refugeeArrived(r)` do pamięci i może ukryć jednostki (`FS.vanish`). Rajdy (`stepRaid`) mogą wybrać ten konwój jak każdy inny, co daje okazję do eskorty. `spawnRefugees` w `free.js` = `F.eco.spawnRefugees?.({from:r.planet,to:r.to,units:3,tag:r.key})` + `msg(…)` z `r.calls[1]`.

Dialog ocalałego: przy transportowcu (< 600 j., klawisz T, ten sam handler co §3) `storyDialog({who:'chronicle_refugee',name:r.speaker.name,title:r.speaker.title,node:'start',tree:r.dlg.tree})`. Opcja `__cons:refugee_escort` → `consChoice` ustawia `F.storyObj={id:'cons.escort',text:'Odprowadź konwój ocalałych na '+r.to,target:{kind:'convoy',i:cv.i}}`.

### 6.2 WDZIĘCZNOŚĆ
Klawisz T przy strażniku osady (`free.js:1282`): `else if(e.code==='KeyT'&&nearChief()){const g=gratitude(F.memory,site);F.gratNow=g;storyDialog({who:'chronicle_warden_'+site,name:'Strażnik osady',title:g.planet+' · '+site.split('/')[1],node:'start',tree:g.dlg.tree})}`.

`consChoice(b,'buy:repair'|'buy:light')`: cena z `F.gratNow.services`, efekty identyczne jak `SHOP` Jeźdźca (`free.js:1273`): naprawa `S.hp=100`, zapas `F.sl=100;S.buffs.light=Math.max(S.buffs.light||0,40)`; przy braku materii tekst odmowy jak w `buyItem` (`free.js:1275`). Leczenie przy strażniku ocalonej osady (`habitat.js:331`, +5 HP/s) zostaje jak jest; nastrój `hostile` (`g.heal===false`) można w przyszłości wykorzystać do wyłączenia leczenia, ale wymaga to zmiany w `habitat.js` i decyzji właściciela (to zmiana balansu), więc nie jest częścią tej integracji.

Klawisz 6 (nasiona, `frontier.js:143`) zostaje bez zmian.

### 6.3 DZIEDZICTWO
W `chronWatch` (co 0,5 s; stworzona planeta musi być gotowa, `b.birth>=1`):
```js
for(const p of legacy(F.memory)){const b=defs.find(x=>x.memId===p.id);if(!b||b.birth<1||p.stage<=(b.legacyApplied||0))continue;
  const st=legacyStep(p,b.legacyApplied||0);for(const pr of st.props)F.mkProp(b,pr.kind,V(...pr.dir));
  if(st.msg&&!b.legacyQuiet)msg(...st.msg);b.legacyApplied=st.stage;b.legacyQuiet=false}
```
`F.mkProp(b,kind,dir)` istnieje (`free.js:1529`), dopisuje rekwizyt do `b.built`. Rekwizyt pod wodą zwraca `null` (pomijany).

**Brak w grze:** stworzone planety nie są zapisywane (`F.save`, `free.js:1364–1367`, nie zapisuje `defs`). Pamięć przechowuje pozycję i typ, więc po wczytaniu (§7) integrator odtwarza je: `for(const p of legacyRestore(F.memory)){const pos=V(...p.pos);if(defs.some(b=>b.absT<=0&&pos.distanceTo(b.ctr)<b.R+4600+500))continue;const b=makePlanet(pos,p.type);b.memId=p.id;b.legacyApplied=0;b.legacyQuiet=true}`. Akrecja (5 s, `genesis.js`) odegra się przy starcie; to akceptowalne, ale można też ustawić od razu stan końcowy, jeśli `genesis.js` dostanie taką opcję.

### 6.4 SAGA (sprint II, `motion/saga.js`)

`F.saga=saga(G,F,api)`; `F.saga.update(dt)` w `chronFrame`. Moduł tylko czyta `F.memory` i `F.story`, własny stan trzyma w opcjonalnym polu zapisu `saga` (v4 bez podbicia wersji; brak albo uszkodzenie pola = stan początkowy, reguły w `motion/saga-state.js`). Decyzje w dialogach: następnik `__saga:<decyzja>` → `F.saga.choose()`. Strażnik odwrócony: `b.snub` na istocie. Polana osady na stworzonym świecie: `b.meadow={n,r,col}` (czytają `habitat.js` i `horizon.js`). Rajd aktu I: `r.hold` (piraci czekają na gracza, 150 s) i `r.story`, ustawiane w `chron('forceRaid')`; zwykłe rajdy bez zmian. Testy: `test/chronicle/saga.mjs`, `saga.cjs`, `granie.cjs`.

## 7. Zapis gry (`free.js:1329–1378`)

| Miejsce | Zmiana |
|---|---|
| `free.js:1334` `const SAVE_VERSION=3` | `SAVE_VERSION=4` (`LAYOUT` bez zmian) |
| `free.js:1346` `MIGRATE` | dopisać `3:o=>{o.v=4;o.memory=null;o.story=null;return o}` (stary zapis ładuje się z pustą pamięcią: `F.memory.load(null)` → `{ok:true,reason:'empty'}`) |
| `free.js:1367` w `F.save` (`o.dominion=…;o.echoes=…`) | dopisać `o.memory=F.memory.save();o.story=F.story.save();` |
| `free.js:1374` w `loadSave` (po `F.echoes.load(o.echoes)`) | `const mr=F.memory.load(o.memory);if(!mr.ok&&mr.reason==='future')F.saveLocked=true;if(!mr.ok&&mr.reason!=='future')msg('PAMIĘĆ ŚWIATA','Uszkodzona, zaczyna od nowa');F.story.load(o.story);` |
| koniec `loadSave` (`free.js:1377`) i na starcie bez zapisu | migawki obserwatorów: `F._domPrev=F.dominion.save();F._echoPrev=F.echoes.save();F._killPrev=F.kills;F._rescPrev=F.eco.convoys.map(c=>c.rescued);`, potem `chron(F.story.resume())` i odtworzenie planet (§6.3) |

Kopia zapasowa: istniejący kod `free.js:1372` zapisuje `mer_save_v1_v3` przed migracją v3→v4 (`SKEY+'_v'+o.v`), więc nic nie trzeba dodawać. Zapis z przyszłej wersji pamięci (`reason:'future'`) blokuje nadpisanie tak jak `o.v>SAVE_VERSION` (`free.js:1371`). `intro.js:57` i `mus.js` czytają z `mer_save_v1` tylko `vol`, więc nowe pola ich nie dotyczą.

Rozmiar: pamięć to maks. 300 wpisów (ok. 23 KB JSON przy pełnym rejestrze, zmierzone w teście), poza tym sumy i znaczniki.

**Test do aktualizacji przez integratora:** `test/flota/zapis.cjs:14` i `:26` sprawdzają `v===3` i opis „v1 -> v3". Po zmianie wersji oczekiwanie to 4 (zmiana wersji, nie osłabienie asercji). Warto dopisać tam przypadek „v3 bez `memory` → v4, pamięć pusta, kopia `mer_save_v1_v3`".

## 8. Kolejność integracji (proponowana)
1. §1, §2, §7 (pamięć zapisuje się i wczytuje; test `flota/zapis` na v4).
2. §5 obserwatory pamięci (osady, Echa, konwoje, planety, bossowie).
3. §3, §4 akt I (Orion → Echo 4 → transmisja → rajd → decyzja → Sarga/okruch → Orion → Lewiatan).
4. §6 konsekwencje (WDZIĘCZNOŚĆ bez nowego API; DZIEDZICTWO z odtwarzaniem planet; UCHODŹCY po dodaniu `spawnRefugees`).

Sprawdzenie w przeglądarce (do zrobienia po integracji, niewykonane przez CHRONICLE): przejście aktu I z `?test=1` przez `__M.update` (jak `test/flota/*`), oba wybory, zapis i wczytanie w środku aktu (stan `decision` wraca z dialogiem Wesny), brak nowych `pageerror`.
