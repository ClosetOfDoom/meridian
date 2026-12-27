# Audyt sterowania

Stan wyjściowy: b732cc5. Źródło: wszystkie nasłuchy `keydown`, `keyup`, `mousedown`, `wheel` i odczyty `keys.*` w game.js, free.js, atlas.js, intro.js, touch.js i motion/*.js. Kolumna „po zmianach” opisuje gałąź gf-input.

## 1. Klawisz, akcja, kontekst

| Klawisz | Akcja | Kiedy działa | Gdzie |
|---|---|---|---|
| Mysz | kamera; przy celowaniu 0,55 czułości | zawsze | game.js |
| LPM | cios, strzał; przytrzymany: ładowanie | swobodna gra | free.js |
| PPM | celowanie | swobodna gra | free.js |
| ŚPM | namierzenie; kółko zmienia cel | swobodna gra | motion/aim.js |
| Kółko | broń; z V odległość skały; z namierzeniem cel | jw. | free.js, gravity-grip.js, aim.js |
| W A S D, strzałki | ruch (bez przechwyconej myszy A i D skręcają) | zawsze | game.js, free.js |
| Shift (lewy, prawy) | bieg, dopalacz | zawsze | free.js, game.js |
| Ctrl (lewy) | wolny chód | na planecie | free.js |
| Spacja | krótko skok albo zawis; długo mega skok, w zawisie w górę; w rozmowie dalej | zależnie od miejsca | free.js, hover.js |
| C | w zawisie w dół; ze Stwórcą rekwizyt | dwa znaczenia | hover.js, free.js |
| T | interakcja: rozmowa, strażnik, uchodźcy, dok, sekret | gdy jest z kim | free.js, hints.js |
| E | start z planety, dok | planeta, statek | free.js |
| F | krótko parada, długo tarcza; w kampanii ogień | miecz bez celowania | style.js, aureola.js, game.js |
| F + LPM, F + PPM, F + Q | impuls, rzut pierścieniem, kopuła | przy podniesionej tarczy | aureola.js |
| V | chwyt; ze Stwórcą rodzaj planety | cel pod celownikiem | gravity-grip.js, free.js |
| V + LPM, PPM, kółko | rzut, druga skała, odległość | przy trzymanej skale | gravity-grip.js |
| X, G, Z | krok, wzniesienie, zejście | tylko Błysk, bez celowania; Z na planecie | style.js |
| Y | unik | tylko zapowiedziany atak Lewiatana | abyss.js |
| Tab | mrugnięcie na orbitę | planeta w celowniku | blink.js |
| Q | Duch Słońca | światło ponad 3% | free.js |
| 1–4, R | broń; w rozmowie 1–5 odpowiedź | swobodna gra | free.js |
| B, Shift + B | moc promienia albo rekwizyt; rodzaj planety | Bolt, Stwórca | free.js |
| 0 | ustawienie kamery | zawsze | game.js |
| I | odwrócenie osi Y | zawsze | game.js |
| M | mapa; w niej strzałki, +, −, Esc | zawsze | atlas.js |
| J, Shift + J, K | następna planeta, odpowiedź Dominium, następna osada | bez trwającej podróży | frontier.js |
| N | przewijanie doby (trzymane) | planeta eko | frontier.js |
| H, P, O, F8 | pomoc, pauza, ustawienia, wyciszenie | zawsze | free.js, game.js |
| 6, 7, 8, L, U | zadanie, obrona, czarna dziura, konwój, dżungla | dawne skróty, bez podpowiedzi | frontier.js, free.js |
| L, Enter, Spacja, Esc | intro | intro | intro.js |
| ` , 9 | narzędzia | `?dev=1`, `?yard=1` | director.js |

Razem 38 akcji do przypisania na ekranie ustawień i 5 dawnych skrótów bez miejsca na liście (6, 7, 8, L, U).

## 2. Problemy

| Problem | Skutek | Po zmianach |
|---|---|---|
| Ctrl (wolny chód) + W | zamyka kartę z grą | strona nie może zablokować Ctrl+W, T, N; jest pytanie przed zamknięciem, na pełnym ekranie Chrome oddaje klawisze grze; wolny chód można przypisać gdzie indziej albo przełączać |
| Ctrl + S, D, A, R w marszu | okna zapisu, zakładek, odświeżenie | zablokowane przy przechwyconej myszy |
| Alt+Tab przy trzymanym W albo Shift | klawisz „zostaje”, bohater leci sam | utrata okna puszcza wszystko |
| Boczny przycisk myszy | cofa stronę | zablokowany w grze, można go przypisać |
| I odwraca oś Y bez śladu, na stałe | gracz nie wie, co się stało | komunikat z nazwą klawisza |
| Shift 5 razy | okno „klawisze trwałe” Windows | bez zmian (system); Shift można przełączać albo przypisać inaczej |
| F + PPM, F + Q, V + LPM + mysz | trudne chwyty; tanie klawiatury gubią trzeci klawisz | kopuła, rzut i chwyt z koła bez trzymania; F i V można przełączać |
| X, G, Z milczą z inną bronią | wygląda jak zepsuty klawisz | koło samo wraca do Błysku; przy niedostępnych podaje powód |
| Y tylko na bossa, X na resztę | dwa klawisze uniku | klawiatura bez zmian; koło i pad mają jeden unik zależny od sytuacji |
| C i V zmieniają znaczenie ze Stwórcą | pomyłki | B robi to samo; w kole osobne, podpisane pola |
| 6, 7, 8, L, U, J | przypadkowe naciśnięcie przenosi bohatera | bez zmian (skróty miały zostać); przypisanie innej akcji je zastępuje, ekran o tym mówi |
| Kopuła, rzut, mrugnięcie, zejście, wzniesienie | nikt ich nie znajdzie bez listy pod H | koło i jedna podpowiedź przy okazji |

Nadmiarowe, ale nieszkodliwe: R, kółko i 1–4; E i T przy doku; O i P; strzałki. Zostają dla przyzwyczajonych.

Zbędne ręczne przełączanie: powrót do Błysku przed X, G, Z. Koło robi to samo; bezpośrednie skróty działają jak dotąd.

## 3. Koło zdolności: klawisz 5

- Leży obok broni 1–4, w tym samym miejscu na każdym układzie, bez znaczenia w systemie i przeglądarce. W rozmowie dalej jest piątą odpowiedzią.
- Odrzucone: Alt (menu okna, zmiana układu), Caps Lock (stan przełączany), ` (reżyser QA), klawisz obok lewego Shift (nie ma go na klawiaturach ANSI), Y, U, L, C (zajęte).
- Czas nie zwalnia: `S.slow` i `dt` wchodzą do symulacji, więc zwolnienie zmieniałoby obrażenia, fale i AI.
- Koło uruchamia zdolności tymi samymi zdarzeniami co klawisze. Koszty, odnowienia i obrażenia są te same.

## 4. Pad (układ „standard”, nazwy Xbox)

| Pad | Akcja |
|---|---|
| lewy drążek | ruch; lekko wychylony na planecie: wolny chód |
| prawy drążek | kamera; przy kole wybór |
| RT, LT | atak, celowanie |
| RB | parada, tarcza |
| LB | koło zdolności |
| A | skok, zawis |
| B | unik: krok albo unik przed Lewiatanem |
| X | interakcja; w zawisie w dół; przytrzymany na planecie: start |
| Y | chwyt; drugie naciśnięcie puszcza |
| L3, R3 | bieg do puszczenia drążka, namierzenie |
| krzyżak | góra Duch Słońca, dół wariant broni, boki broń |
| View, Menu | mapa, pauza |

Moduł wczytuje się dopiero po zgłoszeniu pada przez przeglądarkę; bez pada nie ma pętli ani odpytywania.

## 5. Czego nie ma

- Prawdziwy pad nie był sprawdzany; testy podstawiają `navigator.getGamepads`.
- Na padzie bez odpowiednika: następna planeta i osada (są w mapie), Shift + J, przewijanie doby, wybór osi Y.
- Przeglądarka nie włączy dźwięku od samego pada: potrzebne jest jedno kliknięcie albo klawisz.
- Dotyk nie ma przycisku koła; dotychczasowe przyciski dotykowe zostają.
- Przypisania obowiązują też w kampanii. Podpowiedzi w obrazkach i dialogach fabularnych mają nazwy domyślne.
