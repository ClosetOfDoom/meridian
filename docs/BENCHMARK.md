# MERIDIAN – benchmark wydajności (RTX 5060 Laptop, 1920×1080)

Narzędzie: `tools/bench/run.cjs` + sceny `tools/bench/scenes.cjs`. Wyniki: `tools/bench/results/*.json|md`.

## Uruchomienie

```powershell
node test/serve.mjs C:\dev\meridian 4182                     # serwer gry (dowolny wolny port)
$env:NODE_PATH = "<katalog z node_modules>\node_modules"       # playwright 1.62
$env:MERIDIAN_THREE = "<katalog z node_modules>\node_modules\three"   # opcjonalnie: lokalne three r160 zamiast CDN
node tools/bench/run.cjs --url=http://127.0.0.1:4182/            # 10 scen x 3 przebiegi, okno Chrome
node tools/bench/run.cjs --scenes=5,7 --runs=1                   # wybrane sceny (numer albo klucz)
node tools/bench/run.cjs --headless                              # Chrome bez okna (też GPU i vsync 144 Hz na tym laptopie)
node tools/bench/run.cjs --wait-quiet=120                        # przed każdą sceną czekaj, aż znikną obce przeglądarki automatyczne
node tools/bench/run.cjs --scenes=7 --runs=1 --profile=<katalog> # profil CPU okna pomiaru (.cpuprofile + top funkcji plik:linia)
node tools/bench/run.cjs --scenes=2 --url=http://127.0.0.1:4182/?perf2=0   # stara ścieżka wejścia w strefę (A/B sprint-perf2)
node tools/bench/zone-probe.cjs --runs=2                          # klatki przy wejściu w strefę planety z podziałem (strefa / render / nowe programy)
```

Opcje: `--warm=4` (s rozgrzewki po ustawieniu sceny), `--seconds=12` (okno pomiaru), `--size=1920x1080`, `--out=plik.json` (obok powstaje `.md`), `--raw=katalog` (surowe czasy klatek, trzymać poza repo), `--chromium=ścieżka` (inny plik wykonywalny zamiast Chrome z systemu).

## Metodologia

- **Prawdziwa pętla gry.** Gra startuje normalnie (`?test=1`, bez `__NORAF`/`__NOREN`), po starcie harness podmienia callback `renderer.setAnimationLoop` na `t => { pomiar; __M.frame(t); pomiar }` – ta sama funkcja `frame`, którą gra rejestruje sama, ten sam rAF zsynchronizowany z ekranem. Kod gry nie jest zmieniany.
- **Czas klatki** = różnice znaczników rAF przekazywanych do pętli (to widzi gracz): mediana, p95, p99, max, 5 najdłuższych z chwilą wystąpienia (w `results/*.md`, sekcja „Szczegóły przebiegów”), odsetek klatek > 16,7 ms.
- **CPU** = czas całego callbacku `__M.frame` (update + render). **Render CPU** = `G.composer.render` (owinięty jako metoda obiektu; zawiera też przebieg cieni/promieni `motion/daylight.js`, który owija `renderer.render`). Osobno mierzone `renderer.render` poza composerem – we wszystkich scenach 0 ms. **Symulacja** = CPU − render.
- **GPU** = `EXT_disjoint_timer_query_webgl2` (`TIME_ELAPSED`) wokół całego callbacku; wyniki z flagą `GPU_DISJOINT` odrzucane. Rozszerzenie jest dostępne w Chrome 159 na tym laptopie bez flag.
- **Draw calls / trójkąty / punkty / linie** na klatkę: `renderer.info.autoReset=false` i reset na początku klatki (composer robi kilka przejść). `renderer.info.memory` (geometrie, tekstury) i liczba programów na końcu okna. Obiekty sceny, widoczne obiekty rysowalne, żywe cząstki (`G._P.pLife>0`) i odłamki floty – próbka raz na sekundę, po pomiarze klatki. Sterta JS (`performance.memory`, `--enable-precise-memory-info`) na początku, końcu i maksimum okna.
- **Długie zadania** (`PerformanceObserver longtask`) w oknie pomiaru; **watchdog** `tools/watchdog.cjs` przez cały przebieg (STALL/HANG ze stosem).
- **Przebieg sceny:** świeża przeglądarka → start gry → `setup` sceny (API gry z `?test=1` i/lub klawiatura/mysz Playwrighta) → rozgrzewka 4 s (kompilacja shaderów, doładowanie) → okno 12 s, w którym `act` wykonuje akcje gracza → `check` zbiera dowód, że scena zaszła. Każda scena 3 razy; tabela podaje medianę przebiegów i (min–max).
- **Przeglądarka:** Chrome 159 z systemu (Playwright `channel:'chrome'`), okno widoczne 1920×1080, DPR 1 (gra: `setPixelRatio(min(dpr,1.5))` → płótno 1920×1080). Renderer: `ANGLE (NVIDIA, NVIDIA GeForce RTX 5060 Laptop GPU Direct3D11)`. Gra nie ma ustawień jakości.
- **Vsync:** sprawdzone sondą rAF – okno i headless dają tu ten sam GPU (RTX 5060) i ten sam rytm ekranu, ok. **144 Hz** (6,9 ms). Czas klatki jest więc skwantowany: 6,9 / 13,9 / 20,8 / 27,8 ms = 1 / 2 / 3 / 4 okresy odświeżania. Laptop ma dynamiczne odświeżanie Windows (w jednym przebiegu zaobserwowano ok. 60 Hz), dlatego harness mierzy Hz ekranu przed każdą sceną (kolumna „Hz ekranu”, od commita d08e9a6).
- **Rozdzielczość zegara:** `performance.now()` bez izolacji cross-origin ma krok 0,1 ms – CPU i czasy klatek są zaokrąglone do 0,1 ms.

