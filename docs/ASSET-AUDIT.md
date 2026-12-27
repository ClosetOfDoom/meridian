# Audyt assetów MERIDIANA (FORGE, 23.12.2026)

Narzędzia: `tools/assets/` (opis w `tools/assets/README.md`). Rendery kontrolne EEVEE z Blendera 5.2 (`asset_preview.py`: przód, bok, tył 3/4, przód 3/4, kamera gameplayowa FOV 70 zza modelu, siatka z matcapem) w `docs/asset-audit/`. Statystyki z `asset-inspect.mjs`, import i odtwarzanie sprawdzone `asset-validate.cjs` w three r160 na RTX 5060 (wszystkie oryginały: PASS). Oceny są moje, na podstawie obejrzanych renderów i liczb poniżej, nie automatyczne.

## Zmiany ze studia postaci (26.12.2026)

Tabela niżej opisuje stan z 23.12. Od tego czasu gra ładuje:

| rola | plik | uwagi |
|---|---|---|
| bohater | `assets/meridian_hero.glb` | wagi poprawione w Blenderze; `meridian_atk.glb` zostaje jako źródło porównań |
| ruch na ziemi | `motion/hero-locomotion.glb` | 34 klipy |
| lot | `motion/hero-flight.glb` | 19 klipów |
| miecz | `assets/forge/sol_invictus/sol_invictus.glb`, `motion/sword-moves.glb` | 8880 trójkątów, 33 klipy; dawny miecz: `?miecz=stary` |
| strażnicy | `assets/forge/guardians/<id>.glb` | nowe szkielety z nogami, spis w [NPC-INWENTARZ.md](NPC-INWENTARZ.md) |

Opis zmian: [CHARACTER-REPORT.md](CHARACTER-REPORT.md).

## Co gra faktycznie ładuje

| rola | plik | gdzie (plik:linia) | uwagi |
|---|---|---|---|
| bohater | `assets/meridian_atk.glb` | `game.js:226` (`loadHero`) | `motion/skin.js` poprawia wagi tylko dla siatki o 21223 wierzchołkach i znanym odcisku (hash pozycji); `assets/meridian.glb` nie jest ładowany przez kod |
| ruch bohatera | `motion/meridian-motion.glb` (22 klipy MS_*), `motion/astral-poses.glb` | `motion/motion.js:5`, `motion/astral-action.js:7` | same animacje, bez siatki |
| Orion (i 9 innych istot) | `assets/living/b_orion.glb` | `free.js:1197` (`'assets/living/b_'+d.id+'.glb'`) | wersja z rigiem 7 kości; `assets/b_orion.glb` (bez rigu) nie jest ładowany |
| Duch Słońca | brak GLB | `motion/corona.js:68` (`phoenix`) | proceduralny, poza zakresem audytu siatek |
| Lewiatan | `assets/leviathan.glb` | `free.js:164` (`loadBeast`) | gra dokłada własne zginanie w shaderze (`bendify`) |
| zwierzęta | `assets/meshy/animal_grazer.glb` | `motion/cast.js:9,24` (`CAST`), wybór w `motion/habitat.js:217` | jedyne zwierzę z modelu; pozostałe zwierzęta są proceduralne (`stride` w `motion/habitat.js:309`) |
| drzewa | `assets/meshy/tree_{broad,jungle,desert,ice}.glb`, `assets/p_tree.glb` | `motion/cast.js:10,34`, wybór `motion/habitat.js:247`; `p_tree` w `free.js:1490` (`loadProp`) i jako zapas na dżungli `motion/habitat.js:249` | `tree_broad` jest w każdym klimacie poza pustynią i lodem oraz na zmianę z `tree_jungle` w dżungli; do 260 egzemplarzy na gatunek (`motion/sight.js:45`) |
| statki | `assets/cosmos/{fighter,freighter,...}.glb` | `motion/cosmos.js:176` | `freighter` i `fighter` w konwojach i rajdach (`motion/ecology.js:24`) |
| mieszkańcy, moby | `assets/meshy/npc_*.glb`, `mob_*.glb` | `motion/cast.js:8,24` | rig 24 kości, klipy `walk`, `run` |

