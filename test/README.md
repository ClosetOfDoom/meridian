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
| chronicle/granie.cjs | akt I od Oriona do Lewiatana sterowany jak przez człowieka (mysz, klawisze, bez teleportów i bez zmiany stanu fabuły); drugi argument: `give`, `split`, `take`; `DIALOGI=1` wypisuje rozmowy |
| chronicle/saga.mjs, chronicle/saga.cjs | saga: dialogi, walidacja pola `saga`, urazy strażników; w grze wszystkie zakończenia Olbrzyma, Arki i umowy z Dominium, osady, stare zapisy v3/v4, koszt (trzeci argument = nazwa sceny) |
| helios.cjs, konstelacje.cjs, luk.cjs, zoom.cjs | testy z paczek Helios, Konstelacje, Łuk i Zoom |
| audyt-pozycji-1.cjs, audyt-pozycji-2-trasy.cjs | czy coś (wraki, stacje, satelity, trasy statków, gwiazdy, bestie) wchodzi w powierzchnię planet |
| zaslona-piaskowa.cjs | kadr „mleczna zasłona” nad PIASKOWĄ (alt ok. 7687, Tytan + Światło Gwiazd 46 s), pomiar jasności z wyłączaniem warstw |
| kamera-gracza.cjs | klatki z kamery gracza: duża czarna dziura z łuku, 1× i 0,25× |

Testy sterują stanem gry programowo (`?test=1`, `__M`). Renderowanie programowe (SwiftShader) nie zastępuje gry na GPU.

## Sterowanie (test/sterowanie)
- `sterowanie/kontekst.cjs`: T jako jedna interakcja, B, podpowiedzi, mapa.
- `sterowanie/kolo.cjs`: koło zdolności prawdziwą klawiaturą i myszą; każda pozycja ze skutkiem w grze, powody niedostępności, brak przypadkowego ataku i obrotu kamery, stałe tempo symulacji.
- `sterowanie/klawisze.cjs`: ekran przypisań, konflikty, zapis, AZERTY (podstawiony układ), przełączanie zamiast trzymania, utrata okna, Ctrl, podpowiedź parady przy zamachu wroga.
- `sterowanie/pad.cjs`: pad z podstawionym `navigator.getGamepads` (prawdziwego nie ma): ruch, kamera, walka, koło, menu, mapa, odłączenie w trakcie gry.

