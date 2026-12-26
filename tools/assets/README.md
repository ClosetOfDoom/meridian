# tools/assets – pipeline assetów MERIDIANA (FORGE)

Wszystko lokalnie i bezpłatnie: Blender 5.2 (bpy, tryb `-b`), glTF Transform 4.5.1 (SDK z globalnej instalacji CLI), three r160 w Chromium (Playwright).

| narzędzie | uruchomienie | co robi |
|---|---|---|
| asset-inspect | `node tools/assets/asset-inspect.mjs plik.glb [...] [--json\|--md]` | trójkąty, wierzchołki, materiały (PBR), tekstury (format, wymiary, KB), kości, klipy, bbox, rozszerzenia; bez zależności |
| asset-optimize | `node tools/assets/asset-optimize.mjs we.glb wy.glb [--lod 0.5:0.004,0.22:0.012] [--tex 1024] [--webp 88] [--quantize] [--report r.json]` | dedup, prune, weld, resample, tekstury (resize/webp przez sharp), reorder, EXT_meshopt_compression, LOD-y przez simplify |
| asset-validate | `node tools/assets/asset-validate.cjs plik.glb [--ref oryginał.glb] [--clips walk,run] [--game tree\|cast]` | import w three r160 z `MeshoptDecoder`, wagi skóry, klipy, odtwarzanie, render, błędy GL; z `--ref` zgodność kości, pozy spoczynkowej, klipów i póz w czasie; z `--game` emulacja ścieżki ładowania z gry |
| asset-preview | `blender -b --factory-startup --python tools/assets/asset_preview.py -- --in a.glb [b.glb] --out arkusz.jpg [--labels przed po] [--views przod bok tyl34 przod34 gra] [--wire] [--clip X --t 0.3]` | render kontrolny EEVEE z kilku kątów + kamera gameplayowa (FOV 70, zza postaci), kafelek z siatką (Workbench, matcap) |
| animation-preview | `blender -b --factory-startup --python tools/assets/animation_preview.py -- --in m.glb --clip walk --out arkusz.jpg [--frames 8] [--views bok przod]` | arkusz klatek klipu, stała kamera (widać poślizg stóp i ruch korzenia) |
| lod-preview | `blender -b --factory-startup --python tools/assets/lod_preview.py -- --in lod0.glb lod1.glb lod2.glb --out arkusz.jpg` | LOD-y obok siebie z liczbą trójkątów i rozmiarem |
| forge-motion | `blender -b --factory-startup --python tools/assets/forge_motion.py -- --blend assets/forge/hero_transitions/hero-transitions.blend` | klipy przejść bohatera MT_* (różnice pozy na szkielecie `meridian_atk.glb`) -> `motion/hero-transitions.glb`, czytane przez `motion/kinetic-moves.js`; klucze w tabeli `CL` skryptu |
| forge-locomotion | `blender -b --factory-startup --python tools/blender/forge_locomotion.py -- --out motion/hero-locomotion.glb [--only Run,Sprint] [--sheet katalog] [--blend plik.blend]` | ruch bohatera po ziemi, 8 kierunków, postój, hamowanie, skok, lądowania: klucze w `LOOPS`/`KEYED`, szkielet i zapis glb w `hero_fk.py`, arkusze na prawdziwej siatce w `hero_sheet.py` |
| forge-flight | `blender -b --factory-startup --python tools/blender/forge_flight.py -- --out motion/hero-flight.glb [--only Zenith] [--sheet katalog]` | poza bohatera w locie i na obręczy (19 klipów `FL_*`); klucze jak w forge-locomotion |
| inspect-rig / fix-skin | `blender -b --factory-startup --python tools/blender/inspect_rig.py -- --in m.glb --out katalog [--miara]` | studio póz diagnostycznych i rozciągnięcie skóry; `fix_skin.py` poprawia wagi bohatera |
| inspect-skinning | `python tools/blender/inspect_skinning.py m.glb [klipy.glb klip,klip]` | wagi, obce wpływy, rozciągnięcie krawędzi w klipach (bez renderu) |
| validate-contacts | `python tools/blender/validate_contacts.py m.glb klipy.glb [klip,klip]` | podeszwa w klipach: najniższy punkt, podpora, lot; kod 1 = but pod ziemią |
| validate-glb | `python tools/blender/validate_glb.py plik.glb [...] [--kosci-z wzorzec.glb]` | zakresy, NaN, wagi, czasy kluczy, rozmiar |
| preview-actions | `blender -b --factory-startup --python tools/blender/preview_actions.py -- --in m.glb --clips k.glb --only A,B --out ark.jpg` | arkusz faz klipów na siatce; skóra liczona jak w three.js |
| render-animation / render-turntable | `... render_animation.py -- ... --video f.mp4 [--tempo 0.25]`, `... render_turntable.py -- --in m.glb --out ark.jpg` | film klipu (1x lub zwolniony), obrót modelu |
| export-game-asset | `blender -b plik.blend --python tools/blender/export_game_asset.py -- --out assets/x.glb` | eksport z .blend i od razu validate-glb |
| contact-sheet | `node tools/assets/contact-sheet.cjs --out arkusz.jpg [--toon] [--clip walk --t 0.02] a.glb b.glb#body1` | 3 ujęcia każdego modelu w tym samym świetle co gra (three r160); `#siatka` pokazuje jeden wariant |
| ingame-shots | `node tools/assets/ingame-shots.cjs http://127.0.0.1:4173/ katalog przedrostek [--only stado,duch]` | ujęcia w grze z odległości gracza + draw calls i trójkąty całej klatki |
| forge3-build | `bash tools/assets/forge3-build.sh [nazwa ...]` | osadnicy, stado, frachtowiec, górnik, satelita, Duch Słońca: Blender → optymalizacja → walidacja → meta.json; .blend zostają w `%LOCALAPPDATA%\meridian-forge3` |
| forge_leviathan | `python tools/assets/forge_leviathan.py assets/leviathan.glb assets/forge/leviathan/leviathan.glb` | tylko tekstury, geometria bajt w bajt z oryginału |

