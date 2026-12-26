# Płynność i dopracowanie (26.12.2026)

Baza porównań: **ead6ed9**, stan końcowy: **b3ee435**. Sprzęt: RTX 5060 Laptop (sterownik 616.92), Chrome 159, 1600×900, zasilacz. Bez wdrożenia, bez wypychania, bez płatnych usług.

## 1. Zacięcia: przed i po
**Pomiar końcowy, b3ee435.** Pięć par na przemian, z odwracaną kolejnością, każdy przebieg w świeżej przeglądarce, to samo ziarno losowe i te same wejścia. Mediana, w nawiasie najmniejsza i największa wartość. Narzędzie wypisuje najdłuższą klatkę dopiero powyżej 33 ms.

| Scena | Wersja | Najdłuższa klatka (ms) | Klatki > 50 ms | Śr. kl./s |
|---|---|---|---|---|
| Wejście do osady i spacer | przed | 83 (83–104) | 3 (3–5) | 98 (94–105) |
| | po | **42 (42–49)** | **0** | 97 (94–99) |
| Obrona osady | przed | 139 (118–160) | 2 (1–4) | 93 (86–94) |
| | po | **poniżej 33 (do 35)** | **0** | 85 (80–89) |
| Lewiatan, trzy fazy i śmierć | przed | 77 (69–104) | 2 (2–3) | 110 (108–120) |
| | po | **35 (do 35)** | **0** | 105 (100–107) |

**Pomiar wcześniejszy, kod 12df326.** Ta sama metoda, ale komputer pracował wtedy wyraźnie wolniej, także w wersji bazowej (przyczyna nieustalona). Dlatego porównuj tylko wiersze z tej samej tabeli.

Pięć przebiegów na wersję, na przemian, każdy w świeżej przeglądarce, to samo ziarno losowe i te same wejścia. Mediana, w nawiasie najmniejsza i największa wartość.

| Scena | Wersja | Najdłuższa klatka (ms) | Klatki > 100 ms | Klatki > 50 ms | Śr. kl./s |
|---|---|---|---|---|---|
| Wejście do osady i spacer | przed | 187 (146–382) | 5 (3–6) | 16 (14–20) | 58 (56–66) |
| | po | **62 (55–63)** | **0** | **2 (2–4)** | 56 (52–64) |
| Obrona osady | przed | 333 (306–570) | 1 (1–2) | 5 (4–5) | 56 (50–64) |
| | po | **43 (36–49)** | **0** | **0** | 50 (42–60) |
| Lewiatan, trzy fazy i śmierć | przed | 195 (173–514) | 4 (2–6) | 8 (7–10) | 70 (64–73) |
| | po | **49 (41–63)** | **0** | **0 (0–2)** | 66 (59–69) |

Powtórzenie: `node tools/bench/przyciecia.cjs <url> wszystkie --runs=5` (`--trace` rozbiera długie klatki, `--gl` pokazuje wysyłki na kartę).

Kontrola drugim narzędziem (Chrome DevTools MCP, okno Chrome, obrona osady): przed 167–382 ms, po 28–42 ms w 8 z 9 przebiegów.

### Czego te pomiary nie rozstrzygają
- **Jeden przebieg z dziewięciu w DevTools MCP był zły**: pięć klatek 160–313 ms, a na końcu przeglądarka zamknęła kartę i ślad przepadł. Osiem następnych było czystych. Przyczyny nie ustalono.
- **Średnia liczba klatek jest nieco niższa niż przed zmianami:** obrona 93 → 85, Lewiatan 110 → 105, osada bez różnicy. Wcześniejsza seria pokazała ten sam kierunek (56 → 50, 70 → 66), więc to raczej nie szum. W pomiarze stanu ustalonego w odwracanej kolejności (cztery pary) osada miała 14,2–19,0 ms pracy procesora wobec 13,4–17,8 ms przed zmianami. Profil nie wskazuje żadnej funkcji, która by za to odpowiadała. Usunięto zacięcia, nie podniesiono średniej.
- Największy znany stały koszt w osadzie, obecny także przed zmianami: promienie kamery sprawdzające ściany budynków (`camBuildings`), ok. 10% pracy procesora.

