'use strict';
/* LODOWA (motion/biome-lodowa.js, motion/miejsca.js): tajga, śnieżne pole i lodowiec o różnym składzie oraz trzy odkrywalne miejsca.
   node test/wild/las-lodowa.cjs <url>; części osobno: lodowa-staly, lodowa-biegi, lodowa-obraz, lodowa-miejsca.cjs. Sprawdziany: swiat-wspolne.cjs. */
require('./swiat-wspolne.cjs').swiat({planeta:'LODOWA',biom:'biome-lodowa.js',opis:'LODOWA',
 rodzaje:(m,N,VD)=>({bor:d=>1-VD.clearing(N,d)-m.lodowiec(N,d),pole:d=>VD.clearing(N,d)-m.lodowiec(N,d),lodowiec:d=>m.lodowiec(N,d)}),
 ocena(ok,c){const {bor:b,pole:p,lodowiec:l}=c,s=q=>(q.swierk||0)+(q.limba||0)+(q.modrzew||0);ok(s(b)>=3*Math.max(1,s(l))&&s(b)>s(p)&&(l.glaz||0)+(l.lodek||0)>(b.glaz||0)+(b.lodek||0),'drzew w borze / na polu / na lodowcu: '+[b,p,l].map(s).join(' / ')+', głazów i brył lodu '+[b,p,l].map(q=>(q.glaz||0)+(q.lodek||0)).join(' / '))}}).catch(e=>{console.error(e);process.exit(1)});
