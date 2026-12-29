# Audyt stworzeń i studio czworonogów (27–28.12.2026)

## Kto gdzie żyje i co nim steruje

Stan po kroku 2. Dziki wróg i stado: 16 miejsc z ziarna w `motion/habitat.js` (5 drapieżników na światach z piaskiem, 2 na zielonych, 3 na pozostałych; reszta to stado). Które miejsce zamienia się w który gatunek, mówi wyłącznie tabela `ROSTER` w `motion/species.js`.

| świat | dziki drapieżnik | stado | uwagi |
|---|---|---|---|
| ZIELONA | **`predator_zielona`** (wilczur) | **`herd_zielona`** | strumieniec przy wodospadach |
| NEMEA | `predator_nemea` | **`herd_nemea`** | strumieniec w strumieniu osady |
| LODOWA | **`predator_lodowa`** | **`herd_lodowa`** | |
| VELIN | **`predator_lodowa`**, wyższy, z żaglem, rogami jak kosa i długim ogonem | **`herd_lodowa`**, na wyższych nogach, z kryształowym porożem i żaglem na kłębie | te same pliki co LODOWA, inne części (`varA`, `varB`) |
| PIASKOWA | **`predator_piaskowa`** | **`herd_piaskowa`** | |
| SARGA | **`predator_piaskowa`**, odmiana popielata | **`herd_piaskowa`**, inne rogi, garb i barwa popiołu | |

| stworzenie | gdzie | rola w kodzie | rodzina szkieletu | stan |
|---|---|---|---|---|
| dziki drapieżnik | wszystkie światy | `foe-mind.js`, rola `predator` (zapowiedź 0,95 s, skok 0,27 s); poza zasięgiem bohatera `herd.js` (patrol, polowanie, posiłek) | duży czworonóg | studio, 4 gatunki |
| najeźdźcy `mob_raider`, `mob_brute` | rajdy na osady NEMEI, SARGI, VELINA | `foe-mind.js`, role `raider` i `heavy`; wybór w `castKind` (`o.raid`) | dwunożny, ciężko opancerzony | gotowe: własny szkielet, pancerz i klipy (`motion/trooper.js`, opis niżej) |
| stado | wszystkie światy | `herd.js`: stada po ok. 5, pastwiska, wodopój, noc na leżu, ucieczka | duży czworonóg | studio na 6 światach, 4 gatunki |
| płaszczki nieba | światy z osadami i dzikie strefy | `motion/aerie.js` (`sky.actors`), pole `hostile` | latające | studio, 6 form, po jednej na świat (`motion/flyer.js`); bez GLB wraca wersja z kodu |
| Lewiatan | kosmos (`F.beasts`) i spotkanie Otchłani | `free.js`, `motion/pantheon-serpent.js`, `motion/abyss.js` | wężowe | własny model i ciało |
| Apep | poziom fabularny PIASKOWEJ | `game.js` | wężowe | głowa z modelu, człony z kodu |
| Fenrir | poziom fabularny LODOWEJ | `game.js` | duży czworonóg | głowa z modelu, bez szkieletu |
| strażnicy (9) | sanktuaria | `motion/guardian*.js` | różne | stoją albo siedzą, bez LOD |
| Duch Słońca | towarzysz w locie | `motion/sun-spirit.js` | latające | własny shader |
| mieszkańcy, strażnik osady | osady | `motion/cast.js`, `habitat.js` | dwunożny | bez zmian |
| strumieniec | strumienie NEMEI i ZIELONEJ | `motion/serpent.js`; spokojny, nie jest celem | wężowe, wodne | studio, 1 gatunek |

Rodzina, której w grze jeszcze nie ma: małe czworonogi. Pancernik jest budowany na szkielecie dużego czworonoga: ma te same 41 kości, a ciężki pancerz to płyty przypięte do kości tułowia i ogona.

Liczby: `tools/assets/asset-inspect.mjs` i `tools/blender/inspect_skinning.py`. Oceny sylwetki i materiału: z arkuszy `tools/assets/contact-sheet.cjs` (przód, bok, tył 3/4) i kadrów z gry. „Nie zmierzono” oznacza, że raport skóry nie czyta danego formatu (siatki kwantyzowane meshopt).

## Stan przed studiem