### Sceny (`tools/bench/scenes.cjs`)

| # | klucz | ustawienie | akcja w oknie pomiaru | dowód (`check`) |
|---|---|---|---|---|
| 1 | lot | `F.respawn()`, lot | trzymany W | prędkość 130, brak lądowania |
| 2 | predkosc | `F.respawn()`, kurs od ZIELONEJ | trzymane W+Shift (dopalacz → lot gwiezdny `motion/starflight.js`) | mediana prędkości ok. 11 980, max 12 000 |
| 3 | dzungla | lądowanie na ZIELONEJ jak `test/glade/walk360.cjs` | trzymany W przez las | 23–27 drzew Meshy, 16 mieszkańców strefy |
| 4 | osada | `F.life.travel(0)` (NEMEA), południe | marsz W + obrót mysz | 27 postaci, 11 NPC |
| 5 | walka | NEMEA, obrona osady (klawisz 7 przy wodzu) | prawdziwy miecz LPM: najeźdźcy, wrogie moby, potem moby | 3 najeźdźców pokonanych, +102 materii, HP bohatera 65–73 |
| 6 | lewiatan | klawisz 8, naładowany strzał z łuku w czarną dziurę (jak `test/otchlan/boss.cjs`) | strzały z łuku w bossa co 0,8 s | stany sink→emerge→circle→tele→lunge→recover… |
| 7 | ciecie | `F.respawn()`, miecz `F.W.wpn=2`, `mode=0`, bez celowania | LPM 2,2 s / pauza 1,8 s, 3 cykle | pełne naładowanie (cK=1) |
| 8 | destrukcja | przed ZIELONĄ jak `test/watchdog/charged-planet.js` | naładowane cięcie na początku okna, potem rozłam | rozłam/pochłonięcie ZIELONEJ (`cutT`/`absT`) |
| 9 | tworzenie | daleko od planet, Stwórca `F.W.wpn=3`, `F.res=9999` | klik w pustkę na początku okna, narodziny | +1 planeta, birth=1 |
| 10 | odlamki | gromada 7–8 statków floty | co 1 s: 3 statki zabite przez `F.fleet.hit` (prawdziwy `kill`), 4 asteroidy `G.astBreak`, 3 wybuchy `G.burst` | 36 statków, ~250 odłamków, 48 asteroid |

Ustawienia testowe (nie wyłączają mechanik): `F.res=9999` w scenie 9, uzupełnianie `S.hp=100` co 0,25 s w scenie 6 (bohater nie ginie w oknie pomiaru), w scenie 10 zniszczenie wywołane przez API floty zamiast celowania.

## Wyniki

