# Standard VFX: MERIDIAN (NOVA)

Ten dokument opisuje, jak budować efekty walki i mocy w grze (Three.js r160, potok composer z bloomem).
Kod wspólny: `motion/vfx/` (core, particles, trail, impacts). Spina go `motion/nova-blade.js`, dostęp przez `F.nova` i `F.vfx`.

## 1. Kolor i mieszanie
- ShaderMaterial pisze do composera w przestrzeni **liniowej**. Kolory podaj w wartościach liniowych. Hex z palety przelicz przez `Color.convertSRGBToLinear()`.
- Kanał powyżej 1.0 bloom zamienia w biel. Rdzeń może mieć 1.2–1.6. Płaszczyzna zajmująca duży kawałek ekranu ma mieć **miękki limit** `c/(1.+k*max(c.r,max(c.g,c.b)))`, k w zakresie 0.35–0.55. Wzorce: flara rift, przekrój planety, fala mocy w sunsteel.
- Efekt czytelny na jasnym niebie: premultiplied `CustomBlending` (One, OneMinusSrcAlpha), wzorzec w `trail.js`. Czysto addytywne tylko dla iskier, błysków i plazmy na ciemnym tle.
- `depthWrite:false` dla wszystkich efektów przezroczystych. `depthTest:false` tylko dla krótkich błysków (≤0.15 s), które muszą przebić geometrię.

## 2. Kamera i pełny ekran (z QA 08 / 21 / 10)
- Każdy duży efekt (fala, flara, odłamek, cząstka z rozmiarem w jednostkach świata) **gaśnie lub kurczy się przy kamerze**:
  - shader: `smoothstep(near0,near1,-mv.z)` w jednostkach skali obiektu (`length(modelMatrix[0].xyz)`);
  - instancje liczone na CPU: pozycja kamery z `onBeforeRender` w układzie lokalnym (wzorzec `rift.js`).
- Średnia jasność klatki gry nie przekracza ok. 165/255 i ma <2% przepalonych pikseli (pomiar na arkuszu QA). Cięcie, cel i bohater muszą zostać widoczne.
- Cząstek `PointsMaterial` nie zostawiaj bez `map`: kwadraty. Używaj miękkiego sprite'a (radial gradient) albo `motion/vfx/particles.js`.

## 3. Budżet i pula
- `vfxManager` ma presety jakości `low` / `medium` / `high` (`mul`, `maxFx`, `far`, `light`). Liczby cząstek zawsze przez `vfx.count(n,p,min)` (skala jakości i odległości).
- Błyski i pierścienie pochodzą z puli (POOL_MAX 24). `admit(prio)` wyrzuca najniższy priorytet. Priorytety: 1 tło, 2 akcja gracza, 3 kluczowe zdarzenie (release, trafienie planety).
- Cząstki: dwie warstwy GPU (add 6144, dust 3072), ring buffer, jedna instancja na warstwę, ruch liczony w vertex shaderze. Nie twórz nowych geometrii na efekt.
- Efekty otoczenia stałe w strefie (mgiełka wodospadu, dym z kominów NEMEI, `motion/nemea-atmo.js`) mają własną małą warstwę `particleLayer` (ten sam shader co NovaDust = ten sam program) podpiętą pod root strefy, żeby nie zjadać bufora walki; emisja tylko w zasięgu (600 j.), siatki ukryte poza nim.
- Jedno współdzielone światło `NovaLight`: `pulse()` dla zdarzeń, `hold()` dla stanów ciągłych (ładowanie). Kto ustawia `hold`, ten zdejmuje je `hold(null)`.
- Programy shaderów rozgrzewa `vfx.prewarm()` przy starcie, bez przycięcia przy pierwszym ciosie.
- `dispose()` zwalnia tylko zasoby, które moduł sam utworzył. Tekstury współdzielone (sprite pyłu) zostają na całą grę.

## 4. Ślad miecza i timing
- Ślad próbkuje kość ostrza **po** finalnej pozie dłoni (`F.sampleBlade` z game.js). Próbki są względne do kotwicy (H.pos), więc ślad nie rozjeżdża się w locie (test `wild/flight`, `nova/combo-fx` przy 30/60/120 Hz).
- Reset śladu: skok kotwicy >160, dt>0.1, skok czubka >6 długości ostrza, brak ostrza.
- Moment trafienia z tabeli `duel` wypada na początku zamachu. Echo, kontakt i hitstop są opóźnione o `LAG=0.07 s`, żeby zgrać je z widocznym cięciem. Balans (obrażenia, okna) bez zmian.
- Hitstop: `S.clip.ts*=0.06` na 0.06 s (0.085 s dla mocnego trafienia), przywracany w `nova.update`.

## 5. Materiały trafień
`impacts.js`: metal, rock, sand, ice, water, foliage, shield, flesh, plasma. Każde trafienie dostaje wspólną złotą warstwę słoneczną (błysk, iskry, impuls światła) i do tego warstwę materiału. Materiał wybiera `surfaceMaterial()` (planeta) i `PROP_MATERIAL` (rekwizyty).

## 6. three.quarks: decyzja
Nie używamy. Symulacja per cząstka idzie na CPU, dochodzi ok. 204 KB z CDN i nowy punkt awarii sieci w grze i testach. Własne cząstki GPU (jeden draw na warstwę) pokrywają potrzeby gry.

## 7. Weryfikacja
- Arkusze: `test/nova/shots.cjs` (kombinacje, lot, ładowanie, cięcie, uderzenia) oraz `tools/qa/run.cjs --only <scenariusze>`. Arkusz oglądaj przed commitem.
- Wycieki: `test/nova/vfx-leaks.cjs` (200 efektów, geometrie, tekstury, programy, pula).
- Koszt klatki: `test/nova/cost.cjs` (porównanie z bazą na drugim porcie).