Żaden loader gry nie ustawia `setMeshoptDecoder` (`game.js:183`, `motion/cast.js:13`, `motion/motion.js:6`, `motion/astral-action.js:7`); szczegóły w `docs/FORGE-INTEGRATION.md`.

## Statystyki

| plik | KB | trójkąty | wierzch. | mat. | tekstury | kości | klipy | bbox | rozszerzenia |
|---|---|---|---|---|---|---|---|---|---|
| meridian_atk.glb | 2481.3 | 30000 | 21223 | 1 | jpeg 1024² ×3 (217 + 327 + 172 KB) | 34 | Running, Walking, Fly_Forward, Punch_Combo, Slash_L, Slash_C, Slash_2, Slash_T | 0.66 × 1.90 × 0.35 | - |
| living/b_orion.glb | 1988.4 | 30000 | 26562 | 1 | webp 1024² (250 KB) | 7 | Rest 4.8 s, Greet 2.45 s, Speak 3.25 s | 1.39 × 1.90 × 0.91 | EXT_texture_webp |
| leviathan.glb | 2842.1 | 30000 | 31717 | 1 | jpeg 1024² ×3 (378 + 359 + 171 KB) | 26 | Idle, Lunge, Rage, Swim | 0.27 × 0.85 × 1.00 | - |
| meshy/animal_grazer.glb | 457.7 | 7000 | 6789 | 1 | jpeg 1024² (162 KB) | 0 | - | 0.60 × 1.80 × 1.90 | - |
| meshy/tree_broad.glb | 630.5 | 5856 | 8345 | 1 | jpeg 1024² (300 KB) | 0 | - | 1.23 × 1.89 × 1.34 | - |
| meshy/tree_jungle.glb | 708.8 | 5846 | 14062 | 1 | jpeg 1024² (200 KB) | 0 | - | 1.16 × 1.88 × 1.16 | - |
| meshy/tree_desert.glb | 564.4 | 4885 | 8638 | 1 | jpeg 1024² (236 KB) | 0 | - | 1.22 × 1.88 × 0.89 | - |
| meshy/tree_ice.glb | 748.9 | 5000 | 12909 | 1 | jpeg 1024² (286 KB) | 0 | - | 0.76 × 1.87 × 0.76 | - |
| p_tree.glb | 656.5 | 4000 | 6580 | 1 | jpeg 512² ×3 (base, MR, normal) | 0 | - | 1.85 × 1.90 × 0.67 | - |
| cosmos/fighter.glb | 1051.5 | 20000 | 20888 | 1 | webp 1024² (163 KB) | 0 | - | 1.90 × 0.45 × 1.90 | EXT_texture_webp |
| cosmos/freighter.glb | 1222.8 | 20000 | 25612 | 1 | webp 1024² (187 KB) | 0 | - | 1.90 × 0.87 × 0.43 | EXT_texture_webp |
| meshy/npc_guard.glb | 959.2 | 10000 | 10617 | 1 | jpeg 1024² (284 KB) | 24 | walk 1.07 s, run 0.67 s | 1.67 × 1.80 × 0.56 | - |

Wspólne cechy modeli z Meshy: jedna siatka i jeden materiał, siatka z gęstej triangulacji (bez pętli krawędziowych), wierzchołki rozcięte na każdym szwie UV (np. grazer: 526 wysp, 5526 krawędzi nierozmaitościowych; po zszyciu 6789 → 3502 pozycji), materiał `doubleSided`, w większości `metal 0 / szorstkość 0.8` bez mapy MR.

## Ranking jakości (od najlepszego)

Skala 1–5. Koszt: 5 = tani.

