# MERIDIAN – testy (lokalne, bez deployu)

Wymagania: Node 20+, `playwright` (1.62.x) i `three@0.160.0` zainstalowane w osobnym katalogu poza repo (nie w korzeniu gry), Chromium z Playwrighta.

```powershell
# serwer statyczny na porcie 4173 (korzeń = repo)
node test/serve.mjs C:\dev\meridian 4173
# w osobnym katalogu z node_modules (playwright, three):
$env:MERIDIAN_THREE = "<katalog>\node_modules\three"
$env:MERIDIAN_CHROME = "<ścieżka do chrome.exe z ms-playwright>"
node <repo>\test\qa.cjs http://127.0.0.1:4173/
```

| skrypt | co sprawdza |
|---|---|
| mass.mjs | `motion/gravity.mjs`: zachowanie masy w 10 seedach (bez przeglądarki) |
| terra.cjs, terra-extra.cjs | lot/lądowanie/E/krater przy 30/60/120 Hz. Fragment „growth” dotyczy starego startGrowth z Terry i jest nieaktualny po Corona (forge.js) |
| terra-orbity.mjs | minimalne odległości orbit komet od planet (uruchom z katalogu z `three`, import `../motion/orbits.js`) |
| qa.cjs | Corona: feniks, strzał, miecz, łuk, przechwycenie planety, zniszczenie, tor lotu 30/60/120 |
| render.cjs, movie.cjs | forge (narodziny planety, wymaga pustego folderu `forge`) i klatki inspekcyjne (folder `movie`) |
| helios.cjs, konstelacje.cjs, luk.cjs, zoom.cjs | testy z paczek Helios, Konstelacje, Łuk i Zoom |
| audyt-pozycji-1.cjs, audyt-pozycji-2-trasy.cjs | czy coś (wraki, stacje, satelity, trasy statków, gwiazdy, bestie) wchodzi w powierzchnię planet |
| zaslona-piaskowa.cjs | kadr „mleczna zasłona” nad PIASKOWĄ (alt ok. 7687, Tytan + Światło Gwiazd 46 s), pomiar jasności z wyłączaniem warstw |
| kamera-gracza.cjs | klatki z kamery gracza: duża czarna dziura z łuku, 1× i 0,25× |

Testy sterują stanem gry programowo (`?test=1`, `__M`). Renderowanie programowe (SwiftShader) nie zastępuje gry na GPU.

## Flota (test/flota)
Uruchamianie: `node test/flota/<test>.cjs http://127.0.0.1:4173/` (zmienne MERIDIAN_CHROME, MERIDIAN_THREE, NODE_PATH jak wyżej). `lib.cjs` to wspólny launcher (opcje `storage`, `seed`). `zniszczenie` (typy, etapy, rozpad, nagroda raz, respawn, czarna dziura), `reakcje` (AI, 8 rodzajów obrażeń, kolizje), `ekosystem` (autonomia, ratunek, wraki, szyk), `zapis` (zapis v2 i migracja), `uklad` (układ planet ×3,5, brak obiektów we wnętrzach).

