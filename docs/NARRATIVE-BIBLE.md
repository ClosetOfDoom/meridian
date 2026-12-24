# MERIDIAN – Łamacz Światów · Biblia fabuły

Stan: 23.12.2026, gałąź `sprint-chronicle`. Dokument porządkuje istniejący kanon i dopisuje to, czego brakowało. Rzeczy oznaczone **[KANON]** już są w grze (`intro.js`, `dialogues.js`, `free.js`, `motion/*`) i nie wolno ich zmieniać bez decyzji właściciela. Rzeczy oznaczone **[NOWE]** są propozycją tego sprintu; część jest już zaimplementowana w `motion/memory.js`, `motion/story-act1.js`, `motion/consequences.js`.

**Teza:** *Wszechświat pamięta wszystkie planety, które zniszczyłeś. Ty nie pamiętasz żadnej.*

---

## 1. Historia świata

**[KANON]** Na początku była Cisza. Między gwiazdami spały Konstelacje, strażnicy nocnego nieba. Potem przyszła Pustka: czarne dziury pożerały światy, aż został jeden, na granicy dnia i nocy. Na Południku Zmierzchu urodziło się dziecko bez imienia i domu. Umierające Słońce oddało mu cały ogień: zbroję ze zmierzchu i ostrze ze złotego promienia. Dziecko wstało jako władca światła, który łamie planety i połyka czarne dziury, żeby uwolnić uwięzione w nich światło. Nazwano go Meridian, Łamacz Światów (`intro.js`).

**[NOWE] Prawda, której nikt nie mówi wprost:** to nie pierwszy raz. Wszechświat żyje w cyklach. Każdy cykl kończy się tak samo: Pustka zjada światy, Słońce umiera i oddaje ogień dziecku z Południka. Ogień daje moc, ale wypala pamięć. Meridian przechodził tę drogę wiele razy i za każdym razem zaczyna bez wspomnień.

Światy nie znikają całkiem. Przecięta planeta odrasta (w grze: po rozcięciu i odbudowie, `free.js` `cleaveUpdate`, `absWait=75`), bo wszechświat odtwarza ją z pamięci. Ludzie wracają do odbudowanych dolin. Ale pamiętają ranę. Pamięć świata jest trwalsza niż pamięć bohatera: to oś całej fabuły.

**Echa** **[KANON + NOWE]** (`motion/echoes.js`, 9 ekspedycji) to fragmenty tej pamięci, przechowywane przez dziewięć Konstelacji. Każda gwiazda-matka trzyma jeden fragment przeszłości Meridiana, często taki, którego wolałaby mu nie oddawać.

## 2. Meridian

- **Wygląd [KANON]:** biała, gładka maska bez twarzy, herb zmierzch + słońce, zbroja ze zmierzchu, ostrze ze złotego promienia.
- **Czego chce:** zjednoczyć Konstelacje i pokonać Pustkę (cel gry, `goalUpdate`). Pod spodem: dowiedzieć się, kim był.
- **Czego się boi:** odpowiedzi. Każde Echo przybliża go do tego, że Łamacz Światów to nie przydomek, tylko opis.
- **Jak mówi:** mało. Krótkie zdania, bez deklaracji. Najczęściej pyta. Nie przeprasza z automatu.
- **Paradoks maski:** nie ma twarzy, którą ktoś mógłby rozpoznać, a wszyscy rozpoznają maskę. Ocaleni mówią do niego jak do kogoś, kogo dobrze znają.

## 3. Dziewięć Konstelacji i ich opiekunowie

Osobowości i drzewka rozmów są **[KANON]** (`dialogues.js`, `free.js` `BEINGS`). Fragment pamięci i sekret to **[NOWE]**. Numer Echa = indeks w `CON` (`sectors.js`) i `titles` w `echoes.js`.

