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

## Presety grafiki (sprint2-present2, 24.12.2026)

`node tools/bench/gfx-ab.cjs --url=…` – jedna strona, ta sama scena, presety przełączane na przemian w obracanej kolejności (6 rund po 1,4 s, w 4K 5 rund), prawdziwa pętla klatek, Chrome bez okna, RTX 5060 Laptop (ANGLE D3D11). Kod gry: b13f041. „Wysoka" to dotychczasowy wygląd.

**Warunki:** komputer dzielony z innymi agentami (ok. 50 procesów node, 6–13 obcych przeglądarek, CPU 68–88 %). Bezwzględne czasy klatek i p95/p99 są zawyżone; wiarygodne są różnice między presetami, bo obciążenie rozkłada się na wszystkie po równo.

### 1920×1080

| Scena | Preset | klatek | klatka med / p95 / p99 ms | CPU med / p95 / p99 ms | GPU med / p95 / p99 ms | GPU: mediana rund (min–max) | draw calls | trójkąty mln | CPU komputera |
|---|---|---|---|---|---|---|---|---|---|
| lot | Niska | 314 | 20,8 / 55,6 / 125,0 | 16,8 / 54,7 / 92,5 | 5,7 / 20,1 / 39,0 | 5,5 (4,9–7,1) | 154 | 2,2 | 87 % |
| lot | Średnia | 284 | 20,8 / 62,5 / 167,5 | 17,1 / 54,9 / 111,1 | 6,0 / 21,0 / 46,3 | 5,4 (5,0–8,0) | 147 | 2,2 | 87 % |
| lot | Wysoka | 290 | 21,0 / 69,3 / 104,2 | 18,7 / 59,3 / 92,6 | 6,5 / 19,6 / 62,0 | 6,4 (5,4–8,1) | 149 | 2,2 | 87 % |
| lot | Ultra | 339 | 20,8 / 62,4 / 83,4 | 15,8 / 39,4 / 68,6 | 6,7 / 25,0 / 48,7 | 6,7 (5,3–8,9) | 153 | 2,2 | 87 % |
| dzungla | Niska | 406 | 20,8 / 28,0 / 41,7 | 17,7 / 27,4 / 37,9 | 6,8 / 11,3 / 15,4 | 6,8 (6,5–7,2) | 335 | 6,7 | 87 % |
| dzungla | Średnia | 343 | 20,8 / 48,6 / 76,5 | 18,4 / 42,4 / 75,8 | 7,2 / 16,4 / 45,9 | 6,9 (6,7–9,3) | 352 | 7,0 | 87 % |
| dzungla | Wysoka | 361 | 20,8 / 41,8 / 97,3 | 18,3 / 38,6 / 90,6 | 7,5 / 12,0 / 19,0 | 7,4 (7,4–8,4) | 337 | 7,4 | 87 % |
| dzungla | Ultra | 356 | 20,8 / 48,5 / 91,0 | 17,9 / 40,2 / 87,4 | 8,0 / 15,1 / 28,1 | 8,1 (7,5–9,3) | 336 | 7,5 | 87 % |
| osada | Niska | 281 | 21,7 / 55,7 / 250,2 | 22,3 / 52,2 / 242,3 | 9,8 / 20,5 / 91,9 | 10,0 (7,8–28,4) | 334 | 3,8 | 88 % |
| osada | Średnia | 264 | 21,3 / 41,7 / 340,2 | 22,7 / 39,7 / 129,1 | 10,6 / 18,7 / 25,4 | 10,0 (5,5–11,5) | 346 | 4,2 | 88 % |
| osada | Wysoka | 243 | 21,0 / 111,2 / 187,6 | 21,6 / 107,3 / 184,6 | 10,9 / 38,6 / 139,1 | 10,8 (9,8–35,2) | 339 | 4,6 | 88 % |
| osada | Ultra | 233 | 27,6 / 69,6 / 284,8 | 23,1 / 73,7 / 123,9 | 13,8 / 33,8 / 57,8 | 13,1 (11,6–21,5) | 339 | 4,9 | 88 % |
| walka | Niska | 341 | 20,8 / 62,6 / 104,1 | 18,0 / 54,5 / 97,9 | 8,5 / 23,8 / 40,8 | 8,2 (7,2–19,1) | 302 | 4,1 | 68 % |
| walka | Średnia | 251 | 20,8 / 62,5 / 180,9 | 15,5 / 58,2 / 117,4 | 13,7 / 28,4 / 50,0 | 13,1 (–––) | 304 | 4,7 | 68 % |
| walka | Wysoka | 252 | 27,8 / 55,7 / 167,2 | 19,0 / 50,8 / 159,7 | 18,3 / 28,6 / 49,7 | 15,0 (13,7–27,6) | 309 | 5,2 | 68 % |
| walka | Ultra | 266 | 27,7 / 69,4 / 111,1 | 20,4 / 61,2 / 100,7 | 18,1 / 40,2 / 46,4 | 16,5 (13,6–39,2) | 302 | 5,6 | 68 % |
| lewiatan | Niska | 196 | 27,7 / 104,0 / 319,5 | 19,6 / 84,5 / 215,3 | 11,2 / 31,5 / 53,2 | 14,3 (8,0–26,9) | 373 | 3,2 | 70 % |
| lewiatan | Średnia | 240 | 20,8 / 104,2 / 194,5 | 16,0 / 99,1 / 191,4 | 10,2 / 38,8 / 81,5 | 10,5 (6,4–29,2) | 290 | 3,3 | 70 % |
| lewiatan | Wysoka | 224 | 27,7 / 111,2 / 264,0 | 21,5 / 130,9 / 215,2 | 8,3 / 33,0 / 82,9 | 9,1 (7,2–19,7) | 374 | 3,2 | 70 % |
| lewiatan | Ultra | 192 | 27,8 / 118,1 / 354,1 | 26,2 / 94,5 / 298,5 | 9,2 / 29,0 / 57,9 | 10,0 (8,1–19,8) | 335 | 3,2 | 70 % |
| destrukcja | Niska | 408 | 20,7 / 41,7 / 62,5 | 16,5 / 37,8 / 55,1 | 4,6 / 12,4 / 19,8 | 4,2 (3,7–10,7) | 310 | 2,4 | 86 % |
| destrukcja | Średnia | 395 | 20,8 / 41,6 / 69,1 | 17,3 / 39,2 / 59,9 | 4,4 / 10,9 / 17,6 | 4,2 (3,9–9,6) | 311 | 2,4 | 86 % |
| destrukcja | Wysoka | 382 | 20,7 / 41,7 / 83,7 | 16,0 / 38,3 / 79,3 | 4,3 / 11,8 / 30,2 | 4,2 (3,9–5,8) | 310 | 2,4 | 86 % |
| destrukcja | Ultra | 413 | 14,0 / 34,8 / 118,0 | 15,1 / 35,5 / 93,7 | 4,6 / 9,9 / 21,6 | 4,7 (4,1–5,0) | 310 | 2,4 | 86 % |

