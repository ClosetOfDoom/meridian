# MERIDIAN – kierunek dźwięku i muzyka adaptacyjna

Stan na 24.12.2026. Lista utworów i wymagania dla nagrań: [SOUNDTRACK-MANIFEST.md](SOUNDTRACK-MANIFEST.md).

## Kierunek
Melancholijny dark synthpop i darkwave, hipnoza melodic techno, w walce ciężar industrialnego drumstepu; okazjonalnie odległe wokalizy. Motyw rozpoznawalny w pierwszych sekundach. Bez korporacyjnej elektroniki, trailerowej orkiestry, długich wstępów i stałego maksimum energii. Muzyki nie syntezuje kod gry.

## Co było
- Pięć nagrań w `assets/music` (theme, cruise, battle, final, victory; w repo od 6179b65, autor i licencja niezapisane) i osobna muzyka intra. Reszta dźwięków to synteza w `game.js` (SFX), dwa pliki efektów, 12 narracji intra i 9 głosów postaci.
- `mus.js`: pięć stanów, przejście 2,4 s, elementy `<audio>` poza szynami gry. Zwykła walka ze statkami, prędkość, planety i zniszczenie planety nie zmieniały muzyki.

Zmierzone słabości (ffmpeg, nie odsłuch):
| Utwór | Głośność | Problem |
|---|---|---|
| theme | −12,8 LUFS | pierwsze 5 s ok. −45 dB, pełna energia dopiero po 40 s |
| battle | −11,1 LUFS | wygasa od 111. s do −71 dB: dziura przy każdym zapętleniu |
| final | −13,7 LUFS | sekunda ciszy w 43. s, wygaszenie od 117. s |
| cruise, victory | −12,7, −12,1 LUFS | wygaszony koniec, szczyty przy 0 dBFS |

## Jak działa teraz (`motion/music/`)
| Plik | Rola |
|---|---|
| `game-state.js` | tylko odczyt gry: prędkość, dopalacz, atakujący wrogowie i ich odległość, otrzymane obrażenia, faza bossa, rozcięcie i narodziny planety, rozmowa, pauza |
| `logic.js` | 22 stany z priorytetem, histerezą i czasem przejścia; napięcie 0–1; wybór utworu (test w node) |
| `engine.js` | 4 stałe tory `<audio>` strumieniowane z sieci, przejścia równej mocy, pętla na zakładkę, ścieżki startowane w tej samej próbce |
| `index.js` | reżyser: łączy powyższe, przyciszenie, uderzenie, oddech, dźwięk lądowania, startu i wejścia w atmosferę |
| `buses.js` | szyny, limiter, limit 80 głosów syntezy, ten sam efekt najwyżej raz na 30 ms |
| `panel.js` | panel deweloperski |

Przebieg w grze:
- **Lot:** ten sam utwór; z prędkością rośnie napięcie. Dopóki nie ma ścieżek, napięcie steruje filtrem i głośnością pełnego miksu. Ze ścieżkami wchodzą kolejne warstwy.
- **Walka:** jeden bliski napastnik to COMBAT_LIGHT, kilku, okręt-matka albo duże obrażenia to COMBAT_HEAVY. Krótkie spięcie nie przełącza utworu, a po walce lot wraca do przerwanego miejsca.
- **Ładowanie miecza** zamyka filtr. **Rozcięcie całej planety:** muzyka spada do ok. 6 % na sekundę i wraca spokojnym fragmentem motywu. Statki i skały tego nie wywołują.
- **Rozmowa i pauza** przyciszają muzykę. Po dwóch pętlach spokojnego utworu 25 s samego tła.
- **Menu:** motyw zaczyna się od 28,5 s, przy następnej wizycie od 42 s.

Szyny: MASTER (F8) ← MUSIC (Muzyka), VOICE (Głosy), SFX (Efekty) ← AMBIENCE (Otoczenie), UI (Interfejs). Suwaki są w pauzie i zapisują się jak dotąd.

**Powrót do starego odtwarzacza:** `?muzyka=stara`. Włącza się też sam, gdy nowy moduł nie wystartuje. `mus.js` i nagrania są nietknięte.

**Panel:** `?audio=1` (albo `?dev=1`), F9 chowa. Lista utworów, stan, pozycja, głośności, wymuszenie stanu, napięcie, skok przed pętlę, warstwy, braki, błędy, porównanie starego i nowego początku motywu.

## Efekty dźwiękowe
| Zdarzenie | Dziś |
|---|---|
| cięcia, trafienie, łuk, promień, czarna dziura, wybuchy statków, ryk Lewiatana | synteza `SFX`; wybuchy i trafienia mają miejsce w przestrzeni tam, gdzie kod używa `AU.at` |
| lądowanie, start z planety, wejście w atmosferę, plusk | dodane w tym etapie (wcześniej cisza; plusk grał jako zwykłe trafienie) |
| parowanie, Duch Słońca, kroki, rzeka, wiatr, ptaki, alarm osady | były, bez zmian |
| rozcięcie planety | synteza `boom`; do zastąpienia nagraniem |
| interakcje z NPC | tylko 9 głosów postaci; reszta bez głosu |

Największy zysk dałyby nagrania zamiast syntezy: rozcięcie planety, Lewiatan, trafienia miecza, promień, cięciwa.

## Konektory (sprawdzone 24.12.2026, tylko odczyt)
- **ElevenLabs:** połączony, umie mowę, efekty i muzykę. W sprincie GODLIKE powstały trzy próbki po 45 s (1012 kredytów z zatwierdzonych 2000).
- **Suno, FAL:** brak konektora w tej sesji.
- **Lokalne nagrania:** sprawdzone repozytorium i folder Pobrane; szkiców Afterglow i Event Horizon tam nie ma.

## Testy
`muzyka/logika.mjs` (stany bez przeglądarki), `muzyka/muzyka.cjs` (poziomy sygnału w działającej grze), `muzyka/sciezki.cjs` (import i warstwy na sygnale testowym). Testy mierzą poziomy, nie jakość: **miks i przejścia wymagają odsłuchu.**

## Ograniczenia
- BPM dotychczasowych nagrań nieznane, więc zmiana na takcie działa dopiero dla utworów z podanym BPM.
- Ścieżki łącznie do 200 s (4 warstwy po maks. 50 s), bo są dekodowane do pamięci. Dłuższe grają jako pełny miks.
- Muzyka intra nadal w `intro.js`. Odtwarzacz dla gracza odblokowywany eksploracją: niezrobiony.