| stworzenie | siatka (trójkąty) | szkielet, klipy | deformacja | stopy | sylwetka | materiały | LOD | ocena |
|---|---|---|---|---|---|---|---|---|
| **drapieżnik** (modele `mob_raider`, `mob_brute`) | 9 000 / 10 000 | 24 kości, `walk` i `run` | rozciągnięcie krawędzi w biegu 26,6 / 64,6 cm, 1059 wierzchołków brutala trzymanych przez obie nogi | faza z drogi; bez dopasowania do gruntu | człowiek w szacie i rogaty wojownik: nie czytają się jako zwierzę | kolor | brak | **najsłabszy: ciało nie pasuje do roli** |
| najeźdźcy (te same modele w rajdach) | jw. | jw. | jw.; brutal ma najgorszą skórę w grze | jw. | do roli najeźdźcy pasują | kolor | brak | słaba skóra brutala (zastąpione: rodzina dwunożna niżej) |
| stado (`animal_herd`, 3 sylwetki) | 7 000 (młode i przywódca osobno, plik 24 275) | 25 kości, `idle` `walk` `run` | nie zmierzono | faza z drogi, pochylenie całego ciała do stoku | czytelna, trzy wielkości | kolor | **w pliku stada brak** (LOD1 3 500 ma tylko pojedynczy `animal_grazer`) | dobra, brakuje LOD i klipów jedzenia i leżenia (są gestami z kodu) |
| Lewiatan | 30 000 | 26 kości, 4 klipy | wygięcie w shaderze | nie dotyczy | bardzo czytelna | 3 mapy, 3,3 MB | brak | dobra, kosztowna |
| Duch Słońca | 9 800 | 31 kości | nie zmierzono | nie dotyczy | czytelna w locie | własny shader | brak | dobra |
| Fenrir, Apep (głowy) | 30 000 każda | bez szkieletu szczęki | nie dotyczy | nie dotyczy | bardzo czytelna | kolor | brak | dobra z bliska, gęsta siatka |
| strażnicy (9 szt.) | 30 000 każdy | 11–36 kości, ruch z kodu | nie zmierzono | stoją albo siedzą | czytelna | jedna mapa koloru 1024 | **brak** | dobra, zapas w LOD |
| płaszczki nieba | proceduralne | skrzydła z kodu | nie dotyczy | nie dotyczy | czytelna | jednolity | brak | wystarczająca |

Najsłabsze, w kolejności: 1. drapieżnik, 2. skóra brutala, 3. stado bez LOD, 4. strażnicy bez LOD.

## Drapieżnik Nemei: co powstało

Duży, niski kot-łowca z lasu deszczowego: grzywa z liściastych ostrzy od czoła po lędźwie, kły, rogowe płytki brwi, świecące żyły liścia na bokach, wachlarz ostrzy na ogonie. W spokoju znaki są turkusowe, w walce i przed skokiem przechodzą w pomarańcz.

| | przed | po |
|---|---|---|
| plik | `assets/meshy/mob_raider.glb`, `mob_brute.glb` (785 i 964 KB; zostają jako zapas, gdy brak pliku z `assets/forge`) | `assets/forge/predator_nemea/predator_nemea.glb` (1197 KB) |
| trójkąty LOD 0 / 1 / 2 | 9 000–10 000 zawsze | 17 746 / 5 194 / 1 560 (progi 46 i 120 j. od kamery) |
| kości | 24 | 41 (ogon 6, szczęka, szyja 2, łopatki, po dwa promienie palców, uszy, grzywa 2) |
| klipy | 2 + gesty człowieka | 30 |
| mapy 1024 | kolor | kolor, normalne, szorstkość, świecenie (wypalone z siatki 0,9 mln trójkątów) |
| stopy | bez gruntu | grunt i nachylenie pod każdą stopą, stopa podporowa przytrzymana |

Skóra w skrajnych klatkach wszystkich 30 klipów (`tools/blender/creature_check.py`): objętość ciała nie spada poniżej 90,9% spoczynkowej (`stagger`), średnia odległość skóry od osi stawu względem spoczynku w najgorszej pozie: bark 0,67 (`staggerR`, chwila podporu pod tułowiem), łokieć 0,78, biodro 0,83, kolano 0,87, pięta 0,90.

### Skąd się bierze

Wspólne narzędzie studia, opisane niżej; opis gatunku: `tools/blender/species/predator_nemea.py`. Zachowanie w grze jest wspólne dla wszystkich gatunków (rozdział „Ciało w grze”). Osobniki: pięć odcieni futra i świecenia, skala 0,93–1,02, ciężki 1,1.

### Jak to sprawdzić

`node tools/qa/regresja.cjs <url> --only walka/drapieznik` (model, klipy, poślizg na kościach palców przy 30/60/120 Hz, stok, LOD, reakcje, walka). Kadry z gry: `node tools/qa/drapieznik-kadry.cjs <url> <katalog> <przedrostek> [--only bok,skok,seria,reakcje]`. Koszt: `node tools/qa/drapieznik-koszt.cjs <url> [n]`.

