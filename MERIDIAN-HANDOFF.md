# MERIDIAN — HANDOFF (jedno źródło prawdy dla agentów)

Stan: 24.12.2026 (po sprincie II). Ten plik jest jedynym handoffem. CLAUDE.md i AGENTS.md tylko do niego odsyłają. Nie twórz drugiego.
Właściciel: Filip. Pisz po polsku, zwięźle. Zadanie zamykaj dopiero z realnym outputem testów.

## 1. Projekt
**MERIDIAN – Łamacz Światów**: gra 3D w przeglądarce (vanilla Three.js r160, bez bundlera). Live: https://meridian-lamacz-swiatow.netlify.app. Bez brandingu WCEEN.
Pliki: `index.html`, `game.js` (bohater, animacje, kamera), `free.js` (wolny lot, planety, walka), `motion/*.js` (moduły), `assets/`.
Zasady stałe: [MERIDIAN-ZASADY.md](MERIDIAN-ZASADY.md). Stan sprintu: [docs/PRODUCTION-STATE.md](docs/PRODUCTION-STATE.md), raport: [docs/AAA-PRODUCTION-REPORT.md](docs/AAA-PRODUCTION-REPORT.md).

## 2. Gałęzie (stan 24.12.2026)
| Gałąź | Rola |
|---|---|
| `main` | = produkcja (96d48a7) + dokumentacja. Wdrożenie z innej gałęzi kończy się przesunięciem `main` na wdrożony commit. |
| `sprint-aaa` | **gałąź integracyjna**, najnowszy stan gry (sprint I i II). **Commity sprintu II są tylko lokalne** (`origin/sprint-aaa` = fb40bd8). Następny deploy idzie stąd. |
| `sprint2-levi2, -forge3, -present2, -motion2, -combat2, -saga2, -zielona2` | gałęzie agentów sprintu II w klonach `ws-meridian-*`; w całości scalone do `sprint-aaa`. |
| `naprawa-charged` | przejrzana: a304fa1, ec095fe, 03371fa mają odpowiedniki w `sprint-aaa`, 0264ebb i 37857ed są nieaktualne. Nic do przeniesienia. Nie scalona i nie usunięta; usunięcie to decyzja Filipa. |
| pozostałe `integracja-*`, `sprint-*`, `glade-naprawy`, `narzedzia-compat`, `poprawki-gry` | zawarte w `sprint-aaa`; tylko historia. |

Kopie robocze agentów: klony `C:\dev\ws-meridian-*` (wpis w `C:\dev\MAPA-FOLDEROW.md`, plik `.agent-lock` z `base= branch= pr=`). Worktree `meridian-frontier` na liście `git worktree list` pochodzi z innego środowiska i nie istnieje na tym komputerze.

## 3. Zasady pracy wielu agentów
1. **Jeden integrator** (sesja główna) scala gałęzie do gałęzi integracyjnej i wdraża. Pozostali agenci niczego nie scalają ani nie wdrażają: oddają gałąź z raportem (commity, testy, ryzyka scalenia).
2. **Jeden agent = jedna kopia robocza (worktree albo klon `ws-*`) i jedna gałąź.** Nikt nie pracuje w `C:\dev\meridian` poza integratorem. `game.js`, `free.js`, `index.html` w głównym katalogu edytuje tylko integrator.
3. **Paczki z ChatGPT / spoza repo:** osobna gałąź od bieżącej gałęzi integracyjnej → `git apply --check <paczka>` (przy błędzie stop i raport) → `git apply` → testy obszaru i regresja → dopiero wtedy scalenie przez integratora.
4. **Nowy klawisz:** najpierw sprawdź listę sterowania w §4. Klawisz zajęty = wybierz inny albo uzgodnij z Filipem. Po dodaniu dopisz go do §4 w tym samym commicie.
5. **Koniec sesji = aktualizacja tego pliku:** §5 (stan: gałąź, ostatni commit), §6 (testy z wynikiem), §7 (następny krok).
6. Push: integrator wypycha gałęzie bez pytania (decyzja Filipa 23.12.2026), bez `--force`. **Deploy** (`node deploy.mjs` / `sh deploy.sh`) wykonuje tylko integrator i tylko na wyraźne polecenie Filipa; po deployu: „Unregister Service Worker + wyczyść cache”.
7. Klucze i tokeny (`.meshykey`, token Netlify, `.env`) nigdy w repo, logach ani wiadomościach. Płatne generacje (Meshy, ElevenLabs) tylko po uzgodnieniu kosztu z Filipem.
8. Usuwanie plików w `C:\dev` wyłącznie przez `C:\Users\filip\.claude\tools\rm-logged.ps1` (dziennik przed usunięciem). Gdy odmówi: stop i pytanie do Filipa.
9. Bez zmian balansu i działającego miecza bez polecenia. Testy bez zaślepek (`exit 0`) i bez osłabiania asercji.

