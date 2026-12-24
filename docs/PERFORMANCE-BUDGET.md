# MERIDIAN – budżet wydajności

Sprzęt docelowy: laptop z RTX 5060, 1920×1080, DPR 1, Chrome (ANGLE D3D11). Cel: 60 FPS, p95 czasu klatki < 16,7 ms.
Pomiar: `node tools/bench/run.cjs --wait-quiet=120` (10 scen w prawdziwej pętli gry, opis w [BENCHMARK.md](BENCHMARK.md)).

## Budżet na klatkę (16,7 ms)
| Część | Budżet | Uwagi |
|---|---|---|
| Symulacja CPU (update gry, AI, fizyka, teren) | ≤ 5 ms | szum terenu (fbm/elevation) liczony co klatkę – kandydat do cache |
| Render CPU (obchodzenie sceny, macierze, draw calls) | ≤ 5 ms | ok. 3 tys. obiektów z `updateMatrixWorld`; statyczne obiekty → `matrixAutoUpdate=false` |
| Daylight (cienie strefy + 2 przebiegi pełnoekranowe) | ≤ 2 ms | dziś do 6,8 s z 11,2 s pętli w scenie walki w osadzie (profil BENCH) |
| GPU | ≤ 12 ms (p95) | cięcie/rozłam planety: 17–21 ms p95 |
| VFX (NOVA) | ≤ 1 ms CPU | pula, budżet odległości, presety jakości (docs/VFX-STANDARDS.md) |
| Destrukcja strukturalna (STRUCT) | ≤ 1,5 ms CPU przy aktywnym zawaleniu, ≤ 200 odłamków | |
| NPC (PANTHEON, 9 postaci) | ≤ 0,1 ms | zmierzone 0,02–0,09 ms |

| Zasób | Limit |
|---|---|
| Draw calls | ≤ 400 w eksploracji, ≤ 600 w walce |
| Trójkąty | ≤ 8 M w eksploracji; skoki do 17–50 M przy cięciu planety – do redukcji LOD połówek |
| Programy shaderów | wszystkie kompilowane przed walką (prewarm); żadnej kompilacji w trakcie ciosu |
| Pojedyncza klatka | żadna > 100 ms poza ładowaniem |

## Stan (BENCH 23.12.2026, pod obciążeniem innych testów – górne oszacowanie)
| Scena | FPS med | p95 ms | GPU p95 | draw / tri | w budżecie |
|---|---|---|---|---|---|
| 1 lot | 88 | 14,1 | 5,1 | 214 / 2,3 M | tak |
| 2 prędkość | 96 | 14,1 | 4,3 | 124 / 2,0 M | tak (przycięcie 257 ms – shader) |
| 3 dżungla | 105 | 14,1 | 6,8 | 304 / 7,4 M | tak |
| 4 osada | 69 | 21,3 | 12,8 | 320 / 4,6 M | nie – CPU (daylight) |
| 5 walka w osadzie | 54 | 27,8 | 16,1 | 331 / 4,7 M | nie – CPU (daylight, teren) |
| 6 Lewiatan | 77 | 20,9 | 8,4 | 366 / 3,4 M | nie – p95, przycięcia shaderów |
| 7 naładowane cięcie | 73 | 20,9 | 20,9 | 853 / 46,9 M | nie – GPU, kompilacja shaderów |
| 8 rozłam planety | 76 | 20,9 | 17,0 | 587 / 40,6 M | nie – GPU |
| 9 tworzenie planety | 121 | 14,0 | 5,2 | 272 / 2,8 M | tak |
| 10 odłamki | 77 | 20,9 | 9,4 | 506 / 16,4 M | nie – CPU p95 19 ms |

