# MERIDIAN — HANDOFF (jedno źródło prawdy dla agentów)

Stan: 1.01.2027 (sześć światów i IMPACT, przed odbiorem; §5.0). Ten plik jest jedynym handoffem. CLAUDE.md i AGENTS.md tylko do niego odsyłają. Nie twórz drugiego.
Właściciel: Filip. Pisz po polsku, zwięźle. Zadanie zamykaj dopiero z realnym outputem testów.

## 1. Projekt
**MERIDIAN – Łamacz Światów**: gra 3D w przeglądarce (vanilla Three.js r160, bez bundlera). Live: https://meridian-lamacz-swiatow.netlify.app. Bez brandingu WCEEN.
Pliki: `index.html`, `game.js` (bohater, animacje, kamera), `free.js` (wolny lot, planety, walka), `motion/*.js` (moduły), `assets/`.
Zasady stałe: [MERIDIAN-ZASADY.md](MERIDIAN-ZASADY.md). Stan sprintu: [docs/PRODUCTION-STATE.md](docs/PRODUCTION-STATE.md), raport: [docs/AAA-PRODUCTION-REPORT.md](docs/AAA-PRODUCTION-REPORT.md).

## 2. Gałęzie (stan 1.01.2027)
| Gałąź | Rola |
|---|---|
| `main` | = produkcja (037a122) + dokumentacja. Wdrożenie z innej gałęzi kończy się przesunięciem `main` na wdrożony commit. |
| `sprint-aaa` | **gałąź integracyjna**, najnowszy stan gry (sprint I, II, GODLIKE, studio postaci, płynność, żywe światy, sześć światów, IMPACT). **Commity od sprintu II są tylko lokalne** (`origin/sprint-aaa` = fb40bd8). Następny deploy idzie stąd. |
| `sprint2-levi2, -forge3, -present2, -motion2, -combat2, -saga2, -zielona2` | gałęzie agentów sprintu II w klonach `ws-meridian-*`; w całości scalone do `sprint-aaa`. |
| `godlike-combat, -ring, -orion, -reach, -grawitacja, -polaris, -scalanie` | gałęzie sprintu GODLIKE w klonach `ws-meridian-*` (nova, pantheon, models, bench, forge); w całości scalone, także `godlike-sanktuaria` (models). |
| `studio-miecz, studio-npc, studio-ruch`, `godlike-scalanie` | gałęzie studia postaci w klonach `ws-meridian-*`; w całości scalone. |
| `gf-gfx, gf-lot, gf-las, gf-kreatura, gf-doliny` | grafika, lot, las NEMEI, drapieżnik, kanion i dolina lodowca; klony `C:\dev\ws-meridian-{gfx,lot,las,kreatura}`; w całości scalone przez `godlike-scalanie`. |
| `impact` | etap „Sześć światów” i IMPACT; klon `C:\dev\ws-meridian-nova`; w całości w `sprint-aaa`. Tagi do porównań: `baza-impact` = cc6a64c (sześć światów bez IMPACT), `punkt-zywe-swiaty` = b67058c. |
| `naprawa-charged` | przejrzana: a304fa1, ec095fe, 03371fa mają odpowiedniki w `sprint-aaa`, 0264ebb i 37857ed są nieaktualne. Nic do przeniesienia. Nie scalona i nie usunięta; usunięcie to decyzja Filipa. |
| pozostałe `integracja-*`, `sprint-*`, `glade-naprawy`, `narzedzia-compat`, `poprawki-gry` | zawarte w `sprint-aaa`; tylko historia. |

Kopie robocze agentów: klony `C:\dev\ws-meridian-*` (wpis w `C:\dev\MAPA-FOLDEROW.md`, plik `.agent-lock` z `base= branch= pr=`). Worktree `meridian-frontier` na liście `git worktree list` pochodzi z innego środowiska i nie istnieje na tym komputerze.

## 3. Zasady pracy wielu agentów
1. **Jeden integrator** (sesja główna) scala gałęzie do gałęzi integracyjnej i wdraża. Pozostali agenci niczego nie scalają ani nie wdrażają: oddają gałąź z raportem (commity, testy, ryzyka scalenia).
2. **Jeden agent = jedna kopia robocza (worktree albo klon `ws-*`) i jedna gałąź.** Nikt nie pracuje w `C:\dev\meridian` poza integratorem. `game.js`, `free.js`, `index.html` w głównym katalogu edytuje tylko integrator.
3. **Paczki z ChatGPT / spoza repo:** osobna gałąź od bieżącej gałęzi integracyjnej → `git apply --check <paczka>` (przy błędzie stop i raport) → `git apply` → testy obszaru i regresja → dopiero wtedy scalenie przez integratora.
4. **Nowy klawisz:** najpierw sprawdź listę sterowania w §4. Klawisz zajęty = wybierz inny albo uzgodnij z Filipem. Po dodaniu dopisz go do §4 w tym samym commicie.
5. **Koniec sesji = aktualizacja tego pliku:** §5 (stan: gałąź, ostatni commit), §6 (testy z wynikiem), §7 (następny krok).
6. Push: w sprincie GODLIKE zakaz (zlecenie z 24.12.2026); wcześniej integrator wypychał gałęzie bez pytania (decyzja z 23.12.2026), zawsze bez `--force`. **Deploy** (`node deploy.mjs` / `sh deploy.sh`) wykonuje tylko integrator i tylko na wyraźne polecenie Filipa; po deployu: „Unregister Service Worker + wyczyść cache”.
7. Klucze i tokeny (`.meshykey`, token Netlify, `.env`) nigdy w repo, logach ani wiadomościach. Płatne generacje (Meshy, ElevenLabs) tylko po uzgodnieniu kosztu z Filipem.
8. Usuwanie plików w `C:\dev` wyłącznie przez `C:\Users\filip\.claude\tools\rm-logged.ps1` (dziennik przed usunięciem). Gdy odmówi: stop i pytanie do Filipa.
9. Przed zmianą animacji lub kamery: [docs/ANIMATION-STANDARDS.md](docs/ANIMATION-STANDARDS.md).
10. Bez zmian balansu i działającego miecza bez polecenia. Testy bez zaślepek (`exit 0`) i bez osłabiania asercji.