## Żywe światy, grafika i walka
- `wild/niski-lot`, `wild/stany-lotu`, `wild/walka-w-locie`: niski lot nad wodą i zboczami, stany i pozy lotu względem wzorca `stany-lotu-wzor.json`, celowanie w locie; każdy przy 30, 60 i 120 Hz.
- `wild/doliny`: kanion PIASKOWEJ i dolina lodowca LODOWEJ: powtarzalność, przejście przy 30, 60 i 120 Hz, biegi w ściany, wloty, łuki, kamera, miecz, zwalnianie zasobów (ok. 3,5 min). Miejsca: `tools/qa/doliny-miejsce.cjs`.
- `osada/pale`: osada NEMEI na palach (`motion/osada-nemea.js`): partie z Blendera, dawne koła chat, chodzenie po wieżach bramy i moście, most przez rzekę, wolny trakt, zapis pozycji na pomoście.
- `wild/nemea-bagno`: zalany las NEMEI (`motion/bagno.js`): głębokość do brodzenia, zgodność siatki gruntu z podłożem, stałe rozmieszczenie drzew bagiennych, trzcin i lilii, 24 biegi i 8 wyjść na brzeg, wygaszone fale, mgła w południe.
- `wild/nemea-miejsca`: trzy odkrywalne miejsca NEMEI (idol w wodzie do brodzenia, pusty pień, wieże z gniazdem): znacznik, komunikat raz, ściany nie do przejścia, korytarze przechodnie, stanie na wierzchu.
- `wild/las-nemea`: rozmieszczenie, 24 biegi przez las, brak wyskakiwania roślin, przejścia szczegółu, koszt, ścinanie drzew (`F.forest`).
- `wild/las-zielona`: to samo dla starodrzewu, gęstwiny, polany i doliny wodospadu ZIELONEJ oraz `?las=0`. Wspólne sprawdziany lasów: `wild/las-wspolne.cjs` (nie jest testem).
- `wild/las-lodowa`: tajga, śnieżne pole i lodowiec LODOWEJ oraz trzy odkrywalne miejsca (odstępy, znacznik, ściany, przejście przez grotę, `cave()`, stanie na wierzchu). W regresji jako cztery niezależne części: `wild/lodowa-staly`, `-biegi`, `-obraz`, `-miejsca` (`SWIAT_CZESC=staly|biegi|obraz|miejsca`). Wspólne sprawdziany światów: `wild/swiat-wspolne.cjs`.
- `wild/las-velin`: las skrzypów, smoczy gaj, wrzosowisko i torfowisko VELINA, klimat inny niż LODOWEJ, trzy miejsca. Części: `wild/velin-staly`, `-biegi`, `-obraz`, `-miejsca`.
- `wild/las-piaskowa`: skalisko, równina, suche koryto i erg PIASKOWEJ, masywy bez nazwy (`motion/masywy.js`), burza piaskowa, cztery miejsca. Części: `wild/piaskowa-staly`, `-biegi`, `-obraz`, `-miejsca`.
- `wild/las-sarga`: pogorzelisko, pole szkliwa, popielisko, ochrowa niecka i pole lawy SARGI, masywy, osady bez lawy, opad i burza popiołu, trzy miejsca. Części: `wild/sarga-staly`, `-biegi`, `-obraz`, `-miejsca`.
- `wild/reakcje`, `wild/odciski`: reakcje otoczenia i ślady.
- `walka/kontakt`, `walka/wejscie`, `walka/wrogowie`, `walka/drapieznik`: zasięg klingi, kolejka ciosów, decyzje wrogów, ciało drapieżnika.
- `walka/stwory`: gatunki studia stworzeń (`motion/species.js`) i obsada sześciu światów: modele, klipy, poślizg stóp przy 30/60/120 Hz (także młode), stok, LOD, reakcje, różnice osobników, walka i stado w grze (ok. 1 min). Jeden gatunek: `node test/walka/stwory.cjs <url> herd_zielona`.
- `walka/latacze`: rodzina latająca (`motion/flyer.js`, `motion/aerie.js`) na sześciu światach: sześć różnych sylwetek, klipy, liczba i wrogość, zapowiedź 0,92 s i 8 obrażeń, trafienia, śmierć, lądowanie i zrywanie się.
- `walka/strumieniec`: wąż wodny NEMEI i ZIELONEJ (`motion/serpent.js`): trzyma się koryta, grozi, nurkuje przed bohaterem, nie jest celem, to samo przy 30/60/120 Hz.
- `walka/najezdzcy`: zbir i brutal Dominium (`motion/trooper.js`): modele, reakcja, zachwianie i upadek zgodne z kierunkiem ciosu, pancerz inaczej niż ciało, odpadające płyty i ich pula, zapowiedź i obrażenia w grze bez zmian.
- `walka/osobniki`: na sześciu światach każda para zwierząt tego samego gatunku, latających i najeźdźców różni się co najmniej trzema widocznymi cechami; wiek, stałość osobnika, znaki widoczne na renderze, HP bez zmian. Wiek i temperament drapieżników i stad, ta sama walka przy skrajnych temperamentach, osobniki strumieńca.
- `walka/karawana`: wędrówka stada na PIASKOWEJ. Stała trasa z ziarna, ciała tylko w zasięgu widzenia, kolejność i odstępy w marszu, picie, postój, wypas i powrót, spłoszenie i odbudowa rzędu, przebudowa strefy, zapis gry bez śladu.
- `walka/bossy-ciala`: ciała Apepa i Fenrira z Blendera. Promienie trafień zmierzone pociskiem (56, 26→7, 64, 108), szerokość segmentu na ekranie = kula trafień, brak szczelin na stykach także w nurkowaniu, zniszczony segment znika, jedna sylwetka głowy, karku i tułowia Fenrira, łańcuchy od okuć do pieczęci, brak wycieków, dawne bryły przy braku plików.
- `walka/bossy-styk`: po rozpadzie głowy Apepa nie zostaje niewidoczny punkt; pociski i bohater zatrzymują się na widocznej siatce tułowia, szyi i lodu Fenrira, HP schodzi tylko za głowę, pieczęcie dostępne, odlot bez zakleszczenia.
- `walka/przebudzenie`: klatka przebudzenia Apepa w kampanii, 1920×1080, kamera gry i prawdziwe pieczęcie. Zero nowych programów, siatek i tekstur, żadna klatka ponad 50 ms (najlepsza z trzech świeżych stron: zacięcie z gry wraca w każdej, obciążenie komputera nie), próba odwrotna bez `rozgrzej()`. Potrzebuje karty graficznej.
- `walka/zgodnosc`: obraz, kolizja i chwila obrażeń broni zmierzone w grze, na końcu tabela. Błysk, łuk (trzy naciągi), fala naładowana (pięć odległości), promień i jego koniec na kadłubie, impuls i rzut pierścienia, Duch Słońca, strzał statku w statek, oczy w ciemności, fala mrozu i odłamek Fenrira. Miecz: `walka/kontakt`. Opis: `docs/ZGODNOSC-BRONI.md`.
- `walka/wij`: dzika bestia jako osobny gatunek. Dwa przebiegi (z modelem wija i z zablokowanym plikiem): te same HP, długość, zapowiedź, obrażenia, tor pyska i promienie kapsuł; pancerz wypełnia kapsuły, odnóża falują w krążeniu i składają się w szarży, dwa osobniki się różnią, Lewiatan ma swój model.
- `walka/bossy`: ciała bossów. Dzika bestia ugina się w trafionej kości i w stronę ciosu, po śmierci wiotczeje od ogona, znika i nie zostawia obiektów; fala ciosu Lewiatana rusza z trafionego stawu; głowy Apepa i Fenrira odskakują, umierają przed wybuchem planety, HP, zabicia i odliczanie bez zmian.
- `walka/postoj`: zwierzęta nie zatrzymują się w kępach roślin ani w przeszkodach; sześć światów.
- `walka/odstep`: spokojne drapieżniki trzymają odstęp, a w walce czekające na swoją kolej nie stoją ciało przy ciele; sześć światów.
- `walka/brzeg`: stado, którego pastwisko wypada w strumieniu, stoi na brzegu.
- `kamera/kolizje`: kamera wokół przeszkód. `gfx/lab`, `gfx/grade`, `gfx/swiatlo`, `gfx/material`, `gfx/pogoda`: grafika i pogoda. `dzwiek/kroki`, `dzwiek/walka`, `dzwiek/probki`: dźwięk z rzeczywistego styku.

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

