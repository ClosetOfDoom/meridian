# Audyt renderowania MERIDIAN

Stan: gałąź `gf-gfx` na bazie `b732cc5`, three r160, 27.12.2026. Kod czytany wprost, liczby z laboratorium `?gfxlab=1` (`motion/gfx-lab.js`) na RTX 5060 Laptop, ANGLE/D3D11, 1920×1080, preset Wysoka.

**Pomiary są orientacyjne.** W tym czasie na tej samej maszynie pracowały inne procesy, więc czasy klatki, CPU i p95 są zawyżone. Koszty przebiegów to mediany z zamrożonej klatki, a koszty efektów to pary włączony/wyłączony na przemian (dolny kwartyl, 56 klatek na stronę). Różnic poniżej ok. 0,5 ms nie da się tu odróżnić od szumu.

## 1. Najważniejsze ustalenia

1. **LODOWA i PIASKOWA nie mają cieni, AO, mgły ani smug światła.** `motion/daylight.js` włącza się tylko dla planet eko (NEMEA, SARGA, VELIN) i ZIELONEJ (`motion/frontier.js:254`). To największa różnica w jakości między światami; bohater i drzewa wyglądają tam jak naklejone.
2. **LODOWA się przepala.** Drzewa i trawa to `MeshBasicMaterial`, czyli materiał bez światła: na planetach eko oświetla je dopiero daylight, a na LODOWEJ nic. Białe świerki rysują się więc z pełną jasnością, przekraczają próg poświaty .82 i zlewają się w białą plamę.
3. **Tekstury PBR z modeli są wyrzucane.** Wszystkie `p_*.glb` mają normalne i szorstkość, ale `mk()` (`free.js:1811`) i `toon()` (`motion/cast.js:40`) robią z nich `MeshToonMaterial` z samą barwą. Postacie i rekwizyty nie reagują na kąt światła poza 4 stopniami rampy.
4. **Światło otoczenia jest jedno dla całej gry**: PMREM z `RoomEnvironment`, czyli pokój, a nie niebo (`game.js:56`). `scene.environmentIntensity=.55` **nic nie robi**: ta właściwość powstała po r160 (w pliku three r160 nie występuje ani razu). Zadziała dopiero `envMapIntensity` na materiałach.
5. **Nie ma żadnego wygładzania krawędzi**: `antialias:false`, brak MSAA na celach composera, brak FXAA. Przy cienkiej trawie i kropkowanym zanikaniu liści to najbardziej widoczna wada techniczna. MSAA 4× działa na obecnym łańcuchu; koszt zmierzony ok. +0,5 do +2 ms GPU (przełącznik `msaa` w laboratorium).
6. **W 1080p ogranicza CPU, nie karta.** GPU potrzebuje 4–8 ms na klatkę, CPU 6–10 ms nawet przy zamrożonym świecie. Nowe efekty pełnoekranowe są tanie, nowe obiekty i wywołania rysowania drogie.
7. **Cienie to najdroższy pojedynczy efekt**: 2,9–3,7 ms GPU i ok. 2 ms CPU (drugi obieg geometrii).

## 2. Potok

| Element | Stan | Miejsce |
|---|---|---|
| Renderer | WebGL2, bez AA, `high-performance`, gęstość pikseli do 1,5 | `game.js:50-53` |
| Barwa | wejście sRGB → liniowo → HalfFloat → tone mapping i sRGB w `OutputPass`; poprawne | `game.js:442-444` |
| Tone mapping, ekspozycja | ACES, 1,05 na stałe; bez adaptacji. ACES odbarwia jasne zielenie i biele | `game.js:54` |
| Światło bezpośrednie | słońce 3,2, ciepłe dopełnienie .6; na planetach przestawiane przez daylight | `game.js:59-61`, `daylight.js` |
| Światło pośrednie | półkula .9; druga półkula zależna od dnia | `game.js:60`, `frontier.js` |
| Mapa środowiska | statyczny pokój; widzą ją tylko materiały Standard | `game.js:56` |
| Cienie | jedna mapa 1536² na ±191 j. wokół bohatera, 9 próbek; bez kaskad. Nakładane na gotowy obraz | `daylight.js` |
| AO | 12 próbek spiralą z głębi; przyciemnia też światło bezpośrednie, więc brudzi miejsca nasłonecznione | `daylight.js` |
| Mgła, smugi | 16 kroków w połowie rozdzielczości, składanie dwustronne | `daylight.js` |
| Postprocess | scena → bloom → soczewka → tone mapping → obraz komiksowy | `game.js:442-472` |
| Kompilacja shaderów | w tle z bramką i dogrzewaniem; rozwiązane dobrze, nie ruszać | `motion/warmup.js` |
| Przezroczystość | addytywne cząstki i powłoki bez zapisu głębi, kolejność ręcznie przez `renderOrder` | — |
| Zanikanie, LOD | kropkowanie w shaderze; bez AA widać siatkę punktów | `motion/sight.js:114-130` |
| Głębia | 24 bity, bliska 1, daleka 350 000, bez skali logarytmicznej. Krok ok. 0,06 j. w 1000 j. i ok. 6 j. w 10 000 j. | `game.js:57` |
| Filtrowanie | mipmapy tak; anizotropia tylko w kilku modułach (8 z ok. 65 tekstur), reszta 1, stąd rozmyte drogi i grunt pod ostrym kątem | `cosmos.js`, `sanctuary-kit.js:6`, `structure.js:54` |

