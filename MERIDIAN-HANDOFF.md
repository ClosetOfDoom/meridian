# MERIDIAN — HANDOFF (jedno źródło prawdy dla agentów)

Stan: 23.12.2026. Ten plik jest jedynym handoffem. CLAUDE.md i AGENTS.md tylko do niego odsyłają. Nie twórz drugiego.
Właściciel: Filip. Pisz po polsku, zwięźle. Zadanie zamykaj dopiero z realnym outputem testów.

## 1. Projekt
**MERIDIAN – Łamacz Światów**: gra 3D w przeglądarce (vanilla Three.js r160, bez bundlera). Live: https://meridian-lamacz-swiatow.netlify.app. Bez brandingu WCEEN.
Pliki: `index.html`, `game.js` (bohater, animacje, kamera), `free.js` (wolny lot, planety, walka), `motion/*.js` (moduły), `assets/`.
Zasady stałe: [MERIDIAN-ZASADY.md](MERIDIAN-ZASADY.md). Stan sprintu: [docs/PRODUCTION-STATE.md](docs/PRODUCTION-STATE.md), raport: [docs/AAA-PRODUCTION-REPORT.md](docs/AAA-PRODUCTION-REPORT.md).

## 2. Gałęzie (stan 23.12.2026)
| Gałąź | Rola |
|---|---|
| `main` | = produkcja (96d48a7, z `poprawki-gry`) + dokumentacja. Wdrożenie z innej gałęzi kończy się przesunięciem `main` na wdrożony commit. |
| `sprint-aaa` | **gałąź integracyjna**, najnowszy stan gry (sprint AAA, etapy 1–5); zawiera `main`. Następny deploy idzie stąd. |
| `naprawa-charged` | 5 commitów z inną treścią niż odpowiedniki w `sprint-aaa` (atak naładowany, HUD bez churnu, histereza strefy, prekompilacja strefy, LF w frontier.js) – do przejrzenia przed usunięciem. |
| pozostałe `integracja-*`, `sprint-*` (chronicle, forge, forge2, kinetic, pantheon), `glade-naprawy`, `narzedzia-compat`, `poprawki-gry` | w całości zawarte w `sprint-aaa`; tylko historia. |