## Sprint II – Lewiatan i fizyka niebieska

| skrypt | co sprawdza |
|---|---|
| pantheon/attacks.cjs `<url> [fazy]` | zapowiedź, moment trafienia, okno na unik i obrażenia każdego ataku Lewiatana przy 30/60/120 Hz (próg okna 0,60 s); ok. 3–5 min na fazę |
| walka/wrogowie.cjs `<url> [ziarno@hz,…\|pelna] [walka,tempo,niebo]` | decyzje wrogów (`motion/foe-mind.js`): role drapieżnika, zbira i ciężkiego, żetony ataku w grupie, wzrok i szukanie, reakcja na ładowanie, HP/min stojącego bohatera, koszt klatki, płaszczki, statki, bestia; domyślnie 1@30, 2@60, 3@120 |
| pantheon/legacy.cjs | trwały skutek wygranej: skamielina i zgaszona czarna dziura po zapisie, wczytaniu i po 20 min gry; stary zapis v4 bez nowych danych |
| pantheon/nan-boss.cjs (GPU) | brak NaN/Inf w buforze HDR podczas wszystkich ataków i śmierci; przy błędzie podaje winny obiekt |
| pantheon/sheet.cjs (GPU) | narzędzie: arkusz klatek prawdziwej walki (kamera gry i boczna), opcje w nagłówku pliku |
| fizyka/celestial.mjs | bez przeglądarki: `motion/celestial.js` – zgodność między Hz, orbity, ucieczka, moment pędu, prędkość graniczna, przechwyt; reguła asysty |
| fizyka/lot.cjs | w grze: orbita w zawisie, brak pola poza 3,3 R, 12 000 j./s w planety i czarne dziury przy 20/30/60/120 Hz, asysta grawitacyjna |

