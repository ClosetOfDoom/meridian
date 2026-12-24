'use strict';
/* Stare zapisy, zadanie sojusznika, kompas (sekret z namierzaniem gwiazdy) i odporność sanktuarium Polaris. Wspólny test: test/godlike/orion/zapis.cjs, punkty: test/godlike/orion/miejsca.cjs.
   node test/godlike/polaris/zapis.cjs http://127.0.0.1:4173/ */
require('../orion/zapis.cjs')('polaris');