## 2. Przyczyny i poprawki
| Przyczyna | Zacięcie | Poprawka | Gdzie |
|---|---|---|---|
| Pierwszy element `<audio>` (muzyka) każe Chrome spisać sprzętowe kodery wideo: ok. 6 s, w tym czasie proces GPU potrafi stanąć | 120–370 ms w losowej chwili walki | cicha próbka na początku wczytywania | `index.html` |
| Pierwsze użycie stylu HTML (gradienty, filtry, kreski SVG): Chrome buduje potok graficzny | 100–390 ms | style malowane w menu, znacznik celu, pasek życia i celownik łuku na prostszych kształtach | `motion/ui-warm.js`, `motion/vitals.js`, `index.html` |
| Numery kości jako liczby całkowite: Direct3D buduje drugi wariant shadera przy pierwszym rysowaniu | 75–110 ms na rodzaj postaci | te same liczby jako Float32 | `motion/warmup.js` |
| Rozstawianie roślin i pasów odległych w jednej klatce | ok. 100 ms | praca w porcjach; stary układ stoi, aż nowy jest gotowy. Gęstość bez zmian | `motion/habitat.js`, `motion/horizon.js` |
| Kule otaczające i klony postaci liczone przy pierwszym rysowaniu | 30–80 ms | liczone po wczytaniu, po 3 ms; zapas trzech egzemplarzy | `motion/cast.js` |
| Naprawa skóry Lewiatana w klatce przyzwania | do 100 ms | wykonana wcześniej w tle | `motion/pantheon-skin.js`, `free.js` |
| Pierwsze pytania o uniformy programu | 50–100 ms łącznie | po klatce, po trochu | `motion/warmup.js` |
| Tekstury i siatka miecza wysyłane przy pierwszym ciosie | 25–40 ms | jedna tekstura na klatkę po starcie | `motion/warmup.js` `stage()` |

Odśmiecanie pamięci, mapy cieni i miksery animacji nie były przyczyną żadnej z rozebranych długich klatek.

## 3. Błąd znaleziony po drodze
Pierwsza wersja zmiany numerów kości psuła wczytywanie modeli najeźdźców, osiłków i strażników: wyjątek był połykany, a gra rysowała postacie zastępcze. Wykrył to test zasad walki. Błąd naprawiono przed scaleniem, wszystkie liczby z tabeli zmierzono po naprawie, a nieudany model zgłasza teraz błąd. Pilnuje tego nowy test `osada/obsada`.

## 4. Przejścia ruchu
Miara: największe odejście obrotu ciała lub kości od płynnego ruchu w jednej klatce, w stopniach, przy 30 / 60 / 120 Hz.

| Przejście | Przed | Po |
|---|---|---|
| Cios w odwrocie (obrót ciała) | 86,7 / 33,3 / 9,8 | 31 / 14,7 / 7,2 |
| Bieg bokiem i cios (obrót ciała) | 43,3 / 16,7 / 7,2 | 31 / 14,7 / 7,2 |
| Walka w biegu (przedramię) | 84,1 / 69,9 / 35 | 57,1 / 24,1 / 15,7 |

Reakcja na klawisz bez zmian (jedna klatka). Sprint i stop, zwrot przód–tył, cios i unik, zmiana broni w biegu, lądowanie w sprint, lot i cios oraz zawis i tarcza już wcześniej mieściły się w limitach; obejrzano je klatka po klatce i zostawiono. Osiem nowych scen jest w stałym zestawie `kinetic/transitions`. Wersja bazowa tego zestawu nie zalicza.