**Materiały** (wystąpienia w kodzie): Basic 91, Shader 90, Standard 27, Toon 14, Sprite 14, Points 12, Line 12, Lambert 2. Toon to styl postaci, rekwizytów i gruntu planet fabularnych. Basic to rośliny (światło dokłada daylight) i efekty, Shader to niebo, woda, grunt eko i powłoki. Standard mają bohater, sanktuaria i część statków.

**Rozdzielczość:** większość modeli 1024², rekwizyty 512². Ok. 58–67 tekstur w scenie, 234–275 MB z mipmapami (szacunek z wymiarów), sterta JS 215–257 MB.

## 3. Pomiary scen

| Scena | GPU med / p95 | CPU med | Rysowania | Trójkąty | Scena | Mapa cieni | Światło+AO+mgła | Bloom |
|---|---|---|---|---|---|---|---|---|
| NEMEA, dżungla | 8,7 / 17,6 | 16,7 | 599 | 7,7 mln | 4,7 | 1,2 | 0,35 | 0,14 |
| LODOWA | 6,0 / 8,8 | 13,0 | 518 | 5,9 mln | 4,4 | — | — | 0,14 |
| PIASKOWA | 4,7 / 9,7 | 16,1 | 231 | 3,6 mln | 2,7 | — | — | 0,14 |
| Osada (NEMEA) | 10,8 / 28,9 | 30,1 | 343 | 5,6 mln | 4,4 | 1,6 | 0,34 | 0,14 |
| Orbita / kosmos | 6,0 / 14,3 | 20,2 | 473 | 5,4 mln | 3,6 | — | — | 0,15 |
| Lewiatan, faza II | 7,3 / 18,3 | 19,5 | 333 | 3,3 mln | 3,2 | — | — | 0,14 |

Czasy w ms. Smugi światła 0,04–0,08, tone mapping 0,05, soczewka 0,05, obraz komiksowy 0,14.

- **Wąskie gardło CPU:** obiegi sceny (ok. 3 tys. obiektów), oznaczanie rzucających cień, macierze kości, dzielenie roślin na poziomy szczegółu.
- **Wąskie gardło GPU:** przebieg sceny, czyli geometria roślin i nadrysowanie liści. Nadrysowania nie mierzono osobno.
- **Trójkąty:** 5,4 mln w kosmosie to dużo jak na ten kadr. Kandydat: siatki kul planet (448×280) i statki bez LOD.
- **Naprawione przy okazji:** soczewka czarnych dziur rysowała pełny ekran w każdej klatce, także bez dziury w kadrze. Teraz jest pomijana (`free.js`, `F.hud`).

## 4. Dwanaście technik

Koszty „plan” to szacunki, nie pomiary.

