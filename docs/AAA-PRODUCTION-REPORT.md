# MERIDIAN – raport końcowy sprintu AAA (23.12.2026)

Gałąź: `sprint-aaa` (lokalnie, bez push i bez deployu). Produkcja Netlify bez zmian (96d48a7).
Silnik: vanilla Three.js r160, bez migracji, bez płatnych API, subskrypcji ani nowych instalacji.

## 1. Co powstało
| Obszar | Wynik | Gdzie |
|---|---|---|
| Stabilność | watchdog poza stroną (zawieszenia, utrata WebGL); naprawione zawieszenie przy naładowanym cięciu w budowle; `F is not defined` w każdej klatce trybu testowego | tools/watchdog.cjs, 3e10381, c60f9b0, 62855a8 |
| Reżyser i visual QA | 25 scenariuszy w prawdziwej pętli gry, arkusze 4×3, wideo, zwolnione tempo, `--trace` | tools/qa/run.cjs, motion/director-scenarios.js, docs/VISUAL-QA.md |
| Ruch (KINETIC) | stopy na ziemi, bezwładność, celowanie w ruchu, peleryna Verleta, pochylenie lotu, kamera boost | docs/ANIMATION-STANDARDS.md |
| Walka i VFX (NOVA) | motion/vfx (pula, budżet odległości, presety jakości), ślad z kości ostrza, 9 materiałów trafień, Supernowa; brak wybielenia przy cięciu planety, okrągłe cząstki, czytelne ładowanie promienia | docs/VFX-STANDARDS.md |
| Destrukcja (STRUCT) | posterunek Dominium przy zajętej osadzie: graf podpór, odłamki z własną fizyką (≤200, ≤0,5 ms), pył, sprzątanie zasobów | motion/structure.js, test/struct/collapse.cjs |
| Modele i flora (FORGE, FORGE2) | narzędzia assetów, drzewa z LOD i kolizją pni, Łuk Gwiezdny, poprawiony Orion | docs/ASSET-AUDIT.md, assets/forge |
| Boss i postacie (PANTHEON) | Lewiatan (rig wężowy, wynurzenie, 3 fazy), czarne dziury z orbitami, ożywione NPC; usunięty NaN w shaderach atmosfery (czarna plama) | test/pantheon/* |
| Fabuła (CHRONICLE) | pamięć świata, akt I, trzy konsekwencje (uchodźcy, wdzięczność, dziedzictwo), zapis v4 | docs/NARRATIVE-BIBLE.md |
| Kamera (sesja główna) | omija budynki osad, dwuujęcie/przez ramię w rozmowach, kamera walki z Lewiatanem, stopy bohatera w kadrze na zboczach | test/kamera/* (6 testów) |
| Świat | Orion wydobyty spod powierzchni ZIELONEJ (błąd produkcji), zejście w atmosferę bez wybielenia, region bohaterski NEMEA (GAIA: trakt, brama, studnia, targ, ogród, brzegi i bród) | docs/TECHNICAL-ART.md §8 |
| HUD i dostępność | etykiety celów nie prześwitują przez planetę i nie nakładają się; suwaki wstrząsów i błysków | test/hud/etykiety.cjs, test/focus/dostepnosc.cjs |
| Wydajność (BENCH, PERF) | benchmark 10 scen; prekompilacja shaderów w tle; tańsze daylight i morze | docs/BENCHMARK.md, docs/PERFORMANCE-BUDGET.md |
| Dostarczenie | build lokalny z listy deploy (dodane brakujące assets/forge), vertical slice 129 s, nagrania zwolnione | tools/build-local.mjs, tools/qa/slice.cjs |

## 2. Wydajność (RTX 5060 Laptop, 1920×1080; pomiary pod obciążeniem innych agentów – górne oszacowanie)
| Scena | maks. klatka przed → po | uwagi |
|---|---|---|
| naładowane cięcie | 639 → 70 ms | 0 nowych programów shaderów w walce |
| rozłam planety | 444 → 49 ms | p95 27,7 → 20,9 ms |
| Lewiatan | 236 → 42 ms | zaślepka światła spotkania |
| walka w osadzie | 313 → 42–167 ms | CPU klatki med 27,4 → 18,0 ms (A/B w jednej stronie) |
| osada | – | CPU klatki med 11,6 → 8,0 ms; daylight 6,6 → 4,9 ms |
Cel 60 FPS / p95 < 16,7 ms spełniają lot, prędkość, dżungla i tworzenie planety; osada, walka i cięcie nadal > 16,7 ms p95 (szczegóły i plan w PERFORMANCE-BUDGET.md). Pomiar bazowy trzeba powtórzyć na cichym komputerze.

## 3. Testy
- Regresja końcowa: 36/36 testów rc=0 (kamera, HUD, ruch, walka/VFX, boss, destrukcja, fabuła, flora, wycieki, dostępność).
- Nowe testy sprintu: 42 pliki w test/ (m.in. test/kamera/*, test/hud/etykiety, test/struct/collapse, test/pantheon/nan, test/nova/combo-fx, vfx-leaks). Każda poprawka błędu ma dowód przed/po (FAIL → PASS) w opisie commita.
- audit/leaks był niestabilny (leniwy wzrost puli VFX) – test liczy teraz pulę osobno z limitem; 5/5 PASS.

## 4. Pliki do obejrzenia (poza gitem, `_archiwum/`)
- `MERIDIAN-AAA-vertical-slice-v2.mp4` (82 MB) – 129 s, 17 ujęć w kolejności fabularnej (kosmos → podróż → NEMEA → obrona i destrukcja → moce → konsekwencja → Lewiatan), nagrane w pętli gry krokiem 1/60 s (odtworzenie: `node tools/qa/slice.cjs <url> --out <plik>`).
- `MERIDIAN-AAA-slow-07-charged.mp4`, `-08-planet-cut.mp4`, `-23-structural.mp4` – 0,25×.
- `MERIDIAN-build-9616561.zip` (83,3 MB) – build lokalny (`node tools/build-local.mjs`), sprawdzony na serwerze z paczki (0 błędów HTTP/strony, testy PASS).
- Arkusze QA: `docs/visual-qa/` (w gicie).

## 5. Otwarte / decyzje właściciela
- Kamera naziemna 46 j.: bohater mały w kadrze (01, 09, 24) – zmiana stylu kamery wymaga decyzji.
- Balans (PANTHEON, do akceptacji): nowe ataki Lewiatana (wir 20 + gruz 8, rozbłysk 18), pancerz fazy II (płyty 4 HP, rdzenie ×2), szarża fazy III tylko po chybieniu; HP 84 i progi bez zmian.
- Wydajność: przelot obok planety (kompilacja strefy ~200 ms), `matrixAutoUpdate` dla statyki, LOD połówek planety po cięciu.
- Posterunek zburzony nie trafia do zapisu (wraca po wczytaniu przy zajętej osadzie) – wymaga zapisu v5.
- NEMEA: brak mgiełki przy wodospadzie i dymu z kominów; wodospad jako punkt orientacyjny nadal mały.
- Zejście z dużej wysokości: krótki pokład chmur (2–3 s białego) nad NEMEĄ.
