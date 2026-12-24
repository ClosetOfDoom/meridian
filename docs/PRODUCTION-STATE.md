# MERIDIAN – stan produkcji (sprint AAA, od 23.12.2026)

## Gałęzie
- **sprint-aaa** – gałąź integracyjna sprintu (od `glade-naprawy` f49cd13 + scalona `narzedzia-compat`). Tylko sesja główna (integrator) edytuje tu game.js, free.js, index.html.
- glade-naprawy – najnowsza gra przed sprintem: wszystkie integracje (glade, ensemble, wilderness-ii, dominion, echa, atlas, focus, lewiatan, sunblade, rozłam, poprawki-gry) + poprawki z naprawa-charged (cherry-pick).
- naprawa-charged – produkcja 96d48a7 + te same poprawki (bez nowych funkcji glade).
- Produkcja Netlify = 96d48a7 (poprawki-gry). Bez pusha i deployu bez polecenia właściciela.
- Klony agentów: C:\dev\ws-meridian-forge (sprint-forge, FORGE: Blender, modele), C:\dev\ws-meridian-chronicle (sprint-chronicle, CHRONICLE: fabuła, pamięć świata). Plik .agent-lock w każdym. Integracja ich commitów: cherry-pick/merge do sprint-aaa przez sesję główną.

## Etap 1 – stabilność (zrobione)
| Commit | Co |
|---|---|
| 3e10381 | tools/watchdog.cjs – watchdog poza stroną (STALL głównego płótna, HANG ze stosem przez CDP, wyjątki, odrzucone obietnice, longtask, utrata kontekstu WebGL); test/watchdog/selftest.cjs 3/3; scenariusze charged-planet.js, build-then-cleave.js |
| c60f9b0 | ?test=1: brak `F is not defined` przy starcie (game.js frameBody); test nova/testmode (przed FAIL, po PASS) |

Dowód P0 (zawieszenie przy naładowanym cięciu w planetę):
- produkcja 96d48a7 (lokalna kopia z gita, port 4175): `node tools/watchdog.cjs http://127.0.0.1:4175/ --scenario test/watchdog/build-then-cleave.js` → TypeError w F.cleave (InstancedBufferAttribute.copy), STALL, kod 1. Ścieżka gracza: planeta Stwórcy → budowle (F.mkProp, zwykłe siatki w grupie planety) → naładowane cięcie.
- sprint: ten sam scenariusz → pętla żyje, kod 0. test/nova/mixed: produkcja TypeError, sprint PASS.
- pojedyncze cięcie świeżej ZIELONEJ (sama grupa instancji) nie zawieszało także produkcji.

## Fabuła – akt I i pamięć świata (podpięte)
| Commit | Co |
|---|---|
| b565d7c | scalenie sprint-chronicle (moduły) |
| 54f5741 | integracja w grze: F.memory, F.story, obserwatory, cel na HUD, zapis v4 (migracja 3->4), konsekwencje UCHODŹCY (ecology.spawnRefugees), WDZIĘCZNOŚĆ (T przy strażniku osady), DZIEDZICTWO (planeta Stwórcy rośnie, odtwarzana po wczytaniu) |

Testy: test/chronicle/akt1.cjs 13/13 (dwa przebiegi), test/flota/zapis.cjs 11/11, test/chronicle/memory.mjs 10/10, story.mjs 8/8. Wstrzyknięte w teście (nie grane): walka z Lewiatanem (zdarzenia bossa) i zniszczenie zamieszkanej planety (wpis pamięci); rozmowa z Orionem ustawia F.nearB (podejście do istoty sprawdza test/konstelacje).

## Modele (FORGE)
- bc1ce9f: scalenie sprint-forge: tools/assets (inspect/optimize/validate/podglądy Blendera), docs/ASSET-AUDIT.md, assets/forge: animal_grazer (szkielet, walk/run/idle), tree_broad (normalne korony, AO), b_orion (metal/szorstkość, 1988→787 KB); asset-validate 7/7.