## 5. Miecz, promień, kamera
- **Miecz:** grubość ostrza bez zmian. Jaśniejsza stal na krawędziach, ciemniejsza płaszczyzna, cienki kanał energii, słabsze świecenie w spoczynku. Arkusz z 12 stron bez poświaty: `node tools/qa/klinga.cjs URL plik.jpg`.
- **Promień słoneczny:** częściowo zakrywa tło, zamiast tylko się do niego dodawać, i jest węższy przy dłoni. Jasność w obszarze bohatera: SARGA 174 → 164 i 165 → 156, VELIN 109 → 103 i 102 → 90 (skala 0–255). Na czarnym tle jasność jest zbliżona do dawnej.
- **Kamera:** klawisz **0**, panel Grafika albo `?kamera=`. Przy celowaniu wszystkie ustawienia schodzą się do dawnego kadru.

| Ustawienie | Wysokość postaci w kadrze (postój) | Do czego |
|---|---|---|
| kinowa | 43% | blisko, przez ramię |
| zbalansowana (domyślna) | 33% | eksploracja; w locie dawna odległość |
| taktyczna | 18% | dużo terenu |
| dawna | jak w ead6ed9 | porównania |

W rozmowie obowiązuje zawsze dawny kadr, bo do niego ustawiano ujęcia dialogów.

**Znana wada, obecna też w ead6ed9:** przy ścianie domu kamera potrafi na 0,2–0,3 s podejść do 4,4 j. od bohatera (2 z 24 sprawdzonych kierunków, tak samo w obu wersjach). Widać to w nagraniu `kamera-czysta`.

## 6. Niestałe wyniki testu floty
`flota/ekosystem` padał losowo, także w wersji bazowej (3 z 10 ziaren). Przyczyny:

| Przyczyna | Rodzaj | Poprawka |
|---|---|---|
| Test stawiał bohatera za krawędzią mapy, gdzie pustka Boötes go zabija, a wskrzesza zegar rzeczywisty | test | bohater czeka przed krawędzią; dodana asercja, że żyje |
| Rajd leciał na wprost przez planetę i był spychany na jej powierzchnię (do 3696 j. od szyku w próbie) | gra | wolny kierunek nadlotu; po zmianie najwyżej 53 j. |
| Nowy rajd brał za cel wrak z poprzedniej walki i skakał za nim dziesiątki tysięcy j. | gra | dobijanie wraku tylko do 12 000 j. |
| Statki bez napędu, które dryfują do 150 s, nie były przywracane przed pomiarem szyku | test | cały konwój sprawny na początku bloku |

Istniejących asercji nie zmieniono. Po poprawkach 40 z 40 prób z różnymi ziarnami.

## 7. Testy na końcowym kodzie (b3ee435)
| Zestaw | Wynik |
|---|---|
| Pełna regresja, 204 testy, 4 naraz | **204/204**, bez powtórek |
| Kampania floty, 30 ziaren × 30/60/120 Hz | **90/90** |

## 8. Nagrania (`qa-out/plynnosc/`, poza gitem, 1920×1080)
Prawdziwa gra bez montażu; obok każdego filmu `.json` z listą ułatwień i czasami klatek. Żadne z wymienionych nie ma klatki powyżej 50 ms. Pliki `kamera`, `obrona` i `promien` to pierwsze, wadliwe ujęcia (panel narzędzi w kadrze, spadanie z nieba).

| Plik | Treść |
|---|---|
| przejscia | sprint i stop, zwrot, ciosy w odwrocie i z boku, unik, walka w biegu, zmiana broni, lądowanie; końcówka w tempie 25% |
| lot | przelot i cios, zawis i tarcza |
| miecz | miecz bez poświaty z czterech stron, kombinacja, tempo 25% |
| promien-sarga, promien-velin | trzy odmiany promienia na jasnych planetach |
| kamera-czysta | cztery ustawienia przełączane w biegu |
| obrona-czysta | obrona osady od pierwszej chwili najazdu |

Powtórzenie: `SCENY=./sceny-dopracowanie.cjs node tools/qa/nagraj.cjs "<url>/?dev=1" <scena> plik.mp4` (`kamera` i `obrona` bez `?dev=1`).
