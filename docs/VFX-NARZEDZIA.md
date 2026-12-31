# Narzędzia do efektów: własne, three.quarks czy Effekseer

Stan na 31.12.2026. Pytanie: czy dokładać do gry bibliotekę cząstek. Gra zostaje na Three.js r160.

**Decyzja: zostajemy przy własnej warstwie (`motion/vfx/`).** Żadna z bibliotek nie daje efektu, którego dziś brakuje, a obie kosztują więcej przy starcie i w klatce.

## Pomiar

Osobna strona testowa poza repozytorium, Three.js r160, 1920×1080, RTX 5060 Laptop (D3D11). Co klatkę nowy wybuch po 60 iskier życia 1 s, czyli ok. 3600 żywych cząstek; 240 klatek pomiaru, dwa przebiegi każdej wersji.

| | własna warstwa | three.quarks 0.11.2 | Effekseer 1.62.5 (WebGL) |
|---|---|---|---|
| Działa z r160 | tak | tak (nowsze: 0.12–0.16 wymaga r165+, 0.18 wymaga r182+) | inicjuje się na tym samym kontekście WebGL2 |
| Dodatkowy kod, gzip | 0 | 37 kB (wersja .min) | 41 kB + 288 kB wasm |
| Przygotowanie | 0,4 ms | 9–11 ms | 10 ms wasm + 275 ms kontekst |
| CPU na klatkę, mediana / p95 | 0–0,1 / 0,1 ms | 0,4 / 0,6 ms | nie zmierzono |
| Klatka z oczekiwaniem na GPU, mediana | 0,3 ms | 0,6–0,7 ms | nie zmierzono |
| Wywołania rysowania | 1 | 1 | nie zmierzono |
| Licencja | własna | MIT | MIT |

Czego ten pomiar nie mówi: iskry obu wersji nie są identyczne w wyglądzie, a Effekseera nie sprawdzono na prawdziwym efekcie. Jego pliki (`.efkefc`) powstają w osobnym edytorze i w grze nie ma ani jednego.

## Dlaczego własna warstwa

- Ruch cząstek liczy shader, a bufor jest stały i kołowy. Biblioteka przelicza każdą cząstkę na procesorze.
- Najważniejsze elementy ciosu i tak nie są cząstkami: wstęga cięcia z prawdziwego toru klingi, fala, rozgrzane rysy na powierzchni planety, skały Pęknięcia. Żadna z bibliotek ich nie zastępuje.
- Efekty muszą znać krzywiznę planety, próżnię, ustawienia grafiki i limit cząstek. Własna warstwa już to robi.
- three.quarks pod r160 oznacza wersję z października 2023, bez poprawek z nowszych wydań.
- Effekseer rysuje poza Three.js: po każdej klatce trzeba przywracać stan WebGL i osobno pilnować kolejności z postprodukcją.

## Kiedy wrócić do tematu

- Gdy ktoś będzie projektował efekty w edytorze zamiast w kodzie: wtedy Effekseer, zaczynając od jednego efektu bossa.
- Gdy gra i tak przejdzie na nowsze Three.js: wtedy ponowny pomiar aktualnego three.quarks.
