'use strict';
/* Wypisuje układ planet i szuka obiektów w ich wnętrzu / zbyt blisko. node uklad.cjs URL */
const {open}=require('./lib.cjs');
(async()=>{const s=await open(process.argv[2]);const {p}=s;
 const r=await p.evaluate(()=>{const T=G.THREE;const P=F.planets.filter(b=>!b.made);
   const rows=P.map(b=>({n:b.n,R:Math.round(b.R),c:b.ctr.toArray().map(Math.round),r0:Math.round(b.ctr.length())}));
   const gaps=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const d=P[i].ctr.distanceTo(P[j].ctr)-P[i].R-P[j].R;gaps.push([P[i].n,P[j].n,Math.round(d)])}
   const inside=[];const chk=(name,pos,margin=0)=>{for(const b of P){const d=pos.distanceTo(b.ctr)-b.R;if(d<margin)inside.push([name,b.n,Math.round(d)])}};
   for(const e of F.derel)chk('wrak',e.m.position,60);for(const bh of F.bhs)chk('bh '+bh.n,bh.ctr,bh.Rs*4);
   for(const c of F.cosmos.ents)chk('cosmos '+c.kind,c.m.position,0);
   for(const pk of F.pks)chk('pk',pk.pos,0);
   if(F.beasts)for(const b of F.beasts)if(b.pos)chk('bestia',b.pos,0);
   const bhd=F.bhs.map(b=>({n:b.n,c:b.ctr.toArray().map(Math.round)}));
   return {rows,gaps,inside,bhd,start:G.H.pos.toArray().map(Math.round)}});
 console.log(JSON.stringify(r,null,0));await s.close()})();