### Koszt klatki, cztery drapieżniki z bliska (LOD 0), 1920×1080, RTX 5060 Laptop

Ta sama gra i miejsce, modele na przemian, po 720 klatek; mediana / p95 z dwóch przebiegów 27.12.2026. Różnice mieszczą się w szumie między przebiegami.

| | przed | po |
|---|---|---|
| aktualizacja całej gry (CPU) | 2,5–2,7 / 4,3–4,5 ms | 2,5–2,6 / 4,5–5,0 ms |
| w tym `cast.drive` czterech sztuk (CPU) | 0,1 / 0,3–0,4 ms | 0,1 / 0,3 ms |
| przebieg obrazu (GPU, zapytanie czasowe) | 4,86–4,94 / 5,9–6,1 ms | 4,94–5,06 / 5,9–6,9 ms |
| wywołania rysowania | 302–303 | 310–311 |

Po scaleniu grafiki 2 i światła dziennego (6032eae, dwa przebiegi, mediana): aktualizacja 2,3–2,4 → 2,2–2,4 ms, GPU 9,4–10,2 → 9,0–9,9 ms, wywołania 303–304 → 310. Obraz kosztuje więcej przez nową grafikę, różnica między starym a nowym drapieżnikiem mieści się w rozrzucie pomiaru.

## Studio stworzeń: rodzina czworonogów

`sh tools/assets/creature-build.sh <gatunek>` buduje GLB od zera (Blender w tle, 1–3 min); sam szkic do oglądania sylwetki: `creature_build.py --stage szkic` (ok. 10 s). Źródłowy `.blend` trafia do `%LOCALAPPDATA%\meridian-forge3`.

| plik (`tools/blender/`) | co robi |
|---|---|
| `creature_shape.py` | anatomia jako pole odległości, siatka klatkowa z pętlami wokół stawów, wagi z budowy pętli |
| `creature_parts.py` | ostrza, palce, pazury, kopyta, zęby, rogi, uszy, oczy, karty futra, płyty – dla trzech LOD |
| `creature_paint.py` | kolor, szorstkość i świecenie liczone na teksel z wypalonych map położenia, normalnych i AO |
| `creature_moves.py` | klipy 30 kl./s z kluczy i analitycznej kinematyki odwrotnej |
| `creature_build.py` | składa całość, wypala mapy, eksportuje `body0/1/2` na wspólnym szkielecie |
| `creature_check.py` | objętość skóry i zapaść stawów w skrajnych klatkach każdego klipu, suma wag |
| `species/<gatunek>.py` | opis: stawy, mięśnie, przekroje, dodatki, barwy, postawa, klucze klipów |

| | `predator_lodowa` | `predator_piaskowa` | `herd_zielona` | `herd_lodowa` |
|---|---|---|---|---|
| sylwetka | garb barkowy, głowa poniżej grzbietu, kły jak szufle, lodowe odłamki | niski, szeroki, dachówka płyt, róg, kolczasty ogon | smukły, łukowata szyja, poroże z listkami | krępy, futro do pęcin, rogi zawinięte w dół |
| ruch | wolny, ciężki, szarża z obaleniem łapami | drobny, kołyszący krok; kopie, zwija się i toczy | długi krok, wysoki cwał | krótki krok, ciężki cwał |
| plik | 1241 KB | 1059 KB | 912 KB | 936 KB |
| trójkąty LOD 0 / 1 / 2 | 23 124 / 5 602 / 1 868 | 17 709 / 5 127 / 1 719 | 18 916 / 4 878 / 1 548 | 19 334 / 4 626 / 1 666 |
| kości, klipy | 41, 30 | 41, 30 | 43, 17 | 43, 17 |
| najmniejsza objętość skóry w klipach | 92,5% | 92,3% | 89,1% | 89,6% |
| najgorszy staw (odległość skóry od osi do spoczynku) | bark 0,72 | bark 0,67 | pięta 0,76 | bark 0,72 |

### Ciało w grze (`motion/creature.js`, `motion/species.js`)

