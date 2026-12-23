# VISUAL-QA — automatyczny reżyser i autokrytyka wizualna

Narzędzia: `?dev=1` (motion/director.js), scenariusze `motion/director-scenarios.js`, runner `tools/qa/run.cjs`
(`--only ids`, `--slow`, `--video`, `--trace`), arkusze 4×3 w `docs/visual-qa/<id>-<widok>.jpg`.
Render na prawdziwym GPU (ANGLE d3d11), 1280×720, prawdziwa pętla gry, sterowanie wejściem gracza.

## Stan scenariuszy (23.12.2026)

| Id | Wynik | Uwagi |
|---|---|---|
| 01-forward | POPRAWIONE | pnie drzew mają kolizję (FORGE2, 58cffb3); arkusz po scaleniu: bohater obchodzi pnie |
| 02/03 | OK | |
| 04-weapon-align | częściowo | wrogie stworzenia zasłaniają bohatera |
| 05-flight-steer | OK | przechył i ślady czytelne |
| 06-ultra | POPRAWIONE | KINETIC (8a1e28e): kamera boost odsunięta, poza lotu pochylona; arkusz po scaleniu: pierścień i postać czytelne, hamowanie w kl. 10–12 |
| 07-charged | częściowo | stworzenia w kadrze |
| 08-planet-cut | POPRAWIONE | NOVA (rift.js, sunsteel.js): flara i fala gasną przy kamerze, miękki limit jasności; arkusz po scaleniu: kl. 6 jasna, ale bez bieli, cięcie i połówki czytelne |
| 09-bow | błąd czytelności | bohater mały, łuk i strzała nieczytelne, minotaur wchodzi w kadr |
| 10-beam | POPRAWIONE | NOVA (helios.js): łuk-wskaźnik ładowania pod stopami, zbieganie energii, sygnał gotowości – ładowanie czytelne od kl. 5; scenariusz z H.inv (wcześniej czerwony błysk obrażeń od stworzenia w kl. 8) |
| 11/12 | częściowo | w 12 bohater mały i daleko wśród drzew |
| 13-npc | NAPRAWIONE | Orion leżał 4268 j. pod powierzchnią ZIELONEJ (błąd produkcji) – wypchnięty nad atmosferę, wyprostowany; kamera dialogowa zza ramienia |
| 13b-npc-village | OK | kamera dialogowa przy wodzu: obie postacie w planie średnim, płynny powrót |
| 14-wildlife | częściowo | brak widocznych roślinożerców w kadrze |
| 17-defense | OK | kamera w osadzie ~48 j. – bohater ~90 px wysokości |
| 19-consequence | POPRAWIONE | konwój stał na osi kamery za bohaterem; teraz bohater 2600 j. przed konwojem, punkt patrzenia odsunięty w bok – trzy transportowce w kadrze w 12/12 klatkach |
| 21-creation | POPRAWIONE | NOVA (genesis.js): okrągłe miękkie cząstki, bryły maleją przy kamerze; zostaje: duże skały akrecji w kl. 2–4 zajmują górę kadru (zamierzone zbieranie materii) |
| 22-atmo-entry | POPRAWIONE | biel przy zejściu: mgła przyziemna liczona od odległości zakrywała ziemię pod kamerą – teraz gaśnie z wysokością kamery (900–3200 j.), chmury rzedną w promieniu 300–2500 j. od kamery; na 2900–4300 j. jasność 177→151, widać teren. Zostaje: pokład chmur NEMEI z wysoka (gęste zachmurzenie planety); drzewa z góry: po FORGE2 (LOD koron) widać korony, nie krzyżyki |
| 24-water | POPRAWIONE | scenariusz biegł w osadę (rzeka w osadzie jest dekoracją bez pływania); teraz szuka najbliższego morza (VELIN: 8,0 km od osady), ląduje 8 j. nad poziomem morza, bieg → pływanie → zawrót → wyjście na brzeg; H.inv, żeby latacze nie zbijały HP. Uwaga: bohater w wodzie mały w kadrze (kamera 52 j.) |
| 15-leviathan-spawn | POPRAWIONE | PANTHEON: czarna plama = NaN z pow(ujemna,3.3) w shaderze atmosfery NEMEI rozlany przez bloom; max(0,…) w atmosferze i wodzie; test/pantheon/nan.cjs (przed FAIL, po PASS); arkusz po scaleniu bez plamy |
| 16-leviathan-fight | OK | kamera bossa: głowa w kadrze 95% klatek (było 41%), bohater 100% (test/kamera/boss.cjs) |
| 23-structural | OK | STRUCT (motion/structure.js): posterunek Dominium na trakcie zajętej osady NEMEA 1; dwa cięcia w lewą przednią nogę (nic nie odpada – płyta trzymana przez sąsiadów), dwa w prawą: przednia połowa (10 elementów) traci podparcie i wali się w kl. 6–7 z pyłem, tylna stoi; odłamki gasną do kl. 11. Bez białych/kwadratowych artefaktów (pył: własne cząstki z mieszaniem alfa, bez białego rdzenia), odłamki nie wchodzą w kamerę. Uwagi: lampa osady w dolnym kadrze, kamera skręca za bohaterem przy zwrocie do drugiej nogi. Test: test/struct/collapse.cjs |
| 18, 20, 25 | pokryte testami | zapis, soak, akt I |

## Naprawione w tej iteracji
- **Kamera w budynkach** (bea8976): raycast po geometrii budynków + unoszenie ramienia. Test `test/kamera/budynki.cjs`:
  po poprawce 0/1600 zasłoniętych klatek w VELIN, NEMEA, SARGA; produkcja 96d48a7: 214 (VELIN) i 108 (NEMEA).

- **Orion niedostępny** (błąd produkcji 96d48a7): siedziba w planecie ZIELONA. Test `test/kamera/orion-dostepny.cjs`: produkcja FAIL 4 (bohater odpychany 4833 j., brak F.nearB), po poprawce PASS (207 j., bliskość wykryta przez grę, rozmowa).
- **Kamera dialogowa** (CINEMA): `test/kamera/dialog.cjs` 12/12 – rozmówca i bohater w kadrze, powrót po zamknięciu.

## Otwarte (właściciel)
1. Planet-cut i zejście atmosferyczne: prześwietlenie – NOVA / główna sesja (atmosfera).
2. Ultra: kamera i poza – KINETIC.
3. Kolizje pni, LOD drzew z góry – FORGE2.
4. Kadrowanie bohatera w walce (stworzenia zasłaniają) – główna sesja (CINEMA).
5. Scenariusze 19 i 24 (woda) do przestawienia; opcja QA „spokój" (bez wrogich stworzeń) dla ujęć pozy.

## GAIA – region bohaterski NEMEA 1 (sprint-gaia)
Arkusze 22/14/13b/17/23 i ujęcia pokazowe `nemea-po-*.jpg` (7, 12, 18, 21 h) po dopracowaniu osady: wydeptany trakt z krawężnikami
i przedłużeniem w dżunglę, brama na granicy dżungli (z=186), Studnia Korzeni na środku placu, stragany, ogród w płocie, obejścia chat,
kamienie i trzciny nad rzeką, bród. Opis i budżet: [TECHNICAL-ART.md §8](TECHNICAL-ART.md). Przed: `nemea-przed-*.jpg`.