**Uwaga – pomiar pod obciążeniem, nie na cichym GPU.** Pełny przebieg 3×10 (`tools/bench/results/chrome-okno-obciazony-2026-12-23.*`, commit e1c58b4 = 624ed0b + narzędzie) wykonano 23.12.2026 ok. 10:20–10:53, gdy na tym samym RTX 5060 równolegle działały regresje Playwright innych sesji: 19–70 procesów chrome, zajętość CPU systemu w oknie pomiaru 37–85 %. Próba pomiaru na cichym GPU (`--wait-quiet`) czekała 11:00–12:40 i GPU ani razu nie było wolne dłużej niż chwilę (2–6 obcych przeglądarek automatycznych); jedyny „cichy” start sceny 1 trafił na odświeżanie ok. 60 Hz (mediana odstępu rAF 16,2 ms) i 50 % CPU, więc go nie użyto. Liczby poniżej są zatem **górnym oszacowaniem** – CPU symulacji i renderu jest zawyżone przez konkurencję o rdzenie, GPU mniej (czasy GPU są stabilne między przebiegami). Pomiar do porównań przed/po należy powtórzyć poleceniem `node tools/bench/run.cjs --wait-quiet=120` na cichym komputerze.

Kolumny: FPS = 1000/średni odstęp rAF; klatka = odstęp rAF; CPU = callback `__M.frame`; sym = CPU − render; GPU z zapytań czasowych; „dł. zadania” = suma long tasks we wszystkich 3 oknach.

| # | Scena | FPS | klatka med ms | p95 ms | p99 ms | max ms | >16,7 ms % | CPU med/p95 ms | sym med | render med | GPU med/p95 ms | draw calls med (max) | trojkaty med (max) | obiekty | czastki max | sterta Δ MB | dl. zadania | zamrozenia |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | Spokojny lot w kosmosie | 88.3 (80.5–113.8) | 13.80 (7.00–13.80) | 14.1 (14.0–20.8) | 20.9 (14.2–27.8) | 21.2 (20.9–90.5) | 3.0 (0.3–9.8) | 9.30 / 12.50 | 4.80 | 4.30 | 1.81 / 5.06 | 214 (229) | 2.30 M (2.32 M) | 3 k | 17 | 13.7 (-2.0–19.9) | 3 | 0/3 |
| 2 | Maksymalna predkosc (dopalacz + lot gwiezdny) | 95.6 (80.7–122.3) | 7.10 (7.00–13.80) | 14.1 (13.9–20.9) | 20.9 (14.4–27.9) | 256.9 (229.1–277.9) | 1.9 (0.9–10.1) | 7.20 / 10.90 | 3.20 | 3.80 | 2.10 / 4.31 | 124 (203) | 1.95 M (3.10 M) | 3 k | 460 | -1.0 (-17.8–2.5) | 7 | 0/3 |
| 3 | Dzungla ZIELONEJ (bohater idzie przez las) | 104.9 (78.7–137.6) | 7.00 (6.90–13.80) | 14.1 (7.2–20.9) | 20.9 (14.0–27.8) | 41.6 (41.5–97.2) | 2.6 (0.4–9.9) | 7.70 / 12.70 | 3.30 | 4.50 | 3.57 / 6.78 | 304 (324) | 7.35 M (7.38 M) | 3 k | 15 | 13.1 (3.0–22.8) | 2 | 0/3 |
| 4 | Osada z NPC (strefa zycia, mieszkancy) | 69.3 (62.5–69.9) | 13.90 | 21.3 (20.9–27.7) | 28.0 (27.9–35.0) | 90.3 (83.2–138.9) | 27.3 (17.9–31.2) | 12.10 / 21.30 | 4.50 | 7.50 | 7.75 / 12.80 | 320 (344) | 4.61 M (4.80 M) | 3 k | 33 | -30.9 (-57.8–0.6) | 7 | 0/3 |
| 5 | Walka z przeciwnikami (obrona osady: najezdzcy i moby, miecz) | 53.9 (53.4–59.2) | 14.20 (14.00–20.50) | 27.8 (27.8–27.9) | 41.4 (34.7–41.6) | 305.3 (215.3–465.4) | 48.3 (42.4–52.9) | 15.20 / 23.90 | 5.80 | 9.40 | 9.86 / 16.07 | 331 (379) | 4.65 M (5.14 M) | 3 k | 30 | -8.7 (-24.1–23.6) | 8 | 0/3 |
| 6 | Walka z Lewiatanem (Otchlan) | 77.3 (66.5–97.5) | 13.80 (7.00–13.90) | 20.9 (14.1–20.9) | 21.2 (20.8–27.8) | 291.5 (284.8–291.8) | 12.3 (2.1–22.7) | 9.60 / 16.60 | 4.80 | 4.70 | 5.41 / 8.38 | 366 (528) | 3.37 M (17.53 M) | 3 k | 575 | 6.7 (-0.3–10.7) | 6 | 0/3 |
| 7 | Naladowane ciecie mieczem (bez celu, w kosmosie) | 72.8 (49.8–74.4) | 13.80 (13.80–14.10) | 20.9 (20.8–34.8) | 34.7 (28.0–62.6) | 402.9 (368.0–548.8) | 16.3 (9.2–47.3) | 10.10 / 17.20 | 4.00 | 6.00 | 12.58 / 20.86 | 853 (1 k) | 46.93 M (49.96 M) | 3 k | 3 k | -1.5 (-4.6–25.2) | 23 | 0/3 |
| 8 | Destrukcja planety (naladowane ciecie w ZIELONA, F.cleave) | 75.5 (57.0–84.6) | 13.80 (13.70–14.00) | 20.9 (14.5–27.7) | 27.8 (21.1–55.5) | 374.9 (326.5–388.7) | 11.4 (4.9–35.1) | 8.60 / 13.90 | 3.90 | 4.80 | 11.00 / 17.04 | 587 (784) | 40.59 M (49.41 M) | 3 k | 657 | -11.3 (-23.4–10.7) | 18 | 0/3 |
| 9 | Tworzenie planety (bron Stworcy, klik w pustke) | 120.9 (90.1–137.4) | 7.00 | 14.0 (7.2–20.9) | 14.3 (13.9–35.0) | 138.3 (132.0–146.0) | 0.8 (0.1–9.8) | 6.90 / 10.40 | 2.40 | 4.30 | 3.28 / 5.22 | 272 (274) | 2.76 M (3.00 M) | 3 k | 0 | -39.4 (-49.1–-10.7) | 10 | 0/3 |
| 10 | Duzo odlamkow i czastek (niszczenie statkow i asteroid) | 76.8 (60.5–93.3) | 13.80 (7.20–13.90) | 20.9 (20.8–27.8) | 41.7 (21.1–41.9) | 104.2 (34.7–152.8) | 12.8 (7.0–31.3) | 10.60 / 19.30 | 4.50 | 6.00 | 7.01 / 9.43 | 506 (552) | 16.40 M (16.80 M) | 3 k | 550 | 4.2 (-57.8–10.9) | 13 | 1/3 |