## 4. Lista sterowania (jedyna; stan `sprint-aaa`)
| Klawisz | Działanie | Gdzie |
|---|---|---|
| Mysz | kamera | game.js |
| W A S D | ruch | game.js, free.js |
| LPM | cięcie / strzał (przytrzymaj: naładowane cięcie) | free.js |
| PPM | celowanie | free.js |
| Kółko, R, 1–4 | zmiana broni; w rozmowie 1–5 = odpowiedź | free.js |
| B; Shift+B | wariant broni; typ planety do stworzenia | free.js |
| Spacja | skok (przytrzymaj: mega skok); w locie krótko = zawis włącz/wyłącz, w zawisie przytrzymaj = w górę | free.js, motion/hover.js |
| Shift | dopalacz / sprint | free.js, game.js |
| Ctrl (L) | wolny chód | free.js |
| **T** | **jedna interakcja zależna od miejsca** (kolejność: strażnik osady, uchodźcy, postacie sagi, dok) i zamknięcie rozmowy | free.js, motion/hints.js |
| W A S D, C w zawisie | precyzyjny ruch; C = w dół (z bronią Stwórcy C działa jak dawniej) | motion/hover.js |
| S w locie | hamowanie | motion/hover.js |
| F krótko / przytrzymane | parowanie / Tarcza Zaćmienia (pierścień Aureola Helios) | motion/aureola.js |
| F+LPM / F+PPM / F+Q | impuls / rzut pierścieniem / Słoneczna Kopuła | motion/aureola.js |
| Środkowy przycisk myszy | namierzenie celu; kółko zmienia cel | motion/aim.js |
| **V przytrzymane** | chwyt skały, lasso na wroga, na poziomie IV planeta | motion/gravity-grip.js, celestial-grip.js |
| V krótko | szarpnięcie | motion/gravity-grip.js |
| V+LPM / V+PPM / V+kółko | rzut / druga skała (na poziomie V planeta) i zderzenie / odległość; do końca do siebie = pancerz ze skał | jw. |
| V tuż przed uderzeniem (ostatnie 0,95 s) | Kradzież Pędu; potem Shift zryw, LPM cięcie, F tarcza, F+LPM fala | motion/gravity-grip.js |
| T w sanktuarium | rozmowa ze strażnikiem; przy astrolabium (Orion) i kompasie (Polaris) sekret | motion/sanctuary.js |
| Dotyk | dodatkowe przyciski RZUT, KOPUŁA, CHWYT; planet dotykiem nie da się chwycić | free.js |
| E | start z planety, odlot z sanktuarium | free.js |
| Tab | Cosmic Blink – mrugnięcie na orbitę planety w celowniku | motion/blink.js |
| Q | Stellar Light (Duch Słońca) | free.js |
| **5** | przytrzymane: koło zdolności (mysz, strzałki albo kółko wybiera, puszczenie lub LPM uruchamia, PPM lub Esc zamyka); krótko: ostatnia zdolność; w rozmowie odpowiedź 5 | motion/ability-wheel.js |
| P lub O → Sterowanie | zmiana klawiszy i przycisków myszy, przytrzymanie albo przełączanie, czułość i martwa strefa pada; zapis `mer_klawisze_v1` | motion/controls.js |
| Pad | lewy drążek ruch, prawy kamera, RT atak, LT celowanie, RB parada / tarcza, LB koło, A skok / zawis, B unik, X interakcja (w zawisie w dół, na planecie przytrzymany: start), Y chwyt, L3 bieg, R3 namierzenie, krzyżak: góra Duch Słońca, dół wariant, boki broń; View mapa, Menu pauza | motion/gamepad.js |
| X / Z / G | Solar Step / Helios Descent / Ascension (cięcie wznoszące) | motion/style.js |
| **G przytrzymane** na ziemi | Słoneczne Pęknięcie: szczelina w gruncie i wybuchy wzdłuż linii ciosu, odnowienie 7 s | motion/style.js, solar-rupture.js |
| Y | unik w walce z Lewiatanem (krótkie przytrzymanie: stan klawisza czytany raz na klatkę) | motion/abyss.js |
| 0 | ustawienie kamery: zbalansowana, taktyczna, dawna, kinowa (także panel Grafika) | game.js, motion/camera-view.js |
| M | mapa konstelacji i cele podróży | atlas.js |
| J; Shift+J | następny świat; odpowiedź na Dominium | motion/frontier.js |
| K | następna osada (na planecie eko) | motion/frontier.js |
| N (przytrzymaj) | przewijanie doby na planecie eko | motion/frontier.js |
| H | pomoc | free.js |
| P, O | pauza i panel Grafika (presety Niska/Średnia/Wysoka/Ultra) | free.js, motion/gfx.js |
| Esc | zamknięcie rozmowy / menu, pominięcie intro | free.js, atlas.js, intro.js |
| F8 | wyciszenie wszystkiego | game.js, atlas.js |
| I | odwrócenie osi Y myszy | game.js |
| L, Enter, Spacja | intro: język, dalej | intro.js |
| 6, 7, 8, C, U, L | skróty z wcześniejszych wersji, działają, ale nie są w podpowiedziach | free.js, motion/frontier.js |
| ` (Backquote) | reżyser QA – tylko `?dev=1`; przy otwartym panelu I = kamera inspekcyjna, O = pomiar stóp, N = bez bloomu i cząstek | motion/director.js |

Kody klawiszy w grze są logiczne; na prawdziwe tłumaczy je `motion/controls.js`, dlatego jest pierwszym importem w `game.js`. Podpowiedzi nauki znikają po użyciu albo trzech pokazaniach (`mer_nauka_v1`). Pad sprawdzono tylko na podstawionym `navigator.getGamepads`, nie na prawdziwym urządzeniu.

Parametry adresu do porównań: `?gfxlab=1` (laboratorium grafiki), `?las=0` (dawny las), `?gfx=low|medium|high|ultra`, `?atmo=0`, `?dayfx=0`, `?proplod=0`, `?perf2=0`, `?warm=0`, `?yard=1` (stocznia testowa, z `?test=1`), `?miecz=stary` (poprzedni miecz), `?kamera=kinowa` (też `zbalansowana`, `taktyczna`, `dawna`; bez zapisu). Sterowanie dotykowe nie było sprawdzane w sprincie II.

## 5. Stan
- `sprint-aaa`, ostatni commit z kodem gry: **c3cfa0a** (późniejsze zmieniają tylko narzędzia i dokumenty). **Produkcja od 2.01.2027: c3cfa0a** (deploy Netlify `6b3843501f51d5a64fdbfbfd`, na polecenie Filipa; `walka/zgodnosc` przeszedł na samej stronie live). Poprzednie: ac14de5, deploy `6b383190e3a1693b09d7c6dd`; 037a122, deploy `6b37f42d85275c9186c865f9`, `sprint-aaa` wypchnięta na GitHuba. Powrót: deploy `6b383190e3a1693b09d7c6dd` (bossowie, bez promienia), `6b37f42d85275c9186c865f9` (1.01.2027) albo starszy `6b293fa4d61a16cb749073af` (21.12.2026). `main` przesunięta na `sprint-aaa` 1.01.2027 (wcześniej 96d48a7 + dokumentacja).
- **Najnowsza paczka do grania:** `_archiwum/MERIDIAN-graj-61db27f.zip` (sprawdzona testami na rozpakowanej grze: 14/14, zero brakujących plików). Nie używać `-6268024` ani `-b6688f7`: brakuje w nich tekstur; we wszystkich starszych paczkach brakuje tekstur sanktuariów. Następne: `_archiwum/MERIDIAN-graj-<commit>.zip` z najnowszego commita `sprint-aaa` (rozpakuj, uruchom `GRAJ.cmd`, potrzebny Node.js). Robią ją `node tools/build-local.mjs` i `node tools/paczka-graj.mjs`. Tag `baza-postac` = ead6ed9, wersja do porównań.
- **Paczka studia postaci:** `_archiwum/MERIDIAN-graj-ead6ed9.zip` (rozpakuj, uruchom `GRAJ.cmd`, potrzebny Node.js); do wdrożenia: `MERIDIAN-build-ead6ed9.zip`. Poprzednia grywalna wersja: `MERIDIAN-graj-e886094.zip`.
- Build lokalny sprintu II: `_archiwum/MERIDIAN-build-b8292fb.zip`. Build GODLIKE: `node tools/build-local.mjs` → `_archiwum/MERIDIAN-build-<commit>.zip`; paczka powstaje z commita tego dokumentu.

### 5.0 Sześć światów i IMPACT (28.12.2026 – 1.01.2027)
- **Sześć światów:** stan punkt po punkcie w [docs/ETAP-SZESC-SWIATOW.md](docs/ETAP-SZESC-SWIATOW.md). Zgodność obrazu broni z trafieniem: [docs/ZGODNOSC-BRONI.md](docs/ZGODNOSC-BRONI.md); stworzenia: [docs/CREATURE-AUDIT.md](docs/CREATURE-AUDIT.md).
- **IMPACT (walka, animacja, efekty):** zasady, skutki dla rozgrywki i narzędzia w [docs/IMPACT.md](docs/IMPACT.md). Wybór warstwy efektów: [docs/VFX-NARZEDZIA.md](docs/VFX-NARZEDZIA.md).
- **Nagrania:** `qa-out/impact/`, spis w `SPIS.md`.

**Dla programistów:**
- na uderzenie reaguj przez `F.impacts.on`; zdarzenie jest wspólnym obiektem, ważnym tylko w czasie wywołania;
- `seeThrough(mat,G)` zmienia `onBeforeCompile` materiału postaci; `clone()` gubi tę zmianę, więc klon owiń ponownie;
- klipy mieczy twórz przez `tools/blender/forge_sword.py`, nie ręcznie; chwila trafienia musi zgadzać się z tabelą `moves` w `motion/duel.js`;
- pomiary i nagrania rób na zasilaczu i bez innych zadań.

### 5.1 Żywe światy, grafika i walka (27.12.2026)
Trzy zlecenia: czucie gry, grafika, żywe światy. Kod z `godlike-scalanie` scalony do `sprint-aaa` po pełnej regresji.

| Obszar | Moduły | Co robi |
|---|---|---|
| Kamera | `motion/camera.js`, `sight.js` | kolizja objętościowa we wszystkich kierunkach; w walce z bestią w gąszczu przesuwa się nad ramię |
| Miecz | `motion/blade-contact.js`, `combat-feel.js` | trafia klinga, krawędź i widoczna fala; ten sam wynik przy 30, 60 i 120 Hz |
| Wrogowie na ziemi | `motion/foe-mind.js` | role, kolejność ataków, zasłona, unik; obrażenia bez zmian |
| Grafika | `gfx-lab.js`, `grade.js`, `skylight.js`, `relief.js`, `daylight.js` | barwy każdego świata, światło nieba, relief, rozmycie ruchu kamery (suwak) |
| Pogoda | `weather-cycle.js` i `habitat.js` | przebieg z ziarna: deszcz, burza, mgła, zamieć, burza piaskowa; mokre powierzchnie; w budynku nie pada |
| Lot | `flight-state.js`, `flight-air.js`, `skim-wake.js`, `cloud-deck.js` | stany i pozy, para w powietrzu, ślad na wodzie, piasku i śniegu, chmury z tunelem za bohaterem |
| Otoczenie | `ground-react.js`, `ground-tracks.js`, `herd.js` | rośliny i woda reagują na bohatera i bestie, ślady stóp, stado pije i ucieka |
| Woda | `water-mirror.js` (morze), `daylight.js` (kałuże i mokry grunt) | odbicie tego, co jest w kadrze, liczone z gotowego obrazu i głębi; poza kadrem kolor nieba |
| Światło nocy i śnieg | `daylight.js` (`moon`, `snow`) | na NEMEI i dzikich planetach noc rozjaśnia tylko ciemne barwy, więc pod koronami widać drogę; oświetlony śnieg trzyma się pod progiem poświaty i nie wypala sylwetki bohatera |
| Doliny | `valley-plan.js`, `valleys.js`, `valley-props.js`, `valley-view.js`, `local-flora.js` | kanion słońca na PIASKOWEJ i dolina lodowca na LODOWEJ, z własną roślinnością i kolizjami |
| Chmury z orbity | `frontier.js`, `free.js` | strzępione brzegi i cień od strony przeciwnej do słońca |

**Zmiana w prowadzeniu bohatera:** lot na dopalaczu nisko nad gruntem trzyma poziom i odpycha się od zboczy, a prędkość gwiezdna włącza się dopiero przy wznoszeniu albo od 760 j. nad gruntem. Dawniej lekko uniesiony nos nad wodą od razu dawał 4300 j./s. Test: `wild/niski-lot`.

**Dla programistów:**
- `F.noSoar=true` wyłącza niski lot; używają go testy porównujące tor ze starym wzorcem;
- chmury z bliska (`cloud-deck.js`) zastępują powłokę planety w promieniu 2700 j.; powłoka gaśnie między 1500 a 2700 j.;
- pojedynczy jasny piksel nie może wejść do poświaty bez ograniczenia (`game.js`), inaczej nad wodą powstają kwadratowe plamy;
- dalekie drzewa NEMEI są jedną siatką, rodzaj w atrybucie `impK`;
- drapieżnik pilnuje swojego terenu (`foe-mind.js`, `wants`): z daleka tylko patrzy, a po 12 s pościgu ponad 125 j. od legowiska rezygnuje, jeśli nikt go nie zranił;
- `F.cast.stocked` mówi, że modele postaci są już wczytane. Test porównujący losowość czeka na tę flagę, bo wczytywanie zużywa liczby losowe;
- start (E) i skok wciśnięte tuż przed dotknięciem ziemi czekają na nią (`F.eBuf` 0,4 s, `F.spBuf` 0,15 s); test `kinetic/bufor`;
- krater (`b.pits`) unieważnia tylko kafle lasu w swoim zasięgu (`nemea-forest.js`, `touched`), a przebudowa ma 3 ms na klatkę; pełna przebudowa kosztowała 118–132 ms przy każdym starcie z NEMEI. Test: `wild/las-nemea` §7;
- kamera zapamiętuje pień po miejscu, nie po numerze w `b.col`: lista kolizji układa się od nowa w biegu (`camera-rig.js`, `same`);
- kryształy i kaktusy dolin przechodzą przez `clearView` (`sight.js`), więc nie zasłaniają bohatera;
- położenie dolin do testów i zrzutów podaje `tools/qa/doliny-miejsce.cjs`.

### 5.0000 Drapieżnik Nemei (27.12.2026)

Nowe ciało dzikich wrogów na planecie z dżunglą: `motion/predator.js`, model z `tools/blender/predator_*.py`. Decyzje, obrażenia i czasy bez zmian. Opis, audyt stworzeń i koszt: `docs/CREATURE-AUDIT.md`; test `walka/drapieznik`.

### 5.0000 Las NEMEI (27.12.2026)
Własne siatki z Blendera (3 olbrzymy, 3 drzewa środkowe, 4 młode, 2 kłody, paprocie, taro, runo, grzyby, głazy), LOD 0–2, impostory i gaje do 4500 j., rozmieszczenie z ziarna, nowe dno ze ścieżką do Matki. Opis i zasady: [docs/TECHNICAL-ART.md](docs/TECHNICAL-ART.md) §9. Porównanie ze starym lasem: `?las=0`.

**Dla programistów:**
- kafel w zasięgu wzroku powstaje w tej samej klatce, bez zegara; ZIELONA rozstawia rośliny wg drogi bohatera (koniec wyskakiwania na wolnym komputerze);
- nie dawaj osobnych kół kolizji na przypory: tworzą kieszenie, w których bohater staje; olbrzym ma okrągły cokół (niski, r ≥ 6), wysokie koło r < 6 to nadal pień;
- pusta grupa InstancedMesh w `habitat.js` jest ukrywana na końcu `update()`, bo three.js płaci za nią także przy 0 egzemplarzy.

### 5.000 Płynność i dopracowanie (26.12.2026)
Przyczyny zacięć, pomiary, przejścia, miecz, promień, kamera i ograniczenia: [docs/SMOOTHNESS-REPORT.md](docs/SMOOTHNESS-REPORT.md).

**Dla programistów:**
- cichej próbki audio na początku `index.html` (`window.__cisza`) nie usuwaj: bez niej Chrome zacina grę w losowej chwili;
- nowe style HUD dopisz do `motion/ui-warm.js`, inaczej pierwsze użycie zatrzyma klatkę;
- numery kości zamienia na Float32 `motion/warmup.js`; atrybuty bywają przeplecione, więc czytaj je przez `getX`…`getW`;
- `tools/bench/przyciecia.cjs` mierzy zacięcia od wejścia na scenę, `test/osada/obsada.cjs` pilnuje, że modele postaci się wczytały;
- w testach nie stawiaj bohatera dalej niż 250 000 j. od środka: pustka go zabija.

### 5.00 Studio postaci (26.12.2026)
Pełny opis, pomiary i ograniczenia: [docs/CHARACTER-REPORT.md](docs/CHARACTER-REPORT.md). Postacie poboczne: [docs/NPC-INWENTARZ.md](docs/NPC-INWENTARZ.md). Modele do ewentualnego zamówienia z kosztami: [docs/MESHY-BRIEF.md](docs/MESHY-BRIEF.md) (nic nie zamówiono).

| Obszar | Zmiana | Gdzie |
|---|---|---|
| Bohater | nowe wagi skóry, chód, bieg, sprint, 8 kierunków, skoki, lądowania, lot | `assets/meridian_hero.glb`, `motion/hero-locomotion.glb`, `motion/hero-flight.glb` |
| Miecz SOL INVICTUS | nowy model i 33 klipy; obrażenia i chwile trafienia bez zmian | `motion/sol-invictus.js`, `motion/sword-stance.js` |
| Stopy i teren | podeszwa na narysowanej siatce; usunięte niewidzialne progi | `motion/terra.js` `ground()`, `motion/sole.js` |
| Kamera | bliżej postaci (`GND_D` 23,5, `GND_H` 7,6); liście przy kamerze się rozrzedzają | `game.js`, `motion/camera.js`, `motion/sight.js` |
| Promień słoneczny | praca ciała; trafienie w teren przez `motion/strike.js` (pełny raycast globu kosztował 20–46 ms na klatkę: nie używaj go w pętli gry) | `motion/helios.js` |
| Strażnicy, osadnicy, zwierzęta | szkielety z nogami, krok z przebytej drogi | `assets/forge/guardians/` |

Źródła Blendera: `%LOCALAPPDATA%\meridian-hero\`, skrypty `tools/blender/`.

### 5.0 Sprint GODLIKE (od 24.12.2026)
| Obszar | Zmiana | Commity |
|---|---|---|
| Obrażenia, HP, celowanie | jedno wejście `F.damage` (punkty siły i wytrzymałość klas w `motion/damage.js`), paski życia, namierzanie | 928aee0, bdaace5, eff8bdd |
| Aureola Helios, zawis | pierścień jako tarcza, rzut, impuls i kopuła (chroni też starszego osady); precyzyjny zawis | 27eeeb1 i scalenie godlike-ring |
| Sanktuaria | komplet dziewięciu (Orion, Polaris, Wielki Wóz, Kasjopeja, Deneb, Lutnia, Regulus, Wolarz, Krzyż Południa): lądowanie, chód, kolizje, rozmowa, sekret, zapis; statki je omijają; kamera zostaje nad taflą morza Kasjopei | 784c2e5, 8cc85ed, b1b554c, 94a2ecf, c95ecae, 34a0cbe, ae8f71e |
| Łuk, Lewiatan | zasięg łuku w promieniach planet, zamiatane kontakty ciał bestii, atak ogonem, nowe obrażenia Lewiatana | 3b076fa, 27eeeb1 |
| Grawitacja | chwyt i rzut skał, Gwiezdne Lasso, zderzenia, Kradzież Pędu; planety: chwyt od poziomu IV, zderzanie od V | 2c21a1e, 5f08191 |

Poziomy mocy (punkty: zabicia + 5 × sojusznik + 12 × boss): II 10, III 30, IV 55, V 90.

**Dla programistów:**
- obrażenia gracza tylko przez `F.damage.apply`; obrażenia bohatera tylko przez `G.hurt(n,źródło,info)` (tarcza działa sama);
- pętle po `G.A` pomijają `o.mine` (skały w chwycie);
- kod, który pamięta pozycje świata przy planecie, trzeba dopisać do `shift()` w `motion/celestial-grip.js`;
- nowe sanktuarium: układ i widok w `motion/sanctuaries/`, wpisy w `LAYOUTS` i `VIEWS`, skrypt `tools/assets/forge_sanct_<id>.py`, punkty w `test/godlike/orion/miejsca.cjs`.

**Balans do oceny Filipa:** Serce Pustki 4200 → 320 HP, okręt-matka ok. 15 cięć, miecz zatrzymuje statki na 0,75 s, Błysk 2,5 × szybszy, Lewiatan (ugryzienie 23, fala i ogon 12, draśnięcie 9), koszty mocy planetarnych.

### 5a. Co zmienił sprint II (24.12.2026)
| Obszar | Zmiana | Commity |
|---|---|---|
| Flota | eskorta dolatuje i pościg się domyka, prekompilacja shaderów; 90/90 kampanii z ziarnem (przed: 72/90) | 5286994, e0182c6, b4d23c1 |
| Lewiatan, ciała niebieskie | atak z zasadzki, salwa naprawdę trafia, skamielina i zgaszona czarna dziura zostają w świecie (20 min czasu gry), asysta grawitacyjna, brak przelatywania przez planety; kamera nie wchodzi w ciało bossa | scalenie levi2, 08b6051 |
| Modele (Blender) | 7 modeli w `assets/forge` (warianty NPC, stado, frachtowiec, satelita, górnik, Duch Słońca); ZIELONA2: 5 kolejnych GLB; źródła .blend w `%LOCALAPPDATA%\meridian-forge3` | 3dd7afd, 5170bb7 |
| Prezentacja | presety grafiki, jedno T, podpowiedzi, dźwięk, HUD | 1c554ac |
| Ruch postaci | 19 klipów `MT_*`, inercjalizacja przejść; lądowanie z biegu: skok pozy 171–178° → 29–51° | 1718a1a |
| Walka | materiałowe trafienia, reakcje, przerwanie ataku; trafienie liczone w widocznym statku; szkody posterunku niezależne od FPS | a1b611f |
| Fabuła | skutki decyzji widoczne w świecie, spotkania poboczne (Olbrzym, Arka Siewna), przepisany akt I; docs/NARRATIVE-BIBLE.md, docs/INTEGRATION-CHRONICLE.md | 8b72e8f |
| ZIELONA i osady | runo, strumień, ruiny, wodospad, światło dnia, LOD; 7 stanów osad, plan dnia mieszkańców, stada | 5170bb7 |
| Integracja | świat bez czarnej dziury zatrzymywał pętlę gry; osada osiada w kraterze (bruk wisiał do 32 j. nad dnem, bohater stał pod nim); licznik kraterów działa ponad 8 | 211d754, d4e8edc |
| Wydajność | przebieg cieni dnia rysuje z tymi samymi światłami co główny render: three nie liczy co klatkę programów wszystkich materiałów (dżungla 90 → 100 FPS, osada 78 → 84). Nowych świateł sceny nie zagnieżdżaj w grupach: przebieg bierze je z dzieci sceny | 8aa8356 |
| Flota | górnik omija czarne dziury i po połknięciu wraca do pracy (odradzał się w dziurze i ginął bez końca) | 7f304bd |
| Dźwięk | muzyka adaptacyjna (22 stany), szyny i limiter, manifest 20 utworów, import nagrań, panel `?audio=1`, stary odtwarzacz `?muzyka=stara`; [docs/AUDIO-DIRECTION.md](docs/AUDIO-DIRECTION.md), [docs/SOUNDTRACK-MANIFEST.md](docs/SOUNDTRACK-MANIFEST.md) | b8292fb |

Zapis (stan po sprincie II): v4, nowe pola `saga` i `osady` są opcjonalne; stare zapisy się wczytują (test chronicle/saga).
Skutki dla rozgrywki do oceny Filipa: walka z Lewiatanem jest trudniejsza przy tych samych HP i obrażeniach (zasadzka 18 obrażeń, celna salwa); trafienie przerywa atak wroga; najazd fabularny czeka na gracza do 150 s; cios mieczem wybiera najpierw najeźdźcę, potem drapieżnika.

## 6. Testy
- Środowisko: `test/README.md`; serwer `node test/serve.mjs <katalog> <port>`, `. env` z NODE_PATH (Playwright), MERIDIAN_CHROME, MERIDIAN_THREE.
- Pełna regresja: `node tools/qa/regresja.cjs <url> --jobs 3 --json plik --log katalog` (testy pracują w katalogu tymczasowym). Uruchamiaj z repo, nie z `git archive`: `forge/run` wymaga `test/compat/node_modules`.
- Flota z ziarnem: `node test/flota/kampania.cjs <url>`; ziarno strony: `MERIDIAN_RNG=<n>`.
- Bot grający prawdziwym wejściem: `test/chronicle/gracz.cjs`.

### 6a. Ostatni przebieg
**IMPACT (1.01.2027):**
| Kod | Zestaw | Wynik |
|---|---|---|
| **ac14de5** (bossowie kampanii) | pełna regresja, 273 testy, 4 naraz | **270/273**. `walka/kontakt`: jak niżej. `audit/ships` i `walka/postoj`: wahania pod obciążeniem, w powtórkach 3/3 na c3cfa0a i 3/3 na bazie cc6a64c |
| **c3cfa0a** (promień) | 13 testów broni i statków | 13/13; pełnej regresji po tej zmianie nie było |
| **61db27f** (końcowy kod gry) | pełna regresja, 272 testy, 4 naraz | **267/272**. `walka/kontakt` i `audit/props`: jak niżej. `forge/run`: uruchomiony z kopii bez `test/compat/node_modules`, walidator modeli czekał na three i przekroczył czas; modele bez zmian. `struct/collapse`: maks. 2,0 ms przy budżecie 1,5 ms (p99 0,20). `nemea/atmo`: jeden shader skompilowany w trakcie gry (216 → 217), przyczyna nieznana. **Powtórka 1.01.2027 23:47, pojedynczo, bez obciążenia: trzy ostatnie 3/3 zaliczone** (`struct/collapse` maks. 1,3 ms, `nemea/atmo` bez nowych shaderów), łącznie zaliczone 270/272. Przyczyna jednorazowej kompilacji w `nemea/atmo` pozostaje nieustalona. Poprawka względem fff4471 dotyczy tylko Słonecznego Pęknięcia i listy plików wydania |
| 61db27f | `walka/pekniecie`, 360 celów na wprost | 0 pominiętych (przed poprawką 4 z 320) |
| fff4471 | pełna regresja, 272 testy, 4 naraz | **267/272**. `walka/kontakt`: niżej. `sunblade/style`: test trzymał G i odpalał Słoneczne Pęknięcie; scenariusz poprawiony na stuknięcie, asercje bez zmian. `audit/props`: różnica poniżej 1% liczby trójkątów, pada też na cc6a64c. `godlike/orion/kolizje`: skok statku konwoju, powtórki 3/3. `godlike/combat/trafienia`: miecz 0 trafień w górnika na 139 ciosów, powtórka przeszła na obu wersjach, przyczyna nieznana |
| **fff4471** | kampania floty, 30 ziaren × 30/60/120 Hz | **90/90** |
| fff4471 i cc6a64c | `biosfera/fleet` w pętli | 33/33 i 21/21; dawnej losowej porażki nie odtworzono, przyczyna nieznana |

`walka/kontakt` sprawdza zasięg East dokładnie na jego granicy (34 j.); baza cc6a64c ma ten sam zasięg, asercja bez zmian.

**Żywe światy (27–28.12.2026):**
| Kod | Zestaw | Wynik |
|---|---|---|
| **2f7d580** (końcowy kod gry) | pełna regresja, 228 testów, 4 naraz | 225/228. `nova/vfx-leaks`: licznik shaderów rósł o 1, gdy obiekt z tła był rysowany pierwszy raz (tak samo na b3ee435); sprawdzanie poprawione, celowy wyciek wykrywa, 8/8. `biosfera/fleet`: pojedynczo 11/11; losowa porażka, zdarza się też na b3ee435 (2 z 9). `wild/doliny`: licznik geometrii całej sceny rósł, gdy obcy obiekt był rysowany pierwszy raz; sprawdzanie wycieku poprawione w ca39ad5 (celowy wyciek wykrywa), 3/3 |
| **2f7d580** | kampania floty, 30 ziaren × 30/60/120 Hz | **90/90** |

**Studio postaci i GODLIKE:**
| Kod | Zestaw | Wynik |
|---|---|---|
| **a4fcaf4** (`gf-las`) | `wild/las-nemea`, `glade/las` (CPU ×2) i 8 dalszych na kodzie końcowym, 19 innych na 19b6b9d; pełna regresja jeszcze nie szła | zielone poza `audit/leaks` i `gfx/rownosc`, które tak samo padają na bazie 713bcc7 |
| **b3ee435** (płynność, końcowy kod gry) | pełna regresja, 204 testy, 4 naraz | **204/204** |
| **b3ee435** | kampania floty, 30 ziaren × 30/60/120 Hz | **90/90** |
| **f4e1d86** (studio postaci, końcowy kod gry) | pełna regresja, 202 testy, 4 naraz | 197/202; `struct/collapse`, `muzyka/muzyka`, `godlike/combat/trafienia` pojedynczo 3/3; `nemea/atmo` i `nova/combat-feel` ruszały przed końcem wczytywania modeli, poprawione (asercje bez zmian): 3/3 i 4/4 |
| **2e676bb** | kampania floty, 30 ziaren × 30/60/120 Hz | **90/90** |
| **e886094** (poprzedni stan do odbioru) | pełna regresja, 194 testy | **194/194** |
| **e886094** | kampania floty, 30 ziaren × 30/60/120 Hz | **90/90** |
| 903d5bb | pełna regresja, 194 testy, 3 naraz | 191/194; `nemea/atmo`, `godlike/combat/trafienia` (26 trafień przy limicie 25), `muzyka/muzyka` puszczone potem pojedynczo: każdy 3/3 PASS, kod i testy bez zmian |
| 903d5bb | kampania floty, 30 ziaren × 30/60/120 Hz | 87/90: ziarno 18, uciekający transportowiec zawracał na napastnika; naprawione w e886094 |
| 1ff9e3a | kampania floty | 90/90 |
| ae8f71e | pełna regresja | 193/193 |
| 081b5ac (przed planetami i sanktuariami poza Orionem; później nie powtórzona) | kampania floty, 30 ziaren × 30/60/120 Hz | 90/90 |

**Sprint II (24.12.2026):**
| Kod | Zestaw | Wynik |
|---|---|---|
| b8292fb (z muzyką) | pełna regresja | 139/140; `struct/collapse` przekroczył budżet czasu przy 3 testach naraz (2,2 ms / 1,5 ms), osobno 3/3 PASS (0,2–0,5 ms) |
| 7f304bd (przed muzyką) | pełna regresja | 137/137 |
| 7f304bd | kampania floty, 30 ziaren × 30/60/120 Hz | 90/90 |

Kampanii floty nie powtórzono po scaleniu muzyki: muzyka tylko czyta stan gry, a testy floty działają z wyłączoną muzyką.

Nie wchodzą do regresji: `genesis/check` (stara liczba dachów, pada też na wersji sprzed sprintu), `sunblade/target` (plik `motion/test-only.glb` nigdy nie był w repo), `terra-orbity.mjs` i `dominion/sim.cjs` (osobne wywołanie, test/README.md).

### 6b. Wydajność
**IMPACT, cc6a64c → fff4471 (31.12.2026),** `tools/bench/gfx-ab.cjs`, 1920×1080, RTX 5060 Laptop, obie wersje na przemian, obce obciążenie procesora ok. 20%:

| Scena | Ustawienie | klatka ms: mediana / p95 / p99 / maks. | CPU ms | GPU ms | wywołania | trójkąty mln |
|---|---|---|---|---|---|---|
| Las ZIELONEJ | Wysoka | 7,0 / 13,9 / 14,0 / 20,8 → 7,0 / 13,9 / 14,0 / 20,8 | 6,7 → 6,8 | 6,4 → 6,5 | 395 → 406 | 4,6 → 4,6 |
| Walka | Wysoka | 7,0 / 13,9 / 14,0 / 20,9 → 7,0 / 13,9 / 14,0 / 14,1 | 6,8 → 7,1 | 7,5 → 8,0 | 306 → 306 | 4,7 → 4,7 |
| Osada NEMEI | Wysoka | 6,9 / 7,1 / 13,9 / 14,0 → 6,9 / 7,1 / 13,9 / 14,0 | 6,0 → 6,0 | 6,8 → 6,8 | 281 → 281 | 4,3 → 4,3 |
| Lewiatan | Wysoka | 6,9 / 7,1 / 13,9 / 20,8 → 6,9 / 7,1 / 13,8 / 27,8 | 5,1 → 4,9 | 4,7 → 4,8 | 295 → 268 | 3,3 → 3,3 |
| Lot | Wysoka | 6,9 / 7,1 / 7,1 / 14,0 → 6,9 / 7,1 / 7,1 / 13,9 | 3,8 → 3,9 | 3,3 → 3,8 | 166 → 166 | 2,1 → 2,1 |
| Zniszczenie planety | Wysoka | 6,9 / 7,1 / 7,1 / 13,9 → 6,9 / 7,1 / 7,1 / 14,0 | 4,4 → 4,5 | 4,5 → 4,4 | 254 → 246 | 2,5 → 2,5 |
| Las ZIELONEJ | Ultra | 7,0 / 13,9 / 14,0 / 27,7 → 7,0 / 13,9 / 14,0 / 27,7 | 6,9 → 7,0 | 8,1 → 8,1 | 422 → 443 | 4,9 → 4,9 |
| Walka | Ultra | 13,9 / 14,0 / 14,1 / 34,7 → 13,8 / 14,0 / 20,7 / 27,7 | 7,1 → 7,6 | 11,4 → 11,4 | 309 → 337 | 5,6 → 5,7 |
| Osada NEMEI | Ultra | 13,7 / 14,0 / 14,0 / 20,7 → 13,8 / 14,0 / 14,0 / 14,2 | 6,3 → 6,3 | 10,2 → 10,4 | 295 → 295 | 5,1 → 5,1 |
| Lewiatan | Ultra | 6,9 / 7,1 / 7,1 / 14,0 → 6,9 / 7,1 / 7,1 / 13,9 | 5,1 → 4,8 | 5,9 → 6,0 | 257 → 256 | 3,3 → 3,3 |
| Lot | Ultra | 6,9 / 7,1 / 7,1 / 7,3 → 6,9 / 7,0 / 7,1 / 7,1 | 3,7 → 3,9 | 3,7 → 4,1 | 167 → 165 | 2,1 → 2,1 |
| Zniszczenie planety | Ultra | 6,9 / 7,1 / 7,3 / 14,1 → 6,9 / 7,1 / 7,2 / 14,0 | 4,6 → 4,8 | 5,3 → 5,3 | 253 → 245 | 2,5 → 2,5 |

- To jeden czysty przebieg na wersję. Kolejne rundy zaburzyły praca na baterii i zadania innych sesji, więc nie weszły do tabeli; w nich też żadna wersja nie była stale wolniejsza.
- Osada powtórzona pięć razy na przemian (1.01.2027, „Wysoka”): mediana CPU 8,7 → 7,4 ms, rozrzut większy niż różnica.
- Nagrania scen walki: jedyna klatka powyżej 50 ms to start walki w kosmosie, 118 ms, taka sama na cc6a64c.

**Żywe światy (27.12.2026), wolny komputer, RTX 5060 Laptop, ekran 145 Hz.** Trzy wersje na przemian, po 3 przebiegi (`tools/bench/run.cjs`, 1920×1080, „Wysoka”), mediana; ead6ed9 / b3ee435 / 95cf45a:

| Scena | kl./s | CPU ms | GPU ms | najdłuższa klatka ms |
|---|---|---|---|---|
| Dżungla ZIELONEJ | 143 / 142 / 142 | 5,6 / 5,7 / 5,8 | 4,5 / 4,7 / 6,1 | 21 / 21 / 21 |
| Osada NEMEI | 141 / 142 / 143 | 5,6 / 5,7 / 5,1 | 5,5 / 5,5 / 6,6 | **62 / 14 / 14** |
| Obrona osady | 140 / 142 / 140 | 5,7 / 5,7 / 5,5 | 5,8 / 5,9 / 6,7 | **111 / 14 / 14** |
| Lewiatan | 142 / 144 / 143 | 5,0 / 4,9 / 5,2 | 3,4 / 3,6 / 4,4 | **62 / 14 / 14** |

- Spadek z poprzedniego raportu (obrona 93 → 85, Lewiatan 110 → 105 kl./s) nie powtarza się na wolnym komputerze: CPU i GPU obu wersji są takie same. Przyczyną było obciążenie komputera innymi zadaniami.
- Nowa grafika kosztuje 0,8–1,6 ms GPU; CPU bez istotnej zmiany.
- Od wejścia na scenę (`przyciecia.cjs`, 4 przebiegi na wersję): najdłuższa klatka ead6ed9 / b3ee435 / 95cf45a: osada 56–61 / poniżej 33 / 42–49 ms, obrona 118 / poniżej 33 / 35 ms, Lewiatan 56 / poniżej 33 / poniżej 33 ms. Dwie klatki 42–49 ms w osadzie to przylot i przestawienie bohatera przez test: las w zasięgu wzroku powstaje w jednej klatce.
- Pierwszy start z NEMEI: klatka 118–132 ms w wersjach z nowym lasem → 42–49 ms w 2f7d580 (b3ee435: 42 ms). Krater unieważniał wszystkie kafle lasu naraz.
- W ostatnich nagraniach (gra i zapis filmu jednocześnie) żadna klatka nie przekracza 50 ms, średnio 94–141 kl./s.

Ustawienia grafiki, `tools/bench/gfx-ab.cjs`, 5 rund na przemian; klatka p95 / p99 i mediana GPU w ms:

| Scena | Niska | Średnia | Wysoka | Ultra |
|---|---|---|---|---|
| Las NEMEI | 7,0 / 7,1 / 3,9 | 7,0 / 7,1 / 5,2 | 7,0 / 7,1 / 6,7 | 13,9 / 14,0 / 8,1 |
| Osada | 7,1 / 7,1 / 3,8 | 7,1 / 7,1 / 5,0 | 7,1 / 7,1 / 6,5 | 13,9 / 14,0 / 7,5 |
| Walka | 7,1 / 7,1 / 4,3 | 7,1 / 13,8 / 5,5 | 7,1 / 13,8 / 6,7 | 13,9 / 14,0 / 8,6 |
| Kanion | 7,1 / 13,9 / 2,8 | 13,8 / 14,0 / 4,3 | 13,9 / 14,0 / 5,5 | 13,8 / 14,0 / 6,8 |
| Dolina lodowca | 7,1 / 7,1 / 2,8 | 7,1 / 13,8 / 4,6 | 7,1 / 13,9 / 5,9 | 7,1 / 13,9 / 7,4 |
| Niski lot | 7,1 / 7,1 / 3,9 | 7,1 / 7,1 / 5,0 | 7,1 / 7,1 / 6,5 | 13,9 / 13,9 / 7,3 |
| Lewiatan | 7,1 / 7,1 / 3,3 | 7,1 / 7,1 / 4,1 | 7,1 / 7,1 / 4,5 | 7,1 / 7,1 / 5,6 |
| Lot w kosmosie | 7,1 / 7,1 / 1,2 | 7,1 / 7,1 / 1,6 | 7,1 / 7,1 / 2,1 | 7,1 / 7,1 / 2,9 |

Cel dla „Wysokiej” (średnio co najmniej 60 kl./s, p95 < 20 ms, p99 < 33 ms) spełniony w każdej scenie.

**Las NEMEI (27.12.2026), 713bcc7 → a4fcaf4,** 1080p, „Wysoka”, na przemian. Komputer był zajęty innymi sesjami, więc obok median z 5 rund podany jest najspokojniejszy przebieg:

| Scena | CPU ms, mediana | CPU ms, najspokojniej | GPU ms, mediana | wywołania | trójkąty |
|---|---|---|---|---|---|
| Marsz | 5,4 → 7,2 | 4,6 → 5,1 | 10,1 → 8,1 | 247 → 260 | 6,2 → 4,1 mln |
| Przelot | 6,2 → 8,4 | 4,8 → 5,7 | 10,0 → 7,8 | 246 → 274 | 5,8 → 4,5 mln |

Mediany CPU przekraczają cel +0,5 ms; trzeba powtórzyć pomiar na wolnym komputerze. Klatki > 50 ms (marsz / przelot): 28 / 12 → 4 / 4; w osobnym przebiegu z podziałem czasu ani jednej takiej klatki nie dał kod lasu, poza przeniesieniem bohatera w teście (80–100 ms, raz).

**Płynność (26.12.2026), ead6ed9 → b3ee435:** najdłuższa klatka: osada 83 → 42 ms, obrona 139 → poniżej 33 ms, Lewiatan 77 → 35 ms; po zmianach zero klatek powyżej 50 ms. Średnia: osada bez różnicy, obrona 93 → 85, Lewiatan 110 → 105 kl./s; powtórzone na wolnym komputerze bez różnicy (tabela wyżej).

**Studio postaci (26.12.2026):** bez spowolnienia wobec ece5aeb; tabela w [docs/CHARACTER-REPORT.md](docs/CHARACTER-REPORT.md).

**Stan do odbioru: 96d48a7 (produkcja) → 903d5bb (25.12.2026).** Na przemian, 3 rundy, Chrome headless 1920×1080, RTX 5060 Laptop, 12 s na scenę, mediana rund; w nawiasie rozrzut najdłuższej klatki.

| Scena | FPS | p95 ms | p99 ms | najdłuższa klatka ms |
|---|---|---|---|---|
| Lot | 78 → 79 | 20,9 → 20,9 | 21,0 → 27,5 | 35 → 35 |
| Dżungla | **77 → 59** | 20,9 → 27,7 | 27,9 → 35,3 | 42 → 49 |
| Osada | 42 → 53 | 34,8 → 27,9 | 41,8 → 55,6 | **70 → 208** (57–70 → 76–235) |
| Obrona osady | 38 → 43 | 34,8 → 34,7 | 55,5 → 41,7 | 542 → 292 (438–632 → 229–312) |
| Lewiatan | 57 → 61 | 27,7 → 27,8 | 28,0 → 29,2 | 257 → 229 (229–333 → 188–237) |
| Cięcie naładowane | 67 → 77 | 21,0 → 27,7 | 27,9 → 28,0 | 667 → 42 (347–674 → 35–49) |
| Rozcięcie planety | 71 → 77 | 21,0 → 21,0 | 27,9 → 27,8 | 410 → 42 (313–549 → 42–439) |

Zimny start (pierwsze 15 s, pusta pamięć shaderów) i gra rozgrzana (35.–55. s), `tools/bench/start.cjs`, po 3 przebiegi na przemian, mediana:

| | produkcja | 903d5bb |
|---|---|---|
| kliknięcie → gra | 3,2 s | 3,1 s |
| zimny: FPS / p95 / p99 | 74 / 14,0 / 21,0 | 71 / 14,1 / 69,5 |
| zimny: najdłuższy blok | 3076 ms | 2410 ms |
| ciepły: FPS / p95 / p99 | 71 / 21,1 / 28,1 | 69 / 21,5 / 28,2 |
| ciepły: najdłuższa klatka | 764 ms (611–1049) | 145 ms (125–153) |

- Klatka 604 ms: wczytywanie po kliknięciu startu (kompilacja shaderów i wysyłka tekstur). Zostaje w zimnym starcie jako jeden blok 2,3–3,5 s i kilka klatek 100–700 ms.
- Przycięcie 146 ms w locie (ok. 50. s): budowa strefy planety, ok. 124–148 ms JavaScriptu, 16 tekstur i 2 programy w jednej klatce. Do rozłożenia na klatki.
- Osada: klatka 76–235 ms w pierwszych sekundach pomiaru; długie zadania JS mają najwyżej ok. 90 ms, reszta leży poza JavaScriptem (przyczyna nieustalona). Tak samo Lewiatan, ok. 7. s, 188–237 ms.
- Tworzenie planety: ok. 200–220 ms.

**Starszy pomiar:**
**GODLIKE wobec produkcji (25.12.2026):** 96d48a7 → ae8f71e, na przemian, 3 rundy, Chrome headless 1920×1080, 12 s na scenę, mediana rund. Komputer nie był wolny (obciążenie CPU 54–67% w przebiegach nowej wersji, obca przeglądarka automatyczna w tle), rundy różnią się nawet o 40%: małych różnic nie interpretuj.

| Scena | FPS | klatka p99 ms | najdłuższa klatka ms | CPU mediana ms |
|---|---|---|---|---|
| Lot | 103 → 100 | 14 → 15 | 28 → 21 | 6,8 → 8,3 |
| Dżungla | 101 → 83 | 20 → 28 | 42 → 139 | 6,9 → 10,5 |
| Osada | 82 → 81 | 28 → 28 | 49 → 188 | 9,1 → 10,4 |
| Obrona osady | 71 → 68 | 28 → 28 | 278 → 229 | 10,8 → 11,7 |
| Lewiatan | 82 → 78 | 21 → 21 | 194 → 84 | 8,0 → 10,5 |
| Cięcie naładowane | 81 → 67 | 28 → 35 | 299 → 65 | 6,8 → 12,3 |
| Rozcięcie planety | 83 → 97 | 21 → 21 | 347 → 35 | 7,0 → 8,7 |
| Sanktuarium Oriona (tylko nowa) | 95 | 21 | 42 | 8,8 |

- Do naprawy: w dżungli i osadzie w każdej z 3 rund jest jedno przycięcie 111–236 ms, 2–4 s po rozpoczęciu pomiaru; produkcja go nie ma (najwyżej 69 ms). W części rund nie ma wtedy długiego zadania JS, przyczyna nieustalona.
- Watchdog zgłosił HANG 8 s raz w produkcji (Lewiatan) i raz w nowej wersji (cięcie naładowane). W obu przypadkach najdłuższe zadanie wątku gry w całym przebiegu miało 1,6 i 2,5 s, więc pętla nie stała 8 s. Trzeci taki sygnał: sanktuarium, runda 3 (w oknie pomiaru najdłuższa klatka 35 ms).
- Wersje sprzed sprintu mierz z `--bez-test`: 96d48a7 z `?test=1` staje na „F is not defined” (gracze tego parametru nie używają).

**Sprint II:**
Chrome headless, 1920×1080, RTX 5060 Laptop, ekran ok. 145 Hz, preset domyślny, mediana 3 przebiegów po 12 s; przed = fb40bd8, po = 8aa8356. Zamrożeń: 0.

| Scena | FPS | klatka p99 ms | CPU mediana ms | GPU p95 ms |
|---|---|---|---|---|
| Lot | 126 → 121 | 14,0 → 14,0 | 6,2 → 6,9 | 6,4 → 5,3 |
| Prędkość maksymalna | 132 → 129 | 14,0 → 14,0 | 4,9 → 5,4 | 6,6 → 6,2 |
| Dżungla | 119 → 100 | 14,0 → 14,2 | 7,3 → 8,9 | 6,5 → 8,4 |
| Osada | 92 → 84 | 20,9 → 20,9 | 10,4 → 11,5 | 9,1 → 9,4 |
| Obrona osady | 82 → 88 | 20,9 → 21,0 | 11,7 → 9,9 | 9,9 → 10,2 |
| Lewiatan | 107 → 96 | 14,0 → 14,1 | 7,9 → 8,9 | 7,2 → 7,4 |
| Cięcie naładowane | 111 → 106 | 14,1 → 14,1 | 7,1 → 8,2 | 10,5 → 6,6 |
| Rozcięcie planety | 119 → 113 | 14,0 → 14,0 | 6,8 → 8,1 | 10,1 → 5,6 |
| Tworzenie planety | 141 → 140 | 13,8 → 13,9 | 5,5 → 5,7 | 4,0 → 3,9 |
| Odłamki | 121 → 115 | 14,0 → 14,0 | 7,6 → 8,0 | 7,8 → 5,2 |

Koszt sprintu to głównie CPU nowej treści. Dżungla dostała przebieg cieni słońca, którego wcześniej nie miała. Pojedyncze najdłuższe klatki: Lewiatan 83 ms (przed: 20 ms), osada 49 ms (28 ms).

**Kontrola na przemian (fb40bd8 i b8292fb z muzyką, 4 rundy):** komputer zwalniał w trakcie pomiaru, więc wiarygodna jest głównie pierwsza runda: lot 136 → 141, dżungla 140 → 127, osada 132 → 129, obrona osady 118 → 121, Lewiatan 137 → 131 FPS; najdłuższa klatka z Lewiatanem 21 → 49 ms. Różnice z tabeli wyżej są w części szumem; wersje porównuj tylko na przemian. Osobne przebiegi z muzyką i bez niej (dżungla 128 i 128, obrona 125 i 113 FPS) nie pokazały kosztu muzyki.

### 6c-000. Nagrania etapu „Żywe światy” (`qa-out/zywe-swiaty/final-2f7d580/`, poza gitem)
Osiem ujęć i zestawienie przed/po; spis i czasy w `SPIS.md` w tym folderze. Ponowne nagranie: `SCENY=./sceny-swiaty.cjs|./sceny-doliny.cjs|./sceny-walka.cjs node tools/qa/nagraj.cjs <url> <scena> plik.mp4`; zrzuty `node tools/qa/kadry.cjs <url> <folder> --only <nazwy>`.

### 6c-00. Nagrania etapu płynności (`qa-out/plynnosc/`, poza gitem)
Spis w [docs/SMOOTHNESS-REPORT.md](docs/SMOOTHNESS-REPORT.md).

### 6c-0. Nagrania studia postaci (`qa-out/postac/`, poza gitem)
Spis w [docs/CHARACTER-REPORT.md](docs/CHARACTER-REPORT.md). Ponowne nagranie: `SCENY=./sceny-postac.cjs node tools/qa/nagraj.cjs "<url>/?dev=1" <scena> plik.mp4`.

### 6c. Nagrania do odbioru (`qa-out/odbior/`, poza gitem, 1920×1080, kod 903d5bb; film 07 z e886094)
Osiem ujęć bez montażu (`tools/qa/nagraj.cjs`), do każdego `.json` z dziennikiem, ułatwieniami i czasami klatek; kadry w `kadry/`; opis i ocena w `ODBIOR.md`.

### 6c-2. Starsze nagrania GODLIKE (`qa-out/godlike/demo/`, poza gitem i buildem, 1280×720, bez dźwięku)
| Plik | Treść |
|---|---|
| 01-walka | walka (wycięte 17 s bezczynności) |
| 02-blok-lewiatana | tarcza zatrzymuje szarżę |
| 03-pierscien-tarcza | rzut, impuls, kopuła; trafienia wywołuje skrypt |
| 04-zawis-rozmowa | zawis obok rozmówcy, początek i koniec rozmowy |
| 05-sanktuaria-ladowanie-orion | wszystkie dziewięć; bohater nietykalny; nagrane przed poprawką kamery Kasjopei (ok. 1 s ujęcia spod wody) |
| 06-asteroidy | chwyt, rzut, zderzenie, lasso, Kradzież Pędu |
| 07-planety | chwyt, zderzenie, rzut |
| 08-luk-z-orbity | łuk z orbity |
| 09-lewiatan | walka z bestią |

### 6d. Materiał sprintu II (`qa-out/sprint2/final/`, poza gitem i buildem, bez dźwięku)
| Plik | Treść |
|---|---|
| 01-demo-rozgrywki.mp4 | 116 s jednego ujęcia: lot, rozcięcie ZIELONEJ, Lewiatan, NEMEA, rozmowa, obrona osady, krater, SARGA. Steruje bot zdarzeniami klawiszy i myszy, bez nietykalności i teleportów poza klawiszem J (`tools/qa/demo.cjs`) |
| 02-animacja-przed-po.mp4 | chód, zwroty, hamowanie, lot |
| 03-walka-vfx-przed-po.mp4 | naładowane cięcie, łuk, promień |
| 04-swiat-przed-po.mp4 | dżungla, osada, woda, wejście w atmosferę |
| 05-lewiatan-przed-po.mp4 | faza II |
| 06-zniszczenia-przed-po.mp4 | rozcięcie planety, zawalenie posterunku |

„Przed” = fb40bd8. Najmniej widoczne różnice: rozcięcie planety i posterunek (były gotowe przed sprintem), zmiana broni, hamowanie.

## 7. Ograniczenia i następny krok
**Następny krok (1.01.2027):** odbiór etapów „Sześć światów” i IMPACT przez Filipa: `qa-out/impact/SPIS.md` i `qa-out/swiaty/SPIS.md`, potem gra.
**Do decyzji Filipa:** statki strzelają do bohatera, ale nie ranią; fala naładowana rani cele nad i pod widocznym łukiem; kula trafień statku większa od kadłuba (docs/ZGODNOSC-BRONI.md). Naprawione 2.01.2027 na polecenie Filipa: niewidoczny punkt po śmierci Apepa oraz ciało Fenrira bez kolizji (`walka/bossy-styk`), promień trafiający tylko osią (`walka/zgodnosc`).
**IMPACT i sześć światów, znane słabości:**
- z kamery gry bohater jest mały, a smuga ostrza cienka; łuk światła pojawia się ok. 0,1 s po zetknięciu; peleryna bywa prześwietlona;
- drapieżnik w wysokiej roślinności jest słabo widoczny;
- prześwit nie obejmuje latających, bossów ani elementów osady;
- świeży start zatrzymuje obraz na ok. 4 s, pierwsza klatka kampanii trwa 0,8–1,0 s, start walki w kosmosie ma klatkę 118 ms; wszystko tak samo przed IMPACT;
- dźwięk oceniony tylko pomiarem, nie słuchem;
- NEMEA: uproszczona skała wodospadu, daleka trawa i płyty ziemi; w głębi lasu noc bardzo ciemna; osada zniszczona i odbudowana nieobejrzana;
- w niskim locie pod bohaterem widać ciemny wielokąt (LODOWA, PIASKOWA; tak samo na cc6a64c), PIASKOWA ma płaskie płyty piasku, na LODOWEJ ciemna ściana wyskakuje z mgły;
- stożek SARGI wygląda z zewnątrz jak kopiec; z orbity dżungla nie odróżnia się od innych lasów;
- kampania floty i testy na baterii trwają kilka razy dłużej i przekraczają limity czasu.

**Żywe światy, czego nie ma albo nie sprawdzono:**
- nowe ciało ma tylko drapieżnik NEMEI (jego klipy ugryzienia i pazurów nie są jeszcze używane, ogon nie ma kolizji); wrogowie na innych planetach i zwierzęta mają stare modele;
- pełny nowy las ma tylko NEMEA; ZIELONA dostała światło, wodę i pogodę, PIASKOWA i LODOWA po jednej dolinie;
- walka w powietrzu: poprawiono tylko celownik i szybkość pocisku Błysku w locie; nowych wrogów ani manewrów bojowych nie ma;
- krótkie odcinki, w których bohater blaknie na tle mgły: lot pod słońce na LODOWEJ i zamieć na VELINIE;
- kamera czasem ustawia się wysoko nad bohaterem, gdy stoi on tuż przy ścianie domu albo w gęstwinie;
- z wysokości widać ciemniejsze plamy koron, a gałęzie potrafią wejść w brzeg kadru;
- dźwięki kroków, wiatru, trafień i drapieżnika sprawdzono tylko pomiarami, nikt ich nie odsłuchał; inne postacie nie mają kroków;
- pad sprawdzono tylko na podstawionym urządzeniu;
- bot w demie nie zagrał idealnego uniku ani idealnego bloku; sprawdzają je tylko testy walki.
**Następny krok:** odbiór postaci przez Filipa (film `meridian-minuta-bez-efektow`, potem gra). Długie klatki w osadzie, obronie i u Lewiatana usunięte (docs/SMOOTHNESS-REPORT.md). Dalej: spadek średniej liczby klatek w obronie i u Lewiatana, kamera przy ścianach domów, wady obrazu z listy niżej. Księżyce i nowe moce są wstrzymane decyzją Filipa.
**Decyzja Filipa:** żadna z próbek A, B, C na razie nie wchodzi do gry; nie usuwać, nie generować nowych (`qa-out/godlike/muzyka-proby/`).
**GODLIKE, NOT IMPLEMENTED:** Corona Prison; księżyce dla poziomu III (w grze nie ma księżyców); rozrywanie wroga między dwoma polami grawitacji; skutki fabularne zderzeń planet; głosy postaci sagi; nowa ścieżka dźwiękowa; chwyt planet dotykiem.
**Do poprawy po odbiorze:** wydajność dżungli, przycięcie w osadzie, kuter z bliska (prosta bryła), skała i piana wodospadu, liście i drapieżniki zasłaniające kamerę, NEMEA z wysokości (jednolita zieleń, mgła; las poprawiony na `gf-las`, światło w `gf-gfx`).
**GODLIKE, ograniczenia:** rany planet i odnowienie mocy (180 s) nie są w zapisie; planety w chwycie się nie obracają; osada na planecie, która przetrwała zderzenie, zachowuje budynki; odłamki zderzenia są tylko obrazem; brak skutków fabularnych zderzeń; sople Polaris bez osobnych kolizji; tarcza zasłania tylko stronę, w którą patrzy bohater (cios ogonem z boku przechodzi, unik Y); impuls F+LPM nie sięga Lewiatana po zablokowanej szarży; przy Krzyżu Południa południowy filar stoi na linii podejścia od południa; pamięć JS rośnie ok. 0,1–0,2 MB na wizytę w sanktuarium (przyczyna nieustalona).

**Ze sprintu II:**
- Gra jest ograniczona przez CPU, presety prawie nie zmieniają liczby klatek w 1080p. Największy zysk: macierze świata ok. 3 tys. obiektów i `projectObject` (docs/BENCHMARK.md).
- Fala naładowana blada na PIASKOWEJ; wrak ogólny; nowe postacie sagi bez głosu; namioty obozu bez kolizji; rzeka w osadzie nie reaguje na krater; modele FORGE3 bez LOD.
- Po zmianie `leviathan.glb` uruchom ponownie `forge_leviathan.py`.
- Deploy `sprint-aaa` na polecenie Filipa, potem przesunięcie `main` na wdrożony commit.
- Dźwięk: miks i przejścia nieodsłuchane przez człowieka; brak 20 nowych utworów; autor i licencja 5 obecnych nagrań niepotwierdzone.
- Dalej: CPU w dżungli i osadzie, skok klatki 83 ms w walce z Lewiatanem, głosy postaci sagi (płatne, po zgodzie), sterowanie dotykowe, efekt fali na jasnym tle.
