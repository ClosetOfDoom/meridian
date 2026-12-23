# Środowisko narzędzi MERIDIAN (Windows) — stan 23.12.2026

Wszystkie narzędzia są bezpłatne, z oficjalnych źródeł (npm od autorów, winget, GitHub). Bez deployu, bez płatnych API.

## Działające narzędzia

| Narzędzie | Wersja | Gdzie | Weryfikacja |
|---|---|---|---|
| Chrome DevTools MCP | 1.17.0 (przypięta) | MCP użytkownika: `npx -y chrome-devtools-mcp@1.17.0 --no-usage-statistics` | strona gry otwarta, zrzut ekranu, konsola, trace wydajności 6 s (RTX 5060, D3D11) |
| Blender MCP (mcp-for-blender) | serwer z PyPI przez `uvx`, dodatek `blender_mcp.py` w Blenderze 5.2 | MCP użytkownika, `DISABLE_TELEMETRY=true` | scena odczytana, szkielet 2 kości + siatka + animacja 48 klatek zbudowane kodem, eksport GLB |
| Blender | 5.2.3 LTS (już był: `C:\dev\tools\blender-x64`) | bez zmian | `bpy` 5.2.3 na wbudowanym Pythonie 3.13.13 |
| uv / uvx | 0.14.0 | winget `astral-sh.uv` | uruchamia serwer Blender MCP |
| Playwright CLI | 0.1.27 (`@playwright/cli`) | npm globalnie, `playwright-cli` | open, eval, screenshot, console, close |
| glTF Transform CLI | 4.5.1 (`@gltf-transform/cli`) | npm globalnie, `gltf-transform` | inspect GLB z Blendera, `optimize --compress meshopt`: 61 KB → 7 KB, animacja działa w three r160 |
| Playwright MCP | już był (globalnie) | bez zmian, nie dublowany | — |

Nowe serwery MCP (chrome-devtools, blender) są widoczne w Claude Code po ponownym uruchomieniu sesji. W tej sesji sprawdzone osobnym klientem MCP (te same polecenia co w konfiguracji).

## Kompatybilność bibliotek z three r160 (`test/compat`, izolowane, gra bez zmian)

8/8 PASS w trzech konfiguracjach: Chromium z Playwright (RTX 5060), wymuszony SwiftShader, Chrome systemowy.

| Biblioteka | Wynik |
|---|---|
| three.quarks 0.12.1 | ostatnia wersja deklarująca three ≥ 0.157; cząstki i render działają |
| three.quarks 0.18.0 | deklaruje three ≥ 0.182 (instalacja wymaga `--legacy-peer-deps`); podstawowy system cząstek działa na r160, ale bez gwarancji autora; przed użyciem testować każdy używany moduł (trails, mesh particles, WebGPU — ten ostatni wymaga nowszego three) |
| @dimforge/rapier3d-compat 0.21.0 | init 50 ms, 200 kul: 0,65 ms/krok, wszystkie usypiają na podłożu, raycast trafia |
| three-mesh-bvh 0.10.1 | 48 000 trójkątów, 1500 promieni: 185–208× szybciej, wyniki identyczne z Raycasterem |
| meshoptimizer 1.3.0 | uwaga: domyślny koder (format v1) jest odrzucany przez dekoder z three r160 („Malformed buffer data”); kodować w formacie 0 (`encodeGltfBuffer(..., 0)`, tak robi glTF Transform); upraszczanie siatek działa |
| KTX2 / Basis Universal | KTX2Loader r160 + transkoder z `three/examples/jsm/libs/basis`: UASTC+zstd i ETC1S → BPTC na RTX, ASTC na SwiftShader |

## Ograniczenia

- **Blender MCP** wymaga otwartego Blendera (dodatek sam uruchamia serwer na porcie 9876). Serwer ma też narzędzia chmurowe (`generate_3d`, `rig_model`, `generate_image`, `generate_video`, `generate_gaussian_world`, `render_cloud`, `search_assets`, `import_asset`), które mogą zużywać płatne kredyty usług zewnętrznych — nie używane; do pracy lokalnej wystarczą `get_scene_info`, `execute_blender_code`, `look`.
- **bpy z PyPI**: tylko Python 3.13 (bpy 5.3.1, 356 MB); systemowy Python to 3.12. Nie instalowane — wbudowane `bpy` (`blender -b --python skrypt.py`) daje to samo bez duplikatu.
- **KTX-Software (`toktx`)**: oficjalny instalator Khronos jest plikiem .exe (prawdopodobnie wymaga uprawnień administratora); nie instalowany. Bez niego glTF Transform nie zrobi `etc1s`/`uastc` z własnych tekstur. Test KTX2 używa próbek z repozytorium three.js r160.
- **Unity, Unreal Engine**: w katalogu wtyczek Claude są oficjalne wtyczki (Unity 0.1.10-beta, Unreal Engine Skills 3.1.1), ale na tym komputerze nie ma edytora Unity ani Unreal, więc nie mają czym sterować. MERIDIAN to vanilla three.js — te connectory nie dotyczą tej gry.
- **parallax-threejs (propersloth)**: nie instalowane. 1 gwiazdka, jeden autor, wersja 0.4.12. Dubluje Chrome DevTools MCP (stara 1.6.0, bez wyłączonych statystyk) i Playwright MCP, dodaje `threejs-devtools-mcp` od innego, pojedynczego autora i skrypt, który klonuje nieprzypiętą wersję Spector.js i od razu ją buduje; wymaga Deno i konwencji `window.scene` na porcie 3000. Wizualną regresję MERIDIAN ma już we własnych testach (`glade/pixels`, `audit/props`).
- **Chrome DevTools MCP** domyślnie wysyła statystyki użycia do Google — wyłączone flagą `--no-usage-statistics`. Pliki (zrzuty, trace) zapisuje tylko w katalogu tymczasowym systemu, chyba że klient udostępni roots.

## Znaleziska z weryfikacji

- Gra na `?test=1` z normalną pętlą klatek: przez kilka klatek po `startFree()` `update` rzuca `ReferenceError: F is not defined` (game.js: tryb `free` ustawiany przed załadowaniem free.js, a w trybie testowym `update` biegnie przed startem). Ramka „BŁĄD” w rogu. Bez `?test=1` błędu nie ma. Do poprawki: warunek w `frameBody`.
- Chromium z Playwright w testach gry używa prawdziwego GPU (RTX 5060, D3D11), nie SwiftShadera — pomiary z audytu wydajności dotyczą tej karty.

## Rekomendowana konfiguracja

- MCP: `chrome-devtools` (debug, trace, konsola), `playwright` (testy), `blender` (modele i animacje); bez parallax.
- Pipeline modeli: Meshy/Blender → eksport GLB (Blender lub `blender -b --python`) → `gltf-transform optimize --compress meshopt` → w grze `GLTFLoader.setMeshoptDecoder(MeshoptDecoder)` z `three/addons/libs/meshopt_decoder.module.js` (wbudowany w r160, bez nowej zależności).
- Tekstury KTX2: dopiero po instalacji KTX-Software (za zgodą); KTX2Loader i transkoder są już w three r160.
- Jeśli fizyka lub cząstki trafią do gry: rapier3d-compat 0.21.0 i three-mesh-bvh 0.10.1 działają z r160 bez zastrzeżeń; three.quarks — 0.12.1 (zgodna deklaratywnie) albo aktualizacja three.
- Kolejność przy aktualizacji three: przejście z r160 na ≥ r182 odblokuje bieżące three.quarks, ale to osobne zadanie z pełną regresją.
