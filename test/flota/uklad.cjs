'use strict';
/* Układ planet: wypisuje pozycje i odstępy (JSON) oraz sprawdza, że nic nie leży we wnętrzu planety ani zbyt blisko – na starcie
   i po 60 s lotu jednostek. node uklad.cjs URL
   Kryteria: 6 planet kanonu; powłoki atmosfer (gasną przy 1,2 R, free.js shellFade) nie nachodzą na siebie; zasięg przyciągania
   czarnej dziury (7 Rs, ships.js) nie obejmuje planety; wraki, jednostki, surowce i bestie poza planetami; start gracza w próżni. */
const {open}=require('./lib.cjs');const out=[],ok=(n,c,x)=>{out.push(!!c);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
(async()=>{const s=await open(process.argv[2]);const {p}=s;
 const probe=()=>s.ev(()=>{const T=G.THREE;const P=F.planets.filter(b=>!b.made);
   const rows=P.map(b=>({n:b.n,R:Math.round(b.R),c:b.ctr.toArray().map(Math.round),r0:Math.round(b.ctr.length())}));
   const gaps=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const d=P[i].ctr.distanceTo(P[j].ctr)-P[i].R-P[j].R;gaps.push([P[i].n,P[j].n,Math.round(d),Math.round(d-.2*(P[i].R+P[j].R))])}
   const inside=[];const chk=(name,pos,margin=0)=>{for(const b of P){const d=pos.distanceTo(b.ctr)-b.R;if(d<margin)inside.push([name,b.n,Math.round(d)])}};
   for(const e of F.derel)chk('wrak',e.m.position,60);for(const bh of F.bhs)chk('bh '+bh.n,bh.ctr,bh.Rs*7);
   for(const c of F.cosmos.ents)chk('cosmos '+c.kind,c.m.position,0);
   for(const pk of F.pks)chk('pk',pk.pos,0);
   if(F.beasts)for(const b of F.beasts)if(b.pos)chk('bestia',b.pos,0);
   const bhd=F.bhs.map(b=>({n:b.n,c:b.ctr.toArray().map(Math.round)}));
   return {rows,gaps,inside,bhd,start:G.H.pos.toArray().map(Math.round),startAlt:Math.round(Math.min(...P.map(b=>G.H.pos.distanceTo(b.ctr)-b.R*1.2))),
   n:[F.derel.length,F.cosmos.ents.length,F.pks.length,(F.beasts||[]).length]}});
 await p.waitForFunction(()=>F.beasts?.length>0,null,{timeout:30000}).catch(()=>{}); // model bestii wczytuje się w tle
 const r=await probe();
 console.log(JSON.stringify(r,null,0));
 ok('6 planet kanonu',['ZIELONA','LODOWA','PIASKOWA','NEMEA','SARGA','VELIN'].every(n=>r.rows.some(b=>b.n===n))&&r.rows.length===6,r.rows.map(b=>b.n));
 ok('atmosfery planet nie nachodzą na siebie',r.gaps.length===15&&r.gaps.every(g=>g[3]>0),r.gaps.slice().sort((a,b)=>a[3]-b[3])[0]);
 ok('start: jest co sprawdzać (wraki, jednostki, surowce, bestie)',r.n.every(k=>k>0),r.n);
 ok('start: nic we wnętrzu planety',r.inside.length===0,r.inside);
 ok('start gracza poza atmosferami',r.startAlt>0,r.startAlt);
 await s.ev(()=>{G.S.hover=true;step(3600)});const r2=await probe();
 ok('po 60 s: nic we wnętrzu planety',r2.inside.length===0,r2.inside);
 // statek poza zasięgiem dokładnej symulacji, zepchnięty w głąb planety: wraca na powierzchnię w jednym kroku
 const far=await s.ev(()=>{const b=F.planets.find(b=>b.n==='ZIELONA'),e=F.fleet.all().find(e=>F.fleet.available(e)&&!e.free&&!e.bh&&e.type!=='wreck'&&e.off&&e.nom);
  G.H.pos.copy(b.ctr).add(new G.THREE.Vector3(0,b.R+60000,0));G.H.gv.set(0,0,0);G.H.spd=0;step(1);
  e.off.copy(b.ctr).sub(e.nom);e.off.x+=b.R*.3;e.ov.set(0,0,0);step(1);return {typ:e.type,gleb:Math.round(e.m.position.distanceTo(b.ctr)-b.R),d:Math.round(e.m.position.distanceTo(G.H.pos)),free:!!e.free}});
 ok('daleki statek nie zostaje we wnętrzu planety',far.gleb>=0&&!far.free&&far.d>20000,far);
 ok('0 pageerror',s.errors.length===0,s.errors);
 await s.close();const bad=out.filter(x=>!x).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})().catch(e=>{console.error('FAIL',e);process.exit(1)});
