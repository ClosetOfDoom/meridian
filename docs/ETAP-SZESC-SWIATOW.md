# Etap „Sześć światów i walka w powietrzu” (od 28.12.2026)

Zlecenie Filipa z 28.12.2026, baza b67058c (tag `punkt-zywe-swiaty`, kopia `_archiwum/punkty/meridian-b67058c.bundle`). Poprzednich plików, nagrań i paczek nie usuwamy.

**Zasady:** tylko subskrypcja Claude Team; bez płatnych API i generowania modeli; najwyżej dwóch agentów naraz; bez deployu i pusha; zapis gry i dotychczasowe mechaniki zostają; dużo Blendera; efekt ocenia się w wyrenderowanej grze. Nie osłabiać asercji. Nie generować muzyki ani głosów, nie zmieniać ścieżki dźwiękowej.

Stan: `[ ]` nie ma, `[~]` częściowo, `[x]` jest i sprawdzone. Aktualizuje integrator.

## 1. Światy (NEMEA to najniższy dopuszczalny poziom; żadnego przekolorowywania tych samych roślin)
- [x] ZIELONA, pradawny las strefy umiarkowanej: ogromne liściaste drzewa, ruiny w mchu, paprocie i kwiaty, rzeki i wodospady, polany, górskie jeziora, leśne osady, poranna mgła, spokojne stada
- [x] NEMEA, pierwotna dżungla: odsłonięte korzenie, liany, warstwowe korony, burze, świecące organizmy nocą, drapieżniki terytorialne, osady na palach, bagna i zalany las
  - bagno, osada na palach, Zatopiony Idol, Powalony Pradziad, Wieże Gniazd, nocna poświata; testy `wild/nemea-*`, `osada/pale`. Słabsze: skała wodospadu, daleka trawa i płyty ziemi zostały uproszczone, w głębi lasu noc jest ciemna, wygląd osady zniszczonej i odbudowy nieobejrzany
- [x] LODOWA, świat lodowców: popękany lód, zamarznięte wodospady, ośnieżone iglaste, śnieg niesiony wiatrem, jaskinie lodowe, zorza, zwierzęta w futrach, ślady i odkształcany śnieg, śliska powierzchnia
  - tajga, śnieżne pole, lodowiec, grota z pogłosem, zamarznięty wodospad, szkielet lewiatana, zorza; testy `wild/lodowa-*` (cztery) i kadry obejrzane
- [x] PIASKOWA, cywilizacja pustyni: kaniony, skały rzeźbione wiatrem, warstwowe klify, wielkie wydmy, łuki, oazy i podziemne źródła, rośliny pustynne, opuszczone budowle, wędrujące stada, burze piaskowe
  - cztery krajobrazy, cztery miejsca, 870 masywów, burza piaskowa, wędrówka stada; testy `wild/piaskowa-*`
- [x] SARGA i VELIN: własna ekologia, geologia, pogoda, stworzenia i architektura, zgodne z istniejącą fabułą
  - VELIN jest: torfowiska, las skrzypów, smoczy gaj, latarnia, bazaltowe organy, parujące tarasy, mgła i deszcz; testy `wild/velin-*`
  - SARGA jest: popiół i lawa, miedziaki i żarniki, katedra bazaltowa, stożek ze studnią, osada z kopułami; testy `wild/sarga-*` (cztery). Słabsze: stożek z zewnątrz wygląda jak kopiec, proste latarnie
- [x] Na każdej planecie co najmniej trzy odległe od siebie miejsca warte odkrycia (18)
  - LODOWA, VELIN i po 3, ZIELONA 4 (Pramatka, Milczący Akwedukt, Lustro Nieba, Wiszący Gród z mieszkańcami), PIASKOWA 4, SARGA i NEMEA po 3; razem 20

## 2. Studio stworzeń
- [~] Audyt wszystkich zwierząt i wrogów
  - `docs/CREATURE-AUDIT.md`; bossowie i strażnicy też; śmierć Fenrira i Apepa, test `walka/bossy`
- [~] Rodziny szkieletów: duże i małe czworonogi, latające, wężowe, wodne, dwunożne, ciężko opancerzone
  - są: czworonogi, latające, wężowe i wodne (strumieniec), dwunożni i ciężko opancerzeni (zbir, brutal; `walka/najezdzcy`)
- [ ] Każdy ważny gatunek: sylwetka, chód, żerowanie, reakcja na zagrożenie, kontakt z otoczeniem, ataki, reakcje na cios z kierunku, śmierć albo obezwładnienie
- [x] Różnice osobników: wiek, wielkość, barwa, znaki, temperament
  - także wiek drapieżników, strumieniec i wij próżni; temperament działa tylko w spokoju (`walka/osobniki`). Słabsze: różnice wieku drapieżników są subtelne

## 3. Walka w powietrzu
- [~] cięcia kierunkowe, serie, ataki zachowujące pęd, pościg, krótkie mignięcia, przechwycenie, uniki z obrotem, ruch obronny pierścienia, parady, nurkowanie, przejścia powietrze–ziemia, podbicie z ziemi w powietrze
  - c0a7ede, test `walka/powietrze`; brak jeszcze nagrania