| # | Technika | Klasa | Co daje dziś |
|---|---|---|---|
| 01 | Szum terenu | PARTIAL | fbm, grzbiety i tarasy na eko; na planetach fabularnych fbm + grzbiety. Brak zniekształcenia dziedziny i erozji |
| 02 | Mapy normalnych | REQUIRES REWORK | dane są, materiały je wyrzucają; działają na bohaterze, głowach bossów, w sanktuariach i na gruncie eko do 900 j. |
| 03 | Szorstkość | REQUIRES REWORK | jak wyżej |
| 04 | AO | PARTIAL | dobre na eko i ZIELONEJ, brak gdzie indziej; przyciemnia słońce |
| 05 | HDRI / IBL | PLACEHOLDER | pokój zamiast nieba, bez pory dnia i kierunku „góry” |
| 06 | Miękkie cienie | PARTIAL | miękkość stała, jedna mapa, brak na LODOWEJ i PIASKOWEJ |
| 07 | Odbicia płaskie | PLACEHOLDER → wdrożone jako odbicie z obrazu | przed: Fresnel z kolorem nieba (`sea.js`); po (`water-mirror.js`): brzegi, drzewa i niebo z kadru odbijają się w wodzie bez drugiego obiegu sceny. Tego, co jest poza kadrem, woda nie pokazuje |
| 08 | Przeświecanie (SSS) | MISSING | brak liści pod słońce, śniegu, lodu, skóry |
| 09 | Cząstki biomów | PARTIAL | pyłki, kurz, śnieg, mgiełka NEMEI; `motes.js` działa tylko tam, gdzie daylight |
| 10 | Światło wolumetryczne | PRODUCTION READY | na eko i ZIELONEJ; brak na LODOWEJ i PIASKOWEJ |
| 11 | Rozmycie ruchu | PLACEHOLDER → wdrożone (`motion/grade.js`) | przed: tylko promieniste smugi pędu w locie; po: rozdz. 4a |
| 12 | Gradacja barw | MISSING → wdrożone (`motion/grade.js`) | przed: jeden obraz dla wszystkich światów, tylko raster i winieta; po: rozdz. 4a |

### Plan

| # | Gdzie i jak | Koszt (szacunek) | Ryzyko |
|---|---|---|---|
| 01 | Barwa i mikrorzeźba w shaderach gruntu (`frontier.js:76`, `free.js:128`): zniekształcenie dziedziny, żleby ze spadku, tri-planar z `mineral.js`, makro i mikro. **Nie ruszać `tH` i `elevation`**: od nich zależą kolizje, osady i zapis | 0,3–0,6 ms GPU | niskie w shaderze, wysokie przy zmianie wysokości |
| 02 | Rampa toon z normalnymi: `MeshToonMaterial` obsługuje `normalMap`, więc wystarczy przekazać mapy w `free.js:1811` i `cast.js:40`. Rośliny są bez światła, więc mapa normalnych zadziała na nich dopiero po przejściu na materiał oświetlany albo po zapisaniu normalnej dla daylight; kora i liście: wspólny atlas. Reszta: wypał w Blenderze | 0,2–0,5 ms GPU, do ok. 100 MB | średnie: szum na rampie, pamięć |
| 03 | Toon nie ma szorstkości: dodać odblask w `onBeforeCompile` z mapy MR; metal i lód jako Standard | 0,1–0,3 ms GPU | średnie: spójność stylu |
| 04 | Włączyć daylight na LODOWEJ i PIASKOWEJ przez `dayView`; AO mnożyć tylko przez światło pośrednie | ok. 0,4 ms GPU | niskie |
| 05 | PMREM z nieba danej planety, odświeżany przy zmianie pory dnia lub świata; siła przez `envMapIntensity` | skok przy odświeżeniu, ok. 0 w klatce | średnie: zacięcie przy PMREM, rozłożyć na klatki |
| 06 | Półcień zależny od odległości (szukanie zasłony i filtr), obrócony dysk próbek; druga, daleka kaskada odświeżana rzadko | 0,3–0,8 ms GPU, z kaskadą +1 ms CPU | średnie: CPU |
| 07 | Osobny render w połowie rozdzielczości tylko dla `seaPatch`, gdy woda jest w kadrze; lista obiektów ograniczona do bliskich | 1–2 ms GPU, 1–2 ms CPU | wysokie: CPU jest wąskim gardłem; tylko Ultra |
| 08 | Człon światła od tyłu w materiałach liści (`sight.js`), śniegu i lodu; skóra najprościej, cieplejszą rampą | poniżej 0,2 ms GPU | niskie |
| 09 | Rozszerzyć `motes.js` na LODOWĄ i PIASKOWĄ, dobrać wiatr | ok. 0,1 ms GPU | niskie |
| 10 | Jak 04; gęstość małą dla LODOWEJ, bo kadr już jest mleczny | poniżej 0,1 ms GPU | „mleczny ekran” |
| 11 | Wektory kamery z głębi w ostatnim przebiegu, maska bohatera (`motion/grade.js`) | zmierzone +0,03 ms GPU | czytelność w walce |
| 12 | Krzywa i barwy na świat w ostatnim przebiegu (`motion/grade.js`) | zmierzone +0,03 ms GPU | przebarwienie UI nie grozi, HUD jest w HTML |