## 4. Lista sterowania (jedyna; stan `sprint-aaa`)
| Klawisz | Działanie | Gdzie |
|---|---|---|
| Mysz | kamera | game.js |
| W A S D | ruch | game.js, free.js |
| LPM | cięcie / strzał (przytrzymaj: naładowane cięcie) | free.js |
| PPM | celowanie | free.js |
| Kółko, R, 1–4 | zmiana broni; w rozmowie 1–5 = odpowiedź | free.js |
| B; Shift+B | wariant broni; typ planety do stworzenia | free.js |
| Spacja | skok (przytrzymaj: mega skok; w locie zawis) | free.js, game.js |
| Shift | dopalacz / sprint | free.js, game.js |
| Ctrl (L) | wolny chód | free.js |
| **T** | **jedna interakcja zależna od miejsca** (kolejność: strażnik osady, uchodźcy, postacie sagi, dok) i zamknięcie rozmowy | free.js, motion/hints.js |
| E | start z planety | free.js |
| Tab | Cosmic Blink – mrugnięcie na orbitę planety w celowniku | motion/blink.js |
| Q | Stellar Light (Duch Słońca) | free.js |
| X / F / Z / G | Solar Step / Perfect Parry / Helios Descent / Ascension | motion/style.js |
| Y | unik w walce z Lewiatanem (krótkie przytrzymanie: stan klawisza czytany raz na klatkę) | motion/abyss.js |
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
| 6, 7, 8, C, V, U, L | skróty z wcześniejszych wersji, działają, ale nie są w podpowiedziach | free.js, motion/frontier.js |
| ` (Backquote) | reżyser QA – tylko `?dev=1` | motion/director.js |

Parametry adresu do porównań: `?gfx=low|medium|high|ultra`, `?atmo=0`, `?dayfx=0`, `?proplod=0`, `?perf2=0`, `?warm=0`, `?yard=1` (stocznia testowa, z `?test=1`). Sterowanie dotykowe nie było sprawdzane w sprincie II.

## 5. Stan
- `sprint-aaa`, ostatni commit z kodem gry: **b8292fb**; późniejsze commity to tylko dokumentacja. Nic nie wypchnięto ani nie wdrożono. Produkcja i `main`: 96d48a7.
- Build lokalny: `_archiwum/MERIDIAN-build-b8292fb.zip` (`node tools/build-local.mjs`; rozpakuj i uruchom `node test/serve.mjs <katalog> <port>`).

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

Zapis: nadal v4, nowe pola `saga` i `osady` są opcjonalne; stare zapisy się wczytują (test chronicle/saga).
Skutki dla rozgrywki do oceny Filipa: walka z Lewiatanem jest trudniejsza przy tych samych HP i obrażeniach (zasadzka 18 obrażeń, celna salwa); trafienie przerywa atak wroga; najazd fabularny czeka na gracza do 150 s; cios mieczem wybiera najpierw najeźdźcę, potem drapieżnika.

## 6. Testy
- Środowisko: `test/README.md`; serwer `node test/serve.mjs <katalog> <port>`, `. env` z NODE_PATH (Playwright), MERIDIAN_CHROME, MERIDIAN_THREE.
- Pełna regresja: `node tools/qa/regresja.cjs <url> --jobs 3 --json plik --log katalog` (testy pracują w katalogu tymczasowym). Uruchamiaj z repo, nie z `git archive`: `forge/run` wymaga `test/compat/node_modules`.
- Flota z ziarnem: `node test/flota/kampania.cjs <url>`; ziarno strony: `MERIDIAN_RNG=<n>`.
- Bot grający prawdziwym wejściem: `test/chronicle/gracz.cjs`.

### 6a. Ostatni przebieg (24.12.2026)
| Kod | Zestaw | Wynik |
|---|---|---|
| b8292fb (z muzyką) | pełna regresja | 139/140; `struct/collapse` przekroczył budżet czasu przy 3 testach naraz (2,2 ms / 1,5 ms), osobno 3/3 PASS (0,2–0,5 ms) |
| 7f304bd (przed muzyką) | pełna regresja | 137/137 |
| 7f304bd | kampania floty, 30 ziaren × 30/60/120 Hz | 90/90 |

Kampanii floty nie powtórzono po scaleniu muzyki: muzyka tylko czyta stan gry, a testy floty działają z wyłączoną muzyką.

Nie wchodzą do regresji: `genesis/check` (stara liczba dachów, pada też na wersji sprzed sprintu), `sunblade/target` (plik `motion/test-only.glb` nigdy nie był w repo), `terra-orbity.mjs` i `dominion/sim.cjs` (osobne wywołanie, test/README.md).

### 6b. Wydajność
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

### 6c. Materiał wizualny (`qa-out/sprint2/final/`, poza gitem i buildem, bez dźwięku)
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
- Gra jest ograniczona przez CPU, presety prawie nie zmieniają liczby klatek w 1080p. Największy zysk: macierze świata ok. 3 tys. obiektów i `projectObject` (docs/BENCHMARK.md).
- Fala naładowana blada na PIASKOWEJ; wrak ogólny; nowe postacie sagi bez głosu; namioty obozu bez kolizji; rzeka w osadzie nie reaguje na krater; modele FORGE3 bez LOD.
- Po zmianie `leviathan.glb` uruchom ponownie `forge_leviathan.py`.
- Deploy `sprint-aaa` na polecenie Filipa, potem przesunięcie `main` na wdrożony commit.
- Dźwięk: miks i przejścia nieodsłuchane przez człowieka; brak 20 nowych utworów; autor i licencja 5 obecnych nagrań niepotwierdzone.
- Dalej: CPU w dżungli i osadzie, skok klatki 83 ms w walce z Lewiatanem, głosy postaci sagi (płatne, po zgodzie), sterowanie dotykowe, efekt fali na jasnym tle.