### Porównanie z celem (60 FPS, p95 < 16,7 ms w standardowej rozgrywce)

- **Spełniają w medianie przebiegów:** 1 lot (p95 14,1), 2 prędkość (14,1), 3 dżungla (14,1), 9 tworzenie planety (14,0). Nawet tu p95 = 2 okresy ekranu 144 Hz, czyli ok. 72 FPS chwilowo, a w najbardziej obciążonym przebiegu p95 rośnie do 20,8 ms – przy konkurencji o CPU nie ma zapasu.
- **Nie spełniają p95 < 16,7 ms:** 4 osada (21,3), 5 walka w osadzie (27,8; jedyna scena poniżej 60 FPS średnio: 53,9 FPS, 48 % klatek > 16,7 ms), 6 Lewiatan (20,9), 7 naładowane cięcie (20,9), 8 rozłam planety (20,9), 10 odłamki (20,9).
- **Przycięcia (max)** 200–550 ms w scenach 2, 5, 6, 7, 8 – powtarzalne w tej samej chwili każdej sceny (np. scena 2 ok. 8,3–8,5 s, scena 7 ok. 5,5–5,7 s, scena 8 ok. 4,2 s, scena 6 ok. 0,4 s i 4–5 s), więc to zdarzenia gry, nie szum.

### Najdroższe sceny i hipotezy (z danych)