## Ruch bohatera (test/kinetic)
Uruchamianie: `node test/kinetic/<test>.cjs http://127.0.0.1:4173/` (zmienne jak wyżej). `scenes.cjs` to wspólne scenariusze (postój, ruszanie, hamowanie, zwroty, skok, start, lądowania, wyjście z wody, zmiana broni, cięcia, Solar Step), używane przez oba pliki poniżej.
- `transitions.cjs`: ciągłość pozy w przejściach przy 30/60/120 Hz. `pop` = największy skok kości względem jej własnego ruchu (stopnie na klatkę), `mpop` = to samo dla obrotu modelu, `hip` = skok bioder (cm), `under` = najniższa kostka nad gruntem (cm), `foot` = udział klatek ze stopą w kontakcie po przejściu, `ctrl` = czas do zmiany prędkości (s). Limity: `transitions-limits.json`. `--report` tylko wypisuje, `--only a,b` zawęża.
- `audit.cjs URL katalog [sceny]`: arkusze klatek (kamera gry / bok / przód, 1x i 0,25x) do oceny okiem; `KW`/`KH` = rozmiar klatki.
- `bufor`: start i skok wciśnięte tuż przed dotknięciem ziemi nie giną, a wciśnięte dużo wcześniej nie działają same.
- `slip`, `turns`, `strafe`, `bank`, `cape`: poślizg stóp, start/hamowanie/zawrót, chód bojowy, przechył w locie, peleryna.

## Środowisko i żywy świat (test/glade/las.cjs, test/osada)
Adres serwera jako argument, zmienne jak wyżej; każdy test: jawne PASS/FAIL i kod wyjścia.
- `glade/las.cjs` (części osobno: `glade/las-staly.cjs`, `glade/las-marsz.cjs`, `glade/las-gestwina.cjs`): drzewa, głazy i poszycie ZIELONEJ po odlocie na inną planetę, powrocie i dojściu z innej strony stoją w identycznych miejscach; marsz 320 j. bez egzemplarza, który pojawia się lub znika skokiem (waga wg zasięgów wygaszania shaderów); bohater widoczny w gęstwinie i nigdzie się nie blokuje.
- `osada/stany.cjs`: maszyna stanów osad (SPOKÓJ, ALARM, ATAK, EWAKUACJA, ZNISZCZONA, ODBUDOWA, OPUSZCZONA) także z prawdziwym Dominium, plan dnia mieszkańców, panika, ewakuacja, powrót, naprawa, reputacja, zapis v4 (ze starym zapisem bez pola `osady`).
- `osada/zwierzeta.cjs`: stada (wypas, wędrówka, noc, wspólna ucieczka), drapieżniki (terytorium, polowanie, posiłek), reakcja na potężny atak, tańszy krok dalekich osobników.
- `audit/props.cjs` działa dwa razy: `?proplod=0` (dawny próg odrzucania trójkątów) i z LOD rekwizytów (obraz bez zmian, suma nie większa niż w pełnej siatce).
