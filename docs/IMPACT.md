# IMPACT: walka, animacja i efekty

Stan na 31.12.2026, gałąź `impact`, kod gry `fff4471`, punkt odniesienia `cc6a64c` (tag `baza-impact`). Wyniki testów i wydajności: [MERIDIAN-HANDOFF.md](../MERIDIAN-HANDOFF.md) §6.

## Jak to działa

| Obszar | Plik | Zasada |
|---|---|---|
| Zdarzenie uderzenia | `motion/impact.js` (`F.impacts`) | jedno zdarzenie na każdy potwierdzony kontakt: punkt, kierunek ostrza, normalna, prędkość, materiał, masa celu. Zatrzymanie, reakcja, kamera, dźwięk i ślady podpinają się przez `F.impacts.on` |
| Zatrzymanie | `stopClock` w `motion/impact.js` | lekkie 25–40 ms, ciężkie 45–70, kończące 60–85, naładowane 75–110, idealna parada 55–85. Staje tylko klip bohatera i trafione ciało; świat, kamera, wejście i render idą dalej |
| Ochrona przed kumulacją | `BUDGET` .13 s, `RECOVER` .22 s/s | przy wielu celach liczy się najdłuższe zatrzymanie, nie suma. Pudło nie zatrzymuje |
| Cięcia | `tools/blender/forge_sword.py` → `motion/sword-moves.glb`, `sword-air.glb` | miednica wyprzedza barki o 30 ms, głębszy zamach, dobieg za cel. Czas trafienia i tor klingi w chwili trafienia bez zmian |
| Reakcje wrogów | `motion/deaths.js`, `creature.js`, `flyer.js`, `trooper.js` | klip według prawdziwego kierunku i wysokości cięcia, drżenie pod zatrzymaną klingą, zachwianie lotników. Wytrącony wróg zawsze gra klip trafienia, także gdy przed ciosem biegł |
| Światło ostrza | `motion/vfx/trail.js`, `core.js`, `impacts.js`, `shock.js` | geometria smugi z prawdziwego toru klingi; reset po mrugnięciu, teleporcie i zmianie broni |
| Słoneczne Pęknięcie | `motion/solar-rupture.js` (`F.rupture`) | przytrzymane G na ziemi; obrażenia idą razem z czołem pęknięcia, każdy cel obrywa raz; wszystko z puli |
| Prześwit | `motion/see-through.js` | wróg lub mieszkaniec stojący między kamerą a bohaterem rozsiewa się w punkty i zostaje słabo widoczny. W rozmowie wyłączone |
| Kamera | `motion/combat-feel.js` (`kick`, `cameraKick`) | tłumiony impuls w kierunku ciosu, taki sam przy 30, 60 i 120 Hz; siłę ustawia suwak „Wstrząsy kamery” w pauzie |
| Dźwięk | `motion/step-audio.js` | warstwy z istniejących nagrań i syntezy: bas, plazma, wybrzmienie; w próżni bez wybrzmienia |
| Pogoda | `motion/daylight.js` | burza i ulewa zabierają światło nieba |

Nowej biblioteki cząstek nie dodano; pomiar i uzasadnienie: [VFX-NARZEDZIA.md](VFX-NARZEDZIA.md).

## Skutki dla rozgrywki

- Cios kończący na zwykłym wrogu daje zachwianie: 0,3 s wytrącenia i odrzut.
- Słoneczne Pęknięcie to nowy atak: 4 obrażenia, ostatni wybuch 6,5, odnowienie 7 s, zasięg do 128 j.
- Obrażenia i czasy dotychczasowych cięć się nie zmieniły.

## Narzędzia

- Jeden cios, ten sam co do klatki w każdej wersji gry: `node tools/qa/cios.cjs URL KATALOG --move Crown --foe zbir`; `--dzwiek 1` dodaje ścieżkę dźwiękową.
- Sceny odbiorcze: `SCENY=./sceny-impact.cjs node tools/qa/nagraj.cjs URL <scena> plik.mp4`. Nagrywaj na zasilaczu i bez innych zadań: obciążenie obok dawało klatki do 160 ms, których gra sama nie ma.
- Szczelina Słonecznego Pęknięcia wraca do linii celowania i rani też w przerwach między wybuchami; w ostatnich 26 j. rani tylko końcowy wybuch (6,5). Każdy cel obrywa raz.
- Testy: `walka/pekniecie`, `walka/wejscie`, `walka/drapieznik`, `osada/podmiana-domow`, `nova/vfx-leaks`, `nova/combat-feel`.