- Decyzje podejmują `foe-mind.js` i `herd.js`. Obrażenia, zasięgi i czasy bez zmian; klip zapowiedzi trwa 0,68 s, a skok 0,27 s i kończy się w klatce obrażeń.
- `foe-mind.js` dostał dwie informacje dla ciała: `m.close` i `m.far`. Gdy bohater stoi bliżej niż długość ciała, zamiast skoku gra ugryzienie albo cios łapą (`attacks.near`), z tą samą chwilą trafienia. Łuk krótkiego wypadu jest niższy (`m.arc`); droga i zasięg te same.
- Reakcje: `o.rx` z `motion/deaths.js` (nowy obiekt = nowa reakcja) albo wprost `F.cast.react(o.rig, {kind,fx,sx,amp,dur,hold,up,twist,side})`. Ciało samo prowadzi czas `o.rx.t`, zużywa `hold` (zastyga razem z klingą) i kasuje `o.rx` po `dur`. `kind`: 0 bark, 1 głowa, 2 zgięcie, 3 utrata równowagi, 4 powalenie. `fx` + to pchnięcie do przodu względem ciała, `sx` + w lewo zwierzęcia.
- Kurs ciała i spojrzenie dochodzą do celu z tłumieniem krytycznym (ok. 0,1 s), więc nagła zmiana `yaw` w decyzjach nie szarpie głową.
- Osobnik (`traits(o, ziarno)`): wielkość, proporcje grup kości, barwa ciemnych i jasnych partii, plamy, świecenie, śmiałość. Młode mają większą głowę i uszy, dłuższe nogi, krótszy tułów i zawiązki rogów; przywódca jest największy. Ziarno liczy się z numeru zwierzęcia, więc zapis gry i układ świata się nie zmieniają.
- Odmiana świata: `o.land` wybiera paletę, a czwarta liczba `spot` odbarwia podkład (popielata SARGA, szaroniebieski VELIN) bez drugiego pliku.
- Cień pod stworzeniami ma miękki brzeg (`habitat.js`, partia `shadow`), wspólny także dla mieszkańców.

### Koszt klatki, cztery sztuki z bliska, 1920×1080, RTX 5060 Laptop (28.12.2026)

`node tools/qa/stwory-koszt.cjs <url> <planeta> <gatunek>`: stary i nowy model na przemian w tej samej grze, po 720 klatek; mediana / p95. Na maszynie pracowały równolegle inne testy, więc liczą się różnice, nie wartości bezwzględne.

| | CPU gry przed → po | GPU przed → po |
|---|---|---|
| pancernik, SARGA | 2,9 / 4,5 → 2,8 / 4,0 ms | 5,15 / 9,3 → 5,19 / 9,2 ms |
| drapieżnik lodowy, VELIN | 2,6 / 3,9 → 2,8 / 4,3 ms | 5,68 / 7,6 → 5,73 / 7,8 ms |
| stado, VELIN | 2,5 / 3,9 → 2,6 / 4,2 ms | 5,38 / 5,9 → 5,52 / 6,0 ms |

Pierwsza klatka, w której zwierzęta się pojawiają: 15–17 ms, najdłuższa z następnych 119: 22–38 ms (bez zwierząt w tym samym miejscu 35–74 ms). `herd_zielona` nie była mierzona osobno.

### Krok 2: nowe gatunki

| | `predator_zielona` | `herd_nemea` | `herd_piaskowa` |
|---|---|---|---|
| plik | 1149 KB | 868 KB | 937 KB |
| barwy | `WOLF` | `TAPIR` | `CAMEL`, `CAMEL_SARGA` |

Faza kroku liczy się w podkrokach 1/120 s (`motion/creature.js`), więc 30, 60 i 120 Hz dają te same pozy.

## Rodzina latająca (`motion/flyer.js`, `motion/aerie.js`)

- `sh tools/assets/flyer-build.sh <las|nemea|pustynia|sarga|lod|velin> <katalog roboczy>` buduje jedną z sześciu form z `tools/blender/flyer_build.py`: 32 kości (ramię, przedramię, cztery palce skrzydła, nogi, osiem członów ogona, szczęka), 13 klipów, trzy LOD, ok. 0,5 MB. Każdy świat ma swoją formę, na wspólnym szkielecie i klipach: ZIELONA liść i czułki, NEMEA storczykowy kołnierz, wydłużone tylne płaty i dwa pióra ogona, PIASKOWA grzebień i postrzępiony skraj, SARGA rogi, głęboko wycięte krótkie skrzydła i ogon z kolcami, LODOWA lodowa korona i frędzle, VELIN żagiel na głowie, wąskie sierpowate skrzydła i ogon w kształcie liry. Barwy są w teksturach (dawniej macierz barw niebieszczyła brzuchy).
- Klipy: `fly glide hover flee warn dive land perch rise hitL hitR death lie`. Zapowiedź 0,92 s, nurkowanie 102 j./s i 8 obrażeń pozostały z wersji proceduralnej.
- Spokojne płaszczki siadają na wolnym, równym gruncie (osiem punktów pod ciałem i ogonem), zgodnie ze spadkiem, i zrywają się, gdy bohater jest bliżej niż 54 j. Zabita leży zgodnie ze spadkiem.

