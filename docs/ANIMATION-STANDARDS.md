# Standardy animacji bohatera (KINETIC)

Krótki zbiór zasad dla każdego, kto dotyka animacji Meridiana. Liczby pochodzą z kodu i testów w `test/kinetic/`.

## Szkielet i osie
- Szkielet Mixamo, kości z prefiksem `mixamorig` (w kodzie porównujemy nazwy bez prefiksu: `Hips`, `Spine`, `Spine1`, `Spine2`, `LeftUpLeg`, `LeftLeg`, `LeftFoot`, `LeftToeBase`, …).
- Model: lokalne **+Z = przód**, **+Y = góra**, **+X = LEWA strona postaci** (od tyłu: lewa strona ekranu). `G.right` (= `(1,0,0)·H.q`) też wskazuje lewą stronę gracza.
- Skala: `hscale = 4.6` jednostki gry na metr modelu. `H.pos` (punkt kolizji) leży 1,1 j. nad terenem.
- Na planecie: orientacja `heroRoot` pochodzi z kamery (`F.hd`) i radialnej góry. Kierunek twarzy względem niej to `heroModel.rotation.y = F.myaw`. Kolejność Eulera modelu to `'YXZ'`: najpierw yaw, potem pochylenie `x` (dodatnie = do przodu), na końcu przechył `z`.
- `assets/meridian_atk.glb` rozpoznaje `motion/skin.js` po odcisku siatki (21 223 wierzchołki, FNV-1a pozycji). Zmiana siatki w Blenderze wymaga kopii źródła i świadomej aktualizacji `fingerprint` w `motion/mask.js`.

## Klipy
- Ruch po ziemi i skok: `motion/hero-locomotion.glb` (34 klipy `ML_*`, w grze `MS_*`), w całości z kluczy w `tools/blender/forge_locomotion.py`:
  - pętle: `Walk`, `Jog`, `Run`, `Sprint` oraz `Walk`/`Jog` w kierunkach `FL L BL B BR R FR` (strona prawa to lustro lewej);
  - postój: `Stand`, `Ready` (broń, celowanie), warianty `Shift`, `Look`, `Hand` po kilku sekundach spokoju;
  - jednorazowe: `BrakeL/R` (bieg), `SkidL/R` (sprint, > 40 j./s), `LandSoft`, `LandHard`;
  - sterowane parametrem: `Coil` (naładowanie skoku), `Air`, `LeapL/R` (czas z prędkości pionowej), `Drop` (długie spadanie).
- Lot na obręczy: `motion/hero-flight.glb` (21 klipów `FL_*`) z `tools/blender/forge_flight.py`, warstwa `motion/flight.js`:
  - zawis `Orbit` i swobodna `Stance`, przelot `Cruise` i `Glide` (zmieniają się co kilka sekund), `Low` nisko nad ziemią, `Ignition`, `Zenith` (dopalacz), `Brake`, `BankLeft/Right`, `TurnLeft/Right` (szybki zwrot), `Climb`, `Dive`;
  - obręcz i tarcza: `Tuck`, `Reach`, `Settle` (wejście i powrót stóp), `Levitate` (za tarczą), `Alight` (zejście tuż nad ziemią);
  - wagi liczy z przemieszczenia korzenia (prędkość i przyspieszenie w osiach ciała, prędkość kątowa, kąt toru), nie z klawiszy; model nie obraca się w całości, obraca się tylko korzeń z obręczą;
  - `Depart` (ruszenie z zawisu: ciężar spada przed obręcz) i `Launch` (start z gruntu: prawa pięść prowadzi tor). Ramię w klipie lotu najwyżej ok. 110° w przód: dalej mieszany kwaternion przeskakuje na drugą stronę względem póz z rękami z tyłu;
  - `Ignition` liczy się względem ostatnich chwil (logarytm przyspieszenia), więc długi dopalacz osiada w `Zenith`, a nowy impuls prądu znowu rzuca ciało w przód;
  - nazwany stan, przeciążenie i gęstość powietrza daje `F.flightState = {state,k,g,bank,air,low,speed,t,was}` (`motion/flight-state.js`, 14 stanów w `STATES`, plus `ziemia`): tylko do odczytu. Na pozę z klipów nakłada się tam bezwładność rąk, głowy i kręgosłupa (sprężyny z podkrokiem 1/240 s przez `F.rig`), a biodra (`flight.m.sx/sz`) uginają kolana nad kotwicami;
  - obręcz: `flight.ring.pitch/roll` to sprężyny z przestrzeleniem, `flare` rozbłysk przy zrywie, `grip` zwarcie przy hamowaniu;
  - powietrze: `F.air(planeta, wysokość)` → 0..1 z tej samej krzywej co opór w fizyce. Smugi pary, stożek i poświata wejścia (`motion/flight-air.js`), wiatr i drgania kamery są iloczynem tej wartości, więc w próżni ich nie ma. Nowy efekt powietrza ma też przez nią przechodzić;
  - przepisy na każdy stan z samych klawiszy i myszy: `test/wild/lot-wspolne.cjs`; arkusz póz: `node tools/qa/arkusz-lotu.cjs URL katalog`; bramka: `test/wild/stany-lotu.cjs`.
  - `y=0` klipu to płaszczyzna obręczy. Stopy stoją w kotwicach (`extras.feet`), `flight.feet()` dociska je po zmieszaniu, przed bezwładnością pozy; obręcz pochyla się przy zrywie i hamowaniu (`flight.ring`), stopy idą za nią.