**Kolejność o najlepszym stosunku efektu do kosztu:** daylight na LODOWEJ i PIASKOWEJ (04, 06, 10) (daylight ściemni też białe drzewa) → MSAA → normalne w materiałach toon (02) → IBL z nieba (05) → przeświecanie liści (08). Odbicia płaskie na końcu.

## 4a. Wdrożone: gradacja (12) i rozmycie ruchu (11)

Oba siedzą w istniejącym ostatnim przebiegu, bez nowej kopii ekranu. Czas samego przebiegu (NEMEA, bieg z obrotem, 1920×1080, mediana, 6 powtórzeń): 0,245 ms bez obu, 0,273 z gradacją, 0,272 z rozmyciem, 0,299 z oboma. Pomiar całej klatki ginie w szumie (±0,5 ms, karta dzielona).

- **Gradacja:** krzywa S na jasności, nasycanie barw przygaszonych, osobna barwa cieni i świateł dla każdego świata (`LOOKS`). Jasności powyżej 0,8 wracają do oryginału, cień nie schodzi poniżej 62% wartości wejściowej, bohater dostaje efekt o 45% słabszy. Planeta ↔ kosmos: płynnie między wysokością 0,05 a 0,45 promienia.
- **Rozmycie:** droga piksela z głębi i kamery poprzedniej klatki, 9 próbek, smuga do 5% wysokości ekranu, stała w czasie (30, 60 i 120 kl./s). Bohater poza rozmyciem (elipsa + głębia). Zero po przeniesieniu, przy zmianie kąta widzenia i nagłym zwrocie (wygasa między 4 a 9 rad/s) oraz przy smugach dopalacza. Obiekty nie mają własnych wektorów: biegnący wróg rozmywa się tylko od ruchu kamery.
- **Ustawienia:** suwak „Rozmycie ruchu”: Niska 0, Średnia 0,35, Wysoka 0,5, Ultra 0,6, mnożony przez „Efekty ruchu”. Gradacja działa na każdym presecie. Obraz sprzed zmian: tryb „przed” (F4) w laboratorium albo wyłączone `grade` i `mblur`.
- **Czego gradacja nie naprawia:** ciemnoczerwonego gruntu PIASKOWEJ (barwa bazowa i brak daylight) ani prześwietlonych białych drzew LODOWEJ i piasku SARGI (bloom, mgła).

## 5. Modele a wypał map

| Grupa | Normalne | Szorstkość | UV do wypału |
|---|---|---|---|
| `meridian_hero`, `leviathan`, `apep_head`, `fenrir_head`, `p_*.glb` | są | są | nie trzeba |
| `sol_invictus` | są | są | UV odbite lustrzanie (nakładanie 98%) |
| `b_*`, strażnicy | brak | tylko orion | tak, 0% nakładania |
| Statki `cosmos` | brak | freighter, miner, satellite | tak, poza freighter (240%), satellite (44%) i miner (31%) nakładania |
| Zwierzęta, moby, NPC z Meshy | brak | brak | tak; warianty `body1/2` mają 23–88% nakładania |
| `tree_ice`, `tree_jungle`, `tree_broad` | brak | brak | tak |
| `tree_ancient`, `canopy`, `desert` | brak | brak | nie: UV atlasu nakładają się celowo, potrzebny atlas normalnych |
| Sanktuaria | są (kafelkowane) | częściowo | nie |
| `stellar_bow` | brak | brak | nie ma UV |

## 6. Laboratorium

`?gfxlab=1`, klawisze: F2 panel, F4 przed/po, F7 podział ekranu, F9 zamrożony świat, F10 zamrożona kamera, F6 nagranie powtórki, Insert zrzut, Pause ukrycie wszystkiego. Nowy efekt rejestruje się jedną linią, niezależnie od kolejności wczytania:

```js
(window.__LABQ??=[]).push({id:'pbr',l:'Normalne i szorstkość',group:'Nowe techniki',min:0,max:1,get:()=>k,set:v=>{k=v}});
```

„Przed” oznacza `base`: dla nowych technik wyłączone, dla istniejących dzisiejsza Wysoka. `heavy:true` wyłącza z porównania efekty, które przebudowują zasoby. Składniki daylight mają siłę w `G.gfx.light` (`ao`, `shadows`, `rays`, `fog`). Powtórka zgadza się z nagraniem co do pozycji bohatera (rozjazd 0 w teście `test/gfx/lab.cjs`); kamera odtwarza nagrany tor.