## Sunblade (test/sunblade) i benchmark (test/bench)
Uruchamianie jak wyżej, z jednym wyjątkiem: testy zapisują zrzuty do podfolderów bieżącego katalogu (`birth`, `blade`, `sequence`, `proof`, `jump`, `forge`, `jog`, `movie`), więc uruchamiaj je z pustego katalogu roboczego, w którym te podfoldery istnieją (nie z korzenia repo).
- `duel.cjs`: stany duelu (Crown, West, East, Fall, Arc, Nova, zmiana broni, pauza, pojedyncze cięcie) przy 30/60/120 Hz.
- `matrix.cjs`: 8 kombinacji (Świt, Zenit, Korona, Zachód, Wschód, Przesilenie, Supernowa, Salwa) × ziemia/lot × stoi/idzie/zmiana kierunku × 30/60/120 Hz (144 przebiegi, `--quick` to 32). Sprawdza ruch, dokładną liczbę trafień, brak trafień po zakończeniu, zgodność chwili trafienia z klatką kontaktu w `motion/duel.js`, przenikanie ostrza przez tułów i głowę, postawę po walce (brak pionowego miecza przy twarzy).
- `objects.cjs`: prawdziwy cios przez `F.duel` na 7 typach statków, 3 stacjach i bramie, asteroidzie, mobie, bossie i planecie (fala Supernowej). Cios jest liczony raz, anulowanie przed chwilą trafienia nie rani, nagroda za zabicie raz. `HZ=60` i `ONLY=Brama` zawężają przebieg.
- `target.cjs`: import 9 klipów z `MERIDIAN-Sunblade.glb` i salwa (wymaga `motion/test-only.glb`, serwowanego przez pomocniczy serwer, nie z repo).
- `style.cjs`: system walki (Solar Step, Perfect Parry, Eclipse Counter, Solar Ascension, Aerial Execution, Helios Descent, Solar Resonance) na prawdziwych celach (myśliwiec) w locie i na ziemi (PIASKOWA), 30/60/120 Hz (`HZ=30,60,120`). Klawisze w grze: X, F, Z, G.
- `film.cjs`: nagranie rzeczywistego gameplayu (klatki z `G.composer`, 1× i 0,25×) strumieniem do FFmpeg. Wynik do `_archiwum/sunblade-film/` (poza gitem).
- `test/bench/run.cjs`: jedno polecenie, `node test/bench/run.cjs` (GPU) albo `--mode=swiftshader`. Mierzy średni FPS, 1% low, p95 i p99 czasu klatki, draw calls, trójkąty i pamięć JS. Wyniki GPU i SwiftShader trafiają do osobnych plików (`test/bench/results/gpu-*.json` i `swiftshader-*.json`), oznaczonych rzeczywistym rendererem GL.

## NEMEA – atmosfera (test/nemea)
`node test/nemea/atmo.cjs http://127.0.0.1:4173/` (GPU, d3d11): emitery mgiełki wodospadu, poświaty i dymu z kominów (`motion/nemea-atmo.js`) przy osadzie, +draw calle ≤ 4, koszt CPU update ≤ 0,3 ms, 60 s bez wzrostu obiektów/geometrii/tekstur/programów, wyłączenie > 600 j. i poza planetą, pora dnia (tęcza w południe, gęstszy dym rano), brak błędów strony.

## Środowisko i żywy świat (test/glade/las.cjs, test/osada)
Adres serwera jako argument, zmienne jak wyżej; każdy test: jawne PASS/FAIL i kod wyjścia.
- `glade/las.cjs`: drzewa, głazy i poszycie ZIELONEJ po odlocie na inną planetę, powrocie i dojściu z innej strony stoją w identycznych miejscach; marsz 320 j. bez egzemplarza, który pojawia się lub znika skokiem (waga wg zasięgów wygaszania shaderów); bohater widoczny w gęstwinie i nigdzie się nie blokuje.
- `osada/stany.cjs`: maszyna stanów osad (SPOKÓJ, ALARM, ATAK, EWAKUACJA, ZNISZCZONA, ODBUDOWA, OPUSZCZONA) także z prawdziwym Dominium, plan dnia mieszkańców, panika, ewakuacja, powrót, naprawa, reputacja, zapis v4 (ze starym zapisem bez pola `osady`).
- `osada/zwierzeta.cjs`: stada (wypas, wędrówka, noc, wspólna ucieczka), drapieżniki (terytorium, polowanie, posiłek), reakcja na potężny atak, tańszy krok dalekich osobników.
- `audit/props.cjs` działa dwa razy: `?proplod=0` (dawny próg odrzucania trójkątów) i z LOD rekwizytów (obraz bez zmian, suma nie większa niż w pełnej siatce).