- Wrogość widać na skraju skrzydeł, grzebieniu, oczach i znakach, ciało zostaje w barwach gatunku. W zapowiedzi świecący skraj poszerza się i pulsuje.

## Rodzina wężowa: strumieniec (`motion/serpent.js`)

- `sh tools/assets/serpent-build.sh` (`tools/blender/serpent_build.py`): 23 kości, 10 klipów (`swim glide flee rise look down warn dive surface feed`), 4256 trójkątów w LOD 0, 439 KB.
- Jeden na grę, bo strumień pod bohaterem jest jeden. Głowę prowadzi środek nurtu, a kręgosłup dostaje skręt po śladzie głowy, dodany do klipu.
- Bliżej niż 26 j. podnosi się i grozi, bliżej niż 15 j. nurkuje. Nie jest celem ani przeszkodą, nie ma go w zapisie, dlatego nie ma klipów trafienia i śmierci.

## Postój poza kępami

`habitat.js kepa(x,z,r)` liczy wysokie rośliny i kamienie wokół punktu (siatka z narysowanych roślin, las z `forest.js gaszcz`), a `koryto(x,z,r)` strumień. `herd.js` staje tylko tam, gdzie obie liczby są zerowe; gdy w zasięgu 20 j. nie ma luki, zwierzę staje w gąszczu. Wodopój przy stawie bez zmian.

## Koszt kroku 2 (1080p, RTX 5060 Laptop, maszyna zajęta innymi testami; mediana / p95)

| | CPU gry przed → po | GPU przed → po |
|---|---|---|
| `herd_nemea` ×4, NEMEA | 5,4 / 6,9 → 5,6 / 7,0 ms | 6,91 / 7,37 → 7,00 / 7,62 ms |
| `herd_piaskowa` ×4, SARGA | 5,0 / 6,2 → 5,0 / 6,1 ms | 5,68 / 6,16 → 5,70 / 6,18 ms |
| `predator_lodowa` ×4, VELIN | 5,5 / 7,5 → 5,8 / 8,1 ms | 5,99 / 10,51 → 6,60 / 13,46 ms |
| pięć płaszczek ukrytych → widocznych, NEMEA | 6,0 / 8,3 → 6,1 / 8,9 ms | 7,87 / 10,53 → 8,15 / 13,46 ms |
| strumieniec ukryty → widoczny, NEMEA | 5,9 / 7,7 → 5,9 / 7,9 ms | 7,74 / 11,86 → 7,82 / 13,45 ms |

Pierwsza klatka ze stadem 21–27 ms, najdłuższa z następnych 119: 30–38 ms. `predator_zielona` nie był mierzony osobno.

## Odstęp drapieżników

`herd.js`: legowiska z ziarna świata (`o.home`) dostają rozsunięte odpowiedniki `o.den` (przesunięcie do 50 j.), spokojny drapieżnik ustępuje innemu bliżej niż 36 j., a ofiary jednego nie bierze drugi. `foe-mind.js`: drapieżniki czekające na żeton ataku odsuwają się od siebie do 18 j. Żetony, zasięg, HP, obrażenia i czasy bez zmian.

## Rodzina dwunożna i ciężko opancerzona (`motion/trooper.js`)

- `sh tools/assets/trooper-build.sh <zbir|brutal> <katalog roboczy>` (`tools/blender/trooper_build.py`, `trooper_moves.py`): bryła z modeli Meshy, reszta nowa. Własny szkielet (32 i 43 kości), skóra od zera (rogi, skrzydła, ogon i płaszcz mają własne kości), płyty i ostrze dopasowane do bryły, mapy normalnych, szorstkości i świecenia, trzy LOD (9542 / 3808 / 1152 i 13709 / 5473 / 1568 trójkątów), 1,3 i 1,8 MB. Najdłuższe rozciągnięcie krawędzi brutala w biegu: 3,0 → 0,8 j. Płaszcz zbira: 1,24 → 0,75 j. (wagi szwu tkaniny z nogą rozłożone na kilka rzędów).
- Klipy: `idle walk run turn wind strike feint block alert evade evadeR`, po cztery kierunki `hit stag fall`, u zbira także `riseB riseF`. Trafienie klipu `strike` wypada w chwili obrażeń; długość zapowiedzi (0,74 i 1 s), 7 obrażeń, zasięg i 4 HP bez zmian.
- Silnik ten sam co u czworonogów (`creature.js`, `SP.biped`): faza z drogi, stopy trzymane na gruncie, reakcje z `motion/deaths.js`. Litera klipu mówi, dokąd ciało leci.
- Pancerz: płyty brutala wiszą na twardych sprężynach i drgają najmocniej od strony ciosu, ciało ugina się ok. trzy razy słabiej niż u zbira. Przy 60% życia odpada naramiennik od strony ciosu, przy 35% hełm (sam obraz). Płyty mają pulę (`F.cast.spare`, `F.cast.bodies`), po 9,8 s znikają, przy zmianie strefy zbiera je `F.cast.debris(true)`.
- Koszt (1080p, RTX 5060 Laptop, maszyna zajęta; sześciu najeźdźców pokazanych i ukrytych, mediana / p95): CPU 5,2 / 7,0 → 6,0 / 8,0 ms, GPU 6,96 / 7,38 → 7,24 / 7,66 ms; dawne modele w tym samym układzie: CPU 5,7 / 7,0 → 6,2 / 8,0, GPU 6,89 / 7,69 → 7,06 / 7,81 ms. Pierwsza klatka najazdu 38 ms (dawniej 26), najdłuższa z następnych 59: 36 ms (dawniej 38).