- `meridian-motion.glb` (`motion/motion.js`, `readMotion`) zawiera:
  - dawny lot (nieużywany od `hero-flight.glb`): `Orbit`, `Cruise`, `BankLeft`, `BankRight`, `Ignition`, `Zenith`, `Brake`;
  - pozostałe: `Stand`, `Coil`, `Rise`, `Fall`, `Land`, `Tread`, `Swim`, `Draw`, `Anchor`, `Loose`, `Pulse`, `Beam`, `Create`, `Run`, `Sprint`.

  `MS_Run` i `MS_Sprint` to tylko rezerwa (słabe dane).
- Wspólna faza kroku: 0 = postawienie lewej stopy we wszystkich pętlach. Krok i podporę niosą `extras` klipu (`MS.cal`), nic nie jest mierzone przy starcie.

  | Klip | Krok (m/cykl) | Prędkość w grze (m/s) | Kadencja (cykle/s) | Podpora |
  |---|---|---|---|---|
  | Walk | 1,86 | 1,85 (Ctrl) | ,99 | ,59 |
  | Jog | 2,9 | 3,7–5,2 (walka) | 1,3–1,8 | ,33 |
  | Run | 4,5 | 6,96 | 1,55 | ,172 |
  | Sprint | 5,9 | 10,87 | 1,84 | ,142 |

  Faza rośnie o `prędkość · dt / (krok · skala)`, a prędkość pochodzi z rzeczywistego przemieszczenia (pod ścianą nie ma biegu w miejscu). Nigdy nie przyspieszaj klipu „na oko”.
- W podporze noga ma w klipie najwyżej ok. 95–96% długości: ostatnie 4% `foot-ik.js` ściska, więc dłuższa odrywała podeszwę od ziemi.
- Nazwy klipów nie mają spacji. Pętle wymieniamy w zbiorze `loops` w `motion.js`. Klipy górnej części ciała robimy maską `upperBody()`.

## Warstwy (kolejność w klatce)
1. `steering()` (`motion/footwork.js`) ustala osobno: kierunek wejścia, prędkość docelową, prędkość rzeczywistą (`F.stepInfo.v`, z przemieszczenia po kolizjach) i kierunek twarzy. Parametry: przyspieszenie `.18 s`, hamowanie `.15 s`, dobieg `F.glide`, obrót w miejscu powyżej 75°.
2. `strafe().pre()` (`motion/kinetic.js`) podaje kąt ruchu względem tułowia; `groundLayer` (`motion/ground.js`) miesza dwa sąsiednie klipy kierunkowe. Miednica oddaje najwyżej ok. 26°, kręgosłup się nie przekręca.
3. Transformacja modelu **przed** mikserem:
   - `rootDrop` (miednica do najniższej stopy);
   - pochylenie i przechył `posture()`: `roll = −atan(v·ω/g)·.4`, `pitch = atan(a/g)·.3`;
   - w locie `MS.airLean` (boost do ,46 rad, ULTRA +,14, hamowanie −,18).