1. **Osada / walka w osadzie (4, 5): koszt CPU, nie GPU geometrii.** Tylko ok. 320 draw calls i 4,6 M trójkątów (mniej niż lot gwiezdny w kosmosie), a CPU 12–15 ms/klatkę (render 7,5–9,4 ms, symulacja 4,5–5,8 ms) i GPU 7,8–9,9 ms (p95 12,8–16 ms). Profil CPU sceny 5 (12,8 s okna): `render daylight.js:116` obejmuje **6,8 s** z 11,2 s pętli – przebieg światła dnia na planetach eko co klatkę robi `root.traverseVisible(tag)` całej strefy i bohatera, osobny render cieni kamerą ortho (warstwa 27) i dwa pełnoekranowe przebiegi (promienie w ½ rozdzielczości, resolve), stąd też wyższe GPU. W symulacji najdroższy własny czas ma szum Perlina `game.js:32` (1,14 s) + `fbm game.js:35` (0,19 s) + `elevation frontier.js:24` (0,18 s) – wysokość terenu liczona szumem w JS co klatkę dla bohatera/postaci; dalej `habitat.js:234 update` i `skin.js:58 update` (skinning postaci). Programy shaderów: 224–232 (najwięcej ze scen). Hipoteza: buforować wysokość terenu (siatka lub cache po kierunku), ograniczyć `traverseVisible` w daylight do listy obiektów budowanej przy budowie strefy, renderować cienie co 2. klatkę lub w niższej rozdzielczości.
2. **Naładowane cięcie i rozłam planety (7, 8): GPU i kompilacja shaderów.** Trójkąty skaczą z ok. 2–3 M do **17–50 M** na klatkę (draw calls 540–1000), GPU p95 17–21 ms. W profilu obu scen w czasie własnym wysoko jest `getProgramInfoLog` (0,7–0,77 s) i `setProgram` – three r160 przy `renderer.debug.checkShaderErrors=true` (domyślnie) synchronicznie czeka na link programu przy pierwszym użyciu, czyli w środku walki kompilują się nowe programy; to tłumaczy przycięcia 300–550 ms w tych samych chwilach każdego przebiegu. Hipotezy: (a) prekompilacja materiałów fali/rozłamu (`renderer.compile`/`compileAsync` przy starcie, jak już robi `frontier.js warm()` dla stref), (b) `checkShaderErrors=false` poza trybem testowym, (c) LOD dla połówek planety i efektu fali – 40–50 M trójkątów to rząd wielkości więcej niż reszta gry. Sprint-perf2: połówki mają po ok. 0,33 M trójkątów; 40–50 M to rekwizyty obu połówek (2 × 22,8 M) – częściowo ograniczone pomijaniem sektorów po odciętej stronie płaszczyzny.
3. **Lewiatan (6):** średnio lekki (370 draw calls, 3,4 M trójkątów, GPU 5,4 ms), ale dwa przycięcia ok. 210–290 ms na przebieg: na początku okna (pierwszy strzał z łuku) i ok. 4–5 s (atak bossa `lunge`) – wzór jak przy kompilacji programów (programy 94–95 vs 62 w locie).
4. **Odłamki (10):** 500 draw calls, 16,4 M trójkątów, CPU p95 19 ms; jedyny HANG watchdoga (przebieg 3, `needsUpdate` ← `setup` ← `renderBufferDirect`, WebGLBindingStates) – zatrzymanie > 8 s wątku głównego, ale poza oknem pomiaru (najdłuższa klatka w oknie 153 ms) i przy 85 % zajętości CPU; niepotwierdzone w innych przebiegach, wymaga powtórzenia na cichym GPU.
5. **Lot gwiezdny (2):** lekki (125 draw calls, 2 M trójkątów), ale jedna klatka 230–280 ms ok. 8,3 s w każdym przebiegu – przelot obok PIASKOWEJ/NEMEI przy ~12 000 j/s (programy 212 vs 62 w zwykłym locie → kompilacja przy zbliżeniu do planety/strefy). **Rozwiązane w sprint-perf2** (docs/PERFORMANCE-BUDGET.md, sekcja „Sprint-perf2”): przyczyną była budowa strefy i ok. 150 programów kompilowanych synchronicznie przy wejściu oraz pierwsze rysowanie strefy (ANGLE tworzy shadery i bufory dopiero przy pierwszym draw – sama prekompilacja nie wystarcza, potrzebne rysowanie próbne). Max klatka sceny 2: 77–229 → 42–83 ms (zdarzenie strefy ≤ 35 ms).
6. **Wszystkie sceny:** ok. 17,9 k punktów (gwiazdy) i 3 k obiektów sceny stale; `renderer.render` poza composerem nie występuje; sterta JS bez trendu wzrostowego w 12 s (Δ od −57 do +25 MB, zbieranie śmieci).