## Działania
1. Zrobione: `renderer.debug.checkShaderErrors` wyłączone poza `?test=1`/`?dev=1` (`?shadercheck=0/1` wymusza). Pomiar (2 przebiegi, maks. klatka): cięcie 632–673 → 500–521 ms, rozłam 361–757 → 264–451 ms – mniej, ale przycięcia zostają; potrzebny prewarm (pkt 2).
2. Zrobione (sprint-perf): prekompilacja shaderów w tle – `motion/warmup.js` (opis niżej). Liczba nowych programów w oknie pomiaru: cięcie 20–23 → 0, rozłam 18 → 0, Lewiatan 16–17 → 0, walka w osadzie 10 → 0.
3. Zrobione (sprint-perf): daylight – macierze świata raz na klatkę zamiast dwa razy, przebieg cieni obchodzi tylko strefę i bohatera. Cienie aktualizowane co klatkę jak dotąd (bez skakania); `traverseVisible` strefy (oznaczanie warstwy 27) zostaje – koszt mały wobec reszty.
4. Zrobione inaczej niż planowano (sprint-perf): pamięć wysokości w obrębie klatki nie pomaga – zmierzone 2,7 tys. trafień na 10,5 mln wywołań `tH`. Prawie cały szum w osadzie to `motion/sea.js recenter()`: 64×64 próbek terenu w **każdej** klatce, bo próg przeliczenia platu morza liczono od bohatera w 3D (powyżej ok. 280 j. nad poziomem morza warunek był zawsze spełniony). Teraz próg w poziomie (rzut na sferę morza), jak dotąd tuż nad wodą.
5. Częściowo (sprint-perf2): połówki planety mają tylko ok. 0,33 M trójkątów każda – 40–50 M trójkątów przy cięciu to rekwizyty (sektory `b.grp` 22,8 M + klon `b.grp2` 22,8 M; przy cięciu chowanie za horyzontem jest wyłączone). Teraz sektor leżący w całości po odciętej stronie płaszczyzny połówki nie jest rysowany (sekcja „Sprint-perf2”). Zostaje: lżejszy model drzewa rekwizytów (LOD) – nie zrobione.
6. Pomiar bazowy do powtórzenia na cichym komputerze (bez równoległych testów Playwright).
7. Zrobione (sprint-perf2): wejście w strefę przy przelocie obok planety (scena 2) – programów strefy 150 → 34, bank geometrii w tle, prekompilacja i rysowanie próbne porcjami; `matrixAutoUpdate=false` dla statycznych sektorów rekwizytów, postawionych rekwizytów i partii strefy (zysk niemierzalny – sekcja „Sprint-perf2”).

## Sprint-perf 23.12.2026: przed/po

Przełączniki do porównań (ta sama gałąź): `?perf=0` – stara ścieżka daylight i morza, bez prekompilacji i bez stałego światła Otchłani; `?warm=0` – tylko bez prekompilacji; `window.__perfOff=true` – stara ścieżka daylight/morza w działającej stronie (A/B w jednej stronie).

### Benchmark (`tools/bench/run.cjs`, okno Chrome 1920×1080, 144 Hz, RTX 5060 współdzielony)
3 przebiegi każdej wersji, przeplatane (przed, po, przed, po…), 23.12 ok. 15:40–16:25. Na tym samym GPU/CPU działały równolegle testy innych agentów (zajętość CPU systemu w oknach pomiaru 28–79 %, 2–3 obce przeglądarki automatyczne; `--wait-quiet` nie użyty – GPU nie bywa wolne). Wartość = mediana 3 przebiegów; „max” = najdłuższa klatka (mediana, w nawiasie min–max). Wyniki: `%TEMP%\meridian-perf\ab-{base,new}-{1,2,3}.json` (poza repo).

| # | scena | wersja | FPS | p95 ms | p99 ms | max ms | CPU med ms | GPU p95 ms | nowe programy w oknie |
|---|---|---|---|---|---|---|---|---|---|
| 2 | prędkość | przed | 127,6 | 13,9 | 14,0 | 256,8 (222–347) | 5,1 | 4,0 | 141/141/141 |
| 2 | prędkość | po | 97,0 | 14,0 | 20,9 | 215,2 (201–230) | 6,9 | 5,9 | 140/140/140 |
| 4 | osada | przed | 73,9 | 20,9 | 27,7 | 48,7 (21–56) | 11,8 | 11,2 | 0 |
| 4 | osada | po | 66,3 | 20,9 | 27,8 | 41,7 (42–49) | 13,0 | 16,0 | 0 |
| 5 | walka w osadzie | przed | 47,4 | 34,8 | 41,9 | 312,6 (305–417) | 17,3 | 20,2 | 10/10/10 |
| 5 | walka w osadzie | po | 66,5 | 21,0 | 27,9 | 166,6 (111–229) | 12,5 | 16,6 | 3/3/3 → 0 po dodaniu wariantu cieni bohatera (1 przebieg: max 41,8 ms, p95 13,9) |
| 6 | Lewiatan | przed | 73,9 | 20,9 | 21,2 | 236,0 (202–326) | 10,7 | 9,4 | 17/16/16 |
| 6 | Lewiatan | po | 72,5 | 20,9 | 21,2 | **41,7** (28–49) | 11,2 | 10,3 | **0** |
| 7 | naładowane cięcie | przed | 58,8 | 27,6 | 48,5 | 639,2 (410–792) | 11,2 | 20,3 | 20/23/21 |
| 7 | naładowane cięcie | po | 70,3 | 20,9 | 27,8 | **69,8** (62–90) | 10,3 | 20,1 | **0** |
| 8 | rozłam planety | przed | 68,9 | 27,7 | 41,8 | 444,4 (354–486) | 10,8 | 19,1 | 18/18/18 |
| 8 | rozłam planety | po | 83,7 | 20,8 | 27,8 | **48,5** (42–70) | 8,8 | 14,0 | **0** |