| # | Konstelacja | Opiekun | Charakter (kanon) | Echo (fragment pamięci) | Co wie / co ukrywa |
|---|---|---|---|---|---|
| 0 | Wielki Wóz | **Ursa**, Gwiezdny Niedźwiedź, Pan Lodowego Tronu | zrzędliwy, ciepły pod lodem; „lód pamięta każdy krok"; zadanie: 3 próbki lodu, osłona na finał | *Bieg siedmiu ogni* | Jego Sanie wiozły światło przez noc w poprzednim cyklu. Woźnicą był Meridian. Ursa wie, że Sanie stanęły, bo woźnica zawrócił. |
| 1 | Mały Wóz | **Polaris**, Mały Niedźwiadek, Strażnik Latarni | dziecko, odważne ze strachem; „dzielność to strach plus lampa" | *Milcząca latarnia* | Latarnia raz zgasła. Polaris nie wie dlaczego. Echo pokazuje, że zgasił ją ktoś w złotej zbroi, żeby Pustka nie zobaczyła uciekinierów. |
| 2 | Wolarz | **Arktur**, Jeździec, Kupiec Wszechświata | gaduła, handlarz plotek, koń Szlak | *Serce Arktura* | Handluje z każdą stroną, także z piratami. Ma mapę światów, których już nie ma. Sprzedaje ją tylko przyjaciołom. |
| 3 | Kasjopeja | **Kasjopeja**, Królowa Gwiazd | próżna, zabawna, groźna; szuka lustra, które nie kłamało | *Złamana korona* | Lustro pękło, gdy pokazało jej, co Meridian zrobił z morzem jej świata. „Morze się jej boi", bo pamięta. |
| 4 | Orion | **Orion**, Olbrzym Pasa, Łowca Trzech Gwiazd | cierpliwy łowca, honor, krótkie zdania; Betelgeuza umiera | *Ostatnia transmisja* | Słońce było jego towarzyszem łowów (kanon). Orion wie o cyklach więcej, niż mówi. Wskazuje Lewiatana. **Akt I.** |
| 5 | Łabędź | **Deneb**, Łabędź Światła | cichy, mówi o pożyczonym ogniu: „światło musi wrócić do nocy" | *Światło między falami* | Jedyny, który mówi prawdę wprost: ogień trzeba oddać. Nie mówi, co się wtedy stanie z Meridianem. |
| 6 | Lutnia | **Wega**, Bard Lutni | wesoły, pieśni to zaszyfrowane wskazówki; „gdzie światło wygina się w krzywe lustro, śpi coś wielkiego i głodnego" | *Przesmyk cieni* | Druga i trzecia zwrotka „jeszcze się nie napisały", bo opowiadają o tym, czego Meridian jeszcze nie zrobił w tym cyklu. |
| 7 | Lew | **Regulus**, Lwi Król | honor, siła jako służba; jego ojciec był ostatnim z poprzednich Lwów | *Struny próżni* | Ojciec Regulusa walczył z Meridianem w poprzednim cyklu. Regulus to wie i i tak podaje mu łapę. Na arenie zapyta, czy Meridian pamięta. |
| 8 | Krzyż Południa | **Acrux**, Nawigator Południa | konkretny; „nie mam papieru, mam pamięć" | *Pamięć gwiazd* | Pamięta mapę wszystkich cykli. Ostatnie Echo. Po nim Meridian wie, ile razy to już było. |

