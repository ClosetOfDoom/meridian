# MERIDIAN – Łamacz Światów (gra 3D, vanilla Three.js r160)

**Agenci: zacznij od [MERIDIAN-HANDOFF.md](MERIDIAN-HANDOFF.md)** – jedyny handoff (gałęzie, zasady pracy wielu agentów, lista sterowania, stan, testy, następny krok).

Live: https://meridian-lamacz-swiatow.netlify.app
Obowiązujące zasady: [MERIDIAN-ZASADY.md](MERIDIAN-ZASADY.md). Stan prac: [MERIDIAN-RAPORT.md](MERIDIAN-RAPORT.md).

## Reguły
- Modele 3D z Meshy; klucz tylko w `.meshykey` (w .gitignore, nigdy w git).
- Deploy tylko `sh deploy.sh` (lub `node deploy.mjs`) i tylko na polecenie właściciela. Token: `%USERPROFILE%\nl\.ntoken` lub `NETLIFY_TOKEN`, nigdy w repo.
- Bez brandingu WCEEN w grze.
- Bez zmian balansu rozgrywki i działającego miecza bez polecenia.
- Zadanie zamykaj dopiero z realnym outputem testów, bez „powinno działać".
- Luźne paczki, filmy i surowe modele Meshy trzymaj w `_archiwum/` (poza gitem).
- `docs/_obcy/CLAUDE-STANLEY.md` to instrukcje innego projektu (STANLEY Creative Studio), niezwiązane z grą.