| # | model | sylwetka | proporcje | topologia | normalne | UV | materiały | skinning / animacja | czytelność z kamery gry | koszt | uwagi |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | cosmos/fighter | 5 | 4 | 3 | 4 | 3 | 3 | – | 4 | 3 | czysta sylwetka myśliwca, czytelna z daleka; 20k trójkątów to dużo jak na statek widziany z kilometra |
| 2 | living/b_orion | 5 | 4 | 2 | 3 | 3 | 2 | 3 | 4 | 2 | rogi, tarcza i topór dają mocną sylwetkę; jeden matowy materiał dla złota, srebra i tkaniny; rig 7 kości rusza tylko tułów, hełm, broń i płaszcz (bez nóg i rąk) – wystarcza do kiwania się w miejscu; 30k trójkątów dla NPC |
| 3 | meshy/tree_ice | 4 | 4 | 3 | 3 | 3 | 3 | – | 4 | 4 | ładna sylwetka ośnieżonego świerka; 12909 wierzchołków na 5000 trójkątów (rozcięcia) |
| 4 | meridian_atk (bohater) | 4 | 4 | 2 | 3 | 3 | 3 | 3 | 4 | 2 | czarno-złota zbroja czytelna; twarz to biała gładka maska bez rysów (słaba ekspresja z bliska); w `Running` peleryna z oddzielnych płatów przenika przez nogi (gra łata to `adjustSkin`/`capeFix`); **nie ruszam**: `motion/skin.js` wiąże poprawki wag z dokładną geometrią |
| 5 | p_tree (drzewo widokowe) | 4 | 3 | 3 | 3 | 3 | 4 | – | 3 | 4 | jedyne drzewo z mapą normalnych i MR; z boku płaskie (głębokość 0.67 przy szerokości 1.85), z części kątów wygląda jak karta |
| 6 | meshy/tree_jungle | 4 | 3 | 2 | 3 | 3 | 3 | – | 3 | 3 | liście i liany jako geometria, ciemna zieleń; 14062 wierzchołków na 5846 trójkątów |
| 7 | meshy/animal_grazer | 4 | 4 | 3 | 2 | 3 | 3 | **1** | 3 | 5 | dobre proporcje i tekstura, ale **brak szkieletu i klipów**: w grze tylko podskok i przesuw (`motion/habitat.js:302`); widoczne krawędzie cieniowania na szwach |
| 8 | meshy/npc_guard | 3 | 3 | 3 | 3 | 3 | 2 | 3 | 2 | 4 | ciemny, w `walk` prawa ręka sztywno uniesiona z włócznią; z kamery gry ginie na ciemnym tle |
| 9 | meshy/tree_broad | 3 | 3 | 2 | **1** | 3 | 3 | – | 2 | 3 | najczęstsze drzewo w grze; kępki liści z płaskich trójkątów – w `detailedTree` jasność liczona jest z normalnych, więc korona świeci kanciastymi plamami, a kępki zlewają się w jednolitą zieloną masę bez głębi |
| 10 | meshy/tree_desert | 3 | 3 | 3 | 3 | 3 | 3 | – | 3 | 4 | pod pniem płaski dysk-podstawka, który na nierównym terenie będzie wystawał albo się zapadał |
| 11 | leviathan | 4 | 3 | 2 | 3 | 3 | 2 | 2 | **2** | 2 | czarno-fioletowy na ciemnym tle – słabo czytelny z kamery gry; `Swim` obraca całe ciało (koziołkuje), gra nakłada na to własne zginanie shaderem; 2.8 MB |
| 12 | cosmos/freighter | 2 | 3 | 2 | 3 | 3 | 3 | – | 3 | 3 | to morski kontenerowiec z napisem „OPT·C” na burcie, a nad nim unosi się osobny mały obiekt (artefakt Meshy w tej samej siatce) – zły gatunek dla frachtowca kosmicznego i luźny element |

## Wybór do poprawy (FORGE)

Kryterium: wpływ na wygląd rozgrywki przy rozsądnym koszcie i bez ryzyka dla działającej logiki.

