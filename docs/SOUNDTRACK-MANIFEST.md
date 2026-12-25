# MERIDIAN – manifest ścieżki dźwiękowej

Album roboczy: *The Celestial Age*. Źródłem danych dla gry jest `assets/music/soundtrack.json`; ten plik opisuje, co dostarczyć i jak dodać.

## Decyzja Filipa (24.12.2026)
Odrzucone, nie importować: *Meridian Afterglow*, *Meridian Event Horizon*, *Meridian Ostatnie Słońce*, *Meridian Orbita*. Tytuły 01, 03 i 20 poniżej to tylko nazwy miejsc w grze, nie te nagrania. Lista zostanie ułożona od nowa po wyborze kierunku (próbki A, B, C w `qa-out/godlike/muzyka-proby/`).

## Utwory do dostarczenia (stan 24.12.2026: brak wszystkich 20 plików)
Dopóki pliku nie ma, stan gra dotychczasowe nagranie, bez zapytań do sieci. Dodany utwór przejmuje swoje stany sam.

| Nr | Tytuł | id | Gatunek | BPM | Stany |
|---|---|---|---|---|---|
| 01 | Afterglow | `afterglow` | Dark synthpop | 118 | MAIN_MENU |
| 02 | The Last Sun | `the-last-sun` | Cinematic electronica | – | PROLOGUE |
| 03 | Event Horizon | `event-horizon` | Dream techno | 136 | SPACE_BOOST, DANGER |
| 04 | Golden Velocity | `golden-velocity` | Progressive synthwave | – | HYPERSPEED |
| 05 | Gardens of Nemea | `gardens-of-nemea` | Organic electronica | – | PLANET_EXPLORATION (NEMEA, ZIELONA) |
| 06 | Sands of a Dead God | `sands-of-a-dead-god` | Oriental dark techno | – | PLANET_EXPLORATION (PIASKOWA, SARGA) |
| 07 | Frozen Memories | `frozen-memories` | Ethereal ambient | – | PLANET_EXPLORATION (LODOWA) |
| 08 | A Thousand Civilizations | `a-thousand-civilizations` | Atmospheric electronica | – | SETTLEMENT, DISCOVERY |
| 09 | The Hunter | `the-hunter` | Dark electro | – | COMBAT_LIGHT |
| 10 | Solar Execution | `solar-execution` | Darksynth | – | COMBAT_HEAVY (na ziemi) |
| 11 | Photon Rush | `photon-rush` | Drum and bass | – | COMBAT_HEAVY (w powietrzu) |
| 12 | Gravity Is a Lie | `gravity-is-a-lie` | Experimental techno | – | DANGER |
| 13 | Mouth of the Void | `mouth-of-the-void` | Dark ambient | – | BOSS_INTRO |
| 14 | Devourer of Stars | `devourer-of-stars` | Industrial drumstep | – | BOSS_PHASE_ONE, BOSS_PHASE_TWO |
| 15 | The Worldbreaker | `the-worldbreaker` | Cinematic bass | – | PLANET_DESTRUCTION |
| 16 | Genesis | `genesis` | Ethereal techno | – | PLANET_CREATION |
| 17 | What Remains of Us | `what-remains-of-us` | Melancholic electronic | – | AFTERMATH |
| 18 | Before the First Light | `before-the-first-light` | Neo-classical synth | – | NARRATIVE_REVELATION |
| 19 | Eternal Eclipse | `eternal-eclipse` | Hybrid dark electronic | – | BOSS_FINAL_PHASE |
| 20 | Afterglow – Reprise | `afterglow-reprise` | Nostalgic synthwave | – | ENDING |

*The Last Sun*: prolog ma dziś własną muzykę w `intro.js`, więc sam import go nie podmieni.

## Dotychczasowe nagrania (zastępstwo)
| Tytuł | Plik | Pętla | Stany |
|---|---|---|---|
| Motyw przewodni (dotychczasowy) | `theme.mp3` | 28–117 s | MAIN_MENU, AFTERMATH, NARRATIVE_REVELATION |
| Lot (dotychczasowy) | `cruise.mp3` | 1.5–116.5 s | SPACE_IDLE, SPACE_CRUISE, SPACE_BOOST, HYPERSPEED, ATMOSPHERIC_ENTRY, PLANET_EXPLORATION, SETTLEMENT, DISCOVERY, DANGER, COMBAT_LIGHT, PLANET_CREATION |
| Walka (dotychczasowy) | `battle.mp3` | 27–109.5 s | COMBAT_HEAVY, BOSS_INTRO, BOSS_PHASE_ONE, BOSS_PHASE_TWO |
| Finał (dotychczasowy) | `final.mp3` | 44.5–115.5 s | BOSS_FINAL_PHASE |
| Zwycięstwo (dotychczasowy) | `victory.mp3` | 30–83.5 s | ENDING |

Autor i licencja tych pięciu nagrań nie są zapisane w repozytorium. Trzeba je potwierdzić przed publikacją albumu.

## Jak dodać utwór
```
node tools/audio/import.mjs "Afterglow.wav" afterglow --composer "…" --license "…" --bpm 118
node tools/audio/import.mjs "EH-bas.wav" event-horizon --composer "…" --license "…" --stem bas:0.3:0.5
```
- Narzędzie mierzy głośność, wyrównuje do -14 LUFS, pomija ciszę na końcach, koduje do MP3 192 kb/s i wpisuje utwór do manifestu. Oryginału nie zmienia. `--dry` tylko mierzy, `--loop start,koniec` ustawia pętlę ręcznie.
- `--stem nazwa:od:pełna`: warstwa wchodzi przy napięciu „od”, w pełni gra przy „pełna”. Potrzebny jest też pełny miks.
- Potem odsłuch w `?audio=1`: szew pętli („przed pętlą”) i przejścia.

## Czego potrzebuję od nagrań
- WAV 44,1 lub 48 kHz, stereo, szczyt najwyżej −1 dBTP, bez wygaszenia na końcu.
- 90–180 s; motyw rozpoznawalny w pierwszych 3–5 s. Szkice 40 s wystarczą do próby w grze.
- BPM i miejsce pętli na granicy taktu.
- Dla lotu i walki ścieżki: pad, bas, perkusja, melodia. Równa długość, do 50 s, ten sam start.
- Autor i prawa do użycia w opublikowanej grze.

Kolejność o największym wpływie: menu, lot (ze ścieżkami), Solar Execution (walka), Devourer of Stars (Lewiatan), What Remains of Us (po zniszczeniu planety).
