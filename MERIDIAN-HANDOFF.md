# MERIDIAN — HANDOFF dla kolejnego agenta (stan: 18.12.2026, wieczór)

Przeczytaj do końca przed pierwszą zmianą. Właściciel: Filip „Fifi” Dąbrowski. Pisz po polsku, zwięźle. Gdy mówi „doradź”, wybierz jedną opcję. Nie zamykaj zadania bez prawdziwego outputu testów („powinno działać” to nie dowód).

## 1. Czym jest projekt

**MERIDIAN – Łamacz Światów**: przeglądarkowa gra 3D (vanilla Three.js r160, styl komiksowy/toon, bez bundlera). Bohater lata po kosmosie, ląduje na planetach, walczy mieczem i łukiem, niszczy planety, ma boss-fighty. Live: https://meridian-lamacz-swiatow.netlify.app (Netlify). Bez brandingu „Fundacja WCEEN” w grze.

Główne pliki: `index.html`, `game.js` (rdzeń: bohater, mikser animacji, kamera), `free.js` (tryb wolnego lotu, planety, walka, statki), `motion/*.js` (moduły), `assets/` (GLB, muzyka, głosy).

## 2. Repo i gałęzie

- Repo: `https://github.com/ClosetOfDoom/meridian` (remote `origin`). Na komputerze Filipa: `C:\dev\meridian` (główny katalog, obecnie na gałęzi `integracja-terra-corona`) oraz **`C:\dev\meridian-frontier` (worktree, gałąź `integracja-frontier`) ← TU JEST NAJNOWSZY STAN**.
- `main` = `3eb1077` (stan produkcji: cosmos + raport + Terra zip).
- `integracja-terra-corona` (`4399220`): Terra + Corona, wypchnięta.
- **`integracja-frontier`**: `93a2cd2` Frontier → `26fde11` Krok → `555f0e8` Biosfera. **Może nie być jeszcze wypchnięta** — sprawdź `git status -sb` i `git log origin/integracja-frontier`. Jeśli nie: `git push -u origin integracja-frontier`.
- Niezacommitowana zmiana w `C:\dev\meridian`: `deploy.sh` (dodane `assets/cosmos assets/living`). Ta sama poprawka jest już w commicie na `integracja-frontier`.
- Pliki `.lock` w `.git` bywają zostawiane przez git uruchomiony przez Claude (sandbox nie pozwala kasować). Stare lock-i przenoś `mv` do `stale-…` bezpośrednio pod `.git`. Nigdy pod `refs`.
- `.gitignore` wyklucza: `_archiwum/`, `.meshykey`, `*.zip` (poza `paczki/`), `Meshy_AI_*.glb` w rootcie, `*.mp4` (poza `assets/**`), tokeny, `.env*`.

## 3. Zasady stałe (od Filipa)