## Etap 2 – narzędzia, reżyser, visual QA (zrobione)
| Commit | Co |
|---|---|
| fea466d | tryb reżyserski (?dev=1), tools/qa/run.cjs: scenariusze w prawdziwej pętli gry, arkusze 4×3, wideo, --trace |
| d3d8fa8 | dostępność: suwaki wstrząsów kamery i błysków (test focus/dostepnosc 5/5) |
| 9d33865, 105080f, 6dad26e | docs/VISUAL-QA.md – stan scenariuszy, arkusze docs/visual-qa/ |

## Etap 3 – kamera, świat, bossowie, ruch (zrobione)
| Commit | Co |
|---|---|
| bea8976 | kamera omija budynki osad (raycast po siatkach budynków w obie strony + cylindry r≥6, uniesienie wysięgnika); test/kamera/budynki.cjs (produkcja 96d48a7: FAIL, sprint: PASS) |
| 5098566 | Orion był 4268 j. pod powierzchnią ZIELONEJ – istoty wydobywane promieniowo nad planety; kamera dialogowa (dwuujęcie / przez ramię); test/kamera/dialog.cjs, orion-dostepny.cjs |
| 77b6863 | zejście J na NEMEĘ: mgła przyziemna gaśnie z wysokością kamery, chmury rzedną przy kamerze (biel 177→151) |
| 758a8c6 | PANTHEON: Lewiatan (rig wężowy, wynurzenie, 3 fazy, qaSpawn/qaFight), czarne dziury z orbitami. Uwaga balans: nowe ataki (wir 20 + gruz 8, rozbłysk 18), pancerz fazy II (płyty 4 HP, rdzenie ×2), szarża fazy III tylko po chybieniu; HP 84 i progi bez zmian |
| 9563d20 | kamera walki z Lewiatanem: bohater 100% w kadrze, głowa bossa w kadrze +20 pp (test/kamera/boss.cjs) |
| 58cffb3 | FORGE2: drzewa z LOD (tree_ancient/canopy/desert), kolizja pni, zanikanie per instancja, Łuk Gwiezdny, model Oriona |
| 8a1e28e | KINETIC: stopy na ziemi, bezwładność, celowanie w ruchu, peleryna Verleta, pochylenie lotu, kamera boost |
| 6dad26e | QA 19 (konwój w kadrze), 24 (wybrzeże VELIN: wejście, pływanie, wyjście) |