Opcje dodane w FORGE3: `asset-validate --base body0` (plik z wariantami porównuje z oryginałem siatkę bazową), `--view gora` (kamera z góry dla płaskich modeli), `asset-optimize --keep-attrs` (zostaw uv i normalne, gdy gra podstawia własny shader).

Blender: `C:\dev\tools\blender-x64\blender.exe`. Kafelki pośrednie podglądów idą do `FORGE_TMP` (domyślnie `%TEMP%\forge-preview`), nie do repo.
asset-validate: `NODE_PATH` musi wskazywać `node_modules` z `playwright`; three r160 z `test/compat/node_modules` (`cd test/compat && npm ci --legacy-peer-deps`); przeglądarka `MERIDIAN_CHROME` (GPU) albo Chromium Playwright; port `FORGE_PORT` (domyślnie 4181). Pliki spoza repo są serwowane pod `/__abs/…` (tylko `.glb`).

## Ważne ustalenia

- **Kwantyzacja meshopt psuje drzewa i propy w grze.** `motion/cast.js` i `free.js` (`loadProp`) robią `geometry.clone().applyMatrix4(matrixWorld)`, `translate`, `scale` na geometrii. Przy `KHR_mesh_quantization` pozycje są znormalizowanym Int16, więc wartości poza [-1, 1] są obcinane (asset-validate `--game tree`: znormalizowana wysokość -0.53..0.53 zamiast 0..1). Dla takich modeli `asset-optimize` bez `--quantize` (meshopt na danych float). Postacie skinned ładowane przez `AnimationMixer` bez przeróbek geometrii mogą mieć `--quantize`.
- Dekoder meshopt w three r160 przyjmuje tylko strumienie v0; glTF Transform 4.5.1 (meshoptimizer 1.2.0 w CLI) koduje v0 – potwierdzone przez asset-validate na RTX 5060.
- Import/eksport przez Blendera z `bone_heuristic='BLENDER'` zachowuje pozę spoczynkową węzłów kości (sprawdzone na `b_orion.glb`: TRS identyczne, pozy klipów różnią się < 0.05°); `TEMPERANCE` i `FORTUNE` zmieniają osie kości i psują dodatkowe obroty z `motion/actors.js`.
- Importer glTF w Blenderze 5.x dodaje poza sceną siatkę kształtu kości (Icosphere, 80 trójkątów) – skrypty liczą tylko obiekty w scenie.