### Spokojne stado

Zwierzę, które zostaje w tyle, dogania stado najwyżej kłusem: `klus(o, v)` w `motion/herd.js` ogranicza prędkość do 75% progu galopu, liczonego w długościach ciała (młode i małe osobniki wchodzą w galop przy mniejszej prędkości). Pilnuje tego `walka/stwory`.

## Różnice osobników

Wszystko liczy się z ziarna osobnika (`o.id`, `s`), więc to samo zwierzę wygląda tak samo po każdym powrocie. To tylko obraz: HP, obrażenia, zasięgi, czasy i liczebność tego nie czytają.

- **Czworonogi** (`osobnik()` w `motion/species.js`, `ZNAKI` w `motion/creature.js`): obok wcześniejszych różnic wieku, wielkości, rogów i barwy każde ma łatę w innym miejscu i kolorze, przywódca stada i część drapieżników siwy pysk, drapieżniki blizny. Osobno liczy się postawa i żywość w bezruchu.
- **Najeźdźcy** (`BARWY`): barwa tkanin (pięć chorągwi), obręcze i pas na hełmie malowane farbą, każdy naramiennik osobnej wielkości, ostrze, skrzydła i ogon, zgarbienie i przechył. Żar zostaje w barwie Dominium.
- **Latające** (`OSOBNIK` w `motion/flyer.js`): pięć osobników o innej wielkości, głowie, ogonie, odcieniu, plamkach, wyszczerbieniu skrzydła i udziale szybowania; piąty jest młody i nigdy nie atakuje.
- Temperament to na razie sam ruch w bezruchu i postawa, nie decyzje w walce.
- **Wiek drapieżników** (`wiekDrapieznika()`): podrostek jest mniejszy, z większą głową i uszami i krótką grzywą, stary ma siwiznę, blizny i cięższą grzywę. Ciężki osobnik nigdy nie jest podrostkiem.
- **Temperament** (`charakter()`: śmiałość, ciekawość, lenistwo) rządzi tylko spokojem: jak często zwierzę podnosi głowę, jak długo drapieżnik patrzy z daleka i odpoczywa, jakim krokiem obchodzi teren, jak nosi głowę. `motion/foe-mind.js` go nie czyta: test porównuje walkę dwóch skrajnych temperamentów klatka po klatce.
- **Strumieniec** (`osobnik(key)` w `motion/serpent.js`): ziarno z nazwy świata i strumienia. Wielkość i wiek, głowa, szyja, odcień, cętki, siwizna, ciekawość. Odległości groźby i nurkowania są wspólne.
- Test `walka/osobniki`; kadry `tools/qa/stwory-kadry.cjs --only rzadStado,rzadWrogi,rzadZbiry,rzadBrutale,rzadLat`.

## Wędrówka stada na PIASKOWEJ (`motion/karawana.js`)