## Etap 4 – scalenia agentów, HUD, wydajność, slice (zrobione)
| Commit | Co |
|---|---|
| 62855a8 | `F is not defined` w każdej klatce w trybie ?test=1 (KINETIC, F.stepInfo bez osłony) – ramka BŁĄD na ekranie; test/nova/testmode przed FAIL, po PASS |
| 626f143 | HUD: etykiety celów nie prześwitują przez planetę, bez nakładania; test/hud/etykiety.cjs (przed 12 FAIL, po PASS) |
| 8f91891 | BENCH: tools/bench (10 scen w prawdziwej pętli), docs/BENCHMARK.md |
| 8d6cba0 | checkShaderErrors tylko w ?test/?dev; docs/PERFORMANCE-BUDGET.md |
| 6e84f31 | PANTHEON: NaN w shaderach atmosfery/wody (czarna plama QA 15), ożywione NPC |
| 4143504 | NOVA: motion/vfx, ślad z kości ostrza, 9 materiałów trafień, Supernowa, poprawki QA 08/10/21, VFX-STANDARDS |
| 10bae50, bba8e75 | STRUCT: destrukcja strukturalna (posterunek Dominium przy zajętej osadzie, graf podpór, odłamki), test/struct/collapse 24/24 |
| 729c154 | kamera na gruncie trzyma stopy bohatera w kadrze po podniesieniu nad wzniesienie; test/kamera/posterunek.cjs |
| 271608a | tools/qa/slice.cjs – vertical slice 129 s (17 ujęć) → _archiwum/MERIDIAN-AAA-vertical-slice.mp4 |
| f3afbdd | deploy.mjs obejmuje assets/forge/*/*.glb (bez tego produkcja nie miałaby drzew FORGE2 ani Oriona); tools/build-local.mjs → _archiwum/MERIDIAN-build-<sha>.zip, sprawdzony na serwerze z paczki |

| 0c67c17 | GAIA: region bohaterski NEMEA (motion/nemea.js) – trakt, brama, Studnia Korzeni, targ, ogród, brzegi i bród |
| 214b7e7 | audit/leaks: pula VFX (userData.vfxPool) liczona osobno z limitem 48 – usunięte losowe FAIL; 5/5 PASS |
| 90e9878 | PERF: prekompilacja shaderów w tle (motion/warmup.js), tańsze daylight i morze, zaślepka światła Lewiatana |

| 8ee1116 | kamera naziemna bliżej (46/15 → 34/11): bohater ~20% wysokości kadru; lot, boost, celowanie bez zmian |
| e66b07f | STRUCT2: zburzony posterunek trwały w zapisie (pole `struct`, zapis zostaje v4, wstecznie zgodny); test/struct/persist.cjs (przed 3 FAIL, po 17 PASS) |
| 48726e5 | GAIA2: mgiełka i smuga wodospadu, tęczowy refleks w południe, dym z 10 kominów zależny od pory dnia (motion/nemea-atmo.js); +2 draw calle, ~0,01 ms; test/nemea/atmo.cjs 32/32 |
| 822586c | PERF2: wejście w strefę planety – programy strefy 150 → 34, bank geometrii w tle, prekompilacja i rysowanie próbne porcjami; scena 2 maks. klatka 229/125/77 → 76/42/83 ms (zdarzenie strefy ≤ 35 ms); culling sektorów po cięciu planety; ?perf2=0 wyłącza. Konflikt motion/habitat.js: zachowane zonePrep (PERF2) i atmosphere (GAIA2) |

Regresja po wszystkich scaleniach: 36/36 testów rc=0; po scaleniach etapu 5 18/18 rc=0 (nemea/atmo, struct ×2, kamera ×5, forge/ingame, nova/testmode, audit/leaks, glade/walk360, hud, pantheon ×3, flota/zapis, kinetic/strafe). Raport końcowy: docs/AAA-PRODUCTION-REPORT.md.

## Agenci
- CHRONICLE, FORGE, FORGE2, KINETIC, PANTHEON, BENCH, NOVA, STRUCT, GAIA, PERF, STRUCT2, GAIA2, PERF2 – zakończeni, scaleni. Żaden agent nie pracuje.

## Wyniki testów
- regresja 72 testów (runall30) PASS; po każdym scaleniu zestaw dotkniętych obszarów PASS (szczegóły w opisach commitów i VISUAL-QA.md).

## Sprint II (24.12.2026, zrobione)
- Ostatni kod gry 8aa8356; zmiany, testy, wydajność i materiał wizualny: [MERIDIAN-HANDOFF.md](../MERIDIAN-HANDOFF.md) §5–7. Ten plik opisuje wcześniejsze etapy.

## Problemy / ryzyka
- Chromium z Playwright w testach używa prawdziwego GPU (RTX 5060), nie SwiftShadera.
- tools/qa/run.cjs zapisuje arkusze względem cwd – przy uruchomieniu spoza repo podawać --sheet C:/dev/meridian/docs/visual-qa.
- Scena ZIELONEJ ~6,4 mln trójkątów (FORGE2) – do oceny w benchmarku.
- C:\dev\meridian\camA\ – tymczasowe klatki testu kamery; rm-logged odmawia (chroniony katalog repo) – czeka na decyzję właściciela.

## Niewykonane
- wydajność: rozmieszczanie obiektów strefy przy pokazaniu (20–45 ms CPU), lżejszy model drzewa rekwizytów (główne źródło trójkątów przy cięciu planety); matrixAutoUpdate dał zysk w granicach szumu;
- wodospad NEMEI niewidoczny od bramy w dżungli (zasłaniają go drzewa);
- build lokalny 9616561 i film v2 sprzed etapu 5 – nowy build po decyzji o usunięciu starych paczek (rm-logged odmawia w repo).
