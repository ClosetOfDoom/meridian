'use strict';
/* Wersjonowanie zapisu: v1 -> v4 (v4: pamięć świata i akt I), kopia zapasowa, pozycja gracza względem planety, mapowanie układu 1 -> 2, zapis z przyszłości, uszkodzony zapis. */
const {open}=require('./lib.cjs');
const out=[],ok=(n,c,x)=>{out.push([n,!!c,x]);console.log((c?'PASS ':'FAIL ')+n+(x!==undefined?'  '+JSON.stringify(x):''))};
const KEY='mer_save_v1';
(async()=>{
 /* 1. świeża gra zapisuje v2 z pozycją */
 let s=await open(process.argv[2]);let p=s.p;
 const A=await p.evaluate(()=>{G.S.hover=true;const T=G.THREE;const b=F.planets.find(x=>x.n==='LODOWA');
   for(let i=0;i<3;i++)__M.update(1/30);
   G.H.pos.copy(b.ctr).add(new T.Vector3(0.3,1.6,0.2).multiplyScalar(b.R));G.H.spd=0;G.H.gv.set(0,0,0);
   for(let i=0;i<14*30;i++)__M.update(1/30);   // >12 s: automatyczny zapis pozycji
   const o=JSON.parse(localStorage.getItem('mer_save_v1'));return {v:o.v,layout:o.layout,pos:o.pos,ver:F.SAVE_VERSION,rel:o.pos&&o.pos.rel,mem:!!o.memory&&o.memory.v===1,story:!!o.story&&o.story.st==="idle"}});
 ok('świeży zapis: v4 z pamięcią świata i stanem aktu I, układ 3, pozycja względem planety',A.v===4&&A.mem&&A.story&&A.layout===3&&A.pos&&A.pos.pl==='LODOWA'&&A.rel.length===3,A);
 const storage=await s.ctx.storageState();
 await s.close();
 /* 2. odtworzenie pozycji po ponownym wczytaniu */
 s=await open(process.argv[2],{storage});p=s.p;
 const B=await p.evaluate(()=>{for(let i=0;i<5;i++)__M.update(1/30);const b=F.planets.find(x=>x.n==='LODOWA');const rel=G.H.pos.clone().sub(b.ctr).divideScalar(b.R).toArray().map(x=>+x.toFixed(3));return {restored:F.restored,rel,migrated:F.migrated}});
 const dr=Math.max(...B.rel.map((x,i)=>Math.abs(x-A.rel[i])));ok('pozycja odtworzona względem planety (zapisane vs odtworzone, w promieniach)',B.restored===true&&dr<.002&&B.migrated===0,{saved:A.rel.map(x=>+x.toFixed(3)),restored:B.rel,maxDiffR:+dr.toFixed(4)});
 await s.close();
 /* 3. migracja v1 -> v2 (zapis sprzed wersjonowania) */
 const v1={v:1,t:1,fin:0,res:333,unl:['ZIELONA','LODOWA'],perk:true,vol:{m:.5,v:.6,s:.7},b:{}};
 s=await open(process.argv[2],{seed:{[KEY]:JSON.stringify(v1)}});p=s.p;
 const C=await p.evaluate(()=>{for(let i=0;i<5;i++)__M.update(1/30);const o=JSON.parse(localStorage.getItem('mer_save_v1')),bk=localStorage.getItem('mer_save_v1_v1');return {res:F.res,unl:F.unl,perk:F.perkUrsa,vol:F.vol.m,migrated:F.migrated,v:o.v,layout:o.layout,pos:o.pos&&o.pos.pl,backup:!!bk&&JSON.parse(bk).v===1,restored:F.restored}});
 ok('v1 -> v4: dane zachowane, kopia zapasowa, zapis zaktualizowany',C.res>=333&&C.unl.length===2&&C.perk&&C.migrated===1&&C.v===4&&C.layout===3&&C.backup&&C.restored===false,C);
 await s.close();
 /* 4. pozycja bezwzględna ze starego układu (syntetyczny zapis: wcześniejsze wersje nie zapisywały pozycji) */
 const old={v:2,layout:1,t:1,res:1,unl:['ZIELONA'],vol:{m:.8,v:.9,s:.8},b:{},pos:{layout:1,abs:[0,-600+4200*1.5,-9000],q:[0,0,0,1]}};
 s=await open(process.argv[2],{seed:{[KEY]:JSON.stringify(old)}});p=s.p;
 const D=await p.evaluate(()=>{for(let i=0;i<3;i++)__M.update(1/30);const b=F.planets.find(x=>x.n==='ZIELONA');const rel=G.H.pos.clone().sub(b.ctr).divideScalar(b.R);return {restored:F.restored,rel:rel.toArray().map(x=>+x.toFixed(3)),R:b.R}});
 ok('pozycja ze starego układu: to samo miejsce względem ZIELONEJ (1,5 R nad środkiem)',D.restored&&Math.abs(D.rel[1]-1.5)<.02&&Math.abs(D.rel[0])<.02,D);
 await s.close();
 /* 4b. pozycja bezwzględna z układu 2 (x3,5) po przejściu na x4 */
 const old2={v:2,layout:2,t:1,res:1,unl:['ZIELONA'],vol:{m:.8,v:.9,s:.8},b:{},pos:{layout:2,abs:[0,-2100+14700*1.5,-31500],q:[0,0,0,1]}};
 s=await open(process.argv[2],{seed:{[KEY]:JSON.stringify(old2)}});p=s.p;
 const D2=await p.evaluate(()=>{for(let i=0;i<3;i++)__M.update(1/30);const b=F.planets.find(x=>x.n==='ZIELONA');const rel=G.H.pos.clone().sub(b.ctr).divideScalar(b.R);return {restored:F.restored,rel:rel.toArray().map(x=>+x.toFixed(3)),R:b.R,v:JSON.parse(localStorage.getItem('mer_save_v1')).v}});
 ok('v2/układ 2: to samo miejsce względem ZIELONEJ po skali x4 (1,5 R nad środkiem), zapis v4',D2.restored&&Math.abs(D2.rel[1]-1.5)<.02&&Math.abs(D2.rel[0])<.02&&D2.R===16800&&D2.v===4,D2);
 await s.close();
 /* 4c. v3 bez pamięci świata -> v4: pamięć pusta, kopia mer_save_v1_v3, akt I od początku, pamięć przeżywa ponowne wczytanie */
 const v3={v:3,layout:3,t:1,res:222,unl:['ZIELONA'],vol:{m:.8,v:.9,s:.8},b:{},pos:null};
 s=await open(process.argv[2],{seed:{[KEY]:JSON.stringify(v3)}});p=s.p;
 const V3=await p.evaluate(()=>{for(let i=0;i<3;i++)__M.update(1/30);const o=JSON.parse(localStorage.getItem('mer_save_v1')),bk=localStorage.getItem('mer_save_v1_v3');
   const empty=F.memory.size===0;F.memory.record('settlement_saved',{site:'NEMEA/0',planet:'NEMEA'});F.save();
   return {v:o.v,res:F.res,migrated:F.migrated,backup:!!bk&&JSON.parse(bk).v===3,empty,st:F.story.state,memNull:o.memory!==undefined}});
 ok('v3 -> v4: pamięć pusta, kopia _v3, akt I od początku',V3.v===4&&V3.res===222&&V3.migrated===1&&V3.backup&&V3.empty&&V3.st==='idle',V3);
 const st3=await s.ctx.storageState();await s.close();
 s=await open(process.argv[2],{storage:st3});p=s.p;
 const V4=await p.evaluate(()=>{for(let i=0;i<3;i++)__M.update(1/30);return {saved:F.memory.has('settlement_saved',{site:'NEMEA/0'}),rep:F.memory.reputation('nemea'),migrated:F.migrated}});
 ok('pamięć świata przeżywa zapis i wczytanie (reputacja Nemei > 0)',V4.saved&&V4.rep>0&&V4.migrated===0,V4);
 await s.close();
 /* 5. zapis z przyszłości nie jest nadpisywany */
 const fut={v:9,t:1,res:5,b:{},hello:'future'};
 s=await open(process.argv[2],{seed:{[KEY]:JSON.stringify(fut)}});p=s.p;
 const E=await p.evaluate(()=>{for(let i=0;i<20*30;i++)__M.update(1/30);F.save();return {locked:F.saveLocked,raw:JSON.parse(localStorage.getItem('mer_save_v1'))}});
 ok('zapis z przyszłej wersji nietknięty',E.locked&&E.raw.v===9&&E.raw.hello==='future',E);
 await s.close();
 /* 6. uszkodzony zapis */
 s=await open(process.argv[2],{seed:{[KEY]:'{not json'}});p=s.p;
 const G2=await p.evaluate(()=>{for(let i=0;i<3;i++)__M.update(1/30);return {bad:localStorage.getItem('mer_save_v1_bad'),cur:localStorage.getItem('mer_save_v1')}});
 ok('uszkodzony zapis: kopia _bad, start od nowa',G2.bad==='{not json',{bad:G2.bad,cur:(G2.cur||'').slice(0,40)});
 console.log('errors',s.errors.length);ok('0 pageerror',s.errors.length===0);await s.close();
 const bad=out.filter(x=>!x[1]).length;console.log(bad?'FAILED '+bad:'ALL PASS');process.exit(bad?1:0)})();