### Profil CPU (opcjonalny, wykonany)

`--profile` na scenach 5, 7, 8 (1 przebieg, 23.12 ok. 12:42, też pod obciążeniem; narzut profilera ok. 10–20 %). Najdroższe funkcje (czas własny w 12 s oknie):

| scena | funkcje (plik:linia) |
|---|---|
| 5 walka w osadzie | szum `game.js:32` 1136 ms; `Matrix4.compose three.module.js:6571` 718 ms; `getProgramInfoLog` 561 ms; `multiplyMatrices :6224` 549 ms; `updateMatrixWorld :7720` 509 ms; `projectObject :29679` 394 ms; `getParameters :20598` 283 ms; `fbm game.js:35` 190 ms; `elevation frontier.js:24` 176 ms; `habitat.js:234` 152 ms; `skin.js:58` 142 ms. Czas całkowity: `daylight.js:116` 6844 ms, `F.post free.js:910` 3224 ms |
| 7 cięcie | `updateMatrixWorld` 766 ms; `getProgramInfoLog` 765 ms; `projectObject` 763 ms; `setProgram` 325 ms; `contact solid.js:82` 305 ms; `skin.js:58` 158 ms; `solid.js:68` 130 ms |
| 8 rozłam | `getProgramInfoLog` 709 ms; `compose` 653 ms; `skin.js:58` 445 ms; `updateMatrixWorld` 442 ms; `refreshUniformsCommon` 412 ms; `each solid.js:61` 248 ms; `solid.js:68` 206 ms |

Wspólny wniosek: duża część CPU to macierze świata (`updateMatrixWorld`/`compose`/`multiplyMatrices` – ok. 3 k obiektów, w tym wiele statycznych bez `matrixAutoUpdate=false`) i obchodzenie sceny (`projectObject`), a przycięcia to kompilacja programów w trakcie gry.

## Potrzebne haki w grze (do decyzji integratora)

Harness ich nie wymaga do obecnych pomiarów; ułatwiłyby dokładniejsze dane (tylko w `?test=1`):
1. `window.__benchMarks` – znaczniki `performance.mark` wokół `update()` (podział symulacji na F.post / flota / strefa / postacie) i wokół przebiegu `daylight` (cienie vs promienie vs scena główna). Dziś render CPU zawiera przebieg daylight bez rozdziału.
2. Flaga `?nocheck=1` ustawiająca `renderer.debug.checkShaderErrors=false` – do sprawdzenia, ile przycięć to synchroniczne czekanie na link programów.
3. Publiczny licznik kompilacji programów (`renderer.info.programs.length` jest, ale bez chwili powstania) – np. zdarzenie przy nowym programie, by przypisać przycięcie do materiału.

## Ograniczenia pomiaru

- Brak cichego GPU (patrz wyżej) – wyniki są górnym oszacowaniem, rozrzut między przebiegami duży (np. FPS sceny 1: 80–114).
- Ekran 144 Hz z dynamicznym odświeżaniem; czasy klatek skwantowane do wielokrotności 6,9 ms; FPS nie przekroczy ~144.
- Zegar 0,1 ms; GPU mierzone dla całego callbacku (bez rozbicia na przejścia composera); część pracy GPU (prezentacja, kompozytor Chrome) poza zapytaniem.
- Rozgrzewka 4 s nie kompiluje shaderów zdarzeń, które zachodzą dopiero w oknie (cięcie, rozłam, boss) – to celowe: gracz widzi te przycięcia.
- Sceny 8 i 9 mierzą jednorazowe zdarzenie (rozłam, narodziny) – kolejne przebiegi są niezależne (świeża przeglądarka).
- Wejście myszy przez Playwright (CDP) bez blokady kursora; kamera w scenie 4 obraca się słabo, bo gra oczekuje pointer lock.

