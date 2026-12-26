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

## Promień: naprawiony spadek płynności
Strzał z powierzchni planety zbijał grę do ok. 12 kl./s przez cały czas trwania promienia, w poprzedniej wersji także. W każdej klatce sprawdzane były wszystkie trójkąty terenu (250–330 tys., 20–46 ms na planetę). Teraz sprawdzane są tylko fragmenty, przez które promień przechodzi: 0,1–0,3 ms. W 840 losowych strzałach, także w glob z kraterem, trafienie jest identyczne (`godlike/stopy/strzal`).

## Wydajność
Poprzednia wersja (ece5aeb) i nowa (74f2557) na przemian, po 3 rundy, 1920×1080, RTX 5060 Laptop, Chrome bez okna, 12 s na scenę, mediana rund.

| Scena | FPS | p95 ms | p99 ms | najdłuższa klatka w rundach, ms |
|---|---|---|---|---|
| Lot | 91 → 109 | 14,3 → 14,0 | 20,9 → 14,7 | 35/21/35 → 28/28/42 |
| Prędkość maksymalna | 93 → 99 | 14,1 → 14,0 | 21,0 → 20,9 | 105/104/69 → 118/111/111 |
| Dżungla | 67 → 71 | 27,6 → 21,0 | 28,1 → 27,9 | 49/83/76 → 69/56/62 |
| Osada | 57 → 56 | 27,9 → 27,9 | 34,9 → 34,8 | 215/201/202 → 174/138/167 |
| Obrona osady | 50 → 50 | 27,9 → 28,2 | 42,0 → 35,0 | 410/292/382 → 333/389/389 |
| Lewiatan | 64 → 71 | 21,1 → 21,0 | 28,6 → 27,8 | 201/194/208 → 194/167/222 |
| Cięcie naładowane | 73 → 89 | 20,9 → 20,8 | 27,8 → 21,1 | 396/35/35 → 63/49/42 |
| Rozcięcie planety | 95 → 89 | 20,8 → 20,8 | 21,2 → 21,2 | 42/35/28 → 493/42/35 |
| Tworzenie planety | 136 → 136 | 7,2 → 13,8 | 14,0 → 14,0 | 195/139/188 → 229/111/118 |
| Odłamki | 78 → 94 | 20,9 → 14,1 | 21,1 → 20,9 | 28/28/49 → 42/22/28 |
| Sanktuarium Oriona | 95 → 89 | 14,3 → 20,7 | 20,9 → 21,0 | 28/28/153 → 21/21/22 |

Rundy tej samej wersji różnią się nawet o 40%, więc tych różnic nie należy czytać jako przyspieszenia. Wniosek: nowe animacje i modele nie spowolniły gry. Pojedyncze długie klatki (osada, obrona, Lewiatan) istniały wcześniej i zostają do naprawy.

## Testy
| Kod | Zestaw | Wynik |
|---|---|---|
| f4e1d86 (końcowy kod gry) | pełna regresja, 202 testy, 4 naraz | **197/202**, pięć niepowodzeń opisanych niżej |
| 2e676bb | pełna regresja, 201 testów, 4 naraz | 198/201; pozostałe 3 przeszły pojedynczo |
| 2e676bb | kampania floty, 30 ziaren × 30/60/120 Hz | **90/90** (nie powtórzona po zmianie trafienia promienia) |

Pięć niepowodzeń z ostatniej regresji:
- `struct/collapse` (budżet czasu) i `muzyka/muzyka` (cisza na przejściu): pojedynczo 3/3.
- `godlike/combat/trafienia` (górnik: 6 trafień mieczem przy widełkach 7–15): pojedynczo 3/3, pod obciążeniem 6/6. Raz na sześć prób pada także na starej wersji, przy innym celu. Rozrzut wynika z ruchu statków.
- `nova/combat-feel`: pojedynczo 3/3. Pod obciążeniem ruszał, zanim wczytały się modele bestii, na starej wersji też (4 z 6). Test czeka teraz na modele: 4/4 pod tym samym obciążeniem.
- `nemea/atmo`: padał też pojedynczo (2 z 3). Liczył jako wyciek jednorazowe wczytanie obsady, które stara wersja robi tak samo; po nim liczba tekstur stoi. Test czeka teraz na koniec wczytywania: 3/3.

Asercje w obu poprawionych testach są bez zmian. Całej regresji po tych poprawkach testów nie powtarzałem.

## Nagrania
Katalog `qa-out/postac/` w głównym repozytorium (poza gitem). Prawdziwa rozgrywka w czasie rzeczywistym, jedno ujęcie na film, bez montażu. Zwolnione tempo (25%) jest w środku filmów 05, 06, 07, 09-10, 11, 12 i 14.

| Plik | Treść |
|---|---|
| 01-obrot | obrót modelu (Blender) |
| 02-skora-przed-po | deformacja skóry przed i po (Blender) |
| 03-przed-i-po, 03-przed, 03-po | ta sama minuta ruchu w starej i nowej wersji, ta sama kamera |
| 04-kierunki | osiem kierunków przy celowaniu |
| 05-stopy-25 | zbliżenie stóp z pomiarem |
| 06-zwroty | sprint, hamowanie, zawroty |
| 07-skoki | skoki i lądowania |
| 08-trzy-miecze, 08-miecze-w-dloni | trzy projekty miecza |
| 09-10-miecz | kombinacje i cięcie naładowane |
| 11-luk, 12-promien | łuk i promień słoneczny |
| 13-lot, 14-pierscien | lot, przechyły, przemiana pierścienia |
| 15-orion | rozmowa z Orionem |
| 16-zwierzeta | zwierzęta, osada, drapieżnik |
| 17-lewiatan | ataki Lewiatana |
| meridian-minuta-bez-efektow | minuta samego Meridiana bez HUD, cząstek i bloomu |


## Zmiany w istniejących testach
Każda wynika ze zmiany zamówionej w tym etapie:
- `kamera/odczucia`: nowe odległości kamery, tolerancje bez zmian.
- `krok/gait`, `kinetic/transitions`: nowa prędkość chodu.
- `kinetic/strafe`: dawny warunek opisywał jeden klip biegu obracany razem z miednicą. Teraz test sprawdza skręt ciała, krzyżowanie nóg i kierunek kroku.
- `kinetic/cape`: wychylenie przy hamowaniu mierzone w świecie, próg bez zmian.
- `forge/ingame`: nowy plik Oriona.

## Znane ograniczenia
- Smuga promienia i łuna ładowania są bardzo jasne i na jasnej pustyni częściowo zakrywają sylwetkę.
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