4. `mixer.update`, `gaze().apply()` (głowa i barki wyprzedzają skręt, na postoju głowa za kamerą, w walce barki na cel), bezwładność pozy.
5. `footIK.update()` (`motion/foot-ik.js`):
   - kontakt wykryty z animowanej kostki (< 18 cm nad gruntem modelu, mała prędkość);
   - blokada stopy, IK dwóch kości i stopa wyrównana do normalnej terenu;
   - krok proceduralny przy dryfie > 24 cm albo skręcie > ,75 rad;
   - stopa obrotowa przy zawrocie.
6. Peleryna `capeChain` (`motion/kinetic-cape.js`), zob. niżej.

Zasada: nie obracamy kości na sztywno, żeby ukryć złe dane. Zły klip poprawiamy w Blenderze (bpy), a procedurami dodajemy tylko fizykę: IK, pochylenia i bezwładność.

## Czworonogi (studio stworzeń: `motion/creature.js`, gatunki w `motion/species.js`)
- Klipy 30/s z kluczy w `tools/blender/creature_moves.py`; faza chodu z przebytej drogi (`GAITS.L` = `CYCLE`), nie z czasu. Stopa podporowa zostaje w miejscu świata, resztę liczy kinematyka dwóch kości.
- Zmiana stanu: różnica pozy gaśnie na tle nowego klipu; warstwy (ryk, spojrzenie, kurs) mają własną wagę i nie mogą wracać skokiem. `walka/drapieznik` pilnuje skoku prędkości głowy, tułowia i ogona < 0,9 j./klatkę przy 60 Hz.
- Reakcje na trafienie: opis `o.rx` w `docs/CREATURE-AUDIT.md`.

## Miecz SOL INVICTUS
- Model: `assets/forge/sol_invictus/sol_invictus.glb` z `tools/blender/sol_invictus.py --set A --glb` (wypalenie w `sword_export.py`), potem `tools/assets/asset-optimize.mjs --tex 2048 --webp 88`. Mapa emisji to maska: R kanał, G krawędź, B grawer. Stany energii: `motion/sol-invictus.js`.
- Osadzenie jest stałe (układ gniazda w `tools/blender/grip_pose.py` i te same liczby w `sol-invictus.js`). Kod nigdy nie obraca klingi względem dłoni: kierunek ostrza ustala klip.
- Klipy: `motion/sword-moves.glb` z `tools/blender/forge_sword.py` (`Sun_*` na ziemi, `Air_*` z nogami w powietrzu, `Sol_*` postawa, ruch, lot, przyzwanie, odwołanie). Chwila trafienia w klipie musi zgadzać się z `moves` w `motion/duel.js`; zmieniamy klip, nie tabelę.
- Warstwa `motion/sword-stance.js` działa między ciosami. Każda zmiana źródła pozy (cios → postawa, postawa → odwołanie w ruchu) musi wywołać `inert.trigger`, inaczej klinga przeskakuje o 50–90° w jednej klatce (pilnuje `test/sunblade/sol.cjs`).
- Arkusze klatek: Blender `forge_sword.py --only Dawn --sheet katalog`, gra `tools/qa/miecz.cjs URL katalog dawn,zenith,crown --view side,front`. Stary miecz: `?miecz=stary`.

## Kamera, promień i narzędzia oględzin
- Kamera naziemna: `GND_D=23,5`, `GND_H=7,6` w `game.js`; walka przybliża o 4,6 (`motion/camera.js`). Zmierzone na pełnej siatce przy 1280×720: postój 29% wysokości kadru, chód 26–27%, bieg 20–22%, walka 36%. Pilnuje `test/kamera/odczucia.cjs`.
- Promień słoneczny (`motion/helios.js`, `brace`): przy ładowaniu dłonie zbierają się przy piersi, a tułów cofa się; przy strzale ręce wypychają promień, odrzut gaśnie w ok. 0,3 s i tułów napiera do przodu. Zmieniamy tylko kości nad pasem, bo warstwa działa po IK stóp.
- Smuga miecza (`motion/vfx/trail.js`) gaśnie przy ciele: ma być widać sylwetkę i klingę.
- Oględziny w grze: `?dev=1`, potem I (widok: bok, przód, tył, skos, stopy, miecz), O (pomiar podeszew), N (bez bloomu, cząstek i smug), P i `.` (pauza, klatka po klatce), `[` `]` (tempo). To samo z konsoli: `__DIR.view('bok')`, `__DIR.sole(true)`, `__DIR.fx(false)`, `__DIR.speed(.25)`.

