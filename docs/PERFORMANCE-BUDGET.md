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
2. Prewarm shaderów VFX (NOVA, `vfx.prewarm`) – dodać wskaźnik ładowania promienia (helios.js).
3. Daylight: cienie strefy co 2–3 klatki lub tylko przy ruchu słońca/kamery; bez `traverseVisible` całej strefy co klatkę.
4. Teren: cache wysokości dla punktów odpytywanych wielokrotnie w klatce (kolizje, stopy, kamera).
5. Połówki planety po cięciu: LOD / mniejsza siatka przekroju.
6. Pomiar bazowy do powtórzenia na cichym komputerze (bez równoległych testów Playwright).