- Jedenaście sztuk `herd_piaskowa` idzie rzędem między STUDNIĄ NIEBA a otwartą równiną (468 j., przewodnik, trzy sztuki dorosłe, młode w środku, na końcu dorosłe). Trasę wybiera `wytycz()` z ziarna planety: dziewięć prób, po jednej na klatkę, z karą za stromiznę, masywy, dolinę i zarośla. Strefa zapisuje ją jako kierunki od środka planety, więc nie zależy od drogi bohatera.
- Położenie rzędu to funkcja zegara (`rozklad()`): picie 70 s, marsz 4,3 j./s z postojem 24 s w połowie, wypas 65 s, powrót tą samą trasą. Dalej niż 400 j. od bohatera istnieje tylko ta liczba; bliżej niż 340 j. zwierzęta dochodzą do listy strefy.
- Rząd omija kępy i kamienie (`omin()`) i bohatera stojącego na trasie. Strach jednego (cios, wybuch, bohater bliżej niż 37 j., drapieżnik bliżej niż 20 j.) rozprasza wszystkie; zegar czeka do 40 s, aż wrócą na swoje miejsca. W burzy piaskowej kładą się w rzędzie, nocą zostają przy wodzie albo na wypasie.
- Stan żyje w `b.karawana` tylko do końca sesji, poza zapisem gry. Drapieżniki na karawanę nie polują, tylko ją płoszą.
- Koszt (1080p, RTX 5060 Laptop, maszyna zajęta; 11 zwierząt obok bohatera na przemian obecnych i zdjętych, mediana / p95, dwa pomiary): CPU 6,2 / 10,8 → 6,8 / 11,3 ms i 4,6 / 6,0 → 5,0 / 6,9 ms; GPU 6,44 / 11,32 → 7,02 / 12,41 ms i 8,50 / 12,37 → 8,54 / 12,73 ms; 11 wywołań i 28 tys. trójkątów więcej. Klatka, w której rząd się pojawia: 17 i 20 ms, najdłuższa z następnych 59: 38 i 25 ms (bez wędrówki 46 i 23). Z daleka zegar rzędu kosztuje 0,4 µs na klatkę.
- Test `walka/karawana`; kadry `--swiat PIASKOWA --only karM,karC,karSr,karL,karP,karP2,karW,karS,karO,karG,karR,karPost`.

## Bossowie i strażnicy (`motion/boss-body.js`)

| Kto | Sylwetka | Ruch | Zapowiedź ataku | Trafienie z kierunku | Koniec |
|---|---|---|---|---|---|
| dzika bestia (`free.js`) | wąż z grzywą, czytelny z daleka | 4 klipy i fala po kręgosłupie | klip Rage, puls żaru, ryk, 1,25 s | **nowe**: ugina się w trafionej kości | **nowe**: wiotczeje od ogona, rozpad w 4,2 s |
| Władca Otchłani (`summonBoss`) | ta sama, większa i czerwona | jak wyżej | 1,6 s | jak wyżej | jak wyżej |
| Lewiatan (`abyss.js`) | ten sam model, łuski i płyty | ciało po torze głowy | 0,75–1,6 s zależnie od ataku, znak na torze | **poprawione**: fala rusza z trafionego stawu w obie strony (dawniej zawsze od karku) | własna scena, bez zmian |
| Apep (`game.js`) | rzeźbiona głowa, **nowe**: łuskowe ciało z brzuchem, grzbietem, złotą obręczą co trzeci segment i ogonem | łańcuch za głową | żar biegnący po ciele, kaptur, 1,1 s | **nowe**: odrzut i obrót głowy, trafiony segment pęka | **nowe**: ciało pęka od ogona, głowa gaśnie i pęka po 1,75 s (dawniej znikała od razu) |
| Fenrir (`game.js`) | głowa w masce, **nowe**: futrzany kark, barki i łapy wyrywające się z lodu, żelazne okucia, łańcuchy z ogniw | unosi się, śledzi bohatera | żar, uszy, paszcza, 1 s; pierścień 1,1 s | **nowe**: odrzut i obrót głowy | **nowe**: łeb opada na stronę ciosu, pęka w lód po 1,9 s (dawniej znikał od razu) |
| strażnicy gwiazdozbiorów (9, `guardian.js`) | każdy inny | postawa, oddech, wzrok, gesty, obrót krokami | nie walczą | nie walczą | nie walczą |

- Strażnicy są postaciami do rozmowy: kod nie daje im HP, ataków ani śmierci, więc tych kolumn nie ma czego uzupełniać.
- Bestia rusza ciałem także w wytrąceniu; dawniej zastygała. Ugięcie słabnie w szarży, żeby głowa została na torze ataku i kapsułach kontaktu.
- Śmierć Apepa i Fenrira mieści się przed wybuchem planety (odliczanie 2,6 s bez zmian). Pocisk trafiający martwego Apepa dalej ginie na głowie, ale nie odejmuje HP i nie gra fanfary wygranej drugi raz. Nagród, zabić ani zapisu to nie zmienia.
- Test `walka/bossy`; kadry `node tools/qa/bossy-kadry.cjs <url> <katalog> <przedrostek> [--only fenrir,apep,bestia,lewiatan]`.

### Ciała Apepa i Fenrira (`motion/boss-forms.js`, `tools/assets/bossy`)