- [x] jeden czytelny system celu: ekran, odległość, widoczność, zagrożenie, przewidywanie ruchu, dotychczasowy cel, zasłonięcie, ręczny wybór; bez przeskakiwania na obce cele
- [~] każda broń: zgodny obraz, kolizja i obrażenia
  - `docs/ZGODNOSC-BRONI.md`, test `walka/zgodnosc`; otwarte różnice opisane w dokumencie czekają na decyzję właściciela

## 4. Odczucie ciosu
- [~] zatrzymanie, impuls kamery, odrzut broni, zachwianie wroga, cząstki wg materiału, światło, fala, ślad na powierzchni, odłamki, dźwięk; różnice: ciało, pancerz, skała, lód, drewno, tarcza, statek, powierzchnia planety
  - odrzut łuku, promienia i wiązki (tylko kamera), strzały poruszają wodę, grunt i osadę; różnice materiałów w `nova/combat-feel`
- [x] dostępność: wstrząsy kamery, rozmycie ruchu, błyski (suwaki w pauzie i w panelu grafiki)

## 5. Fizyka otoczenia
- [~] drzewa łamiące się w miejscu trafienia i padające w kierunku ciosu, gałęzie, skały do rozbicia, rośliny i woda, ślady w błocie i śniegu, trwałe ślady na powierzchniach, kratery zgodne z pędem, fala uderzeniowa, reakcja budowli; Rapier tylko blisko
  - drzewa i las (`walka/lamanie`, `walka/lamanie-las`), woda i budowle (`osada/wstrzas`), ślady w śniegu (`wild/odciski`); bez pomiaru na wolnej maszynie

## 6. Ultra
- [x] sprawdzić, czy 144 kl./s to granica ekranu; zmierzyć rzeczywisty zapas CPU i GPU
  - tak, to synchronizacja z ekranem. 28.12, 1080p, zasilanie z sieci, GPU mediana/p95 ms, Wysoka → Ultra: dżungla 7,0/9,7 → 8,6/11,3; osada 8,3/11,1 → 9,9/11,2; walka 10,6/13,9 → 11,8/17,9; Lewiatan 5,1/7,5 → 5,9/9,1
- [~] preset Ultra: 1080p, RTX 5060 Laptop, stabilnie 60+ kl./s; „Wysoka” bez zmian wydajności
  - 29.12, wolna maszyna, z NEMEĄ, 5f78633, klatka med/p95/p99 ms: Ultra dżungla 7,0/13,9/20,8, walka 13,9/14,0/14,1, osada 13,8/14,0/14,0, lot 6,9/7,1/7,1, zniszczenia 6,9/7,1/13,8, Lewiatan 6,9/7,0/7,1. 4K: Ultra 27,8–34,7 (ok. 29–36 kl./s), Wysoka 13,9–20,8
  - „Wysoka” kontra b67058c: mediana bez zmian (7,0), ale CPU dłużej o ok. 1,1–1,3 ms, GPU o 0,4–1 ms (dżungla, walka, osada), więc w walce p95 7,1 → 13,9: część klatek nie mieści się w 144 Hz
  - sprawdzone i odrzucone: pomijanie macierzy nieruchomych obiektów (80% przeliczeń mniej, bez zysku w pomiarze)
  - GPU mieści się w 16,7 ms (w walce p95 17,9). Klatka w walce: p95 21 ms na obu ustawieniach, ogranicza procesor; pomiar przy pracujących agentach (CPU 58%), do powtórzenia na wolnej maszynie
- [x] widoczność bohatera na LODOWEJ i VELINIE
  - jasność bohater/tło (0–255), lot pod słońce: LODOWA 222/230 → 140/209, VELIN 118/205 → 68/205. Przyczyną była poświata jasnego nieba, nie sama mgła; test `wild/widocznosc`

## 7. Dźwięk
- [~] przestrzeń, tłumienie, pogłos, kroki wg materiału, wiatr, las, zwierzęta, wodospady, pod wodą, miecz, trafienia, pierścień, bliskość bossa i czarnej dziury, miks adaptacyjny, przejście atmosfera–próżnia
  - `motion/acoustics.js`: pogłos, woda, próżnia, wodospady, zwierzęta, tętno bossa, miks; testy `dzwiek/akustyka`, `dzwiek/kroki`. Sprawdzone pomiarem poziomów, nie odsłuchem

## 8. Odbiór
- [~] `biosfera/fleet` bez losowych porażek (48/48; przyczyną był pomiar granicy widoczności od punktu startu zamiast od bohatera); pełna regresja i flota na końcowym kodzie
- [ ] porównania przed/po; nagrania: sześć światów, zwierzęta, walka na ziemi, walka w powietrzu, zniszczenia, wejście i wyjście z atmosfery, boss, Ultra obok Wysokiej
- [ ] paczka do grania i raport: co jest, co częściowo, czego nie ma, wydajność, wady, następne kroki
