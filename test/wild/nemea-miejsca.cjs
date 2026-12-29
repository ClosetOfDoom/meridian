'use strict';
/* NEMEA: odkrywalne miejsca (Zatopiony Idol w bagnie, Powalony Pradziad w nizinnej dżungli, Wieże Gniazd na płaskowyżu). Las NEMEI ma własny test (las-nemea.cjs),
   sprawdziany miejsc: swiat-wspolne.cjs. */
process.env.SWIAT_CZESC='miejsca';
require('./swiat-wspolne.cjs').swiat({planeta:'NEMEA',biom:'biome-nemea.js',opis:'NEMEA',rodzaje:(m,N)=>({las:d=>1-m.glade(N,d),polana:d=>m.glade(N,d)}),mokre:['idol0'],ocena(){}}).catch(e=>{console.error(e);process.exit(1)});