Wniosek: przycięcia od kompilacji shaderów w walce zniknęły (maks. klatka 7–13× krótsza, zero nowych programów w oknie). Średnie (FPS, CPU med) w scenach 2 i 4 różnią się w obie strony o tyle, ile wynosi szum obciążenia – porównanie przebiegów z różnych chwil nie rozstrzyga zmian CPU rzędu 2–4 ms, dlatego daylight i morze zmierzono A/B w jednej stronie (niżej). W scenie 2 przycięcie zostaje (pkt 7: budowa strefy).

### Daylight + morze: A/B w jednej stronie (`window.__perfOff` przełączany co 2 s, 24 s, ten sam stan gry)
Okno Chrome 1920×1080, sceny 4 i 5 benchmarku, klatki 3+ po przełączeniu; dwa przebiegi (drugi przy większym obciążeniu komputera).

| scena | przebieg | CPU klatki med (p95) przed → po ms | render composera med przed → po | symulacja med przed → po |
|---|---|---|---|---|
| osada | 1 | 11,6 (16,7) → **8,0** (12,2) | 6,1 → 4,8 | 5,5 → 3,2 |
| osada | 2 | 27,9 (33,4) → 20,5 (25,7) | 15,6 → 12,9 | 11,8 → 7,6 |
| walka w osadzie | 1 | 27,4 (34,4) → 18,0 (26,5) | 16,3 → 12,3 | 10,6 → 5,7 |
| walka w osadzie | 2 | 9,8 (13,9) → **6,6** (9,6) | 5,4 → 4,3 | 4,3 → 2,3 |

CPU klatki w osadzie −30–35 %. Profil CPU sceny 4 (1 przebieg każdej wersji): szum terenu (`game.js:32–37` + `elevation`) 1,75 s z 12 s okna → poza listą najdroższych funkcji; czas `daylight.js render` na klatkę 6,6 → 4,9 ms.

Wygląd: zrzuty osady NEMEA (deterministyczne klatki, ziarno RNG, stoi / idzie / idzie z obrotem kamery) `?perf=0` vs nowa ścieżka: różnice tylko w liściach poruszanych wiatrem i w wodzie, w tych samych miejscach co między dwoma przebiegami starej wersji (szum zegara); cienie na ścieżce, domach i bohaterze bez różnic.