### 3840×2160 (te same polecenia CPU, 4x więcej pikseli: koszt samego GPU)

| Scena | Preset | klatek | klatka med / p95 / p99 ms | CPU med / p95 / p99 ms | GPU med / p95 / p99 ms | GPU: mediana rund (min–max) | draw calls | trójkąty mln | CPU komputera |
|---|---|---|---|---|---|---|---|---|---|
| lot | Niska | 396 | 13,9 / 35,1 / 90,3 | 12,3 / 28,4 / 68,2 | 5,3 / 9,8 / 20,8 | 5,4 (4,6–6,6) | 180 | 2,3 | 86 % |
| lot | Średnia | 399 | 13,9 / 34,9 / 83,5 | 11,3 / 31,3 / 57,5 | 5,7 / 11,3 / 19,6 | 5,8 (5,2–8,4) | 208 | 2,2 | 86 % |
| lot | Wysoka | 389 | 13,9 / 41,7 / 69,4 | 11,7 / 29,3 / 48,5 | 6,6 / 13,0 / 30,1 | 6,7 (6,1–8,6) | 208 | 2,2 | 86 % |
| lot | Ultra | 423 | 13,9 / 27,9 / 48,7 | 12,2 / 22,3 / 35,7 | 8,3 / 11,5 / 17,0 | 8,4 (8,1–8,9) | 169 | 2,2 | 86 % |
| dzungla | Niska | 282 | 20,9 / 43,3 / 111,2 | 18,6 / 40,9 / 76,9 | 8,3 / 20,5 / 54,7 | 8,3 (7,3–9,9) | 342 | 6,7 | 87 % |
| dzungla | Średnia | 292 | 20,8 / 41,8 / 90,1 | 18,1 / 37,1 / 60,9 | 9,0 / 27,0 / 59,6 | 9,1 (8,4–10,2) | 349 | 7,1 | 87 % |
| dzungla | Wysoka | 315 | 20,8 / 35,8 / 55,6 | 17,0 / 34,2 / 50,8 | 10,1 / 21,5 / 64,8 | 10,1 (9,5–11,6) | 333 | 7,4 | 87 % |
| dzungla | Ultra | 286 | 20,8 / 55,5 / 76,4 | 17,8 / 47,8 / 74,9 | 13,4 / 40,9 / 67,0 | 14,0 (12,8–14,7) | 332 | 7,5 | 87 % |
| osada | Niska | 278 | 20,9 / 48,6 / 131,9 | 19,5 / 42,2 / 130,8 | 10,4 / 23,5 / 53,2 | 10,8 (9,7–11,3) | 334 | 3,8 | 87 % |
| osada | Średnia | 254 | 20,9 / 55,6 / 111,1 | 21,1 / 50,7 / 110,2 | 12,8 / 27,8 / 51,7 | 12,5 (12,1–17,3) | 337 | 4,2 | 87 % |
| osada | Wysoka | 229 | 20,9 / 48,6 / 83,5 | 18,7 / 42,4 / 73,5 | 15,3 / 26,7 / 66,1 | 16,1 (–––) | 344 | 4,6 | 87 % |
| osada | Ultra | 256 | 20,9 / 48,7 / 104,1 | 21,2 / 47,5 / 105,8 | 20,9 / 36,0 / 62,9 | 20,1 (19,1–23,1) | 340 | 4,9 | 87 % |
| lewiatan | Niska | 339 | 15,4 / 41,7 / 69,6 | 14,2 / 34,7 / 68,6 | 9,0 / 16,6 / 45,7 | 9,0 (8,0–10,1) | 416 | 6,7 | 87 % |
| lewiatan | Średnia | 387 | 14,0 / 34,7 / 55,4 | 13,9 / 29,2 / 42,4 | 9,5 / 15,0 / 24,5 | 9,4 (9,0–10,3) | 393 | 3,3 | 87 % |
| lewiatan | Wysoka | 330 | 14,0 / 48,7 / 90,3 | 13,2 / 42,9 / 87,9 | 12,6 / 19,0 / 32,5 | 12,0 (11,3–13,3) | 389 | 3,3 | 87 % |
| lewiatan | Ultra | 283 | 20,8 / 62,5 / 145,9 | 14,5 / 54,5 / 148,5 | 14,6 / 24,8 / 50,2 | 15,9 (13,2–16,9) | 385 | 3,3 | 87 % |

