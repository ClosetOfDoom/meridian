'use strict';
/* ZIELONA: odkrywalne miejsca (Pramatka, Milczący Akwedukt, Lustro Nieba). Las ZIELONEJ ma własny test (las-zielona.cjs), sprawdziany miejsc: swiat-wspolne.cjs.
   Dodatkowo: jezioro jest płytką wodą (brodzenie, dźwięk kroku), a wodospady miejsc słychać z ich położenia. */
process.env.SWIAT_CZESC='miejsca';
require('./swiat-wspolne.cjs').swiat({planeta:'ZIELONA',biom:'biome-zielona.js',opis:'ZIELONA',rodzaje:(m,N)=>({starodrzew:d=>m.wiek(N,d),gestwina:d=>1-m.wiek(N,d)}),ocena(){}}).catch(e=>{console.error(e);process.exit(1)});