### Prekompilacja (`motion/warmup.js`, wywołanie w `free.js` po `F.solids`)
- Start: gdy gra działa (`S.running`, tryb free) i modele Meshy są wczytane, cała scena (także obiekty ukryte: broń w dłoni, efekty, planety poza kadrem) jest kompilowana `renderer.compileAsync` porcjami po ok. 6 ms w kolejnych zadaniach `setTimeout` (KHR_parallel_shader_compile: sterownik kompiluje w tle). Cel rysowania jak w grze (bufor composera), światła sceny gry. Gotowe po 0,9–2,2 s od startu, najdłuższy plaster zwykle 7–12 ms (pojedynczo do 35–61 ms – duża grupa w jednym kawałku). Start gry nie jest wydłużany (praca po starcie, w tle).
- Próbki efektów tworzonych dopiero przy ciosie (i narodzin planety) trzymane w niewidocznej grupie (nigdy nie rysowane): fala i łuk słońca (`sunArc`, oba warianty), rozłam z czapkami przekroju (`F.warmCut`: te same materiały co `cleaveBuild`+`rift`), iskry skupienia ostrza (`sunFocus` z duel.js), dysk czarnej dziury z łuku (`F.warmDisk`), odłamek kadłuba (`debrisSample`). Trzymają programy, więc `dispose()` efektu nie niszczy programu (fala słońca kompilowała się od nowa przy każdym cięciu).
- Wariant przebiegu cieni dnia (kamera warstwy 27, bez świateł) dla bohatera z bronią.
- Program tworzony drugi raz z tym samym kluczem jest przypinany (limit 64) – w benchmarku 0 takich przypadków po zmianach.
- `motion/rift.js`: przesunięcie płaszczyzny cięcia było wpisane w tekst shadera (`${OF}`) = nowy program przy każdym cięciu; teraz uniform `ofs` (ta sama wartość).
- Światło Otchłani (`motion/abyss.js`): przy wejściu Lewiatana dochodziło nowe `PointLight`, a po walce znikało. Zmiana liczby świateł zmienia klucz programu każdego oświetlanego materiału = rekompilacja całej sceny (to były przycięcia 200–330 ms w scenie 6). Teraz `free.js` trzyma stałe, wygaszone światło-zaślepkę `G.abyssSlot`; spotkanie zdejmuje je ze sceny na czas walki i oddaje po `close()` – liczba świateł stała, światło spotkania jak dotąd usuwane ze sceny (test/pantheon/spawn bez zmian).
- Narodziny planety (`motion/genesis.js`): materiały brył/pyłu/iskier w próbce `growthSample()` (scena 9: 1 → 0 nowych programów).
- `vfx.prewarm` (NOVA) kompiluje teraz ze światłami sceny i do bufora composera (wcześniej klucz nie pasował i program i tak powstawał przy pierwszym ciosie).
- Benchmark wypisuje nowe programy w oknie pomiaru (materiał, obiekt, chwila; `Material.onBuild`) i stan `F.warm`.

## Sprint-perf2 23.12.2026: wejście w strefę, statyczne macierze, rozłam

Przełącznik do porównań: `?perf2=0` – stara ścieżka wszystkich zmian sprint-perf2 (`?perf=0` wyłącza też je). `F.cutCull=false` w działającej stronie – bez pomijania sektorów przy cięciu. Warunki: ten sam laptop (RTX 5060 współdzielony), równolegle testy innych agentów (CPU systemu 26–58 %, 0–2 obce przeglądarki automatyczne).

### Przyczyna przycięcia ok. 200 ms w scenie 2 (dowody: profil CPU `tools/bench/zone-probe.cjs --profile`, podział klatki)
1. Klatka wejścia w strefę: `habitat()` buduje bank geometrii (37–60 ms, zimny JIT), potem `frontier.js warm()` kompilował synchronicznie ok. 150 programów (45–157 ms; każda partia roślin miała własny `customProgramCacheKey` = nazwa partii, mimo identycznego shadera; w `?test=1` dodatkowo `getProgramInfoLog` czeka na link).
2. Ok. 4 s później (zejście, strefa staje się widoczna): kolejne programy (postać, Grazer, drzewa Meshy z LOD) i ich warianty cieni, dwa pełnoekranowe przebiegi `daylight.js`, 16–22 tekstury i ok. 80 geometrii trafiają do GPU w jednej klatce: 150–230 ms. Nawet prekompilowane programy kosztowały do ok. 28 ms przy pierwszym rysowaniu (ANGLE/D3D11 tworzy shader i bufory dopiero przy pierwszym draw).

### Zmiany (`motion/habitat.js`, `motion/frontier.js`, `motion/daylight.js`, `free.js`)
- Partie roślin dzielą program wg wariantu animacji (`hab-push…`/`hab-sway…` + amplituda): programy jednej strefy 150 → 34 (cała gra w osadzie 257 → 139).
- Bank geometrii strefy (`zonePrep`) liczony w tle porcjami po 4 ms, gdy bohater zbliża się do planety (eko 0,9 R, pozostałe 0,6 R), i dla planet eko w chwilach bezczynności; przy wejściu `habitat()` bierze gotowy bank. Koszt: ok. 1,8 MB sterty JS na planetę (3 planety eko ≈ 5,4 MB).
- `warm()`: kompilacja programów strefy (kamera gry i kamera cieni, warstwa 27) w porcjach po 5 ms, potem „rysowanie próbne” – po jednym obiekcie na zadanie do celu 4×4 (HalfFloat), też w wariancie cieni; tekstury `initTexture` po jednej na zadanie. Anulowane przy zmianie strefy.
- `daylight.js`: cele promieni/resolve w rozmiarze bufora composera i oba pełnoekranowe programy kompilowane i rysowane raz po starcie (ok. 24 MB GPU zajęte od startu zamiast od pierwszego lądowania).
- Drzewa Meshy strefy tworzone razem ze strefą (także niewidoczną), a nie przy pierwszym pokazaniu.

