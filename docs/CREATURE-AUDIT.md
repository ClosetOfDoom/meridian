# Audyt stworzeń i drapieżnik Nemei (27.12.2026)

Liczby: `tools/assets/asset-inspect.mjs` i `tools/blender/inspect_skinning.py`. Oceny sylwetki i materiału: z arkuszy `tools/assets/contact-sheet.cjs` (przód, bok, tył 3/4) i kadrów z gry. „Nie zmierzono” oznacza, że raport skóry nie czyta danego formatu (siatki kwantyzowane meshopt).

## Stan przed zmianą

| stworzenie | siatka (trójkąty) | szkielet, klipy | deformacja | stopy | sylwetka | materiały | LOD | ocena |
|---|---|---|---|---|---|---|---|---|
| **drapieżnik** (modele `mob_raider`, `mob_brute`) | 9 000 / 10 000 | 24 kości, `walk` i `run` | rozciągnięcie krawędzi w biegu 26,6 / 64,6 cm, 1059 wierzchołków brutala trzymanych przez obie nogi | faza z drogi; bez dopasowania do gruntu | człowiek w szacie i rogaty wojownik: nie czytają się jako zwierzę | kolor | brak | **najsłabszy: ciało nie pasuje do roli** |
| najeźdźcy (te same modele w rajdach) | jw. | jw. | jw.; brutal ma najgorszą skórę w grze | jw. | do roli najeźdźcy pasują | kolor | brak | słaba skóra brutala |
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
| plik | `assets/meshy/mob_raider.glb`, `mob_brute.glb` (785 i 964 KB; zostają dla najazdów i innych planet) | `assets/forge/predator_nemea/predator_nemea.glb` (1197 KB) |
| trójkąty LOD 0 / 1 / 2 | 9 000–10 000 zawsze | 17 746 / 5 194 / 1 560 (progi 46 i 120 j. od kamery) |
| kości | 24 | 41 (ogon 6, szczęka, szyja 2, łopatki, po dwa promienie palców, uszy, grzywa 2) |
| klipy | 2 + gesty człowieka | 30 |
| mapy 1024 | kolor | kolor, normalne, szorstkość, świecenie (wypalone z siatki 0,9 mln trójkątów) |
| stopy | bez gruntu | grunt i nachylenie pod każdą stopą, stopa podporowa przytrzymana |

Skóra w skrajnych klatkach wszystkich 30 klipów (`tools/blender/predator_check.py`): objętość ciała nie spada poniżej 90,9% spoczynkowej (`stagger`), średnia odległość skóry od osi stawu względem spoczynku w najgorszej pozie: bark 0,67 (`staggerR`, chwila podporu pod tułowiem), łokieć 0,78, biodro 0,83, kolano 0,87, pięta 0,90.

### Skąd się bierze

1. `tools/blender/predator_shape.py`: anatomia jako pole odległości (mięśnie i kości), siatka klatkowa z pętlami wokół stawów, wagi z budowy pętli.
2. `predator_parts.py`: ostrza, palce, pazury, zęby, uszy, oczy dla trzech LOD.
3. `predator_paint.py`: kolor, szorstkość i świecenie liczone na teksel z wypalonych map położenia, normalnych i AO.
4. `predator_moves.py`: klipy z kluczy i analitycznej kinematyki odwrotnej.
5. `predator_build.py` składa całość; `sh tools/assets/predator-build.sh` buduje GLB od zera (ok. 6 minut). Źródłowy `.blend` leży w `%LOCALAPPDATA%\meridian-forge3\predator_nemea.blend`.

### W grze (`motion/predator.js`)

- Wybór modelu: `castKind` w `motion/habitat.js` (dziki wróg na planecie z dżunglą, `eco 1`). Najazdy i pozostałe planety zostają przy dotychczasowych modelach. Bez pliku GLB gra wraca do nich sama.
- `motion/foe-mind.js` bez zmian. Klip zapowiedzi trwa 0,68 s, skok 0,27 s i kończy się w klatce obrażeń; skok ma trzy zakończenia na zmianę (ugryzienie, pazur prawy, pazur lewy).
- Reakcje: `o.rx` z `motion/deaths.js` (nowy obiekt = nowa reakcja) albo wprost `F.cast.react(o.rig, {kind,fx,sx,amp,dur,hold,up,twist,side})`. Ciało samo prowadzi czas `o.rx.t`, zużywa `hold` (zastyga razem z klingą) i kasuje `o.rx` po `dur`. `kind` 0 bark, 1 głowa, 2 zgięcie, 3 utrata równowagi, 4 powalenie. `fx` + to pchnięcie do przodu względem ciała, `sx` + w lewo zwierzęcia. Rodzaje 0–2 grają pełny klip `hitL`/`hitR`/`hitF` z właściwej strony i warstwę zależną od rodzaju, siły i ruchu ostrza; 3 to `stagger`; 4 to upadek, chwila na boku i zebranie się w czasie `dur`. Wytrącenie bez `o.rx` korzysta z `o.stun` i kierunku odrzutu.
- Kurs ciała i spojrzenie dochodzą do celu z tłumieniem krytycznym (ok. 0,1 s), więc nagła zmiana `yaw` w decyzjach nie szarpie głową.
- Osobniki: pięć odcieni futra i świecenia, skala 0,93–1,02, ciężki 1,1.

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