Postać dodatkowa **[KANON]:** **Duch Słońca** (klawisz Q, „Światło Gwiazd", `F.slOn`) – resztka ognia Słońca w zbroi. **[NOWE]** Duch nie jest neutralny. Chroni bohatera przed ciemnością, ale chce, żeby cykl trwał: dopóki Meridian łamie światy i uwalnia światło, Słońce żyje w nim. Dlatego Duch ukrywa część prawdy (patrz §9).

## 4. Frakcje

| Frakcja | W grze | Kim są | Stosunek do Meridiana |
|---|---|---|---|
| **Ludy Pogranicza**: Przystań Korzeni (NEMEA), Studnie Ochry (SARGA), Port Mgieł (VELIN) | 18 osad Dominion (`motion/dominion.js`), strażnicy, obrona osady (klawisz 7), nasiona (6) | osadnicy na światach Frontier; żyją z tego, co odrośnie | zależy od pamięci świata (`reputation('nemea'…)`); ocalenie osady +, przecięcie ich świata bardzo − |
| **Gildia Konwojów** | konwoje `motion/ecology.js` (frachtowiec, transportowce, eskorta) | przewoźnicy między planetami, partnerzy Arktura; kapitan **Wesna** (akt I) | wdzięczni za ratunek (`convoy_saved`), nieufni wobec każdego z ostrzem |
| **Czerwone Kliny** (piraci; nazwa [NOWE]) | `faction:'pirate'`, czerwony tint, rajdy na konwoje | żerują na rozbitych szlakach; lubią chaos po zniszczonych planetach | jedyni, którym zniszczenie świata podnosi opinię o Meridianie |
| **Konstelacje** | 9 NPC, zażyłość `b.rep`, sojusz przy 3 | strażnicy nieba, kustosze Ech | każda osobno (kanon: drzewka i zadania) |
| **Pustka i Pierwotni** | bestie przy czarnych dziurach, bossowie: Apep (PIASKOWA), Fenrir (LODOWA), Lewiatan (czarne dziury, `abyss.js`), Serce Pustki (finał) | to, co wszechświat zapomniał, zjada resztę | wróg; Lewiatan to wyjątek (§9) |
| **Świtnicy i Popielni** [NOWE, nurty w ludach] | wynik `mem.legend()` | Świtnicy czczą Stwórcę (tworzone planety, ratunki), Popielni pamiętają Łamacza (przecięte zamieszkane światy) | ten sam bohater, dwie religie; która przeważa, zależy od gracza |

## 5. Konflikty

1. **Meridian kontra Pustka** – jawny, cel gry.
2. **Meridian kontra własna przeszłość** – ukryty; każde Echo to krok bliżej.
3. **Ludy kontra Łamacz** – ekonomia gry nagradza niszczenie (materia z przeciętych i pochłoniętych planet), a pamięć świata to zapisuje. Gracz płaci reputacją, nie liczbami walki.
4. **Duch Słońca kontra Deneb** – utrzymać cykl czy oddać ogień.
5. **Gildia kontra Czerwone Kliny** – rajdy na konwoje, w które gracz może się wtrącić albo nie.

## 6. Chronologia

1. **Cisza.** Konstelacje śpią.
2. **Pierwsze cykle** [NOWE]. Pustka, umierające Słońce, dziecko z Południka, Łamacz. Powtarza się. Lewiatan pamięta każdy cykl.
3. **Poprzedni cykl** [NOWE]. Meridian prowadził Sanie Ursy, zgasił latarnię Polarisa, przeciął świat z Portem Mgieł (transmisja z aktu I), walczył z ojcem Regulusa. Skończyło się w Sercu Pustki. Ogień wrócił do Słońca, Słońce znów umarło.
4. **Teraz [KANON]:** ostatni świat na granicy dnia i nocy, dziecko dostaje ogień, budzi się bez pamięci. Gra startuje.
5. **Akt I–III** (§8).

## 7. Zasady technologii i mocy

Wszystkie moce to **pożyczony ogień Słońca**. To zasada fabularna; nie zmienia liczb w grze.

| Moc | Mechanika [KANON] | Zasada fabularna |
|---|---|---|
| **Miecz Słońca** (Sunblade) | combo Świt, Zenit, Korona, Zachód, Wschód, Przesilenie, Supernowa, Salwa (`motion/duel.js`), Solar Step, Parry, Eclipse Counter, Ascension, Helios Descent, Rezonans (`motion/style.js`) | ostrze to promień Słońca; nazwy ciosów to pory dnia, bo miecz pamięta drogę Słońca po niebie |
| **Fala / rozcięcie planety** | Solar Cleave i fala Supernowej przecinają planetę (`F.cleave`), planeta wraca po czasie; +materia | przecięty świat wszechświat odtwarza z pamięci; mieszkańcy wracają, ale pamiętają |
| **Łuk mikrosingularności** | łuk astralny: mała czarna dziura; pełne naciągnięcie = duża dziura, przechwytuje planetę, `grantTitan` (moc Tytana, materia); strzał w czarną dziurę budzi Lewiatana (`abyssHit`) | Meridian robi to samo, co Pustka, tylko w mniejszej skali; Konstelacje to widzą |
| **Promień słoneczny** (Cosmic Bolt) | Korona, Protuberancja, Supernowa; odblokowanie po 3 i 8 zabójstwach (`motion/helios.js`) | ogień rośnie, gdy Meridian walczy; Duch Słońca to lubi |
| **Błysk** | skok i ładunek (`motion/blink.js`), rozbija rdzenie Ech | szybkość światła; jedyny sposób, by dogonić rozpadające się Echo |
| **Duch Słońca** (Q) | Światło Gwiazd: chroni przed ciemnością, zużywa `F.sl` | żywa reszta Słońca; ma własny interes |
| **Tworzenie planet** (Stwórca) | 150 materii, planeta R 4600, akrecja 5 s (`motion/genesis.js`), budowanie rekwizytów | jedyna moc, która niczego nie zabiera; po czasie na stworzonych światach pojawia się życie (DZIEDZICTWO) |
| **Materia** | waluta: niszczenie i pochłanianie planet, statki, osady, Echa | to dosłownie popiół światów; dlatego tworzenie planet kosztuje materię z przeciętych |

## 8. Trzy akty

**Akt I · Ostatnia transmisja** (Pas Oriona i Pogranicze; zaimplementowany jako `motion/story-act1.js`)
Orion słyszy sygnał. Meridian odzyskuje Echo nr 4: transmisję z Portu Mgieł z poprzedniego cyklu, w której ktoś opisuje złote ostrze i białą maskę nad pękniętym niebem. Port Mgieł stoi dziś na VELIN, odbudowany. Sygnał prowadzi do konwoju Gildii pod ostrzałem piratów. Kapitan Wesna wiezie **żar**, okruch Słońca dla Studni Ochry. **Decyzja:** oddać żar ludziom albo wziąć go i odzyskać okruch własnej pamięci. Konsekwencja w osadzie i w pamięci świata. Orion daje nagrodę i ostrzeżenie: Lewiatan nie poluje, Lewiatan pamięta.

**Akt II · Echa** (wszystkie Konstelacje)
Zbieranie Ech i sojuszy. Lewiatan po pokonaniu (albo w czasie walki) mówi do Meridiana jak do starego wroga: „Znowu ty. Za każdym razem mniejszy." Regulus pyta na arenie, czy Meridian pamięta jego ojca. Deneb mówi o oddaniu ognia. Duch Słońca zaczyna zagłuszać Echa (sygnał słabnie, gdy Q jest aktywne) [pomysł mechaniczny do decyzji]. Świtnicy i Popielni zaczynają się spierać w osadach. Punkt zwrotny: Echo Acruxa, *Pamięć gwiazd* – Meridian widzi liczbę cykli.

**Akt III · Serce Pustki** (finał, kanon: dwie fazy, osłona Ursy)
Serce Pustki to miejsce, gdzie leży wszystko, czego wszechświat nie zdołał zapamiętać: także wszystkie wersje Meridiana, które przegrały. Walka (kanon). Po niej wybór zakończenia (§10).

## 9. Sekrety (poziomy ujawnienia)

| Sekret | Gdzie się sączy | Kiedy pełne ujawnienie |
|---|---|---|
| Cykle wszechświata | znacznik czasu transmisji (akt I), Lewiatan, barki Oriona | Echo 8 (akt II) |
| Meridian zniszczył światy w poprzednim cyklu | transmisja z Portu Mgieł, ocaleni (UCHODŹCY) | akt II, Echo 3 i 7 |
| Ogień wypala pamięć | okruch pamięci po wzięciu żaru | akt III |
| Duch Słońca chce cyklu | Deneb („ogień pożyczony"), Duch milknie przy Echach | akt III |
| Lewiatan pamięta wszystkie cykle | Orion (akt I), walka z Lewiatanem | akt II |
| Serce Pustki to zapomniane wersje Meridiana | Wega (trzecia zwrotka) | finał |

Zasada pisania: żadna postać nie wykłada sekretu w całości. Mówią tyle, ile wiedzą albo ile chcą.

## 10. Konsekwencje wyborów (system pamięci świata)

`motion/memory.js` zapisuje: ratunek i utratę osad, zniszczenie i stworzenie planet, ratunek konwojów, ataki na frakcje, pokonanych bossów, wybory w dialogach, odkryte tajemnice. Z sum liczy reputację ludów i legendę (`stwórca` / `niszczyciel` / `dwoisty`).

Zaimplementowane konsekwencje (`motion/consequences.js`):
1. **UCHODŹCY** – 20 s – 15 min po przecięciu zamieszkanej planety rusza konwój ocalałych. Jeden rozpoznaje Meridiana; kwestia zależy od pamięci (ratował ich wcześniej / niszczy drugi raz / jest „stwórcą" / nic nie wiadomo).
2. **WDZIĘCZNOŚĆ** – strażnik osady wita zależnie od nastroju (wdzięczny, przyjazny, neutralny, nieufny, wrogi); usługi naprawy i zapasu światła z cenami 40–100 materii albo odmowa. Walka bez zmian.
3. **DZIEDZICTWO** – stworzona planeta po 4 min gry zielenieje, po 12 min ma osadników, po 25 min nazwaną kolonię, która nazywa Meridiana Stwórcą. Zniszczenie takiej planety liczy się jak zniszczenie zamieszkanej.

Akt I zapisuje wybór `act1.ember` (oddaj +15 / podziel +5 / weź −15 dla Studni Ochry) i miejsce żaru `act1.ember_place` (studnia albo wieża).

**[NOWE, sprint II] Skutki widoczne w świecie** (`motion/saga.js`, teksty `motion/saga-text.js`):

| Co zrobił gracz | Co zostaje w świecie |
|---|---|
| oddał / podzielił / zabrał żar Wesny | na SARDZE 1 paruje studnia albo świeci wieża (widać ją z orbity); zabrany: zamarznięta cembrowina |
| zniszczył zamieszkany świat | konwój ocalałych rozstępuje się i gasi światła, gdy podlatuje; po dotarciu obóz w osadzie na stałe; dryfujące latarnie |
| zniszczył świat danego ludu | strażnik tego ludu (Deneb: Nemea, Regulus: Sarga, Kasjopeja: Velin, Polaris: osadnicy) staje plecami i odmawia sojuszu, dopóki gracz nie odprowadzi ocalałych albo nie obroni osady |
| ładuje cięcie w zamieszkany świat | planeta nadaje S-O-S światłami; można opuścić ostrze |
| ocalił osadę | po porażce przy tym świecie budzi się w niej |
| pokonał Lewiatana | poselstwo Rady Korwin: umowa (patrol przy Wracie), warunek (zwolniona osada) albo odmowa (po czasie cztery wraki) |
| stworzył świat | osada z młynem i promem; Jaga prosi o nazwę |
| skończył akt I | pies Oriona wraca na niebo jako gwiazdozbiór |

**Spotkania poboczne:** *Olbrzym bez twarzy* (Odda; ogłoszony / ukryty / przecięty) – posąg z ręką Meridiana i 41 nacięciami. Odda liczy tylko nacięcia; prawdziwą liczbę cykli zna Acrux (Echo 8). *Arka Siewna* (Bolko, Ksawer; uwolniona / holowana / zniszczona) – duże ostrze zabija 312 osób.

## 11. Możliwe zakończenia

Bazowe zakończenie **[KANON]** to `victory()`: „Światło wróciło". Warianty **[NOWE]** wybierane po walce z Sercem Pustki, warunkowane pamięcią świata:

| Zakończenie | Warunek | Treść |
|---|---|---|
| **Oddanie ognia** | sojusz z Denebem, decyzja w finale | Meridian oddaje ogień nocy. Cykl się kończy. Meridian znika, ale wszechświat pamięta go w całości. Kolonie Stwórcy (DZIEDZICTWO) zostają. |
| **Łamacz** | legenda `niszczyciel` | Meridian zabiera światło Serca dla siebie. Pustka cofa się, ludy się go boją. Nowy cykl zacznie się od niego. |
| **Pamięć** | 9/9 Ech + legenda `stwórca` lub `dwoisty` | Meridian odzyskuje całą pamięć i zostaje. Po raz pierwszy wie, kim był, i musi z tym żyć. Ocaleni z jego dawnych światów przylatują. Nie wszyscy wybaczają. |

Zakończenia nie zmieniają balansu; to sekwencja tekstu i wyboru po `victory()`.

## 12. Styl dialogów

- Krótko. Jedna myśl na kwestię. Maks. ok. 260 znaków (limit pilnowany w `test/chronicle/story.mjs`).
- Postać mówi swoim rejestrem (Orion: łowy, cierpliwość; Ursa: lód, miód; Kasjopeja: ona sama).
- Bez monologów i patosu. Bez wykładania tajemnic.
- 1–3 odpowiedzi gracza (klawisze 1–3 w `free.js`), jedna zawsze pozwala wyjść.