### Wnioski

- W 1080p klatkę ogranicza **CPU** (mediana 15–26 ms przy zajętym komputerze), więc preset nie zmienia płynności w sposób mierzalny. Preset obniża koszt GPU; CPU (symulacja, macierze, draw calls) zostaje.
- GPU w 1080p, Niska względem Ultra: lot −15 %, dżungla −15 %, osada −29 %, walka −53 % (walka: przebieg z dużym rozrzutem i zmienną liczbą przeciwników, tylko orientacyjnie).
- **Lewiatan w 1080p nie rozstrzyga:** rozrzut rund 6–29 ms jest większy niż różnice między presetami (Niska wyszła nawet drożej od Ultra: 11,2 i 9,2 ms); różnicę widać dopiero w 4K.
- GPU w 4K, Niska względem Ultra: lot −36 %, dżungla −38 %, osada −50 %, Lewiatan −38 %. Kolejność Niska < Średnia < Wysoka < Ultra zachodzi w każdej scenie 4K.
- Scena `destrukcja` w tym pomiarze zaczyna się już po rozłamie (zdarzenie trwa krócej niż rozgrzewka czterech presetów), więc **nie** mierzy samego rozłamu; presety są tam nieodróżnialne.
- `run.cjs` z osobną przeglądarką na każdy preset nie nadaje się tu do porównań: przy tym obciążeniu Niska wypadała raz drożej, raz taniej od wersji bazowej (po 1 przebiegu, wyniki odrzucone).
- Kamera, podpowiedzi i dźwięk przestrzenny (CPU, osada NEMEA, 5000 wywołań): `cameraFeel` 1,1 µs, `hints` 0,12 µs, `spatial.update` 0,1 µs na klatkę.

## Sprint II, cichy komputer (24.12.2026, przed fb40bd8, po 8aa8356)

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

