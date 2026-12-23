'use strict';
/* STRUCT2: trwałość zburzonego posterunku Dominium w zapisie gry (motion/structure.js save/load, free.js F.save/loadSave0).
   node test/struct/persist.cjs http://127.0.0.1:4173/   (MERIDIAN_CHROME, MERIDIAN_THREE, NODE_PATH jak w test/README.md)
   1. zajęta osada NEMEA 1 -> posterunek powstaje; wybuch (F.smash, ścieżka czarnej dziury/kuli) burzy go w całości; razed = NEMEA/0
   2. zapis gry (v4) zawiera stan posterunków (struct.razed), osada nadal zajęta w zapisie Dominium
   3. przeładowanie strony (page.reload) i wczytanie zapisu: osada dalej zajęta, posterunek NIE wraca po przylocie do osady
   4. stary zapis v4 bez pola struct (ten sam zapis z usuniętym polem): wczytuje się bez błędów, posterunek stoi (nic nie zburzono),
      kolejny zapis ma struct.razed = []
   5. śmieci w polu struct (zły typ, nieznane klucze) – ignorowane, bez błędów
   6. brak błędów strony we wszystkich przebiegach */
const {open}=require('../flota/lib.cjs');
const KEY='mer_save_v1';
const ready=async p=>{
 await p.waitForFunction(()=>window.__M?.mixer&&window.__MS?.ok&&!!window.G);
 await p.evaluate(()=>window.__M.startFree());
 await p.waitForFunction(()=>window.F?.W&&G.S.running&&G.S.mode==='free');
 await p.waitForFunction(()=>F.cosmos?.protos?._ready&&F.shipSrc?.()&&F.fleet&&F.ships.length>0,null,{timeout:60000});
 await p.evaluate(()=>{for(let i=0;i<6;i++)__M.update(1/60);window.step=(n,hz=60)=>{for(let i=0;i<n;i++)__M.update(1/hz)}})};
// przylot do osady NEMEA 1 po wczytaniu zapisu: czy posterunek powstał
const visit=p=>p.evaluate(()=>{step(3,30);const w=F.life.worlds.find(w=>w.n==='NEMEA'),i=F.life.worlds.indexOf(w);
 const o={loaded:F.loaded,occupied:!!w.sites[0].occupied,razed:F.structure.stats().razed};
 F.life.travel(i,0);step(225,30);G.H.inv=1e9;G.S.hp=100;step(60);
 return {...o,landed:F.landed?.n,site:F.life.zone?.site?.id,outpost:!!F.structure.outpost,post:F.structure.stats().post,razedAfter:F.structure.stats().razed}});
