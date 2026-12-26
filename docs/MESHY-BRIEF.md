# Meshy: co warto wygenerować i ile to kosztuje

Stan na 26.12.2026. **Nic nie zostało zlecone ani zapłacone.** To propozycja do decyzji właściciela.

## Cennik przyjęty do szacunku
Kredyty API według [docs.meshy.ai/api/pricing](https://docs.meshy.ai/api/pricing), odczytane z wyniku wyszukiwania 26.12.2026. Przed zleceniem sprawdź tę stronę: starsze wersje cennika podają inne liczby.

| Operacja | Kredyty |
|---|---|
| Obraz → 3D (Meshy 6) z teksturą 2K | 30 |
| Obraz → 3D bez tekstury | 20 |
| Remesh albo nowe UV | po 5 |
| Automatyczny szkielet | 5 |
| Gotowa animacja | 3 za sztukę |

Zadanie nieudane po stronie Meshy jest zwracane. Nieudany artystycznie wynik kosztuje normalnie, dlatego liczę po trzy próby na model.

## Kolejność i koszt

| # | Model | Potrzebny? | Próby | Kredyty |
|---|---|---|---|---|
| 1 | Miecz SOL INVICTUS | **Nie.** Projekt ECLIPSE z Blendera działa w grze | 0 | 0 |
| 2 | Łuk astralny | Opcjonalnie. Obecny jest sprawny (ramiona się gną, cięciwa idzie za palcami), ale prosty z bliska | 3 | 90 |
| 3 | Duch Słońca | Tak, jeśli ma grać w scenach z bliska. Obecny ptak ma 9800 trójkątów i dobrze wygląda tylko z daleka | 3 | 90 + 5 remesh |
| 4 | Ursa, Cassio, Lyra z osobnym tronem | Tak, jeśli mają wstawać. Dziś postać i tron to jedna siatka | 3 × 3 | 270 + 15 remesh |
| 5 | Pozostałych sześcioro strażników | Nie teraz. Dostali nowe szkielety z nogami i ruszają się poprawnie | 0 | 0 |
| 6 | Dwa gatunki potworów i zwierzę z dłuższą szyją | Opcjonalnie | 3 × 3 | 270 + 15 szkielety |

- **Zestaw minimalny (3 i 4):** 380 kredytów.
- **Całość (2, 3, 4, 6):** 755 kredytów.
- **Meridiana nie generujemy ponownie.** Poprawki skóry, szkieletu i ruchu wystarczyły.

## Wymagania wspólne
- Wejście: jeden obraz z przodu i jeden z boku, neutralne tło, światło bez twardych cieni, cała postać w kadrze.
- Postać w pozie A, dłonie i stopy oddzielone od ciała, broń i tron **jako osobne modele**.
- Bez liter, logo i podstawek. Peleryna i wstęgi osobno albo wcale: w grze liczy je symulacja.
- Do 30 tys. trójkątów na postać i 10 tys. na broń. Tekstury: kolor, metaliczność z szorstkością, normalne, 2K.
- Szkielet robimy sami w Blenderze (`tools/blender/`), bo automatyczny nie zna nóg zwierząt, tronów ani skrzydeł.
- Odbiór: `tools/blender/validate_glb.py`, `inspect_skinning.py`, obrót z `render_turntable.py`, zrzut z kamery gry.

## Opisy do zlecenia
**Łuk astralny.** Ceremonial recurve bow forged from black obsidian metal, two crescent limbs shaped as eclipse arcs, thin engraved gold channels, open ring sight at the grip, limbs clearly separated from the grip, no string, no arrow, symmetrical, game-ready weapon.

**Duch Słońca.** Majestic solar phoenix spirit, long neck, sharp noble head with a crown of three gold plumes, layered feathers of dark bronze fading to molten gold tips, wings spread in a clean T-shape, long split tail, visible talons, no flames, no smoke, neutral pose for rigging.

**Ursa.** Colossal celestial bear guardian standing upright in A-pose, heavy bronze and midnight-blue armor plates with star-map engraving, fur sculpted in large clean masses, calm face, separate fingers, no throne, no base.

**Cassio.** Tall celestial queen guardian standing in A-pose, layered porcelain and gold armor gown split at the front so both legs are visible, angular crown shaped like a five-point zigzag constellation, separate fingers, no throne, no base.

**Lyra.** Slender celestial musician guardian standing in A-pose, silver and violet armor with string-like filigree, hands open and empty, harp-shaped shoulder ornament, both legs visible, no instrument, no throne, no base.

**Zwierzę stepowe.** Large alien grazing animal, long flexible neck reaching the ground, four clearly separated legs with hooves, short horns, sand-colored hide with darker back, neutral standing pose, no base.

**Potwory (dwa gatunki).** Styl z planet, na których stoją: niski, szeroki drapieżnik z LODOWEJ z płytami lodu na karku oraz smukły, sześcionożny łowca z NEMEI o korowym pancerzu. Poza neutralna, nogi rozdzielone, paszcza lekko otwarta.