## Peleryna
- 3 łańcuchy Verleta × 6 węzłów zawieszone na `Spine2`, stały podkrok 1/120 s. Siły:
  - grawitacja wzdłuż `−up`;
  - opór kwadratowy względem powietrza: bieg ~45°, w locie poziomo;
  - bezwładność układu z ruchu `heroModel`, przycięta do 25 m/s²;
  - woda: grawitacja ×,15, opór 9.
- Kolizja w przestrzeni wiązania: peleryna nie wchodzi przed pozycję spoczynkową (plecy) ani w uda i łydki. Najwyżej ~76° od pionu.
- Normalne wierzchołków obracają się razem z segmentem, bez tego peleryna świeci na biało.
- Budżet: 15 węzłów i 1843 wierzchołki na klatkę, bez `computeVertexNormals`.

## Budżety
| Pomiar (60 Hz) | Limit (test) | Teraz (ok.) |
|---|---|---|
| Poślizg podeszwy w kontakcie, chód | 1 cm/klatkę | ~25 cm/s |
| Poślizg podeszwy w kontakcie, bieg | 1,2 cm/klatkę | ~41 cm/s |
| Poślizg podeszwy w kontakcie, sprint | 1,8 cm/klatkę | ~65 cm/s |
| Poślizg podeszwy w kontakcie, celowanie | 1 cm/klatkę | ~31 cm/s |
| Minimalna wysokość podeszwy | −4…14 cm | ~9 cm |
| Start do 90% prędkości | ≤ ,25 s | ,15 s |
| Stop | ≤ ,3 s, dobieg 1–6 j. | ,22 s, 2,2 j. |
| Zawrót 180° | ≤ ,35 s, kostka podporowa < 1,5 cm/klatkę | ,2 s, ,6 |

Limity poślizgu skalują się z częstotliwością (×60/Hz). Każdy test działa przy 30, 60 i 120 Hz.

## Jak mierzyć poślizg
`node test/kinetic/slip.cjs URL [--report] [--json plik]`
- Punkt pomiaru to środek podeszwy (`Foot`–`ToeBase`). „Kontakt” znaczy wysokość < minimum + 3 cm.
- Liczymy styczny przyrost położenia względem środka planety.
- Przypadki: chód, bieg, sprint i celowanie, każdy na płaskim i na zboczu (PIASKOWA, nachylenie ,45).
- Przed zmianą zapisz `--json docs/kinetic/slip-przed.json`, po zmianie `slip-po.json`.

Pozostałe testy:
- `strafe.cjs`: 8 kierunków przy celowaniu (barki na cel, skręt miednicy < 45°, kroki wzdłuż ruchu);
- `cadence.cjs`: kadencje, bieg pod przeszkodą, komplet klipów;
- `turns.cjs`: start, stop, zawrót, przechył i obrót w miejscu;
- `cape.cjs`: penetracja i reakcje peleryny;
- `bank.cjs`: przechył w locie, pochylenie w boost i kadr kamery;
- `flight.cjs`: lot i obręcz: ciągłość przejść, różnorodność stanów, stopy w płaszczyźnie obręczy, brak zastygania (`--only wzorzec` = wybrane przejścia).

Arkusze kontaktowe: `node test/kinetic/audit.cjs URL katalog [scenariusze]`. Rzędy: kamera gry, bok i przód. Tempo 1x i 0,25x.

## Jak dodać klip
1. W Blenderze: szkielet Mixamo bez zmian nazw. Klip w miejscu z kanałem `Hips.position`, bez kości palców, jeśli nie są potrzebne. Eksport do `meridian-motion.glb` (lub osobnego pliku `motion/*.glb`), bez zmiany siatki.
2. Nazwa bez spacji. Jeśli to pętla, dopisz ją do `loops` i `all` w `motion/motion.js`.
3. Klip lokomocji dopisz w `tools/blender/forge_locomotion.py` (`LOOPS` albo `KEYED`), obejrzyj arkusz `--sheet`, wygeneruj `--out motion/hero-locomotion.glb` i ustaw wagę w `motion/ground.js`. Nowe nazwy: listy `GAITS`/`SOLO` w `motion/kinetic-gait.js`. Klip lotu: `FLY` w `tools/blender/forge_flight.py`, nazwa i waga w `motion/flight.js`, test `flight.cjs`.
4. Uruchom `slip.cjs`, `turns.cjs`, `strafe.cjs` i `audit.cjs`, obejrzyj arkusz 0,25x z boku, dopisz wynik do `docs/kinetic/`.