Kopie robocze agentów: klony `C:\dev\ws-meridian-*` (wpis w `C:\dev\MAPA-FOLDEROW.md`, plik `.agent-lock` z `base= branch= pr=`). Worktree `meridian-frontier` na liście `git worktree list` pochodzi z innego środowiska (`/sessions/...`) i nie istnieje na tym komputerze.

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
| LPM | cięcie / strzał (przytrzymaj: Solar Cut) | free.js |
| PPM | celowanie | free.js |
| Kółko, R, 1–4 | zmiana broni (R następna, 1–4 wybór) | free.js |
| Spacja | skok (przytrzymaj: mega skok; w locie zawis) | free.js, game.js |
| Shift (L/P) | dopalacz / sprint | free.js, game.js |
| Ctrl (L) | wolny chód | free.js |
| Tab | Cosmic Blink – mrugnięcie na orbitę planety w celowniku | motion/blink.js |
| Q | Stellar Light (Duch Słońca) | free.js |
| E | start z planety | free.js |
| T | rozmowa z postacią w pobliżu / zamknięcie rozmowy | free.js |
| Esc | zamknięcie rozmowy / menu, pominięcie intro | free.js, atlas.js, intro.js |
| H | pomoc | free.js |
| M | mapa konstelacji (atlas); w atlasie ←/→ i −/= | atlas.js |
| P | pauza; O | pauza (tryb O) | free.js |
| B | poziom Korony (broń 3, po zabiciach) | free.js |
| C | rodzaj tworzonego obiektu | free.js |
| V | typ planety do stworzenia | free.js |
| X | Solar Step | motion/style.js |
| F | Perfect Parry (w trybie wolnym); w trybie klasycznym strzał | motion/style.js, game.js |
| Z | Helios Descent | motion/style.js |
| G | Ascension | motion/style.js |
| Y | unik w dół (walka z Lewiatanem) | motion/abyss.js |
| J | następny świat; Shift+J – odpowiedź na Dominium | motion/frontier.js |
| K | następna osada (na planecie eko) | motion/frontier.js |
| U | powrót do pierwszego świata | motion/frontier.js |
| N (przytrzymaj) | przewijanie doby na planecie eko | motion/frontier.js |
| 6 | interakcja w osadzie | motion/frontier.js |
| 7 | obrona osady | motion/frontier.js |
| 8 | skok do czarnej dziury (pomocniczy) | free.js |
| I | odwrócenie osi Y myszy | game.js |
| F8 | wyciszenie | game.js, atlas.js |
| L | język intro PL/EN | intro.js |
| Enter / Spacja | dalej w intro | intro.js |
| ` (Backquote) | reżyser QA – tylko `?dev=1` | motion/director.js |
Wolne litery (stan 23.12.2026): brak przypisania dla A–Z poza powyższymi oznacza wolne; sprawdź też `keys.Key*` w kodzie (`grep -rn "Key[A-Z]'" *.js motion/`).

## 5. Stan
- Gałąź integracyjna `sprint-aaa` @ `de2d150` (wypchnięta). Produkcja i `main`: `96d48a7` (+ commit dokumentacji).
- Sprint AAA (etapy 1–5): stabilność, reżyser QA (25 scenariuszy), ruch, VFX, destrukcja posterunku z zapisem, region NEMEA z atmosferą, Lewiatan, fabuła aktu I, kamera, HUD, wydajność. Szczegóły: docs/PRODUCTION-STATE.md.
- Build lokalny: `_archiwum/MERIDIAN-build-de2d150.zip` (`node tools/build-local.mjs`). Vertical slice: `_archiwum/MERIDIAN-AAA-vertical-slice-v2.mp4` (sprzed etapu 5).

## 6. Testy
- Środowisko: `test/README.md`; Playwright + Chromium, serwer `node test/serve.mjs <katalog> <port>`, tryb `?test=1`.
- Ostatnia regresja: wpis z wynikami w §6a (aktualizuje kończący sesję).

### 6a. Ostatni przebieg (23.12.2026, `sprint-aaa` @ de2d150, GPU RTX 5060, Chromium Playwright)
- Regresja 42 testów: **42/42 rc=0** – struct ×2, nemea/atmo, kamera ×5, nova ×6, hud/etykiety, pantheon ×4, otchlan ×2, kinetic ×2, krok/gait, glade/walk360, focus ×2, blink, ensemble ×3, wild/flight, chronicle/akt1, forge ×2, vista/land, audit/leaks, sunblade/duel, konstelacje, flota zapis/zniszczenie/ekosystem/uklad.
- **`flota/reakcje`: 3/5** (niestabilny, nie naprawiany):
  - przebieg 3: FAIL „fighter: pościg zbliża się do gracza” (`s:idle`, dmin 2515), FAIL „freighter: wzywa eskortę, eskorta dolatuje” (escorts 3, near 0), FAIL „0 pageerror” – `TypeError: Cannot read properties of undefined (reading 'isReady')`;
  - przebieg 5: FAIL „freighter: wzywa eskortę…” – „brak wolnej eskorty” (escorts 0).
- Skrypt przebiegu: lista testów jak wyżej, `timeout 600 node test/<t>.cjs` przy serwerze `test/serve.mjs` na 4173.

## 7. Następny krok
- Naprawić niestabilny `flota/reakcje` (pościg myśliwca, dolot eskorty, błąd `isReady`) – cel 5/5.
- Przejrzeć 5 commitów `naprawa-charged` względem `sprint-aaa` (zostawić, przenieść albo porzucić) – dopiero potem decyzja o usunięciu gałęzi.
- Deploy `sprint-aaa` na polecenie Filipa, potem przesunięcie `main` na wdrożony commit.
- Otwarte technicznie: rozmieszczanie strefy przy pokazaniu (20–45 ms), lżejsze drzewo rekwizytów przy cięciu planety, wodospad NEMEI niewidoczny od bramy.
