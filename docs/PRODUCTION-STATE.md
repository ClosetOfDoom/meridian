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

## Etap 2 – diagnostyka, benchmark, visual QA (w toku)
- następne: benchmark 10 scen na RTX 5060 1080p (tools/bench), tryb reżyserski (dev), scenariusze visual QA.

## Agenci
- CHRONICLE – zakończony: motion/memory.js, motion/story-act1.js, motion/consequences.js, docs/NARRATIVE-BIBLE.md, docs/INTEGRATION-CHRONICLE.md, testy node 18/18. Commity w sprint-chronicle: 1f91827, 01e5bc2, e890802, 572e463. NIE podpięte do gry – integracja w sesji głównej.
- FORGE – zakończony, scalony (bc1ce9f). Podpięcie modeli w grze: sesja główna.
- BENCH – w toku (C:\dev\ws-meridian-bench, sprint-bench).

## Wyniki testów
- nova/loop, live, charged, mixed, rollback, testmode; blink/blink; focus/hud – PASS po c60f9b0.

## Problemy / ryzyka
- Chromium z Playwright w testach używa prawdziwego GPU (RTX 5060), nie SwiftShadera.
- Chrome DevTools MCP i Blender MCP są skonfigurowane, ale ich narzędzia pojawią się w Claude Code dopiero po restarcie sesji; w tej sesji używane przez własnego klienta MCP (scratchpad/mcpc).

## Niewykonane (z planu sprintu)
- benchmark, tryb reżyserski, lokomocja, walka, VFX, destrukcja, Lewiatan, środowiska, raport końcowy.