### Wynik: scena 2 (`tools/bench/run.cjs --scenes=2`), 3 przebiegi każdej wersji przeplatane
| wersja | max klatka ms (przebiegi) | nowe programy w oknie | klatki zdarzenia strefy |
|---|---|---|---|
| `?perf2=0` | 228,9 / 125,1 / 76,6 | 150–153 | 76–229 ms |
| nowa | 75,8 / 41,6 / 83,4 | 34 | ≤ 34,8 ms |

Maks. 75,8 i 83,4 ms w nowej wersji wypadły 0,5–1,3 s po starcie okna, poza zdarzeniem strefy (stara wersja ma takie same, np. 104 ms w 2,16 s) – szum obciążenia. `zone-probe` (2 przebiegi): okno strefy (0,3 s przed – 2 s po wejściu) maks. 52–173 ms → 20,8–27,8 ms; klatka pokazania strefy bez przycięcia (maks. w całym przebiegu 48,7 / 69,6 ms). Najdłuższa porcja przygotowania banku: 36,5 ms (zimny JIT, tuż po starcie).

Wygląd (deterministyczne zrzuty, ziarno RNG, sztuczny zegar): osada stara/nowa 0,001 % pikseli różnych (stara/stara 0 %), lot nad NEMEĄ 0 %, rekwizyty ZIELONEJ 0 %.

### `matrixAutoUpdate=false` dla statycznych obiektów
Statyczne: sektory rekwizytów planet (`InstancedMesh`), rekwizyty `F.mkProp`, partie instancji strefy (707 z 3586 obiektów w osadzie). Nie ruszane: drzewa animowane, NPC, posterunek (`motion/structure.js` – zburzenie przesuwa części), Meshy z LOD. A/B w jednej stronie (osada, przełączanie flagi): `scene.updateMatrixWorld` 0,38 vs 0,415 ms i 0,412 vs 0,407 ms, CPU klatki med 9,4/9,4 i 6,9/6,8 ms – zysk w granicach szumu (całe `scene.updateMatrixWorld` to ok. 0,4 ms na klatkę; skąd wysoka pozycja `compose` w profilach scen 5/7/8 – niezbadane). Niewidoczne grupy rekwizytów (ok. 630 obiektów) nadal są obchodzone – możliwy dalszy krok.

### Rozłam planety: rekwizyty po odciętej stronie
`propCull` (free.js): w czasie cięcia każda połówka (`b.grp`, `b.grp2`) pomija sektory, których sfera otaczająca leży w całości po odrzucanej stronie płaszczyzny cięcia (margines 5 % R) – shader i tak by je odrzucił. Pomiar (cięcie ZIELONEJ, ten sam przebieg): widoczne sektory 408 → 266 (cutT 1,7–2,9), 408 → 57 (cutT 4,9); trójkąty w głównej fazie ok. 45,7 M → 32–37,5 M, później 10 M → 3,8 M. Zrzut tej samej klatki z `F.cutCull` włączonym i wyłączonym: 0 % różnych pikseli (3 chwile cięcia). Próba chowania za horyzontem osobno dla każdej połówki: bez zysku (kamera po odrzucanej stronie obu płaszczyzn) – wycofana. Czas GPU scen 7/8 po tej zmianie niezmierzony.

## Presety grafiki 24.12.2026
Ustawienia: `motion/gfx.js` (`G.gfx`), tabela i warunki pomiaru w [BENCHMARK.md](BENCHMARK.md) (`tools/bench/gfx-ab.cjs`). Niska względem Ultra oszczędza 36–50 % czasu GPU w 4K i 15–29 % w 1080p (lot, dżungla, osada); nie obniża kosztu CPU, który w 1080p ogranicza klatkę. Dalsze przyspieszenie gry wymaga pracy nad CPU, nie nad presetami.
