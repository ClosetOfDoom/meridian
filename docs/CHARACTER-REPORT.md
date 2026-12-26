# Meridian: raport ze studia postaci i animacji

Stan na 26.12.2026, gałąź `sprint-aaa`. Bez deployu, bez pusha, bez płatnych generacji. Poprzednia grywalna wersja (e886094) zostaje w `_archiwum/`.

## W skrócie
- Meridian ma poprawioną skórę, nowy chód, bieg, sprint, osiem kierunków, hamowanie, skoki, lądowania i lot, wszystko z własnych klipów kluczowych z Blendera.
- Stopy stoją na widocznym gruncie na sześciu planetach przy 30, 60 i 120 Hz.
- Miecz SOL INVICTUS zastąpił poprzedni model i ma 33 nowe klipy.
- Strażnicy dostali szkielety z nogami, a osadnicy i zwierzęta nie ślizgają się po ziemi.
- Po drodze wyszedł stary błąd terenu: niewidzialne progi, najwyższy zmierzony miał 100 jednostek (22 m). Już ich nie ma.

## Model i szkielet
| | Przed | Po |
|---|---|---|
| Plik | `assets/meridian_atk.glb` (część wag łatana w trakcie gry) | `assets/meridian_hero.glb`, wagi poprawione w Blenderze |
| Peleryna w sprincie | płaty przyklejone do uda i dłoni | trzyma się pleców, porusza ją symulacja |
| Podeszwa | punkt kontaktu liczony z kości | prawdziwe wierzchołki spodu buta |

Największe rozciągnięcie skóry w nowych klipach: bieg 5,6 cm (3 krawędzie), sprint 6,4 cm (7), twarde lądowanie 7,3 cm (16).

