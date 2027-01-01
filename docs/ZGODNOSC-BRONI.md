# Zgodność broni: obraz, kolizja, chwila obrażeń

Pomiar: `node test/walka/zgodnosc.cjs <url>` (w regresji jako `walka/zgodnosc`), miecz: `walka/kontakt`. Kolizja jest mierzona skałą próbną odsuwaną od toru, obraz z żywych siatek (fala Fenrira z wyrenderowanej maski), chwila z ubytku HP. Jednostka: j. = jednostka świata gry; bohater ma ok. 8 j. promienia. „Balans” = usunięcie różnicy zmieniłoby zasięg albo obrażenia, więc jest tylko opisane.

| Broń | Widoczny zasięg i grubość | Kolizja | Chwila obrażeń | Różnica przed | Różnica po |
|---|---|---|---|---|---|
| Miecz: klinga, krawędź, fala ciosu | ślad klingi | ta sama krzywa | styk | do 1,5 j. (`walka/kontakt`) | bez zmian |
| Fala naładowana, statek | cienki łuk 170·skala j. | kula 170·skala j. | gdy łuk dochodzi do celu | cel obrywał 0,07–0,37 s przed łukiem | poniżej jednej klatki |
| Fala naładowana, w pionie | wysokość łuku ok. 58·skala j. | kula 170·skala j. | jw. | cele nad i pod łukiem (z kodu) | balans |
| Łuk, naciąg 0,12 | kula 15,2 j. | 15,2 j. | styk | 0 | 0 |
| Łuk, naciąg 0,30 | kula 32 j. | 32 j. | styk | obraz 63,6 j., o 31,5 za duży | 0,1 j. |
| Łuk, naciąg 0,45 | kula 32 j. | 32 j. | styk | obraz 135,6 j., o 103,5 za duży | 0,1 j. |
| Błysk | pocisk 2,4 j. | 7 j. | styk | 4,6 j. | balans (wybaczanie celowania) |
| Promień, stopień 1/2/3 | połowa szerokości 4,8 / 6,8 / 8,7 j. | 4,8 / 6,8 / 8,7 j.; cel w osi ma pierwszeństwo, ściany i teren liczą się osią | co 0,2 s | 4,8 / 6,8 / 8,7 j. (trafiała sama oś) | 0 j. (2.01.2027, za zgodą Filipa) |
| Promień, strzała, Błysk na statku | koniec obrazu i iskry na kadłubie | kula 0,93–1,1 promienia statku | styk | wiązka urywała się 43–208 j. przed kadłubem | 0 j.; gdy tor mija bryłę, obraz kończy się w miejscu największego zbliżenia |
| Pierścień, impuls | czasza 70–260 j. | stożek 70–260 j. | gdy czasza dochodzi do celu | cel obrywał 0,1–0,63 s przed czaszą | jedna klatka |
| Pierścień, rzut | obręcz 17,1 j., z koroną 21,3 j. | 17 j. | styk | 0,1 j. (korona 4,3 j.) | balans |
| Duch Słońca | wybuch na kadłubie | kula celu + 20 j. | styk | wybuch do 20 j. przed celem, a na myśliwcu i frachtowcu w środku bryły | na kadłubie |
| Statek w statek | pocisk 2600 j./s | cel do 2600 j. | gdy pocisk dolatuje | HP schodziło od razu, pocisk leciał do 2,4 s albo gasł w drodze | 0 s; chybiony mija cel |
| Statek w bohatera | pociski z rozrzutem | brak | bez obrażeń | ogień tylko pozorny | balans |
| Fenrir, fala mrozu | pas 34 × 47 j. (połowy) | 42 × 55 j. | styk | grubość rosła z promieniem: 5 j. przy R 150, 57 j. przy R 1900 | bohater 8 j. |
| Fenrir, odłamek lodu | 15,4 × 5,6 j. | 18 j. | styk | mieści się z bohaterem | bez zmian |
| Apep, pluwocina (z kodu) | kula 7 j. | 18 j. | styk | 3 j. ponad bohatera | bez zmian |
| Apep, nurkowanie; Fenrir, ciało (z kodu) | głowa 56; 64 j. | 70; 78 j. | styk | 6 j. ponad bohatera | bez zmian |
| Fenrir: tułów, szyja, lód | siatka modelu | ta sama siatka (`styk` w `motion/boss-forms.js`) | styk | pociski i bohater przelatywali na wylot | poniżej 1 j.; przeszkoda bez utraty HP (`walka/bossy-styk`) |
| Apep po śmierci | głowa znika po 1,75 s | znika razem z głową | – | niewidoczna kula 56 j. zatrzymywała pociski | 0 |
| Oczy w ciemności | połowa szerokości 99 j. w chwili ciosu | 110 j. | co 1,1 s | obraz 54–90 j. (z kodu) | 3 j. ponad bohatera |
| Płaszczka, mieszkańcy, napastnicy (z kodu) | sylwetka | 14 j.; 16 j. od środka do środka | koniec nurkowania; koniec zamachu | – | bez zmian |
| Bestie, Lewiatan | ciało | kapsuły z kości | styk | `godlike/reach/kontakt`, `godlike/reach/besties` | bez zmian |

## Do decyzji (balans)

1. Statki strzelają do bohatera, ale nigdy go nie ranią.
2. (Zrobione 2.01.2027) Promień trafia całą widoczną szerokością.
3. Fala naładowana rani też cele wyraźnie nad i pod widocznym łukiem.
4. Statki trafia się w kulę większą od kadłuba: strzał obok bryły też rani.
5. Fala naładowana na mieszkańców, płaszczki i śmieci orbitalne działa w całej kuli od razu. Przy celach w pobliżu to najwyżej kilka klatek przed łukiem (wyliczone z prędkości fali, bez pomiaru).

## Gdzie to jest w kodzie

- `free.js`: `lukDoszedl`, `wavePending` (kolejka celów fali), `sparksUpdate` (promień kuli), Duch Słońca, oczy.
- `motion/combat-feel.js` `surface()`: punkt na widocznej powierzchni statku albo bestii; korzystają z niego `motion/damage.js`, `motion/helios.js` i strzała. Obrażenia i słaby punkt liczą się dalej z punktu na kuli trafień.
- `motion/ships.js` `volley()`: strzał statku w statek. Poza zasięgiem widzenia gracza obrażenia schodzą od razu, jak dawniej.
- `motion/aureola.js` `pulseHits()`; `game.js` `FEN_FALA`.