1. **Stworzenie: `animal_grazer`** – stada są na każdej planecie, a model nie ma animacji. Kontrakt `motion/cast.js` (klipy `walk`/`run`) pozwala podmienić plik bez zmian w kodzie. Wynik: `assets/forge/animal_grazer/`.
2. **Drzewo: `tree_broad`** – najczęstszy gatunek, do 260 egzemplarzy; najsłabsze normalne w audycie, a gra liczy z nich światło. Wynik: `assets/forge/tree_broad/`.
3. **Postać: Orion (`living/b_orion`)** – bohater odpada (patrz wyżej: `motion/skin.js` i zakaz zmian działającego miecza/bohatera bez polecenia). Orion ma najlepszą sylwetkę i najsłabszy materiał względem jakości tekstury oraz 30k trójkątów bez LOD. Wynik: `assets/forge/b_orion/`.

Wyniki przed/po, liczby i walidacja: `assets/forge/*/meta.json`, podglądy `preview.jpg`, `game.jpg`, `lod.jpg`, `anim_*.jpg`. Integracja: `docs/FORGE-INTEGRATION.md`.

## Rekomendacje na później (niewykonane)

- `freighter`: usunąć luźny obiekt nad kadłubem i zastąpić model statkiem w stylistyce gry (wymaga nowego modelu – poza zakresem bez płatnych generatorów).
- `leviathan`: rozjaśnić albedo / dodać emisję na kolcach i oczach dla czytelności; sprawdzić, czy koziołkowanie w `Swim` nie walczy z `bendify`.
- `tree_jungle`, `tree_desert`, `tree_ice`: ten sam skrypt `forge_tree.py` (normalne korony + AO); dla `tree_desert` dodatkowo usunąć dysk-podstawkę.
- Pozostałe 9 istot `living/b_*`: `forge_orion.py` działa na tej samej budowie (1 materiał, rig 7 kości) – mapa MR i LOD-y dla wszystkich.
- `npc_guard`: poprawić ułożenie ręki z włócznią w `walk` (re-target albo warstwa korekty) i rozjaśnić materiał.

## FORGE3 (24.12.2026): ranking „częstość × jak źle wygląda”

Podstawa: arkusze wszystkich modeli i ujęcia w grze z odległości gracza (`contact-sheet.cjs`, `ingame-shots.cjs`).

| # | model | jak często | co było źle | stan |
|---|---|---|---|---|
| 1 | frachtowiec | 5 tras + konwoje | morski kontenerowiec w kosmosie, rufa zakryta poświatą | nowy model, 20000 → 18212 trójkątów |
| 2 | satelita | 10 szt. przy planetach | półkula, z gry widać kulę | nowy model, 5270 trójkątów |
| 3 | statek górniczy | 4 szt. | łazik na kołach lecący w próżni | nowy model, 5766 trójkątów |
| 4 | Duch Słońca | każde użycie Q | 57 siatek bladych wstęg, bez głowy i tułowia | nowy ptak, 9800 trójkątów, 1 draw call |
| 5 | osadnicy | 10 w każdej osadzie | jedna sylwetka na planetę | 3 sylwetki na planetę |
| 6 | stado | 7–13 przy każdej osadzie | identyczne sztuki | dorosły, młode, przywódca |
| 7 | Lewiatan | boss | jednolita szorstkość 0,42, prawie czarne łuski | nowe tekstury, ta sama siatka |
| 8 | Łuk Gwiezdny | broń | akceptowalny (proceduralny, `motion/astral-bow.js`) | bez zmian |
| – | stacje, brama, statek matka, myśliwiec, architektura osad | | wyglądają dobrze | bez zmian |

Pliki: `assets/forge/{freighter,satellite,miner,sun_spirit,npc_nemea,npc_sarga,npc_velin,animal_herd,leviathan}`; liczby i lista zmian w `meta.json` każdego modelu. Test: `test/forge/forge3.cjs`.

## Drapieżnik Nemei (27.12.2026)

`assets/forge/predator_nemea/predator_nemea.glb` (1197 KB, 17 746 / 5 194 / 1 560 trójkątów, 41 kości, 30 klipów, 4 mapy 1024) zastępuje `mob_raider` i `mob_brute` w roli dzikiego drapieżnika na planecie z dżunglą. Audyt wszystkich stworzeń: `docs/CREATURE-AUDIT.md`.