- Deploy: **„wdrażaj bez pytań”** — po skończonej i przetestowanej zmianie. UWAGA: gałąź `integracja-frontier` zawiera DUŻE, jeszcze nieprzejrzane przez Filipa zmiany (Terra, Corona, Frontier, Krok, Biosfera); poprzedni agent czekał na jego wyraźne „wdrażaj”. Zapytaj raz, zanim to wdrożysz.
- Po każdym deployu powiedz Filipowi: **Unregister Service Worker + wyczyść cache**.
- Modele 3D: **Meshy**. Dźwięk/głos/obrazy: **ElevenLabs, generuj bez pytania; nigdy nie ponawiaj generacji** (każda ponowna kosztuje).
- Klucz Meshy: `C:\dev\meridian\.meshykey` (w `.gitignore`). Token Netlify: tylko w VM/na PC Filipa pod `$HOME/nl/.ntoken`. **Nigdy nie drukuj, nie wklejaj, nie commituj kluczy.**
- Nie zmieniaj balansu rozgrywki bez prośby. Nie kasuj plików w `C:\Users\filip\Downloads`.
- Każdy prompt dla agenta Filipa podawaj w bloku kodu ``` (struktura: KROK 0 diagnostyka → kontrola długu → realny output testów → push). Nie deployuj, jeśli nie kazał.
- Aktualizuj Filipa wiadomością, gdy coś znajdziesz.

## 4. Co jest zrobione (zintegrowane na `integracja-frontier`)

| Pakiet | Zawartość |
|---|---|
| Cosmos (mój) | 8 modeli Meshy (stacje, myśliwce, frachtowce, okręt-matka, satelity, górnicze, brama), `motion/cosmos.js`: ruch, światła, ślady. To dekoracja, nie da się tego zniszczyć. |
| Helios, Konstelacje | słońce/oświetlenie, gwiazdozbiory |
| Terra | planety z atmosferą, lądowanie/start, kratery, akrecja |
| Corona | Duch Słońca (Q), miecz odsłaniany z rękojeści, łuk bez autolocka, czarne dziury niszczące planety, `forge.js` |
| Frontier | 3 proceduralne światy (NEMEA, SARGA, VELIN), 18 osad, wieśniacy/zwierzęta/drapieżniki, questy. Klawisze: J następny świat, K następna osada, G strażnik, E start |
| Krok | naprawa chodu/biegu: bieg i sprint z klipu `Running` (Meshy), zwężenie stóp w chodzie (`motion/ground.js`). Kolana w sprincie 3,09 → 1,14 |
| Biosfera | planety ×3,5 (NEMEA 30800, SARGA 25900, VELIN 33600), płaszczki (płochliwe/agresywne/oswojone), `F.armada` — destrukcja 49 obiektów (25 transportowców, 8 wraków, 16 kutrów), woda/trawa/wodospady (`green.js`, `aerie.js`, `armada.js`) |

Szczegóły starszego stanu: `MERIDIAN-RAPORT.md` (sekcje 1–12). Każda paczka ma `START.txt` w `test/<nazwa>/`.

## 5. Jak pracować i testować

- Dev: `C:\dev\meridian-frontier`. Komputer Filipa: Windows, RTX 5060.
- W VM Claude: kopia robocza `/home/claude/f2/` (odpowiada `integracja-frontier`), serwer `python3 -m http.server 4173 --bind 127.0.0.1`.
- Środowisko testów (Playwright + `/usr/bin/google-chrome`, swiftshader):
  `export MERIDIAN_CHROME=/usr/bin/google-chrome MERIDIAN_THREE=<katalog z three r160> NODE_PATH=<node_modules z playwright>`
  Testy zakładają tryb `?test=1` i globalne `__M`, `__MS`, `G`, `F`.
- Zestaw (wszystkie przechodziły na `555f0e8`, 0 pageerrorów): `test/krok/gait.cjs all`, `smoke.cjs`, `terra.cjs`; `test/biosfera/fleet|weapons|nature|sites|qa.cjs`; `test/helios|luk|zoom|konstelacje|qa.cjs`, `mass.mjs`, `audyt-pozycji-1.cjs`. `test/krok/assets.cjs <źródło> <rozpakowany build>` sprawdza kompletność paczki deployu.
- Znane artefakty testowe: czarne klatki w zrzutach swiftshader, `accounts.google.com` 403 = szum.
- **Deploy:** `deploy.sh` (pakuje listę plików i wysyła zip do Netlify API; lista musi zawierać `assets/cosmos assets/living motion`). Wcześniej produkcja nie miała cosmos/living (404) — naprawione redeployem `6b259223fe407e7130a24cf9`. Zawsze po deployu sprawdź liczbę plików deployu. `deploy.mjs` to nowsza wersja z tą samą listą.
- Agent bez dostępu do GUI Netlify/Make/Supabase: powiedz Filipowi, co ma kliknąć.

## 6. NAJWIĘKSZY PROBLEM (priorytet Filipa)

Gra **nie wygląda profesjonalnie**:
1. **Animacje bohatera słabe** (chód naprawiony tylko od strony rozstawu nóg; reszta nadal sztuczna).
2. **Ataki słabe**: brak ciężaru, zamachu, kontaktu, anticipation/follow-through, hit-stopu, reakcji wrogów.
3. **Brak cutscenek.**
4. **Brak dialogów** (jest tylko szczątkowy system rozmowy ze strażnikiem, G).
5. **Brak samouczka** (nowy gracz nie wie, co robić).

### Plan sugerowany (do potwierdzenia z Filipem w 1 pytaniu, potem działaj)

**A. Samouczek (najwyższy zwrot, najmniejsze ryzyko).** Kontekstowe podpowiedzi sterowania + krótki odblokowywany łańcuch: lot → lądowanie → walka → łuk → Duch Słońca. Zapis „ukończone” w localStorage. Nie blokuj weteranów (skip).

**B. Dialogi.** Ujednolicony moduł dialogów (portret/imię, typewriter, wybór odpowiedzi, głos). Głosy z ElevenLabs (generować bez pytania, jedna generacja na linię, nie ponawiać). Na start: strażnik (G), wieśniacy w osadach, bossowie.

**C. Cutscenki.** Silnikowe (kamera sterowana z kodu, letterbox, skip na dowolny klawisz), nie wideo. Trzy na początek: intro, pierwsze lądowanie, pierwszy boss. Moduł `motion/cutscene.js` z listą keyframe’ów kamera/akcje/napisy/głos.

**D. Animacje.** Dziś klipy pochodzą z `meridian_atk.glb` (oryginalne klipy Meshy: Running, Walking, Slash_*, Punch_Combo, Fly_Forward) plus `motion/meridian-motion.glb` (MS_*, generowane). Opcje do rozważenia (do sprawdzenia, nie zakładaj, że działają):
  - **Mixamo** (Adobe, darmowe konto): biblioteka tysięcy klipów (walka mieczem, łuk, unik, biegi, taunty). Retarget na szkielet bohatera (Meshy daje szkielet kompatybilny w stylu Mixamo — zweryfikuj nazwy kości, np. `mixamorig:` vs bez prefiksu, `Hips`, `LeftUpLeg`, `LeftFoot`).
  - **Meshy** — ma własny moduł animacji (rigging + biblioteka); sprawdź aktualne API/cennik.
  - Wolne zestawy: Quaternius, Kenney, itch.io (sprawdź licencje przed użyciem).
  - Poprawa tego, co jest: dodać anticipation i follow-through do ataków, hit-stop 2–4 klatki, screen-shake, smugę miecza, odrzut wrogów, wyraźne zmiany tempa. To często daje więcej niż nowe klipy.
  - Przed zmianą zrób **nagrania referencyjne** i metryki (jak `gait.cjs` mierzy rozstaw), żeby dowieść poprawy. Nie ruszaj klipów lotu/skoków bez potrzeby.
  - Do wyszukania przykładów animacji użyj WebSearch („sword attack animation reference”, „Mixamo sword and shield slash”), ale pamiętaj: pobieranie plików z sieci z VM zwykle nie działa (allowlist) — jeśli potrzebujesz pliku, poproś Filipa, by go pobrał do `C:\dev` lub Downloads. Sam Mixamo wymaga logowania Filipa.

**E. Rzeczy poboczne do domknięcia:**
  - Zweryfikować na prawdziwym GPU (RTX 5060): czasy klatek 30/60/120 FPS po Biosferze (planety ×3,5, trawa, woda).
  - Podpiąć statki z `cosmos.js` pod `F.armada.register(m,5)`, żeby dało się je niszczyć (wymóg: nagroda dokładnie raz, respawn).
  - „Mleczna zasłona” nad PIASKOWĄ: nieodtworzona; potrzebna pozycja i kierunek kamery albo nagranie (`test/krok/camera.js`, F8, zapisuje JSON).
  - Sprawdzić zapis i markery po zmianie rozmiarów planet.

## 7. Co nie było zweryfikowane (nie zakładaj)

- Wygląd i płynność na GPU Filipa. Wszystko testowane programowo (swiftshader).
- Krok w bok, bieg po łuku, celowanie, lądowanie i pływanie w nowym chodzie; poślizg podeszwy.
- Kompensacja wysokości z paczki Krok nie została dodana (foot-ik już wymusza kontakt) — jeśli stopy będą pływać, sprawdź.
- Nowa gałąź nie była odpalona jako gra przez człowieka od Terry w górę.

## 8. Pierwsze kroki dla Ciebie

1. `cd C:\dev\meridian-frontier && git status -sb && git log --oneline -5`; upewnij się, że gałąź jest wypchnięta.
2. Uruchom serwer lokalny i `test/biosfera/fleet.cjs` + `test/krok/gait.cjs all`, żeby potwierdzić stan.
3. Zapytaj Filipa jednym pytaniem (AskUserQuestion), od czego zacząć: samouczek, dialogi, cutscenki czy animacje. Domyślna rekomendacja: **samouczek → dialogi → cutscenki → animacje ataków**, a animacje pobierane/retargetowane równolegle.
4. Pracuj małymi, przetestowanymi krokami; po każdym realny output testów.