- Sam obraz: położenia, promienie trafień (głowa Apepa 56, segmenty 26→7, Fenrir 64, z osłoną 108), HP i ataki liczy dalej `game.js`.
- Apep: brzeg segmentu to punkt w połowie drogi między sąsiadami, więc styki nie mają szczelin (zmierzone do zgięcia 0,43 rad na segment). Szerokość łusek = kula trafień (do 4%); obręcze i kolce wystają poza nią. Obok zniszczonego segmentu widać żarzący się przekrój. 3 rysowania instancji.
- Fenrir: siatka na sześciu kościach szyi prowadzonych krzywą od barków do głowy, więc kark nadąża za głową w każdą stronę. Łańcuchy biegną od okuć do żywych pieczęci i znikają razem z nimi. Tułów, szyja i lód NIE są przeszkodą ani celem: pocisk przez nie przelatuje, liczy się tylko głowa.
- Kampania nie ma `warmup.js`, dlatego `rozgrzej()` przygotowuje tekstury, programy i siatki przed walką.
- **Klatka przebudzenia**: 100–129 ms z wcześniejszego pomiaru to był błąd pomiaru, nie gry. Kamera stała podczas rozgrzewki we wnętrzu planety i skakała do bossa w mierzonej klatce, więc po raz pierwszy rysował się w niej także bohater (dwa programy po 59 ms). W kamerze gry klatka trwa 4–8 ms na RTX 5060 i nie buduje niczego nowego. `rozgrzej()` przygotowuje teraz także błysk, pieczęć, strzał i smugę pierścienia: ich programy powstawały dotąd przy pierwszym użyciu. Test `walka/przebudzenie`.
- Budowa: `sh tools/assets/bossy/budowa.sh [apep,fenrir]`. Test `walka/bossy-ciala`. Kadry: `bossy-kadry.cjs … --only apepCialo,fenrirCialo`.
- Bez pliku GLB wracają dawne bryły i walce.

Braki, których nie ruszano: ogon Apepa miejscami idzie pod powierzchnią planety (dawny tor); martwa głowa nie jest przeszkodą dla bohatera; po śmierci Apepa w miejscu jego głowy zostaje niewidoczny punkt zatrzymujący pociski (stary błąd, do decyzji razem z logiką kampanii).

### Wij próżni: dzika bestia (`motion/wij.js`, `tools/assets/bestia`)

Dzikie bestie przy czarnych dziurach (`F.beasts`) są osobnym gatunkiem. Lewiatan i Władca Otchłani zostają przy swoim modelu.

- Sylwetka: zachodzące płyty z kilem i kolcami, 18 par odnóży, tarcza głowy z rogami, oczy złożone, żuwaczki, chwytaki, czułki, widły na końcu ogona. Mapa żaru: szpary między płytami, stawy i oczy tlą się w krążeniu, a świecą w zapowiedzi.
- Ruch: w krążeniu fala odnóży i falowanie góra-dół, w zapowiedzi rozstawione odnóża i chwytaki, w szarży ciało zwija się w sprężynę, a odnóża składają się ku tyłowi.
- Walka bez zmian: kości `Spine00..25` są w spoczynku identyczne z Lewiatanem (różnica macierzy poniżej 1e-6), więc `motion/abyss-hit.js` działa bez zmian. Szerokość pancerza = promień kapsuły; poza kapsuły wychodzą rogi, kolce, odnóża i czułki.
- Osobniki: `osobnik(be, nr)` zmienia barwę pancerza i żaru, odnóża, czułki; stary wij ma ubytki.
- `ugiecie()` w `motion/boss-body.js` wybiera kość leżącą na linii ciosu, a nie najbliższą punktowi na powierzchni: przy grubym, wygiętym ciele punkt na skórze bywał bliżej sąsiednich stawów.
- 30,6 tys. trójkątów, 1,8 MB. Budowa: `bash tools/assets/bestia/budowa.sh`. Test `walka/wij`. Bez pliku GLB wraca dawny model.

### Nowy gatunek

1. Skopiuj najbliższy `tools/blender/species/*.py`, zmień stawy i mięśnie, oglądaj szkice: `node tools/qa/stwor-arkusz.cjs`.
2. `sh tools/assets/creature-build.sh <gatunek>`; sprawdź wynik `creature_check.py` na końcu.
3. Wpis w `SPECIES` (długość kroku `L` równa `CYCLE` z opisu) i w `ROSTER`.
4. Kadry z gry: `node tools/qa/stwory-kadry.cjs <url> <katalog> <przedrostek> --swiat <ŚWIAT>`; test: `walka/stwory` (gatunek sam wchodzi na listę, świat dopisz w `WORLD`).