(async()=>{
 let fail=0;const ok=(c,m)=>{console.log((c?'PASS ':'FAIL ')+m);if(!c)fail++};
 const allErr=[];
 /* 1–3: zburzenie, zapis, przeładowanie */
 let s=await open(process.argv[2]);let p=s.p;
 try{
  const A=await p.evaluate(()=>{const {H,S}=G,out={};
   const w=F.life.worlds.find(w=>w.n==='NEMEA'),i=F.life.worlds.indexOf(w);w.sites[0].occupied=true;
   F.life.travel(i,0);step(225,30);H.inv=1e9;S.hp=100;
   const s=F.structure.outpost;out.landed=F.landed?.n;out.built=!!s;if(!s)return out;out.total=s.els.length;
   F.smash(s.center.clone(),60,200);step(2);out.alive=s.alive;out.removed=!!s.removed;
   for(let t=0;t<8*60;t++)step(1);
   out.razed=F.structure.stats().razed;out.outpost=!!F.structure.outpost;
   F.save();const o=JSON.parse(localStorage.getItem('mer_save_v1'));
   out.save={v:o.v,struct:o.struct,occ:o.dominion?.sites?.['NEMEA/0']};return out});
  console.log('A '+JSON.stringify(A));
  ok(A.built&&A.landed==='NEMEA','zajęta osada NEMEA 1: posterunek powstał ('+A.total+' elementów)');
  ok(A.alive===0&&A.removed&&!A.outpost&&A.razed?.includes('NEMEA/0'),'wybuch burzy posterunek w całości, razed = '+JSON.stringify(A.razed));
  ok(A.save.v===4&&A.save.occ?.occupied===true,'zapis v4, osada NEMEA/0 nadal zajęta w zapisie Dominium');
  ok(Array.isArray(A.save.struct?.razed)&&A.save.struct.razed.includes('NEMEA/0'),'zapis zawiera stan posterunków: struct = '+JSON.stringify(A.save.struct));
  await p.reload({waitUntil:'domcontentloaded'});await ready(p);
  const B=await visit(p);console.log('B '+JSON.stringify(B));
  ok(B.loaded&&B.occupied,'po przeładowaniu strony zapis wczytany, osada NEMEA 1 nadal zajęta');
  ok(B.landed==='NEMEA'&&B.site===0,'przylot do osady NEMEA 1 po wczytaniu');
  ok(!B.outpost&&!B.post&&B.razedAfter.includes('NEMEA/0'),'zburzony posterunek nie wraca po wczytaniu (razed '+JSON.stringify(B.razedAfter)+')');
  /* 4: stary zapis v4 bez pola struct */
  const raw=await p.evaluate(()=>localStorage.getItem('mer_save_v1'));const old=JSON.parse(raw);delete old.struct;
  ok(old.v===4&&!('struct' in old),'przygotowany stary zapis v4 bez pola struct');
  allErr.push(...s.errors);await s.close();
  s=await open(process.argv[2],{seed:{[KEY]:JSON.stringify(old)}});p=s.p;
  const C=await visit(p);const C2=await p.evaluate(()=>{F.save();const o=JSON.parse(localStorage.getItem('mer_save_v1'));return {v:o.v,struct:o.struct,migrated:F.migrated,locked:!!F.saveLocked,bad:localStorage.getItem('mer_save_v1_bad')}});
  console.log('C '+JSON.stringify({...C,...C2}));
  ok(C.loaded&&C.occupied&&C2.migrated===0&&!C2.locked&&C2.bad===null,'stary zapis v4 bez struct: wczytany bez migracji i bez kopii _bad');
  ok(C.outpost&&C.razed.length===0,'stary zapis bez struct: nic nie zburzono, posterunek przy zajętej osadzie stoi');
  ok(C2.v===4&&Array.isArray(C2.struct?.razed)&&C2.struct.razed.length===0,'kolejny zapis dopisuje struct.razed = []');
  ok(s.errors.length===0,'stary zapis v4: bez błędów strony ('+s.errors.length+')');
  allErr.push(...s.errors);await s.close();
  /* 5: śmieci w polu struct */
  for(const junk of [{v:1,razed:'NEMEA/0'},{v:1,razed:[5,null,'X/9','NEMEA/0/../1']},'abc',{v:99,razed:['NEMEA/0']}]){
   const o=JSON.parse(raw);o.struct=junk;s=await open(process.argv[2],{seed:{[KEY]:JSON.stringify(o)}});p=s.p;
   const D=await visit(p);console.log('D '+JSON.stringify(junk)+' '+JSON.stringify(D));
   ok(D.loaded&&D.occupied&&D.razed.length===0&&D.outpost&&s.errors.length===0,'struct = '+JSON.stringify(junk)+': zignorowane, posterunek stoi, bez błędów');
   allErr.push(...s.errors);await s.close()}
 }catch(e){console.error(e);fail++;allErr.push(...s.errors);try{await s.close()}catch(_){}}
 ok(allErr.length===0,'bez błędów strony we wszystkich przebiegach ('+allErr.length+')');
 console.log(fail?'FAIL '+fail:'PASS');process.exit(fail?1:0);
})();
