# MERIDIAN – Łamacz Światów
**Raport stanu projektu i instrukcja pracy** · stan na 18.12.2026. Najnowszy etap (26.12.2026): [docs/SMOOTHNESS-REPORT.md](docs/SMOOTHNESS-REPORT.md), stan prac: [MERIDIAN-HANDOFF.md](MERIDIAN-HANDOFF.md)

Live: https://meridian-lamacz-swiatow.netlify.app · repo lokalne: `C:\dev\meridian` (bez commitów i remote'a) · ostatni deploy: `6b254fdb…` (Helios + Konstelacje + poprawka melee)

---

## 1. Czym jest projekt

Przeglądarkowa gra 3D (vanilla Three.js r160, styl komiksowy / toon), następca „Mandatu Niebios". Vibe Silver Surfera i komiksów Marvel/DC: bohater **Meridian** leci przez kosmos, niszczy planety i potwory, rozmawia z istotami zamieszkującymi konstelacje. Bez brandingu Fundacji WCEEN w grze. Modele 3D z Meshy, głosy i dźwięki z ElevenLabs.

## 2. Progres (co jest zrobione)

| Obszar | Stan |
|---|---|
| Lot swobodny, lądowanie, chodzenie po planetach (ZIELONA, LODOWA, PIASKOWA) | działa |
| Ruch bohatera: chód z fazą zależną od dystansu, bieg, sprint, hamowanie | działa (Helios) |
| Kontakt stóp z terenem (IK nóg, dopasowanie miednicy i podeszwy do nachylenia) | działa, bez blokady stopy w fazie podporu |
| Broń: miecz (combo), łuk astralny, Solar Cleave, Cosmic Bolt (3 stopnie), czarna dziura | działa |
| Melee niszczy skały i debris (poprawka z dziś) | wdrożone |
| NPC konstelacji ze szkieletami i gestami (9 postaci) | działa |
| Bossowie szkieletowi: Apep, Fenrir, Leviathan | stany przetestowane, wizualnie niezweryfikowane |
| Orbity: 550 asteroid, 5 komet, 340 sztuk szczątków | działa |
| Intro filmowe, muzyka, głosy | działa |
| Zapis stanu, zadania, reputacja, dialogi | działa |
| **Żywy kosmos: stacje, statki, satelity, brama (w budowie)** | w trakcie, patrz pkt 8 |

## 3. Mechanika

- **Lot:** swobodny po sferach świata, prędkość i boost, tryb lądowania na planecie, pływanie, cumowanie do statków i wraków (klawisz E).
- **Walka:** cztery bronie przełączane R lub 1–4. Cosmic Bolt (klawisz B) ma trzy stopnie: Korona, Protuberancja, Supernowa; wyższe odblokowują się po 3 i 8 zabójstwach. Solar Cleave tnie falą słoneczną; mała czarna dziura wsysa statki i asteroidy.
- **Cele:** statki, bestie, bossowie, skały, szczątki. Skały pękają jak od pocisku, debris rozpryskuje się cząsteczkami.
- **Zadania:** typy `kill`, `ice` (próbki lodu), `nav` (punkty nawigacyjne). Zleca je gwiazda matka; nagroda to reputacja i perki (np. szlak Ursy).
- **Rozmowy:** klawisz T przy istocie; drzewka dialogowe z wyborem, przyrost zażyłości, sojusz, sklep (Jeździec).
- **Pomoc w grze:** H. Pauza: P. Tryb specjalny: Q.
- **Zasada balansu:** nie zmieniamy balansu ani działającego miecza bez polecenia.

## 4. Postacie

