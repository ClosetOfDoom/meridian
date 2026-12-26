# Postacie niezależne – inwentarz i stan animacji

Trójkąty, kości i klipy odczytane z plików GLB; zachowanie zmierzone testami `test/pantheon/straznicy-ruch.cjs` i `test/osada/ruch.cjs`.
Wszystkie modele pochodzą z Meshy; szkielety strażników powstały w Blenderze (`tools/blender/rig_guardian.py`), szkielety ludzi i mobów w Meshy.

## Strażnicy konstelacji

Źródła zachowane: `assets/living/b_<id>.glb` (Orion: `assets/forge/b_orion/b_orion.blend`). W grze: `assets/forge/guardians/<id>.glb`, 30 000 trójkątów, bez klipów.
Stare szkielety miały 3–7 kości, żadnych nóg i trzy klipy (Rest, Greet, Speak), więc obrót był obrotem całej bryły, a „oddech” kołysaniem.
Nowy ruch liczy `motion/guardian.js` na kościach (bez miksera); charakter każdej postaci opisuje `motion/guardian-cast.js`.

| Strażnik | Kości było → jest | KB było → jest | Obrót krokami | Charakter ruchu | Znane wady |
|---|---|---|---|---|---|
| Orion | 7 → 28 | 787 → 795 | tak | spokojny wojownik, ciężkie kroki, gest prawą ręką | ręka z tarczą ograniczona do ok. 10° (tarcza i peleryna to jedna siatka z ramieniem) |
| Polaris | 5 → 21 | 1772 → 534 | tak | miś, krótkie szybkie kroki, latarnia w łapie | łapy zrośnięte z latarnią: małe zakresy |
| Crux | 4 → 21 | 1920 → 666 | tak, wolno | szata sunie, dłoń trzyma laskę (IK) | nogi pod szatą, krok widać słabo |
| Cygnus | 7 → 23 | 1990 → 705 | tak | długa szyja, poprawianie skrzydeł | – |
| Leo | 3 → 23 | 1876 → 637 | tak, cztery łapy | grzebie łapą, ogon | – |
| Rider | 4 → 36 | 1988 → 770 | tak, koń i jeździec osobno | koń przestępuje, jeździec gestykuluje | gesty prawej ręki ×0,62 (ręka zrośnięta z torbą i udem) |
| Ursa | 4 → 11 | 2203 → 820 | nie, siedzi | ciężki tułów, łapy | tron i postać to jedna siatka |
| Cassio | 5 → 13 | 2026 → 765 | nie, siedzi | wyniosła, ruch głowy i dłoni | jak wyżej |
| Lyra | 4 → 13 | 1792 → 572 | nie, siedzi | gra na lirze, kołysze głową | jak wyżej |

Siedzący strażnicy mogliby wstać dopiero po rozdzieleniu postaci od tronu (nowy model). Do rozmów nie jest to potrzebne.

## Ludzie i moby

Wspólny sterownik: `motion/cast.js` (pula klonów, jeden mikser na widoczną postać), decyzje w `motion/habitat.js`, `settlement.js`, `herd.js`.

| Model | Trójkąty | Kości | Klipy | KB | Stan |
|---|---|---|---|---|---|
| npc_nemea | 9000 / 10432 / 10046 (trzy sylwetki) | 24 | walk, run | 1017 | poprawiony ruch |
| npc_sarga | 9000 / 9582 / 9580 | 24 | walk, run | 857 | poprawiony ruch |
| npc_velin | 9000 / 9764 / 10096 | 24 | walk, run | 916 | poprawiony ruch |
| npc_guard | 10000 | 24 | walk, run | 959 | poprawiony ruch |
| mob_raider | 9000 | 24 | walk, run | 786 | zamach, cios pazurami, powrót |
| mob_brute | 10000 | 24 | walk, run | 964 | zamach oburącz, uderzenie z góry |

Co było źle: tempo klipu nie zgadzało się z drogą (chód o 12–22% za szybki, bieg o ok. 40%), postój był zamrożoną pierwszą klatką chodu z lewą stopą 0,3 j. nad ziemią, wszystkie postacie ruszały z tej samej fazy, obrót w miejscu ślizgał się, a atak był tylko pochyleniem bryły o 10°.
Co jest: faza kroku liczona z drogi, wspólna dla chodu i biegu; poza stojąca z obiema podeszwami na ziemi; oddech, przenoszenie ciężaru, spojrzenia; drobne kroki przy obrocie; pochylenie w przyspieszenie i zakręt; własna faza i tempo każdej postaci.

Wady znane: dłonie bez palców; stopy nie dopasowują się do nierówności terenu. Strażnik osady stoi nieruchomo, gdy bohater jest dalej niż 26 j. (tego wymaga `test/meshy/obsada.cjs`), a ożywa, gdy bohater podejdzie.

## Zwierzęta

| Model | Trójkąty | Kości | Klipy | KB | Stan |
|---|---|---|---|---|---|
| animal_herd (dorosły, młode, przewodnik) | 7000 / 7000 / 10275 | 25 | idle, walk, run | 612 | poprawiony ruch |
| animal_grazer (rezerwa) | 7000 | 25 | idle, walk, run | 334 | bez zmian |
| płaszczka (`motion/aerie.js`) | proceduralna | – | – | – | bez zmian: machanie, szybowanie, przechył |

Dodane: leżenie z podwiniętymi nogami w nocy (dawniej stały z opuszczoną szyją), głębsze skubanie z przerwami na rozejrzenie się, czujność przed ucieczką, zrywanie się jedno po drugim, pochylenie na stoku, machnięcia ogonem.
Wada znana: szyja modelu jest za krótka, by pysk dotknął ziemi; głowa schodzi do wysokości trawy.

## Potwory

| Model | Trójkąty | Kości | Klipy | KB | Stan |
|---|---|---|---|---|---|
| apep_head | 30000 | 6 | Rest, Threat, Bite | 2727 | bez zmian |
| fenrir_head | 30000 | 5 | Rest, Threat, Bite | 4282 | bez zmian |
| leviathan | 30000 | 26 | Idle, Lunge, Rage, Swim | 3328 | sprawdzony, bez zmian |

Lewiatan (`motion/pantheon-serpent.js`): fala krzywizny dochodzi do kolejnych stawów z opóźnieniem 0,30 / 0,57 / 0,87 / 1,13 s od karku ku ogonowi, długości odcinków zmieniają się o mniej niż 0,00005%, kapsuły trafień leżą na tych samych kościach co siatka. 51–61% wierzchołków jest wewnątrz kapsuł, a 95% najdalej 0,11–0,14 długości ciała poza nimi (kolce i wąsy).
