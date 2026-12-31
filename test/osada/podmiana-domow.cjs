'use strict';
/* Modele osady dochodzą z sieci dopiero w trakcie walki: domy mają się podmienić, a mieszkańcy, wrogowie i trwający najazd zostać tymi samymi.
   Dawniej strefa budowała wtedy wszystkich od nowa: wróg, z którym bohater walczył, znikał, a najazd kończył się porażką.
   node test/osada/podmiana-domow.cjs URL */
const {open}=require('../flota/lib.cjs');let bad=0;const ok=(m,c,d)=>{if(!c)bad++;console.log((c?'PASS ':'FAIL ')+m+(c?'':'  '+JSON.stringify(d)))};
(async()=>{let pusc;const czekaj=new Promise(r=>pusc=r);
 const g=await open(process.argv[2],{przed:p=>p.route(/forge\/osady\/nemea\.glb/,async r=>{await czekaj;await r.continue()})}),{p,errors}=g;
 try{
  const a=await p.evaluate(()=>{F.life.travel(F.life.worlds.findIndex(w=>w.n==='NEMEA'));step(300,30);const z=F.life.zone,w=z.people.find(o=>o.hostile&&o.hp>0);w.hp=2;window.P={z,w,all:z.people.slice(),n:z.groups.house.count,g:z.groups.house};z.site.safe=false;const c=z.people.find(o=>o.person);G.H.pos.copy(c.world);step(1);G.H.pos.copy(c.world);z.defend();step(5,30);P.raid=z.raid;P.najezdzca=z.people.find(o=>o.raid);if(P.najezdzca)P.najezdzca.hp=3;return {raid:!!P.raid,naj:!!P.najezdzca,site:!!z.site}});
  ok('najazd trwa, modele osady jeszcze nie doszły',a.raid&&a.naj&&a.site,a);
  const pusty=await p.evaluate(async()=>!(await import(new URL('motion/osady.js',location.href).href)).osady[1]);pusc();
  await p.waitForFunction(async()=>!!(await import(new URL('motion/osady.js',location.href).href)).osady[1],null,{timeout:40000});ok('plik modeli był wstrzymany i doszedł',pusty,pusty);
  const b=await p.evaluate(()=>{G.H.inv=99;step(20,30);const z=F.life.zone;return {ten:z.raid===P.raid,naj:z.people.includes(P.najezdzca),dom:z.groups.house===P.g}});
  ok('w trakcie najazdu nic się nie przebudowuje: ten sam najazd i ten sam najeźdźca, domy czekają',b.ten&&b.naj&&b.dom,b);
  const c=await p.evaluate(()=>{const z=F.life.zone;for(const o of z.people)if(o.raid)o.hp=0;G.H.inv=999;step(60,30);if(z.raid)z.raid.time=0;step(60,30);const pos=[P.w.x,P.w.z];return {raid:!!z.raid,dom:z.groups.house!==P.g,w:z.people.includes(P.w),hp:P.w.hp,pos,stali:P.all.filter(o=>o.person).every(o=>z.people.includes(o)),n:z.people.filter(o=>!o.raid).length,n0:P.all.length,dubel:new Set(z.people).size!==z.people.length}});
  ok('po najeździe domy z modeli weszły na miejsce',!c.raid&&c.dom,c);
  ok('wróg i mieszkańcy to te same postacie, rana zostaje, nikt się nie zdublował',c.w&&c.hp<=2&&c.stali&&c.n<=c.n0&&!c.dubel,c);
  ok('bez błędów strony',!errors.length,errors.slice(0,2));
 }finally{pusc();await g.close()}
 console.log(bad?'FAIL '+bad:'PASS osada/podmiana-domow');process.exitCode=bad?1:0})().catch(e=>{console.error(e);process.exitCode=1});