- **Meridian:** bohater w białej, gładkiej masce bez twarzy, herb piersiowy zmierzch + słońce, zbroja ze zmierzchu, ostrze ze złotego promienia.
- **Gwiazdy matki konstelacji (NPC):** Ursa (niedźwiedź na lodowym tronie), Orion (olbrzym z pasem), Lyra, Cygnus, Leo, Crux, Cassio, Polaris i Jeździec (kupiec z Wolarza). Każdy ma osobowość, kwestie losowe, drzewko dialogu, własny głos i szkielet z gestami. Słabsze gesty wg autora paczki: Kasjopeja, Ursa, Lyra.
- **Bossowie („Pierwotni"):** Apep, Pożeracz Światła owinięty wokół planety piaskowej; Fenrir na lodowej; Leviathan; finałowe Serce Pustki (dwie fazy). Mają być unikalni mechanicznie i wizualnie, z różnych kultur.
- **Tytani i Władca Otchłani:** postacie zaplecza walki, część z nich ma jeszcze status slotu pod fabułę.

## 5. Świat

- **Planety:** ZIELONA (R 3000), LODOWA (R 2400), PIASKOWA (R 4000), z atmosferami, terenem proceduralnym i wodą.
- **Konstelacje:** Wielki Wóz, Mały Wóz/Polaris, Wolarz/Arktur, Kasjopeja, Orion, Łabędź, Lutnia/Wega, Lew, Krzyż Południa. Mają realne pozycje gwiazd, linie szlaków i statki kursujące po nich.
- **Orbity:** pola asteroid wokół planet i słońca, komety z ogonami, szczątki (płyty, kapsuły, szyny).
- **Dryfujące wraki** do cumowania i odpoczynku (regeneracja HP).
- **Nowe (w pracy):** stacje kosmiczne, ruch frachtowców, patrole myśliwców, górnicy przy skałach, satelity, brama warp, statek matka.

## 6. Fabuła

Na początku była Cisza; gwiazdy świeciły, a między nimi spały Konstelacje, strażnicy nieba. Potem przyszła **Pustka**: czarne dziury pożerały światy, aż został jeden, na granicy dnia i nocy. Na Południku Zmierzchu urodziło się dziecko bez imienia i domu. Umierające Słońce oddało mu cały ogień: zbroję ze zmierzchu i ostrze ze złotego światła. To **Meridian**.

Cel: obudzić i przekonać Konstelacje (sojusze, zadania, handel), pokonać Pierwotnych i dotrzeć do **Serca Pustki** (finał, faza II). Konstelacje mają sloty pod side questy, dialogi, sojusze i sklepy; część treści to jeszcze szkielet.

## 7. Workflow (instrukcja)

**Role:** Filip zleca, Claude buduje i testuje, deploy tylko na polecenie. Od 18.12 Filip ustalił: **„wdrażaj bez pytań"**, czyli po skończonej i przetestowanej zmianie Claude wdraża sam.

**Katalogi**
- `C:\dev\meridian`: repo i źródło prawdy. Główne pliki: `game.js`, `free.js`, `dialogues.js`, `intro.js`, `mus.js`, `index.html`, folder `motion/`, `assets/`, `tools/`.
- Paczki od innych agentów (np. Helios, Konstelacje) przychodzą jako zip + `START.txt`; Claude je rozpakowuje i scala ręcznie, zachowując wcześniejsze poprawki.

**Cykl pracy**
1. Filip opisuje potrzebę (zwięźle, po polsku).
2. Claude implementuje w kopii roboczej, uruchamia testy Playwright (Helios, łuk, zoom, Konstelacje, melee), ogląda klatki i nagrania.
3. Zapis do `C:\dev\meridian` przez most urządzenia.
4. Deploy: `cd ~/mnt/dev/meridian && sh deploy.sh` (Netlify, token tylko na PC/VM w `~/nl/.ntoken`, nigdy w repo ani w czacie).
5. Po deployu: DevTools → Application → Service Workers → **Unregister** + wyczyść cache.

**Zasady stałe**
- Modele 3D wyłącznie z Meshy; klucz w `.meshykey` (w `.gitignore`), limit 600 kr/mc na klucz.
- ElevenLabs: generować bez pytania i nigdy nie ponawiać generacji (każda płatna).
- Bez commitów git ze strony Claude'a, bez brandingu WCEEN, bez zmiany balansu.
- Zadanie jest zamknięte dopiero z prawdziwym outputem testów.
- Pliki `.tmp` w `C:\Users\filip\Downloads` Filip kasuje sam (folder tylko do odczytu).

## 8. Bieżąca praca: „żywy kosmos"

Zlecone 18.12: więcej statków latających, stacji kosmicznych itp. Stan:
- Meshy: 8 modeli (pierścień-stacja, wieża handlowa, myśliwiec, frachtowiec, statek matka, satelita, górnik, brama warp) w generowaniu; podglądy gotowe, trwa teksturowanie.
- Kod: nowy moduł `motion/cosmos.js` (stacje obracające się przy planetach, frachtowce na trasach między stacjami, klucze myśliwców patrolujące i eskortujące bohatera, górnicy przy asteroidach, satelity na orbitach, statek matka, ślady silników, światła pozycyjne). Czeka na modele, potem integracja w `free.js` i testy.

## 9. Znane braki i dług

- Komety i walki z bossami nie sprawdzone wizualnie (tylko stany testowe).
- Brak pomiaru klatek na docelowym GPU.
- IK stóp bez blokady stopy w podporze.
- Normalizacja kodów języków i inne długi dotyczą Językozaka, nie tej gry.
- Brakujące: bonus fabularny „Śpiewak Pustki" (boss/zdolność) i mechaniki oparte na fizyce, czekają na „buduj".

## 10. Szybki start dla nowej osoby / agenta

1. Przeczytaj `MERIDIAN-ZASADY.md` i ten raport.
2. Uruchom lokalnie serwer statyczny w `C:\dev\meridian` i otwórz `index.html`.
3. Testy: skrypty Playwright w katalogu testowym (Chrome swiftshader); czarne klatki w zrzutach to znany artefakt kompozytora, nie błąd gry.
4. Każdy prompt dla agenta w VS Code: krok 0 diagnostyczny, jedno źródło prawdy, realny output testów, na końcu deploy.

## 11. Praca na drugim komputerze (Git)

Repo: https://github.com/ClosetOfDoom/meridian (prywatne; gałąź `main`, stan: commit `b37bb96`).

**Klonowanie i start**
1. `git clone https://github.com/ClosetOfDoom/meridian.git` (wymaga zalogowania do GitHuba na koncie z dostępem).
2. Przeczytaj `CLAUDE.md`, `MERIDIAN-ZASADY.md` i ten raport. Stary `CLAUDE.md` projektu STANLEY leży w `docs/_obcy/` i dotyczy innego projektu.
3. Lokalny podgląd: dowolny statyczny serwer w katalogu projektu (np. `python -m http.server 4173`), potem `http://127.0.0.1:4173/`.
4. Sekretów nie ma w repo. Jeśli agent ma generować modele albo wdrażać, skopiuj ręcznie: `.meshykey` do katalogu projektu (jest w `.gitignore`) i token Netlify do `~/nl/.ntoken`.

**Podział prac**
- Jedna gałąź na zadanie (`git switch -c boss-x`), małe commity, scalanie do `main` po teście.
- `free.js` i `game.js` są duże i dotykane przez wszystkich, więc przed scalaniem rób `git pull --rebase origin main`. Dwóch agentów nie powinno naraz edytować tego samego fragmentu.
- Nowe systemy rób jako osobne moduły w `motion/` (jak `cosmos.js`, `orbits.js`) i podpinaj jedną linią w `free.js`.

**Co leży poza repo**
- `_archiwum/` (stare paczki, filmy, surowe modele Meshy, ok. 1,1 GB) jest tylko na dysku głównego komputera. Skopiuj je ręcznie, jeśli drugi agent ma ich potrzebować.
- Oryginalne, nieskompresowane modele `assets/cosmos` (ok. 40 MB) są w sesji Claude'a; w repo są wersje 1024 px WebP (ok. 9 MB).

**Uwaga o synchronizacji z Claude'em**
Claude zapisuje zmiany do `C:\dev\meridian` przez most urządzenia, ale nie robi commitów. Po jego pracy uruchom agenta w VS Code: `git add -A`, `git commit`, `git push origin main`.

## 12. Integracja Terra + Corona (gałąź `integracja-terra-corona`, 18.12.2026)

Paczki `paczki/MERIDIAN-Terra.zip` i `paczki/MERIDIAN-Corona.zip`. Żaden `.patch` nie przeszedł `git apply --check` (inna baza), więc: `git apply --reject`, `patch -F3`, reszta przeniesiona ręcznie funkcja po funkcji.

**Decyzje przy konfliktach**
- Jedna implementacja narodzin planety: `startGrowth` z `motion/forge.js` (192 ciała, `gravity.mjs`). Stara z Terry nie jest używana, a test „growth” w `test/terra.cjs` jest po Corona nieaktualny.
- Jeden mechanizm krateru: `excavate()` z Terry (zmiana geometrii). Usunięty stary dekal `mkCrater`/`craterUpdate`.
- Łuk: kierunek z kamery (bez autolocka); duża dziura przechwytuje pierwszą planetę na torze (`entry()`), wygasa po 1,9 s. Usunięty homing `D`/`fm` (leciał do najbliższej planety). Prędkość i czas życia dziury bez zmian.
- Miecz: odsłanianie od rękojeści (`reveal`), widoczny tylko przy cięciu/ładowaniu. Zmienia poprzednie „materializowanie z 1,6 s zapasu” i wynika z polecenia Corony.
- Feniks (`phoenix`) zastąpił sprite'owe „słońce”; konstelacje to `Points` + `LineSegments` (`constellation`). `c.sps` już nie istnieje (podświetlenie gwiazdy NPC przy bestii jest teraz pomijane).
- Zachowane: planety 4200/3100/4800/1150, FOV/kamera, mikro-iskry łuku, Helios, `cosmos.js`.
- Wraki nr 6 i 7 leżały w ZIELONEJ (wnętrze i powierzchnia): przesunięte na (3080,2100,-6300) i (-1740,1020,-4715). Dryf wraków ma też zabezpieczenie `R+40`.
- `deploy.mjs` pomijał `assets/cosmos` i `assets/living` (gra je ładuje): dodane.

**Nieudowodnione:** „mleczna zasłona” nad PIASKOWĄ nie odtworzyła się w teście (patrz `test/zaslona-piaskowa.cjs`); wymaga sprawdzenia na GPU.


## 13. Flota, ekosystem, skala ×3,5 i zapis v2 (gałąź `integracja-biosfera`, 20.12.2026)

Baza: `555f0e8` (Biosfera) + `26a4bde` (handoff). Gałąź `integracja-frontier` istnieje tylko lokalnie, a jej worktree jest zablokowany (ścieżka VM), więc pracowałem na `integracja-biosfera` utworzonej z jej czubka. Bez deployu.

**Nowe moduły:** `motion/ships.js` (typy, HP, AI, etapy zniszczenia, rozpad, czarna dziura, kolizje, odłamki i surowce), `motion/ecology.js` (konwoje, piraci, ratunek, bez udziału gracza). `cosmos.js`/`armada.js` rejestrują wszystkie statki przez `F.armada.register` → `F.fleet.register`.

| Jednostka | HP | Zachowanie |
|---|---|---|
| Myśliwiec | 4 | unik → kontratak → pościg → spoczynek; ucieczka poniżej 35% HP |
| Kuter | 5 | patrol, unik |
| Transportowiec | 8 | ucieka po trafieniu |
| Górniczy | 12 | kopie asteroidy (bez teleportów), ucieka po trafieniu |
| Frachtowiec | 20 | wzywa eskortę, powolny odwrót poniżej 50% HP |
| Okręt-matka | 100 | broni się, wypuszcza myśliwce (2–6) |

Wartości HP są punktem wyjścia do balansu. Każda jednostka reaguje na wszystkie rodzaje obrażeń (blade, arrow, beam, blast, energy, laser, collision, ram), na grawitację czarnej dziury i na kolizje (planety, asteroidy, bohater, jednostka–jednostka).

**Etapy zniszczenia** (z ułamka HP): 100–75% iskry w punkcie trafienia; 75–50% nierówne silniki i drobne odłamki; 50–25% uszkodzony kadłub, wycieki energii, utrata stabilności; 25–0% awaria napędu, obrót bezwładny, lokalne wybuchy; 0 HP rozpad, odłamki dziedziczą prędkość i dostają własny moment, materiały do zebrania. Bez słupów dymu i grzybów ognia (próżnia). Czarna dziura ma osobną sekwencję: zakrzywienie toru, przyspieszenie, rozciąganie geometrii, rozpad (bez nagrody, `natural`).

**Ekosystem:** 4 konwoje między planetami (frachtowiec, 2 transportowce, 2 eskorty w szyku), 3 grupy piratów. Dalekie jednostki są symulowane uproszczeniem (`LOD_SIM`), pełna fizyka i AI tylko blisko gracza (`LOD_FULL`). Gracz, który pomoże konwojowi, dostaje nagrodę dokładnie raz („KONWÓJ URATOWANY”). Zabicie przez NPC zostawia wrak i surowce, ale bez nagrody dla gracza.

**Decyzje do wiadomości:**
- Ogień wrogów jest tylko wizualny (smugi), nie rani bohatera, żeby nie zmieniać balansu.
- Miecz (99 obrażeń) zostawia okręt-matkę z 1 HP z 100. Typy o niskim HP (myśliwiec 4) pomijają późne etapy zniszczenia przy obecnych obrażeniach (łuk 3, wybuch 3+); potrzebny balans.
- Planety fabularne (ZIELONA, LODOWA, PIASKOWA) nie mają osad ani NPC (te są tylko na światach Frontier, już ×3,5), więc nie było czego migrować poza obiektami niżej.

**Skala ×3,5** (`STORY_K`): ZIELONA R=14700 c=(0,-2100,-31500), LODOWA R=10850 c=(38500,5250,-42000), PIASKOWA R=16800 c=(-45500,-1400,-17500), siatka 448×280. Warstwy (ocean, atmosfera, chmury, strefy grawitacji, znaczniki) liczone względem R. Przesunięte lub przeliczone: ścieżka akceleratorów (`edge()`), liczba rekwizytów (×K²), trasy konstelacji (podział na odcinki ≤500 i wypchnięcie poza 1,12R+300). Najmniejsza przerwa między planetami: 15027 (ZIELONA–LODOWA). Komety: minimalna wysokość nad ZIELONĄ 329 (brak przecięcia).

**Zapis v2:** `SAVE_VERSION=2`, `LAYOUT=2`, klucz `mer_save_v1` zostaje (czytają go `intro.js` i `mus.js`). Pozycja: najbliższa planeta w 6R jako `{pl, rel (w R), q, h, landed}`, inaczej `{abs}`. Migracja `MIGRATE[1]`, kopia `mer_save_v1_v<N>` przed migracją, zapis z przyszłej wersji blokuje nadpisanie (`saveLocked`), uszkodzony trafia do `mer_save_v1_bad`. Stare zapisy v1 nie zawierały pozycji.

**Testy:** `test/flota/{zniszczenie,reakcje,ekosystem,zapis,uklad}.cjs`, adaptacje `test/biosfera/{fleet,weapons}.cjs`, audyty pozycji (puste `rows`). Wszystko tylko w SwiftShader: gra na GPU, mysz z pointer lock i realne czasy klatek są niezweryfikowane. „Mleczna zasłona” nadal nieodtworzona.

**Poprawki z końcowej regresji (20.12.2026):** (1) okręt-matka, której nikt nie trafił, miała `dead===undefined`, więc wypuszczone myśliwce od razu przechodziły w tryb swobodny i odlatywały (warunek `!(mother.dead>0)`); (2) tempo odrywania kawałków przy czarnej dziurze 26→60/s (wcześniej 2–4 kawałki, teraz więcej); (3) trasy konstelacji dzielone na odcinki ≤500 i wypychane poza planety; (4) testy: `lib.cjs` robi 6 kroków startowych (jednostki są ustawiane przez kontrolery dopiero w pierwszej klatce), `reakcje` liczy eskortę przez `F.fleet.all()` i czeka 45 s, `ekosystem` ożywia przez `respawn`, `konstelacje.cjs` ustawia bohatera przy dziurze (po ×3,5 zostawał lądowany na ZIELONEJ, 21 km od bestii).
**Znane:** `test/terra.cjs` (sekcja „growth”: `invalid growth`) pada tak samo na bazie `26a4bde`, więc nie jest skutkiem tych zmian. `flota/zniszczenie` raz na kilka uruchomień zgłasza „odrodzenie czyste” (0,5 obrażeń od otoczenia w sekundzie po respawnie).

## 14. Integracja ROZŁAM (gałąź `integracja-rozlam`, od `integracja-biosfera`, 20.12.2026)

Paczka `MERIDIAN-Rozlam-Studio.zip` (patch + moduły). Patch nie przechodził `git apply` (inna baza, mieszane CRLF/LF), więc użyłem `patch -l -F3` w katalogu roboczym, potem ręcznie poprawiłem odrzucone i błędnie dopasowane hunki (dwa trafiły w złe miejsce przy fuzz 3: `F.solids.area` w Stwórcy i `F.solids.each` w `creatorFire`; przeniesione). Nie wdrożono, nie kopiowano intro/audio/loaderów z dema.

**Wzięte:** `motion/{solid,sunsteel,coronal,guard,rift,genesis,drydock}.js`; `free.js` (kolizje i obrażenia konstrukcji dla miecza, fali, strzałów, Błysku, czarnej dziury; skok z kraterem i wzniesieniem; anulowanie skoku klawiszem C; blokada chodu przy ładowaniu; opuszczony miecz ~2,65 s; `sunArc`/`bladeWake`; `rift` zamiast `fracture`; `genesis` zamiast `forge`; Stwórca z `MADE_R=4600`; Boötes Void od 253000); `game.js`, `frontier.js` (Frontier +50%: R×5,25, środki ×4,5), `habitat.js` (roślinność i zwierzęta także na starszych planetach), `terra.js`, `helios.js`.
**Nie wzięte:** `motion/stride.js` (w repo nie ma takiego pliku). Chód/bieg/sprint 17/32/50 są w `free.js`, a progi mieszania klipów w `motion/ground.js` (Krok) dostroiłem ręcznie (Run→Sprint 38–50 zamiast 56–70). To wymaga oceny w grze.
**Zmiany własne:** `yard` (drydock) tylko przy `?test=1&yard=1`, ładowany dynamicznie. Fala słoneczna tnie planetę, gdy jej czoło dotknie powierzchni (wcześniej tylko w pobliżu środka), bo przy R=46–50 tys. fala nie dolatywała w 3,2 s.

**Skala ×4:** ZIELONA 16800, LODOWA 12400, PIASKOWA 19200 (środki ×4 od oryginału), NEMEA 46200, SARGA 38850, VELIN 50400. Zapis v3, układ 3; zapisy v1 i v2 migrują (pozycje względne w R bez zmian, bezwzględne przeliczane po starym układzie: v1 = oryginał, v2 = ×3,5 i Frontier/1,5), kopia `mer_save_v1_v<N>`.

**Rzeczywiste konstrukcje (cosmos.js):** 3 stacje i brama są w `F.solids` (`shell` z geometrii GLB: 3298/2697/3298/3598 sfer, otwór bramy wolny 514 j.). HP stacje 12, brama 8, odrodzenie 45 s (wstrzymane, gdy gracz jest w środku). Cosmos nie nadpisuje widoczności zniszczonej konstrukcji. Frachtowce lane kończą trasę przed kadłubem stacji (najmniejszy odstęp 96 w 1000 s symulacji, wcześniej wchodziły w kadłub). Statki armady (myśliwiec, frachtowiec, górnik, okręt-matka) są podpięte przez `F.armada.register` od poprzedniego etapu; nie rejestruję ich drugi raz w `solids`.

**Testy (SwiftShader, 0 pageerror):** `test/rozlam/real.cjs` (oryginalne modele: rejestracja, lot w środek bramy przy 30/60/120 Hz, zatrzymanie na obwodzie, cięcie, fala, pociski, czarna dziura, nagroda raz, odrodzenie, odrodzenie wstrzymane, dwa obiekty na linii strzału), osobno `solid.cjs ?yard=1` (model demonstracyjny). Z paczki: hit, clip, birth, jog, launch, time, sword, checks, sites. Zaktualizowane oczekiwania: `qa` (miecz widoczny ~2,65 s po cięciu), `helios` (strzał pod kątem, bo płaska planeta chwytała pocisk), `krok/gait` i `krok/smoke` (prędkości 32/50), `flota/zapis` (v3 + migracja v2). Nie działa: `test/terra.cjs` sekcja „growth” (test starego `forge.js`, padał też przed zmianą; zastępuje go `rozlam/birth`).
**Niezweryfikowane:** czasy klatek na RTX przy narodzinach planety, przebudowie terenu i wczytywaniu colliderów; ocena biegu 32/sprintu 50; film z gry (zrobiłem tylko zrzuty: brama nietknięta i zniszczona, krzywizna planety).
**Do posprzątania ręcznie (rm-logged odmawia w C:\dev):** pliki `free.js.rej`, `game.js.rej`, `motion/helios.js.rej` w repo (są w `.git/info/exclude`) oraz `test/_kdbg.cjs`.

## 15. SUNBLADE (gałąź `integracja-sunblade`, od `integracja-rozlam`, 20.12.2026)

`motion/duel.js` + patch `free.js` (5 hunków; 3 przeszły po `patch -l -F3`, dwa — `slash/solar` i `combat` — przeniosłem ręcznie, zachowując `smashAhead`, `laserSmash`, `shellFade`, `meleeRocks`, kolizje i zapis). Dziewięć klipów `Sun_*` powstaje przy pierwszym użyciu miecza z `Slash_2`/`Slash_C`/`Slash_L` w `G.acts` (nazwy kości i klipy zweryfikowane testem). `MERIDIAN-Sunblade.glb` jest tylko do inspekcji (nie trafia do repo ani do gry).

Kombinacje: Świt (LPM), Zenit (×2), Korona (×3), Zachód (A+LPM), Wschód (D+LPM), Przesilenie (W+LPM), Supernowa (przytrzymanie, 0,68 s w kombinacji, 1,5 s samodzielnie), Salwa (PPM+LPM, trzy ostrza przez `F.shotHit`). Bufor wejścia 260 ms; pauza i zmiana broni anulują ładowanie.

Testy: `test/sunblade/duel.cjs` (30/60/120 Hz, Nova, swap, pause, single) i `target.cjs` (import 9 klipów z GLB, salwa = 3 trafienia w cel). `target.cjs` wymaga `motion/test-only.glb`; uruchomiłem go na serwerze pomocniczym z katalogu roboczego, bez kopiowania pliku do repo.
Niezweryfikowane: mysz z pointer lock, bieg podczas ciosów, nalot na ruchomy cel, film z profilu i z kamery gracza, GPU.

## 16. Sunblade: poprawki i weryfikacja na prawdziwych obiektach (gałąź `integracja-sunblade`, 20.12.2026)

**Testy bez zaślepek.** `test/rozlam/weapons.cjs` i `fleet.cjs` nie są już pustymi `exit 0`: uruchamiają właściwe `test/biosfera/weapons.cjs` i `fleet.cjs` z tymi samymi argumentami i zwracają ich kod wyjścia. `test/terra.cjs` sprawdza aktualną, 5-sekundową akrecję (`motion/genesis.js`): `birth` rośnie monotonicznie do 1, fazy (pył, planetozymale, akrecja, magma, skorupa) idą w kolejności, liczba obiektów nie rośnie, masa nie maleje, ukończenie w 5,0 s (±0,15 s) przy 30 i 120 Hz, `evolve=null`, `mass=size=1`. Dawna asercja `size³=mass` i skalowanie mesha dotyczyła starego `forge.js` i nie ma sensu przy symulacji N ciał, więc nie została przeniesiona. Pozostałe asercje (lot, lądowanie, start, krater) bez zmian.

**Błąd znaleziony i naprawiony: anulowany cios trafiał.** `F.duel.cancel()` nie usuwał zakolejkowanego trafienia (`W.pq`), więc cios anulowany przed chwilą kontaktu (pauza, zmiana broni, PPM, rozmowa, pływanie) i tak ranił cel. Teraz wpis modułu jest oznaczony (`duel:1`) i `cancel()` go usuwa razem z niewystrzeloną Novą/salwą (`motion/duel.js`). Test: `objects.cjs` (anulowanie przed trafieniem = brak obrażeń, po trafieniu = dokładnie jedno trafienie).

**Pozostałości po patchu.** `free.js.rej`, `game.js.rej`, `motion/helios.js.rej` i `test/_kdbg.cjs` NIE zostały usunięte: `rm-logged.ps1` odmawia usuwania w `C:\dev` poza `ws*` („chroniony”), a reguły zabraniają innej drogi. Sprawdziłem, że nie zawierają niezintegrowanych zmian: z 51 dodanych linii wszystkie występują w kodzie albo zostały zastąpione świadomie (import `drydock` jest dynamiczny pod `?test=1&yard=1`; promienie planet wynikają z `STORY_K=4`; `MS.gait?.reset()` dotyczy modułu chodu z paczki, którego tu nie ma, a istniejący `ground.js` jest zachowany; `bladeWake` jest w `free.js:432`; zmniejszony wstrząs skoku `.32+.44*p` jest w `megaJump`). Do ręcznego usunięcia: te 4 pliki oraz zrzuty `beam.jpg`, `blast.jpg`, `convoy.jpg` w korzeniu repo (zapisały je testy biosfery uruchomione z korzenia; uruchamiaj testy z osobnego katalogu roboczego). Wszystkie 7 jest ukryte w `.git/info/exclude`.

**Walka (test/sunblade/matrix.cjs, 144 przebiegi, 30/60/120 Hz): 0 niepowodzeń.** 8 kombinacji × ziemia (PIASKOWA, lądowanie przez grę) i lot × stoi / idzie (W, a dla Korony S) / zmiana kierunku (W↔S, A↔D przed finisherem). Sprawdzane w każdym przebiegu: właściwy ruch (`W.sunMove`), dokładna liczba trafień (Świt 1, Zenit 2, Korona/finishery 3, Supernowa 2 + fala, Salwa 2 + 3 ostrza), brak trafień przez 2,6 s po ataku, powrót stanu duelu do zera, oraz czas od startu animacji do trafienia = chwila kontaktu z `moves` w `duel.js` (tolerancja 1,5 klatki). Przenikanie ostrza liczone z kości (ostrze od dłoni do czubka kontra kapsuła biodra–szyja o promieniu 0,4 szerokości barków i kula głowy 0,42): najmniejszy odstęp od tułowia +0,30 szer. barków, od głowy +0,58 (Zachód, najbliżej). Po ataku: ani razu ostrze nie było bliżej pionu niż 30° przy czubku bliżej głowy niż 2,5 szer. barków (najmniejszy zmierzony dystans czubka od głowy 3,0). Są to przybliżone bryły, nie siatka postaci.

**Prawdziwe obiekty (test/sunblade/objects.cjs, 216 asercji × 30/60/120 Hz): 0 niepowodzeń.** Cios Świt przez `F.duel` (nie przez ręczne `meleeHit`). Przyjmują obrażenia: myśliwiec, kuter, transportowiec, statek górniczy, frachtowiec, okręt-matka, wrak (typy `fighter`, `cutter`, `transport`, `miner`, `freighter`, `mother`, `wreck`), wszystkie trzy stacje, brama, asteroida (niszczona), mob (bestia), boss, planeta (fala Supernowej rozcina ją raz; `F.cleave` wywołane raz). Dla każdego: obrażenia dokładnie raz na cios (2 × mnożnik: statki 3, konstrukcje 2, moby/boss 2), brak obrażeń po zakończeniu ciosu, dwa ciosy = dwukrotne obrażenia, nagroda za zabicie (`F.kills`, `F.res`) raz i brak nagrody za cios w martwy cel (loot z okrętu-matki po zniszczeniu to odłamki, nie nagroda). Uwaga na test: cele AI są prowadzone na linii ciosu (po każdej aktualizacji AI/ekosystemu przywracana jest pozycja), bo statki i asteroidy same odpływają z toru ciosu; hero podąża za ruchomym celem.

**Nagranie gameplayu** (`test/sunblade/film.cjs`, prawdziwe klatki z `G.composer`, 960×540, 24 kl./s, FFmpeg): `_archiwum/sunblade-film/MERIDIAN-Sunblade-gameplay.mp4` (158 s) plus segmenty osobno. Zawiera: chód/bieg/sprint z przodu, z boku i z tyłu; pełne combo (1×, 0,25× z kamery gry i 0,25× z boku); Zachód, Wschód, Przesilenie (1× i 0,25×); ładowanie i wystrzał Supernowej; salwę trzech ostrzy; postawę po walce (z boku); start z planety i wyjście z atmosfery; skok z impetem i powstały krater; rozcięcie planety; zniszczenie prawdziwej stacji i bramy (kamera odjeżdża i pokazuje pustkę). 0,25× to ta sama rozgrywka policzona drobniej (1/96 s na klatkę wyjściową), nie spowolnienie klatek. Nie jest to inscenizowany render.

**Benchmark** (`node test/bench/run.cjs`): średni FPS (odstęp klatek rAF), 1% low, p95/p99 czasu klatki, draw calls, trójkąty (z `renderer.info`), pamięć JS; pliki wyników `gpu-*.json` i `swiftshader-*.json` oznaczone rzeczywistym rendererem GL i nigdy nie mieszane. Pętla klatek jest prowadzona ręcznie (`__M.update` + `G.composer.render` + `gl.finish`), bo w trybie RAF gry jest znany wyścig `F`/`startFree` (pre-existing). W tej sesji przebiegł tylko SwiftShader, więc liczby nie mówią nic o RTX 5060. Warto sprawdzić na GPU sceny z dużą liczbą trójkątów: lot nad planetą ok. 2,9 mln trójkątów i 160 draw calli na klatkę, scena przy stacji z flotą ok. 36 mln i 235 calli, marsz po PIASKOWEJ ok. 36 mln i 175 calli (wartości z `renderer.info`, instancje liczone w trójkątach).

**Regresja:** pełny zestaw (biosfera, qa, helios, luk, zoom, konstelacje, krok, terra, rozlam/*, flota/*, audyty pozycji, sunblade/duel, matrix, objects) przechodzi. `flota/ekosystem` „eskorta utrzymuje szyk” była niestabilna (zależała od losowego ataku piratów z poprzedniej próby w tej samej stronie): test czyści teraz naloty i daje eskorcie 30 s, 3 przebiegi z rzędu 37–38 j. błędu szyku wobec progu 120.
Niezweryfikowane: GPU (RTX 5060), mysz z pointer lock, bieg podczas ciosów w prawdziwej grze, moby atakujące gracza podczas combo (test używa nieśmiertelnego bohatera).

## 17. System walki Sunblade (gałąź `integracja-sunblade`, 20.12.2026)

Na wyraźne polecenie właściciela („wdrażaj wszystko”) dodałem siedem zdolności. Kod: nowy `motion/style.js`; podpięcia: `free.js` (import, `F.style`, `tick`, wejście LPM przed `duel.down`, mnożnik Rezonansu w `slashHit`, `cancel`), `game.js` (`hurt` pyta `F.style.onHurt`). Miecz, kombinacje, lokomocja i balans zwykłych ciosów bez zmian (Rezonans zwiększa obrażenia tylko po serii ciosów bez przerwy).

| Zdolność | Wejście | Działanie |
|---|---|---|
| Solar Step | X (kierunek WSAD, domyślnie w tył) | skok ok. 22 j., 0,45 s nietykalności, złote odbicia (kapsuły addytywne), cooldown 1,1 s; obrażenia w trakcie kroku to „idealny unik” i otwierają kontrę |
| Perfect Parry | F | okno 0,26 s, cooldown 0,9 s (0,7 s po chybieniu); pochłania dowolne `hurt()` (pocisk Apepa, gryzienie bestii, pierścień…) i odbija cios w najbliższy cel (×4, wyrzut), +2 do Rezonansu, kontra. Nie chroni przed `hurt(999)` (czarna dziura, pustka) |
| Eclipse Counter | LPM w 1,7 s po paradzie/uniku | bohater pojawia się za najbliższym celem (≤900 j.) i zadaje jedno trafienie ×5 w obszarze celu |
| Solar Ascension | G (S+LPM to nadal Korona w biegu wstecz, więc nie mogło być zajęte) | klip Zenit; trafione statki dostają impuls w górę (900) i w przód, bestie ogłuszenie 1,1 s i przesunięcie; cele wchodzą na 2,4 s do okna powietrznego |
| Aerial Execution | LPM w oknie po Ascension | skok do wyrzuconego celu i trzy ciosy (Świt, Zenit, Korona), każdy liczony raz; bohater zawisa na czas serii (`F.jv` ≥ 0) |
| Helios Descent | Z (tylko na planecie) | z ziemi: wzbicie ok. 70 j.; w powietrzu od razu nurkowanie 1250 j./s, nietykalność, uderzenie: krater (`excavate`), obrażenia obszarowe 190 j. (konstrukcje, moby, skały, statki, bestie), wstrząs, +3 Rezonansu |
| Solar Resonance | seria ciosów | co 3 cios w ciągu 2,2 od poprzedniego: poziom 0..3, obrażenia ×1,00/1,25/1,50/1,75; klinga złota → złoto-biała → niebiesko-biała; trafienie bohatera zeruje serię; napis na HUD |

Reakcje fizyczne: statki dostają impuls w `ov`, bestie ogłuszenie plus własne przemieszczenie z tłumieniem. Moby naziemne (`habitat.people`) dostają tylko obrażenia, bez wyrzutu: ich pozycje liczy `habitat.js` co klatkę i nie mają prędkości, którą dałoby się bezpiecznie wstrzyknąć.

**Testy:** `test/sunblade/style.cjs` (37 asercji × 30/60/120 Hz = 111, ziemia PIASKOWA i lot): rezonans (próg, wygaszanie, kolor B>R, pojedyncze liczenie ciosu LPM), krok (dystans, cooldown, unik, brak ochrony poza oknem), parada (za późno nie chroni, pochłania, odbicie dokładnie raz), kontra (lądowanie za celem, jedno trafienie), Ascension (jedno trafienie, impuls), Aerial (trzy trafienia, bohater przy celu), Descent (wzbicie >30, krater w miejscu uderzenia, stan wyczyszczony, +3 rezonansu). Wynik: 111/111, 0 błędów strony.
**Uczciwie o ograniczeniach:** pociski wrogich statków (`tracer`) są tylko efektem wizualnym i nie ranią bohatera, więc „parada pocisku” działa na realne źródła obrażeń (Apep, bestie, plwociny, pierścień), a nie na lasery statków. W locie bohater w odległości ~66 j. od statku jest po klatce ściągany do 8 j. od jego środka (zachowanie sprzed zmian, nie ruszałem); test Eclipse w locie sprawdza więc wyliczone miejsce lądowania (`st.lastEclipse`), a nie pozycję po kolejnych klatkach. Niezweryfikowane: odczucie na klawiaturze i myszy w prawdziwej grze, balans (okna czasowe i mnożniki to moje pierwsze wartości), film z nowymi zdolnościami.

## 18. Otchłań II + Lewiatan (gałąź `integracja-lewiatan`, od `integracja-sunblade` `fceb5d1`, 20.12.2026)

Otchłań nie była wcześniej zintegrowana, więc użyłem `first-install` z paczki Studio. Skopiowałem `motion/abyss.js`, `motion/slither.js` (animacja wężowa: sterowanie 26 kośćmi Spine00–Spine25) i `test/otchlan/boss.cjs`, `fight.cjs`. Patch `Otchlan.patch` nie przeszedł na obecnym `free.js` w pięciu hunkach z trzynastu (import, `abyssHit`, `F.post`, trafienia łuku w `shotHit`, klawisz 8). Pozostałe osiem przeszło `patch -F0` bez fuzz (tylko przesunięcia wierszy), pięć przeniosłem ręcznie według funkcji, bez zmiany reszty logiki. Reject trzymałem poza repo. Klawisz 8 (skok do czarnej dziury i wybór łuku) zachowałem, z `chooseMeridianWeapon(1)` z lokalnego kodu. Brak service workera i builda do aktualizacji.

Testy: `test/otchlan/boss.cjs` (30/60/120 Hz: przekroczenie płaszczyzny wyrwy, długości kości, limit obrotów, unik, fazy, reset): PASS. `test/otchlan/fight.cjs` (celowanie skryptowe, Błysk, wygrana): PASS. Pełna regresja (biosfera, qa, helios, krok, terra, rozlam, flota, audyty, sunblade): przechodzi poza `flota/reakcje` „freighter: wzywa eskortę”, które pada sporadycznie także na czystej bazie `integracja-sunblade` (1 z 4 uruchomień), więc to niestabilność AI eskorty, nie ta zmiana.
Niezweryfikowane: nagranie z GPU, ręczna gra, wizualna ocena ruchu z boku w 0,25×, drugi zakres (strzał w drugą dziurę, pauza, ponowne wejście po śmierci, Q) poza tym, co pokrywają testy.


## 19. Eskorta frachtowców (`d3fdc6f`) i Genesis (gałąź `integracja-genesis`, 20.12.2026)

**Eskorta.** Test `flota/reakcje` padał w około połowie prób. Dodano ziarno `MERIDIAN_RNG` (tylko w teście), telemetrię AI floty (`F.fleet.logOn`, `F.fleet.log`) i ślad odległości eskorty. Przyczyny: (1) punkt formacji myśliwców `fight` krąży ~380 u/s i zjada większość prędkości dolotu 620–700 u/s, więc na czas zadania i walki jest zamrożony (`motion/cosmos.js`, płynne zwolnienie bez teleportu); (2) siostrzane frachtowce konwoju i najazdy piratów wołały eskortę po kolei i zabierały tych samych myśliwców (`motion/ships.js`: wolni mają pierwszeństwo, zadania celu trafionego w ciągu 30 s nie są odbierane). Limit 45 s i asercje bez zmian. Kampania 30 ziaren × 30/60/120 Hz: przed poprawką ok. 50% porażek, po drugiej wersji 5/90, po ostatniej wszystkie 5 dawnych porażek przechodzi (13/13). `flota/ekosystem` („eskorta utrzymuje szyk") bywa niestabilny także bez poprawki (1 z 2 przebiegów na bazie), konwojowe eskorty prowadzi `ecology.js`. Skutek uboczny: `sunblade/objects` wymagał przywrócenia stanu AI w `reset()` celu (`e5f616a`), asercje bez zmian (216/216).

**Genesis** (`Genesis.patch`, bez fuzz): `motion/woodland.js`, `motion/mineral.js`, zmiany w `frontier.js`, `habitat.js`, `green.js`, klawisz `7` (obrona osady, nie koliduje z żadną inną funkcją). Testy: `genesis/check`, `genesis/sites` PASS; nowy `test/genesis/obrona.cjs` (miecz przez F.duel, Błysk i promień przez wejścia broni, porażka, ponowna próba, premia +90 tylko raz) PASS. Pełna regresja (krok, biosfera, frontier-light, otchłań, sunblade, flota, rozłam) PASS; `rozlam/solid` wymaga adresu z `?yard=1`.

Niezweryfikowane: czasy klatek na GPU (mediana, p95; tu tylko SwiftShader), ręczna gra, zapis starszy niż Genesis w odległości 730–2850 j. od środków osad (brak automatycznej migracji), skoki LOD drzew na granicach stref.


## 20. Genesis II (gałąź `integracja-genesis-ii`, od `integracja-genesis` `c1557cc`, 20.12.2026)

`Genesis-II.patch` zastosowany bez fuzz: `motion/court.js` (mieszkańcy, poza i stawy), `motion/soundscape.js` (dźwięk przestrzenny, syntetyczny), zmiany w `grove.js` i `habitat.js`, testy `test/genesis2/pose.cjs` (30/60/120 Hz) i `audio.cjs`. W `audio.cjs` dodano przechwycenie `/three/build/three.module.js` przez `MERIDIAN_THREE` (zgodnie z START.txt). Sprawdzone w kodzie: `G.AU` udostępnia ctx, nb, m, on; `G.right` jest wektorem kamery; pauza ustawia `__PAUSE`, a soundscape się wycisza przy `AU.on=false`, `__PAUSE`, `S.over` i wysokości ≥250. Pełna regresja (34 testy, w tym Genesis, obrona prawdziwymi atakami, Sunblade, Lewiatan, Frontier Light, Biosfera, Rozłam, flota, wejścia w 18 osad) PASS.

Niezweryfikowane: odsłuch i poziom dźwięku na tle muzyki i ataków, wyciszenie w menu/po starcie/przy teleporcie/M w prawdziwej przeglądarce z dźwiękiem, wygląd ruchu z boku (chód, ucieczka, powitanie), kontakt stóp z nierównym terenem, nadmierna poświata na SARDZE, mediana i p95 czasu klatek (brak GPU).


## 21. Vista (gałąź `integracja-vista`, od `integracja-genesis-ii` `581b770`, 20.12.2026)

`assets/p_tree.glb` ma zgodny SHA256 (0605258e…). `Vista.patch` zastosowany bez fuzz dla `motion/habitat.js`, `motion/woodland.js` i nowego `motion/sight.js`; hunki `free.js` (import `clearView`, `F.vistaTree=T.tree`, `mk()` owija materiał drzewa w `clearView`) przeniesione ręcznie, bo plik różni się od bazy patcha. `F.vistaTree` dostaje geo i map z istniejącego loadera, `cutify` działa na materiale drzewa przed owinięciem. W `test/vista/sight.cjs` dodano przechwycenie modułu three przez `MERIDIAN_THREE`. Testy: `vista/sight` 48/48, `vista/land` PASS, pełna regresja (36 testów, w tym Genesis, Genesis II, Sunblade, Lewiatan, Frontier Light, Biosfera, Rozłam, flota) PASS.

Niezweryfikowane (wymaga GPU i ręcznej gry): czasy klatek (mediana, p95), koszt dodatkowego lasu (LOD przy odświeżeniu otoczenia 112/180 j.), ZIELONA przy twardym lądowaniu, obrót kamery pod koroną, wnętrze pnia, walka i noc, NEMEA pod U, przecinanie planety i ręczne sadzenie, granice zanikania i przeskok LOD.


## 22. Wild + Starflight (gałąź `integracja-wild`, od `integracja-vista` `e6e77c5`, 20.12.2026)

`Wild.patch` zastosowany bez fuzz dla `motion/habitat.js`, `motion/sunsteel.js` i nowych `motion/wild.js`, `motion/horizon.js`, `motion/starflight.js`, `test/wild/*`. Pliki `game.js` i `free.js` różniły się od bazy patcha (lokalne zmiany Sunblade, audio), więc hunki przeniesiono ręcznie, funkcja po funkcji, z dokładnym dopasowaniem tekstu: `bladeWake(scene,H.pos)`, zakotwiczenie łuku cięcia (`swings` z `offset`/`last`, usuwane przy lądowaniu i skoku >200 j.), `F.stellar=starflight(G,F)`, `F.stellar.reset()` przy pauzie i lądowaniu, `F.stellar.advance` w obliczeniu prędkości, sprawdzanie asteroid wzdłuż przebytego odcinka (`transitLine`), korekta FOV i filtrów audio (`Math.min(H.spd,1650)`). Lokalne strojenie głośności silnika (inne niż w patchu) zachowano. `style.js` nie tworzy własnych smug. Reguły walki, nagrody i balans nie zmieniono; `F.stellar` to osobna funkcja od lokalnego `stellar(dt)` (Duch Słońca).

Testy: `wild/flight` PASS, `wild/star` PASS (30/60/120 Hz ok. 11 970 j./s przy celu 12 000, podejście z ograniczeniem prędkości), pełna regresja (37 testów) PASS. Jednorazowo `rozlam/fleet` zgłosił „restore"; przy dwóch powtórkach PASS (niestabilność, nie odtworzona).

Niezweryfikowane: lot z rzeczywistą myszą przy 12 000 j./s, pauza/menu przy tej prędkości, trasa między planetami ręcznie, balans lotu, hamowanie przed planetami i konstrukcjami w grze, animacje zwierząt na stromych zboczach, czasy klatek (mediana, p95) przy rozszerzonym zasięgu rysowania, skoki czasu nad lasem (brak GPU).


## 23. Focus (gałąź `integracja-focus`, od `integracja-wild` `909e3ac`, 20.12.2026)

`Focus.patch` zastosowany bez fuzz dla `index.html`, `motion/helios.js` i `test/focus/hud.cjs`. Hunki `game.js` (`findLock` w wolnym locie woła `F.sightline()`, `placeRet` rysuje jeden celownik `#ret` z klasami `manual/precise/over`) i `free.js` (`spark`: `aimDir` po `lock.depth`) przeniesiono ręcznie, bo kontekst różnił się od bazy patcha. `style.js` i `cosmos.js` nie odwołują się do `#mid`, `#cur`, `#ret` ani `G.lock`. Test `focus/hud` PASS (1919×983, 1280×720, 860×860); kampania zachowuje dotychczasowe namierzanie.

**Otwarty problem (regresja do decyzji):** `biosfera/weapons` i delegujący do niego `rozlam/weapons` padają na kroku „Błysk": po usunięciu samonaprowadzania pojedynczy naładowany Błysk skierowany ręcznie na nieruchomy statek zadaje 1 obrażenie zamiast go zniszczyć (`Blysk 2,0`; przed Focus: zabicie). Próbowałem w teście celować kamerą w cel; to nie przywraca zabicia, więc asercji nie zmieniałem ani nie osłabiałem i test zostaje czerwony. Wymaga decyzji, czy ładunek ma detonować w punkcie celowania (`lock.depth`), czy test ma być przepisany na dwa strzały. `flota/ekosystem` („eskorta utrzymuje szyk") zawiódł w tym przebiegu, wcześniej bywał niestabilny także na bazie.

Pozostała regresja (36 z 39 testów) PASS. Niezweryfikowane: ręczna mysz z pointer lock na PIASKOWEJ, łuk, Błysk, promień, strzał obok dwóch celów, pozycja celownika w ruchu, pauza i powrót z dialogu.