**Źródła Blendera** (poza gitem, `%LOCALAPPDATA%\meridian-hero\`): `meridian_hero.blend`, `hero-locomotion.blend`, `sol-invictus-koncepcje.blend`, `sol-invictus-ruchy.blend`. Skrypty, z których powstały: `tools/blender/`.

## Animacje
| Biblioteka | Klipy | Zawartość |
|---|---|---|
| `motion/hero-locomotion.glb` | 34 | postój, chód, trucht, bieg, sprint, 8 kierunków, hamowanie, skoki, lądowania |
| `motion/sword-moves.glb` | 33 | ciosy na ziemi i w powietrzu, garda, przyzwanie, odwołanie |
| `motion/hero-flight.glb` | 19 | zawis, przelot, dopalacz, hamowanie, przechyły, zwroty, nurkowanie, przemiana pierścienia |

| Krok | Długość przed → po | Cykle na sekundę przed → po |
|---|---|---|
| Chód | 1,78 → 1,87 m | 1,04 → 0,99 |
| Bieg | 3,5 → 4,53 m | 2,0 → 1,55 |
| Sprint | 4,4 → 5,95 m | 2,5 → 1,84 |

- **Chód zwolnił z 17 do 8,5 j./s (1,85 m/s).** Poprzedni był szybszy niż ludzki chód, więc nogi musiały drobić. Bieg i sprint mają te same prędkości co wcześniej.
- **Skręt miednicy względem barków** przy ruchu w bok spadł z 96° do 24°.
- **Promień słoneczny:** ciało zbiera się przy ładowaniu, dłonie wypychają promień, odrzut szarpie barki, a tułów napiera przez cały strzał.
- **Łuk** był sprawny (ramiona się gną, cięciwa idzie za palcami, strzała wychodzi z dłoni), więc go nie zmieniałem.

## Stopy
Test `godlike/stopy/kontakt`: sześć planet, teren płaski i stoki do 20°, postój, chód, bieg i sprint. Odległość podeszwy od **narysowanej** siatki terenu, w procentach wzrostu.

| | Wymaganie | Limity testu (mediana / p95 / maks.) | Wynik przy 30, 60 i 120 Hz |
|---|---|---|---|
| Postój | poniżej 0,5% | 0,5 / 0,5 / 0,5 | spełnione na wszystkich planetach |
| Chód | ok. 1% | 1 / 1 / 1,5 | spełnione |
| Bieg i sprint | ok. 1% | 1 / 1,5 / 3 | spełnione |

## Miecz
Powstały trzy projekty: **ECLIPSE**, CORONA i SOLAR EDGE. W grze jest ECLIPSE, bo tarcza zaćmienia i dwa sierpy powtarzają emblemat z piersi, a czarna klinga ze złotą szczeliną pasuje do kostiumu. CORONA ma dużo drobnych kolców przy dłoni, a SOLAR EDGE przypomina zwykły miecz SF.

- Model ma 8880 trójkątów i siedem stanów energii. Stary miecz działa pod `?miecz=stary`.
- Obrażenia i chwile trafienia są bez zmian.
- Smugi cięcia gasną przy ciele, więc widać sylwetkę i klingę.

## Kamera
| Sytuacja | Cel | Zmierzone (wysokość postaci w kadrze) |
|---|---|---|
| Postój | 23–30% | 29% |
| Chód | 23–30% | 26–27% |
| Bieg, sprint | 23–30% | 20–22% |
| Walka | 28–38% | 36% |

Liście bliżej niż 14 jednostek od kamery rozrzedzają się, więc szerokie korony nie zasłaniają postaci. Pierścień lotu świeci słabiej i nie zalewa czarnego kostiumu złotem.

## Pozostałe postacie
- **Dziewięcioro strażników:** nowe szkielety. Orion oddycha, przenosi ciężar, obraca się krokami i ma osobne pozy słuchania i mówienia.
- **Osadnicy, zwierzęta, moby:** krok wynika z przebytej drogi. W panice uciekają w wolną stronę.
- **Lewiatan:** sprawdzony, bez zmian. Fala ruchu idzie od szyi do ogona.

Szczegóły: [NPC-INWENTARZ.md](NPC-INWENTARZ.md).

## Błąd terenu znaleziony przy okazji
Tuż przy granicach komórek siatki gra brała wysokość z przybliżonej funkcji zamiast z narysowanego trójkąta. Bohater wchodził tam na niewidzialny próg albo z niego spadał. Na 150 000 par punktów było od 10 do 29 takich miejsc na planetę, a teraz nie ma żadnego. Pilnuje tego `godlike/stopy/grunt`.

<!-- WYNIKI -->

## Zmiany w istniejących testach
Każda wynika ze zmiany zamówionej w tym etapie:
- `kamera/odczucia`: nowe odległości kamery, tolerancje bez zmian.
- `krok/gait`, `kinetic/transitions`: nowa prędkość chodu.
- `kinetic/strafe`: dawny warunek opisywał jeden klip biegu obracany razem z miednicą. Teraz test sprawdza skręt ciała, krzyżowanie nóg i kierunek kroku.
- `kinetic/cape`: wychylenie przy hamowaniu mierzone w świecie, próg bez zmian.
- `forge/ingame`: nowy plik Oriona.

## Znane ograniczenia
- W biegu postać zajmuje 20–22% kadru, trochę poniżej celu: kamera poszerza wtedy pole widzenia dla wrażenia prędkości.
- W locie stopy stoją w płaszczyźnie pierścienia, w jego pustym środku, a nie na obręczy.
- Cios w odwrocie zaczyna się ostrym obrotem o 180°, tak jak wcześniej.
- Klinga widziana dokładnie z przodu lub z tyłu wygląda cienko.
- Przerwany cios wraca do gardy płynnym przejściem, bez osobnego klipu.
- Ursa, Cassio i Lyra nie wstaną: postać i tron to jedna siatka.
- Pasące się zwierzęta nie sięgają pyskiem ziemi, a stopy osadników nie dopasowują się do nierówności.
- Twarz Meridiana to gładka maska bez mimiki.

## Co dalej warto poprawić
Propozycje modeli z kosztami: [MESHY-BRIEF.md](MESHY-BRIEF.md). Nic nie zostało zlecone.
