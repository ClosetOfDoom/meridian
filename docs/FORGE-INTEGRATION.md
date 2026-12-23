# FORGE — integracja poprawionych modeli z grą

Stan: gałąź `sprint-forge`. Ten dokument opisuje podmianę; **żaden plik gry nie został zmieniony** (game.js, free.js, motion/*, index.html bez zmian). Pliki źródłowe w `assets/meshy/` i `assets/living/` też są nietknięte — nowe wersje leżą obok, w `assets/forge/<nazwa>/`.

Odtworzenie wszystkiego: `sh tools/assets/forge-build.sh` (Blender 5.2 w trybie `-b` → asset-optimize → asset-validate → podglądy). Regresja: `node test/forge/run.cjs` (wymagania środowiska w `tools/assets/README.md`).

## 0. Wspólny warunek: dekoder meshopt

Wszystkie trzy nowe pliki `.glb` mają `EXT_meshopt_compression`. Bez dekodera GLTFLoader r160 zgłosi błąd `setMeshoptDecoder must be called before loading compressed files` i model się nie wczyta. Dziś **żaden loader w grze nie ustawia dekodera**.

Moduł jest w tej samej paczce CDN co reszta (importmap `index.html:80`, `three@0.160.0/examples/jsm/`):

```js
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
```

| Loader | Miejsce | Co ładuje | Potrzebuje dekodera? |
|---|---|---|---|
| `const gl=new GLTFLoader();` | `game.js:183` (udostępniony jako `G.gl`, `window.G` w `game.js:768`; `free.js:36` go destrukturyzuje, `cosmos.js:176` używa `G.gl`) | bohater, istoty `b_*`, Lewiatan, rekwizyty, kosmos | **tak, dla b_orion** → dodać `gl.setMeshoptDecoder(MeshoptDecoder);` zaraz po `game.js:183` |
| `const loader=new GLTFLoader()` | `motion/cast.js:13` | obsada i drzewa z `assets/meshy/` | **tak, dla grazera i drzewa** → `loader.setMeshoptDecoder(MeshoptDecoder);` w `motion/cast.js:13` |
| loader w `motion/motion.js:6` | — | klipy ruchu | nie (pliki nieskompresowane) |
| loader w `motion/astral-action.js:7` | — | — | nie (pliki nieskompresowane) |

Ustawienie dekodera nie zmienia ładowania plików nieskompresowanych, więc można to zrobić od razu i niezależnie od podmiany modeli.

Alternatywa bez dekodera: `forge-build.sh` przy budowie zapisuje też robocze kopie bez meshopt (`<nazwa>_plain.glb`, `--no-meshopt`, w katalogu FORGE_WORK poza repo — dla podglądów Blendera); są większe i nie są w repo. Zalecam dekoder.

## 1. animal_grazer (stworzenie)

- **Dziś:** `motion/cast.js:8` (`CAST`, `animal_grazer:6.2` = docelowa wysokość), ładowanie `motion/cast.js:26`: `loader.load('assets/meshy/'+n+'.glb', …)`. Wybór w świecie: `motion/habitat.js:217`.
- **Podmiana:** `assets/forge/animal_grazer/animal_grazer.glb` (LOD1: `animal_grazer_lod1.glb`). Najprościej dla `n==='animal_grazer'` podać ścieżkę `assets/forge/animal_grazer/animal_grazer.glb` w `cast.js:26`, albo skopiować plik na `assets/meshy/animal_grazer.glb` (wtedy oryginał przepada — niezalecane bez kopii).
- **Dekoder:** tak (`cast.js:13`). Pozycje są kwantyzowane (`KHR_mesh_quantization`); dla postaci ze szkieletem to bezpieczne — test `--game cast` emuluje ścieżkę cast.js (skala do 6.2, klony SkeletonUtils, mixer) i przechodzi.
- **Skala/orientacja:** jak oryginał: +Y w górę, przód +Z, środek u podstawy; stosunek obwiedni do oryginału [0.9998, 1, 1]. Gra i tak normalizuje wysokość do 6.2.
- **Nowe:** szkielet 25 kości, wagi skóry (max 4 wpływy), klipy `walk` (0.6 s), `run` (0.4 s), `idle` (4 s). Oryginał nie miał szkieletu ani klipów.
- **Zachowanie gry:** `habitat.js:302–303` sam wyłącza proceduralny podskok, gdy istnieje `act.walk` — więc z nowym plikiem zwierzę przechodzi z „podskakującego posągu” na prawdziwy chód/bieg bez zmian w kodzie (oprócz dekodera i ścieżki). Prędkości klipów dobrane do `WALK=5.4`, `RUN=15` j/s z cast.js.
- **Ryzyka:**
  - koszt skinningu: 40 animowanych grazerów ≈ 0.6–0.9 ms/klatkę vs 0.12 ms statycznych (pomiar headless, zaszumiony); LOD1 (3500 tri) zmniejsza trójkąty o połowę, ale koszt kości zostaje;
  - poślizg kopyt: chód maks. 12% na brzegach fazy kontaktu, bieg 4.4% (przy normalnym tempie słabo widoczne);
  - klatka 0 klipu `walk` ma lekko uniesioną tylną nogę (początek cyklu) — przy zatrzymaniu warto przejść do `idle`, nie zamrażać `walk`.

## 2. tree_broad (drzewo)

- **Dziś:** `motion/cast.js:9` (`TREES`), ładowanie `motion/cast.js:34`. Wybór: `motion/habitat.js:247` (fallback widoku `:249`). Bliskie drzewo z kopułą rysuje `motion/sight.js:45` (`detailedTree`: MeshBasicMaterial, kolory wierzchołków liczone z normalnych, skala 23×28×23, limit 260 instancji).
- **Podmiana:** `assets/forge/tree_broad/tree_broad.glb`; LOD1 `tree_broad_lod1.glb` (4800 tri) — kod gry nie przełącza dziś LOD dla drzew, więc LOD1 jest opcjonalny (np. jako jedyna wersja, jeśli liczy się liczba trójkątów: 260 instancji to 1.52 mln → 1.25 mln tri).
- **Dekoder:** tak (`cast.js:13`).
- **WAŻNE:** pozycje są **float, bez kwantyzacji**, celowo. Ścieżka drzew w grze robi `geometry.clone().applyMatrix4/translate/scale` na surowej geometrii; znormalizowane Int16 obcinają wynik (test negatywny: wersja kwantyzowana daje wysokość −0.53..0.53 zamiast 0..1 i FAIL). Nie przebudowywać drzewa z `--quantize`.
- **Skala/orientacja:** jak oryginał (proporcje sprawdzone w `--game tree`); jedna siatka, jeden materiał.
- **Nowe:** normalne korony (gładkie + gradient elipsoidy), więc oświetlenie z `sight.js` daje bryłę zamiast szumu; AO zapieczone w teksturze (średnio −30% jasności w głębi korony); scalone szwy UV (8345 → 2878 wierzchołków przed eksportem).
- **Ryzyka:** `detailedTree` używa MeshBasicMaterial i kolorów z normalnych — efekt zależy od tego, czy kod czyta mapę tekstury (AO jest w mapie). Podgląd w materiale gry: `assets/forge/tree_broad/game.jpg`.

## 3. b_orion (postać)

- **Dziś:** `free.js:1197`: `gl.load('assets/living/b_'+d.id+'.glb', …)` przez wspólny `G.gl` (`game.js:183`). Materiał: MeshStandard, `emissive=d.tint`, `emissiveMap=map`, `emissiveIntensity=.22`; animacje przez `perform(gt)` (actors.js).
- **Podmiana:** `assets/forge/b_orion/b_orion.glb` tylko dla `d.id==='orion'` (warunek na ścieżce w `free.js:1197`) albo kopia na `assets/living/b_orion.glb`. LOD: `b_orion_lod1.glb` (15 000 tri), `b_orion_lod2.glb` (7600 tri) — wymagają kodu przełączania, którego dziś nie ma.
- **Dekoder:** tak, w `game.js:183` (jedno miejsce obejmuje też bohatera, Lewiatana, rekwizyty i kosmos — te pliki się nie zmieniają, więc nic im nie grozi).
- **Kwantyzacja:** bezpieczna (istoty skalowane przez `Box3().setFromObject`; test `--game being` porównuje obwiednię z oryginałem: zgodna <3%).
- **Skala/orientacja/szkielet:** identyczne: nazwy i rest pose kości, nazwy klipów `Rest`, `Greet`, `Speak`, pozy w 6 chwilach każdego klipu <1.5° od oryginału (import z `bone_heuristic='BLENDER'`, żeby nie zmienić osi kości, na których opiera się actors.js).
- **Nowe:** mapa metal/szorstkość 512 px (złoto/srebro metaliczne, tkanina matowa), normalne ważone (auto smooth 55°), WebP; 1988 KB → 787 KB.
- **Ryzyka:** metaliczne części są ciemniejsze przy słabym otoczeniu (envMap) — w podglądzie z RoomEnvironment wygląda dobrze, w scenie bez envMap złoto może zszarzeć; poprawa w grze jest subtelna (`assets/forge/b_orion/game.jpg`).

## 4. Kontrola po podmianie

1. `node tools/assets/asset-validate.cjs <nowy.glb> --ref <oryginał.glb> --game cast|tree|being` — musi być PASS.
2. `node test/forge/run.cjs` — 7/7 PASS.
3. W grze: konsola bez błędu `setMeshoptDecoder`; grazer chodzi klipem (brak podskoku), drzewa mają tę samą wysokość co przed zmianą.

## 5. Bohater i reszta

- `assets/meridian_atk.glb` (`game.js:226`) **nie był modyfikowany**: `motion/skin.js` rozpoznaje go po odcisku (hash 21 223 wierzchołków) i naprawia skórę w locie — każda zmiana siatki wyłączyłaby tę poprawkę.
- Lewiatan, npc_guard, freighter i pozostałe drzewa — tylko audyt (`docs/ASSET-AUDIT.md`).
